import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ReadJson } from "../tools/core.mjs";
import { StopBoloPilot } from "../tools/bolo-pilot.mjs";

test("real browser worker lifecycle, limited observations and original engine parity", {
    timeout: 60000,
    skip: !(process.env.AIGCF_BOLO_ROOT && process.env.AIGCF_REFERENCE_ROOT) &&
        "Set AIGCF_BOLO_ROOT and AIGCF_REFERENCE_ROOT to the respective ai-challenge directories (Playwright installed in the latter).",
}, async () => {
    assert.ok(!existsSync(path.join(ROOT, ".local/bolo-pilot.json")), "Stop the existing pilot before testing.");
    const { launch } = await import(pathToFileURL(path.join(process.env.AIGCF_REFERENCE_ROOT, "deps.mjs")));
    const { Bolo } = await import(pathToFileURL(path.join(process.env.AIGCF_BOLO_ROOT, "engine.mjs")));
    const { steer } = await import(pathToFileURL(path.join(process.env.AIGCF_BOLO_ROOT, "bot.mjs")));
    const child = spawn(process.execPath, ["--input-type=module", "-e", 'import { ServeBoloPilot } from "./dev/tools/bolo-pilot.mjs"; await ServeBoloPilot();'], { cwd: ROOT, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let output = "", browser;
    child.stderr.on("data", (_bytes) => { output += _bytes; });
    const exited = new Promise((_resolve) => child.once("exit", _resolve));
    try {
        for (let attempt = 0; attempt < 100 && !existsSync(path.join(ROOT, ".local/bolo-pilot.json")); attempt++) await new Promise((_resolve) => setTimeout(_resolve, 50));
        assert.ok(existsSync(path.join(ROOT, ".local/bolo-pilot.json")), output);
        const url = "http://127.0.0.1:" + ReadJson(".local/bolo-pilot.json").port;
        assert.equal((await fetch(url + "/.local/private-git.json")).status, 404);
        assert.equal((await fetch(url + "/stop", { method: "POST" })).status, 404);
        browser = await launch(); const page = await browser.newPage();
        const errors = []; page.on("pageerror", (_error) => errors.push(_error.message));
        await page.goto(url); await page.waitForFunction(() => document.getElementById("status").textContent);
        const snapshot = () => page.evaluate(async () => (await import("/pilot/app.mjs")).Snapshot());
        assert.equal(await page.locator("#start").isDisabled(), true);
        assert.equal((await snapshot()).state.tick, 0);
        await page.check("#allow"); await page.click("#start");
        await page.waitForFunction(async () => (await import("/pilot/app.mjs")).Snapshot().metrics.appliedTicks >= 12);
        await page.click("#pause"); const paused = await snapshot();
        await page.waitForFunction(async (_tick) => (await import("/pilot/app.mjs")).Snapshot().state.tick > _tick + 4, paused.state.tick);
        const later = await snapshot(); assert.equal(later.control, "paused"); assert.equal(later.metrics.appliedTicks, paused.metrics.appliedTicks);
        assert.ok(later.journal.filter((_row) => _row.observation.tick >= paused.state.tick).every((_row) => _row.source === "human" && !_row.action.dx && !_row.action.dy));
        await page.click("#start"); await page.waitForFunction(async (_count) => (await import("/pilot/app.mjs")).Snapshot().metrics.appliedTicks > _count, later.metrics.appliedTicks);
        await page.click("#stop"); const stopped = await snapshot(); assert.equal(stopped.control, "stopped");
        await page.locator("canvas").focus(); await page.keyboard.down("ArrowRight");
        await page.waitForFunction(async () => (await import("/pilot/app.mjs")).Snapshot().lastAction?.dx === 8);
        await page.keyboard.up("ArrowRight"); assert.equal((await snapshot()).metrics.appliedTicks, stopped.metrics.appliedTicks);
        await page.click("#start"); await page.keyboard.press("Escape"); assert.equal((await snapshot()).control, "stopped");
        await page.click("#start"); await page.uncheck("#allow"); assert.equal((await snapshot()).control, "stopped");
        await page.check("#allow"); await page.click("#start");
        await page.evaluate(() => window.dispatchEvent(new Event("blur"))); assert.equal((await snapshot()).control, "paused");
        await page.click("#new"); assert.equal((await snapshot()).state.tick, 0);
        assert.equal((await snapshot()).metrics.appliedTicks, 0);
        const adapter = new Bolo();
        for (const profile of [{ level: 1, seed: 7 }, { level: 2, seed: 31 }, { level: 12, seed: 12345 }]) {
            const driver = await adapter.open({ ...profile, mode: "research" });
            try {
                const result = await page.evaluate(async (_profile) => {
                    const { CreateGame } = await import("/reference/game.mjs"), { Observe } = await import("/pilot/profile.mjs");
                    const game = CreateGame(_profile), rows = [];
                    const worker = new Worker("/pilot/worker.mjs", { type: "module" });
                    try {
                        for (let i = 0; i < 24; i++) {
                            const observation = Observe(game);
                            const reply = await new Promise((_resolve, _reject) => { worker.onmessage = (_event) => _resolve(_event.data); worker.onerror = _reject; worker.postMessage({ id: i, generation: 1, observation }); });
                            if (reply.error) throw new Error(reply.error);
                            rows.push({ observation, action: reply.action }); game.advance(reply.action);
                        }
                        return { rows, state: game.state() };
                    } finally { worker.terminate(); }
                }, profile);
                for (const row of result.rows) {
                    const state = await driver.call("state"), { research } = await driver.call("observe");
                    const observation = { schema: "bolo-tracking-observation/1", tick: state.tick, ball: research.ball, paddle: { x: research.paddle.x, y: research.paddle.y } };
                    assert.deepEqual(row.observation, observation);
                    assert.deepEqual(row.action, steer({ tick: state.tick, research }));
                    await driver.call("advance", row.action);
                }
                assert.deepEqual(result.state, await driver.call("state"));
            } finally { await driver.close(); }
        }
        await adapter.close();
        await page.screenshot({ path: path.join(ROOT, ".local/bolo-pilot.png"), fullPage: true });
        assert.deepEqual(errors, []);
        const hashes = await (await fetch(url + "/pilot/provenance.json")).json();
        const { createHash } = await import("node:crypto");
        for (const [file, hash] of Object.entries(hashes)) assert.equal(createHash("sha256").update(readFileSync(path.resolve(process.env.AIGCF_BOLO_ROOT, file))).digest("hex"), hash);
        await StopBoloPilot(); assert.equal(await exited, 0);
    } finally {
        await browser?.close();
        if (child.exitCode === null) { child.kill(); await exited; }
    }
});
