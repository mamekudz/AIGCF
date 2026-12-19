import { createServer } from "node:http";
import { createServer as createHttpsServer } from "node:https";
import { spawnSync } from "node:child_process";
import { once } from "node:events";
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createInterface } from "node:readline";
import { CreateUnityHost, UnityWebFingerprint } from "./unity.mjs";
import { GRID_REQUIREMENTS } from "../../examples/grid.mjs";

const ROOT = new URL("../../", import.meta.url);
const ROOT_PATH = fileURLToPath(ROOT);

export function EnsureLoopbackCertificate() {
    return _EnsureCertificate(".local/unity-web-https", "aigcf-unity-web-https/1", {
        cn: "127.0.0.1",
        alt: ["IP.1=127.0.0.1", "DNS.1=localhost"],
        owner: { owner: "aigcf-unity-web-https/1" },
    });
}

export function ForeignHttpsAddress() {
    const explicit = process.env.AIGCF_FOREIGN_HTTPS_HOST;
    if (explicit) {
        if (!_LanIPv4(explicit)) throw new Error("foreign_https_address_required");
        return explicit;
    }
    const candidates = [];
    for (const list of Object.values(networkInterfaces())) {
        for (const item of list || []) {
            if ((item.family !== "IPv4" && item.family !== 4) || item.internal) continue;
            if (_LanIPv4(item.address)) candidates.push(item.address);
        }
    }
    candidates.sort((_a, _b) => _AddressRank(_a) - _AddressRank(_b) || _a.localeCompare(_b));
    if (!candidates.length) throw new Error("foreign_https_address_required");
    return candidates[0];
}

export function EnsureForeignCertificate(_address = ForeignHttpsAddress()) {
    if (!_LanIPv4(_address)) throw new Error("foreign_https_address_required");
    return _EnsureCertificate(".local/unity-web-https-foreign", "aigcf-unity-web-https-foreign/1", {
        cn: _address,
        alt: ["IP.1=" + _address],
        owner: { owner: "aigcf-unity-web-https-foreign/1", address: _address },
    });
}

function _LanIPv4(_address) {
    if (typeof _address !== "string" || !/^\d{1,3}(?:\.\d{1,3}){3}$/.test(_address)) return false;
    const parts = _address.split(".").map(Number);
    if (parts.some((_part) => _part > 255) || parts[0] === 127 || parts[0] === 169 && parts[1] === 254) return false;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 10) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31 && parts[3] !== 1) return true;
    return false;
}

function _AddressRank(_address) {
    if (_address.startsWith("192.168.")) return 0;
    if (_address.startsWith("10.")) return 1;
    return 2;
}

function _EnsureCertificate(_relative, _owner, _spec) {
    const directory = resolve(ROOT_PATH, _relative);
    const marker = resolve(directory, "aigcf-https.json");
    const certFile = resolve(directory, "cert.pem");
    const keyFile = resolve(directory, "key.pem");
    const expected = JSON.stringify(_spec.owner);
    if (existsSync(directory)) {
        if (!existsSync(marker)) throw new Error("unity_https_directory_not_owned");
        const current = JSON.parse(readFileSync(marker));
        if (current.owner !== _owner) throw new Error("unity_https_directory_not_owned");
        if (_spec.owner.address && current.address !== _spec.owner.address) {
            writeFileSync(marker, expected + "\n");
            _WriteCertificate(directory, certFile, keyFile, _spec);
            return { cert: readFileSync(certFile), key: readFileSync(keyFile), directory };
        }
    }
    mkdirSync(directory, { recursive: true });
    writeFileSync(marker, expected + "\n");
    if (!existsSync(certFile) || !existsSync(keyFile)) _WriteCertificate(directory, certFile, keyFile, _spec);
    return { cert: readFileSync(certFile), key: readFileSync(keyFile), directory };
}

function _WriteCertificate(_directory, _certFile, _keyFile, _spec) {
    const config = resolve(_directory, "openssl.cnf");
    writeFileSync(config, [
        "[req]", "default_bits=2048", "prompt=no", "distinguished_name=dn", "x509_extensions=v3_req",
        "[dn]", "CN=" + _spec.cn,
        "[v3_req]", "subjectAltName=@alt", "basicConstraints=CA:FALSE",
        "keyUsage=digitalSignature,keyEncipherment", "extendedKeyUsage=serverAuth",
        "[alt]", ..._spec.alt, "",
    ].join("\n"));
    const windows = process.platform === "win32";
    const configPath = windows ? _WslPath(config) : config;
    const keyPath = windows ? _WslPath(_keyFile) : _keyFile;
    const certPath = windows ? _WslPath(_certFile) : _certFile;
    const opensslArgs = ["req", "-x509", "-newkey", "rsa:2048", "-sha256", "-days", "1", "-nodes",
        "-keyout", keyPath, "-out", certPath, "-config", configPath];
    const result = windows
        ? spawnSync("wsl.exe", ["-d", "Ubuntu", "--", "openssl", ...opensslArgs], { encoding: "utf8" })
        : spawnSync("openssl", opensslArgs, { encoding: "utf8" });
    if (result.status !== 0) throw new Error((result.stderr || result.error?.message || "openssl_loopback_failed").trim());
}

