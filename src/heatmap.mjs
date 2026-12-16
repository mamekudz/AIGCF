import { check, hash } from "./protocol.mjs";

// A visit is one uninterrupted stay, including the first sample after a respawn.
export function aggregate(_attempts, _hz, _size = 32) {
    const cells = new Map();
    for (const { samples, status, attempt } of _attempts) {
        let last, previous, fallStart;
        for (const s of samples) {
            const x = Math.floor(s.x / _size),
                y = Math.floor(s.y / _size),
                key = x + "," + y;
            if (!cells.has(key))
                cells.set(key, {
                    x,
                    y,
                    visits: 0,
                    ticks: 0,
                    deaths: 0,
                    causes: {},
                    wins: 0,
                    losses: 0,
                    speedSum: 0,
                    maxSpeed: 0,
                    braking: 0,
                    transitions: 0,
                    accelerationSum: 0,
                    groundTicks: {},
                    events: [],
                });
            const c = cells.get(key);
            if (last !== c) {
                c.visits++;
                if (status === "won") c.wins++;
                if (status === "lost") c.losses++;
            }
            c.ticks++;
            c.groundTicks[s.floor] = (c.groundTicks[s.floor] ?? 0) + 1;
            const speed = Math.hypot(s.vx, s.vy) * _hz;
            c.speedSum += speed;
            c.maxSpeed = Math.max(c.maxSpeed, speed);
            if (previous) {
                c.transitions++;
                if (speed < Math.hypot(previous.vx, previous.vy) * _hz) c.braking++;
                c.accelerationSum += Math.hypot(previous.vx - s.vx, previous.vy - s.vy) * _hz * _hz;
            }
            if (s.fallStart)
                fallStart = {
                    tick: s.tick,
                    before: previous ? [previous.x, previous.y] : null,
                };
            if (s.death) {
                c.deaths++;
                c.causes[s.death] = (c.causes[s.death] ?? 0) + 1;
                const onset = s.death === "fall" && fallStart;
                c.events.push({
                    attempt,
                    tick: s.tick,
                    cause: s.death,
                    onset: onset ? onset.tick : s.tick,
                    before: onset ? onset.before : previous ? [previous.x, previous.y] : null,
                });
                fallStart = undefined;
            }
            last = s.death ? undefined : c;
            previous = s.death ? undefined : s;
        }
    }
    return Array.from(cells.values(), ({ speedSum: _speedSum, accelerationSum: _accelerationSum, ..._c }) => {
        const n = _c.visits,
            p = _c.deaths / n,
            z = 1.96,
            a = (z * z) / n;
        const radius = z * Math.sqrt((p * (1 - p) + a / 4) / n);
        return {
            ..._c,
            seconds: _c.ticks / _hz,
            meanSpeed: _speedSum / _c.ticks,
            meanAcceleration: _c.transitions ? _accelerationSum / _c.transitions : null,
            risk: p,
            wilson95: [Math.max(0, (p + a / 2 - radius) / (1 + a)), Math.min(1, (p + a / 2 + radius) / (1 + a))],
        };
    });
}
export function heatmap(_replay, { valid: _valid, computed: _computed }, _trace) {
    check(_valid, "replay_mismatch");
    check(_trace.frame.balls === 1, "multiple_balls_unsupported");
    const { hz, landscapeVersion, physicsVersion } = _computed.metrics;
    const attempts = _computed.history.map(({ status: _status, ticks: _ticks }, _i) => {
        const samples = _trace.attempts[_i];
        check(
            samples.length === _ticks &&
                samples.every((_s, _j) => _s.tick === _j + 1 && [_s.x, _s.y, _s.vx, _s.vy].every(Number.isFinite)),
            "trace_mismatch",
        );
        return {
            attempt: _i + 1,
            status: _status,
            ticks: _ticks,
            samples,
        };
    });
    const { botVersion, model, modelVersion } = _replay.spec.agent ?? {};
    return {
        format: "challenge-heatmap/1",
        official: false,
        verification: "local-replay",
        replayDigest: hash(_replay),
        conditions: _replay.division,
        agent: {
            botVersion,
            model,
            modelVersion,
        },
        landscapeVersion,
        physicsVersion,
        hz,
        cellSize: 32,
        frame: _trace.frame,
        attempts,
        cells: aggregate(attempts, hz),
    };
}
