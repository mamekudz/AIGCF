import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import WebSocket from "ws";
import { readFileSync } from "node:fs";
import { Challenge, Gate, GROUPS, Contract, SoloClock, Listen, Proxy } from "aigcf";
import { Timed, TIMED_DESCRIPTOR } from "./fixtures/timed.mjs";
import { SPEC } from "./fixtures/rotation.mjs";

function _Manual(_test, _adapter = new Timed()) {
    let ms = 0;
    class ManualChallenge extends Challenge {
        startClock(_id, _run) {
            _run.clock = new SoloClock(_run, this.now);
        }
    }
    const gate = new Gate(Contract(TIMED_DESCRIPTOR).registry, { enabled: GROUPS });
    const core = new ManualChallenge({ gate, adapter: _adapter, now: () => ms });
    _test.after(() => core.close());
    return { core, gate, SetTime: (_ms) => (ms = _ms) };
}

test("realtime uses configured cumulative tick limits across resets", async (_test) => {
    const adapter = new Timed();
    const capabilities = adapter.capabilities.bind(adapter);
    adapter.capabilities = () => ({ ...capabilities(), limits: { ticksPerCall: 240, ticks: 3 } });
    const { core, SetTime } = _Manual(_test, adapter);
    const { id } = await core.dispatch("create", { ...SPEC, clock: "realtime" });
    await assert.rejects(core.dispatch("step", { id, inputs: [{ ticks: 4 }] }), /tick_limit/);
    SetTime(100);
    assert.equal((await core.dispatch("result", { id })).ticks, 2);
    await core.dispatch("reset", { id });
    SetTime(200);
    const timing = await core.dispatch("timing", { id });
    assert.equal(timing.ticks, 3);
    assert.equal(timing.realtime.exhausted, true);
    await assert.rejects(core.dispatch("step", { id, inputs: [{ ticks: 1 }] }), /tick_limit/);
    assert.equal((await core.dispatch("verify", { replay: await core.dispatch("export", { id }) })).valid, true);
});

test("scheduled actions, one-shot impulses, neutral ticks and realtime replay", async (_test) => {
    const { core, SetTime } = _Manual(_test);
    const { id } = await core.dispatch("create", { ...SPEC, clock: "realtime" });
    await core.dispatch("step", { id, atTick: 2, inputs: [{ ticks: 4, velocity: 2, impulse: true }] });
    SetTime(300);
    assert.deepEqual((await core.dispatch("observe", { id })).grid, [[[8, 1]]]);
    const timing = await core.dispatch("timing", { id });
    assert.equal(timing.ticks, 6);
    assert.equal(timing.simulatedMs, 300);
    assert.equal(timing.realMs, 300);
    assert.equal(timing.realtime.neutralTicks, 2);
    const replay = await core.dispatch("export", { id });
    assert.equal(replay.log.flatMap((_event) => _event.inputs ?? []).filter((_input) => _input.impulse).length, 1);
    assert.equal((await core.dispatch("verify", { replay })).valid, true);
    await core.dispatch("reset", { id });
    SetTime(400);
    const reset = await core.dispatch("timing", { id });
    assert.equal(reset.history.length, 2);
    assert.deepEqual(reset.attemptRealMs, [300, 100]);
    assert.equal(reset.clockAttempts.length, 2);
    assert.equal((await core.dispatch("verify", { replay: await core.dispatch("export", { id }) })).valid, true);
});

test("engine-defined pauses do not cause catch-up or repeat impulses", async (_test) => {
    const adapter = new Timed();
    adapter.clock.pauseMs = (_state, _input) => (_input.impulse ? 500 : 0);
    const { core, SetTime } = _Manual(_test, adapter);
    const { id } = await core.dispatch("create", { ...SPEC, clock: "realtime" });
    await core.dispatch("step", { id, inputs: [{ ticks: 4, impulse: true, velocity: 1 }] });
    SetTime(100);
    assert.equal((await core.dispatch("result", { id })).ticks, 1);
    assert.equal((await core.dispatch("timing", { id })).realtime.pauseRemainingMs, 450);
    SetTime(550);
    assert.equal((await core.dispatch("result", { id })).ticks, 1);
    SetTime(700);
    assert.deepEqual((await core.dispatch("observe", { id })).grid, [[[4, 1]]]);
    assert.equal((await core.dispatch("verify", { replay: await core.dispatch("export", { id }) })).valid, true);
});

