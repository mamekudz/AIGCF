// Worker-compatible page transport. No engine, Node or extension APIs are required here.
export class NativeWorker {
    constructor({ agent: _agent = "rule", onState: _onState = () => {} } = {}) {
        this.channel = crypto.randomUUID();
        this.closed = false;
        this.onState = _onState;
        this.state = "connecting";
        this.listener = (_event) => {
            const message = _event.data;
            if (_event.source !== window || _event.origin !== location.origin || message?.source !== "aigcf-native-extension" || message.channel !== this.channel || this.closed) return;
            if (message.state) {
                this.state = message.state;
                this.onState(message.state);
                if (message.state === "ready") clearTimeout(this.timer);
                else if (message.state === "connecting") {
                    clearTimeout(this.timer);
                    this.timer = setTimeout(() => {
                        this.error = "host_timeout";
                        this.onState(this.error);
                        this.onerror?.({ message: this.error });
                    }, 6000);
                }
            }
            if (message.error) {
                clearTimeout(this.timer);
                this.error = message.error;
                this.state = message.error;
                this.onState(message.error);
                this.onerror?.({ message: message.error });
            } else if (message.reply) this.onmessage?.({ data: message.reply });
        };
        window.addEventListener("message", this.listener);
        this.onState("connecting");
        this.timer = setTimeout(() => {
            this.error = "extension_unavailable";
            this.onState(this.error);
            this.onerror?.({ message: this.error });
        }, 900);
        this.Send("open", { agent: _agent });
    }

    Send(_type, _request) {
        window.postMessage({ source: "aigcf-native-page", channel: this.channel, type: _type, request: _request }, location.origin);
    }

    // Preserve the standard Worker interface consumed by BrowserAgent.
    postMessage(_request) { if (!this.closed) this.Send("request", _request); }

    terminate() {
        if (this.closed) return;
        this.Send("close");
        this.closed = true;
        clearTimeout(this.timer);
        window.removeEventListener("message", this.listener);
        if (!this.error) this.onState("disconnected");
    }
}
