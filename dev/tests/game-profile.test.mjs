import test from "node:test";
import assert from "node:assert/strict";
import { NegotiateProfile, ValidateGameProfile, ValidateProfileData, ValidateEpisode } from "../../src/game-profile.mjs";
import { GRID_PROFILE, GRID_REQUIREMENTS, GridReference } from "../../examples/grid.mjs";

test("seedless vector profile negotiates and eight applied actions solve the shared grid", () => {
    const selected = NegotiateProfile([GRID_PROFILE], GRID_REQUIREMENTS);
    assert.equal(selected.timeAuthority, "host");
    const game = new GridReference(), journal = [];
    for (let tick = 0; tick < 8; tick++) {
        ValidateProfileData(selected.profile, "observation", game.Observe());
        const action = { move: tick < 4 ? "right" : "down" };
        journal.push(action); game.Apply(action);
    }
    ValidateProfileData(selected.profile, "result", game.Result());
    assert.deepEqual(game.Result(), { success: true, steps: 8 });
    const replay = new GridReference(); journal.forEach((_action) => replay.Apply(_action));
    assert.deepEqual(replay.Observe(), game.Observe());
    assert.throws(() => game.Apply({ move: "stay" }), /episode_finished/);
    game.Reset(); game.Apply({ move: "left" });
    assert.deepEqual(game.Observe().position, [0, 0]);
    for (let tick = 1; tick < 40; tick++) game.Apply({ move: "stay" });
    assert.equal(game.done, true); assert.equal(game.Result().success, false);
});

test("negotiation rejects unknown versions, requirements and inconsistent clock claims", () => {
    for (const change of [{ mode: "live" }, { contract: "0.2.0" }, { profiles: [{ id: GRID_PROFILE.id, versions: [2] }] }, { required: ["teleport"] }]) {
        assert.throws(() => NegotiateProfile([GRID_PROFILE], { ...GRID_REQUIREMENTS, ...change }));
    }
    const profile = structuredClone(GRID_PROFILE);
    profile.capabilities.reset = false;
    assert.throws(() => NegotiateProfile([profile], GRID_REQUIREMENTS));
    profile.capabilities.timeAuthorities.steps = "engine";
    assert.throws(() => ValidateGameProfile(profile));
    assert.throws(() => ValidateProfileData(GRID_PROFILE, "observation", { position: [1, Infinity], target: [4, 4], bounds: [5, 5] }));
    assert.throws(() => ValidateProfileData(GRID_PROFILE, "action", { move: "right", command: "anything" }));
    const higher = structuredClone(GRID_PROFILE); higher.version = 2;
    const selection = NegotiateProfile([GRID_PROFILE, higher], { ...GRID_REQUIREMENTS, profiles: [{ id: GRID_PROFILE.id, versions: [1, 2] }] });
    assert.equal(selection.profile.version, 2);
    selection.profile.capabilities.reset = false;
    assert.equal(higher.capabilities.reset, true);
});

test("optional seeds are absent rather than fabricated; required seeds are enforced", () => {
    assert.throws(() => new GridReference({ seed: 0 }), /seed_not_supported/);
    for (const seed of ["optional", "required"]) {
        const profile = { ...GRID_PROFILE, seed };
        ValidateGameProfile(profile); ValidateEpisode(profile, { seed: 0 });
        assert.throws(() => ValidateEpisode(profile, { seed: -1 }));
        if (seed === "optional") ValidateEpisode(profile);
        else assert.throws(() => ValidateEpisode(profile), /seed_required/);
    }
});

test("live and controlled clocks negotiate independently without a second clock", () => {
    const live = structuredClone(GRID_PROFILE);
    live.capabilities.modes.push("live"); live.capabilities.timeAuthorities.live = "engine";
    assert.equal(NegotiateProfile([live], { ...GRID_REQUIREMENTS, mode: "live" }).timeAuthority, "engine");
    assert.equal(NegotiateProfile([live], GRID_REQUIREMENTS).timeAuthority, "host");
    const invalid = structuredClone(live); invalid.action.properties.move.maximum = 10;
    assert.throws(() => ValidateGameProfile(invalid), /unsupported_schema_keyword/);
});

import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ProcessAgent } from "../../src/process-agent.mjs";
import { GRID_CONFORMANCE } from "../../examples/grid.mjs";
test("the same Python bot conforms through the native process channel", async () => {
    const python = spawnSync(process.env.AIGCF_PYTHON || (process.platform === "win32" ? "python" : "python3"),
        ["-c", "import sys; print(sys.executable)"], { encoding: "utf8", windowsHide: true });
    assert.equal(python.status, 0, python.stderr);
    const agent = new ProcessAgent({ command: python.stdout.trim(), args: ["-B", "-u", fileURLToPath(new URL("../pilots/grid/bot.py", import.meta.url))],
        profile: "grid-navigation/1", validate: (_action) => ValidateProfileData(GRID_PROFILE, "action", _action) });
    const game = new GridReference(), actions = [];
    try {
        await agent.Start();
        for (let tick = 0; tick < 8; tick++) {
            const action = await agent.Request(game.Observe(), { episode: "native-reference" });
            actions.push(action); game.Apply(action);
        }
        assert.deepEqual(actions, GRID_CONFORMANCE.actions);
        assert.deepEqual(game.Result(), GRID_CONFORMANCE.result);
    } finally { await agent.Stop(); }
});
