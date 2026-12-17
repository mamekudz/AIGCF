import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { GRID_CONFORMANCE, GridReference } from "../../examples/grid.mjs";
import { CheckUnityData, UNITY_PACKAGE } from "../tools/unity.mjs";

test("Unity and JavaScript consume identical versioned grid conformance data", () => {
    CheckUnityData();
    const vector = JSON.parse(readFileSync(resolve(UNITY_PACKAGE, "Runtime/Data/grid-conformance.json")));
    assert.deepEqual(vector, GRID_CONFORMANCE);
    const game = new GridReference();
    assert.deepEqual(game.Observe(), vector.initial);
    for (const action of vector.invalidActions) assert.throws(() => game.Apply(action));
    for (const action of vector.actions) game.Apply(action);
    assert.deepEqual(game.Result(), vector.result);
    assert.throws(() => game.Apply(vector.limit.action), /episode_finished/);
    game.Reset(); game.Apply(vector.boundary.action);
    assert.deepEqual(game.Observe().position, vector.boundary.position);
    game.Reset();
    for (let tick = 0; tick < vector.limit.count; tick++) game.Apply(vector.limit.action);
    assert.deepEqual(game.Result(), vector.limit.result);
});

test("Unity package retains scene references and unique asset identities", () => {
    const guids = new Set();
    function Visit(_directory) {
        for (const entry of readdirSync(_directory, { withFileTypes: true })) {
            const file = resolve(_directory, entry.name);
            if (entry.isDirectory()) Visit(file);
            else if (file.endsWith(".meta")) {
                const guid = readFileSync(file, "utf8").match(/^guid: ([a-f0-9]{32})$/m)?.[1];
                assert.ok(guid, file); assert.ok(!guids.has(guid), "duplicate GUID " + file); guids.add(guid);
            }
        }
    }
    Visit(UNITY_PACKAGE);
    const scene = readFileSync(resolve(UNITY_PACKAGE, "Samples~/Grid/Grid.unity"), "utf8");
    const builtins = new Set(["00000000000000000000000000000000", "0000000000000000f000000000000000", "0000000000000000e000000000000000"]);
    for (const guid of [...scene.matchAll(/guid: ([a-f0-9]{32})/g)].map((_match) => _match[1])) assert.ok(guids.has(guid) || builtins.has(guid), guid);
    assert.match(scene, /Profile: \{fileID: 4900000/);
});
