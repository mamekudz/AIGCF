import { check } from "./validation.mjs";
import { validateValue } from "./gate.mjs";

export const PROCESS_PROTOCOL = "aigcf-process/1";
const TEXT = { type: "string" };
const ID = { type: "integer", minimum: 1, maximum: Number.MAX_SAFE_INTEGER };
const _Frame = (_type, _properties) => ({ type: "object", additionalProperties: false,
    properties: { type: { const: _type }, ..._properties }, required: ["type", ...Object.keys(_properties)] });
export const PROCESS_FRAMES = {
    hello: _Frame("hello", { protocol: { const: PROCESS_PROTOCOL }, profile: TEXT, session: TEXT }),
    ready: _Frame("ready", { protocol: { const: PROCESS_PROTOCOL }, profile: TEXT, session: TEXT }),
    observe: _Frame("observe", { id: ID, session: TEXT, episode: TEXT, observation: { type: "object" } }),
    action: _Frame("action", { id: ID, session: TEXT, episode: TEXT, action: { type: "object" } }),
};

export function ValidateProcessFrame(_frame) {
    check(_frame && Object.hasOwn(PROCESS_FRAMES, _frame.type), "invalid_process_frame");
    validateValue(_frame, PROCESS_FRAMES[_frame.type]);
    for (const key of ["session", "profile", "episode"]) if (Object.hasOwn(_frame, key)) {
        check(_frame[key].length > 0 && _frame[key].length <= 128, "invalid_process_identity");
    }
}
