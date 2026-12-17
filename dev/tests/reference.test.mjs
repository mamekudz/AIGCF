import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { Challenge, Gate, Contract, PRACTICE, PracticeReport } from "aigcf";
import { Listen, Proxy } from "aigcf";
import { SoloClock } from "aigcf";
import { Rotation, SPEC, DESCRIPTOR } from "./fixtures/rotation.mjs";
import { PythonProcess, PythonResult } from "./fixtures/python-process.mjs";

const REFERENCE = process.env.AIGCF_REFERENCE_ROOT;
if (!REFERENCE) throw new Error("Set AIGCF_REFERENCE_ROOT to the existing OxydClassics/ai-challenge directory.");
const _Import = (_file) => import(pathToFileURL(path.resolve(REFERENCE, _file)));
const ORIGINAL = await _Import("core.mjs");
const ORIGINAL_GATE = await _Import("gate.mjs");
const ORIGINAL_CONTRACT = await _Import("contract.mjs");

test(
    "migrated timing retains existing Oxyd adapter measurements and replay results",
    { timeout: 60000 },
    async (_test) => {
        const { Oxyd } = await _Import("engine.mjs");
        const { descriptor } = await _Import("schema.mjs");
        const core = new Challenge({
            adapter: new Oxyd(),
            gate: new Gate(Contract({ ...descriptor, heatmap: false }).registry, { enabled: PRACTICE }),
        });
        const original = new ORIGINAL.Challenge({
            adapter: new Oxyd(),
            gate: new ORIGINAL_GATE.Gate(ORIGINAL_CONTRACT.contract(descriptor).registry, {
                enabled: ORIGINAL_GATE.practice,
            }),
        });
        _test.after(async () => {
            await core.close();
            await original.close();
        });
        const { id } = await core.dispatch("create", {
            bank: "magnum",
            platform: "dos-vga",
            level: 20,
            seed: 15,
            mode: "human",
        });
        await core.dispatch("step", { id, atTick: 2, inputs: [{ ticks: 3 }] });
        await core.dispatch("reset", { id });
        const timing = await core.dispatch("timing", { id });
        assert.equal(timing.ticks, 5);
        assert.equal(timing.attemptRealMs.length, 2);
        assert.ok(timing.realMs >= 0);
        assert.ok(timing.events.every((_event) => Number.isFinite(_event.realMs)));
        assert.equal(
            (await original.dispatch("verify", { replay: await core.dispatch("export", { id }) })).valid,
            true,
        );
    },
);

test(
    "Bolo realtime wrapper uses the common clock and original replay verifier",
    {
        skip: !process.env.AIGCF_BOLO_ROOT && "Set AIGCF_BOLO_ROOT to include the real Bolo adapter.",
    },
    async (_test) => {
        const root = process.env.AIGCF_BOLO_ROOT;
        const { Bolo } = await import(pathToFileURL(path.resolve(root, "engine.mjs")));
        const { descriptor } = await import(pathToFileURL(path.resolve(root, "schema.mjs")));
        class TimedBolo extends Bolo {
            clock = {
                neutral: (_ticks) => ({ ticks: _ticks }),
                slice: (_input, _offset, _ticks) => ({ ..._input, ticks: _ticks }),
            };
            capabilities(_research) {
                return { ...super.capabilities(_research), clock: ["steps", "realtime"] };
            }
        }
        let ms = 0;
        class ManualChallenge extends Challenge {
            startClock(_id, _run) {
                _run.clock = new SoloClock(_run, this.now);
            }
        }
        const core = new ManualChallenge({
            adapter: new TimedBolo(),
            now: () => ms,
            gate: new Gate(Contract({ ...descriptor, timing: true, realtime: true }).registry, { enabled: PRACTICE }),
        });
        const original = new ORIGINAL.Challenge({
            adapter: new TimedBolo(),
            gate: new ORIGINAL_GATE.Gate(ORIGINAL_CONTRACT.contract(descriptor).registry, {
                enabled: ORIGINAL_GATE.practice,
            }),
        });
        _test.after(async () => {
            await core.close();
            await original.close();
        });
        const session = await core.dispatch("create", {
            bank: "original",
            platform: "atari-st-mono",
            level: 1,
            seed: 7,
            mode: "human",
            clock: "realtime",
        });
        await core.dispatch("step", { id: session.id, inputs: [{ ticks: 3, dx: 1 }] });
        ms = Math.ceil(3000 / session.hz);
        const timing = await core.dispatch("timing", { id: session.id });
        assert.equal(timing.ticks, 3);
        assert.equal(
            (await original.dispatch("verify", { replay: await core.dispatch("export", { id: session.id }) })).valid,
            true,
        );
    },
);

