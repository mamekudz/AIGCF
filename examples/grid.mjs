import { GAME_PROFILE_VERSION, ValidateEpisode, ValidateProfileData } from "../src/game-profile.mjs";
const _Object = (_properties) => ({ type: "object", properties: _properties, required: Object.keys(_properties), additionalProperties: false });
const POSITION = { type: "array", minItems: 2, maxItems: 2, "x-unit": "cell", items: { type: "integer", minimum: 0, maximum: 4 } };
export const GRID_PROFILE = {
    contract: GAME_PROFILE_VERSION, id: "grid-navigation", version: 1, seed: "none",
    capabilities: {
        modes: ["steps", "live"], reset: true, headless: true, players: 1, replay: "exact", reproducibility: "environment",
        timeAuthorities: { steps: "host", live: "engine" },
    },
    observation: _Object({ position: POSITION, target: POSITION, bounds: { ...POSITION, items: { type: "integer", minimum: 1, maximum: 5 } } }),
    action: _Object({ move: { type: "string", enum: ["stay", "right", "left", "up", "down"] } }),
    result: _Object({ success: { type: "boolean" }, steps: { type: "integer", minimum: 0, maximum: 40 } }),
};
export const GRID_REQUIREMENTS = { contract: GAME_PROFILE_VERSION, profiles: [{ id: GRID_PROFILE.id, versions: [1] }], mode: "steps", required: ["reset", "headless"], replay: "exact" };
export const GRID_LIVE_REQUIREMENTS = { ...GRID_REQUIREMENTS, mode: "live" };

// Engine-independent reference task, not a Unity or Unreal integration.
export class GridReference {
    constructor(_options = {}) { ValidateEpisode(GRID_PROFILE, _options); this.Reset(); }
    Reset() { this.position = [0, 0]; this.tick = 0; this.done = false; }
    Observe() { return { position: [...this.position], target: [4, 4], bounds: [5, 5] }; }
    Apply(_action) {
        if (this.done) throw new Error("episode_finished");
        ValidateProfileData(GRID_PROFILE, "action", _action);
        const moves = { stay: [0, 0], right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] };
        this.position = this.position.map((_value, _index) => Math.max(0, Math.min(4, _value + moves[_action.move][_index])));
        this.tick++;
        this.done = this.position.every((_value) => _value === 4) || this.tick === 40;
        return this.Result();
    }
    Result() { return { success: this.position.every((_value) => _value === 4), steps: this.tick }; }
}

// Portable acceptance vector for future C#/C++ bindings; no hidden engine state.
export const GRID_CONFORMANCE = {
    profile: "grid-navigation/1", initial: { position: [0, 0], target: [4, 4], bounds: [5, 5] },
    actions: ["right", "right", "right", "right", "down", "down", "down", "down"].map((_move) => ({ move: _move })),
    result: { success: true, steps: 8 }, boundary: { action: { move: "left" }, position: [0, 0] },
    invalidActions: [{ move: "teleport" }, { move: "right", extra: true }, { move: 1 }, null],
    limit: { action: { move: "stay" }, count: 40, result: { success: false, steps: 40 } },
};
