import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs, isDeepStrictEqual } from "node:util";
import { Contract, Gate, Listen, PRACTICE } from "../../src/index.mjs";
import { ROOT, Exclusive, Version } from "./core.mjs";

const BOT = path.join(ROOT, "dev/pilots/bolo-reference/bot.py");
const _Hash = (_value) => createHash("sha256").update(_value).digest("hex");

// Only wall-clock measurements are excluded. Inputs, observation hashes and results remain.
export function ReplayComparable(_replay) {
    const replay = structuredClone(_replay);
    delete replay.elapsedMs;
    for (const event of replay.log) delete event.atMs;
    return replay;
}

async function _Python(_url, _args, _signal, _python) {
    return new Promise((_resolve, _reject) => {
        const child = spawn(_python, ["-B", "-u", BOT, "--url", _url, ..._args], {
            windowsHide: true,
            env: { ...process.env, PYTHONPATH: path.join(ROOT, "python"), PYTHONNOUSERSITE: "1", PYTHONUTF8: "1" },
            stdio: ["ignore", "pipe", "pipe"],
        });
        let output = "", errors = "", failure;
        const _Stop = (_error) => { failure ??= _error; child.kill(); };
        const _Abort = () => _Stop(new Error('The reference run was stopped.<context="build message"/>'.i18xTrans()));
        const timer = setTimeout(() => _Stop(new Error('The Python reference run exceeded 120 seconds.<context="build message"/>'.i18xTrans())), 120000);
        _signal?.addEventListener("abort", _Abort, { once: true });
        if (_signal?.aborted) _Abort();
        child.stdout.on("data", (_chunk) => {
            output += _chunk;
            if (Buffer.byteLength(output) > 8 * 1024 * 1024) _Stop(new Error("python_output_limit"));
        });
        child.stderr.on("data", (_chunk) => { errors = (errors + _chunk).slice(-8192); });
        child.on("error", (_error) => {
            failure = new Error('Python 3.10 or later is required; set AIGCF_PYTHON to its executable.<context="build message"/>'.i18xTrans(), { cause: _error });
        });
        child.on("close", (_code) => {
            clearTimeout(timer);
            _signal?.removeEventListener("abort", _Abort);
            if (failure) return _reject(failure);
            if (_code !== 0) return _reject(new Error(errors || "python_reference_failed"));
            try { _resolve(JSON.parse(output)); } catch (_error) { _reject(_error); }
        });
    });
}

export async function BoloReference({ reference: _reference = process.env.AIGCF_BOLO_ROOT,
    verify: _verify, steps: _steps = 480, signal: _signal,
    python: _python = process.env.AIGCF_PYTHON || (process.platform === "win32" ? "python" : "python3") } = {}) {
    if (!_reference || !path.isAbsolute(_reference) || !existsSync(path.join(_reference, "engine.mjs"))) {
        throw new Error('Set AIGCF_BOLO_ROOT to the absolute Bolo ai-challenge directory.<context="build message"/>'.i18xTrans());
    }
    if (!Number.isInteger(_steps) || _steps < 1 || _steps > 480) throw new Error("invalid_steps");
    if (_signal?.aborted) throw new Error("reference_aborted");
    const { Bolo } = await import(pathToFileURL(path.join(_reference, "engine.mjs")));
    const { descriptor } = await import(pathToFileURL(path.join(_reference, "schema.mjs")));
    const contract = Contract(descriptor);
    // This local command explicitly enables the privileged practice policy's observations.
    const service = await Listen({ adapter: new Bolo(), api: contract.api,
        gate: new Gate(contract.registry, { enabled: [...PRACTICE, "research"] }) });
    try {
        if (_verify) return await _Python(service.url, ["--verify", path.resolve(_verify)], _signal, _python);
        const first = await _Python(service.url, ["--steps", String(_steps)], _signal, _python);
        const second = await _Python(service.url, ["--steps", String(_steps)], _signal, _python);
        if (!first.verification.valid || !second.verification.valid) throw new Error("replay_verification_failed");
        const reproducible = isDeepStrictEqual(ReplayComparable(first.replay), ReplayComparable(second.replay));
        const base = path.join(ROOT, ".local/bolo-reference");
        mkdirSync(base, { recursive: true });
        const directory = mkdtempSync(path.join(base, "run-"));
        const artifacts = { "replay.json": first.replay, "repeat-replay.json": second.replay,
            "result.json": first.result, "verification.json": { first: first.verification, repeat: second.verification } };
        const hashes = {};
        for (const [file, value] of Object.entries(artifacts)) {
            const text = JSON.stringify(value, null, 2) + "\n";
            writeFileSync(path.join(directory, file), text);
            hashes[file] = _Hash(text);
        }
        const manifest = { format: "aigcf-bolo-reference/1", aigcf: Version(), protocol: first.replay.version,
            node: process.version, zlib: process.versions.zlib, python: first.python,
            platform: process.platform, architecture: process.arch, engine: first.replay.division.engine,
            botSha256: _Hash(readFileSync(BOT)), steps: _steps, spec: first.replay.spec,
            stopReason: first.stopReason, verified: true, reproducible, hashes };
        writeFileSync(path.join(directory, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
        if (!reproducible) throw new Error('The repeated game run differs; inspect <directory/>.<context="build message"/>'.i18xTrans({ directory }));
        return { directory, verified: true, reproducible, stopReason: first.stopReason, result: first.result };
    } finally {
        await service.close();
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    const controller = new AbortController();
    const _Stop = () => controller.abort();
    process.on("SIGINT", _Stop);
    process.on("SIGTERM", _Stop);
    try {
        const { values } = parseArgs({ options: { verify: { type: "string" }, steps: { type: "string", default: "480" } } });
        const result = await Exclusive(() => BoloReference({ verify: values.verify, steps: Number(values.steps), signal: controller.signal }));
        console.log(JSON.stringify(result, null, 2));
    } catch (_error) {
        console.error(_error.message);
        process.exitCode = controller.signal.aborted ? 130 : 1;
    } finally {
        process.removeListener("SIGINT", _Stop);
        process.removeListener("SIGTERM", _Stop);
    }
}
