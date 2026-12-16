import { copyFileSync, mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { ROOT, Files, Version, Run, ReadJson } from "./core.mjs";
import { CheckExtensionVersion } from "./extension-version.mjs";

const HASH = (_bytes) => createHash("sha256").update(_bytes).digest("hex");
export const EXTENSION_FILES = [
    "manifest.json", "RELEASES.json", "background.mjs", "native-errors.mjs", "content.js", "pages.mjs", "popup.html", "popup.css", "popup.mjs", "help.html",
    "_locales/en/messages.json", "_locales/de/messages.json", "icons/16.png", "icons/32.png", "icons/48.png", "icons/128.png"
];
const PAYLOAD_FILES = [
    "dev/pilots/bolo-native/model.json", "dev/pilots/bolo-native/model-provenance.json", "dev/pilots/bolo-native/model-profile.mjs",
    "dev/pilots/bolo-learning/policy.mjs", "dev/pilots/bolo-learning/observation.mjs",
    "src/gate.mjs", "src/validation.mjs", "dev/pilots/bolo/profile.mjs",
    "dev/pilots/bolo-native/host.mjs", "dev/pilots/bolo-native/rules.mjs", "dev/pilots/bolo-native/provenance.json",
    "LICENSE", "RIGHTS.md", "THIRD_PARTY_NOTICES.md", "AI_POLICY.json", "TDM_POLICY.md"
];

export function CreateNativeArchive(_folder, _archive) {
    // Explicit root entries avoid the ./ prefix rejected by the store importer.
    Run("tar", ["-a", "-cf", _archive, "-C", _folder, ...readdirSync(_folder).sort()]);
    const entries = Run("tar", ["-tf", _archive]).trim().split(/\r?\n/);
    if (entries.some((_entry) => _entry.startsWith("./") || _entry.includes("\\"))) throw new Error("invalid_archive_paths");
    if (existsSync(path.join(_folder, "manifest.json")) && !entries.includes("manifest.json")) throw new Error("missing_root_manifest");
}

export function PrepareNativeBeta() {
    if (process.platform !== "win32" || process.arch !== "x64") throw new Error('Prepare this beta on Windows x64.<context="build message"/>'.i18xTrans());
    const model = ReadJson("dev/pilots/bolo-native/model-provenance.json");
    if (HASH(readFileSync(path.join(ROOT, "dev/pilots/bolo-native/model.json"))) !== model.sha256) throw new Error("model_digest_mismatch");
    const runtime = ReadJson("dev/native-runtime.json");
    const executable = process.env.AIGCF_NATIVE_NODE || process.execPath;
    if (HASH(readFileSync(executable)) !== runtime.sha256) throw new Error('The native runtime differs from its pinned official checksum.<context="build message"/>'.i18xTrans());
    if (HASH(readFileSync(path.join(ROOT, runtime.license))) !== runtime.licenseSha256) throw new Error("node_license_mismatch");
    const version = Version();
    const extensionVersion = CheckExtensionVersion();
    const root = path.join(ROOT, "dist", "native-beta", version);
    if (existsSync(root)) throw new Error('The beta output already exists. Archive it or run the explicit clean task before rebuilding.<context="build message"/>'.i18xTrans());
    const extension = path.join(root, "extension"), service = path.join(root, "service");
    const _Copy = (_source, _target) => { mkdirSync(path.dirname(_target), { recursive: true }); copyFileSync(_source, _target); };
    for (const file of EXTENSION_FILES) _Copy(path.join(ROOT, "dev/pilots/bolo-native", file), path.join(extension, file));
    const manifest = JSON.parse(readFileSync(path.join(extension, "manifest.json")));
    if (manifest.version !== extensionVersion || manifest.key || manifest.host_permissions || manifest.content_scripts) throw new Error("invalid_beta_manifest");
    for (const file of ["LICENSE", "RIGHTS.md", "AI_POLICY.json", "TDM_POLICY.md"]) _Copy(path.join(ROOT, file), path.join(extension, file));
    for (const file of PAYLOAD_FILES) _Copy(path.join(ROOT, file), path.join(service, "payload", file));
    _Copy(executable, path.join(service, "payload/runtime/node.exe"));
    _Copy(path.join(ROOT, runtime.license), path.join(service, "payload/runtime/LICENSE"));
    _Copy(path.join(ROOT, "dev/pilots/bolo-native/install.ps1"), path.join(service, "install.ps1"));
    const files = Files(path.relative(ROOT, path.join(service, "payload"))).map((_file) => ({
        path: path.relative(path.join(service, "payload"), path.join(ROOT, _file)).replaceAll("\\", "/"),
        sha256: HASH(readFileSync(path.join(ROOT, _file)))
    }));
    writeFileSync(path.join(service, "bundle-manifest.json"), JSON.stringify({ product: "AIGCF.NativeService", version, runtime, files }, null, 4) + "\n");
    writeFileSync(path.join(service, "Install.cmd"), '@echo off\r\npowershell.exe -NoProfile -File "%~dp0install.ps1"\r\npause\r\n');
    writeFileSync(path.join(service, "Uninstall.cmd"), '@echo off\r\npowershell.exe -NoProfile -File "%~dp0install.ps1" -Action Uninstall\r\npause\r\n');
    writeFileSync(path.join(service, "README.txt"), "AIGCF local AI beta " + version + "\r\nExtract all files, then run Install.cmd. Enter the ID shown in the Chrome extension popup.\r\nNo Node.js installation or project checkout is needed. The service is started only by Chrome.\r\nInstall.ps1 also supports -Action Verify, Repair, Rollback and Uninstall. No global execution policy is changed.\r\nUnsigned evaluation package. Review LICENSE and runtime/LICENSE. Selectable rule bot or offline-trained experimental model; no online learning.\r\n");
    for (const [folder, name] of [[extension, "aigcf-chrome-beta.zip"], [service, "aigcf-native-windows-x64.zip"]]) CreateNativeArchive(folder, path.join(root, name));
    const artifacts = ["aigcf-chrome-beta.zip", "aigcf-native-windows-x64.zip"].map((_name) => ({ name: _name, sha256: HASH(readFileSync(path.join(root, _name))) }));
    writeFileSync(path.join(root, "SHA256SUMS.txt"), artifacts.map((_entry) => _entry.sha256 + "  " + _entry.name).join("\n") + "\n");
    writeFileSync(path.join(root, "preparation.json"), JSON.stringify({ version, extensionVersion, serviceVersion: version, submitted: false, storeId: null, artifacts, extensionFiles: EXTENSION_FILES, nativeAgent: "tracking-1" }, null, 4) + "\n");
    PrepareNativeStoreMaterials(root);
    console.log('Prepared the Chrome beta and standalone Windows service in <path/>. Nothing was submitted.<context="build message"/>'.i18xTrans({ path: root }));
    return root;
}

export function PrepareNativeStoreMaterials(_root = path.join(ROOT, "dist/native-beta", Version())) {
    const target = path.join(_root, "store-materials");
    mkdirSync(target, { recursive: true });
    for (const file of ["chrome-store-beta.de-DE.src.md", "chrome-privacy.de-DE.src.md"]) {
        copyFileSync(path.join(ROOT, "dev/docs", file), path.join(target, file));
    }
    copyFileSync(path.join(ROOT, "dev/pilots/bolo-native/icons/128.png"), path.join(target, "icon-128.png"));
    const reportFile = path.join(ROOT, ".local/native-browser-result.json");
    const report = existsSync(reportFile) ? JSON.parse(readFileSync(reportFile)) : null;
    const current = report?.passed && report.version === Version() && report.extensionVersion === CheckExtensionVersion();
    const screenshots = [];
    if (current) for (const file of ["bolo-native.png", "extension-popup.png"]) {
        const source = path.join(report.directory, file);
        if (existsSync(source)) { copyFileSync(source, path.join(target, file)); screenshots.push(file); }
    }
    writeFileSync(path.join(target, "materials.json"), JSON.stringify({
        extensionVersion: CheckExtensionVersion(), serviceVersion: Version(), screenshots,
        submitted: false, pending: ["public service download", "public Bolo deployment", "public privacy URL", "store-assigned extension ID"]
    }, null, 4) + "\n");
}
