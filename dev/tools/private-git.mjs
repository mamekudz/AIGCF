import { existsSync, lstatSync, readFileSync, realpathSync, copyFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { ROOT, ReadJson, Run } from "./core.mjs";

const REPOSITORY = "mamekudz/privateAIGCF";

export function IsPrivateDocumentPath(_file) {
    return typeof _file === "string" && (/^dev\/docs\/internal\/[\w.-]+\.md$/.test(_file)
        || /^dev\/docs\/internal\/oxyd-api\/(?:API-de\.md|commands\.json|openapi\.json)$/.test(_file));
}

function _Config() {
    if (!existsSync(path.join(ROOT, ".local/private-git.json"))) throw new Error('Configure .local/private-git.json with checkout and files before publishing internal documents.<context="build message"/>'.i18xTrans());
    const config = ReadJson(".local/private-git.json");
    const checkout = path.resolve(ROOT, config.checkout);
    if (!Array.isArray(config.files) || !config.files.length || new Set(config.files).size !== config.files.length) throw new Error('Invalid private document allowlist.<context="build message"/>'.i18xTrans());
    for (const file of config.files) {
        if (!IsPrivateDocumentPath(file)) throw new Error('Invalid private document path.<context="build message"/>'.i18xTrans());
        _Regular(path.join(ROOT, file), ROOT);
    }
    return { checkout, files: config.files };
}

function _Regular(_file, _base) {
    const unresolvedBase = path.resolve(_base);
    const root = realpathSync(unresolvedBase);
    const resolved = path.resolve(_file);
    const mapped = resolved === unresolvedBase || resolved.startsWith(unresolvedBase + path.sep)
        ? path.join(root, path.relative(unresolvedBase, resolved)) : resolved;
    if (mapped !== root && !mapped.startsWith(root + path.sep)) throw new Error('Private publication path leaves the approved root.<context="build message"/>'.i18xTrans());
    let current = root;
    for (const part of path.relative(root, mapped).split(path.sep).filter(Boolean)) {
        current = path.join(current, part);
        if (existsSync(current) && lstatSync(current).isSymbolicLink()) throw new Error('Symbolic links are not allowed in private publication paths.<context="build message"/>'.i18xTrans());
    }
    if (existsSync(mapped) && !lstatSync(mapped).isFile()) throw new Error('Expected a regular private document.<context="build message"/>'.i18xTrans());
}

export function VerifyPrivateRepository(_checkout, _files) {
    const git = (..._args) => Run("git", _args, { cwd: _checkout }).trim();
    if (realpathSync(git("rev-parse", "--show-toplevel")) !== realpathSync(_checkout) || realpathSync(_checkout) === realpathSync(ROOT)) throw new Error('Unexpected private repository root.<context="build message"/>'.i18xTrans());
    if (git("branch", "--show-current") !== "main") throw new Error('Private publication requires branch main.<context="build message"/>'.i18xTrans());
    for (const direction of [[], ["--push"]]) {
        const urls = git("remote", "get-url", ...direction, "--all", "origin").split(/\r?\n/);
        if (urls.length !== 1 || !/^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)mamekudz\/privateAIGCF(?:\.git)?$/.test(urls[0])) throw new Error('Origin must target exactly mamekudz/privateAIGCF.<context="build message"/>'.i18xTrans());
    }
    if (git("ls-files", "-u")) throw new Error('Resolve private repository conflicts first.<context="build message"/>'.i18xTrans());
    for (const file of [...git("diff", "--name-only", "-z").split("\0"), ...git("ls-files", "--others", "--exclude-standard", "-z").split("\0")].filter(Boolean)) {
        if (!_files.includes(file)) throw new Error('Unapproved modified private file: <file/><context="build message"/>'.i18xTrans({ file }));
    }
    for (const file of git("diff", "--cached", "--name-only", "-z").split("\0").filter(Boolean)) {
        if (!_files.includes(file)) throw new Error('Unapproved staged private file: <file/><context="build message"/>'.i18xTrans({ file }));
        _Regular(path.join(_checkout, file), _checkout);
        const staged = Run("git", ["show", ":" + file], { cwd: _checkout, encoding: "buffer" });
        if (!staged.equals(readFileSync(path.join(_checkout, file)))) throw new Error('Private index differs from working file: <file/><context="build message"/>'.i18xTrans({ file }));
    }
    return git;
}

function _CheckPrivacy() {
    const repo = JSON.parse(Run("gh", ["api", "repos/" + REPOSITORY]));
    if (repo.full_name !== REPOSITORY || !repo.private || !repo.permissions?.push || repo.default_branch !== "main") throw new Error('Private publication requires private mamekudz/privateAIGCF, branch main, and push access.<context="build message"/>'.i18xTrans());
}

export function PreparePrivateGit() {
    const config = _Config();
    const git = VerifyPrivateRepository(config.checkout, config.files);
    _CheckPrivacy();
    // Never overwrite edits made directly in the separate private checkout.
    if (git("status", "--porcelain")) throw new Error('The private checkout has local changes. Preserve or commit them there before preparing another snapshot.<context="build message"/>'.i18xTrans());
    for (const file of config.files) {
        const destination = path.join(config.checkout, file);
        _Regular(destination, config.checkout);
        mkdirSync(path.dirname(destination), { recursive: true });
        copyFileSync(path.join(ROOT, file), destination);
    }
    console.log(git("diff", "--stat"));
    console.log(git("status", "--short"));
    console.log('Private documents prepared. Review the separate checkout before running private:publish.<context="build message"/>'.i18xTrans());
}

export function PublishPrivateGit() {
    const config = _Config();
    const git = VerifyPrivateRepository(config.checkout, config.files);
    _CheckPrivacy();
    // Publish exactly the reviewed snapshot; do not silently refresh from sources.
    for (const file of config.files) {
        _Regular(path.join(config.checkout, file), config.checkout);
        if (!readFileSync(path.join(ROOT, file)).equals(readFileSync(path.join(config.checkout, file)))) throw new Error('Private snapshot differs from source; reconcile it before publication: <file/><context="build message"/>'.i18xTrans({ file }));
    }
    git("add", "--", ...config.files);
    VerifyPrivateRepository(config.checkout, config.files);
    if (git("diff", "--cached", "--name-only")) git("commit", "-m", "Update internal AIGCF concepts");
    VerifyPrivateRepository(config.checkout, config.files);
    if (git("status", "--porcelain", "--untracked-files=no")) throw new Error('Private files changed during publication.<context="build message"/>'.i18xTrans());
    _CheckPrivacy();
    git("push", "--set-upstream", "origin", "HEAD:refs/heads/main");
}
