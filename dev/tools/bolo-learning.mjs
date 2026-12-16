import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, existsSync, copyFileSync, readdirSync, constants } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { OpenLearningBrowser } from "./bolo-learning-browser.mjs";
import { Features, FEATURE_SCHEMA, RECOVERY_SCHEMA, PHYSICS_SCHEMA, CreatePolicy } from "../pilots/bolo-learning/policy.mjs";
import { SummarizeBoloTrace } from "./bolo-replay-analysis.mjs";

import { Clearance, CreateMonitor, Correction, CandidateActions } from "../pilots/bolo-learning/observation.mjs";

import { Utility } from "../pilots/bolo-learning/counterfactual.mjs";
export const COUNTERFACTUAL_PLAN = Object.freeze({ ticks: 1800,
    train: [4001,4003,4007,4013,4019,4021,4027,4049,4051,4057,4073,4079,4091,4093,4099,4111],
    validation: [4201,4211,4217,4219], test: [4507,4513,4517,4519,4523,4547,4549,4561] });
export const TARGETED_PLAN = Object.freeze({ ticks: 1800,
    train: [2401,2411,2417,2423,2437,2441,2447,2459,2467,2473,2477,2503,2521,2531,2539,2543,2549,2551,2557,2579,2591,2593,2609,2617],
    validation: [2707,2711,2713,2719,2729,2731,2741,2749],
    test: [3001,3011,3019,3023,3037,3041,3049,3061] });
export const RECOVERY_PLAN = Object.freeze({ ticks: 1800,
    train: [601,607,613,617,619,631,641,643,647,653,659,661,673,677,683,691,701,709,719,727,733,739,743,751],
    validation: [907,911,919,929,937,941,947,953],
    test: [1201,1213,1223,1231,1249,1259,1277,1289] });
export const PLAN = Object.freeze({ ticks: 1800,
    train: [11, 23, 37, 53, 71, 89, 107, 131, 151, 173, 197, 223],
    validation: [251, 277, 307, 331], test: [359, 389, 419, 449, 479, 503] });
const _Hash = (_value) => createHash("sha256").update(_value).digest("hex");
const _Write = (_file, _data) => writeFileSync(_file, JSON.stringify(_data, null, 2) + "\n", { flag: "wx" });
const _Read = (_file) => JSON.parse(readFileSync(_file, "utf8"));

export function CheckProbe(_decision, _rows) {
    const probe = _decision.probe;
    if (!probe) { assert.deepEqual(_decision.targetAction, _decision.proposedAction); return; }
    assert.equal(probe.horizon, 48); assert.equal(probe.sourceUnchanged, true);
    assert.deepEqual(probe.candidates[0].action, _decision.proposedAction);
    for (const candidate of probe.candidates) assert.equal(candidate.utility, Utility(candidate));
    let best = 0;
    for (let i = 1; i < probe.candidates.length; i++) if (probe.candidates[i].utility > probe.candidates[best].utility) best = i;
    const improved = probe.candidates[best].utility >= probe.candidates[0].utility + 25;
    assert.equal(probe.improved, improved);
    assert.equal(probe.selected, improved ? best : 0);
    assert.deepEqual(_decision.targetAction, probe.candidates[probe.selected].action);
    assert.deepEqual(probe.action, _decision.targetAction);
    const trace = _decision.intervention ? probe.selectedTrace : probe.baselineTrace;
    const limit = _decision.intervention ? 4 : (_decision.collectionMode === "counterfactual-query" ? 48 : 4);
    for (let offset = 0; offset < Math.min(limit, trace.length); offset++) {
        const actual = _rows[_decision.tick + offset]?.after;
        if (!actual) break;
        assert.equal(JSON.stringify(trace[offset]), JSON.stringify(actual), "counterfactual_trace_mismatch");
    }
}

export function CounterExamples(_examples) {
    return _examples.filter((_row, _index) => _row.labelKind === "verified-horizon-choice" || _index % 4 === 0)
        .map((_row) => ({ ..._row, weight: _row.improved ? 4 : 1 }));
}

