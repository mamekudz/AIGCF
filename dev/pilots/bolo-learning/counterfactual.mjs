import { Clearance, CreateMonitor, Correction } from "./observation.mjs";

export function CloneGraph(_value, _seen = new Map()) {
    if (!_value || typeof _value !== "object") return _value;
    if (_seen.has(_value)) return _seen.get(_value);
    const copy = Array.isArray(_value) ? [] : Object.create(Object.getPrototypeOf(_value));
    _seen.set(_value, copy);
    for (const key of Reflect.ownKeys(_value)) {
        const descriptor = Object.getOwnPropertyDescriptor(_value, key);
        if ("value" in descriptor) descriptor.value = CloneGraph(descriptor.value, _seen);
        Object.defineProperty(copy, key, descriptor);
    }
    return copy;
}

export function Fingerprint(_value) {
    const seen = new Map();
    return JSON.stringify(_value, (_key, _item) => {
        if (_item && typeof _item === "object") {
            if (seen.has(_item)) return { $ref: seen.get(_item) };
            seen.set(_item, seen.size);
        }
        return _item;
    });
}

export function PhysicsSnapshot(_pack, _phase = "playing") {
    const { ball, paddle, stones, reserve, level } = _pack;
    return { phase: _phase, level, reserve: reserve.count, score: ball.score,
        ball: { x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy }, paddle: { x: paddle.x, y: paddle.y },
        motion: { vx: paddle.vx, vy: paddle.vy, friction: paddle.friction, gravityX: paddle.gravityX, gravityY: paddle.gravity },
        obstacles: stones.filter((_stone) => _stone.active && !_stone.ghost).map((_stone) => ({ x: _stone.x, y: _stone.y })) };
}

export function Utility(_result) {
    return (_result.lost ? -100000 + _result.steps * 1000 : 100000)
        + _result.scoreGain * 10 - _result.stallTicks * 30 - _result.blockedTicks * 10 - _result.danger;
}

// Every candidate gets the same four-tick intervention and the same frozen continuation.
// This calls the original Ball.Step on an isolated object graph, never a replacement engine.
export function Probe(_pack, _observation, _monitorState, _policy, _baseline, _rule, _horizon = 48) {
    const before = Fingerprint(_pack);
    const candidates = [_baseline, Correction(_observation).action, _rule(_observation),
        ...[[0,0],[-12,0],[12,0],[0,12],[0,-12],[-12,12],[12,12],[-12,-12],[12,-12]]
            .map(([_dx, _dy]) => ({ ticks: 4, dx: _dx, dy: _dy }))]
        .filter((_action, _index, _all) => _all.findIndex((_other) => _other.dx === _action.dx && _other.dy === _action.dy) === _index);
    const outcomes = candidates.map((_candidate) => {
        const pack = CloneGraph(_pack), monitor = CreateMonitor(); monitor.Restore(_monitorState);
        let observation = structuredClone(_observation), action = _candidate, phase = "playing";
        let stallTicks = 0, blockedTicks = 0;
        const trace = [];
        for (let step = 0; step < _horizon; step++) {
            if (step && step % 4 === 0) action = _policy(observation);
            const alive = pack.ball.Step(pack.paddle, action.dx, action.dy, pack.stones);
            pack.reserve.credit(pack.ball.extraLives); pack.ball.extraLives = 0;
            pack.ball.boardChanged = false;
            phase = !alive ? "lost" : pack.ball.levelStep ? "complete" : pack.ball.quit ? "quit" : "playing";
            const snapshot = PhysicsSnapshot(pack, phase), stall = monitor.Observe(snapshot, action);
            trace.push(snapshot);
            stallTicks += Number(stall.ballStillTicks >= 32); blockedTicks += Number(stall.blocked);
            observation = { tick: _observation.tick + step + 1, research: { ball: snapshot.ball, paddle: snapshot.paddle,
                motion: snapshot.motion, obstacles: snapshot.obstacles, clearance: Clearance(snapshot.paddle, snapshot.obstacles), stall } };
            if (phase !== "playing") break;
        }
        const final = trace.at(-1), ball = final.ball, paddle = final.paddle;
        const danger = ball.vy > 0 ? Math.max(0, ball.y - paddle.y) * 5 + Math.abs(ball.x - paddle.x) * .1 : 0;
        const result = { action: _candidate, steps: trace.length, lost: phase === "lost", phase,
            scoreGain: final.score - _pack.ball.score, stallTicks, blockedTicks, danger };
        return { ...result, utility: Utility(result), trace };
    });
    if (Fingerprint(_pack) !== before) throw new Error("counterfactual_mutated_source");
    let best = 0;
    for (let i = 1; i < outcomes.length; i++) if (outcomes[i].utility > outcomes[best].utility) best = i;
    const improved = outcomes[best].utility >= outcomes[0].utility + 25;
    if (!improved) best = 0;
    return { horizon: _horizon, improved, selected: best, sourceUnchanged: true,
        candidates: outcomes.map(({ trace, ..._result }) => _result),
        baselineTrace: outcomes[0].trace, selectedTrace: outcomes[best].trace,
        action: outcomes[best].action };
}
