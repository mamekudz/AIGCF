import test from "node:test";
import { createHash } from "node:crypto";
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

test("real Unity WebGL uses the unchanged Python bot, browser grants and independently verified downloads", { timeout: 180000 }, async () => {
    assert(process.env.AIGCF_REFERENCE_ROOT, "AIGCF_REFERENCE_ROOT with Playwright is required");
    const { launch } = await import(pathToFileURL(join(process.env.AIGCF_REFERENCE_ROOT, "deps.mjs")));
    const service = await ServeUnityWeb(), browser = await launch();
    const directory = resolve(".local/unity-web-evidence"); mkdirSync(directory, { recursive: true });
    let page;
    const errors = [], requests = [];
    try {
        page = await browser.newPage({ acceptDownloads: true, viewport: { width: 1200, height: 1100 } });
        page.on("pageerror", (_error) => errors.push(_error.message));
        page.on("request", (_request) => requests.push(_request.url()));
        for (const route of ["/.local/backup.json", "/aigcf-build.json", "/Build/../index.html", "/grant"]) assert.equal((await fetch(service.url + route)).status, 404);
        assert.equal((await fetch(service.url + "/config.json", { headers: { Origin: "https://untrusted.invalid" } })).status, 403);
        await page.goto(service.url);
        await page.waitForFunction(() => !document.getElementById("connect").disabled, { }, { timeout: 90000 });
        const grant = service.Grant();
        // A null-origin page cannot use the grant, even when it knows the ticket.
        const stranger = await browser.newPage();
        assert.equal(await stranger.evaluate((_grant) => new Promise((_resolve) => {
            const socket = new WebSocket(_grant.url);
            socket.onopen = () => { socket.close(); _resolve("opened"); };
            socket.onerror = () => _resolve("rejected");
        }), grant), "rejected");
        await stranger.close();
        const invalidClosed = _Closed(page);
        await page.fill("#ticket", "x".repeat(43)); await page.click("#connect");
        await invalidClosed;
        await page.waitForFunction(() => document.getElementById("status").textContent === "Disconnected" && document.getElementById("run").disabled);
        await page.fill("#ticket", grant.ticket); await page.click("#connect");
        await page.waitForFunction(() => document.getElementById("status").textContent.startsWith("Connected"));
        assert.equal(await page.inputValue("#ticket"), "");
        const records = [];
        for (let run = 0; run < 2; run++) {
            if (run === 0) {
                await page.click("#step");
                await page.waitForFunction(() => JSON.parse(document.getElementById("result").textContent).result.steps === 1);
            }
            await page.click("#run");
            await page.waitForFunction(() => JSON.parse(document.getElementById("result").textContent).result.success);
            const download = page.waitForEvent("download"); await page.click("#replay");
            const file = join(directory, `run-${run + 1}.json`); await (await download).saveAs(file);
            const replay = JSON.parse(readFileSync(file, "utf8"));
            assert.equal(replay.platform, "WebGLPlayer"); assert.deepEqual(replay.actions, GRID_CONFORMANCE.actions);
            const verified = VerifyUnityReplay(replay); assert.deepEqual(verified.result, { success: true, steps: 8 });
            records.push({ file: `run-${run + 1}.json`, sha256: createHash("sha256").update(readFileSync(file)).digest("hex"), ...verified });
            assert(!JSON.stringify(replay).includes(grant.ticket));
            await page.screenshot({ path: join(directory, `run-${run + 1}.png`) });
            await page.click("#reset");
            await page.waitForFunction(() => JSON.parse(document.getElementById("result").textContent).result.steps === 0);
        }
        await page.click("#run");
        await page.waitForFunction(() => JSON.parse(document.getElementById("result").textContent).result.steps > 0);
        service.Revoke(grant.id);
        await page.waitForFunction(() => document.getElementById("run").disabled && document.getElementById("connect").disabled === false);
        const stopped = await page.locator("#result").textContent();
        await page.waitForTimeout(600);
        assert.equal(await page.locator("#result").textContent(), stopped);
        const reusedClosed = _Closed(page);
        await page.fill("#ticket", grant.ticket); await page.click("#connect");
        await reusedClosed;
        await page.waitForFunction(() => document.getElementById("status").textContent === "Disconnected" && document.getElementById("run").disabled);
        assert(requests.every((_url) => !_url.includes(grant.ticket)));
        assert.deepEqual(errors, []);
        writeFileSync(join(directory, "verification.json"), JSON.stringify({ browser: browser.version(), botSha256: createHash("sha256").update(readFileSync("dev/pilots/grid/bot.py")).digest("hex"),
            build: JSON.parse(readFileSync(".local/unity-web/aigcf-build.json")), records, identicalActions: true, revokedWithoutLateMovement: true, wrongOriginRejected: true, consumedTicketRejected: true }, null, 4) + "\n");
    } catch (error) {
        console.error({ status: await page?.locator("#status").textContent(), result: await page?.locator("#result").textContent(), errors });
        if (page) await page.screenshot({ path: join(directory, "failure.png"), mask: [page.locator("#ticket")] });
        throw error;
    } finally { await browser.close(); await service.Close(); }
});
