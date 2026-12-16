import test from "node:test";
import assert from "node:assert/strict";
import { CreatePolicy, Features, FEATURE_SCHEMA, RECOVERY_SCHEMA, PHYSICS_SCHEMA } from "../pilots/bolo-learning/policy.mjs";
import { CloneGraph, Fingerprint } from "../pilots/bolo-learning/counterfactual.mjs";
import { Clearance, CreateMonitor, Correction, CandidateActions, Tracking } from "../pilots/bolo-learning/observation.mjs";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { PLAN, RECOVERY_PLAN, TARGETED_PLAN, COUNTERFACTUAL_PLAN, ReplayExamples, Metrics, FocusExamples } from "../tools/bolo-learning.mjs";
import { OpenLearningBrowser } from "../tools/bolo-learning-browser.mjs";

const OBSERVATION = { tick: 3, research: { ball: { x: 320, y: 200, vx: 4, vy: -8 }, paddle: { x: 300, y: 240 } } };
function _Model() {
    return { format: "aigcf-dense-policy/1", featureSchema: FEATURE_SCHEMA, layers: [8, 2, 2].map((_width, _index) => ({
        weights: Array.from({ length: _width }, () => [0, 0]), bias: _index === 2 ? [.5, -.5] : [0, 0], activation: "tanh" })) };
}

test("learned candidate policy selects maneuvers and rejects recursive baselines", () => {
    const observation = structuredClone(OBSERVATION);
    Object.assign(observation.research, { clearance: Array(8).fill(96),
        stall: { ballStillTicks: 0, noProgressTicks: 0, blocked: false },
        motion: { vx: 0, vy: 0, friction: .5, gravityX: 0, gravityY: 1 } });
    const model = { format: "aigcf-candidate-policy/1", featureSchema: PHYSICS_SCHEMA, baseline: _Model(),
        layers: [26, 2, 2].map((_width, _index) => ({
            weights: Array.from({ length: _width }, () => Array(_index === 2 ? 12 : 2).fill(0)),
            bias: Array(_index === 2 ? 12 : 2).fill(0), activation: _index === 2 ? "linear" : "tanh" })) };
    const candidates = CandidateActions(observation, CreatePolicy(model.baseline).Action(observation));
    assert.equal(candidates.length, 12);
    for (let index = 0; index < 12; index++) {
        model.layers[2].bias = Array.from({ length: 12 }, (_unused, _index) => Number(_index === index));
        assert.deepEqual(CreatePolicy(model).Action(observation), candidates[index]);
    }
    assert.throws(() => CreatePolicy({ ...model, baseline: model }), /invalid_classifier/);
});

test("tracking candidate matches the frozen Bolo reference", {
    skip: !process.env.AIGCF_BOLO_ROOT && "Set AIGCF_BOLO_ROOT for reference comparison"
}, async () => {
    const { steer } = await import(pathToFileURL(path.join(process.env.AIGCF_BOLO_ROOT, "bot.mjs")));
    for (let tick = 0; tick < 200; tick++) {
        const observation = { ...OBSERVATION, tick };
        assert.equal(JSON.stringify(Tracking(observation)), JSON.stringify(steer(observation)));
    }
});

test("portable policy computes bounded actions from current observation only", () => {
    assert.deepEqual(Features(OBSERVATION), [.5, .5, 300 / 640, .6, .25, -.5, .25, -.5]);
    const policy = CreatePolicy(_Model());
    assert.deepEqual(policy.Action(OBSERVATION), { ticks: 4, dx: 7, dy: -7 });
    assert.deepEqual(policy.Action({ ...OBSERVATION, future: { score: 10000 } }), policy.Action(OBSERVATION));
    assert.throws(() => CreatePolicy({ ..._Model(), featureSchema: "unknown" }), /invalid_model/);
    const broken = _Model(); broken.layers[0].weights[0][0] = NaN;
    assert.throws(() => CreatePolicy(broken), /invalid_model_layer/);
});

