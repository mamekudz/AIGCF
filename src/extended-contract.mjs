import { contract as SharedContract } from "./contract.mjs";
import { dimensions, periods } from "./leaderboard.mjs";
import { version } from "./protocol.mjs";
const str = {
        type: "string",
    },
    integer = {
        type: "integer",
    },
    obj = (_properties, _required = Object.keys(_properties)) => ({
        type: "object",
        properties: _properties,
        required: _required,
        additionalProperties: false,
    });
const array = (_items) => ({
    type: "array",
    items: _items,
});
export function contract(_descriptor) {
    const agent = obj(
        {
            botVersion: str,
            rulesVersion: str,
            method: {
                enum: ["direct", "generated", "classical", "neural", "sequence"],
            },
            sourceGame: str,
            trainingSet: str,
            checkpoint: str,
            software: str,
            softwareVersion: str,
            hardware: str,
            trainingRuns: {
                ...integer,
                minimum: 0,
            },
            latencyMs: {
                type: "number",
                minimum: 0,
            },
            model: str,
            modelVersion: str,
            knowledge: str,
            tools: str,
            architecture: str,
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
    const create = obj(
        {
            clock: {
                enum: ["steps", "realtime"],
            },
            participant: {
                enum: ["human", "assisted", "direct", "bot", "generated", "open"],
            },
            game: str,
            generation: str,
            discipline: {
                enum: ["solve", "simulation-time"],
            },
            control: {
                enum: ["reactive", "precomputed"],
            },
            policy: {
                enum: ["first", "practice", "optimized"],
            },
            bank: str,
            platform: str,
            level: {
                ...integer,
                minimum: 1,
            },
            mode: {
                enum: ["human", "reasoning", "research", "development", "assisted"],
            },
            seed: {
                ...integer,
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
            tick: integer,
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
        attempts: integer,
        lives: integer,
        ticks: integer,
        simulatedMs: integer,
        inputs: integer,
        observations: integer,
        history: array(
            obj({
                ticks: integer,
                lives: integer,
                status,
                inputs: integer,
                observations: integer,
            }),
        ),
    };
    const event = obj(
        {
            source: str,
            profile: str,
            engine: str,
            benchmark: str,
            botVersion: str,
            op: {
                enum: ["observe", "step", "reset"],
            },
            tick: integer,
            atMs: integer,
            inputs,
            digest: str,
        },
        ["op", "tick", "atMs", "source", "profile", "engine", "benchmark", "botVersion"],
    );
    const replay = obj({
        version: str,
        division: obj({
            game: str,
            scoring: str,
            generation: str,
            variant: str,
            bank: str,
            platform: str,
            level: integer,
            landscape: str,
            seed: integer,
            engine: str,
            benchmark: str,
            renderer: str,
            category: str,
            mode: str,
            clock: str,
            split: str,
            discipline: str,
            policy: str,
            control: str,
            study: str,
        }),
        spec: create,
        log: array(event),
        result: obj(result),
        elapsedMs: integer,
        final: str,
    });
    replay.properties.division.properties.inputProfile = obj({
        id: str, kind: str, factor: { type: "number", minimum: 0, maximum: 4 }, parameters: { type: "object" },
    });
    const base = "/sessions/{id}";
    const number = {
            type: "number",
        },
        object = {
            type: "object",
        },
        nullable = {
            type: ["object", "null"],
        };
    const mark = obj(
        {
            type: {
                enum: ["ready", "start", "split", "death", "respawn", "restart", "finish"],
            },
            tick: integer,
            attempt: integer,
            realMs: number,
            pair: integer,
        },
        ["type", "tick", "attempt", "realMs"],
    );
    const standings = obj({
        record: nullable,
        best: array(nullable),
        ideal: nullable,
        potential: nullable,
        ranking: array(object),
    });
    const course = obj({
        official: {
            const: false,
        },
        courseId: str,
        player: str,
        conditions: object,
        rate: number,
        route: array(
            obj({
                level: integer,
                landscape: str,
            }),
        ),
        legs: array(object),
        total: nullable,
        personal: standings,
        global: standings,
    });
    const timing = obj({
        division: replay.properties.division,
        hz: number,
        events: array(mark),
        landscapeVersion: integer,
        physicsVersion: str,
        realMs: number,
        attemptRealMs: array(number),
        distancePx: number,
        attemptDistancePx: array(number),
        ticks: integer,
        simulatedMs: number,
        history: result.history,
        course: nullable,
        wins: integer,
        bestMs: {
            type: ["integer", "null"],
        },
    });
    const profile = obj(
        {
            country: str,
            provider: str,
            model: str,
            modelVersion: str,
            bot: str,
            botVersion: str,
        },
        [],
    );
    timing.properties.realtime = obj({
        queuedUntil: integer,
        neutralTicks: integer,
        maxBacklog: integer,
        [_descriptor.pauseField ?? "pauseRemainingMs"]: integer,
        longGaps: integer,
        lastInput: nullable,
        exhausted: {
            type: "boolean",
        },
    });
    const filters = obj(Object.fromEntries(dimensions.map((_k) => [_k, str])), []);
    const operations = {
        leaderboard: [
            "post",
            "/leaderboard",
            "Filter completed practice boards. UTC dates, exclusive end. String facets, optional personal pseudonym.",
            obj(
                {
                    mode: create.properties.mode,
                    period: {
                        enum: periods,
                    },
                    from: str,
                    to: str,
                    filters,
                    player: str,
                    limit: {
                        ...integer,
                        minimum: 1,
                        maximum: 100,
                    },
                },
                ["mode"],
            ),
            obj({
                official: {
                    const: false,
                },
                period: str,
                start: {
                    type: ["number", "null"],
                },
                end: {
                    type: ["number", "null"],
                },
                previous: {
                    type: ["number", "null"],
                },
                facets: object,
                boards: array(object),
            }),
        ],
        standings: [
            "post",
            "/standings",
            "Read a persisted practice course and compatible rankings by course ID and profile.",
            obj({
                courseId: str,
                mode: create.properties.mode,
            }),
            course,
        ],
        timing: [
            "get",
            base + "/timing",
            "Read active clocks, versions, event history and persistent course standings.",
            obj({}),
            timing,
        ],
        record: [
            "post",
            base + "/record",
            "Append a solved session once to an ordered practice course. Return personal and global records and theoretical times.",
            obj(
                {
                    player: str,
                    courseId: str,
                    levels: {
                        ...array({
                            ...integer,
                            minimum: 1,
                        }),
                        minItems: 1,
                        maxItems: 100,
                    },
                    profile,
                },
                ["player", "courseId", "levels"],
            ),
            course,
        ],
        heatmap: [
            "post",
            "/heatmap",
            "Re-simulate a public practice replay after closing all sessions. World pixels and tick samples. Research opt-in.",
            obj({
                replay,
            }),
            obj({
                format: {
                    const: "challenge-heatmap/1",
                },
                official: {
                    const: false,
                },
                verification: str,
                replayDigest: str,
                conditions: object,
                agent: object,
                landscapeVersion: integer,
                physicsVersion: str,
                hz: number,
                cellSize: integer,
                frame: object,
                attempts: array(object),
                cells: array(object),
            }),
        ],
        report: [
            "post",
            "/report",
            "Verify a public AI practice replay and report all attempts. No official ranking.",
            obj({
                replay,
            }),
            obj({
                format: str,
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
                replayDigest: str,
                result: obj(result),
            }),
        ],
        predict: [
            "post",
            base + "/predict",
            "Branch from current progress in a private copy. No changes to the live run.",
            obj({
                inputs,
            }),
            obj(
                {
                    ...state,
                    png: str,
                    grid: array(array(array(integer))),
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
            obj({}),
            {
                type: "object",
            },
        ],
        catalog: [
            "get",
            "/catalog",
            "List public banks, platform IDs and level numbers.",
            obj({}),
            obj({
                version: str,
                engine: str,
                profiles: array(
                    obj({
                        bank: str,
                        variant: str,
                        platforms: array(str),
                        levels: array(integer),
                    }),
                ),
            }),
        ],
        create: [
            "post",
            "/sessions",
            "Start a seeded session. Optional realtime clock requires simulation permission and practice policy. Default: steps.",
            create,
            obj({
                id: str,
                ...state,
                hz: {
                    type: "number",
                },
                mode: str,
            }),
        ],
        observe: [
            "post",
            base + "/observe",
            "Read a PNG or a pixel-derived grid without advancing time.",
            obj({}),
            obj(
                {
                    ...state,
                    png: {
                        ...str,
                        contentEncoding: "base64",
                    },
                    grid: array(array(array(integer))),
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
            _descriptor.step + " In real time enqueue controls without advancing the clock. queuedUntil is exclusive.",
            obj(
                {
                    inputs,
                    atTick: {
                        ...integer,
                        minimum: 0,
                    },
                },
                ["inputs"],
            ),
            obj(
                {
                    ...state,
                    queuedUntil: integer,
                },
                ["tick", "status"],
            ),
        ],
        reset: [
            "post",
            base + "/reset",
            "Restart the same level and seed, retaining attempt history.",
            obj({}),
            obj(state),
        ],
        result: [
            "get",
            base + "/result",
            "Read aggregate measurements including all attempts.",
            obj({}),
            obj({
                ...result,
                elapsedMs: integer,
            }),
        ],
        export: ["get", base + "/export", "Export the complete input log and observation digests.", obj({}), replay],
        verify: [
            "post",
            "/verify",
            "Re-run a replay in an isolated session. This does not certify the agent.",
            obj({
                replay,
            }),
            obj({
                valid: {
                    type: "boolean",
                },
                computed: obj(result),
            }),
        ],
        close: [
            "delete",
            base,
            "Release a session. Export first.",
            obj({}),
            obj({
                closed: {
                    const: true,
                },
            }),
        ],
    };
    if (!_descriptor.heatmap) delete operations.heatmap;
    if (!_descriptor.timing) {
        delete operations.leaderboard;
        delete operations.standings;
        delete operations.timing;
        delete operations.record;
    }
    const extended = emit(_descriptor, operations, create.properties.mode.enum);
    const shared = SharedContract({
        ..._descriptor,
        heatmap: false,
        timing: false,
        realtime: true,
    });
    for (const [name, entry] of Object.entries(shared.registry)) {
        extended.registry[name] = entry;
        extended.api.paths[entry.path][entry.method] = shared.api.paths[entry.path][entry.method];
        const tool = shared.tools.find((_item) => _item.name === _descriptor.prefix + "_" + name);
        extended.tools[extended.tools.findIndex((_item) => _item.name === tool.name)] = tool;
    }
    return extended;
}
function emit(_descriptor, _operations, _profilesDefault, _extraMeta = {}) {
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
        ..._extraMeta,
        leaderboard: ["statistics", "read"],
        standings: ["statistics", "read"],
        timing: ["statistics", "read"],
        record: ["statistics", "state"],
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
        heatmap: ["replays", "compute"],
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
                      schema: str,
                  },
              ]
            : [];
        const [group, risk] = meta[op];
        const profiles =
            op === "report" || op === "heatmap"
                ? ["human", "reasoning"]
                : op === "predict"
                  ? ["research", "development"]
                  : _profilesDefault;
        const args = session
            ? obj(
                  {
                      id: str,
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
        if (op === "record") permission.requires.push("play");
        if (op === "predict") permission.requires.push("simulation", "observe");
        if (op === "heatmap") permission.requires.push("research");
        if (op === "verify" || op === "report" || op === "heatmap")
            permission.requires.push("simulation", "statistics", "observe", "play");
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
                        obj({
                            error: str,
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

// Separate contract for an operator-provisioned practice room.
export function matchContract(
    _action,
    _clock = "steps",
    _identity = {
        title: "Local match",
        prefix: "game",
        researchTitle: "Two-player research",
    },
) {
    const operations = {},
        meta = {};
    function command(_name, _description, _risk = "read", _input = obj({})) {
        const op = "match_" + _name;
        operations[op] = [
            _risk === "read" ? "get" : "post",
            "/match/" + _name,
            _description,
            _input,
            {
                type: "object",
            },
        ];
        meta[op] = [_risk === "read" ? "observe" : "play", _risk];
    }
    command("status", "Read your phase, tick and submission status.");
    command("search", "List offers visible to you, including the complete terms.");
    command(
        "offer",
        "Offer a match to everyone or a named participant.",
        "state",
        obj(
            {
                target: str,
            },
            [],
        ),
    );
    command(
        "accept",
        "Accept an unchanged offer returned by search.",
        "state",
        obj({
            offer: {
                type: "object",
            },
        }),
    );
    command("auto", "Accept the first compatible offer or create one.", "state");
    command("observe", "Read your own view and delivered team messages.");
    command(
        "submit",
        "Submit once per tick. Optional team message, e.g. {type:'sync',at:5}.",
        "state",
        obj(
            {
                tick: {
                    ...integer,
                    minimum: 0,
                },
                action: _action,
                message: {
                    type: "object",
                },
            },
            _clock === "realtime" ? ["action"] : ["tick", "action"],
        ),
    );
    command("leave", "Revoke your access and forfeit a reserved seat.", "destructive");
    if (_action.type === "object") command("capabilities", "Read this room's clock, input schema, rules and expiry.");
    const result = emit(_identity, operations, ["human", "bot"], meta);
    result.api.servers = [
        {
            url: "/v1",
        },
    ];
    result.api.components = {
        securitySchemes: {
            seat: {
                type: "http",
                scheme: "bearer",
            },
        },
    };
    result.api.security = [
        {
            seat: [],
        },
    ];
    if (_action.type === "object") {
        result.api.info.title = _identity.researchTitle;
        for (const entry of Object.values(result.registry)) {
            entry.requires.push(...["observe", "play", "simulation", "research"].filter((_g) => _g !== entry.group));
            const tool = result.tools.find((_t) => _t.name === _identity.prefix + "_" + entry.name);
            tool.description += " Research only. Requires observe, play, simulation and research.";
        }
    }
    return result;
}