export function ReplayExamples(_run, _schema = FEATURE_SCHEMA) {
    const moves = new Map(_run.replay.moves.map((_row) => [_row[0], _row.slice(1)]));
    const monitor = CreateMonitor(), states = _run.rows.map((_row, _index) => {
        const previous = moves.get(_index - 1) ?? [0, 0];
        return monitor.Observe(_row.before, { dx: previous[0], dy: previous[1] });
    });
    return _run.decisions.map((_decision) => {
        const row = _run.rows[_decision.tick];
        assert.equal(row.before.phase, "playing");
        assert.deepEqual(_decision.observation.research.ball, row.before.ball);
        assert.deepEqual(_decision.observation.research.paddle, row.before.paddle);
        if ([RECOVERY_SCHEMA, PHYSICS_SCHEMA].includes(_schema)) {
            assert.deepEqual(_decision.observation.research.obstacles, row.before.obstacles);
            assert.deepEqual(_decision.observation.research.clearance, Clearance(row.before.paddle, row.before.obstacles));
            assert.deepEqual(_decision.observation.research.stall, states[_decision.tick]);
            if (_schema === PHYSICS_SCHEMA) {
                assert.deepEqual(_decision.observation.research.motion, row.before.motion);
                CheckProbe(_decision, _run.rows);
            } else assert.deepEqual(_decision.targetAction, Correction(_decision.observation).action, "correction_label_changed");
        }
        let appliedTicks = 0;
        for (let tick = _decision.tick; tick < _decision.tick + _decision.action.ticks; tick++) {
            if (_run.rows[tick]?.before.phase !== "playing") break;
            assert.deepEqual((moves.get(tick) ?? [0, 0]).map((_value) => _value || 0),
                [_decision.action.dx || 0, _decision.action.dy || 0], "replay_label_mismatch");
            appliedTicks++;
        }
        assert.ok(appliedTicks > 0);
        const target = _schema !== FEATURE_SCHEMA ? _decision.targetAction : _decision.action;
        return { tick: _decision.tick, observation: _decision.observation, features: Features(_decision.observation, _schema),
            target: [target.dx / 16, target.dy / 16], appliedTicks,
            ...(_schema !== FEATURE_SCHEMA ? { labelKind: _schema === PHYSICS_SCHEMA ? (_decision.probe ? "verified-horizon-choice" : "behavior-retention") : "supervisor-query",
                ...(_schema === PHYSICS_SCHEMA ? { improved: !!_decision.probe?.improved } : {}), intervention: _decision.intervention,
                reasons: _decision.reasons, appliedAction: _decision.action } : {}) };
    });
}

// Future loss events select/weight offline examples only; never enter model features.
export function FocusExamples(_examples, _rows) {
    const losses = _rows.filter((_row) => _row.before.phase === "playing" && _row.after.phase === "lost").map((_row) => _row.tick);
    return _examples.flatMap((_row, _index) => {
        const stall = _row.observation.research.stall;
        let weight = 1, focus = "context", keep = _index % 4 === 0;
        if (losses.some((_tick) => _tick >= _row.tick && _tick - _row.tick <= 64)) {
            weight = 6; focus = "before-loss"; keep = true;
        } else if (stall.ballStillTicks >= 16) {
            weight = 4; focus = "ball-still"; keep = stall.ballStillTicks <= 128 || _index % 16 === 0;
        } else if (stall.blocked) {
            weight = 3; focus = "blocked"; keep = _index % 2 === 0;
        }
        return keep ? [{ ..._row, weight, focus }] : [];
    });
}

