import { check, integer } from "./validation.mjs";

// A small validator for the closed subset emitted by contract.mjs.
export function validateValue(_value, _s) {
    if (_s.enum) check(_s.enum.includes(_value));
    if (Object.hasOwn(_s, "const")) check(_s.const === _value);
    if (Array.isArray(_s.type)) {
        if (_value === null && _s.type.includes("null")) return;
        return validateValue(_value, {
            ..._s,
            type: _s.type[0],
        });
    }
    switch (_s.type) {
        case "object":
            check(_value && typeof _value === "object" && !Array.isArray(_value));
            for (const k of _s.required || []) check(Object.hasOwn(_value, k));
            for (const [k, v] of Object.entries(_value)) {
                if (Object.hasOwn(_s.properties || {}, k)) validateValue(v, _s.properties[k]);
                else check(_s.additionalProperties !== false);
            }
            break;
        case "array":
            check(
                Array.isArray(_value) &&
                    _value.length >= (_s.minItems ?? 0) &&
                    _value.length <= (_s.maxItems ?? Infinity),
            );
            if (_s.items) for (const v of _value) validateValue(v, _s.items);
            break;
        case "integer":
            check(integer(_value, _s.minimum ?? Number.MIN_SAFE_INTEGER, _s.maximum ?? Number.MAX_SAFE_INTEGER));
            break;
        case "number":
            check(Number.isFinite(_value) && _value >= (_s.minimum ?? -Infinity) && _value <= (_s.maximum ?? Infinity));
            break;
        case "string":
        case "boolean":
            check(typeof _value === _s.type);
            break;
        case undefined:
            check(_s.enum || Object.hasOwn(_s, "const"));
            break;
        default:
            check(false, "unsupported_schema");
    }
}
export const groups = [
    "observe",
    "play",
    "interaction",
    "simulation",
    "prediction",
    "replays",
    "statistics",
    "research",
    "development",
    "assisted",
];
export const practice = ["observe", "play", "interaction", "simulation", "replays", "statistics", "assisted"];
export class Gate {
    #allowed = new Set();
    #epoch = 0;
    #sealed;
    constructor(_registry, { enabled: _enabled = [], fixedProfile: _fixedProfile } = {}) {
        this.registry = _registry;
        this.#sealed = _fixedProfile;
        for (const g of _enabled) if (groups.includes(g)) this.#allowed.add(g);
        this.activity = [];
        this.current = null;
        this.clients = new Map();
        this.listeners = new Set();
    }
    get epoch() {
        return this.#epoch;
    }
    has(_group) {
        return this.#allowed.has(_group);
    }
    change(_group, _on) {
        check(groups.includes(_group), "unknown_group");
        check(!this.#sealed, "sealed_profile");
        if (_on) this.#allowed.add(_group);
        else if (this.#allowed.delete(_group)) this.revoke();
    }
    stop() {
        this.#allowed.clear();
        this.revoke();
    }
    revoke() {
        this.#epoch++;
        for (const fn of this.listeners) fn();
    }
    snapshot() {
        return {
            groups: [...this.#allowed],
            fixed: !!this.#sealed,
            clients: [...this.clients.values()],
            current: this.current,
            activity: this.activity.slice(-15).reverse(),
        };
    }
    log(_op, _source, _status) {
        this.activity.push({
            time: new Date().toISOString(),
            op: _op,
            source: _source,
            status: _status,
        });
        if (this.activity.length > 128) this.activity.shift();
    }
    authorize(_op, _args, _mode, _epoch) {
        check(_epoch === this.epoch, "revoked");
        check(typeof _op === "string" && Object.hasOwn(this.registry, _op), "unknown_command");
        if (_op === "heatmap") check(!this.#sealed, "sealed_profile");
        if (_op === "create" && _args?.clock === "realtime") check(this.has("simulation"), "group_disabled");
        const entry = this.registry[_op];
        check(
            entry.requires.every((_g) => this.has(_g)),
            "group_disabled",
        );
        if (_mode) {
            check(entry.profiles.includes(_mode) && (!this.#sealed || _mode === this.#sealed), "profile_denied");
            if (["research", "development", "assisted"].includes(_mode)) check(this.has(_mode), "profile_denied");
        }
        validateValue(_args, entry.args);
        if (["step", "predict"].includes(_op) && _args.inputs.some((_x) => _x.key || _x.button))
            check(this.has("interaction"), "interaction_disabled");
        if ((_op === "verify" || _op === "report" || _op === "heatmap") && !this.has("interaction"))
            check(!_args.replay.log.some((_e) => _e.inputs?.some((_x) => _x.key || _x.button)), "interaction_disabled");
    }
}