test(
    "Python clients interoperate with both the original and migrated REST service",
    { timeout: 20000 },
    async (_test) => {
        const { listen } = await _Import("transport.mjs");
        const contract = Contract(DESCRIPTOR);
        const oldContract = ORIGINAL_CONTRACT.contract(DESCRIPTOR);
        const migrated = await Listen({
            adapter: new Rotation(),
            api: contract.api,
            gate: new Gate(contract.registry, { enabled: PRACTICE }),
        });
        const original = await listen({
            adapter: new Rotation(),
            api: oldContract.api,
            gate: new ORIGINAL_GATE.Gate(oldContract.registry, { enabled: ORIGINAL_GATE.practice }),
        });
        _test.after(async () => {
            await migrated.close();
            await original.close();
        });
        for (const [service, root] of [
            [migrated, path.resolve(REFERENCE, "python")],
            [original, undefined],
        ]) {
            const child = PythonProcess(service.url, "smoke", [], root);
            _test.after(() => child.kill());
            assert.match((await PythonResult(child)).output, /python-smoke-ok/);
        }
    },
);

test(
    "original and migrated WebSocket proxies interoperate with both local services",
    { timeout: 10000 },
    async (_test) => {
        const { listen } = await _Import("transport.mjs");
        const { proxy } = await _Import("proxy.mjs");
        const contract = Contract(DESCRIPTOR);
        const originalContract = ORIGINAL_CONTRACT.contract(DESCRIPTOR);
        const migrated = await Listen({
            adapter: new Rotation(),
            api: contract.api,
            gate: new Gate(contract.registry, { enabled: PRACTICE }),
        });
        const original = await listen({
            adapter: new Rotation(),
            api: originalContract.api,
            gate: new ORIGINAL_GATE.Gate(originalContract.registry, { enabled: ORIGINAL_GATE.practice }),
        });
        _test.after(async () => {
            await migrated.close();
            await original.close();
        });
        for (const [service, factory] of [
            [migrated, proxy],
            [original, Proxy],
        ]) {
            const client = factory(Number(new URL(service.url).port));
            try {
                const { id } = await client.dispatch("create", SPEC);
                assert.equal((await client.dispatch("step", { id, inputs: [{ rotate: 1, ticks: 1 }] })).status, "won");
                const replay = await client.dispatch("export", { id });
                const response = await fetch(service.url + "/verify", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ replay }),
                });
                assert.equal((await response.json()).valid, true);
            } finally {
                await client.close();
            }
        }
    },
);

test("approved game integration files match their recorded hashes", () => {
    const provenance = JSON.parse(readFileSync(new URL("../migration-source.json", import.meta.url)));
    for (const [file, digest] of Object.entries(provenance.integratedFiles ?? provenance.files)) {
        assert.equal(
            createHash("sha256")
                .update(readFileSync(path.resolve(REFERENCE, file)))
                .digest("hex"),
            digest,
            file,
        );
    }
});

test("shared operation metadata and output schemas match the existing reference", () => {
    const original = ORIGINAL_CONTRACT.contract(DESCRIPTOR);
    const migrated = Contract(DESCRIPTOR);
    assert.deepEqual(Object.keys(migrated.registry), Object.keys(original.registry));
    for (const [name, entry] of Object.entries(migrated.registry)) {
        for (const key of ["method", "path", "group", "risk", "profiles", "version", "undo", "requires", "output"]) {
            // Replay schemas intentionally narrow the supported clock to steps.
            const expected = JSON.parse(
                JSON.stringify(original.registry[name][key]).replaceAll('["steps","realtime"]', '["steps"]'),
            );
            assert.deepEqual(entry[key], expected, name + ": " + key);
        }
    }
});

