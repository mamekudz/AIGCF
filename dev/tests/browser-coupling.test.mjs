import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { join } from "node:path";
import WebSocket from "ws";
import { ListenBrowserCoupling } from "../../src/browser-coupling.mjs";
import { BrowserConnection } from "../../src/browser-connection.mjs";
import { ProcessAgent } from "../../src/process-agent.mjs";
import { ValidateProfileData } from "../../src/game-profile.mjs";
import { GRID_PROFILE, GRID_REQUIREMENTS, GridReference } from "../../examples/grid.mjs";
const ORIGIN = "http://127.0.0.1:8123";
const _Grant = (_service, _extra = {}) => _service.Grant({ origin: ORIGIN, agent: "grid", requirements: GRID_REQUIREMENTS, ..._extra });
function _Fake(_counts, _delay = 0) {
    return { profiles: [GRID_PROFILE], create: () => ({
        async Start() { _counts.starts++; }, async Stop() { _counts.stops++; },
        async Request(_observation) {
            _counts.requests = (_counts.requests ?? 0) + 1;
            if (_delay) await new Promise((_resolve) => setTimeout(_resolve, _delay));
            return { move: _observation.position[0] < 4 ? "right" : "down" };
        },
    }) };
}
async function _Connect(_url, _options = {}) {
    const peer = new WebSocket(_url, { origin: ORIGIN, ..._options });
    peer.on("error", () => {});
    await once(peer, "open"); return peer;
}
function _Exchange(_peer, _message) {
    return new Promise((_resolve, _reject) => {
        const timer = setTimeout(() => { clean(); _reject(new Error("test_timeout")); }, 3000);
        const closed = () => { clean(); _reject(new Error("connection_closed")); };
        const message = (_data) => { clean(); _resolve(JSON.parse(_data)); };
        const clean = () => { clearTimeout(timer); _peer.off("message", message); _peer.off("close", closed); };
        _peer.once("message", message); _peer.once("close", closed);
        _peer.send(JSON.stringify(_message));
    });
}
const _Pair = (_peer, _ticket) => _Exchange(_peer, { type: "pair", protocol: "aigcf-browser/1", ticket: _ticket });

test("single-use grants bind origin, host and registered agent before process start", async () => {
    const counts = { starts: 0, stops: 0 }, service = await ListenBrowserCoupling({ agents: { grid: _Fake(counts) } });
    try {
        const grant = _Grant(service);
        await assert.rejects(_Connect(grant.url, { origin: "https://unapproved.example" }));
        await assert.rejects(_Connect(grant.url, { headers: { Host: "evil.example" } }));
        assert.equal(counts.starts, 0);
        const first = await _Connect(grant.url), paired = await _Pair(first, grant.ticket);
        assert.equal(paired.profile.id, GRID_PROFILE.id); assert.equal(counts.starts, 1);
        _Grant(service);
        const second = await _Connect(grant.url);
        await assert.rejects(_Pair(second, grant.ticket), /connection_closed/);
        assert.equal(counts.starts, 1);
        service.Revoke(grant.id); await once(first, "close");
        assert.equal(counts.stops, 1);
        assert.throws(() => _Grant(service, { agent: "unregistered" }));
        assert.throws(() => _Grant(service, { origin: "null" }));
        assert.throws(() => _Grant(service, { requirements: { ...GRID_REQUIREMENTS, mode: "unknown" } }));
    } finally { await service.Close(); }
});

test("episode reset invalidates old actions, tick duplicates and command injection fail closed", async () => {
    const counts = { starts: 0, stops: 0 }, service = await ListenBrowserCoupling({ agents: { grid: _Fake(counts) } });
    try {
        const grant = _Grant(service), peer = await _Connect(grant.url), paired = await _Pair(peer, grant.ticket);
        const reset = await _Exchange(peer, { type: "reset", id: 1, episode: paired.episode });
        assert.notEqual(reset.episode, paired.episode);
        await assert.rejects(_Exchange(peer, { type: "observe", id: 2, episode: paired.episode, tick: 0, data: new GridReference().Observe() }), /connection_closed/);
        for (const inject of [false, true]) {
            const next = _Grant(service), socket = await _Connect(next.url), ready = await _Pair(socket, next.ticket);
            const request = { type: "observe", id: 1, episode: ready.episode, tick: 0, data: new GridReference().Observe() };
            if (inject) request.command = "untrusted-command";
            else { await _Exchange(socket, request); request.id = 2; }
            await assert.rejects(_Exchange(socket, request), /connection_closed/);
        }
    } finally { await service.Close(); }
    assert.equal(counts.starts, counts.stops);
});

