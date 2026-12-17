import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { request } from "node:http";
import { PassThrough, Writable } from "node:stream";
import { fileURLToPath } from "node:url";
import WebSocket from "ws";
import { Listen, Proxy, Stdio, Gate, Contract, PRACTICE, Invalid } from "aigcf";
import { Rotation, SPEC, DESCRIPTOR } from "./fixtures/rotation.mjs";
import PACKAGE from "../../package.json" with { type: "json" };

test("MCP reports the implementation version independently of the negotiated protocol", async () => {
    for (const serverVersion of [undefined, "host-1.2.3"]) {
        const input = new PassThrough(), output = new PassThrough();
        let text = "";
        output.on("data", (_chunk) => { text += _chunk; });
        const running = Stdio({ challenge: { async close() {} }, prefix: "fixture", tools: [], input, output, serverVersion });
        input.end(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-11-25" } }) + "\n");
        await running;
        const reply = JSON.parse(text);
        assert.equal(reply.result.serverInfo.version, serverVersion ?? PACKAGE.version);
        assert.equal(reply.result.protocolVersion, "2025-11-25");
    }
});

test("proxy times out a silent connection without replay and permits an explicit new request", { timeout: 2000 }, async (_test) => {
    const sockets = [];
    const client = Proxy(12345, () => {
        const socket = { readyState: 0, sent: [], send(_data) { this.sent.push(JSON.parse(_data)); }, close() { this.readyState = 3; } };
        sockets.push(socket);
        queueMicrotask(() => { socket.readyState = 1; socket.onopen(); });
        return socket;
    }, { timeoutMs: 40 });
    _test.after(() => client.close());
    const calls = Array.from({ length: 8 }, () => client.dispatch("step", { id: "fixture" }));
    const failures = await Promise.allSettled(calls);
    assert.ok(failures.every((_result) => _result.status === "rejected" && _result.reason.message === "timeout"));
    assert.equal(sockets[0].readyState, 3);
    assert.equal(sockets[0].sent.length, 8);
    const next = client.dispatch("catalog");
    await new Promise((_resolve) => setImmediate(_resolve));
    assert.equal(sockets.length, 2);
    assert.equal(sockets[1].sent.length, 1);
    sockets[0].onmessage({ data: JSON.stringify({ id: 1, result: "late" }) });
    sockets[1].onmessage({ data: JSON.stringify({ id: sockets[1].sent[0].id, result: "fresh" }) });
    assert.equal(await next, "fresh");
});

test("proxy bounds connection establishment and rejects invalid deadlines", { timeout: 2000 }, async (_test) => {
    const client = Proxy(12345, () => ({ readyState: 0, close() { this.readyState = 3; } }), { timeoutMs: 20 });
    _test.after(() => client.close());
    await assert.rejects(client.dispatch("catalog"), /timeout/);
    for (const timeoutMs of [0, -1, Infinity, 1.5]) assert.throws(() => Proxy(12345, undefined, { timeoutMs }), /invalid_timeout/);
});

async function _Setup(_test) {
    const adapter = new Rotation();
    const contract = Contract(DESCRIPTOR);
    const gate = new Gate(contract.registry, { enabled: PRACTICE });
    const app = await Listen({ adapter, gate, api: contract.api });
    _test.after(() => app.close());
    const _Post = async (_path, _data) => {
        const response = await fetch(app.url + _path, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(_data),
        });
        return { status: response.status, data: await response.json() };
    };
    return { ...app, ...contract, adapter, Post: _Post, port: Number(new URL(app.url).port) };
}

async function _Socket(_test, _url) {
    const peer = new WebSocket(_url.replace("http", "ws") + "/ws");
    _test.after(() => peer.terminate());
    await once(peer, "open");
    return peer;
}

async function _Call(_peer, _request) {
    const message = once(_peer, "message");
    _peer.send(typeof _request === "string" ? _request : JSON.stringify(_request));
    return JSON.parse((await message)[0].toString());
}

test(
    "REST discovery, WebSocket controls, watches and replay reports share one session",
    { timeout: 10000 },
    async (_test) => {
        const app = await _Setup(_test);
        assert.deepEqual(await (await fetch(app.url + "/commands.json")).json(), app.registry);
        assert.deepEqual(await (await fetch(app.url + "/openapi.json")).json(), app.api);
        const created = await app.Post("/sessions", SPEC);
        assert.equal(created.status, 200);
        const { id } = created.data;
        const peer = await _Socket(_test, app.url);
        const observed = await _Call(peer, { id: 1, op: "observe", args: { id }, watch: true });
        assert.deepEqual(observed.result.grid, [[[0]]]);
        const tick = once(peer, "message");
        assert.equal(
            (await app.Post(`/sessions/${id}/step`, { inputs: [{ rotate: 1, ticks: 1 }] })).data.status,
            "won",
        );
        assert.deepEqual(JSON.parse((await tick)[0]), { event: "tick", tick: 1, status: "won" });
        const replay = (await _Call(peer, { id: 2, op: "export", args: { id } })).result;
        assert.equal((await app.Post("/verify", { replay })).data.valid, true);
        assert.equal((await app.Post("/report", { replay })).data.official, false);
        const response = await fetch(app.url + "/sessions/" + id, { method: "DELETE" });
        assert.deepEqual(await response.json(), { closed: true });
        assert.equal(app.adapter.opened, app.adapter.closed);
    },
);

