import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export function TdmRules(_base, _files, _policy) {
    const base = new URL(_base);
    if (base.protocol !== "https:" || base.username || base.password || base.search || base.hash || !base.pathname.endsWith("/") || !/^[\w./-]+$/.test(base.pathname)) {
        throw new Error("An HTTPS publication base ending in / without credentials, query or fragment is required.");
    }
    if (_policy.tdm_reservation !== true || !Array.isArray(_policy.excluded_paths)) throw new Error("Invalid AI policy.");
    const files = [...new Set(_files)].sort();
    return files.filter((_file) => {
        if (typeof _file !== "string" || !/^[\w./-]+$/.test(_file) || _file.startsWith("/") || _file.split("/").some((_part) => _part === ".." || _part === ".")) throw new Error("Invalid public path.");
        return !_policy.excluded_paths.some((_excluded) => _excluded.endsWith("/") ? _file.startsWith(_excluded) : _file === _excluded);
    }).map((_file) => ({ location: new URL(_file, base).pathname + "$", "tdm-reservation": 1 }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    if (process.argv.length !== 4) throw new Error("Usage: node dev/tools/tdm.mjs HTTPS_BASE OUTPUT_DIRECTORY");
    const read = (_file) => JSON.parse(readFileSync(new URL("../../" + _file, import.meta.url), "utf8"));
    const rules = TdmRules(process.argv[2], read("dev/public-files.json"), read("AI_POLICY.json"));
    const target = path.resolve(process.argv[3], ".well-known/tdmrep.json");
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, JSON.stringify(rules, null, 4) + "\n", { flag: "wx" });
    console.log("Prepared " + rules.length + " rules at " + target + "; not deployed.");
}
