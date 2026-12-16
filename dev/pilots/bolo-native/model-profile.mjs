import { OBSERVATION_SCHEMA } from '../bolo/profile.mjs';
export const MODEL_OBSERVATION_SCHEMA = structuredClone(OBSERVATION_SCHEMA);
const properties = MODEL_OBSERVATION_SCHEMA.properties;
properties.schema = { const: 'bolo-counterfactual/3' };
properties.clearance = { type: 'array', minItems: 8, maxItems: 8, items: { type: 'number', minimum: 0, maximum: 96 } };
properties.stall = { type: 'object', additionalProperties: false, required: ['ballStillTicks', 'noProgressTicks', 'blocked'], properties: { ballStillTicks: { type: 'integer', minimum: 0 }, noProgressTicks: { type: 'integer', minimum: 0 }, blocked: { type: 'boolean' } } };
properties.motion = { type: 'object', additionalProperties: false, required: ['vx','vy','friction','gravityX','gravityY'], properties: Object.fromEntries(['vx','vy','friction','gravityX','gravityY'].map((_key) => [_key, { type: 'number' }])) };
MODEL_OBSERVATION_SCHEMA.required = Object.keys(properties);
