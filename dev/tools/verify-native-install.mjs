import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { ROOT, Version } from "./core.mjs";

const PACKAGE = path.join(ROOT, "dist/native-beta", Version(), "service");
const MANIFEST = path.join(PACKAGE, "bundle-manifest.json");
const ORIGINAL = readFileSync(MANIFEST);
const DIRECTORY = mkdtempSync(path.join(ROOT, ".local/native-install-test-"));
const INSTALL = path.join(DIRECTORY, "with spaces");
const REGISTRY = "HKCU:\\Software\\AIGCF\\InstallerTests\\test-" + process.pid;
const ID = "a".repeat(32);
function _Run(_action, _extra = []) {
    return execFileSync("powershell.exe", ["-NoProfile", "-File", path.join(PACKAGE, "install.ps1"),
        "-Action", _action, "-InstallRoot", INSTALL, "-RegistryKey", REGISTRY, ..._extra],
    { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
}
function _Frame(_value) {
    const bytes = Buffer.from(JSON.stringify(_value)), header = Buffer.alloc(4);
    header.writeUInt32LE(bytes.length); return Buffer.concat([header, bytes]);
}
try {
    _Run("Install", ["-ExtensionId", ID]); _Run("Verify");
    const hostFile = path.join(INSTALL, "host.json");
    const manifest = JSON.parse(readFileSync(hostFile));
    manifest.allowed_origins = ["chrome-extension://" + "b".repeat(32) + "/"];
    writeFileSync(hostFile, JSON.stringify(manifest));
    assert.throws(() => _Run("Verify"));
    _Run("Repair"); _Run("Verify");
    const origin = "chrome-extension://" + ID + "/";
    const payload = path.join(INSTALL, "versions", Version());
    const response = execFileSync(path.join(payload, "runtime/node.exe"),
        [path.join(payload, "dev/pilots/bolo-native/host.mjs"), origin],
        { windowsHide: true, input: _Frame({ type: "hello", protocol: "aigcf-bolo-native/1" }),
            env: { ...process.env, AIGCF_NATIVE_ORIGIN: origin, AIGCF_BOLO_ROOT: "" } });
    assert.equal(JSON.parse(response.subarray(4)).type, "ready");
    const updated = JSON.parse(ORIGINAL);
    updated.version = updated.version.replace(/\d+$/, (_revision) => String(Number(_revision) + 1));
    writeFileSync(MANIFEST, JSON.stringify(updated));
    _Run("Install", ["-ExtensionId", ID]); _Run("Verify");
    assert.equal(JSON.parse(readFileSync(path.join(INSTALL, "install-state.json"))).current.version, updated.version);
    _Run("Rollback"); _Run("Verify");
    assert.equal(JSON.parse(readFileSync(path.join(INSTALL, "install-state.json"))).current.version, Version());
    updated.files[0].sha256 = "0".repeat(64);
    writeFileSync(MANIFEST, JSON.stringify(updated));
    assert.throws(() => _Run("Install", ["-ExtensionId", ID]));
    _Run("Verify");
    writeFileSync(path.join(INSTALL, "user-note.txt"), "preserve");
    _Run("Uninstall");
    assert.equal(readFileSync(path.join(INSTALL, "user-note.txt"), "utf8"), "preserve");
    assert.equal(existsSync(path.join(INSTALL, "versions")), false);
    assert.throws(() => _Run("Verify"));
    writeFileSync(path.join(ROOT, ".local/native-install-result.json"), JSON.stringify({
        passed: true, version: Version(), directory: DIRECTORY,
        tests: ["install", "verify", "manifest tamper rejection", "registration repair", "bundled runtime without checkout", "update", "rollback", "checksum rejection", "uninstall preserves user files"]
    }, null, 4));
    console.log("Standalone installer: installation, framing, update, rollback, tamper rejection and safe uninstall passed.");
} finally {
    writeFileSync(MANIFEST, ORIGINAL);
    if (existsSync(path.join(INSTALL, "install-state.json"))) _Run("Uninstall");
}
