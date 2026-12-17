import { pathToFileURL, fileURLToPath } from "node:url";
import { resolve, isAbsolute, join } from "node:path";
import { mkdirSync, writeFileSync } from "node:fs";
import { parseArgs, isDeepStrictEqual } from "node:util";
import { Challenge, Contract, Gate, PRACTICE } from "../../src/index.mjs";
import { ProcessAgent } from "../../src/process-agent.mjs";
import { ReplayComparable } from "./bolo-reference.mjs";
const ROOT = fileURLToPath(new URL("../../", import.meta.url));

export async function BoloProcess({ reference: _reference = process.env.AIGCF_BOLO_ROOT,
    python: _python = process.env.AIGCF_PYTHON, signal: _signal } = {}) {
    if (!_reference || !isAbsolute(_reference)) throw new Error("absolute_bolo_reference_required");
    if (!_python || !isAbsolute(_python)) throw new Error("absolute_python_executable_required");
    const { Bolo } = await import(pathToFileURL(join(_reference, "engine.mjs")));
    const { descriptor } = await import(pathToFileURL(join(_reference, "schema.mjs")));
    const contract = Contract(descriptor), replays = [];
    for (let attempt = 0; attempt < 2; attempt++) {
        const adapter = new Bolo();
        const challenge = new Challenge({ adapter, gate: new Gate(contract.registry, { enabled: [...PRACTICE, "research"] }) });
        const agent = new ProcessAgent({ command: _python, args: ["-B", "-u", join(ROOT, "dev/pilots/bolo-reference/process-bot.py")],
            profile: "bolo-tracking/1", validate: (_action) => { adapter.validateInputs([_action]); }, timeoutMs: 10000, maxBytes: 1048576 });
        const Stop = () => { void agent.Stop(); };
        _signal?.addEventListener("abort", Stop, { once: true });
        try {
            if (_signal?.aborted) throw new Error("process_run_aborted");
            await agent.Start();
            const { id } = await challenge.dispatch("create", { game: "bolo", generation: "bolo-classic", bank: "original",
                platform: "atari-st-mono", level: 1, seed: 7, mode: "research", participant: "bot", control: "reactive",
                discipline: "simulation-time", policy: "practice", agent: { method: "classical", botVersion: "1.0.0",
                    rulesVersion: "tracking-1", study: "retry", trainingSet: "original/1/7", checkpoint: "tracking-1" } });
            for (let step = 0; step < 480; step++) {
                const observation = await challenge.dispatch("observe", { id });
                const action = await agent.Request(observation, { episode: id });
                if (_signal?.aborted) throw new Error("process_run_aborted");
                const result = await challenge.dispatch("step", { id, inputs: [action] });
                if (result.status !== "running") break;
            }
            const replay = await challenge.dispatch("export", { id });
            const verification = await challenge.dispatch("verify", { replay });
            if (!verification.valid) throw new Error("process_replay_failed");
            replays.push(replay);
        } finally {
            _signal?.removeEventListener("abort", Stop);
            await agent.Stop();
            await challenge.close();
        }
    }
    if (!isDeepStrictEqual(...replays.map(ReplayComparable))) throw new Error("process_repeat_differs");
    const output = join(ROOT, ".local/bolo-process");
    mkdirSync(output, { recursive: true });
    replays.forEach((_replay, _index) => writeFileSync(join(output, `replay-${_index + 1}.json`), JSON.stringify(_replay, null, 2) + "\n"));
    const result = { verified: true, reproducible: true, transport: "aigcf-process/1", result: replays[0].result };
    writeFileSync(join(output, "result.json"), JSON.stringify(result, null, 2) + "\n");
    return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    const { values } = parseArgs({ options: { python: { type: "string" }, reference: { type: "string" } } });
    const controller = new AbortController();
    const Stop = () => controller.abort();
    process.on("SIGINT", Stop); process.on("SIGTERM", Stop);
    try { console.log(JSON.stringify(await BoloProcess({ ...values, signal: controller.signal }), null, 2)); }
    catch (_error) { console.error(_error.message); process.exitCode = 1; }
    finally { process.removeListener("SIGINT", Stop); process.removeListener("SIGTERM", Stop); }
}
