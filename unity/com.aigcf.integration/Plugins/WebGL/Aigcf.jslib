mergeInto(LibraryManager.library, {
    $AigcfSockets: {
        next: 1, items: {},
        Stop: function (_id, _notify) {
            var state = AigcfSockets.items[_id];
            if (!state) return;
            delete AigcfSockets.items[_id]; clearTimeout(state.timer);
            if (state.socket) {
                state.socket.onopen = state.socket.onmessage = state.socket.onclose = state.socket.onerror = null;
                state.socket.close();
            }
            if (_notify) SendMessage(state.receiver, "Fail", "");
        },
        Arm: function (_id, _timeout) {
            var state = AigcfSockets.items[_id];
            state.timer = setTimeout(function () { AigcfSockets.Stop(_id, true); }, _timeout);
        }
    },
    AigcfSocketOpen__deps: ["$AigcfSockets"],
    AigcfSocketOpen: function (_receiver, _url, _timeout) {
        var id = AigcfSockets.next++, receiver = UTF8ToString(_receiver);
        var state = AigcfSockets.items[id] = { receiver: receiver, socket: null, pending: true };
        var socket;
        try { socket = state.socket = new WebSocket(UTF8ToString(_url)); }
        catch (_error) {
            state.timer = setTimeout(function () { AigcfSockets.Stop(id, true); }, 0);
            return id;
        }
        AigcfSockets.Arm(id, _timeout);
        socket.onopen = function () {
            if (!AigcfSockets.items[id]) return;
            clearTimeout(state.timer); state.pending = false;
            SendMessage(receiver, "Reply", "");
        };
        socket.onmessage = function (_event) {
            if (!AigcfSockets.items[id]) return;
            if (!state.pending || typeof _event.data !== "string" || new TextEncoder().encode(_event.data).length > 65536) {
                AigcfSockets.Stop(id, true); return;
            }
            clearTimeout(state.timer); state.pending = false;
            SendMessage(receiver, "Reply", _event.data);
        };
        socket.onclose = socket.onerror = function () { AigcfSockets.Stop(id, true); };
        return id;
    },
    AigcfSocketExchange__deps: ["$AigcfSockets"],
    AigcfSocketExchange: function (_id, _text, _timeout) {
        var state = AigcfSockets.items[_id], text = UTF8ToString(_text);
        if (!state || state.pending || state.socket.readyState !== WebSocket.OPEN || new TextEncoder().encode(text).length > 65536) {
            AigcfSockets.Stop(_id, true); return;
        }
        state.pending = true; AigcfSockets.Arm(_id, _timeout);
        try { state.socket.send(text); } catch (_error) { AigcfSockets.Stop(_id, true); }
    },
    AigcfSocketClose__deps: ["$AigcfSockets"],
    AigcfSocketClose: function (_id) { AigcfSockets.Stop(_id, false); },
    AigcfGridState: function (_json) {
        window.dispatchEvent(new CustomEvent("aigcf-grid-state", { detail: UTF8ToString(_json) }));
    },
    AigcfReplayDownload: function (_json) {
        var text = UTF8ToString(_json);
        var url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
        var link = document.createElement("a"); link.href = url; link.download = "aigcf-grid-replay.json";
        link.click(); setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }
});
