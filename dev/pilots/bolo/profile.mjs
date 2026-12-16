import { validateValue } from "../../../src/gate.mjs";

const NUMBER = { type: "number" };
const _Object = (_properties) => ({ type: "object", properties: _properties, required: Object.keys(_properties), additionalProperties: false });
export const OBSERVATION_SCHEMA = _Object({
    schema: { const: "bolo-tracking-observation/1" }, tick: { type: "integer", minimum: 0 },
    ball: _Object({ x: NUMBER, y: NUMBER, vx: NUMBER, vy: NUMBER }), paddle: _Object({ x: NUMBER, y: NUMBER })
});
export const ACTION_SCHEMA = _Object({ ticks: { const: 4 }, dx: { type: "integer", minimum: -16, maximum: 16 }, dy: { type: "integer", minimum: -16, maximum: 16 } });

export function Observe(_game) {
    const { ball, paddle } = _game.research();
    const observation = {
        schema: "bolo-tracking-observation/1", tick: _game.state().tick,
        ball: { x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy }, paddle: { x: paddle.x, y: paddle.y }
    };
    validateValue(observation, OBSERVATION_SCHEMA);
    return observation;
}
export function ValidateAction(_action) { validateValue(_action, ACTION_SCHEMA); }