test("replay labels must match applied actions and whole seed families stay separate", () => {
    assert.equal(new Set([...PLAN.train, ...PLAN.validation, ...PLAN.test]).size, PLAN.train.length + PLAN.validation.length + PLAN.test.length);
    const run = { replay: { moves: [[0, 2, -1]] }, decisions: [{ tick: 0, observation: OBSERVATION, action: { ticks: 4, dx: 2, dy: -1 } }],
        rows: [{ before: { phase: "playing", ...OBSERVATION.research } }, { before: { phase: "lost" } }] };
    assert.equal(ReplayExamples(run)[0].appliedTicks, 1);
    run.replay.moves[0][1] = 3;
    assert.throws(() => ReplayExamples(run), /replay_label_mismatch/);
});

test("browser records and verifies native replays and runs the same policy in a worker", {
    skip: !process.env.AIGCF_BOLO_ROOT && "Set AIGCF_BOLO_ROOT for browser integration", timeout: 60000
}, async () => {
    const host = await OpenLearningBrowser();
    try {
        const run = await host.Run(17, 200);
        await host.Verify(run);
        assert.ok(ReplayExamples(run).length > 0);
        const replies = await host.WorkerProbe(_Model(), [OBSERVATION]);
        assert.deepEqual(replies[0].action, CreatePolicy(_Model()).Action(OBSERVATION));
        const modelRun = await host.Run(17, 200, _Model());
        await host.Verify(modelRun);
        assert.ok(modelRun.decisions.length > 0);
        const recovery = await host.Run(19, 300, _Model(), true);
        await host.Verify(recovery);
        const examples = ReplayExamples(recovery, RECOVERY_SCHEMA);
        assert.ok(examples.length > 0);
        assert.equal(examples[0].features.length, 21);
        assert.ok(examples.every((_row) => _row.labelKind === "supervisor-query"));
        recovery.decisions[0].targetAction.dx += 1;
        assert.throws(() => ReplayExamples(recovery, RECOVERY_SCHEMA), /correction_label_changed/);
        const query = await host.Run(23, 300, _Model(), "query-only");
        await host.Verify(query);
        assert.ok(query.decisions.length > 0);
        assert.ok(query.decisions.every((_row) => !_row.intervention));
        for (const decision of query.decisions) assert.deepEqual(decision.action, decision.proposedAction);
        assert.ok(FocusExamples(ReplayExamples(query, RECOVERY_SCHEMA), query.rows).length > 0);
        for (const mode of ["counterfactual-query", "counterfactual-apply"]) {
            const counterfactual = await host.Run(4001, 400, _Model(), mode);
            await host.Verify(counterfactual);
            assert.ok(counterfactual.decisions.some((_row) => _row.probe));
            const samples = ReplayExamples(counterfactual, PHYSICS_SCHEMA);
            assert.ok(samples.every((_row) => _row.features.length === 26));
            const decision = counterfactual.decisions.find((_row) => _row.probe);
            decision.probe.candidates[0].utility += 1;
            assert.throws(() => ReplayExamples(counterfactual, PHYSICS_SCHEMA));
        }
    } finally { await host.Close(); }
});

test("counterfactual clones preserve methods and shared random state without touching the source", () => {
    class Generator { Next() { return ++this.value; } }
    const random = Object.assign(new Generator(), { value: 4 });
    const source = { random, ball: { random }, paddle: { random } }; source.self = source;
    const original = Fingerprint(source), copy = CloneGraph(source);
    assert.equal(copy.random, copy.ball.random); assert.equal(copy.random, copy.paddle.random);
    assert.equal(copy.self, copy); assert.equal(copy.random.Next(), 5);
    assert.equal(random.value, 4); assert.equal(Fingerprint(source), original);
    const previous = [PLAN, RECOVERY_PLAN, TARGETED_PLAN].flatMap((_plan) => [..._plan.train, ..._plan.validation, ..._plan.test]);
    const all = [...COUNTERFACTUAL_PLAN.train, ...COUNTERFACTUAL_PLAN.validation, ...COUNTERFACTUAL_PLAN.test];
    assert.equal(new Set(all).size, all.length);
    assert.ok(COUNTERFACTUAL_PLAN.test.every((_seed) => !previous.includes(_seed)));
});

