import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { pathToFileURL } from "node:url";

const _Hash = (_value) => createHash("sha256").update(_value).digest("hex");
const HOOK = `
const trainingState = {decisions:[], active:false, held:null, decisionTick:0, monitor:CreateMonitor(), lastAction:{dx:0,dy:0}, stall:{}, takeover:0, probes:0};
function TrainingSnapshot() {
    return PhysicsSnapshot({ball,paddle,stones,reserve,level:levelIndex},phase);
}
window.boloLearning = {
    Start(seed, model, recovery = false) {
        aiControl.Stop();
        const policy = model ? CreatePolicy(model).Action : recovery ? o=>Correction(o).action : steer;
        trainingState.decisions=[];trainingState.probes=0;
        trainingState.active=true;
        aiControl={
            Running:()=>trainingState.active,
            Stop(){trainingState.active=false;},
            Reset(){trainingState.decisionTick=0;trainingState.held=null;trainingState.monitor.Reset();trainingState.lastAction={dx:0,dy:0};trainingState.takeover=0;},
            Poll(){},After(){},
            Next(){
                const observation={tick:trainingState.decisionTick,research:{ball:{x:ball.x,y:ball.y,vx:ball.vx,vy:ball.vy},paddle:{x:paddle.x,y:paddle.y}}};
                observation.research.motion={vx:paddle.vx,vy:paddle.vy,friction:paddle.friction,gravityX:paddle.gravityX,gravityY:paddle.gravity};
                observation.research.obstacles=stones.filter(s=>s.active&&!s.ghost).map(s=>({x:s.x,y:s.y}));
                observation.research.clearance=Clearance(paddle,observation.research.obstacles);
                observation.research.stall={...trainingState.stall};
                if (!trainingState.held) {
                    const correction=Correction(observation), proposed=policy(observation);
                    const counterfactual=String(recovery).startsWith("counterfactual");
                    const risky=ball.vy>0&&ball.y>180||trainingState.stall.blocked||trainingState.stall.ballStillTicks>=16;
                    const probe=counterfactual&&trainingState.probes<96&&trainingState.decisionTick%16===0&&(risky||trainingState.decisionTick%64===0)
                        ? Probe({ball,paddle,stones,reserve,random,level:levelIndex},observation,trainingState.monitor.Snapshot(),policy,proposed,steer) : null;
                    if(probe)trainingState.probes++;
                    if (!counterfactual && recovery && recovery !== "query-only" && model && correction.reasons.length) trainingState.takeover=64;
                    const intervention=counterfactual ? recovery==="counterfactual-apply"&&!!probe?.improved : recovery && model && trainingState.takeover>0;
                    const target=counterfactual ? probe?.action??proposed : correction.action;
                    const action=intervention ? target : proposed;
                    trainingState.held={...action};
                    trainingState.decisions.push({tick:replay.trainingRecording.ticks-1,observation,action:{...action},...(recovery ? {targetAction:target,collectionMode:recovery,reasons:counterfactual ? (probe?.improved?["verified-horizon-improvement"]:[]) : correction.reasons,probe,intervention:!!intervention,proposedAction:proposed} : {})});
                }
                const action={ticks:1,dx:trainingState.held.dx,dy:trainingState.held.dy};
                if (!--trainingState.held.ticks) trainingState.held=null;
                trainingState.decisionTick++;
                trainingState.lastAction=action;
                trainingState.takeover=Math.max(0,trainingState.takeover-1);
                return action;
            }
        };
        random=new AtariRandom(seed);hasGame=false;
        _Show(0);aiAssisted=true;freeMouse=true;paused=false;
    },
    Ready:()=>!!replay?.player,
    Batch(limit) {
        const rows=[];
        for(let i=0;i<limit && intro==='game' && !replay.player?.ended;i++) {
            const tick=replay.player?.tick ?? replay.trainingRecording.ticks;
            const before=TrainingSnapshot();
            trainingState.stall=trainingState.monitor.Observe(before,trainingState.lastAction);
            if(replay.player) replay.player.single=replay.player.paused=true;
            const now=(tick+1)*STEP_MS;
            lastTick=now-STEP_MS;refreshRemainder=0;refreshDivisor=0;paused=false;
            _Tick(now);
            const next=replay.player?.tick ?? replay.trainingRecording.ticks;
            if(next!==tick+1) throw Error('training_tick_mismatch');
            rows.push({tick,before,after:TrainingSnapshot()});
        }
        return {rows,ended:intro!=='game'||!!replay.player?.ended};
    },
    Result:()=>({replay:replay.trainingRecording,decisions:trainingState.decisions,final:TrainingSnapshot()})
};`;

