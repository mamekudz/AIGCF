import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, cpSync, openSync, closeSync, unlinkSync } from "node:fs";
import { resolve, dirname, isAbsolute } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { CreateGridHost, GridGrant } from "./grid-host.mjs";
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
async function _Run(_executable, _args, _env = {}, _timeoutMs = 1200000) {
    await new Promise((_resolve, _reject) => {
        const child = spawn(_executable, _args, { cwd: ROOT, windowsHide: true, stdio: "inherit", env: { ...process.env, ..._env } });
        const timeout = setTimeout(() => { child.kill(); _reject(new Error("unreal_timeout")); }, _timeoutMs);
        child.once("error", (_error) => { clearTimeout(timeout); _reject(_error); });
        child.once("exit", (_code) => { clearTimeout(timeout); _code === 0 ? _resolve() : _reject(new Error("unreal_exit_" + _code)); });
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
    _Write(resolve(project, "Config/DefaultEngine.ini"), '[/Script/EngineSettings.GameMapsSettings]\nGameDefaultMap=/Game/AIGCF/Grid\nEditorStartupMap=/Game/AIGCF/Grid\n[/Script/Engine.RendererSettings]\nr.DynamicGlobalIlluminationMethod=0\nr.ReflectionMethod=0\nr.DefaultFeature.AutoExposure=False\n');
    return project;
}
export async function BuildUnreal() {
    const engine = _Engine(), project = PrepareUnrealProject();
    await _Run(resolve(engine, "Engine/Binaries/ThirdParty/DotNet/10.0/win-x64/dotnet.exe"), [
        resolve(engine, "Engine/Binaries/DotNET/UnrealBuildTool/UnrealBuildTool.dll"), "AIGCFGridEditor", "Win64", "Development",
        "-Project=" + resolve(project, "AIGCFGrid.uproject"), "-WaitMutex", "-NoHotReloadFromIDE", "-NoUBA",
    ]);
    // CreatePackage must not resolve last run's unloaded assets. Only replace generated sample files.
    for (const name of ["BP_Grid.uasset", "Grid.umap"]) {
        const asset = resolve(project, "Content/AIGCF", name);
        if (existsSync(asset)) unlinkSync(asset);
    }
    const editor = resolve(engine, "Engine/Binaries/Win64/UnrealEditor-Cmd.exe");
    const args = [resolve(project, "AIGCFGrid.uproject"), "-run=AIGCFGridTest", "-unattended", "-nullrhi",
        "-nosound", "-nop4", "-stdout", "-NoAnalytics", "-NoCrashReports", "-NoSplash"];
    await _Run(editor, [...args, "-GenerateGrid", "-abslog=" + resolve(ROOT, ".local/unreal-generate.log")]);
    return { engine, project, editor, args };
}
async function _PlayUnreal() {
    const { engine, project } = await BuildUnreal();
    const host = await CreateGridHost();
    try {
        const grant = GridGrant(host);
        await _Run(resolve(engine, "Engine/Binaries/Win64/UnrealEditor.exe"), [
            resolve(project, "AIGCFGrid.uproject"), "/Game/AIGCF/Grid", "-game", "-windowed", "-ResX=900", "-ResY=800",
            "-NoAnalytics", "-NoCrashReports", "-NoSplash", "-nop4", "-abslog=" + resolve(ROOT, ".local/unreal-play.log"),
        ], { AIGCF_UNREAL_URL: grant.url, AIGCF_UNREAL_TICKET: grant.ticket });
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
        else await TestUnreal();
    } finally { closeSync(lock); unlinkSync(lockPath); }
}
