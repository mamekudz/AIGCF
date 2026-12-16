(() => {
    const previous = globalThis.aigcfNativeBridge;
    if (globalThis.aigcfNativePilotInstalled && !previous) return { requiresReload: true };
    previous?.Dispose();
    globalThis.aigcfNativePilotInstalled = true;
    let port = null, channel = null;
    function Trace(_event) {
        try {
            chrome.runtime.sendMessage({ type: "focus-diagnostic", event: typeof _event === "string" ? _event : _event.type,
                focused: document.hasFocus(), hidden: document.hidden, trusted: _event?.isTrusted === true }).catch(() => {});
        } catch {}
    }
    function Close() { const previous = port; port = null; channel = null; try { previous?.disconnect(); } catch {} }
    function OnMessage(_event) {
        const message = _event.data;
        if (_event.source !== window || _event.origin !== location.origin || message?.source !== "aigcf-native-page" || typeof message.channel !== "string") return;
        if (message.type === "open") {
            Trace("open");
            Close(); channel = message.channel;
            let current;
            try { current = chrome.runtime.connect({ name: "aigcf-bolo-native/1" }); }
            catch {
                window.postMessage({ source: "aigcf-native-extension", channel, error: "extension_unavailable" }, location.origin);
                return;
            }
            port = current;
            let reportedError = false;
            const currentChannel = channel;
            current.onMessage.addListener((_reply) => {
                if (port !== current) return;
                if (_reply.type === "connection") {
                    reportedError = Boolean(_reply.error);
                    window.postMessage({ source: "aigcf-native-extension", channel: currentChannel, state: _reply.state, error: _reply.error }, location.origin);
                } else window.postMessage({ source: "aigcf-native-extension", channel: currentChannel, reply: _reply }, location.origin);
            });
            current.onDisconnect.addListener(() => {
                void chrome.runtime.lastError;
                if (port !== current) return;
                port = null; channel = null;
                if (!reportedError) window.postMessage({ source: "aigcf-native-extension", channel: currentChannel, error: "host_disconnected" }, location.origin);
            });
            current.postMessage({ type: "select", agent: message.request?.agent || "rule" });
        } else if (channel === message.channel && port) {
            if (message.type === "close") { Trace("close"); Close(); }
            else if (message.type === "request") port.postMessage(message.request);
        }
    }
    window.addEventListener("message", OnMessage);
    window.addEventListener("pagehide", Close);
    for (const event of ["blur", "focus", "visibilitychange", "pagehide", "pageshow"]) window.addEventListener(event, Trace, true);
    globalThis.aigcfNativeBridge = { Dispose() {
        if (channel) window.postMessage({ source: "aigcf-native-extension", channel, error: "host_disconnected" }, location.origin);
        Close();
        window.removeEventListener("message", OnMessage);
        window.removeEventListener("pagehide", Close);
        for (const event of ["blur", "focus", "visibilitychange", "pagehide", "pageshow"]) window.removeEventListener(event, Trace, true);
    } };
    return { ready: true };
})();
