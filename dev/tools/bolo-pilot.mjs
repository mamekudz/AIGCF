import { createServer } from "node:http";
import { randomBytes, createHash } from "node:crypto";
import { existsSync, readFileSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, LOCALES, ReadJson } from "./core.mjs";
import { PILOT_TEXT } from "./bolo-pilot-text.mjs";

const STATE = path.join(ROOT, ".local/bolo-pilot.json");
const ASSETS = ["STONES.BOL", "STARS.SHL", "STONES1.SHL", "STONES2.SHL", "BOLO.SHL", "SCOREDIG.SHL"];

export async function PilotFiles(_reference = process.env.AIGCF_BOLO_ROOT) {
    if (!_reference || !path.isAbsolute(_reference)) throw new Error('Set AIGCF_BOLO_ROOT to the absolute Bolo ai-challenge directory.<context="build message"/>'.i18xTrans());
    const files = new Map();
    const hashes = {};
    const _Reference = (_relative) => {
        const bytes = readFileSync(path.resolve(_reference, _relative));
        hashes[_relative] = createHash("sha256").update(bytes).digest("hex");
        return bytes;
    };
    const view = _Reference("../classic1986/view.mjs").toString().replaceAll("\r\n", "\n");
    const _Section = (_from, _to) => {
        if (view.split(_from).length !== 2 || view.split(_to).length !== 2 || view.indexOf(_from) >= view.indexOf(_to)) throw new Error('Review Bolo renderer anchors after the source update.<context="build message"/>'.i18xTrans());
        return view.slice(view.indexOf(_from), view.indexOf(_to));
    };
    const physics = await import(pathToFileURL(path.resolve(_reference, "../classic1986/classic.mjs")));
    const bricks = await import(pathToFileURL(path.resolve(_reference, "../bolo-1986/docs/stones.mjs")));
    const body = [
        _Section("const bits = ", "const resources = "),
        _Section("const shapes = ", "let freeMouse = "),
        _Section("const STEP_MS = ", "let previousRefresh = "),
        _Section("const END_FRAMES = ", "let audio;"),
        _Section("const foldHeights = ", "BindLanguageSelector(() =>"),
        _Section("function _Draw(", "function presentBits("),
        _Section("function startEnding(", "function stopPreviewRoom("),
        _Section("function _Tick(", "try {\n    const bank = await fetch"),
        _Reference("bridge.js").toString()
    ].join("\n");
    files.set("/reference/game.mjs", `import * as physics from './classic.mjs';\nimport * as bricks from './stones.mjs';\nconst {${Object.keys(physics)}} = physics;\nconst {${Object.keys(bricks)}} = bricks;\nconst resources = new Map(await Promise.all(${JSON.stringify(ASSETS)}.map(async name => [name, new DataView(await (await fetch('/reference/' + name)).arrayBuffer())])));\nexport function CreateGame(profile) {\nfunction Mount() {\n${body}\n}\nreturn Mount()(profile);\n}\n`);
    files.set("/reference/classic.mjs", _Reference("../classic1986/classic.mjs"));
    files.set("/reference/stones.mjs", _Reference("../bolo-1986/docs/stones.mjs"));
    files.set("/reference/bot.mjs", _Reference("bot.mjs"));
    for (const asset of ASSETS) files.set("/reference/" + asset, _Reference("../bolo-1986/docs/" + asset));
    files.set("/pilot/provenance.json", JSON.stringify(hashes));
    for (const file of ["index.html", "style.css", "app.mjs", "profile.mjs", "worker.mjs"]) files.set("/pilot/" + file, readFileSync(path.join(ROOT, "dev/pilots/bolo", file)));
    files.set("/pilot/page-worker.mjs", readFileSync(path.join(ROOT, "dev/pilots/bolo-native/page-worker.mjs")));
    files.set("/", files.get("/pilot/index.html"));
    for (const file of ["browser-agent.mjs", "native-agent.mjs", "gate.mjs", "contract.mjs", "validation.mjs", "protocol-version.mjs"]) files.set("/src/" + file, readFileSync(path.join(ROOT, "src", file)));
    files.set("/assets/logo.svg", readFileSync(path.join(ROOT, "assets/logo.svg")));
    files.set("/pilot/i18x.mjs", readFileSync(path.join(ROOT, "node_modules/gulp-mu-gulp-api/src/i18x-engine.mjs")));
    return files;
}

export async function ServeBoloPilot() {
    if (existsSync(STATE)) throw new Error('Pilot state exists. Run gulp stop:bolo-pilot or inspect the recorded process before removing stale state.<context="build message"/>'.i18xTrans());
    const files = await PilotFiles();
    const token = randomBytes(32).toString("hex");
    const server = createServer((_request, _response) => {
        if (_request.method === "POST" && _request.url === "/stop" && _request.headers.authorization === "Bearer " + token) {
            _response.end("AIGCF Bolo");
            server.close(); server.closeAllConnections(); return;
        }
        const url = new URL(_request.url, "http://127.0.0.1");
        if (_request.method !== "GET") { _response.writeHead(404).end(); return; }
        let content = files.get(url.pathname);
        if (url.pathname === "/pilot/text.json") {
            const locale = LOCALES.includes(url.searchParams.get("locale")) ? url.searchParams.get("locale") : "en-US";
            content = JSON.stringify({ phrases: PILOT_TEXT, lid: locale, dictionary: ReadJson("i18x/gulp/" + locale + ".json") });
        }
        if (content === undefined) { _response.writeHead(404).end(); return; }
        const types = { ".mjs": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml" };
        _response.writeHead(200, { "Content-Type": (url.pathname === "/" ? "text/html" : types[path.extname(url.pathname)] || "application/octet-stream") + "; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'self'; worker-src 'self'; object-src 'none'; frame-ancestors 'none'" });
        _response.end(content);
    });
    await new Promise((_resolve, _reject) => {
        const _Stop = () => { server.close(); server.closeAllConnections(); };
        server.once("error", _reject);
        server.once("close", () => {
            for (const signal of ["SIGINT", "SIGTERM", "disconnect"]) process.off(signal, _Stop);
            if (existsSync(STATE) && JSON.parse(readFileSync(STATE, "utf8")).token === token) rmSync(STATE);
            _resolve();
        });
        server.listen(0, "127.0.0.1", () => {
            try {
                mkdirSync(path.dirname(STATE), { recursive: true });
                writeFileSync(STATE, JSON.stringify({ port: server.address().port, token, pid: process.pid }), { flag: "wx" });
                for (const signal of ["SIGINT", "SIGTERM", "disconnect"]) process.once(signal, _Stop);
                console.log('Bolo browser pilot: <url/><context="build message"/>'.i18xTrans({ url: `http://127.0.0.1:${server.address().port}/` }));
            } catch (_error) { _reject(_error); _Stop(); }
        });
    });
}

export async function StopBoloPilot() {
    if (!existsSync(STATE)) return;
    const state = JSON.parse(readFileSync(STATE, "utf8"));
    if (!Number.isInteger(state.port) || state.port < 1 || state.port > 65535 || !/^[a-f0-9]{64}$/.test(state.token)) throw new Error('Invalid pilot state.<context="build message"/>'.i18xTrans());
    const response = await fetch(`http://127.0.0.1:${state.port}/stop`, { method: "POST", headers: { Authorization: "Bearer " + state.token }, signal: AbortSignal.timeout(3000), redirect: "error" });
    if (!response.ok || await response.text() !== "AIGCF Bolo") throw new Error('Pilot stop failed.<context="build message"/>'.i18xTrans());
}
