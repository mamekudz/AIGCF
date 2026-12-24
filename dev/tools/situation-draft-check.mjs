// Documentation fixture check, not a public situation parser or importer.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { Challenge, Gate, Contract, GROUPS, Hash } from "aigcf";
import { Rotation, SPEC, DESCRIPTOR } from "../../examples/rotation.mjs";

const ROOT = new URL("../docs/examples/situations/", import.meta.url);
const FORMAT = "aigcf-situation/1-draft.1";
const SHA = (_bytes) => createHash("sha256").update(_bytes).digest("hex");
const CORE = () => new Challenge({
    adapter: new Rotation(),
    gate: new Gate(Contract(DESCRIPTOR).registry, { enabled: GROUPS }),
    now: () => 0,
});

if (process.argv.includes("--write")) {
    const core = CORE();
    try {
        const { id } = await core.dispatch("create", SPEC);
        await core.dispatch("step", { id, inputs: [{ ticks: 1, rotate: -1 }] });
        await core.dispatch("observe", { id });
        await core.dispatch("reset", { id });
        await core.dispatch("step", { id, inputs: [{ ticks: 1, rotate: 0 }] });
        await core.dispatch("observe", { id });
        const targetIndex = 4;
        await core.dispatch("step", { id, inputs: [{ ticks: 1, rotate: 1 }] });
        await core.dispatch("observe", { id });
        const replay = await core.dispatch("export", { id });
        const bytes = Buffer.from(JSON.stringify(replay, null, 2) + "\n");
        const target = {
            attempt: 2, tick: 1, logIndex: targetIndex,
            digest: { profile: "aigcf-observation-json/0.2.0", value: replay.log[targetIndex].digest },
        };
        const sources = {
            inline: { kind: "inline", value: replay },
            file: { kind: "file", name: "rotation.replay.json", bytes: bytes.length, sha256: SHA(bytes) },
            https: { kind: "https", url: "https://example.org/rotation.replay.json", bytes: bytes.length, sha256: SHA(bytes) },
        };
        await mkdir(ROOT, { recursive: true });
        await writeFile(new URL("rotation.replay.json", ROOT), bytes);
        for (const [name, replaySource] of Object.entries(sources)) {
            await writeFile(new URL(`${name}.situation.json`, ROOT), JSON.stringify({ format: FORMAT, replay: replaySource, target }, null, 2) + "\n");
        }
    } finally {
        await core.close();
    }
}

const bytes = await readFile(new URL("rotation.replay.json", ROOT));
const replay = JSON.parse(bytes);
let checks = 0;
function CheckTarget(_situation) {
    const target = _situation.target;
    const event = replay.log[target.logIndex];
    assert.equal(event.op, "observe");
    assert.equal(target.attempt, 1 + replay.log.slice(0, target.logIndex).filter((_event) => _event.op === "reset").length);
    assert.equal(target.tick, event.tick);
    assert.equal(target.digest.profile, "aigcf-observation-json/0.2.0");
    assert.equal(target.digest.value, event.digest);
}
for (const name of ["inline", "file", "https"]) {
    const situation = JSON.parse(await readFile(new URL(`${name}.situation.json`, ROOT), "utf8"));
    assert.equal(situation.format, FORMAT);
    if (name === "inline") assert.deepEqual(situation.replay.value, replay);
    else {
        assert.equal(situation.replay.bytes, bytes.length);
        assert.equal(situation.replay.sha256, SHA(bytes));
    }
    CheckTarget(situation);
    const encoded = Buffer.from(JSON.stringify(situation)).toString("base64url");
    assert.deepEqual(JSON.parse(Buffer.from(encoded, "base64url")), situation);
    const core = CORE();
    try {
        assert.equal((await core.dispatch("verify", { replay })).valid, true);
        const { id } = await core.dispatch("create", replay.spec);
        for (const event of replay.log.slice(0, situation.target.logIndex + 1)) {
            const args = event.op === "step" ? { id, inputs: event.inputs } : { id };
            await core.dispatch(event.op, args, event.source);
        }
        const prefix = await core.dispatch("export", { id });
        assert.equal(prefix.log.at(-1).tick, situation.target.tick);
        assert.equal(prefix.final, situation.target.digest.value);
        assert.equal((await core.dispatch("verify", { replay: prefix })).valid, true);
        const wrongAttempt = structuredClone(situation);
        wrongAttempt.target.attempt = 1;
        assert.throws(() => CheckTarget(wrongAttempt));
        const wrongIndex = structuredClone(situation);
        wrongIndex.target.logIndex = 3;
        assert.throws(() => CheckTarget(wrongIndex));
        const wrongDigest = structuredClone(situation);
        wrongDigest.target.digest.value = "0".repeat(64);
        assert.throws(() => CheckTarget(wrongDigest));
        const changed = structuredClone(replay);
        changed.log[0].inputs[0].rotate = 0;
        assert.equal((await core.dispatch("verify", { replay: changed })).valid, false);
        checks++;
    } finally {
        await core.close();
    }
}
assert.notEqual(SHA(Buffer.concat([bytes, Buffer.from("\n")])), SHA(bytes));
assert.equal(SHA(Buffer.from("YWJj", "base64url")), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
assert.equal(Hash({ grid: [[[0]]] }), replay.log[4].digest);
console.log(`${checks} draft examples checked: replay verification, target replay, reset disambiguation, negative cases, byte hashes and base64url. HTTPS metadata only; no network or snapshot restore tested.`);