test(
    "REST and WebSocket reject malformed input, foreign origins, wrong hosts and disabled groups",
    { timeout: 10000 },
    async (_test) => {
        const app = await _Setup(_test);
        for (const [headers, expected] of [
            [{ Origin: "https://example.invalid" }, "local_clients_only"],
            [{ Host: "foreign.invalid" }, "local_clients_only"],
        ]) {
            const result = await new Promise((_resolve, _reject) => {
                const req = request(app.url + "/catalog", { headers }, (_res) => {
                    let body = "";
                    _res.on("data", (_chunk) => (body += _chunk));
                    _res.on("end", () => _resolve(JSON.parse(body)));
                });
                req.on("error", _reject);
                req.end();
            });
            assert.equal(result.error, expected);
        }
        const malformed = await fetch(app.url + "/sessions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: "{",
        });
        assert.equal(malformed.status, 400);
        assert.equal((await malformed.json()).error, "invalid_json");
        assert.equal((await app.Post("/sessions", { ...SPEC, id: "injected" })).status, 400);
        assert.equal((await (await fetch(app.url + "/missing")).json()).error, "unknown_path");
        const peer = await _Socket(_test, app.url);
        assert.equal((await _Call(peer, "{")).error, "invalid_json");
        assert.equal((await _Call(peer, { id: 1, op: "unknown" })).error, "unknown_command");
        assert.equal((await _Call(peer, { id: 2, op: "catalog", watch: true })).error, "invalid_request");
        const denied = new WebSocket(app.url.replace("http", "ws") + "/ws", { origin: "https://example.invalid" });
        const error = once(denied, "error");
        await error;
        denied.terminate();
        app.gate.change("play", false);
        assert.equal((await app.Post("/sessions", SPEC)).data.error, "group_disabled");
    },
);

test(
    "proxy multiplexes calls, preserves error IDs, reconnects after revocation and closes permanently",
    { timeout: 10000 },
    async (_test) => {
        const app = await _Setup(_test);
        const client = Proxy(app.port);
        _test.after(() => client.close());
        const [catalog, capabilities] = await Promise.all([
            client.dispatch("catalog"),
            client.dispatch("capabilities"),
        ]);
        assert.equal(catalog.engine, "rotation-build");
        assert.equal(capabilities.game, "rotation");
        await assert.rejects(client.dispatch("missing"), /unknown_command/);
        const pending = client.dispatch("catalog");
        const rejected = assert.rejects(pending, /revoked|portal_disabled/);
        app.gate.stop();
        await rejected;
        await assert.rejects(client.dispatch("catalog"), /portal_disabled/);
        app.gate.change("observe", true);
        assert.deepEqual(await client.dispatch("catalog"), catalog);
        await client.close();
        await assert.rejects(client.dispatch("catalog"), /proxy_closed/);
        assert.throws(() => Proxy(), /invalid_port/);
    },
);

test(
    "MCP subprocess discovers the REST contract and controls the same session through its proxy",
    { timeout: 10000 },
    async (_test) => {
        const app = await _Setup(_test);
        const child = spawn(process.execPath, [fileURLToPath(new URL("./fixtures/mcp.mjs", import.meta.url))], {
            env: { ...process.env, AIGCF_TEST_PORT: String(app.port) },
            stdio: ["pipe", "pipe", "pipe"],
            windowsHide: true,
        });
        _test.after(() => child.kill());
        let errors = "";
        child.stderr.on("data", (_chunk) => (errors += _chunk));
        const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
        let sequence = 0;
        const _Rpc = async (_method, _params = {}) => {
            child.stdin.write(
                JSON.stringify({ jsonrpc: "2.0", id: ++sequence, method: _method, params: _params }) + "\n",
            );
            const reply = JSON.parse((await lines.next()).value);
            assert.equal(reply.id, sequence);
            return reply;
        };
        assert.equal(
            (await _Rpc("initialize", { protocolVersion: "2025-11-25" })).result.protocolVersion,
            "2025-11-25",
        );
        child.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
        assert.deepEqual((await _Rpc("tools/list")).result.tools, app.tools);
        assert.equal((await _Rpc("resources/list")).result.resources[0].text, undefined);
        assert.deepEqual(
            JSON.parse((await _Rpc("resources/read", { uri: "rotation://commands" })).result.contents[0].text),
            app.registry,
        );
        assert.equal((await _Rpc("prompts/list")).result.prompts.length, 1);
        assert.equal((await _Rpc("prompts/get", { name: "practice" })).result.messages[0].role, "user");
        const { id } = (await app.Post("/sessions", SPEC)).data;
        const step = await _Rpc("tools/call", {
            name: "rotation_step",
            arguments: { id, inputs: [{ rotate: 1, ticks: 1 }] },
        });
        assert.equal(step.result.structuredContent.status, "won");
        assert.equal((await (await fetch(app.url + `/sessions/${id}/result`)).json()).solved, true);
        assert.equal(
            (await _Rpc("tools/call", { name: "rotation_step", arguments: { id, inputs: [{ rotate: 1, ticks: 1 }] } }))
                .result.isError,
            true,
        );
        assert.equal((await _Rpc("missing")).error.code, -32601);
        const exited = once(child, "exit");
        child.stdin.end();
        assert.equal((await exited)[0], 0, errors);
        assert.equal(errors, "");
        // Closing a bridge releases its connection, not the shared service or session.
        assert.equal((await (await fetch(app.url + `/sessions/${id}/result`)).json()).solved, true);
    },
);

