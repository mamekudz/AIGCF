import { copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { ROOT, PublicFiles, ReadJson, Run, Version } from "./core.mjs";
import { BuildProject } from "./checks.mjs";
import { Hash } from "./publication.mjs";

const BUNDLE_TOOL = path.join(ROOT, "dev/tools/tester-bundle.py");

function _Inside(_parent, _child) {
    const relative = path.relative(_parent, _child);
    return !relative || (!relative.startsWith(".." + path.sep) && relative !== ".." && !path.isAbsolute(relative));
}

export function TesterOutput(_output, _game) {
    if (!_output || !path.isAbsolute(_output)) throw new Error('Set AIGCF_TESTER_OUTPUT to an absolute directory outside AIGCF and Bolo.<context="build message"/>'.i18xTrans());
    let ancestor = path.resolve(_output);
    const suffix = [];
    while (!existsSync(ancestor)) { suffix.unshift(path.basename(ancestor)); ancestor = path.dirname(ancestor); }
    const resolved = path.join(realpathSync(ancestor), ...suffix);
    for (const source of [realpathSync(ROOT), realpathSync(_game)]) {
        if (_Inside(source, resolved) || _Inside(resolved, source)) throw new Error("tester_output_overlaps_source");
    }
    return resolved;
}

function _Source(_root, _file) {
    if (!/^[\w./-]+$/.test(_file) || _file.split("/").some((_part) => !_part || _part === ".." || _part === ".")) throw new Error("invalid_tester_source");
    let target = _root;
    for (const part of _file.split("/")) {
        target = path.join(target, part);
        if (lstatSync(target).isSymbolicLink()) throw new Error("tester_source_link");
    }
    if (!lstatSync(target).isFile()) throw new Error("tester_source_not_file");
    return target;
}

export function PrepareTesterKit({ reference: _reference = process.env.AIGCF_BOLO_ROOT,
    output: _output = process.env.AIGCF_TESTER_OUTPUT } = {}) {
    if (!_reference || !path.isAbsolute(_reference)) throw new Error('Set AIGCF_BOLO_ROOT to the complete local Bolo ai-challenge directory.<context="build message"/>'.i18xTrans());
    const game = realpathSync(path.dirname(_reference));
    if (path.basename(_reference) !== "ai-challenge") throw new Error("invalid_bolo_reference_root");
    const output = TesterOutput(_output, game);
    BuildProject();
    const sourceFiles = ReadJson("dev/tester-bolo-files.json");
    const recipes = {
        AIGCF: PublicFiles().map((_file) => ({ name: "AIGCF/" + _file, source: path.join(ROOT, _file) })),
        Bolo: sourceFiles.map((_file) => ({ name: "Bolo/" + _file, source: _Source(game, _file) })),
    };
    const sources = Object.fromEntries(recipes.Bolo.map((_row) => [_row.name, Hash(readFileSync(_row.source))]));
    const packageJson = JSON.parse(readFileSync(_Source(game, "ai-challenge/package.json")));
    if (JSON.stringify(packageJson.dependencies) !== JSON.stringify({ aigcf: "file:../../AIGCF" })) throw new Error("unexpected_bolo_dependencies");
    const framework = ReadJson("package.json");
    const linked = Object.fromEntries(["name", "version", "license", "dependencies", "devDependencies", "engines"].map((_key) => [_key, framework[_key]]));
    const lock = { name: packageJson.name, lockfileVersion: 3, requires: true, packages: {
        "": { name: packageJson.name, dependencies: packageJson.dependencies, engines: packageJson.engines },
        "../../AIGCF": linked,
        "node_modules/aigcf": { resolved: "../../AIGCF", link: true },
    } };
    const local = path.join(ROOT, ".local/tester-preparation");
    mkdirSync(local, { recursive: true });
    const preparation = mkdtempSync(path.join(local, "recipe-"));
    const lockFile = path.join(preparation, "bolo-package-lock.json");
    writeFileSync(lockFile, JSON.stringify(lock, null, 4) + "\n");
    recipes.Bolo.push({ name: "Bolo/ai-challenge/package-lock.json", source: lockFile });
    // Hash source bytes before packaging; no timestamp, machine path or random ID enters the identity.
    const identities = Object.fromEntries(Object.entries(recipes).map(([_name, _rows]) => [_name,
        Hash(JSON.stringify(_rows.map((_row) => [_row.name, Hash(readFileSync(_row.source))]).sort()))]));
    const setId = Hash(JSON.stringify(identities)).slice(0, 16);
    const directory = path.join(output, "tester-" + Version() + "-" + setId);
    if (existsSync(directory)) throw new Error('This tester set already exists: <path/>. Use a new output directory to compare builds.<context="build message"/>'.i18xTrans({ path: directory }));
    mkdirSync(directory, { recursive: true });
    const python = process.env.AIGCF_PYTHON || (process.platform === "win32" ? "python" : "python3");
    const artifacts = {};
    for (const [product, rows] of Object.entries(recipes)) {
        const recipe = path.join(preparation, product + ".json");
        writeFileSync(recipe, JSON.stringify(rows));
        const name = product === "AIGCF" ? "aigcf-" + Version() + ".zip" : "bolo-adapter-" + identities.Bolo.slice(0, 16) + ".zip";
        artifacts[product] = { name, ...JSON.parse(Run(python, ["-B", BUNDLE_TOOL, "pack", recipe, path.join(directory, name)])) };
        for (const row of rows) {
            if (Hash(readFileSync(row.source)) !== artifacts[product].files[row.name]) throw new Error("tester_source_changed_during_pack");
        }
    }
    copyFileSync(BUNDLE_TOOL, path.join(directory, "install.py"));
    const manifest = { format: "aigcf-tester-set/1", setId, aigcf: Version(), published: false,
        requirements: { node: ">=22.19", python: ">=3.10", npmLockfileVersion: 3 },
        installerSha256: Hash(readFileSync(BUNDLE_TOOL)), artifacts,
        bolo: { source: "Bolo development workspace", sourceFiles: sources,
            generated: { "Bolo/ai-challenge/package-lock.json": "Pinned local link metadata from the included AIGCF package; original game sources are unchanged." } } };
    const manifestFile = path.join(directory, "release.json");
    writeFileSync(manifestFile, JSON.stringify(manifest, null, 4) + "\n");
    Run(python, ["-B", path.join(directory, "install.py"), "verify", manifestFile]);
    copyFileSync(path.join(ROOT, "dev/docs/tester-install.en-US.md"), path.join(directory, "START-HERE.en-US.md"));
    const names = ["release.json", "install.py", "START-HERE.en-US.md", ...Object.values(artifacts).map((_entry) => _entry.name)].sort();
    writeFileSync(path.join(directory, "SHA256SUMS.txt"), names.map((_name) => Hash(readFileSync(path.join(directory, _name))) + "  " + _name).join("\n") + "\n");
    console.log('Prepared separate AIGCF and Bolo tester packages in <path/>. Nothing was published.<context="build message"/>'.i18xTrans({ path: directory }));
    return directory;
}
