import { isDeepStrictEqual } from "node:util";
import { createHash } from "node:crypto";
const hash = (_value) => createHash("sha256").update(JSON.stringify(_value)).digest("hex");
export class CourseError extends Error {}
function check(_ok, _msg = "invalid_course") {
    if (!_ok) throw new CourseError(_msg);
}

// Only an explicitly human run can use the historical step-based practice board.
export function needsClock(_c) {
    return _c.category !== "human" || _c.mode !== "human" || _c.control === "precomputed";
}
export function verifyClock(
    _c,
    _rate,
    _history,
    _audits,
    { pauseField: _pauseField = "pauseMs", pauseQuantumMs: _pauseQuantumMs = 1 } = {},
) {
    if (_c.clock === "steps" && !needsClock(_c)) return;
    check(_c.clock === "realtime", "realtime_required");
    check(
        Number.isFinite(_rate) && _rate > 0 && Array.isArray(_audits) && _audits.length === _history.length,
        "clock_evidence_missing",
    );
    let longGaps = 0;
    for (const [i, a] of _audits.entries()) {
        check(
            a &&
                a.ticks === _history[i].ticks &&
                Number.isFinite(a.elapsedMs) &&
                a.elapsedMs >= 0 &&
                [a.maxBacklog, a.maxGap].every((_n) => Number.isSafeInteger(_n) && _n >= 0) &&
                a.maxGap <= a.ticks &&
                (!a.ticks || a.maxBacklog > 0),
            "clock_evidence_missing",
        );
        const pause = a[_pauseField] ?? 0;
        check(
            Number.isSafeInteger(pause) &&
                pause >= 0 &&
                pause % _pauseQuantumMs === 0 &&
                pause <= a.ticks * _pauseQuantumMs,
            "clock_evidence_missing",
        );
        const drift = a.elapsedMs - pause - (a.ticks * 1000) / _rate;
        check(Number.isFinite(a.maxDelayMs) && a.maxDelayMs >= 0, "clock_evidence_missing");
        check(
            a.maxBacklog <= Math.ceil(_rate / 2) && a.maxDelayMs <= 500 && drift <= 500,
            "technical_clock_interruption",
        );
        const gaps = a.longGaps === undefined && a.maxGap <= _rate ? 0 : a.longGaps;
        check(
            Number.isSafeInteger(gaps) &&
                gaps >= 0 &&
                gaps > 0 === a.maxGap > _rate &&
                (!gaps || a.maxGap + (gaps - 1) * (Math.floor(_rate) + 2) <= a.ticks),
            "clock_evidence_missing",
        );
        longGaps += gaps;
        check(drift >= -0.01 && a.maxGap <= 2 * _rate, "disqualified_timing");
    }
    check(longGaps < 2, "disqualified_timing");
}

