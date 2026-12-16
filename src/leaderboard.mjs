import { CourseError } from "./courses.mjs";

// Competition geography v1. One assignment per ISO 3166-1 alpha-2 code.
const regions = {
    AF: "AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG EH ER ET GA GH GM GN GQ GW IO KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RE RW SC SD SH SL SN SO SS ST SZ TD TF TG TN TZ UG YT ZA ZM ZW",
    AS: "AE AF AM AZ BD BH BN BT CN CY GE HK ID IL IN IQ IR JO JP KG KH KP KR KW KZ LA LB LK MM MN MO MV MY NP OM PH PK PS QA SA SG SY TH TJ TL TM TR TW UZ VN YE",
    EU: "AD AL AT AX BA BE BG BY CH CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SJ SK SM UA VA",
    NA: "AG AI AW BB BL BM BQ BS BZ CA CR CU CW DM DO GD GL GP GT HN HT JM KN KY LC MF MQ MS MX NI PA PM PR SV SX TC TT US VC VG VI",
    SA: "AR BO BR CL CO EC FK GF GY PE PY SR UY VE",
    OC: "AS AU CC CK CX FJ FM GU KI MH MP NC NF NR NU NZ PF PG PN PW SB TK TO TV UM VU WF WS",
    AN: "AQ BV GS HM",
};
export const continents = new Map(
    Object.entries(regions).flatMap(([_region, _list]) => _list.split(" ").map((_code) => [_code, _region])),
);
export const periods = ["alltime", "today", "week", "month", "quarter", "year", "custom"];
export const dimensions =
    "country continent game generation variant bank platform level landscape landscapeVersion scope participant category provider model modelVersion bot botVersion format discipline policy control seed difficulty division".split(
        " ",
    );
