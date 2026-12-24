import test from "node:test";
import assert from "node:assert/strict";
import { Challenge, Gate, Contract, GROUPS, PRACTICE, PracticeReport, Hash, PROTOCOL_VERSION, Invalid } from "aigcf";
import { Rotation, SPEC, DESCRIPTOR } from "./fixtures/rotation.mjs";
import { Timed, TIMED_DESCRIPTOR } from "./fixtures/timed.mjs";

test("adapter-owned analog profiles partition replays without changing legacy divisions", async (_test) => {
    const adapter = new Rotation();
    adapter.inputProfile = { id: "test-stick/1", kind: "absolute-axis", factor: 1, parameters: { responseSeconds: 0.06 } };
    const core = new Challenge({ adapter, gate: new Gate(Contract(DESCRIPTOR).registry, { enabled: GROUPS }) });
    _test.after(() => core.close());
    const { id } = await core.dispatch("create", SPEC);
    const replay = await core.dispatch("export", { id });
    assert.deepEqual(replay.division.inputProfile, adapter.inputProfile);
    assert.equal((await core.dispatch("verify", { replay })).valid, true);
    adapter.inputProfile.factor = 0;
    assert.equal(replay.division.inputProfile.factor, 1);
    await assert.rejects(core.dispatch("verify", { replay }), /incompatible_replay/);
});

test("expanded budgets support long runs and replays beyond the legacy ceilings", async (_test) => {
    const adapter = new Timed();
    const capabilities = adapter.capabilities.bind(adapter);
    adapter.capabilities = () => ({ ...capabilities(), limits: { ticksPerCall: 240, ticks: 20160, events: 2300, observations: 2200 } });
    const core = new Challenge({ adapter, gate: new Gate(Contract(TIMED_DESCRIPTOR).registry, { enabled: GROUPS }) });
    _test.after(() => core.close());
    const { id } = await core.dispatch("create", SPEC);
    for (let index = 0; index < 84; index++) await core.dispatch("step", { id, inputs: [{ ticks: 240 }] });
    for (let index = 0; index < 2100; index++) await core.dispatch("observe", { id });
    const replay = await core.dispatch("export", { id });
    assert.equal(replay.result.ticks, 20160);
    assert.equal(replay.log.length, 2184);
    assert.equal((await core.dispatch("verify", { replay })).valid, true);
    await assert.rejects(core.dispatch("step", { id, inputs: [{ ticks: 1 }] }), /tick_limit/);
    const defaultCore = new Challenge({ adapter: new Timed(), gate: new Gate(Contract(TIMED_DESCRIPTOR).registry, { enabled: GROUPS }) });
    _test.after(() => defaultCore.close());
    await assert.rejects(defaultCore.dispatch("verify", { replay }), /incompatible_replay/);
});

test("event budget rejects scheduled actions before any waiting tick is executed", async (_test) => {
    const adapter = new Rotation();
    const capabilities = adapter.capabilities.bind(adapter);
    adapter.capabilities = () => ({ ...capabilities(), limits: { ticksPerCall: 1, events: 2 } });
    const core = new Challenge({ adapter, gate: new Gate(Contract(DESCRIPTOR).registry, { enabled: GROUPS }) });
    _test.after(() => core.close());
    const { id } = await core.dispatch("create", SPEC);
    await assert.rejects(core.dispatch("step", { id, atTick: 2, inputs: [{ ticks: 1, rotate: 0 }] }), /event_limit/);
    assert.equal((await core.dispatch("result", { id })).ticks, 0);
    await core.dispatch("observe", { id });
    await core.dispatch("observe", { id });
    await assert.rejects(core.dispatch("observe", { id }), /event_limit/);
});

test("unknown permission groups have a distinct diagnostic from sealed profiles", () => {
    const gate = new Gate(Contract(DESCRIPTOR).registry, { fixedProfile: "reasoning" });
    assert.throws(() => gate.change("missing", true), /unknown_group/);
    assert.throws(() => gate.change("research", true), /sealed_profile/);
});

