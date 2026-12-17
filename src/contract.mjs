import { check } from "./validation.mjs";
import { version } from "./protocol-version.mjs";
const STRING = {
        type: "string",
    },
    INTEGER = {
        type: "integer",
    },
    _Object = (_properties, _required = Object.keys(_properties)) => ({
        type: "object",
        properties: _properties,
        required: _required,
        additionalProperties: false,
    });
const _Array = (_items) => ({
    type: "array",
    items: _items,
});
export function contract(_descriptor) {
    check(!_descriptor.heatmap, "unsupported_extension");
    const agent = _Object(
        {
            botVersion: STRING,
            rulesVersion: STRING,
            method: {
                enum: ["direct", "generated", "classical", "neural", "sequence"],
            },
            sourceGame: STRING,
            trainingSet: STRING,
            checkpoint: STRING,
            software: STRING,
            softwareVersion: STRING,
            hardware: STRING,
            trainingRuns: {
                ...INTEGER,
                minimum: 0,
            },
            latencyMs: {
                type: "number",
                minimum: 0,
            },
            model: STRING,
            modelVersion: STRING,
            knowledge: STRING,
            tools: STRING,
            architecture: STRING,
            study: {
                enum: ["cold", "retry", "curriculum", "transfer"],
            },
            tokens: {
                type: "number",
                minimum: 0,
            },
            computeSeconds: {
                type: "number",
                minimum: 0,
            },
            costUSD: {
                type: "number",
                minimum: 0,
            },
        },
        [],
    );
    const create = _Object(
        {
            clock: {
                enum: _descriptor.realtime ? ["steps", "realtime"] : ["steps"],
            },
            participant: {
                enum: ["human", "assisted", "direct", "bot", "generated", "open"],
            },
            game: STRING,
            generation: STRING,
            discipline: {
                enum: ["solve", "simulation-time"],
            },
            control: {
                enum: ["reactive", "precomputed"],
            },
            policy: {
                enum: ["first", "practice", "optimized"],
            },
            bank: STRING,
            platform: STRING,
            level: {
                ...INTEGER,
                minimum: 1,
            },
            mode: {
                enum: ["human", "reasoning", "research", "development", "assisted"],
            },
            seed: {
                ...INTEGER,
                minimum: 0,
                maximum: 4294967295,
            },
            agent,
        },
        ["bank", "platform", "level", "mode", "seed"],
    );
    const inputs = _descriptor.inputs;
    const status = {
            enum: ["running", "lost", "won"],
        },
        state = {
            tick: INTEGER,
            status,
        };
    const result = {
        metrics: {
            type: "object",
        },
        bestTicks: {
            type: ["integer", "null"],
        },
        solved: {
            type: "boolean",
        },
        attempts: INTEGER,
        lives: INTEGER,
        ticks: INTEGER,
        simulatedMs: INTEGER,
        inputs: INTEGER,
        observations: INTEGER,
        history: _Array(
            _Object({
                ticks: INTEGER,
                lives: INTEGER,
                status,
                inputs: INTEGER,
                observations: INTEGER,
            }),
        ),
    };
    const event = _Object(
        {
            source: STRING,
            profile: STRING,
            engine: STRING,
            benchmark: STRING,
            botVersion: STRING,
            op: {
                enum: ["observe", "step", "reset"],
            },
            tick: INTEGER,
            atMs: INTEGER,
            inputs,
            digest: STRING,
        },
        ["op", "tick", "atMs", "source", "profile", "engine", "benchmark", "botVersion"],
    );
    const replay = _Object({
        version: STRING,
        division: _Object({
            game: STRING,
            scoring: STRING,
            generation: STRING,
            variant: STRING,
            bank: STRING,
            platform: STRING,
            level: INTEGER,
            landscape: STRING,
            seed: INTEGER,
            engine: STRING,
            benchmark: STRING,
            renderer: STRING,
            category: STRING,
            mode: STRING,
            clock: STRING,
            split: STRING,
            discipline: STRING,
            policy: STRING,
            control: STRING,
            study: STRING,
        }),
        spec: create,
        log: _Array(event),
        result: _Object(result),
        elapsedMs: INTEGER,
        final: STRING,
    });
    // Optional adapter-owned analog envelope; historical replay divisions remain valid.
    replay.properties.division.properties.inputProfile = _Object({
        id: STRING, kind: STRING, factor: { type: "number", minimum: 0, maximum: 4 },
        parameters: { type: "object" },
    });
    const base = "/sessions/{id}";
    const operations = {
        report: [
            "post",
            "/report",
            "Verify a public AI practice replay and report all attempts. No official ranking.",
            _Object({
                replay,
            }),
            _Object({
                format: STRING,
                verification: {
                    const: "local-replay",
                },
                official: {
                    const: false,
                },
                conditions: {
                    type: "object",
                },
                declaredAgent: agent,
                replayDigest: STRING,
                result: _Object(result),
            }),
        ],
        predict: [
            "post",
            base + "/predict",
            "Branch from current progress in a private copy. No changes to the live run.",
            _Object({
                inputs,
            }),
            _Object(
                {
                    ...state,
                    png: STRING,
                    grid: _Array(_Array(_Array(INTEGER))),
                    control: { type: "object" },
                    research: {
                        type: "object",
                    },
                },
                ["tick", "status"],
            ),
        ],
        capabilities: [
            "get",
            "/capabilities",
            "Discover generation, control scheme, clocks, resolution, access modes and budgets.",
            _Object({}),
            {
                type: "object",
            },
        ],
        catalog: [
            "get",
            "/catalog",
            "List public banks, platform IDs and level numbers.",
            _Object({}),
            _Object({
                version: STRING,
                engine: STRING,
                profiles: _Array(
                    _Object({
                        bank: STRING,
                        variant: STRING,
                        platforms: _Array(STRING),
                        levels: _Array(INTEGER),
                    }),
                ),
            }),
        ],
        create: [
            "post",
            "/sessions",
            _descriptor.realtime
                ? "Start a seeded session. Optional realtime clock requires simulation permission and practice policy. Default: steps."
                : "Start a seeded step-based session.",
            create,
            _Object({
                id: STRING,
                ...state,
                hz: {
                    type: "number",
                },
                mode: STRING,
            }),
        ],
        observe: [
            "post",
            base + "/observe",
            "Read a PNG or a pixel-derived grid without advancing time.",
            _Object({}),
            _Object(
                {
                    ...state,
                    png: {
                        ...STRING,
                        contentEncoding: "base64",
                    },
                    grid: _Array(_Array(_Array(INTEGER))),
                    control: { type: "object" },
                    research: {
                        type: "object",
                    },
                },
                ["tick", "status"],
            ),
        ],
        step: [
            "post",
            base + "/step",
            _descriptor.step +
                (_descriptor.realtime
                    ? " In real time enqueue controls without advancing the clock. queuedUntil is exclusive."
                    : ""),
            _Object(
                {
                    inputs,
                    atTick: {
                        ...INTEGER,
                        minimum: 0,
                    },
                },
                ["inputs"],
            ),
            _Object(
                {
                    ...state,
                    queuedUntil: INTEGER,
                },
                ["tick", "status"],
            ),
        ],
        reset: [
            "post",
            base + "/reset",
            "Restart the same level and seed, retaining attempt history.",
            _Object({}),
            _Object(state),
        ],
        result: [
            "get",
            base + "/result",
            "Read aggregate measurements including all attempts.",
            _Object({}),
            _Object({
                ...result,
                elapsedMs: INTEGER,
            }),
        ],
        export: [
            "get",
            base + "/export",
            "Export the complete input log and observation digests.",
            _Object({}),
            replay,
        ],
        verify: [
            "post",
            "/verify",
            "Re-run a replay in an isolated session. This does not certify the agent.",
            _Object({
                replay,
            }),
            _Object({
                valid: {
                    type: "boolean",
                },
                computed: _Object(result),
            }),
        ],
        close: [
            "delete",
            base,
            "Release a session. Export first.",
            _Object({}),
            _Object({
                closed: {
                    const: true,
                },
            }),
        ],
    };
    if (_descriptor.timing)
        operations.timing = [
            "get",
            base + "/timing",
            "Read simulation time, monotonic elapsed time and clock diagnostics.",
            _Object({}),
            {
                type: "object",
                required: [
                    "division",
                    "hz",
                    "ticks",
                    "simulatedMs",
                    "history",
                    "realMs",
                    "attemptRealMs",
                    "events",
                    "course",
                ],
                properties: {
                    division: {
                        type: "object",
                    },
                    hz: {
                        type: "number",
                        minimum: 0,
                    },
                    ticks: INTEGER,
                    simulatedMs: {
                        type: "number",
                        minimum: 0,
                    },
                    history: result.history,
                    realMs: {
                        type: "number",
                        minimum: 0,
                    },
                    attemptRealMs: _Array({
                        type: "number",
                        minimum: 0,
                    }),
                    events: _Array({
                        type: "object",
                    }),
                    course: {
                        const: null,
                    },
                    realtime: {
                        type: "object",
                    },
                    clockAttempts: _Array({
                        type: "object",
                    }),
                },
            },
        ];
    return _Emit(_descriptor, operations, create.properties.mode.enum);
}
function _Emit(_descriptor, _operations, _profilesDefault) {
    const content = (_schema) => ({
        "application/json": {
            schema: _schema,
        },
    });
    const api = {
        openapi: "3.1.1",
        info: {
            title: _descriptor.title,
            version,
        },
        servers: [
            {
                url: "/v1",
            },
        ],
        paths: {},
    };
    const tools = [],
        registry = {};
    const meta = {
        timing: ["statistics", "read"],
        capabilities: ["observe", "read"],
        catalog: ["observe", "read"],
        create: ["play", "state"],
        observe: ["observe", "read"],
        step: ["simulation", "state"],
        reset: ["play", "destructive"],
        result: ["statistics", "read"],
        export: ["replays", "read"],
        verify: ["replays", "compute"],
        report: ["replays", "compute"],
        predict: ["prediction", "compute"],
        close: ["play", "destructive"],
    };
    for (const [op, [method, path, description, input, output]] of Object.entries(_operations)) {
        const session = path.includes("{id}");
        const parameters = session
            ? [
                  {
                      in: "path",
                      name: "id",
                      required: true,
                      schema: STRING,
                  },
              ]
            : [];
        const [group, risk] = meta[op];
        const profiles =
            op === "report"
                ? ["human", "reasoning"]
                : op === "predict"
                  ? ["research", "development"]
                  : _profilesDefault;
        const args = session
            ? _Object(
                  {
                      id: STRING,
                      ...input.properties,
                  },
                  ["id", ...input.required],
              )
            : input;
        const permission = {
            group,
            risk,
            profiles,
            version,
            undo: false,
            requires: [group],
        };
        if (op === "predict") permission.requires.push("simulation", "observe");
        if (op === "verify" || op === "report") permission.requires.push("simulation", "statistics", "observe", "play");
        if (op === "export") permission.requires.push("statistics", "observe");
        registry[op] = {
            name: op,
            method,
            path,
            description,
            ...permission,
            args,
            output,
        };
        const item = {
            operationId: op,
            description,
            parameters,
            "x-command": permission,
            responses: {
                200: {
                    description: "OK",
                    content: content(output),
                },
                400: {
                    description: "Invalid request",
                    content: content(
                        _Object({
                            error: STRING,
                        }),
                    ),
                },
                500: {
                    description: "Engine error",
                },
            },
        };
        if (method === "post")
            item.requestBody = {
                required: input.required.length > 0,
                content: content(input),
            };
        api.paths[path] = {
            ...api.paths[path],
            [method]: item,
        };
        tools.push({
            name: _descriptor.prefix + "_" + op,
            description:
                description +
                " Group: " +
                group +
                ". Requires: " +
                permission.requires.join(", ") +
                ". Profiles: " +
                profiles.join(", ") +
                ". Risk: " +
                risk +
                ".",
            inputSchema: args,
        });
    }
    return {
        api,
        tools,
        registry,
    };
}
