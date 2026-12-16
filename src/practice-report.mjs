import { check, hash } from "./protocol.mjs";

// A local re-simulation checks outcomes, never identity, secrecy or wall-clock time.
export async function practiceReport(_challenge, _replay) {
    return _challenge.dispatch("report", {
        replay: structuredClone(_replay),
    });
}

// Called inside the existing queue. Never recursively dispatch onto that queue.
export async function buildPracticeReport(_snapshot, _caps, _verify) {
    const { division: d, spec } = _snapshot;
    check(
        d.split === "public-practice" &&
            ["direct", "bot", "generated"].includes(d.category) &&
            d.category === (spec.participant ?? "direct") &&
            d.clock === "steps" &&
            ["human", "reasoning"].includes(d.mode) &&
            d.mode === spec.mode,
        "practice_only",
    );
    check(
        _caps.game === d.game &&
            _caps.generation === d.generation &&
            _caps.scoring === d.scoring &&
            _caps.clock?.includes(d.clock) &&
            _caps.disciplines?.includes(d.discipline) &&
            _caps.policies?.includes(d.policy) &&
            _caps.modes?.includes(d.mode) &&
            _caps.players?.includes(1) &&
            Number.isInteger(_caps.adapterVersion) &&
            _caps.display &&
            _caps.actions &&
            _caps.limits &&
            typeof _caps.audio === "boolean",
        "unsupported_profile",
    );
    const { valid, computed } = await _verify();
    check(valid, "replay_mismatch");
    return {
        format: d.game + "-practice/1",
        verification: "local-replay",
        official: false,
        conditions: {
            ...d,
            adapterVersion: _caps.adapterVersion,
            display: _caps.display,
            actions: _caps.actions,
            limits: _caps.limits,
            audio: _caps.audio,
        },
        declaredAgent: spec.agent ?? {},
        replayDigest: hash(_snapshot),
        result: computed,
    };
}
