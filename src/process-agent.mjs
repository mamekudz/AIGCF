import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { isAbsolute } from "node:path";
import { check, fields, integer } from "./validation.mjs";

import { PROCESS_PROTOCOL, ValidateProcessFrame } from "./process-contract.mjs";
export { PROCESS_PROTOCOL, PROCESS_FRAMES, ValidateProcessFrame } from "./process-contract.mjs";

// A trusted host selects the executable. This is process ownership, not a sandbox.
export class ProcessAgent {
    constructor({ command: _command, args: _args = [], cwd: _cwd, profile: _profile,
        validate: _validate, timeoutMs: _timeoutMs = 1000, stopMs: _stopMs = 500,
        maxBytes: _maxBytes = 65536 }) {
        check(typeof _command === "string" && isAbsolute(_command), "invalid_agent_command");
        check(Array.isArray(_args) && _args.every((_arg) => typeof _arg === "string"), "invalid_agent_args");
        check(_cwd === undefined || typeof _cwd === "string" && isAbsolute(_cwd), "invalid_agent_cwd");
        check(typeof _profile === "string" && _profile.length > 0 && _profile.length <= 128, "invalid_agent_profile");
        check(typeof _validate === "function", "invalid_action_validator");
        check(integer(_timeoutMs, 1, 120000) && integer(_stopMs, 1, 10000) && integer(_maxBytes, 256, 1048576), "invalid_agent_limits");
        this.command = _command; this.args = [..._args]; this.cwd = _cwd;
        this.profile = _profile; this.validate = _validate;
        this.timeoutMs = _timeoutMs; this.stopMs = _stopMs; this.maxBytes = _maxBytes;
        this.state = "idle"; this.diagnostics = ""; this.sequence = 0;
    }

    async Start() {
        check(this.state === "idle", "agent_already_started");
        this.state = "starting";
        this.session = randomUUID();
        this.buffer = Buffer.alloc(0);
        this.child = spawn(this.command, this.args, { cwd: this.cwd, shell: false,
            windowsHide: true, stdio: ["pipe", "pipe", "pipe"] });
        this.closed = new Promise((_resolve) => {
            this.child.once("close", () => {
                this._Fail("agent_eof");
                this.state = "stopped";
                clearTimeout(this.killTimer);
                _resolve();
            });
        });
        this.child.on("error", () => this._Fail("agent_spawn_failed"));
        this.child.stdin.on("error", () => this._Fail("agent_input_closed"));
        this.child.stdout.on("data", (_chunk) => this._Read(_chunk));
        this.child.stdout.on("end", () => this._Fail("agent_eof"));
        this.child.stderr.on("data", (_chunk) => {
            this.diagnostics = (this.diagnostics + _chunk.toString("utf8")).slice(-8192);
        });
        await this._Exchange({ type: "hello", protocol: PROCESS_PROTOCOL, profile: this.profile, session: this.session }, "ready");
        check(this.state === "starting", "agent_stopped");
        this.state = "running";
    }

    async Request(_observation, { episode: _episode } = {}) {
        check(this.state === "running", "agent_not_running");
        check(typeof _episode === "string" && _episode.length > 0 && _episode.length <= 128, "invalid_episode");
        const reply = await this._Exchange({ type: "observe", id: ++this.sequence, session: this.session,
            episode: _episode, observation: structuredClone(_observation) }, "action");
        check(this.state === "running", "agent_stopped");
        return reply.action;
    }

    _Exchange(_message, _type) {
        check(!this.pending, "agent_busy");
        ValidateProcessFrame(_message);
        const text = JSON.stringify(_message) + "\n";
        check(Buffer.byteLength(text) <= this.maxBytes, "agent_frame_limit");
        return new Promise((_resolve, _reject) => {
            const timer = setTimeout(() => this._Fail("agent_timeout"), this.timeoutMs);
            this.pending = { message: _message, type: _type, resolve: _resolve, reject: _reject, timer };
            this.child.stdin.write(text);
        });
    }

    _Read(_chunk) {
        if (!["starting", "running"].includes(this.state)) return;
        this.buffer = Buffer.concat([this.buffer, _chunk]);
        try {
            let end;
            while ((end = this.buffer.indexOf(10)) !== -1) {
                check(end + 1 <= this.maxBytes, "agent_frame_limit");
                const bytes = this.buffer.subarray(0, end);
                this.buffer = this.buffer.subarray(end + 1);
                const reply = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
                const pending = this.pending;
                check(pending && reply?.type === pending.type && reply.session === this.session, "agent_unexpected_reply");
                if (pending.type === "ready") {
                    fields(reply, ["type", "protocol", "profile", "session"]);
                    check(reply.protocol === PROCESS_PROTOCOL && reply.profile === this.profile, "agent_incompatible");
                } else {
                    fields(reply, ["type", "id", "session", "episode", "action"]);
                    check(reply.id === pending.message.id && reply.episode === pending.message.episode, "agent_stale_reply");
                    const valid = this.validate(reply.action);
                    check(valid !== false && !valid?.then, "invalid_agent_action");
                }
                ValidateProcessFrame(reply);
                clearTimeout(pending.timer);
                this.pending = null;
                pending.resolve(reply);
            }
            check(this.buffer.length < this.maxBytes, "agent_frame_limit");
        } catch (_error) { this._Fail(_error.message || "agent_invalid_frame"); }
    }

    _Fail(_code) {
        if (["stopping", "stopped"].includes(this.state)) return;
        this.error = _code;
        this._Revoke(_code);
    }

    _Revoke(_code) {
        this.state = "stopping";
        if (this.pending) {
            clearTimeout(this.pending.timer);
            this.pending.reject(new Error(_code));
            this.pending = null;
        }
        this.buffer = Buffer.alloc(0);
        this.child?.stdin.end();
        this.child?.kill();
        this.killTimer = setTimeout(() => this.child?.kill("SIGKILL"), this.stopMs);
        this.killTimer.unref();
    }

    async Stop() {
        if (this.state === "idle") { this.state = "stopped"; return; }
        if (!["stopping", "stopped"].includes(this.state)) this._Revoke("agent_stopped");
        await this.closed;
    }
}
