import { createServer } from "node:http";
import { createServer as createHttpsServer } from "node:https";
import { once } from "node:events";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import { WebSocketServer } from "ws";
import { check, fields, integer } from "./validation.mjs";
import { NegotiateProfile, ValidateEpisode, ValidateProfileData } from "./game-profile.mjs";

export const COUPLING_VERSION = "aigcf-browser/1";
const LIMIT = 65536;
const _Hash = (_value) => createHash("sha256").update(_value).digest("hex");
function _Origin(_value) {
    const url = new URL(_value);
    check(url.origin === _value && !url.username && !url.password && (url.protocol === "https:" ||
        url.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)), "invalid_browser_origin");
    return _value;
}
function _Tls(_tls) {
    if (_tls == null) return null;
    check(typeof _tls === "object" && _tls.cert != null && _tls.key != null, "invalid_coupling_tls");
    return { cert: _tls.cert, key: _tls.key };
}

// Grants are created by local host code, never by an HTTP/browser endpoint.
export async function ListenBrowserCoupling({ agents: _agents, port: _port = 0, authMs: _authMs = 3000, tls: _tls } = {}) {
    check(_agents && typeof _agents === "object" && integer(_authMs, 50, 10000) && integer(_port, 0, 65535), "invalid_coupling_config");
    const tls = _Tls(_tls);
    const agents = new Map(Object.entries(_agents).map(([_id, _agent]) => {
        check(typeof _agent.create === "function" && Array.isArray(_agent.profiles), "invalid_registered_agent");
        return [_id, { create: _agent.create, profiles: structuredClone(_agent.profiles) }];
    }));
    const grants = new Map(), active = new Map(), stopping = new Set();
    let enabled = true, attempts = 0, windowStart = Date.now();
    const peers = new WebSocketServer({ noServer: true, maxPayload: LIMIT, perMessageDeflate: false });
    const request = (_req, _res) => {
        _res.writeHead(404, { "Cache-Control": "no-store", "Content-Type": "text/plain" }); _res.end("Not found");
    };
    const server = tls ? createHttpsServer(tls, request) : createServer(request);
    server.headersTimeout = 5000;
    server.requestTimeout = 5000;
    server.maxConnections = 32;
    function _Stop(_state) {
        if (_state.closed) return;
        _state.closed = true;
        clearTimeout(_state.authTimer); clearTimeout(_state.expiryTimer);
        if (_state.grant) active.delete(_state.grant.id);
        _state.peer.terminate();
        if (_state.agent) {
            const promise = Promise.resolve().then(() => _state.agent.Stop()).catch(() => {}).finally(() => stopping.delete(promise));
            stopping.add(promise);
        }
    }
    server.on("upgrade", (_req, _socket, _head) => {
        const now = Date.now();
        if (now - windowStart >= 1000) { attempts = 0; windowStart = now; }
        const origin = _req.headers.origin;
        if (!enabled || ++attempts > 12 || peers.clients.size >= 8 || _req.url !== "/couple" ||
            _req.headers.host !== `127.0.0.1:${server.address().port}` || typeof origin !== "string" ||
            ![...grants.values()].some((_grant) => _grant.origin === origin && _grant.expiresAt > now)) return _socket.destroy();
        peers.handleUpgrade(_req, _socket, _head, (_peer) => {
            const state = { peer: _peer, origin, closed: false, busy: false, id: 0, tick: -1, messages: 0, windowStart: Date.now() };
            state.authTimer = setTimeout(() => _Stop(state), _authMs);
            _peer.on("error", () => _Stop(state));
            _peer.on("close", () => _Stop(state));
            _peer.on("message", async (_bytes, _binary) => {
                if (state.closed) return;
                if (state.busy) return _Stop(state);
                if (Date.now() - state.windowStart >= 1000) { state.messages = 0; state.windowStart = Date.now(); }
                if (++state.messages > 120) return _Stop(state);
                state.busy = true;
                try {
                    check(!_binary, "text_frames_only");
                    const message = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(_bytes));
                    let reply;
                    if (!state.grant) {
                        fields(message, ["type", "protocol", "ticket"]);
                        check(message.type === "pair" && message.protocol === COUPLING_VERSION && typeof message.ticket === "string" && message.ticket.length === 43, "invalid_pairing");
                        const key = _Hash(message.ticket), grant = grants.get(key);
                        check(grant && grant.origin === origin && grant.expiresAt > Date.now(), "invalid_pairing");
                        grants.delete(key); // Consume before starting a process, including failed starts.
                        clearTimeout(state.authTimer);
                        state.grant = grant; state.episode = randomUUID(); state.session = randomUUID();
                        active.set(grant.id, state);
                        state.expiryTimer = setTimeout(() => _Stop(state), grant.durationMs);
                        state.agent = agents.get(grant.agent).create(structuredClone(grant.selection));
                        check(state.agent && typeof state.agent.Start === "function" && typeof state.agent.Request === "function" && typeof state.agent.Stop === "function", "invalid_registered_agent");
                        await state.agent.Start();
                        reply = { type: "paired", protocol: COUPLING_VERSION, session: state.session, episode: state.episode, ...grant.selection, options: grant.options };
                    } else {
                        check(integer(message?.id, 1, Number.MAX_SAFE_INTEGER) && message.id > state.id && message.episode === state.episode, "stale_browser_request");
                        state.id = message.id;
                        const { profile, mode } = state.grant.selection;
                        if (message.type === "observe") {
                            fields(message, ["type", "id", "episode", "tick", "data"]);
                            check(integer(message.tick, 0, Number.MAX_SAFE_INTEGER) && message.tick > state.tick &&
                                (mode !== "steps" || message.tick === state.tick + 1), "stale_browser_tick");
                            ValidateProfileData(profile, "observation", message.data);
                            state.tick = message.tick;
                            const action = await state.agent.Request(message.data, { episode: state.episode });
                            ValidateProfileData(profile, "action", action);
                            reply = { type: "action", id: message.id, episode: state.episode, tick: message.tick, data: action };
                        } else if (message.type === "reset") {
                            fields(message, ["type", "id", "episode", "options"]);
                            check(profile.capabilities.reset, "reset_not_supported");
                            ValidateEpisode(profile, message.options === undefined ? {} : message.options);
                            state.episode = randomUUID(); state.tick = -1;
                            reply = { type: "reset", id: message.id, episode: state.episode, options: message.options ?? {} };
                        } else if (message.type === "stop") {
                            fields(message, ["type", "id", "episode"]); _Stop(state); return;
                        } else check(false, "unknown_browser_operation");
                    }
                    if (state.closed || !enabled) return;
                    const text = JSON.stringify(reply);
                    check(Buffer.byteLength(text) <= LIMIT && _peer.bufferedAmount <= LIMIT, "coupling_output_limit");
                    _peer.send(text);
                } catch { _Stop(state); }
                finally { state.busy = false; }
            });
        });
    });
    server.listen(_port, "127.0.0.1");
    try { await once(server, "listening"); }
    catch (_error) { peers.close(); server.close(); throw _error; }
    const url = `${tls ? "wss" : "ws"}://127.0.0.1:${server.address().port}/couple`;
    const cleanup = setInterval(() => { for (const [key, grant] of grants) if (grant.expiresAt <= Date.now()) grants.delete(key); }, 1000);
    cleanup.unref();
    function Grant({ origin: _origin, agent: _agent, requirements: _requirements, options: _options = {}, ticketMs: _ticketMs = 60000, durationMs: _durationMs = 300000 }) {
        check(enabled && grants.size + active.size < 16, "coupling_stopped_or_full");
        _Origin(_origin);
        check(agents.has(_agent) && integer(_ticketMs, 50, 60000) && integer(_durationMs, 50, 3600000), "invalid_grant");
        const selection = NegotiateProfile(agents.get(_agent).profiles, _requirements);
        ValidateEpisode(selection.profile, _options);
        const ticket = randomBytes(32).toString("base64url"), id = randomUUID(), expiresAt = Date.now() + _ticketMs;
        grants.set(_Hash(ticket), { id, origin: _origin, agent: _agent, selection, options: structuredClone(_options), expiresAt, durationMs: _durationMs });
        return { id, url, ticket, expiresAt };
    }
    function Revoke(_id) {
        for (const [key, grant] of grants) if (grant.id === _id) grants.delete(key);
        const state = active.get(_id); if (state) _Stop(state);
    }
    async function StopAll() {
        enabled = false; grants.clear();
        for (const state of [...active.values()]) _Stop(state);
        for (const peer of peers.clients) peer.terminate();
        await Promise.all([...stopping]);
    }
    let closing;
    function Close() { return closing ??= (async () => {
        clearInterval(cleanup); await StopAll();
        await new Promise((_resolve) => peers.close(_resolve));
        const closed = new Promise((_resolve) => server.close(_resolve));
        server.closeAllConnections(); await closed;
    })(); }
    return { url, Grant, Revoke, StopAll, Close };
}
