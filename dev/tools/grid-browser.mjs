import { createServer } from "node:http";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve, isAbsolute } from "node:path";
import { ListenBrowserCoupling } from "../../src/browser-coupling.mjs";
import { ProcessAgent } from "../../src/process-agent.mjs";
import { ValidateProfileData } from "../../src/game-profile.mjs";
import { GRID_PROFILE, GRID_REQUIREMENTS } from "../../examples/grid.mjs";

export async function ServeGridBrowser(_python = process.env.AIGCF_PYTHON) {
    if (!_python || !isAbsolute(_python)) throw new Error("absolute_python_executable_required");
    const coupling = await ListenBrowserCoupling({ agents: { grid: { profiles: [GRID_PROFILE], create: () => new ProcessAgent({
        command: _python, args: ["-B", "-u", fileURLToPath(new URL("../pilots/grid/bot.py", import.meta.url))], profile: "grid-navigation/1",
        validate: (_action) => ValidateProfileData(GRID_PROFILE, "action", _action),
    }) } } });
    const allowed = new Set(["dev/pilots/grid/index.html", "dev/pilots/grid/app.mjs", "src/browser-connection.mjs", "examples/grid.mjs", "src/game-profile.mjs", "src/gate.mjs", "src/validation.mjs"]);
    const page = createServer((_req, _res) => {
        const host = `127.0.0.1:${page.address().port}`;
        if (_req.method !== "GET" || _req.headers.host !== host || _req.headers.origin && _req.headers.origin !== `http://${host}`) { _res.writeHead(403); return _res.end(); }
        _res.setHeader("Cache-Control", "no-store");
        _res.setHeader("Content-Security-Policy", `default-src 'self'; connect-src 'self' ${coupling.url}; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`);
        if (_req.url === "/config.json") { _res.setHeader("Content-Type", "application/json"); return _res.end(JSON.stringify({ url: coupling.url })); }
        const file = _req.url === "/" ? "dev/pilots/grid/index.html" : _req.url.slice(1);
        if (!allowed.has(file)) { _res.writeHead(404); return _res.end(); }
        _res.setHeader("Content-Type", file.endsWith(".html") ? "text/html; charset=utf-8" : "text/javascript");
        _res.end(readFileSync(new URL("../../" + file, import.meta.url)));
    });
    page.listen(0, "127.0.0.1"); await once(page, "listening");
    const url = `http://127.0.0.1:${page.address().port}`;
    const grant = coupling.Grant({ origin: url, agent: "grid", requirements: GRID_REQUIREMENTS });
    return { url, grant, async Close() { await coupling.Close(); const done = new Promise((_resolve) => page.close(_resolve)); page.closeAllConnections(); await done; } };
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    const service = await ServeGridBrowser();
    // The operator transfers this ephemeral secret manually; it is never saved or put in a URL.
    console.log(`Open ${service.url} and paste this one-time ticket within 60 seconds:\n${service.grant.ticket}`);
    const Stop = () => { void service.Close(); };
    process.once("SIGINT", Stop); process.once("SIGTERM", Stop);
}
