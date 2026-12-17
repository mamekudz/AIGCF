import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { BoloReference, ReplayComparable } from "../tools/bolo-reference.mjs";
import { ROOT } from "../tools/core.mjs";
import { steer } from "../pilots/bolo-native/rules.mjs";

test("Python example matches the frozen tracking policy including JavaScript rounding", () => {
    const observations = Array.from({ length: 240 }, (_unused, _index) => ({
        tick: _index * 4,
        research: { ball: { x: (_index * 37) % 640, y: (_index * 11) % 400, vx: _index % 13 - 6 },
            paddle: { x: (_index * 29) % 640, y: (_index * 7) % 400 } },
    }));
    const script = [
        "import importlib.util, json, sys",
        "spec = importlib.util.spec_from_file_location('bot', sys.argv[1])",
        "bot = importlib.util.module_from_spec(spec)",
        "spec.loader.exec_module(bot)",
        "print(json.dumps({'actions': [bot.Action(row) for row in json.load(sys.stdin)], 'rounding': [bot._Clamp(x) for x in [-1.5, -0.5, 0.5, 1.5]]}))",
    ].join("\n");
    const child = spawnSync(process.env.AIGCF_PYTHON || (process.platform === "win32" ? "python" : "python3"),
        ["-B", "-c", script, path.join(ROOT, "dev/pilots/bolo-reference/bot.py")], {
            encoding: "utf8", windowsHide: true, input: JSON.stringify(observations), timeout: 10000,
            env: { ...process.env, PYTHONPATH: path.join(ROOT, "python"), PYTHONNOUSERSITE: "1" },
        });
    assert.equal(child.status, 0, child.error?.message || child.stderr);
    const result = JSON.parse(child.stdout);
    // REST JSON normalizes JavaScript's negative zero to zero.
    assert.deepEqual(result.actions, JSON.parse(JSON.stringify(observations.map((_row) => steer(_row)))));
    assert.deepEqual(result.rounding, [-1, 0, 1, 2]);
});

test("reference comparison ignores only wall time and rejects changed game evidence", () => {
    const first = { elapsedMs: 15, log: [{ atMs: 5, op: "step", inputs: [{ ticks: 4, dx: 1 }] }], result: { ticks: 4 }, final: "hash" };
    const second = structuredClone(first);
    second.elapsedMs = 40;
    second.log[0].atMs = 20;
    assert.deepEqual(ReplayComparable(first), ReplayComparable(second));
    second.log[0].inputs[0].dx = 2;
    assert.notDeepEqual(ReplayComparable(first), ReplayComparable(second));
    assert.equal(first.log[0].atMs, 5);
});

test("reference command requires an explicit game directory", async () => {
    await assert.rejects(BoloReference({ reference: "" }), /AIGCF_BOLO_ROOT/);
});

test("real Bolo Python run repeats, verifies saved replays and rejects tampering", {
    skip: !process.env.AIGCF_BOLO_ROOT && "Set AIGCF_BOLO_ROOT for the Bolo Python reference run", timeout: 120000,
}, async () => {
    const run = await BoloReference();
    assert.equal(run.verified, true);
    assert.equal(run.reproducible, true);
    assert.ok(run.result.ticks > 0);
    const _Read = (_file) => JSON.parse(readFileSync(path.join(run.directory, _file), "utf8"));
    const manifest = _Read("manifest.json");
    for (const [file, hash] of Object.entries(manifest.hashes)) {
        assert.equal(createHash("sha256").update(readFileSync(path.join(run.directory, file))).digest("hex"), hash);
    }
    const replay = _Read("replay.json");
    assert.deepEqual(ReplayComparable(replay), ReplayComparable(_Read("repeat-replay.json")));
    const replayFile = path.join(run.directory, "replay.json");
    assert.equal((await BoloReference({ verify: replayFile })).verification.valid, true);
    replay.result.ticks++;
    const tampered = path.join(run.directory, "tampered.json");
    writeFileSync(tampered, JSON.stringify(replay));
    await assert.rejects(BoloReference({ verify: tampered }), /python_reference_failed/);
    await assert.rejects(BoloReference({ python: path.join(run.directory, "missing-python") }), /AIGCF_PYTHON/);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 250);
    try { await assert.rejects(BoloReference({ signal: controller.signal }), /stopped|gestoppt|beendet/); }
    finally { clearTimeout(timer); }
    const limited = await BoloReference({ steps: 2 });
    assert.equal(limited.stopReason, "step_limit");
    assert.equal(limited.result.solved, false);
    assert.equal(limited.result.ticks, 8);
});