test("targeted selection weights failure windows without adding future inputs", () => {
    const examples = Array.from({ length: 60 }, (_unused, _index) => ({ tick: _index * 4,
        features: [_index], observation: { research: { stall: { ballStillTicks: _index < 30 ? _index * 4 : 0, blocked: false } } } }));
    const before = structuredClone(examples);
    const selected = FocusExamples(examples, [{ tick: 200, before: { phase: "playing" }, after: { phase: "lost" } }]);
    assert.ok(selected.some((_row) => _row.focus === "ball-still" && _row.weight === 4));
    assert.equal(selected.filter((_row) => _row.focus === "before-loss").length, 17);
    assert.ok(selected.filter((_row) => _row.focus === "before-loss").every((_row) => _row.tick >= 136 && _row.tick <= 200));
    assert.deepEqual(examples, before);
    for (const row of selected) assert.deepEqual(row.features, examples[row.tick / 4].features);
    const previous = [...Object.values(PLAN), ...Object.values(RECOVERY_PLAN)].flat();
    const all = [...TARGETED_PLAN.train, ...TARGETED_PLAN.validation, ...TARGETED_PLAN.test];
    assert.equal(new Set(all).size, all.length);
    assert.ok(TARGETED_PLAN.test.every((_seed) => !previous.includes(_seed)));
});

test("obstacle clearance includes the paddle footprint and disappears with the observed stone", () => {
    const paddle = { x: 100, y: 100 };
    assert.equal(Clearance(paddle, [])[0], 96);
    assert.equal(Clearance(paddle, [{ x: 140, y: 90 }])[0], 7);
    assert.equal(Clearance({ x: 598, y: 100 }, [])[0], 0);
    assert.equal(Clearance(paddle, [{ x: 140, y: 90 }])[4], 59);
});

test("stall monitor uses past active ticks and resets across pauses and levels", () => {
    const monitor = CreateMonitor(), row = { phase: "playing", level: 0, score: 0, ...OBSERVATION.research };
    let state;
    for (let tick = 0; tick <= 40; tick++) state = monitor.Observe(row, { dx: 4, dy: 0 });
    assert.deepEqual(state, { ballStillTicks: 40, noProgressTicks: 40, blocked: true });
    row.ball = { ...row.ball, x: row.ball.x + 2 };
    row.score = 50;
    assert.equal(monitor.Observe(row).ballStillTicks, 0);
    assert.equal(monitor.Observe(row).noProgressTicks, 1);
    assert.deepEqual(monitor.Observe({ ...row, phase: "paused" }), { ballStillTicks: 0, noProgressTicks: 0, blocked: false });
    assert.equal(monitor.Observe({ ...row, level: 1 }).ballStillTicks, 0);
});

test("correction queries react to observed failures and reserve fresh test seeds", () => {
    const observation = structuredClone(OBSERVATION);
    observation.research.clearance = Array(8).fill(96);
    observation.research.stall = { ballStillTicks: 40, noProgressTicks: 100, blocked: false };
    assert.ok(Correction(observation).reasons.includes("ball_still"));
    observation.research.ball.y = 280; observation.research.ball.vy = 3;
    assert.ok(Correction(observation).reasons.includes("ball_below_paddle"));
    observation.research.stall.blocked = true;
    assert.ok(Correction(observation).reasons.includes("blocked_path"));
    const all = [...RECOVERY_PLAN.train, ...RECOVERY_PLAN.validation, ...RECOVERY_PLAN.test];
    assert.equal(new Set(all).size, all.length);
    assert.ok(RECOVERY_PLAN.test.every((_seed) => ![...PLAN.train, ...PLAN.validation, ...PLAN.test].includes(_seed)));
});

test("gameplay metrics join actual replay inputs before detecting blocked movement", () => {
    const state = { phase: "playing", level: 0, score: 0, reserve: 4, ...OBSERVATION.research };
    const run = { replay: { ticks: 64, moves: Array.from({ length: 64 }, (_unused, _tick) => [_tick, 4, 0]) },
        rows: Array.from({ length: 64 }, (_unused, _tick) => ({ tick: _tick, before: state, after: state })),
        decisions: [], final: state };
    assert.equal(Metrics(run).constrainedMovementWindows, 4);
    assert.equal(Metrics(run).ballStallEpisodes, 1);
    assert.equal(Metrics(run).ballStallTicks, 32);
});
