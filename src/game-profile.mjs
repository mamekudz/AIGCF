import { check, fields, integer } from "./validation.mjs";
import { validateValue } from "./gate.mjs";

export const GAME_PROFILE_VERSION = "aigcf-game/1";
const TEXT = { type: "string" }, BOOL = { type: "boolean" };
const _Object = (_properties) => ({ type: "object", properties: _properties,
    required: Object.keys(_properties), additionalProperties: false });
const _List = (_items) => ({ type: "array", items: _items, minItems: 1, maxItems: 16 });
export const CAPABILITY_SCHEMA = _Object({
    modes: _List({ enum: ["steps", "live"] }), reset: BOOL, headless: BOOL,
    players: { type: "integer", minimum: 1, maximum: 64 },
    replay: { enum: ["exact", "tolerant", "record-only"] },
    reproducibility: { enum: ["none", "environment", "cross-platform"] },
    timeAuthorities: { type: "object", properties: { steps: { const: "host" }, live: { const: "engine" } }, additionalProperties: false },
});
export const GAME_PROFILE_SCHEMA = _Object({ contract: { const: GAME_PROFILE_VERSION }, id: TEXT,
    version: { type: "integer", minimum: 1, maximum: 65535 }, seed: { enum: ["none", "optional", "required"] },
    capabilities: CAPABILITY_SCHEMA, observation: { type: "object" }, action: { type: "object" }, result: { type: "object" },
});
export const REQUIREMENTS_SCHEMA = _Object({ contract: { const: GAME_PROFILE_VERSION },
    profiles: _List(_Object({ id: TEXT, versions: _List({ type: "integer", minimum: 1, maximum: 65535 }) })),
    mode: { enum: ["steps", "live"] }, required: { type: "array", maxItems: 4, items: { enum: ["reset", "headless"] } },
    replay: { enum: ["exact", "tolerant", "record-only"] },
});

// Closed, bounded JSON-schema subset shared with the existing value validator.
export function ValidateDataSchema(_schema, _depth = 0) {
    check(_depth <= 8, "schema_depth");
    fields(_schema, ["type", "properties", "required", "additionalProperties", "items", "minItems", "maxItems", "minimum", "maximum", "enum", "x-unit"]);
    check(["object", "array", "integer", "number", "string", "boolean"].includes(_schema.type), "schema_type");
    if (_schema["x-unit"] !== undefined) check(typeof _schema["x-unit"] === "string" && _schema["x-unit"].length <= 64, "schema_unit");
    const common = ["type", "x-unit"];
    const specific = { object: ["properties", "required", "additionalProperties"], array: ["items", "minItems", "maxItems"],
        integer: ["minimum", "maximum", "enum"], number: ["minimum", "maximum", "enum"], string: ["enum"], boolean: ["enum"] };
    check(Object.keys(_schema).every((_key) => [...common, ...specific[_schema.type]].includes(_key)), "unsupported_schema_keyword");
    if (_schema.enum) {
        check(Array.isArray(_schema.enum) && _schema.enum.length > 0 && _schema.enum.length <= 64, "schema_enum");
        for (const value of _schema.enum) validateValue(value, { type: _schema.type });
    }
    if (_schema.type === "object") {
        check(_schema.properties && typeof _schema.properties === "object" && !Array.isArray(_schema.properties), "schema_properties");
        const keys = Object.keys(_schema.properties);
        check(keys.length <= 64 && _schema.additionalProperties === false && Array.isArray(_schema.required), "schema_closed_object");
        check(new Set(_schema.required).size === _schema.required.length && _schema.required.every((_key) => keys.includes(_key)), "schema_required");
        for (const schema of Object.values(_schema.properties)) ValidateDataSchema(schema, _depth + 1);
    } else if (_schema.type === "array") {
        check(integer(_schema.minItems, 0, 4096) && integer(_schema.maxItems, _schema.minItems, 4096), "schema_array_bounds");
        ValidateDataSchema(_schema.items, _depth + 1);
    } else if (["integer", "number"].includes(_schema.type)) {
        check(Number.isFinite(_schema.minimum) && Number.isFinite(_schema.maximum) && _schema.minimum <= _schema.maximum, "schema_numeric_bounds");
    } else if (_schema.type === "string") check(_schema.enum?.every((_value) => _value.length <= 128), "schema_string_enum");
}

export function ValidateGameProfile(_profile) {
    validateValue(_profile, GAME_PROFILE_SCHEMA);
    check(/^[a-z][a-z0-9._-]{0,63}$/.test(_profile.id), "invalid_profile_id");
    const capabilities = _profile.capabilities;
    check(new Set(capabilities.modes).size === capabilities.modes.length, "duplicate_mode");
    check(Object.keys(capabilities.timeAuthorities).length === capabilities.modes.length &&
        capabilities.modes.every((_mode) => Object.hasOwn(capabilities.timeAuthorities, _mode)), "time_authority_mismatch");
    check(capabilities.replay !== "exact" || capabilities.reproducibility !== "none", "unsupported_exact_replay");
    for (const key of ["observation", "action", "result"]) ValidateDataSchema(_profile[key]);
    return _profile;
}

export function NegotiateProfile(_offers, _requirements) {
    validateValue(_requirements, REQUIREMENTS_SCHEMA);
    check(Array.isArray(_offers) && _offers.length > 0 && _offers.length <= 16, "invalid_profile_offers");
    _offers.forEach(ValidateGameProfile);
    check(new Set(_offers.map((_profile) => `${_profile.id}/${_profile.version}`)).size === _offers.length, "duplicate_profile");
    for (const request of _requirements.profiles) {
        const choices = _offers.filter((_profile) => _profile.id === request.id && request.versions.includes(_profile.version))
            .sort((_a, _b) => _b.version - _a.version);
        for (const profile of choices) {
            const caps = profile.capabilities;
            if (caps.modes.includes(_requirements.mode) && caps.replay === _requirements.replay && _requirements.required.every((_key) => caps[_key])) {
                return { profile: structuredClone(profile), mode: _requirements.mode, timeAuthority: caps.timeAuthorities[_requirements.mode] };
            }
        }
    }
    check(false, "incompatible_game_profile");
}

export function ValidateEpisode(_profile, _options = {}) {
    fields(_options, ["seed"]);
    const present = Object.hasOwn(_options, "seed");
    check(_profile.seed !== "required" || present, "seed_required");
    check(_profile.seed !== "none" || !present, "seed_not_supported");
    if (present) check(integer(_options.seed, 0, 4294967295), "invalid_seed");
}

export function ValidateProfileData(_profile, _kind, _value) {
    check(["observation", "action", "result"].includes(_kind), "invalid_profile_data");
    validateValue(_value, _profile[_kind]);
}
