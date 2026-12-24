import { createHash } from "node:crypto";
import { check } from "./validation.mjs";
import { PROTOCOL_VERSION } from "./protocol-version.mjs";
import { ParseSituationJson } from "./situation-json.mjs";

export const SITUATION_FORMAT = "aigcf-situation/1-draft.1";
export const SITUATION_LIMITS = Object.freeze({ envelopeBytes: 2 * 1024 * 1024, replayBytes: 16 * 1024 * 1024, snapshotBytes: 1024 * 1024 });
const DIGEST_PROFILE = "aigcf-observation-json/0.2.0";
const HASH = /^[a-f0-9]{64}$/;
const ObjectValue = (_value) => _value !== null && typeof _value === "object" && !Array.isArray(_value);
const Natural = (_value) => Number.isSafeInteger(_value) && _value >= 0;
const Sha256 = (_bytes) => createHash("sha256").update(_bytes).digest("hex");

function Fields(_value, _required, _optional = [], _error = "invalid_situation") {
    check(ObjectValue(_value), _error);
    check(_required.every((_key) => Object.hasOwn(_value, _key)), _error);
    check(Object.keys(_value).every((_key) => _required.includes(_key) || _optional.includes(_key)), _error);
}

function Target(_target, _replay) {
    const error = "invalid_situation_target";
    Fields(_target, ["attempt", "tick", "logIndex", "digest"], [], error);
    check(Natural(_target.attempt) && _target.attempt > 0 && Natural(_target.tick) && Natural(_target.logIndex), error);
    Fields(_target.digest, ["profile", "value"], [], error);
    check(_target.digest.profile === DIGEST_PROFILE && typeof _target.digest.value === "string" && HASH.test(_target.digest.value), error);
    if (!_replay) return;
    const event = _replay.log[_target.logIndex];
    check(event?.op === "observe" && event.tick === _target.tick && event.digest === _target.digest.value, error);
    const attempt = 1 + _replay.log.slice(0, _target.logIndex).filter((_event) => _event.op === "reset").length;
    check(attempt === _target.attempt, error);
}

function Replay(_replay) {
    const error = "incompatible_replay";
    Fields(_replay, ["version", "division", "spec", "log", "result", "elapsedMs", "final"], [], error);
    check(_replay.version === PROTOCOL_VERSION && ObjectValue(_replay.division) && ObjectValue(_replay.spec) && ObjectValue(_replay.result), error);
    const division = _replay.division;
    check(division.clock === "steps" && division.policy === "practice" && division.split === "public-practice", error);
    check((_replay.spec.clock ?? "steps") === "steps" && (_replay.spec.policy ?? "practice") === "practice", error);
    check(["game", "engine", "renderer"].every((_key) => typeof division[_key] === "string" && division[_key].length > 0), error);
    check(Array.isArray(_replay.log) && Natural(_replay.elapsedMs) && typeof _replay.final === "string" && HASH.test(_replay.final), error);
    let previousMs = 0;
    for (const event of _replay.log) {
        check(ObjectValue(event) && ["step", "reset", "observe"].includes(event.op) && Natural(event.tick) && Natural(event.atMs) && event.atMs >= previousMs, error);
        check(event.op !== "step" || Array.isArray(event.inputs), error);
        check(event.op !== "observe" || (typeof event.digest === "string" && HASH.test(event.digest)), error);
        previousMs = event.atMs;
    }
    check(_replay.elapsedMs >= previousMs, error);
}

function Snapshot(_snapshot) {
    Fields(_snapshot, ["format", "data"]);
    check(typeof _snapshot.format === "string" && _snapshot.format.length > 0, "invalid_situation");
    Fields(_snapshot.data, ["encoding", "bytes", "sha256", "value"]);
    const data = _snapshot.data;
    check(Natural(data.bytes) && typeof data.value === "string", "invalid_situation");
    check(data.bytes <= SITUATION_LIMITS.snapshotBytes && data.value.length <= Math.ceil(SITUATION_LIMITS.snapshotBytes * 4 / 3), "situation_limit");
    if (data.encoding !== "base64url" || typeof data.sha256 !== "string" || !HASH.test(data.sha256) || !/^[A-Za-z0-9_-]*$/.test(data.value)) return "snapshot_unusable";
    const bytes = Buffer.from(data.value, "base64url");
    if (bytes.toString("base64url") !== data.value || bytes.length !== data.bytes || Sha256(bytes) !== data.sha256) return "snapshot_unusable";
    return "snapshot_restore_unavailable";
}

/** Validate JSON bytes/text and optionally resolve selected local replay bytes. Never executes a replay. */
export function ValidateSituation(_input, _options = {}) {
    Fields(_options, [], ["replayBytes"]);
    const situation = ParseSituationJson(_input, SITUATION_LIMITS.envelopeBytes);
    check(situation?.format === SITUATION_FORMAT, "unsupported_situation_format");
    Fields(situation, ["format", "replay", "target"], ["snapshot"]);
    const source = situation.replay;
    check(ObjectValue(source), "invalid_situation");
    let replay = null;
    if (source.kind === "inline") {
        Fields(source, ["kind", "value"]);
        check(_options.replayBytes === undefined, "unexpected_replay_file");
        replay = source.value;
    } else {
        check(source.kind === "file" || source.kind === "https", "unsupported_situation_source");
        Fields(source, ["kind", source.kind === "file" ? "name" : "url", "bytes", "sha256"]);
        check(Natural(source.bytes) && typeof source.sha256 === "string" && HASH.test(source.sha256), "invalid_situation");
        check(source.bytes <= SITUATION_LIMITS.replayBytes, "situation_limit");
        if (source.kind === "file") {
            check(typeof source.name === "string" && source.name.length > 0 && !/[\\/:\x00-\x1f]/.test(source.name) && !source.name.includes("..") && source.name !== ".", "invalid_situation");
        } else {
            let url;
            try { url = new URL(source.url); } catch { check(false, "invalid_situation"); }
            check(typeof source.url === "string" && url.protocol === "https:" && !url.username && !url.password && !url.hash, "invalid_situation");
            check(_options.replayBytes === undefined, "unsupported_situation_source");
        }
        if (_options.replayBytes !== undefined) {
            check(_options.replayBytes instanceof Uint8Array, "invalid_situation_json");
            const bytes = _options.replayBytes;
            check(bytes.byteLength <= SITUATION_LIMITS.replayBytes, "situation_limit");
            check(bytes.byteLength === source.bytes && Sha256(bytes) === source.sha256, "replay_integrity_mismatch");
            replay = ParseSituationJson(bytes, SITUATION_LIMITS.replayBytes);
        }
    }
    if (source.kind === "inline" || _options.replayBytes !== undefined) Replay(replay);
    Target(situation.target, replay);
    const warnings = situation.snapshot === undefined ? [] : [Snapshot(situation.snapshot)];
    return { situation, replay, target: situation.target, sourceResolved: replay !== null, replayVerified: false, warnings };
}
