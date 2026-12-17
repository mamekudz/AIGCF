import { Check, Fields, Integer } from "../../../src/index.mjs";

export const SPEC = {
    game: "rotation",
    generation: "rotation-v1",
    bank: "sample",
    platform: "virtual",
    level: 1,
    seed: 9,
    mode: "reasoning",
    agent: { study: "transfer", sourceGame: "baseline" },
};

export const DESCRIPTOR = {
    prefix: "rotation",
    title: "Rotation fixture",
    step: "Rotate one position per tick.",
    inputs: {
        type: "array",
        minItems: 1,
        maxItems: 1,
        items: {
            type: "object",
            properties: { rotate: { type: "integer", minimum: -1, maximum: 1 }, ticks: { const: 1 } },
            required: ["ticks", "rotate"],
            additionalProperties: false,
        },
    },
};

// Adapter method names are the existing external protocol, shared with OxydClassics.
export class Rotation {
    id = "rotation";
    generation = "rotation-v1";
    engine = "rotation-build";
    scoring = "accuracy@1";
    catalog = [{ bank: "sample", variant: "test", platforms: ["virtual"], levels: [1] }];
    opened = 0;
    closed = 0;

    resolve(_spec) {
        if (_spec.platform === "virtual" && _spec.bank === "sample" && _spec.level === 1) {
            return { landscape: "rotation-1", variant: "test" };
        }
    }

    capabilities() {
        return {
            game: this.id,
            generation: this.generation,
            scoring: this.scoring,
            adapterVersion: 1,
            clock: ["steps"],
            players: [1],
            policies: ["practice", "first", "optimized"],
            disciplines: ["solve"],
            audio: false,
            limits: { ticksPerCall: 1 },
            display: { width: 1, height: 1 },
            actions: ["rotate"],
            modes: ["reasoning", "research"],
        };
    }

    score(_history) {
        return { accuracy: _history.filter((_attempt) => _attempt.status === "won").length / _history.length };
    }
    countInputs() {
        return 1;
    }
    neutral(_ticks) {
        return { rotate: 0, ticks: _ticks };
    }
    validateInputs(_rows) {
        Check(Array.isArray(_rows) && _rows.length === 1);
        Fields(_rows[0], ["rotate", "ticks"]);
        Check(Integer(_rows[0].rotate, -1, 1) && _rows[0].ticks === 1);
        return 1;
    }

    async open() {
        this.opened++;
        let tick = 0;
        let position = 0;
        let closed = false;
        return {
            renderer: "rotation",
            close: async () => {
                if (!closed) {
                    closed = true;
                    this.closed++;
                }
            },
            async call(_operation, _input) {
                Check(!closed, "driver_closed");
                if (_operation === "reset") tick = position = 0;
                if (_operation === "advance") {
                    position += _input.rotate;
                    tick++;
                }
                if (_operation === "observe") return { grid: [[[position]]] };
                return { tick, status: position === 1 ? "won" : "running", lives: 0, rate: 10 };
            },
        };
    }

    async close() {}
}
