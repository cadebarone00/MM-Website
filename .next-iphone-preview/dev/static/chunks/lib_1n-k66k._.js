(globalThis["TURBOPACK"] || (globalThis["TURBOPACK"] = [])).push([typeof document === "object" ? document.currentScript : undefined,
"[project]/lib/data/roundIdentity.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "generatedCareerRound",
    ()=>generatedCareerRound,
    "legacyScorecardRound",
    ()=>legacyScorecardRound,
    "matchRound",
    ()=>matchRound
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$tournamentRoundSequence$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/tournamentRoundSequence.ts [app-client] (ecmascript)");
;
function matchRound(tournament, match) {
    const index = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$tournamentRoundSequence$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["tournamentRoundSequence"])(tournament).findIndex((entry)=>entry.day === match.day && entry.session === match.session);
    return index < 0 ? null : index + 1;
}
function legacyScorecardRound(year, round) {
    const maps = {
        2025: {
            1: 1,
            2: 0,
            3: 3,
            4: 5,
            5: 6
        },
        2026: {
            1: 1,
            2: 3,
            3: 4,
            4: 5,
            5: 7,
            6: 8
        }
    };
    if (!maps[year]) return round;
    const mapped = maps[year][round];
    if (mapped == null) throw new Error(`Unknown original scorecard round ${year}/${round}`);
    return mapped;
}
function generatedCareerRound(year, round) {
    if (year === 2024 && round >= 3) return round + 1; // Workbook omits the Cradle session.
    return year === 2026 ? round === 5 ? 6 : round === 6 ? 5 : round : round;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/roundLabel.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * "Round N" for display — except the individual-champion round sentinel
 * (round 0; 2025-danzante's extra round that decided the individual
 * champion, unrelated to the Maroon-vs-White match play — see
 * scripts/rebuild-2025-round-numbering.ts), which shows as "Round INDI"
 * since it isn't part of a tournament's numbered match-play sequence.
 */ __turbopack_context__.s([
    "formatRoundLabel",
    ()=>formatRoundLabel
]);
function formatRoundLabel(round) {
    return round === 0 ? "Round INDI" : `Round ${round}`;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/tournamentRoundSequence.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "tournamentRoundSequence",
    ()=>tournamentRoundSequence
]);
function tournamentRoundSequence(tournament) {
    const bySession = new Map();
    for (const match of tournament.matches){
        const key = `${match.day}-${match.session}`;
        if (!bySession.has(key)) bySession.set(key, match);
    }
    return [
        ...bySession.values()
    ].sort((a, b)=>sessionOrder(a) - sessionOrder(b));
}
function sessionOrder(match) {
    return match.day * 2 + (match.session === "Afternoon" ? 1 : 0);
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/usStates.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/** The 50 states + DC, for the course-location "State" dropdown. Value is the two-letter code stored on the course (e.g. "TX"). */ __turbopack_context__.s([
    "US_STATES",
    ()=>US_STATES,
    "US_STATE_CODES",
    ()=>US_STATE_CODES,
    "cityState",
    ()=>cityState,
    "stateAbbreviation",
    ()=>stateAbbreviation
]);
const US_STATES = [
    {
        code: "AL",
        name: "Alabama"
    },
    {
        code: "AK",
        name: "Alaska"
    },
    {
        code: "AZ",
        name: "Arizona"
    },
    {
        code: "AR",
        name: "Arkansas"
    },
    {
        code: "CA",
        name: "California"
    },
    {
        code: "CO",
        name: "Colorado"
    },
    {
        code: "CT",
        name: "Connecticut"
    },
    {
        code: "DE",
        name: "Delaware"
    },
    {
        code: "DC",
        name: "District of Columbia"
    },
    {
        code: "FL",
        name: "Florida"
    },
    {
        code: "GA",
        name: "Georgia"
    },
    {
        code: "HI",
        name: "Hawaii"
    },
    {
        code: "ID",
        name: "Idaho"
    },
    {
        code: "IL",
        name: "Illinois"
    },
    {
        code: "IN",
        name: "Indiana"
    },
    {
        code: "IA",
        name: "Iowa"
    },
    {
        code: "KS",
        name: "Kansas"
    },
    {
        code: "KY",
        name: "Kentucky"
    },
    {
        code: "LA",
        name: "Louisiana"
    },
    {
        code: "ME",
        name: "Maine"
    },
    {
        code: "MD",
        name: "Maryland"
    },
    {
        code: "MA",
        name: "Massachusetts"
    },
    {
        code: "MI",
        name: "Michigan"
    },
    {
        code: "MN",
        name: "Minnesota"
    },
    {
        code: "MS",
        name: "Mississippi"
    },
    {
        code: "MO",
        name: "Missouri"
    },
    {
        code: "MT",
        name: "Montana"
    },
    {
        code: "NE",
        name: "Nebraska"
    },
    {
        code: "NV",
        name: "Nevada"
    },
    {
        code: "NH",
        name: "New Hampshire"
    },
    {
        code: "NJ",
        name: "New Jersey"
    },
    {
        code: "NM",
        name: "New Mexico"
    },
    {
        code: "NY",
        name: "New York"
    },
    {
        code: "NC",
        name: "North Carolina"
    },
    {
        code: "ND",
        name: "North Dakota"
    },
    {
        code: "OH",
        name: "Ohio"
    },
    {
        code: "OK",
        name: "Oklahoma"
    },
    {
        code: "OR",
        name: "Oregon"
    },
    {
        code: "PA",
        name: "Pennsylvania"
    },
    {
        code: "RI",
        name: "Rhode Island"
    },
    {
        code: "SC",
        name: "South Carolina"
    },
    {
        code: "SD",
        name: "South Dakota"
    },
    {
        code: "TN",
        name: "Tennessee"
    },
    {
        code: "TX",
        name: "Texas"
    },
    {
        code: "UT",
        name: "Utah"
    },
    {
        code: "VT",
        name: "Vermont"
    },
    {
        code: "VA",
        name: "Virginia"
    },
    {
        code: "WA",
        name: "Washington"
    },
    {
        code: "WV",
        name: "West Virginia"
    },
    {
        code: "WI",
        name: "Wisconsin"
    },
    {
        code: "WY",
        name: "Wyoming"
    }
];
const US_STATE_CODES = new Set(US_STATES.map((state)=>state.code));
const CODE_BY_NAME = new Map(US_STATES.map((state)=>[
        state.name.toLowerCase(),
        state.code
    ]));
function stateAbbreviation(state) {
    const trimmed = state.trim();
    if (US_STATE_CODES.has(trimmed.toUpperCase()) && trimmed.length === 2) return trimmed.toUpperCase();
    return CODE_BY_NAME.get(trimmed.toLowerCase()) ?? trimmed;
}
function cityState(city, state) {
    return [
        city?.trim(),
        state ? stateAbbreviation(state) : null
    ].filter(Boolean).join(", ");
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/dev/golfTripSimulatorData.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "JUST_CREATED_DRAFT",
    ()=>JUST_CREATED_DRAFT,
    "JUST_CREATED_TRAVEL",
    ()=>JUST_CREATED_TRAVEL,
    "MAROON_MASTERS_DRAFT",
    ()=>MAROON_MASTERS_DRAFT,
    "MAROON_MASTERS_TRAVEL",
    ()=>MAROON_MASTERS_TRAVEL,
    "busyNames",
    ()=>busyNames,
    "populatedMatch",
    ()=>populatedMatch,
    "randomMockTrip",
    ()=>randomMockTrip,
    "simulatorNow",
    ()=>simulatorNow,
    "simulatorRoundLive",
    ()=>simulatorRoundLive,
    "simulatorScorecard",
    ()=>simulatorScorecard,
    "simulatorTripData",
    ()=>simulatorTripData,
    "simulatorUsesSampleTripStats",
    ()=>simulatorUsesSampleTripStats
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$scenarioTripStats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/scenarioTripStats.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchCenter$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/matchCenter.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripScenario$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/tripScenario.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/golfTripPreviewFixture.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/index.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripFlights$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/golfTripFlights.ts [app-client] (ecmascript)");
;
;
;
;
;
;
function simulatorUsesSampleTripStats(config, hasSavedStats) {
    return config.source !== "masters" && config.source !== "maroon" && (config.state.sampleTripStats ?? !hasSavedStats);
}
function populatedMatch(sample, count, names) {
    const leaderboard = Array.from({
        length: count
    }, (_, index)=>{
        const row = sample.leaderboard[index % sample.leaderboard.length];
        return {
            ...row,
            position: String(index + 1),
            golfer: {
                ...row.golfer,
                name: names?.[index] ?? `Guest Golfer ${index + 1}`
            },
            holes: [
                ...row.holes
            ]
        };
    });
    const matches = Array.from({
        length: Math.ceil(count / 2)
    }, (_, index)=>({
            left: leaderboard[index * 2].golfer,
            right: leaderboard[index * 2 + 1]?.golfer,
            gross: sample.matches[index % sample.matches.length]?.gross ?? null,
            net: sample.matches[index % sample.matches.length]?.net ?? null
        }));
    return {
        ...sample,
        roundCount: 8,
        leaderboard,
        matches
    };
}
const toParLabel = (value)=>value === 0 ? "E" : value > 0 ? `+${value}` : String(value);
/** Small seeded random generator (mulberry32): the same seed gives the same numbers, so server and browser agree. */ function seededRandom(seed) {
    let a = seed >>> 0;
    return ()=>{
        a = a + 0x6d2b79f5 >>> 0;
        let t = a;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}
/**
 * Mock trips only: a varied field. Each golfer gets a skill (great → rough), a separate "form today" (so some are under
 * par today but over for the tournament, and the other way round), and a score from earlier rounds. One hole's strokes
 * over par come from a spread that leans with skill + form: birdies and the odd eagle for good play, doubles and worse
 * for bad. Seeded by golfer and round state, so each state has its own mix that stays the same on every load.
 */ function mixedRound(index, roundState, par, holesPlayed, roundsBefore, seed = 0) {
    const random = seededRandom((index + 1) * 7919 + roundState.length * 104729 + roundState.charCodeAt(0) * 31 + seed * 2654435761);
    // Skill ≈ strokes over par per hole: -0.16 / -0.1 / -0.04 / 0.02 / 0.08 / 0.14 ≈ -2 / +1 / +5 / +9 / +14 / +18 a round.
    // Built-in contrast: every 4th golfer is a weaker player on a hot day (under today, over for the tournament), the next a
    // strong player on a cold day (over today, under overall); everyone else has normal ups and downs (about ±3 strokes).
    const pick = (options)=>options[Math.floor(random() * options.length)];
    const story = index % 4;
    const skill = story === 0 ? pick([
        0.02,
        0.08
    ]) : story === 1 ? pick([
        -0.16,
        -0.1
    ]) : pick([
        -0.16,
        -0.1,
        -0.04,
        0.02,
        0.08,
        0.14
    ]);
    const form = story === 0 ? -0.2 - random() * 0.04 : story === 1 ? 0.16 + random() * 0.04 : (random() - 0.5) * 0.08;
    const holeScore = (holePar, lean)=>{
        const roll = random() + lean;
        const overPar = roll < 0.01 && holePar >= 5 ? -2 : roll < 0.15 ? -1 : roll < 0.6 ? 0 : roll < 0.85 ? 1 : roll < 0.96 ? 2 : 3;
        return Math.max(1, holePar + overPar);
    };
    const holes = Array.from({
        length: 18
    }, (_, hole)=>hole >= holesPlayed ? null : holeScore(par[hole] ?? 4, skill + form));
    let before = 0;
    for(let round = 0; round < roundsBefore; round++)for(let hole = 0; hole < 18; hole++)before += holeScore(par[hole] ?? 4, skill) - (par[hole] ?? 4);
    return {
        holes,
        before
    };
}
/**
 * Round-state simulator conditions. Every state builds the same sample each time, from whatever the source has (the mock
 * is mid-round, the Maroon data is a finished event without hole-by-hole scores), filling missing holes with par-based
 * scores. scheduled: round 1, nothing played. live: holes 1–9 played. between: round 3 finished, round 4 next.
 * complete: the last round finished.
 */ /**
 * Mock / busy data: matches for every round, so the Matches list can step through them. Each round re-pairs the same
 * players (the right-hand sides rotate one place a round). Rounds before the current one are over (a random final
 * result: halved, "1 UP", or won "u&r" with r holes left); the current one depends on the round state (live: each match
 * at a random hole with a random, not-yet-decided standing; just ended / between / complete: over; before round 1:
 * not started); later rounds haven't started. Seeded, so the same state shows the same results every time.
 */ function roundByRoundMatches(match, current, currentState, seed) {
    const base = match.matches.filter((pairing)=>pairing.round === undefined || pairing.round === match.round);
    if (!base.length) return match.matches;
    const random = seededRandom(seed * 7919 + current * 104729 + currentState.length * 31 + 17);
    const withThru = (side, thru)=>{
        const comp = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeCompetitor"])(side);
        return {
            ...comp,
            thru,
            golfers: comp.golfers.map((golfer)=>({
                    ...golfer,
                    thru,
                    score: thru ? golfer.score : "—"
                }))
        };
    };
    const rights = base.map((pairing)=>pairing.right);
    const all = [];
    // A match's own stats for its box: fairways / greens hit, putts and score to par for the holes played (none before it starts).
    const sideStats = (name, holes, winPct)=>{
        if (!holes) return {
            name,
            winPct,
            fairwayPct: "—",
            greenPct: "—",
            putts: "—",
            score: "—"
        };
        const toPar = Math.round((random() - 0.35) * holes / 2.5);
        return {
            name,
            winPct,
            fairwayPct: `${30 + Math.floor(random() * 50)}%`,
            greenPct: `${20 + Math.floor(random() * 50)}%`,
            putts: String(Math.round(holes * (1.6 + random() * 0.5))),
            score: toPar === 0 ? "E" : toPar > 0 ? `+${toPar}` : String(toPar)
        };
    };
    const matchSides = (pairing, right, holes, leftPct)=>[
            sideStats((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeCompetitor"])(pairing.left).name ?? match.sides[0].name, holes, leftPct),
            sideStats((right && (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeCompetitor"])(right).name) ?? match.sides[1].name, holes, 100 - leftPct)
        ];
    for(let round = 1; round <= Math.max(1, match.roundCount); round++){
        const state = round < current ? "final" : round > current ? "pre" : currentState;
        base.forEach((pairing, index)=>{
            const right = rights[(index + round - 1) % rights.length];
            if (state === "pre") {
                all.push({
                    ...pairing,
                    round,
                    right: right && withThru(right, ""),
                    left: withThru(pairing.left, ""),
                    gross: null,
                    net: null,
                    result: undefined,
                    sides: matchSides(pairing, right, 0, 50)
                });
                return;
            }
            if (state === "live") {
                const holes = 1 + Math.floor(random() * 17);
                // All square about one time in five; otherwise up by 1 to as many as can still be caught (never more than holes left).
                const up = random() < 0.2 ? 0 : 1 + Math.floor(random() * Math.min(holes, 18 - holes));
                const standing = up === 0 ? {
                    leader: null,
                    up: 0
                } : {
                    leader: random() < 0.5 ? "left" : "right",
                    up
                };
                all.push({
                    ...pairing,
                    round,
                    right: right && withThru(right, `Thru ${holes}`),
                    left: withThru(pairing.left, `Thru ${holes}`),
                    gross: standing,
                    net: standing,
                    result: undefined,
                    sides: matchSides(pairing, right, holes, (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["matchWinPct"])(standing, holes, false))
                });
                return;
            }
            // Over: halved about one match in six; otherwise won by 1–5, finishing on the last hole or with holes to spare.
            const halved = random() < 0.17;
            const up = 1 + Math.floor(random() * 5);
            const left = up === 1 ? 0 : Math.floor(random() * up);
            const standing = halved ? {
                leader: null,
                up: 0
            } : {
                leader: random() < 0.5 ? "left" : "right",
                up
            };
            const result = halved ? "AS" : left > 0 ? `${up}&${left}` : `${up} UP`;
            all.push({
                ...pairing,
                round,
                right: right && withThru(right, "F"),
                left: withThru(pairing.left, "F"),
                gross: standing,
                net: standing,
                result,
                sides: matchSides(pairing, right, 18 - left, (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["matchWinPct"])(standing, 18, true))
            });
        });
    }
    return all;
}
function withRoundState(match, roundState, mixed = false, seed = 0, requestedRound) {
    match = {
        ...match,
        roundStandings: undefined
    };
    const resetGolfer = (golfer)=>({
            ...golfer,
            thru: "—",
            score: "—",
            points: 0
        });
    if (roundState === "scheduled" && mixed) return {
        ...withRoundState(match, "scheduled", false, seed),
        matches: roundByRoundMatches({
            ...match,
            round: 1
        }, 1, "pre", seed)
    };
    if (roundState === "scheduled") {
        return {
            ...match,
            round: 1,
            matches: match.matches.map((pairing)=>({
                    ...pairing,
                    gross: null,
                    net: null,
                    result: undefined,
                    left: {
                        ...(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeCompetitor"])(pairing.left),
                        golfers: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeCompetitor"])(pairing.left).golfers.map(resetGolfer)
                    },
                    right: pairing.right ? {
                        ...(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeCompetitor"])(pairing.right),
                        golfers: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeCompetitor"])(pairing.right).golfers.map(resetGolfer)
                    } : undefined
                })),
            leaderboard: match.leaderboard.map((row)=>({
                    ...row,
                    golfer: resetGolfer(row.golfer),
                    total: "—",
                    netTotal: "—",
                    today: "—",
                    netToday: "—",
                    thru: "—",
                    holes: Array(18).fill(null)
                }))
        };
    }
    const holesPlayed = roundState === "live" ? 9 : 18;
    const roundCount = roundState === "between" && requestedRound === undefined ? Math.max(4, match.roundCount) : match.roundCount;
    const round = requestedRound ?? (roundState === "between" ? 3 : roundState === "complete" ? roundCount : Math.min(match.round, roundCount));
    const thru = holesPlayed === 18 ? "F" : String(holesPlayed);
    const par = match.par;
    // Rounds already finished before today's: live plays the current round, between has finished round 3, complete the last.
    const roundsBefore = round - 1;
    let leaderboard = match.leaderboard.map((row, index)=>{
        // Mock trips get a varied field (mixedRound). Otherwise played holes keep the source's score, or get par give or take
        // one (same every time, different per golfer), and the round is the whole tournament so far.
        const generated = mixed ? mixedRound(index, roundState, par, holesPlayed, roundsBefore, seed) : null;
        const holes = generated ? generated.holes : Array.from({
            length: 18
        }, (_, hole)=>hole >= holesPlayed ? null : row.holes[hole] ?? (par[hole] ?? 4) + ((index + hole) % 5 === 0 ? 1 : (index * 3 + hole) % 7 === 0 ? -1 : 0));
        const today = holes.reduce((sum, strokes, hole)=>sum + (strokes === null ? 0 : strokes - (par[hole] ?? 4)), 0);
        const total = today + (generated?.before ?? 0);
        const hcp = row.golfer.hcp ?? 0;
        const label = toParLabel(total);
        const putts = holes.map((strokes, hole)=>strokes === null ? null : strokes < (par[hole] ?? 4) ? 1 : strokes > (par[hole] ?? 4) && (index + hole) % 4 === 0 ? 3 : 2);
        return {
            ...row,
            holes,
            putts,
            thru,
            today: toParLabel(today),
            total: label,
            netToday: toParLabel(today - Math.round(hcp * holesPlayed / 18)),
            netTotal: toParLabel(total - Math.round(hcp * ((generated ? roundsBefore : 0) + holesPlayed / 18))),
            golfer: {
                ...row.golfer,
                thru: thru === "F" ? "F" : `Thru ${thru}`,
                score: label
            }
        };
    });
    // Mock trips: order by total (lowest first) and number the positions, with ties shown as T2, T2, …
    if (mixed) {
        const value = (label)=>label === "E" ? 0 : Number(label);
        leaderboard = [
            ...leaderboard
        ].sort((a, b)=>value(a.total) - value(b.total));
        leaderboard = leaderboard.map((row, index, rows)=>{
            const first = rows.findIndex((other)=>other.total === row.total);
            const tied = rows.filter((other)=>other.total === row.total).length > 1;
            return {
                ...row,
                position: `${tied ? "T" : ""}${first + 1}`
            };
        });
    }
    const golferThru = (golfer)=>({
            ...golfer,
            thru: thru === "F" ? "F" : `Thru ${thru}`
        });
    if (mixed) return {
        ...match,
        round,
        roundCount,
        leaderboard,
        matches: roundByRoundMatches({
            ...match,
            roundCount
        }, round, roundState === "live" ? "live" : "final", seed)
    };
    return {
        ...match,
        round,
        roundCount,
        leaderboard,
        // A round still being played has no final result yet (the data's result is for the finished match).
        matches: match.matches.map((pairing)=>({
                ...pairing,
                result: holesPlayed < 18 ? undefined : pairing.result,
                left: {
                    ...(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeCompetitor"])(pairing.left),
                    golfers: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeCompetitor"])(pairing.left).golfers.map(golferThru)
                },
                right: pairing.right ? {
                    ...(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeCompetitor"])(pairing.right),
                    golfers: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeCompetitor"])(pairing.right).golfers.map(golferThru)
                } : undefined
            }))
    };
}
const JUST_CREATED_DRAFT = {
    yourName: "Jordan Lee",
    yourEmail: "jordan@example.com",
    tripName: "Myrtle Beach Golf Trip",
    destination: "Myrtle Beach, SC, USA",
    destinationLatitude: "33.6891",
    destinationLongitude: "-78.8867",
    startDate: "2027-05-13",
    endDate: "2027-05-16",
    playerCount: "12",
    golfDays: "3",
    includesTournament: "yes",
    knowsFlights: "no",
    knowsLodging: "no",
    knowsTransportation: "no",
    day1Date: "2027-05-13",
    day1Rounds: "1",
    day2Date: "2027-05-14",
    day2Rounds: "2",
    day3Date: "2027-05-15",
    day3Rounds: "1",
    round1Course: "Caledonia Golf & Fish Club",
    round2Course: "True Blue Golf Club",
    round3Course: "Tidewater Golf Club",
    round4Course: "The Dunes Golf & Beach Club"
};
const MAROON_MASTERS_DRAFT = {
    yourName: "Cade Barone",
    yourEmail: "",
    tripName: "The Maroon Masters",
    destination: "Palm Springs, CA, USA",
    destinationLatitude: "33.8303",
    destinationLongitude: "-116.5453",
    startDate: "2027-01-06",
    endDate: "2027-01-09",
    playerCount: "",
    golfDays: "4",
    includesTournament: "yes",
    knowsFlights: "no",
    knowsLodging: "no",
    knowsTransportation: "no",
    day1Date: "2027-01-06",
    day1Rounds: "1",
    day2Date: "2027-01-07",
    day2Rounds: "1",
    day3Date: "2027-01-08",
    day3Rounds: "1",
    day4Date: "2027-01-09",
    day4Rounds: "1"
};
const MAROON_MASTERS_TRAVEL = {
    meId: "organizer",
    members: [
        {
            id: "organizer",
            name: MAROON_MASTERS_DRAFT.yourName,
            role: "organizer"
        }
    ],
    items: [],
    participants: []
};
/** Adds days to "YYYY-MM-DD". */ const shiftDay = (day, days)=>{
    const date = new Date(`${day}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
};
/** The default busy trip (no seed): Summer Golf Festival, Pinehurst, Apr 22–25 2027, two rounds a day. */ function defaultBusyDraft() {
    const preview = {
        ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GOLF_TRIP_MOCK_DRAFT"],
        tripName: "Summer Golf Festival",
        destination: "Pinehurst, North Carolina",
        destinationLatitude: "35.1954",
        destinationLongitude: "-79.4695",
        playerCount: "32",
        golfDays: "4"
    };
    for(let day = 1; day <= 4; day++){
        preview[`day${day}Date`] = `2027-04-${21 + day}`;
        preview[`day${day}Rounds`] = "2";
        preview[`round${day * 2 - 1}Course`] = `Festival Course ${day} · Morning`;
        preview[`round${day * 2}Course`] = `Festival Course ${day} · Afternoon`;
    }
    return preview;
}
// Made-up pieces for the randomized mock trip (fictional people, courses and restaurants; real places and airports).
const TRIP_NAMES = [
    "Spring Golf Getaway",
    "Buddies Trip",
    "Annual Golf Weekend",
    "The Classic",
    "Fairway Escape",
    "Links Week",
    "Birthday Golf Trip",
    "The Invitational"
];
const PLACES = [
    {
        destination: "Scottsdale, AZ, USA",
        lat: "33.4942",
        lng: "-111.9261",
        airport: "PHX",
        town: "Scottsdale"
    },
    {
        destination: "Pinehurst, NC, USA",
        lat: "35.1954",
        lng: "-79.4695",
        airport: "RDU",
        town: "Pinehurst"
    },
    {
        destination: "Myrtle Beach, SC, USA",
        lat: "33.6891",
        lng: "-78.8867",
        airport: "MYR",
        town: "Myrtle Beach"
    },
    {
        destination: "Bandon, OR, USA",
        lat: "43.1190",
        lng: "-124.4084",
        airport: "OTH",
        town: "Bandon"
    },
    {
        destination: "Kohler, WI, USA",
        lat: "43.7397",
        lng: "-87.7817",
        airport: "MKE",
        town: "Kohler"
    },
    {
        destination: "Palm Springs, CA, USA",
        lat: "33.8303",
        lng: "-116.5453",
        airport: "PSP",
        town: "Palm Springs"
    },
    {
        destination: "St Andrews, UK",
        lat: "56.3398",
        lng: "-2.7967",
        airport: "EDI",
        town: "St Andrews"
    },
    {
        destination: "Cabo San Lucas, B.C.S., Mexico",
        lat: "22.8905",
        lng: "-109.9167",
        airport: "SJD",
        town: "Cabo San Lucas"
    }
];
const HOME_AIRPORTS = [
    "RDU",
    "ATL",
    "ORD",
    "DFW",
    "BOS",
    "DEN",
    "SEA",
    "LAX",
    "JFK",
    "MSP",
    "CLT"
];
const AIRLINES = [
    {
        name: "American Airlines",
        code: "AA"
    },
    {
        name: "Delta",
        code: "DL"
    },
    {
        name: "United",
        code: "UA"
    },
    {
        name: "Southwest",
        code: "WN"
    }
];
const COURSE_WORDS = [
    [
        "Desert",
        "Canyon",
        "Pine",
        "Ocean",
        "Eagle",
        "Heron",
        "Willow",
        "Granite",
        "Coyote",
        "Sandpiper"
    ],
    [
        "Ridge",
        "Dunes",
        "Valley",
        "Links",
        "Creek",
        "Point",
        "Hollow",
        "Bluff",
        "Meadows",
        "Pines"
    ]
];
const RESTAURANTS = [
    "Fireside Grill",
    "Canyon Steakhouse",
    "The Clubhouse Tavern",
    "Harbor Oyster Bar",
    "Saltgrass Kitchen",
    "The 19th Hole",
    "Mesa Cantina",
    "Copper Pot Bistro",
    "Driftwood Smokehouse",
    "Pin High Pizza"
];
const LODGING = [
    "The Fairway Villas",
    "Links Lodge",
    "Seaside Golf Resort",
    "Ridgeview Inn",
    "The Clubhouse Suites",
    "Palm Court Resort"
];
const ROUND_FORMATS = [
    "singles",
    "fourball",
    "foursome",
    "scramble",
    "shamble",
    "chapman",
    "stableford",
    "singlesstroke"
];
const FIRST = [
    "Alex",
    "Jordan",
    "Taylor",
    "Casey",
    "Riley",
    "Morgan",
    "Jamie",
    "Drew",
    "Avery",
    "Quinn",
    "Parker",
    "Reese",
    "Logan",
    "Hayden",
    "Cameron",
    "Rowan",
    "Blake",
    "Emerson",
    "Finley",
    "Sawyer"
];
const LAST = [
    "Brooks",
    "Carter",
    "Diaz",
    "Ellis",
    "Foster",
    "Grant",
    "Hayes",
    "Irwin",
    "Jensen",
    "Keller",
    "Lopez",
    "Monroe",
    "Nash",
    "Ortiz",
    "Price",
    "Quinn",
    "Reyes",
    "Shaw",
    "Turner",
    "Vance"
];
const pickFrom = (random, list)=>list[Math.floor(random() * list.length)];
function busyNames(count) {
    return Array.from({
        length: count
    }, (_, index)=>{
        const round = Math.floor(index / FIRST.length);
        return `${FIRST[index % FIRST.length]} ${LAST[(index + 3 * round) % LAST.length]}`;
    });
}
/** A clock time between `from` and `to` ("HH:MM", inclusive) on a `step`-minute grid. */ const timeBetween = (random, from, to, step = 10)=>{
    const minutes = (time)=>Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
    const slots = Math.floor((minutes(to) - minutes(from)) / step);
    const at = minutes(from) + step * Math.floor(random() * (slots + 1));
    return `${String(Math.floor(at / 60)).padStart(2, "0")}:${String(at % 60).padStart(2, "0")}`;
};
const addMinutes = (stamp, minutes)=>new Date(Date.parse(`${stamp}:00Z`) + minutes * 60000).toISOString().slice(0, 16);
function randomMockTrip(mock, seed, playerCount) {
    const random = seededRandom(seed);
    const place = pickFrom(random, PLACES);
    const home = pickFrom(random, HOME_AIRPORTS.filter((code)=>code !== place.airport));
    const airline = pickFrom(random, AIRLINES);
    const players = playerCount ?? (random() < 0.8 ? 4 * (1 + Math.floor(random() * 8)) : 4 + Math.floor(random() * 29));
    const used = new Set();
    const names = Array.from({
        length: players
    }, ()=>{
        let name = "";
        do name = `${pickFrom(random, FIRST)} ${pickFrom(random, LAST)}`;
        while (used.has(name) && used.size < FIRST.length * LAST.length)
        used.add(name);
        return name;
    });
    const golfDays = 2 + Math.floor(random() * 3);
    const arrival = new Date(Date.UTC(2027, 0, 1) + (30 + Math.floor(random() * 300)) * 86400000).toISOString().slice(0, 10);
    const departure = shiftDay(arrival, golfDays + 1);
    const preview = {
        ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GOLF_TRIP_MOCK_DRAFT"],
        yourName: names[0],
        tripName: pickFrom(random, TRIP_NAMES),
        destination: place.destination,
        destinationLatitude: place.lat,
        destinationLongitude: place.lng,
        playerCount: String(players),
        golfDays: String(golfDays),
        startDate: arrival,
        endDate: departure,
        knowsFlights: "yes",
        knowsLodging: "yes",
        knowsTransportation: "yes"
    };
    const items = [];
    const add = (id, kind, details, startsAt, endsAt, source)=>items.push({
            id,
            kind,
            details,
            startsAt,
            ...endsAt ? {
                endsAt
            } : {},
            createdBy: "organizer",
            source,
            joinPolicy: "none",
            optOutAllowed: kind !== "teeTime"
        });
    // Getting there: morning flight, rental car after landing, hotel at check-in time.
    const outAt = `${arrival}T${timeBetween(random, "06:00", "09:30")}`;
    const landsAt = addMinutes(outAt, 120 + 10 * Math.floor(random() * 19));
    add("rnd-flight-out", "flight", {
        airline: airline.name,
        flightNumber: `${airline.code}${100 + Math.floor(random() * 2800)}`,
        from: home,
        to: place.airport
    }, outAt, landsAt, "mine");
    // Golf days, rounds, courses, formats and tee times.
    let round = 0;
    const formats = [];
    for(let day = 1; day <= golfDays; day++){
        const date = shiftDay(arrival, day);
        const count = random() < 0.6 ? 1 : 2;
        preview[`day${day}Date`] = date;
        preview[`day${day}Rounds`] = String(count);
        const times = count === 1 ? [
            timeBetween(random, "07:00", "09:50")
        ] : [
            timeBetween(random, "07:00", "08:30"),
            timeBetween(random, "12:30", "13:30")
        ];
        for (const time of times){
            round++;
            const course = `${pickFrom(random, COURSE_WORDS[0])} ${pickFrom(random, COURSE_WORDS[1])} GC`;
            const format = pickFrom(random, ROUND_FORMATS);
            formats.push(format);
            preview[`round${round}Course`] = course;
            preview[`round${round}Format`] = (__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GOLF_MATCH_PREVIEWS"][format] ?? __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GOLF_MATCH_PREVIEW"]).formatDef?.label ?? format;
            preview[`round${round}Scoring`] = pickFrom(random, [
                "Gross",
                "Net",
                "Both"
            ]);
            add(`rnd-tee-${round}`, "teeTime", {
                name: course,
                note: `Round ${round}`
            }, `${date}T${time}`, undefined, "organizer");
        }
    }
    // The rest of the stay: car, hotel, a dinner every night, the flight home.
    const homeAt = `${departure}T${timeBetween(random, "12:00", "17:00")}`;
    add("rnd-car", "ride", {
        rideType: "rental",
        place: `${place.airport} · Rental Car Center`,
        seats: 4
    }, addMinutes(landsAt, 40), addMinutes(homeAt, -120), "mine");
    add("rnd-hotel", "lodging", {
        name: pickFrom(random, LODGING),
        place: place.town
    }, `${arrival}T${random() < 0.5 ? "15:00" : "16:00"}`, `${departure}T${random() < 0.5 ? "10:00" : "11:00"}`, "mine");
    for(let night = 0; night <= golfDays; night++){
        add(`rnd-dinner-${night}`, "dining", {
            name: pickFrom(random, RESTAURANTS),
            note: `Reservation for ${players}`
        }, `${shiftDay(arrival, night)}T${timeBetween(random, "18:30", "20:00", 15)}`, undefined, "organizer");
    }
    add("rnd-flight-home", "flight", {
        airline: airline.name,
        flightNumber: `${airline.code}${100 + Math.floor(random() * 2800)}`,
        from: place.airport,
        to: home
    }, homeAt, addMinutes(homeAt, 120 + 10 * Math.floor(random() * 19)), "mine");
    const members = names.map((name, index)=>({
            id: `rnd-p${index}`,
            name,
            role: index === 0 ? "organizer" : "player"
        }));
    const participants = items.flatMap((item)=>item.source === "organizer" ? members.map((member)=>({
                itemId: item.id,
                memberId: member.id,
                status: "going"
            })) : [
            {
                itemId: item.id,
                memberId: members[0].id,
                status: "going"
            }
        ]);
    const travel = {
        meId: members[0].id,
        members,
        items: items.sort((x, y)=>x.startsAt.localeCompare(y.startsAt)),
        participants
    };
    // Golf: round 1's format, the field, random scores with round 1 in play.
    const sample = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GOLF_MATCH_PREVIEWS"][formats[0]] ?? __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GOLF_MATCH_PREVIEW"];
    const scoring = preview.round1Scoring;
    const field = {
        ...populatedMatch(sample, players, names),
        round: 1,
        course: preview.round1Course,
        roundDate: preview.day1Date,
        roundCount: round,
        scoring,
        handicap: scoring !== "Gross"
    };
    return {
        ...mock,
        preview,
        travel,
        previewMatch: withRoundState(field, "live", true, seed)
    };
}
const JUST_CREATED_TRAVEL = {
    meId: "organizer",
    members: [
        {
            id: "organizer",
            name: JUST_CREATED_DRAFT.yourName,
            role: "organizer"
        }
    ],
    items: [],
    participants: []
};
function simulatorTripData(mock, maroon, config) {
    if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripScenario$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isTripScenario"])(config)) return scenarioTripData(mock, config);
    const { source, state } = config;
    let base = source === "maroon" ? maroon : mock;
    if (source === "empty") {
        // Just created: the onboarding answers, round 1 not started, no players' scores, and travel with only the organizer (so
        // the Itinerary is empty and + Add works).
        const side = {
            winPct: 0,
            fairwayPct: "—",
            greenPct: "—",
            putts: "—",
            score: "—"
        };
        const draft = JUST_CREATED_DRAFT;
        base = {
            preview: {
                ...draft
            },
            previewMatch: {
                ...mock.previewMatch ?? __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GOLF_MATCH_PREVIEW"],
                course: draft.round1Course,
                roundDate: draft.day1Date,
                matches: [],
                leaderboard: [],
                round: 1,
                roundCount: 4,
                sides: [
                    {
                        ...side,
                        name: "Team A"
                    },
                    {
                        ...side,
                        name: "Team B"
                    }
                ]
            },
            flights: {
                summary: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripFlights$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["flightSummary"])([], draft.startDate),
                href: null
            },
            travel: JUST_CREATED_TRAVEL
        };
    }
    if (source === "masters") {
        // The official trip from scratch: no scores, matches or players yet (only Cade), no rounds' courses picked.
        const side = {
            winPct: 0,
            fairwayPct: "—",
            greenPct: "—",
            putts: "—",
            score: "—"
        };
        const draft = MAROON_MASTERS_DRAFT;
        base = {
            preview: {
                ...draft
            },
            previewMatch: {
                course: "Course TBD",
                roundDate: draft.day1Date,
                format: "",
                handicap: false,
                par: [],
                matches: [],
                leaderboard: [],
                round: 1,
                roundCount: 4,
                sides: [
                    {
                        ...side,
                        name: "Team A"
                    },
                    {
                        ...side,
                        name: "Team B"
                    }
                ]
            },
            flights: {
                summary: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripFlights$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["flightSummary"])([], draft.startDate),
                href: null
            },
            travel: MAROON_MASTERS_TRAVEL
        };
    }
    if (source === "mock" && state.seed) base = randomMockTrip(mock, state.seed, state.playerCount);
    if (source === "busy") base = {
        ...mock,
        preview: defaultBusyDraft(),
        previewMatch: populatedMatch(mock.previewMatch ?? __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GOLF_MATCH_PREVIEW"], state.playerCount ?? 32, busyNames(state.playerCount ?? 32))
    };
    const preview = {
        ...base.preview
    };
    // Busy data with a competition setup picked: a competitive trip (the setup decides which competitions it has).
    if (source === "busy" && state.competitionSetup) preview.includesTournament = "yes";
    if (state.competition !== "source") preview.includesTournament = state.competition;
    if (state.playerCount !== null) preview.playerCount = String(state.playerCount);
    let previewMatch = base.previewMatch;
    if (previewMatch && state.format !== "source" && __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GOLF_MATCH_PREVIEWS"][state.format]) {
        const format = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GOLF_MATCH_PREVIEWS"][state.format];
        // Keep the real roster/matches; change only the format presentation metadata.
        previewMatch = {
            ...previewMatch,
            format: format.format,
            formatDef: format.formatDef
        };
    }
    if (previewMatch && state.roundStatus !== "source") previewMatch = withRoundState(previewMatch, state.roundStatus, source !== "maroon", source === "mock" ? state.seed ?? 0 : 0);
    const roster = [
        preview.rosterMaroon,
        preview.rosterWhite
    ].flatMap((value)=>(value ?? '').split(',')).map((value)=>value.trim()).filter(Boolean).map(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getPlayerDisplayName"]);
    const names = roster.length ? roster : previewMatch?.leaderboard.map((row)=>row.golfer.name) ?? [];
    const sourceTravel = base.travel;
    const travel = source === "busy" && sourceTravel ? {
        ...sourceTravel,
        members: names.map((name, index)=>({
                ...sourceTravel.members[index] ?? {
                    id: "busy-member-" + index,
                    role: "player"
                },
                name
            }))
    } : sourceTravel ?? {
        meId: 'dev-organizer',
        members: names.map((name, index)=>({
                id: index === 0 ? 'dev-organizer' : 'dev-member-' + index,
                name,
                role: index === 0 ? 'organizer' : 'player'
            })),
        items: [],
        participants: []
    };
    return {
        ...base,
        preview,
        previewMatch,
        travel
    };
}
function simulatorRoundLive(roundStatus, match) {
    if (roundStatus !== "source") return roundStatus === "live" || roundStatus === "roundEnd";
    return Boolean(match?.leaderboard.some((row)=>row.holes.some((strokes)=>strokes !== null) && row.holes.some((strokes)=>strokes === null)));
}
function simulatorScorecard(roundStatus, par, opponentCard = "match") {
    if (roundStatus !== "roundEnd" || !par?.length) return undefined;
    const random = seededRandom(20261005);
    const miss = ()=>[
            "left",
            "right",
            "up",
            "down"
        ][Math.floor(random() * 4)];
    const greens = par.map(()=>random() < 0.45 ? "center" : miss());
    return {
        opponentHoles: par.map((holePar)=>Math.max(1, holePar + [
                -1,
                0,
                0,
                0,
                1,
                1,
                2
            ][Math.floor(random() * 7)])),
        // On the green in regulation: usually two putts, sometimes one or three. Missed greens: a chip close, one or two putts.
        putts: greens.map((green)=>green === "center" ? [
                1,
                2,
                2,
                2,
                3
            ][Math.floor(random() * 5)] : [
                1,
                1,
                2
            ][Math.floor(random() * 3)]),
        fairways: par.map((holePar)=>holePar === 3 ? null : random() < 0.55 ? "center" : random() < 0.5 ? "left" : "right"),
        greens,
        // One player, one hole, one stroke off on the other phone; which player alternates with the seed.
        otherCardDiff: opponentCard === "mismatch" ? {
            player: random() < 0.5 ? "me" : "opponent",
            hole: Math.floor(random() * par.length),
            delta: random() < 0.5 ? -1 : 1
        } : undefined
    };
}
/** Which day (date) and which slot that day (0 = morning, 1 = afternoon) round `round` falls on, from the trip's day rows. */ function roundSlot(preview, round) {
    let seen = 0;
    for(let day = 1; day <= 31; day++){
        const date = preview[`day${day}Date`];
        if (!date) break;
        const count = Math.max(1, Number(preview[`day${day}Rounds`]) || 1);
        if (round <= seen + count) return {
            date,
            slot: round - seen - 1
        };
        seen += count;
    }
    return preview.startDate ? {
        date: shiftDay(preview.startDate, round - 1),
        slot: 0
    } : null;
}
function simulatorNow(config, data, roundLive) {
    if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripScenario$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isTripScenario"])(config)) return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripScenario$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["scenarioClock"])(config.state);
    const preview = data.preview ?? {};
    const status = config.state.roundStatus;
    if (status === "source" && (!roundLive || config.source === "maroon" || config.source === "empty" || config.source === "masters")) return undefined;
    if (status === "scheduled") return preview.startDate ? `${shiftDay(preview.startDate, -1)}T18:00:00` : undefined;
    if (status === "complete") return preview.endDate ? `${shiftDay(preview.endDate, 1)}T12:00:00` : undefined;
    const round = status === "between" ? 3 : data.previewMatch?.round ?? 1;
    const at = roundSlot(preview, round);
    if (!at) return undefined;
    const times = at.slot === 0 ? {
        live: "10:30",
        end: "12:35",
        after: "12:45"
    } : {
        live: "15:30",
        end: "17:35",
        after: "17:45"
    };
    return `${at.date}T${status === "between" ? times.after : status === "roundEnd" ? times.end : times.live}:00`;
}
/** Fictional scenario: one roster, schedule and clock shared by all trip surfaces. */ function scenarioTripData(mock, config) {
    const state = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripScenario$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeTripScenario"])(config.state), length = state.tripLength ?? 4, perDay = state.tripRoundsPerDay ?? 1, count = state.playerCount ?? 8;
    const randomized = randomMockTrip(mock, state.seed ?? (config.source === "busy" ? 291 : 137), count);
    const names = config.source === "busy" && state.seed === undefined ? busyNames(count) : randomized.travel.members.map((member)=>member.name);
    const preview = Object.fromEntries(Object.entries(randomized.preview ?? {}).filter(([key])=>!/^(day\d+|round\d+|roster)/.test(key)));
    Object.assign(preview, {
        tripName: config.source === "busy" ? "Summer Golf Festival" : randomized.preview?.tripName,
        playerCount: String(count),
        yourName: names[0],
        includesTournament: state.competition,
        golfDays: String(length),
        startDate: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripScenario$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SCENARIO_START"],
        endDate: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripScenario$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["scenarioDay"])(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripScenario$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SCENARIO_START"], length - 1)
    });
    const team = state.competitionSetup === "team" || state.competitionSetup === "both", teamsReady = team && state.draftProgress !== "team-draft";
    const half = Math.ceil(count / 2);
    if (teamsReady) {
        preview.rosterMaroon = names.slice(0, half).join(",");
        preview.rosterWhite = names.slice(half).join(",");
    }
    const members = names.map((name, index)=>({
            id: "scenario-" + index,
            name,
            role: index === 0 ? "organizer" : "player"
        }));
    const items = [];
    const sample = state.format !== "source" && __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GOLF_MATCH_PREVIEWS"][state.format] ? __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GOLF_MATCH_PREVIEWS"][state.format] : __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GOLF_MATCH_PREVIEW"];
    for(let day = 0; day < length; day++){
        const date = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripScenario$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["scenarioDay"])(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripScenario$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SCENARIO_START"], day);
        preview["day" + (day + 1) + "Date"] = date;
        preview["day" + (day + 1) + "Rounds"] = String(perDay);
        for(let slot = 0; slot < perDay; slot++){
            const round = day * perDay + slot + 1, course = randomized.preview?.["round" + round + "Course"] || "Festival Course " + (day + 1), time = slot === 0 ? "09:00" : "14:00";
            preview["round" + round + "Course"] = course;
            preview["round" + round + "Format"] = sample.formatDef?.label ?? "Singles";
            preview["round" + round + "Scoring"] = "Both";
            items.push({
                id: "scenario-round-" + round,
                kind: "teeTime",
                details: {
                    name: course,
                    note: "Round " + round
                },
                startsAt: date + "T" + time,
                createdBy: members[0].id,
                source: "organizer",
                joinPolicy: "none",
                optOutAllowed: false
            });
        }
        items.push({
            id: "scenario-dinner-" + day,
            kind: "dining",
            details: {
                name: "Group dinner",
                note: "Reservation for " + count
            },
            startsAt: date + "T19:00",
            createdBy: members[0].id,
            source: "organizer",
            joinPolicy: "none",
            optOutAllowed: true
        });
    }
    const current = state.tripMoment === "complete" ? length * perDay : state.tripMoment === "during" ? ((state.tripDay ?? 1) - 1) * perDay + (state.tripRoundSlot ?? 1) : 1;
    let field = populatedMatch(sample, count, names);
    const golfers = field.leaderboard.map((row)=>row.golfer);
    if (team) {
        field = {
            ...field,
            matches: teamsReady && state.draftProgress === "ready" ? Array.from({
                length: half
            }, (_, index)=>({
                    left: golfers[index],
                    right: golfers[half + index],
                    gross: null,
                    net: null
                })) : []
        };
    }
    field = {
        ...field,
        round: current,
        roundCount: length * perDay,
        roundDate: preview["day" + Math.ceil(current / perDay) + "Date"],
        course: preview["round" + current + "Course"],
        scoring: "Both",
        handicap: true
    };
    const status = state.roundStatus === "source" ? "live" : state.roundStatus;
    let match = withRoundState(field, status === "scheduled" && current > 1 ? "live" : status, true, state.seed ?? 0, current);
    if (status === "scheduled" && current > 1) {
        const numeric = (value)=>value === "E" ? 0 : Number(value) || 0;
        match = {
            ...match,
            matches: roundByRoundMatches(field, current, "pre", state.seed ?? 0),
            leaderboard: match.leaderboard.map((row)=>({
                    ...row,
                    holes: Array(18).fill(null),
                    putts: Array(18).fill(null),
                    thru: "",
                    today: "-",
                    netToday: "-",
                    total: toParLabel(numeric(row.total) - numeric(row.today)),
                    netTotal: toParLabel(numeric(row.netTotal) - numeric(row.netToday)),
                    golfer: {
                        ...row.golfer,
                        thru: "",
                        score: "-"
                    }
                }))
        };
    }
    // Keep source roster order stable even when ranking changes.
    match = {
        ...match,
        leaderboard: names.map((name)=>match.leaderboard.find((row)=>row.golfer.name === name))
    };
    match = scenarioRoundHistory(match, preview, status, state.seed ?? 0);
    const { travel, flights } = scenarioTravelBookings(preview, state, members, items, randomized.travel);
    return {
        preview,
        previewMatch: match,
        travel,
        flights
    };
}
/** Per-round scorecards stay identical when moving the scenario clock forward. */ function scenarioRoundHistory(match, preview, status, seed) {
    const totals = new Map();
    const snapshots = [];
    const pairings = [];
    for(let round = 1; round <= match.round; round++){
        const played = round < match.round || ![
            "scheduled",
            "live"
        ].includes(status) ? 18 : status === "live" ? 9 : 0;
        const leaderboard = match.leaderboard.map((row, index)=>{
            const holes = mixedRound(index, "scenario-round", match.par, played, 0, seed + round * 104729).holes;
            const today = holes.reduce((sum, strokes, hole)=>sum + (strokes === null ? 0 : strokes - (match.par[hole] ?? 4)), 0);
            const netToday = today - Math.round((row.golfer.hcp ?? 0) * played / 18);
            const points = holes.reduce((sum, strokes, hole)=>sum + (strokes === null ? 0 : Math.max(0, 2 + (match.par[hole] ?? 4) - strokes)), 0);
            const before = totals.get(row.golfer.name) ?? {
                gross: 0,
                net: 0,
                points: 0
            };
            totals.set(row.golfer.name, {
                gross: before.gross + today,
                net: before.net + netToday,
                points: before.points + points
            });
            const thru = played === 18 ? "F" : played ? String(played) : "";
            return {
                ...row,
                holes,
                putts: holes.map((strokes, hole)=>strokes === null ? null : strokes < (match.par[hole] ?? 4) ? 1 : strokes > (match.par[hole] ?? 4) && (index + hole) % 4 === 0 ? 3 : 2),
                today: played ? toParLabel(today) : "-",
                netToday: played ? toParLabel(netToday) : "-",
                total: round > 1 || played ? toParLabel(before.gross + today) : "-",
                netTotal: round > 1 || played ? toParLabel(before.net + netToday) : "-",
                pointsToday: points,
                pointsTotal: before.points + points,
                thru,
                golfer: {
                    ...row.golfer,
                    course: preview["round" + round + "Course"] ?? match.course,
                    thru: thru === "F" ? "F" : played ? "Thru " + played : "",
                    score: played ? toParLabel(today) : "-"
                }
            };
        });
        const value = (text)=>text === "E" ? 0 : Number(text) || 0;
        const order = [
            ...leaderboard
        ].sort((a, b)=>value(a.total) - value(b.total) || a.golfer.name.localeCompare(b.golfer.name));
        for (const row of leaderboard){
            const index = order.findIndex((other)=>other.total === row.total), tied = order.filter((other)=>other.total === row.total).length > 1;
            row.position = played || round > 1 ? (tied ? "T" : "") + String(index + 1) : "-";
        }
        snapshots.push({
            round,
            standingsRound: round,
            par: [
                ...match.par
            ],
            leaderboard
        });
        const updated = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchCenter$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["withHoleStandings"])({
            ...match,
            round,
            roundStandings: undefined,
            leaderboard,
            matches: match.matches.filter((pair)=>(pair.round ?? match.round) === round).map((pair)=>({
                    ...pair,
                    result: undefined
                }))
        });
        pairings.push(...updated.matches.map((pair)=>({
                ...pair,
                sides: [
                    "left",
                    "right"
                ].map((side, index)=>{
                    const comp = pair[side] ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeCompetitor"])(pair[side]) : null;
                    const rows = comp?.golfers.flatMap((g)=>leaderboard.filter((row)=>row.golfer.name === g.name)) ?? [];
                    const holes = rows.flatMap((row)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$scenarioTripStats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["scenarioHoleDetails"])(row, round, match.par));
                    const fairways = holes.filter((h)=>h.par !== 3 && h.fairway !== null), greens = holes.filter((h)=>h.green !== null);
                    const leftPct = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["matchWinPct"])(pair.gross, played, played === 18);
                    const score = rows.length ? rows.reduce((sum, row)=>sum + (row.today === "E" ? 0 : Number(row.today) || 0), 0) / rows.length : 0;
                    return {
                        ...pair.sides?.[index] ?? match.sides[index],
                        winPct: index === 0 ? leftPct : 100 - leftPct,
                        fairwayPct: fairways.length ? Math.round(fairways.filter((h)=>h.fairway === "center").length / fairways.length * 100) + "%" : "-",
                        greenPct: greens.length ? Math.round(greens.filter((h)=>h.green === "center").length / greens.length * 100) + "%" : "-",
                        putts: holes.length ? String(Math.round(holes.reduce((sum, h)=>sum + (h.putts ?? 0), 0) / Math.max(1, rows.length))) : "-",
                        score: holes.length ? toParLabel(Math.round(score)) : "-"
                    };
                })
            })));
    }
    pairings.push(...match.matches.filter((pair)=>(pair.round ?? match.round) > match.round));
    return {
        ...match,
        roundStandings: snapshots,
        leaderboard: snapshots.at(-1).leaderboard,
        matches: pairings
    };
}
/** Bookings are fictional, trip-local wall times; never live airline schedules. */ function scenarioTravelBookings(preview, state, members, plans, template) {
    const random = seededRandom((state.seed ?? 137) + 907), arrival = preview.startDate, departure = preview.endDate;
    const airport = template.items.find((item)=>item.kind === "flight")?.details.to ?? "PSP";
    const twoRounds = state.tripRoundsPerDay === 2;
    const items = plans.map((item)=>item.kind !== "dining" ? item : {
            ...item,
            startsAt: item.startsAt.startsWith(departure) ? departure + "T13:15" : item.startsAt,
            endsAt: item.startsAt.startsWith(departure) ? departure + "T13:45" : item.startsAt.slice(0, 10) + "T20:30",
            details: {
                name: item.startsAt.startsWith(departure) ? "The Clubhouse Tavern" : pickFrom(random, RESTAURANTS),
                note: (item.startsAt.startsWith(departure) ? "Farewell lunch" : "Dinner") + " - reservation for " + members.length
            }
        });
    const participants = items.flatMap((item)=>members.map((member)=>({
                itemId: item.id,
                memberId: member.id,
                status: "going"
            })));
    const add = (item, guests)=>{
        items.push(item);
        participants.push(...guests.map((member)=>({
                itemId: item.id,
                memberId: member.id,
                status: "going"
            })));
    };
    const flights = [];
    for(let start = 0; start < members.length; start += 8){
        const group = Math.floor(start / 8), guests = members.slice(start, start + 8), home = pickFrom(random, HOME_AIRPORTS.filter((code)=>code !== airport)), airline = pickFrom(random, AIRLINES);
        const landing = addMinutes(arrival + "T05:00", group * 5), duration = (airport === "EDI" ? 9 : airport === "SJD" ? 5 : 3) * 60 + 30 * Math.floor(random() * 3);
        const inbound = addMinutes(landing, -duration), returnAt = addMinutes(departure + (twoRounds ? "T21:45" : "T18:45"), group * 15), returnLanding = addMinutes(returnAt, duration);
        for (const [direction, from, to, startsAt, endsAt] of [
            [
                "arrival",
                home,
                airport,
                inbound,
                landing
            ],
            [
                "return",
                airport,
                home,
                returnAt,
                returnLanding
            ]
        ]){
            const id = "scenario-flight-" + group + "-" + direction, flightNumber = airline.code + (100 + Math.floor(random() * 2800));
            add({
                id,
                kind: "flight",
                details: {
                    airline: airline.name,
                    flightNumber,
                    from,
                    to
                },
                startsAt,
                endsAt,
                createdBy: guests[0].id,
                source: "mine",
                joinPolicy: "none",
                optOutAllowed: true
            }, guests);
            if (start === 0) flights.push({
                id,
                direction,
                airline: airline.name,
                flightNumber,
                departureAirport: from,
                arrivalAirport: to,
                departureLocal: startsAt,
                arrivalLocal: endsAt,
                confirmationNumber: null,
                notes: null,
                source: "manual",
                liveStatus: null,
                departureTerminal: null,
                departureGate: null,
                arrivalTerminal: null,
                arrivalGate: null
            });
        }
        for(let seat = 0; seat < guests.length; seat += 4){
            const riders = guests.slice(seat, seat + 4), vendor = pickFrom(random, [
                "Fairway Rentals",
                "Links Auto",
                "Clubhouse Car Hire"
            ]), vehicle = pickFrom(random, [
                "SUV",
                "Minivan",
                "Estate car"
            ]);
            add({
                id: "scenario-car-" + (start + seat),
                kind: "ride",
                details: {
                    rideType: "rental",
                    seats: 4,
                    place: airport + " Rental Center - " + vendor,
                    name: vendor,
                    note: vehicle + "; allow travel time to the course"
                },
                startsAt: addMinutes(landing, 45),
                endsAt: addMinutes(returnAt, -135),
                createdBy: riders[0].id,
                source: "mine",
                joinPolicy: "none",
                optOutAllowed: true
            }, riders);
        }
    }
    if ((state.tripLength ?? 4) > 1) {
        add({
            id: "scenario-hotel",
            kind: "lodging",
            details: {
                name: pickFrom(random, LODGING),
                place: preview.destination,
                note: Math.ceil(members.length / 2) + " twin rooms; check out before golf and leave bags with reception"
            },
            startsAt: arrival + (twoRounds ? "T18:15" : "T15:00"),
            endsAt: departure + "T07:15",
            createdBy: members[0].id,
            source: "mine",
            joinPolicy: "none",
            optOutAllowed: true
        }, members);
    }
    Object.assign(preview, {
        knowsFlights: "yes",
        knowsTransportation: "yes",
        knowsLodging: (state.tripLength ?? 4) > 1 ? "yes" : "no"
    });
    const travel = {
        meId: members[0].id,
        members,
        items: items.sort((a, b)=>a.startsAt.localeCompare(b.startsAt)),
        participants
    };
    return {
        travel,
        flights: {
            summary: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripFlights$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["flightSummary"])(flights, (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripScenario$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["scenarioClock"])(state).slice(0, 10)),
            href: null
        }
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/dev/justCreatedStore.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "readJustCreated",
    ()=>readJustCreated,
    "readJustCreatedAll",
    ()=>readJustCreatedAll,
    "resetJustCreated",
    ()=>resetJustCreated,
    "useJustCreatedReady",
    ()=>useJustCreatedReady,
    "useJustCreatedVersion",
    ()=>useJustCreatedVersion,
    "usePersistedState",
    ()=>usePersistedState,
    "writeJustCreated",
    ()=>writeJustCreated
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripSetupStore$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/tripSetupStore.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$SavedTripSetupProvider$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/platform/SavedTripSetupProvider.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature(), _s1 = __turbopack_context__.k.signature(), _s2 = __turbopack_context__.k.signature();
"use client";
;
;
;
/**
 * Dev only — "Just created" trip memory. Everything set up on the Just created trip (Settings choices, your own itinerary
 * items) is saved here as you go, so it survives moving between the trip and Settings and reloading. Stored in this
 * browser's localStorage (shared by the /dev panel and the app frame). "Reset" in the /dev panel clears it, and every
 * page using it starts fresh (the version changes, so keyed components remount).
 */ const KEY = "maroon-dev-just-created-v1";
const VERSION_KEY = `${KEY}:version`;
let cache = null;
const listeners = new Set();
// Sets don't survive JSON on their own: stored as { $set: [...] }.
const replacer = (_key, value)=>value instanceof Set ? {
        $set: [
            ...value
        ]
    } : value;
const reviver = (_key, value)=>value && typeof value === "object" && Array.isArray(value.$set) ? new Set(value.$set) : value;
function storage() {
    try {
        return ("TURBOPACK compile-time falsy", 0) ? "TURBOPACK unreachable" : window.localStorage;
    } catch  {
        return null;
    }
}
function snapshot() {
    if (cache) return cache;
    try {
        cache = JSON.parse(storage()?.getItem(KEY) ?? "{}", reviver);
    } catch  {
        cache = {};
    }
    return cache ?? {};
}
function notify() {
    for (const listener of listeners)listener();
}
function subscribe(listener) {
    listeners.add(listener);
    // The /dev panel and the app frame are separate pages: a reset in one reaches the other through the storage event.
    const onStorage = (event)=>{
        if (event.key === KEY || event.key === VERSION_KEY || event.key === null) {
            cache = null;
            listener();
        }
    };
    window.addEventListener("storage", onStorage);
    return ()=>{
        listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
    };
}
const version = ()=>Number(storage()?.getItem(VERSION_KEY) ?? 0) || 0;
function useJustCreatedReady() {
    _s();
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"])(subscribe, {
        "useJustCreatedReady.useSyncExternalStore": ()=>true
    }["useJustCreatedReady.useSyncExternalStore"], {
        "useJustCreatedReady.useSyncExternalStore": ()=>false
    }["useJustCreatedReady.useSyncExternalStore"]);
}
_s(useJustCreatedReady, "FpwL93IKMLJZuQQXefVtWynbBPQ=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"]
    ];
});
function useJustCreatedVersion() {
    _s1();
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"])(subscribe, version, {
        "useJustCreatedVersion.useSyncExternalStore": ()=>0
    }["useJustCreatedVersion.useSyncExternalStore"]);
}
_s1(useJustCreatedVersion, "FpwL93IKMLJZuQQXefVtWynbBPQ=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"]
    ];
});
function readJustCreatedAll(_version) {
    return {
        ...snapshot()
    };
}
function readJustCreated(field) {
    return snapshot()[field];
}
function writeJustCreated(field, value) {
    const next = {
        ...snapshot(),
        [field]: value
    };
    cache = next;
    try {
        storage()?.setItem(KEY, JSON.stringify(next, replacer));
    } catch  {}
}
function resetJustCreated() {
    cache = {};
    try {
        storage()?.removeItem(KEY);
        // Players' Play / Sit out on the Just created trip (lib/platform/roundRsvp, trip key "empty") go too.
        const rsvp = JSON.parse(storage()?.getItem("golfTripRoundRsvp") ?? "{}");
        if ("empty" in rsvp) {
            delete rsvp.empty;
            storage()?.setItem("golfTripRoundRsvp", JSON.stringify(rsvp));
            window.dispatchEvent(new Event("golf-trip-round-rsvp"));
        }
        storage()?.setItem(VERSION_KEY, String(version() + 1));
    } catch  {}
    notify();
}
function usePersistedState(persist, field, initial) {
    _s2();
    const savedTrip = (0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$SavedTripSetupProvider$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSavedTripSetup"])();
    const [value, setValue] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])({
        "usePersistedState.useState": ()=>{
            const saved = savedTrip ? savedTrip.values[field] : typeof persist === "string" ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripSetupStore$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["readDevSetup"])(persist)[field] : persist ? readJustCreated(field) : undefined;
            return saved !== undefined ? saved : typeof initial === "function" ? initial() : initial;
        }
    }["usePersistedState.useState"]);
    const set = (update)=>{
        if (savedTrip) {
            if (savedTrip.readOnly || !savedTrip.available) return;
            const next = typeof update === "function" ? update(value) : update;
            setValue(next);
            if (![
                "groupStarts",
                "tripScoreEdits",
                "removedPlayers"
            ].includes(field)) savedTrip.write(field, next);
            return;
        }
        setValue((current)=>{
            const next = typeof update === "function" ? update(current) : update;
            if (typeof persist === "string") (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripSetupStore$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["writeDevSetup"])(persist, field, next);
            else if (persist) writeJustCreated(field, next);
            return next;
        });
    };
    return [
        value,
        set
    ];
}
_s2(usePersistedState, "yoRKraXNZ3afIR5uPV1rbRydvdU=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$SavedTripSetupProvider$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSavedTripSetup"]
    ];
});
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/dev/matchDraftPreview.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "MATCH_DRAFT_PREVIEWS",
    ()=>MATCH_DRAFT_PREVIEWS,
    "matchDraftPreviewData",
    ()=>matchDraftPreviewData
]);
const MATCH_DRAFT_PREVIEWS = [
    "Response",
    "Ranks",
    "Randomized"
];
function matchDraftPreviewData(players, courses, startAt = "2027-04-20T18:00", first = "Response") {
    const enough = [
        "A",
        "B"
    ].every((team)=>players.filter((player)=>player.team === team).length >= 2);
    const roster = enough ? players : [
        "Alex Morgan",
        "Jordan Reed",
        "Sam Taylor",
        "Casey Brooks",
        "Riley Parker",
        "Jamie Hayes",
        "Drew Carter",
        "Morgan Lee"
    ].map((name, index)=>({
            id: "preview-" + index,
            name,
            handicap: 6 + index,
            team: index < 4 ? "A" : "B"
        }));
    const methods = [
        first,
        ...MATCH_DRAFT_PREVIEWS.filter((method)=>method !== first)
    ];
    const rounds = [
        ...methods.map((type)=>({
                type,
                perSide: 1
            })),
        ...methods.map((type)=>({
                type,
                perSide: 2
            }))
    ].map(({ type, perSide }, index)=>{
        const date = new Date(Date.parse(startAt + (startAt.length === 16 ? ":00Z" : "Z")) + (index + 2) * 86400000).toISOString().slice(0, 10);
        return {
            key: "preview-" + type + (perSide === 2 ? "-pairs" : ""),
            rankMinutes: 10,
            putForwardMinutes: 10,
            responseMinutes: 10,
            number: index + 2,
            course: courses[index] || "Canyon Ridge",
            format: perSide === 2 ? "Fourball" : "Singles",
            perSide,
            matches: Math.floor(Math.min(...[
                "A",
                "B"
            ].map((team)=>roster.filter((player)=>player.team === team).length)) / perSide),
            type,
            date,
            time: "18:00",
            when: date + " - 6:00 PM"
        };
    });
    return {
        players: roster,
        rounds
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/dev/sampleTripGames.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "sampleTripGames",
    ()=>sampleTripGames
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/roundGames.ts [app-client] (ecmascript)");
;
function sampleTripGames(round, holes, group, field = []) {
    const four = group.slice(0, 4);
    if (four.length < 4) return [];
    const fifth = field.find((name)=>!four.includes(name));
    const played = (fill)=>Array.from({
            length: holes
        }, (_, h)=>h < 9 ? fill(h) : {});
    const inputsFor = {
        wolf: (n)=>played((h)=>{
                const w = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["wolfFor"])(h, [
                    0,
                    holes
                ], n);
                return {
                    wolfPartner: h % 3 === 1 ? null : (w + 1 + h % 2) % n
                };
            }),
        daytona: ()=>played((h)=>{
                const middle = h % 5, rest = [
                    0,
                    1,
                    2,
                    3,
                    4
                ].filter((i)=>i !== middle);
                return {
                    daytona: {
                        middle,
                        left: [
                            rest[0],
                            rest[1]
                        ],
                        right: [
                            rest[2],
                            rest[3]
                        ]
                    }
                };
            }),
        bbb: (n)=>played((h)=>({
                    bbb: {
                        bingo: h % n,
                        bango: (h + 1) % n,
                        bongo: (h + 2) % n
                    }
                })),
        snake: ()=>played((h)=>h === 2 ? {
                    snake: 1
                } : h === 6 ? {
                    snake: 3
                } : {}),
        vegas: ()=>played((h)=>h % 3 === 0 ? {
                    teams: [
                        [
                            0,
                            0,
                            1,
                            1
                        ],
                        [
                            0,
                            1,
                            0,
                            1
                        ],
                        [
                            0,
                            1,
                            1,
                            0
                        ]
                    ][h / 3 % 3]
                } : {})
    };
    const games = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GAMES"].flatMap((def)=>{
        const players = def.players.includes(4) ? four : def.players.includes(3) ? four.slice(0, 3) : def.players.includes(5) && fifth ? [
            ...four,
            fifth
        ] : [];
        if (!players.length) return [];
        const config = {
            id: def.id,
            net: def.id === "skins" || def.id === "match" || def.id === "nassau",
            birdiesDouble: def.id === "wolf",
            ...def.teams ? {
                teams: players.map((_, i)=>i % 2)
            } : {}
        };
        return [
            {
                key: `sample-${def.id}`,
                round,
                players,
                started: true,
                inputs: inputsFor[def.id]?.(players.length) ?? [],
                config
            }
        ];
    });
    return games;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/dev/sampleTripRounds.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "sampleTripRounds",
    ()=>sampleTripRounds,
    "sampleTripStatsView",
    ()=>sampleTripStatsView
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$tripStats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/tripStats.ts [app-client] (ecmascript)");
;
/**
 * DEV ONLY: a made-up trip's saved rounds for previewing Golf → Stats (simulator condition "Sample trip stats"): every
 * player plays three courses of different difficulty, with putts, fairways and greens on every hole. Seeded, so it looks
 * the same every time.
 */ const COURSES = [
    {
        name: "Mission Hills CC",
        par: [
            4,
            5,
            3,
            4,
            4,
            4,
            3,
            5,
            4,
            4,
            4,
            3,
            5,
            4,
            4,
            3,
            4,
            5
        ],
        tough: [
            0,
            0,
            .2,
            .3,
            0,
            .1,
            .4,
            -.2,
            0,
            .1,
            .5,
            .2,
            -.3,
            0,
            .1,
            .3,
            .6,
            -.1
        ]
    },
    {
        name: "PGA West Stadium",
        par: [
            4,
            5,
            4,
            3,
            4,
            3,
            4,
            5,
            4,
            4,
            5,
            4,
            3,
            4,
            4,
            5,
            3,
            4
        ],
        tough: [
            .3,
            .1,
            .4,
            .3,
            .2,
            .5,
            .3,
            0,
            .4,
            .2,
            .1,
            .3,
            .4,
            .2,
            .3,
            0,
            .7,
            .6
        ]
    },
    {
        name: "Indian Wells Celebrity",
        par: [
            4,
            4,
            3,
            5,
            4,
            4,
            3,
            5,
            4,
            4,
            3,
            4,
            5,
            4,
            3,
            4,
            5,
            4
        ],
        tough: [
            -.1,
            0,
            .1,
            -.3,
            0,
            -.1,
            .2,
            -.2,
            0,
            0,
            .1,
            -.1,
            -.4,
            0,
            .2,
            0,
            -.3,
            .1
        ]
    }
];
const SHOTS = [
    "center",
    "center",
    "left",
    "right",
    "center",
    "up",
    "down"
];
function random(seed) {
    let s = seed;
    return ()=>{
        s = (s * 1664525 + 1013904223) % 4294967296;
        return s / 4294967296;
    };
}
function sampleTripRounds(players, seed = 21) {
    const next = random(seed);
    return players.flatMap((player, p)=>COURSES.map((course, c)=>{
            const skill = (player.hcp || 6 + p * 2) / 18;
            const holes = course.par.map((par, i)=>{
                const roll = next() * 0.85 + skill * 0.3 + course.tough[i] * 0.2 - 0.12;
                const strokes = Math.max(2, par + (roll < 0.14 ? -1 : roll < 0.52 ? 0 : roll < 0.84 ? 1 : roll < 0.96 ? 2 : 3));
                const green = strokes <= par ? next() < 0.75 ? "center" : SHOTS[2 + Math.floor(next() * 5)] : SHOTS[Math.floor(next() * SHOTS.length)];
                return {
                    number: i + 1,
                    par,
                    strokes,
                    putts: strokes < par ? 1 : next() < 0.1 + skill * 0.1 ? 3 : next() < 0.15 ? 1 : 2,
                    fairway: par === 3 ? null : SHOTS[Math.floor(next() * SHOTS.length)],
                    green
                };
            });
            return {
                id: `sample-trip:${player.id}:${c}`,
                profileId: player.id,
                source: "trip",
                tripId: "sample-trip",
                tripRoundId: `round-${c + 1}`,
                datePlayed: `2027-01-0${c + 7}`,
                course: {
                    ref: null,
                    name: course.name,
                    place: "Palm Springs, CA"
                },
                tee: null,
                holesPlayed: 18,
                format: "Fourball",
                holes,
                total: holes.reduce((a, h)=>a + h.strokes, 0)
            };
        }));
}
function sampleTripStatsView(players) {
    const rounds = sampleTripRounds(players);
    const stats = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$tripStats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["tripStats"])(rounds, "sample-trip");
    const name = (id)=>players.find((p)=>p.id === id)?.name ?? id;
    return {
        players: stats.players.map((p)=>({
                ...p,
                name: name(p.profileId)
            })),
        trip: stats.trip,
        rounds
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/dev/scenarioTripStats.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "scenarioHoleDetails",
    ()=>scenarioHoleDetails,
    "scenarioTripStats",
    ()=>scenarioTripStats
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/golfTripDraft.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$tripStats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/tripStats.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/formats.ts [app-client] (ecmascript)");
;
;
;
function scenarioHoleDetails(row, round, par) {
    const hash = [
        ...row.golfer.name
    ].reduce((sum, char)=>sum + char.charCodeAt(0), round * 31);
    return row.holes.flatMap((strokes, index)=>strokes === null ? [] : [
            {
                number: index + 1,
                par: par[index] ?? 4,
                strokes,
                putts: row.putts?.[index] ?? 2,
                fairway: par[index] === 3 ? null : (hash + index) % 5 < 3 ? "center" : "right",
                green: (hash + index * 3) % 5 < 3 ? "center" : "left"
            }
        ]);
}
function scenarioTripStats(match, preview, status) {
    const tripId = match.devTripId ?? "scenario-trip", schedule = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["plannedRounds"])(preview);
    const rounds = (match.roundStandings ?? []).filter((snapshot)=>snapshot.round < match.round || status === "between" || status === "complete").flatMap((snapshot)=>{
        const format = preview["round" + snapshot.round + "Format"] ?? "Singles";
        if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["resolveGolfFormat"])(format).countsIndividualStats) return [];
        return snapshot.leaderboard.filter((row)=>row.holes.length === 18 && row.holes.every((strokes)=>strokes !== null)).map((row)=>{
            const holes = scenarioHoleDetails(row, snapshot.round, snapshot.par ?? match.par);
            return {
                id: tripId + ":" + snapshot.round + ":" + row.golfer.name,
                profileId: row.golfer.name,
                source: "trip",
                tripId,
                tripRoundId: "round-" + snapshot.round,
                datePlayed: schedule.find((round)=>round.number === snapshot.round)?.date ?? "",
                course: {
                    ref: null,
                    name: preview["round" + snapshot.round + "Course"] ?? "Course TBD",
                    place: preview.destination ?? ""
                },
                tee: null,
                holesPlayed: 18,
                format,
                holes,
                total: holes.reduce((sum, hole)=>sum + hole.strokes, 0),
                countsForHandicap: false,
                notCountedReason: "Fictional development scenario",
                differential: null,
                enteredBy: "organizer",
                status: "submitted"
            };
        });
    });
    const stats = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$tripStats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["tripStats"])(rounds, tripId);
    return {
        players: stats.players.map((player)=>({
                ...player,
                name: player.profileId
            })),
        trip: stats.trip,
        rounds
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/handicap/archiveIndex.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "archivedDifferential",
    ()=>archivedDifferential,
    "combinedHandicapIndexes",
    ()=>combinedHandicapIndexes,
    "contributingRoundIds",
    ()=>contributingRoundIds,
    "isIndividualScoreFormat",
    ()=>isIndividualScoreFormat
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/whs.ts [app-client] (ecmascript)");
;
// Only formats where a player posts their own individual score count toward
// a handicap (real WHS rule). Alternate Shot/Foursomes never has one — the
// player doesn't play their own ball the whole round — so it's deliberately
// excluded; there's no archived per-player scorecard for it in the first
// place (confirmed with Cade, 2026-09-11). Shared with the one-off
// scripts/backfill-archived-round-format.ts so both agree on what counts.
const INDIVIDUAL_SCORE_FORMATS = [
    "singles",
    "fourball",
    "individual",
    "strokeplay",
    "individualstrokeplay",
    "matchplay",
    "individualmatchplay",
    "fourballmatchplay",
    "fourballstrokeplay"
];
function isIndividualScoreFormat(format) {
    return INDIVIDUAL_SCORE_FORMATS.includes((format ?? "").toLowerCase().replace(/[^a-z]/g, ""));
}
function archivedDifferential(round) {
    const tee = round.teeSetup;
    if (!isIndividualScoreFormat(round.format)) return null;
    if (round.holesPlayed !== 18 || !round.totalScore || !round.datePlayed || !tee || !Number.isFinite(tee.rating) || !tee.rating || !Number.isInteger(tee.slope) || !tee.slope || tee.slope < 55 || tee.slope > 155) return null;
    // A mixed-tee layout needs its own verified composite rating, not the base tee's rating.
    if (Object.values(tee.holeTeeSetIds ?? {}).some((id)=>id !== tee.teeSetId)) return null;
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["calculateDifferential"])(round.totalScore, tee.rating, tee.slope);
}
function handicapInputs(submitted, archived) {
    const eligible = archived.flatMap((round)=>{
        const differential = archivedDifferential(round);
        return differential == null ? [] : [
            {
                id: "archive-" + round.id,
                date: round.datePlayed,
                differential,
                round: round.round
            }
        ];
    }).sort((a, b)=>b.date.localeCompare(a.date) || b.round - a.round);
    const all = [
        ...submitted.map((r)=>({
                id: "submitted-" + r.id,
                date: r.datePlayed,
                differential: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["calculateDifferential"])(r.totalScore, r.rating, r.slope),
                round: 0
            })),
        ...eligible
    ].sort((a, b)=>b.date.localeCompare(a.date) || b.round - a.round);
    return {
        all,
        eligible
    };
}
function contributingRoundIds(submitted, archived, section) {
    const { all, eligible } = handicapInputs(submitted, archived);
    const inputs = section === "overall" ? all : eligible;
    return new Set((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["contributingDifferentialIndexes"])(inputs.map((r)=>r.differential)).map((index)=>inputs[index].id));
}
function combinedHandicapIndexes(submitted, archived) {
    const { all, eligible } = handicapInputs(submitted, archived);
    return {
        index: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["calculateHandicapIndex"])(all.map((r)=>r.differential)),
        maroonTournamentIndex: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["calculateHandicapIndex"])(eligible.map((r)=>r.differential)),
        lowIndex: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["calculateLowIndex"])([
            ...all
        ].reverse().map((r)=>r.differential))
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/handicap/format.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/** A negative calculated index is a plus handicap; differentials retain their mathematical sign. */ __turbopack_context__.s([
    "formatDifferential",
    ()=>formatDifferential,
    "formatHandicapIndex",
    ()=>formatHandicapIndex,
    "formatRoundDate",
    ()=>formatRoundDate,
    "formatToPar",
    ()=>formatToPar
]);
function formatHandicapIndex(value) {
    if (value == null || !Number.isFinite(value)) return "\u2014";
    const rounded = Math.round(value * 10) / 10;
    return rounded < 0 ? `+${Math.abs(rounded).toFixed(1)}` : rounded.toFixed(1);
}
function formatDifferential(value) {
    return value == null || !Number.isFinite(value) ? "\u2014" : (Math.round(value * 10) / 10).toFixed(1);
}
function formatRoundDate(iso) {
    return new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
    });
}
function formatToPar(toPar) {
    if (toPar == null) return "\u2014";
    if (toPar === 0) return "E";
    return toPar > 0 ? `+${toPar}` : `${toPar}`;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/handicap/history.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "handicapHistory",
    ()=>handicapHistory,
    "selectHandicapScores",
    ()=>selectHandicapScores
]);
function selectHandicapScores(rounds, view) {
    if (view === "recent") return rounds.slice(0, 20);
    if (view === "all") return [
        ...rounds
    ];
    return [
        ...rounds
    ].sort((a, b)=>{
        const left = a.round.totalScore, right = b.round.totalScore;
        if (left == null) return right == null ? 0 : 1;
        if (right == null) return -1;
        return view === "highest" ? right - left : left - right;
    });
}
function handicapHistory(archived, submitted, section) {
    // A non-18-hole round (e.g. 2024's 9-hole Cradle "Play 4, Take 3" round)
    // is never a real personal round — already excluded from the index math
    // (archivedDifferential), and per Cade (2026-09-15) it shouldn't even
    // show up in the scores list, not just be excluded from the average.
    const rounds = archived.filter((round)=>round.holesPlayed === 18).map((round)=>({
            source: "archive",
            round
        }));
    if (section === "overall") rounds.push(...submitted.map((round)=>({
            source: "submitted",
            round
        })));
    return rounds.sort((a, b)=>{
        // Archives have a tournament date, not an exact date for each round.
        const aDate = a.source === "archive" ? a.round.tournamentDate : a.round.datePlayed;
        const bDate = b.source === "archive" ? b.round.tournamentDate : b.round.datePlayed;
        return bDate.localeCompare(aDate) || (a.source === "archive" && b.source === "archive" ? b.round.round - a.round.round : 0);
    });
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/handicap/roundInProgress.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * A handicap round that was started but not submitted. Everything about it
 * already lives in this browser's localStorage (the hole-entry wizard saves
 * as you go); this file is the one place that knows the key names and how to
 * read, summarize, and delete that saved state, so the wizard, the hole
 * screen, and the My Handicap home page can never disagree about them.
 * Device-only: a round started on one device isn't visible on another.
 */ __turbopack_context__.s([
    "clearHandicapDraft",
    ()=>clearHandicapDraft,
    "deleteRoundInProgress",
    ()=>deleteRoundInProgress,
    "handicapHoleKey",
    ()=>handicapHoleKey,
    "handicapHolesKey",
    ()=>handicapHolesKey,
    "handicapWizardKey",
    ()=>handicapWizardKey,
    "parseRoundInProgress",
    ()=>parseRoundInProgress,
    "readRoundInProgressRaw",
    ()=>readRoundInProgressRaw,
    "runningTotals",
    ()=>runningTotals
]);
const handicapWizardKey = (playerSlug)=>`handicap-wizard:${playerSlug}`;
const handicapHolesKey = (playerSlug, submissionId)=>`handicap-holes:${playerSlug}:${submissionId}`;
const handicapHoleKey = (playerSlug, submissionId)=>`${handicapHolesKey(playerSlug, submissionId)}:hole`;
function runningTotals(holes, draft, selectedHole) {
    const played = holes.filter((hole)=>hole.number < selectedHole && Number(draft[hole.number]?.score) > 0);
    const totalScore = played.reduce((sum, hole)=>sum + Number(draft[hole.number].score), 0);
    const toPar = totalScore - played.reduce((sum, hole)=>sum + hole.par, 0);
    return {
        totalScore,
        toPar
    };
}
function savedValue(raw) {
    if (!raw) return undefined;
    try {
        const stored = JSON.parse(raw);
        return stored?.version === 1 ? stored.value : undefined;
    } catch  {
        return undefined;
    }
}
function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
function parseRoundInProgress(raw) {
    const wizard = savedValue(raw.wizard);
    if (!isRecord(wizard) || wizard.step !== "holes" || !isRecord(wizard.setup)) return null;
    const { submissionId, course, teeSet, datePlayed } = wizard.setup;
    if (typeof submissionId !== "string" || !isRecord(course) || !isRecord(teeSet) || typeof datePlayed !== "string") return null;
    if (typeof course.name !== "string" || typeof teeSet.name !== "string" || typeof teeSet.rating !== "number" || typeof teeSet.slope !== "number" || !Array.isArray(teeSet.holes)) return null;
    const holes = teeSet.holes;
    if (holes.length === 0) return null;
    const savedHole = Number(savedValue(raw.hole));
    const hole = Math.min(Math.max(1, Math.trunc(savedHole) || 1), holes.length);
    // A hole's score starts at its par; the draft only exists once the player has tapped something.
    const savedDraft = savedValue(raw.draft);
    const draft = {};
    for (const h of holes){
        const entry = isRecord(savedDraft) ? savedDraft[h.number] : undefined;
        draft[h.number] = {
            score: isRecord(entry) && typeof entry.score === "string" ? entry.score : String(h.par)
        };
    }
    return {
        submissionId,
        courseName: course.name,
        teeName: teeSet.name,
        rating: teeSet.rating,
        slope: teeSet.slope,
        datePlayed,
        hole,
        toPar: runningTotals(holes, draft, hole).toPar
    };
}
function readRoundInProgressRaw(storage, playerSlug) {
    const wizard = storage.getItem(handicapWizardKey(playerSlug));
    const submissionId = savedValue(wizard)?.setup?.submissionId;
    if (typeof submissionId !== "string") return {
        wizard,
        draft: null,
        hole: null
    };
    return {
        wizard,
        draft: storage.getItem(handicapHolesKey(playerSlug, submissionId)),
        hole: storage.getItem(handicapHoleKey(playerSlug, submissionId))
    };
}
function clearHandicapDraft(storage, playerSlug, submissionId) {
    storage.removeItem(handicapHolesKey(playerSlug, submissionId));
    storage.removeItem(handicapHoleKey(playerSlug, submissionId));
}
function deleteRoundInProgress(storage, playerSlug) {
    const { wizard } = readRoundInProgressRaw(storage, playerSlug);
    const submissionId = savedValue(wizard)?.setup?.submissionId;
    if (typeof submissionId === "string") clearHandicapDraft(storage, playerSlug, submissionId);
    storage.removeItem(handicapWizardKey(playerSlug));
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/handicap/useRoundInProgress.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "useRoundInProgress",
    ()=>useRoundInProgress
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$roundInProgress$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/roundInProgress.ts [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
"use client";
;
;
const CHANGED = "mm-handicap-round-changed";
function subscribe(callback) {
    window.addEventListener("storage", callback);
    window.addEventListener(CHANGED, callback);
    return ()=>{
        window.removeEventListener("storage", callback);
        window.removeEventListener(CHANGED, callback);
    };
}
function useRoundInProgress(playerSlug) {
    _s();
    const snapshot = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"])(subscribe, {
        "useRoundInProgress.useSyncExternalStore[snapshot]": ()=>{
            try {
                return JSON.stringify((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$roundInProgress$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["readRoundInProgressRaw"])(localStorage, playerSlug));
            } catch  {
                return "";
            }
        }
    }["useRoundInProgress.useSyncExternalStore[snapshot]"], {
        "useRoundInProgress.useSyncExternalStore[snapshot]": ()=>""
    }["useRoundInProgress.useSyncExternalStore[snapshot]"]);
    const round = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useMemo"])({
        "useRoundInProgress.useMemo[round]": ()=>snapshot ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$roundInProgress$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parseRoundInProgress"])(JSON.parse(snapshot)) : null
    }["useRoundInProgress.useMemo[round]"], [
        snapshot
    ]);
    const deleteRound = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useCallback"])({
        "useRoundInProgress.useCallback[deleteRound]": ()=>{
            try {
                (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$roundInProgress$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["deleteRoundInProgress"])(localStorage, playerSlug);
            } catch  {}
            window.dispatchEvent(new Event(CHANGED));
        }
    }["useRoundInProgress.useCallback[deleteRound]"], [
        playerSlug
    ]);
    return {
        round,
        deleteRound
    };
}
_s(useRoundInProgress, "a07qjb7Vu/X3Xpwzp3ZyY8FbjH0=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"]
    ];
});
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/competitionMatchNumber.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "competitionMatchOffset",
    ()=>competitionMatchOffset
]);
function competitionMatchOffset(match, round) {
    return match.matches.filter((pairing)=>(pairing.round ?? match.round) < round).length;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/draftSchedule.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "draftScheduleError",
    ()=>draftScheduleError,
    "matchDraftTimeError",
    ()=>matchDraftTimeError
]);
const stamp = (date, time)=>typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) && typeof time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? Date.parse(date + "T" + time + ":00Z") : NaN;
function matchDraftTimeError(team, date, time) {
    if (team.selection !== "Draft" || !Number.isFinite(stamp(date, time))) return null;
    const teamAt = stamp(team.date, team.time);
    if (!Number.isFinite(teamAt)) return null;
    return stamp(date, time) < teamAt + 600000 ? "Match drafts must be at least 10 minutes after the team draft." : null;
}
function draftScheduleError(setup) {
    const team = {
        selection: setup.teamSelection,
        date: setup.draftDate,
        time: setup.draftTime
    };
    const global = setup.allRoundsMatch;
    const choices = setup.matchSelections;
    const effective = setup.matchPerRound ? Object.values(choices ?? {}) : [
        global,
        ...Object.values(choices ?? {}).map((own)=>({
                ...global,
                method: global?.method,
                date: own.date || global?.date,
                time: own.time || global?.time
            }))
    ];
    for (const choice of effective)if (choice?.method === "Match Draft") {
        const error = matchDraftTimeError(team, choice.date, choice.time);
        if (error) return error;
    }
    return null;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/formats.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "FORMATS",
    ()=>FORMATS,
    "FORMAT_KEYS",
    ()=>FORMAT_KEYS,
    "GOLF_FORMAT_KEYS",
    ()=>GOLF_FORMAT_KEYS,
    "GROUP_SIZE",
    ()=>GROUP_SIZE,
    "TOURNAMENT_FORMAT_KEYS",
    ()=>TOURNAMENT_FORMAT_KEYS,
    "isFormatKey",
    ()=>isFormatKey,
    "isGolfFormatKey",
    ()=>isGolfFormatKey,
    "matchesPerRound",
    ()=>matchesPerRound,
    "matchesPerTeeTime",
    ()=>matchesPerTeeTime,
    "resolveGolfFormat",
    ()=>resolveGolfFormat,
    "teeTimesPerRound",
    ()=>teeTimesPerRound
]);
const GROUP_SIZE = 4;
const FORMATS = {
    Singles: {
        key: "Singles",
        label: "Singles Match Play",
        description: "One golfer against one golfer in hole-by-hole match play.",
        playersPerSide: 1,
        countsIndividualStats: true,
        scoringMethod: "match_play",
        teamStructure: "individual",
        layoutTemplate: "versus_match",
        defaultSlide: "Match",
        supportedSlides: [
            "Match",
            "Leaderboard",
            "Overview"
        ]
    },
    Fourball: {
        key: "Fourball",
        label: "Fourball",
        description: "Pairs, each golfer plays their own ball; the better score counts.",
        playersPerSide: 2,
        countsIndividualStats: true,
        scoringMethod: "match_play",
        teamStructure: "pair",
        layoutTemplate: "versus_match",
        defaultSlide: "Match",
        supportedSlides: [
            "Match",
            "Leaderboard",
            "Overview"
        ]
    },
    Foursome: {
        key: "Foursome",
        label: "Alternate Shot",
        description: "Pairs share one ball and take turns hitting it.",
        playersPerSide: 2,
        countsIndividualStats: false,
        scoringMethod: "match_play",
        teamStructure: "pair",
        layoutTemplate: "versus_match",
        defaultSlide: "Match",
        supportedSlides: [
            "Match",
            "Leaderboard",
            "Overview"
        ]
    },
    SinglesStroke: {
        key: "SinglesStroke",
        label: "Singles Stroke Play",
        description: "Individual stroke play against the field.",
        playersPerSide: 1,
        countsIndividualStats: true,
        scoringMethod: "stroke_play",
        teamStructure: "individual",
        layoutTemplate: "stroke_leaderboard",
        defaultSlide: "Leaderboard",
        supportedSlides: [
            "Leaderboard",
            "Overview"
        ]
    },
    Scramble: {
        key: "Scramble",
        label: "Scramble",
        description: "Teams hit from the best shot on every stroke until holed out.",
        playersPerSide: 4,
        countsIndividualStats: false,
        scoringMethod: "stroke_play",
        teamStructure: "team",
        layoutTemplate: "stroke_leaderboard",
        defaultSlide: "Leaderboard",
        supportedSlides: [
            "Leaderboard",
            "Match",
            "Overview"
        ]
    },
    Shamble: {
        key: "Shamble",
        label: "Shamble",
        description: "Teams pick the best tee shot, then each golfer plays their own ball into the hole.",
        playersPerSide: 4,
        countsIndividualStats: true,
        scoringMethod: "stroke_play",
        teamStructure: "team",
        layoutTemplate: "stroke_leaderboard",
        defaultSlide: "Leaderboard",
        supportedSlides: [
            "Leaderboard",
            "Overview"
        ]
    },
    BestBall: {
        key: "BestBall",
        label: "Best Ball",
        description: "Each golfer plays their own ball; the lowest score in the group or pair counts.",
        playersPerSide: 2,
        countsIndividualStats: true,
        scoringMethod: "stroke_play",
        teamStructure: "pair",
        layoutTemplate: "stroke_leaderboard",
        defaultSlide: "Leaderboard",
        supportedSlides: [
            "Leaderboard",
            "Match",
            "Overview"
        ]
    },
    Stableford: {
        key: "Stableford",
        label: "Stableford",
        description: "Points scored per hole based on strokes relative to par (e.g., Eagle 5, Birdie 3, Par 2, Bogey 1).",
        playersPerSide: 1,
        countsIndividualStats: true,
        scoringMethod: "stableford",
        teamStructure: "individual",
        layoutTemplate: "points_leaderboard",
        defaultSlide: "Leaderboard",
        supportedSlides: [
            "Leaderboard",
            "Overview"
        ]
    },
    Custom: {
        key: "Custom",
        label: "Custom Format",
        description: "Customized golf format and scoring rules.",
        playersPerSide: 1,
        countsIndividualStats: true,
        scoringMethod: "stroke_play",
        teamStructure: "individual",
        layoutTemplate: "stroke_leaderboard",
        defaultSlide: "Leaderboard",
        supportedSlides: [
            "Leaderboard",
            "Match",
            "Overview"
        ]
    }
};
const TOURNAMENT_FORMAT_KEYS = [
    "Singles",
    "Fourball",
    "Foursome"
];
const FORMAT_KEYS = TOURNAMENT_FORMAT_KEYS;
const GOLF_FORMAT_KEYS = Object.keys(FORMATS);
_c = GOLF_FORMAT_KEYS;
function isFormatKey(value) {
    return typeof value === "string" && TOURNAMENT_FORMAT_KEYS.includes(value);
}
function isGolfFormatKey(value) {
    return typeof value === "string" && Object.hasOwn(FORMATS, value);
}
function resolveGolfFormat(value) {
    if (typeof value === "string") {
        if (isGolfFormatKey(value)) return FORMATS[value];
        const normalized = value.trim().toLowerCase();
        if (normalized.includes("stableford")) return FORMATS.Stableford;
        if (normalized.includes("scramble")) return FORMATS.Scramble;
        if (normalized.includes("shamble")) return FORMATS.Shamble;
        if (normalized.includes("best ball") || normalized.includes("better ball")) return FORMATS.BestBall;
        if (normalized.includes("alternate") || normalized.includes("foursome")) return FORMATS.Foursome;
        if (normalized.includes("fourball") || normalized.includes("four-ball")) return FORMATS.Fourball;
        if (normalized.includes("stroke")) return FORMATS.SinglesStroke;
        if (normalized.includes("singles") || normalized.includes("match play")) return FORMATS.Singles;
    }
    return FORMATS.Singles;
}
function matchesPerRound(format, smallerTeamSize) {
    if (!Number.isInteger(smallerTeamSize) || smallerTeamSize < 0) return 0;
    const def = FORMATS[format] ?? FORMATS.Singles;
    return Math.floor(smallerTeamSize / Math.max(1, def.playersPerSide));
}
function matchesPerTeeTime(format) {
    const def = FORMATS[format] ?? FORMATS.Singles;
    return Math.max(1, Math.floor(GROUP_SIZE / (2 * Math.max(1, def.playersPerSide))));
}
function teeTimesPerRound(format, smallerTeamSize) {
    return Math.ceil(matchesPerRound(format, smallerTeamSize) / matchesPerTeeTime(format));
}
var _c;
__turbopack_context__.k.register(_c, "GOLF_FORMAT_KEYS");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/golfGps/distance.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "bearingDegrees",
    ()=>bearingDegrees,
    "distanceMeters",
    ()=>distanceMeters,
    "distanceToHazardYards",
    ()=>distanceToHazardYards,
    "distanceYards",
    ()=>distanceYards,
    "moveAlong",
    ()=>moveAlong,
    "offsetByYards",
    ()=>offsetByYards
]);
/** Mean Earth radius (IUGG), in meters. */ const EARTH_RADIUS_METERS = 6_371_008.8;
const METERS_PER_YARD = 0.9144;
const toRadians = (degrees)=>degrees * Math.PI / 180;
function distanceMeters(from, to) {
    const dLat = toRadians(to.lat - from.lat);
    const dLng = toRadians(to.lng - from.lng);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(from.lat)) * Math.cos(toRadians(to.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(a)));
}
function distanceYards(from, to) {
    return Math.round(distanceMeters(from, to) / METERS_PER_YARD);
}
function bearingDegrees(from, to) {
    const dLng = toRadians(to.lng - from.lng);
    const y = Math.sin(dLng) * Math.cos(toRadians(to.lat));
    const x = Math.cos(toRadians(from.lat)) * Math.sin(toRadians(to.lat)) - Math.sin(toRadians(from.lat)) * Math.cos(toRadians(to.lat)) * Math.cos(dLng);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}
function moveAlong(point, bearing, yards) {
    const radians = toRadians(bearing);
    return offsetByYards(point, yards * Math.cos(radians), yards * Math.sin(radians));
}
function offsetByYards(point, north, east) {
    const metersNorth = north * METERS_PER_YARD;
    const metersEast = east * METERS_PER_YARD;
    const lat = point.lat + metersNorth / EARTH_RADIUS_METERS * (180 / Math.PI);
    const lng = point.lng + metersEast / (EARTH_RADIUS_METERS * Math.cos(toRadians(point.lat))) * (180 / Math.PI);
    return {
        lat,
        lng
    };
}
function distanceToHazardYards(from, hazard) {
    const outline = hazard.outline;
    if (!outline || outline.length < 3) return distanceYards(from, hazard.center);
    // Flat grid in yards around the player (accurate to well under a yard at golf distances).
    const cos = Math.cos(toRadians(from.lat));
    const yardsPerDegree = EARTH_RADIUS_METERS * Math.PI / 180 / METERS_PER_YARD;
    const ring = outline.map((p)=>({
            x: (p.lng - from.lng) * yardsPerDegree * cos,
            y: (p.lat - from.lat) * yardsPerDegree
        }));
    let inside = false, nearest = Infinity;
    for(let i = 0, j = ring.length - 1; i < ring.length; j = i++){
        const a = ring[i], b = ring[j];
        if (a.y > 0 !== b.y > 0 && 0 < (b.x - a.x) * -a.y / (b.y - a.y) + a.x) inside = !inside;
        const dx = b.x - a.x, dy = b.y - a.y, length2 = dx * dx + dy * dy;
        const t = length2 ? Math.max(0, Math.min(1, (-a.x * dx - a.y * dy) / length2)) : 0;
        nearest = Math.min(nearest, Math.hypot(a.x + t * dx, a.y + t * dy));
    }
    return inside ? 0 : Math.round(nearest);
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/golfGps/holeView.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "holeCamera",
    ()=>holeCamera,
    "holeFramePoints",
    ()=>holeFramePoints
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfGps$2f$distance$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/golfGps/distance.ts [app-client] (ecmascript)");
;
/** Extra room around the hole, so the tee and the back of the green aren't on the very edge. */ const MARGIN_YARDS = 18;
const METERS_PER_YARD = 0.9144;
/** Google's ground resolution at zoom 0 at the equator, meters per pixel. */ const METERS_PER_PIXEL_ZOOM_0 = 156543.03392;
function holeFramePoints(hole) {
    const core = [
        hole.tee,
        hole.green.front,
        hole.green.center,
        hole.green.back
    ];
    return hole.frame?.length ? [
        ...core,
        ...hole.frame
    ] : [
        ...core,
        ...hole.hazards.map((hazard)=>hazard.center)
    ];
}
function holeCamera(hole, viewport) {
    const heading = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfGps$2f$distance$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["bearingDegrees"])(hole.tee, hole.green.center);
    const points = holeFramePoints(hole);
    // Each point in "hole space": yards up the hole (along) and yards right of the line (across), from the tee.
    const local = points.map((point)=>{
        const yards = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfGps$2f$distance$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["distanceYards"])(hole.tee, point);
        const angle = ((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfGps$2f$distance$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["bearingDegrees"])(hole.tee, point) - heading) * Math.PI / 180;
        return {
            along: yards * Math.cos(angle),
            across: yards * Math.sin(angle)
        };
    });
    const alongMin = Math.min(...local.map((p)=>p.along)) - MARGIN_YARDS;
    const alongMax = Math.max(...local.map((p)=>p.along)) + MARGIN_YARDS;
    const acrossMin = Math.min(...local.map((p)=>p.across)) - MARGIN_YARDS;
    const acrossMax = Math.max(...local.map((p)=>p.across)) + MARGIN_YARDS;
    // Zoom: the tighter of "hole length fits the band's height" and "hole width fits the screen's width".
    const bandHeight = Math.max(80, viewport.height - viewport.top - viewport.bottom);
    const bandWidth = Math.max(80, viewport.width - 2 * viewport.side);
    const metersPerPixel = Math.max((alongMax - alongMin) * METERS_PER_YARD / bandHeight, (acrossMax - acrossMin) * METERS_PER_YARD / bandWidth);
    const groundAtZoom0 = METERS_PER_PIXEL_ZOOM_0 * Math.cos(hole.tee.lat * Math.PI / 180);
    const zoom = Math.min(20, Math.max(14, Math.log2(groundAtZoom0 / metersPerPixel)));
    // Middle of the hole, then nudged up the hole so it lands in the middle of the clear band, not the screen.
    const middle = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfGps$2f$distance$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["moveAlong"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfGps$2f$distance$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["moveAlong"])(hole.tee, heading, (alongMin + alongMax) / 2), heading + 90, (acrossMin + acrossMax) / 2);
    const bandOffsetPixels = (viewport.top - viewport.bottom) / 2;
    const actualMetersPerPixel = groundAtZoom0 / 2 ** zoom;
    const center = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfGps$2f$distance$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["moveAlong"])(middle, heading, bandOffsetPixels * actualMetersPerPixel / METERS_PER_YARD);
    return {
        center,
        heading,
        zoom
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/golfGps/loadGoogleMaps.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "loadGoogleMaps",
    ()=>loadGoogleMaps,
    "onGoogleMapsAuthFailure",
    ()=>onGoogleMapsAuthFailure
]);
"use client";
const CALLBACK = "__maroonGoogleMapsReady";
let loading = null;
let authFailed = null;
function loadGoogleMaps(apiKey) {
    if (loading) return loading;
    loading = new Promise((resolve, reject)=>{
        const scope = window;
        authFailed = (error)=>reject(error);
        // Google calls this global when the key is invalid, restricted or missing billing.
        scope.gm_authFailure = ()=>authFailed?.(new Error("Google Maps rejected the API key."));
        scope[CALLBACK] = async ()=>{
            try {
                const [maps, marker] = await Promise.all([
                    google.maps.importLibrary("maps"),
                    google.maps.importLibrary("marker")
                ]);
                resolve({
                    maps,
                    marker
                });
            } catch (error) {
                reject(error instanceof Error ? error : new Error("Google Maps failed to start."));
            }
        };
        const script = document.createElement("script");
        script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly&loading=async&callback=${CALLBACK}`;
        script.async = true;
        script.onerror = ()=>reject(new Error("The Google Maps script couldn't be downloaded."));
        document.head.appendChild(script);
    }).catch((error)=>{
        loading = null; // let a later visit try again
        throw error;
    });
    return loading;
}
function onGoogleMapsAuthFailure(listener) {
    authFailed = listener;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/golfGps/missionHillsPeteDye.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "MISSION_HILLS_PETE_DYE",
    ()=>MISSION_HILLS_PETE_DYE,
    "PETE_DYE_HOLE_6",
    ()=>PETE_DYE_HOLE_6
]);
const PETE_DYE_HOLE_6 = {
    number: 6,
    par: 3,
    tee: {
        lat: 33.808419,
        lng: -116.433661
    },
    green: {
        front: {
            lat: 33.807407,
            lng: -116.432443
        },
        center: {
            lat: 33.807337,
            lng: -116.432359
        },
        back: {
            lat: 33.807248,
            lng: -116.432251
        }
    },
    hazards: [
        {
            id: "short-bunker",
            kind: "bunker",
            label: "Bunker",
            center: {
                lat: 33.807719,
                lng: -116.432827
            },
            radiusYards: 11
        }
    ]
};
const MISSION_HILLS_PETE_DYE = {
    name: "Mission Hills Country Club — Pete Dye Challenge Course",
    note: "Hole data © OpenStreetMap contributors. Only hole 6 is mapped so far.",
    holes: [
        PETE_DYE_HOLE_6
    ]
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/golfGps/usePlayerLocation.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "MOCK_STEP_YARDS",
    ()=>MOCK_STEP_YARDS,
    "usePlayerLocation",
    ()=>usePlayerLocation
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfGps$2f$distance$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/golfGps/distance.ts [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
"use client";
;
;
const MOCK_STEP_YARDS = 10;
function usePlayerLocation(mockStart, initialMode = "real") {
    _s();
    const [mode, setModeState] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(initialMode);
    const [status, setStatus] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(initialMode === "mock" ? "mock" : "locating");
    const [realFix, setRealFix] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const [mockPoint, setMockPoint] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(mockStart);
    const setMode = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useCallback"])({
        "usePlayerLocation.useCallback[setMode]": (next)=>{
            setModeState(next);
            setStatus(next === "mock" ? "mock" : "locating");
            if (next === "real") setRealFix(null);
        }
    }["usePlayerLocation.useCallback[setMode]"], []);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "usePlayerLocation.useEffect": ()=>{
            if (mode !== "real") return;
            // Real GPS can't run here: fall back to the mock player, keeping the reason for the banner.
            const fallBack = {
                "usePlayerLocation.useEffect.fallBack": (reason)=>{
                    setModeState("mock");
                    setStatus(reason);
                }
            }["usePlayerLocation.useEffect.fallBack"];
            if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
                const timer = window.setTimeout({
                    "usePlayerLocation.useEffect.timer": ()=>fallBack("unsupported")
                }["usePlayerLocation.useEffect.timer"]);
                return ({
                    "usePlayerLocation.useEffect": ()=>window.clearTimeout(timer)
                })["usePlayerLocation.useEffect"];
            }
            // `active` drops replies that land after we've left real mode; `hadFix` keeps a brief signal blip (common while
            // moving) from throwing away a working GPS: once we've had a fix, "unavailable" just keeps the last one.
            let active = true, hadFix = false;
            const watchId = navigator.geolocation.watchPosition({
                "usePlayerLocation.useEffect.watchId": (position)=>{
                    if (!active) return;
                    hadFix = true;
                    setRealFix({
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                        accuracy: position.coords.accuracy,
                        timestamp: position.timestamp,
                        source: "real"
                    });
                    setStatus("tracking");
                }
            }["usePlayerLocation.useEffect.watchId"], {
                "usePlayerLocation.useEffect.watchId": (error)=>{
                    if (!active) return;
                    if (error.code === error.PERMISSION_DENIED) fallBack("denied");
                    else if (error.code === error.POSITION_UNAVAILABLE && !hadFix) fallBack("unavailable");
                // TIMEOUT (or a blip after a fix): the watch keeps trying; "Finding you…" shows until the first fix.
                }
            }["usePlayerLocation.useEffect.watchId"], {
                enableHighAccuracy: true,
                maximumAge: 2000,
                timeout: 15000
            });
            return ({
                "usePlayerLocation.useEffect": ()=>{
                    active = false;
                    navigator.geolocation.clearWatch(watchId);
                }
            })["usePlayerLocation.useEffect"];
        }
    }["usePlayerLocation.useEffect"], [
        mode
    ]);
    const moveMock = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useCallback"])({
        "usePlayerLocation.useCallback[moveMock]": (north, east)=>{
            setMockPoint({
                "usePlayerLocation.useCallback[moveMock]": (point)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfGps$2f$distance$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["offsetByYards"])(point, north * MOCK_STEP_YARDS, east * MOCK_STEP_YARDS)
            }["usePlayerLocation.useCallback[moveMock]"]);
        }
    }["usePlayerLocation.useCallback[moveMock]"], []);
    const resetMock = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useCallback"])({
        "usePlayerLocation.useCallback[resetMock]": ()=>setMockPoint(mockStart)
    }["usePlayerLocation.useCallback[resetMock]"], [
        mockStart
    ]);
    const fix = mode === "mock" ? {
        ...mockPoint,
        accuracy: null,
        timestamp: 0,
        source: "mock"
    } : realFix;
    return {
        mode,
        setMode,
        status,
        fix,
        moveMock,
        resetMock
    };
}
_s(usePlayerLocation, "5SEpdxm77FQM15PVGlnHV/K9ZUk=");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/golfLeaderboardOrder.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "lastName",
    ()=>lastName,
    "rankLeaderboard",
    ()=>rankLeaderboard
]);
function lastName(name) {
    const first = name.split("&")[0].trim();
    const words = first.split(/\s+/);
    return words[words.length - 1] ?? first;
}
const byLastName = (a, b)=>lastName(a.golfer.name).localeCompare(lastName(b.golfer.name), "en", {
        sensitivity: "base",
        numeric: true
    }) || a.golfer.name.localeCompare(b.golfer.name, "en", {
        sensitivity: "base",
        numeric: true
    });
/** A to-par label ("-3", "E", "+2") or points as a number; null when there's no score yet ("—", blank). */ function scoreOf(row, net, stableford, today) {
    const points = today ? row.pointsToday : row.pointsTotal;
    if (stableford && points !== undefined) return points;
    const label = (today ? net ? row.netToday : row.today : net ? row.netTotal : row.total).replace(/\s*PTS/i, "").trim();
    if (label === "E") return 0;
    if (!/^[+-]?\d+(\.\d+)?$/.test(label)) return null;
    return Number(label);
}
function rankLeaderboard(rows, { net = false, stableford = false, today = false } = {}) {
    const scored = rows.map((row)=>({
            row,
            score: scoreOf(row, net, stableford, today)
        }));
    const sorted = [
        ...scored
    ].sort((a, b)=>{
        if (a.score === null || b.score === null) return a.score === b.score ? byLastName(a.row, b.row) : a.score === null ? 1 : -1;
        return (stableford ? b.score - a.score : a.score - b.score) || byLastName(a.row, b.row);
    });
    return sorted.map(({ row, score })=>{
        if (score === null) return {
            ...row,
            position: "—"
        };
        const place = sorted.findIndex((other)=>other.score === score) + 1;
        const tied = sorted.filter((other)=>other.score === score).length > 1;
        return {
            ...row,
            position: `${tied ? "T" : ""}${place}`
        };
    });
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/golfTripCompetitionPreview.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/** Local UI configuration only; these formats do not implement scoring rules. */ __turbopack_context__.s([
    "COMPETITION_FORMATS",
    ()=>COMPETITION_FORMATS,
    "GOLF_TRIP_COMPETITION_PREVIEW",
    ()=>GOLF_TRIP_COMPETITION_PREVIEW,
    "addCompetitionRound",
    ()=>addCompetitionRound,
    "removeCompetitionRound",
    ()=>removeCompetitionRound,
    "updateCompetitionRounds",
    ()=>updateCompetitionRounds
]);
const COMPETITION_FORMATS = [
    "Singles",
    "Best Ball",
    "Alternate Shot",
    "Scramble",
    "Shamble",
    "Chapman",
    "Stableford"
];
const GOLF_TRIP_COMPETITION_PREVIEW = [
    {
        id: "round-1",
        date: "2027-04-22",
        number: 1,
        course: "Desert Pines GC",
        format: "Singles",
        nassau: true,
        handicap: true,
        status: "started"
    },
    {
        id: "round-2",
        date: "2027-04-23",
        number: 2,
        course: "Canyon Ridge (Front)",
        format: "Best Ball",
        nassau: false,
        handicap: true,
        status: "scheduled"
    },
    {
        id: "round-3",
        date: "2027-04-23",
        number: 3,
        course: "Canyon Ridge (Back)",
        format: "Alternate Shot",
        nassau: true,
        handicap: false,
        status: "scheduled"
    },
    {
        id: "round-4",
        date: "2027-04-24",
        number: 4,
        course: "Saguaro Links",
        format: "Scramble",
        nassau: false,
        handicap: false,
        status: "scheduled"
    }
];
function updateCompetitionRounds(rounds, change, id) {
    return rounds.map((round)=>round.status === "started" || id !== undefined && round.id !== id ? round : {
            ...round,
            ...change
        });
}
function addCompetitionRound(rounds, date, id) {
    const lastOnOrBefore = rounds.reduce((last, round, index)=>round.date <= date ? index : last, -1);
    const next = {
        id,
        date,
        number: 0,
        course: "Course TBD",
        format: "Singles",
        nassau: false,
        handicap: false,
        status: "scheduled"
    };
    const inserted = [
        ...rounds.slice(0, lastOnOrBefore + 1),
        next,
        ...rounds.slice(lastOnOrBefore + 1)
    ];
    return inserted.map((round, index)=>({
            ...round,
            number: index + 1
        }));
}
function removeCompetitionRound(rounds, id) {
    return rounds.filter((round)=>round.id !== id || round.status === "started").map((round, index)=>({
            ...round,
            number: index + 1
        }));
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/golfTripDraft.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Golf Trip questionnaire draft: each step's answers, kept in this browser tab (sessionStorage) so a later
 * step can use an earlier one (Golf reads Trip Basics' dates; Review reads everything). Nothing is saved to the database yet.
 */ __turbopack_context__.s([
    "golfTripDraftSnapshot",
    ()=>golfTripDraftSnapshot,
    "parseGolfTripDraft",
    ()=>parseGolfTripDraft,
    "plannedRounds",
    ()=>plannedRounds,
    "readGolfTripDraft",
    ()=>readGolfTripDraft,
    "reviewRows",
    ()=>reviewRows,
    "saveGolfTripDraft",
    ()=>saveGolfTripDraft,
    "shortTripDate",
    ()=>shortTripDate,
    "startGolfTripDraft",
    ()=>startGolfTripDraft,
    "tripDates",
    ()=>tripDates
]);
const KEY = "golfTripDraft";
/** Longest trip the date list will spell out. */ const MAX_TRIP_DAYS = 31;
function readGolfTripDraft() {
    return parseGolfTripDraft(golfTripDraftSnapshot());
}
function golfTripDraftSnapshot() {
    try {
        return sessionStorage.getItem(KEY) ?? "";
    } catch  {
        return "";
    }
}
function parseGolfTripDraft(raw) {
    try {
        const parsed = JSON.parse(raw || "{}");
        return parsed && typeof parsed === "object" ? parsed : {};
    } catch  {
        return {};
    }
}
function saveGolfTripDraft(values) {
    try {
        sessionStorage.setItem(KEY, JSON.stringify({
            ...readGolfTripDraft(),
            ...values
        }));
    } catch  {
    // Storage blocked (private mode): the questionnaire still works, later steps just don't see earlier answers.
    }
}
function startGolfTripDraft(values) {
    try {
        sessionStorage.setItem(KEY, JSON.stringify({
            ...values,
            requestId: ""
        }));
    } catch  {
    // Storage blocked: the questionnaire opens empty.
    }
}
function tripDates(start, end) {
    const from = parseDay(start);
    const to = parseDay(end);
    if (from === null || to === null || to < from) return [];
    const dates = [];
    for(let day = from; day <= to && dates.length < MAX_TRIP_DAYS; day += 86_400_000){
        dates.push(new Date(day).toISOString().slice(0, 10));
    }
    return dates;
}
function plannedRounds(draft) {
    const golfDays = Math.min(Math.max(Math.trunc(Number(draft.golfDays)) || 0, 0), MAX_TRIP_DAYS);
    const rounds = [];
    for(let dayNumber = 1; dayNumber <= golfDays; dayNumber++){
        const count = draft[`day${dayNumber}Rounds`] === "0" ? 0 : draft[`day${dayNumber}Rounds`] === "2" ? 2 : 1;
        for(let i = 0; i < count; i++)rounds.push({
            number: rounds.length + 1,
            dayNumber,
            date: draft[`day${dayNumber}Date`] ?? ""
        });
    }
    return rounds;
}
const NOT_SET = "Not set";
const ANSWERS = {
    yes: "Yes",
    no: "No",
    undecided: "Not sure yet"
};
function reviewRows(draft) {
    const text = (value)=>value?.trim() || NOT_SET;
    const day = (date)=>parseDay(date) === null ? "" : shortTripDate(date);
    const start = day(draft.startDate);
    const end = day(draft.endDate);
    const rounds = plannedRounds(draft);
    return [
        {
            label: "Trip Name",
            value: text(draft.tripName)
        },
        {
            label: "Destination",
            value: text(draft.destination)
        },
        {
            label: "Dates",
            value: start && end ? start === end ? start : `${start} – ${end}` : NOT_SET
        },
        {
            label: "Players",
            value: text(draft.playerCount)
        },
        {
            label: "Golf Days",
            value: rounds.length ? String(rounds[rounds.length - 1].dayNumber) : NOT_SET
        },
        {
            label: "Rounds",
            value: rounds.length ? String(rounds.length) : NOT_SET
        },
        ...rounds.map((round)=>({
                label: `Round ${round.number}`,
                value: `${day(round.date) || `Day ${round.dayNumber}`} · ${draft[`round${round.number}Course`]?.trim() || "Course not set"}`
            })),
        {
            label: "Tournament",
            value: ANSWERS[draft.includesTournament] ?? NOT_SET
        },
        {
            label: "Lodging",
            value: ANSWERS[draft.knowsLodging] ?? NOT_SET
        },
        {
            label: "Flights",
            value: ANSWERS[draft.knowsFlights] ?? NOT_SET
        },
        {
            label: "Transportation",
            value: ANSWERS[draft.knowsTransportation] ?? NOT_SET
        }
    ];
}
function shortTripDate(date) {
    return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        timeZone: "UTC"
    });
}
function parseDay(value) {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const time = Date.parse(`${value}T00:00:00Z`);
    return Number.isNaN(time) ? null : time;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/golfTripFlights.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Golf Trip Info → Flights: each traveler's own flights, typed in by hand (supabase/golf_trip_flights.sql).
 * The checks here run for the form's Save button and again on the server; the database repeats the important ones.
 * Safe to import anywhere (no secrets, no network calls).
 */ __turbopack_context__.s([
    "FLIGHT_DIRECTIONS",
    ()=>FLIGHT_DIRECTIONS,
    "MAX_FLIGHTS_PER_TRIP",
    ()=>MAX_FLIGHTS_PER_TRIP,
    "flightCounts",
    ()=>flightCounts,
    "flightFromRow",
    ()=>flightFromRow,
    "flightInputFromBody",
    ()=>flightInputFromBody,
    "flightSummary",
    ()=>flightSummary,
    "flightTime",
    ()=>flightTime,
    "flightsFromRows",
    ()=>flightsFromRows,
    "golfTripFlightFailure",
    ()=>golfTripFlightFailure,
    "groupFlights",
    ()=>groupFlights,
    "isLocalDateTime",
    ()=>isLocalDateTime
]);
const FLIGHT_DIRECTIONS = [
    {
        value: "arrival",
        label: "Getting There"
    },
    {
        value: "return",
        label: "Heading Home"
    }
];
const MAX_FLIGHTS_PER_TRIP = 20;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LOCAL_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
function isLocalDateTime(value) {
    const match = LOCAL_TIME.exec(value);
    if (!match) return false;
    const [, y, mo, d, h, mi] = match.map(Number);
    const date = new Date(Date.UTC(y, mo - 1, d, h, mi));
    return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d && h < 24 && mi < 60;
}
/** Capital letters and digits only: "aa 1234" → "AA1234", "abc-12d" → "ABC12D". */ const code = (value)=>value.toUpperCase().replace(/[^A-Z0-9]/g, "");
function flightInputFromBody(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) return {
        ok: false,
        errors: [
            {
                field: "body",
                message: "Invalid request."
            }
        ]
    };
    const raw = body;
    const text = (key)=>typeof raw[key] === "string" ? raw[key].trim() : "";
    const errors = [];
    const fail = (field, message)=>errors.push({
            field,
            message
        });
    const id = text("id");
    if (id && !UUID.test(id)) fail("id", "Invalid request.");
    const direction = text("direction");
    if (direction !== "arrival" && direction !== "return") fail("direction", "Pick Getting There or Heading Home.");
    const airline = text("airline");
    if (!airline) fail("airline", "Add the airline.");
    else if (airline.length > 60) fail("airline", "Keep the airline under 60 characters.");
    const flightNumber = code(text("flightNumber"));
    if (!flightNumber) fail("flightNumber", "Add the flight number.");
    else if (flightNumber.length > 8) fail("flightNumber", "Flight numbers are up to 8 letters and numbers, like AA1234.");
    const departureAirport = text("departureAirport").toUpperCase();
    const arrivalAirport = text("arrivalAirport").toUpperCase();
    if (!/^[A-Z]{3}$/.test(departureAirport)) fail("departureAirport", "Use the 3-letter airport code, like DFW.");
    if (!/^[A-Z]{3}$/.test(arrivalAirport)) fail("arrivalAirport", "Use the 3-letter airport code, like RDU.");
    else if (arrivalAirport === departureAirport) fail("arrivalAirport", "From and To can't be the same airport.");
    const departureLocal = text("departureLocal");
    const arrivalLocal = text("arrivalLocal");
    if (!isLocalDateTime(departureLocal)) fail("departureLocal", "Add the departure date and time.");
    if (!isLocalDateTime(arrivalLocal)) fail("arrivalLocal", "Add the arrival date and time.");
    const confirmationNumber = code(text("confirmationNumber"));
    if (confirmationNumber.length > 12) fail("confirmationNumber", "Confirmation numbers are up to 12 letters and numbers.");
    const notes = text("notes");
    if (notes.length > 500) fail("notes", "Keep notes under 500 characters.");
    if (errors.length) return {
        ok: false,
        errors
    };
    return {
        ok: true,
        flight: {
            id: id ? id.toLowerCase() : null,
            direction,
            airline,
            flightNumber,
            departureAirport,
            arrivalAirport,
            departureLocal,
            arrivalLocal,
            confirmationNumber: confirmationNumber || null,
            notes: notes || null
        }
    };
}
const str = (value)=>typeof value === "string" && value.trim() ? value : null;
/** "2027-04-22T07:05:00" (Postgres timestamp) → "2027-04-22T07:05". */ const minutes = (value)=>typeof value === "string" ? value.slice(0, 16) : "";
function flightFromRow(row) {
    if (!row || typeof row !== "object") return null;
    const r = row;
    if (typeof r.id !== "string" || r.direction !== "arrival" && r.direction !== "return") return null;
    const departureLocal = minutes(r.departure_local);
    const arrivalLocal = minutes(r.arrival_local);
    if (!isLocalDateTime(departureLocal) || !isLocalDateTime(arrivalLocal)) return null;
    return {
        id: r.id,
        direction: r.direction,
        airline: String(r.airline ?? ""),
        flightNumber: String(r.flight_number ?? ""),
        departureAirport: String(r.departure_airport ?? ""),
        arrivalAirport: String(r.arrival_airport ?? ""),
        departureLocal,
        arrivalLocal,
        confirmationNumber: str(r.confirmation_number),
        notes: str(r.notes),
        source: r.source === "provider" ? "provider" : "manual",
        liveStatus: str(r.live_status),
        departureTerminal: str(r.departure_terminal),
        departureGate: str(r.departure_gate),
        arrivalTerminal: str(r.arrival_terminal),
        arrivalGate: str(r.arrival_gate)
    };
}
function flightsFromRows(data) {
    if (!Array.isArray(data)) return [];
    return data.map(flightFromRow).filter((f)=>f !== null).sort(byDeparture);
}
const byDeparture = (a, b)=>a.departureLocal.localeCompare(b.departureLocal);
function groupFlights(flights) {
    const sorted = [
        ...flights
    ].sort(byDeparture);
    return {
        arrival: sorted.filter((f)=>f.direction === "arrival"),
        return: sorted.filter((f)=>f.direction === "return")
    };
}
function flightSummary(flights, today) {
    const groups = groupFlights(flights);
    const next = [
        ...flights
    ].sort(byDeparture).find((f)=>f.departureLocal.slice(0, 10) >= today) ?? null;
    return {
        next,
        arrivalCount: groups.arrival.length,
        returnCount: groups.return.length
    };
}
const MONTHS = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec"
];
function flightTime(value) {
    const match = LOCAL_TIME.exec(value);
    if (!match) return "";
    const [, , mo, d, h, mi] = match.map(Number);
    const hour = h % 12 === 0 ? 12 : h % 12;
    return `${MONTHS[mo - 1]} ${d}, ${hour}:${String(mi).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
function flightCounts({ arrivalCount, returnCount }) {
    const parts = [
        arrivalCount && `${arrivalCount} getting there`,
        returnCount && `${returnCount} heading home`
    ].filter(Boolean);
    return parts.join(" · ");
}
function golfTripFlightFailure(error) {
    if (error.code === "P0002") return {
        status: 404,
        error: "This trip or flight couldn't be found."
    };
    if (error.code === "22023") return {
        status: 400,
        error: error.message?.includes("20 flights") ? `You can save up to ${MAX_FLIGHTS_PER_TRIP} flights per trip.` : "Check the flight details."
    };
    if (error.code === "23514" || error.code === "22007" || error.code === "22008") return {
        status: 400,
        error: "Check the flight details."
    };
    // Tables or functions not installed yet (supabase/golf_trip_flights.sql not run in this database).
    if (error.code === "PGRST202" || error.code === "42883" || error.code === "42P01" || error.code === "PGRST205") {
        return {
            status: 503,
            error: "Saving flights isn't switched on yet."
        };
    }
    return {
        status: 500,
        error: "We couldn't save your flight. Try again."
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/golfTripItinerary.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * A trip's itinerary: flights, lodging, tee times, rides and dining, each at a local trip time. Shown as the Home
 * "what's next" cards (the next few things) and the Info → Itinerary list (everything, by day). Built from trip travel
 * (lib/platform/tripTravel.ts: itineraryFor); only the dev mock trip has travel for now. Safe to import anywhere.
 */ __turbopack_context__.s([
    "HAPPENING_MINUTES",
    ()=>HAPPENING_MINUTES,
    "ITINERARY_KIND_LABEL",
    ()=>ITINERARY_KIND_LABEL,
    "homeBoxes",
    ()=>homeBoxes,
    "isHappening",
    ()=>isHappening,
    "itineraryByDay",
    ()=>itineraryByDay,
    "itineraryCategory",
    ()=>itineraryCategory,
    "itineraryDay",
    ()=>itineraryDay,
    "itineraryLongDate",
    ()=>itineraryLongDate,
    "itineraryTime",
    ()=>itineraryTime,
    "itineraryWeekday",
    ()=>itineraryWeekday,
    "localNow",
    ()=>localNow,
    "sortItinerary",
    ()=>sortItinerary,
    "upcomingItinerary",
    ()=>upcomingItinerary,
    "withGolfRounds",
    ()=>withGolfRounds
]);
const ITINERARY_KIND_LABEL = {
    flight: "Flight",
    lodging: "Lodging",
    teeTime: "Tee time",
    ride: "Ride",
    dining: "Dining",
    other: "Plans"
};
const LOCAL_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
function sortItinerary(items) {
    return items.filter((item)=>LOCAL_TIME.test(item.startsAt)).sort((a, b)=>a.startsAt.localeCompare(b.startsAt));
}
function upcomingItinerary(items, now, count = 5) {
    return sortItinerary(items).filter((item)=>item.startsAt >= now).slice(0, count);
}
function withGolfRounds(items, rounds) {
    const roundOf = (item)=>item.kind === "teeTime" ? Number(/Round (\d+)/.exec(`${item.detail ?? ""} ${item.title}`)?.[1]) || undefined : undefined;
    const tagged = items.map((item)=>{
        const round = roundOf(item);
        return round ? {
            ...item,
            round
        } : item;
    });
    const onTeeTime = new Set(tagged.map((item)=>item.round).filter(Boolean));
    const added = rounds.filter((round)=>round.date && !onTeeTime.has(round.number)).map((round)=>{
        const morning = rounds.filter((other)=>other.date === round.date).findIndex((other)=>other.number === round.number) === 0;
        return {
            id: `round-${round.number}`,
            kind: "teeTime",
            title: round.course,
            detail: `Round ${round.number}`,
            startsAt: `${round.date}T${morning ? "07:00" : "12:30"}`,
            round: round.number,
            timeTbd: true
        };
    });
    return sortItinerary([
        ...tagged,
        ...added
    ]);
}
const HAPPENING_MINUTES = {
    flight: 30,
    lodging: 30,
    teeTime: 0,
    ride: 30,
    dining: 90,
    other: 60
};
const minutesOf = (local)=>Date.parse(`${local.slice(0, 16)}:00Z`) / 60000;
function isHappening(item, now) {
    const start = minutesOf(item.startsAt), at = minutesOf(now);
    const end = item.endsAt ? minutesOf(item.endsAt) : start + HAPPENING_MINUTES[item.kind];
    return at >= start && at < end;
}
function homeBoxes(items, now, liveRound) {
    const sorted = sortItinerary(items);
    const happening = sorted.filter((item)=>isHappening(item, now)).at(-1);
    const current = liveRound ? {
        status: "LIVE",
        item: liveRound
    } : happening ? {
        status: "NOW",
        item: happening
    } : null;
    const later = sorted.filter((item)=>item.startsAt > now.slice(0, 16) && item !== current?.item);
    if (current) return [
        current,
        ...later.slice(0, 1).map((item)=>({
                status: "NEXT",
                item
            }))
    ];
    return later.slice(0, 2).map((item, index)=>({
            status: index === 0 ? "NEXT" : "UPCOMING",
            item
        }));
}
function itineraryByDay(items, tripDays = []) {
    const byDay = new Map();
    for (const day of tripDays)if (/^\d{4}-\d{2}-\d{2}$/.test(day)) byDay.set(day, []);
    for (const item of sortItinerary(items)){
        const day = item.startsAt.slice(0, 10);
        byDay.set(day, [
            ...byDay.get(day) ?? [],
            item
        ]);
    }
    return [
        ...byDay.entries()
    ].sort(([a], [b])=>a.localeCompare(b)).map(([day, dayItems])=>({
            day,
            items: dayItems
        }));
}
const asUtc = (local)=>new Date(`${local.length === 10 ? `${local}T00:00` : local}:00Z`);
function itineraryDay(local) {
    return asUtc(local.slice(0, 10)).toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        timeZone: "UTC"
    });
}
function itineraryCategory(item) {
    if (item.kind === "ride" && /^rental car/i.test(item.title)) return "Rental car";
    if (item.kind === "dining") {
        const hour = Number(item.startsAt.slice(11, 13));
        return hour < 11 ? "Breakfast" : hour < 16 ? "Lunch" : "Dinner";
    }
    return ITINERARY_KIND_LABEL[item.kind];
}
function itineraryWeekday(local) {
    return asUtc(local.slice(0, 10)).toLocaleDateString("en-US", {
        weekday: "long",
        timeZone: "UTC"
    });
}
function itineraryLongDate(local) {
    return asUtc(local.slice(0, 10)).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC"
    });
}
function itineraryTime(local) {
    return asUtc(local).toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        timeZone: "UTC"
    });
}
function localNow(date) {
    const pad = (value)=>String(value).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/golfTripPreviewFixture.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "GOLF_MATCH_PREVIEW",
    ()=>GOLF_MATCH_PREVIEW,
    "GOLF_MATCH_PREVIEWS",
    ()=>GOLF_MATCH_PREVIEWS,
    "GOLF_MATCH_PREVIEW_FOURBALL",
    ()=>GOLF_MATCH_PREVIEW_FOURBALL,
    "GOLF_MATCH_PREVIEW_FOURSOME",
    ()=>GOLF_MATCH_PREVIEW_FOURSOME,
    "GOLF_MATCH_PREVIEW_SCRAMBLE",
    ()=>GOLF_MATCH_PREVIEW_SCRAMBLE,
    "GOLF_MATCH_PREVIEW_SINGLES",
    ()=>GOLF_MATCH_PREVIEW_SINGLES,
    "GOLF_MATCH_PREVIEW_STABLEFORD",
    ()=>GOLF_MATCH_PREVIEW_STABLEFORD,
    "GOLF_PREVIEW_COURSE_WEATHER",
    ()=>GOLF_PREVIEW_COURSE_WEATHER,
    "GOLF_PREVIEW_TRIP_WEATHER",
    ()=>GOLF_PREVIEW_TRIP_WEATHER,
    "GOLF_TRIP_MOCK_DRAFT",
    ()=>GOLF_TRIP_MOCK_DRAFT,
    "GOLF_TRIP_MOCK_TRAVEL",
    ()=>GOLF_TRIP_MOCK_TRAVEL,
    "GOLF_TRIP_PREVIEW_DRAFT",
    ()=>GOLF_TRIP_PREVIEW_DRAFT,
    "GOLF_TRIP_PREVIEW_FLIGHTS",
    ()=>GOLF_TRIP_PREVIEW_FLIGHTS,
    "matchScoring",
    ()=>matchScoring,
    "matchStatus",
    ()=>matchStatus,
    "matchWinPct",
    ()=>matchWinPct,
    "normalizeCompetitor",
    ()=>normalizeCompetitor
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2026$2d$palm$2d$springs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/2026-palm-springs.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/formats.ts [app-client] (ecmascript)");
;
;
function tournamentTripDraftFromTournament(tournament) {
    const dayDates = tournament.dayDates ?? {};
    const uniqueDays = Array.from(new Set(Object.keys(dayDates).map(Number))).sort((a, b)=>a - b);
    const golfDays = uniqueDays.length || Math.max(1, tournament.matches.reduce((max, match)=>Math.max(max, match.day), 0));
    const draft = {
        yourName: "Cade Barone",
        yourEmail: "organizer@example.com",
        tripName: tournament.editionLabel,
        destination: tournament.location,
        startDate: tournament.startDate,
        endDate: tournament.endDate,
        playerCount: String(tournament.roster.maroon.length + tournament.roster.white.length),
        golfDays: String(golfDays),
        includesTournament: "yes",
        knowsFlights: "",
        knowsLodging: "",
        knowsTransportation: ""
    };
    for(let day = 1; day <= golfDays; day++){
        draft[`day${day}Date`] = dayDates[day] ?? tournament.startDate;
        draft[`day${day}Rounds`] = "1";
        draft[`round${(day - 1) * 2 + 1}Course`] = tournament.venue;
        if (day > 1) draft[`round${(day - 1) * 2}Course`] = tournament.venue;
    }
    // Keep the trip shell aligned to the actual tournament values while leaving all travel info empty for later manual entry.
    return draft;
}
const GOLF_TRIP_PREVIEW_DRAFT = tournamentTripDraftFromTournament(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2026$2d$palm$2d$springs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["palmSprings2026"]);
const GOLF_TRIP_MOCK_DRAFT = {
    yourName: "Alex Morgan",
    yourEmail: "organizer@example.com",
    tripName: "Friends Golf Weekend",
    destination: "",
    startDate: "2027-04-22",
    endDate: "2027-04-26",
    playerCount: "8",
    golfDays: "2",
    includesTournament: "yes",
    knowsFlights: "",
    knowsLodging: "",
    knowsTransportation: "",
    day1Date: "2027-04-22",
    day1Rounds: "1",
    day2Date: "2027-04-23",
    day2Rounds: "1",
    round1Course: "",
    round3Course: "Canyon Ridge"
};
function normalizeCompetitor(input) {
    if ("golfers" in input && Array.isArray(input.golfers)) return input;
    const golfer = input;
    return {
        name: golfer.name,
        golfers: [
            golfer
        ],
        points: golfer.points,
        totalScore: golfer.score,
        thru: golfer.thru,
        teeTime: golfer.teeTime,
        course: golfer.course
    };
}
function matchScoring(match) {
    return match.scoring ?? (match.handicap ? "Both" : "Gross");
}
function matchWinPct(standing, holesPlayed, finished) {
    const lead = !standing || standing.leader === null ? 0 : standing.leader === "left" ? standing.up : -standing.up;
    if (finished) return lead > 0 ? 100 : lead < 0 ? 0 : 50;
    if (holesPlayed <= 0) return 50;
    return Math.round(Math.min(97, Math.max(3, 50 + 47 * Math.tanh(0.9 * lead / Math.sqrt(18 - holesPlayed + 1)))));
}
function matchStatus(input) {
    if (input.result) return {
        kind: "final",
        text: input.result
    };
    const thru = input.thru ?? "";
    const holes = thru === "F" ? 18 : Number(/^Thru (\d+)$/.exec(thru)?.[1]) || 0;
    const standing = input.standing;
    const left = 18 - holes;
    const clinched = standing !== null && standing.leader !== null && holes > 0 && standing.up > left;
    if (holes >= 18 || clinched) {
        if (!standing || standing.leader === null) return {
            kind: "final",
            text: "AS"
        };
        return {
            kind: "final",
            text: left > 0 ? `${standing.up}&${left}` : `${standing.up} UP`
        };
    }
    if (holes > 0 || input.started) return {
        kind: "thru",
        holes
    };
    return {
        kind: "tee",
        time: input.teeTime ?? ""
    };
}
const unplayed = (count)=>Array(count).fill(null);
const DEFAULT_PAR = [
    4,
    5,
    3,
    4,
    4,
    4,
    3,
    5,
    4,
    4,
    4,
    3,
    5,
    4,
    4,
    3,
    4,
    5
];
const GOLF_MATCH_PREVIEW_SINGLES = {
    round: 2,
    course: "Canyon Ridge",
    roundDate: "2027-04-23",
    format: "Singles Match Play",
    formatDef: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["FORMATS"].Singles,
    roundCount: 4,
    handicap: true,
    par: DEFAULT_PAR,
    sides: [
        {
            name: "Team Alex",
            winPct: 72,
            fairwayPct: "64%",
            greenPct: "50%",
            putts: "29",
            score: "+9"
        },
        {
            name: "Team Jordan",
            winPct: 28,
            fairwayPct: "51%",
            greenPct: "39%",
            putts: "32",
            score: "+15"
        }
    ],
    matches: [
        {
            left: {
                name: "A. Organizer",
                hcp: 6,
                thru: "Thru 12",
                score: "-1",
                teeTime: "8:30 AM",
                course: "Canyon Ridge",
                points: 3
            },
            right: {
                name: "J. Parker",
                hcp: 9,
                thru: "Thru 12",
                score: "+3",
                teeTime: "8:30 AM",
                course: "Canyon Ridge",
                points: 1
            },
            gross: {
                leader: "left",
                up: 2
            },
            net: {
                leader: "left",
                up: 1
            }
        },
        {
            left: {
                name: "M. Chen",
                hcp: 12,
                thru: "Thru 9",
                score: "+2",
                teeTime: "8:40 AM",
                course: "Canyon Ridge"
            },
            right: {
                name: "D. Romero",
                hcp: 11,
                thru: "Thru 9",
                score: "+2",
                teeTime: "8:40 AM",
                course: "Canyon Ridge"
            },
            gross: {
                leader: null,
                up: 0
            },
            net: {
                leader: "right",
                up: 1
            }
        },
        {
            left: {
                name: "S. Patel",
                hcp: 4,
                thru: "Thru 14",
                score: "E",
                teeTime: "8:50 AM",
                course: "Canyon Ridge"
            },
            right: {
                name: "C. Brooks",
                hcp: 15,
                thru: "Thru 14",
                score: "+5",
                teeTime: "8:50 AM",
                course: "Canyon Ridge"
            },
            gross: {
                leader: "left",
                up: 4
            },
            net: {
                leader: "right",
                up: 2
            }
        },
        {
            left: {
                name: "R. Lee",
                hcp: 18,
                thru: "Not started",
                score: "—",
                teeTime: "9:00 AM",
                course: "Canyon Ridge"
            },
            right: {
                name: "T. Nguyen",
                hcp: 14,
                thru: "Not started",
                score: "—",
                teeTime: "9:00 AM",
                course: "Canyon Ridge"
            },
            gross: null,
            net: null
        }
    ],
    leaderboard: [
        {
            position: "1",
            total: "-3",
            thru: "12",
            netTotal: "-13",
            netToday: "-5",
            today: "-1",
            holes: [
                4,
                4,
                3,
                4,
                5,
                4,
                2,
                5,
                4,
                4,
                4,
                3,
                ...unplayed(6)
            ],
            golfer: {
                name: "A. Organizer",
                hcp: 6,
                thru: "Thru 12",
                score: "-1",
                teeTime: "8:30 AM",
                course: "Canyon Ridge"
            }
        },
        {
            position: "2",
            total: "-1",
            thru: "14",
            netTotal: "-8",
            netToday: "-3",
            today: "E",
            holes: [
                4,
                3,
                3,
                5,
                4,
                4,
                3,
                5,
                5,
                4,
                5,
                3,
                4,
                4,
                ...unplayed(4)
            ],
            golfer: {
                name: "S. Patel",
                hcp: 4,
                thru: "Thru 14",
                score: "E",
                teeTime: "8:50 AM",
                course: "Canyon Ridge"
            }
        },
        {
            position: "T3",
            total: "+1",
            thru: "9",
            netTotal: "-17",
            netToday: "-4",
            today: "+2",
            holes: [
                5,
                5,
                3,
                4,
                4,
                5,
                3,
                5,
                4,
                ...unplayed(9)
            ],
            golfer: {
                name: "M. Chen",
                hcp: 12,
                thru: "Thru 9",
                score: "+2",
                teeTime: "8:40 AM",
                course: "Canyon Ridge"
            }
        },
        {
            position: "T3",
            total: "+1",
            thru: "9",
            netTotal: "-16",
            netToday: "-4",
            today: "+2",
            holes: [
                4,
                6,
                3,
                4,
                5,
                4,
                3,
                5,
                4,
                ...unplayed(9)
            ],
            golfer: {
                name: "D. Romero",
                hcp: 11,
                thru: "Thru 9",
                score: "+2",
                teeTime: "8:40 AM",
                course: "Canyon Ridge"
            }
        },
        {
            position: "5",
            total: "+4",
            thru: "12",
            netTotal: "-11",
            netToday: "-3",
            today: "+3",
            holes: [
                4,
                5,
                3,
                4,
                4,
                6,
                3,
                6,
                4,
                4,
                4,
                3,
                ...unplayed(6)
            ],
            golfer: {
                name: "J. Parker",
                hcp: 9,
                thru: "Thru 12",
                score: "+3",
                teeTime: "8:30 AM",
                course: "Canyon Ridge"
            }
        },
        {
            position: "6",
            total: "+7",
            thru: "14",
            netTotal: "-20",
            netToday: "-7",
            today: "+5",
            holes: [
                5,
                5,
                4,
                4,
                4,
                5,
                3,
                6,
                4,
                5,
                4,
                3,
                5,
                4,
                ...unplayed(4)
            ],
            golfer: {
                name: "C. Brooks",
                hcp: 15,
                thru: "Thru 14",
                score: "+5",
                teeTime: "8:50 AM",
                course: "Canyon Ridge"
            }
        },
        {
            position: "7",
            total: "+9",
            thru: "—",
            netTotal: "-9",
            netToday: "—",
            today: "—",
            holes: unplayed(18),
            golfer: {
                name: "R. Lee",
                hcp: 18,
                thru: "Not started",
                score: "—",
                teeTime: "9:00 AM",
                course: "Canyon Ridge"
            }
        },
        {
            position: "8",
            total: "+11",
            thru: "—",
            netTotal: "-3",
            netToday: "—",
            today: "—",
            holes: unplayed(18),
            golfer: {
                name: "T. Nguyen",
                hcp: 14,
                thru: "Not started",
                score: "—",
                teeTime: "9:00 AM",
                course: "Canyon Ridge"
            }
        }
    ]
};
const GOLF_MATCH_PREVIEW_FOURBALL = {
    round: 1,
    course: "Desert Pines GC",
    roundDate: "2027-04-22",
    format: "Fourball",
    formatDef: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["FORMATS"].Fourball,
    roundCount: 4,
    handicap: true,
    par: DEFAULT_PAR,
    sides: [
        {
            name: "Team Alex",
            winPct: 60,
            fairwayPct: "68%",
            greenPct: "55%",
            putts: "30",
            score: "-3"
        },
        {
            name: "Team Jordan",
            winPct: 40,
            fairwayPct: "58%",
            greenPct: "48%",
            putts: "31",
            score: "-1"
        }
    ],
    matches: [
        {
            left: {
                name: "Organizer / Patel",
                points: 2,
                golfers: [
                    {
                        name: "A. Organizer",
                        hcp: 6,
                        thru: "Thru 15",
                        score: "-2",
                        teeTime: "8:00 AM",
                        course: "Desert Pines GC"
                    },
                    {
                        name: "S. Patel",
                        hcp: 4,
                        thru: "Thru 15",
                        score: "-1",
                        teeTime: "8:00 AM",
                        course: "Desert Pines GC"
                    }
                ]
            },
            right: {
                name: "Parker / Chen",
                points: 0,
                golfers: [
                    {
                        name: "J. Parker",
                        hcp: 9,
                        thru: "Thru 15",
                        score: "+1",
                        teeTime: "8:00 AM",
                        course: "Desert Pines GC"
                    },
                    {
                        name: "M. Chen",
                        hcp: 12,
                        thru: "Thru 15",
                        score: "E",
                        teeTime: "8:00 AM",
                        course: "Desert Pines GC"
                    }
                ]
            },
            gross: {
                leader: "left",
                up: 3
            },
            net: {
                leader: "left",
                up: 2
            }
        },
        {
            left: {
                name: "Brooks / Lee",
                golfers: [
                    {
                        name: "C. Brooks",
                        hcp: 15,
                        thru: "Thru 13",
                        score: "+4",
                        teeTime: "8:15 AM",
                        course: "Desert Pines GC"
                    },
                    {
                        name: "R. Lee",
                        hcp: 18,
                        thru: "Thru 13",
                        score: "+5",
                        teeTime: "8:15 AM",
                        course: "Desert Pines GC"
                    }
                ]
            },
            right: {
                name: "Romero / Nguyen",
                golfers: [
                    {
                        name: "D. Romero",
                        hcp: 11,
                        thru: "Thru 13",
                        score: "+2",
                        teeTime: "8:15 AM",
                        course: "Desert Pines GC"
                    },
                    {
                        name: "T. Nguyen",
                        hcp: 14,
                        thru: "Thru 13",
                        score: "+3",
                        teeTime: "8:15 AM",
                        course: "Desert Pines GC"
                    }
                ]
            },
            gross: {
                leader: "right",
                up: 1
            },
            net: {
                leader: null,
                up: 0
            }
        }
    ],
    leaderboard: GOLF_MATCH_PREVIEW_SINGLES.leaderboard
};
const GOLF_MATCH_PREVIEW_FOURSOME = {
    ...GOLF_MATCH_PREVIEW_FOURBALL,
    format: "Alternate Shot",
    formatDef: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["FORMATS"].Foursome,
    matches: [
        {
            left: {
                name: "Organizer / Chen",
                golfers: [
                    {
                        name: "A. Organizer",
                        hcp: 6,
                        thru: "Thru 18",
                        score: "+2",
                        teeTime: "8:30 AM",
                        course: "Desert Pines GC"
                    },
                    {
                        name: "M. Chen",
                        hcp: 12,
                        thru: "Thru 18",
                        score: "+2",
                        teeTime: "8:30 AM",
                        course: "Desert Pines GC"
                    }
                ]
            },
            right: {
                name: "Parker / Romero",
                golfers: [
                    {
                        name: "J. Parker",
                        hcp: 9,
                        thru: "Thru 18",
                        score: "+4",
                        teeTime: "8:30 AM",
                        course: "Desert Pines GC"
                    },
                    {
                        name: "D. Romero",
                        hcp: 11,
                        thru: "Thru 18",
                        score: "+4",
                        teeTime: "8:30 AM",
                        course: "Desert Pines GC"
                    }
                ]
            },
            gross: {
                leader: "left",
                up: 2
            },
            net: {
                leader: "left",
                up: 1
            }
        }
    ]
};
const GOLF_MATCH_PREVIEW_SCRAMBLE = {
    round: 3,
    course: "Saguaro Links",
    roundDate: "2027-04-24",
    format: "Scramble",
    formatDef: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["FORMATS"].Scramble,
    roundCount: 4,
    handicap: false,
    par: DEFAULT_PAR,
    sides: [
        {
            name: "Maroon Group",
            winPct: 55,
            fairwayPct: "80%",
            greenPct: "75%",
            putts: "27",
            score: "-8"
        },
        {
            name: "White Group",
            winPct: 45,
            fairwayPct: "72%",
            greenPct: "68%",
            putts: "29",
            score: "-6"
        }
    ],
    matches: [
        {
            left: {
                name: "Maroon Scramble Team",
                totalScore: "-8",
                thru: "Thru 16",
                teeTime: "9:00 AM",
                course: "Saguaro Links",
                golfers: [
                    {
                        name: "A. Organizer",
                        hcp: 6,
                        thru: "Thru 16",
                        score: "-8",
                        teeTime: "9:00 AM",
                        course: "Saguaro Links"
                    },
                    {
                        name: "S. Patel",
                        hcp: 4,
                        thru: "Thru 16",
                        score: "-8",
                        teeTime: "9:00 AM",
                        course: "Saguaro Links"
                    },
                    {
                        name: "M. Chen",
                        hcp: 12,
                        thru: "Thru 16",
                        score: "-8",
                        teeTime: "9:00 AM",
                        course: "Saguaro Links"
                    },
                    {
                        name: "R. Lee",
                        hcp: 18,
                        thru: "Thru 16",
                        score: "-8",
                        teeTime: "9:00 AM",
                        course: "Saguaro Links"
                    }
                ]
            },
            right: {
                name: "White Scramble Team",
                totalScore: "-6",
                thru: "Thru 16",
                teeTime: "9:00 AM",
                course: "Saguaro Links",
                golfers: [
                    {
                        name: "J. Parker",
                        hcp: 9,
                        thru: "Thru 16",
                        score: "-6",
                        teeTime: "9:00 AM",
                        course: "Saguaro Links"
                    },
                    {
                        name: "D. Romero",
                        hcp: 11,
                        thru: "Thru 16",
                        score: "-6",
                        teeTime: "9:00 AM",
                        course: "Saguaro Links"
                    },
                    {
                        name: "C. Brooks",
                        hcp: 15,
                        thru: "Thru 16",
                        score: "-6",
                        teeTime: "9:00 AM",
                        course: "Saguaro Links"
                    },
                    {
                        name: "T. Nguyen",
                        hcp: 14,
                        thru: "Thru 16",
                        score: "-6",
                        teeTime: "9:00 AM",
                        course: "Saguaro Links"
                    }
                ]
            },
            gross: {
                leader: "left",
                up: 2
            },
            net: null
        }
    ],
    leaderboard: [
        {
            position: "1",
            total: "-8",
            thru: "16",
            netTotal: "-8",
            netToday: "-8",
            today: "-8",
            holes: [
                3,
                4,
                3,
                3,
                4,
                3,
                2,
                4,
                3,
                4,
                3,
                3,
                4,
                3,
                4,
                3,
                null,
                null
            ],
            golfer: {
                name: "Maroon Foursome",
                hcp: 0,
                thru: "Thru 16",
                score: "-8",
                teeTime: "9:00 AM",
                course: "Saguaro Links"
            }
        },
        {
            position: "2",
            total: "-6",
            thru: "16",
            netTotal: "-6",
            netToday: "-6",
            today: "-6",
            holes: [
                4,
                4,
                3,
                4,
                4,
                4,
                2,
                4,
                4,
                4,
                4,
                3,
                4,
                4,
                4,
                3,
                null,
                null
            ],
            golfer: {
                name: "White Foursome",
                hcp: 0,
                thru: "Thru 16",
                score: "-6",
                teeTime: "9:00 AM",
                course: "Saguaro Links"
            }
        }
    ]
};
const GOLF_MATCH_PREVIEW_STABLEFORD = {
    round: 4,
    course: "Saguaro Links",
    roundDate: "2027-04-25",
    format: "Stableford",
    formatDef: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["FORMATS"].Stableford,
    roundCount: 4,
    handicap: true,
    par: DEFAULT_PAR,
    sides: [
        {
            name: "Team Alex",
            winPct: 58,
            fairwayPct: "65%",
            greenPct: "60%",
            putts: "28",
            score: "78 PTS"
        },
        {
            name: "Team Jordan",
            winPct: 42,
            fairwayPct: "55%",
            greenPct: "45%",
            putts: "31",
            score: "69 PTS"
        }
    ],
    matches: GOLF_MATCH_PREVIEW_SINGLES.matches,
    leaderboard: [
        {
            position: "1",
            total: "42 PTS",
            thru: "18",
            netTotal: "48 PTS",
            netToday: "48 PTS",
            today: "42 PTS",
            pointsTotal: 42,
            pointsToday: 42,
            holes: [
                4,
                4,
                3,
                4,
                5,
                4,
                2,
                5,
                4,
                4,
                4,
                3,
                4,
                4,
                4,
                3,
                4,
                4
            ],
            golfer: {
                name: "A. Organizer",
                hcp: 6,
                thru: "F",
                score: "42 PTS",
                teeTime: "8:30 AM",
                course: "Saguaro Links"
            }
        },
        {
            position: "2",
            total: "39 PTS",
            thru: "18",
            netTotal: "44 PTS",
            netToday: "44 PTS",
            today: "39 PTS",
            pointsTotal: 39,
            pointsToday: 39,
            holes: [
                4,
                5,
                3,
                4,
                4,
                4,
                3,
                5,
                4,
                4,
                4,
                3,
                5,
                4,
                4,
                3,
                4,
                5
            ],
            golfer: {
                name: "S. Patel",
                hcp: 4,
                thru: "F",
                score: "39 PTS",
                teeTime: "8:50 AM",
                course: "Saguaro Links"
            }
        },
        {
            position: "3",
            total: "36 PTS",
            thru: "18",
            netTotal: "47 PTS",
            netToday: "47 PTS",
            today: "36 PTS",
            pointsTotal: 36,
            pointsToday: 36,
            holes: [
                5,
                5,
                3,
                4,
                4,
                5,
                3,
                5,
                4,
                5,
                4,
                3,
                5,
                4,
                4,
                4,
                4,
                5
            ],
            golfer: {
                name: "M. Chen",
                hcp: 12,
                thru: "F",
                score: "36 PTS",
                teeTime: "8:40 AM",
                course: "Saguaro Links"
            }
        },
        {
            position: "4",
            total: "34 PTS",
            thru: "18",
            netTotal: "43 PTS",
            netToday: "43 PTS",
            today: "34 PTS",
            pointsTotal: 34,
            pointsToday: 34,
            holes: [
                4,
                6,
                3,
                4,
                5,
                4,
                3,
                5,
                4,
                5,
                5,
                3,
                5,
                4,
                5,
                3,
                4,
                5
            ],
            golfer: {
                name: "D. Romero",
                hcp: 11,
                thru: "F",
                score: "34 PTS",
                teeTime: "8:40 AM",
                course: "Saguaro Links"
            }
        },
        {
            position: "5",
            total: "32 PTS",
            thru: "18",
            netTotal: "40 PTS",
            netToday: "40 PTS",
            today: "32 PTS",
            pointsTotal: 32,
            pointsToday: 32,
            holes: [
                5,
                5,
                4,
                4,
                4,
                5,
                3,
                6,
                4,
                5,
                4,
                3,
                5,
                4,
                5,
                4,
                4,
                5
            ],
            golfer: {
                name: "J. Parker",
                hcp: 9,
                thru: "F",
                score: "32 PTS",
                teeTime: "8:30 AM",
                course: "Saguaro Links"
            }
        }
    ]
};
const GOLF_MATCH_PREVIEWS = {
    singles: GOLF_MATCH_PREVIEW_SINGLES,
    fourball: GOLF_MATCH_PREVIEW_FOURBALL,
    foursome: GOLF_MATCH_PREVIEW_FOURSOME,
    scramble: GOLF_MATCH_PREVIEW_SCRAMBLE,
    stableford: GOLF_MATCH_PREVIEW_STABLEFORD,
    bestball: {
        ...GOLF_MATCH_PREVIEW_FOURBALL,
        format: "Best Ball",
        formatDef: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["FORMATS"].BestBall
    },
    shamble: {
        ...GOLF_MATCH_PREVIEW_SCRAMBLE,
        format: "Shamble",
        formatDef: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["FORMATS"].Shamble
    },
    chapman: {
        ...GOLF_MATCH_PREVIEW_FOURSOME,
        format: "Chapman",
        formatDef: {
            ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["FORMATS"].Foursome,
            label: "Chapman",
            description: "Pairs play both tee shots, switch balls for the second shot, then choose one ball and alternate shots."
        }
    },
    singlesstroke: {
        ...GOLF_MATCH_PREVIEW_SINGLES,
        format: "Singles Stroke Play",
        formatDef: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["FORMATS"].SinglesStroke
    },
    custom: {
        ...GOLF_MATCH_PREVIEW_SINGLES,
        format: "Custom Format",
        formatDef: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["FORMATS"].Custom
    }
};
const GOLF_MATCH_PREVIEW = GOLF_MATCH_PREVIEW_SINGLES;
const GOLF_PREVIEW_TRIP_WEATHER = {
    status: "ok",
    weather: {
        temperature: 78,
        temperatureUnit: "F",
        condition: "Partly Cloudy",
        high: 84,
        low: 61,
        precipitationChance: 10,
        windSpeed: "8 mph",
        windDirection: "SW",
        updatedAt: "2027-04-22T08:00:00Z"
    }
};
const GOLF_PREVIEW_COURSE_WEATHER = {
    temperature: 78,
    stats: [
        [
            "High",
            "84°"
        ],
        [
            "Low",
            "61°"
        ],
        [
            "Wind",
            "8 mph SW"
        ],
        [
            "Rain",
            "10%"
        ]
    ],
    hours: [
        [
            "8 AM",
            "64°"
        ],
        [
            "10 AM",
            "71°"
        ],
        [
            "12 PM",
            "78°"
        ],
        [
            "2 PM",
            "83°"
        ],
        [
            "4 PM",
            "81°"
        ]
    ]
};
/** Made-up flights for the preview's Info → Flights card (a connection out, a nonstop home). */ const previewFlight = (id, direction, airline, flightNumber, from, to, departs, arrives)=>({
        id,
        direction,
        airline,
        flightNumber,
        departureAirport: from,
        arrivalAirport: to,
        departureLocal: departs,
        arrivalLocal: arrives,
        confirmationNumber: null,
        notes: null,
        source: "manual",
        liveStatus: null,
        departureTerminal: null,
        departureGate: null,
        arrivalTerminal: null,
        arrivalGate: null
    });
const GOLF_TRIP_PREVIEW_FLIGHTS = [
    previewFlight("preview-1", "arrival", "American Airlines", "AA1234", "RDU", "DFW", "2027-04-22T06:10", "2027-04-22T08:05"),
    previewFlight("preview-2", "arrival", "American Airlines", "AA2210", "DFW", "PHX", "2027-04-22T09:15", "2027-04-22T10:05"),
    previewFlight("preview-3", "return", "American Airlines", "AA987", "PHX", "RDU", "2027-04-25T13:40", "2027-04-25T21:02")
];
/**
 * DEV ONLY: the mock trip's travel (Friends Golf Weekend, Phoenix area, Apr 22–25 2027) — mock players, my flights / rental
 * car / hotel, the organizer's dinners and tee times, and a few other players' plans. Everyone's itinerary is built from
 * this (tripTravel.itineraryFor). Made up; real trips don't have travel yet.
 */ const ME = "member-alex", PARKER = "member-jordan", CHEN = "member-morgan", DIAZ = "member-riley";
const going = (itemId, ...memberIds)=>memberIds.map((memberId)=>({
            itemId,
            memberId,
            status: "going"
        }));
const ALL = [
    ME,
    PARKER,
    CHEN,
    DIAZ
];
const mine = (id, kind, details, startsAt, endsAt, createdBy)=>({
        id,
        kind,
        details,
        startsAt,
        endsAt,
        createdBy,
        source: "mine",
        joinPolicy: "none",
        optOutAllowed: true
    });
const organized = (id, kind, details, startsAt)=>({
        id,
        kind,
        details,
        startsAt,
        createdBy: ME,
        source: "organizer",
        joinPolicy: "none",
        optOutAllowed: kind !== "teeTime"
    });
const GOLF_TRIP_MOCK_TRAVEL = {
    meId: ME,
    members: [
        {
            id: ME,
            name: "Alex Morgan",
            role: "organizer"
        },
        {
            id: PARKER,
            name: "Jordan Parker",
            role: "player"
        },
        {
            id: CHEN,
            name: "Morgan Chen",
            role: "player"
        },
        {
            id: DIAZ,
            name: "Riley Diaz",
            role: "player"
        }
    ],
    items: [
        mine("tr-flight-out-1", "flight", {
            airline: "American Airlines",
            flightNumber: "AA1234",
            from: "RDU",
            to: "DFW"
        }, "2027-04-22T06:10", "2027-04-22T08:05", ME),
        mine("tr-flight-out-2", "flight", {
            airline: "American Airlines",
            flightNumber: "AA2210",
            from: "DFW",
            to: "PHX"
        }, "2027-04-22T09:15", "2027-04-22T10:05", ME),
        mine("tr-car", "ride", {
            rideType: "rental",
            place: "PHX Sky Harbor · Rental Car Center",
            seats: 3
        }, "2027-04-22T10:45", "2027-04-25T11:30", ME),
        mine("tr-hotel", "lodging", {
            name: "The Shorebreak Villas",
            place: "Scottsdale"
        }, "2027-04-22T15:00", "2027-04-25T10:00", ME),
        mine("tr-flight-home", "flight", {
            airline: "American Airlines",
            flightNumber: "AA987",
            from: "PHX",
            to: "RDU"
        }, "2027-04-25T13:40", "2027-04-25T21:02", ME),
        organized("tr-dinner-1", "dining", {
            name: "Fireside Grill",
            note: "Reservation for 8"
        }, "2027-04-22T19:30"),
        organized("tr-tee-1", "teeTime", {
            name: "Desert Pines GC",
            note: "Round 1"
        }, "2027-04-23T08:30"),
        organized("tr-dinner-2", "dining", {
            name: "Canyon Steakhouse",
            note: "Reservation for 8"
        }, "2027-04-23T19:00"),
        organized("tr-tee-2", "teeTime", {
            name: "Canyon Ridge",
            note: "Round 2"
        }, "2027-04-24T09:10"),
        // Other players' own plans (shown in the group view in a later step).
        mine("tr-parker-flight", "flight", {
            airline: "American Airlines",
            flightNumber: "AA2210",
            from: "DFW",
            to: "PHX"
        }, "2027-04-22T09:15", "2027-04-22T10:05", PARKER),
        mine("tr-chen-drive", "ride", {
            rideType: "driving",
            from: "Tucson",
            to: "Scottsdale",
            seats: 2
        }, "2027-04-22T11:00", undefined, CHEN),
        mine("tr-diaz-flight", "flight", {
            airline: "Southwest",
            flightNumber: "WN1456",
            from: "DEN",
            to: "PHX"
        }, "2027-04-22T12:20", "2027-04-22T13:35", DIAZ),
        // Riley invited me (Save & Invite) — shows on my itinerary with Decline / Accept.
        mine("tr-topgolf", "other", {
            name: "Topgolf Scottsdale",
            place: "Scottsdale",
            note: "Bays booked for 4"
        }, "2027-04-24T20:00", undefined, DIAZ)
    ],
    participants: [
        ...going("tr-flight-out-1", ME),
        ...going("tr-flight-out-2", ME),
        ...going("tr-car", ME),
        ...going("tr-hotel", ME),
        ...going("tr-flight-home", ME),
        ...going("tr-dinner-1", ...ALL),
        ...going("tr-tee-1", ...ALL),
        ...going("tr-dinner-2", ...ALL),
        ...going("tr-tee-2", ...ALL),
        ...going("tr-parker-flight", PARKER),
        ...going("tr-chen-drive", CHEN),
        ...going("tr-diaz-flight", DIAZ),
        ...going("tr-topgolf", DIAZ),
        {
            itemId: "tr-topgolf",
            memberId: ME,
            status: "invited"
        }
    ]
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/historicalTripStandings.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "historicalTripStandings",
    ()=>historicalTripStandings,
    "standingsFormat",
    ()=>standingsFormat
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$roundIdentity$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/roundIdentity.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/index.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/formats.ts [app-client] (ecmascript)");
;
;
;
function standingsFormat(format) {
    const resolved = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["resolveGolfFormat"])(format);
    return /chapman/i.test(format ?? "") ? {
        label: "Chapman",
        sharedBall: true
    } : {
        label: resolved.label,
        sharedBall: !resolved.countsIndividualStats
    };
}
function historicalTripStandings(tournament, cards, sessions) {
    const source = cards.map((card)=>({
            ...card,
            rounds: card.rounds.map((r)=>({
                    ...r,
                    round: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$roundIdentity$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["legacyScorecardRound"])(tournament.year, r.round)
                }))
        }));
    return sessions.map((session)=>{
        const ownBall = !standingsFormat(session.format).sharedBall;
        const standingsRound = ownBall ? session.round : sessions.filter((s)=>s.round < session.round && !standingsFormat(s.format).sharedBall).at(-1)?.round;
        const reference = source.flatMap((c)=>c.rounds).find((r)=>r.round === standingsRound);
        const entries = (tournament.individualLeaderboard ?? []).map((standing)=>{
            const rounds = source.find((c)=>c.player === standing.player)?.rounds ?? [];
            const counted = rounds.filter((r)=>r.round <= session.round && !standingsFormat(sessions.find((s)=>s.round === r.round)?.format).sharedBall);
            const current = rounds.find((r)=>r.round === standingsRound);
            // The published 2026 competition totals exclude its last session; retain that authoritative final table.
            const total = session.round === sessions.length ? standing.toPar : counted.length ? counted.reduce((sum, r)=>sum + r.toPar, 0) : null;
            const label = total === null ? "\u2014" : total === 0 ? "E" : total > 0 ? "+" + total : String(total);
            // Legacy FIR/GIR encode hit/miss only. The miss bucket is used for aggregation,
            // not evidence of the direction of a historical shot.
            const holeDetails = current?.holes.map((h)=>({
                    number: h.hole,
                    par: h.par,
                    strokes: h.score,
                    putts: h.putts,
                    fairway: h.par === 3 || h.fir === "X" ? null : h.fir === 1 ? "center" : "right",
                    green: h.gir === 1 ? "center" : "right"
                }));
            return {
                position: "",
                total: label,
                netTotal: "\u2014",
                today: current ? current.toPar === 0 ? "E" : current.toPar > 0 ? "+" + current.toPar : String(current.toPar) : "\u2014",
                netToday: "\u2014",
                thru: current ? "F" : "\u2014",
                holes: current ? current.holes.map((h)=>h.score) : Array(18).fill(null),
                putts: current?.holes.map((h)=>h.putts),
                holeDetails,
                golfer: {
                    name: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getPlayerDisplayName"])(standing.player),
                    hcp: 0,
                    thru: current ? "F" : "\u2014",
                    score: label,
                    teeTime: "",
                    course: current?.course ?? ""
                }
            };
        });
        const score = (row)=>row.total === "E" ? 0 : row.total === "\u2014" ? Infinity : Number(row.total);
        entries.sort((a, b)=>score(a) - score(b) || a.golfer.name.localeCompare(b.golfer.name));
        const leaderboard = entries.map((row)=>({
                ...row,
                position: row.total === "\u2014" ? "\u2014" : String(entries.findIndex((other)=>score(other) === score(row)) + 1)
            }));
        return {
            round: session.round,
            standingsRound,
            datePlayed: session.date,
            format: session.format,
            par: reference?.holes.map((h)=>h.par),
            leaderboard
        };
    });
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/inAppScoringSetting.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "setInAppScoring",
    ()=>setInAppScoring,
    "useInAppScoring",
    ()=>useInAppScoring
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$SavedTripSetupProvider$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/platform/SavedTripSetupProvider.tsx [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
"use client";
;
;
/**
 * Organizer → Competition → Overview, with no competition (Individual and Team both None): whether players score their
 * rounds in the app. On: the Golf tab's Overview lists the day's scores, best first. Off: nothing under the round box.
 * On by default. Preview: kept on this device (like Player Stats) until trip settings are saved to the database.
 */ const KEY = "golfTripInAppScoring";
const EVENT = "golf-trip-in-app-scoring";
function read() {
    try {
        return window.localStorage.getItem(KEY) !== "off";
    } catch  {
        return true; // storage blocked: the default
    }
}
function subscribe(onChange) {
    window.addEventListener("storage", onChange);
    window.addEventListener(EVENT, onChange);
    return ()=>{
        window.removeEventListener("storage", onChange);
        window.removeEventListener(EVENT, onChange);
    };
}
function useInAppScoring() {
    _s();
    const saved = (0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$SavedTripSetupProvider$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSavedTripSetup"])();
    const device = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"])(subscribe, read, {
        "useInAppScoring.useSyncExternalStore[device]": ()=>true
    }["useInAppScoring.useSyncExternalStore[device]"]);
    return saved ? saved.values.inAppScoring !== false : device;
}
_s(useInAppScoring, "yP21PpZ+XyQk8m/k++UHl6CErPw=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$SavedTripSetupProvider$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSavedTripSetup"],
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"]
    ];
});
function setInAppScoring(on) {
    try {
        window.localStorage.setItem(KEY, on ? "on" : "off");
    } catch  {}
    window.dispatchEvent(new Event(EVENT));
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/liveCards.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "cardComplete",
    ()=>cardComplete,
    "countedStrokes",
    ()=>countedStrokes,
    "liveCardFromSheet",
    ()=>liveCardFromSheet,
    "mismatchedHoles",
    ()=>mismatchedHoles,
    "readyToSubmit",
    ()=>readyToSubmit,
    "scoredCardFrom",
    ()=>scoredCardFrom,
    "sheetCardFromScoring",
    ()=>sheetCardFromScoring
]);
function liveCardFromSheet(groupId, profileId, sheet) {
    return {
        groupId,
        profileId,
        holes: sheet.strokes.map((strokes, i)=>({
                number: i + 1,
                strokes,
                putts: sheet.putts[i] ?? null,
                fairway: sheet.fairways[i] ?? null,
                green: sheet.greens[i] ?? null,
                penalties: sheet.penalties[i] ?? {
                    fairway: false,
                    green: false
                },
                attestStrokes: sheet.attestStrokes[i] ?? null
            }))
    };
}
const mismatchedHoles = (card)=>card.holes.filter((h)=>h.strokes !== h.attestStrokes).map((h)=>h.number);
const cardComplete = (card, par)=>card.holes.every((h)=>h.strokes !== null && h.putts !== null && h.green !== null && (par[h.number - 1] === 3 || h.fairway !== null));
const readyToSubmit = (card, par, attested)=>cardComplete(card, par) && (!attested || mismatchedHoles(card).length === 0);
function scoredCardFrom(card, strokes) {
    return {
        strokes: card.holes.map((h, i)=>{
            const value = strokes?.[i] ?? h.strokes;
            if (value === null) throw new Error(`Hole ${h.number} has no score.`);
            return value;
        }),
        putts: card.holes.map((h)=>h.putts),
        fairways: card.holes.map((h)=>h.fairway),
        greens: card.holes.map((h)=>h.green),
        penalties: card.holes.map((h)=>h.penalties)
    };
}
const countedStrokes = (holes, par, parIsReference = false)=>holes.map((h, i)=>h ?? (parIsReference ? null : par?.[i] ?? null));
function sheetCardFromScoring({ holes, par, parIsReference = false, ...rest }) {
    return {
        ...rest,
        strokes: countedStrokes(holes, par, parIsReference),
        entered: holes.map((h)=>h !== null)
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/matchCenter.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "hasHoleScores",
    ()=>hasHoleScores,
    "matchCard",
    ()=>matchCard,
    "winCurve",
    ()=>winCurve,
    "winNow",
    ()=>winNow,
    "withHoleStandings",
    ()=>withHoleStandings
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/golfTripPreviewFixture.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$predictModel$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/predictModel.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/roundGames.ts [app-client] (ecmascript)");
;
;
;
const course = (match)=>({
        par: match.par,
        rating: null,
        slope: null
    });
/** Handicaps of 0 in preview data are placeholders, as in Predict. */ const knownHcp = (hcp)=>hcp ? hcp : null;
/** The match's players with their hole scores (this round's leaderboard) and handicap strokes per hole when net. */ function players(match, pairing, side, net) {
    const comp = side === "left" ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeCompetitor"])(pairing.left) : pairing.right ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeCompetitor"])(pairing.right) : null;
    return (comp?.golfers ?? []).map((golfer)=>{
        const row = match.leaderboard.find((entry)=>entry.golfer.name === golfer.name);
        const hcp = knownHcp(golfer.hcp ?? row?.golfer.hcp);
        const range = [
            0,
            match.par.length
        ];
        return {
            name: golfer.name,
            hcp,
            holes: row?.holes ?? Array(match.par.length).fill(null),
            // Unknown handicap: strokes for 18, the same index the model assumes, so net stays fair.
            strokes: net ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["strokesReceived"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["courseHandicap"])(hcp ?? 18, course(match), range), course(match), range) : Array(match.par.length).fill(0)
        };
    });
}
/** A side's score on a hole: the best (net) score among its players who played it. */ function sideScore(side, h) {
    const scores = side.flatMap((p)=>p.holes[h] == null ? [] : [
            p.holes[h] - p.strokes[h]
        ]);
    return scores.length ? Math.min(...scores) : null;
}
function matchCard(match, pairing, net) {
    const left = players(match, pairing, "left", net), right = players(match, pairing, "right", net);
    let lead = 0, played = 0, open = true;
    const holes = match.par.map((par, h)=>{
        const l = sideScore(left, h), r = sideScore(right, h);
        if (!open || l === null || r === null) {
            open = false;
            return {
                hole: h + 1,
                par,
                left: l,
                right: r,
                winner: null,
                lead: null
            };
        }
        lead += l < r ? 1 : l > r ? -1 : 0;
        played = h + 1;
        if (Math.abs(lead) > match.par.length - played) open = false;
        return {
            hole: h + 1,
            par,
            left: l,
            right: r,
            winner: l < r ? "left" : l > r ? "right" : "halved",
            lead
        };
    });
    const toPlay = match.par.length - played;
    const finished = played > 0 && (toPlay === 0 || Math.abs(lead) > toPlay);
    const standing = played === 0 ? null : {
        leader: lead > 0 ? "left" : lead < 0 ? "right" : null,
        up: Math.abs(lead)
    };
    const result = !finished ? undefined : lead === 0 ? "AS" : toPlay > 0 ? `${Math.abs(lead)}&${toPlay}` : `${Math.abs(lead)} UP`;
    return {
        left,
        right,
        holes,
        played,
        standing,
        finished,
        result
    };
}
function hasHoleScores(match, pairing) {
    if ((pairing.round ?? match.round) !== match.round) return false;
    const card = matchCard(match, pairing, false);
    return card.left.length > 0 && card.right.length > 0 && [
        ...card.left,
        ...card.right
    ].every((p)=>match.leaderboard.some((e)=>e.golfer.name === p.name));
}
function withHoleStandings(match) {
    return {
        ...match,
        matches: match.matches.map((pairing)=>{
            if (match.roundStandings && pairing.result) return pairing;
            if (!hasHoleScores(match, pairing)) return pairing;
            const gross = matchCard(match, pairing, false), net = matchCard(match, pairing, true);
            const shown = (match.scoring ?? (match.handicap ? "Both" : "Gross")) === "Net" ? net : gross;
            // An empty scorecard cannot replace supplied match progress or a final result.
            if (shown.played === 0) return pairing;
            const thru = shown.played === 0 ? undefined : shown.played === match.par.length || shown.finished ? "F" : `Thru ${shown.played}`;
            const stamp = (side)=>{
                if (!side || thru === undefined) return side;
                const comp = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeCompetitor"])(side);
                return {
                    ...comp,
                    thru,
                    golfers: comp.golfers.map((g)=>({
                            ...g,
                            thru
                        }))
                };
            };
            return {
                ...pairing,
                gross: gross.standing,
                net: net.standing,
                result: shown.result,
                left: stamp(pairing.left),
                right: stamp(pairing.right)
            };
        })
    };
}
function winCurve(match, card, sims = 1500, seed = 11, from = 0) {
    const everyone = [
        ...card.left,
        ...card.right
    ];
    if (!card.left.length || !card.right.length) return [];
    const models = everyone.map((p)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$predictModel$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["buildPlayerModel"])(p.name, p.name, [], p.hcp));
    const n = match.par.length, leftCount = card.left.length;
    const points = [];
    for(let k = Math.min(from, card.played); k <= card.played; k++){
        const tally = [
            0,
            0,
            0
        ];
        const live = {
            holes: everyone.map((p)=>[
                    p.holes.map((s, h)=>h < k ? s : null)
                ])
        };
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$predictModel$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["simulateTrip"])(models, [
            course(match)
        ], sims, seed + k, (_s, _r, holes)=>{
            let lead = 0;
            for(let h = 0; h < n; h++){
                const best = (from, to)=>Math.min(...everyone.slice(from, to).map((p, i)=>holes[from + i][h] - p.strokes[h]));
                const l = best(0, leftCount), r = best(leftCount, everyone.length);
                lead += l < r ? 1 : l > r ? -1 : 0;
                if (Math.abs(lead) > n - h - 1) break;
            }
            tally[lead > 0 ? 0 : lead < 0 ? 2 : 1]++;
        }, live);
        points.push({
            hole: k,
            left: tally[0] / sims,
            halved: tally[1] / sims,
            right: tally[2] / sims
        });
    }
    // Decided: the result is certain.
    if (card.finished) {
        const lead = card.holes[card.played - 1].lead ?? 0;
        points[points.length - 1] = {
            hole: card.played,
            left: Number(lead > 0),
            halved: Number(lead === 0),
            right: Number(lead < 0)
        };
    }
    return points;
}
function winNow(match, card, sims = 600) {
    return winCurve(match, card, sims, 11, card.played).at(-1) ?? null;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/matchDraft.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "generateMatchDraft",
    ()=>generateMatchDraft,
    "matchDraftPlayerId",
    ()=>matchDraftPlayerId,
    "matchDraftRounds",
    ()=>matchDraftRounds,
    "matchDraftSideSize",
    ()=>matchDraftSideSize,
    "placeMatchDraftPlayer",
    ()=>placeMatchDraftPlayer,
    "responseDraftTurn",
    ()=>responseDraftTurn
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundCompetition$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/roundCompetition.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/teamDraft.ts [app-client] (ecmascript)");
;
;
const matchDraftPlayerId = (player)=>player.id ?? player.team + ":" + player.name;
const matchDraftSideSize = (round)=>round.perSide ?? __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundCompetition$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ROUND_FORMATS"].find((item)=>item.name === round.format)?.perSide ?? 1;
function placeMatchDraftPlayer(round, players, placements, player, match, team, slot) {
    if (round.locked || !players.some((item)=>matchDraftPlayerId(item) === player && item.team === team) || !Number.isInteger(match) || match < 0 || match >= round.matches || !Number.isInteger(slot) || slot < 0 || slot >= matchDraftSideSize(round)) return placements;
    return [
        ...placements.filter((item)=>item.player !== player && !(item.match === match && item.team === team && item.slot === slot)),
        {
            player,
            match,
            team,
            slot
        }
    ];
}
function matchDraftRounds(setup, rounds, playerCount, playedThrough = 0) {
    const counts = setup.roundsPerDay;
    const choices = setup.matchSelections;
    const formats = setup.compFormats;
    const enabled = setup.compRounds;
    const days = [
        ...new Set(rounds.map((round)=>round.date))
    ];
    return rounds.flatMap((round, index)=>{
        let day = 0, slot = index;
        if (counts) {
            while(day < 64 && slot >= (counts[day] ?? 1)){
                slot -= counts[day] ?? 1;
                day++;
            }
        } else {
            day = days.indexOf(round.date);
            slot = rounds.slice(0, index).filter((item)=>item.date === round.date).length;
        }
        const key = day + "-" + slot;
        const own = choices?.[key];
        const choice = setup.matchPerRound ? own : setup.allRoundsMatch;
        if (choice?.method !== "Match Draft" || enabled?.[key] === false || !round.course || round.course === "Course TBD") return [];
        const format = round.format === "Best Ball" ? "Fourball" : round.format;
        const settings = formats?.[key] ?? {
            ...(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundCompetition$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["defaultRoundComp"])(playerCount),
            format: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundCompetition$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ROUND_FORMATS"].find((item)=>item.name === format)?.name ?? "Singles"
        };
        const date = own?.date || choice.date || "", time = own?.time || choice.time || "";
        return [
            {
                key,
                number: round.number,
                course: round.course,
                format: settings.format,
                matches: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundCompetition$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["roundMatches"])(settings),
                perSide: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundCompetition$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["playersPerSide"])(settings.format),
                type: choice.draftType ?? "Not selected",
                rankMinutes: choice.rankMinutes,
                putForwardMinutes: choice.putForwardMinutes,
                responseMinutes: choice.responseMinutes,
                date,
                time,
                when: date ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["draftWhenLabel"])(date, time) : "Draft date not set yet",
                locked: round.number <= playedThrough || Array.isArray(setup.completedMatchDrafts) && setup.completedMatchDrafts.includes(key)
            }
        ];
    });
}
function responseDraftTurn(round, placements, alternate = true) {
    for(let match = 0; match < round.matches; match++){
        const teams = alternate && match % 2 ? [
            "B",
            "A"
        ] : [
            "A",
            "B"
        ];
        for (const team of teams)for(let slot = 0; slot < matchDraftSideSize(round); slot++){
            if (!placements.some((item)=>item.match === match && item.team === team && item.slot === slot)) return {
                match,
                team,
                slot
            };
        }
    }
    return null;
}
function generateMatchDraft(round, players, method, ranks, random = Math.random) {
    if (round.locked) throw new Error("This round has already started.");
    if (!round.matches) throw new Error("This round has no match-play groups.");
    const capacity = round.matches * matchDraftSideSize(round);
    const result = [];
    for (const team of [
        "A",
        "B"
    ]){
        const ids = [
            ...new Set(players.filter((player)=>player.team === team).map(matchDraftPlayerId))
        ];
        if (ids.length < capacity) throw new Error("Team " + team + " needs " + capacity + " players to fill this round.");
        if (method === "Ranks") {
            if (ids.some((id)=>!ranks.includes(id))) throw new Error("Set ranks for every player first.");
            ids.sort((a, b)=>ranks.indexOf(a) - ranks.indexOf(b));
        } else for(let index = ids.length - 1; index > 0; index--){
            const value = random();
            if (value < 0 || value >= 1 || !Number.isFinite(value)) throw new Error("Invalid shuffle value.");
            const other = Math.floor(value * (index + 1));
            [ids[index], ids[other]] = [
                ids[other],
                ids[index]
            ];
        }
        ids.slice(0, capacity).forEach((player, index)=>result.push({
                player,
                team,
                match: Math.floor(index / matchDraftSideSize(round)),
                slot: index % matchDraftSideSize(round)
            }));
    }
    return result;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/matchDraftSession.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "advanceResponseTimeouts",
    ()=>advanceResponseTimeouts,
    "chooseResponsePlayer",
    ()=>chooseResponsePlayer,
    "clearRankSlot",
    ()=>clearRankSlot,
    "draftMinutes",
    ()=>draftMinutes,
    "draftSessionLocked",
    ()=>draftSessionLocked,
    "responseStage",
    ()=>responseStage,
    "setRankSlot",
    ()=>setRankSlot,
    "startMatchDraftSession",
    ()=>startMatchDraftSession,
    "submitResponseGroup",
    ()=>submitResponseGroup,
    "swapRankGroups",
    ()=>swapRankGroups
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/matchDraft.ts [app-client] (ecmascript)");
;
const draftMinutes = (value)=>Number.isInteger(value) && value >= 1 && value <= 120 ? value : 10;
function responseStage(match, team) {
    return team === (match % 2 ? "B" : "A") ? "opening" : "responding";
}
const turnMillis = (round, match, team)=>draftMinutes(responseStage(match, team) === "opening" ? round.putForwardMinutes : round.responseMinutes) * 60000;
function startMatchDraftSession(round, players, now) {
    if (round.locked) throw new Error("This round has already started.");
    if (![
        "Ranks",
        "Response"
    ].includes(round.type) || !round.matches) throw new Error("Choose a timed match draft round.");
    const needed = round.matches * (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["matchDraftSideSize"])(round);
    for (const team of [
        "A",
        "B"
    ])if (new Set(players.filter((p)=>p.team === team).map(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["matchDraftPlayerId"])).size < needed) throw new Error("Team " + team + " needs " + needed + " players for this round.");
    return {
        startedAt: now,
        deadline: now + (round.type === "Ranks" ? draftMinutes(round.rankMinutes) * 60000 : turnMillis(round, 0, "A")),
        placements: [],
        pending: [],
        autoFilledGroups: 0
    };
}
function draftSessionLocked(round, session, now) {
    return !!(round.locked || !session || session.blockedReason || (round.type === "Ranks" ? now >= session.deadline : round.type === "Response" ? !(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["responseDraftTurn"])(round, session.placements) || now >= session.deadline : false));
}
function setRankSlot(round, players, session, player, match, team, slot, now) {
    if (round.type !== "Ranks" || draftSessionLocked(round, session, now)) return session;
    return {
        ...session,
        placements: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["placeMatchDraftPlayer"])(round, players, session.placements, player, match, team, slot)
    };
}
function clearRankSlot(round, session, match, team, slot, now) {
    if (round.type !== "Ranks" || draftSessionLocked(round, session, now)) return session;
    return {
        ...session,
        placements: session.placements.filter((p)=>!(p.match === match && p.team === team && p.slot === slot))
    };
}
function swapRankGroups(round, session, team, match, other, now) {
    if (round.type !== "Ranks" || draftSessionLocked(round, session, now) || match < 0 || other < 0 || match >= round.matches || other >= round.matches) return session;
    return {
        ...session,
        placements: session.placements.map((p)=>p.team === team ? {
                ...p,
                match: p.match === match ? other : p.match === other ? match : p.match
            } : p)
    };
}
function chooseResponsePlayer(round, players, session, id, now) {
    if (round.type !== "Response" || draftSessionLocked(round, session, now) || session.pending.length >= (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["matchDraftSideSize"])(round)) return session;
    const turn = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["responseDraftTurn"])(round, session.placements);
    if (!turn || !players.some((p)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["matchDraftPlayerId"])(p) === id && p.team === turn.team) || session.pending.includes(id) || session.placements.some((p)=>p.player === id)) return session;
    return {
        ...session,
        pending: [
            ...session.pending,
            id
        ]
    };
}
function commitResponse(round, players, session, ids, at) {
    const turn = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["responseDraftTurn"])(round, session.placements);
    if (!turn || ids.length !== (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["matchDraftSideSize"])(round) || new Set(ids).size !== ids.length || ids.some((id)=>session.placements.some((p)=>p.player === id) || !players.some((p)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["matchDraftPlayerId"])(p) === id && p.team === turn.team))) throw new Error("Choose a complete single or pairing from this team's available players.");
    let placements = session.placements;
    ids.forEach((id, slot)=>{
        placements = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["placeMatchDraftPlayer"])(round, players, placements, id, turn.match, turn.team, slot);
    });
    const next = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["responseDraftTurn"])(round, placements);
    return {
        ...session,
        placements,
        pending: [],
        deadline: next ? at + turnMillis(round, next.match, next.team) : at
    };
}
function submitResponseGroup(round, players, session, now) {
    if (round.type !== "Response" || draftSessionLocked(round, session, now)) throw new Error("This turn is locked.");
    return commitResponse(round, players, session, session.pending, now);
}
function advanceResponseTimeouts(round, players, session, now, random = Math.random) {
    if (round.type !== "Response" || round.locked || session.blockedReason) return session;
    let next = session;
    for(let count = 0; count < round.matches * 2 && next.deadline <= now; count++){
        const turn = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["responseDraftTurn"])(round, next.placements);
        if (!turn) break;
        const available = [
            ...new Set(players.filter((p)=>p.team === turn.team && !next.placements.some((item)=>item.player === (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["matchDraftPlayerId"])(p))).map(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["matchDraftPlayerId"]))
        ];
        const ids = next.pending.filter((id)=>available.includes(id));
        const remaining = available.filter((id)=>!ids.includes(id));
        for(let i = remaining.length - 1; i > 0; i--){
            const j = Math.floor(random() * (i + 1));
            [remaining[i], remaining[j]] = [
                remaining[j],
                remaining[i]
            ];
        }
        const group = [
            ...ids,
            ...remaining
        ].slice(0, (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["matchDraftSideSize"])(round));
        try {
            next = {
                ...commitResponse(round, players, next, group, next.deadline),
                autoFilledGroups: next.autoFilledGroups + 1
            };
        } catch  {
            return {
                ...next,
                blockedReason: "Not enough available players to finish this turn. Organizer action required."
            };
        }
    }
    return next;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/momNotifications.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * The "Mom" section on the trip's Home: simple, friendly notifications shown live in the app, and a countdown when there are none.
 *
 * Owner rules: every line here is written in code and approved by the owner — nothing is generated at runtime. Each kind of
 * notification has a bucket of approved lines and the app picks one; links only go to the approved official sites below.
 * Approved wording and rules live in project_specs.md ("the Mom section"). Add a line or a notification only after approval.
 */ __turbopack_context__.s([
    "APPROVED_CHECK_IN_LINKS",
    ()=>APPROVED_CHECK_IN_LINKS,
    "checkInLink",
    ()=>checkInLink,
    "countdownParts",
    ()=>countdownParts,
    "countdownTarget",
    ()=>countdownTarget,
    "momNotes",
    ()=>momNotes,
    "nextRoundReminder",
    ()=>nextRoundReminder,
    "pickLine",
    ()=>pickLine
]);
const APPROVED_CHECK_IN_LINKS = [
    {
        airline: "American",
        names: [
            "american",
            "american airlines"
        ],
        code: "AA",
        url: "https://www.aa.com/reservation/view/find-your-trip"
    },
    {
        airline: "Delta",
        names: [
            "delta",
            "delta air lines",
            "delta airlines"
        ],
        code: "DL",
        url: "https://www.delta.com/mytrips/"
    },
    {
        airline: "United",
        names: [
            "united",
            "united airlines"
        ],
        code: "UA",
        url: "https://www.united.com/checkin"
    },
    {
        airline: "Southwest",
        names: [
            "southwest",
            "southwest airlines"
        ],
        code: "WN",
        url: "https://www.southwest.com/air/check-in/"
    }
];
function checkInLink(airline, flightNumber) {
    const name = airline?.trim().toLowerCase() ?? "";
    const code = flightNumber?.trim().toUpperCase().slice(0, 2) ?? "";
    return APPROVED_CHECK_IN_LINKS.find((entry)=>entry.names.includes(name) || code && entry.code === code)?.url ?? null;
}
const HOUR = 3600000;
/** "YYYY-MM-DDTHH:mm" (trip-local wall time) → milliseconds, compared only with other trip-local times. */ const wall = (local)=>Date.parse(`${local.length === 16 ? `${local}:00` : local}Z`);
const clock = (local)=>{
    const [hours, minutes] = local.slice(11, 16).split(":").map(Number);
    return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours < 12 ? "AM" : "PM"}`;
};
function momNotes(travel, now) {
    const mine = new Set(travel.participants.filter((p)=>p.memberId === travel.meId && p.status === "going").map((p)=>p.itemId));
    const at = wall(now);
    return travel.items.filter((item)=>item.kind === "flight" && mine.has(item.id)).filter((item)=>at >= wall(item.startsAt) - 24 * HOUR && at < wall(item.startsAt)).sort((a, b)=>a.startsAt.localeCompare(b.startsAt)).map((item)=>{
        const { airline, flightNumber, to } = item.details;
        const flight = [
            airline,
            flightNumber
        ].filter(Boolean).join(" ");
        const lines = [
            `Don't forget to check in for your flight to ${to || "your destination"}.`
        ];
        if (flight) lines.push(`Time to check in for ${flight}. It leaves at ${clock(item.startsAt)}.`);
        const url = checkInLink(airline, flightNumber);
        return {
            id: `check-in:${item.id}`,
            lines,
            ...url ? {
                action: {
                    label: "Check in",
                    url
                }
            } : {}
        };
    });
}
function pickLine(note, turn) {
    let hash = turn;
    for (const char of note.id)hash = hash * 31 + char.charCodeAt(0) >>> 0;
    return note.lines[hash % note.lines.length];
}
function countdownTarget(arrivalDay, plans) {
    if (!arrivalDay || !/^\d{4}-\d{2}-\d{2}$/.test(arrivalDay)) return null;
    const first = plans.map((plan)=>plan.startsAt).filter((start)=>start.startsWith(arrivalDay)).sort()[0];
    return first ?? `${arrivalDay}T07:00`;
}
function countdownParts(target, now) {
    const left = Math.floor((wall(target) - wall(now)) / 1000);
    if (!(left > 0)) return null;
    return {
        days: Math.floor(left / 86400),
        hours: Math.floor(left / 3600) % 24,
        minutes: Math.floor(left / 60) % 60,
        seconds: left % 60
    };
}
function nextRoundReminder(rounds, today, afterRound, myTeeTimes) {
    const next = rounds.filter((round)=>round.number > afterRound && round.date >= today).sort((a, b)=>a.number - b.number)[0];
    if (!next) return null;
    // Two rounds the same day: the earlier round gets the earlier tee time.
    const position = rounds.filter((round)=>round.date === next.date).sort((a, b)=>a.number - b.number).indexOf(next);
    const teeTime = myTeeTimes.filter((start)=>start.startsWith(next.date)).sort()[position];
    return {
        line: `Next up is ${next.course}`,
        sub: [
            next.format,
            `Round ${next.number}`,
            teeTime && clock(teeTime)
        ].filter(Boolean).join(" · ")
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/nonIndividualRound.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "nonIndividualRound",
    ()=>nonIndividualRound
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$historicalTripStandings$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/historicalTripStandings.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/formats.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/golfTripPreviewFixture.ts [app-client] (ecmascript)");
;
;
;
function nonIndividualRound(match, round, name) {
    const snapshot = match.roundStandings?.find((item)=>item.round === round);
    const format = snapshot?.format ?? (round === match.round ? match.format : undefined);
    if (!format || !(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$historicalTripStandings$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["standingsFormat"])(format).sharedBall) return null;
    const pairing = match.matches.find((pair)=>(pair.round ?? match.round) === round && [
            pair.left,
            pair.right
        ].some((side)=>side && (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeCompetitor"])(side).golfers.some((g)=>g.name === name)));
    const left = pairing ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeCompetitor"])(pairing.left) : undefined;
    const right = pairing?.right ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeCompetitor"])(pairing.right) : undefined;
    const isLeft = !!left?.golfers.some((g)=>g.name === name);
    const own = isLeft ? left : right, opponents = isLeft ? right : left;
    const team = own?.name || match.sides[isLeft ? 0 : 1].name;
    let result = "Result not available";
    if (pairing && (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["resolveGolfFormat"])(format).scoringMethod === "stroke_play") {
        if (own?.totalScore && opponents?.totalScore) result = `${own.totalScore} to ${opponents.totalScore}`;
    } else if (pairing?.result) {
        const state = pairing.gross;
        result = state ? state.leader === null ? `${team} ties ${pairing.result}` : `${team} ${state.leader === (isLeft ? "left" : "right") ? "wins" : "loses"} ${pairing.result}` : pairing.result;
    }
    return {
        format: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$historicalTripStandings$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["standingsFormat"])(format).label,
        partners: own?.golfers.filter((g)=>g.name !== name).map((g)=>g.name) ?? [],
        competitors: opponents?.golfers.map((g)=>g.name) ?? [],
        result
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/personalRound.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "customCourse",
    ()=>customCourse,
    "holeRange",
    ()=>holeRange,
    "personalRound",
    ()=>personalRound,
    "scoringCourse",
    ()=>scoringCourse
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRounds$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/playerRounds.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/roundGames.ts [app-client] (ecmascript)");
;
;
function customCourse(ref, name, place, par) {
    const known = par?.length === 18 && par.every((p)=>Number.isInteger(p) && p >= 3 && p <= 6) ? par : null;
    return {
        ref,
        name,
        place,
        par: known ?? Array.from({
            length: 18
        }, ()=>4),
        tees: [],
        custom: true
    };
}
function holeRange(holes) {
    return holes === "front" ? [
        0,
        9
    ] : holes === "back" ? [
        9,
        18
    ] : [
        0,
        18
    ];
}
function scoringCourse(ref, course) {
    const holes = [
        ...course.holes
    ].sort((a, b)=>a.number - b.number);
    if (holes.length !== 18 || holes.some((hole)=>!Number.isInteger(hole.par) || hole.par < 3 || hole.par > 6)) return null;
    const tees = (course.teeSets ?? []).map((tee)=>{
        // Men's rating first (most common scorecard row), else whatever the tee has.
        const rating = tee.ratings?.find((r)=>r.gender === "men") ?? tee.ratings?.find((r)=>r.gender === "unspecified") ?? tee.ratings?.[0];
        return {
            name: tee.name,
            rating: rating?.courseRating ?? null,
            slope: rating?.slopeRating ?? null
        };
    });
    const place = [
        course.address?.city,
        course.address?.state
    ].filter(Boolean).join(", ");
    return {
        ref,
        name: course.name,
        place,
        par: holes.map((hole)=>hole.par),
        strokeIndex: holes.map((hole)=>hole.strokeIndex ?? null),
        tees
    };
}
function personalRound(profileId, setup, card, startedAt) {
    const [start, end] = holeRange(setup.holes);
    const slice = (values)=>values.slice(start, end);
    const holes = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRounds$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["holesFromCard"])({
        strokes: slice(card.strokes),
        putts: setup.stats ? slice(card.putts) : slice(card.putts).map(()=>null),
        fairways: setup.stats ? slice(card.fairways) : slice(card.fairways).map(()=>null),
        greens: setup.stats ? slice(card.greens) : slice(card.greens).map(()=>null),
        ...setup.stats && card.penalties ? {
            penalties: slice(card.penalties)
        } : {}
    }, slice(setup.course.par)).map((hole, i)=>({
            ...hole,
            number: start + i + 1
        }));
    const round = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRounds$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["buildPlayerRound"])({
        id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRounds$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["playerRoundId"])("personal", profileId, startedAt),
        profileId,
        source: "personal",
        datePlayed: setup.datePlayed,
        course: {
            ref: setup.course.ref,
            name: setup.course.name,
            place: setup.course.place
        },
        tee: setup.tee,
        holesPlayed: end - start === 9 ? 9 : 18,
        format: setup.game ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["gameDef"])(setup.game.id).name : "Stroke Play",
        holes,
        enteredBy: "player"
    });
    return setup.countForHandicap ? round : {
        ...round,
        countsForHandicap: false,
        differential: null,
        notCountedReason: "Practice round"
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/placeLabel.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "shortPlace",
    ()=>shortPlace
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$usStates$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/usStates.ts [app-client] (ecmascript)");
;
/** Country name (lowercase) → two-letter code, built from the browser's / Node's region names, plus common short names. */ let countryCodes = null;
function countryCode(name) {
    if (!countryCodes) {
        countryCodes = new Map([
            [
                "usa",
                "US"
            ],
            [
                "us",
                "US"
            ],
            [
                "united states of america",
                "US"
            ],
            [
                "uk",
                "GB"
            ],
            [
                "england",
                "GB"
            ],
            [
                "scotland",
                "GB"
            ],
            [
                "wales",
                "GB"
            ],
            [
                "northern ireland",
                "GB"
            ]
        ]);
        const names = new Intl.DisplayNames([
            "en"
        ], {
            type: "region"
        });
        for(let a = 65; a <= 90; a++)for(let b = 65; b <= 90; b++){
            const code = String.fromCharCode(a, b);
            try {
                const region = names.of(code);
                // First code wins (e.g. France → FR, not the old "FX"); skip grouping codes like EU / UN.
                if (region && region !== code && ![
                    "EU",
                    "EZ",
                    "UN",
                    "QO",
                    "FX"
                ].includes(code) && !countryCodes.has(region.toLowerCase())) countryCodes.set(region.toLowerCase(), code);
            } catch  {}
        }
    }
    const trimmed = name.trim();
    const known = countryCodes.get(trimmed.toLowerCase());
    if (known) return known;
    return /^[A-Za-z]{2}$/.test(trimmed) && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$usStates$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["US_STATE_CODES"].has(trimmed.toUpperCase()) ? trimmed.toUpperCase() : null;
}
function shortPlace(destination) {
    const parts = destination.split(",").map((part)=>part.trim()).filter(Boolean);
    if (parts.length < 2) return parts[0] ?? "";
    const city = parts[0];
    const last = parts.at(-1);
    const state = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$usStates$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["stateAbbreviation"])(parts[1]);
    const country = countryCode(last);
    if (country === "US" || parts.length === 2 && __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$usStates$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["US_STATE_CODES"].has(state)) return __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$usStates$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["US_STATE_CODES"].has(state) ? `${city}, ${state}` : city;
    if (country) return `${city}, ${country}`;
    return `${city}, ${last}`;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/playerRounds.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "buildPlayerRound",
    ()=>buildPlayerRound,
    "cardFromHoles",
    ()=>cardFromHoles,
    "handicapEligibility",
    ()=>handicapEligibility,
    "handicapSummary",
    ()=>handicapSummary,
    "holesFromCard",
    ()=>holesFromCard,
    "personalRoundSourceKey",
    ()=>personalRoundSourceKey,
    "playerRoundId",
    ()=>playerRoundId,
    "tournamentRoundSourceKey",
    ()=>tournamentRoundSourceKey,
    "tripRoundSourceKey",
    ()=>tripRoundSourceKey
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/whs.ts [app-client] (ecmascript)");
;
const playerRoundId = (...parts)=>parts.join(":");
const tripRoundSourceKey = (tripId, tripRoundId)=>`trip:${tripId}:${tripRoundId}`;
const tournamentRoundSourceKey = (editionId, editionRoundId)=>`tournament:${editionId}:${editionRoundId}`;
const personalRoundSourceKey = (personalRoundId)=>`personal:${personalRoundId}`;
/** Not own ball the whole way → never counts. Four-ball / best ball is own ball and does count. */ const TEAM_FORMAT = /scramble|alternate[- ]?shot|alt[- ]?shot|foursome|shamble|greensome|chapman|pinehurst|gruesome/i;
function handicapEligibility(round) {
    if (round.enteredBy === "organizer") return {
        counts: false,
        reason: "Entered by organizer"
    };
    if (TEAM_FORMAT.test(round.format)) return {
        counts: false,
        reason: `${round.format} isn't an own ball format`
    };
    if (round.holesPlayed === 9) return {
        counts: false,
        reason: "9-hole rounds will count once 9-hole scoring is added"
    };
    if (round.holes.length !== round.holesPlayed) return {
        counts: false,
        reason: "Not every hole was scored"
    };
    const { tee } = round;
    if (!tee || tee.rating === null || tee.slope === null || tee.slope < 55 || tee.slope > 155) return {
        counts: false,
        reason: "No course rating for this tee"
    };
    return {
        counts: true,
        differential: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["calculateDifferential"])(round.total, tee.rating, tee.slope)
    };
}
function buildPlayerRound(input) {
    for (const hole of input.holes){
        if (!Number.isInteger(hole.strokes) || hole.strokes < 1 || hole.strokes > 20) throw new Error(`Hole ${hole.number}: strokes must be 1–20.`);
    }
    const total = input.holes.length ? input.holes.reduce((sum, hole)=>sum + hole.strokes, 0) : input.total;
    if (total === undefined || !Number.isInteger(total) || total < 18 || total > 200) throw new Error("A round needs a total between 18 and 200.");
    const { total: _ignored, ...rest } = input;
    void _ignored;
    const eligibility = handicapEligibility({
        ...input,
        total
    });
    return {
        ...rest,
        total,
        status: "submitted",
        countsForHandicap: eligibility.counts,
        differential: eligibility.counts ? eligibility.differential : null,
        notCountedReason: eligibility.counts ? null : eligibility.reason
    };
}
function holesFromCard(card, par) {
    return card.strokes.map((strokes, index)=>({
            number: index + 1,
            par: par[index],
            strokes,
            putts: card.putts[index] ?? null,
            fairway: par[index] === 3 ? null : card.fairways[index] ?? null,
            green: card.greens[index] ?? null,
            ...card.penalties ? {
                penalties: card.penalties[index] ?? {
                    fairway: false,
                    green: false
                }
            } : {}
        }));
}
function cardFromHoles(holes) {
    return {
        strokes: holes.map((h)=>h.strokes),
        putts: holes.map((h)=>h.putts),
        fairways: holes.map((h)=>h.fairway),
        greens: holes.map((h)=>h.green),
        ...holes.some((h)=>h.penalties) ? {
            penalties: holes.map((h)=>h.penalties ?? {
                    fairway: false,
                    green: false
                })
        } : {}
    };
}
function handicapSummary(rounds) {
    const counting = rounds.filter((round)=>!round.removedFromProfile && round.countsForHandicap && round.differential !== null).sort((a, b)=>b.datePlayed.localeCompare(a.datePlayed) || b.id.localeCompare(a.id));
    const newestFirst = counting.map((round)=>round.differential);
    return {
        index: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["calculateHandicapIndex"])(newestFirst.slice(0, 20)),
        lowIndex: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["calculateLowIndex"])([
            ...newestFirst
        ].reverse()),
        counting: counting.length
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/playerStatsSetting.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "setMyStatsOptIn",
    ()=>setMyStatsOptIn,
    "setPlayerStats",
    ()=>setPlayerStats,
    "useMyStatsOptIn",
    ()=>useMyStatsOptIn,
    "usePlayerStats",
    ()=>usePlayerStats,
    "useRecordMyStats",
    ()=>useRecordMyStats
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$SavedTripSetupProvider$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/platform/SavedTripSetupProvider.tsx [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature(), _s1 = __turbopack_context__.k.signature(), _s2 = __turbopack_context__.k.signature();
"use client";
;
;
/**
 * Organizer → Player Scoring → Player Stats: whether players record stats (putts, fairways, greens in regulation).
 * On = required: everyone's Scoring sheet asks for them. Off = optional: each player chooses in their own settings
 * (General → Scorecard View → My stats). On by default.
 * Preview: kept on this device (like the scorecard view) until trip settings are saved to the database.
 */ const KEY = "golfTripPlayerStats";
const EVENT = "golf-trip-player-stats";
function read() {
    try {
        return window.localStorage.getItem(KEY) !== "off";
    } catch  {
        return true; // storage blocked: the default
    }
}
function subscribe(onChange) {
    window.addEventListener("storage", onChange);
    window.addEventListener(EVENT, onChange);
    return ()=>{
        window.removeEventListener("storage", onChange);
        window.removeEventListener(EVENT, onChange);
    };
}
function usePlayerStats() {
    _s();
    const saved = (0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$SavedTripSetupProvider$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSavedTripSetup"])();
    const device = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"])(subscribe, read, {
        "usePlayerStats.useSyncExternalStore[device]": ()=>true
    }["usePlayerStats.useSyncExternalStore[device]"]);
    return saved ? saved.values.playerStats !== false : device;
}
_s(usePlayerStats, "yP21PpZ+XyQk8m/k++UHl6CErPw=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$SavedTripSetupProvider$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSavedTripSetup"],
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"]
    ];
});
function setPlayerStats(on) {
    try {
        window.localStorage.setItem(KEY, on ? "on" : "off");
    } catch  {}
    window.dispatchEvent(new Event(EVENT));
}
const OPT_IN_KEY = "golfTripMyStats";
function readOptIn() {
    try {
        return window.localStorage.getItem(OPT_IN_KEY) === "on";
    } catch  {
        return false;
    }
}
function useMyStatsOptIn() {
    _s1();
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"])(subscribe, readOptIn, {
        "useMyStatsOptIn.useSyncExternalStore": ()=>false
    }["useMyStatsOptIn.useSyncExternalStore"]);
}
_s1(useMyStatsOptIn, "FpwL93IKMLJZuQQXefVtWynbBPQ=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"]
    ];
});
function setMyStatsOptIn(on) {
    try {
        window.localStorage.setItem(OPT_IN_KEY, on ? "on" : "off");
    } catch  {}
    window.dispatchEvent(new Event(EVENT));
}
function useRecordMyStats() {
    _s2();
    const required = usePlayerStats();
    const mine = useMyStatsOptIn();
    return required || mine;
}
_s2(useRecordMyStats, "MzdewaP0PRjEdmAaT1Q5PQZh4k4=", false, function() {
    return [
        usePlayerStats,
        useMyStatsOptIn
    ];
});
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/predictBets.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ACE_CHANCE_PER_PAR3",
    ()=>ACE_CHANCE_PER_PAR3,
    "BETS",
    ()=>BETS,
    "BET_CATEGORIES",
    ()=>BET_CATEGORIES,
    "betAllowed",
    ()=>betAllowed,
    "betDef",
    ()=>betDef,
    "holeInOneChance",
    ()=>holeInOneChance,
    "priceTrip",
    ()=>priceTrip
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$predictModel$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/predictModel.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/roundGames.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$predictStats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/predictStats.ts [app-client] (ecmascript)");
;
;
;
const BET_CATEGORIES = [
    "Winners",
    "Scoring",
    "Props",
    "Today"
];
const BETS = [
    {
        id: "teamWinner",
        category: "Winners",
        title: "Team winner",
        blurb: "Which team finishes with the most points.",
        teamOnly: true
    },
    {
        id: "teamSpread",
        category: "Winners",
        title: "Team winner spread",
        blurb: "Winning margin in points, with a slider for alternate spreads.",
        teamOnly: true
    },
    {
        id: "individualWinner",
        category: "Winners",
        title: "Individual winner",
        blurb: "Lowest total score for the trip after handicaps (net).",
        teamOnly: false
    },
    {
        id: "topPointEarner",
        category: "Winners",
        title: "Highest point earner",
        blurb: "Who wins the most match points.",
        teamOnly: true
    },
    {
        id: "bottomPointEarner",
        category: "Winners",
        title: "Lowest point earner",
        blurb: "Who wins the fewest match points.",
        teamOnly: true
    },
    {
        id: "lowTotal",
        category: "Scoring",
        title: "Lowest total to par",
        blurb: "Best gross score to par over the whole trip.",
        teamOnly: false
    },
    {
        id: "lowRound",
        category: "Scoring",
        title: "Lowest round of the trip",
        blurb: "Will anyone shoot under each line in a single round?",
        teamOnly: false
    },
    {
        id: "highTotal",
        category: "Scoring",
        title: "Highest total to par",
        blurb: "Will the worst trip total go over each line?",
        teamOnly: false
    },
    {
        id: "highRound",
        category: "Scoring",
        title: "Highest round to par",
        blurb: "Will anyone's worst round go over each line?",
        teamOnly: false
    },
    {
        id: "tripScore",
        category: "Scoring",
        title: "Player score (trip)",
        blurb: "Each player's total strokes for the whole trip: over or under their line.",
        teamOnly: false
    },
    {
        id: "birdies",
        category: "Props",
        title: "Birdies",
        blurb: "Most or fewest birdies (or better) on the trip.",
        teamOnly: false
    },
    {
        id: "doubles",
        category: "Props",
        title: "Doubles or worse",
        blurb: "Most or fewest double bogeys or worse on the trip.",
        teamOnly: false
    },
    {
        id: "holeInOne",
        category: "Props",
        title: "Hole in one",
        blurb: "Does anyone make an ace on the trip?",
        teamOnly: false
    },
    {
        id: "matchMargin",
        category: "Props",
        title: "Largest match margin",
        blurb: "The biggest win in any match: will it reach each margin?",
        teamOnly: true
    },
    {
        id: "tripStats",
        category: "Props",
        title: "Greens, fairways & putts (trip)",
        blurb: "Each player's greens hit, fairways hit or putts for the whole trip: over or under their line.",
        teamOnly: false
    },
    {
        id: "todayMatches",
        category: "Today",
        title: "Today's matches",
        blurb: "Odds for each of today's matches, updated hole by hole.",
        teamOnly: true
    },
    {
        id: "roundBirdies",
        category: "Today",
        title: "Birdies this round",
        blurb: "Each player's birdies (or better) this round: over or under their line.",
        teamOnly: false
    },
    {
        id: "roundDoubles",
        category: "Today",
        title: "Doubles or worse this round",
        blurb: "Each player's doubles or worse this round: over or under their line.",
        teamOnly: false
    },
    {
        id: "roundScore",
        category: "Today",
        title: "Player score this round",
        blurb: "Each player's strokes this round: over or under their line.",
        teamOnly: false
    },
    {
        id: "roundStats",
        category: "Today",
        title: "Greens, fairways & putts this round",
        blurb: "Each player's greens hit, fairways hit or putts this round: over or under their line.",
        teamOnly: false
    }
];
const betDef = (id)=>BETS.find((b)=>b.id === id);
const betAllowed = (id, teamEvent)=>teamEvent || !betDef(id).teamOnly;
const ACE_CHANCE_PER_PAR3 = 1 / 12500;
function holeInOneChance(setup) {
    let shotsLeft = 0;
    for (const player of setup.players)setup.rounds.forEach((round, r)=>{
        const played = setup.live?.holes?.[player.id]?.[r];
        const finished = setup.live?.roundTotals?.[player.id]?.[r] != null;
        round.course.par.forEach((par, h)=>{
            const strokes = played?.[h];
            if (par !== 3) return;
            if (strokes === 1) shotsLeft = -Infinity;
            else if (strokes == null && !finished) shotsLeft++;
        });
    });
    return shotsLeft === -Infinity ? 1 : 1 - (1 - ACE_CHANCE_PER_PAR3) ** shotsLeft;
}
/** Splits wins evenly between everyone tied for the best value (`better(a, b)` true when a beats b). */ function shareWins(values, pickLow, wins) {
    const best = pickLow ? Math.min(...values) : Math.max(...values);
    const tied = values.flatMap((v, i)=>v === best ? [
            i
        ] : []);
    for (const i of tied)wins[i] += 1 / tied.length;
}
/** Up to `count` evenly spaced whole-number lines where the yes chance is between 5% and 95%. */ function ladderLines(samples, under, count = 6) {
    const sorted = [
        ...samples
    ].sort((a, b)=>a - b);
    const chance = (line)=>(under ? sorted.filter((v)=>v < line) : sorted.filter((v)=>v > line)).length / sorted.length;
    const candidates = [];
    for(let line = sorted[0] - 1; line <= sorted[sorted.length - 1] + 1; line++){
        const c = chance(line);
        if (c >= 0.05 && c <= 0.95) candidates.push(line);
    }
    if (candidates.length <= count) return candidates;
    const step = (candidates.length - 1) / (count - 1);
    return [
        ...new Set(Array.from({
            length: count
        }, (_, i)=>candidates[Math.round(i * step)]))
    ];
}
const toPar = (n)=>n === 0 ? "E" : n > 0 ? `+${n}` : String(n);
/** The half-number line (at least `floor` + 0.5, the count already made) where over / under is closest to 50 / 50. */ function evenLine(samples, floor) {
    let best = floor + 0.5, gap = Infinity;
    for(let line = floor + 0.5; line <= Math.max(...samples) + 0.5; line += 1){
        const over = samples.filter((v)=>v > line).length / samples.length;
        if (Math.abs(over - 0.5) < gap) {
            gap = Math.abs(over - 0.5);
            best = line;
        }
    }
    return best;
}
/** Where a match stands from the holes both sides have played: "Not started", "Thru 9 · Ace 2 UP", "Ace won 3&2". */ function matchStatus(match, setup, round, holeCount, received) {
    const index = (id)=>setup.players.findIndex((p)=>p.id === id);
    const side = (ids)=>ids.map((id)=>({
                card: setup.live?.holes?.[id]?.[round] ?? [],
                strokes: received?.[index(id)] ?? []
            }));
    const left = side(match.left), right = side(match.right);
    const best = (cards, h)=>{
        const scores = cards.flatMap(({ card, strokes })=>card[h] == null ? [] : [
                card[h] - (strokes[h] ?? 0)
            ]);
        return scores.length ? Math.min(...scores) : null;
    };
    let lead = 0, thru = 0;
    for(let h = 0; h < holeCount; h++){
        const l = best(left, h), r = best(right, h);
        if (l === null || r === null) break;
        lead += l < r ? 1 : l > r ? -1 : 0;
        thru = h + 1;
        if (Math.abs(lead) > holeCount - thru) break;
    }
    const name = (ids)=>ids.map((id)=>setup.players.find((p)=>p.id === id)?.name.split(/\s+/)[0] ?? id).join(" & ");
    const leader = lead > 0 ? name(match.left) : name(match.right);
    if (thru === 0) return "Not started";
    const left_ = holeCount - thru;
    if (Math.abs(lead) > left_) return `${leader} won ${Math.abs(lead)}&${left_}`;
    if (thru === holeCount) return lead === 0 ? "Halved" : `${leader} won ${Math.abs(lead)} UP`;
    return `Thru ${thru} · ${lead === 0 ? "All square" : `${leader} ${Math.abs(lead)} UP`}`;
}
function priceTrip(setup, sims = 10000, seed = 1) {
    const { players, rounds } = setup;
    const models = players.map((p)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$predictModel$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["buildPlayerModel"])(p.id, p.name, p.rounds, p.handicapIndex));
    const index = new Map(players.map((p, i)=>[
            p.id,
            i
        ]));
    const coursePars = rounds.map((r)=>r.course.par.reduce((a, b)=>a + b, 0));
    const teamPoints = [], playerPoints = [], maxLead = [];
    const today = Math.min(Math.max(setup.currentRound ?? 0, 0), rounds.length - 1);
    // Net matches: each player's handicap strokes per hole, per round (hardest holes first, by stroke index).
    const received = rounds.map((round)=>{
        const course = {
            par: round.course.par,
            strokeIndex: round.course.strokeIndex,
            rating: round.course.rating,
            slope: round.course.slope
        };
        const range = [
            0,
            round.course.par.length
        ];
        return models.map((m)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["strokesReceived"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["courseHandicap"])(m.handicapIndex ?? 18, course, range), course, range));
    });
    const todayResults = rounds[today]?.matches.map(()=>[
            0,
            0,
            0
        ]) ?? [];
    let simTeam = [
        0,
        0
    ], simPlayer = players.map(()=>0), simLead = 0;
    const live = {
        holes: players.map((p)=>setup.live?.holes?.[p.id] ?? []),
        roundTotals: players.map((p)=>setup.live?.roundTotals?.[p.id] ?? [])
    };
    const sim = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$predictModel$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["simulateTrip"])(models, rounds.map((r)=>r.course), sims, seed, (s, r, holes)=>{
        if (r === 0) {
            simTeam = [
                0,
                0
            ];
            simPlayer = players.map(()=>0);
            simLead = 0;
        }
        for (const match of rounds[r].matches){
            const side = (ids)=>ids.map((id)=>index.get(id)).filter((i)=>i !== undefined);
            const left = side(match.left), right = side(match.right);
            if (!left.length || !right.length) continue;
            const leftTeam = players[left[0]].team ?? 0;
            const segments = match.nassau ? [
                [
                    0,
                    9
                ],
                [
                    9,
                    18
                ],
                [
                    0,
                    18
                ]
            ] : [
                [
                    0,
                    18
                ]
            ];
            for (const [from, to] of segments){
                let lead = 0, closed = null;
                for(let h = from; h < to; h++){
                    const score = (p)=>holes[p][h] - (match.net ? received[r][p][h] : 0);
                    const l = Math.min(...left.map(score)), rr = Math.min(...right.map(score));
                    lead += l < rr ? 1 : l > rr ? -1 : 0;
                    if (closed === null && Math.abs(lead) > to - h - 1) closed = Math.abs(lead);
                }
                if (from === 0 && to === 18) {
                    simLead = Math.max(simLead, closed ?? Math.abs(lead));
                    if (r === today) {
                        const index = rounds[r].matches.indexOf(match);
                        todayResults[index][lead > 0 ? 0 : lead < 0 ? 2 : 1]++;
                    }
                }
                const result = lead > 0 ? 1 : lead < 0 ? 0 : 0.5;
                simTeam[leftTeam] += match.points * result;
                simTeam[1 - leftTeam] += match.points * (1 - result);
                for (const p of left)simPlayer[p] += match.points * result;
                for (const p of right)simPlayer[p] += match.points * (1 - result);
            }
        }
        if (r === rounds.length - 1) {
            teamPoints[s] = simTeam;
            playerPoints[s] = simPlayer;
            maxLead[s] = simLead;
        }
    }, live);
    const n = sim.sims;
    const totals = sim.results.map((s)=>s.map((rs)=>rs.reduce((a, r)=>a + r.total, 0)));
    const toParTotals = totals.map((t)=>t.map((x)=>x - coursePars.reduce((a, b)=>a + b, 0)));
    const outcomes = (wins)=>players.map((p, i)=>({
                id: p.id,
                label: p.name,
                chance: wins[i] / n
            })).sort((a, b)=>b.chance - a.chance);
    const markets = [];
    const hasMatches = rounds.some((r)=>r.matches.length > 0);
    if (setup.teamEvent && hasMatches) {
        let a = 0, b = 0, tie = 0;
        const margins = teamPoints.map((t)=>t[0] - t[1]);
        for (const m of margins){
            if (m > 0) a++;
            else if (m < 0) b++;
            else tie++;
        }
        markets.push({
            bet: "teamWinner",
            kind: "outcomes",
            outcomes: [
                {
                    id: "team0",
                    label: setup.teamNames[0],
                    chance: a / n
                },
                {
                    id: "team1",
                    label: setup.teamNames[1],
                    chance: b / n
                },
                ...tie ? [
                    {
                        id: "tie",
                        label: "Tie",
                        chance: tie / n
                    }
                ] : []
            ]
        });
        // Spreads in half points (no pushes): Team A -1.5 = A wins by 2 or more.
        const maxPts = Math.max(1, ...margins.map(Math.abs));
        const lines = [];
        for(let s = -Math.ceil(maxPts) - 0.5; s <= Math.ceil(maxPts) + 0.5; s += 1)lines.push({
            spread: s,
            chanceA: margins.filter((m)=>m + s > 0).length / n
        });
        const useful = lines.filter((l)=>l.chanceA > 0.02 && l.chanceA < 0.98);
        const shown = useful.length ? useful : lines;
        const defaultSpread = shown.reduce((best, l)=>Math.abs(l.chanceA - 0.5) < Math.abs(best.chanceA - 0.5) ? l : best).spread;
        markets.push({
            bet: "teamSpread",
            kind: "spread",
            teams: setup.teamNames,
            lines: shown,
            defaultSpread
        });
        const top = players.map(()=>0), bottom = players.map(()=>0);
        for (const pts of playerPoints){
            shareWins(pts, false, top);
            shareWins(pts, true, bottom);
        }
        markets.push({
            bet: "topPointEarner",
            kind: "outcomes",
            outcomes: outcomes(top)
        });
        markets.push({
            bet: "bottomPointEarner",
            kind: "outcomes",
            outcomes: outcomes(bottom)
        });
        const big = ladderLines(maxLead, false, 4).filter((l)=>l >= 1);
        markets.push({
            bet: "matchMargin",
            kind: "ladder",
            lines: big.map((l)=>({
                    label: `${l + 1}&${l} or bigger`,
                    line: l,
                    chance: maxLead.filter((m)=>m > l).length / n
                }))
        });
    }
    // Individual winner (net): course handicap strokes off each round.
    const strokes = players.map((p, i)=>rounds.reduce((a, r)=>{
            const hcp = models[i].handicapIndex ?? 18;
            const { rating, slope, par } = r.course;
            const coursePar = par.reduce((x, y)=>x + y, 0);
            return a + Math.round(rating !== null && slope !== null ? hcp * slope / 113 + (rating - coursePar) : hcp) * (par.length / 18);
        }, 0));
    const netWins = players.map(()=>0), grossWins = players.map(()=>0);
    for (const t of totals){
        shareWins(t.map((x, i)=>x - strokes[i]), true, netWins);
        shareWins(t, true, grossWins);
    }
    markets.push({
        bet: "individualWinner",
        kind: "outcomes",
        outcomes: outcomes(netWins)
    });
    markets.push({
        bet: "lowTotal",
        kind: "outcomes",
        outcomes: outcomes(grossWins)
    });
    // Ladders.
    const lowRounds = sim.results.map((s)=>Math.min(...s.flatMap((rs)=>rs.map((r)=>r.total))));
    markets.push({
        bet: "lowRound",
        kind: "ladder",
        lines: ladderLines(lowRounds, true).map((l)=>({
                label: `Under ${l}`,
                line: l,
                chance: lowRounds.filter((v)=>v < l).length / n
            }))
    });
    const highTotals = toParTotals.map((t)=>Math.max(...t));
    markets.push({
        bet: "highTotal",
        kind: "ladder",
        lines: ladderLines(highTotals, false).map((l)=>({
                label: `Over ${toPar(l)}`,
                line: l,
                chance: highTotals.filter((v)=>v > l).length / n
            }))
    });
    const highRounds = sim.results.map((s)=>Math.max(...s.flatMap((rs)=>rs.map((r, ri)=>r.total - coursePars[ri]))));
    markets.push({
        bet: "highRound",
        kind: "ladder",
        lines: ladderLines(highRounds, false).map((l)=>({
                label: `Over ${toPar(l)}`,
                line: l,
                chance: highRounds.filter((v)=>v > l).length / n
            }))
    });
    // Most / least (switch on the card).
    for (const [bet, key] of [
        [
            "birdies",
            "birdies"
        ],
        [
            "doubles",
            "doubles"
        ]
    ]){
        const most = players.map(()=>0), least = players.map(()=>0);
        for (const s of sim.results){
            const counts = s.map((rs)=>rs.reduce((a, r)=>a + r[key], 0));
            shareWins(counts, false, most);
            shareWins(counts, true, least);
        }
        markets.push({
            bet,
            kind: "twoSided",
            most: outcomes(most),
            least: outcomes(least)
        });
    }
    markets.push({
        bet: "holeInOne",
        kind: "yesNo",
        chance: holeInOneChance(setup)
    });
    // Player over / unders for today's round (one round, even on a 36-hole day): birdies and doubles or worse.
    for (const [bet, key] of [
        [
            "roundBirdies",
            "birdies"
        ],
        [
            "roundDoubles",
            "doubles"
        ]
    ]){
        markets.push({
            bet,
            kind: "playerLines",
            round: today,
            rows: players.map((p, i)=>{
                const samples = sim.results.map((s)=>s[i][today][key]);
                const played = (setup.live?.holes?.[p.id]?.[today] ?? []).reduce((a, strokes, h)=>{
                    const par = rounds[today].course.par[h];
                    return strokes == null ? a : a + (key === "birdies" ? Number(strokes < par) : Number(strokes >= par + 2));
                }, 0);
                const line = evenLine(samples, played);
                return {
                    id: p.id,
                    name: p.name,
                    line,
                    over: samples.filter((v)=>v > line).length / n,
                    count: played
                };
            })
        });
    }
    // Player score over / unders (gross strokes): this round (Today) and the whole trip (Scoring). "So far" = strokes already made.
    const strokesSoFar = (id, r)=>setup.live?.roundTotals?.[id]?.[r] ?? (setup.live?.holes?.[id]?.[r] ?? []).reduce((a, x)=>a + (x ?? 0), 0);
    for (const scope of [
        today,
        null
    ]){
        markets.push({
            bet: scope === null ? "tripScore" : "roundScore",
            kind: "playerLines",
            round: scope,
            rows: players.map((p, i)=>{
                const samples = scope === null ? totals.map((t)=>t[i]) : sim.results.map((s)=>s[i][scope].total);
                const made = scope === null ? rounds.reduce((a, _, r)=>a + strokesSoFar(p.id, r), 0) : strokesSoFar(p.id, scope);
                const line = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$predictStats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["evenLine"])(samples, made);
                return {
                    id: p.id,
                    name: p.name,
                    line,
                    over: samples.filter((v)=>v > line).length / n,
                    count: made
                };
            })
        });
    }
    // Greens, fairways and putts: this round (Today) and the whole trip (Props).
    markets.push({
        bet: "roundStats",
        kind: "statLines",
        round: today,
        stats: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$predictStats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["statLines"])(setup, today)
    });
    markets.push({
        bet: "tripStats",
        kind: "statLines",
        round: null,
        stats: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$predictStats$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["statLines"])(setup, "trip")
    });
    // Today's matches: odds per match from the same run (real holes locked in), with the live standing.
    if (setup.teamEvent && rounds[today]?.matches.length) {
        const name = (id)=>players.find((p)=>p.id === id)?.name ?? id;
        markets.push({
            bet: "todayMatches",
            kind: "matches",
            round: today,
            matches: rounds[today].matches.map((match, i)=>({
                    left: match.left.map(name).join(" & "),
                    right: match.right.map(name).join(" & "),
                    status: matchStatus(match, setup, today, rounds[today].course.par.length, match.net ? received[today] : null),
                    chances: todayResults[i].map((c)=>c / n)
                }))
        });
    }
    return markets.filter((m)=>betAllowed(m.bet, setup.teamEvent));
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/predictFromPreview.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "tripSetupFromPreview",
    ()=>tripSetupFromPreview
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/golfTripPreviewFixture.ts [app-client] (ecmascript)");
;
function tripSetupFromPreview(match, structure, history = {}) {
    const players = new Map();
    const add = (name, hcp, team)=>{
        const existing = players.get(name);
        if (existing) {
            if (existing.team === null) existing.team = team;
            return;
        }
        // The trip data fills in 0 when a golfer's handicap isn't known: treat that as unknown (history or a typical profile decides).
        players.set(name, {
            id: name,
            name,
            team,
            rounds: history[name] ?? [],
            handicapIndex: Number.isFinite(hcp) && hcp !== 0 ? hcp : null
        });
    };
    const byRound = new Map();
    for (const pairing of match.matches){
        const left = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeCompetitor"])(pairing.left);
        const right = pairing.right ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeCompetitor"])(pairing.right) : null;
        left.golfers.forEach((g)=>add(g.name, g.hcp, 0));
        right?.golfers.forEach((g)=>add(g.name, g.hcp, 1));
        if (!right || !structure.team) continue;
        const round = pairing.round ?? match.round;
        // Net when the round plays with handicaps (Net, or Both — the match box defaults to net then).
        const net = match.scoring ? match.scoring !== "Gross" : match.handicap;
        byRound.set(round, [
            ...byRound.get(round) ?? [],
            {
                left: left.golfers.map((g)=>g.name),
                right: right.golfers.map((g)=>g.name),
                points: 1,
                nassau: false,
                net
            }
        ]);
    }
    for (const entry of match.leaderboard)add(entry.golfer.name, entry.golfer.hcp, null);
    // A round without its own matchups reuses the current round's (the preview only knows one round's pairings).
    const current = byRound.get(match.round) ?? [];
    const rounds = Array.from({
        length: Math.max(1, match.roundCount)
    }, (_, i)=>({
            course: {
                par: match.par.length === 18 ? match.par : [
                    4,
                    5,
                    3,
                    4,
                    4,
                    4,
                    3,
                    5,
                    4,
                    4,
                    4,
                    3,
                    5,
                    4,
                    4,
                    3,
                    4,
                    5
                ],
                rating: null,
                slope: null
            },
            matches: structure.team ? byRound.get(i + 1) ?? current : []
        }));
    return {
        players: [
            ...players.values()
        ],
        rounds,
        teamNames: [
            match.sides[0]?.name ?? "Team 1",
            match.sides[1]?.name ?? "Team 2"
        ],
        teamEvent: structure.team,
        live: liveScores(match, rounds.length),
        currentRound: Math.min(Math.max(match.round, 1), rounds.length) - 1
    };
}
/** "+5" / "E" / "-3" → 5 / 0 / -3; anything else (e.g. "—") → null. */ const toParNumber = (text)=>!text ? null : text.trim() === "E" ? 0 : /^[+-]?\d+$/.test(text.trim()) ? Number(text.trim()) : null;
function liveScores(match, roundCount) {
    const holes = {}, roundTotals = {};
    const current = Math.min(Math.max(match.round, 1), roundCount) - 1;
    const coursePar = match.par.reduce((a, b)=>a + b, 0);
    for (const entry of match.leaderboard){
        const name = entry.golfer.name;
        if (entry.holes.some((h)=>h !== null)) holes[name] = Array.from({
            length: current + 1
        }, (_, r)=>r === current ? entry.holes.slice(0, 18) : []);
        const total = toParNumber(entry.total), today = toParNumber(entry.today) ?? 0;
        if (current > 0 && total !== null) {
            const earlier = total - today, base = Math.floor(earlier / current), extra = earlier - base * current;
            roundTotals[name] = Array.from({
                length: current
            }, (_, r)=>coursePar + base + (r < extra ? 1 : 0));
        }
    }
    return {
        holes,
        roundTotals
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/predictModel.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "OUTCOMES",
    ()=>OUTCOMES,
    "buildPlayerModel",
    ()=>buildPlayerModel,
    "chanceOfLowest",
    ()=>chanceOfLowest,
    "chanceOfMostBirdies",
    ()=>chanceOfMostBirdies,
    "chanceToBreak",
    ()=>chanceToBreak,
    "forCourse",
    ()=>forCourse,
    "handicapProfile",
    ()=>handicapProfile,
    "headToHead",
    ()=>headToHead,
    "scoreRange",
    ()=>scoreRange,
    "seeded",
    ()=>seeded,
    "simulateTrip",
    ()=>simulateTrip,
    "tiltTo",
    ()=>tiltTo,
    "totalBirdiesLine",
    ()=>totalBirdiesLine
]);
const OUTCOMES = [
    -2,
    -1,
    0,
    1,
    2,
    3
];
const clamp = (n, lo, hi)=>Math.min(hi, Math.max(lo, n));
const normalise = (d)=>{
    const s = d.reduce((a, b)=>a + b, 0);
    return d.map((x)=>x / s);
};
const mean = (d)=>d.reduce((a, p, i)=>a + p * OUTCOMES[i], 0);
const variance = (d)=>{
    const m = mean(d);
    return d.reduce((a, p, i)=>a + p * (OUTCOMES[i] - m) ** 2, 0);
};
function handicapProfile(index, par) {
    const t = clamp(index, -4, 36) / 20;
    const scratch = [
        0.012,
        0.19,
        0.6,
        0.17,
        0.025,
        0.003
    ];
    const twenty = [
        0.001,
        0.03,
        0.25,
        0.4,
        0.22,
        0.099
    ];
    const blend = scratch.map((s, i)=>Math.max(0.0005, s + (twenty[i] - s) * t));
    const tilt = par === 3 ? 0.12 : par === 5 ? -0.12 : 0; // par 3s a touch harder, par 5s easier
    return tiltTo(normalise(blend), mean(normalise(blend)) + tilt);
}
function tiltTo(d, target) {
    let lo = -6, hi = 6;
    for(let i = 0; i < 60; i++){
        const k = (lo + hi) / 2;
        const m = mean(normalise(d.map((p, j)=>p * Math.exp(k * OUTCOMES[j]))));
        if (m > target) hi = k;
        else lo = k;
    }
    const k = (lo + hi) / 2;
    return normalise(d.map((p, j)=>p * Math.exp(k * OUTCOMES[j])));
}
/** How many holes of a player's own data count as much as the handicap profile (more data = more their own). */ const PRIOR_HOLES = 54;
function buildPlayerModel(id, name, rounds, handicapIndex) {
    const holes = rounds.flatMap((r)=>r.holes.filter((h)=>Number.isInteger(h.par) && Number.isInteger(h.strokes) && h.par >= 3 && h.par <= 5));
    // No index given: estimate one from their average over par (≈ 1 stroke per hole over = index ~18).
    const avgOver = holes.length ? holes.reduce((a, h)=>a + (h.strokes - h.par), 0) / holes.length : null;
    const index = handicapIndex ?? (avgOver !== null ? clamp(avgOver * 18 - 4, -4, 36) : 18);
    const byPar = {};
    for (const par of [
        3,
        4,
        5
    ]){
        const counts = OUTCOMES.map(()=>0);
        for (const h of holes)if (h.par === par) counts[OUTCOMES.indexOf(clamp(h.strokes - h.par, -2, 3))]++;
        const n = counts.reduce((a, b)=>a + b, 0);
        const prior = handicapProfile(index, par);
        // Weight the prior as PRIOR_HOLES / 3 holes of this par type.
        const w = PRIOR_HOLES / 3;
        byPar[par] = normalise(counts.map((c, i)=>c + prior[i] * w).map((x)=>x / (n + w)));
    }
    // Good / bad days: observed spread of 18-hole totals vs. what independent holes would give.
    const totals = rounds.filter((r)=>r.holesPlayed === 18 && r.holes.length === 18).map((r)=>r.total);
    let daySd = 1.5;
    if (totals.length >= 4) {
        const m = totals.reduce((a, b)=>a + b, 0) / totals.length;
        const observed = totals.reduce((a, t)=>a + (t - m) ** 2, 0) / (totals.length - 1);
        const independent = 4 * variance(byPar[3]) + 10 * variance(byPar[4]) + 4 * variance(byPar[5]);
        daySd = clamp(Math.sqrt(Math.max(0, observed - independent)), 0.5, 4);
    }
    return {
        id,
        name,
        byPar,
        daySd,
        holes: holes.length,
        handicapIndex: index
    };
}
function forCourse(model, course) {
    if (course.rating === null || course.slope === null || model.handicapIndex === null) return model;
    const coursePar = course.par.reduce((a, b)=>a + b, 0);
    const extra = (model.handicapIndex * (course.slope / 113 - 1) + (course.rating - coursePar)) / course.par.length;
    const byPar = {
        ...model.byPar
    };
    for (const par of [
        3,
        4,
        5
    ])byPar[par] = tiltTo(model.byPar[par], mean(model.byPar[par]) + extra);
    return {
        ...model,
        byPar
    };
}
function seeded(seed) {
    let a = seed >>> 0;
    return ()=>{
        a = a + 0x6d2b79f5 >>> 0;
        let t = a;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}
function normal(rand) {
    let u = 0;
    while(u === 0)u = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}
function simulateTrip(models, courses, sims = 10000, seed = 1, onRound, live = {}) {
    const rand = seeded(seed);
    const tuned = courses.map((c)=>models.map((m)=>forCourse(m, c)));
    const cumulative = tuned.map((round)=>round.map((m)=>({
                3: cum(m.byPar[3]),
                4: cum(m.byPar[4]),
                5: cum(m.byPar[5])
            })));
    const results = [];
    for(let s = 0; s < sims; s++){
        const perPlayer = models.map(()=>[]);
        courses.forEach((course, r)=>{
            const holeScores = onRound ? models.map(()=>[]) : [];
            models.forEach((m, p)=>{
                let total = 0, birdies = 0, doubles = 0, left = 0;
                const known = live.holes?.[p]?.[r];
                course.par.forEach((par, h)=>{
                    const real = known?.[h];
                    let strokes;
                    if (real !== null && real !== undefined) strokes = real;
                    else {
                        const c = cumulative[r][p][clamp(par, 3, 5)];
                        const u = rand();
                        let k = 0;
                        while(k < c.length - 1 && u > c[k])k++;
                        strokes = par + OUTCOMES[k];
                        left++;
                    }
                    total += strokes;
                    if (strokes < par) birdies++;
                    if (strokes >= par + 2) doubles++;
                    if (onRound) holeScores[p].push(strokes);
                });
                // A finished round known only by its total: the real total wins (birdies / doubles stay estimated).
                const finished = live.roundTotals?.[p]?.[r];
                if (finished !== null && finished !== undefined) total = finished;
                else if (left > 0) total += Math.round(normal(rand) * m.daySd * Math.sqrt(left / course.par.length));
                perPlayer[p].push({
                    total,
                    birdies,
                    doubles
                });
            });
            onRound?.(s, r, holeScores);
        });
        results.push(perPlayer);
    }
    return {
        players: models,
        rounds: courses.length,
        sims,
        results
    };
}
function cum(d) {
    let a = 0;
    return d.map((p)=>a += p);
}
function chanceOfLowest(sim, round) {
    const wins = sim.players.map(()=>0);
    for (const s of sim.results){
        const scores = s.map((rounds)=>round === "trip" ? rounds.reduce((a, r)=>a + r.total, 0) : rounds[round].total);
        const low = Math.min(...scores);
        const tied = scores.flatMap((x, i)=>x === low ? [
                i
            ] : []);
        for (const i of tied)wins[i] += 1 / tied.length;
    }
    return wins.map((w)=>w / sim.sims);
}
function chanceOfMostBirdies(sim, round) {
    const wins = sim.players.map(()=>0);
    for (const s of sim.results){
        const counts = s.map((rounds)=>round === "trip" ? rounds.reduce((a, r)=>a + r.birdies, 0) : rounds[round].birdies);
        const top = Math.max(...counts);
        const tied = counts.flatMap((x, i)=>x === top ? [
                i
            ] : []);
        for (const i of tied)wins[i] += 1 / tied.length;
    }
    return wins.map((w)=>w / sim.sims);
}
function chanceToBreak(sim, player, round, score) {
    let hits = 0;
    for (const s of sim.results){
        const ok = player === "anyone" ? s.some((rounds)=>rounds[round].total < score) : s[player][round].total < score;
        if (ok) hits++;
    }
    return hits / sim.sims;
}
function headToHead(sim, a, b, round) {
    let wa = 0, wb = 0, tie = 0;
    for (const s of sim.results){
        const sa = round === "trip" ? s[a].reduce((x, r)=>x + r.total, 0) : s[a][round].total;
        const sb = round === "trip" ? s[b].reduce((x, r)=>x + r.total, 0) : s[b][round].total;
        if (sa < sb) wa++;
        else if (sb < sa) wb++;
        else tie++;
    }
    return [
        wa / sim.sims,
        wb / sim.sims,
        tie / sim.sims
    ];
}
function totalBirdiesLine(sim, round) {
    const totals = sim.results.map((s)=>s.reduce((a, rounds)=>a + (round === "trip" ? rounds.reduce((x, r)=>x + r.birdies, 0) : rounds[round].birdies), 0)).sort((x, y)=>x - y);
    // Try each half-number line around the middle and keep the one closest to an even split.
    const mid = totals[Math.floor(totals.length / 2)];
    let best = {
        line: mid + 0.5,
        over: 0
    }, gap = Infinity;
    for(let line = Math.max(0.5, mid - 2.5); line <= mid + 2.5; line += 1){
        const over = totals.filter((t)=>t > line).length / totals.length;
        if (Math.abs(over - 0.5) < gap) {
            gap = Math.abs(over - 0.5);
            best = {
                line,
                over
            };
        }
    }
    return best;
}
function scoreRange(sim, player, round) {
    const totals = sim.results.map((s)=>s[player][round].total).sort((x, y)=>x - y);
    const at = (q)=>totals[Math.min(totals.length - 1, Math.floor(q * totals.length))];
    return {
        expected: Math.round(totals.reduce((a, b)=>a + b, 0) / totals.length * 10) / 10,
        low: at(0.1),
        high: at(0.9)
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/predictSetting.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "savePredictSettings",
    ()=>savePredictSettings,
    "usePredictSettings",
    ()=>usePredictSettings
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$SavedTripSetupProvider$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/platform/SavedTripSetupProvider.tsx [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
"use client";
;
;
const KEY = "golfTripPredict";
const EVENT = "golf-trip-predict";
const DEFAULT = '{"on":true,"off":[]}';
function snapshot() {
    try {
        return window.localStorage.getItem(KEY) ?? DEFAULT;
    } catch  {
        return DEFAULT;
    }
}
function parse(text) {
    try {
        const value = JSON.parse(text);
        return {
            on: value.on !== false,
            off: Array.isArray(value.off) ? value.off : []
        };
    } catch  {
        return {
            on: true,
            off: []
        };
    }
}
function subscribe(onChange) {
    window.addEventListener("storage", onChange);
    window.addEventListener(EVENT, onChange);
    return ()=>{
        window.removeEventListener("storage", onChange);
        window.removeEventListener(EVENT, onChange);
    };
}
function usePredictSettings() {
    _s();
    const saved = (0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$SavedTripSetupProvider$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSavedTripSetup"])();
    const device = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"])(subscribe, snapshot, {
        "usePredictSettings.useSyncExternalStore[device]": ()=>DEFAULT
    }["usePredictSettings.useSyncExternalStore[device]"]);
    return parse(saved ? JSON.stringify(saved.values.predictSettings ?? {
        on: true,
        off: []
    }) : device);
}
_s(usePredictSettings, "yP21PpZ+XyQk8m/k++UHl6CErPw=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$SavedTripSetupProvider$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSavedTripSetup"],
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"]
    ];
});
function savePredictSettings(next) {
    try {
        window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch  {}
    window.dispatchEvent(new Event(EVENT));
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/predictStats.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "STAT_LABELS",
    ()=>STAT_LABELS,
    "evenLine",
    ()=>evenLine,
    "playerRates",
    ()=>playerRates,
    "statLines",
    ()=>statLines,
    "typicalRates",
    ()=>typicalRates
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$predictModel$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/predictModel.ts [app-client] (ecmascript)");
;
const STAT_LABELS = {
    gir: "Greens",
    fairways: "Fairways",
    putts: "Putts"
};
const PRIOR_HOLES = 54;
const clamp = (n, lo, hi)=>Math.min(hi, Math.max(lo, n));
function typicalRates(index) {
    const h = clamp(index, -4, 36);
    const avgPutts = 1.64 + 0.0125 * h;
    const three = clamp(0.03 + 0.004 * h, 0.01, 0.25), one = clamp(0.36 - 0.6 * (avgPutts - 1.64), 0.15, 0.45);
    return {
        gir: clamp(0.67 - 0.023 * h, 0.04, 0.8),
        fairway: clamp(0.62 - 0.008 * h, 0.25, 0.75),
        putts: [
            one,
            1 - one - three - 0.005,
            three,
            0.005
        ]
    };
}
function playerRates(rounds, index) {
    const prior = typicalRates(index ?? 18);
    let girHits = 0, girHoles = 0, fwHits = 0, fwHoles = 0;
    const putts = [
        0,
        0,
        0,
        0
    ];
    for (const r of rounds){
        const legacy = r.source === "legacy";
        const greensTracked = !legacy || r.holes.some((h)=>h.green);
        const fairwaysTracked = !legacy || r.holes.some((h)=>h.fairway);
        for (const h of r.holes){
            const green = h.green ?? (legacy && greensTracked ? "miss" : null);
            if (green) {
                girHoles++;
                if (green === "center") girHits++;
            }
            const fairway = h.par === 3 ? null : h.fairway ?? (legacy && fairwaysTracked ? "miss" : null);
            if (fairway) {
                fwHoles++;
                if (fairway === "center") fwHits++;
            }
            if (h.putts != null) putts[Math.min(3, Math.max(0, h.putts - 1))]++;
        }
    }
    const blend = (hits, n, p)=>(hits + p * PRIOR_HOLES) / (n + PRIOR_HOLES);
    const puttHoles = putts.reduce((a, b)=>a + b, 0);
    return {
        gir: blend(girHits, girHoles, prior.gir),
        fairway: blend(fwHits, fwHoles, prior.fairway),
        putts: putts.map((c, i)=>(c + prior.putts[i] * PRIOR_HOLES) / (puttHoles + PRIOR_HOLES))
    };
}
function statLines(setup, scope, sims = 4000, seed = 3) {
    const rand = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$predictModel$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["seeded"])(seed);
    const rounds = scope === "trip" ? setup.rounds.map((_, i)=>i) : [
        scope
    ];
    const out = {
        gir: [],
        fairways: [],
        putts: []
    };
    for (const player of setup.players){
        const rates = playerRates(player.rounds, player.handicapIndex);
        // Holes already played count as real (greens / fairways only when the live card says; putts when entered).
        const known = {
            gir: 0,
            fairways: 0,
            putts: 0
        };
        const left = []; // pars of holes still to play
        for (const r of rounds)setup.rounds[r].course.par.forEach((par, h)=>{
            const strokes = setup.live?.holes?.[player.id]?.[r]?.[h];
            if (strokes == null) left.push(par);
            else {
                known.gir += strokes <= par ? 1 : 0;
                known.fairways += par !== 3 && strokes <= par ? 1 : 0;
                known.putts += strokes <= par - 1 ? 1 : 2;
            }
        });
        const samples = {
            gir: [],
            fairways: [],
            putts: []
        };
        for(let s = 0; s < sims; s++){
            let gir = known.gir, fairways = known.fairways, putts = known.putts;
            for (const par of left){
                if (rand() < rates.gir) gir++;
                if (par !== 3 && rand() < rates.fairway) fairways++;
                const u = rand();
                let k = 0, acc = rates.putts[0];
                while(k < 3 && u > acc){
                    k++;
                    acc += rates.putts[k];
                }
                putts += k + 1;
            }
            samples.gir.push(gir);
            samples.fairways.push(fairways);
            samples.putts.push(putts);
        }
        for (const key of [
            "gir",
            "fairways",
            "putts"
        ]){
            const line = evenLine(samples[key], known[key]);
            out[key].push({
                id: player.id,
                name: player.name,
                line,
                over: samples[key].filter((v)=>v > line).length / sims,
                count: known[key]
            });
        }
    }
    return out;
}
function evenLine(samples, floor) {
    const sorted = [
        ...samples
    ].sort((a, b)=>a - b);
    const mid = sorted[Math.floor(sorted.length / 2)];
    let best = Math.max(floor + 0.5, mid + 0.5), gap = Infinity;
    for(let line = Math.max(floor + 0.5, mid - 3.5); line <= mid + 3.5; line += 1){
        const over = samples.filter((v)=>v > line).length / samples.length;
        if (Math.abs(over - 0.5) < gap) {
            gap = Math.abs(over - 0.5);
            best = line;
        }
    }
    return best;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/roundCompetition.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * One competition round's settings (Competition → Format → a round) and the points math built on them.
 * Preview only: nothing here is stored or scored yet.
 */ /** Formats from the competition chart: how many players each side of a match has, a one-line summary and the basic rules. */ __turbopack_context__.s([
    "MATCH_TYPES",
    ()=>MATCH_TYPES,
    "ROUND_FORMATS",
    ()=>ROUND_FORMATS,
    "SCORING_OPTIONS",
    ()=>SCORING_OPTIONS,
    "defaultRoundComp",
    ()=>defaultRoundComp,
    "matchesPerTeeTime",
    ()=>matchesPerTeeTime,
    "playersLeftOver",
    ()=>playersLeftOver,
    "playersPerSide",
    ()=>playersPerSide,
    "pointsPerMatchTotal",
    ()=>pointsPerMatchTotal,
    "roundMatches",
    ()=>roundMatches,
    "roundPointsAvailable",
    ()=>roundPointsAvailable,
    "teeTimesNeeded",
    ()=>teeTimesNeeded
]);
const ROUND_FORMATS = [
    {
        name: "Singles",
        perSide: 1,
        summary: "1 v 1, everyone plays their own ball.",
        rules: [
            "Two players go head to head.",
            "Each plays their own ball the whole hole.",
            "Lower score wins the hole; the same score halves (ties) it.",
            "Whoever wins more holes wins the match."
        ]
    },
    {
        name: "Fourball",
        perSide: 2,
        summary: "2 v 2 best ball.",
        rules: [
            "Two players per side, each playing their own ball.",
            "On every hole, only the better score of each pair counts.",
            "Lower team score wins the hole; the same score halves it.",
            "Also called Best Ball."
        ]
    },
    {
        name: "Alternate Shot",
        perSide: 2,
        summary: "2 v 2, one ball per side, partners take turns.",
        rules: [
            "Each side plays one ball and the partners alternate shots until it's holed.",
            "One partner tees off on the odd holes, the other on the even holes.",
            "Lower team score wins the hole.",
            "Also called Foursomes."
        ]
    },
    {
        name: "Chapman",
        perSide: 2,
        summary: "2 v 2, both drive, swap, pick one, then alternate.",
        rules: [
            "Both partners tee off.",
            "They swap balls and each hits the partner's ball for the second shot.",
            "The side picks the better ball, and the partners alternate shots with it until it's holed.",
            "Lower team score wins the hole. Also called Pinehurst."
        ]
    },
    {
        name: "Scramble",
        perSide: 2,
        summary: "Team picks the best shot every time.",
        rules: [
            "Every player on the side hits.",
            "The side picks the best shot, and everyone plays their next shot from that spot.",
            "Repeat until the ball is holed; the side records one score.",
            "Lower team score wins the hole."
        ]
    },
    {
        name: "Shamble",
        perSide: 2,
        summary: "Best drive, then everyone plays their own ball.",
        rules: [
            "Every player on the side tees off and the side picks the best drive.",
            "From there, each player plays their own ball into the hole.",
            "The side's best score on the hole counts.",
            "Lower team score wins the hole."
        ]
    },
    {
        name: "Stroke Play",
        perSide: 1,
        summary: "Count every shot; lowest total wins.",
        rules: [
            "Every player plays their own ball and counts every stroke.",
            "Add up the strokes for the whole round.",
            "Lowest total wins.",
            "With handicap, strokes are taken off to give a net score."
        ]
    },
    {
        name: "Stableford",
        perSide: 1,
        summary: "Points for each hole's score; most points wins.",
        rules: [
            "Each hole earns points from the score compared with par.",
            "Double bogey or worse 0 · Bogey 1 · Par 2 · Birdie 3 · Eagle 4 · Albatross 5.",
            "Add the points for the round.",
            "Most points wins."
        ]
    }
];
const MATCH_TYPES = [
    "Match Play",
    "Stroke Play"
];
const SCORING_OPTIONS = [
    "Gross",
    "Net",
    "Both"
];
function defaultRoundComp(players) {
    return {
        players,
        pointsPerMatch: 1,
        matchType: "Match Play",
        nassau: false,
        scoring: "Gross",
        format: "Singles"
    };
}
function playersPerSide(format) {
    return ROUND_FORMATS.find((item)=>item.name === format)?.perSide ?? 1;
}
function roundMatches(settings) {
    if (settings.matchType !== "Match Play") return 0;
    return Math.floor(Math.max(0, settings.players) / (playersPerSide(settings.format) * 2));
}
function playersLeftOver(settings) {
    if (settings.matchType !== "Match Play") return 0;
    return Math.max(0, settings.players) - roundMatches(settings) * playersPerSide(settings.format) * 2;
}
function pointsPerMatchTotal(settings) {
    return settings.pointsPerMatch * (settings.nassau ? 3 : 1);
}
function roundPointsAvailable(settings) {
    return roundMatches(settings) * pointsPerMatchTotal(settings);
}
function matchesPerTeeTime(format) {
    return Math.max(1, Math.floor(4 / (playersPerSide(format) * 2)));
}
function teeTimesNeeded(settings) {
    return Math.ceil(roundMatches(settings) / matchesPerTeeTime(settings.format));
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/roundGames.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Play a round → games. Plain scoring rules for every game a group can play, so they're easy to test.
 * Players are indexes into the group (0 = the scorekeeper). Holes are 0-based; only holes in `range` are played.
 * A hole counts once every player has a score on it (`null` = not played yet).
 *
 * Points games use one model: when a side wins a hole, each winner takes 1 point from each loser (so points add up to
 * zero across the group). "Birdies double points" doubles a hole's points when the winning score is birdie or better.
 */ __turbopack_context__.s([
    "GAMES",
    ()=>GAMES,
    "courseHandicap",
    ()=>courseHandicap,
    "gameDef",
    ()=>gameDef,
    "gamesFor",
    ()=>gamesFor,
    "scoreGame",
    ()=>scoreGame,
    "sixesTeams",
    ()=>sixesTeams,
    "strokesReceived",
    ()=>strokesReceived,
    "wolfFor",
    ()=>wolfFor
]);
const GAMES = [
    {
        id: "stroke",
        name: "Stroke Play",
        blurb: "Lowest total wins.",
        players: [
            2,
            3,
            4,
            5
        ],
        teams: false,
        teamFormat: false,
        points: false
    },
    {
        id: "stableford",
        name: "Stableford",
        blurb: "Points for each hole: par 2, birdie 3, eagle 4. Most points wins.",
        players: [
            2,
            3,
            4,
            5
        ],
        teams: false,
        teamFormat: false,
        points: true
    },
    {
        id: "match",
        name: "Match Play",
        blurb: "Win holes, not strokes. 1 v 1, or 2 v 2 best ball.",
        players: [
            2,
            4
        ],
        teams: true,
        teamFormat: false,
        points: false
    },
    {
        id: "nassau",
        name: "Nassau",
        blurb: "Three matches: front 9, back 9 and overall.",
        players: [
            2,
            4
        ],
        teams: true,
        teamFormat: false,
        points: false
    },
    {
        id: "bestball",
        name: "Best Ball",
        blurb: "2 v 2. Each team's best score on each hole counts.",
        players: [
            4
        ],
        teams: true,
        teamFormat: false,
        points: false
    },
    {
        id: "skins",
        name: "Skins",
        blurb: "Outright low score wins the hole's skin. Ties carry over.",
        players: [
            2,
            3,
            4,
            5
        ],
        teams: false,
        teamFormat: false,
        points: true
    },
    {
        id: "wolf",
        name: "Wolf",
        blurb: "The Wolf rotates. Each hole they pick a partner or go Lone Wolf for double.",
        players: [
            4,
            5
        ],
        teams: false,
        teamFormat: false,
        points: true,
        holeInput: "wolf"
    },
    {
        id: "vegas",
        name: "Vegas",
        blurb: "2 v 2. Team scores make a 2-digit number (4 and 5 = 45). Low number wins the difference. A birdie flips the other team's number (45 becomes 54).",
        players: [
            4
        ],
        teams: true,
        teamFormat: false,
        points: true
    },
    {
        id: "daytona",
        name: "Daytona",
        blurb: "Left pair v right pair, best ball. The middle player can't lose, and wins from everyone with the outright low.",
        players: [
            5
        ],
        teams: false,
        teamFormat: false,
        points: true,
        holeInput: "daytona"
    },
    {
        id: "bbb",
        name: "Bingo Bango Bongo",
        blurb: "A point each for first on the green, closest once all are on, and first in.",
        players: [
            2,
            3,
            4,
            5
        ],
        teams: false,
        teamFormat: false,
        points: true,
        holeInput: "bbb"
    },
    {
        id: "nines",
        name: "Nines (5-3-1)",
        blurb: "9 points a hole: 5 for low, 3 for middle, 1 for high.",
        players: [
            3
        ],
        teams: false,
        teamFormat: false,
        points: true
    },
    {
        id: "sixes",
        name: "Sixes",
        blurb: "2 v 2 best ball. Partners change every 6 holes.",
        players: [
            4
        ],
        teams: false,
        teamFormat: false,
        points: true
    },
    {
        id: "snake",
        name: "Snake",
        blurb: "Whoever 3-putted last holds the snake at the end and pays everyone.",
        players: [
            2,
            3,
            4,
            5
        ],
        teams: false,
        teamFormat: false,
        points: false,
        holeInput: "snake"
    },
    {
        id: "scramble",
        name: "Scramble",
        blurb: "Team picks the best shot every time. Enter the team score for any one player.",
        players: [
            2,
            3,
            4,
            5
        ],
        teams: true,
        teamFormat: true,
        points: false
    },
    {
        id: "shamble",
        name: "Shamble",
        blurb: "Best drive, then everyone plays their own ball. Team's best score counts.",
        players: [
            2,
            3,
            4,
            5
        ],
        teams: true,
        teamFormat: true,
        points: false
    },
    {
        id: "alternate",
        name: "Alternate Shot",
        blurb: "Partners take turns hitting one ball. Enter the team score for either player.",
        players: [
            2,
            4
        ],
        teams: true,
        teamFormat: true,
        points: false
    },
    {
        id: "chapman",
        name: "Chapman",
        blurb: "Both drive, swap balls, pick one, then alternate. Enter the team score for either player.",
        players: [
            2,
            4
        ],
        teams: true,
        teamFormat: true,
        points: false
    }
];
const gameDef = (id)=>GAMES.find((game)=>game.id === id);
const gamesFor = (players)=>GAMES.filter((game)=>game.players.includes(players));
const wolfFor = (hole, range, players)=>(hole - range[0]) % players;
function sixesTeams(hole, range) {
    const third = Math.min(2, Math.floor((hole - range[0]) / ((range[1] - range[0]) / 3)));
    return [
        [
            [
                0,
                1
            ],
            [
                2,
                3
            ]
        ],
        [
            [
                0,
                2
            ],
            [
                1,
                3
            ]
        ],
        [
            [
                0,
                3
            ],
            [
                1,
                2
            ]
        ]
    ][third];
}
function courseHandicap(index, course, range) {
    const par = course.par.reduce((sum, p)=>sum + p, 0);
    const full = course.rating != null && course.slope != null ? index * course.slope / 113 + (course.rating - par) : index;
    return Math.round(range[1] - range[0] === 9 ? full / 2 : full);
}
function strokesReceived(handicap, course, range) {
    const holes = Array.from({
        length: range[1] - range[0]
    }, (_, i)=>range[0] + i);
    const order = [
        ...holes
    ].sort((a, b)=>(course.strokeIndex?.[a] ?? a + 1) - (course.strokeIndex?.[b] ?? b + 1));
    const n = holes.length, abs = Math.abs(handicap), sign = Math.sign(handicap);
    const out = new Array(course.par.length).fill(0);
    order.forEach((hole, rank)=>{
        // Plus handicaps give strokes back on the easiest holes.
        const extra = sign >= 0 ? rank < abs % n : rank >= n - abs % n;
        out[hole] = sign * (Math.floor(abs / n) + (extra ? 1 : 0));
    });
    return out;
}
const lowest = (values)=>Math.min(...values);
const outrightLow = (values)=>{
    const low = lowest(values);
    return values.filter((v)=>v === low).length === 1 ? values.indexOf(low) : -1;
};
const signed = (n)=>n > 0 ? `+${n}` : String(n);
function scoreGame(config, players, course, range, strokes, inputs = []) {
    const def = gameDef(config.id);
    const n = players.length;
    const received = players.map((p)=>config.net && p.handicap != null ? strokesReceived(courseHandicap(p.handicap, course, range), course, range) : new Array(course.par.length).fill(0));
    const holes = Array.from({
        length: range[1] - range[0]
    }, (_, i)=>range[0] + i).filter((h)=>strokes.every((row)=>row[h] != null));
    const score = (p, h)=>strokes[p][h] - received[p][h];
    const teams = config.teams ?? players.map((_, i)=>i < n / 2 ? 0 : 1);
    const side = (t)=>players.map((_, i)=>i).filter((i)=>teams[i] === t);
    const sideName = (members)=>members.map((i)=>players[i].name).join(" & ");
    const best = (members, h)=>lowest(members.map((p)=>score(p, h)));
    const birdie = (value, h)=>config.birdiesDouble && value <= course.par[h] - 1 ? 2 : 1;
    const points = new Array(n).fill(0);
    /** Each winner takes `each` points from each loser. */ const pay = (winners, losers, each)=>{
        for (const w of winners)for (const l of losers){
            points[w] += each;
            points[l] -= each;
        }
    };
    const pointStandings = (title, note)=>({
            title,
            note,
            standings: players.map((p, i)=>({
                    label: p.name,
                    value: signed(points[i]),
                    rank: points[i]
                })).sort((a, b)=>b.rank - a.rank)
        });
    const thru = holes.length ? ` · thru ${holes.at(-1) + 1}` : "";
    switch(config.id){
        case "stroke":
            {
                const totals = players.map((_, p)=>holes.reduce((sum, h)=>sum + score(p, h), 0));
                const par = holes.reduce((sum, h)=>sum + course.par[h], 0);
                return {
                    title: `${def.name}${config.net ? " (net)" : ""}${thru}`,
                    standings: players.map((p, i)=>({
                            label: p.name,
                            value: `${totals[i]} (${totals[i] === par ? "E" : signed(totals[i] - par)})`,
                            rank: -totals[i]
                        })).sort((a, b)=>b.rank - a.rank)
                };
            }
        case "stableford":
            {
                const pts = players.map((_, p)=>holes.reduce((sum, h)=>{
                        const diff = score(p, h) - course.par[h];
                        const base = Math.max(0, 2 - diff);
                        return sum + base * birdie(score(p, h), h);
                    }, 0));
                return {
                    title: `${def.name}${thru}`,
                    standings: players.map((p, i)=>({
                            label: p.name,
                            value: `${pts[i]} pts`,
                            rank: pts[i]
                        })).sort((a, b)=>b.rank - a.rank)
                };
            }
        case "match":
        case "nassau":
            {
                const [a, b] = n === 2 ? [
                    [
                        0
                    ],
                    [
                        1
                    ]
                ] : [
                    side(0),
                    side(1)
                ];
                const match = (from, to)=>{
                    let up = 0, played = 0;
                    for (const h of holes)if (h >= from && h < to) {
                        played++;
                        const x = best(a, h), y = best(b, h);
                        up += x < y ? 1 : x > y ? -1 : 0;
                    }
                    const left = to - from - played;
                    const status = up === 0 ? "All square" : `${up > 0 ? sideName(a) : sideName(b)} ${Math.abs(up)} UP`;
                    return {
                        up,
                        label: played && Math.abs(up) > left ? `${status} (won)` : status,
                        played
                    };
                };
                if (config.id === "match") {
                    const m = match(range[0], range[1]);
                    return {
                        title: `${def.name}${thru}`,
                        standings: [
                            {
                                label: sideName(a),
                                value: m.up > 0 ? `${m.up} UP` : m.up === 0 ? "AS" : "",
                                rank: m.up
                            },
                            {
                                label: sideName(b),
                                value: m.up < 0 ? `${-m.up} UP` : m.up === 0 ? "AS" : "",
                                rank: -m.up
                            }
                        ],
                        note: m.label
                    };
                }
                const segments = range[1] - range[0] === 18 ? [
                    [
                        "Front",
                        0,
                        9
                    ],
                    [
                        "Back",
                        9,
                        18
                    ],
                    [
                        "Overall",
                        0,
                        18
                    ]
                ] : [
                    [
                        "Match",
                        range[0],
                        range[1]
                    ]
                ];
                return {
                    title: `${def.name}${thru}`,
                    standings: segments.map(([label, from, to])=>{
                        const m = match(from, to);
                        return {
                            label,
                            value: m.label,
                            rank: 0
                        };
                    })
                };
            }
        case "bestball":
        case "shamble":
        case "scramble":
        case "alternate":
        case "chapman":
            {
                const sides = [
                    side(0),
                    side(1)
                ].filter((s)=>s.length);
                const totals = sides.map((s)=>holes.reduce((sum, h)=>sum + best(s, h), 0));
                return {
                    title: `${def.name}${thru}`,
                    standings: sides.map((s, i)=>({
                            label: sideName(s),
                            value: String(totals[i]),
                            rank: -totals[i]
                        })).sort((x, y)=>y.rank - x.rank)
                };
            }
        case "skins":
            {
                const skins = new Array(n).fill(0);
                let pot = 0;
                for (const h of holes){
                    const scores = players.map((_, p)=>score(p, h));
                    pot += 1;
                    const winner = outrightLow(scores);
                    if (winner >= 0) {
                        skins[winner] += pot * birdie(scores[winner], h);
                        pot = 0;
                    }
                }
                return {
                    title: `${def.name}${thru}`,
                    note: pot ? `${pot} skin${pot > 1 ? "s" : ""} carrying over` : undefined,
                    standings: players.map((p, i)=>({
                            label: p.name,
                            value: `${skins[i]} skin${skins[i] === 1 ? "" : "s"}`,
                            rank: skins[i]
                        })).sort((a, b)=>b.rank - a.rank)
                };
            }
        case "wolf":
            {
                for (const h of holes){
                    const partner = inputs[h]?.wolfPartner;
                    if (partner === undefined) continue;
                    const wolf = wolfFor(h, range, n);
                    const wolfSide = partner === null ? [
                        wolf
                    ] : [
                        wolf,
                        partner
                    ];
                    const others = players.map((_, i)=>i).filter((i)=>!wolfSide.includes(i));
                    const x = best(wolfSide, h), y = best(others, h);
                    if (x === y) continue;
                    const each = (partner === null ? 2 : 1) * birdie(Math.min(x, y), h);
                    if (x < y) pay(wolfSide, others, each);
                    else pay(others, wolfSide, each);
                }
                return pointStandings(`${def.name}${thru}`);
            }
        case "vegas":
            {
                const [a, b] = [
                    side(0),
                    side(1)
                ];
                // Low score first (4 and 5 = 45); flipped puts the high score first (54).
                const number = (members, h, flipped = false)=>{
                    const [lo, hi] = members.map((p)=>score(p, h)).sort((x, y)=>x - y);
                    return flipped ? hi * 10 + lo : lo * 10 + hi;
                };
                const birdied = (members, h)=>best(members, h) <= course.par[h] - 1;
                for (const h of holes){
                    // A birdie flips the other team's number (owner rule 2026-10-17); if both teams birdie, neither flips.
                    // "Birdies double points" then doubles the difference, as before.
                    const ba = birdied(a, h), bb = birdied(b, h);
                    const x = number(a, h, bb && !ba), y = number(b, h, ba && !bb);
                    if (x === y) continue;
                    const winners = x < y ? a : b;
                    pay(winners, x < y ? b : a, Math.abs(x - y) * birdie(best(winners, h), h));
                }
                return pointStandings(`${def.name}${thru}`);
            }
        case "daytona":
            {
                for (const h of holes){
                    const spot = inputs[h]?.daytona;
                    if (!spot) continue;
                    const scores = players.map((_, p)=>score(p, h));
                    const everyone = players.map((_, i)=>i);
                    // The middle player wins only with the outright low of all five; then the left / right result doesn't score.
                    if (outrightLow(scores) === spot.middle) {
                        pay([
                            spot.middle
                        ], everyone.filter((i)=>i !== spot.middle), birdie(scores[spot.middle], h));
                        continue;
                    }
                    const x = best(spot.left, h), y = best(spot.right, h);
                    if (x === y) continue;
                    pay(x < y ? spot.left : spot.right, x < y ? spot.right : spot.left, birdie(Math.min(x, y), h));
                }
                return pointStandings(`${def.name}${thru}`);
            }
        case "bbb":
            {
                for (const h of holes){
                    const got = inputs[h]?.bbb;
                    if (!got) continue;
                    for (const winner of [
                        got.bingo,
                        got.bango,
                        got.bongo
                    ])if (winner !== undefined) points[winner] += birdie(score(winner, h), h);
                }
                return {
                    title: `${def.name}${thru}`,
                    standings: players.map((p, i)=>({
                            label: p.name,
                            value: `${points[i]} pts`,
                            rank: points[i]
                        })).sort((a, b)=>b.rank - a.rank)
                };
            }
        case "nines":
            {
                for (const h of holes){
                    const scores = players.map((_, p)=>score(p, h));
                    const sorted = [
                        ...new Set(scores)
                    ].sort((x, y)=>x - y);
                    const split = sorted.length === 1 ? [
                        3,
                        3,
                        3
                    ] : sorted.length === 3 ? null : scores.filter((s)=>s === sorted[0]).length === 2 ? [
                        4,
                        4,
                        1
                    ] : [
                        5,
                        2,
                        2
                    ];
                    const value = (s)=>split ? s === sorted[0] ? split[0] : split[2] : s === sorted[0] ? 5 : s === sorted[1] ? 3 : 1;
                    const double = birdie(sorted[0], h);
                    scores.forEach((s, p)=>{
                        points[p] += value(s) * double;
                    });
                }
                return {
                    title: `${def.name}${thru}`,
                    standings: players.map((p, i)=>({
                            label: p.name,
                            value: `${points[i]} pts`,
                            rank: points[i]
                        })).sort((a, b)=>b.rank - a.rank)
                };
            }
        case "sixes":
            {
                for (const h of holes){
                    const [a, b] = sixesTeams(h, range);
                    const x = best(a, h), y = best(b, h);
                    if (x === y) continue;
                    pay(x < y ? a : b, x < y ? b : a, birdie(Math.min(x, y), h));
                }
                return pointStandings(`${def.name}${thru}`);
            }
        case "snake":
            {
                let holder = null;
                for (const h of holes)if (inputs[h]?.snake !== undefined) holder = inputs[h].snake;
                if (holder !== null && holes.length === range[1] - range[0]) pay(players.map((_, i)=>i).filter((i)=>i !== holder), [
                    holder
                ], 1);
                return {
                    ...pointStandings(`${def.name}${thru}`),
                    note: holder === null ? "Nobody has the snake yet" : `${players[holder].name} has the snake`
                };
            }
    }
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/roundRsvp.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "setRoundRsvp",
    ()=>setRoundRsvp,
    "useRoundRsvps",
    ()=>useRoundRsvps
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
"use client";
;
const KEY = "golfTripRoundRsvp";
const EVENT = "golf-trip-round-rsvp";
let cache = {
    raw: null,
    store: {}
};
function read() {
    try {
        const raw = window.localStorage.getItem(KEY);
        if (raw !== cache.raw) cache = {
            raw,
            store: raw ? JSON.parse(raw) : {}
        };
    } catch  {}
    return cache.store;
}
function subscribe(onChange) {
    window.addEventListener("storage", onChange);
    window.addEventListener(EVENT, onChange);
    return ()=>{
        window.removeEventListener("storage", onChange);
        window.removeEventListener(EVENT, onChange);
    };
}
const EMPTY = {};
function useRoundRsvps(tripKey) {
    _s();
    const store = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"])(subscribe, read, {
        "useRoundRsvps.useSyncExternalStore[store]": ()=>EMPTY
    }["useRoundRsvps.useSyncExternalStore[store]"]);
    return store[tripKey] ?? {};
}
_s(useRoundRsvps, "Y5x/dlp/jf//z4Bfv5D5mrGy3aw=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"]
    ];
});
function setRoundRsvp(tripKey, round, player, choice) {
    const store = read();
    const trip = store[tripKey] ?? {};
    const next = {
        ...store,
        [tripKey]: {
            ...trip,
            [round]: {
                ...trip[round],
                [player]: choice
            }
        }
    };
    try {
        window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch  {}
    cache = {
        raw: JSON.stringify(next),
        store: next
    };
    window.dispatchEvent(new Event(EVENT));
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/savedTripSetup.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "datePlus",
    ()=>datePlus,
    "initialSetup",
    ()=>initialSetup,
    "setupDecode",
    ()=>setupDecode,
    "setupEncode",
    ()=>setupEncode,
    "setupForViewer",
    ()=>setupForViewer,
    "setupPlan",
    ()=>setupPlan,
    "validSetup",
    ()=>validSetup
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$courseShortName$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/courseShortName.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$draftSchedule$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/draftSchedule.ts [app-client] (ecmascript)");
;
;
function setupForViewer(snapshot, organizer) {
    if (organizer) return snapshot;
    const values = Object.fromEntries(Object.entries(snapshot.values).filter(([key])=>![
            "pastTrips",
            "yardageCorrections"
        ].includes(key)));
    return {
        ...snapshot,
        values
    };
}
const setupEncode = (_key, value)=>value instanceof Set ? {
        $set: [
            ...value
        ]
    } : value;
const setupDecode = (_key, value)=>value && typeof value === "object" && Array.isArray(value.$set) ? new Set(value.$set) : value;
const object = (value)=>!!value && typeof value === "object" && !Array.isArray(value);
const datePlus = (date, days)=>{
    const d = new Date(`${date}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
};
const dayDifference = (from, to)=>Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86400000);
const fields = new Set("pastTrips scoringFieldsOff playerTotal localCompetitionType lockedComp teamChoiceSaved typePlayers teamNames teamColors teamPicks teamTotalChoice unevenTeams unevenSizes teamTie teamSelection draftDate draftTime draftType draftMethod submittedTeams gameSettings dayCount roundsPerDay arrivalShift pickedCourses yardageCorrections roundTees compRounds skinsOn skinsRounds skinsPlayers compFormats teeTimes matchSelections matchPerRound allRoundsMatch teePlayers teeMatches slotCourseNames courseShortNames golfOnArrival golfOnDeparture playerStats inAppScoring predictSettings gameRounds skinsScoring".split(" "));
const bools = new Set("teamChoiceSaved unevenTeams skinsOn matchPerRound golfOnArrival golfOnDeparture playerStats inAppScoring".split(" "));
const arrays = new Set("pastTrips teamNames teamColors unevenSizes".split(" "));
const records = new Set("scoringFieldsOff typePlayers teamPicks lockedComp roundsPerDay pickedCourses yardageCorrections roundTees compRounds skinsRounds skinsPlayers compFormats teeTimes matchSelections allRoundsMatch teePlayers teeMatches slotCourseNames courseShortNames gameSettings predictSettings gameRounds".split(" "));
const enums = {
    skinsScoring: [
        "Gross",
        "Net"
    ],
    teamTie: [
        "Retain",
        "Teams Tie",
        "Playoff"
    ],
    teamSelection: [
        null,
        "Manual",
        "Draft",
        "Random"
    ],
    draftType: [
        "Snake",
        "Straight"
    ],
    draftMethod: [
        "Captain's Picks",
        "Duck Race"
    ]
};
const text = (value, max = 200)=>typeof value === "string" && value.length <= max;
const int = (value, min = 0, max = 64)=>typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
const mapOf = (value, check)=>object(value) && Object.values(value).every(check);
const setOf = (value, check)=>object(value) && Array.isArray(value.$set) && value.$set.every(check);
const formatNames = [
    "Singles",
    "Fourball",
    "Alternate Shot",
    "Chapman",
    "Scramble",
    "Shamble",
    "Stroke Play",
    "Stableford"
];
const matchChoice = (value)=>object(value) && [
        null,
        "Manual",
        "Match Draft"
    ].includes(value.method) && [
        null,
        "Response",
        "Ranks",
        "Randomized"
    ].includes(value.draftType) && text(value.date, 10) && text(value.time, 5) && [
        "rankMinutes",
        "putForwardMinutes",
        "responseMinutes"
    ].every((key)=>value[key] === undefined || int(value[key], 1, 120));
const roundFormat = (value)=>object(value) && int(value.players) && typeof value.pointsPerMatch === "number" && value.pointsPerMatch >= 0 && value.pointsPerMatch <= 1000 && [
        "Match Play",
        "Stroke Play"
    ].includes(String(value.matchType)) && typeof value.nassau === "boolean" && [
        "Gross",
        "Net",
        "Both"
    ].includes(String(value.scoring)) && formatNames.includes(String(value.format));
const tees = (value)=>object(value) && (value.tee === null || text(value.tee)) && typeof value.perHole === "boolean" && mapOf(value.holeTees, (entry)=>text(entry));
const nestedChecks = {
    teamNames: (value)=>Array.isArray(value) && value.every((item)=>text(item, 120)),
    teamColors: (value)=>Array.isArray(value) && value.every((item)=>item === null || text(item, 80)),
    unevenSizes: (value)=>Array.isArray(value) && value.length === 2 && value.every((item)=>int(item, 1)),
    scoringFieldsOff: (value)=>setOf(value, (item)=>[
                "Opponent's score",
                "Putts",
                "Fairway",
                "Greens in regulation"
            ].includes(String(item))),
    typePlayers: (value)=>object(value) && setOf(value.individual, (item)=>int(item, 0, 63)) && setOf(value.team, (item)=>int(item, 0, 63)),
    lockedComp: (value)=>object(value) && typeof value.individual === "boolean" && typeof value.team === "boolean",
    teamPicks: (value)=>mapOf(value, (item)=>int(item, 0, 63)),
    teeTimes: (value)=>mapOf(value, (item)=>Array.isArray(item) && item.every((time)=>time === "" || typeof time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(time))),
    slotCourseNames: (value)=>mapOf(value, (item)=>text(item)),
    // Organizer short names for lock screens / Live Activities, by full course name: non-blank, at most
    // COURSE_SHORT_NAME_MAX letters, for at most 64 courses with names up to 200.
    courseShortNames: (value)=>object(value) && Object.keys(value).length <= 64 && Object.keys(value).every((name)=>name.length <= 200) && Object.values(value).every((item)=>text(item, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$courseShortName$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["COURSE_SHORT_NAME_MAX"]) && item.trim() !== ""),
    compRounds: (value)=>mapOf(value, (item)=>typeof item === "boolean"),
    skinsRounds: (value)=>mapOf(value, (item)=>typeof item === "boolean"),
    skinsPlayers: (value)=>mapOf(value, (item)=>setOf(item, (player)=>int(player, 0, 63))),
    compFormats: (value)=>mapOf(value, roundFormat),
    matchSelections: (value)=>mapOf(value, matchChoice),
    allRoundsMatch: matchChoice,
    roundTees: (value)=>mapOf(value, tees),
    pickedCourses: (value)=>mapOf(value, (item)=>object(item) && text(item.name) && (item.ref === undefined || text(item.ref, 300)) && (item.place === undefined || text(item.place))),
    teePlayers: (value)=>mapOf(value, (groups)=>mapOf(groups, (players)=>Array.isArray(players) && players.length <= 4 && players.every((player)=>int(player, 0, 63)))),
    teeMatches: (value)=>mapOf(value, (groups)=>mapOf(groups, (match)=>object(match) && [
                    match.a,
                    match.b
                ].every((side)=>Array.isArray(side) && side.length <= 4 && side.every((player)=>player === null || int(player, 0, 63))))),
    pastTrips: (value)=>Array.isArray(value) && value.every((trip)=>object(trip) && text(trip.id) && text(trip.name) && text(trip.place) && text(trip.arrival, 10) && text(trip.departure, 10) && Array.isArray(trip.players) && trip.players.every((player)=>text(player, 120)) && Array.isArray(trip.rounds) && trip.rounds.every((round)=>object(round) && text(round.id) && int(round.number, 1, 62) && (round.date === null || text(round.date, 10)) && object(round.course) && text(round.course.name) && text(round.course.place) && mapOf(round.scores, (score)=>int(score, 1, 500)))),
    yardageCorrections: (value)=>mapOf(value, (entries)=>Array.isArray(entries) && entries.every((entry)=>object(entry) && text(entry.at) && text(entry.reason, 2000) && tees(entry.before) && tees(entry.after) && Array.isArray(entry.affectedCards) && entry.affectedCards.every((card)=>text(card)))),
    predictSettings: (value)=>object(value) && typeof value.on === "boolean" && Array.isArray(value.off) && value.off.every((item)=>text(item, 80)),
    // Organizer → Games: Play game ids per round number.
    gameRounds: (value)=>mapOf(value, (ids)=>Array.isArray(ids) && ids.length <= 20 && ids.every((id)=>text(id, 20)))
};
function safeJson(value, depth = 0) {
    if (depth > 12) return false;
    if (value === null || typeof value === "boolean") return true;
    if (typeof value === "string") return value.length <= 4000;
    if (typeof value === "number") return Number.isFinite(value) && Math.abs(value) <= 1_000_000;
    if (Array.isArray(value)) return value.length <= 2000 && value.every((item)=>safeJson(item, depth + 1));
    return object(value) && Object.keys(value).length <= 2000 && Object.entries(value).every(([key, item])=>![
            "__proto__",
            "constructor",
            "prototype"
        ].includes(key) && safeJson(item, depth + 1));
}
function validSetup(value) {
    if (!object(value) || JSON.stringify(value).length > 262144 || !safeJson(value)) return false;
    for (const [key, item] of Object.entries(value)){
        if (nestedChecks[key] && !nestedChecks[key](item)) return false;
        if (!fields.has(key) || bools.has(key) && typeof item !== "boolean" || arrays.has(key) && !Array.isArray(item) || records.has(key) && !object(item)) return false;
        if (key in enums && !enums[key].includes(item)) return false;
        if ([
            "draftDate",
            "draftTime"
        ].includes(key) && typeof item !== "string") return false;
        if (key === "draftDate" && item !== "" && !/^\d{4}-\d{2}-\d{2}$/.test(String(item))) return false;
        if (key === "draftTime" && item !== "" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(String(item))) return false;
        if ([
            "playerTotal",
            "dayCount",
            "arrivalShift"
        ].includes(key) && !Number.isInteger(item)) return false;
        if (key === "playerTotal" && (Number(item) < 1 || Number(item) > 64)) return false;
        if (key === "dayCount" && (Number(item) < 1 || Number(item) > 31)) return false;
        if (key === "arrivalShift" && Math.abs(Number(item)) > 3660) return false;
        if (key === "localCompetitionType" && (!object(item) || ![
            null,
            "Stroke Play",
            "Points Based"
        ].includes(item.individual) || ![
            null,
            "2 Teams",
            "Pairs",
            "3-Ball",
            "4-Ball"
        ].includes(item.team))) return false;
        if (key === "submittedTeams" && item !== null && (!Array.isArray(item) || !item.every((team)=>Array.isArray(team) && team.every((player)=>Number.isInteger(player) && player >= 0 && player < 64)))) return false;
        if (key === "teamTotalChoice" && item !== null && (!Number.isInteger(item) || Number(item) < 1 || Number(item) > 64)) return false;
        if (key === "roundsPerDay" && !Object.entries(item).every(([day, count])=>/^-?\d+$/.test(day) && [
                0,
                1,
                2
            ].includes(count))) return false;
    }
    return !(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$draftSchedule$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["draftScheduleError"])(value);
}
function initialSetup(trip) {
    const count = dayDifference(trip.trip.start_date, trip.trip.end_date) + 1;
    return {
        available: false,
        revision: 0,
        basis: {
            startDate: trip.trip.start_date,
            endDate: trip.trip.end_date,
            rounds: trip.rounds
        },
        values: {
            dayCount: count,
            arrivalShift: 0,
            golfOnArrival: true,
            golfOnDeparture: true,
            roundsPerDay: Object.fromEntries(Array.from({
                length: count
            }, (_, index)=>[
                    index,
                    trip.rounds.filter((round)=>round.playDate === datePlus(trip.trip.start_date, index)).length
                ])),
            playerTotal: Math.min(64, Math.max(1, trip.trip.expected_traveler_count ?? 1, trip.members.filter((member)=>member.invitationStatus === "accepted").length)),
            localCompetitionType: {
                individual: trip.trip.includes_tournament === "yes" ? "Stroke Play" : null,
                team: null
            },
            pastTrips: []
        }
    };
}
function setupPlan(trip, basis, values) {
    if (!validSetup(values)) throw new Error("Invalid trip settings.");
    const capacity = Number(values.playerTotal ?? trip.trip.expected_traveler_count ?? 1);
    if (capacity < trip.members.filter((member)=>member.invitationStatus === "accepted").length) throw new Error("Remove a joined player before lowering the player count.");
    const arrival = datePlus(basis.startDate, Number(values.arrivalShift ?? 0));
    const dayCount = Number(values.dayCount ?? dayDifference(basis.startDate, basis.endDate) + 1);
    const departure = datePlus(arrival, dayCount - 1);
    const start = values.golfOnArrival === false ? 1 : 0;
    const days = Math.max(0, dayCount - start - (values.golfOnDeparture === false ? 1 : 0));
    const counts = values.roundsPerDay;
    const picks = values.pickedCourses;
    const names = values.slotCourseNames;
    const rounds = [];
    for(let day = 0; day < days; day++){
        const playDate = datePlus(arrival, day + start);
        const source = basis.rounds.filter((round)=>round.playDate === playDate);
        for(let slot = 0; slot < (counts?.[day] ?? source.length); slot++){
            const key = `${day}-${slot}`;
            const courseName = picks?.[key]?.name ?? names?.[key] ?? source[slot]?.courseName ?? null;
            if (courseName !== null && (typeof courseName !== "string" || courseName.length > 200)) throw new Error("Keep course names under 200 characters.");
            rounds.push({
                roundNumber: rounds.length + 1,
                dayNumber: day + start + 1,
                playDate,
                courseName: courseName === "Course TBD" ? null : courseName
            });
        }
    }
    if (rounds.length > 62) throw new Error("A trip can have at most 62 rounds.");
    return {
        arrival,
        departure,
        capacity,
        rounds
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/scoringViewPreference.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SCORING_VIEWS",
    ()=>SCORING_VIEWS,
    "setScoringView",
    ()=>setScoringView,
    "useScoringView",
    ()=>useScoringView
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
"use client";
;
const SCORING_VIEWS = [
    {
        value: "slide",
        label: "Slide up"
    },
    {
        value: "hold",
        label: "Hold for scoring"
    },
    {
        value: "button",
        label: "Scoring button"
    }
];
const KEY = "golfTripScoringView";
const EVENT = "golf-trip-scoring-view";
const isView = (value)=>value === "slide" || value === "hold" || value === "button";
function read() {
    try {
        const value = window.localStorage.getItem(KEY);
        return isView(value) ? value : "slide";
    } catch  {
        return "slide"; // storage blocked (private mode etc.): fall back to the default
    }
}
function subscribe(onChange) {
    window.addEventListener("storage", onChange);
    window.addEventListener(EVENT, onChange);
    return ()=>{
        window.removeEventListener("storage", onChange);
        window.removeEventListener(EVENT, onChange);
    };
}
function useScoringView() {
    _s();
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"])(subscribe, read, {
        "useScoringView.useSyncExternalStore": ()=>"slide"
    }["useScoringView.useSyncExternalStore"]);
}
_s(useScoringView, "FpwL93IKMLJZuQQXefVtWynbBPQ=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"]
    ];
});
function setScoringView(value) {
    try {
        window.localStorage.setItem(KEY, value);
    } catch  {}
    window.dispatchEvent(new Event(EVENT));
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/teamDraft.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * The team draft (Team Competition → Team Selection → Draft) as Home's Momentum Draftboard shows it: when it is and how
 * long until then. Times are trip wall times ("YYYY-MM-DD" + "HH:mm"), like the rest of the trip.
 */ __turbopack_context__.s([
    "draftBoard",
    ()=>draftBoard,
    "draftWhenLabel",
    ()=>draftWhenLabel,
    "ordinal",
    ()=>ordinal
]);
const WEEKDAYS = [
    "Sun",
    "Mon",
    "Tue",
    "Wed",
    "Thu",
    "Fri",
    "Sat"
];
const MONTHS = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec"
];
function ordinal(day) {
    const teen = day % 100 >= 11 && day % 100 <= 13;
    const last = day % 10;
    return `${day}${teen || last === 0 || last > 3 ? "th" : [
        "",
        "st",
        "nd",
        "rd"
    ][last]}`;
}
function draftWhenLabel(date, time) {
    const [year, month, day] = date.split("-").map(Number);
    const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
    const dayLabel = `${weekday}, ${MONTHS[month - 1]} ${ordinal(day)}`;
    if (!/^\d{2}:\d{2}$/.test(time)) return dayLabel;
    const [hours, minutes] = time.split(":").map(Number);
    return `${dayLabel} @ ${String(hours % 12 || 12).padStart(2, "0")}:${String(minutes).padStart(2, "0")} ${hours < 12 ? "AM" : "PM"}`;
}
function draftBoard(draft, now) {
    if (!draft?.teamType || draft.selection !== "Draft") return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) return {
        when: null,
        target: null
    };
    const target = `${draft.date}T${/^\d{2}:\d{2}$/.test(draft.time) ? draft.time : "00:00"}`;
    if (now && Date.parse(`${now}Z`) >= Date.parse(`${target}Z`)) return null;
    return {
        when: draftWhenLabel(draft.date, draft.time),
        target
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/teamPoints.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "roundScoringFrom",
    ()=>roundScoringFrom,
    "teamPoints",
    ()=>teamPoints
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/golfTripPreviewFixture.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchCenter$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/matchCenter.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundCompetition$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/roundCompetition.ts [app-client] (ecmascript)");
;
;
;
function roundScoringFrom(rounds, compFormats, compRounds, players) {
    return rounds.flatMap((round)=>{
        const slot = rounds.filter((r)=>r.dayNumber === round.dayNumber).findIndex((r)=>r.number === round.number);
        const key = `${round.dayNumber - 1}-${slot}`;
        if (compRounds?.[key] === false) return [];
        const settings = compFormats?.[key] ?? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundCompetition$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["defaultRoundComp"])(players);
        return [
            {
                round: round.number,
                matchPlay: settings.matchType === "Match Play",
                pointsPerMatch: settings.pointsPerMatch,
                nassau: settings.nassau,
                pointsAvailable: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundCompetition$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["roundPointsAvailable"])(settings)
            }
        ];
    });
}
function teamPoints(source) {
    const match = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchCenter$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["withHoleStandings"])(source);
    const settings = match.roundScoring ?? [];
    if (!settings.length && !match.matches.length) return null;
    const forRound = (round)=>settings.find((s)=>s.round === round);
    const net = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["matchScoring"])(match) === "Net";
    const points = [
        0,
        0
    ];
    const award = (lead, value)=>{
        if (lead > 0) points[0] += value;
        else if (lead < 0) points[1] += value;
        else {
            points[0] += value / 2;
            points[1] += value / 2;
        }
    };
    for (const pairing of match.matches){
        const round = pairing.round ?? match.round;
        const rule = forRound(round);
        if (rule && !rule.matchPlay) continue;
        const value = rule?.pointsPerMatch ?? 1;
        const left = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeCompetitor"])(pairing.left);
        const standing = net ? pairing.net : pairing.gross;
        const status = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["matchStatus"])({
            thru: left.thru ?? left.golfers[0]?.thru,
            standing,
            result: pairing.result
        });
        const overallLead = standing?.leader === "left" ? 1 : standing?.leader === "right" ? -1 : 0;
        if (!rule?.nassau) {
            if (status.kind === "final") award(overallLead, value);
            continue;
        }
        // Nassau: front and back from the hole-by-hole card (this round's scorecard); overall from the match result.
        // Each nine counts once all its holes are played (even after the overall match is decided).
        if (round === match.round) {
            const card = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchCenter$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["matchCard"])(match, pairing, net);
            const nine = (from)=>{
                const holes = card.holes.slice(from, from + 9);
                return holes.length === 9 && holes.every((h)=>h.left !== null && h.right !== null) ? holes.reduce((lead, h)=>lead + Math.sign(h.right - h.left), 0) : null;
            };
            const front = nine(0), back = nine(9);
            if (front !== null) award(front, value);
            if (back !== null) award(back, value);
        }
        if (status.kind === "final") award(overallLead, value);
    }
    // Available: the organizer's totals per round; a round without settings counts its matches at 1 point.
    const roundsWithMatches = [
        ...new Set(match.matches.map((p)=>p.round ?? match.round))
    ];
    const available = settings.reduce((sum, s)=>sum + s.pointsAvailable, 0) + roundsWithMatches.filter((r)=>!forRound(r)).reduce((sum, r)=>sum + match.matches.filter((p)=>(p.round ?? match.round) === r).length, 0);
    return {
        points,
        available
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/tripCorrections.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "correctionDecisionFromBody",
    ()=>correctionDecisionFromBody,
    "correctionRequestFromBody",
    ()=>correctionRequestFromBody,
    "correctionView",
    ()=>correctionView,
    "correctionsFromJson",
    ()=>correctionsFromJson,
    "holeEditable",
    ()=>holeEditable,
    "openCorrectionHoles",
    ()=>openCorrectionHoles,
    "tripCorrectionListFromJson",
    ()=>tripCorrectionListFromJson
]);
/**
 * Scorecard corrections (Player & Attest Step 6, supabase/golf_trip_scoring_corrections.sql). The database decides
 * everything (who may ask, who may decide, who may see, reopening, re-verification, history); this checks requests on
 * the way in, reads the answers, and shapes them for the Card and Trip Settings → Corrections.
 */ const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATUSES = [
    "pending",
    "approved",
    "denied",
    "resubmitted"
];
const isObject = (v)=>Boolean(v) && typeof v === "object" && !Array.isArray(v);
const str = (v)=>typeof v === "string" && v.length > 0;
const optStr = (v)=>v === null || typeof v === "string";
const optInt = (v)=>v === null || v === undefined || Number.isInteger(v);
const holesOk = (v)=>Array.isArray(v) && v.length >= 1 && v.length <= 18 && v.every((h)=>Number.isInteger(h) && h >= 1 && h <= 18) && new Set(v).size === v.length;
function requestOk(r) {
    if (!isObject(r) || !str(r.id) || !str(r.groupId) || !str(r.golferProfileId) || !Number.isInteger(r.revision) || !holesOk(r.holes) || typeof r.reason !== "string") return false;
    if (!STATUSES.includes(r.status) || !str(r.requestedAt) || !optStr(r.decidedBy) || !optStr(r.decidedAt) || !optStr(r.decisionNote) || !optStr(r.resubmittedAt) || typeof r.canDecide !== "boolean") return false;
    return typeof r.golferName === "string" && optStr(r.decidedByName ?? null) && Number.isInteger(r.roundNumber) && optStr(r.playDate ?? null);
}
const holeOk = (h)=>isObject(h) && Number.isInteger(h.hole) && h.hole >= 1 && h.hole <= 18 && optInt(h.strokes) && optInt(h.putts) && optStr(h.fairway ?? null) && optStr(h.green ?? null) && optInt(h.attestStrokes);
function correctionsFromJson(value) {
    if (!isObject(value) || typeof value.isOrganizer !== "boolean" || !Array.isArray(value.requests) || !Array.isArray(value.revisions)) return null;
    if (!value.requests.every(requestOk)) return null;
    for (const v of value.revisions){
        if (!isObject(v) || !str(v.groupId) || !str(v.golferProfileId) || !Number.isInteger(v.revision) || !str(v.submittedAt) || !str(v.submittedBy) || typeof v.submittedByName !== "string") return null;
        if (!optStr(v.reason ?? null) || typeof v.isCurrent !== "boolean" || !Array.isArray(v.card) || !v.card.every(holeOk)) return null;
    }
    return value;
}
function tripCorrectionListFromJson(value) {
    if (!isObject(value) || typeof value.isOrganizer !== "boolean" || !Array.isArray(value.rounds) || !Array.isArray(value.requests)) return null;
    for (const r of value.rounds){
        if (!isObject(r) || !Number.isInteger(r.roundNumber) || !optStr(r.playDate) || !optStr(r.courseName) || typeof r.played !== "boolean" || typeof r.mySubmitted !== "boolean" || typeof r.myReopened !== "boolean") return null;
    }
    return value.requests.every(requestOk) ? value : null;
}
function correctionRequestFromBody(body) {
    if (!isObject(body) || typeof body.groupId !== "string" || !UUID.test(body.groupId) || typeof body.golferProfileId !== "string" || !UUID.test(body.golferProfileId) || typeof body.expectedProfileId !== "string") return {
        ok: false,
        error: "Invalid request."
    };
    if (!holesOk(body.holes)) return {
        ok: false,
        error: "Pick the holes to correct (each once, 1–18)."
    };
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";
    if (reason.length < 3 || reason.length > 500) return {
        ok: false,
        error: "Say why the card needs correcting (3–500 characters)."
    };
    return {
        ok: true,
        groupId: body.groupId,
        golferProfileId: body.golferProfileId,
        expectedProfileId: body.expectedProfileId,
        holes: [
            ...body.holes
        ].sort((a, b)=>a - b),
        reason
    };
}
function correctionDecisionFromBody(body) {
    if (!isObject(body) || typeof body.requestId !== "string" || !UUID.test(body.requestId) || typeof body.approve !== "boolean" || typeof body.expectedProfileId !== "string") return {
        ok: false,
        error: "Invalid request."
    };
    const note = typeof body.note === "string" && body.note.trim() ? body.note.trim() : null;
    if (note && note.length > 500) return {
        ok: false,
        error: "Keep the note under 500 characters."
    };
    if (!body.approve && !note) return {
        ok: false,
        error: "Say why the request is denied."
    };
    return {
        ok: true,
        requestId: body.requestId,
        approve: body.approve,
        note,
        expectedProfileId: body.expectedProfileId
    };
}
function correctionView(corrections, profileId) {
    const mine = corrections.requests.filter((r)=>r.golferProfileId === profileId);
    return {
        myRequest: mine.at(-1) ?? null,
        revisions: corrections.revisions.filter((r)=>r.golferProfileId === profileId),
        pending: corrections.requests.filter((r)=>r.status === "pending" && r.canDecide).map((r)=>({
                id: r.id,
                name: r.golferName,
                holes: r.holes,
                reason: r.reason
            }))
    };
}
function openCorrectionHoles(corrections, profileId, attesteeId) {
    const approved = (golfer)=>golfer ? corrections?.requests.find((r)=>r.golferProfileId === golfer && r.status === "approved") ?? null : null;
    const mine = approved(profileId), theirs = approved(attesteeId);
    return {
        own: mine?.holes ?? null,
        attest: theirs?.holes ?? null,
        attestRequestId: theirs?.id ?? null
    };
}
const holeEditable = (open, submitted, hole)=>open ? open.includes(hole) : !submitted;
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/tripGames.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ORGANIZER_GAME_TO_PLAY",
    ()=>ORGANIZER_GAME_TO_PLAY,
    "TRIP_GAMES",
    ()=>TRIP_GAMES,
    "currentHole",
    ()=>currentHole,
    "gameCourse",
    ()=>gameCourse,
    "gamePlayers",
    ()=>gamePlayers,
    "gameStrokes",
    ()=>gameStrokes,
    "groupOf",
    ()=>groupOf,
    "holesThru",
    ()=>holesThru,
    "meOn",
    ()=>meOn,
    "organizerGames",
    ()=>organizerGames,
    "parThru",
    ()=>parThru,
    "snakeFromPutts",
    ()=>snakeFromPutts,
    "teamsOn",
    ()=>teamsOn,
    "vegasByHole",
    ()=>vegasByHole
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/golfTripPreviewFixture.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/roundGames.ts [app-client] (ecmascript)");
;
;
function meOn(match, signedInName) {
    const want = signedInName?.trim().toLowerCase();
    const mine = want ? match.leaderboard.find((row)=>row.golfer.name.trim().toLowerCase() === want)?.golfer.name : undefined;
    if (mine) return mine;
    const first = match.matches[0];
    return (first ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeCompetitor"])(first.left).golfers[0]?.name : undefined) ?? match.leaderboard[0]?.golfer.name;
}
function groupOf(match, me) {
    const myTee = match.leaderboard.find((row)=>row.golfer.name === me)?.golfer.teeTime;
    const byTee = myTee ? match.leaderboard.filter((row)=>row.golfer.teeTime === myTee).map((row)=>row.golfer.name) : [];
    let group = byTee.length >= 2 && byTee.length <= 5 ? byTee : [];
    if (!group.length) {
        const pairing = match.matches.find((p)=>[
                p.left,
                p.right
            ].some((side)=>side && (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeCompetitor"])(side).golfers.some((g)=>g.name === me)));
        group = pairing ? [
            pairing.left,
            pairing.right
        ].flatMap((side)=>side ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeCompetitor"])(side).golfers.map((g)=>g.name) : []) : [
            me
        ];
    }
    return [
        me,
        ...group.filter((name)=>name !== me)
    ];
}
function gamePlayers(match, names) {
    return names.map((name)=>{
        const hcp = match.leaderboard.find((row)=>row.golfer.name === name)?.golfer.hcp;
        return {
            name,
            handicap: hcp ? hcp : null
        };
    });
}
function gameStrokes(match, game) {
    return game.players.map((name)=>match.round === game.round ? [
            ...match.leaderboard.find((row)=>row.golfer.name === name)?.holes ?? []
        ] : []).map((holes)=>match.par.map((_, h)=>holes[h] ?? null));
}
function currentHole(strokes, holes) {
    const next = Array.from({
        length: holes
    }, (_, h)=>h).find((h)=>strokes.some((row)=>row[h] == null));
    return next ?? holes - 1;
}
const holesThru = (strokes, holes)=>Array.from({
        length: holes
    }, (_, h)=>h).filter((h)=>strokes.every((row)=>row[h] != null)).length;
const gameCourse = (match)=>({
        par: match.par,
        rating: null,
        slope: null
    });
function snakeFromPutts(match, game) {
    if (match.round !== game.round) return [];
    const putts = game.players.map((name)=>match.leaderboard.find((row)=>row.golfer.name === name)?.putts ?? []);
    return match.par.map((_, h)=>{
        let holder, most = 2;
        putts.forEach((row, p)=>{
            const n = row[h];
            if (n != null && n >= 3 && n >= most) {
                holder = p;
                most = n;
            }
        });
        return holder === undefined ? {} : {
            snake: holder
        };
    });
}
const parThru = (match, strokes)=>match.par.reduce((sum, par, h)=>strokes.every((row)=>row[h] != null) ? sum + par : sum, 0);
function teamsOn(game, hole) {
    for(let h = hole; h >= 0; h--)if (game.inputs[h]?.teams) return game.inputs[h].teams;
    return game.config.teams ?? game.players.map((_, i)=>i < game.players.length / 2 ? 0 : 1);
}
function vegasByHole(game, players, course, strokes) {
    const holes = course.par.length;
    const points = players.map(()=>0);
    let thru = 0;
    for(let h = 0; h < holes; h++){
        if (!strokes.every((row)=>row[h] != null)) continue;
        thru++;
        const teams = teamsOn(game, h);
        if (teams.filter((t)=>t === 0).length !== 2 || teams.filter((t)=>t === 1).length !== 2) continue;
        const only = strokes.map((row)=>row.map((s, i)=>i === h ? s : null));
        const result = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["scoreGame"])({
            ...game.config,
            teams
        }, players, course, [
            0,
            holes
        ], only, []);
        for (const s of result.standings){
            const p = players.findIndex((pl)=>pl.name === s.label);
            if (p >= 0) points[p] += Number(s.value.replace("+", "")) || 0;
        }
    }
    const signed = (n)=>n > 0 ? `+${n}` : String(n);
    return {
        title: `Vegas${thru ? ` · thru ${thru}` : ""}`,
        standings: players.map((p, i)=>({
                label: p.name,
                value: signed(points[i]),
                rank: points[i]
            })).sort((a, b)=>b.rank - a.rank)
    };
}
/** Organizer → Games uses its own game list; these are the matching Play games (Coin Flip has none yet). */ /**
 * Play's games that make sense on a trip (owner rule 2026-10-22): side games only. The team formats (Scramble, Shamble,
 * Alternate Shot, Chapman) change how the round is played, which the organizer's schedule already decides, and Stroke Play /
 * Stableford repeat the trip leaderboard.
 */ const NOT_ON_TRIPS = [
    "stroke",
    "stableford",
    "scramble",
    "shamble",
    "alternate",
    "chapman"
];
const TRIP_GAMES = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GAMES"].filter(_c = (game)=>!NOT_ON_TRIPS.includes(game.id));
_c1 = TRIP_GAMES;
const ORGANIZER_GAME_TO_PLAY = {
    skins: "skins",
    "match-play": "match",
    "9-point": "nines",
    wolf: "wolf",
    vegas: "vegas",
    "round-robin": "sixes"
};
function organizerGames(allocations, group, existing) {
    const same = (a, b)=>a.length === b.length && [
            ...a
        ].sort().join("|") === [
            ...b
        ].sort().join("|");
    return Object.entries(allocations ?? {}).flatMap(([round, ids])=>ids.filter((id)=>!NOT_ON_TRIPS.includes(id)).flatMap((id)=>{
            const def = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["gameDef"])(id);
            const size = [
                ...def.players
            ].sort((a, b)=>b - a).find((n)=>n <= group.length);
            if (!size) return [];
            const players = group.slice(0, size);
            if (existing.some((g)=>g.round === Number(round) && g.config.id === id && same(g.players, players))) return [];
            return [
                {
                    key: `organizer-${round}-${id}`,
                    round: Number(round),
                    players,
                    inputs: [],
                    started: !(def.teams && id !== "vegas"),
                    config: {
                        id,
                        net: false,
                        birdiesDouble: false,
                        ...def.teams ? {
                            teams: players.map((_, i)=>i < players.length / 2 ? 0 : 1)
                        } : {}
                    }
                }
            ];
        }));
}
var _c, _c1;
__turbopack_context__.k.register(_c, "TRIP_GAMES$GAMES.filter");
__turbopack_context__.k.register(_c1, "TRIP_GAMES");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/tripGamesRows.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "savedTripGamesFromJson",
    ()=>savedTripGamesFromJson,
    "tripGameActionFromBody",
    ()=>tripGameActionFromBody,
    "tripGameFromSaved",
    ()=>tripGameFromSaved
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/roundGames.ts [app-client] (ecmascript)");
;
const isGame = (value)=>__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GAMES"].some((g)=>g.id === value);
function savedTripGamesFromJson(value) {
    if (!Array.isArray(value)) return null;
    return value.flatMap((row)=>{
        if (!row || typeof row !== "object") return [];
        const r = row;
        if (typeof r.id !== "string" || !Number.isInteger(r.roundNumber) || !isGame(r.gameType) || !Array.isArray(r.players)) return [];
        const players = r.players.flatMap((p)=>p && typeof p === "object" && typeof p.profileId === "string" ? [
                {
                    profileId: String(p.profileId),
                    displayName: String(p.displayName ?? "Player")
                }
            ] : []);
        const picks = {};
        if (r.picks && typeof r.picks === "object") for (const [hole, pick] of Object.entries(r.picks)){
            const n = Number(hole);
            if (Number.isInteger(n) && n >= 1 && n <= 18 && pick && typeof pick === "object") picks[n] = pick;
        }
        const teams = Array.isArray(r.teams) && r.teams.every((t)=>t === 0 || t === 1) ? r.teams : null;
        const pars = Array.isArray(r.pars) && r.pars.length === 18 && r.pars.every((p)=>Number.isInteger(p)) ? r.pars : null;
        return [
            {
                id: r.id,
                roundNumber: r.roundNumber,
                gameType: r.gameType,
                net: r.net === true,
                birdiesDouble: r.birdiesDouble === true,
                teams,
                started: r.started === true,
                mine: r.mine === true,
                players,
                picks,
                pars
            }
        ];
    });
}
function tripGameFromSaved(game) {
    return {
        key: game.id,
        round: game.roundNumber,
        players: game.players.map((p)=>p.displayName),
        started: game.started,
        mine: game.mine,
        pars: game.pars,
        inputs: Array.from({
            length: 18
        }, (_, h)=>game.picks[h + 1] ?? {}),
        config: {
            id: game.gameType,
            net: game.net,
            birdiesDouble: game.birdiesDouble,
            ...game.teams ? {
                teams: game.teams
            } : {}
        }
    };
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const teamsOk = (t)=>Array.isArray(t) && t.length >= 2 && t.length <= 5 && t.every((v)=>v === 0 || v === 1);
function tripGameActionFromBody(body) {
    if (!body || typeof body !== "object") return {
        ok: false,
        error: "Invalid request."
    };
    const b = body;
    if (b.action === "create") {
        const g = b.game;
        if (!Number.isInteger(b.round) || b.round < 1 || b.round > 62 || typeof b.requestId !== "string" || !UUID.test(b.requestId)) return {
            ok: false,
            error: "Invalid request."
        };
        if (!g || !isGame(g.gameType) || !Array.isArray(g.players) || !g.players.every((p)=>typeof p === "string" && UUID.test(p)) || g.players.length < 2 || g.players.length > 5) return {
            ok: false,
            error: "Pick a game and its players."
        };
        if (g.teams !== undefined && !teamsOk(g.teams)) return {
            ok: false,
            error: "Put each player on a team."
        };
        return {
            ok: true,
            value: {
                action: "create",
                round: b.round,
                requestId: b.requestId,
                game: {
                    gameType: g.gameType,
                    net: g.net === true,
                    birdiesDouble: g.birdiesDouble === true,
                    ...g.teams ? {
                        teams: g.teams
                    } : {},
                    players: g.players
                }
            }
        };
    }
    if (typeof b.gameId !== "string" || !UUID.test(b.gameId)) return {
        ok: false,
        error: "Game not found."
    };
    if (b.action === "update") {
        const p = b.patch;
        if (!p || p.teams !== undefined && !teamsOk(p.teams) || p.started !== undefined && p.started !== true) return {
            ok: false,
            error: "Invalid request."
        };
        return {
            ok: true,
            value: {
                action: "update",
                gameId: b.gameId,
                patch: {
                    ...p.teams ? {
                        teams: p.teams
                    } : {},
                    ...p.started ? {
                        started: true
                    } : {}
                }
            }
        };
    }
    if (b.action === "pick") {
        if (!Number.isInteger(b.hole) || b.hole < 1 || b.hole > 18) return {
            ok: false,
            error: "Pick a hole from 1 to 18."
        };
        if (b.pick !== null && (typeof b.pick !== "object" || JSON.stringify(b.pick).length > 1000)) return {
            ok: false,
            error: "That pick couldn't be saved."
        };
        return {
            ok: true,
            value: {
                action: "pick",
                gameId: b.gameId,
                hole: b.hole,
                pick: b.pick
            }
        };
    }
    if (b.action === "delete") return {
        ok: true,
        value: {
            action: "delete",
            gameId: b.gameId
        }
    };
    return {
        ok: false,
        error: "Invalid request."
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/tripInsights.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "PLAYER_STAT_DEFS",
    ()=>PLAYER_STAT_DEFS,
    "courseInsights",
    ()=>courseInsights,
    "playerStats",
    ()=>playerStats
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$golf$2f$holeResult$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/golf/holeResult.ts [app-client] (ecmascript)");
;
const toPar = (h)=>h.strokes - h.par;
const bucket = (holes, marker)=>holes.filter((h)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$golf$2f$holeResult$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["markerForToPar"])(toPar(h)) === marker).length;
const avg = (values)=>values.length ? values.reduce((a, b)=>a + b, 0) / values.length : null;
const round2 = (n)=>Math.round(n * 100) / 100;
const full = (r)=>r.holesPlayed === 18 && r.holes.length === 18;
function courseInsights(rounds, nameOf) {
    const holeMap = new Map();
    for (const r of rounds)for (const h of r.holes){
        const key = `${r.course.name}#${h.number}`;
        const entry = holeMap.get(key) ?? {
            course: r.course.name,
            hole: h.number,
            par: h.par,
            scores: []
        };
        entry.scores.push(toPar(h));
        holeMap.set(key, entry);
    }
    const holes = [
        ...holeMap.values()
    ].map((e)=>({
            course: e.course,
            hole: e.hole,
            par: e.par,
            plays: e.scores.length,
            avgToPar: round2(avg(e.scores)),
            birdies: e.scores.filter(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$golf$2f$holeResult$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isBirdieOrBetter"]).length,
            bogeys: e.scores.filter(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$golf$2f$holeResult$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isBogeyOrWorse"]).length
        }));
    const pick = (list, better)=>list.length ? [
            ...list
        ].sort(better)[0] : null;
    // 3-hole stretches: holes n, n+1, n+2 of the same round, averaged over every round played there.
    const stretchMap = new Map();
    for (const r of rounds){
        const byNumber = new Map(r.holes.map((h)=>[
                h.number,
                h
            ]));
        for (const h of r.holes){
            const b = byNumber.get(h.number + 1), c = byNumber.get(h.number + 2);
            if (!b || !c) continue;
            const key = `${r.course.name}#${h.number}`;
            const entry = stretchMap.get(key) ?? {
                course: r.course.name,
                from: h.number,
                sums: []
            };
            entry.sums.push(toPar(h) + toPar(b) + toPar(c));
            stretchMap.set(key, entry);
        }
    }
    const stretches = [
        ...stretchMap.values()
    ].map((e)=>({
            course: e.course,
            from: e.from,
            to: e.from + 2,
            plays: e.sums.length,
            avgToPar: round2(avg(e.sums))
        }));
    // Courses: average score to par per 18-hole round (9-hole rounds left out so courses compare fairly).
    const byCourse = new Map();
    for (const r of rounds.filter(full))byCourse.set(r.course.name, [
        ...byCourse.get(r.course.name) ?? [],
        r
    ]);
    const courses = [
        ...byCourse
    ].map(([course, list])=>({
            course,
            rounds: list.length,
            avgToPar: round2(avg(list.map((r)=>r.holes.reduce((a, h)=>a + toPar(h), 0)))),
            avgScore: round2(avg(list.map((r)=>r.total))),
            birdies: list.reduce((a, r)=>a + r.holes.filter((h)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$golf$2f$holeResult$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isBirdieOrBetter"])(toPar(h))).length, 0)
        })).sort((a, b)=>b.avgToPar - a.avgToPar);
    const all = rounds.flatMap((r)=>r.holes);
    const scored = rounds.filter(full).map((r)=>({
            name: nameOf(r.profileId),
            course: r.course.name,
            total: r.total,
            toPar: r.holes.reduce((a, h)=>a + toPar(h), 0)
        }));
    return {
        courses,
        mostBirdied: pick(holes.filter((h)=>h.birdies > 0), (a, b)=>b.birdies / b.plays - a.birdies / a.plays || b.birdies - a.birdies),
        mostBogeyed: pick(holes.filter((h)=>h.bogeys > 0), (a, b)=>b.bogeys / b.plays - a.bogeys / a.plays || b.bogeys - a.bogeys),
        hardestHole: pick(holes, (a, b)=>b.avgToPar - a.avgToPar),
        easiestHole: pick(holes, (a, b)=>a.avgToPar - b.avgToPar),
        hardestStretch: pick(stretches, (a, b)=>b.avgToPar - a.avgToPar),
        easiestStretch: pick(stretches, (a, b)=>a.avgToPar - b.avgToPar),
        byPar: [
            3,
            4,
            5
        ].map((par)=>{
            const v = avg(all.filter((h)=>h.par === par).map(toPar));
            return {
                par,
                avgToPar: v === null ? null : round2(v)
            };
        }),
        // The scorecard's five buckets (shared hole classifier): eagle-or-better … double-or-worse.
        totals: {
            eagles: bucket(all, "eagle"),
            birdies: bucket(all, "birdie"),
            pars: bucket(all, "par"),
            bogeys: bucket(all, "bogey"),
            doubles: bucket(all, "double-or-worse")
        },
        bestRound: pick(scored, (a, b)=>a.toPar - b.toPar),
        worstRound: pick(scored, (a, b)=>b.toPar - a.toPar)
    };
}
function playerStats(rounds, nameOf) {
    const byPlayer = new Map();
    for (const r of rounds)byPlayer.set(r.profileId, [
        ...byPlayer.get(r.profileId) ?? [],
        r
    ]);
    const rows = {};
    const add = (id, name, value)=>(rows[id] ??= []).push({
            name,
            value
        });
    for (const [profileId, list] of byPlayer){
        const name = nameOf(profileId);
        const holes = list.flatMap((r)=>r.holes);
        const per18 = (count)=>holes.length ? count / holes.length * 18 : null;
        for (const par of [
            3,
            4,
            5
        ]){
            const of = holes.filter((h)=>h.par === par);
            add(`par${par}`, name, of.length >= 3 ? avg(of.map(toPar)) : null);
        }
        // Bounce back: birdie or better right after a bogey or worse. Fall off: bogey or worse right after a birdie or better.
        let bbChances = 0, bb = 0, foChances = 0, fo = 0, scrChances = 0, scr = 0;
        for (const r of list)r.holes.forEach((h, i)=>{
            const next = r.holes[i + 1];
            if (next && (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$golf$2f$holeResult$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isBogeyOrWorse"])(toPar(h))) {
                bbChances++;
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$golf$2f$holeResult$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isBirdieOrBetter"])(toPar(next))) bb++;
            }
            if (next && (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$golf$2f$holeResult$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isBirdieOrBetter"])(toPar(h))) {
                foChances++;
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$golf$2f$holeResult$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isBogeyOrWorse"])(toPar(next))) fo++;
            }
            if (h.green && h.green !== "center") {
                scrChances++;
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$golf$2f$holeResult$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isParOrBetter"])(toPar(h))) scr++;
            }
        });
        add("bounceBack", name, bbChances >= 3 ? bb / bbChances * 100 : null);
        add("fallOff", name, foChances >= 3 ? fo / foChances * 100 : null);
        add("scrambling", name, scrChances >= 3 ? scr / scrChances * 100 : null);
        const fw = holes.filter((h)=>h.par !== 3 && h.fairway), gir = holes.filter((h)=>h.green);
        add("fairways", name, fw.length >= 5 ? fw.filter((h)=>h.fairway === "center").length / fw.length * 100 : null);
        add("gir", name, gir.length >= 5 ? gir.filter((h)=>h.green === "center").length / gir.length * 100 : null);
        const puttRounds = list.filter((r)=>r.holes.length > 0 && r.holes.every((h)=>h.putts !== null));
        add("putts", name, puttRounds.length ? avg(puttRounds.map((r)=>r.holes.reduce((a, h)=>a + (h.putts ?? 0), 0) / r.holes.length * 18)) : null);
        const puttHoles = holes.filter((h)=>h.putts !== null);
        add("threePutts", name, puttHoles.length >= 9 ? puttHoles.filter((h)=>(h.putts ?? 0) >= 3).length / puttHoles.length * 18 : null);
        add("birdies", name, per18(holes.filter((h)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$golf$2f$holeResult$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isBirdieOrBetter"])(toPar(h))).length));
        add("parOrBetter", name, holes.length ? holes.filter((h)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$golf$2f$holeResult$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isParOrBetter"])(toPar(h))).length / holes.length * 100 : null);
        add("scoring", name, holes.length >= 9 ? avg(holes.map(toPar)) * 18 : null);
    }
    return PLAYER_STAT_DEFS.flatMap((d)=>{
        const ranking = (rows[d.id] ?? []).filter((r)=>r.value !== null).map((r)=>({
                name: r.name,
                value: d.unit === "pct" ? Math.round(r.value) : round2(r.value)
            })).sort((a, b)=>d.higher ? b.value - a.value : a.value - b.value);
        return ranking.length ? [
            {
                id: d.id,
                label: d.label,
                detail: d.detail,
                unit: d.unit,
                ranking
            }
        ] : [];
    });
}
const PLAYER_STAT_DEFS = [
    {
        id: "scoring",
        label: "Scoring average",
        detail: "To par per 18 holes",
        unit: "toPar",
        higher: false
    },
    {
        id: "par3",
        label: "Par 3s",
        detail: "Average to par",
        unit: "toPar",
        higher: false
    },
    {
        id: "par4",
        label: "Par 4s",
        detail: "Average to par",
        unit: "toPar",
        higher: false
    },
    {
        id: "par5",
        label: "Par 5s",
        detail: "Average to par",
        unit: "toPar",
        higher: false
    },
    {
        id: "bounceBack",
        label: "Bounce back",
        detail: "Birdie or better after a bogey or worse",
        unit: "pct",
        higher: true
    },
    {
        id: "fallOff",
        label: "Fall off",
        detail: "Bogey or worse after a birdie or better",
        unit: "pct",
        higher: false
    },
    {
        id: "fairways",
        label: "Fairways hit",
        detail: "Par 4s and 5s",
        unit: "pct",
        higher: true
    },
    {
        id: "gir",
        label: "GIR",
        detail: "Greens in regulation",
        unit: "pct",
        higher: true
    },
    {
        id: "putts",
        label: "Putts per round",
        detail: "Per 18 holes",
        unit: "num",
        higher: false
    },
    {
        id: "threePutts",
        label: "3-putts per round",
        detail: "Per 18 holes",
        unit: "num",
        higher: false
    },
    {
        id: "scrambling",
        label: "Scrambling",
        detail: "Par or better after missing the green",
        unit: "pct",
        higher: true
    },
    {
        id: "birdies",
        label: "Birdies per round",
        detail: "Birdie or better, per 18 holes",
        unit: "num",
        higher: true
    },
    {
        id: "parOrBetter",
        label: "Par or better",
        detail: "Share of holes",
        unit: "pct",
        higher: true
    }
];
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/tripSkins.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "skinsCount",
    ()=>skinsCount,
    "skinsRoundsFrom",
    ()=>skinsRoundsFrom
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/roundGames.ts [app-client] (ecmascript)");
;
/**
 * Trip skins (owner rule 2026-10-21): everyone in the round's skins game plays one skins game. A hole's skin goes to
 * the one player with the lowest score; if two or more tie for low, nobody gets it (no carryover). A hole only counts
 * once everyone in skins has a score on it. Gross or net (the organizer's choice): net takes each player's handicap
 * strokes off on the hardest holes first, the same way Play a round's games do (unknown handicap = no strokes).
 *
 * Settings come from the organizer's Competition → Skins (any trip): on / off, each round on unless switched off, and
 * each round's players (positions on the trip roster; everyone unless changed).
 */ /** Player positions saved as a Set, a {$set: [...]} (saved trips), or a list. */ const positions = (value)=>value instanceof Set ? [
        ...value
    ] : Array.isArray(value) ? value : value && typeof value === "object" && Array.isArray(value.$set) ? value.$set : null;
function skinsRoundsFrom(rounds, settings, roster) {
    if (settings.skinsOn !== true) return [];
    const onRounds = settings.skinsRounds ?? {}, players = settings.skinsPlayers ?? {};
    return rounds.flatMap((round)=>{
        const slot = rounds.filter((r)=>r.dayNumber === round.dayNumber).findIndex((r)=>r.number === round.number);
        const key = `${round.dayNumber - 1}-${slot}`;
        if (onRounds[key] === false) return [];
        const picked = positions(players[key]);
        return [
            {
                round: round.number,
                players: picked ? picked.map((i)=>roster[i]).filter((name)=>!!name) : null,
                net: settings.skinsScoring === "Net"
            }
        ];
    });
}
function skinsCount(match) {
    const round = match.skins?.find((s)=>s.round === match.round);
    if (!round) return null;
    const rows = match.leaderboard.filter((row)=>!round.players || round.players.includes(row.golfer.name));
    const counts = new Map(rows.map((row)=>[
            row.golfer.name,
            0
        ]));
    if (rows.length < 2) return counts;
    const course = {
        par: match.par.length === 18 ? match.par : Array(18).fill(4),
        rating: null,
        slope: null
    };
    const strokes = rows.map((row)=>round.net && row.golfer.hcp ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["strokesReceived"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["courseHandicap"])(row.golfer.hcp, course, [
            0,
            18
        ]), course, [
            0,
            18
        ]) : Array(18).fill(0));
    for(let h = 0; h < 18; h++){
        const scores = rows.map((row, i)=>row.holes[h] == null ? null : row.holes[h] - strokes[i][h]);
        if (scores.some((s)=>s == null)) continue;
        const low = Math.min(...scores);
        const winners = rows.filter((_, i)=>scores[i] === low);
        if (winners.length === 1) counts.set(winners[0].golfer.name, (counts.get(winners[0].golfer.name) ?? 0) + 1);
    }
    return counts;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/tripStats.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "tripStats",
    ()=>tripStats
]);
const oneDecimal = (value)=>Math.round(value * 10) / 10;
function summarize(rounds) {
    const holes = rounds.flatMap((round)=>round.holes);
    const puttRounds = rounds.filter((round)=>round.holes.length > 0 && round.holes.every((h)=>h.putts !== null));
    const fairways = holes.filter((h)=>h.par !== 3 && h.fairway !== null), greens = holes.filter((h)=>h.green !== null);
    const pct = (hit, of)=>of ? Math.round(hit / of * 100) : null;
    return {
        rounds: rounds.length,
        scoringAvg: oneDecimal(rounds.reduce((sum, round)=>sum + round.total, 0) / rounds.length),
        puttsAvg: puttRounds.length ? oneDecimal(puttRounds.reduce((sum, round)=>sum + round.holes.reduce((s, h)=>s + (h.putts ?? 0), 0), 0) / puttRounds.length) : null,
        fairwayPct: pct(fairways.filter((h)=>h.fairway === "center").length, fairways.length),
        greenPct: pct(greens.filter((h)=>h.green === "center").length, greens.length)
    };
}
function tripStats(rounds, tripId) {
    const tripRounds = rounds.filter((round)=>round.source === "trip" && round.tripId === tripId);
    if (!tripRounds.length) return {
        players: [],
        trip: null
    };
    const byPlayer = new Map();
    for (const round of tripRounds)byPlayer.set(round.profileId, [
        ...byPlayer.get(round.profileId) ?? [],
        round
    ]);
    const players = [
        ...byPlayer
    ].map(([profileId, list])=>({
            profileId,
            ...summarize(list)
        })).sort((a, b)=>a.scoringAvg - b.scoringAvg);
    return {
        players,
        trip: summarize(tripRounds)
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/tripTitle.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/** Keep one-line names intact; choose the fullest top line with a substantial bottom line. */ __turbopack_context__.s([
    "tripTitleLines",
    ()=>tripTitleLines
]);
function tripTitleLines(name, width, measure) {
    const text = name.trim().replace(/\s+/g, ' ');
    if (measure(text) <= width) return [
        text
    ];
    const words = text.split(' ');
    for(let split = words.length - 1; split > 0; split--){
        const top = words.slice(0, split).join(' '), bottom = words.slice(split).join(' ');
        if (Array.from(bottom).length >= Math.ceil(Array.from(top).length * .67) && measure(top) <= width && measure(bottom) <= width) return [
            top,
            bottom
        ];
    }
    // Names that cannot fit in two whole-word lines retain the existing two-line truncation.
    return null;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/tripTravel.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "addMyItem",
    ()=>addMyItem,
    "checkTravelInput",
    ()=>checkTravelInput,
    "cleanDetails",
    ()=>cleanDetails,
    "goingOnly",
    ()=>goingOnly,
    "inviteToItem",
    ()=>inviteToItem,
    "itineraryFor",
    ()=>itineraryFor,
    "myItems",
    ()=>myItems,
    "removeMyItem",
    ()=>removeMyItem,
    "respondToInvite",
    ()=>respondToInvite,
    "travelTitle",
    ()=>travelTitle,
    "updateMyItem",
    ()=>updateMyItem
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripItinerary$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/golfTripItinerary.ts [app-client] (ecmascript)");
;
function addMyItem(travel, item) {
    const created = {
        ...item,
        createdBy: travel.meId,
        source: "mine",
        optOutAllowed: true
    };
    return {
        ...travel,
        items: [
            ...travel.items,
            created
        ],
        participants: [
            ...travel.participants,
            {
                itemId: created.id,
                memberId: travel.meId,
                status: "going"
            }
        ]
    };
}
const isMine = (travel, item)=>item.createdBy === travel.meId && item.source === "mine";
function updateMyItem(travel, id, changes) {
    return {
        ...travel,
        items: travel.items.map((item)=>item.id === id && isMine(travel, item) ? {
                ...item,
                ...changes
            } : item)
    };
}
function removeMyItem(travel, id) {
    const item = travel.items.find((candidate)=>candidate.id === id);
    if (!item || !isMine(travel, item)) return travel;
    return {
        ...travel,
        items: travel.items.filter((candidate)=>candidate.id !== id),
        participants: travel.participants.filter((p)=>p.itemId !== id)
    };
}
function inviteToItem(travel, itemId, memberIds) {
    const item = travel.items.find((candidate)=>candidate.id === itemId);
    if (!item || !isMine(travel, item)) return travel;
    const statusOf = (memberId)=>travel.participants.find((p)=>p.itemId === itemId && p.memberId === memberId)?.status;
    const invitees = [
        ...new Set(memberIds)
    ].filter((id)=>id !== travel.meId && travel.members.some((m)=>m.id === id) && statusOf(id) !== "invited" && statusOf(id) !== "going");
    if (!invitees.length) return travel;
    const others = travel.participants.filter((p)=>!(p.itemId === itemId && invitees.includes(p.memberId)));
    return {
        ...travel,
        participants: [
            ...others,
            ...invitees.map((memberId)=>({
                    itemId,
                    memberId,
                    status: "invited"
                }))
        ]
    };
}
function respondToInvite(travel, itemId, answer) {
    const invited = (p)=>p.itemId === itemId && p.memberId === travel.meId && (p.status === "invited" || p.status === "going" || p.status === "declined");
    const item = travel.items.find((candidate)=>candidate.id === itemId);
    if (!item || item.source !== "mine" || item.createdBy === travel.meId || !travel.participants.some(invited)) return travel;
    const status = answer === "accept" ? "going" : "declined";
    return {
        ...travel,
        participants: travel.participants.map((p)=>invited(p) ? {
                ...p,
                status
            } : p)
    };
}
function myItems(travel) {
    return travel.items.filter((item)=>isMine(travel, item)).sort((a, b)=>a.startsAt.localeCompare(b.startsAt));
}
// ---------- Display ----------
const timeOf = (local)=>new Date(`${local}:00Z`).toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        timeZone: "UTC"
    });
function travelTitle(item) {
    const d = item.details;
    if (item.kind === "flight") return [
        `${d.flightNumber ?? ""}`.trim(),
        d.from && d.to ? `${d.from} → ${d.to}` : ""
    ].filter(Boolean).join(" · ") || "Flight";
    if (item.kind === "ride") return d.rideType === "rental" ? "Rental car" : d.from ? `Driving from ${d.from}` : "Driving";
    return d.name || (item.kind === "teeTime" ? "Tee time" : item.kind === "dining" ? "Dinner" : item.kind === "lodging" ? "Lodging" : "Plans");
}
function itineraryFor(travel, memberId = travel.meId) {
    const statusOf = new Map(travel.participants.filter((p)=>p.memberId === memberId && (p.status === "going" || p.status === "invited" || p.status === "declined")).map((p)=>[
            p.itemId,
            p.status
        ]));
    const entries = [];
    for (const item of travel.items){
        const status = statusOf.get(item.id);
        if (!status) continue;
        // Someone else's own booking I'm on = an invite (organizer items are assignments, not invites).
        const invitedBy = item.source === "mine" && item.createdBy !== memberId ? travel.members.find((m)=>m.id === item.createdBy)?.name ?? "" : undefined;
        if (invitedBy === undefined && status !== "going") continue;
        const start = entries.length;
        const d = item.details, title = travelTitle(item);
        if (item.kind === "flight") {
            entries.push({
                id: item.id,
                kind: "flight",
                title,
                startsAt: item.startsAt,
                ...item.endsAt ? {
                    endsAt: item.endsAt
                } : {},
                detail: [
                    d.airline,
                    item.endsAt && `Lands ${timeOf(item.endsAt)}`
                ].filter(Boolean).join(" · ") || undefined
            });
        } else if (item.kind === "lodging") {
            entries.push({
                id: `${item.id}:in`,
                kind: "lodging",
                title,
                startsAt: item.startsAt,
                detail: [
                    "Check-in",
                    d.place
                ].filter(Boolean).join(" · ")
            });
            if (item.endsAt) entries.push({
                id: `${item.id}:out`,
                kind: "lodging",
                title,
                startsAt: item.endsAt,
                detail: "Check-out"
            });
        } else if (item.kind === "ride") {
            const rental = d.rideType === "rental";
            entries.push({
                id: `${item.id}:start`,
                kind: "ride",
                title: rental ? "Rental car pickup" : title,
                startsAt: item.startsAt,
                detail: [
                    rental ? d.place || d.from : d.to && `To ${d.to}`,
                    d.seats ? `${d.seats} seat${d.seats === 1 ? "" : "s"}` : ""
                ].filter(Boolean).join(" · ") || undefined
            });
            if (item.endsAt) entries.push({
                id: `${item.id}:end`,
                kind: "ride",
                title: rental ? "Rental car return" : `${title} · Back`,
                startsAt: item.endsAt,
                detail: rental ? d.place || d.from : undefined
            });
        } else {
            entries.push({
                id: item.id,
                kind: item.kind,
                title,
                startsAt: item.startsAt,
                detail: [
                    d.place,
                    d.note
                ].filter(Boolean).join(" · ") || undefined
            });
        }
        if (invitedBy !== undefined) for(let i = start; i < entries.length; i++)entries[i] = {
            ...entries[i],
            invite: {
                itemId: item.id,
                from: invitedBy,
                status: status
            }
        };
    }
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripItinerary$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["sortItinerary"])(entries);
}
const goingOnly = (items)=>items.filter((item)=>!item.invite || item.invite.status === "going");
// ---------- Form checks ----------
const LOCAL_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const FLIGHT_NUMBER = /^[A-Z0-9]{2}\s?\d{1,4}[A-Z]?$/;
const AIRPORT = /^[A-Z]{3}$/;
function checkTravelInput(kind, details, startsAt, endsAt) {
    const problems = {};
    if (!LOCAL_TIME.test(startsAt)) problems.startsAt = "Pick a date and time.";
    if (endsAt && !LOCAL_TIME.test(endsAt)) problems.endsAt = "Pick a date and time.";
    else if (endsAt && LOCAL_TIME.test(startsAt) && endsAt <= startsAt) problems.endsAt = "Must be after the start.";
    if (kind === "flight") {
        if (!FLIGHT_NUMBER.test((details.flightNumber ?? "").toUpperCase().trim())) problems.flightNumber = "Like AA1234.";
        if (!AIRPORT.test((details.from ?? "").toUpperCase().trim())) problems.from = "3-letter airport code, like RDU.";
        if (!AIRPORT.test((details.to ?? "").toUpperCase().trim())) problems.to = "3-letter airport code, like PHX.";
    }
    if (kind === "ride" && details.seats !== undefined && (!Number.isInteger(details.seats) || details.seats < 0 || details.seats > 12)) problems.seats = "0 to 12 open seats.";
    if ((kind === "lodging" || kind === "other") && !(details.name ?? "").trim()) problems.name = kind === "lodging" ? "Where are you staying?" : "What is it?";
    if (kind === "ride" && details.rideType === "driving" && !(details.from ?? "").trim()) problems.from = "Where are you driving from?";
    return problems;
}
function cleanDetails(kind, details) {
    const text = (value)=>value?.trim() || undefined;
    if (kind === "flight") return {
        airline: text(details.airline),
        flightNumber: text(details.flightNumber)?.toUpperCase().replace(/\s+/, ""),
        from: text(details.from)?.toUpperCase(),
        to: text(details.to)?.toUpperCase()
    };
    if (kind === "ride") return {
        rideType: details.rideType ?? "driving",
        from: text(details.from),
        to: text(details.to),
        place: text(details.place),
        seats: details.seats
    };
    return {
        name: text(details.name),
        place: text(details.place),
        note: text(details.note)
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/profile/profileEdit.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Profile V1 forms (Finish profile setup, Edit profile): the shape checks shared by the screens and the route. The
 * database (supabase/profile_v1.sql) has the final say on usernames (uniqueness, reserved names) and lengths.
 * Only display name, username and bio are ever read from a request — nothing else about a profile is editable here.
 */ __turbopack_context__.s([
    "BIO_MAX",
    ()=>BIO_MAX,
    "NAME_MAX",
    ()=>NAME_MAX,
    "USERNAME_PATTERN",
    ()=>USERNAME_PATTERN,
    "USERNAME_RULE",
    ()=>USERNAME_RULE,
    "nameProblem",
    ()=>nameProblem,
    "profileEditFromBody",
    ()=>profileEditFromBody,
    "profileHref",
    ()=>profileHref,
    "profileSetupFromBody",
    ()=>profileSetupFromBody,
    "usernameProblem",
    ()=>usernameProblem
]);
const USERNAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_.]{2,29}$/;
const USERNAME_RULE = "3–30 letters, numbers, _ or . — starting with a letter or number.";
const NAME_MAX = 60;
const BIO_MAX = 1000;
const record = (body)=>body && typeof body === "object" && !Array.isArray(body) ? body : null;
function usernameProblem(username) {
    return USERNAME_PATTERN.test(username) ? null : `Usernames are ${USERNAME_RULE}`;
}
function nameProblem(name) {
    return name.trim().length >= 1 && name.trim().length <= NAME_MAX ? null : `Your name needs 1–${NAME_MAX} characters.`;
}
function profileSetupFromBody(body) {
    const r = record(body);
    if (!r) return {
        ok: false,
        field: "body",
        error: "Fill in your name and a username."
    };
    const displayName = typeof r.displayName === "string" ? r.displayName.trim() : "";
    const username = typeof r.username === "string" ? r.username.trim() : "";
    const problem = nameProblem(displayName);
    if (problem) return {
        ok: false,
        field: "displayName",
        error: problem
    };
    const usernameIssue = usernameProblem(username);
    if (usernameIssue) return {
        ok: false,
        field: "username",
        error: usernameIssue
    };
    return {
        ok: true,
        input: {
            displayName,
            username
        }
    };
}
function profileEditFromBody(body) {
    const r = record(body);
    if (!r) return {
        ok: false,
        field: "body",
        error: "Nothing to save."
    };
    const input = {};
    if (r.displayName !== undefined) {
        if (typeof r.displayName !== "string" || nameProblem(r.displayName)) return {
            ok: false,
            field: "displayName",
            error: nameProblem(String(r.displayName ?? "")) ?? "Your name needs 1–60 characters."
        };
        input.displayName = r.displayName.trim();
    }
    if (r.username !== undefined) {
        const username = typeof r.username === "string" ? r.username.trim() : "";
        const problem = usernameProblem(username);
        if (problem) return {
            ok: false,
            field: "username",
            error: problem
        };
        input.username = username;
    }
    if (r.bio !== undefined) {
        if (typeof r.bio !== "string" || r.bio.length > BIO_MAX) return {
            ok: false,
            field: "bio",
            error: `Bios are ${BIO_MAX} characters at most.`
        };
        input.bio = r.bio.trim();
    }
    if (!Object.keys(input).length) return {
        ok: false,
        field: "body",
        error: "Nothing to save."
    };
    return {
        ok: true,
        input
    };
}
function profileHref(username) {
    return username && username.trim() ? `/profile/${encodeURIComponent(username.trim())}` : null;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/profile/roundStats.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "roundStats",
    ()=>roundStats
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/whs.ts [app-client] (ecmascript)");
;
const round1 = (n)=>Math.round(n * 10) / 10;
const pct = (part, whole)=>whole ? Math.round(part / whole * 100) : 0;
function roundStats(rounds) {
    if (!rounds.length) return null;
    const newestFirst = [
        ...rounds
    ].sort((a, b)=>b.datePlayed.localeCompare(a.datePlayed) || b.id.localeCompare(a.id));
    const eighteens = newestFirst.filter((r)=>r.holesPlayed === 18);
    const nines = newestFirst.filter((r)=>r.holesPlayed === 9);
    const counting = newestFirst.filter((r)=>r.countsForHandicap && r.differential !== null).map((r)=>r.differential);
    const fullCards = eighteens.filter((r)=>r.holes.length === 18 && r.holes.every((h)=>Number.isInteger(h.par) && Number.isInteger(h.strokes)));
    const capped = fullCards.map((r)=>r.holes.reduce((s, h)=>s + Math.min(h.strokes, h.par + 2), 0));
    const best = eighteens.reduce((low, r)=>!low || r.total < low.total ? r : low, null);
    const holes = newestFirst.flatMap((r)=>{
        const legacy = r.source === "legacy";
        const fairwaysTracked = legacy && r.holes.some((h)=>h.fairway);
        const greensTracked = legacy && r.holes.some((h)=>h.green);
        return r.holes.filter((h)=>Number.isInteger(h.par) && Number.isInteger(h.strokes)).map((h)=>({
                ...h,
                fairway: h.fairway ?? (fairwaysTracked && h.par !== 3 ? "miss" : null),
                green: h.green ?? (greensTracked ? "miss" : null)
            }));
    });
    // Scoring mix per 18 holes.
    const mix = {
        eagles: 0,
        birdies: 0,
        pars: 0,
        bogeys: 0,
        doubles: 0
    };
    for (const h of holes){
        const d = h.strokes - h.par;
        if (d <= -2) mix.eagles++;
        else if (d === -1) mix.birdies++;
        else if (d === 0) mix.pars++;
        else if (d === 1) mix.bogeys++;
        else mix.doubles++;
    }
    const per18 = (n)=>round1(n / holes.length * 18);
    const byPar = [
        3,
        4,
        5
    ].flatMap((par)=>{
        const these = holes.filter((h)=>h.par === par);
        if (!these.length) return [];
        const average = these.reduce((s, h)=>s + h.strokes, 0) / these.length;
        return [
            {
                par,
                holes: these.length,
                average: Math.round(average * 100) / 100,
                overPar: Math.round((average - par) * 100) / 100
            }
        ];
    });
    const putted = holes.filter((h)=>h.putts !== null && h.putts !== undefined);
    const driven = holes.filter((h)=>h.par !== 3 && h.fairway);
    const approached = holes.filter((h)=>h.green);
    const missedGreens = approached.filter((h)=>h.green !== "center");
    const byCourse = new Map();
    for (const r of newestFirst){
        const entry = byCourse.get(r.course.name) ?? {
            rounds: 0,
            best: null
        };
        entry.rounds++;
        if (r.holesPlayed === 18) entry.best = entry.best === null ? r.total : Math.min(entry.best, r.total);
        byCourse.set(r.course.name, entry);
    }
    return {
        rounds: rounds.length,
        eighteens: eighteens.length,
        nines: nines.length,
        average18: eighteens.length ? round1(eighteens.reduce((s, r)=>s + r.total, 0) / eighteens.length) : null,
        adjustedAverage18: capped.length ? round1(capped.reduce((s, n)=>s + n, 0) / capped.length) : null,
        best18: best ? {
            total: best.total,
            course: best.course.name,
            date: best.datePlayed
        } : null,
        average9: nines.length ? round1(nines.reduce((s, r)=>s + r.total, 0) / nines.length) : null,
        handicapIndex: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["calculateHandicapIndex"])(counting.slice(0, 20)),
        lowIndex: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["calculateLowIndex"])([
            ...counting
        ].reverse()),
        countingRounds: counting.length,
        trend: newestFirst.flatMap((r)=>{
            if (r.holes.length !== r.holesPlayed || r.holes.some((h)=>!Number.isInteger(h.par))) return [];
            return [
                {
                    date: r.datePlayed,
                    total: r.total,
                    course: r.course.name,
                    toPar: r.total - r.holes.reduce((s, h)=>s + h.par, 0),
                    holes: r.holesPlayed
                }
            ];
        }).slice(0, 20).reverse(),
        scoring: holes.length ? {
            holes: holes.length,
            eagles: per18(mix.eagles),
            birdies: per18(mix.birdies),
            pars: per18(mix.pars),
            bogeys: per18(mix.bogeys),
            doubles: per18(mix.doubles),
            birdiePct: pct(mix.eagles + mix.birdies, holes.length),
            parOrBetterPct: pct(mix.eagles + mix.birdies + mix.pars, holes.length),
            doublePct: pct(mix.doubles, holes.length)
        } : null,
        byPar,
        putting: putted.length ? {
            holes: putted.length,
            perRound: round1(putted.reduce((s, h)=>s + h.putts, 0) / putted.length * 18),
            threePuttPct: pct(putted.filter((h)=>h.putts >= 3).length, putted.length),
            onePuttPct: pct(putted.filter((h)=>h.putts === 1).length, putted.length)
        } : null,
        driving: driven.length ? (()=>{
            const aimed = driven.filter((h)=>h.fairway !== "center" && h.fairway !== "miss");
            return {
                holes: driven.length,
                fairwayPct: pct(driven.filter((h)=>h.fairway === "center").length, driven.length),
                missLeftPct: aimed.length ? pct(aimed.filter((h)=>h.fairway === "left").length, aimed.length) : null,
                missRightPct: aimed.length ? pct(aimed.filter((h)=>h.fairway === "right").length, aimed.length) : null
            };
        })() : null,
        approach: approached.length ? {
            holes: approached.length,
            girPct: pct(approached.filter((h)=>h.green === "center").length, approached.length)
        } : null,
        scrambling: missedGreens.length ? {
            chances: missedGreens.length,
            pct: pct(missedGreens.filter((h)=>h.strokes <= h.par).length, missedGreens.length)
        } : null,
        courses: [
            ...byCourse.entries()
        ].map(([name, v])=>({
                name,
                ...v
            })).sort((a, b)=>b.rounds - a.rounds || (a.best ?? 999) - (b.best ?? 999)).slice(0, 3)
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/supabase/client.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "createSupabaseBrowserClient",
    ()=>createSupabaseBrowserClient
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = /*#__PURE__*/ __turbopack_context__.i("[project]/node_modules/next/dist/build/polyfills/process.js [app-client] (ecmascript)");
// lib/supabase/client.ts
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$ssr$2f$dist$2f$module$2f$createBrowserClient$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@supabase/ssr/dist/module/createBrowserClient.js [app-client] (ecmascript)");
;
function createSupabaseBrowserClient() {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$ssr$2f$dist$2f$module$2f$createBrowserClient$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["createBrowserClient"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].env.NEXT_PUBLIC_SUPABASE_URL, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
]);

//# sourceMappingURL=lib_1n-k66k._.js.map