test("adapter budgets are validated, frozen and enforced across reset and verification", async (_test) => {
    const adapter = new Rotation();
    const capabilities = adapter.capabilities.bind(adapter);
    const limits = { ticks: 2, events: 8, observations: 1, attempts: 2, sessions: 1 };
    adapter.capabilities = () => ({ ...capabilities(), limits: { ticksPerCall: 1, ...limits } });
    const core = new Challenge({ adapter, gate: new Gate(Contract(DESCRIPTOR).registry, { enabled: GROUPS }) });
    _test.after(() => core.close());
    limits.ticks = 100;
    assert.equal((await core.dispatch("capabilities")).limits.ticks, 2);
    const { id } = await core.dispatch("create", SPEC);
    await assert.rejects(core.dispatch("create", SPEC), /session_limit/);
    await core.dispatch("step", { id, inputs: [{ ticks: 1, rotate: 0 }] });
    await core.dispatch("observe", { id });
    await core.dispatch("reset", { id });
    await core.dispatch("step", { id, inputs: [{ ticks: 1, rotate: 0 }] });
    await assert.rejects(core.dispatch("step", { id, inputs: [{ ticks: 1, rotate: 0 }] }), /tick_limit/);
    await assert.rejects(core.dispatch("observe", { id }), /observation_limit/);
    await assert.rejects(core.dispatch("reset", { id }), /attempt_limit/);
    assert.equal((await core.dispatch("verify", { replay: await core.dispatch("export", { id }) })).valid, true);
    for (const ticks of [0, -1, Infinity, 1.5]) {
        limits.ticks = ticks;
        assert.throws(() => new Challenge({ adapter, gate: new Gate(Contract(DESCRIPTOR).registry) }), /invalid_adapter_limits/);
    }
});

test("adapter.open receives an isolated full specification without changing existing arguments", async (_test) => {
    const { core, adapter } = _Create(_test);
    const open = adapter.open.bind(adapter);
    adapter.open = async (_profile, _options, _spec) => {
        assert.deepEqual(_profile, { landscape: "rotation-1", variant: "test" });
        assert.deepEqual(_spec, SPEC);
        _spec.seed = 123;
        return open();
    };
    const { id } = await core.dispatch("create", SPEC);
    assert.equal((await core.dispatch("export", { id })).spec.seed, SPEC.seed);
});

function _Create(_test, _enabled = PRACTICE) {
    const adapter = new Rotation();
    const contract = Contract(DESCRIPTOR);
    const gate = new Gate(contract.registry, { enabled: _enabled });
    const core = new Challenge({ adapter, gate });
    _test.after(() => core.close());
    return { core, gate, adapter, ...contract };
}

test("failed revocation cleanup settles every driver and preserves permitted operations", async () => {
    const adapter = new Rotation();
    const open = adapter.open.bind(adapter);
    let closed = 0;
    let adapterClosed = false;
    adapter.open = async () => {
        const driver = await open();
        driver.close = () => {
            closed++;
            if (closed === 1) throw new Error("fixture cleanup failure");
            return Promise.resolve();
        };
        return driver;
    };
    adapter.close = async () => { adapterClosed = true; };
    const gate = new Gate(Contract(DESCRIPTOR).registry, { enabled: GROUPS });
    const core = new Challenge({ adapter, gate });
    try {
        await core.dispatch("create", SPEC);
        await core.dispatch("create", SPEC);
        gate.change("research", false);
        await core.stopping;
        assert.equal(closed, 2);
        assert.equal(core.sessions.size, 0);
        assert.equal((await core.dispatch("catalog")).profiles.length, 1);
        assert.ok((await core.dispatch("create", SPEC)).id);
        assert.ok(gate.activity.some((_entry) => _entry.status === "cleanup_failed"));
    } finally {
        await assert.rejects(core.close(), (_error) => _error instanceof Invalid && _error.message === "cleanup_failed");
        assert.equal(adapterClosed, true);
    }
});

test("scheduled steps use adapter neutral inputs and replay constrained single-row calls", async (_test) => {
    const { core } = _Create(_test);
    const { id } = await core.dispatch("create", SPEC);
    assert.equal((await core.dispatch("step", { id, atTick: 3, inputs: [{ ticks: 1, rotate: 1 }] })).tick, 4);
    const replay = await core.dispatch("export", { id });
    assert.deepEqual(replay.log.map((_event) => _event.inputs[0].rotate), [0, 0, 0, 1]);
    assert.equal((await core.dispatch("verify", { replay })).valid, true);
});

test("profiles missing replay identifiers fail before opening an engine", async (_test) => {
    const { core, adapter } = _Create(_test);
    for (const profile of [{ variant: "test" }, { landscape: "sample" }, { landscape: 1, variant: "test" }]) {
        adapter.resolve = () => profile;
        await assert.rejects(core.dispatch("create", SPEC), (_error) => _error instanceof Invalid && _error.message === "invalid_profile");
    }
    assert.equal(adapter.opened, 0);
});

test("failed interrupt still closes all drivers and waits for asynchronous cleanup", async () => {
    const adapter = new Rotation();
    const open = adapter.open.bind(adapter);
    const release = Promise.withResolvers();
    let completed = false;
    adapter.interrupt = async () => { throw new Error("fixture interrupt failure"); };
    adapter.open = async () => {
        const driver = await open();
        driver.close = async () => { await release.promise; completed = true; throw new Error("fixture close failure"); };
        return driver;
    };
    const gate = new Gate(Contract(DESCRIPTOR).registry, { enabled: GROUPS });
    const core = new Challenge({ adapter, gate });
    await core.dispatch("create", SPEC);
    gate.change("research", false);
    let dispatched = false;
    const pending = core.dispatch("catalog").then(() => { dispatched = true; });
    await new Promise((_resolve) => setImmediate(_resolve));
    assert.equal(dispatched, false);
    release.resolve();
    await pending;
    assert.equal(completed, true);
    await assert.rejects(core.close(), /cleanup_failed/);
});

