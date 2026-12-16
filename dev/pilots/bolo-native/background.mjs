import { AllowedPage } from "./pages.mjs";
import { NativeError } from "./native-errors.mjs";

let diagnosticQueue = Promise.resolve();
function _Trace(_event, _details = {}) {
    const entry = { time: new Date().toISOString(), event: _event, ..._details };
    diagnosticQueue = diagnosticQueue.then(async () => {
        const state = await chrome.storage.session.get(["diagnosticEnabled", "diagnosticEvents"]);
        if (!state.diagnosticEnabled) return;
        await chrome.storage.session.set({ diagnosticEvents: [...(state.diagnosticEvents || []), entry].slice(-100) });
    }).catch(() => {});
    return diagnosticQueue;
}
chrome.windows.onFocusChanged.addListener((_windowId) => {
    void _Trace("browser-window-focus", { windowId: _windowId });
});
chrome.tabs.onActivated.addListener((_info) => {
    void _Trace("active-tab", { tabId: _info.tabId, windowId: _info.windowId });
});
chrome.runtime.onMessage.addListener((_message, _sender, _reply) => {
    if (_sender.id !== chrome.runtime.id) return;
    if (_sender.tab) {
        if (_message?.type !== "focus-diagnostic" || _sender.frameId !== 0 || !AllowedPage(_sender.url)) return;
        if (!["focus", "blur", "visibilitychange", "pagehide", "pageshow", "open", "close"].includes(_message.event)) return;
        void _Trace("page-" + _message.event, {
            tabId: _sender.tab.id, windowId: _sender.tab.windowId,
            focused: _message.focused === true, hidden: _message.hidden === true,
            trusted: _message.trusted === true
        });
        return;
    }
    if (_message?.type !== "diagnostic") return;
    (async () => {
        if (typeof _message.enabled === "boolean") {
            await diagnosticQueue;
            await chrome.storage.session.set({ diagnosticEnabled: _message.enabled, diagnosticEvents: [] });
        }
        await _Trace("popup-open");
        const state = await chrome.storage.session.get(["diagnosticEnabled", "diagnosticEvents"]);
        _reply({ enabled: state.diagnosticEnabled === true, events: state.diagnosticEvents || [] });
    })().catch(() => _reply({ enabled: false, events: [] }));
    return true;
});

// Session storage survives worker suspension, but not a browser restart.
// Chrome still enforces activeTab for every injection.
async function _RestoreTab(_tabId, _change, _tab) {
    const key = "authorized-tab-" + _tabId;
    const origin = (await chrome.storage.session.get(key))[key];
    if (!origin) return;
    if (_change.url && (!AllowedPage(_change.url) || new URL(_change.url).origin !== origin)) {
        await chrome.storage.session.remove(key);
        await chrome.action.setBadgeText({ tabId: _tabId, text: "" });
        return;
    }
    if (_change.status !== "complete") return;
    try {
        if (!AllowedPage(_tab.url) || new URL(_tab.url).origin !== origin) throw new Error("unsupported_page");
        const existing = await chrome.scripting.executeScript({
            target: { tabId: _tabId },
            func: () => Boolean(globalThis.aigcfNativeBridge)
        });
        if (!existing.some((_result) => _result.result)) await _ConnectTab(_tab);
    } catch {
        // Navigation may revoke activeTab or close the tab. Never broaden access.
        await chrome.storage.session.remove(key);
        await chrome.action.setBadgeText({ tabId: _tabId, text: "" }).catch(() => {});
    }
}
chrome.tabs.onUpdated.addListener((_tabId, _change, _tab) => {
    void _RestoreTab(_tabId, _change, _tab).catch(() => {});
});
chrome.tabs.onRemoved.addListener((_tabId) => {
    void chrome.storage.session.remove("authorized-tab-" + _tabId);
});

async function _ConnectTab(_tab) {
    if (!AllowedPage(_tab?.url)) throw new Error("unsupported_page");
    const results = await chrome.scripting.executeScript({ target: { tabId: _tab.id }, files: ["content.js"] });
    if (results.some((_result) => _result.result?.requiresReload)) throw new Error("page_reload_required");
    await chrome.storage.session.set({ ["authorized-tab-" + _tab.id]: new URL(_tab.url).origin });
    await chrome.action.setBadgeText({ tabId: _tab.id, text: "ON" });
}
chrome.runtime.onMessage.addListener((_message, _sender, _reply) => {
    if (_sender.id !== chrome.runtime.id || _sender.tab || _message?.type !== "enable-tab") return;
    chrome.tabs.query({ active: true, currentWindow: true }).then(async ([_tab]) => {
        await _ConnectTab(_tab);
        _reply({ ok: true });
    }).catch((_error) => _reply({ error: ["unsupported_page", "page_reload_required"].includes(_error.message) ? _error.message : "connection_failed" }));
    return true;
});
chrome.runtime.onConnect.addListener((_port) => {
    const sender = _port.sender;
    if (_port.name !== "aigcf-bolo-native/1" || sender?.id !== chrome.runtime.id || sender.frameId !== 0 || !sender.tab || !AllowedPage(sender.url)) { _port.disconnect(); return; }
    const native = chrome.runtime.connectNative("org.aigcf.bolo_pilot");
    void _Trace("native-connect", { tabId: sender.tab.id, windowId: sender.tab.windowId });
    let ready = false, pending = null, closed = false, selected = null;
    function _Close(_error) {
        if (closed) return;
        closed = true;
        void _Trace(_error ? "native-error" : "native-close", { tabId: sender.tab.id, error: _error || null });
        clearTimeout(timer);
        if (_error) {
            try { _port.postMessage({ type: "connection", error: _error }); } catch {}
        }
        native.disconnect();
        try { _port.disconnect(); } catch {}
    }
    const timer = setTimeout(() => _Close("host_timeout"), 5000);
    _port.postMessage({ type: "connection", state: "connecting" });
    native.onMessage.addListener((_message) => {
        if (!ready) {
            if (_message.type !== "ready" || _message.protocol !== "aigcf-bolo-native/1" || _message.observation !== (selected === "model" ? "bolo-counterfactual/3" : "bolo-tracking-observation/1")) { _Close("protocol_mismatch"); return; }
            ready = true;
            void _Trace("native-ready", { tabId: sender.tab.id, agent: selected });
            clearTimeout(timer);
            _port.postMessage({ type: "connection", state: "ready" });
            if (pending) { native.postMessage(pending); pending = null; }
        } else _port.postMessage(_message);
    });
    native.onDisconnect.addListener(() => {
        const error = chrome.runtime.lastError?.message || "";
        _Close(NativeError(error, ready));
    });
    _port.onDisconnect.addListener(() => _Close());
    _port.onMessage.addListener((_message) => {
        if (selected === null) {
            if (_message?.type !== "select" || !["rule", "model"].includes(_message.agent)) { _Close("invalid_request"); return; }
            selected = _message.agent;
            native.postMessage({ type: "hello", protocol: "aigcf-bolo-native/1", agent: selected });
            return;
        }
        if (JSON.stringify(_message).length > 16000) { _Close("invalid_request"); return; }
        if (ready) native.postMessage(_message);
        else if (!pending) pending = _message;
        else _Close("invalid_request");
    });
});
