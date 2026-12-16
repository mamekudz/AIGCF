import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { ROOT } from "../tools/core.mjs";
import { AllowedPage } from "../pilots/bolo-native/pages.mjs";
import { NativeError } from "../pilots/bolo-native/native-errors.mjs";

test("native host diagnostics distinguish registration, access denial, launch failure and disconnect", () => {
    assert.equal(NativeError("Specified native messaging host not found."), "host_missing");
    assert.equal(NativeError("Access to the specified native messaging host is forbidden."), "host_forbidden");
    assert.equal(NativeError("Failed to start native messaging host."), "host_start_failed");
    assert.equal(NativeError("Native host has exited.", true), "host_disconnected");
});

test("native extension accepts only the supported game documents", () => {
    assert.ok(AllowedPage("https://mamekudz.github.io/Bolo-Orignal-1986/"));
    assert.ok(AllowedPage("http://127.0.0.1:12345/pilot/index.html"));
    for (const url of ["https://mamekudz.github.io/other/", "https://example.com/Bolo-Orignal-1986/",
        "http://mamekudz.github.io/Bolo-Orignal-1986/", "http://user@127.0.0.1/", "file:///tmp/index.html"]) {
        assert.equal(AllowedPage(url), false);
    }
});

const ORIGIN = "chrome-extension://" + "a".repeat(32) + "/";
test("authorized tabs restore bridges after reload, without granting new tabs or restarting existing bridges", async () => {
    const { readFileSync } = await import("node:fs");
    const { runInNewContext } = await import("node:vm");
    const source = readFileSync(new URL("../pilots/bolo-native/background.mjs", import.meta.url), "utf8").replace(/^import .*;\r?\n/gm, "");
    let badge = "", present = false, denied = false, injections = 0;
    const grants = {};
    const chrome = {
        storage: { session: {
            get: async () => ({ ...grants }),
            set: async (_values) => Object.assign(grants, _values),
            remove: async (_key) => { delete grants[_key]; }
        } },
        action: {
            getBadgeText: async () => badge,
            setBadgeText: async (_details) => { badge = _details.text; }
        },
        scripting: { executeScript: async (_details) => {
            if (denied) throw new Error("activeTab revoked");
            if (_details.func) return [{ result: present }];
            injections++; present = true; return [{ result: { ready: true } }];
        } },
        windows: { onFocusChanged: { addListener() {} } },
        tabs: { onUpdated: { addListener() {} }, onRemoved: { addListener() {} }, onActivated: { addListener() {} } },
        runtime: { onMessage: { addListener() {} }, onConnect: { addListener() {} } }
    };
    const context = { chrome, AllowedPage, NativeError, URL };
    runInNewContext(source + "\nglobalThis.Restore = _RestoreTab; globalThis.Connect = _ConnectTab;", context);
    const tab = { id: 7, url: "https://mamekudz.github.io/Bolo-Orignal-1986/" };
    await context.Restore(7, { status: "complete" }, tab);
    assert.equal(injections, 0, "Unapproved tabs remain untouched");
    await context.Connect(tab);
    present = false;
    // Recreate the worker while retaining Chrome-owned per-tab state.
    const restarted = { chrome, AllowedPage, NativeError, URL };
    runInNewContext(source + "\nglobalThis.Restore = _RestoreTab;", restarted);
    context.Restore = restarted.Restore;
    await context.Restore(7, { status: "complete" }, tab);
    assert.equal(injections, 2);
    await context.Restore(7, { status: "complete" }, tab);
    assert.equal(injections, 2, "Duplicate completion must not disconnect an active bridge");
    await context.Restore(7, { url: "https://example.com/" }, tab);
    assert.equal(badge, "");
    present = false;
    await context.Restore(7, { status: "complete" }, tab);
    assert.equal(injections, 2, "Returning after leaving the allowed page requires authorization");
    badge = "ON"; denied = true;
    grants["authorized-tab-7"] = new URL(tab.url).origin;
    await context.Restore(7, { status: "complete" }, tab);
    assert.equal(badge, "", "Revoked Chrome permission clears the stale marker");
});

function _Frame(_value) {
    const bytes = Buffer.from(JSON.stringify(_value)), header = Buffer.alloc(4);
    header.writeUInt32LE(bytes.length); return Buffer.concat([header, bytes]);
}

