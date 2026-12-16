import { isDeepStrictEqual } from "node:util";
import { check, fields, hash, integer, version } from "./protocol.mjs";
function validateMessage(_message, _tick, _rules) {
    const word = (_value) => typeof _value === "string" && /^[a-zA-Z0-9_.-]{1,48}$/.test(_value);
    const future = (_value) => integer(_value, _tick + 1, _rules.ticks - 1);
    switch (_message?.type) {
        case "sync":
            fields(_message, ["type", "at"]);
            check(future(_message.at), "message");
            break;
        case "observation":
        case "warning":
        case "intent":
            fields(_message, ["type", "subject", "until"]);
            check(word(_message.subject) && future(_message.until), "message");
            break;
        case "plan":
            fields(_message, ["type", "plan", "steps"]);
            check(
                word(_message.plan) &&
                    Array.isArray(_message.steps) &&
                    integer(_message.steps.length, 1, 8) &&
                    Array.from(_message.steps).every(word),
                "message",
            );
            break;
        case "assign":
            fields(_message, ["type", "plan", "role", "task"]);
            check([_message.plan, _message.role, _message.task].every(word), "message");
            break;
        case "ack":
            fields(_message, ["type", "plan", "accepted"]);
            check(word(_message.plan) && typeof _message.accepted === "boolean", "message");
            break;
        case "text":
            fields(_message, ["type", "text"]);
            check(
                _rules.text === true &&
                    typeof _message.text === "string" &&
                    integer(Buffer.byteLength(_message.text), 1, 256),
                "text",
            );
            break;
        default:
            check(false, "message");
    }
}

