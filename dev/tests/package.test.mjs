import test from "node:test";
import assert from "node:assert/strict";
import { ReadJson, Run } from "../tools/core.mjs";
import { contract, matchContract } from "../../src/extended-contract.mjs";
import { DESCRIPTOR } from "./fixtures/rotation.mjs";
import { CourseChallenge } from "../../src/course-challenge.mjs";
import { Challenge } from "../../src/core.mjs";
import { Rankings } from "../../src/rankings.mjs";
import { verifyClock } from "../../src/courses.mjs";

test("package exports resolve and the installable archive excludes local data, tools and branding", async () => {
    const manifest = ReadJson("package.json");
    for (const name of Object.keys(manifest.exports)) await import(name === "." ? "aigcf" : "aigcf" + name.slice(1));
    const npm = process.platform === "win32" ? "npm.cmd" : "npm";
    const command = process.platform === "win32" ? "cmd.exe" : npm;
    const args = process.platform === "win32" ? ["/d", "/c", "npm.cmd pack --dry-run --json --ignore-scripts"] : ["pack", "--dry-run", "--json", "--ignore-scripts"];
    const [archive] = JSON.parse(Run(command, args));
    assert.ok(archive.files.some((_file) => _file.path === "src/core.mjs"));
    assert.ok(archive.files.some((_file) => _file.path === "python/aigcf/challenge.py"));
    assert.ok(archive.files.every((_file) => /^(src\/|python\/|package.json$|README.md$)/.test(_file.path)));
    assert.ok(archive.files.every((_file) => !/(__pycache__|\.pyc$|internal|\.local)/.test(_file.path)));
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
