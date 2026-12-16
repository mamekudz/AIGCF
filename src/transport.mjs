import { createServer } from "node:http";
import { once } from "node:events";
import { Challenge, Invalid, check } from "./core.mjs";
import { WebSocketServer } from "ws";
const LIMIT = 4 * 1024 * 1024;
function _Failure(_e) {
    if (_e instanceof Invalid)
        return {
            error: _e.message,
        };
    if (_e instanceof SyntaxError)
        return {
            error: "invalid_json",
        };
    console.error(_e.message);
    return {
        error: "engine_error",
    };
}
function _Budget(_max) {
    let start = 0,
        n = 0;
    return () => {
        if (performance.now() - start >= 1000) {
            start = performance.now();
            n = 0;
        }
        check(++n <= _max, "rate_limit");
    };
}
export async function listen({
    adapter: _adapter,
    api: _api,
    gate: _gate,
    port: _port = 0,
    dispatcher: _dispatcher,
    watchTicks: _watchTicks = false,
    localView: _localView,
}) {
    const core =
        _dispatcher ??
        new Challenge({
            adapter: _adapter,
            gate: _gate,
        });
    const ws = new WebSocketServer({
        noServer: true,
        maxPayload: LIMIT,
    });
    const routes = Object.values(_gate.registry).map((_c) => ({
        ..._c,
        pattern: new RegExp("^/v1" + _c.path.replace("{id}", "([0-9a-f-]{36})") + "$"),
    }));
    const _Valid = (_req) => !_req.headers.origin && _req.headers.host === "127.0.0.1:" + server.address()?.port;
    const external = _Budget(100),
        observations = _Budget(24),
        connections = _Budget(12);
    const http = new Set(),
        subscriptions = new Map();
    function _Broadcast(_id, _state) {
        const events = _gate.registry.timing && _gate.has("statistics") ? core.sessions.get(_id)?.events : undefined;
        for (const [peer, sub] of subscriptions) {
            if (sub.id !== _id || peer.readyState !== 1 || peer.bufferedAmount > LIMIT) continue;
            peer.send(
                JSON.stringify({
                    event: "tick",
                    tick: _state.tick,
                    status: _state.status,
                    events: events?.slice(sub.cursor),
                }),
            );
            sub.cursor = events?.length ?? 0;
        }
    }
    if (!_dispatcher || _watchTicks) core.onTick = _Broadcast;
    const _Invoke = async (_op, _args, _source, _epoch, _authorization) => {
        external();
        if (_op === "observe") observations();
        const value = await core.dispatch(_op, _args, _source, _epoch, _authorization);
        if ((_op === "step" && value.queuedUntil === undefined) || _op === "reset") _Broadcast(_args.id, value);
        if (_op === "close") for (const [peer, s] of subscriptions) if (s.id === _args.id) subscriptions.delete(peer);
        return value;
    };
    const server = createServer(async (_req, _res) => {
        const epoch = _gate.epoch;
        _res.setHeader("Content-Type", "application/json");
        _res.setHeader("Cache-Control", "no-store");
        http.add(_res);
        _gate.clients.set(_res, "REST");
        try {
            const local = "127.0.0.1:" + server.address().port;
            const read = _localView && _gate.registry[_localView.readOperation];
            const viewRead =
                read?.risk === "read" &&
                _req.method === read.method.toUpperCase() &&
                _req.url === "/v1" + read.path &&
                _req.headers.host === local &&
                _req.headers.origin === "http://" + local;
            check(_Valid(_req) || viewRead, "local_clients_only");
            if (_localView && read && _req.method === "GET" && _req.url === _localView.path) {
                _res.setHeader("Content-Type", "text/html; charset=utf-8");
                _res.setHeader(
                    "Content-Security-Policy",
                    "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'",
                );
                return _res.end(_localView.body);
            }
            if (_req.url === "/v1/commands.json" && _req.method === "GET")
                return _res.end(JSON.stringify(_gate.registry));
            if (_req.url === "/v1/openapi.json" && _req.method === "GET") return _res.end(JSON.stringify(_api));
            const route = routes.find((_c) => _c.method.toUpperCase() === _req.method && _c.pattern.test(_req.url));
            check(route, "unknown_path");
            const [, id] = _req.url.match(route.pattern);
            const chunks = [];
            let size = 0;
            for await (const b of _req) {
                size += b.length;
                check(size <= LIMIT, "body_limit");
                chunks.push(b);
            }
            if (size)
                check(_req.method === "POST" && _req.headers["content-type"]?.split(";")[0] === "application/json");
            const args = size ? JSON.parse(Buffer.concat(chunks).toString()) : {};
            check(args && typeof args === "object" && !Array.isArray(args) && !("id" in args));
            if (id) args.id = id;
            _res.end(JSON.stringify(await _Invoke(route.name, args, "rest", epoch, _req.headers.authorization)));
        } catch (e) {
            _res.statusCode = e instanceof Invalid || e instanceof SyntaxError ? 400 : 500;
            _res.end(JSON.stringify(_Failure(e)));
        } finally {
            http.delete(_res);
            _gate.clients.delete(_res);
        }
    });
    server.on("upgrade", (_req, _socket, _head) => {
        try {
            connections();
        } catch {
            return _socket.destroy();
        }
        if (
            !_Valid(_req) ||
            !["/v1/ws", "/v1/mcp-ws"].includes(_req.url) ||
            ws.clients.size >= 8 ||
            !_gate.snapshot().groups.length
        )
            return _socket.destroy();
        const epoch = _gate.epoch,
            source = _req.url.endsWith("mcp-ws") ? "mcp" : "ws";
        ws.handleUpgrade(_req, _socket, _head, (_peer) => {
            _gate.clients.set(_peer, source.toUpperCase());
            _peer.on("error", () => _peer.terminate());
            _peer.on("close", () => {
                _gate.clients.delete(_peer);
                subscriptions.delete(_peer);
            });
            let pending = 0;
            const quota = _Budget(40);
            _peer.on("message", async (_data) => {
                if (++pending > 8 || _peer.bufferedAmount > LIMIT) return _peer.close(1008);
                let id, out;
                try {
                    const r = JSON.parse(_data.toString());
                    check(Number.isSafeInteger(r?.id));
                    id = r.id;
                    quota();
                    if (r.watch !== undefined) check(r.op === "observe" && typeof r.watch === "boolean");
                    out = {
                        result: await _Invoke(r.op, r.args ?? {}, source, epoch, _req.headers.authorization),
                    };
                    if (r.watch)
                        subscriptions.set(_peer, {
                            id: r.args.id,
                        });
                    if (r.watch === false) subscriptions.delete(_peer);
                } catch (e) {
                    out = _Failure(e);
                }
                pending--;
                if (_peer.readyState === 1)
                    _peer.send(
                        JSON.stringify({
                            id,
                            ...out,
                        }),
                    );
            });
        });
    });
    const _Revoke = () => {
        for (const peer of ws.clients) peer.terminate();
        for (const res of http) res.destroy();
        subscriptions.clear();
    };
    _gate.listeners.add(_Revoke);
    let closing;
    const _Close = () =>
        (closing ??= (async () => {
            _gate.stop();
            _gate.listeners.delete(_Revoke);
            const stopped = new Promise((_resolve) => server.close(() => _resolve()));
            server.closeAllConnections();
            await new Promise((_resolve) => ws.close(() => _resolve()));
            await stopped;
            await core.close();
            await core.stopping;
        })());
    try {
        server.listen(_port, "127.0.0.1");
        await once(server, "listening");
    } catch (error) {
        await _Close();
        throw error;
    }
    return {
        url: "http://127.0.0.1:" + server.address().port + "/v1",
        gate: _gate,
        close: _Close,
    };
}
