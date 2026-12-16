import { AllowedPage } from "./pages.mjs";

async function _ConnectTab(_tab) {
    if (!AllowedPage(_tab?.url)) throw new Error("unsupported_page");
    await chrome.scripting.executeScript({ target: { tabId: _tab.id }, files: ["content.js"] });
    await chrome.action.setBadgeText({ tabId: _tab.id, text: "ON" });
}
chrome.runtime.onMessage.addListener((_message, _sender, _reply) => {
    if (_sender.id !== chrome.runtime.id || _sender.tab || _message?.type !== "enable-tab") return;
    chrome.tabs.query({ active: true, currentWindow: true }).then(async ([_tab]) => {
        await _ConnectTab(_tab);
        _reply({ ok: true });
    }).catch((_error) => _reply({ error: _error.message === "unsupported_page" ? "unsupported_page" : "connection_failed" }));
    return true;
});
chrome.runtime.onConnect.addListener((_port) => {
    const sender = _port.sender;
    if (_port.name !== "aigcf-bolo-native/1" || sender?.id !== chrome.runtime.id || sender.frameId !== 0 || !sender.tab || !AllowedPage(sender.url)) { _port.disconnect(); return; }
    const native = chrome.runtime.connectNative("org.aigcf.bolo_pilot");
    let ready = false, pending = null, closed = false;
    function _Close(_error) {
        if (closed) return;
        closed = true;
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
            if (_message.type !== "ready" || _message.protocol !== "aigcf-bolo-native/1" || _message.observation !== "bolo-tracking-observation/1") { _Close("protocol_mismatch"); return; }
            ready = true;
            clearTimeout(timer);
            _port.postMessage({ type: "connection", state: "ready" });
            if (pending) { native.postMessage(pending); pending = null; }
        } else _port.postMessage(_message);
    });
    native.onDisconnect.addListener(() => {
        const error = chrome.runtime.lastError?.message || "";
        _Close(!ready && /not found|not registered|specified native messaging host/i.test(error) ? "host_missing" : "host_disconnected");
    });
    _port.onDisconnect.addListener(() => _Close());
    _port.onMessage.addListener((_message) => {
        if (JSON.stringify(_message).length > 16000) { _Close("invalid_request"); return; }
        if (ready) native.postMessage(_message);
        else if (!pending) pending = _message;
        else _Close("invalid_request");
    });
    native.postMessage({ type: "hello", protocol: "aigcf-bolo-native/1" });
});