const day = 86400000;
function check(_ok) {
    if (!_ok) throw new CourseError("invalid_leaderboard");
}
function date(_s) {
    check(typeof _s === "string" && /^\d{4}-\d\d-\d\d$/.test(_s));
    const ms = Date.parse(_s);
    check(Number.isFinite(ms) && new Date(ms).toISOString().startsWith(_s));
    return ms;
}
export function windowUTC({ period: _period = "alltime", from: _from, to: _to }, _now) {
    check(periods.includes(_period));
    if (_period === "custom") {
        const start = date(_from),
            end = date(_to);
        check(start < end);
        return [start, end, 2 * start - end];
    }
    check(_from === undefined && _to === undefined);
    if (_period === "alltime") return [null, null, null];
    const d = new Date(_now),
        midnight = Math.floor(_now / day) * day;
    if (_period === "week" || _period === "today") {
        const week = _period === "week",
            size = week ? 7 * day : day;
        const start = midnight - (week ? (d.getUTCDay() + 6) % 7 : 0) * day;
        return [start, start + size, start - size];
    }
    const size = {
        month: 1,
        quarter: 3,
        year: 12,
    }[_period];
    const month = Math.floor(d.getUTCMonth() / size) * size;
    return [0, 1, -1].map((_i) => Date.UTC(d.getUTCFullYear(), month + _i * size, 1));
}
function entry(_row) {
    const { conditions: c, route, legs, player, key, profile: p = {} } = _row;
    const participant =
        c.category === "human"
            ? "human"
            : c.category === "assisted"
              ? "assisted"
              : c.category === "open"
                ? "open"
                : "ai";
    const tags = {
        division: key,
        game: c.game,
        generation: c.generation,
        variant: c.variant,
        bank: c.bank,
        platform: c.platform,
        landscapeVersion: c.landscapeVersion,
        scope: route.length === 1 ? "single" : "course",
        participant,
        category: c.category,
        format: c.format ?? "solo",
        difficulty: c.difficulty ?? "standard",
        seed: c.seed,
        discipline: c.discipline,
        policy: c.policy,
        control: c.control,
        country: p.country,
        continent: continents.get(p.country),
        provider: p.provider,
        model: p.model,
        modelVersion: p.modelVersion,
        bot: p.bot,
        botVersion: p.botVersion,
    };
    return {
        tags,
        route,
        player,
        at: Date.parse(legs.at(-1).savedAt),
        ticks: legs.reduce((_n, _l) => _n + _l.ticks, 0),
    };
}
function rank(_rows) {
    const best = new Map();
    for (const r of _rows.sort(
        (_a, _b) =>
            _a.ticks - _b.ticks || _a.at - _b.at || (_a.player < _b.player ? -1 : _a.player > _b.player ? 1 : 0),
    ))
        if (!best.has(r.player)) best.set(r.player, r);
    let last, rank;
    return [...best.values()].map(({ player: _player, ticks: _ticks, at: _at, tags: _tags }, _i) => {
        if (last !== _ticks) rank = _i + 1;
        last = _ticks;
        return {
            rank,
            player: _player,
            ticks: _ticks,
            savedAt: new Date(_at).toISOString(),
            country: _tags.country ?? null,
        };
    });
}
export function leaderboard(_runs, _query, _now = Date.now()) {
    const { mode, filters = {}, player, limit = 10, period = "alltime" } = _query;
    check(typeof mode === "string" && filters && typeof filters === "object" && !Array.isArray(filters));
    check(
        Number.isInteger(limit) && limit >= 1 && limit <= 100 && (player === undefined || typeof player === "string"),
    );
    const criteria = Object.entries(filters);
    check(
        criteria.every(
            ([_k, _v]) => dimensions.includes(_k) && typeof _v === "string" && _v.length > 0 && _v.length <= 256,
        ),
    );
    if (filters.country) check(continents.has(filters.country));
    const [start, end, previous] = windowUTC(_query, _now);
    const facets = Object.fromEntries(dimensions.map((_k) => [_k, new Set()]));
    const groups = new Map();
    for (const row of _runs.values()) {
        if (row.conditions.mode !== mode || row.legs.length !== row.route.length) continue;
        const r = entry(row);
        if (!Number.isFinite(r.at) || r.at > _now || (start !== null && (r.at < previous || r.at >= end))) continue;
        const current = start === null || r.at >= start;
        // Match level and checksum on the same leg, even on multi-level routes.
        const match = (_k, _v) =>
            _k === "level" || _k === "landscape"
                ? r.route.some((_l) => String(_l[_k]) === _v)
                : r.tags[_k] != null && String(r.tags[_k]) === _v;
        const misses = criteria.filter(([_k, _v]) => !match(_k, _v)).map(([_k]) => _k);
        if (misses.length > 1) continue;
        if (current)
            for (const k of misses.length ? misses : dimensions) {
                if (k === "level" || k === "landscape") {
                    const other = k === "level" ? "landscape" : "level";
                    for (const l of r.route)
                        if (!filters[other] || String(l[other]) === filters[other]) facets[k].add(String(l[k]));
                } else if (r.tags[k] != null && r.tags[k] !== "") facets[k].add(String(r.tags[k]));
            }
        if (
            misses.length ||
            !r.route.some(
                (_l) =>
                    (!filters.level || String(_l.level) === filters.level) &&
                    (!filters.landscape || _l.landscape === filters.landscape),
            )
        )
            continue;
        if (!groups.has(row.key))
            groups.set(row.key, {
                current: [],
                prior: [],
                rate: row.rate,
                route: row.route,
            });
        groups.get(row.key)[current ? "current" : "prior"].push(r);
    }
    const boards = [];
    for (const [division, { current, prior, rate, route }] of groups) {
        if (!current.length) continue;
        const old = rank(prior),
            before = new Map(old.map((_r) => [_r.player, _r.rank]));
        const rows = rank(current).map((_r) => ({
            ..._r,
            delta: before.has(_r.player) ? before.get(_r.player) - _r.rank : null,
            newRecord: _r.rank === 1 && old.length > 0 && _r.ticks < old[0].ticks,
        }));
        const { bank, platform, seed, category, discipline, policy } = current[0].tags;
        boards.push({
            bank,
            platform,
            seed,
            category,
            discipline,
            policy,
            division,
            rate,
            route,
            count: rows.length,
            top: rows.slice(0, limit),
            personal: rows.find((_r) => _r.player === player) ?? null,
        });
    }
    return {
        official: false,
        period,
        start,
        end,
        previous,
        facets: Object.fromEntries(dimensions.map((_k) => [_k, [...facets[_k]].sort()])),
        boards,
    };
}
