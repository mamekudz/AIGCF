import { check } from "./validation.mjs";

// Small tick-bound worker controller. It does not own the engine or its clock.
export class BrowserAgent {
    constructor({ worker: _worker, validate: _validate, now: _now = () => performance.now(), lateAction: _lateAction = "discard" }) {
        check(["discard", "remaining"].includes(_lateAction), "invalid_late_action_policy");
        this.lateAction = _lateAction;
        this.factory = _worker;
        this.validate = _validate;
        this.now = _now;
        this.state = "stopped";
        this.generation = 0;
        this.sequence = 0;
        this.metrics = { requests: 0, appliedTicks: 0, missedDeadlines: 0, rejected: 0, maxLatencyMs: 0 };
    }

    Start() {
        this.Stop();
        this.error = null;
        this.state = "running";
        const generation = this.generation;
        try { this.worker = this.factory(); }
        catch (_error) { this.error = _error.message; this.Stop(); return; }
        this.worker.onmessage = (_event) => {
            if (generation !== this.generation || this.state !== "running") return;
            const reply = _event.data;
            if (!this.pending || reply.id !== this.pending.id || reply.generation !== generation) {
                this.metrics.rejected++;
                return;
            }
            const pending = this.pending;
            this.pending = null;
            try {
                check(!reply.error, reply.error || "worker_failed");
                this.validate(reply.action);
                this.metrics.maxLatencyMs = Math.max(this.metrics.maxLatencyMs, this.now() - pending.started);
                this.action = { ...structuredClone(reply.action), atTick: pending.tick };
            } catch (_error) { this.error = _error.message; this.Stop(); }
        };
        this.worker.onerror = (_event) => { if (generation === this.generation) { this.error = _event?.message || "worker_failed"; this.Stop(); } };
    }

    Request(_observation) {
        if (this.pending && this.now() - this.pending.started > 1000) {
            this.error = "worker_timeout"; this.Stop(); return;
        }
        if (this.state !== "running" || this.pending || this.action) return;
        this.pending = { id: ++this.sequence, tick: _observation.tick, started: this.now() };
        this.metrics.requests++;
        try {
            this.worker.postMessage({ id: this.pending.id, generation: this.generation, observation: structuredClone(_observation) });
        } catch (_error) { this.error = _error.message; this.Stop(); }
    }

    Take(_tick) {
        if (this.state !== "running") return null;
        if (this.action && this.action.atTick < _tick) {
            this.metrics.missedDeadlines++;
            const skipped = _tick - this.action.atTick;
            // Never extend an action beyond its original observation window.
            if (this.lateAction === "remaining" && skipped < this.action.ticks) {
                this.action.ticks -= skipped;
                this.action.atTick = _tick;
            } else this.action = null;
        }
        if (!this.action || this.action.atTick !== _tick) return null;
        const action = { ...this.action, ticks: 1 };
        delete action.atTick;
        this.action.atTick++;
        if (!--this.action.ticks) this.action = null;
        this.metrics.appliedTicks++;
        return action;
    }

    Pause() { this.Stop(); this.state = "paused"; }
    Stop() {
        this.generation++;
        this.worker?.terminate();
        this.worker = null;
        this.pending = null;
        this.action = null;
        this.state = "stopped";
    }
}
