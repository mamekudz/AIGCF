import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { ValidateSituation, ImportSituationFile, SITUATION_LIMITS, Challenge, Gate, Contract, GROUPS } from "aigcf";
import { Rotation, SPEC, DESCRIPTOR } from "../../examples/rotation.mjs";

const ROOT = new URL("../docs/examples/situations/", import.meta.url);
const INLINE = await readFile(new URL("inline.situation.json", ROOT), "utf8");
const FILE = await readFile(new URL("file.situation.json", ROOT), "utf8");
const REPLAY = await readFile(new URL("rotation.replay.json", ROOT));
const Modify = (_change) => { const value = JSON.parse(INLINE); _change(value); return JSON.stringify(value); };
const Core = () => new Challenge({ adapter: new Rotation(), gate: new Gate(Contract(DESCRIPTOR).registry, { enabled: GROUPS }), now: () => 0 });

test("situation local imports verify and replay the selected second attempt without altering an existing session", async () => {
    const core = Core();
    try {
        const { id: existing } = await core.dispatch("create", SPEC);
        const before = await core.dispatch("export", { id: existing });
        for (const kind of ["inline", "file"]) {
            const imported = await ImportSituationFile(fileURLToPath(new URL(`${kind}.situation.json`, ROOT)), kind === "file" ? { replayPath: fileURLToPath(new URL("rotation.replay.json", ROOT)) } : {});
            assert.equal(imported.replayVerified, false);
            assert.equal(imported.sourceResolved, true);
            assert.deepEqual(imported.replay, JSON.parse(REPLAY));
            assert.equal((await core.dispatch("verify", { replay: imported.replay })).valid, true);
            const { id } = await core.dispatch("create", imported.replay.spec);
            for (const event of imported.replay.log.slice(0, imported.target.logIndex + 1)) {
                await core.dispatch(event.op, event.op === "step" ? { id, inputs: event.inputs } : { id }, event.source);
            }
            const prefix = await core.dispatch("export", { id });
            assert.equal(prefix.log.at(-1).tick, imported.target.tick);
            assert.equal(prefix.result.attempts, 2);
            assert.equal(prefix.final, imported.target.digest.value);
            assert.equal((await core.dispatch("verify", { replay: prefix })).valid, true);
            await core.dispatch("close", { id });
        }
        assert.deepEqual(await core.dispatch("export", { id: existing }), before);
    } finally { await core.close(); }
});

test("situation target rejects ambiguous attempts, non-observe indices, bad ticks and digests", () => {
    for (const change of [
        (_v) => _v.target.attempt = 1,
        (_v) => _v.target.tick = 2,
        (_v) => _v.target.logIndex = 3,
        (_v) => _v.target.logIndex = 100,
        (_v) => _v.target.digest.value = "0".repeat(64),
        (_v) => _v.target.digest.profile = "unknown",
        (_v) => _v.target.extra = true,
    ]) assert.throws(() => ValidateSituation(Modify(change)), /invalid_situation_target/);
});

test("situation strict JSON rejects duplicates, invalid UTF-8, BOM, trailing data, depth and non-finite numbers", () => {
    for (const value of [
        '{"format":1,"format":2}', '{"x":1,"\\u0078":2}', '{"x":{"y":1,"y":2}}',
        '{"x":1e999}', '{"x":9007199254740992}', '{"x":01}', '{"x":1,}', '[1,]', INLINE + '{}', '\ufeff' + INLINE,
        Buffer.from([0xff]), '{"x":"unterminated}',
    ]) assert.throws(() => ValidateSituation(value), /invalid_situation_json/);
    assert.throws(() => ValidateSituation("[".repeat(66) + "0" + "]".repeat(66)), /situation_limit/);
    assert.throws(() => ValidateSituation(" ".repeat(SITUATION_LIMITS.envelopeBytes + 1)), /situation_limit/);
    assert.throws(() => ValidateSituation(INLINE.replace('"format":', '"__proto__":{},"format":')), /invalid_situation/);
    assert.equal({}.polluted, undefined);
});

test("situation rejects unsupported profiles, versions and malformed sources", () => {
    for (const change of [
        (_v) => _v.replay.value = null,
        (_v) => _v.replay.value.version = "99",
        (_v) => _v.replay.value.division.policy = "first",
        (_v) => _v.replay.value.spec.clock = "live",
        (_v) => _v.replay.value.log[0].op = "execute",
    ]) assert.throws(() => ValidateSituation(Modify(change)), /incompatible_replay/);
    assert.throws(() => ValidateSituation(Modify((_v) => _v.format = "future")), /unsupported_situation_format/);
    for (const name of ["../replay.json", "C:replay.json", "a/b", "a\\b", "", "..", "a\0b"]) {
        const value = JSON.parse(FILE);
        value.replay.name = name;
        assert.throws(() => ValidateSituation(JSON.stringify(value)), /invalid_situation/);
    }
});

