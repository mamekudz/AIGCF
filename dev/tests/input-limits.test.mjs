import test from "node:test";
import assert from "node:assert/strict";
import { AnalogAxis, DigitalButton, WheelInput, TouchContact, InputPreset, ProposeInputProfile } from "aigcf/input-limits";

test("vector limits commute with rotation and preserve saturated direction", () => {
    const settings = { maximum: 1, changePerSecond: 8, responseSeconds: 0.04 };
    for (const angle of [0.2, Math.PI / 4, 1.7]) {
        const rotate = ([_x, _y]) => [_x * Math.cos(angle) - _y * Math.sin(angle), _x * Math.sin(angle) + _y * Math.cos(angle)];
        const original = new AnalogAxis(settings), rotated = new AnalogAxis(settings);
        for (const input of [[3, 1], [3, 1], [-3, -1], [0.02, -0.01], [0, 0]]) {
            const expected = rotate(original.Step(...input, 1 / 60));
            const actual = rotated.Step(...rotate(input), 1 / 60);
            assert(Math.hypot(actual[0] - expected[0], actual[1] - expected[1]) < 1e-12);
        }
    }
    const axis = new AnalogAxis({ maximum: 1, changePerSecond: 100, responseSeconds: 0 });
    const [x, y] = axis.Step(3, 1, 1);
    assert(Math.abs(x / y - 3) < 1e-12);
    assert(Math.abs(Math.hypot(x, y) - 1) < 1e-12);
    // Independent clamping would produce (1, 1), a different angle and sqrt(2) magnitude.
});

test("touch bounds diagonal motion and reversal independently for each contact", () => {
    const settings = { rate: 100, maximum: 1.5, changePerSecond: 8, responseSeconds: 0.06, downSeconds: 0.05, upSeconds: 0.08 };
    const a = new TouchContact(settings), b = new TouchContact(settings);
    let previous = a.Step({ down: true, x: 0.2, y: 0.2 }, 0), velocity = [0, 0];
    b.Step({ down: true, x: 0.8, y: 0.8 }, 0);
    for (let tick = 1; tick <= 50; tick++) {
        const position = a.Step({ down: true, x: tick < 25 ? 0.9 : 0.1, y: tick < 25 ? 0.9 : 0.1 }, tick);
        const next = [(position.x - previous.x) * 100, (position.y - previous.y) * 100];
        assert(Math.hypot(...next) <= 1.5 + 1e-12);
        assert(Math.hypot(next[0] - velocity[0], next[1] - velocity[1]) <= 0.08 + 1e-12);
        assert.deepEqual(b.Step({ down: true, x: 0.8, y: 0.8 }, tick), { down: true, x: 0.8, y: 0.8 });
        previous = position; velocity = next;
    }
    assert.equal(a.Step({ down: false, x: 0.1, y: 0.1 }, 51).down, false);
    assert.equal(a.Step({ down: true, x: 0.9, y: 0.9 }, 52).down, false);
    assert.deepEqual(a.Step({ down: true, x: 0.9, y: 0.9 }, 59), { down: true, x: 0.9, y: 0.9 });
});

test("stick range, vector slew and mouse speed remain independent across presets", () => {
    const game = { id: "example/1", channels: {
        mouse: { kind: "mouse", maximum: 100, changePerSecond: 1000, responseSeconds: 0.06 },
        stick: { kind: "stick", maximum: 1, changePerSecond: 8, responseSeconds: 0.04 },
        wheel: { kind: "wheel", maximum: 2, intervalSeconds: 0.06 },
        key: { kind: "button", downSeconds: 0.04, upSeconds: 0.08 },
    } };
    const fast = InputPreset(game, "supernatural"), limited = InputPreset(game, "strongly_limited");
    assert.equal(fast.channels.stick.maximum, 1);
    assert.equal(fast.channels.mouse.maximum, 400);
    assert(limited.channels.key.downSeconds > game.channels.key.downSeconds);
    assert.equal(game.channels.mouse.maximum, 100);
    assert.throws(() => InputPreset(game, "toString"), /unknown_input_preset/);
    const axis = new AnalogAxis(game.channels.stick);
    let previous = [0, 0];
    for (let tick = 0; tick < 100; tick++) {
        const output = axis.Step(tick % 2 ? 1 : -1, 1, 1 / 70);
        assert(Math.hypot(...output) <= 1 + 1e-10);
        assert(Math.hypot(output[0] - previous[0], output[1] - previous[1]) <= 8 / 70 + 1e-10);
        previous = output;
    }
});

test("keydown and keyup intervals apply per key and cannot be bypassed in the same tick", () => {
    const a = new DigitalButton({ rate: 100, downSeconds: 0.04, upSeconds: 0.06 });
    const b = new DigitalButton({ rate: 100, downSeconds: 0.04, upSeconds: 0.06 });
    assert.equal(a.Step(true, 0), true);
    assert.equal(a.Step(false, 0), true);
    assert.equal(a.Step(false, 3), true);
    assert.equal(a.Step(false, 4), false);
    assert.equal(a.Step(true, 9), false);
    assert.equal(a.Step(true, 10), true);
    assert.equal(b.Step(true, 0), true);
    a.Reset();
    assert.equal(a.Pulse(0), true);
    assert.equal(a.Pulse(9), false);
    assert.equal(a.Pulse(10), true);
    assert.throws(() => a.Pulse(8));
});

test("wheel drops excess steps without backlog and touch limits contact motion separately", () => {
    const wheel = new WheelInput({ rate: 100, maximum: 2, intervalSeconds: 0.05 });
    assert.equal(wheel.Step(20, 0), 2);
    assert.equal(wheel.Step(-20, 1), 0);
    assert.equal(wheel.Step(0, 5), 0);
    assert.equal(wheel.Step(-20, 5), -2);
    const touch = new TouchContact({ rate: 100, maximum: 100, changePerSecond: 1000, responseSeconds: 0,
        downSeconds: 0.04, upSeconds: 0.06 });
    assert.deepEqual(touch.Step({ down: true, x: 10, y: 20 }, 0), { down: true, x: 10, y: 20 });
    const moved = touch.Step({ down: true, x: 1000, y: 20 }, 1);
    assert(moved.x <= 10.1 + 1e-10);
    assert.equal(touch.Step({ down: false, x: 1000, y: 20 }, 2).down, true);
    assert.equal(touch.Step({ down: false, x: 1000, y: 20 }, 4).down, false);
    touch.Reset();
    assert.equal(touch.Step({ down: false, x: 0, y: 0 }, 0).down, false);
});

test("replay proposals require provenance, contiguous requested samples, and remain candidates", () => {
    const recording = { format: "aigcf-input-observations/1", game: "example/1", rate: 100, source: "human", inputStage: "requested",
        samples: Array.from({ length: 100 }, (_, tick) => ({ tick, mouse: [1, 0] })) };
    const result = ProposeInputProfile(recording);
    assert.equal(result.status, "candidate-only");
    assert.equal(result.mouse.maximumP99, 100);
    assert.equal(result.wheel.maximumP99, null);
    assert.throws(() => ProposeInputProfile({ ...recording, source: "unknown" }));
    assert.throws(() => ProposeInputProfile({ ...recording, inputStage: "applied" }));
    assert.throws(() => ProposeInputProfile({ ...recording, samples: recording.samples.slice(1) }));
    const sparse = structuredClone(recording);
    sparse.samples[0].stick = [0, 0];
    sparse.samples[10].stick = [1, 0];
    assert.equal(ProposeInputProfile(sparse).stick.changePerSecondP99, null);
});