test("expiry, revoke during pending work and the global stop discard late answers", async () => {
    const counts = { starts: 0, stops: 0 }, service = await ListenBrowserCoupling({ agents: { grid: _Fake(counts, 100) } });
    try {
        const expired = _Grant(service, { ticketMs: 50 });
        await new Promise((_resolve) => setTimeout(_resolve, 70));
        await assert.rejects(_Connect(expired.url));
        const grant = _Grant(service), peer = await _Connect(grant.url), paired = await _Pair(peer, grant.ticket);
        const pending = assert.rejects(_Exchange(peer, { type: "observe", id: 1, episode: paired.episode, tick: 0, data: new GridReference().Observe() }), /connection_closed/);
        for (let wait = 0; !counts.requests && wait < 100; wait++) await new Promise((_resolve) => setTimeout(_resolve, 2));
        assert.equal(counts.requests, 1);
        service.Revoke(grant.id); await pending;
        const next = _Grant(service), second = await _Connect(next.url); await _Pair(second, next.ticket);
        const closed = once(second, "close"); await service.StopAll(); await closed;
        assert.throws(() => _Grant(service), /coupling_stopped_or_full/);
        assert.equal(counts.starts, counts.stops);
    } finally { await service.Close(); }
});

test("real browser couples to Python, solves eight-step grid and resets without reusing an episode", {
    skip: !process.env.AIGCF_REFERENCE_ROOT && "Set AIGCF_REFERENCE_ROOT for Playwright", timeout: 30000,
}, async () => {
    const python = spawnSync(process.env.AIGCF_PYTHON || (process.platform === "win32" ? "python" : "python3"),
        ["-c", "import sys; print(sys.executable)"], { encoding: "utf8", windowsHide: true });
    assert.equal(python.status, 0, python.stderr);
    const { launch } = await import(pathToFileURL(join(process.env.AIGCF_REFERENCE_ROOT, "deps.mjs")));
    const pageServer = createServer((_req, _res) => {
        if (_req.url === "/client.mjs") { _res.setHeader("Content-Type", "text/javascript"); _res.end(readFileSync(new URL("../../src/browser-connection.mjs", import.meta.url))); }
        else if (["/game-profile.mjs", "/gate.mjs", "/validation.mjs"].includes(_req.url)) {
            _res.setHeader("Content-Type", "text/javascript"); _res.end(readFileSync(new URL("../../src" + _req.url, import.meta.url)));
        } else _res.end("<!doctype html><title>AIGCF local coupling test</title>");
    });
    pageServer.listen(0, "127.0.0.1"); await once(pageServer, "listening");
    const origin = `http://127.0.0.1:${pageServer.address().port}`, processes = [];
    const service = await ListenBrowserCoupling({ agents: { grid: { profiles: [GRID_PROFILE], create: () => {
        const process = new ProcessAgent({ command: python.stdout.trim(), args: ["-B", "-u", fileURLToPath(new URL("../pilots/grid/bot.py", import.meta.url))],
            profile: "grid-navigation/1", validate: (_action) => ValidateProfileData(GRID_PROFILE, "action", _action) });
        processes.push(process); return process;
    } } } });
    const browser = await launch();
    try {
        const page = await browser.newPage(); await page.goto(origin);
        const grant = _Grant(service, { origin });
        const result = await page.evaluate(async (_grant) => {
            const { BrowserConnection } = await import("/client.mjs");
            const client = new BrowserConnection(_grant); const ready = await client.Open();
            const position = [0, 0], actions = [];
            for (let tick = 0; tick < 8; tick++) {
                const action = await client.Request({ position, target: [4, 4], bounds: [5, 5] }, tick);
                actions.push(action); position[action.move === "right" ? 0 : 1]++;
            }
            await client.Reset();
            const resetEpisode = client.episode;
            const first = await client.Request({ position: [0, 0], target: [4, 4], bounds: [5, 5] }, 0);
            client.Stop();
            return { position, actions, changed: resetEpisode !== ready.episode, first };
        }, grant);
        assert.deepEqual(result.position, [4, 4]); assert(result.changed); assert.deepEqual(result.first, { move: "right" });
        const replay = new GridReference(); result.actions.forEach((_action) => replay.Apply(_action));
        assert.deepEqual(replay.Result(), { success: true, steps: 8 });
    } finally {
        await browser.close(); await service.Close();
        await new Promise((_resolve) => pageServer.close(_resolve));
    }
    assert(processes.every((_process) => _process.state === "stopped"));
});

test("short active grants expire and idle unauthenticated sockets cannot retain access", async () => {
    const counts = { starts: 0, stops: 0 }, service = await ListenBrowserCoupling({ agents: { grid: _Fake(counts) }, authMs: 50 });
    try {
        const grant = _Grant(service, { durationMs: 100 });
        const peer = await _Connect(grant.url); await _Pair(peer, grant.ticket);
        await once(peer, "close"); assert.equal(counts.stops, 1);
        _Grant(service);
        const idle = await _Connect(service.url); await once(idle, "close");
        assert.equal(counts.starts, 1);
    } finally { await service.Close(); }
});

