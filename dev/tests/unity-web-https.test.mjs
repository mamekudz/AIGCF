import test from "node:test";
import { createHash } from "node:crypto";
import { get as httpsGet } from "node:https";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import { ServeUnityWeb } from "../tools/unity-web.mjs";
import { VerifyUnityReplay } from "../tools/unity-replay.mjs";
import { GRID_CONFORMANCE } from "../../examples/grid.mjs";

async function _Closed(_page) {
    const socket = await _page.waitForEvent("websocket");
    if (socket.isClosed()) return;
    await new Promise((_resolve, _reject) => {
        const timer = setTimeout(() => _reject(new Error("socket_did_not_close")), 8000);
        socket.once("close", () => { clearTimeout(timer); _resolve(); });
    });
}

test("Unity WebGL over local HTTPS uses wss coupling and verified downloads", { timeout: 180000 }, async () => {
    assert(process.env.AIGCF_REFERENCE_ROOT, "AIGCF_REFERENCE_ROOT with Playwright is required");
    assert(process.env.AIGCF_PYTHON, "AIGCF_PYTHON is required");
    const { launch } = await import(pathToFileURL(join(process.env.AIGCF_REFERENCE_ROOT, "deps.mjs")));
    const service = await ServeUnityWeb(process.env.AIGCF_PYTHON, { tls: true });
    assert.match(service.url, /^https:\/\/127\.0\.0\.1:\d+$/);
    const browser = await launch();
    const directory = resolve(".local/unity-web-https-evidence"); mkdirSync(directory, { recursive: true });
    let page;
    const errors = [], requests = [];
    try {
        const context = await browser.newContext({ ignoreHTTPSErrors: true, acceptDownloads: true, viewport: { width: 1200, height: 1100 } });
        page = await context.newPage();
        page.on("pageerror", (_error) => errors.push(_error.message));
        page.on("request", (_request) => requests.push(_request.url()));
        await new Promise((_resolve, _reject) => {
            httpsGet(service.url + "/config.json", { rejectUnauthorized: false, headers: { Origin: "https://untrusted.invalid" } }, (_res) => {
                assert.equal(_res.statusCode, 403); _resolve();
            }).on("error", _reject);
        });
        await page.goto(service.url);
        await page.waitForFunction(() => !document.getElementById("connect").disabled, { }, { timeout: 90000 });
        const grant = service.Grant();
        assert.match(grant.url, /^wss:\/\//);
        await page.fill("#ticket", grant.ticket); await page.click("#connect");
        await page.waitForFunction(() => document.getElementById("status").textContent.startsWith("Connected"), { }, { timeout: 60000 });
        assert.equal(await page.inputValue("#ticket"), "");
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
            assert(!JSON.stringify(replay).includes(grant.ticket));
            await page.click("#reset");
            await page.waitForFunction(() => JSON.parse(document.getElementById("result").textContent).result.steps === 0);
        }
        service.Revoke(grant.id);
        await page.waitForFunction(() => document.getElementById("run").disabled);
        const reusedClosed = _Closed(page);
        await page.fill("#ticket", grant.ticket); await page.click("#connect");
        await reusedClosed;
        assert(requests.every((_url) => !_url.includes(grant.ticket) && _url.startsWith("https://")));
        assert.deepEqual(errors, []);
        writeFileSync(join(directory, "verification.json"), JSON.stringify({
            tls: true, browser: browser.version(), records, identicalActions: true, consumedTicketRejected: true,
        }, null, 4) + "\n");
        await context.close();
    } catch (error) {
        if (page) await page.screenshot({ path: join(directory, "failure.png"), mask: [page.locator("#ticket")] });
        throw error;
    } finally { await browser.close(); await service.Close(); }
});
