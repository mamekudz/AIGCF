import { existsSync, mkdirSync, realpathSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT, ReadJson } from "./core.mjs";

export function BackupNas(_options = {}) {
    const config = existsSync(path.join(ROOT, ".local/backup.json")) ? ReadJson(".local/backup.json") : {};
    const target = _options.target ?? (process.env.MU_NAS_BACKUP || config.target);
    if (!target) throw new Error('NAS backup is not configured. Set MU_NAS_BACKUP to a dedicated absolute backup folder.<context="build message"/>'.i18xTrans());
    if (process.platform !== "win32") throw new Error('NAS backup requires Windows Robocopy.<context="build message"/>'.i18xTrans());
    if (!path.isAbsolute(target) || path.resolve(target) === path.parse(target).root) throw new Error('Choose a dedicated absolute backup folder.<context="build message"/>'.i18xTrans());
    const source = realpathSync(ROOT);
    const destination = existsSync(target) ? realpathSync(target) : path.join(realpathSync(path.dirname(target)), path.basename(target));
    for (const [outer, inner] of [[source, destination], [destination, source]]) {
        const relative = path.relative(outer, inner);
        if (!path.isAbsolute(relative) && relative !== ".." && !relative.startsWith(".." + path.sep)) throw new Error('Backup directories must be separate.<context="build message"/>'.i18xTrans());
    }
    console.log('NAS backup target: <target/><context="build message"/>'.i18xTrans({ target: destination }));
    if (!_options.dryRun) mkdirSync(destination, { recursive: true });
    const result = spawnSync("robocopy.exe", [source, destination, "/E", "/XJ", "/R:2", "/W:1", "/NP", "/NFL", "/NDL", "/XD",
        ...["node_modules", ".microgulp", ".local/backup-verification", "dist", "temp", "coverage"].map((_folder) => path.join(source, _folder)),
        ...(_options.dryRun ? ["/L"] : [])], { stdio: "inherit", windowsHide: true });
    if (result.error) throw result.error;
    if (result.status === null || result.status >= 8) throw new Error('Robocopy failed with exit code <code/>.<context="build message"/>'.i18xTrans({ code: result.status }));
}
