import { readFileSync } from "node:fs";
import { CreatePolicy } from "../bolo-learning/policy.mjs";
import { MODEL_OBSERVATION_SCHEMA } from "./model-profile.mjs";
import { steer } from "./rules.mjs";
import { validateValue } from "../../../src/gate.mjs";
import { OBSERVATION_SCHEMA, ValidateAction } from "../bolo/profile.mjs";

// Chrome owns this process. stdout is reserved for framed protocol messages.
const ORIGIN = process.env.AIGCF_NATIVE_ORIGIN;
if (!/^chrome-extension:\/\/[a-p]{32}\/$/.test(ORIGIN || "") || process.argv[2] !== ORIGIN) process.exit(2);
let buffer = Buffer.alloc(0), ready = false, policy = null;
function _Send(_message) {
    const body = Buffer.from(JSON.stringify(_message));
    const header = Buffer.alloc(4); header.writeUInt32LE(body.length);
    process.stdout.write(Buffer.concat([header, body]));
}
process.stdin.on("data", (_chunk) => {
    buffer = Buffer.concat([buffer, _chunk]);
    try {
        while (buffer.length >= 4) {
            const length = buffer.readUInt32LE();
            if (!length || length > 16384) throw new Error("invalid_frame");
            if (buffer.length < length + 4) break;
            const message = JSON.parse(buffer.subarray(4, length + 4).toString("utf8"));
            buffer = buffer.subarray(length + 4);
            if (!ready) {
                if (message.type !== "hello" || message.protocol !== "aigcf-bolo-native/1") throw new Error("invalid_handshake");
                if (![undefined, "rule", "model"].includes(message.agent)) throw new Error("unsupported_agent");
                policy = message.agent === "model" ? CreatePolicy(JSON.parse(readFileSync(new URL("./model.json", import.meta.url)))) : null;
                ready = true;
                _Send({ type: "ready", protocol: "aigcf-bolo-native/1", observation: policy ? "bolo-counterfactual/3" : "bolo-tracking-observation/1", agent: policy ? "counterfactual-classifier-001" : "tracking-1" });
                continue;
            }
            if (!Number.isSafeInteger(message.id) || message.id < 1 || !Number.isSafeInteger(message.generation) || message.generation < 0) throw new Error("invalid_request");
            validateValue(message.observation, policy ? MODEL_OBSERVATION_SCHEMA : OBSERVATION_SCHEMA);
            const observation = { tick: message.observation.tick, research: message.observation };
            const action = policy ? policy.Action(observation) : steer(observation);
            ValidateAction(action);
            _Send({ id: message.id, generation: message.generation, action });
        }
    } catch { process.exit(3); }
});
process.stdin.on("end", () => process.exit(buffer.length ? 3 : 0));
process.stdin.on("error", () => process.exit(3));
process.stdout.on("error", () => process.exit(3));
