import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { Run } from "../tools/core.mjs";
import { VerifyPrivateRepository, IsPrivateDocumentPath } from "../tools/private-git.mjs";

test("private document paths allow only the three explicit API snapshots", () => {
    for (const name of ["API-de.md", "commands.json", "openapi.json"]) assert.ok(IsPrivateDocumentPath("dev/docs/internal/oxyd-api/" + name));
    for (const file of ["../secret.json", "dev/docs/internal/oxyd-api/secret.json", "dev/docs/internal/oxyd-api/../secret.md", "dev/docs/internal/oxyd-api/sub/openapi.json"]) assert.equal(IsPrivateDocumentPath(file), false);
});

test("private publication rejects public remote, wrong branch and unrelated staged content", () => {
    const root = mkdtempSync(path.join(tmpdir(), "aigcf-private-test-"));
    const git = (..._args) => Run("git", _args, { cwd: root });
    const files = ["dev/docs/internal/concept.md"];
    try {
        git("init", "-b", "main"); git("remote", "add", "origin", "https://github.com/mamekudz/privateAIGCF.git");
        VerifyPrivateRepository(root, files);
        git("remote", "set-url", "--push", "origin", "https://github.com/mamekudz/AIGCF.git");
        assert.throws(() => VerifyPrivateRepository(root, files), /exactly/);
        git("remote", "set-url", "--push", "origin", "https://github.com/mamekudz/privateAIGCF.git");
        git("symbolic-ref", "HEAD", "refs/heads/wrong"); assert.throws(() => VerifyPrivateRepository(root, files), /branch main/);
        git("symbolic-ref", "HEAD", "refs/heads/main");
        writeFileSync(path.join(root, "unrelated.md"), "not approved"); git("add", "unrelated.md");
        assert.throws(() => VerifyPrivateRepository(root, files), /Unapproved/); git("rm", "--cached", "unrelated.md"); rmSync(path.join(root, "unrelated.md"));
        mkdirSync(path.join(root, "dev/docs/internal"), { recursive: true });
        writeFileSync(path.join(root, files[0]), "reviewed"); git("add", "--", files[0]);
        VerifyPrivateRepository(root, files);
        writeFileSync(path.join(root, files[0]), "changed"); assert.throws(() => VerifyPrivateRepository(root, files), /index differs/);
    } finally {
        assert.ok(path.resolve(root).startsWith(path.resolve(tmpdir()) + path.sep));
        rmSync(root, { recursive: true, force: true });
    }
});
