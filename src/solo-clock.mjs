import { check, integer } from "./validation.mjs";

// Derived from OxydClassics SoloClock. Engine-specific action splitting and pauses
// are supplied by the adapter. Verification consumes the committed journal directly.
export class SoloClock {
    constructor(_run, _now = () => performance.now()) {
        this.run = _run;
        this.now = _now;
        this.origin = _now();
        this.lastNow = this.origin;
        this.pending = [];
        this.until = _run.state.tick;
        this.neutralTicks = 0;
        this.maxBacklog = 0;
        this.lastInput = null;
        this.gap = 0;
        this.pauseMs = 0;
        this.pauseUntil = 0;
        this.window = Math.min(240, _run.adapter.capabilities(false).limits?.ticksPerCall ?? 240);
        check(integer(this.window, 1, 240), "invalid_clock_limit");
        check(Number.isFinite(_run.state.rate) && _run.state.rate > 0, "invalid_rate");
        check(
            typeof _run.adapter.clock?.slice === "function" && typeof _run.adapter.clock?.neutral === "function",
            "clock_adapter_required",
        );
        this.rate = _run.state.rate;
        this.audit = { maxGap: 0, longGaps: 0, maxBacklog: 0, ticks: 0, elapsedMs: 0, maxDelayMs: 0, pauseMs: 0 };
        (_run.clockAttempts ??= []).push(this.audit);
    }

    stats() {
        return {
            queuedUntil: Math.max(this.run.state.tick, this.until),
            neutralTicks: this.neutralTicks,
            maxBacklog: this.maxBacklog,
            lastInput: this.lastInput,
            exhausted: !!this.exhausted,
            pauseRemainingMs: Math.max(0, Math.ceil(this.pauseUntil - this.now())),
            longGaps: this.run.clockAttempts.reduce((_sum, _audit) => _sum + _audit.longGaps, 0),
        };
    }

    enqueue({ inputs: _inputs, atTick: _atTick }, _source) {
        const { state, adapter } = this.run;
        check(state.status === "running", "finished");
        check(!this.exhausted, "tick_limit");
        const count = adapter.validateInputs(_inputs);
        check(integer(count, 1, this.window), "step_limit");
        const first = _atTick ?? Math.max(state.tick, this.until);
        check(integer(first, Math.max(state.tick, this.until), state.tick + this.window - 1), "invalid_tick");
        check(first + count <= state.tick + this.window, "step_limit");
        check(
            this.run.attempts.reduce((_sum, _attempt) => _sum + _attempt.ticks, 0) + first + count - state.tick <=
                (this.run.limits?.ticks ?? 20000),
            "tick_limit",
        );
        let tick = first;
        const rows = [];
        for (const input of _inputs) {
            check(integer(input.ticks, 1, count), "invalid_ticks");
            rows.push({ tick, input: structuredClone(input), offset: 0, source: _source });
            tick += input.ticks;
        }
        check(tick === first + count, "invalid_ticks");
        this.pending.push(...rows);
        this.until = tick;
        this.lastInput = {
            acceptedMs: Math.floor(this.now() - this.origin),
            atTick: first,
            queuedTicks: first - state.tick,
        };
        return { tick: state.tick, status: state.status, queuedUntil: tick };
    }

    async sync(_guard) {
        const run = this.run;
        const now = this.now();
        check(Number.isFinite(now) && now >= this.lastNow, "nonmonotonic_clock");
        this.lastNow = now;
        check(run.state.rate === this.rate, "rate_changed");
        const due = Math.floor(((now - this.origin - this.pauseMs) * this.rate) / 1000);
        const limit = (run.limits?.ticks ?? 20000) - run.attempts.slice(0, -1).reduce((_sum, _attempt) => _sum + _attempt.ticks, 0);
        const target = Math.min(due, limit);
        if (run.state.status !== "running" || target <= run.state.tick) return;
        check(target - run.state.tick <= this.window, "realtime_overrun");
        this.maxBacklog = Math.max(this.maxBacklog, target - run.state.tick);
        this.audit.maxBacklog = this.maxBacklog;
        while (run.state.tick < target && run.state.status === "running") {
            _guard();
            const before = run.state.tick;
            const next = this.pending[0];
            const active = next?.tick === before;
            const available = Math.min(
                target - before,
                active ? next.input.ticks - next.offset : (next?.tick ?? target) - before,
            );
            const input = active
                ? run.adapter.clock.slice(structuredClone(next.input), next.offset, available)
                : run.adapter.clock.neutral(available);
            check(integer(input?.ticks, 1, available), "invalid_clock_input");
            const source = active ? next.source : "clock";
            await run.execute("step", { inputs: [input] }, source, _guard);
            const advanced = run.state.tick - before;
            check(
                integer(advanced, 0, input.ticks) && (advanced > 0 || run.state.status !== "running"),
                "clock_stalled",
            );
            check(run.state.rate === this.rate, "rate_changed");
            if (!active) this.neutralTicks += advanced;
            if (!active && this.gap <= this.rate && this.gap + advanced > this.rate) this.audit.longGaps++;
            this.gap = active ? 0 : this.gap + advanced;
            this.audit.maxGap = Math.max(this.audit.maxGap, this.gap);
            this.audit.ticks = run.state.tick;
            this.audit.elapsedMs = this.now() - this.origin;
            this.audit.maxDelayMs = Math.max(
                this.audit.maxDelayMs,
                this.audit.elapsedMs - this.pauseMs - (run.state.tick * 1000) / this.rate,
            );
            if (active) {
                next.tick += advanced;
                next.offset += advanced;
                if (next.offset === next.input.ticks) this.pending.shift();
            }
            this._MergeJournal();
            const pause = run.adapter.clock.pauseMs?.(run.state, input) ?? 0;
            check(Number.isFinite(pause) && pause >= 0, "invalid_clock_pause");
            if (pause && run.state.status === "running" && run.state.tick < limit) {
                this.pauseMs += pause;
                this.audit.pauseMs = this.pauseMs;
                this.pauseUntil = this.origin + this.pauseMs + (run.state.tick * 1000) / this.rate;
                break;
            }
        }
        if (run.state.tick === limit) this.exhausted = true;
        if (this.exhausted || run.state.status !== "running") {
            this.until = run.state.tick;
            this.pending = [];
        }
    }

    _MergeJournal() {
        const run = this.run;
        const last = run.log.at(-1),
            previous = run.log.at(-2);
        if (!previous || previous.op !== "step" || last.op !== "step" || previous.source !== last.source) return;
        // Validate the combined batch against the actual adapter, including its row limit.
        let inputs;
        try {
            inputs =
                previous.source === "clock"
                    ? [
                          run.adapter.clock.neutral(
                              previous.inputs.reduce((_sum, _input) => _sum + _input.ticks, 0) + last.inputs[0].ticks,
                          ),
                      ]
                    : [...previous.inputs, ...last.inputs];
            run.adapter.validateInputs(inputs);
        } catch {
            return;
        }
        previous.inputs = structuredClone(inputs);
        run.log.pop();
    }
}
