import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { GRID_PROFILE, GridReference } from "../../examples/grid.mjs";

export function VerifyUnityReplay(_replay) {
    if (_replay?.format !== "aigcf-grid-diagnostic/1" || !isDeepStrictEqual(_replay.profile, GRID_PROFILE) ||
        !Array.isArray(_replay.actions) || _replay.actions.length > 40 ||
        !["WindowsEditor", "WindowsPlayer", "WebGLPlayer"].includes(_replay.platform) || typeof _replay.unity !== "string") throw new Error("incompatible_grid_replay");
    const game = new GridReference();
    for (const action of _replay.actions) game.Apply(action);
    if (!isDeepStrictEqual(game.Observe(), _replay.observation) || !isDeepStrictEqual(game.Result(), _replay.result) ||
        !isDeepStrictEqual(game.Result(), _replay.verifiedResult)) throw new Error("grid_replay_mismatch");
    return { valid: true, platform: _replay.platform, unity: _replay.unity, result: game.Result(), observation: game.Observe() };
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    if (!process.argv[2]) throw new Error("grid_replay_file_required");
    console.log(JSON.stringify(VerifyUnityReplay(JSON.parse(readFileSync(process.argv[2], "utf8"))), null, 4));
}