export function Metrics(_run) {
    const moves = new Map(_run.replay.moves.map((_row) => [_row[0], _row.slice(1)]));
    const summary = SummarizeBoloTrace(_run.rows.map((_row) => {
        const [dx, dy] = moves.get(_row.tick) ?? [0, 0];
        return { ..._row, input: { dx, dy } };
    })), monitor = CreateMonitor();
    let ballStallTicks = 0, ballStallEpisodes = 0, wasStalled = false, noProgressTicks = 0, blockedTicks = 0;
    for (const row of _run.rows) {
        const move = moves.get(row.tick - 1) ?? [0, 0];
        const state = monitor.Observe(row.before, { dx: move[0], dy: move[1] });
        const stalled = state.ballStillTicks >= 32;
        ballStallTicks += Number(stalled); ballStallEpisodes += Number(stalled && !wasStalled); wasStalled = stalled;
        noProgressTicks += Number(state.noProgressTicks >= 128); blockedTicks += Number(state.blocked);
    }
    return { ballStallTicks, ballStallEpisodes, noProgressTicks, blockedTicks,
        interventions: _run.decisions.filter((_row) => _row.intervention).length,
        correctionQueries: _run.decisions.filter((_row) => _row.reasons?.length).length,
        ticks: _run.replay.ticks, decisions: _run.decisions.length, score: _run.final.score,
        losses: summary.losses.length, highestLevel: Math.max(..._run.rows.map((_row) => _row.after.level)),
        constrainedMovementWindows: summary.movementWarnings.length,
        ended: _run.replay.ticks < PLAN.ticks, finalReserve: _run.final.reserve };
}

export function ValidateDataset(_output) {
    const manifest = _Read(path.join(_output, "manifest.json")), dataset = _Read(path.join(_output, "dataset.json"));
    assert.equal(manifest.format, "aigcf-bolo-dataset/1");
    assert.ok([FEATURE_SCHEMA, RECOVERY_SCHEMA, PHYSICS_SCHEMA].includes(dataset.featureSchema));
    const plan = manifest.selection === "counterfactual-verified/1" ? COUNTERFACTUAL_PLAN : manifest.selection === "targeted-failures/1" ? TARGETED_PLAN : dataset.featureSchema === RECOVERY_SCHEMA ? RECOVERY_PLAN : PLAN;
    assert.equal(dataset.manifestDigest, _Hash(readFileSync(path.join(_output, "manifest.json"))));
    assert.deepEqual(manifest.plan, plan, "experiment_plan_changed");
    for (const split of ["train", "validation"]) {
        const entries = manifest.runs.filter((_run) => _run.split === split), examples = [];
        assert.deepEqual(entries.map((_run) => _run.seed), plan[split], "dataset_seed_split_changed");
        for (const entry of entries) {
            assert.equal(entry.id, split + "-" + entry.seed);
            const replay = readFileSync(path.join(_output, entry.id + ".replay.json"));
            const observations = readFileSync(path.join(_output, entry.id + ".observations.json"));
            assert.equal(_Hash(replay), entry.sourceDigest, "dataset_replay_changed");
            assert.equal(_Hash(observations), entry.observationDigest, "dataset_observations_changed");
            let rows = ReplayExamples({ ...JSON.parse(observations), replay: JSON.parse(replay) }, dataset.featureSchema);
            if (manifest.selection === "counterfactual-verified/1") rows = CounterExamples(rows);
            else if (manifest.selection) rows = FocusExamples(rows, JSON.parse(observations).rows);
            assert.equal(rows.length, entry.examples);
            examples.push(...rows.map((_row) => ({ ..._row, family: entry.id, sourceDigest: entry.sourceDigest })));
        }
        assert.deepEqual(dataset[split], examples, "dataset_examples_changed");
    }
    return dataset;
}