test("two browser grants have isolated episodes and no reset without the capability", async () => {
    const counts = { starts: 0, stops: 0 }, agent = _Fake(counts);
    const profile = structuredClone(GRID_PROFILE); profile.capabilities.reset = false; agent.profiles = [profile];
    const service = await ListenBrowserCoupling({ agents: { grid: agent } });
    try {
        const options = { requirements: { ...GRID_REQUIREMENTS, required: ["headless"] } };
        const a = _Grant(service, options), b = _Grant(service, options);
        const first = await _Connect(a.url), second = await _Connect(b.url);
        const left = await _Pair(first, a.ticket), right = await _Pair(second, b.ticket);
        assert.notEqual(left.session, right.session); assert.notEqual(left.episode, right.episode);
        await assert.rejects(_Exchange(first, { type: "reset", id: 1, episode: left.episode }), /connection_closed/);
        const reply = await _Exchange(second, { type: "observe", id: 1, episode: right.episode, tick: 0, data: new GridReference().Observe() });
        assert.deepEqual(reply.data, { move: "right" });
    } finally { await service.Close(); }
});

import { ServeGridBrowser } from "../tools/grid-browser.mjs";
test("the visible grid example connects, runs, resets and disconnects without exposing tickets in URLs", {
    skip: !process.env.AIGCF_REFERENCE_ROOT && "Set AIGCF_REFERENCE_ROOT for Playwright", timeout: 30000,
}, async () => {
    const python = spawnSync(process.env.AIGCF_PYTHON || (process.platform === "win32" ? "python" : "python3"),
        ["-c", "import sys; print(sys.executable)"], { encoding: "utf8", windowsHide: true });
    assert.equal(python.status, 0);
    const service = await ServeGridBrowser(python.stdout.trim());
    const { launch } = await import(pathToFileURL(join(process.env.AIGCF_REFERENCE_ROOT, "deps.mjs")));
    const browser = await launch();
    try {
        assert.equal((await fetch(service.url + "/.local/backup.json")).status, 404);
        const page = await browser.newPage(), requests = [], errors = [];
        page.on("request", (_request) => requests.push(_request.url()));
        page.on("pageerror", (_error) => errors.push(_error.message));
        await page.goto(service.url);
        await page.fill("#ticket", service.grant.ticket); await page.click("#connect");
        await page.waitForFunction(() => document.getElementById("status").textContent.startsWith("Connected"));
        assert.equal(await page.inputValue("#ticket"), "");
        await page.click("#run");
        await page.waitForFunction(() => document.getElementById("status").textContent === "Solved in 8 steps");
        await page.click("#reset");
        await page.waitForFunction(() => document.getElementById("status").textContent === "New episode ready");
        await page.click("#stop");
        assert.equal(await page.locator("#status").textContent(), "Disconnected");
        assert(requests.every((_url) => !_url.includes(service.grant.ticket)));
        assert.deepEqual(errors, []);
    } finally { await browser.close(); await service.Close(); }
});

test("browser client accepts loopback ws and wss coupling URLs only", () => {
    const ticket = "A".repeat(43);
    assert.equal(new BrowserConnection({ url: "ws://127.0.0.1:8123/couple", ticket }).url, "ws://127.0.0.1:8123/couple");
    assert.equal(new BrowserConnection({ url: "wss://127.0.0.1:8123/couple", ticket }).url, "wss://127.0.0.1:8123/couple");
    for (const url of ["wss://localhost:8123/couple", "https://127.0.0.1:8123/couple", "wss://127.0.0.1:8123/other",
        "wss://192.168.0.69:8123/couple", "ws://127.0.0.1:8123/couple?ticket=1"]) {
        assert.throws(() => new BrowserConnection({ url, ticket }), /invalid_coupling_url/);
    }
});

test("oversized and binary frames, extra pairing fields and invalid agent output fail closed", async () => {
    const counts = { starts: 0, stops: 0 }, bad = _Fake(counts);
    bad.create = () => ({ async Start() { counts.starts++; }, async Stop() { counts.stops++; }, async Request() { return { move: "teleport" }; } });
    const service = await ListenBrowserCoupling({ agents: { grid: bad } });
    try {
        for (const data of [Buffer.from("binary"), "x".repeat(65537)]) {
            _Grant(service); const peer = await _Connect(service.url), closed = once(peer, "close");
            peer.send(data); await closed;
        }
        const grant = _Grant(service), peer = await _Connect(service.url);
        await assert.rejects(_Exchange(peer, { type: "pair", protocol: "aigcf-browser/1", ticket: grant.ticket, command: "untrusted" }), /connection_closed/);
        assert.equal(counts.starts, 0);
        const valid = await _Connect(service.url), paired = await _Pair(valid, grant.ticket);
        await assert.rejects(_Exchange(valid, { type: "observe", id: 1, episode: paired.episode, tick: 0, data: new GridReference().Observe() }), /connection_closed/);
    } finally { await service.Close(); }
    assert.equal(counts.starts, counts.stops);
});
