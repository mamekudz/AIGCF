import { readFileSync } from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

/** Exercise the real public adapter against local files under its deployed origin. */
export async function VerifyNativePublic(_context, _docs, _extensionId, _output) {
    const page = await _context.newPage();
    page.setDefaultTimeout(15000);
    await page.setViewportSize({ width: 1280, height: 800 });
    const errors = [];
    page.on("pageerror", (_error) => errors.push(_error.message));
    const hook = `window.aiFixture = {
        state: () => ({ active: aiControl.Running(), assisted: aiAssisted, phase, x: paddle?.x }),
        reset: () => beginAttempt(ball.score, ball.magnet)
    };`;
    await page.route("**/*", async (_route) => {
        const url = new URL(_route.request().url());
        if (url.origin !== "https://mamekudz.github.io") return _route.abort();
        const file = url.pathname.slice("/Bolo-Orignal-1986/".length) || "index.html";
        if (!/^(?:i18x\/game\/)?[\w.-]+$/.test(file)) return _route.fulfill({ status: 404 });
        let data;
        try { data = readFileSync(path.join(_docs, file)); } catch { return _route.fulfill({ status: 404 }); }
        return _route.fulfill({
            contentType: file.endsWith(".mjs") ? "text/javascript" : file.endsWith(".html") ? "text/html" : "application/octet-stream",
            body: file === "view.mjs" ? data.toString() + hook : file === "ai-control.mjs"
                ? data.toString().replace("    function _Render()", "    window.aiMetrics = () => ({ ...bot.metrics });\n    function _Render()") : data
        });
    });
    try {
        await page.goto("https://mamekudz.github.io/Bolo-Orignal-1986/");
        await page.waitForFunction(() => !!window.aiFixture);
        // Fixture authorization only once; subsequent reloads use the shipping listener.
        await _context.serviceWorkers()[0].evaluate(async () => {
            const tab = (await chrome.tabs.query({})).find((_tab) => _tab.url?.startsWith("https://mamekudz.github.io/Bolo-Orignal-1986/"));
            await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
            await chrome.action.setBadgeText({ tabId: tab.id, text: "ON" });
            await chrome.storage.session.set({ ["authorized-tab-" + tab.id]: new URL(tab.url).origin });
        });
        for (const agent of ["native", "native-model"]) {
        await page.reload();
        await page.waitForFunction(() => !!window.aiFixture);
        assert.equal(await page.evaluate(() => window.aiFixture.state().active), false);
        await page.selectOption("#ai-agent", agent);
        const before = await page.evaluate(() => window.aiMetrics().appliedTicks);
        await page.click("#ai-start");
        await page.waitForFunction((_ticks) => window.aiMetrics().appliedTicks > _ticks + 8, before);
        console.log("Public native actions received:", agent);
        console.log("Authorized reload restored the bridge without automatically starting:", agent);
        for (const cause of ["blur", "visibilitychange"]) {
            await page.evaluate((_cause) => {
                if (_cause === "blur") window.dispatchEvent(new Event("blur"));
                else {
                    Object.defineProperty(document, "hidden", { configurable: true, value: true });
                    document.dispatchEvent(new Event("visibilitychange"));
                }
            }, cause);
            assert.equal(await page.evaluate(() => window.aiFixture.state().active), false);
            assert.match(await page.textContent("#ai-stop-reason"), cause === "blur" ? /lost focus|Fokus verloren/ : /tab was hidden|Spieltab ausgeblendet/);
            const stoppedTicks = await page.evaluate(() => window.aiMetrics().appliedTicks);
            await page.evaluate(() => {
                delete document.hidden;
                window.dispatchEvent(new Event("focus"));
                document.dispatchEvent(new Event("visibilitychange"));
            });
            await page.waitForTimeout(150);
            assert.equal(await page.evaluate(() => window.aiMetrics().appliedTicks), stoppedTicks);
            assert.equal(await page.evaluate(() => window.aiFixture.state().active), false);
            await page.click("#ai-start");
            await page.waitForFunction((_ticks) => window.aiMetrics().appliedTicks > _ticks, stoppedTicks);
        }
        console.log("Simulated focus/visibility events pause and require explicit restart:", agent);
        assert.match(await page.textContent("#ai-connection"), /connected|verbunden/i);
        assert.equal(await page.evaluate(() => window.aiFixture.state().assisted), true);
        await page.click("#ai-pause");
        const paused = await page.evaluate(() => window.aiMetrics().appliedTicks);
        await page.waitForTimeout(150);
        assert.equal(await page.evaluate(() => window.aiMetrics().appliedTicks), paused);
        await page.click("#ai-start");
        await page.waitForFunction((_ticks) => window.aiMetrics().appliedTicks > _ticks, paused);
        await page.click("#ai-stop");
        await page.evaluate(() => window.aiFixture.reset());
        await page.waitForFunction(() => window.aiFixture.state().phase === "playing");
        const x = await page.evaluate(() => window.aiFixture.state().x);
        await page.evaluate(() => document.querySelector("canvas").dispatchEvent(new MouseEvent("mousemove", { movementX: 12, movementY: -4 })));
        await page.waitForFunction((_x) => window.aiFixture.state().x !== _x, x);
        assert.equal(await page.evaluate(() => window.aiFixture.state().active), false);
        await page.click("#ai-start");
        await page.waitForFunction(() => /connected|verbunden/i.test(document.querySelector("#ai-connection").textContent));
        const worker = _context.serviceWorkers()[0];
        await worker.evaluate(async () => {
            const tabs = await chrome.tabs.query({});
            const tab = tabs.find((_tab) => _tab.url?.startsWith("https://mamekudz.github.io/Bolo-Orignal-1986/"));
            await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
        });
        await page.waitForFunction(() => !window.aiFixture.state().active);
        await page.click("#ai-start");
        await page.waitForFunction(() => document.querySelector("#ai-connection").textContent.match(/connected|verbunden/i));
        await page.screenshot({ path: path.join(_output, "bolo-native.png") });
        await page.click("#ai-stop");
        assert.deepEqual(errors, []);
        }
        const popup = await _context.newPage();
        popup.setDefaultTimeout(15000);
        await popup.setViewportSize({ width: 1280, height: 800 });
        try {
            await popup.goto("chrome-extension://" + _extensionId + "/popup.html");
            await popup.click("#check");
            await popup.waitForFunction(() => document.querySelector("#status").textContent.match(/ready|bereit|connected|verbunden/i));
            await popup.screenshot({ path: path.join(_output, "extension-popup.png") });
        } finally { await popup.close(); }
        console.log("Public Bolo adapter: native start, pause, resume, manual takeover and popup service check passed.");
    } catch (_error) {
        console.error("Public adapter state:", await page.evaluate(() => ({
            errors: document.querySelector("#ai-status")?.textContent,
            connection: document.querySelector("#ai-connection")?.textContent,
            metrics: window.aiMetrics?.(), fixture: window.aiFixture?.state()
        })), errors);
        throw _error;
    } finally { await page.close(); }
}