test("focus diagnostics are opt-in, bounded, sanitized and cleared when disabled", async () => {
    const { readFileSync } = await import("node:fs");
    const { runInNewContext } = await import("node:vm");
    const source = readFileSync(new URL("../pilots/bolo-native/background.mjs", import.meta.url), "utf8").replace(/^import .*;\r?\n/gm, "");
    const state = {}, messages = [], focus = [], activation = [];
    const chrome = {
        storage: { session: { get: async () => ({ ...state }), set: async (_values) => Object.assign(state, _values) } },
        windows: { onFocusChanged: { addListener: (_listener) => focus.push(_listener) } },
        tabs: { onActivated: { addListener: (_listener) => activation.push(_listener) }, onUpdated: { addListener() {} }, onRemoved: { addListener() {} } },
        runtime: { id: "test", onMessage: { addListener: (_listener) => messages.push(_listener) }, onConnect: { addListener() {} } }
    };
    const context = { chrome, AllowedPage, NativeError, URL };
    runInNewContext(source + "\nglobalThis.Flush = () => diagnosticQueue;", context);
    const request = (_enabled) => new Promise((_resolve) => messages[0]({ type: "diagnostic", enabled: _enabled }, { id: "test" }, _resolve));
    focus[0](-1); await context.Flush(); assert.equal(state.diagnosticEvents, undefined);
    await request(true);
    const sender = { id: "test", tab: { id: 7, windowId: 3 }, frameId: 0, url: "https://mamekudz.github.io/Bolo-Orignal-1986/" };
    messages[0]({ type: "focus-diagnostic", event: "blur", focused: false, hidden: false, trusted: true, url: "private", text: "private" }, sender, () => {});
    focus[0](-1);
    activation[0]({ tabId: 8, windowId: 3 });
    await context.Flush();
    assert.deepEqual(Array.from(state.diagnosticEvents, (_event) => _event.event), ["popup-open", "page-blur", "browser-window-focus", "active-tab"]);
    assert.equal(JSON.stringify(state).includes("private"), false);
    const before = state.diagnosticEvents.length;
    messages[0]({ type: "focus-diagnostic", event: "blur" }, { ...sender, url: "https://example.com/" }, () => {});
    await context.Flush(); assert.equal(state.diagnosticEvents.length, before);
    for (let index = 0; index < 110; index++) focus[0](3);
    await context.Flush(); assert.equal(state.diagnosticEvents.length, 100);
    await request(false); assert.equal(state.diagnosticEvents.length, 0);
    focus[0](-1); await context.Flush(); assert.equal(state.diagnosticEvents.length, 0);
});
function _Host(_origin = ORIGIN) {
    const child = spawn(process.execPath, ["dev/pilots/bolo-native/host.mjs", _origin], {
        cwd: ROOT, windowsHide: true, env: { ...process.env, AIGCF_NATIVE_ORIGIN: ORIGIN }, stdio: ["pipe", "pipe", "pipe"]
    });
    const exited = once(child, "exit");
    let buffer = Buffer.alloc(0), replies = [], pending = [];
    child.stdout.on("data", (_chunk) => {
        buffer = Buffer.concat([buffer, _chunk]);
        while (buffer.length >= 4 && buffer.length >= 4 + buffer.readUInt32LE()) {
            const length = buffer.readUInt32LE(), value = JSON.parse(buffer.subarray(4, length + 4));
            buffer = buffer.subarray(length + 4);
            if (pending.length) pending.shift()(value); else replies.push(value);
        }
    });
    return { child, exited, reply: () => replies.length ? Promise.resolve(replies.shift()) : new Promise((_resolve) => pending.push(_resolve)) };
}
test("native host framing, handshake, rule actions and EOF", { timeout: 10000 }, async () => {
    const host = _Host();
    try {
        const hello = _Frame({ type: "hello", protocol: "aigcf-bolo-native/1" });
        host.child.stdin.write(hello.subarray(0, 2)); host.child.stdin.write(hello.subarray(2));
        assert.equal((await host.reply()).type, "ready");
        const { steer } = await import("../pilots/bolo-native/rules.mjs");
        for (let tick = 0; tick < 10; tick++) {
            const observation = { schema: "bolo-tracking-observation/1", tick, ball: { x: 200, y: 120, vx: 4, vy: -2 }, paddle: { x: 220, y: 270 } };
            host.child.stdin.write(_Frame({ id: tick + 1, generation: 2, observation }));
            assert.deepEqual((await host.reply()).action, JSON.parse(JSON.stringify(steer({ tick, research: observation }))));
        }
        host.child.stdin.end(); assert.equal((await host.exited)[0], 0);
    } finally { if (host.child.exitCode === null) host.child.kill(); }
});
test("native host rejects foreign origin, malformed handshake and oversized frame", { timeout: 10000 }, async () => {
    const foreign = _Host("chrome-extension://" + "b".repeat(32) + "/");
    assert.equal((await foreign.exited)[0], 2);
    for (const frame of [_Frame({ type: "hello", protocol: "unknown" }), Buffer.from([255, 255, 255, 127])]) {
        const host = _Host(); host.child.stdin.write(frame);
        assert.equal((await host.exited)[0], 3);
    }
});

 test("native model uses the packaged policy and rejects incomplete observations", { timeout: 10000 }, async () => {
    const { readFileSync } = await import("node:fs");
    const { CreatePolicy } = await import("../pilots/bolo-learning/policy.mjs");
    const model = JSON.parse(readFileSync(new URL("../pilots/bolo-native/model.json", import.meta.url)));
    const policy = CreatePolicy(model);
    const host = _Host();
    try {
        host.child.stdin.write(_Frame({ type: "hello", protocol: "aigcf-bolo-native/1", agent: "model" }));
        const ready = await host.reply();
        assert.equal(ready.agent, "counterfactual-classifier-001");
        assert.equal(ready.observation, "bolo-counterfactual/3");
        for (let tick = 0; tick < 32; tick++) {
            const observation = { schema: "bolo-counterfactual/3", tick, ball: { x: 200 + tick, y: 120 + tick * 8, vx: 4, vy: 5 }, paddle: { x: 220, y: 270 },
                clearance: [0, 0, 60, 30, 90, 5, 0, 50], stall: { ballStillTicks: tick, noProgressTicks: tick * 5, blocked: tick > 16 },
                motion: { vx: 1, vy: -2, friction: 0.9, gravityX: 0, gravityY: 0.1 } };
            host.child.stdin.write(_Frame({ id: tick + 1, generation: 3, observation }));
            const reply = await host.reply();
            assert.equal(reply.generation, 3);
            assert.deepEqual(reply.action, JSON.parse(JSON.stringify(policy.Action({ tick, research: observation }))));
        }
        host.child.stdin.write(_Frame({ id: 33, generation: 3, observation: { schema: "bolo-counterfactual/3", tick: 0 } }));
        assert.equal((await host.exited)[0], 3);
    } finally { if (host.child.exitCode === null) host.child.kill(); }
});


