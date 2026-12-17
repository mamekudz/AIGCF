import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { ROOT, ReadJson } from "../tools/core.mjs";
import { TesterOutput } from "../tools/tester-kit.mjs";

const PYTHON = process.env.AIGCF_PYTHON || (process.platform === "win32" ? "python" : "python3");

test("tester output cannot mix game packages into either source project", () => {
    const game = tmpdir();
    for (const output of ["relative", ROOT, path.join(ROOT, ".local/kits"), path.dirname(ROOT), game]) {
        assert.throws(() => TesterOutput(output, game));
    }
    const approved = ReadJson("dev/public-files.json");
    assert.ok(!approved.some((_file) => /(?:STONES\.BOL|\.SHL$|classic1986\/)/.test(_file)));
});

test("tester archives are deterministic and reject corruption or unsafe entries", () => {
    execFileSync(PYTHON, ["-B", path.join(ROOT, "dev/tests/tester-bundle.py"), path.join(ROOT, "dev/tools/tester-bundle.py")],
        { windowsHide: true, timeout: 15000, encoding: "utf8" });
});

function _Run(_command, _args, _options = {}) {
    return new Promise((_resolve, _reject) => {
        const child = spawn(_command, _args, { windowsHide: true, ..._options });
        let output = "", errors = "";
        child.stdout.on("data", (_chunk) => { output += _chunk; });
        child.stderr.on("data", (_chunk) => { errors += _chunk; });
        child.on("error", _reject);
        child.on("close", (_code) => _code === 0 ? _resolve(output) : _reject(new Error(errors || output)));
    });
}

test("external tester installs both artifacts with a fresh npm cache and no source checkout", {
    skip: !process.env.AIGCF_TESTER_SET && "Set AIGCF_TESTER_SET to a prepared release.json for installation acceptance",
    timeout: 360000,
}, async () => {
    const manifest = path.resolve(process.env.AIGCF_TESTER_SET);
    const installer = path.join(path.dirname(manifest), "install.py");
    const parent = mkdtempSync(path.join(tmpdir(), "aigcf tester "));
    const target = path.join(parent, "workspace with spaces");
    const env = { ...process.env, npm_config_cache: path.join(parent, "empty-cache"),
        OXYD_AI_ROOT: path.join(parent, "no-oxyd"), AIGCF_BOLO_ROOT: "", AIGCF_REFERENCE_ROOT: "" };
    const result = JSON.parse(await _Run(PYTHON, ["-B", installer, "install", manifest, target], { env }));
    assert.equal(result.status, "ready");
    assert.equal(realpathSync(path.join(target, "Bolo/ai-challenge/node_modules/aigcf")), realpathSync(path.join(target, "AIGCF")));
    await assert.rejects(_Run(PYTHON, ["-B", installer, "install", manifest, target], { env }), /new target directory/);
    assert.equal(JSON.parse(readFileSync(path.join(target, "installation.json"))).status, "ready");
    const run = JSON.parse(await _Run(process.execPath, [path.join(target, "run-bolo.mjs")], { env, cwd: parent }));
    assert.equal(run.verified, true);
    assert.equal(run.reproducible, true);
    assert.equal(run.result.solved, true);
    assert.ok(existsSync(path.join(run.directory, "manifest.json")));
    const verified = JSON.parse(await _Run(process.execPath, [path.join(target, "run-bolo.mjs"), "--verify", path.join(run.directory, "replay.json")], { env }));
    assert.equal(verified.verification.valid, true);
});
