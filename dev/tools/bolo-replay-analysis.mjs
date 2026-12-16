import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const MAX_BYTES = 32 * 1024 * 1024;
const MAX_TICKS = 20000;
const _Hash = (_value) => createHash("sha256").update(_value).digest("hex");
const HOOK = `
window.aigcfReplayAnalysis = {
    ready: () => !!replay?.player,
    batch(limit) {
        const rows = [];
        const snapshot = () => ({ phase, level: levelIndex, reserve: reserve.count,
            ball: {x:ball.x,y:ball.y,vx:ball.vx,vy:ball.vy},
            paddle: {x:paddle.x,y:paddle.y}, score:ball.score });
        for (let i=0; i<limit && !replay.player.ended && intro === 'game'; i++) {
            const tick = replay.player.tick, before = snapshot();
            paused = false;
            replay.player.paused = replay.player.single = true;
            _Tick((tick+1)*STEP_MS);
            if (replay.player.tick !== tick+1) throw Error('replay_tick_did_not_advance');
            rows.push({tick,before,after:snapshot(),input:before.phase === 'playing'
                ? {dx:replay.player.input?.[1]??0,dy:replay.player.input?.[2]??0} : null});
        }
        return {rows,ended:replay.player.ended,intro};
    }
};`;

export function SummarizeBoloTrace(_rows) {
    const losses = [], movementWarnings = [];
    let window = [];
    for (const row of _rows) {
        if (row.before.phase === "playing" && row.after.phase === "lost") {
            losses.push({ tick: row.tick, windowStart: Math.max(0, row.tick - 120),
                descending: row.before.ball.vy > 0, ball: row.before.ball, paddle: row.before.paddle });
        }
        if (row.input && row.before.phase === "playing" && row.after.phase === "playing") window.push(row);
        else window = [];
        if (window.length === 16) {
            const demand = window.reduce((_sum, _row) => _sum + Math.hypot(_row.input.dx, _row.input.dy), 0);
            const movement = window.reduce((_sum, _row) => _sum + Math.hypot(
                _row.after.paddle.x - _row.before.paddle.x, _row.after.paddle.y - _row.before.paddle.y), 0);
            if (demand >= 32 && movement < 2) movementWarnings.push({
                startTick: window[0].tick, endTick: row.tick, demand, movement,
                finding: "limited_paddle_movement", cause: "unconfirmed" });
            window = [];
        }
    }
    return { losses, movementWarnings };
}

