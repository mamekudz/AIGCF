import { Challenge as SharedChallenge } from "./core.mjs";
import { check } from "./protocol.mjs";
import { heatmap } from "./heatmap.mjs";
export { Invalid, check } from "./core.mjs";

// Optional course persistence and spatial trace analysis over the common dispatcher.
export class CourseChallenge extends SharedChallenge {
    constructor({ rankings: _rankings, ..._options }) {
        super(_options);
        this.courses = _rankings;
        this.pending = new AbortController();
        this.cancelCourses = () => {
            this.pending.abort();
            this.pending = new AbortController();
        };
        this.gate.listeners.add(this.cancelCourses);
    }
    requestMode(_op, _args) {
        if (["standings", "leaderboard"].includes(_op)) return _args?.mode;
        if (_op === "heatmap") return _args?.replay?.spec?.mode;
        return super.requestMode(_op, _args);
    }
    async verificationResult(_replay, _result, _driver, _trace) {
        return _trace ? heatmap(_replay, _result, await _driver.trace()) : _result;
    }
    async handle(_op, _args, _source, _guard) {
        if (["leaderboard", "standings", "record"].includes(_op)) check(this.courses, "rankings_unconfigured");
        if (_op === "leaderboard") return this.courses.leaderboard(_args, this.pending.signal);
        if (_op === "standings") return this.courses.view(_args.courseId, _args.mode, this.pending.signal);
        if (_op === "heatmap") {
            check(!this.sessions.size, "close_sessions_first");
            const replay = structuredClone(_args.replay);
            check(
                replay.division.policy === "practice" &&
                    replay.division.clock === "steps" &&
                    ["human", "bot", "generated", "direct"].includes(replay.division.category),
                "practice_only",
            );
            return this.verify(replay, _guard, true);
        }
        const run = this.sessions.get(_args.id);
        if (_op === "reset" && run) check(!run.courseId, "course_leg_closed");
        if (_op === "record" || _op === "timing") {
            check(run, "unknown_session");
            await this.synchronize(_args.id, run, _guard);
            const timing = await run.timing();
            delete timing.clockAttempts;
            _guard();
            if (_op === "record") return this.courses.record(run, _args, timing, this.pending.signal);
            return {
                ...timing,
                course: run.courseId
                    ? await this.courses.view(run.courseId, run.header.spec.mode, this.pending.signal)
                    : null,
            };
        }
        return super.handle(_op, _args, _source, _guard);
    }
    async close() {
        this.pending.abort();
        this.gate.listeners.delete(this.cancelCourses);
        await super.close();
    }
}
