import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, rmSync, rmdirSync, mkdtempSync, cpSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { ROOT, Run, ReadJson, PublicFiles } from "../tools/core.mjs";
import { ExportPublic, VerifyExport } from "../tools/publication.mjs";
import { CheckVersions, I18xReport } from "../tools/checks.mjs";
import { ReadmeText } from "../tools/docs.mjs";

test("optional Bolo pilot reports a skip when either reference path is absent", () => {
    for (const paths of [{}, { AIGCF_BOLO_ROOT: ROOT }, { AIGCF_REFERENCE_ROOT: ROOT }]) {
        const environment = { ...process.env, AIGCF_BOLO_ROOT: "", AIGCF_REFERENCE_ROOT: "", ...paths };
        delete environment.NODE_TEST_CONTEXT;
        const output = Run(process.execPath, ["--test", "--test-reporter=tap", "dev/tests/bolo-pilot.test.mjs"], {
            env: environment,
        });
        assert.match(output, /# SKIP Set AIGCF_BOLO_ROOT and AIGCF_REFERENCE_ROOT/);
        assert.match(output, /# fail 0/);
    }
});

test("gulp import is read-only and exposes complete grouped metadata", async () => {
    // Local installations may contain npm links; record them without following them.
    function _Snapshot(_directory) {
        if (!existsSync(_directory)) return [];
        return readdirSync(_directory, { withFileTypes: true }).flatMap((_entry) => {
            const name = path.join(_directory, _entry.name);
            return _entry.isDirectory() && !_entry.isSymbolicLink() ? [name, ..._Snapshot(name)] : [name];
        }).sort();
    }
    const before = _Snapshot(path.join(ROOT, ".local"));
    const tasks = await import("../../gulpfile.mjs");
    assert.equal(tasks.µProjectTitle, "AIGCF");
    assert.deepEqual(tasks.µGroups, { collapsed: "all" });
    const names = Object.keys(tasks).filter((_name) => typeof tasks[_name] === "function");
    assert.equal(names.length, 32);
    for (const name of names) {
        assert.equal(tasks[name].displayName, name);
        for (const field of ["µGroup", "µDisplayName", "µDescription"]) assert.ok(tasks[name][field].includes("<context="));
    }
    assert.equal(tasks["git:publish"].µExecutionConcurrency, false);
    assert.equal(tasks["server:publish"].µExecutionConcurrency, false);
    assert.deepEqual(_Snapshot(path.join(ROOT, ".local")), before);
});

test("README generation, version consistency and real i18x extraction", () => {
    CheckVersions();
    assert.equal(readFileSync(path.join(ROOT, "README.md"), "utf8"), ReadmeText());
    const report = I18xReport();
    assert.ok(report.phrases.length > 80);
    assert.ok(report.phrases.includes('Development<context="µGroup"/>'));
    assert.ok(report.missing["ja-JP"].length > 0);
});

test("public export is reproducible and rejects injected private files and tampering", () => {
    ExportPublic();
    const first = readFileSync(path.join(ROOT, "dist/public/manifest.json"));
    ExportPublic();
    assert.deepEqual(readFileSync(path.join(ROOT, "dist/public/manifest.json")), first);
    const injected = path.join(ROOT, "dist/public/private.key");
    writeFileSync(injected, "test fixture, not a credential");
    assert.throws(VerifyExport);
    rmSync(injected);
    const target = path.join(ROOT, "dist/public/README.md");
    const original = readFileSync(target);
    writeFileSync(target, "tampered");
    assert.throws(VerifyExport);
    writeFileSync(target, original);
    VerifyExport();
    assert.ok(PublicFiles().every((_file) => !/^\.local\//.test(_file)));
});

test("missing NAS and server settings fail with actionable messages", () => {
    const environment = { ...process.env, MU_NAS_BACKUP: "", MICROGULP_LANG: "en-US" };
    assert.throws(() => Run(process.execPath, ["--input-type=module", "-e", 'import { BackupNas } from "./dev/tools/maintenance.mjs"; BackupNas({ target: "" });'], { env: environment, stdio: "pipe" }), /MU_NAS_BACKUP/);
    if (!existsSync(path.join(ROOT, ".local/server.json"))) {
        assert.throws(() => Run(process.execPath, ["--input-type=module", "-e", 'import { ServerConfig } from "./dev/tools/server.mjs"; ServerConfig();'], { env: environment, stdio: "pipe" }), /host, root and healthUrl/);
    }
});

test("Git safeguards reject a foreign remote, wrong branch and private staged content in an isolated repository", () => {
    const temporary = mkdtempSync(path.join(tmpdir(), "aigcf-git-test-"));
    // Keep an isolated fixture under the same dependency tree for ESM resolution.
    const fixture = path.join(ROOT, "temp", path.basename(temporary));
    cpSync(path.join(ROOT, "dist/public"), fixture, { recursive: true });
    const command = (..._args) => Run("git", _args, { cwd: fixture });
    const verify = () => Run(process.execPath, ["--input-type=module", "-e", 'import { VerifyRepository } from "./dev/tools/publication.mjs"; VerifyRepository();'], { cwd: fixture, env: { ...process.env, MICROGULP_LANG: "en-US" }, stdio: "pipe" });
    try {
        command("init", "-b", "main");
        command("remote", "add", "origin", "https://github.com/mamekudz/AIGCF.git");
        verify();
        command("remote", "set-url", "origin", "https://github.com/example/wrong.git");
        assert.throws(verify, /exactly mamekudz\/AIGCF/);
        command("remote", "set-url", "origin", "https://github.com/mamekudz/AIGCF.git");
        command("symbolic-ref", "HEAD", "refs/heads/wrong");
        assert.throws(verify, /branch main/);
        command("symbolic-ref", "HEAD", "refs/heads/main");
        writeFileSync(path.join(fixture, "private.txt"), "private test fixture");
        command("add", "private.txt");
        assert.throws(verify, /Unapproved/);
    } finally {
        assert.ok(path.resolve(fixture).startsWith(path.resolve(ROOT, "temp") + path.sep));
        rmSync(fixture, { recursive: true, force: true });
        rmdirSync(temporary);
    }
});

test("preview denies source access and unauthorized stop, then shuts down through its token", async () => {
    assert.ok(!existsSync(path.join(ROOT, ".local/preview.json")), "Stop the existing preview before testing.");
    const child = spawn(process.execPath, ["--input-type=module", "-e", 'import { ServeDocs } from "./dev/tools/preview.mjs"; await ServeDocs();'], { cwd: ROOT, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    const exited = new Promise((_resolve) => child.once("exit", _resolve));
    try {
        for (let attempt = 0; attempt < 100 && !existsSync(path.join(ROOT, ".local/preview.json")); attempt++) await new Promise((_resolve) => setTimeout(_resolve, 50));
        const state = ReadJson(".local/preview.json");
        const url = `http://127.0.0.1:${state.port}`;
        assert.equal((await fetch(url)).status, 200);
        assert.equal((await fetch(url + "/.local/server.json")).status, 404);
        assert.equal((await fetch(url + "/stop", { method: "POST" })).status, 404);
        assert.equal((await fetch(url + "/stop", { method: "POST", headers: { Authorization: "Bearer " + state.token } })).status, 200);
        assert.equal(await exited, 0);
        assert.ok(!existsSync(path.join(ROOT, ".local/preview.json")));
    } finally {
        if (child.exitCode === null) child.kill();
    }
});
