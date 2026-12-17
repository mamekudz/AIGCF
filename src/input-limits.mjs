// Engine-independent input primitives. Units and parameters belong to the game.
export const INPUT_PRESETS = Object.freeze({
    supernatural: Object.freeze({ motion: 4, response: 0.25, digital: 0.25, wheel: 4 }),
    fast: Object.freeze({ motion: 2, response: 0.5, digital: 0.5, wheel: 2 }),
    natural: Object.freeze({ motion: 1, response: 1, digital: 1, wheel: 1 }),
    limited: Object.freeze({ motion: 0.65, response: 1.6, digital: 1.6, wheel: 0.65 }),
    strongly_limited: Object.freeze({ motion: 0.35, response: 2.8, digital: 2.8, wheel: 0.35 }),
});

function _Number(_value, _zero = false) {
    if (!Number.isFinite(_value) || (_zero ? _value < 0 : _value <= 0)) throw new RangeError("invalid_input_limit");
    return _value;
}

export function InputPreset(_game, _name) {
    if (!Object.hasOwn(INPUT_PRESETS, _name)) throw new RangeError("unknown_input_preset");
    const preset = INPUT_PRESETS[_name];
    const result = structuredClone(_game);
    for (const [name, channel] of Object.entries(result.channels)) {
        if (["mouse", "trackball", "stick", "touch"].includes(channel.kind)) {
            // Stick range is physical deflection, not a velocity and never grows.
            channel.maximum *= channel.kind === "stick" ? Math.min(1, preset.motion) : preset.motion;
            channel.changePerSecond *= preset.motion;
            channel.responseSeconds *= preset.response;
        } else if (channel.kind === "wheel") {
            channel.maximum = Math.max(1, Math.floor(channel.maximum * preset.wheel));
            channel.intervalSeconds /= preset.wheel;
        } else if (channel.kind !== "button") throw new RangeError("unknown_input_channel:" + name);
        if (channel.downSeconds !== undefined) channel.downSeconds *= preset.digital;
        if (channel.upSeconds !== undefined) channel.upSeconds *= preset.digital;
    }
    result.preset = _name;
    return result;
}

export class AnalogAxis {
    constructor({ maximum: _maximum, changePerSecond: _change, responseSeconds: _response = 0 }) {
        this.maximum = _Number(_maximum);
        this.change = _Number(_change);
        this.response = _Number(_response, true);
        this.Reset();
    }
    Reset() { this.x = this.y = 0; }
    State() { return [this.x, this.y]; }
    Step(_x, _y, _seconds) {
        _Number(_seconds);
        if (!Number.isFinite(_x) || !Number.isFinite(_y)) throw new RangeError("invalid_input_axis");
        const magnitude = Math.hypot(_x, _y), scale = magnitude > this.maximum ? this.maximum / magnitude : 1;
        const x = _x * scale, y = _y * scale, distance = Math.hypot(x - this.x, y - this.y);
        const response = this.response ? 1 - Math.exp(-_seconds / this.response) : 1;
        const fraction = distance ? Math.min(response, this.change * _seconds / distance) : 1;
        this.x += (x - this.x) * fraction;
        this.y += (y - this.y) * fraction;
        if (Math.abs(this.x) < 1e-10) this.x = 0;
        if (Math.abs(this.y) < 1e-10) this.y = 0;
        return this.State();
    }
}

