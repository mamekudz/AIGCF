import { NativeError } from "./native-errors.mjs";

const TEXT = (_key) => chrome.i18n.getMessage(_key);
for (const element of document.querySelectorAll("[data-text]")) element.textContent = TEXT(element.dataset.text);
document.documentElement.lang = chrome.i18n.getUILanguage();
document.querySelector("h1").textContent = "AIGCF · " + chrome.runtime.getManifest().version;
document.getElementById("extension-id").textContent = chrome.runtime.id;
const STATUS = document.getElementById("status");
async function _Diagnostics(_enabled) {
    const state = await chrome.runtime.sendMessage({ type: "diagnostic", enabled: _enabled });
    document.getElementById("diagnostic-enabled").checked = state.enabled;
    document.getElementById("diagnostic-output").textContent = state.events.map((_entry) => JSON.stringify(_entry)).join("\n");
}
document.getElementById("diagnostic-enabled").onchange = (_event) => { void _Diagnostics(_event.target.checked); };
document.getElementById("diagnostic-refresh").onclick = () => { void _Diagnostics(); };
void _Diagnostics();
document.getElementById("enable").onclick = async () => {
    try {
        const result = await chrome.runtime.sendMessage({ type: "enable-tab" });
        STATUS.textContent = TEXT(result?.ok ? "enabled" : result?.error === "unsupported_page" ? "unsupported" : result?.error === "page_reload_required" ? "reload" : "failed");
    } catch { STATUS.textContent = TEXT("failed"); }
};
document.getElementById("check").onclick = () => {
    STATUS.textContent = TEXT("connecting");
    const port = chrome.runtime.connectNative("org.aigcf.bolo_pilot");
    let completed = false;
    function _Finish(_key) {
        if (completed) return;
        completed = true; clearTimeout(timer); STATUS.textContent = TEXT(_key); port.disconnect();
    }
    const timer = setTimeout(() => _Finish("missing"), 6000);
    port.onMessage.addListener((_message) => _Finish(_message.type === "ready" && _message.protocol === "aigcf-bolo-native/1" ? "ready" : "incompatible"));
    port.onDisconnect.addListener(() => {
        const error = chrome.runtime.lastError?.message || "";
        _Finish(NativeError(error));
    });
    port.postMessage({ type: "hello", protocol: "aigcf-bolo-native/1" });
};
