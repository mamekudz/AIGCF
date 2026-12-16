// Runtime-neutral validation shared by adapters, contracts and the simulation clock.
export class Invalid extends Error {}
export function check(_ok, _message = "invalid_request") {
    if (!_ok) throw new Invalid(_message);
}
export const integer = (_value, _minimum, _maximum) =>
    Number.isInteger(_value) && _value >= _minimum && _value <= _maximum;
export function fields(_object, _keys) {
    check(
        _object &&
            typeof _object === "object" &&
            !Array.isArray(_object) &&
            Object.keys(_object).every((_key) => _keys.includes(_key)),
    );
}