// Practice only. A leg is a separate live session, including all failed attempts.
export class Courses {
    runs = new Map();
    record(_run, _args, _realMs) {
        const data = this.constructor.prepare(_run, _args, _realMs);
        const view = this.append(data);
        _run.courseId = _args.courseId;
        return view;
    }
    append(
        {
            profile: _profile = {},
            player: _player,
            courseId: _courseId,
            conditions: _conditions,
            rate: _rate,
            route: _route,
            leg: _leg,
            started: _started,
        },
        _commit = () => {},
        _render = true,
    ) {
        const key = hash([_conditions, _rate, _route]);
        const prior = this.runs.get(_courseId);
        check(!prior || isDeepStrictEqual(prior.profile, _profile), "incompatible_profile");
        if (prior?.legs.some((_l) => _l.submissionId === _leg.submissionId && _leg.submissionId)) {
            check(prior.key === key && prior.player === _player, "incompatible_course");
            return this.view(_courseId);
        }
        check(
            !prior || (prior.key === key && prior.player === _player && prior.closedAt <= _started),
            "incompatible_course",
        );
        const legs = prior?.legs ?? [];
        const next = _route[legs.length];
        check(next && next.level === _leg.level && next.landscape === _leg.landscape, "invalid_leg");
        const row = {
            key,
            profile: _profile,
            player: _player,
            rate: _rate,
            route: _route,
            conditions: _conditions,
            legs: [...legs, _leg],
            closedAt: _leg.closedAt,
        };
        _commit(row);
        this.runs.set(_courseId, row);
        if (_render) return this.view(_courseId);
    }
    static prepare(_run, { player: _player, courseId: _courseId, levels: _levels }, _realMs, _pausePolicy) {
        const { division, spec } = _run.header;
        const { level, landscape, ...conditions } = division;
        const { rate } = _run.state;
        if (division.clock) verifyClock(division, rate, _run.attempts, _run.clockAttempts, _pausePolicy);
        check([_player, _courseId].every((_s) => _s.trim() && _s.length <= 64));
        check(_levels.length === new Set(_levels).size);
        const route = _levels.map((_level) => {
            const p = _run.adapter.resolve({
                ...spec,
                level: _level,
            });
            check(p, "invalid_profile");
            return {
                level: _level,
                landscape: p.landscape,
            };
        });
        Object.assign(conditions, _run.adapter.timing);
        check(!_run.courseId && _run.state.status === "won", "invalid_leg");
        const result = _run.result();
        check(result.metrics.wins === 1, "multiple_wins");
        return {
            player: _player,
            courseId: _courseId,
            conditions,
            rate,
            route,
            started: performance.timeOrigin + _run.started,
            leg: {
                level,
                landscape,
                ticks: result.ticks,
                bestTicks: result.bestTicks,
                realMs: _realMs,
                lives: result.lives,
                attempts: result.attempts,
                distancePx: result.metrics.distancePx,
                closedAt: performance.timeOrigin + performance.now(),
            },
        };
    }
    view(_courseId) {
        const { key, player, rate, route, legs, conditions } = this.runs.get(_courseId);
        const peers = [...this.runs].filter(([, _r]) => _r.key === key);
        const sum = (_rows, _k) => _rows.reduce((_n, _x) => _n + _x[_k], 0);
        const time = (_ticks) => ({
            ticks: _ticks,
            simulatedMs: (_ticks * 1000) / rate,
        });
        function scores(_rows) {
            const records = _rows
                .filter(([, _r]) => _r.legs.length === route.length)
                .map(([_id, _r]) => ({
                    courseId: _id,
                    player: _r.player,
                    ...time(sum(_r.legs, "ticks")),
                    realMs: sum(_r.legs, "realMs"),
                }))
                .sort((_a, _b) => _a.ticks - _b.ticks);
            const best = route.map(({ level: _level }, _i) => {
                const candidates = _rows.filter(([, _r]) => _r.legs[_i]);
                if (!candidates.length) return null;
                const [id, r] = candidates.reduce((_a, _b) =>
                    _a[1].legs[_i].bestTicks <= _b[1].legs[_i].bestTicks ? _a : _b,
                );
                return {
                    level: _level,
                    courseId: id,
                    player: r.player,
                    ...time(r.legs[_i].bestTicks),
                };
            });
            const ideal = best.every(Boolean) ? time(sum(best, "ticks")) : null;
            return {
                record: records[0] ?? null,
                best,
                ideal,
                potential: records.length ? time(records[0].ticks - ideal.ticks) : null,
                ranking: records.slice(0, 100),
            };
        }
        let split = 0;
        return structuredClone({
            official: false,
            courseId: _courseId,
            player,
            conditions,
            rate,
            route,
            legs: legs.map((_l) => ({
                ..._l,
                split: time((split += _l.ticks)),
                simulatedMs: time(_l.ticks).simulatedMs,
            })),
            total:
                legs.length === route.length
                    ? {
                          ...time(split),
                          realMs: sum(legs, "realMs"),
                          attempts: sum(legs, "attempts"),
                          lives: sum(legs, "lives"),
                          distancePx: sum(legs, "distancePx"),
                      }
                    : null,
            personal: scores(peers.filter(([, _r]) => _r.player === player)),
            global: scores(peers),
        });
    }
}
