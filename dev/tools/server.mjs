import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { ROOT, ReadJson, Run, Write, Version } from "./core.mjs";
import { ExportPublic, Hash } from "./publication.mjs";

export function ServerConfig() {
    if (!existsSync(path.join(ROOT, ".local/server.json"))) throw new Error('Server publication is not configured. Create .local/server.json with host, root and healthUrl; see CLAUDE.md.<context="build message"/>'.i18xTrans());
    const config = ReadJson(".local/server.json");
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(config.host || "") || !/^\/(?:[A-Za-z0-9_-]+\/)+[A-Za-z0-9_-]+$/.test(config.root || "")) throw new Error('Server host must be an SSH alias; root must be a dedicated absolute Linux path without shell metacharacters.<context="build message"/>'.i18xTrans());
    const url = new URL(config.healthUrl);
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) throw new Error('Server healthUrl must be an HTTPS manifest URL without credentials, query or fragment.<context="build message"/>'.i18xTrans());
    return config;
}

function _Remote(_config, _action, _id = "none", _hash = "none") {
    return Run("ssh", ["-o", "BatchMode=yes", _config.host, "bash -s -- " + _config.root + " " + _action + " " + _id + " " + _hash], {
        input: readFileSync(path.join(ROOT, "dev/tools/server-release.sh"), "utf8")
    }).trim();
}

export function PrepareServer() {
    const config = ServerConfig();
    // Preparation is local only; it neither connects nor uploads.
    for (const command of ["ssh", "scp", "tar"]) {
        if (process.platform === "win32") Run("where.exe", [command]);
        else Run("which", [command]);
    }
    ExportPublic();
    const manifestHash = Hash(readFileSync(path.join(ROOT, "dist/public/manifest.json")));
    const id = "v" + Version() + "-" + manifestHash.slice(0, 16);
    Run("tar", ["-czf", "dist/server.tgz", "-C", "dist/public", "."]);
    Write("dist/server-plan.json", JSON.stringify({ id, manifestHash, archiveHash: Hash(readFileSync(path.join(ROOT, "dist/server.tgz"))) }, null, 4) + "\n");
    console.log('Server package prepared locally for <host/>.<context="build message"/>'.i18xTrans({ host: config.host }));
}

export function ServerStatus() {
    console.log(_Remote(ServerConfig(), "status"));
}

async function _CheckHealth(_config, _hash) {
    const response = await fetch(_config.healthUrl, { signal: AbortSignal.timeout(15000), redirect: "error", cache: "no-store" });
    if (!response.ok || Hash(Buffer.from(await response.arrayBuffer())) !== _hash) throw new Error('Server manifest verification failed.<context="build message"/>'.i18xTrans());
}

export async function PublishServer() {
    PrepareServer();
    const config = ServerConfig();
    const plan = ReadJson("dist/server-plan.json");
    _Remote(config, "reserve", plan.id);
    let activated = false;
    try {
        Run("scp", ["-o", "BatchMode=yes", path.join(ROOT, "dist/server.tgz"), config.host + ":" + config.root + "/incoming-" + plan.id + ".tgz"]);
        _Remote(config, "activate", plan.id, plan.archiveHash);
        activated = true;
        await _CheckHealth(config, plan.manifestHash);
        _Remote(config, "confirm", plan.id);
        console.log('Server publication verified: <release/><context="build message"/>'.i18xTrans({ release: plan.id }));
    } catch (_error) {
        try {
            _Remote(config, activated ? "revert" : "cancel", plan.id);
        } catch (_rollbackError) {
            throw new AggregateError([_error, _rollbackError], 'Publication failed and automatic rollback needs operator attention.<context="build message"/>'.i18xTrans());
        }
        throw _error;
    }
}

export async function RollbackServer() {
    const config = ServerConfig();
    const hash = _Remote(config, "rollback");
    await _CheckHealth(config, hash);
    console.log('Previous server release restored and verified.<context="build message"/>'.i18xTrans());
}
