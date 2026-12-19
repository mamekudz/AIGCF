import test from "node:test";
import assert from "node:assert/strict";
import { CheckExtensionVersion } from "../tools/extension-version.mjs";

const RELEASE = { main: 0, minor: 1, revision: 0, info: ['Initial beta.<context="release note"/>'], date: "2026-12-16 12:00" };

test("extension version is independent and matches its own manifest", () => {
    assert.equal(CheckExtensionVersion(), "0.2.4");
    assert.equal(CheckExtensionVersion([RELEASE], { version: "0.1.0" }), "0.1.0");
    assert.throws(() => CheckExtensionVersion([RELEASE], { version: "0.16.0" }), /mismatch/);
});

test("extension releases reject duplicates, invalid Chrome versions and invalid dates", () => {
    for (const releases of [
        [], [RELEASE, RELEASE], [{ ...RELEASE, minor: 65536 }],
        [{ ...RELEASE, date: "2026-02-30 12:00" }], [{ ...RELEASE, date: "2026-12-16" }]
    ]) assert.throws(() => CheckExtensionVersion(releases, { version: "0.1.0" }));
    assert.equal(CheckExtensionVersion([{ ...RELEASE, date: "2026-12-16 12:30" }], { version: "0.1.0" }), "0.1.0");
});