test("replays cross-verify in both directions against the original Challenge", async (_test) => {
    const original = new ORIGINAL.Challenge({
        adapter: new Rotation(),
        gate: new ORIGINAL_GATE.Gate(ORIGINAL_CONTRACT.contract(DESCRIPTOR).registry, {
            enabled: ORIGINAL_GATE.practice,
        }),
    });
    const migrated = new Challenge({
        adapter: new Rotation(),
        gate: new Gate(Contract(DESCRIPTOR).registry, { enabled: PRACTICE }),
    });
    _test.after(async () => {
        await migrated.close();
        await original.close();
    });
    for (const [producer, consumer] of [
        [original, migrated],
        [migrated, original],
    ]) {
        const { id } = await producer.dispatch("create", SPEC);
        await producer.dispatch("observe", { id });
        await producer.dispatch("step", { id, inputs: [{ ticks: 1, rotate: -1 }] });
        await producer.dispatch("reset", { id });
        await producer.dispatch("step", { id, inputs: [{ ticks: 1, rotate: 1 }] });
        const replay = await producer.dispatch("export", { id });
        assert.equal((await consumer.dispatch("verify", { replay })).valid, true);
        assert.deepEqual(await PracticeReport(migrated, replay), await original.dispatch("report", { replay }));
        await producer.dispatch("close", { id });
    }
});

test(
    "existing Bolo adapter runs unchanged on AIGCF and produces reference-compatible replays",
    {
        skip: !process.env.AIGCF_BOLO_ROOT && "Set AIGCF_BOLO_ROOT to include the real Bolo adapter.",
    },
    async (_test) => {
        const root = process.env.AIGCF_BOLO_ROOT;
        const { Bolo } = await import(pathToFileURL(path.resolve(root, "engine.mjs")));
        const { descriptor } = await import(pathToFileURL(path.resolve(root, "schema.mjs")));
        const core = new Challenge({
            adapter: new Bolo(),
            gate: new Gate(Contract(descriptor).registry, { enabled: PRACTICE }),
        });
        const original = new ORIGINAL.Challenge({
            adapter: new Bolo(),
            gate: new ORIGINAL_GATE.Gate(ORIGINAL_CONTRACT.contract(descriptor).registry, {
                enabled: ORIGINAL_GATE.practice,
            }),
        });
        _test.after(async () => {
            await core.close();
            await original.close();
        });
        const { id } = await core.dispatch("create", {
            bank: "original",
            platform: "atari-st-mono",
            level: 1,
            seed: 7,
            mode: "reasoning",
        });
        await core.dispatch("step", { id, atTick: 2, inputs: [{ ticks: 3 }] });
        await core.dispatch("observe", { id });
        await core.dispatch("reset", { id });
        const replay = await core.dispatch("export", { id });
        assert.equal(replay.result.ticks, 5);
        assert.equal(replay.result.attempts, 2);
        assert.equal((await original.dispatch("verify", { replay })).valid, true);
        assert.deepEqual(await PracticeReport(core, replay), await original.dispatch("report", { replay }));
        const contract = Contract(descriptor);
        const service = await Listen({
            adapter: new Bolo(),
            gate: new Gate(contract.registry, { enabled: PRACTICE }),
            api: contract.api,
        });
        const client = Proxy(Number(new URL(service.url).port));
        try {
            const created = await fetch(service.url + "/sessions", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(replay.spec),
            });
            const session = await created.json();
            await client.dispatch("step", { id: session.id, inputs: [{ ticks: 3 }] });
            const exported = await client.dispatch("export", { id: session.id });
            assert.equal((await original.dispatch("verify", { replay: exported })).valid, true);
            const child = PythonProcess(service.url, "game", [
                JSON.stringify({ ...replay.spec, game: "bolo", mode: "human" }),
            ]);
            _test.after(() => child.kill());
            assert.match((await PythonResult(child)).output, /python-game-ok/);
        } finally {
            await client.close();
            await service.close();
        }
    },
);
