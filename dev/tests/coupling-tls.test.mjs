import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import WebSocket from "ws";
import { ListenBrowserCoupling } from "../../src/browser-coupling.mjs";
import { EnsureLoopbackCertificate, ForeignHttpsAddress } from "../tools/unity-web.mjs";
import { GRID_PROFILE, GRID_REQUIREMENTS, GridReference } from "../../examples/grid.mjs";

test("loopback HTTPS coupling serves wss and accepts a same-origin grant", async () => {
    const tls = EnsureLoopbackCertificate();
    const counts = { starts: 0, stops: 0 };
    const service = await ListenBrowserCoupling({
        tls: { cert: tls.cert, key: tls.key },
        agents: { grid: { profiles: [GRID_PROFILE], create: () => ({
            async Start() { counts.starts++; },
            async Stop() { counts.stops++; },
            async Request(_observation) {
                return { move: _observation.position[0] < 4 ? "right" : "down" };
            },
        }) } },
    });
    try {
        assert.match(service.url, /^wss:\/\/127\.0\.0\.1:\d+\/couple$/);
        const grant = service.Grant({ origin: "https://127.0.0.1:9443", agent: "grid", requirements: GRID_REQUIREMENTS });
        const peer = new WebSocket(grant.url, { origin: "https://127.0.0.1:9443", rejectUnauthorized: false });
        peer.on("error", () => {});
        await once(peer, "open");
        const paired = await new Promise((_resolve, _reject) => {
            const timer = setTimeout(() => _reject(new Error("pair_timeout")), 3000);
            peer.once("message", (_data) => { clearTimeout(timer); _resolve(JSON.parse(_data)); });
            peer.send(JSON.stringify({ type: "pair", protocol: "aigcf-browser/1", ticket: grant.ticket }));
        });
        assert.equal(paired.profile.id, GRID_PROFILE.id);
        assert.equal(counts.starts, 1);
        const action = await new Promise((_resolve, _reject) => {
            const timer = setTimeout(() => _reject(new Error("observe_timeout")), 3000);
            peer.once("message", (_data) => { clearTimeout(timer); _resolve(JSON.parse(_data)); });
            peer.send(JSON.stringify({ type: "observe", id: 1, episode: paired.episode, tick: 0, data: new GridReference().Observe() }));
        });
        assert.deepEqual(action.data, { move: "right" });
        peer.close();
        await once(peer, "close");
    } finally { await service.Close(); }
    assert.equal(counts.starts, counts.stops);
});

test("loopback WSS accepts a grant bound to a foreign HTTPS origin", async () => {
    const tls = EnsureLoopbackCertificate();
    const origin = `https://${ForeignHttpsAddress()}:9443`;
    const service = await ListenBrowserCoupling({
        tls: { cert: tls.cert, key: tls.key },
        agents: { grid: { profiles: [GRID_PROFILE], create: () => ({
            async Start() {},
            async Stop() {},
            async Request(_observation) {
                return { move: _observation.position[0] < 4 ? "right" : "down" };
            },
        }) } },
    });
    try {
        assert.match(service.url, /^wss:\/\/127\.0\.0\.1:\d+\/couple$/);
        const grant = service.Grant({ origin, agent: "grid", requirements: GRID_REQUIREMENTS });
        const peer = new WebSocket(grant.url, { origin, rejectUnauthorized: false });
        peer.on("error", () => {});
        await once(peer, "open");
        const paired = await new Promise((_resolve, _reject) => {
            const timer = setTimeout(() => _reject(new Error("pair_timeout")), 3000);
            peer.once("message", (_data) => { clearTimeout(timer); _resolve(JSON.parse(_data)); });
            peer.send(JSON.stringify({ type: "pair", protocol: "aigcf-browser/1", ticket: grant.ticket }));
        });
        assert.equal(paired.profile.id, GRID_PROFILE.id);
        peer.close();
        await once(peer, "close");
        const loopback = service.Grant({ origin: "https://127.0.0.1:9443", agent: "grid", requirements: GRID_REQUIREMENTS });
        const stranger = new WebSocket(loopback.url, { origin, rejectUnauthorized: false });
        await new Promise((_resolve, _reject) => {
            const timer = setTimeout(() => _reject(new Error("stranger_not_closed")), 3000);
            const done = () => { clearTimeout(timer); _resolve(); };
            stranger.once("close", done);
            stranger.once("error", done);
        });
    } finally { await service.Close(); }
});
