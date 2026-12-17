import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { ROOT } from "../tools/core.mjs";
import { CreateNasBackupPlan } from "../tools/maintenance.mjs";

function Fixture(_test) {
    const parent = path.join(ROOT, ".local/backup-verification");
    mkdirSync(parent, { recursive: true });
    const root = mkdtempSync(path.join(parent, "nas-"));
    _test.after(() => {
        assert.equal(path.dirname(root), parent);
        rmSync(root, { recursive: true, force: true });
    });
    const source = path.join(root, "source");
    const target = path.join(root, "target");
    const checkout = path.join(source, ".local/private-repository");
    mkdirSync(checkout, { recursive: true });
    const config = path.join(source, ".local/private-git.json");
    writeFileSync(config, JSON.stringify({ checkout: ".local/private-repository", files: ["dev/docs/internal/example.md"] }));
    const git = (..._args) => execFileSync("git", ["-C", checkout, ..._args], { encoding: "utf8", windowsHide: true, stdio: "pipe" });
    git("init", "-b", "main");
    git("config", "user.name", "Backup fixture");
    git("config", "user.email", "fixture@example.invalid");
    writeFileSync(path.join(checkout, "concept.md"), "first revision\n");
    git("add", ".");
    git("commit", "-m", "First revision");
    writeFileSync(path.join(checkout, "concept.md"), "second revision\n");
    git("commit", "-am", "Second revision");
    return { source, target, checkout, config, git };
}

test("NAS copy and restore preserve private history, configuration and uncommitted files", { skip: process.platform !== "win32" }, (_test) => {
    const { source, target, checkout, config, git } = Fixture(_test);
    writeFileSync(path.join(checkout, "uncommitted.md"), "local knowledge\n");
    mkdirSync(path.join(source, ".local/backup-verification"));
    writeFileSync(path.join(source, ".local/backup-verification/excluded.txt"), "exclude");
    const copy = (_plan) => {
        const result = spawnSync("robocopy.exe", _plan.args, { windowsHide: true, encoding: "utf8" });
        assert.ifError(result.error);
        assert.ok(result.status !== null && result.status < 8, result.stdout + result.stderr);
    };
    copy(CreateNasBackupPlan(source, target, true));
    assert.equal(existsSync(target), false);
    mkdirSync(target);
    writeFileSync(path.join(target, "older-backup.txt"), "keep");
    copy(CreateNasBackupPlan(source, target));
    assert.equal(existsSync(path.join(target, "older-backup.txt")), true);
    assert.equal(existsSync(path.join(target, ".local/backup-verification")), false);
    const restored = path.join(path.dirname(target), "restored");
    copy(CreateNasBackupPlan(target, restored));
    const restoredCheckout = path.join(restored, ".local/private-repository");
    const restoredGit = (..._args) => execFileSync("git", ["-C", restoredCheckout, ..._args], { encoding: "utf8", windowsHide: true });
    assert.equal(restoredGit("rev-parse", "HEAD"), git("rev-parse", "HEAD"));
    assert.equal(restoredGit("rev-list", "--count", "HEAD").trim(), "2");
    restoredGit("fsck", "--full");
    assert.deepEqual(readFileSync(path.join(restored, ".local/private-git.json")), readFileSync(config));
    assert.deepEqual(readFileSync(path.join(restoredCheckout, ".git/config")), readFileSync(path.join(checkout, ".git/config")));
    assert.equal(readFileSync(path.join(restoredCheckout, "uncommitted.md"), "utf8"), "local knowledge\n");
});

test("NAS preflight rejects missing, external, excluded and dependent private repositories", (_test) => {
    const { source, target, checkout, config } = Fixture(_test);
    for (const location of [".local/missing", "../external", "node_modules/private", "temp/private", ""]) {
        writeFileSync(config, JSON.stringify({ checkout: location }));
        assert.throws(() => CreateNasBackupPlan(source, target), /Private backup requires/);
    }
    writeFileSync(config, JSON.stringify({ checkout: ".local/private-repository" }));
    writeFileSync(path.join(checkout, ".git/objects/info/alternates"), "external\n");
    assert.throws(() => CreateNasBackupPlan(source, target), /Private backup requires/);
    rmSync(path.join(checkout, ".git/objects/info/alternates"));
    if (process.platform === "win32") {
        symlinkSync(path.join(checkout, ".git/objects"), path.join(checkout, "linked-objects"), "junction");
        assert.throws(() => CreateNasBackupPlan(source, target), /Private backup requires/);
        rmSync(path.join(checkout, "linked-objects"));
    }
    assert.throws(() => CreateNasBackupPlan(source, path.join(source, "backup")), Error);
    rmSync(path.join(checkout, ".git"), { recursive: true });
    writeFileSync(path.join(checkout, ".git"), "gitdir: ../external\n");
    assert.throws(() => CreateNasBackupPlan(source, target), /Private backup requires/);
});

test("public clones without private configuration remain backuppable", (_test) => {
    const { source, target, checkout, config } = Fixture(_test);
    rmSync(config);
    rmSync(checkout, { recursive: true });
    const plan = CreateNasBackupPlan(source, target);
    assert.ok(plan.args.includes("/E"));
    assert.ok(!plan.args.includes("/MIR"));
    assert.ok(!plan.args.includes("/PURGE"));
});
