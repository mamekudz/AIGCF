import { CreateGame } from "/reference/game.mjs";
import { agent as REFERENCE_AGENT } from "/reference/bot.mjs";
import { BrowserAgent } from "/src/browser-agent.mjs";
import { Gate } from "/src/gate.mjs";
import { contract } from "/src/contract.mjs";
import { Observe, ValidateAction, ACTION_SCHEMA } from "./profile.mjs";
import { NativeWorker } from "/pilot/page-worker.mjs";
import { Trans } from "./i18x.mjs";

const TEXT = await (await fetch("/pilot/text.json?locale=" + encodeURIComponent(navigator.language))).json();
const PROVENANCE = await (await fetch("/pilot/provenance.json")).json();
const _Text = (_key, _values = {}) => Trans(TEXT.dictionary[TEXT.phrases[_key]] || TEXT.phrases[_key], _values, { lid: TEXT.lid, formats: {} });
const _Element = (_id) => document.getElementById(_id);
for (const element of document.querySelectorAll("[data-text]")) element.textContent = _Text(element.dataset.text);
document.documentElement.lang = TEXT.lid;
const CANVAS = document.querySelector("canvas");
CANVAS.setAttribute("aria-label", _Text("board"));
const CONTEXT = CANVAS.getContext("2d");
const FRAME = CONTEXT.createImageData(640, 400);
const STEP_SCHEMA = { ...ACTION_SCHEMA, properties: { ...ACTION_SCHEMA.properties, ticks: { const: 1 } } };
const GATE = new Gate(contract({ title: "Bolo pilot", prefix: "bolo", step: "Advance one pilot tick.", inputs: { type: "array", items: STEP_SCHEMA, minItems: 1, maxItems: 1 } }).registry);
let nativeState = "disconnected";
const BOT = new BrowserAgent({ lateAction: "remaining", worker: () => _Element("transport").value === "native" ? new NativeWorker({ onState: (_state) => { nativeState = _state; _Element("connection").textContent = _Text("native_" + _state); } }) : new Worker("/pilot/worker.mjs", { type: "module" }), validate: ValidateAction });
let game, profile, active = false, previous = performance.now(), accumulated = 0, clockGaps = 0;
let manualX = 0, manualY = 0, lastAction = null, journal = [], session = 0;
const KEYS = new Set();

