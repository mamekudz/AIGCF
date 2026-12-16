// Bolo-specific geometry; distances are conservative free paddle-center travel.
export const DIRECTIONS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
// Exact tracking-1 rule from Bolo's frozen bot; checked against that reference in integration tests.
export function Tracking(_observation) {
    const { ball, paddle } = _observation.research, tick = _observation.tick;
    const clamp = (_value) => Math.max(-16, Math.min(16, Math.round(_value))) || 0;
    return { ticks: 4, dx: clamp((ball.x - paddle.x + Math.sin((tick + 58) / 10) * 23 + ball.vx * 3) / 6),
        dy: clamp((ball.y - paddle.y + (tick % 48 < 24 ? 10 : 48)) / 6) };
}

export function CandidateActions(_observation, _baseline) {
    return [_baseline, Correction(_observation).action, Tracking(_observation),
        ...[[0,0],[-12,0],[12,0],[0,12],[0,-12],[-12,12],[12,12],[-12,-12],[12,-12]]
            .map(([_dx, _dy]) => ({ ticks: 4, dx: _dx, dy: _dy }))];
}
export function Clearance(_paddle, _obstacles) {
    return DIRECTIONS.map(([_dx, _dy]) => {
        const length = Math.hypot(_dx, _dy), dx = _dx / length, dy = _dy / length;
        for (let distance = 1; distance <= 96; distance++) {
            const x = _paddle.x + dx * distance, y = _paddle.y + dy * distance;
            if (x < 41 || x > 598 || y < 17 || y > 352 || _obstacles.some((_box) =>
                x > _box.x - 33 && x < _box.x + 70 && y > _box.y - 7 && y < _box.y + 30)) return distance - 1;
        }
        return 96;
    });
}

// Only completed, consecutive active ticks contribute. Pauses never advance this monitor.
export function CreateMonitor() {
    let previous = null, ballStillTicks = 0, noProgressTicks = 0, history = [];
    function Reset() { previous = null; ballStillTicks = 0; noProgressTicks = 0; history = []; }
    return { Reset,
        Snapshot: () => structuredClone({ previous, ballStillTicks, noProgressTicks, history }),
        Restore(_state) { ({ previous, ballStillTicks, noProgressTicks, history } = structuredClone(_state)); },
        Observe(_snapshot, _action = { dx: 0, dy: 0 }) {
        if (_snapshot.phase !== "playing" || previous && previous.level !== _snapshot.level) Reset();
        if (_snapshot.phase !== "playing") return { ballStillTicks: 0, noProgressTicks: 0, blocked: false };
        if (previous) {
            const ballTravel = Math.hypot(_snapshot.ball.x - previous.ball.x, _snapshot.ball.y - previous.ball.y);
            ballStillTicks = ballTravel < .05 ? ballStillTicks + 1 : 0;
            noProgressTicks = _snapshot.score === previous.score ? noProgressTicks + 1 : 0;
            history.push({ intent: Math.hypot(_action.dx, _action.dy),
                travel: Math.hypot(_snapshot.paddle.x - previous.paddle.x, _snapshot.paddle.y - previous.paddle.y) });
            if (history.length > 16) history.shift();
        }
        previous = structuredClone(_snapshot);
        return { ballStillTicks, noProgressTicks, blocked: history.length === 16
            && history.reduce((_sum, _row) => _sum + _row.intent, 0) >= 32
            && history.reduce((_sum, _row) => _sum + _row.travel, 0) < 2 };
    } };
}

// Corrective supervisor, separate from the frozen baseline used for evaluation.
// These are heuristic labels, not proven optimal counterfactual outcomes.
export function Correction(_observation) {
    const { ball, paddle, clearance, stall } = _observation.research, tick = _observation.tick;
    let dx = (ball.x - paddle.x + Math.sin((tick + 58) / 10) * 23 + ball.vx * 3) / 6;
    let dy = (ball.y - paddle.y + (tick % 48 < 24 ? 10 : 48)) / 6;
    const reasons = [];
    if (stall.ballStillTicks >= 32) {
        reasons.push("ball_still");
        dx = (ball.x - paddle.x + Math.sin((tick + 58) / 10) * 32) / 4;
        dy = (ball.y - paddle.y + (tick % 48 < 24 ? -12 : 40)) / 4;
    }
    if (ball.vy > 0 && ball.y > paddle.y + 7) {
        reasons.push("ball_below_paddle");
        dy = Math.max(dy, 10);
    }
    const direction = (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8;
    if (stall.blocked || clearance[direction] < 4) {
        reasons.push("blocked_path");
        const options = DIRECTIONS.map(([_x, _y], _index) => ({ index: _index,
            score: clearance[_index] / 24 + (_x * dx + _y * dy) / (Math.hypot(dx, dy) || 1) }));
        options.sort((_a, _b) => _b.score - _a.score);
        const best = options[0].index;
        if (clearance[best] >= 4) [dx, dy] = DIRECTIONS[best].map((_value) => _value * 8);
    }
    const [x, y] = [dx, dy].map((_value) => Math.max(-16, Math.min(16, Math.round(_value))) || 0);
    return { action: { ticks: 4, dx: x, dy: y }, reasons };
}
