import { mkdirSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { ROOT } from "./core.mjs";

// Generates local installation files only. Registration is an explicit user step.
export function PrepareNativeHost(_extensionId, _reference = undefined, _output = path.join(ROOT, ".local/bolo-native")) {
    if (process.platform !== "win32") throw new Error('This pilot installer currently supports Windows only.<context="build message"/>'.i18xTrans());
    if (!/^[a-p]{32}$/.test(_extensionId || "")) throw new Error('Provide the unpacked Chrome extension ID (32 letters a-p).<context="build message"/>'.i18xTrans());
    // Keep the former reference argument compatible; the service now bundles its rules.
    for (const value of [_output, ROOT, process.execPath]) if (/[\r\n%!"]/.test(value)) throw new Error('Unsupported launcher path characters.<context="build message"/>'.i18xTrans());
    mkdirSync(_output, { recursive: true });
    const origin = "chrome-extension://" + _extensionId + "/";
    const launcher = path.join(_output, "host.cmd"), manifest = path.join(_output, "host.json");
    writeFileSync(launcher, '@echo off\r\nset "AIGCF_NATIVE_ORIGIN=' + origin + '"\r\n"' + process.execPath + '" "' + path.join(ROOT, "dev/pilots/bolo-native/host.mjs") + '" %*\r\n');
    writeFileSync(manifest, JSON.stringify({ name: "org.aigcf.bolo_pilot", description: "AIGCF local Bolo agent", path: launcher, type: "stdio", allowed_origins: [origin] }, null, 4) + "\n");
    return manifest;
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) console.log(PrepareNativeHost(process.argv[2]));