test("tab bridge reinjection replaces old listeners and reports legacy update state", async () => {
    const { readFileSync } = await import("node:fs");
    const { runInNewContext } = await import("node:vm");
    const source = readFileSync(new URL("../pilots/bolo-native/content.js", import.meta.url), "utf8");
    function _Fixture() {
        const listeners = new Map(), ports = [], messages = [];
        const window = {
            addEventListener(_type, _listener) { if (!listeners.has(_type)) listeners.set(_type, new Set()); listeners.get(_type).add(_listener); },
            removeEventListener(_type, _listener) { listeners.get(_type)?.delete(_listener); },
            postMessage(_message) { messages.push(_message); }
        };
        const context = { window, location: { origin: "https://mamekudz.github.io" }, chrome: { runtime: {
            connect() {
                const port = { onMessage: { addListener(_listener) { this.listener = _listener; } },
                    onDisconnect: { addListener(_listener) { this.listener = _listener; } },
                    postMessage(_message) { this.sent = _message; }, disconnect() { this.closed = true; this.onDisconnect.listener?.(); } };
                ports.push(port); return port;
            }
        } } };
        function Open() { for (const listener of listeners.get("message") || []) listener({ source: window, origin: context.location.origin,
            data: { source: "aigcf-native-page", channel: "test", type: "open", request: { agent: "model" } } }); }
        return { context, listeners, ports, messages, Open };
    }
    const fixture = _Fixture();
    runInNewContext(source, fixture.context); fixture.Open();
    assert.equal(fixture.ports.length, 1);
    assert.equal(fixture.ports[0].sent.agent, "model");
    runInNewContext(source, fixture.context);
    assert.equal(fixture.ports[0].closed, true);
    assert.equal(fixture.listeners.get("message").size, 1);
    fixture.Open();
    assert.equal(fixture.ports.length, 2);
    fixture.ports[0].onMessage.listener({ type: "connection", error: "host_disconnected" });
    assert.equal(fixture.messages.length, 1, "stale ports must not report errors into the new session");
    assert.equal(fixture.messages[0].error, "host_disconnected", "reinjection immediately releases the old session");
    fixture.ports[1].onMessage.listener({ type: "connection", state: "ready" });
    assert.equal(fixture.messages.at(-1).state, "ready");
    const legacy = _Fixture(); legacy.context.aigcfNativePilotInstalled = true;
    assert.equal(runInNewContext(source, legacy.context).requiresReload, true);
    assert.equal(legacy.ports.length, 0);
});


test("both native agents sustain 10000 sequential framed requests", { timeout: 60000 }, async () => {
    for (const agent of ["rule", "model"]) {
        const host = _Host();
        try {
            host.child.stdin.write(_Frame({ type: "hello", protocol: "aigcf-bolo-native/1", agent }));
            assert.equal((await host.reply()).type, "ready");
            const observation = { schema: agent === "model" ? "bolo-counterfactual/3" : "bolo-tracking-observation/1", tick: 0,
                ball: { x: 300, y: 200, vx: 4, vy: -2 }, paddle: { x: 320, y: 300 } };
            if (agent === "model") Object.assign(observation, { clearance: [96,80,40,60,30,10,5,50],
                stall: { ballStillTicks: 0, noProgressTicks: 0, blocked: false }, motion: { vx: 2, vy: -1, friction: 0.9, gravityX: 0, gravityY: 0 } });
            for (let id = 1; id <= 10000; id++) {
                observation.tick = id * 4;
                host.child.stdin.write(_Frame({ id, generation: 1, observation }));
                const reply = await host.reply();
                assert.equal(reply.id, id); assert.equal(reply.generation, 1);
                assert.equal(reply.action.ticks, 4);
                assert.ok(Number.isInteger(reply.action.dx) && Math.abs(reply.action.dx) <= 16);
            }
            host.child.stdin.end(); assert.equal((await host.exited)[0], 0);
        } finally { if (host.child.exitCode === null) host.child.kill(); }
    }
});
