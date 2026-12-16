import test from "node:test";
import assert from "node:assert/strict";
import { createInterface } from "node:readline";
import { PassThrough } from "node:stream";
import { once } from "node:events";
import WebSocket from "ws";
import { Listen, Gate, GROUPS, Contract, Proxy, Stdio } from "aigcf";
import { Rotation, DESCRIPTOR } from "./fixtures/rotation.mjs";
import { PythonProcess, PythonResult } from "./fixtures/python-process.mjs";
import { Version } from "../tools/core.mjs";

async function _Setup(_test) {
    class ImageRotation extends Rotation {
        async open() {
            const driver = await super.open();
            const call = driver.call.bind(driver);
            driver.call = async (_op, _input) => {
                const result = await call(_op, _input);
                if (_op === "observe")
                    result.png =
                        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=";
                return result;
            };
            return driver;
        }
    }
    const adapter = new ImageRotation();
    const contract = Contract({ ...DESCRIPTOR, timing: true });
    const service = await Listen({
        adapter,
        api: contract.api,
        gate: new Gate(contract.registry, { enabled: GROUPS }),
    });
    _test.after(() => service.close());
    return { ...service, ...contract, adapter };
}

test("Python standard-library client exercises the generated REST contract", { timeout: 20000 }, async (_test) => {
    const service = await _Setup(_test);
    const child = PythonProcess(service.url, "suite", [Version()]);
    _test.after(() => child.kill());
    const result = await PythonResult(child);
    assert.match(result.errors, /Ran 7 tests/);
    assert.match(result.errors, /\bOK\b/);
    assert.equal(service.adapter.opened, service.adapter.closed);
});

for (const transport of ["ws", "mcp"]) {
    test("Python session shares state with " + transport, { timeout: 10000 }, async (_test) => {
        const service = await _Setup(_test);
        const child = PythonProcess(service.url, "handoff");
        _test.after(() => child.kill());
        const result = PythonResult(child);
        const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
        const first = await Promise.race([
            lines.next(),
            result.then(() => {
                throw new Error("Python ended before creating a session");
            }),
        ]);
        const { id } = JSON.parse(first.value);
        if (transport === "ws") {
            const peer = new WebSocket(service.url.replace("http", "ws") + "/ws");
            _test.after(() => peer.terminate());
            await once(peer, "open");
            const message = once(peer, "message");
            peer.send(JSON.stringify({ id: 1, op: "step", args: { id, inputs: [{ rotate: 1, ticks: 1 }] } }));
            assert.equal(JSON.parse((await message)[0]).result.status, "won");
            peer.close();
        } else {
            const input = new PassThrough();
            const output = new PassThrough();
            let response = "";
            output.on("data", (_chunk) => (response += _chunk));
            const running = Stdio({
                challenge: Proxy(Number(new URL(service.url).port)),
                prefix: DESCRIPTOR.prefix,
                tools: service.tools,
                input,
                output,
            });
            input.end(
                JSON.stringify({
                    jsonrpc: "2.0",
                    id: 1,
                    method: "tools/call",
                    params: { name: "rotation_step", arguments: { id, inputs: [{ rotate: 1, ticks: 1 }] } },
                }) + "\n",
            );
            await running;
            assert.equal(JSON.parse(response).result.structuredContent.status, "won");
        }
        child.stdin.end("continue\n");
        assert.match((await result).output, /python-handoff-ok/);
        assert.equal(service.adapter.opened, service.adapter.closed);
    });
}
