import { Rotation, DESCRIPTOR as ROTATION_DESCRIPTOR } from "./rotation.mjs";
import { Check, Integer, Fields } from "../../../src/index.mjs";

export const TIMED_DESCRIPTOR = {
    ...ROTATION_DESCRIPTOR,
    timing: true,
    realtime: true,
    inputs: {
        type: "array",
        minItems: 1,
        maxItems: 64,
        items: {
            type: "object",
            properties: {
                ticks: { type: "integer", minimum: 1, maximum: 240 },
                velocity: { type: "number" },
                impulse: { type: "boolean" },
            },
            required: ["ticks"],
            additionalProperties: false,
        },
    },
};

// Non-browser, non-mouse adapter. Impulses are one-shot; velocity is continuous.
export class Timed extends Rotation {
    rate = 20;
    clock = {
        neutral: (_ticks) => ({ ticks: _ticks }),
        slice: (_input, _offset, _ticks) => ({
            ticks: _input.impulse && !_offset ? 1 : _ticks,
            ...(_input.velocity === undefined ? {} : { velocity: _input.velocity }),
            ...(!_offset && _input.impulse ? { impulse: true } : {}),
        }),
    };
    capabilities() {
        return { ...super.capabilities(), clock: ["steps", "realtime"], limits: { ticksPerCall: 240 } };
    }
    validateInputs(_inputs) {
        Check(Array.isArray(_inputs) && _inputs.length > 0 && _inputs.length <= 64);
        let ticks = 0;
        for (const input of _inputs) {
            Fields(input, ["ticks", "velocity", "impulse"]);
            Check(Integer(input.ticks, 1, 240));
            Check(input.velocity === undefined || Number.isFinite(input.velocity));
            ticks += input.ticks;
        }
        Check(ticks <= 240, "step_limit");
        return ticks;
    }
    countInputs(_input) {
        return Number(!!(_input.velocity || _input.impulse));
    }
    async open() {
        this.opened++;
        let tick = 0,
            position = 0,
            pulses = 0,
            closed = false;
        const rate = this.rate;
        return {
            renderer: "numeric-fixture",
            close: async () => {
                if (!closed) {
                    closed = true;
                    this.closed++;
                }
            },
            async call(_operation, _input) {
                Check(!closed, "driver_closed");
                if (_operation === "reset") tick = position = pulses = 0;
                if (_operation === "advance") {
                    tick += _input.ticks;
                    position += (_input.velocity ?? 0) * _input.ticks;
                    if (_input.impulse) pulses++;
                }
                if (_operation === "observe") return { grid: [[[position, pulses]]] };
                return { tick, rate, lives: 0, status: position >= 100 ? "won" : "running" };
            },
        };
    }
}
