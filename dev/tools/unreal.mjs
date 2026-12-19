import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { inflateSync } from "node:zlib";
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, cpSync, openSync, closeSync, unlinkSync } from "node:fs";
import { resolve, dirname, isAbsolute } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { CreateGridHost, GridGrant, GridLiveGrant } from "./grid-host.mjs";
import { VerifyUnrealReplay } from "./unreal-replay.mjs";
import { GRID_CONFORMANCE } from "../../examples/grid.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
export const UNREAL_PLUGIN = resolve(ROOT, "unreal/AIGCF");
const COPIES = {
    "Data/grid-navigation.profile.json": "schemas/grid-navigation.profile.json",
    "Data/grid-conformance.json": "schemas/grid-conformance.json",
    "LICENSE": "LICENSE", "RIGHTS.md": "RIGHTS.md", "THIRD_PARTY_NOTICES.md": "THIRD_PARTY_NOTICES.md",
    "AI_POLICY.json": "AI_POLICY.json", "TDM_POLICY.md": "TDM_POLICY.md", "COMMERCIAL.md": "COMMERCIAL.md",
};
function _Write(_file, _text) { mkdirSync(dirname(_file), { recursive: true }); writeFileSync(_file, _text); }
export function BuildUnrealData() {
    for (const [destination, source] of Object.entries(COPIES)) {
        mkdirSync(dirname(resolve(UNREAL_PLUGIN, destination)), { recursive: true });
        copyFileSync(resolve(ROOT, source), resolve(UNREAL_PLUGIN, destination));
    }
}
export function CheckUnrealData() {
    for (const [destination, source] of Object.entries(COPIES)) {
        if (!readFileSync(resolve(ROOT, source)).equals(readFileSync(resolve(UNREAL_PLUGIN, destination)))) throw new Error("unreal_shared_source_differs: " + destination);
    }
    if (JSON.parse(readFileSync(resolve(UNREAL_PLUGIN, "AIGCF.uplugin"))).VersionName !== JSON.parse(readFileSync(resolve(ROOT, "package.json"))).version) throw new Error("unreal_version_differs");
}
async function _Run(_executable, _args, _env = {}, _timeoutMs = 1200000, _options = {}) {
    await new Promise((_resolve, _reject) => {
        const child = spawn(_executable, _args, { cwd: _options.cwd || ROOT, windowsHide: _options.hidden !== false, stdio: "inherit", env: { ...process.env, ..._env } });
        const timeout = _timeoutMs > 0 ? setTimeout(() => { child.kill(); _reject(new Error("unreal_timeout")); }, _timeoutMs) : null;
        child.once("error", (_error) => { if (timeout) clearTimeout(timeout); _reject(_error); });
        child.once("exit", (_code) => { if (timeout) clearTimeout(timeout); _code === 0 ? _resolve() : _reject(new Error("unreal_exit_" + _code)); });
    });
}
function _Engine() {
    const engine = process.env.AIGCF_UNREAL;
    if (!engine || !isAbsolute(engine) || !existsSync(resolve(engine, "Engine/Binaries/Win64/UnrealEditor-Cmd.exe"))) throw new Error("absolute_unreal_engine_root_required");
    const version = JSON.parse(readFileSync(resolve(engine, "Engine/Build/Build.version")));
    if (version.MajorVersion !== 5 || version.MinorVersion !== 8) throw new Error("unreal_5_8_required_for_this_pilot");
    return engine;
}
export function PrepareUnrealProject() {
    const project = resolve(ROOT, ".local/unreal-grid");
    const marker = resolve(project, "aigcf-project.json");
    if (existsSync(project) && (!existsSync(marker) || JSON.parse(readFileSync(marker)).owner !== "aigcf-unreal-test/1")) throw new Error("unreal_project_not_owned");
    _Write(marker, JSON.stringify({ owner: "aigcf-unreal-test/1" }) + "\n");
    CheckUnrealData();
    cpSync(UNREAL_PLUGIN, resolve(project, "Plugins/AIGCF"), { recursive: true });
    _Write(resolve(project, "AIGCFGrid.uproject"), JSON.stringify({ FileVersion: 3, EngineAssociation: "5.8", Modules: [{ Name: "AIGCFGrid", Type: "Runtime", LoadingPhase: "Default" }], Plugins: [{ Name: "AIGCF", Enabled: true }] }, null, 4) + "\n");
    for (const editor of [false, true]) {
        const name = "AIGCFGrid" + (editor ? "Editor" : "");
        _Write(resolve(project, `Source/${name}.Target.cs`), `using UnrealBuildTool;\npublic class ${name}Target : TargetRules { public ${name}Target(TargetInfo Target) : base(Target) { Type = TargetType.${editor ? "Editor" : "Game"}; DefaultBuildSettings = BuildSettingsVersion.Latest; IncludeOrderVersion = EngineIncludeOrderVersion.Latest; ExtraModuleNames.Add("AIGCFGrid"); } }\n`);
    }
    _Write(resolve(project, "Source/AIGCFGrid/AIGCFGrid.Build.cs"), 'using UnrealBuildTool;\npublic class AIGCFGrid : ModuleRules { public AIGCFGrid(ReadOnlyTargetRules Target) : base(Target) { PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs; PublicDependencyModuleNames.AddRange(new[] { "Core", "CoreUObject", "Engine", "AIGCF" }); } }\n');
    _Write(resolve(project, "Source/AIGCFGrid/AIGCFGrid.cpp"), '#include "Modules/ModuleManager.h"\nIMPLEMENT_PRIMARY_GAME_MODULE(FDefaultGameModuleImpl, AIGCFGrid, "AIGCFGrid");\n');
    _Write(resolve(project, "Config/DefaultEngine.ini"), '[/Script/EngineSettings.GameMapsSettings]\nGameDefaultMap=/Game/AIGCF/Grid\nEditorStartupMap=/Game/AIGCF/Grid\nGlobalDefaultGameMode=/Script/AIGCF.AIGCFGridGameMode\n[/Script/Engine.RendererSettings]\nr.DynamicGlobalIlluminationMethod=0\nr.ReflectionMethod=0\nr.DefaultFeature.AutoExposure=False\n');
    return project;
}
export async function BuildUnreal() {
    const engine = _Engine(), project = PrepareUnrealProject();
    await _Run(resolve(engine, "Engine/Binaries/ThirdParty/DotNet/10.0/win-x64/dotnet.exe"), [
        resolve(engine, "Engine/Binaries/DotNET/UnrealBuildTool/UnrealBuildTool.dll"), "AIGCFGridEditor", "Win64", "Development",
        "-Project=" + resolve(project, "AIGCFGrid.uproject"), "-WaitMutex", "-NoHotReloadFromIDE", "-NoUBA",
    ]);
    // CreatePackage must not resolve last run's unloaded assets. Only replace generated sample files.
    for (const name of ["BP_Grid.uasset", "Grid.umap", "M_Cell.uasset"]) {
        const asset = resolve(project, "Content/AIGCF", name);
        if (existsSync(asset)) unlinkSync(asset);
    }
    const editor = resolve(engine, "Engine/Binaries/Win64/UnrealEditor-Cmd.exe");
    const args = [resolve(project, "AIGCFGrid.uproject"), "-run=AIGCFGridTest", "-unattended", "-nullrhi",
        "-nosound", "-nop4", "-stdout", "-NoAnalytics", "-NoCrashReports", "-NoSplash"];
    await _Run(editor, [...args, "-GenerateGrid", "-abslog=" + resolve(ROOT, ".local/unreal-generate.log")]);
    return { engine, project, editor, args };
}
function _GoalColors(_file) {
    const bytes = readFileSync(_file);
    if (bytes.length < 8 || bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") return false;
    let offset = 8, width = 0, height = 0, colorType = 0, compressed = Buffer.alloc(0);
    while (offset + 8 <= bytes.length) {
        const length = bytes.readUInt32BE(offset), type = bytes.subarray(offset + 4, offset + 8).toString("latin1");
        const data = bytes.subarray(offset + 8, offset + 8 + length);
        if (type === "IHDR") { width = data.readUInt32BE(0); height = data.readUInt32BE(4); colorType = data[9]; }
        else if (type === "IDAT") compressed = Buffer.concat([compressed, data]);
        else if (type === "IEND") break;
        offset += 12 + length;
    }
    const channels = colorType === 2 ? 3 : colorType === 6 ? 4 : 0;
    if (!width || !height || !channels) return false;
    const raw = inflateSync(compressed), stride = width * channels, paeth = (_left, _up, _upLeft) => {
        const estimate = _left + _up - _upLeft, leftDistance = Math.abs(estimate - _left), upDistance = Math.abs(estimate - _up), upLeftDistance = Math.abs(estimate - _upLeft);
        return leftDistance <= upDistance && leftDistance <= upLeftDistance ? _left : upDistance <= upLeftDistance ? _up : _upLeft;
    };
    let green = 0, cyan = 0, previous = Buffer.alloc(stride);
    for (let y = 0; y < height; y++) {
        const filter = raw[y * (stride + 1)], row = Buffer.alloc(stride);
        for (let index = 0; index < stride; index++) {
            const value = raw[y * (stride + 1) + 1 + index], left = index >= channels ? row[index - channels] : 0, up = previous[index], upLeft = index >= channels ? previous[index - channels] : 0;
            row[index] = (value + (filter === 1 ? left : filter === 2 ? up : filter === 3 ? Math.floor((left + up) / 2) : filter === 4 ? paeth(left, up, upLeft) : 0)) & 255;
        }
        previous = row;
        for (let x = 0; x < width; x++) {
            const red = row[x * channels], greenChannel = row[x * channels + 1], blue = row[x * channels + 2];
            if (greenChannel > red + 40 && greenChannel > blue + 40) green++;
            if (red < 80 && greenChannel > 120 && blue > 120) cyan++;
        }
    }
    return green >= 200 && cyan >= 200;
}
function _GameArgs(_projectOrExecutable, _log, _packaged) {
    const window = ["-windowed", "-ResX=960", "-ResY=800", "-log", "-NoSplash", "-NoAnalytics", "-NoCrashReports", "-nop4", "-abslog=" + _log];
    return _packaged ? window : [_projectOrExecutable, "/Game/AIGCF/Grid", "-game", ...window];
}
async function _VisibleRun(_executable, _args, _evidence, _cwd, _options = {}) {
    const live = _options.live === true;
    mkdirSync(_evidence, { recursive: true });
    for (const name of ["run-1.json", "run-2.json", "visual.json", "grid.png"]) {
        const file = resolve(_evidence, name);
        if (existsSync(file)) unlinkSync(file);
    }
    const host = await CreateGridHost();
    try {
        const grant = live ? GridLiveGrant(host) : GridGrant(host);
        await _Run(_executable, _args, {
            AIGCF_UNREAL_URL: grant.url, AIGCF_UNREAL_TICKET: grant.ticket, AIGCF_UNREAL_EVIDENCE: _evidence,
            AIGCF_UNREAL_RUNS: "2", AIGCF_UNREAL_AUTOEXIT: "1",
            ...(live ? { AIGCF_UNREAL_MODE: "live" } : {}),
        }, 600000, { cwd: _cwd, hidden: false });
        const report = JSON.parse(readFileSync(resolve(_evidence, "visual.json")));
        const replays = [1, 2].map((_run) => JSON.parse(readFileSync(resolve(_evidence, `run-${_run}.json`))));
        const verified = replays.map(VerifyUnrealReplay);
        if (!report.screenshot || !_GoalColors(resolve(_evidence, "grid.png")) || report.runs !== 2 || report.x !== 4 || report.y !== 4 ||
            report.steps < 8 || report.steps > 40 ||
            verified.some((_result) => _result.result.success !== true || _result.result.steps !== report.steps) ||
            JSON.stringify(replays).includes(grant.ticket)) throw new Error("unreal_visual_acceptance_missing");
        if (!live) {
            if (report.steps !== 8 || !isDeepStrictEqual(replays[0], replays[1]) ||
                !isDeepStrictEqual(replays[0].actions, GRID_CONFORMANCE.actions) ||
                verified.some((_result) => !isDeepStrictEqual(_result.result, GRID_CONFORMANCE.result))) throw new Error("unreal_visual_acceptance_missing");
        } else if (replays.some((_replay) => _replay.mode !== "live" || _replay.timeAuthority !== "engine")) {
            throw new Error("unreal_live_mode_missing");
        }
        return { report, verified };
    } finally { await host.Close(); }
}
async function _PlayUnreal() {
    const { engine, project } = await BuildUnreal();
    const host = await CreateGridHost();
    try {
        const grant = GridGrant(host);
        await _Run(resolve(engine, "Engine/Binaries/Win64/UnrealEditor.exe"), _GameArgs(resolve(project, "AIGCFGrid.uproject"), resolve(ROOT, ".local/unreal-play.log"), false),
            { AIGCF_UNREAL_URL: grant.url, AIGCF_UNREAL_TICKET: grant.ticket }, 0, { hidden: false });
    } finally { await host.Close(); }
}
export async function TestUnrealVisual() {
    const { engine, project } = await BuildUnreal();
    const evidence = resolve(ROOT, ".local/unreal-evidence/editor");
    await _VisibleRun(resolve(engine, "Engine/Binaries/Win64/UnrealEditor.exe"),
        _GameArgs(resolve(project, "AIGCFGrid.uproject"), resolve(ROOT, ".local/unreal-visual.log"), false), evidence, ROOT);
    console.log("Unreal editor game: two visible Python runs, rendered screenshot and independent replays passed.");
}
export async function BuildUnrealPlayer() {
    const { engine, project } = await BuildUnreal();
    const directory = resolve(ROOT, ".local/unreal-player");
    const marker = resolve(directory, "aigcf-build.json");
    if (existsSync(directory) && (!existsSync(marker) || JSON.parse(readFileSync(marker)).owner !== "aigcf-unreal-player/1")) throw new Error("unreal_player_directory_not_owned");
    mkdirSync(directory, { recursive: true });
    _Write(marker, JSON.stringify({ owner: "aigcf-unreal-player/1" }) + "\n");
    await _Run(process.env.ComSpec || "cmd.exe", ["/d", "/c", resolve(engine, "Engine/Build/BatchFiles/RunUAT.bat"), "BuildCookRun",
        "-project=" + resolve(project, "AIGCFGrid.uproject"), "-noP4", "-platform=Win64", "-clientconfig=Development", "-target=AIGCFGrid",
        "-cook", "-build", "-stage", "-pak", "-archive", "-archivedirectory=" + directory, "-map=/Game/AIGCF/Grid", "-unattended", "-utf8output"], {}, 2400000);
    const executable = resolve(directory, "Windows/AIGCFGrid.exe");
    if (!existsSync(executable)) throw new Error("unreal_player_missing");
    console.log("Unreal Windows game: " + executable);
    return executable;
}
export async function TestUnrealPlayer() {
    const executable = await BuildUnrealPlayer();
    await _VisibleRun(executable, _GameArgs("", resolve(ROOT, ".local/unreal-player.log"), true), resolve(ROOT, ".local/unreal-evidence/player"), dirname(executable));
    console.log("Unreal packaged game: two visible Python runs, rendered screenshot and independent replays passed.");
}
export async function TestUnrealLive() {
    const { engine, project } = await BuildUnreal();
    await _VisibleRun(resolve(engine, "Engine/Binaries/Win64/UnrealEditor.exe"),
        _GameArgs(resolve(project, "AIGCFGrid.uproject"), resolve(ROOT, ".local/unreal-live.log"), false),
        resolve(ROOT, ".local/unreal-evidence/live"), ROOT, { live: true });
    console.log("Unreal live editor game: engine-clock runs reached the goal with verified journals.");
}
export async function TestUnrealPie() {
    const { engine, project } = await BuildUnreal();
    const evidence = resolve(ROOT, ".local/unreal-evidence/pie");
    mkdirSync(evidence, { recursive: true });
    for (const name of ["pie.json", "pie-0/run-1.json", "pie-1/run-1.json"]) {
        const file = resolve(evidence, name);
        if (existsSync(file)) unlinkSync(file);
    }
    const host = await CreateGridHost();
    try {
        const first = GridGrant(host), second = GridGrant(host);
        await _Run(resolve(engine, "Engine/Binaries/Win64/UnrealEditor.exe"), [
            resolve(project, "AIGCFGrid.uproject"),
            "-ExecCmds=AIGCFPieAccept",
            "-log", "-NoSplash", "-NoAnalytics", "-NoCrashReports", "-nop4",
            "-abslog=" + resolve(ROOT, ".local/unreal-pie.log"),
        ], {
            AIGCF_UNREAL_URL: first.url,
            AIGCF_UNREAL_TICKET_0: first.ticket,
            AIGCF_UNREAL_TICKET_1: second.ticket,
            AIGCF_UNREAL_EVIDENCE: evidence,
            AIGCF_UNREAL_PIE_ACCEPT: "1",
        }, 600000, { hidden: false });
        const report = JSON.parse(readFileSync(resolve(evidence, "pie.json")));
        const replays = [0, 1].map((_index) => JSON.parse(readFileSync(resolve(evidence, `pie-${_index}/run-1.json`))));
        const verified = replays.map(VerifyUnrealReplay);
        if (!report.passed || report.pieWindows !== 2 || report.runs !== 2 || !report.isolated ||
            !isDeepStrictEqual(replays[0].actions, GRID_CONFORMANCE.actions) ||
            !isDeepStrictEqual(replays[1].actions, GRID_CONFORMANCE.actions) ||
            verified.some((_result) => !isDeepStrictEqual(_result.result, GRID_CONFORMANCE.result))) {
            throw new Error("unreal_pie_acceptance_missing");
        }
        console.log("Unreal PIE: two windows, isolated Python runs and independent replays passed.");
    } finally { await host.Close(); }
}
export async function TestUnreal() {
    const { project, editor, args } = await BuildUnreal();
    const output = resolve(project, "Saved/AIGCF");
    for (const name of ["engine-tests.json", "run-1.json", "run-2.json", "verification.json"]) _Write(resolve(output, name), "");
    const host = await CreateGridHost();
    let negative;
    try {
        const { UnityNegativePeer } = await import("../tests/fixtures/unity-peer.mjs");
        negative = await UnityNegativePeer();
        const grant = GridGrant(host);
        await _Run(editor, [...args, "-abslog=" + resolve(ROOT, ".local/unreal-engine.log")],
        { AIGCF_UNREAL_URL: grant.url, AIGCF_UNREAL_TICKET: grant.ticket, AIGCF_UNREAL_NEGATIVE_URL: negative.url }, 300000);
        const report = JSON.parse(readFileSync(resolve(output, "engine-tests.json")));
        if (!report.passed || report.runs !== 2 || !report.blueprint || !report.mapReload || !report.worldChange || !report.lateReply ||
            report.negativePeers !== 10) throw new Error("unreal_engine_acceptance_missing");
        const replays = [1, 2].map((_run) => JSON.parse(readFileSync(resolve(output, `run-${_run}.json`))));
        const verified = replays.map(VerifyUnrealReplay);
        if (!isDeepStrictEqual(replays[0], replays[1]) || !isDeepStrictEqual(replays[0].actions, GRID_CONFORMANCE.actions) ||
            verified.some((_result) => !isDeepStrictEqual(_result.result, GRID_CONFORMANCE.result))) throw new Error("unreal_rerun_mismatch");
        const hash = (_file) => createHash("sha256").update(readFileSync(_file)).digest("hex");
        _Write(resolve(output, "verification.json"), JSON.stringify({ ...report, verified,
            botSha256: hash(resolve(ROOT, "dev/pilots/grid/bot.py")),
            replaySha256: [1, 2].map((_run) => hash(resolve(output, `run-${_run}.json`))),
        }, null, 4) + "\n");
        console.log("Unreal: compiled Blueprint, shared vectors, Python twice, reset, negative peers and independent replays passed.");
    } finally { await Promise.all([negative?.Close(), host.Close()]); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    mkdirSync(resolve(ROOT, ".local"), { recursive: true });
    const lockPath = resolve(ROOT, ".local/unreal.lock");
    const lock = openSync(lockPath, "wx");
    try {
        writeFileSync(lock, JSON.stringify({ pid: process.pid }));
        if (process.argv[2] === "build") await BuildUnreal();
        else if (process.argv[2] === "play") await _PlayUnreal();
        else if (process.argv[2] === "build-player") await BuildUnrealPlayer();
        else if (process.argv[2] === "visual") await TestUnrealVisual();
        else if (process.argv[2] === "player") await TestUnrealPlayer();
        else if (process.argv[2] === "live") await TestUnrealLive();
        else if (process.argv[2] === "pie") await TestUnrealPie();
        else await TestUnreal();
    } finally { closeSync(lock); unlinkSync(lockPath); }
}
