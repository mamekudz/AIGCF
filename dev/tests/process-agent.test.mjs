import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { ProcessAgent } from "../../src/process-agent.mjs";
const BOT = fileURLToPath(new URL("fixtures/process-bot.mjs", import.meta.url));
const Make = (_mode, _options = {}) => new ProcessAgent({ command: process.execPath, args: [BOT, _mode],
    profile: "rotation/1", validate: (_action) => _action?.ticks === 1 && [-1, 0, 1].includes(_action.rotate),
    timeoutMs: 2000, ..._options });

test("isolated processes correlate fragmented actions, stop and never restart", async () => {
    const first = Make("fragment"), second = Make("normal");
    try {
        await Promise.all([first.Start(), second.Start()]);
        assert.notEqual(first.session, second.session);
        assert.deepEqual(await Promise.all([first.Request({ rotate: -1 }, { episode: "a" }),
            second.Request({ rotate: 1 }, { episode: "b" })]), [{ ticks: 1, rotate: -1 }, { ticks: 1, rotate: 1 }]);
        assert.match(first.diagnostics, /diagnostic/);
    } finally { await Promise.all([first.Stop(), second.Stop()]); }
    await assert.rejects(first.Request({}, { episode: "a" }), /agent_not_running/);
    await assert.rejects(first.Start(), /agent_already_started/);
});

for (const [mode, code] of [["version", /agent_incompatible/], ["eof", /agent_eof/],
    ["oversize", /agent_frame_limit/], ["timeout", /agent_timeout/]]) {
    test(`handshake fails closed: ${mode}`, async () => {
        const agent = Make(mode, { maxBytes: 512, timeoutMs: mode === "timeout" ? 200 : 10000 });
        try { await assert.rejects(agent.Start(), code); }
        finally { await agent.Stop(); }
        assert.equal(agent.state, "stopped");
    });
}
for (const [mode, code] of [["stale", /agent_stale_reply/], ["session", /agent_unexpected_reply/],
    ["invalid", /invalid_agent_action/], ["crash", /agent_eof/]]) {
    test(`action fails closed without retry: ${mode}`, async () => {
        const agent = Make(mode);
        try {
            await agent.Start();
            await assert.rejects(agent.Request({}, { episode: "current" }), code);
            assert.equal(agent.sequence, 1);
        } finally { await agent.Stop(); }
    });
}

test("stop revokes pending work and a busy process cannot queue another action", async () => {
    const agent = Make("late");
    await agent.Start();
    const pending = agent.Request({}, { episode: "a" });
    const rejection = assert.rejects(pending, /agent_stopped/);
    await assert.rejects(agent.Request({}, { episode: "a" }), /agent_busy/);
    await agent.Stop();
    await rejection;
    assert.equal(agent.state, "stopped");
});

test("host configuration cannot use a relative executable or shell command", () => {
    assert.throws(() => Make("normal", { command: "python" }), /invalid_agent_command/);
    assert.throws(() => Make("normal", { args: "-c command" }), /invalid_agent_args/);
});

import { spawnSync } from "node:child_process";
import { BoloProcess } from "../tools/bolo-process.mjs";

test("Python process controls real Bolo twice with valid, matching replays", {
    skip: !process.env.AIGCF_BOLO_ROOT && "Set AIGCF_BOLO_ROOT for the real process reference", timeout: 60000,
}, async () => {
    const child = spawnSync(process.env.AIGCF_PYTHON || (process.platform === "win32" ? "python" : "python3"),
        ["-c", "import sys; print(sys.executable)"], { encoding: "utf8", windowsHide: true, timeout: 10000 });
    assert.equal(child.status, 0, child.stderr);
    const result = await BoloProcess({ python: child.stdout.trim() });
    assert.equal(result.verified, true);
    assert.equal(result.reproducible, true);
    assert.equal(result.result.solved, true);
    assert.equal(result.result.ticks, 323);
});

import { ValidateProcessFrame } from "../../src/process-contract.mjs";
test("shared frame schemas reject missing identities, unknown fields and invalid payloads", () => {
    const hello = { type: "hello", protocol: "aigcf-process/1", profile: "rotation/1", session: "sample" };
    ValidateProcessFrame(hello);
    for (const changed of [{ ...hello, session: "" }, { ...hello, token: "unexpected" },
        { ...hello, protocol: "aigcf-process/2" }, { type: "action", id: 1, session: "sample", episode: "e", action: [] }]) {
        assert.throws(() => ValidateProcessFrame(changed));
    }
});
test("action deadline stops a live process without accepting its late response", async () => {
    const agent = Make("late");
    try {
        await agent.Start();
        agent.timeoutMs = 50;
        await assert.rejects(agent.Request({}, { episode: "a" }), /agent_timeout/);
        assert.equal(agent.sequence, 1);
        await assert.rejects(agent.Request({}, { episode: "b" }), /agent_not_running/);
    } finally { await agent.Stop(); }
});