export async function Collect(_output, _collectorModelFile = null, _targeted = false) {
    assert.ok(!existsSync(_output), "experiment_directory_exists");
    const counterfactual = _targeted === "counterfactual";
    const recovery = !!_collectorModelFile, plan = counterfactual ? COUNTERFACTUAL_PLAN : _targeted ? TARGETED_PLAN : recovery ? RECOVERY_PLAN : PLAN;
    const schema = counterfactual ? PHYSICS_SCHEMA : recovery ? RECOVERY_SCHEMA : FEATURE_SCHEMA;
    const collectorModel = recovery ? _Read(_collectorModelFile) : null;
    if (recovery) CreatePolicy(collectorModel);
    assert.equal(new Set([...plan.train, ...plan.validation, ...plan.test]).size,
        plan.train.length + plan.validation.length + plan.test.length, "overlapping_seed_split");
    assert.ok(!recovery || plan.test.every((_seed) => !PLAN.test.includes(_seed)), "reused_test_seeds");
    mkdirSync(_output, { recursive: true });
    const host = await OpenLearningBrowser(), manifest = { format: "aigcf-bolo-dataset/1", featureSchema: schema,
        permission: "user-authorized-local-training", provenance: "new-controlled-rulebot-recordings",
        collectionMode: "synchronous-four-tick-decisions", plan, runs: [],
        note: "Seed-held-out full games; no claim of unseen-level or async-worker generalization." };
    if (_targeted) {
        assert.ok(recovery, "targeted_collection_requires_model");
        manifest.selection = counterfactual ? "counterfactual-verified/1" : "targeted-failures/1";
        manifest.note += " Offline failure-window selection with explicit sample weights; no future features.";
        assert.ok(plan.test.every((_seed) => ![...PLAN.test, ...RECOVERY_PLAN.test, ...TARGETED_PLAN.test].includes(_seed)), "reused_test_seeds");
    }
    _Write(path.join(_output, "plan.json"), manifest);
    if (recovery) {
        manifest.provenance = "supervisor-demonstrations-and-learner-recovery-rollouts";
        manifest.collectorModelDigest = _Hash(readFileSync(_collectorModelFile));
        writeFileSync(path.join(_output, "collector-model.json"), readFileSync(_collectorModelFile), { flag: "wx" });
    }
    const dataset = { featureSchema: schema, train: [], validation: [] };
    try {
        for (const split of ["train", "validation"]) for (const [index, seed] of plan[split].entries()) {
            const learner = counterfactual || recovery && (_targeted ? index % 3 !== 0 : index % 2 === 1);
            const mode = counterfactual ? (index % 2 ? "counterfactual-query" : "counterfactual-apply") : _targeted && learner ? "query-only" : recovery;
            const run = await host.Run(seed, plan.ticks, learner ? collectorModel : null, mode);
            await host.Verify(run);
            const id = split + "-" + seed;
            const native = JSON.stringify(run.replay);
            let examples = ReplayExamples(run, schema);
            if (counterfactual) examples = CounterExamples(examples);
            else if (_targeted) examples = FocusExamples(examples, run.rows);
            writeFileSync(path.join(_output, id + ".replay.json"), native, { flag: "wx" });
            _Write(path.join(_output, id + ".observations.json"), { rows: run.rows, decisions: run.decisions, sourceHashes: run.sourceHashes });
            const entry = { id, split, seed, controller: counterfactual ? mode : learner ? (_targeted ? "learner-query-only" : "learner-with-interventions") : recovery ? "supervisor" : "rule", sourceDigest: _Hash(native),
                observationDigest: _Hash(readFileSync(path.join(_output, id + ".observations.json"))),
                verifiedAgainstRecordedObservations: true, sourceHashes: run.sourceHashes, examples: examples.length, metrics: Metrics(run) };
            manifest.runs.push(entry);
            dataset[split].push(...examples.map((_row) => ({ ..._row, family: id, sourceDigest: entry.sourceDigest })));
            console.log(JSON.stringify({ stage: "collect", id, examples: examples.length, ...entry.metrics }));
        }
        assert.equal(new Set(manifest.runs.map((_run) => _run.sourceDigest)).size, manifest.runs.length, "duplicate_replay_family");
        const knownReplay = path.resolve(".local/bolo-rulebot-recording.json");
        if (existsSync(knownReplay)) manifest.excluded = [{ sourceDigest: _Hash(readFileSync(knownReplay)), reason: "missing_original_observation_and_decision_provenance" }];
        _Write(path.join(_output, "manifest.json"), manifest);
        dataset.manifestDigest = _Hash(readFileSync(path.join(_output, "manifest.json")));
        _Write(path.join(_output, "dataset.json"), dataset);
    } finally { await host.Close(); }
}

