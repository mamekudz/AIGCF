import test from "node:test";
import assert from "node:assert/strict";
import { ListenBrowserCoupling } from "../../src/browser-coupling.mjs";
import { GRID_PROFILE, GRID_LIVE_REQUIREMENTS } from "../../examples/grid.mjs";
import { ValidateProfileData } from "../../src/game-profile.mjs";

test("live coupling accepts monotone non-consecutive ticks and engine time authority", async () => {
    const observations = [];
    const service = await ListenBrowserCoupling({
        agents: {
            grid: {
                profiles: [GRID_PROFILE],
                create: () => ({
                    async Start() {},
                    async Request(_observation) {
                        observations.push(_observation);
                        ValidateProfileData(GRID_PROFILE, "action", { move: "stay" });
                        return { move: "stay" };
                    },
                    async Stop() {},
                }),
            },
        },
    });
    try {
        const grant = service.Grant({
            origin: "http://127.0.0.1", agent: "grid", requirements: GRID_LIVE_REQUIREMENTS,
        });
        assert.equal(grant.url.startsWith("ws://127.0.0.1:"), true);
        const { default: WebSocket } = await import("ws");
        const socket = new WebSocket(grant.url, { origin: "http://127.0.0.1" });
        await new Promise((_resolve, _reject) => {
            socket.once("open", _resolve); socket.once("error", _reject);
        });
        const paired = await new Promise((_resolve, _reject) => {
            socket.once("message", (_data) => _resolve(JSON.parse(_data.toString())));
            socket.once("error", _reject);
            socket.send(JSON.stringify({ type: "pair", protocol: "aigcf-browser/1", ticket: grant.ticket }));
        });
        assert.equal(paired.mode, "live");
        assert.equal(paired.timeAuthority, "engine");
        const reply = (_message) => new Promise((_resolve, _reject) => {
            socket.once("message", (_data) => _resolve(JSON.parse(_data.toString())));
            socket.once("error", _reject);
            socket.send(JSON.stringify(_message));
        });
        const first = await reply({
            type: "observe", id: 1, episode: paired.episode, tick: 0,
            data: { position: [0, 0], target: [4, 4], bounds: [5, 5] },
        });
        assert.equal(first.tick, 0);
        const skipped = await reply({
            type: "observe", id: 2, episode: paired.episode, tick: 3,
            data: { position: [1, 0], target: [4, 4], bounds: [5, 5] },
        });
        assert.equal(skipped.tick, 3);
        assert.equal(observations.length, 2);
        socket.close();
    } finally { await service.Close(); }
});
