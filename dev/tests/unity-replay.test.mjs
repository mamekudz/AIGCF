import test from "node:test";
import assert from "node:assert/strict";
import { GRID_PROFILE, GRID_CONFORMANCE, GridReference } from "../../examples/grid.mjs";
import { VerifyUnityReplay } from "../tools/unity-replay.mjs";

test("Unity diagnostic replay is independently reconstructed and tampering is rejected", () => {
    const game = new GridReference();
    for (const action of GRID_CONFORMANCE.actions) game.Apply(action);
    const replay = { format: "aigcf-grid-diagnostic/1", profile: structuredClone(GRID_PROFILE), unity: "2022.3.13f1", platform: "WindowsPlayer",
        actions: structuredClone(GRID_CONFORMANCE.actions), observation: game.Observe(), result: game.Result(), verifiedResult: game.Result() };
    assert.equal(VerifyUnityReplay(replay).valid, true);
    assert.equal(VerifyUnityReplay({ ...replay, platform: "WebGLPlayer" }).valid, true);
    for (const mutate of [(_copy) => _copy.actions[0].move = "left", (_copy) => _copy.result.steps = 7,
        (_copy) => _copy.verifiedResult.success = false, (_copy) => _copy.profile.version++,
        (_copy) => _copy.actions.push({ move: "stay" }), (_copy) => _copy.observation.position[0] = 3]) {
        const copy = structuredClone(replay); mutate(copy); assert.throws(() => VerifyUnityReplay(copy));
    }
});
