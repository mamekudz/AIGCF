/** Classify Chromium native host errors without confusing denied access with a missing host. */
export function NativeError(_message = "", _ready = false) {
    if (_ready) return "host_disconnected";
    if (/forbidden|not allowed|access.*denied|blocked by/i.test(_message)) return "host_forbidden";
    if (/not found|not registered/i.test(_message)) return "host_missing";
    if (/failed to start|failed to launch/i.test(_message)) return "host_start_failed";
    return "host_disconnected";
}