function _Release(_pause = false) {
    GATE.stop();
    if (_pause) BOT.Pause(); else BOT.Stop();
    manualX = manualY = 0; KEYS.clear(); lastAction = null;
    _Render();
}
function _Reset() {
    const level = Number(_Element("level").value), seed = Number(_Element("seed").value);
    if (!Number.isInteger(level) || level < 1 || level > 51 || !Number.isInteger(seed) || seed < 0 || seed > 4294967295) {
        _Element("error").textContent = _Text("invalid"); return;
    }
    _Release();
    profile = { level, seed }; game = CreateGame(profile); session++;
    active = false; accumulated = 0; previous = performance.now(); journal = []; clockGaps = 0;
    for (const key of Object.keys(BOT.metrics)) BOT.metrics[key] = 0;
    BOT.error = null; _Element("error").textContent = ""; _Render();
}
function _Request() {
    if (BOT.state !== "running") return;
    if (_Element("transport").value === "native" && nativeState !== "ready") return;
    GATE.authorize("observe", { id: String(session) }, "research", GATE.epoch);
    BOT.Request(Observe(game));
}
function _Start() {
    if (!_Element("allow").checked || game.state().status !== "running") return;
    _Release();
    for (const group of ["observe", "simulation", "research"]) GATE.change(group, true);
    BOT.Start(); active = true; previous = performance.now(); accumulated = 0;
    _Request(); _Render();
}
function _Render() {
    if (!game) return;
    const bits = game.screen();
    for (let i = 0; i < bits.length; i++) {
        const value = bits[i] ? 255 : 0;
        FRAME.data[i * 4] = FRAME.data[i * 4 + 1] = FRAME.data[i * 4 + 2] = value;
        FRAME.data[i * 4 + 3] = 255;
    }
    CONTEXT.putImageData(FRAME, 0, 0);
    const state = game.state(), running = BOT.state === "running";
    _Element("start").disabled = !_Element("allow").checked || running || state.status !== "running";
    _Element("pause").disabled = !running; _Element("stop").disabled = BOT.state === "stopped";
    _Element("status").textContent = _Text(state.status === "running" ? BOT.state : "finished");
    _Element("metrics").textContent = _Text("metrics", { tick: state.tick, hz: state.rate.toFixed(2), requests: BOT.metrics.requests, applied: BOT.metrics.appliedTicks, missed: BOT.metrics.missedDeadlines, latency: BOT.metrics.maxLatencyMs.toFixed(1) });
    if (BOT.error) _Element("error").textContent = _Text("failure", { code: BOT.error });
}
function _Tick(_time) {
    try {
        const elapsed = _time - previous; previous = _time;
        if (active && !document.hidden && game.state().status === "running") {
            const stepMs = 1000 / game.state().rate;
            if (elapsed > stepMs * 8) clockGaps++;
            accumulated += Math.min(elapsed, stepMs * 8);
            while (accumulated >= stepMs && game.state().status === "running") {
                const observation = Observe(game);
                let action = BOT.Take(observation.tick), source = "bot";
                if (action) GATE.authorize("step", { id: String(session), inputs: [action], atTick: observation.tick }, "research", GATE.epoch);
                else {
                    source = BOT.state === "running" ? "neutral" : "human";
                    action = { ticks: 1, dx: 0, dy: 0 };
                    if (source === "human") {
                        action.dx = Math.max(-16, Math.min(16, Math.round(manualX + (KEYS.has("ArrowRight") ? 8 : 0) - (KEYS.has("ArrowLeft") ? 8 : 0))));
                        action.dy = Math.max(-16, Math.min(16, Math.round(manualY + (KEYS.has("ArrowDown") ? 8 : 0) - (KEYS.has("ArrowUp") ? 8 : 0))));
                    }
                }
                manualX = manualY = 0;
                game.advance(action); lastAction = { ...action, source };
                journal.push({ observation, action, source }); if (journal.length > 2000) journal.shift();
                accumulated -= stepMs; _Request();
            }
            if (game.state().status !== "running") _Release();
        }
        if (BOT.state !== "running" && GATE.has("research")) GATE.stop();
        _Render();
    } catch (_error) { BOT.error = _error.message; _Release(); active = false; }
    requestAnimationFrame(_Tick);
}
_Element("transport").onchange = () => _Release();
_Element("start").onclick = _Start;
_Element("pause").onclick = () => _Release(true);
_Element("stop").onclick = () => _Release();
_Element("new").onclick = _Reset;
_Element("allow").onchange = () => { if (!_Element("allow").checked) _Release(); _Render(); };
CANVAS.onpointerdown = () => { _Release(); active = true; CANVAS.focus(); };
CANVAS.onpointermove = (_event) => {
    if (BOT.state !== "running" && document.activeElement === CANVAS) {
        manualX += _event.movementX * 640 / CANVAS.clientWidth;
        manualY += _event.movementY * 400 / CANVAS.clientHeight;
    }
};
CANVAS.onkeydown = (_event) => {
    if (_event.key.startsWith("Arrow")) {
        _event.preventDefault(); if (BOT.state === "running") _Release();
        active = true; KEYS.add(_event.key);
    }
};
window.addEventListener("keyup", (_event) => KEYS.delete(_event.key));
window.addEventListener("keydown", (_event) => { if (_event.key === "Escape") _Release(); });
window.addEventListener("blur", () => { if (BOT.state === "running") _Release(true); KEYS.clear(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && BOT.state === "running") _Release(true); previous = performance.now(); accumulated = 0; });
window.addEventListener("pagehide", () => _Release());
export function Snapshot() {
    return structuredClone({ session, profile, control: BOT.state, state: game.state(), observation: Observe(game), lastAction, metrics: { ...BOT.metrics, clockGaps }, error: BOT.error, journal });
}
_Element("download").onclick = () => {
    const log = { format: "aigcf-bolo-pilot-log/1", officialReplay: false, trainingPermission: false, agent: REFERENCE_AGENT, provenance: PROVENANCE, ...Snapshot() };
    const url = URL.createObjectURL(new Blob([JSON.stringify(log, null, 2)], { type: "application/json" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "bolo-pilot.json"; anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};
_Reset(); requestAnimationFrame(_Tick);
