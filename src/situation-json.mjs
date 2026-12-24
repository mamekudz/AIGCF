import { check } from "./validation.mjs";

// Parse untrusted JSON without losing duplicate keys or accepting non-finite numbers.
export function ParseSituationJson(_input, _maximum) {
    check(typeof _input === "string" || _input instanceof Uint8Array, "invalid_situation_json");
    const bytes = typeof _input === "string" ? Buffer.from(_input, "utf8") : _input;
    check(bytes.byteLength <= _maximum, "situation_limit");
    check(!(bytes[0] === 239 && bytes[1] === 187 && bytes[2] === 191), "invalid_situation_json");
    let text;
    try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
    catch { check(false, "invalid_situation_json"); }
    let position = 0;
    const fail = () => check(false, "invalid_situation_json");
    const space = () => { while (/[\x20\t\r\n]/.test(text[position] ?? "x")) position++; };
    function StringValue() {
        const start = position++;
        while (position < text.length) {
            const char = text[position++];
            if (char === "\\") position++;
            else if (char === '"') {
                try { return JSON.parse(text.slice(start, position)); }
                catch { fail(); }
            }
        }
        fail();
    }
    function Value(_depth) {
        check(_depth <= 64, "situation_limit");
        space();
        const char = text[position];
        if (char === '"') return StringValue();
        if (char === "{" || char === "[") {
            const object = char === "{";
            const result = object ? {} : [];
            const keys = new Set();
            const end = object ? "}" : "]";
            position++;
            space();
            if (text[position] === end) { position++; return result; }
            while (position < text.length) {
                space();
                let key;
                if (object) {
                    if (text[position] !== '"') fail();
                    key = StringValue();
                    check(!keys.has(key), "invalid_situation_json");
                    keys.add(key);
                    space();
                    if (text[position++] !== ":") fail();
                }
                const value = Value(_depth + 1);
                if (object) Object.defineProperty(result, key, { value, enumerable: true, writable: true, configurable: true });
                else result.push(value);
                space();
                const separator = text[position++];
                if (separator === end) return result;
                if (separator !== ",") fail();
            }
            fail();
        }
        const match = /^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(text.slice(position));
        if (!match) fail();
        position += match[0].length;
        const value = JSON.parse(match[0]);
        check(typeof value !== "number" || Number.isFinite(value), "invalid_situation_json");
        check(typeof value !== "number" || !Number.isInteger(value) || Number.isSafeInteger(value), "invalid_situation_json");
        return value;
    }
    const result = Value(0);
    space();
    check(position === text.length, "invalid_situation_json");
    return result;
}
