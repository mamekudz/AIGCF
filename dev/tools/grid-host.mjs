import { resolve, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { ListenBrowserCoupling } from "../../src/browser-coupling.mjs";
import { ProcessAgent } from "../../src/process-agent.mjs";
import { GRID_PROFILE, GRID_REQUIREMENTS, GRID_LIVE_REQUIREMENTS } from "../../examples/grid.mjs";
import { ValidateProfileData } from "../../src/game-profile.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));

export async function CreateGridHost(_python = process.env.AIGCF_PYTHON, _options = {}) {
    if (!_python || !isAbsolute(_python)) throw new Error("absolute_python_executable_required");
    return ListenBrowserCoupling({ tls: _options.tls, agents: { grid: { profiles: [GRID_PROFILE], create: () => new ProcessAgent({
        command: _python, args: ["-B", "-u", resolve(ROOT, "dev/pilots/grid/bot.py")], profile: "grid-navigation/1",
        validate: (_action) => ValidateProfileData(GRID_PROFILE, "action", _action),
    }) } } });
}

export function GridGrant(_host, _requirements = GRID_REQUIREMENTS) {
    return _host.Grant({ origin: "http://127.0.0.1", agent: "grid", requirements: _requirements });
}

export function GridLiveGrant(_host) {
    return GridGrant(_host, GRID_LIVE_REQUIREMENTS);
}
