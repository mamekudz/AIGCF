import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, rmSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { ROOT } from "./core.mjs";

const STATE_FILE = path.join(ROOT, ".local/preview.json");

export async function ServeDocs() {
    if (existsSync(STATE_FILE)) throw new Error('Preview state already exists. Run gulp stop; inspect stale state if the server is unreachable.<context="build message"/>'.i18xTrans());
    const token = randomBytes(32).toString("hex");
    const server = createServer((_request, _response) => {
        if (_request.method === "POST" && _request.url === "/stop" && _request.headers.authorization === "Bearer " + token) {
            _response.end("AIGCF");
            server.close();
            server.closeAllConnections();
            return;
        }
        if (_request.method !== "GET" || _request.url !== "/") {
            _response.writeHead(404).end();
            return;
        }
        const content = readFileSync(path.join(ROOT, "README.md"), "utf8").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
        _response.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "TDM-Reservation": "1", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" });
        _response.end(`<!doctype html><html lang="en"><meta charset="utf-8"><title>AIGCF</title><style>body{max-width:90ch;margin:3rem auto;font:16px/1.6 system-ui}pre{white-space:pre-wrap}</style><pre>${content}</pre></html>`);
    });
    await new Promise((_resolve, _reject) => {
        const _Stop = () => { server.close(); server.closeAllConnections(); };
        server.once("error", _reject);
        server.once("close", () => {
            process.off("SIGINT", _Stop);
            process.off("SIGTERM", _Stop);
            process.off("disconnect", _Stop);
            if (existsSync(STATE_FILE) && JSON.parse(readFileSync(STATE_FILE, "utf8")).token === token) rmSync(STATE_FILE);
            _resolve();
        });
        server.listen(0, "127.0.0.1", () => {
            try {
                mkdirSync(path.dirname(STATE_FILE), { recursive: true });
                writeFileSync(STATE_FILE, JSON.stringify({ port: server.address().port, token, pid: process.pid }), { flag: "wx" });
            } catch (_error) {
                _reject(_error);
                _Stop();
                return;
            }
            process.once("SIGINT", _Stop);
            process.once("SIGTERM", _Stop);
            if (process.connected) process.once("disconnect", _Stop);
            console.log('Documentation preview: <url/><context="build message"/>'.i18xTrans({ url: `http://127.0.0.1:${server.address().port}/` }));
        });
    });
}

export async function StopDocs() {
    if (!existsSync(STATE_FILE)) {
        console.log('No AIGCF preview is running.<context="build message"/>'.i18xTrans());
        return;
    }
    const state = JSON.parse(readFileSync(STATE_FILE, "utf8"));
    if (!Number.isInteger(state.port) || state.port < 1 || state.port > 65535 || !/^[a-f0-9]{64}$/.test(state.token)) throw new Error('Invalid preview state.<context="build message"/>'.i18xTrans());
    const response = await fetch(`http://127.0.0.1:${state.port}/stop`, { method: "POST", headers: { Authorization: "Bearer " + state.token }, signal: AbortSignal.timeout(3000), redirect: "error" });
    if (!response.ok || await response.text() !== "AIGCF") throw new Error('The preview did not accept the stop request.<context="build message"/>'.i18xTrans());
}