test("scheduled steps validate before advancing and prefer clock neutral over the fallback", async (_test) => {
    const { core, adapter } = _Create(_test);
    const { id } = await core.dispatch("create", SPEC);
    adapter.neutral = () => { throw new Error("wrong neutral factory"); };
    adapter.clock = { neutral: (_ticks) => ({ ticks: _ticks, rotate: 0 }) };
    await assert.rejects(core.dispatch("step", { id, atTick: 3, inputs: [{ ticks: 1 }] }));
    assert.equal((await core.dispatch("result", { id })).ticks, 0);
    adapter.clock.neutral = () => ({ ticks: 2, rotate: 0 });
    await assert.rejects(core.dispatch("step", { id, atTick: 3, inputs: [{ ticks: 1, rotate: 1 }] }));
    assert.equal((await core.dispatch("result", { id })).ticks, 0);
    adapter.clock.neutral = (_ticks) => ({ ticks: _ticks, rotate: 0 });
    assert.equal((await core.dispatch("step", { id, atTick: 2, inputs: [{ ticks: 1, rotate: 1 }] })).tick, 3);
    await assert.rejects(core.dispatch("step", { id, atTick: 1, inputs: [{ ticks: 1, rotate: 1 }] }), /invalid_tick/);
});

test("scheduled actions are not applied after a terminal state during the wait", async (_test) => {
    const { core, adapter } = _Create(_test);
    // This fixture reaches its terminal state during the first waiting tick.
    adapter.neutral = (_ticks) => ({ ticks: _ticks, rotate: 1 });
    const { id } = await core.dispatch("create", SPEC);
    const result = await core.dispatch("step", { id, atTick: 3, inputs: [{ ticks: 1, rotate: -1 }] });
    assert.deepEqual(result, { tick: 1, status: "won" });
    const replay = await core.dispatch("export", { id });
    assert.equal(replay.log.length, 1);
    assert.equal((await core.dispatch("verify", { replay })).valid, true);
});

test("independent adapter: attempts, observation digests, replay and verified practice report", async (_test) => {
    const { core, adapter } = _Create(_test);
    const { id } = await core.dispatch("create", SPEC);
    assert.deepEqual((await core.dispatch("observe", { id })).grid, [[[0]]]);
    await assert.rejects(core.dispatch("step", { id, inputs: [{ dx: 1, ticks: 1 }] }));
    await core.dispatch("step", { id, inputs: [{ rotate: -1, ticks: 1 }] });
    await core.dispatch("reset", { id });
    await core.dispatch("step", { id, inputs: [{ rotate: 1, ticks: 1 }] });
    await assert.rejects(core.dispatch("step", { id, inputs: [{ rotate: 1, ticks: 1 }] }), /finished/);
    const replay = await core.dispatch("export", { id });
    assert.equal(replay.version, PROTOCOL_VERSION);
    assert.equal(replay.result.attempts, 2);
    assert.equal(replay.result.metrics.accuracy, 0.5);
    assert.equal(replay.result.simulatedMs, 200);
    assert.equal(replay.result.bestTicks, 1);
    assert.equal(replay.result.observations, 1);
    assert.equal((await core.dispatch("verify", { replay })).valid, true);
    const report = await PracticeReport(core, replay);
    assert.equal(report.official, false);
    assert.equal(report.replayDigest, Hash(replay));
    assert.equal(report.conditions.game, "rotation");
    const tampered = structuredClone(replay);
    tampered.result.ticks++;
    assert.equal((await core.dispatch("verify", { replay: tampered })).valid, false);
    await assert.rejects(PracticeReport(core, tampered), /replay_mismatch/);
    tampered.division.game = "foreign";
    await assert.rejects(core.dispatch("verify", { replay: tampered }), /incompatible_replay/);
    await core.dispatch("close", { id });
    assert.equal(adapter.opened, adapter.closed);
});

test("queued requests and exported headers cannot be changed by callers", async (_test) => {
    const { core } = _Create(_test);
    const spec = structuredClone(SPEC);
    const pending = core.dispatch("create", spec);
    spec.seed = 123;
    const { id } = await pending;
    const replay = await core.dispatch("export", { id });
    assert.equal(replay.spec.seed, SPEC.seed);
    replay.spec.seed = 555;
    replay.division.game = "foreign";
    assert.equal((await core.dispatch("export", { id })).spec.seed, SPEC.seed);
    const request = { id, inputs: [{ rotate: 1, ticks: 1 }] };
    const step = core.dispatch("step", request);
    request.inputs[0].rotate = -1;
    assert.equal((await step).status, "won");
});