export async function SelectModel(_output) {
    const dataset = ValidateDataset(_output), manifest = _Read(path.join(_output, "manifest.json"));
    assert.equal(manifest.selection, "counterfactual-verified/1");
    assert.ok(!existsSync(path.join(_output, "selection.json")) && !existsSync(path.join(_output, "evaluation.json")), "selection_already_frozen");
    const names = ["model.json", ...readdirSync(_output).filter((_name) => /^checkpoint-\d{4}\.json$/.test(_name)).sort()];
    const report = { criterion: "mean(score - 100*losses - 0.1*ballStallTicks - 0.05*blockedTicks)",
        seeds: manifest.plan.validation, candidates: [], testSeedsUsed: false };
    _Write(path.join(_output, "selection-plan.json"), { ...report, names });
    const host = await OpenLearningBrowser();
    try {
        for (const name of names) {
            const model = _Read(path.join(_output, name));
            const candidate = { name, epoch: model.epoch, digest: _Hash(readFileSync(path.join(_output, name))), runs: [] };
            assert.equal(model.manifestDigest, dataset.manifestDigest);
            for (const seed of manifest.plan.validation) {
                const run = await host.Run(seed, manifest.plan.ticks, model);
                await host.Verify(run);
                const id = "selection-" + name.replace(".json", "") + "-" + seed;
                _Write(path.join(_output, id + ".replay.json"), run.replay);
                _Write(path.join(_output, id + ".observations.json"), { rows: run.rows, decisions: run.decisions, sourceHashes: run.sourceHashes });
                candidate.runs.push({ seed, ...Metrics(run), nativeReplayVerified: true });
            }
            candidate.quality = candidate.runs.reduce((_sum, _row) => _sum + _row.score - 100 * _row.losses
                - .1 * _row.ballStallTicks - .05 * _row.blockedTicks, 0) / candidate.runs.length;
            report.candidates.push(candidate);
            console.log(JSON.stringify({ stage: "selection", name, epoch: candidate.epoch, quality: candidate.quality }));
        }
        const winner = [...report.candidates].sort((_a, _b) => _b.quality - _a.quality)[0];
        report.selected = winner.name; report.epoch = winner.epoch; report.modelDigest = winner.digest;
        copyFileSync(path.join(_output, "model.json"), path.join(_output, "model-action-mse.json"), constants.COPYFILE_EXCL);
        copyFileSync(path.join(_output, "python-parity.json"), path.join(_output, "parity-action-mse.json"), constants.COPYFILE_EXCL);
        if (winner.name !== "model.json") {
            copyFileSync(path.join(_output, winner.name), path.join(_output, "model.json"));
            copyFileSync(path.join(_output, winner.name.replace(".json", ".parity.json")), path.join(_output, "python-parity.json"));
        }
        _Write(path.join(_output, "selection.json"), report);
        return report;
    } finally { await host.Close(); }
}

