import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT, ReadJson } from "./core.mjs";

const EXCLUDED_FOLDERS = ["node_modules", ".microgulp", ".local/backup-verification", "dist", "temp", "coverage"];

function _Contains(_outer, _inner) {
    const relative = path.relative(_outer, _inner);
    return !path.isAbsolute(relative) && relative !== ".." && !relative.startsWith(".." + path.sep);
}

function _VerifyPrivateCheckout(_source) {
    const configPath = path.join(_source, ".local/private-git.json");
    const configured = existsSync(configPath);
    const checkout = configured ? JSON.parse(readFileSync(configPath, "utf8")).checkout : ".local/private-repository";
    if (!configured && !existsSync(path.join(_source, checkout))) return;
    const fail = () => { throw new Error('Private backup requires a standalone Git checkout inside the included project folders. Check .local/private-git.json and remove external Git dependencies.<context="build message"/>'.i18xTrans()); };
    if (typeof checkout !== "string" || !checkout.trim()) fail();
    const directory = path.resolve(_source, checkout);
    if (directory === _source || !_Contains(_source, directory) || EXCLUDED_FOLDERS.some((_folder) => _Contains(path.join(_source, _folder), directory))) fail();
    // Robocopy /XJ skips junctions. Git worktrees and alternates depend on uncopied data.
    for (let current = directory; current !== _source; current = path.dirname(current)) {
        if (!existsSync(current) || lstatSync(current).isSymbolicLink()) fail();
    }
    const git = path.join(directory, ".git");
    if (!existsSync(git) || !lstatSync(git).isDirectory() || lstatSync(git).isSymbolicLink()) fail();
    for (const folder of ["objects", "refs"]) {
        const location = path.join(git, folder);
        if (!existsSync(location) || !lstatSync(location).isDirectory() || lstatSync(location).isSymbolicLink()) fail();
    }
    if (existsSync(path.join(git, "commondir")) || existsSync(path.join(git, "objects/info/alternates"))) fail();
    function CheckLinks(_folder) {
        for (const entry of readdirSync(_folder, { withFileTypes: true })) {
            if (entry.isSymbolicLink()) fail();
            if (entry.isDirectory()) CheckLinks(path.join(_folder, entry.name));
        }
    }
    CheckLinks(directory);
    const result = spawnSync("git", ["-C", directory, "fsck", "--full"], { encoding: "utf8", windowsHide: true });
    if (result.error) throw result.error;
    if (result.status !== 0) fail();
}

export function CreateNasBackupPlan(_root, _target, _dryRun = false) {
    if (!path.isAbsolute(_target) || path.resolve(_target) === path.parse(_target).root) throw new Error('Choose a dedicated absolute backup folder.<context="build message"/>'.i18xTrans());
    const source = realpathSync(_root);
    const destination = existsSync(_target) ? realpathSync(_target) : path.join(realpathSync(path.dirname(_target)), path.basename(_target));
    if (_Contains(source, destination) || _Contains(destination, source)) throw new Error('Backup directories must be separate.<context="build message"/>'.i18xTrans());
    _VerifyPrivateCheckout(source);
    return { source, destination, args: [source, destination, "/E", "/XJ", "/R:2", "/W:1", "/NP", "/NFL", "/NDL", "/XD",
        ...EXCLUDED_FOLDERS.map((_folder) => path.join(source, _folder)), ...(_dryRun ? ["/L"] : [])] };
}

export function BackupNas(_options = {}) {
    const config = existsSync(path.join(ROOT, ".local/backup.json")) ? ReadJson(".local/backup.json") : {};
    const target = _options.target ?? (process.env.MU_NAS_BACKUP || config.target);
    if (!target) throw new Error('NAS backup is not configured. Set MU_NAS_BACKUP to a dedicated absolute backup folder.<context="build message"/>'.i18xTrans());
    if (process.platform !== "win32") throw new Error('NAS backup requires Windows Robocopy.<context="build message"/>'.i18xTrans());
    const { destination, args } = CreateNasBackupPlan(ROOT, target, _options.dryRun);
    console.log('NAS backup target: <target/><context="build message"/>'.i18xTrans({ target: destination }));
    if (!_options.dryRun) mkdirSync(destination, { recursive: true });
    const result = spawnSync("robocopy.exe", args, { stdio: "inherit", windowsHide: true });
    if (result.error) throw result.error;
    if (result.status === null || result.status >= 8) throw new Error('Robocopy failed with exit code <code/>.<context="build message"/>'.i18xTrans({ code: result.status }));
}