test("revocation cancels queued work, closes drivers and leaves other permissions usable", async (_test) => {
    const { core, gate, adapter } = _Create(_test);
    const { id } = await core.dispatch("create", SPEC);
    const queued = core.dispatch("step", { id, inputs: [{ rotate: 1, ticks: 1 }] });
    gate.change("simulation", false);
    await assert.rejects(queued, /revoked/);
    await core.stopping;
    assert.equal(adapter.opened, adapter.closed);
    assert.equal(core.sessions.size, 0);
    await assert.rejects(core.dispatch("step", { id, inputs: [{ rotate: 1, ticks: 1 }] }), /group_disabled/);
    assert.equal((await core.dispatch("catalog")).profiles.length, 1);
    await core.close();
    assert.equal(gate.listeners.size, 0);
    await assert.rejects(core.dispatch("catalog"), /challenge_closed/);
});

test("prediction is isolated and requires explicit research permissions", async (_test) => {
    const { core } = _Create(_test, GROUPS);
    const { id } = await core.dispatch("create", { ...SPEC, mode: "research" });
    assert.equal((await core.dispatch("predict", { id, inputs: [{ rotate: 1, ticks: 1 }] })).status, "won");
    assert.equal((await core.dispatch("result", { id })).ticks, 0);
    assert.equal((await core.dispatch("observe", { id })).status, "running");
    const ordinary = await core.dispatch("create", SPEC);
    await assert.rejects(
        core.dispatch("predict", { id: ordinary.id, inputs: [{ rotate: 1, ticks: 1 }] }),
        /profile_denied/,
    );
});

test("closed schemas, disabled extensions, first-attempt policy and session budget", async (_test) => {
    const { core, api, tools, registry } = _Create(_test);
    assert.equal(Object.keys(registry).length, 12);
    assert.ok(api.paths["/sessions/{id}"].delete);
    assert.equal(tools.length, 12);
    assert.ok(Contract({ ...DESCRIPTOR, timing: true }).registry.timing);
    assert.throws(() => Contract({ ...DESCRIPTOR, heatmap: true }), /unsupported_extension/);
    await assert.rejects(core.dispatch("create", { ...SPEC, clock: "realtime" }));
    await assert.rejects(core.dispatch("create", { ...SPEC, extra: true }));
    await assert.rejects(core.dispatch("create", { ...SPEC, game: "foreign" }), /unsupported_game/);
    await assert.rejects(core.dispatch("__proto__"), /unknown_command/);
    const { id } = await core.dispatch("create", { ...SPEC, policy: "first" });
    await assert.rejects(core.dispatch("reset", { id }), /first_attempt_only/);
    for (let index = 0; index < 3; index++) await core.dispatch("create", SPEC);
    await assert.rejects(core.dispatch("create", SPEC), /session_limit/);
});

test("revocation during adapter creation closes the late driver and prevents session publication", async (_test) => {
    const entered = Promise.withResolvers();
    const resume = Promise.withResolvers();
    class DelayedRotation extends Rotation {
        async open() {
            const driver = await super.open();
            entered.resolve();
            await resume.promise;
            return driver;
        }
    }
    const adapter = new DelayedRotation();
    const gate = new Gate(Contract(DESCRIPTOR).registry, { enabled: PRACTICE });
    const core = new Challenge({ adapter, gate });
    _test.after(() => core.close());
    const pending = core.dispatch("create", SPEC);
    const rejected = assert.rejects(pending, /revoked/);
    await entered.promise;
    gate.stop();
    resume.resolve();
    await rejected;
    assert.equal(core.sessions.size, 0);
    assert.equal(adapter.opened, adapter.closed);
});

test("fixed profiles and permission defaults fail closed", async (_test) => {
    const { registry } = Contract(DESCRIPTOR);
    const gate = new Gate(registry, { enabled: PRACTICE, fixedProfile: "reasoning" });
    const core = new Challenge({ adapter: new Rotation(), gate });
    _test.after(() => core.close());
    assert.throws(() => gate.change("research", true), /sealed_profile/);
    await assert.rejects(core.dispatch("create", { ...SPEC, mode: "research" }), /profile_denied/);
    assert.ok((await core.dispatch("create", SPEC)).id);
    const disabled = new Gate(registry);
    assert.throws(() => disabled.authorize("catalog", {}, undefined, disabled.epoch), /group_disabled/);
});

// The Node process interface is part of the shared runtime acceptance.
import "./process-agent.test.mjs";

import "./game-profile.test.mjs";

import "./unity-package.test.mjs";
import "./unity-replay.test.mjs";

import "./unity-web-bridge.test.mjs";
import "./unreal-package.test.mjs";
import "./situation.test.mjs";
