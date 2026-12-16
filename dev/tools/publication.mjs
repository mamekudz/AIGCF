import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { ROOT, PublicFiles, ReadJson, Write, Files, Git, Version, RemoveGenerated, Run } from "./core.mjs";
import { BuildProject } from "./checks.mjs";

export function Hash(_bytes) {
    return createHash("sha256").update(_bytes).digest("hex");
}

export function ExportPublic() {
    BuildProject();
    RemoveGenerated("dist");
    const manifest = { project: "AIGCF", version: Version(), files: {} };
    for (const file of PublicFiles()) {
        const destination = path.join(ROOT, "dist/public", file);
        mkdirSync(path.dirname(destination), { recursive: true });
        copyFileSync(path.join(ROOT, file), destination);
        manifest.files[file] = Hash(readFileSync(destination));
    }
    Write("dist/public/manifest.json", JSON.stringify(manifest, null, 4) + "\n");
    VerifyExport();
    console.log('Public package verified: <folder/><context="build message"/>'.i18xTrans({ folder: "dist/public" }));
}

export function VerifyExport() {
    const expected = PublicFiles();
    const actual = Files("dist/public").map((_file) => _file.slice("dist/public/".length)).filter((_file) => _file !== "manifest.json");
    if (JSON.stringify(expected) !== JSON.stringify(actual)) throw new Error('Public package contains missing or unapproved files.<context="build message"/>'.i18xTrans());
    const manifest = ReadJson("dist/public/manifest.json");
    if (manifest.version !== Version() || JSON.stringify(Object.keys(manifest.files).sort()) !== JSON.stringify(expected)) throw new Error('Invalid public manifest.<context="build message"/>'.i18xTrans());
    for (const file of expected) {
        if (Hash(readFileSync(path.join(ROOT, "dist/public", file))) !== manifest.files[file]
            || Hash(readFileSync(path.join(ROOT, file))) !== manifest.files[file]) throw new Error('Public package hash mismatch: <file/><context="build message"/>'.i18xTrans({ file }));
    }
}

export function VerifyRepository() {
    if (realpathSync(Git("rev-parse", "--show-toplevel")) !== realpathSync(ROOT)) throw new Error('Unexpected Git repository root.<context="build message"/>'.i18xTrans());
    if (Git("branch", "--show-current") !== "main") throw new Error('Publication requires branch main.<context="build message"/>'.i18xTrans());
    for (const direction of [[], ["--push"]]) {
        const urls = Git("remote", "get-url", ...direction, "--all", "origin").split(/\r?\n/);
        if (urls.length !== 1 || !/^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)mamekudz\/AIGCF(?:\.git)?$/.test(urls[0])) throw new Error('Origin must target exactly mamekudz/AIGCF.<context="build message"/>'.i18xTrans());
    }
    const approved = new Set(PublicFiles());
    for (const file of Git("ls-files", "-z").split("\0").filter(Boolean)) {
        if (!approved.has(file)) throw new Error('Unapproved tracked or staged file: <file/><context="build message"/>'.i18xTrans({ file }));
    }
    const staged = Git("diff", "--cached", "--name-only", "-z").split("\0").filter(Boolean);
    for (const file of staged) {
        if (!approved.has(file)) throw new Error('Unapproved tracked or staged file: <file/><context="build message"/>'.i18xTrans({ file }));
        const indexed = Run("git", ["show", ":" + file], { encoding: "buffer" });
        if (!indexed.equals(readFileSync(path.join(ROOT, file)))) throw new Error('Staged content differs from the working file: <file/><context="build message"/>'.i18xTrans({ file }));
    }
    if (Git("ls-files", "-u")) throw new Error('Resolve Git conflicts before publication.<context="build message"/>'.i18xTrans());
    return [...approved];
}

export function PrepareGit() {
    VerifyRepository();
    ExportPublic();
    VerifyRepository();
    console.log(Git("status", "--short", "--branch"));
    console.log('Git publication prepared for mamekudz/AIGCF on main. The index is unchanged.<context="build message"/>'.i18xTrans());
}

export function PublishGit() {
    PrepareGit();
    const files = VerifyRepository();
    Git("add", "--", ...files);
    VerifyRepository();
    const staged = Git("diff", "--cached", "--name-only");
    if (staged) {
        const notes = ReadJson("RELEASES.json")[0].info.map((_line) => _line.replace(/<context=[^>]+\/>/g, ""));
        Write(".local/commit-message.txt", `AIGCF v${Version()}\n\n${notes.join("\n")}\n`);
        Git("commit", "--file", ".local/commit-message.txt");
    }
    VerifyRepository();
    if (Git("status", "--porcelain", "--untracked-files=no")) throw new Error('Tracked files changed during publication.<context="build message"/>'.i18xTrans());
    Git("push", "--set-upstream", "origin", "HEAD:refs/heads/main");
}
