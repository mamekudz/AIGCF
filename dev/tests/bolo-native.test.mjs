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
function _Frame(_value) {
    const bytes = Buffer.from(JSON.stringify(_value)), header = Buffer.alloc(4);
    header.writeUInt32LE(bytes.length); return Buffer.concat([header, bytes]);
}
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
