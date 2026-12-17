import test from "node:test";
import { TdmRules } from "../tools/tdm.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ReadJson, Run } from "../tools/core.mjs";
import { contract, matchContract } from "../../src/extended-contract.mjs";
import { DESCRIPTOR } from "./fixtures/rotation.mjs";
import { CourseChallenge } from "../../src/course-challenge.mjs";
import { Challenge } from "../../src/core.mjs";
import { Rankings } from "../../src/rankings.mjs";
import { verifyClock } from "../../src/courses.mjs";

test("TDM rules stay inside the chosen publication base and exclude third-party notices", () => {
    const policy = ReadJson("AI_POLICY.json");
    const files = ["src/core.mjs", "dev/vendor/parser.js", "licenses/ws.LICENSE", "THIRD_PARTY_NOTICES.md", "python/aigcf/challenge.py", "package-lock.json"];
    assert.deepEqual(TdmRules("https://example.org/aigcf/", files, policy), [
        { location: "/aigcf/python/aigcf/challenge.py$", "tdm-reservation": 1 },
        { location: "/aigcf/src/core.mjs$", "tdm-reservation": 1 }
    ]);
    for (const base of ["http://example.org/", "https://example.org/aigcf", "https://user:pass@example.org/", "https://example.org/?x=1", "https://example.org/*/"]) assert.throws(() => TdmRules(base, files, policy));
    assert.throws(() => TdmRules("https://example.org/", ["../private.txt"], policy));
    assert.equal(policy.overrides_github_terms, false);
    assert.equal(policy.retroactively_revokes_permissions, false);
    assert.ok(policy.exceptions.includes("expressly-permitted-private-local-agent-experiments"));
});

test("package exports resolve and the installable archive excludes local data, tools and branding", async () => {
    const manifest = ReadJson("package.json");
    for (const name of Object.keys(manifest.exports)) await import(name === "." ? "aigcf" : "aigcf" + name.slice(1));
    const npm = process.platform === "win32" ? "npm.cmd" : "npm";
    const command = process.platform === "win32" ? "cmd.exe" : npm;
    const args = process.platform === "win32" ? ["/d", "/c", "npm.cmd pack --dry-run --json --ignore-scripts"] : ["pack", "--dry-run", "--json", "--ignore-scripts"];
    const [archive] = JSON.parse(Run(command, args));
    assert.ok(archive.files.some((_file) => _file.path === "src/core.mjs"));
    for (const file of ["examples/rotation.mjs", "examples/rotation-demo.mjs"]) assert.ok(archive.files.some((_file) => _file.path === file));
    assert.equal(JSON.parse(Run(process.execPath, ["examples/rotation-demo.mjs"])).verified, true);
    assert.ok(archive.files.some((_file) => _file.path === "python/aigcf/challenge.py"));
    for (const name of ["LICENSE", "RIGHTS.md", "THIRD_PARTY_NOTICES.md", "python/LICENSE", "python/RIGHTS.md", "python/THIRD_PARTY_NOTICES.md", "licenses/ws.LICENSE", "AI_POLICY.json", "TDM_POLICY.md", "python/AI_POLICY.json", "python/TDM_POLICY.md"]) {
        assert.ok(archive.files.some((_file) => _file.path === name));
    }
    assert.ok(archive.files.every((_file) => /^(examples\/(?:rotation(?:-demo)?|grid)\.mjs$|schemas\/(?:game-profile.schema|capabilities.schema|requirements.schema|grid-navigation.profile|grid-conformance)\.json$|src\/|python\/|licenses\/ws\.LICENSE$|dev\/pilots\/bolo-learning\/(policy|observation)\.mjs$|package\.json$|README\.md$|LICENSE$|RIGHTS\.md$|THIRD_PARTY_NOTICES\.md$|AI_POLICY\.json$|TDM_POLICY\.md$)/.test(_file.path)));
    assert.ok(archive.files.every((_file) => !/(__pycache__|\.pyc$|internal|\.local)/.test(_file.path)));
});

test("Python legal copies match their canonical sources and ws attribution matches the installed dependency", () => {
    const read = (_file) => readFileSync(new URL("../../" + _file, import.meta.url), "utf8").replaceAll("\r", "");
    for (const file of ["LICENSE", "RIGHTS.md", "AI_POLICY.json", "TDM_POLICY.md"]) assert.equal(read("python/" + file), read(file));
    assert.equal(read("licenses/ws.LICENSE"), read("node_modules/ws/LICENSE"));
});

test("optional extended contracts preserve base permissions and accept host identities", async () => {
    const extended = contract({ ...DESCRIPTOR, timing: true });
    assert.ok(CourseChallenge.prototype instanceof Challenge);
    assert.deepEqual(extended.registry.step.requires, ["simulation"]);
    assert.deepEqual(extended.registry.record.requires, ["statistics", "play"]);
    const match = matchContract({ enum: ["move", "wait"] }, "steps", { title: "Independent fixture", prefix: "fixture" });
    assert.equal(match.api.info.title, "Independent fixture");
    assert.ok(match.tools.every((_tool) => _tool.name.startsWith("fixture_")));
    await assert.rejects(new Rankings("http://127.0.0.1:1").request({}, new AbortController().signal), /ranking_credentials_missing/);
    verifyClock({ clock: "realtime", category: "bot" }, 10, [{ ticks: 2 }], [{ ticks: 2, elapsedMs: 200, maxGap: 0, maxBacklog: 1, maxDelayMs: 0, longGaps: 0 }]);
});
