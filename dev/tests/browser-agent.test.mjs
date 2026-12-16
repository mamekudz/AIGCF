import test from "node:test";
import assert from "node:assert/strict";
import { BrowserAgent } from "../../src/browser-agent.mjs";

function _Fixture(_lateAction = "discard") {
    let time = 0;
    const workers = [];
    const bot = new BrowserAgent({
        now: () => time,
        lateAction: _lateAction,
        validate: (_action) => { assert.equal(_action.ticks, 4); assert.ok(Number.isInteger(_action.dx)); },
        worker: () => {
            const worker = { postMessage(_message) { this.message = _message; }, terminate() { this.terminated = true; } };
            workers.push(worker); return worker;
        }
    });
    const reply = (_worker = workers.at(-1), _action = { ticks: 4, dx: 2, dy: -1 }) => _worker.onmessage({ data: { ..._worker.message, action: _action } });
    return { bot, workers, reply, Time(_value) { time = _value; } };
}
test("worker actions apply at the observed tick for exactly four steps", () => {
    const { bot, reply } = _Fixture(); bot.Start(); bot.Request({ tick: 10 }); reply();
    assert.equal(bot.Take(9), null);
    for (let tick = 10; tick < 14; tick++) assert.deepEqual(bot.Take(tick), { ticks: 1, dx: 2, dy: -1 });
    assert.equal(bot.Take(14), null); assert.equal(bot.metrics.appliedTicks, 4);
});
test("pause and stop discard queued and delayed actions across restart", () => {
    const { bot, workers, reply } = _Fixture(); bot.Start(); bot.Request({ tick: 0 });
    const first = workers[0]; bot.Pause(); reply(first);
    assert.equal(bot.state, "paused"); assert.equal(bot.Take(0), null); assert.equal(first.terminated, true);
    bot.Start(); bot.Request({ tick: 0 }); reply(first); assert.equal(bot.Take(0), null);
    reply(); bot.Stop(); assert.equal(bot.Take(0), null); assert.equal(workers[1].terminated, true);
});
test("late, invalid and stalled worker replies cannot retain control", () => {
    const fixture = _Fixture(), { bot, reply } = fixture;
    bot.Start(); bot.Request({ tick: 1 }); reply(); assert.equal(bot.Take(2), null);
    assert.equal(bot.metrics.missedDeadlines, 1);
    bot.Request({ tick: 2 }); reply(undefined, { ticks: 400, dx: 1 }); assert.equal(bot.state, "stopped");
    bot.Start(); bot.Request({ tick: 3 }); fixture.Time(1001); bot.Request({ tick: 4 });
    assert.equal(bot.state, "stopped"); assert.equal(bot.error, "worker_timeout");
});

test("remaining policy uses only unexpired ticks and recovers after an expired reply", () => {
    const { bot, reply } = _Fixture("remaining");
    bot.Start(); bot.Request({ tick: 10 });
    assert.equal(bot.Take(10), null);
    reply();
    assert.deepEqual(bot.Take(12), { ticks: 1, dx: 2, dy: -1 });
    assert.deepEqual(bot.Take(13), { ticks: 1, dx: 2, dy: -1 });
    assert.equal(bot.Take(14), null);
    bot.Request({ tick: 14 }); reply();
    assert.equal(bot.Take(18), null);
    bot.Request({ tick: 18 }); reply();
    assert.deepEqual(bot.Take(19), { ticks: 1, dx: 2, dy: -1 });
    bot.Pause(); assert.equal(bot.Take(20), null);
    assert.equal(bot.metrics.appliedTicks, 3);
});
