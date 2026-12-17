import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { CheckUnrealData, UNREAL_PLUGIN } from "../tools/unreal.mjs";
import { VerifyUnrealReplay } from "../tools/unreal-replay.mjs";
import { GRID_PROFILE, GRID_CONFORMANCE, GridReference } from "../../examples/grid.mjs";
import { CreateGridHost, GridGrant } from "../tools/grid-host.mjs";
import { CreateUnityHost, UnityGrant } from "../tools/unity.mjs";
import { PublicFiles } from "../tools/core.mjs";

test("Unreal uses the exact shared profile, vectors, rights and engine-neutral Python host", () => {
    CheckUnrealData();
    assert.deepEqual(JSON.parse(readFileSync(resolve(UNREAL_PLUGIN, "Data/grid-conformance.json"))), GRID_CONFORMANCE);
    assert.deepEqual(JSON.parse(readFileSync(resolve(UNREAL_PLUGIN, "Data/grid-navigation.profile.json"))), GRID_PROFILE);
    assert.equal(CreateUnityHost, CreateGridHost);
    assert.equal(UnityGrant, GridGrant);
    const files = PublicFiles();
    for (const path of ["dev/tools/grid-host.mjs", "dev/tools/unreal.mjs", "dev/tools/unreal-replay.mjs",
        "unreal/AIGCF/AIGCF.uplugin", "unreal/AIGCF/README.md", "unreal/AIGCF/Source/AIGCF/Private/AIGCFGridSubsystem.cpp",
        "unreal/AIGCF/Source/AIGCFEditor/Private/AIGCFGridTestCommandlet.cpp"]) assert.ok(files.includes(path), path);
    assert.ok(files.filter((_path) => _path.startsWith("unreal/")).every((_path) =>
        !/(?:Binaries|Intermediate|Saved|\.umap$|\.uasset$|\.dll$|\.log$)/i.test(_path)));
});

test("Unreal diagnostic replays are independently reconstructed and tampering is rejected", () => {
    const game = new GridReference();
    for (const action of GRID_CONFORMANCE.actions) game.Apply(action);
    const replay = { format: "aigcf-unreal-grid-diagnostic/1", unreal: "5.8.4", platform: "WindowsEditor",
        profile: structuredClone(GRID_PROFILE), actions: structuredClone(GRID_CONFORMANCE.actions),
        observation: game.Observe(), result: game.Result(), verifiedResult: game.Result() };
    assert.equal(VerifyUnrealReplay(replay).valid, true);
    for (const change of [
        (_r) => { _r.actions[0].move = "left"; },
        (_r) => { _r.actions[0].extra = true; },
        (_r) => { _r.actions.push({ move: "stay" }); },
        (_r) => { _r.observation.position[0] = 3; },
        (_r) => { _r.result.steps = 9; },
        (_r) => { _r.verifiedResult.success = false; },
        (_r) => { _r.profile.version = 2; },
        (_r) => { _r.format = "aigcf-grid-diagnostic/1"; },
        (_r) => { _r.platform = "WebGLPlayer"; },
        (_r) => { _r.unreal = ""; },
    ]) {
        const altered = structuredClone(replay); change(altered);
        assert.throws(() => VerifyUnrealReplay(altered));
    }
});