export class DigitalButton {
    constructor({ rate: _rate, downSeconds: _down, upSeconds: _up }) {
        this.downTicks = Math.ceil(_Number(_down, true) * _Number(_rate));
        this.upTicks = Math.ceil(_Number(_up, true) * _rate);
        this.Reset();
    }
    Reset() { this.down = false; this.changed = -Infinity; this.pulse = -Infinity; this.tick = -1; }
    _Tick(_tick) {
        if (!Number.isSafeInteger(_tick) || _tick < 0 || _tick < this.tick) throw new RangeError("invalid_input_tick");
        this.tick = _tick;
    }
    Step(_down, _tick) {
        this._Tick(_tick);
        if (typeof _down !== "boolean") throw new TypeError("invalid_button_state");
        if (_down !== this.down && _tick - this.changed >= Math.max(1, this.down ? this.downTicks : this.upTicks)) {
            this.down = _down;
            this.changed = _tick;
        }
        return this.down;
    }
    Pulse(_tick) {
        this._Tick(_tick);
        if (_tick - this.pulse < Math.max(1, this.downTicks + this.upTicks)) return false;
        this.pulse = _tick;
        return true;
    }
    State() { return { down: this.down, changed: Number.isFinite(this.changed) ? this.changed : null,
        pulse: Number.isFinite(this.pulse) ? this.pulse : null }; }
}

export class WheelInput {
    constructor({ rate: _rate, maximum: _maximum, intervalSeconds: _interval }) {
        if (!Number.isSafeInteger(_maximum)) throw new RangeError("invalid_wheel_limit");
        this.maximum = _Number(_maximum);
        this.interval = Math.max(1, Math.ceil(_Number(_interval, true) * _Number(_rate)));
        this.Reset();
    }
    Reset() { this.last = -Infinity; this.tick = -1; }
    Step(_steps, _tick) {
        if (!Number.isSafeInteger(_steps) || !Number.isSafeInteger(_tick) || _tick < 0 || _tick < this.tick) throw new RangeError("invalid_wheel_input");
        this.tick = _tick;
        if (!_steps || _tick - this.last < this.interval) return 0;
        this.last = _tick;
        return Math.max(-this.maximum, Math.min(this.maximum, _steps));
    }
}

export class TouchContact {
    constructor(_settings) {
        this.rate = _Number(_settings.rate);
        this.motion = new AnalogAxis(_settings);
        this.contact = new DigitalButton(_settings);
        this.Reset();
    }
    Reset() { this.motion.Reset(); this.contact.Reset(); this.x = this.y = 0; this.tick = -1; }
    Step({ down: _down, x: _x, y: _y }, _tick) {
        if (!Number.isFinite(_x) || !Number.isFinite(_y) || !Number.isSafeInteger(_tick) || _tick < 0 || _tick <= this.tick) throw new RangeError("invalid_touch_input");
        const previous = this.contact.down, down = this.contact.Step(_down, _tick);
        this.tick = _tick;
        if (down && !previous) { this.x = _x; this.y = _y; this.motion.Reset(); }
        else if (down) {
            const [dx, dy] = this.motion.Step(_down ? (_x - this.x) * this.rate : 0, _down ? (_y - this.y) * this.rate : 0, 1 / this.rate);
            this.x += dx / this.rate; this.y += dy / this.rate;
        } else this.motion.Reset();
        return { down, x: this.x, y: this.y };
    }
}

