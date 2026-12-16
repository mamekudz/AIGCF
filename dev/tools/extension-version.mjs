import { ReadJson } from "./core.mjs";

/** Validate the independently versioned Chrome extension release history. */
export function CheckExtensionVersion(
    _releases = ReadJson("dev/pilots/bolo-native/RELEASES.json"),
    _manifest = ReadJson("dev/pilots/bolo-native/manifest.json")
) {
    if (!Array.isArray(_releases) || !_releases.length) throw new Error("extension_releases_missing");
    let previous = [65536, 65536, 65536];
    for (const release of _releases) {
        const tuple = [release.main, release.minor, release.revision];
        if (tuple.some((_number) => !Number.isInteger(_number) || _number < 0 || _number > 65535)
            || tuple.every((_number) => _number === 0)
            || !Array.isArray(release.info) || !release.info.length
            || release.info.some((_line) => typeof _line !== "string" || !_line.includes('<context="release note"/>'))) {
            throw new Error("invalid_extension_release");
        }
        const index = tuple.findIndex((_number, _index) => _number !== previous[_index]);
        if (index < 0 || tuple[index] > previous[index]) throw new Error("extension_releases_not_descending");
        previous = tuple;
        if (release.date !== undefined) {
            const date = release.date;
            const parsed = typeof date === "string" ? Date.parse(date.replace(" ", "T") + ":00Z") : NaN;
            if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(date) || !Number.isFinite(parsed)
                || new Date(parsed).toISOString().slice(0, 16).replace("T", " ") !== date) {
                throw new Error("invalid_extension_release_date");
            }
        }
    }
    const latest = _releases[0];
    const version = [latest.main, latest.minor, latest.revision].join(".");
    if (_manifest.version !== version) throw new Error("extension_manifest_version_mismatch");
    return version;
}
