import { WebSocketServer } from "ws";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { GRID_PROFILE } from "../../../examples/grid.mjs";

// Test-only peer for the Unity and Unreal bindings. Never used by the example host.
export async function UnityNegativePeer() {
    const server = new WebSocketServer({ host: "127.0.0.1", port: 0 });
    await once(server, "listening");
    server.on("connection", (_peer) => {
        const episode = randomUUID(); let kind;
        _peer.on("error", () => {});
        _peer.on("message", (_data) => {
            const request = JSON.parse(_data);
            if (request.type === "pair") {
                kind = request.ticket[0];
                if (kind === "T") return;
                const profile = structuredClone(GRID_PROFILE);
                if (kind === "P") profile.version = 2;
                _peer.send(JSON.stringify({ type: "paired", protocol: "aigcf-browser/1", session: randomUUID(), episode, profile, mode: "steps", timeAuthority: "host", options: {} }));
            } else if (kind === "B") _peer.send(Buffer.from("binary"));
            else if (kind === "L") _peer.send("x".repeat(65537));
            else if (kind === "E") _peer.send(JSON.stringify({ type: "action", id: request.id, episode: randomUUID(), tick: request.tick, data: { move: "right" } }));
            else if (kind === "I") _peer.send(JSON.stringify({ type: "action", id: request.id + 1, episode, tick: request.tick, data: { move: "right" } }));
            else {
                const reply = { type: "action", id: request.id, episode, tick: request.tick, data: { move: "right" } };
                if (kind === "N") reply.id = String(request.id);
                else if (kind === "K") reply.tick = String(request.tick);
                else if (kind === "M") reply.data.move = 1;
                else if (kind === "C") reply.data.move = "RIGHT";
                else if (kind !== "W") return;
                _peer.send(JSON.stringify(reply));
            }
        });
    });
    return { url: `ws://127.0.0.1:${server.address().port}/couple`, async Close() {
        for (const peer of server.clients) peer.terminate();
        await new Promise((_resolve) => server.close(_resolve));
    } };
}
