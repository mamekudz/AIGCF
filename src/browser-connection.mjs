import { ValidateGameProfile } from "./game-profile.mjs";
// Browser-only client: credentials remain in memory and never enter a URL.
export class BrowserConnection {
    constructor({ url: _url, ticket: _ticket, timeoutMs: _timeoutMs = 5000, onState: _onState = () => {} }) {
        const url = new URL(_url);
        if (!["ws:", "wss:"].includes(url.protocol) || url.hostname !== "127.0.0.1" || url.pathname !== "/couple" || url.search || url.hash || url.username || url.password) throw new Error("invalid_coupling_url");
        if (typeof _ticket !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(_ticket) || !Number.isInteger(_timeoutMs) || _timeoutMs < 1 || _timeoutMs > 120000) throw new Error("invalid_coupling_credentials");
        if (typeof _onState !== "function") throw new Error("invalid_state_callback");
        this.onState = _onState;
        this.url = _url; this.ticket = _ticket; this.timeoutMs = _timeoutMs;
        this.state = "idle"; this.sequence = 0;
    }
    async Open() {
        if (this.state !== "idle") throw new Error("connection_already_used");
        this.state = "connecting";
        const socket = this.socket = new WebSocket(this.url);
        const paired = this._Pending("paired");
        socket.onopen = () => {
            if (this.state !== "connecting") return;
            socket.send(JSON.stringify({ type: "pair", protocol: "aigcf-browser/1", ticket: this.ticket }));
            this.ticket = null;
        };
        socket.onerror = socket.onclose = () => this.Stop();
        socket.onmessage = (_event) => {
            try {
                const reply = JSON.parse(_event.data), pending = this.pending;
                if (!pending || reply.type !== pending.type || pending.id !== undefined && reply.id !== pending.id) throw new Error("unexpected_browser_reply");
                if (reply.type === "paired") {
                    ValidateGameProfile(reply.profile);
                    if (reply.profile.capabilities.timeAuthorities[reply.mode] !== reply.timeAuthority) throw new Error("invalid_time_authority");
                }
                if (reply.type === "action" && (reply.episode !== this.episode || reply.tick !== pending.tick)) throw new Error("stale_browser_reply");
                clearTimeout(pending.timer); this.pending = null; pending.resolve(reply);
            } catch { this.Stop(); }
        };
        const result = await paired;
        if (this.state !== "connecting" || result.protocol !== "aigcf-browser/1") { this.Stop(); throw new Error("connection_stopped"); }
        this.state = "ready"; this.episode = result.episode; this.selection = result;
        return result;
    }
    _Pending(_type, _id, _tick) {
        if (this.pending) throw new Error("connection_busy");
        return new Promise((_resolve, _reject) => {
            this.pending = { type: _type, id: _id, tick: _tick, resolve: _resolve, reject: _reject,
                timer: setTimeout(() => this.Stop(), this.timeoutMs) };
        });
    }
    async Request(_data, _tick) {
        if (this.state !== "ready") throw new Error("connection_not_ready");
        const id = ++this.sequence, response = this._Pending("action", id, _tick);
        try { this.socket.send(JSON.stringify({ type: "observe", id, episode: this.episode, tick: _tick, data: _data })); }
        catch { this.Stop(); }
        const reply = await response;
        if (this.state !== "ready") throw new Error("connection_stopped");
        return reply.data;
    }
    async Reset(_options = {}) {
        if (this.state !== "ready") throw new Error("connection_not_ready");
        const id = ++this.sequence, response = this._Pending("reset", id);
        try { this.socket.send(JSON.stringify({ type: "reset", id, episode: this.episode, options: _options })); }
        catch { this.Stop(); }
        const reply = await response;
        if (this.state !== "ready") throw new Error("connection_stopped");
        this.episode = reply.episode;
    }
    Stop() {
        if (this.state === "stopped") return;
        this.state = "stopped"; this.ticket = null;
        if (this.pending) { clearTimeout(this.pending.timer); this.pending.reject(new Error("connection_stopped")); this.pending = null; }
        this.socket?.close();
        try { this.onState("stopped"); } catch { /* Notification must not prevent revocation. */ }
    }
}