// Trusted operator owns the room. A participant only receives its own handle.
export function room(_adapter, _roster, _options = {}, _journal) {
    return createRoom(_adapter, _roster, _options, _journal, false);
}
function createRoom(_adapter, _roster, _options, _journal, _legacy) {
    const rules = {
        mode: "coop",
        channel: "off",
        start: 0,
        ticks: 12,
        messages: 4,
        ..._options,
    };
    fields(rules, ["mode", "channel", "start", "ticks", "messages", "text", "clock"]);
    const realtime = rules.clock === "realtime";
    check(rules.clock === undefined || rules.clock === "steps" || (realtime && _adapter.neutral), "clock");
    const capacity = _adapter.seats ?? 2;
    check(integer(capacity, 2, 64));
    if (rules.text !== undefined) check(typeof rules.text === "boolean" && (!rules.text || rules.channel === "team"));
    check(_adapter.modes.includes(rules.mode) && ["off", "team"].includes(rules.channel));
    check(rules.channel === "off" || rules.mode === "coop");
    check(
        integer(rules.start, 0, Number.MAX_SAFE_INTEGER) &&
            integer(rules.ticks, 1, 10000) &&
            integer(rules.messages, 0, 1000),
    );
    const allowed = new Map(
        structuredClone(_roster).map((_p) => {
            fields(_p, ["id", "kind", "revision", "games", "play", "share", "text"]);
            check(Array.isArray(_p.games) && ["human", "bot"].includes(_p.kind));
            return [_p.id, _p];
        }),
    );
    check(allowed.size === _roster.length && _roster.every((_p) => typeof _p.id === "string" && _p.id.length));
    const online = new Map(),
        offers = new Map();
    const terms = {
        format: "challenge-match/1",
        version,
        game: _adapter.game,
        rules,
    };
    if (realtime && !_legacy) terms.timingPolicy = "continuous-v2";
    const warned = new Set();
    if (capacity !== 2) terms.seats = capacity;
    let seats,
        world,
        end,
        tick = 0,
        now = 0;
    const events = [],
        pending = new Map(),
        sent = new Map(),
        uncovered = new Map();
    let inbox = [];
    function finish(_reason, _id = null) {
        check(!end, "closed");
        end = {
            tick,
            reason: _reason,
            id: _id,
        };
        pending.clear();
        offers.clear();
    }
    function advance(_time) {
        check(!end && integer(_time, now, Number.MAX_SAFE_INTEGER), "clock");
        now = _time;
        if (seats?.length === capacity && world === undefined && now >= rules.start) {
            world = _adapter.init(rules.mode, realtime && !_legacy);
            _journal?.begin(terms, seats);
        }
    }
    function commit() {
        const missing = [];
        const late = [];
        if (realtime)
            seats.forEach((_id, _i) => {
                const gap = pending.has(_id) || world.pause?.remaining ? 0 : (uncovered.get(_id) ?? 0) + 1;
                uncovered.set(_id, gap);
                const rate = world.sim?.rate;
                if (allowed.get(_id).kind === "bot" && gap > rate) {
                    if (_legacy || gap > 2 * rate || (gap === Math.floor(rate) + 1 && warned.has(_id))) late.push(_id);
                    warned.add(_id);
                }
                if (!pending.has(_id)) {
                    missing.push(_i);
                    pending.set(_id, {
                        tick,
                        action: structuredClone(_adapter.neutral),
                    });
                }
            });
        const inputs = seats.map((_key) => pending.get(_key));
        inbox = inputs.flatMap((_i, _n) =>
            _i.message
                ? [
                      {
                          from: seats[_n],
                          tick,
                          ..._i.message,
                      },
                  ]
                : [],
        );
        const result = _adapter.step(
            world,
            inputs.map((_i) => _i.action),
            rules.mode,
        );
        world = result.world;
        events.push({
            tick,
            inputs,
            messages: inbox,
            state: _adapter.digest ? _adapter.digest(world) : hash(world),
            outcome: result.outcome,
        });
        pending.clear();
        tick++;
        if (late.length) finish("disqualified_timing", late.length === 1 ? late[0] : null);
        else if (result.outcome) finish(result.outcome);
        else if (tick === rules.ticks) finish("limit");
        if (realtime) events.at(-1).missing = missing;
        _journal?.commit(events.at(-1), end);
    }
    function register(_id) {
        const grant = allowed.get(_id);
        check(
            !end &&
                seats?.length !== capacity &&
                grant?.games.includes(_adapter.game) &&
                grant.play === true &&
                !online.has(_id),
            "unauthorized",
        );
        check(rules.channel === "off" || grant.share === true, "consent");
        check(!rules.text || grant.text === true, "consent");
        const session = Symbol();
        online.set(_id, session);
        sent.set(_id, 0);
        function available() {
            check(
                !end && !seats?.includes(_id) && seats?.length !== capacity && online.get(_id) === session,
                "unavailable",
            );
        }
        function search() {
            available();
            return Array.from(offers)
                .filter(([_host, _target]) => _host !== _id && (!_target || _target === _id))
                .map(([_host]) =>
                    structuredClone({
                        host: _host,
                        ...terms,
                    }),
                );
        }
        function accept(_offer) {
            check(
                search().some((_o) => isDeepStrictEqual(_o, _offer)),
                "offer",
            );
            seats ??= [_offer.host];
            seats.push(_id);
            offers.clear();
            if (seats.length < capacity) offers.set(_offer.host, null);
            advance(now);
        }
        function active() {
            check(!end && online.get(_id) === session && world !== undefined && seats.includes(_id), "inactive");
            return seats.indexOf(_id);
        }
        return {
            search,
            accept,
            seat: () => seats?.indexOf(_id) ?? -1,
            status() {
                check(online.get(_id) === session, "inactive");
                if (!seats?.includes(_id) && (end || seats?.length === capacity))
                    return {
                        phase: "unavailable",
                    };
                if (end)
                    return {
                        phase: "finished",
                        tick,
                        reason: end.reason,
                    };
                if (!seats?.includes(_id))
                    return {
                        phase: offers.has(_id) ? "offering" : "available",
                    };
                return {
                    phase: world === undefined ? "reserved" : "playing",
                    tick,
                    submitted: pending.has(_id),
                };
            },
            offer(_target = null) {
                available();
                check(!seats && (capacity === 2 || _target === null), "reservation");
                check(_target === null || (_target !== _id && online.has(_target)), "target");
                offers.set(_id, _target);
            },
            auto() {
                const [offer] = search();
                if (offer) accept(offer);
                else this.offer();
            },
            observe() {
                const seat = active();
                return structuredClone({
                    tick,
                    channel: rules.channel,
                    view: _adapter.view(world, seat),
                    messages: inbox.filter((_m) => _m.from !== _id),
                });
            },
            submit(_input) {
                const seat = active();
                fields(_input, ["tick", "action", "message"]);
                check(_input.tick === tick && !pending.has(_id), "tick");
                check(_adapter.valid(_input.action, seat), "action");
                const message = _input.message;
                if (message !== undefined) {
                    check(rules.channel === "team" && sent.get(_id) < rules.messages, "communication");
                    validateMessage(message, tick, rules);
                    sent.set(_id, sent.get(_id) + 1);
                }
                pending.set(_id, structuredClone(_input));
                if (!realtime && pending.size === seats.length) commit();
            },
            disconnect() {
                check(!end && online.get(_id) === session && online.delete(_id), "inactive");
                if (seats?.includes(_id)) finish("disconnect", _id);
                for (const [host, target] of offers) if (host === _id || target === _id) offers.delete(host);
            },
        };
    }
    return {
        get tick() {
            return tick;
        },
        get rate() {
            return world?.sim?.rate;
        },
        get active() {
            return world !== undefined && !end;
        },
        pulse() {
            check(realtime && world !== undefined && !end, "inactive");
            commit();
        },
        frames(_from) {
            check(integer(_from, 0, tick), "cursor");
            return events.slice(_from, _from + 240).map((_e) => _e.inputs.map((_x) => structuredClone(_x.action)));
        },
        register,
        advance,
        stop: () => finish("stop"),
        timeout: () => finish("timeout"),
        get finished() {
            return Boolean(end);
        },
        record() {
            check(end && seats?.length === capacity, "unfinished");
            return structuredClone({
                ...terms,
                players: seats.map((_id) => allowed.get(_id)),
                events,
                end,
            });
        },
    };
}
export function verifyMatch(_adapter, _record) {
    const match = createRoom(_adapter, _record.players, _record.rules, undefined, _record.timingPolicy === undefined);
    const agents = _record.players.map((_p) => match.register(_p.id));
    for (const agent of agents) agent.auto();
    match.advance(_record.rules.start);
    for (const event of _record.events) {
        agents.forEach((_a, _i) => {
            if (!event.missing?.includes(_i)) _a.submit(event.inputs[_i]);
        });
        if (_record.rules.clock === "realtime") match.pulse();
    }
    if (_record.end.reason === "disconnect")
        agents[_record.players.findIndex((_p) => _p.id === _record.end.id)].disconnect();
    if (_record.end.reason === "stop") match.stop();
    if (_record.end.reason === "timeout") match.timeout();
    check(match.finished && isDeepStrictEqual(_record, match.record()), "replay");
    return hash(_record);
}
