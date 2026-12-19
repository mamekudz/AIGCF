import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPT = fileURLToPath(new URL("../tests/linux-x64-grid.sh", import.meta.url));

export function RunLinuxGrid() {
    const result = process.platform === "linux" ? spawnSync("bash", [SCRIPT], { stdio: "inherit" }) : _Windows();
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error("linux_grid_acceptance_failed");
}

function _Windows() {
    if (process.platform !== "win32") throw new Error("linux_grid_requires_linux_or_wsl");
    const script = _WslPath(SCRIPT);
    const env = [];
    if (process.env.AIGCF_BOLO_ROOT) env.push("AIGCF_BOLO_ROOT=" + _WslPath(process.env.AIGCF_BOLO_ROOT));
    return spawnSync("wsl.exe", ["-d", "Ubuntu", "--", "env", ...env, "bash", script], { stdio: "inherit" });
}

function _WslPath(_path) {
    const translated = spawnSync("wsl.exe", ["-d", "Ubuntu", "--", "wslpath", "-a", _path.replaceAll("\\", "/")], { encoding: "utf8" });
    if (translated.status !== 0) throw new Error((translated.stderr || "wsl_ubuntu_unavailable").trim());
    return translated.stdout.trim();
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) RunLinuxGrid();