export async function Evaluate(_output) {
    const model = _Read(path.join(_output, "model.json")), dataset = ValidateDataset(_output);
    const plan = _Read(path.join(_output, "manifest.json")).plan;
    if (dataset.featureSchema === PHYSICS_SCHEMA) {
        const selection = _Read(path.join(_output, "selection.json"));
        assert.equal(selection.modelDigest, _Hash(readFileSync(path.join(_output, "model.json"))), "selected_model_changed");
        assert.deepEqual(selection.seeds, plan.validation);
    }
    assert.equal(model.manifestDigest, dataset.manifestDigest);
    assert.equal(dataset.manifestDigest, _Hash(readFileSync(path.join(_output, "manifest.json"))));
    const previousModel = dataset.featureSchema !== FEATURE_SCHEMA ? _Read(path.join(_output, "collector-model.json")) : null;
    if (previousModel) assert.equal(_Hash(readFileSync(path.join(_output, "collector-model.json"))),
        _Read(path.join(_output, "manifest.json")).collectorModelDigest, "collector_model_changed");
    const agents = previousModel ? ["rule", "previous", "model"] : ["rule", "model"];
    const policy = CreatePolicy(model), parity = _Read(path.join(_output, "python-parity.json"));
    let maxError = 0;
    for (const row of parity) {
        const actual = policy.Predict(row.observation);
        assert.equal(actual.length, row.prediction.length);
        for (let i = 0; i < actual.length; i++) maxError = Math.max(maxError, Math.abs(actual[i] - row.prediction[i]));
    }
    assert.ok(maxError < 1e-10, "python_javascript_parity_failed");
    const host = await OpenLearningBrowser();
    const report = { format: "aigcf-bolo-model-evaluation/1", modelDigest: _Hash(readFileSync(path.join(_output, "model.json"))),
        manifestDigest: dataset.manifestDigest, ticksPerGame: plan.ticks, testSeeds: plan.test,
        comparison: "paired-held-out-seeds", maxPythonJavaScriptError: maxError, runs: [] };
    try {
        const probes = parity.map((_row) => _row.observation), replies = await host.WorkerProbe(model, probes);
        for (const [index, reply] of replies.entries()) {
            assert.equal(reply.id, index); assert.equal(reply.generation, 1);
            assert.deepEqual(reply.action, policy.Action(probes[index]));
        }
        const latency = replies.map((_reply) => _reply.inferenceMs).sort((_a, _b) => _a - _b);
        report.worker = { samples: replies.length, parity: true, backend: "JavaScript CPU",
            medianMs: latency[Math.floor(latency.length / 2)], p95Ms: latency[Math.ceil(latency.length * .95) - 1], maxMs: latency.at(-1) };
        for (const seed of plan.test) for (const agent of agents) {
            const run = await host.Run(seed, plan.ticks, agent === "model" ? model : agent === "previous" ? previousModel : null);
            await host.Verify(run);
            const id = "test-" + seed + "-" + agent;
            _Write(path.join(_output, id + ".replay.json"), run.replay);
            _Write(path.join(_output, id + ".observations.json"), { rows: run.rows, decisions: run.decisions, sourceHashes: run.sourceHashes });
            const entry = { seed, agent, ...Metrics(run), nativeReplayVerified: true };
            report.runs.push(entry);
            console.log(JSON.stringify({ stage: "evaluate", ...entry }));
        }
        report.averages = Object.fromEntries(agents.map((_agent) => {
            const runs = report.runs.filter((_run) => _run.agent === _agent);
            return [_agent, Object.fromEntries(["score", "losses", "highestLevel", "constrainedMovementWindows", "ticks", "ballStallTicks", "ballStallEpisodes", "blockedTicks", "noProgressTicks"].map((_key) =>
                [_key, runs.reduce((_sum, _run) => _sum + _run[_key], 0) / runs.length]))];
        }));
        report.limitations = ["small_seed_held_out_pilot", "no_unseen_level_claim", "synchronous_control",
            model.featureSchema === PHYSICS_SCHEMA ? "bounded_48_tick_counterfactual_not_optimal" : "heuristic_supervisor_not_optimal", "no_online_learning"];
        _Write(path.join(_output, "evaluation.json"), report);
        console.log(JSON.stringify(report, null, 2));
        return report;
    } finally { await host.Close(); }
}