// Development adapter: runs the existing Bolo replay implementation, never a second game engine.
export async function AnalyzeBoloReplay(_file, { reference: _reference = process.env.AIGCF_BOLO_ROOT,
    maxTicks: _maxTicks = MAX_TICKS } = {}) {
    assert.ok(_reference && path.isAbsolute(_reference), "bolo_reference_required");
    assert.ok(Number.isInteger(_maxTicks) && _maxTicks > 0 && _maxTicks <= MAX_TICKS, "invalid_analysis_budget");
    assert.ok(statSync(_file).size <= MAX_BYTES, "replay_size_limit");
    const original = readFileSync(_file), text = original.toString("utf8");
    const docs = path.resolve(_reference, "../bolo-1986/docs");
    const validatorFile = path.join(docs, "replay.mjs"), validatorHash = _Hash(readFileSync(validatorFile));
    const { ReadReplay } = await import(pathToFileURL(validatorFile).href + "?source=" + validatorHash);
    const replay = ReadReplay(text);
    assert.equal(replay.format, "bolo-classic-1986/1", "unsupported_replay_format");
    const { reference } = await import(pathToFileURL(path.join(_reference, "reference.mjs")));
    const { launch } = await import(reference("deps.mjs"));
    const browser = await launch(), files = new Map(), errors = [];
    async function _Pass() {
        const page = await browser.newPage({ locale: "en-US" });
        page.on("pageerror", (_error) => errors.push(_error.message));
        await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
        await page.route("**/*", async (_route) => {
            const url = new URL(_route.request().url()), name = url.pathname.slice(1) || "index.html";
            if (url.origin !== "http://bolo-replay.invalid" || _route.request().method() !== "GET"
                || !/^(?:i18x\/game\/)?[\w.-]+$/.test(name)) return _route.abort();
            if (!files.has(name)) {
                try { files.set(name, readFileSync(path.join(docs, name))); }
                catch { return _route.fulfill({ status: 404 }); }
            }
            const data = files.get(name);
            return _route.fulfill({ contentType: name.endsWith(".mjs") ? "text/javascript" : name.endsWith(".html") ? "text/html" : "application/octet-stream",
                body: name === "view.mjs" ? data.toString("utf8") + HOOK : data });
        });
        try {
            await page.goto("http://bolo-replay.invalid/");
            await page.waitForFunction(() => !!window.aigcfReplayAnalysis, null, { timeout: 15000, polling: 100 });
            await page.locator('#replay-controls input[type="file"]').setInputFiles({ name: "replay.json", mimeType: "application/json", buffer: original });
            await page.waitForFunction(() => window.aigcfReplayAnalysis.ready(), null, { timeout: 15000, polling: 100 });
            const rows = [];
            let ended = false;
            while (rows.length < Math.min(replay.ticks, _maxTicks) && !ended) {
                const batch = await page.evaluate((_limit) => window.aigcfReplayAnalysis.batch(_limit), Math.min(256, Math.min(replay.ticks, _maxTicks) - rows.length));
                rows.push(...batch.rows); ended = batch.ended;
                assert.ok(batch.rows.length || ended, "replay_stopped_early");
            }
            return { rows, ended };
        } finally { await page.close(); }
    }
    try {
        const first = await _Pass(), second = await _Pass();
        assert.deepEqual(errors, [], "replay_browser_error");
        assert.deepEqual(first, second, "replay_not_repeatable");
        for (const [name, data] of files) assert.equal(_Hash(readFileSync(path.join(docs, name))), _Hash(data), "replay_source_changed: " + name);
        assert.equal(_Hash(readFileSync(validatorFile)), validatorHash, "replay_validator_changed");
        const digest = _Hash(original), traceDigest = _Hash(JSON.stringify(first.rows));
        return { original, rows: first.rows, report: {
            format: "aigcf-bolo-replay-analysis/1", sourceFormat: replay.format, sourceDigest: digest,
            analyzerDigest: _Hash(readFileSync(fileURLToPath(import.meta.url))),
            declaredTicks: replay.ticks, analyzedTicks: first.rows.length,
            completePlayback: first.ended && first.rows.length === replay.ticks,
            recordingCompleteness: "unknown", recordingLimitReached: replay.ticks === 400000,
            assisted: replay.assisted, controlAttribution: "not_recorded_per_tick",
            verification: "repeatable-with-current-engine", originalEngineMatch: "unknown",
            traceDigest, sourceHashes: Object.fromEntries([...files].sort().map(([_name, _data]) => [_name, _Hash(_data)])),
            trainingReady: false, trainingPermission: "not_provided",
            missing: ["original_engine_and_landscape_hashes", "recorded_observations", "per_tick_control_source", "worker_decision_timing", "training_permission", "original_final_state"],
            ...SummarizeBoloTrace(first.rows)
        } };
    } finally { await browser.close(); }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const file = process.argv[2];
    assert.ok(file, "replay_file_required");
    const result = await AnalyzeBoloReplay(path.resolve(file));
    const output = path.resolve(".local/replay-analysis", result.report.sourceDigest, _Hash(JSON.stringify(result.report)));
    mkdirSync(output, { recursive: true });
    writeFileSync(path.join(output, "original.json"), result.original);
    writeFileSync(path.join(output, "trace.jsonl"), result.rows.map((_row) => JSON.stringify(_row)).join("\n") + "\n");
    writeFileSync(path.join(output, "report.json"), JSON.stringify(result.report, null, 4) + "\n");
    console.log(JSON.stringify({ output, ...result.report, sourceHashes: undefined }, null, 2));
}
