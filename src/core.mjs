import { buildPracticeReport } from "./practice-report.mjs";
import { SoloClock } from "./solo-clock.mjs";
import { validateValue } from "./gate.mjs";
import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { hash, version, Invalid, check, integer, fields, division } from "./protocol.mjs";
export { Invalid, check };
const DEFAULT_LIMITS = Object.freeze({ ticks: 20000, events: 2048, observations: 512, attempts: 100, sessions: 4 });
function _Limits(_adapter) {
    const supplied = _adapter.capabilities(false).limits ?? {};
    check(typeof supplied === "object" && !Array.isArray(supplied), "invalid_adapter_limits");
    const limits = {};
    for (const [name, fallback] of Object.entries(DEFAULT_LIMITS)) {
        const value = supplied[name] === undefined ? fallback : supplied[name];
        check(integer(value, 1, Number.MAX_SAFE_INTEGER), "invalid_adapter_limits");
        limits[name] = value;
    }
    return Object.freeze(limits);
}
const METADATA = [
    "botVersion",
    "rulesVersion",
    "method",
    "model",
    "modelVersion",
    "knowledge",
    "tools",
    "architecture",
    "study",
    "sourceGame",
    "trainingSet",
    "checkpoint",
    "software",
    "softwareVersion",
    "hardware",
    "trainingRuns",
    "latencyMs",
    "tokens",
    "costUSD",
    "computeSeconds",
];
function _Validate(_spec, _research, _adapter) {
    fields(_spec, [
        "participant",
        "game",
        "bank",
        "platform",
        "level",
        "seed",
        "mode",
        "agent",
        "generation",
        "discipline",
        "policy",
        "control",
        "clock",
    ]);
    if (_spec.clock !== undefined)
        check(_adapter.capabilities(_research).clock.includes(_spec.clock), "unsupported_clock");
    if (_spec.clock === "realtime") {
        check((_spec.policy ?? "practice") === "practice", "practice_only");
        check(
            typeof _adapter.clock?.slice === "function" && typeof _adapter.clock?.neutral === "function",
            "clock_adapter_required",
        );
    }
    check(_adapter.capabilities(_research).modes.includes(_spec.mode), "mode_disabled");
    check(
        (_spec.mode === "assisted") ===
            (_spec.participant === "assisted" || (_spec.participant === undefined && _spec.mode === "assisted")),
    );
    check(integer(_spec.seed, 0, 4294967295));
    const a = _spec.agent === undefined ? {} : _spec.agent;
    fields(a, METADATA);
    for (const [k, v] of Object.entries(a))
        check(
            ["trainingRuns", "latencyMs", "tokens", "costUSD", "computeSeconds"].includes(k)
                ? Number.isFinite(v) && v >= 0
                : typeof v === "string" && v.length <= 256,
        );
    if (a.study !== undefined) check(["cold", "retry", "curriculum", "transfer"].includes(a.study));
    if ("trainingRuns" in a) check(integer(a.trainingRuns, 0, 1e9));
    check(!("game" in _spec) || _spec.game === _adapter.id, "unsupported_game");
    check(!("generation" in _spec) || _spec.generation === _adapter.generation, "unsupported_generation");
    for (const [key, allowed] of Object.entries({
        discipline: ["solve", "simulation-time"],
        policy: ["practice", "first", "optimized"],
        control: ["reactive", "precomputed"],
    }))
        check(!(key in _spec) || allowed.includes(_spec[key]));
    if (_spec.policy === "optimized")
        check(integer(a.trainingRuns, 0, 1e9) && Number.isFinite(a.computeSeconds), "missing_training_metadata");
    if (_spec.policy === "first") check(!a.trainingRuns && (!a.study || a.study === "cold" || a.study === "transfer"));
    const p = _adapter.resolve(_spec);
    check(p && typeof p.landscape === "string" && typeof p.variant === "string", "invalid_profile");
    return p;
}
class Run {
    constructor(_spec, _p, _driver, _adapter, _now, _limits) {
        this.limits = _limits;
        this.driver = _driver;
        this.adapter = _adapter;
        this.header = {
            version,
            division: division(_adapter, _p, _spec, _driver.renderer),
            spec: _spec,
        };
        this.log = [];
        this.attempts = [];
        this.now = _now;
        this.started = _now();
        this.real = [];
        this.events = [];
        this.distances = [];
    }
    async init() {
        this.state = await this.driver.call("state");
        check(Number.isFinite(this.state.rate) && this.state.rate > 0, "invalid_rate");
        this.rate ??= this.state.rate;
        check(this.state.rate === this.rate, "rate_changed");
        this.attemptStarted = this.now();
        this.attemptEnd = undefined;
        this.attempts.push({
            ticks: 0,
            lives: 0,
            status: "running",
            inputs: 0,
            observations: 0,
        });
        this.marks();
    }
    marks() {
        this.distances[this.attempts.length - 1] = this.state.distance ?? 0;
        for (const mark of this.state.marks ?? [])
            this.events.push({
                ...mark,
                attempt: this.attempts.length,
            });
    }
    async timing() {
        const samples = [
            ...this.real,
            this.adapter.timing
                ? await this.driver.call("clock")
                : {
                      ms: (this.attemptEnd ?? this.now()) - this.attemptStarted,
                      times: [],
                  },
        ];
        const times = samples.map((_sample) => _sample.ms);
        check(
            times.every((_time) => Number.isFinite(_time) && _time >= 0),
            "invalid_timing",
        );
        const result = this.result();
        const offsets = samples.map(() => 0);
        const events = this.events.map((_event) => ({
            ..._event,
            realMs:
                _event.type === "restart"
                    ? times[_event.attempt - 1]
                    : (samples[_event.attempt - 1].times?.[offsets[_event.attempt - 1]++] ?? null),
        }));
        return {
            division: structuredClone(this.header.division),
            ...result.metrics,
            hz: this.rate,
            ticks: result.ticks,
            simulatedMs: (result.ticks * 1000) / this.rate,
            history: result.history,
            realMs: times.reduce((_sum, _time) => _sum + _time, 0),
            attemptRealMs: times,
            events,
            course: null,
            ...(this.clock
                ? {
                      realtime: this.clock.stats(),
                      clockAttempts: structuredClone(this.clockAttempts),
                  }
                : {}),
        };
    }
    result() {
        const sum = (_k) => this.attempts.reduce((_n, _a) => _n + _a[_k], 0);
        const ticks = sum("ticks");
        const wins = this.attempts.filter((_a) => _a.status === "won");
        const bestTicks = wins.length ? Math.min(...wins.map((_a) => _a.ticks)) : null;
        const metrics = this.adapter.score(structuredClone(this.attempts), this.state.rate);
        if (this.adapter.timing)
            Object.assign(metrics, this.adapter.timing, {
                hz: this.state.rate,
                events: structuredClone(this.events),
                attemptDistancePx: [...this.distances],
                distancePx: this.distances.reduce((_sum, _distance) => _sum + _distance, 0),
            });
        return {
            metrics,
            bestTicks,
            solved: this.attempts.some((_a) => _a.status === "won"),
            attempts: this.attempts.length,
            lives: sum("lives"),
            ticks,
            simulatedMs: Math.round((ticks * 1000) / this.state.rate),
            inputs: sum("inputs"),
            observations: sum("observations"),
            history: structuredClone(this.attempts),
        };
    }
    async execute(_op, _args, _source = "local", _guard = () => {}) {
        check(this.log.length < this.limits.events, "event_limit");
        const record = {
            op: _op,
            source: _source,
            profile: this.header.spec.mode,
            engine: this.header.division.engine,
            benchmark: version,
            botVersion: this.header.spec.agent?.botVersion || "",
            tick: this.state.tick,
            atMs: Math.floor(this.now() - this.started),
        };
        const attempt = this.attempts.at(-1);
        let observation;
        if (_op === "step") {
            fields(_args, ["inputs"]);
            const ticks = this.adapter.validateInputs(_args.inputs);
            check(this.state.status === "running", "finished");
            check(this.attempts.reduce((_n, _a) => _n + _a.ticks, 0) + ticks <= this.limits.ticks, "tick_limit");
            record.inputs = [];
            for (const input of _args.inputs) {
                _guard();
                record.inputs.push(input);
                this.state = await this.driver.call("advance", input);
                check(this.state.rate === this.rate, "rate_changed");
                this.marks();
                attempt.inputs += this.adapter.countInputs(input);
                Object.assign(attempt, {
                    ticks: this.state.tick,
                    lives: this.state.lives,
                    status: this.state.status,
                });
                if (this.state.status !== "running") {
                    this.attemptEnd = this.now();
                    break;
                }
            }
        } else if (_op === "reset") {
            check(this.header.division.policy !== "first", "first_attempt_only");
            check(this.attempts.length < this.limits.attempts, "attempt_limit");
            const previous = {
                ms: (this.attemptEnd ?? this.now()) - this.attemptStarted,
                times: [],
            };
            const measured = await this.driver.call("reset");
            this.real.push(this.adapter.timing ? measured : previous);
            this.events.push({
                type: "restart",
                attempt: this.attempts.length,
                tick: this.state.tick,
            });
            await this.init();
        } else if (_op === "observe") {
            check(this.attempts.reduce((_n, _a) => _n + _a.observations, 0) < this.limits.observations, "observation_limit");
            observation = await this.driver.call("observe");
            attempt.observations++;
            record.digest = hash(observation);
        } else check(false);
        _guard();
        this.log.push(record);
        return {
            tick: this.state.tick,
            status: this.state.status,
            ...observation,
        };
    }
    async export() {
        return {
            ...structuredClone(this.header),
            log: structuredClone(this.log),
            result: this.result(),
            elapsedMs: Math.floor(this.now() - this.started),
            final: hash(await this.driver.call("observe")),
        };
    }
}
export class Challenge {
    constructor({ gate: _gate, adapter: _adapter, now: _now = () => performance.now() }) {
        this.limits = _Limits(_adapter);
        this.gate = _gate;
        this.now = _now;
        this.closed = false;
        this.revoke = () => {
            for (const run of this.sessions.values()) clearInterval(run.timer);
            const drivers = [...this.sessions.values()].map((_run) => _run.driver);
            this.sessions.clear();
            this.stopping = Promise.all([
                this.stopping,
                this._Cleanup([() => this.adapter.interrupt?.()])
                    .then(() => this._Cleanup(drivers.map((_driver) => () => _driver.close()))),
            ]);
        };
        _gate.listeners.add(this.revoke);
        this.sessions = new Map();
        this.adapter = _adapter;
        this.queue = Promise.resolve();
    }
    async _Cleanup(_actions) {
        const results = await Promise.allSettled(_actions.map((_action) => Promise.resolve().then(_action)));
        for (const result of results) {
            if (result.status !== "rejected") continue;
            this.cleanupFailure ??= new Invalid("cleanup_failed", { cause: result.reason });
            this.gate.log("revoke", "local", "cleanup_failed");
        }
    }
    get research() {
        return this.gate.has("research") || this.gate.has("development");
    }
    dispatch(_op, _args = {}, _source = "local", _epoch = this.gate.epoch) {
        if (this.closed) return Promise.reject(new Invalid("challenge_closed"));
        _args = structuredClone(_args);
        const gate = this.gate;
        const guard = () => check(!this.closed && gate.epoch === _epoch, "revoked");
        const next = this.queue.then(async () => {
            await this.stopping;
            guard();
            const mode = this.requestMode(_op, _args);
            try {
                gate.authorize(_op, _args, mode, _epoch);
                gate.current = {
                    op: _op,
                    source: _source,
                };
                const value = await this.handle(_op, _args, _source, guard);
                guard();
                validateValue(value, gate.registry[_op].output);
                gate.log(_op, _source, "ok");
                return value;
            } catch (e) {
                gate.log(
                    Object.hasOwn(gate.registry, _op) ? _op : "?",
                    _source,
                    gate.epoch !== _epoch ? "revoked" : e instanceof Invalid ? e.message : "engine_error",
                );
                guard();
                throw e;
            } finally {
                gate.current = null;
            }
        });
        this.queue = next.catch(() => {});
        return next;
    }
    requestMode(_op, _args) {
        return _op === "create"
            ? _args?.mode
            : ["verify", "report"].includes(_op)
              ? _args?.replay?.spec?.mode
              : this.sessions.get(_args?.id)?.header.spec.mode;
    }
    createClock(_run) {
        return new SoloClock(_run, this.now);
    }
    async verificationResult(_replay, _result, _driver, _options) {
        return _result;
    }
    startClock(_id, _run) {
        clearInterval(_run.timer);
        const clock = (_run.clock = this.createClock(_run));
        const epoch = this.gate.epoch;
        const guard = () =>
            check(!this.closed && epoch === this.gate.epoch && this.sessions.get(_id) === _run, "revoked");
        let queued = false;
        const timer = (_run.timer = setInterval(() => {
            if (queued) return;
            queued = true;
            const update = this.queue.then(async () => {
                if (_run.clock !== clock || this.sessions.get(_id) !== _run || _run.failure) return;
                await this.synchronize(_id, _run, guard);
                if (_run.state.status !== "running" || clock.exhausted) clearInterval(timer);
            });
            this.queue = update
                .catch(() => {})
                .finally(() => {
                    queued = false;
                });
        }, 12));
        timer.unref();
    }
    async synchronize(_id, _run, _guard) {
        if (!_run.clock) return;
        if (_run.failure) throw _run.failure;
        const tick = _run.state.tick;
        try {
            await _run.clock.sync(_guard);
            _guard();
            if (tick !== _run.state.tick) this.onTick?.(_id, _run.state);
        } catch (e) {
            clearInterval(_run.timer);
            _run.failure = e instanceof Invalid ? e : new Invalid("engine_error");
            this.gate.log("step", "clock", _run.failure.message);
            throw _run.failure;
        }
    }
    async create(_spec, _options) {
        const p = _Validate(_spec, this.research, this.adapter);
        const driver = await this.adapter.open(p, _options, structuredClone(_spec));
        const run = new Run(_spec, p, driver, this.adapter, this.now, this.limits);
        try {
            await run.init();
            return run;
        } catch (e) {
            await driver.close();
            throw e;
        }
    }
    async branch(_run, _inputs, _guard) {
        this.adapter.validateInputs(_inputs);
        const copy = await this.create(_run.header.spec);
        try {
            for (const event of _run.log) {
                _guard();
                if (event.op === "reset" || event.op === "step")
                    await copy.execute(
                        event.op,
                        {
                            inputs: event.inputs,
                        },
                        "branch",
                        _guard,
                    );
            }
            await copy.execute(
                "step",
                {
                    inputs: _inputs,
                },
                "branch",
                _guard,
            );
            return await copy.execute("observe", {}, "branch", _guard);
        } finally {
            await copy.driver.close();
        }
    }
    async verify(_replay, _guard, _options) {
        check(
            _replay?.division?.split === "public-practice" &&
                _replay.version === version &&
                _replay.division?.game === this.adapter.id &&
                _replay.division.engine === this.adapter.engine &&
                isDeepStrictEqual(_replay.division.inputProfile, this.adapter.inputProfile) &&
                Array.isArray(_replay.log) &&
                _replay.log.length <= this.limits.events,
            "incompatible_replay",
        );
        const run = await this.create(_replay.spec, _options);
        try {
            let last = 0;
            for (const event of _replay.log) {
                check(event && integer(event.atMs, last, Number.MAX_SAFE_INTEGER));
                last = event.atMs;
                _guard();
                await run.execute(
                    event.op,
                    {
                        inputs: event.inputs,
                    },
                    event.source,
                    _guard,
                );
                run.log.at(-1).atMs = last;
            }
            const actual = await run.export();
            check(integer(_replay.elapsedMs, last, Number.MAX_SAFE_INTEGER));
            actual.elapsedMs = _replay.elapsedMs;
            const result = {
                valid: isDeepStrictEqual(_replay, actual),
                computed: actual.result,
            };
            return await this.verificationResult(_replay, result, run.driver, _options);
        } finally {
            await run.driver.close();
        }
    }
    async handle(_op, _args, _source, _guard) {
        if (_op === "catalog") {
            fields(_args, []);
            return {
                version,
                engine: this.adapter.engine,
                profiles: this.adapter.catalog,
            };
        }
        if (_op === "capabilities") {
            fields(_args, []);
            const caps = this.adapter.capabilities(this.research);
            return {
                ...caps,
                limits: { ...caps.limits, ...this.limits },
                modes: caps.modes.filter((_m) => ["human", "reasoning"].includes(_m) || this.gate.has(_m)),
            };
        }
        if (_op === "report") {
            const snapshot = structuredClone(_args.replay);
            const caps = this.adapter.capabilities(false);
            return buildPracticeReport(snapshot, { ...caps, limits: { ...caps.limits, ...this.limits } }, () => this.verify(snapshot, _guard));
        }
        if (_op === "verify") {
            fields(_args, ["replay"]);
            return this.verify(_args.replay, _guard);
        }
        if (_op === "create") {
            check(this.sessions.size < this.limits.sessions, "session_limit");
            const run = await this.create(_args),
                id = randomUUID();
            try {
                _guard();
            } catch (e) {
                await run.driver.close();
                throw e;
            }
            this.sessions.set(id, run);
            try {
                if (_args.clock === "realtime") this.startClock(id, run);
            } catch (error) {
                this.sessions.delete(id);
                await run.driver.close();
                throw error;
            }
            return {
                id,
                status: "running",
                tick: 0,
                hz: run.state.rate,
                mode: _args.mode,
            };
        }
        fields(_args, _op === "step" ? ["id", "inputs", "atTick"] : _op === "predict" ? ["id", "inputs"] : ["id"]);
        const run = this.sessions.get(_args.id);
        check(run, "unknown_session");
        if (_op === "close") {
            clearInterval(run.timer);
            this.sessions.delete(_args.id);
            await run.driver.close();
            return {
                closed: true,
            };
        }
        if (run.clock) {
            check(_op !== "predict", "steps_only");
            await this.synchronize(_args.id, run, _guard);
            if (_op === "step") return run.clock.enqueue(_args, _source);
            if (_op === "reset") {
                const state = await run.execute(_op, {}, _source, _guard);
                this.startClock(_args.id, run);
                return state;
            }
        }
        if (_op === "timing") return run.timing();
        if (_op === "export") return run.export();
        if (_op === "result")
            return {
                ...run.result(),
                elapsedMs: Math.floor(this.now() - run.started),
            };
        if (_op === "predict") return this.branch(run, _args.inputs, _guard);
        if (_op === "step") {
            const wait = (_args.atTick ?? run.state.tick) - run.state.tick;
            check(integer(wait, 0, 239), "invalid_tick");
            const ticks = this.adapter.validateInputs(_args.inputs);
            const waiting = [];
            if (wait) {
                const limit = this.adapter.capabilities(this.research).limits?.ticksPerCall ?? 239;
                check(integer(limit, 1, Number.MAX_SAFE_INTEGER), "invalid_tick_limit");
                for (let remaining = wait; remaining > 0;) {
                    const count = Math.min(remaining, limit);
                    const input = this.adapter.clock?.neutral
                        ? this.adapter.clock.neutral(count)
                        : this.adapter.neutral ? this.adapter.neutral(count) : { ticks: count };
                    check(this.adapter.validateInputs([input]) === count, "invalid_neutral_input");
                    waiting.push(input);
                    remaining -= count;
                }
                check(run.log.length + waiting.length + 1 <= run.limits.events, "event_limit");
                check(run.attempts.reduce((_sum, _attempt) => _sum + _attempt.ticks, 0) + wait + ticks <= run.limits.ticks, "tick_limit");
            }
            for (const input of waiting) {
                const state = await run.execute(_op, { inputs: [input] }, _source, _guard);
                if (state.status !== "running") return state;
            }
            return run.execute(
                _op,
                {
                    inputs: _args.inputs,
                },
                _source,
                _guard,
            );
        }
        return run.execute(_op, {}, _source, _guard);
    }
    async close() {
        if (this.closed) return;
        this.closed = true;
        for (const run of this.sessions.values()) clearInterval(run.timer);
        this.gate.listeners.delete(this.revoke);
        await this.queue;
        await this.stopping;
        await this._Cleanup([...this.sessions.values()].map((_run) => () => _run.driver.close()));
        this.sessions.clear();
        await this._Cleanup([() => this.adapter.close()]);
        if (this.cleanupFailure) throw this.cleanupFailure;
    }
}