export async function OpenLearningBrowser(_reference = process.env.AIGCF_BOLO_ROOT) {
    assert.ok(_reference && path.isAbsolute(_reference), "bolo_reference_required");
    const docs = process.env.AIGCF_BOLO_DOCS || path.resolve(_reference, "../bolo-1986/docs"), files = new Map(), hashes = {};
    assert.ok(path.isAbsolute(docs), "absolute_bolo_docs_required");
    const { reference } = await import(pathToFileURL(path.join(_reference, "reference.mjs")));
    const { launch } = await import(reference("deps.mjs"));
    const browser = await launch();
    function _File(_name, _file) {
        if (!files.has(_name)) {
            const bytes = readFileSync(_file); files.set(_name, bytes);
            hashes[_name] = _Hash(bytes);
        }
        return files.get(_name);
    }
    const paths = new Map();
    for (const name of ["policy.mjs", "worker.mjs", "observation.mjs", "counterfactual.mjs"]) paths.set("learning/" + name, new URL("../pilots/bolo-learning/" + name, import.meta.url));
    paths.set("learning/reference.mjs", path.join(_reference, "bot.mjs"));
    async function _Page() {
        const page = await browser.newPage({ locale: "en-US" }), errors = [];
        page.on("pageerror", (_error) => errors.push(_error.message));
        await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
        await page.route("**/*", async (_route) => {
            const url = new URL(_route.request().url()), name = url.pathname.slice(1) || "index.html";
            if (url.origin !== "http://bolo-learning.invalid" || _route.request().method() !== "GET"
                || !/^(?:(?:i18x\/game|learning)\/)?[\w.-]+$/.test(name)) return _route.abort();
            const file = paths.get(name) ?? path.join(docs, name);
            let body;
            try { body = _File(name, file); } catch { return _route.fulfill({ status: 404 }); }
            paths.set(name, file);
            if (name === "replay.mjs") {
                const marker = "get player() { return player; },";
                const source = body.toString("utf8");
                assert.equal(source.split(marker).length, 2, "review_replay_anchor");
                body = source.replace(marker, marker + "\nget trainingRecording() { return recording?.data; },");
            }
            if (name === "view.mjs") body = 'import {PhysicsSnapshot,Probe} from "/learning/counterfactual.mjs";\nimport {Clearance,CreateMonitor,Correction} from "/learning/observation.mjs";\nimport {CreatePolicy} from "/learning/policy.mjs";\nimport {steer} from "/learning/reference.mjs";\n' + body.toString("utf8") + HOOK;
            return _route.fulfill({ body, contentType: name.endsWith(".mjs") ? "text/javascript" : name.endsWith(".html") ? "text/html" : "application/octet-stream" });
        });
        await page.goto("http://bolo-learning.invalid/");
        await page.waitForFunction(() => !!window.boloLearning, null, { polling: 100, timeout: 15000 });
        return { page, errors };
    }
    function _Unchanged() {
        for (const [name, file] of paths) if (hashes[name]) assert.equal(_Hash(readFileSync(file)), hashes[name], "learning_source_changed: " + name);
    }
    async function _Rows(_page, _ticks) {
        const rows = [];
        while (rows.length < _ticks) {
            const batch = await _page.evaluate((_limit) => window.boloLearning.Batch(_limit), Math.min(256, _ticks - rows.length));
            rows.push(...batch.rows);
            if (batch.ended) break;
            assert.ok(batch.rows.length, "training_run_stalled");
        }
        return rows;
    }
    return {
        async Run(_seed, _ticks, _model = null, _recovery = false) {
            const { page, errors } = await _Page();
            try {
                await page.evaluate(({ seed, model, recovery }) => window.boloLearning.Start(seed, model, recovery), { seed: _seed, model: _model, recovery: _recovery });
                const rows = await _Rows(page, _ticks);
                const data = await page.evaluate(() => window.boloLearning.Result());
                assert.deepEqual(errors, []); _Unchanged();
                return { ...data, rows, sourceHashes: { ...hashes } };
            } finally { await page.close(); }
        },
        async Verify(_run) {
            const { page, errors } = await _Page();
            try {
                await page.locator('#replay-controls input[type="file"]').setInputFiles({ name: "replay.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(_run.replay)) });
                await page.waitForFunction(() => window.boloLearning.Ready(), null, { polling: 100, timeout: 15000 });
                const rows = await _Rows(page, _run.replay.ticks);
                assert.deepEqual(errors, []); assert.deepEqual(rows, _run.rows, "recorded_observation_replay_mismatch"); _Unchanged();
            } finally { await page.close(); }
        },
        async WorkerProbe(_model, _observations) {
            const { page, errors } = await _Page();
            try {
                const result = await page.evaluate(async ({ model, observations }) => {
                    const worker = new Worker("/learning/worker.mjs", { type: "module" });
                    try {
                        worker.postMessage({ type: "initialize", model });
                        const results = [];
                        for (const [id, observation] of observations.entries()) {
                            const reply = new Promise((resolve, reject) => {
                                const timer = setTimeout(() => reject(new Error("model_worker_timeout")), 5000);
                                worker.onmessage = (event) => { clearTimeout(timer); resolve(event.data); };
                                worker.onerror = () => { clearTimeout(timer); reject(new Error("model_worker_failed")); };
                            });
                            worker.postMessage({ id, generation: 1, observation });
                            results.push(await reply);
                        }
                        return results;
                    } finally { worker.terminate(); }
                }, { model: _model, observations: _observations });
                assert.deepEqual(errors, []); return result;
            } finally { await page.close(); }
        },
        Close: () => browser.close()
    };
}