function _WslPath(_path) {
    const translated = spawnSync("wsl.exe", ["-d", "Ubuntu", "--", "wslpath", "-a", _path.replaceAll("\\", "/")], { encoding: "utf8" });
    if (translated.status !== 0) throw new Error((translated.stderr || "wsl_ubuntu_unavailable").trim());
    return translated.stdout.trim();
}

export async function ServeUnityWeb(_python = process.env.AIGCF_PYTHON, _options = {}) {
    const foreign = _options.foreign === true;
    const tls = _options.tls === true || foreign;
    const address = foreign ? ForeignHttpsAddress() : "127.0.0.1";
    const pageTls = foreign ? EnsureForeignCertificate(address) : tls ? EnsureLoopbackCertificate() : null;
    const couplingTls = tls ? EnsureLoopbackCertificate() : null;
    const directory = new URL(".local/unity-web/", ROOT);
    const build = JSON.parse(readFileSync(new URL("aigcf-build.json", directory)));
    if (build.owner !== "aigcf-unity-web/1" || build.sourceHash !== UnityWebFingerprint()) throw new Error("current_unity_web_build_required");
    const files = new Map();
    for (const [route, file, mime] of [["/", "index.html", "text/html; charset=utf-8"], ["/app.mjs", "app.mjs", "text/javascript"], ["/style.css", "style.css", "text/css"]]) {
        files.set(route, { file: new URL("dev/pilots/unity-web/" + file, ROOT), mime });
    }
    const config = { version: JSON.parse(readFileSync(new URL("package.json", ROOT))).version };
    for (const [key, suffix, mime] of [["loader", ".loader.js", "text/javascript"], ["framework", ".framework.js", "text/javascript"], ["wasm", ".wasm", "application/wasm"], ["data", ".data", "application/octet-stream"]]) {
        const matches = readdirSync(new URL("Build/", directory)).filter((_file) => _file.endsWith(suffix));
        if (matches.length !== 1) throw new Error("ambiguous_or_missing_web_build_" + key);
        const route = "/Build/" + matches[0]; config[key] = route;
        files.set(route, { file: new URL("Build/" + matches[0], directory), mime });
    }
    const coupling = await CreateUnityHost(_python, couplingTls ? { tls: { cert: couplingTls.cert, key: couplingTls.key } } : {});
    config.url = coupling.url;
    const handle = (_req, _res) => {
        const host = `${address}:${server.address().port}`;
        const origin = `${tls ? "https" : "http"}://${host}`;
        if (_req.method !== "GET" || _req.headers.host !== host || _req.headers.origin && _req.headers.origin !== origin) {
            _res.writeHead(403); return _res.end();
        }
        _res.setHeader("Cache-Control", "no-store");
        _res.setHeader("X-Content-Type-Options", "nosniff");
        _res.setHeader("Content-Security-Policy", `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self' ${coupling.url}; worker-src 'self' blob:; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`);
        if (_req.url === "/config.json") { _res.setHeader("Content-Type", "application/json"); return _res.end(JSON.stringify(config)); }
        const entry = files.get(_req.url);
        if (!entry) { _res.writeHead(404); return _res.end(); }
        _res.setHeader("Content-Type", entry.mime);
        const stream = createReadStream(entry.file); stream.on("error", () => _res.destroy()); stream.pipe(_res);
    };
    const server = tls ? createHttpsServer({ cert: pageTls.cert, key: pageTls.key }, handle) : createServer(handle);
    server.listen(0, address); await once(server, "listening");
    const url = `${tls ? "https" : "http"}://${address}:${server.address().port}`;
    return { url, tls, foreign, couplingUrl: coupling.url,
        Grant: (_grant = {}) => coupling.Grant({ ..._grant, origin: url, agent: "grid", requirements: GRID_REQUIREMENTS }),
        GrantOrigin: (_origin) => coupling.Grant({ origin: _origin, agent: "grid", requirements: GRID_REQUIREMENTS }),
        Revoke: (_id) => coupling.Revoke(_id),
        async Close() { await coupling.Close(); const done = new Promise((_resolve) => server.close(_resolve)); server.closeAllConnections(); await done; } };
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    const mode = process.argv[2];
    const service = await ServeUnityWeb(process.env.AIGCF_PYTHON, { tls: mode === "https" || mode === "https-foreign", foreign: mode === "https-foreign" });
    const input = createInterface({ input: process.stdin });
    const Grant = () => console.log(`Open ${service.url} and paste this one-time ticket within 60 seconds:\n${service.Grant().ticket}`);
    Grant(); console.log("Enter creates a fresh ticket. Ctrl+C stops the host."); input.on("line", Grant);
    const Stop = async () => { input.close(); await service.Close(); };
    process.once("SIGINT", Stop); process.once("SIGTERM", Stop);
}
