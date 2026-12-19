import { createServer } from "node:http";
import { createServer as createHttpsServer } from "node:https";
import { spawnSync } from "node:child_process";
import { once } from "node:events";
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createInterface } from "node:readline";
import { CreateUnityHost, UnityWebFingerprint } from "./unity.mjs";
import { GRID_REQUIREMENTS } from "../../examples/grid.mjs";

const ROOT = new URL("../../", import.meta.url);
const ROOT_PATH = fileURLToPath(ROOT);

export function EnsureLoopbackCertificate() {
    const directory = resolve(ROOT_PATH, ".local/unity-web-https");
    const marker = resolve(directory, "aigcf-https.json");
    const certFile = resolve(directory, "cert.pem");
    const keyFile = resolve(directory, "key.pem");
    if (existsSync(directory) && (!existsSync(marker) || JSON.parse(readFileSync(marker)).owner !== "aigcf-unity-web-https/1")) {
        throw new Error("unity_https_directory_not_owned");
    }
    mkdirSync(directory, { recursive: true });
    writeFileSync(marker, JSON.stringify({ owner: "aigcf-unity-web-https/1" }) + "\n");
    if (!existsSync(certFile) || !existsSync(keyFile)) {
        const config = resolve(directory, "openssl.cnf");
        writeFileSync(config, [
            "[req]", "default_bits=2048", "prompt=no", "distinguished_name=dn", "x509_extensions=v3_req",
            "[dn]", "CN=127.0.0.1",
            "[v3_req]", "subjectAltName=@alt", "basicConstraints=CA:FALSE",
            "keyUsage=digitalSignature,keyEncipherment", "extendedKeyUsage=serverAuth",
            "[alt]", "IP.1=127.0.0.1", "DNS.1=localhost", "",
        ].join("\n"));
        const linuxConfig = _WslPath(config), linuxKey = _WslPath(keyFile), linuxCert = _WslPath(certFile);
        const result = spawnSync("wsl.exe", ["-d", "Ubuntu", "--", "openssl", "req", "-x509", "-newkey", "rsa:2048",
            "-sha256", "-days", "1", "-nodes", "-keyout", linuxKey, "-out", linuxCert, "-config", linuxConfig],
        { encoding: "utf8" });
        if (result.status !== 0) throw new Error((result.stderr || "openssl_loopback_failed").trim());
    }
    return { cert: readFileSync(certFile), key: readFileSync(keyFile), directory };
}

function _WslPath(_path) {
    const translated = spawnSync("wsl.exe", ["-d", "Ubuntu", "--", "wslpath", "-a", _path.replaceAll("\\", "/")], { encoding: "utf8" });
    if (translated.status !== 0) throw new Error((translated.stderr || "wsl_ubuntu_unavailable").trim());
    return translated.stdout.trim();
}

export async function ServeUnityWeb(_python = process.env.AIGCF_PYTHON, _options = {}) {
    const tls = _options.tls === true;
    const credentials = tls ? EnsureLoopbackCertificate() : null;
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
    const coupling = await CreateUnityHost(_python, credentials ? { tls: { cert: credentials.cert, key: credentials.key } } : {});
    config.url = coupling.url;
    const handle = (_req, _res) => {
        const host = `127.0.0.1:${server.address().port}`;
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
    const server = tls ? createHttpsServer({ cert: credentials.cert, key: credentials.key }, handle) : createServer(handle);
    server.listen(0, "127.0.0.1"); await once(server, "listening");
    const url = `${tls ? "https" : "http"}://127.0.0.1:${server.address().port}`;
    return { url, tls, Grant: (_options = {}) => coupling.Grant({ ..._options, origin: url, agent: "grid", requirements: GRID_REQUIREMENTS }),
        Revoke: (_id) => coupling.Revoke(_id),
        async Close() { await coupling.Close(); const done = new Promise((_resolve) => server.close(_resolve)); server.closeAllConnections(); await done; } };
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    const service = await ServeUnityWeb(process.env.AIGCF_PYTHON, { tls: process.argv[2] === "https" });
    const input = createInterface({ input: process.stdin });
    const Grant = () => console.log(`Open ${service.url} and paste this one-time ticket within 60 seconds:\n${service.Grant().ticket}`);
    Grant(); console.log("Enter creates a fresh ticket. Ctrl+C stops the host."); input.on("line", Grant);
    const Stop = async () => { input.close(); await service.Close(); };
    process.once("SIGINT", Stop); process.once("SIGTERM", Stop);
}
