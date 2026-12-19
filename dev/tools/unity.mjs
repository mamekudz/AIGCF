import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, copyFileSync, unlinkSync } from "node:fs";
import { resolve, dirname, isAbsolute, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { GRID_CONFORMANCE } from "../../examples/grid.mjs";
import { CreateGridHost as CreateUnityHost, GridGrant as UnityGrant, GridLiveGrant as UnityLiveGrant } from "./grid-host.mjs";
import { VerifyUnityReplay } from "./unity-replay.mjs";
export { CreateUnityHost, UnityGrant, UnityLiveGrant };

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
export const UNITY_PACKAGE = resolve(ROOT, "unity/com.aigcf.integration");
const COPIES = {
    "Runtime/Data/grid-navigation.profile.json": "schemas/grid-navigation.profile.json",
    "Runtime/Data/grid-conformance.json": "schemas/grid-conformance.json",
    "LICENSE.md": "LICENSE", "LICENSE": "LICENSE", "RIGHTS.md": "RIGHTS.md", "THIRD_PARTY_NOTICES.md": "THIRD_PARTY_NOTICES.md",
    "AI_POLICY.json": "AI_POLICY.json", "TDM_POLICY.md": "TDM_POLICY.md", "COMMERCIAL.md": "COMMERCIAL.md",
};
export function BuildUnityData() {
    for (const [destination, source] of Object.entries(COPIES)) {
        mkdirSync(dirname(resolve(UNITY_PACKAGE, destination)), { recursive: true });
        copyFileSync(resolve(ROOT, source), resolve(UNITY_PACKAGE, destination));
    }
}
export function CheckUnityData() {
    for (const [destination, source] of Object.entries(COPIES)) {
        if (!readFileSync(resolve(ROOT, source)).equals(readFileSync(resolve(UNITY_PACKAGE, destination)))) throw new Error("unity_shared_source_differs: " + destination);
    }
    const version = JSON.parse(readFileSync(resolve(ROOT, "package.json"))).version;
    if (JSON.parse(readFileSync(resolve(UNITY_PACKAGE, "package.json"))).version !== version) throw new Error("unity_version_differs");
}
export function CreateUnityMetas(_directory = UNITY_PACKAGE) {
    for (const entry of readdirSync(_directory, { withFileTypes: true })) {
        if (entry.name.endsWith(".meta") || entry.name.endsWith("~")) continue;
        const file = resolve(_directory, entry.name);
        if (entry.isDirectory()) CreateUnityMetas(file);
        if (existsSync(file + ".meta")) continue;
        const guid = createHash("sha256").update(relative(UNITY_PACKAGE, file).replaceAll("\\", "/")).digest("hex").slice(0, 32);
        writeFileSync(file + ".meta", `fileFormatVersion: 2\nguid: ${guid}\n${entry.isDirectory() ? "folderAsset: yes\n" : ""}`);
    }
}
async function _Editor(_args, _env = {}, _timeoutMs = 300000) {
    const executable = process.env.AIGCF_UNITY;
    if (!executable || !isAbsolute(executable) || !existsSync(executable)) throw new Error("absolute_unity_editor_required");
    await new Promise((_resolve, _reject) => {
        const child = spawn(executable, _args, { windowsHide: true, stdio: "ignore", env: { ...process.env, ..._env } });
        const timeout = setTimeout(() => { child.kill(); _reject(new Error("unity_editor_timeout")); }, _timeoutMs);
        child.once("error", (_error) => { clearTimeout(timeout); _reject(_error); });
        child.once("exit", (_code) => { clearTimeout(timeout); _code === 0 ? _resolve() : _reject(new Error("unity_editor_exit_" + _code)); });
    });
}
export async function PrepareUnityProject(_target = "Win64") {
    const project = resolve(ROOT, ".local/unity-grid");
    const marker = resolve(project, "aigcf-test-project.json");
    if (existsSync(project) && (!existsSync(marker) || JSON.parse(readFileSync(marker)).owner !== "aigcf-unity-test/1")) throw new Error("unity_test_project_not_owned");
    if (!existsSync(resolve(project, "ProjectSettings/ProjectVersion.txt"))) {
        await _Editor(["-batchmode", "-nographics", "-quit", "-createProject", project, "-buildTarget", _target, "-logFile", resolve(ROOT, ".local/unity-create.log")]);
        writeFileSync(marker, JSON.stringify({ owner: "aigcf-unity-test/1" }) + "\n");
    }
    mkdirSync(resolve(project, "Packages"), { recursive: true });
    writeFileSync(resolve(project, "Packages/manifest.json"), JSON.stringify({ dependencies: {
        "com.aigcf.integration": "file:" + UNITY_PACKAGE.replaceAll("\\", "/"),
        "com.unity.test-framework": "1.1.33", "com.unity.modules.imgui": "1.0.0"
    }, testables: ["com.aigcf.integration"] }, null, 4) + "\n");
    await _Editor(["-batchmode", "-nographics", "-quit", "-projectPath", project, "-buildTarget", _target, "-executeMethod", "Aigcf.Editor.GridSceneTools.CreateScene", "-logFile", resolve(ROOT, ".local/unity-import.log")]);
    // Test the distributable sample, not only the editor-generated equivalent.
    copyFileSync(resolve(UNITY_PACKAGE, "Samples~/Grid/Grid.unity"), resolve(project, "Assets/AIGCF/Grid.unity"));
    copyFileSync(resolve(UNITY_PACKAGE, "Samples~/Grid/Grid.unity.meta"), resolve(project, "Assets/AIGCF/Grid.unity.meta"));
    return project;
}
export async function BuildWindowsPlayer(_options = {}) {
    const il2cpp = _options.il2cpp === true;
    const project = await PrepareUnityProject();
    const directory = resolve(ROOT, il2cpp ? ".local/unity-player-il2cpp" : ".local/unity-player");
    const owner = il2cpp ? "aigcf-unity-player-il2cpp/1" : "aigcf-unity-player/1";
    const marker = resolve(directory, "aigcf-build.json");
    if (existsSync(directory) && (!existsSync(marker) || JSON.parse(readFileSync(marker)).owner !== owner)) throw new Error("unity_player_directory_not_owned");
    mkdirSync(directory, { recursive: true });
    writeFileSync(marker, JSON.stringify({ owner }) + "\n");
    const executable = resolve(directory, "AIGCF-Grid.exe");
    await _Editor(["-batchmode", "-nographics", "-quit", "-projectPath", project, "-buildTarget", "Win64",
        "-executeMethod", "Aigcf.Editor.GridSceneTools.BuildWindowsPlayer",
        "-logFile", resolve(ROOT, il2cpp ? ".local/unity-player-il2cpp-build.log" : ".local/unity-player-build.log")],
    { AIGCF_UNITY_PLAYER: executable, AIGCF_UNITY_SCRIPTING: il2cpp ? "il2cpp" : "mono" }, il2cpp ? 1200000 : 300000);
    if (!existsSync(executable)) throw new Error("player_output_missing");
    if (il2cpp) {
        if (!existsSync(resolve(directory, "GameAssembly.dll"))) throw new Error("il2cpp_gameassembly_missing");
        if (existsSync(resolve(directory, "MonoBleedingEdge"))) throw new Error("il2cpp_build_still_contains_mono");
    }
    console.log((il2cpp ? "Windows IL2CPP player: " : "Windows player: ") + executable);
    return executable;
}
async function _RunPlayer(_executable, _env, _timeoutMs = 180000) {
    await new Promise((_resolve, _reject) => {
        const child = spawn(_executable, [], { windowsHide: false, stdio: "ignore", env: { ...process.env, ..._env }, cwd: dirname(_executable) });
        const timeout = setTimeout(() => { child.kill(); _reject(new Error("unity_player_timeout")); }, _timeoutMs);
        child.once("error", (_error) => { clearTimeout(timeout); _reject(_error); });
        child.once("exit", (_code) => { clearTimeout(timeout); _code === 0 || _code === null ? _resolve() : _reject(new Error("unity_player_exit_" + _code)); });
    });
}
async function _AcceptPlayer(_executable, _evidence, _grantFactory, _env, _expect) {
    mkdirSync(_evidence, { recursive: true });
    for (const name of ["run-1.json", "run-2.json", "acceptance.json", "failure.json"]) {
        const file = resolve(_evidence, name);
        if (existsSync(file)) unlinkSync(file);
    }
    const host = await CreateUnityHost();
    try {
        const grant = _grantFactory(host);
        await _RunPlayer(_executable, {
            AIGCF_UNITY_URL: grant.url, AIGCF_UNITY_TICKET: grant.ticket, AIGCF_UNITY_EVIDENCE: _evidence,
            AIGCF_UNITY_RUNS: "2", AIGCF_UNITY_AUTOEXIT: "1", ..._env,
        }, 300000);
        if (existsSync(resolve(_evidence, "failure.json"))) throw new Error("unity_player_acceptance_failed: " + readFileSync(resolve(_evidence, "failure.json"), "utf8"));
        const report = JSON.parse(readFileSync(resolve(_evidence, "acceptance.json"), "utf8"));
        const replays = [1, 2].map((_run) => JSON.parse(readFileSync(resolve(_evidence, `run-${_run}.json`), "utf8")));
        const verified = replays.map(VerifyUnityReplay);
        if (report.runs !== 2 || report.platform !== "WindowsPlayer" || report.success !== true ||
            report.x !== 4 || report.y !== 4 || report.steps < 8 || report.steps > 40 ||
            verified.some((_result) => _result.result.success !== true || _result.result.steps !== report.steps) ||
            JSON.stringify(replays).includes(grant.ticket)) throw new Error("unity_player_acceptance_missing");
        for (const [key, value] of Object.entries(_expect)) {
            if (report[key] !== value) throw new Error("unity_player_acceptance_missing:" + key);
        }
        if (_expect.mode !== "live") {
            if (!isDeepStrictEqual(replays[0].actions, GRID_CONFORMANCE.actions) ||
                !isDeepStrictEqual(replays[1].actions, GRID_CONFORMANCE.actions)) throw new Error("unity_player_actions_mismatch");
        }
        writeFileSync(resolve(_evidence, "verification.json"), JSON.stringify({
            ..._expect, records: verified, mode: report.mode, steps: report.steps,
        }, null, 4) + "\n");
        return { report, verified };
    } finally { await host.Close(); }
}
export async function TestWindowsIl2CppPlayer() {
    const executable = await BuildWindowsPlayer({ il2cpp: true });
    const result = await _AcceptPlayer(executable, resolve(ROOT, ".local/unity-evidence/il2cpp-player"),
        UnityGrant, { AIGCF_UNITY_MODE: "steps" }, { scriptingBackend: "IL2CPP", mode: "steps" });
    console.log("Windows IL2CPP player: two Python runs and independent replays passed.");
    return result;
}
export async function TestUnityLive() {
    const executable = await BuildWindowsPlayer();
    const result = await _AcceptPlayer(executable, resolve(ROOT, ".local/unity-evidence/live-player"),
        UnityLiveGrant, { AIGCF_UNITY_MODE: "live" }, { mode: "live", timeAuthority: "engine", scriptingBackend: "Mono" });
    console.log("Unity live player: engine-clock runs reached the goal with verified journals.");
    return result;
}
export function UnityWebFingerprint() {
    const hash = createHash("sha256");
    function Visit(_directory) {
        for (const entry of readdirSync(_directory, { withFileTypes: true }).sort((_a, _b) => _a.name.localeCompare(_b.name))) {
            const file = resolve(_directory, entry.name);
            if (entry.isDirectory()) Visit(file);
            else if (/\.(cs|jslib|json|unity|asmdef|meta)$/.test(entry.name)) {
                hash.update(relative(UNITY_PACKAGE, file).replaceAll("\\", "/") + "\n"); hash.update(readFileSync(file));
            }
        }
    }
    Visit(UNITY_PACKAGE);
    hash.update(readFileSync(new URL("./unity.mjs", import.meta.url)));
    return hash.digest("hex");
}
export async function BuildWebPlayer() {
    const project = await PrepareUnityProject("WebGL");
    const directory = resolve(ROOT, ".local/unity-web");
    const marker = resolve(directory, "aigcf-build.json");
    if (existsSync(directory) && (!existsSync(marker) || JSON.parse(readFileSync(marker)).owner !== "aigcf-unity-web/1")) throw new Error("unity_web_directory_not_owned");
    mkdirSync(directory, { recursive: true });
    writeFileSync(marker, JSON.stringify({ owner: "aigcf-unity-web/1" }) + "\n");
    await _Editor(["-batchmode", "-nographics", "-quit", "-projectPath", project, "-buildTarget", "WebGL",
        "-executeMethod", "Aigcf.Editor.GridSceneTools.BuildWebPlayer", "-logFile", resolve(ROOT, ".local/unity-web-build.log")],
    { AIGCF_UNITY_WEB: directory }, 1200000);
    if (!existsSync(resolve(directory, "index.html"))) throw new Error("web_output_missing");
    writeFileSync(marker, JSON.stringify({ owner: "aigcf-unity-web/1", sourceHash: UnityWebFingerprint() }) + "\n");
    console.log("Unity WebGL build: " + directory);
    return directory;
}
export async function TestUnity() {
    const project = await PrepareUnityProject();
    for (const platform of ["EditMode", "PlayMode"]) {
        const host = await CreateUnityHost();
        const { UnityNegativePeer } = await import("../tests/fixtures/unity-peer.mjs");
        const negative = await UnityNegativePeer();
        try {
            const grant = UnityGrant(host);
            const results = resolve(ROOT, `.local/unity-${platform}.xml`);
            // Replace old evidence so a failed run cannot pass using a previous report.
            writeFileSync(results, "");
            await _Editor(["-batchmode", "-nographics", "-projectPath", project, "-runTests", "-testPlatform", platform,
                "-testResults", results, "-logFile", resolve(ROOT, `.local/unity-${platform}.log`)],
            { AIGCF_UNITY_URL: grant.url, AIGCF_UNITY_TICKET: grant.ticket, AIGCF_UNITY_NEGATIVE_URL: negative.url });
            const xml = readFileSync(results, "utf8");
            if (!/<test-run\b[^>]*result="Passed"/.test(xml) || !/<test-run\b[^>]*skipped="0"/.test(xml)) throw new Error("unity_tests_failed_or_skipped: " + results);
            console.log(platform + ": " + xml.match(/<test-run\b[^>]+>/)?.[0]);
        } finally { await negative.Close(); await host.Close(); }
    }
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    if (process.argv[2] === "host") {
        const host = await CreateUnityHost();
        const Grant = () => { const grant = UnityGrant(host); console.log(`URL: ${grant.url}\nOne-time ticket (60 seconds): ${grant.ticket}`); };
        console.log("Enter requests a fresh ticket. Ctrl+C revokes all connections."); Grant();
        process.stdin.resume(); process.stdin.on("data", Grant);
        process.once("SIGINT", async () => { await host.Close(); process.stdin.pause(); });
    } else if (process.argv[2] === "build-player") await BuildWindowsPlayer();
    else if (process.argv[2] === "build-player-il2cpp") await BuildWindowsPlayer({ il2cpp: true });
    else if (process.argv[2] === "player-il2cpp") await TestWindowsIl2CppPlayer();
    else if (process.argv[2] === "live") await TestUnityLive();
    else if (process.argv[2] === "build-web") await BuildWebPlayer();
    else await TestUnity();
}