test("steps measure time separately from simulation speed at different rates", async (_test) => {
    for (const rate of [10, 50, 120]) {
        const adapter = new Timed();
        adapter.rate = rate;
        const { core, SetTime } = _Manual(_test, adapter);
        const { id } = await core.dispatch("create", SPEC);
        SetTime(5);
        await core.dispatch("step", { id, inputs: [{ ticks: rate }] });
        const timing = await core.dispatch("timing", { id });
        assert.equal(timing.simulatedMs, 1000);
        assert.equal(timing.realMs, 5);
    }
});

test("overrun, permissions, policy and revoke stop realtime work", async (_test) => {
    const { core, gate, SetTime } = _Manual(_test);
    await assert.rejects(core.dispatch("create", { ...SPEC, clock: "realtime", policy: "first" }), /practice_only/);
    const { id } = await core.dispatch("create", { ...SPEC, clock: "realtime" });
    SetTime(13000);
    await assert.rejects(core.dispatch("result", { id }), /realtime_overrun/);
    await assert.rejects(core.dispatch("step", { id, inputs: [{ ticks: 1 }] }), /realtime_overrun/);
    gate.change("simulation", false);
    assert.equal(core.sessions.size, 0);
    await assert.rejects(core.dispatch("create", { ...SPEC, clock: "realtime" }), /group_disabled/);
});

test(
    "live scheduler broadcasts ticks, exposes timing over REST and releases its timer",
    { timeout: 10000 },
    async (_test) => {
        const contract = Contract(TIMED_DESCRIPTOR);
        const adapter = new Timed();
        adapter.rate = 50;
        const gate = new Gate(contract.registry, { enabled: GROUPS });
        const app = await Listen({ api: contract.api, gate, adapter });
        _test.after(() => app.close());
        const client = Proxy(Number(new URL(app.url).port));
        _test.after(() => client.close());
        const { id } = await client.dispatch("create", { ...SPEC, clock: "realtime" });
        const peer = new WebSocket(app.url.replace("http", "ws") + "/ws");
        _test.after(() => peer.terminate());
        await once(peer, "open");
        const reply = once(peer, "message");
        peer.send(JSON.stringify({ id: 1, op: "observe", args: { id }, watch: true }));
        await reply;
        const tick = JSON.parse((await once(peer, "message"))[0]);
        assert.equal(tick.event, "tick");
        assert.ok(tick.tick > 0);
        const response = await fetch(app.url + `/sessions/${id}/timing`);
        assert.equal(response.status, 200);
        assert.ok((await response.json()).realMs > 0);
        await app.close();
        assert.equal(adapter.opened, adapter.closed);
        assert.equal(gate.listeners.size, 0);
    },
);

test("clock handles tick budget exhaustion, monotonicity and stopped simulation", async (_test) => {
    const { core, SetTime } = _Manual(_test);
    const { id } = await core.dispatch("create", { ...SPEC, clock: "realtime" });
    for (let ticks = 240; ticks < 20000; ticks += 240) {
        SetTime(ticks * 50);
        await core.dispatch("result", { id });
    }
    SetTime(1000000);
    const timing = await core.dispatch("timing", { id });
    assert.equal(timing.ticks, 20000);
    assert.equal(timing.realtime.exhausted, true);
    await assert.rejects(core.dispatch("step", { id, inputs: [{ ticks: 1 }] }), /tick_limit/);
    await core.dispatch("reset", { id });
    SetTime(999999);
    await assert.rejects(core.dispatch("result", { id }), /nonmonotonic_clock/);
});

test("runtime-neutral clock, gate and contract have no Node or browser imports", () => {
    const seen = new Set();
    function _Visit(_file) {
        if (seen.has(_file.href)) return;
        seen.add(_file.href);
        const source = readFileSync(_file, "utf8");
        assert.doesNotMatch(source, /\b(?:document|window|chrome|WebAssembly)\s*\./);
        for (const [, target] of source.matchAll(/from\s+["']([^"']+)["']/g)) {
            assert.ok(target.startsWith("./"), target);
            _Visit(new URL(target, _file));
        }
    }
    for (const file of ["solo-clock.mjs", "gate.mjs", "contract.mjs"])
        _Visit(new URL("../../src/" + file, import.meta.url));
});
