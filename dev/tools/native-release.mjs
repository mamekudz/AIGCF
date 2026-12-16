import { readFileSync } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { ROOT, Git, Run, ReadJson, Version, Write } from "./core.mjs";
import { VerifyRepository } from "./publication.mjs";
import { CheckExtensionVersion } from "./extension-version.mjs";
import { EXTENSION_FILES } from "./native-beta.mjs";

const REPOSITORY = "mamekudz/AIGCF";
const HASH = (_bytes) => createHash("sha256").update(_bytes).digest("hex");

export function PublishNativeBeta() {
    VerifyRepository();
    if (Git("status", "--porcelain")) throw new Error("Publish the reviewed source through git:publish first.");
    const commit = Git("rev-parse", "HEAD");
    if (Git("ls-remote", "origin", "refs/heads/main").split(/\s+/)[0] !== commit) throw new Error("GitHub main differs from the local source.");
    const version = Version(), extensionVersion = CheckExtensionVersion();
    const tag = "v" + version + "-chrome-" + extensionVersion;
    const root = path.join(ROOT, "dist/native-beta", version);
    const prepared = ReadJson(path.join(root, "preparation.json"));
    if (prepared.version !== version || prepared.extensionVersion !== extensionVersion) throw new Error("Beta package version mismatch.");
    for (const file of EXTENSION_FILES) {
        if (!readFileSync(path.join(root, "extension", file)).equals(readFileSync(path.join(ROOT, "dev/pilots/bolo-native", file)))) throw new Error("Stale extension package: " + file);
    }
    for (const artifact of prepared.artifacts) {
        if (!["aigcf-chrome-beta.zip", "aigcf-native-windows-x64.zip"].includes(artifact.name)
            || HASH(readFileSync(path.join(root, artifact.name))) !== artifact.sha256) throw new Error("Invalid beta artifact.");
    }
    if (prepared.artifacts.length !== 2) throw new Error("Both beta archives are required.");
    const releases = JSON.parse(Run("gh", ["api", "repos/" + REPOSITORY + "/releases", "--paginate", "--slurp"])).flat();
    let release = releases.find((_release) => _release.tag_name === tag);
    if (release && !release.draft) throw new Error("An existing published release must not be overwritten.");
    if (release && release.target_commitish !== commit) {
        Git("merge-base", "--is-ancestor", release.target_commitish, commit);
        Run("gh", ["release", "edit", tag, "--repo", REPOSITORY, "--target", commit]);
    }
    const notes = [
        "AIGCF " + version + " · Chrome extension " + extensionVersion + " (beta)",
        "",
        "Download and extract both ZIPs. Load the extension unpacked in Chrome developer mode. Run Install.cmd from the Windows service ZIP and enter the extension ID shown in its popup.",
        "The Windows x64 service includes its runtime. No Node.js installation or project checkout is required.",
        "Connect games with AIGCF integration to local AI. Bolo 1986 is the first supported pilot. Open Bolo, enable the tab through the extension toolbar, select the local service, and start. Pause and manual takeover remain available.",
        "Choose the local reference rule bot or the offline-trained experimental Bolo model. Both run on the CPU; neither learns during play. Existing browser agents remain available.",
        "",
        "Bolo: https://mamekudz.github.io/Bolo-Orignal-1986/",
        "Installation: https://github.com/" + REPOSITORY + "/blob/" + tag + "/dev/docs/bolo-native.de-DE.src.md",
        "Privacy: https://github.com/" + REPOSITORY + "/blob/" + tag + "/dev/docs/chrome-privacy.de-DE.src.md",
        "",
        "Unsigned Windows beta. Verify SHA256SUMS.txt. Chrome Web Store submission status is documented in dev/docs/chrome-store-beta.de-DE.src.md; GitHub publication does not imply Store approval.",
        "Source commit: " + commit
    ].join("\n");
    Write(".local/beta-release-notes.md", notes + "\n");
    if (!release) {
        Run("gh", ["release", "create", tag, "--repo", REPOSITORY, "--target", commit, "--draft", "--prerelease",
            "--title", "AIGCF " + version + " / Chrome " + extensionVersion + " beta", "--notes-file", ".local/beta-release-notes.md"]);
    }
    const artifacts = [...prepared.artifacts.map((_entry) => _entry.name), "SHA256SUMS.txt"];
    Run("gh", ["release", "upload", tag, "--repo", REPOSITORY, "--clobber", ...artifacts.map((_name) => path.join(root, _name))]);
    release = JSON.parse(Run("gh", ["api", "repos/" + REPOSITORY + "/releases", "--paginate", "--slurp"])).flat().find((_release) => _release.tag_name === tag);
    for (const name of artifacts) {
        const remote = release.assets.find((_asset) => _asset.name === name);
        if (remote?.digest !== "sha256:" + HASH(readFileSync(path.join(root, name)))) throw new Error("Uploaded asset hash mismatch: " + name);
    }
    Run("gh", ["release", "edit", tag, "--repo", REPOSITORY, "--draft=false", "--prerelease"]);
    console.log("Published GitHub beta: https://github.com/" + REPOSITORY + "/releases/tag/" + tag);
}