export function Bundle(_output) {
    ValidateDataset(_output);
    const model = readFileSync(path.join(_output, "model.json"));
    CreatePolicy(JSON.parse(model));
    const evaluation = _Read(path.join(_output, "evaluation.json"));
    assert.equal(evaluation.modelDigest, _Hash(model), "evaluated_model_changed");
    assert.equal(evaluation.manifestDigest, _Hash(readFileSync(path.join(_output, "manifest.json"))), "evaluated_manifest_changed");
    assert.equal(evaluation.worker.parity, true, "browser_worker_not_verified");
    const testedSources = _Read(path.join(_output, "test-" + evaluation.testSeeds[0] + "-model.observations.json")).sourceHashes;
    for (const name of ["policy.mjs", "worker.mjs", "observation.mjs"]) {
        assert.equal(_Hash(readFileSync(new URL("../pilots/bolo-learning/" + name, import.meta.url))),
            testedSources["learning/" + name], "evaluated_browser_source_changed");
    }
    const destination = path.join(_output, "browser");
    assert.ok(!existsSync(destination), "browser_bundle_exists");
    mkdirSync(destination);
    const sources = { "model.json": model,
        "observation.mjs": readFileSync(new URL("../pilots/bolo-learning/observation.mjs", import.meta.url)),
        "policy.mjs": readFileSync(new URL("../pilots/bolo-learning/policy.mjs", import.meta.url)),
        "worker.mjs": readFileSync(new URL("../pilots/bolo-learning/worker.mjs", import.meta.url)),
        "evaluation.json": readFileSync(path.join(_output, "evaluation.json")),
        "training.json": readFileSync(path.join(_output, "training.json")),
        ...Object.fromEntries(["selection.json", "family-selection.json"].filter((_name) => existsSync(path.join(_output, _name)))
            .map((_name) => [_name, readFileSync(path.join(_output, _name))])) };
    const manifest = { format: "aigcf-bolo-browser-bundle/1", featureSchema: JSON.parse(model).featureSchema,
        backend: "JavaScript CPU", onlineLearning: false, productionReady: false,
        datasetDigest: _Hash(readFileSync(path.join(_output, "dataset.json"))), files: {} };
    for (const [name, bytes] of Object.entries(sources)) {
        writeFileSync(path.join(destination, name), bytes, { flag: "wx" });
        manifest.files[name] = _Hash(bytes);
    }
    _Write(path.join(destination, "manifest.json"), manifest);
    return manifest;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const [operation, output, collectorModel] = process.argv.slice(2);
    assert.ok(output && ["collect", "collect-recovery", "collect-targeted", "collect-counterfactual", "train", "train-classifier", "select", "evaluate", "bundle"].includes(operation), "usage_collect_train_evaluate_or_bundle_experiment_directory");
    if (operation === "collect-recovery" || operation === "collect-targeted" || operation === "collect-counterfactual") {
        assert.ok(collectorModel, "collector_model_required");
        await Collect(path.resolve(output), path.resolve(collectorModel), operation === "collect-counterfactual" ? "counterfactual" : operation === "collect-targeted");
    }
    else if (operation === "collect") await Collect(path.resolve(output));
    else if (operation === "train" || operation === "train-classifier") {
        const dataset = ValidateDataset(path.resolve(output));
        if (operation === "train-classifier") {
            assert.equal(dataset.featureSchema, PHYSICS_SCHEMA);
            const baseline = CreatePolicy(_Read(path.join(output, "collector-model.json")));
            const labels = { datasetDigest: _Hash(readFileSync(path.join(output, "dataset.json"))) };
            for (const split of ["train", "validation"]) labels[split] = dataset[split].map((_row) => {
                const candidates = CandidateActions(_row.observation, baseline.Action(_row.observation));
                const index = candidates.findIndex((_action) => _action.dx === _row.target[0] * 16 && _action.dy === _row.target[1] * 16);
                assert.ok(index >= 0, "unrepresentable_verified_action"); return index;
            });
            _Write(path.join(output, "classifier-labels.json"), labels);
        }
        execFileSync(process.env.AIGCF_PYTHON || "python", [fileURLToPath(new URL("train-bolo.py", import.meta.url)), path.resolve(output), ...(operation === "train-classifier" ? ["classifier"] : [])],
            { stdio: "inherit", windowsHide: true, env: { ...process.env, OPENBLAS_NUM_THREADS: "1" } });
    }
    else if (operation === "select") await SelectModel(path.resolve(output));
    else if (operation === "evaluate") await Evaluate(path.resolve(output));
    else console.log(JSON.stringify(Bundle(path.resolve(output)), null, 2));
}
