import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { AnalyzeBoloReplay, SummarizeBoloTrace } from "../tools/bolo-replay-analysis.mjs";

test("analysis distinguishes loss evidence from unconfirmed constrained movement", () => {
    const before = { phase: "playing", ball: { x: 100, y: 390, vx: 1, vy: 4 }, paddle: { x: 30, y: 350 } };
    const rows = Array.from({ length: 16 }, (_value, _tick) => ({ tick: _tick, before, after: before, input: { dx: 4, dy: 0 } }));
    rows.push({ tick: 16, before, after: { ...before, phase: "lost" }, input: { dx: 4, dy: 0 } });
    const report = SummarizeBoloTrace(rows);
    assert.equal(report.losses.length, 1);
    assert.equal(report.losses[0].descending, true);
    assert.equal(report.movementWarnings.length, 1);
    assert.equal(report.movementWarnings[0].cause, "unconfirmed");
    assert.deepEqual(SummarizeBoloTrace(rows.map((_row) => ({ ..._row, input: null, after: before }))), { losses: [], movementWarnings: [] });
});

const REFERENCE = process.env.AIGCF_BOLO_ROOT;
test("native Bolo replay runs twice without changing its source, honors limits and rejects malformed files", {
    skip: !REFERENCE && "Set AIGCF_BOLO_ROOT for the browser integration check", timeout: 60000
}, async () => {
    const temp = mkdtempSync(path.join(tmpdir(), "aigcf-replay-test-"));
    try {
        const { Recording } = await import(pathToFileURL(path.resolve(REFERENCE, "../bolo-1986/docs/replay.mjs")));
        const { AtariRandom } = await import(pathToFileURL(path.resolve(REFERENCE, "../bolo-1986/docs/classic.mjs")));
        const random = new AtariRandom(42), recording = new Recording(random);
        for (let tick = 0; tick < 600; tick++) { recording.Tick(random, null, true); recording.Move(tick % 5, -2); }
        const file = path.join(temp, "recording.json"), source = JSON.stringify(recording.data);
        writeFileSync(file, source);
        const result = await AnalyzeBoloReplay(file, { reference: REFERENCE });
        assert.equal(result.report.analyzedTicks, 600);
        assert.equal(result.report.completePlayback, true);
        assert.equal(result.report.trainingReady, false);
        assert.equal(result.report.originalEngineMatch, "unknown");
        assert.equal(readFileSync(file, "utf8"), source);
        const partial = await AnalyzeBoloReplay(file, { reference: REFERENCE, maxTicks: 77 });
        assert.equal(partial.report.analyzedTicks, 77);
        assert.equal(partial.report.completePlayback, false);
        writeFileSync(file, JSON.stringify({ ...recording.data, moves: [[600, 1, 0]] }));
        await assert.rejects(AnalyzeBoloReplay(file, { reference: REFERENCE }), /event/);
    } finally {
        assert.ok(path.resolve(temp).startsWith(path.resolve(tmpdir()) + path.sep));
        rmSync(temp, { recursive: true, force: true });
    }
});