// Diagnostic proposal only: samples must be per-tick, unfiltered input intentions.
// Never silently label bot recordings, filtered outputs or unknown provenance human.
export function ProposeInputProfile(_recording) {
    const { game, rate, source, samples, inputStage } = _recording;
    if (_recording.format !== "aigcf-input-observations/1" || typeof game !== "string" || !game || !["human", "ai", "mixed"].includes(source) || inputStage !== "requested") throw new RangeError("input_provenance_required");
    _Number(rate);
    if (!Array.isArray(samples) || samples.length < 60) throw new RangeError("insufficient_input_samples");
    const speeds = [], changes = [], stickSizes = [], stickChanges = [], wheel = [], wheelGaps = [], transitions = new Map(), intervals = [], keys = new Map(), pulses = new Map();
    let previous = [0, 0], previousStick = [0, 0], mouseTick = -2, stickTick = -2, lastWheel, lastTick = -1;
    for (const sample of samples) {
        if (!Number.isSafeInteger(sample.tick) || sample.tick !== lastTick + 1) throw new RangeError("contiguous_input_ticks_required");
        lastTick = sample.tick;
        const vector = sample.mouse ?? [0, 0];
        if (!Array.isArray(vector) || vector.length !== 2 || !vector.every(Number.isFinite)) throw new RangeError("invalid_replay_axis");
        const current = vector.map((_value) => _value * rate);
        if (sample.mouse) {
            speeds.push(Math.hypot(...current));
            if (mouseTick === sample.tick - 1) changes.push(Math.hypot(current[0] - previous[0], current[1] - previous[1]) * rate);
            mouseTick = sample.tick;
        }
        previous = current;
        if (sample.stick) {
            if (!Array.isArray(sample.stick) || sample.stick.length !== 2 || !sample.stick.every(Number.isFinite)) throw new RangeError("invalid_replay_stick");
            stickSizes.push(Math.hypot(...sample.stick));
            if (stickTick === sample.tick - 1) stickChanges.push(Math.hypot(sample.stick[0] - previousStick[0], sample.stick[1] - previousStick[1]) * rate);
            stickTick = sample.tick;
            previousStick = sample.stick;
        }
        if (sample.wheel !== undefined && !Number.isSafeInteger(sample.wheel)) throw new RangeError("invalid_replay_wheel");
        if (sample.wheel) {
            wheel.push(Math.abs(sample.wheel));
            if (lastWheel !== undefined) wheelGaps.push((sample.tick - lastWheel) / rate);
            lastWheel = sample.tick;
        }
        for (const event of sample.buttons ?? []) {
            if (typeof event.key !== "string" || !["down", "up"].includes(event.phase)) throw new RangeError("invalid_replay_button");
            const last = transitions.get(event.key);
            if (!keys.has(event.key)) keys.set(event.key, { down: [], up: [] });
            if (last && last.phase === event.phase) throw new RangeError("duplicate_physical_button_transition");
            if (last) {
                const seconds = (sample.tick - last.tick) / rate;
                intervals.push(seconds);
                keys.get(event.key)[last.phase].push(seconds);
            }
            transitions.set(event.key, { phase: event.phase, tick: sample.tick });
        }
        for (const key of sample.pulses ?? []) {
            if (typeof key !== "string") throw new RangeError("invalid_replay_pulse");
            if (!pulses.has(key)) pulses.set(key, { tick: null, intervals: [] });
            const pulse = pulses.get(key);
            if (pulse.tick !== null) pulse.intervals.push((sample.tick - pulse.tick) / rate);
            pulse.tick = sample.tick;
        }
    }
    const _Quantile = (_values, _fraction) => {
        if (!_values.length) return null;
        const sorted = [..._values].sort((_a, _b) => _a - _b);
        return sorted[Math.max(0, Math.ceil(_fraction * sorted.length) - 1)];
    };
    return { status: "candidate-only", game, source, inputStage, rate, samples: samples.length,
        method: "empirical-quantiles/1", mouse: { maximumP99: _Quantile(speeds, 0.99), changePerSecondP99: _Quantile(changes, 0.99) },
        stick: { maximumP99: _Quantile(stickSizes, 0.99), changePerSecondP99: _Quantile(stickChanges, 0.99) },
        wheel: { maximumP99: _Quantile(wheel, 0.99), intervalP10Seconds: _Quantile(wheelGaps, 0.1) },
        buttons: { transitionP10Seconds: _Quantile(intervals, 0.1), transitions: intervals.length,
            keys: Object.fromEntries([...keys].map(([_key, _durations]) => [_key, {
                downSecondsP10: _durations.down.length >= 4 ? _Quantile(_durations.down, 0.1) : null,
                upSecondsP10: _durations.up.length >= 4 ? _Quantile(_durations.up, 0.1) : null,
                downSamples: _durations.down.length, upSamples: _durations.up.length,
            }])) },
        pulses: Object.fromEntries([...pulses].map(([_key, _pulse]) => [_key, {
            intervalP10Seconds: _pulse.intervals.length >= 4 ? _Quantile(_pulse.intervals, 0.1) : null, samples: _pulse.intervals.length,
        }])),
        unresolved: ["responseSeconds", "touch", "channels with missing or insufficient samples", "independent visible validation"] };
}
