import { BuildUnityData, CheckUnityData } from "./unity.mjs";
import { BuildUnrealData, CheckUnrealData } from "./unreal.mjs";
import { BuildGameSchemas, CheckGameSchemas } from "./game-schemas.mjs";
import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { ROOT, LOCALES, ReadJson, Version, Files, Run, Write, Git, PublicFiles, CheckTool } from "./core.mjs";
import { CheckDocs, BuildDocs } from "./docs.mjs";
import { BuildPython, CheckPython } from "./python.mjs";
import { CheckExtensionVersion } from "./extension-version.mjs";

export function CheckVersions() {
    CheckExtensionVersion();
    const releases = ReadJson("RELEASES.json");
    if (!Array.isArray(releases) || !releases.length) throw new Error('RELEASES.json must contain a nonempty array.<context="build message"/>'.i18xTrans());
    let previous = [Infinity, Infinity, Infinity];
    for (const release of releases) {
        const tuple = [release.main, release.minor, release.revision];
        if (tuple.some((_number) => !Number.isInteger(_number) || _number < 0) || !Array.isArray(release.info) || !release.info.length
            || release.info.some((_line) => typeof _line !== "string" || !_line.includes('<context="release note"/>'))) throw new Error('Invalid release entry.<context="build message"/>'.i18xTrans());
        const differing = tuple.findIndex((_number, _index) => _number !== previous[_index]);
        if (differing < 0 || tuple[differing] > previous[differing]) throw new Error('Release versions must be unique and newest first.<context="build message"/>'.i18xTrans());
        previous = tuple;
        if (typeof release.date !== "string" || !/^\d{4}-\d{2}-\d{2} [0-2]\d:[0-5]\d$/.test(release.date) || !Number.isFinite(Date.parse(release.date.replace(" ", "T") + ":00Z")) || new Date(release.date.replace(" ", "T") + ":00Z").toISOString().slice(0, 16).replace("T", " ") !== release.date) throw new Error('Invalid release date.<context="build message"/>'.i18xTrans());
        for (const commit of [release.commit, ...(release.commits || [])].filter(Boolean)) Git("rev-parse", "--verify", commit + "^{commit}");
    }
    const lock = ReadJson("package-lock.json");
    if ([ReadJson("package.json").version, lock.version, lock.packages[""].version].some((_version) => _version !== Version())) throw new Error('Package versions differ from RELEASES.json.<context="build message"/>'.i18xTrans());
}

export function I18xReport() {
    const phrases = JSON.parse(Run(process.execPath, ["dev/tools/i18x-scan.mjs"]));
    if (!phrases.length) throw new Error('No extractable i18x phrases were found.<context="build message"/>'.i18xTrans());
    const missing = {};
    for (const locale of LOCALES) {
        const file = "i18x/gulp/" + locale + ".json";
        const dictionary = existsSync(path.join(ROOT, file)) ? ReadJson(file) : {};
        if (!dictionary || Array.isArray(dictionary) || typeof dictionary !== "object") throw new Error('Invalid translation catalog: <file/><context="build message"/>'.i18xTrans({ file }));
        missing[locale] = locale === "en-US" ? [] : phrases.filter((_phrase) => !dictionary[_phrase] || dictionary[_phrase] === _phrase);
        for (const [phrase, translation] of Object.entries(dictionary)) {
            if (typeof translation !== "string") throw new Error('Invalid translation catalog: <file/><context="build message"/>'.i18xTrans({ file }));
            const _Placeholders = (_text) => [..._text.matchAll(/<([A-Za-z]\w*)\s*\/>/g)].map((_match) => _match[1]).sort().join(",");
            if (_Placeholders(phrase) !== _Placeholders(translation)) throw new Error('Translation placeholders differ: <file/><context="build message"/>'.i18xTrans({ file }));
        }
    }
    const baseline = ReadJson("i18x/gulp/en-US.json");
    const delta = {
        added: phrases.filter((_phrase) => !Object.hasOwn(baseline, _phrase)),
        removed: Object.keys(baseline).filter((_phrase) => !phrases.includes(_phrase))
    };
    return { phrases, missing, delta };
}

export function CheckI18x() {
    const report = I18xReport();
    for (const [locale, phrases] of Object.entries(report.missing)) {
        console.log('Missing translations for <locale/>: <count/><context="build message"/>'.i18xTrans({ locale, count: phrases.length }));
    }
    console.log('Source changes since the translation baseline: <added/> added, <removed/> removed.<context="build message"/>'.i18xTrans({ added: report.delta.added.length, removed: report.delta.removed.length }));
    return report;
}

export function ExtractI18x() {
    const report = CheckI18x();
    Write(".local/i18x-report.json", JSON.stringify(report, null, 4) + "\n");
}

export function CheckDependencies() {
    console.log(CheckTool("git"));
    if (Number(process.versions.node.split(".")[0]) < 22) throw new Error('Node.js 22 or later is required.<context="build message"/>'.i18xTrans());
    const manifest = ReadJson("package.json");
    for (const [name, version] of Object.entries({ ...manifest.dependencies, ...manifest.devDependencies })) {
        if (ReadJson("node_modules/" + name + "/package.json").version !== version) throw new Error('Dependency version mismatch: <name/><context="build message"/>'.i18xTrans({ name }));
    }
    if (process.platform === "win32") Run("where.exe", ["robocopy.exe"]);
    console.log('Dependencies verified. SSH, SCP and tar are checked when preparing server publication; Pandoc and LibreOffice are required only for Word handbooks.<context="build message"/>'.i18xTrans());
}

export function CheckProject() {
    CheckGameSchemas();
    CheckUnityData();
    CheckUnrealData();
    CheckVersions();
    CheckPython();
    CheckDocs();
    PublicFiles();
    const provenance = ReadJson("dev/vendor/provenance.json");
    for (const [file, hash] of Object.entries({ ...provenance.files, ...provenance.supplements })) {
        const actual = createHash("sha256").update(readFileSync(path.join(ROOT, file))).digest("hex");
        if (actual !== hash) throw new Error('Vendored parser differs from its recorded source: <file/><context="build message"/>'.i18xTrans({ file }));
    }
    for (const file of ["gulpfile.mjs", ...Files("dev/tools"), ...Files("dev/tests"), ...Files("src"), ...Files("dev/pilots")].filter((_file) => _file.endsWith(".mjs"))) Run(process.execPath, ["--check", file]);
    CheckI18x();
    console.log('Project checks passed.<context="build message"/>'.i18xTrans());
}

export function BuildProject() {
    BuildGameSchemas();
    BuildUnityData();
    BuildUnrealData();
    BuildPython();
    BuildDocs();
    CheckProject();
    Write("dist/build.json", JSON.stringify({ project: "AIGCF", version: Version() }, null, 4) + "\n");
    console.log('Build completed for AIGCF <version/>.<context="build message"/>'.i18xTrans({ version: Version() }));
}
