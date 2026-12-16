import { Courses, CourseError } from "./courses.mjs";
import { Invalid, check, hash } from "./protocol.mjs";
export class Rankings {
    constructor(_url, _token, { prepare: _prepare = Courses.prepare } = {}) {
        this.prepare = _prepare;
        this.url = _url;
        this.token = _token;
    }
    async request(_body, _signal) {
        const token = typeof this.token === "function" ? this.token() : this.token;
        check(/^[a-f0-9]{64}$/.test(token), "ranking_credentials_missing");
        try {
            const r = await fetch(this.url, {
                method: "POST",
                redirect: "error",
                headers: {
                    Authorization: "Bearer " + token,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(_body),
                signal: AbortSignal.any([_signal, AbortSignal.timeout(15000)]),
            });
            const data = await r.json();
            check(r.ok, data.error || "ranking_unavailable");
            return data;
        } catch (e) {
            if (e instanceof Invalid) throw e;
            throw new Invalid("ranking_unavailable");
        }
    }
    async record(_run, _args, _timing, _signal) {
        let data;
        try {
            data = this.prepare(_run, _args, _timing.realMs);
        } catch (e) {
            if (e instanceof CourseError) throw new Invalid(e.message);
            throw e;
        }
        // Stable across retries after a lost response. Never send the session ID.
        data.profile = _args.profile ?? {};
        data.leg.submissionId = hash([_args.id, _run.attempts.length]);
        if (_run.submission?.id !== data.leg.submissionId)
            _run.submission = {
                id: data.leg.submissionId,
                at: data.leg.closedAt,
            };
        data.leg.closedAt = _run.submission.at;
        const { history, events, attemptRealMs, attemptDistancePx } = _timing;
        const view = await this.request(
            {
                ...data,
                action: "record",
                details: {
                    history,
                    events,
                    attemptRealMs,
                    attemptDistancePx,
                    clockAttempts: _run.clockAttempts,
                },
            },
            _signal,
        );
        _run.courseId = _args.courseId;
        return view;
    }
    leaderboard(_args, _signal) {
        return this.request(
            {
                ..._args,
                action: "leaderboard",
            },
            _signal,
        );
    }
    view(_courseId, _mode, _signal) {
        return this.request(
            {
                action: "standings",
                courseId: _courseId,
                mode: _mode,
            },
            _signal,
        );
    }
}
