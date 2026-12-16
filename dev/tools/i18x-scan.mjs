// Keep the legacy parser's prototype extensions isolated from the task runtime.
import i18x from "../vendor/i18xe-sync/i18x.js";
import { readFileSync, readdirSync } from "node:fs";

const files = ["gulpfile.mjs", ...readdirSync("dev/tools").filter((_file) => _file.endsWith(".mjs") && _file !== "i18x-scan.mjs").map((_file) => "dev/tools/" + _file)];
const phrases = new Set(["RELEASES.json", "dev/pilots/bolo-native/RELEASES.json"].flatMap((_file) => JSON.parse(readFileSync(_file, "utf8")).flatMap((_entry) => _entry.info)));
for (const file of files) {
    // The existing parser dispatches by extension; mjs uses the JavaScript grammar.
    for (const phrase of i18x.parse(readFileSync(file, "utf8"), file.replace(/\.mjs$/, ".js"))) phrases.add(phrase);
}
process.stdout.write(JSON.stringify([...phrases].sort()));
