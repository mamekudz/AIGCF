import test from "node:test";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import { ServeUnityWeb, ForeignHttpsAddress } from "../tools/unity-web.mjs";
import { VerifyUnityReplay } from "../tools/unity-replay.mjs";
import { GRID_CONFORMANCE } from "../../examples/grid.mjs";

test("Unity WebGL in Playwright Firefox on a foreign HTTPS origin uses loopback WSS", { timeout: 180000 }, async () => {
    assert(process.env.AIGCF_REFERENCE_ROOT, "AIGCF_REFERENCE_ROOT with Playwright is required");
    assert(process.env.AIGCF_PYTHON, "AIGCF_PYTHON is required");
    const { dependency } = await import(pathToFileURL(join(process.env.AIGCF_REFERENCE_ROOT, "deps.mjs")));
    const address = ForeignHttpsAddress();
    const service = await ServeUnityWeb(process.env.AIGCF_PYTHON, { foreign: true });
    assert.match(service.url, new RegExp(`^https://${address.replaceAll(".", "\\.")}:\\d+$`));
    assert.match(service.couplingUrl, /^wss:\/\/127\.0\.0\.1:\d+\/couple$/);
    const browser = await dependency("playwright").firefox.launch({ headless: true });
    const directory = resolve(".local/unity-web-firefox-https-foreign-evidence"); mkdirSync(directory, { recursive: true });
    let page;
    const errors = [];
    try {
        const context = await browser.newContext({ ignoreHTTPSErrors: true, acceptDownloads: true, viewport: { width: 1200, height: 1100 } });
        page = await context.newPage();
        page.on("pageerror", (_error) => errors.push(_error.message));
        await page.goto(service.url);
        await page.waitForFunction(() => !document.getElementById("connect").disabled, { }, { timeout: 90000 });
        const grant = service.Grant();
        await page.fill("#ticket", grant.ticket); await page.click("#connect");
        await page.waitForFunction(() => document.getElementById("status").textContent.startsWith("Connected"), { }, { timeout: 60000 });
        const records = [];
        for (let run = 0; run < 2; run++) {
            await page.click("#run");
            await page.waitForFunction(() => JSON.parse(document.getElementById("result").textContent).result.success);
            const download = page.waitForEvent("download"); await page.click("#replay");
            const file = join(directory, `run-${run + 1}.json`); await (await download).saveAs(file);
            const replay = JSON.parse(readFileSync(file, "utf8"));
            assert.equal(replay.platform, "WebGLPlayer"); assert.deepEqual(replay.actions, GRID_CONFORMANCE.actions);
            const verified = VerifyUnityReplay(replay); assert.deepEqual(verified.result, { success: true, steps: 8 });
            records.push({ file: `run-${run + 1}.json`, sha256: createHash("sha256").update(readFileSync(file)).digest("hex"), ...verified });
            await page.click("#reset");
            await page.waitForFunction(() => JSON.parse(document.getElementById("result").textContent).result.steps === 0);
        }
        service.Revoke(grant.id);
        await page.waitForFunction(() => document.getElementById("run").disabled);
        assert.deepEqual(errors, []);
        writeFileSync(join(directory, "verification.json"), JSON.stringify({
            tls: true, foreign: true, page: service.url, coupling: service.couplingUrl,
            browser: "firefox " + browser.version(), records, identicalActions: true,
        }, null, 4) + "\n");
        await context.close();
    } catch (error) {
        if (page) await page.screenshot({ path: join(directory, "failure.png"), mask: [page.locator("#ticket")] });
        throw error;
    } finally { await browser.close(); await service.Close(); }
});
