import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync, realpathSync, readdirSync, mkdirSync, writeFileSync, rmSync, rmdirSync, openSync, closeSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { InstallStringExtensions } from "gulp-mu-gulp-api";

InstallStringExtensions();
export const ROOT = fileURLToPath(new URL("../../", import.meta.url));
export const LOCALES = ["en-US", "de-DE", "es-ES", "fr-FR", "ja-JP", "ko-KR", "ru-RU", "zh-CN"];

export function ReadJson(_file) {
    return JSON.parse(readFileSync(path.resolve(ROOT, _file), "utf8"));
}

export function Write(_file, _text) {
    const target = path.resolve(ROOT, _file);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, _text);
}

export function Run(_command, _args, _options = {}) {
    return execFileSync(_command, _args, { cwd: ROOT, encoding: "utf8", windowsHide: true, ..._options });
}

export function Git(..._args) {
    return Run("git", _args).trim();
}

export function Version() {
    const release = ReadJson("RELEASES.json")[0];
    return [release.main, release.minor, release.revision].join(".");
}

export function Files(_folder) {
    const directory = path.resolve(ROOT, _folder);
    if (!existsSync(directory)) return [];
    return readdirSync(directory, { withFileTypes: true }).flatMap((_entry) => {
        const name = path.join(_folder, _entry.name).replaceAll("\\", "/");
        if (_entry.isSymbolicLink()) throw new Error('Symbolic links are not allowed: <file/><context="build message"/>'.i18xTrans({ file: name }));
        return _entry.isDirectory() ? Files(name) : [name];
    }).sort();
}

export function PublicFiles() {
    const files = ReadJson("dev/public-files.json");
    if (!Array.isArray(files) || new Set(files).size !== files.length) throw new Error('Invalid public file list.<context="build message"/>'.i18xTrans());
    for (const file of files) {
        // Unreal's Private directory holds module implementation units, not private documents.
        const unrealSource = /^unreal\/AIGCF\/Source\/(?:AIGCF\/Private\/AIGCF(?:Module|Grid(?:Component|Example|GameMode|Subsystem)?)|AIGCFEditor\/Private\/AIGCF(?:EditorModule|GridTestCommandlet|PieAccept))\.cpp$/.test(file);
        if (typeof file !== "string" || (!/^[\w./-]+$/.test(file) && !/^unity\/com\.aigcf\.integration\/Samples~\/[\w./-]+$/.test(file)) || file.split("/").some((_part) => _part === "..") || path.isAbsolute(file)
            || (!unrealSource && /(?:^|\/)private(?:\/|$)/i.test(file))
            || /(?:^|\/)(?:node_modules|\.local|\.git|\.microgulp|dist|temp|backups|coverage|internal|server\.json)(?:\/|$)|\.env|\.local\.|\.(?:pem|key|pfx|log)$/i.test(file)) {
            throw new Error('Private or invalid public path: <file/><context="build message"/>'.i18xTrans({ file }));
        }
        let current = ROOT;
        for (const part of file.split("/")) {
            current = path.join(current, part);
            if (lstatSync(current).isSymbolicLink()) throw new Error('Symbolic links are not allowed: <file/><context="build message"/>'.i18xTrans({ file }));
        }
        if (!lstatSync(current).isFile()) throw new Error('Expected a regular file: <file/><context="build message"/>'.i18xTrans({ file }));
    }
    return files.sort();
}

export function RemoveGenerated(_folder) {
    if (!["dist", "temp", ".local/i18x-report.json"].includes(_folder)) throw new Error('Cleanup target is not approved.<context="build message"/>'.i18xTrans());
    const target = path.resolve(ROOT, _folder);
    if (existsSync(target)) {
        const relative = path.relative(realpathSync(ROOT), realpathSync(target));
        if (relative.startsWith("..") || path.isAbsolute(relative) || !relative || lstatSync(target).isSymbolicLink()) {
            throw new Error('Cleanup target escapes the workspace.<context="build message"/>'.i18xTrans());
        }
        _RemoveTree(target);
    }
}

function _RemoveTree(_target) {
    const stat = lstatSync(_target);
    if (stat.isSymbolicLink()) throw new Error('Cleanup target escapes the workspace.<context="build message"/>'.i18xTrans());
    if (!stat.isDirectory()) {
        rmSync(_target);
        return;
    }
    for (const name of readdirSync(_target)) _RemoveTree(path.join(_target, name));
    try {
        rmdirSync(_target);
    } catch (_error) {
        // Windows retains an empty directory while a tool holds it as its cwd.
        if (_error.code !== "EBUSY" && _error.code !== "ENOTEMPTY") throw _error;
        if (readdirSync(_target).some((_name) => !lstatSync(path.join(_target, _name)).isDirectory())) throw _error;
    }
}

export async function Exclusive(_action) {
    mkdirSync(path.join(ROOT, ".local"), { recursive: true });
    const lock = path.join(ROOT, ".local/write.lock");
    let handle;
    try {
        handle = openSync(lock, "wx");
    } catch (_error) {
        if (_error.code !== "EEXIST") throw _error;
        throw new Error('Another write task holds .local/write.lock. Check its process before removing a stale lock.<context="build message"/>'.i18xTrans());
    }
    try {
        writeFileSync(handle, JSON.stringify({ pid: process.pid, started: new Date().toISOString() }));
        return await _action();
    } finally {
        closeSync(handle);
        rmSync(lock);
    }
}

export function CheckTool(_command, _args = ["--version"]) {
    const result = spawnSync(_command, _args, { cwd: ROOT, encoding: "utf8", windowsHide: true });
    if (result.error || result.status !== 0) throw new Error('Required tool is unavailable: <tool/><context="build message"/>'.i18xTrans({ tool: _command }));
    return result.stdout.trim();
}
