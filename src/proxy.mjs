import { Invalid, check, integer } from "./protocol.mjs";

// Each connection owns its pending calls. Never replay a command after revocation.
export function proxy(_port, _open = (_url) => new WebSocket(_url)) {
    check(integer(_port, 1, 65535), "invalid_port");
    let closed = false;
    let current,
        sequence = 0;
    function _Connect() {
        const socket = _open("ws://127.0.0.1:" + _port + "/v1/mcp-ws");
        const pending = new Map();
        const ready = Promise.withResolvers();
        const link = {
            socket,
            pending,
            ready: ready.promise,
            disconnect: _Disconnect,
        };
        function _Disconnect(_reason = "revoked") {
            if (current !== link) return;
            current = undefined;
            ready.reject(new Invalid("portal_disabled"));
            for (const call of pending.values()) call.reject(new Invalid(_reason));
            pending.clear();
            if (socket.readyState < 2) socket.close();
        }
        socket.onopen = () => ready.resolve();
        socket.onclose = socket.onerror = () => _Disconnect();
        socket.onmessage = ({ data: _data }) => {
            let reply;
            try {
                reply = JSON.parse(_data);
            } catch {
                return _Disconnect("invalid_reply");
            }
            const call = pending.get(reply?.id);
            if (!call || (!reply.error && !Object.hasOwn(reply, "result"))) return _Disconnect("invalid_reply");
            pending.delete(reply.id);
            if (reply.error) call.reject(new Invalid(reply.error));
            else call.resolve(reply.result);
        };
        return link;
    }
    return {
        async dispatch(_op, _args = {}) {
            check(!closed, "proxy_closed");
            const link = (current ??= _Connect());
            await link.ready;
            if (link !== current || link.socket.readyState !== 1) throw new Invalid("revoked");
            if (link.pending.size >= 8) throw new Invalid("rate_limit");
            const id = ++sequence;
            const data = JSON.stringify({
                id,
                op: _op,
                args: _args,
            });
            const call = Promise.withResolvers();
            link.pending.set(id, call);
            try {
                link.socket.send(data);
            } catch {
                link.disconnect();
            }
            return call.promise;
        },
        async close() {
            closed = true;
            current?.disconnect();
        },
    };
}
