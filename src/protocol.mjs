import { createHash } from "node:crypto";
export const hash = (_value) =>
    createHash("sha256")
        .update(typeof _value === "string" ? _value : JSON.stringify(_value))
        .digest("hex");
export { PROTOCOL_VERSION, version } from "./protocol-version.mjs";
import { version } from "./protocol-version.mjs";
export { Invalid, check, integer, fields } from "./validation.mjs";

// Partition key for future boards. Never write into the game's human leaderboard.
export function division(_adapter, _p, _spec, _renderer) {
    return {
        game: _adapter.id,
        scoring: _adapter.scoring,
        generation: _adapter.generation,
        variant: _p.variant,
        bank: _spec.bank,
        platform: _spec.platform,
        level: _spec.level,
        landscape: _p.landscape,
        seed: _spec.seed,
        engine: _adapter.engine,
        benchmark: version,
        renderer: _renderer,
        category: _spec.participant ?? (_spec.mode === "assisted" ? "assisted" : "direct"),
        mode: _spec.mode,
        clock: _spec.clock ?? "steps",
        split: "public-practice",
        discipline: _spec.discipline ?? "solve",
        policy: _spec.policy ?? "practice",
        control: _spec.control ?? "reactive",
        study: _spec.agent?.study ?? "unspecified",
        ...(_adapter.inputProfile ? { inputProfile: structuredClone(_adapter.inputProfile) } : {}),
    };
}
