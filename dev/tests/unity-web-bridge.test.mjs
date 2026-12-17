import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

function _Bridge(_deny = false) {
    const sockets = [], replies = [], timers = new Map(); let timer = 0;
    class Socket {
        static OPEN = 1;
        constructor() { if (_deny) throw new Error("browser_policy"); this.readyState = 1; sockets.push(this); }
        send(_text) { this.sent = _text; }
        close() { this.closed = true; }
    }
    const context = { LibraryManager: { library: {} }, mergeInto: Object.assign, UTF8ToString: (_value) => _value,
        WebSocket: Socket, TextEncoder, SendMessage: (..._args) => replies.push(_args),
        setTimeout: (_fn) => { timers.set(++timer, _fn); return timer; }, clearTimeout: (_id) => timers.delete(_id) };
    runInNewContext(readFileSync(new URL("../../unity/com.aigcf.integration/Plugins/WebGL/Aigcf.jslib", import.meta.url), "utf8"), context);
    const library = context.LibraryManager.library; context.AigcfSockets = library.$AigcfSockets;
    return { library, sockets, replies, timers };
}
test("Unity browser transport rejects unsolicited, binary and oversized replies and cancels late callbacks", () => {
    for (const data of [new Uint8Array([1]), "x".repeat(65537)]) {
        const { library, sockets, replies } = _Bridge();
        const id = library.AigcfSocketOpen("receiver", "ws://127.0.0.1/couple", 100);
        sockets[0].onopen(); library.AigcfSocketExchange(id, "{}", 100);
        sockets[0].onmessage({ data }); assert.equal(replies.at(-1)[1], "Fail"); assert(sockets[0].closed);
    }
    const { library, sockets, replies, timers } = _Bridge();
    const id = library.AigcfSocketOpen("receiver", "ws://127.0.0.1/couple", 100);
    sockets[0].onopen(); library.AigcfSocketExchange(id, "{}", 100);
    const late = sockets[0].onmessage;
    library.AigcfSocketClose(id); late({ data: "{}" });
    assert.equal(replies.length, 1); assert.equal(timers.size, 0);
    const other = _Bridge(); other.library.AigcfSocketOpen("r", "ws://127.0.0.1/couple", 100);
    [...other.timers.values()][0](); assert.equal(other.replies[0][1], "Fail");
    const denied = _Bridge(true); denied.library.AigcfSocketOpen("r", "ws://127.0.0.1/couple", 100);
    [...denied.timers.values()][0](); assert.equal(denied.replies[0][1], "Fail");
    const unsolicited = _Bridge(); unsolicited.library.AigcfSocketOpen("r", "ws://127.0.0.1/couple", 100);
    unsolicited.sockets[0].onopen(); unsolicited.sockets[0].onmessage({ data: "{}" });
    assert.equal(unsolicited.replies.at(-1)[1], "Fail");
});
