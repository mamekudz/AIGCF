import { createInterface } from "node:readline";
import { Invalid } from "./protocol.mjs";
import PACKAGE from "../package.json" with { type: "json" };
export async function stdio({
    challenge: _challenge,
    prefix: _prefix,
    serverVersion: _serverVersion = PACKAGE.version,
    tools: _tools,
    resources: _resources = [],
    prompts: _prompts = [],
    input: _input = process.stdin,
    output: _output = process.stdout,
}) {
    const _Text = (_value) => ({
        type: "text",
        text: JSON.stringify(_value),
    });
    async function _Handle(_method, _p = {}) {
        switch (_method) {
            case "initialize":
                return {
                    protocolVersion: ["2024-11-05", "2025-03-26", "2025-06-18", "2025-11-25"].includes(
                        _p.protocolVersion,
                    )
                        ? _p.protocolVersion
                        : "2025-11-25",
                    serverInfo: {
                        name: _prefix + "-ai-challenge",
                        version: _serverVersion,
                    },
                    capabilities: {
                        tools: {},
                        resources: {},
                        prompts: {},
                    },
                };
            case "ping":
                return {};
            case "tools/list":
                return {
                    tools: _tools,
                };
            case "resources/list":
                return {
                    resources: _resources.map(({ text: _text, ..._rest }) => _rest),
                };
            case "resources/read": {
                const item = _resources.find((_r) => _r.uri === _p.uri);
                if (!item) throw new Invalid("unknown_resource");
                const { uri, mimeType, text } = item;
                return {
                    contents: [
                        {
                            uri,
                            mimeType,
                            text,
                        },
                    ],
                };
            }
            case "prompts/list":
                return {
                    prompts: _prompts,
                };
            case "prompts/get": {
                const prompt = _prompts.find((_r) => _r.name === _p.name);
                if (!prompt) throw new Invalid("unknown_prompt");
                return {
                    messages: [
                        {
                            role: "user",
                            content: {
                                type: "text",
                                text: prompt.description,
                            },
                        },
                    ],
                };
            }
            case "tools/call": {
                if (!_tools.some((_t) => _t.name === _p.name)) throw new Invalid("unknown_tool");
                try {
                    const result = await _challenge.dispatch(_p.name.slice(_prefix.length + 1), _p.arguments);
                    const { png, ...details } = result;
                    const content = [_Text(details)];
                    if (png)
                        content.push({
                            type: "image",
                            mimeType: "image/png",
                            data: png,
                        });
                    return {
                        content,
                        structuredContent: details,
                    };
                } catch (e) {
                    return {
                        isError: true,
                        content: [
                            _Text({
                                error: e instanceof Invalid ? e.message : "engine_error",
                            }),
                        ],
                    };
                }
            }
            default:
                throw new Invalid("method_not_found");
        }
    }
    const lines = createInterface({
        input: _input,
        crlfDelay: Infinity,
    });
    let outputFailure;
    const _OutputError = (_error) => {
        outputFailure = _error;
        lines.close();
    };
    _output.on("error", _OutputError);
    try {
        for await (const line of lines) {
            let req, answer;
            try {
                if (Buffer.byteLength(line) > 4 * 1024 * 1024) throw new Invalid("invalid_request");
                req = JSON.parse(line);
                if (req?.jsonrpc !== "2.0" || typeof req.method !== "string") throw new Invalid("invalid_request");
                if (
                    req.params !== undefined &&
                    (!req.params || typeof req.params !== "object" || Array.isArray(req.params))
                )
                    throw new Invalid("invalid_request");
                if (!("id" in req)) continue;
                if (
                    req.id !== null &&
                    typeof req.id !== "string" &&
                    !(typeof req.id === "number" && Number.isFinite(req.id))
                )
                    throw new Invalid("invalid_request");
                answer = {
                    result: await _Handle(req.method, req.params),
                };
            } catch (e) {
                const code =
                    e instanceof SyntaxError
                        ? -32700
                        : e.message === "method_not_found"
                          ? -32601
                          : e.message === "invalid_request"
                            ? -32600
                            : -32602;
                answer = {
                    error: {
                        code,
                        message: e instanceof Invalid ? e.message : "Invalid request",
                    },
                };
            }
            const id = typeof req?.id === "string" || typeof req?.id === "number" ? req.id : null;
            await new Promise((_resolve, _reject) =>
                _output.write(
                    JSON.stringify({
                        jsonrpc: "2.0",
                        id,
                        ...answer,
                    }) + "\n",
                    (_error) => (_error ? _reject(_error) : _resolve()),
                ),
            );
        }
        if (outputFailure) throw outputFailure;
    } finally {
        lines.close();
        try {
            await _challenge.close();
        } finally {
            _output.off("error", _OutputError);
        }
    }
}