test("external replay bytes are checked before parsing, with no normalization", () => {
    assert.equal(ValidateSituation(FILE).sourceResolved, false);
    assert.equal(ValidateSituation(FILE, { replayBytes: REPLAY }).sourceResolved, true);
    assert.throws(() => ValidateSituation(FILE, { replayBytes: Buffer.concat([REPLAY, Buffer.from("\n")]) }), /replay_integrity_mismatch/);
    const sameLength = Buffer.from(REPLAY);
    sameLength[0] = 32;
    assert.throws(() => ValidateSituation(FILE, { replayBytes: sameLength }), /replay_integrity_mismatch/);
    const duplicate = Buffer.from('{"x":1,"x":2}');
    const value = JSON.parse(FILE);
    value.replay.bytes = duplicate.length;
    value.replay.sha256 = createHash("sha256").update(duplicate).digest("hex");
    assert.throws(() => ValidateSituation(JSON.stringify(value), { replayBytes: duplicate }), /invalid_situation_json/);
});

test("local import requires explicit paths, rejects HTTPS and honors cancellation and file limits", async (_test) => {
    const dir = await mkdtemp(join(tmpdir(), "aigcf-situation-"));
    _test.after(() => rm(dir, { recursive: true, force: true }));
    const file = join(dir, "situation.json");
    await writeFile(file, FILE);
    await assert.rejects(ImportSituationFile(file), /replay_file_required/);
    await assert.rejects(ImportSituationFile(file, { replayPath: join(dir, "missing.json") }), /replay_source_unavailable/);
    await assert.rejects(ImportSituationFile("relative.json"), /invalid_situation_path/);
    await assert.rejects(ImportSituationFile("\\\\server\\share\\file.json"), /invalid_situation_path/);
    await assert.rejects(ImportSituationFile(dir), /invalid_situation_path/);
    const controller = new AbortController();
    controller.abort();
    await assert.rejects(ImportSituationFile(file, { signal: controller.signal }), { name: "AbortError" });
    await writeFile(file, " ".repeat(SITUATION_LIMITS.envelopeBytes + 1));
    await assert.rejects(ImportSituationFile(file), /situation_limit/);
    const https = await readFile(new URL("https.situation.json", ROOT));
    assert.equal(ValidateSituation(https).sourceResolved, false);
    await writeFile(file, https);
    await assert.rejects(ImportSituationFile(file), /unsupported_situation_source/);
    await writeFile(file, INLINE);
    await assert.rejects(ImportSituationFile(file, { replayPath: "unread.json" }), /unexpected_replay_file/);
});

test("optional snapshot integrity is reported without restore or execution", () => {
    const withSnapshot = (_data) => Modify((_v) => _v.snapshot = { format: "example/checkpoint/1", data: _data });
    const data = { encoding: "base64url", bytes: 3, sha256: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad", value: "YWJj" };
    assert.deepEqual(ValidateSituation(withSnapshot(data)).warnings, ["snapshot_restore_unavailable"]);
    assert.deepEqual(ValidateSituation(withSnapshot({ ...data, value: "YWJj=" })).warnings, ["snapshot_unusable"]);
    assert.deepEqual(ValidateSituation(withSnapshot({ ...data, sha256: "0".repeat(64) })).warnings, ["snapshot_unusable"]);
    assert.throws(() => ValidateSituation(withSnapshot({ ...data, bytes: SITUATION_LIMITS.snapshotBytes + 1 })), /situation_limit/);
});

test("structural import does not claim adapter compatibility or deterministic replay verification", async () => {
    const changed = ValidateSituation(Modify((_v) => _v.replay.value.log[0].inputs[0].rotate = 0));
    assert.equal(changed.replayVerified, false);
    const core = Core();
    try {
        assert.equal((await core.dispatch("verify", { replay: changed.replay })).valid, false);
        const otherEngine = ValidateSituation(Modify((_v) => _v.replay.value.division.engine = "different-build"));
        await assert.rejects(core.dispatch("verify", { replay: otherEngine.replay }), /incompatible_replay/);
    } finally { await core.close(); }
});