test(
    "WebSocket request quotas preserve correlation IDs and oversized frames close the connection",
    { timeout: 10000 },
    async (_test) => {
        const app = await _Setup(_test);
        const peer = await _Socket(_test, app.url);
        for (let id = 1; id <= 40; id++) assert.ok((await _Call(peer, { id, op: "catalog" })).result);
        const limited = await _Call(peer, { id: 41, op: "catalog" });
        assert.equal(limited.id, 41);
        assert.equal(limited.error, "rate_limit");
        const oversized = await _Socket(_test, app.url);
        const closed = once(oversized, "close");
        oversized.send("x".repeat(4 * 1024 * 1024 + 1));
        await closed;
    },
);

test("stdio handles parse errors, invalid envelopes, images and cleanup on EOF", { timeout: 5000 }, async () => {
    const input = new PassThrough();
    const output = new PassThrough();
    let text = "";
    output.on("data", (_chunk) => (text += _chunk));
    let closed = false;
    const challenge = {
        async dispatch(_op) {
            if (_op === "error") throw new Invalid("group_disabled");
            return { tick: 0, png: "aW1hZ2U=" };
        },
        async close() {
            closed = true;
        },
    };
    const running = Stdio({
        challenge,
        prefix: "fixture",
        tools: [{ name: "fixture_observe" }, { name: "fixture_error" }],
        input,
        output,
    });
    input.end(
        [
            "{",
            "[]",
            '{"jsonrpc":"2.0","id":{},"method":"ping"}',
            '{"jsonrpc":"2.0","method":"notifications/initialized"}',
            '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"fixture_observe"}}',
            '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"fixture_error"}}',
            '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"unknown"}}',
        ].join("\n") + "\n",
    );
    await running;
    const replies = text
        .trim()
        .split("\n")
        .map((_line) => JSON.parse(_line));
    assert.equal(replies.length, 6);
    assert.equal(replies[0].error.code, -32700);
    assert.equal(replies[1].error.code, -32600);
    assert.equal(replies[2].id, null);
    assert.equal(replies[3].result.content[1].type, "image");
    assert.equal(replies[3].result.structuredContent.png, undefined);
    assert.equal(replies[4].result.isError, true);
    assert.equal(replies[5].error.code, -32602);
    assert.equal(closed, true);
});

test(
    "listener releases its port, clients and gate listeners, including failed startup",
    { timeout: 5000 },
    async (_test) => {
        const app = await _Setup(_test);
        const peer = await _Socket(_test, app.url);
        const closed = once(peer, "close");
        const secondGate = new Gate(app.registry, { enabled: PRACTICE });
        await assert.rejects(
            Listen({ adapter: new Rotation(), gate: secondGate, api: app.api, port: app.port }),
            /EADDRINUSE/,
        );
        assert.equal(secondGate.listeners.size, 0);
        await Promise.all([app.close(), app.close()]);
        await closed;
        assert.equal(app.gate.listeners.size, 0);
        assert.equal(app.gate.clients.size, 0);
        const replacement = await Listen({
            adapter: new Rotation(),
            gate: new Gate(app.registry),
            api: app.api,
            port: app.port,
        });
        await replacement.close();
    },
);

test("stdio releases the bridge on stream failure", { timeout: 5000 }, async () => {
    const input = new PassThrough();
    const output = new Writable({
        write(_chunk, _encoding, _callback) {
            _callback(new Error("output_closed"));
        },
    });
    let closed = false;
    const running = Stdio({
        input,
        output,
        prefix: "fixture",
        tools: [],
        challenge: {
            async close() {
                closed = true;
            },
        },
    });
    const rejected = assert.rejects(running, /output_closed/);
    input.end('{"jsonrpc":"2.0","id":1,"method":"ping"}\n');
    await rejected;
    assert.equal(closed, true);
    assert.equal(output.listenerCount("error"), 0);
});

import "./browser-coupling.test.mjs";
