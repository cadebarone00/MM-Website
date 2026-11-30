module.exports = [
"[externals]/next/dist/shared/lib/no-fallback-error.external.js [external] (next/dist/shared/lib/no-fallback-error.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/shared/lib/no-fallback-error.external.js", () => require("next/dist/shared/lib/no-fallback-error.external.js"));

module.exports = mod;
}),
"[externals]/node:fs [external] (node:fs, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("node:fs", () => require("node:fs"));

module.exports = mod;
}),
"[externals]/node:path [external] (node:path, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("node:path", () => require("node:path"));

module.exports = mod;
}),
"[project]/app/apple-icon.png (static in ecmascript, tag client)", ((__turbopack_context__) => {

__turbopack_context__.v("/_next/static/media/apple-icon.3ed06ue8sqwo8.png" + (globalThis["NEXT_CLIENT_ASSET_SUFFIX"] || ''));}),
"[project]/app/apple-icon.png.mjs { IMAGE => \"[project]/app/apple-icon.png (static in ecmascript, tag client)\" } [app-rsc] (structured image object, ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$apple$2d$icon$2e$png__$28$static__in__ecmascript$2c$__tag__client$29$__ = __turbopack_context__.i("[project]/app/apple-icon.png (static in ecmascript, tag client)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$apple$2d$icon$2e$png__$28$static__in__ecmascript$2c$__tag__client$29$__["default"],
    width: 180,
    height: 180
};
}),
"[project]/app/dev-iphone/page.tsx [app-rsc] (ecmascript)", ((__turbopack_context__, module, exports) => {

var e = new Error("Could not parse module '[project]/app/dev-iphone/page.tsx', file not found");
e.code = 'MODULE_UNPARSABLE';
throw e;
}),
"[project]/app/dev-iphone/page.tsx [app-rsc] (ecmascript, Next.js Server Component)", (function(__turbopack_context__){

__turbopack_context__.n(__turbopack_context__.i("[project]/app/dev-iphone/page.tsx [app-rsc] (ecmascript)"));
}),
"[project]/app/favicon.ico (static in ecmascript, tag client)", ((__turbopack_context__) => {

__turbopack_context__.v("/_next/static/media/favicon.31-u48w--4_4h.ico" + (globalThis["NEXT_CLIENT_ASSET_SUFFIX"] || ''));}),
"[project]/app/favicon.ico.mjs { IMAGE => \"[project]/app/favicon.ico (static in ecmascript, tag client)\" } [app-rsc] (structured image object, ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$favicon$2e$ico__$28$static__in__ecmascript$2c$__tag__client$29$__ = __turbopack_context__.i("[project]/app/favicon.ico (static in ecmascript, tag client)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$favicon$2e$ico__$28$static__in__ecmascript$2c$__tag__client$29$__["default"],
    width: 48,
    height: 48
};
}),
"[project]/app/icon.png (static in ecmascript, tag client)", ((__turbopack_context__) => {

__turbopack_context__.v("/_next/static/media/icon.2cfniqd2tpx15.png" + (globalThis["NEXT_CLIENT_ASSET_SUFFIX"] || ''));}),
"[project]/app/icon.png.mjs { IMAGE => \"[project]/app/icon.png (static in ecmascript, tag client)\" } [app-rsc] (structured image object, ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$icon$2e$png__$28$static__in__ecmascript$2c$__tag__client$29$__ = __turbopack_context__.i("[project]/app/icon.png (static in ecmascript, tag client)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$icon$2e$png__$28$static__in__ecmascript$2c$__tag__client$29$__["default"],
    width: 64,
    height: 64
};
}),
"[project]/lib/account/onboardingFlag.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Pending accounts Phase 6: the real sign-up / onboarding screens (/start/*, /onboarding/*) and the code check
 * (POST /api/auth/verify-code) exist only when MAROON_V2_ONBOARDING is exactly "on". OFF by default — the registration
 * flow is not open to the public until the legal review of the age-screen order is done (project_specs.md §13).
 */ __turbopack_context__.s([
    "onboardingEnabled",
    ()=>onboardingEnabled
]);
const onboardingEnabled = ()=>process.env.MAROON_V2_ONBOARDING === "on";
}),
"[project]/lib/data/stats/careerColumns.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "CAREER_STAT_COLUMNS",
    ()=>CAREER_STAT_COLUMNS,
    "fmtMoney",
    ()=>fmtMoney,
    "fmtNum",
    ()=>fmtNum,
    "fmtPct",
    ()=>fmtPct,
    "sumIfAny",
    ()=>sumIfAny
]);
const fmtNum = (v)=>v.toLocaleString("en-US", {
        maximumFractionDigits: 2
    });
const fmtPct = (v)=>`${v}%`;
const fmtMoney = (v)=>`$${v.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
function sumIfAny(values) {
    const present = values.filter((v)=>v != null);
    return present.length > 0 ? present.reduce((a, b)=>a + b, 0) : undefined;
}
const num = (pick)=>(s)=>{
        const v = pick(s);
        return v != null ? fmtNum(v) : null;
    };
const pct = (pick)=>(s)=>{
        const v = pick(s);
        return v != null ? fmtPct(v) : null;
    };
const sum = (pick, format = String)=>(years)=>{
        const t = sumIfAny(years.map(pick));
        return t != null ? format(t) : null;
    };
/** "12 (25%)": a count with its rate. */ const countWithPct = (split)=>split?.total != null ? `${split.total}${split.pct != null ? ` (${fmtPct(split.pct)})` : ""}` : null;
/** "25% (3)": a rate with its count. */ const pctWithCount = (split)=>split?.pct != null ? `${fmtPct(split.pct)}${split.total != null ? ` (${split.total})` : ""}` : null;
const CAREER_STAT_COLUMNS = [
    {
        label: "Scoring Average",
        value: num((s)=>s.scoringAverage)
    },
    {
        label: "Team Points Won",
        value: num((s)=>s.teamPointsWon),
        total: sum((s)=>s.teamPointsWon, fmtNum)
    },
    {
        label: "Total Earned",
        value: (s)=>s.totalEarned != null ? fmtMoney(s.totalEarned) : null,
        total: sum((s)=>s.totalEarned, fmtMoney)
    },
    {
        label: "Total Skins",
        value: (s)=>s.totalSkins != null ? String(s.totalSkins) : null,
        total: sum((s)=>s.totalSkins)
    },
    {
        label: "Putting Average",
        value: num((s)=>s.puttingAverage)
    },
    {
        label: "Avg. Putts / Hole",
        value: num((s)=>s.avgPuttsPerHole)
    },
    {
        label: "Par 3 Avg.",
        value: num((s)=>s.par3Avg)
    },
    {
        label: "Par 4 Avg.",
        value: num((s)=>s.par4Avg)
    },
    {
        label: "Par 5 Avg.",
        value: num((s)=>s.par5Avg)
    },
    {
        label: "GIR %",
        value: pct((s)=>s.girPct)
    },
    {
        label: "FIR %",
        value: pct((s)=>s.firPct)
    },
    {
        label: "Total 1-Putts",
        value: (s)=>countWithPct(s.oneJacks),
        total: sum((s)=>s.oneJacks?.total)
    },
    {
        label: "Total 3+ Putts",
        value: (s)=>countWithPct(s.threePlusPutts) ?? (s.threePlusPutts?.pct != null ? fmtPct(s.threePlusPutts.pct) : null),
        total: sum((s)=>s.threePlusPutts?.total)
    },
    {
        label: "Up & Down %",
        value: (s)=>pctWithCount(s.upAndDown)
    },
    {
        label: "Total Birdie-or-Better",
        value: (s)=>s.birdieOrBetter != null ? String(s.birdieOrBetter) : null,
        total: sum((s)=>s.birdieOrBetter)
    },
    {
        label: "Total Double-or-Worse",
        value: (s)=>s.doubleOrWorse != null ? String(s.doubleOrWorse) : null,
        total: sum((s)=>s.doubleOrWorse)
    },
    {
        label: "Bounce Back %",
        value: (s)=>pctWithCount(s.bounceBack)
    },
    {
        label: "Fall Off %",
        value: (s)=>pctWithCount(s.fallOff)
    },
    {
        label: "Strokes Gained: Total",
        value: num((s)=>s.strokesGained?.total)
    },
    {
        label: "Strokes Gained: Off Tee",
        value: num((s)=>s.strokesGained?.offTee)
    },
    {
        label: "Strokes Gained: Approach",
        value: num((s)=>s.strokesGained?.approach)
    },
    {
        label: "Strokes Gained: Around Green",
        value: num((s)=>s.strokesGained?.aroundGreen)
    },
    {
        label: "Strokes Gained: Putting",
        value: num((s)=>s.strokesGained?.putting)
    }
];
}),
"[project]/lib/dev/authScreens.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "AUTH_SCREENS",
    ()=>AUTH_SCREENS,
    "signUpProgress",
    ()=>signUpProgress
]);
/** The sign-up path, in order. The bar at the top of each step fills to (its place ÷ how many there are), so on the
 * 7th of 8 it's 87.5% full. Add or remove a step here and every bar adjusts. */ // Same order as the real app (lib/account/onboardingRoutes.ts PROGRESS): the code before the password (2026-11-20), birthday after Name.
const SIGN_UP_STEPS = [
    "sign-up",
    "verification-code",
    "password",
    "name-username",
    "age-check",
    "photo",
    "settings",
    "profile-created"
];
function signUpProgress(slug) {
    return `${(SIGN_UP_STEPS.indexOf(slug) + 1) / SIGN_UP_STEPS.length * 100}%`;
}
const AUTH_SCREENS = [
    [
        "welcome",
        "Welcome: Sign up or Log in"
    ],
    [
        "sign-up",
        "Sign up"
    ],
    [
        "verification-code",
        "Verification code"
    ],
    [
        "link-result",
        "Link confirmed / expired"
    ],
    [
        "password",
        "Create password"
    ],
    [
        "name-username",
        "Name + username"
    ],
    [
        "age-check",
        "Birthday (age check)"
    ],
    [
        "photo",
        "Profile photo"
    ],
    [
        "settings",
        "Settings: profile privacy + notifications"
    ],
    [
        "profile-created",
        "Profile created"
    ],
    [
        "sign-in",
        "Log in"
    ],
    [
        "forgot-password",
        "Forgot password"
    ],
    [
        "reset-code",
        "Reset password code"
    ],
    [
        "reset-password",
        "Reset password"
    ],
    [
        "terms",
        "Terms of Service"
    ],
    [
        "privacy",
        "Privacy Policy"
    ],
    [
        "apple",
        "Sign in with Apple"
    ],
    [
        "google",
        "Sign in with Google"
    ]
];
}),
"[project]/lib/dev/devAccounts.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/** DEV ONLY: mock accounts for the player-rounds preview. Alex isn't on the trip (tests Private for strangers). */ __turbopack_context__.s([
    "DEFAULT_DEV_ACCOUNT",
    ()=>DEFAULT_DEV_ACCOUNT,
    "DEV_ACCOUNTS",
    ()=>DEV_ACCOUNTS,
    "devAccount",
    ()=>devAccount,
    "devPlayTogether",
    ()=>devPlayTogether
]);
const DEV_ACCOUNTS = [
    {
        id: "dev-cade",
        name: "Cade Barone",
        onTrip: true
    },
    {
        id: "dev-jake",
        name: "Jake Parker",
        onTrip: true
    },
    {
        id: "dev-mike",
        name: "Mike Chen",
        onTrip: true
    },
    {
        id: "dev-alex",
        name: "Alex Rivera",
        onTrip: false
    }
];
const DEFAULT_DEV_ACCOUNT = "dev-cade";
const devAccount = (id)=>DEV_ACCOUNTS.find((account)=>account.id === id) ?? DEV_ACCOUNTS[0];
const devPlayTogether = (a, b)=>devAccount(a).onTrip && devAccount(b).onTrip;
}),
"[project]/lib/dev/draftSim.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * DEV ONLY: the simulator's Home → Team Draft and Home → Match Selection sub-pages. Each Conditional sets one of these
 * keys; draftSimFixture turns them into the sample team draft, roster and match round that Home's draft card and the
 * two rooms show. Pure data (no React, no storage), safe to import anywhere. Nothing here is ever saved.
 */ __turbopack_context__.s([
    "DRAFT_SIM_DEFAULTS",
    ()=>DRAFT_SIM_DEFAULTS,
    "DRAFT_SIM_KINDS",
    ()=>DRAFT_SIM_KINDS,
    "DRAFT_WHENS",
    ()=>DRAFT_WHENS,
    "MATCH_SEL_PER_TEAM",
    ()=>MATCH_SEL_PER_TEAM,
    "MATCH_SEL_TYPES",
    ()=>MATCH_SEL_TYPES,
    "TEAM_DRAFT_PAGE_COUNTS",
    ()=>TEAM_DRAFT_PAGE_COUNTS,
    "TEAM_DRAFT_PICKED",
    ()=>TEAM_DRAFT_PICKED,
    "TEAM_DRAFT_PLAYER_COUNTS",
    ()=>TEAM_DRAFT_PLAYER_COUNTS,
    "TEAM_DRAFT_TYPES",
    ()=>TEAM_DRAFT_TYPES,
    "draftSimFixture",
    ()=>draftSimFixture,
    "sampleStats",
    ()=>sampleStats,
    "validDraftSim",
    ()=>validDraftSim
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/teamDraft.ts [app-rsc] (ecmascript)");
;
const DRAFT_SIM_KINDS = [
    "off",
    "team",
    "match"
];
const DRAFT_WHENS = [
    "unset",
    "countdown",
    "reached"
];
const TEAM_DRAFT_TYPES = [
    "2 Teams",
    "Pairs",
    "3-Ball",
    "4-Ball"
];
const TEAM_DRAFT_PLAYER_COUNTS = [
    4,
    6,
    7,
    8,
    9,
    10,
    12,
    15,
    16,
    24,
    32
];
const TEAM_DRAFT_PAGE_COUNTS = {
    "2 Teams": [
        4,
        7,
        8,
        12,
        16
    ],
    Pairs: [
        4,
        7,
        8,
        12,
        16
    ],
    "3-Ball": [
        6,
        9,
        10,
        12,
        24
    ],
    "4-Ball": [
        8,
        10,
        12,
        16,
        32
    ]
};
const TEAM_DRAFT_PICKED = [
    "none",
    "half",
    "all"
];
const MATCH_SEL_TYPES = [
    "Response",
    "Ranks",
    "Randomized"
];
const MATCH_SEL_PER_TEAM = [
    "2",
    "4",
    "6",
    "8",
    "5v4"
];
const DRAFT_SIM_DEFAULTS = {
    draftWhen: "countdown",
    draftRoom: "closed",
    teamDraftType: "2 Teams",
    teamDraftMethod: "Captain's Picks",
    teamDraftOrder: "Snake",
    teamDraftPlayers: 8,
    teamDraftPicked: "none",
    matchSelType: "Response",
    matchSelFormat: "singles",
    matchSelPerTeam: "4",
    matchSelLocked: false,
    draftViewer: "organizer"
};
function validDraftSim(state) {
    const allowed = [
        [
            "draftSim",
            DRAFT_SIM_KINDS
        ],
        [
            "draftWhen",
            DRAFT_WHENS
        ],
        [
            "draftRoom",
            [
                "closed",
                "open"
            ]
        ],
        [
            "teamDraftType",
            TEAM_DRAFT_TYPES
        ],
        [
            "teamDraftMethod",
            [
                "Captain's Picks",
                "Duck Race"
            ]
        ],
        [
            "teamDraftOrder",
            [
                "Snake",
                "Straight"
            ]
        ],
        [
            "teamDraftPlayers",
            TEAM_DRAFT_PLAYER_COUNTS
        ],
        [
            "teamDraftPicked",
            TEAM_DRAFT_PICKED
        ],
        [
            "matchSelType",
            MATCH_SEL_TYPES
        ],
        [
            "matchSelFormat",
            [
                "singles",
                "pairs"
            ]
        ],
        [
            "matchSelPerTeam",
            MATCH_SEL_PER_TEAM
        ],
        [
            "matchSelLocked",
            [
                true,
                false
            ]
        ],
        [
            "draftViewer",
            [
                "organizer",
                "player"
            ]
        ]
    ];
    return allowed.every(([key, values])=>state[key] === undefined || values.includes(state[key]));
}
const NAMES = [
    "Alex Morgan",
    "Jordan Reed",
    "Sam Taylor",
    "Casey Brooks",
    "Riley Parker",
    "Jamie Hayes",
    "Drew Carter",
    "Morgan Lee",
    "Taylor Quinn",
    "Avery Cole",
    "Parker Shaw",
    "Quinn Ellis",
    "Reese Grant",
    "Blake Turner",
    "Hayden Price",
    "Rowan Fox",
    "Emery Lane",
    "Finley Ross",
    "Harper Wade",
    "Jesse Kim",
    "Kendall Hart",
    "Logan Pierce",
    "Micah Dunn",
    "Noel Bishop",
    "Oakley Banks",
    "Peyton Rhodes",
    "Sage Whitman",
    "Tatum Cross",
    "Wren Holloway",
    "Arden Blake",
    "Bailey Knox",
    "Cameron Vale"
];
function sampleStats(handicap, index) {
    const r1 = (value)=>Math.round(value * 10) / 10;
    const average = r1(72 + handicap * 1.05 + index % 3 * 0.4);
    return {
        average,
        adjusted: r1(average - 1 - handicap * 0.12),
        ppg: r1(Math.max(0.2, 1.8 - handicap * 0.07 + index % 2 * 0.1)),
        fairwayPct: Math.max(20, 68 - handicap * 1.6),
        girPct: Math.max(8, 62 - handicap * 2.4),
        birdiesPerRound: r1(Math.max(0.1, 3.4 - handicap * 0.17))
    };
}
/** "YYYY-MM-DDTHH:mm[:ss]" moved by `seconds` → "YYYY-MM-DDTHH:mm:ss" (trip wall time, no time zone). */ function shift(stamp, seconds) {
    return new Date(Date.parse(`${stamp.length === 16 ? `${stamp}:00` : stamp}Z`) + seconds * 1000).toISOString().slice(0, 19);
}
/** The draft's date + time for a "when" choice, measured from `now`. */ function at(when, now) {
    if (when === "unset") return {
        date: "",
        time: ""
    };
    const stamp = shift(now, when === "reached" ? -60 : 26 * 3600);
    return {
        date: stamp.slice(0, 10),
        time: stamp.slice(11, 16)
    };
}
function draftSimFixture(state, now) {
    if (!state.draftSim || state.draftSim === "off") return null;
    const s = {
        ...DRAFT_SIM_DEFAULTS,
        ...state
    };
    const key = JSON.stringify([
        s.draftSim,
        s.draftWhen,
        s.teamDraftType,
        s.teamDraftMethod,
        s.teamDraftOrder,
        s.teamDraftPlayers,
        s.teamDraftPicked,
        s.matchSelType,
        s.matchSelFormat,
        s.matchSelPerTeam,
        s.matchSelLocked
    ]);
    const roomKey = s.draftRoom === "open" ? key : null;
    if (s.draftSim === "team") {
        // Pairs / 3-Ball / 4-Ball: the first player of each team is its captain. Then "half" / "all" of the open spots are
        // filled in real draft order (Snake or Straight), so whose turn it is matches what the room expects.
        const size = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["teamDraftSize"])(s.teamDraftType);
        const teams = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["teamDraftTeamCount"])(s.teamDraftType, s.teamDraftPlayers);
        const on = Array.from({
            length: s.teamDraftPlayers
        }, (_, index)=>size && index < teams ? index : undefined);
        const start = Array.from({
            length: teams
        }, ()=>size ? 1 : 0);
        const open = size ? teams * size - teams : s.teamDraftPlayers;
        const toPick = s.teamDraftPicked === "all" ? open : s.teamDraftPicked === "half" ? Math.floor(open / 2) : 0;
        const counts = [
            ...start
        ];
        for(let pick = 0, next = size ? teams : 0; pick < toPick && next < s.teamDraftPlayers; pick++, next++){
            const team = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["teamDraftTurn"])(s.teamDraftOrder, counts, start, size ?? Infinity);
            if (team === null) break;
            on[next] = team;
            counts[team]++;
        }
        // Every third sample player has a Private profile, the rest Public (their box opens the matching sample profile).
        const players = NAMES.slice(0, s.teamDraftPlayers).map((name, index)=>({
                name,
                handicap: 4 + index,
                stats: sampleStats(4 + index, index),
                profileHref: index % 3 === 2 ? "/dev/profile?view=private" : "/dev/profile?view=public",
                ...on[index] !== undefined ? size ? {
                    teamIndex: on[index],
                    captain: index < teams
                } : {
                    team: on[index] ? "B" : "A"
                } : {}
            }));
        return {
            team: {
                teamType: s.teamDraftType,
                selection: "Draft",
                ...at(s.draftWhen, now),
                type: s.teamDraftOrder,
                method: s.teamDraftMethod
            },
            players,
            roomKey,
            sampleKey: key,
            viewer: s.draftViewer,
            matchRounds: [],
            // Match Selection is for 2 Teams only.
            matchPlayers: size ? [] : players.flatMap((player, index)=>player.team ? [
                    {
                        id: String(index),
                        name: player.name,
                        handicap: player.handicap,
                        team: player.team
                    }
                ] : [])
        };
    }
    // Match Selection: the team draft is already done (2 hours ago), so both teams are set.
    const [sizeA, sizeB] = s.matchSelPerTeam === "5v4" ? [
        5,
        4
    ] : [
        Number(s.matchSelPerTeam),
        Number(s.matchSelPerTeam)
    ];
    const players = NAMES.slice(0, sizeA + sizeB).map((name, index)=>({
            name,
            handicap: 4 + index,
            team: index < sizeA ? "A" : "B"
        }));
    const perSide = s.matchSelFormat === "pairs" ? 2 : 1;
    const { date, time } = at(s.draftWhen, now);
    const teamAt = shift(now, -2 * 3600);
    return {
        team: {
            teamType: "2 Teams",
            selection: "Draft",
            date: teamAt.slice(0, 10),
            time: teamAt.slice(11, 16),
            type: "Snake",
            method: "Captain's Picks"
        },
        players,
        roomKey,
        sampleKey: key,
        viewer: s.draftViewer,
        matchPlayers: players.map((player, index)=>({
                id: String(index),
                ...player
            })),
        matchRounds: [
            {
                key: "sim-match-" + s.matchSelType + "-" + s.matchSelFormat + "-" + s.matchSelPerTeam + (s.matchSelLocked ? "-locked" : ""),
                number: 2,
                course: "Troon North · Monument",
                format: perSide === 2 ? "Fourball" : "Singles",
                perSide,
                matches: Math.floor(Math.min(sizeA, sizeB) / perSide),
                type: s.matchSelType,
                rankMinutes: 10,
                putForwardMinutes: 10,
                responseMinutes: 10,
                // Sample tee times: a group every 10 minutes from 8:00.
                teeTimes: Array.from({
                    length: 8
                }, (_, group)=>`0${8 + Math.floor(group / 6)}:${String(group % 6 * 10).padStart(2, "0")}`),
                date,
                time,
                when: date ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["draftWhenLabel"])(date, time) : "Draft date not set yet",
                locked: s.matchSelLocked
            }
        ]
    };
}
}),
"[project]/lib/dev/highlightScenarios.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "DEFAULT_HIGHLIGHT_SIM",
    ()=>DEFAULT_HIGHLIGHT_SIM,
    "DELIVERY_STATES",
    ()=>DELIVERY_STATES,
    "DETECTION_FIXTURE_IDS",
    ()=>DETECTION_FIXTURE_IDS,
    "SCENARIOS",
    ()=>SCENARIOS,
    "SIM_ITEMS",
    ()=>SIM_ITEMS,
    "SIM_MEMBERS",
    ()=>SIM_MEMBERS,
    "SIM_ROUNDS",
    ()=>SIM_ROUNDS,
    "SIM_TRIP",
    ()=>SIM_TRIP,
    "SNAPSHOT",
    ()=>SNAPSHOT,
    "VARIATION_CHOICES",
    ()=>VARIATION_CHOICES,
    "parseHighlightSim",
    ()=>parseHighlightSim,
    "previewNotes",
    ()=>previewNotes,
    "simulate",
    ()=>simulate,
    "simulatedInbox",
    ()=>simulatedInbox,
    "toAppNotification",
    ()=>toAppNotification
]);
/**
 * DEV ONLY: the Highlights scenarios for the simulator's existing Notifications group (spec: "Highlights Phase H4.5 + H5A").
 * Fixtures: a sample trip (the people, teams and tee groups the Notifications previews already use), its itinerary and
 * the rule config from lib/dev/highlightsSnapshot.json (a snapshot of the Google Sheet export — not published, not what
 * production reads). Decisions and rendering use the real engine (lib/highlights/engine), never a mock copy of it.
 * Flight / ride statuses exist only where a fixture states them explicitly; nothing assumes live airline or ride data.
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$highlightsSnapshot$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/highlightsSnapshot.json.[json].cjs [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$metadata$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/metadata.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$competition$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/engine/competition.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$preferences$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/engine/preferences.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$evaluate$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/engine/evaluate.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$values$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/engine/values.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$delivery$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/engine/delivery.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$selection$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/engine/selection.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$audience$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/engine/audience.ts [app-rsc] (ecmascript)");
;
;
;
;
;
;
;
;
;
const SNAPSHOT = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$highlightsSnapshot$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"];
const SIM_TRIP = {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Desert Classic",
    timeZone: "America/Los_Angeles"
};
const SIM_MEMBERS = [
    {
        id: "cade",
        name: "Cade Barone",
        team: "Maroon",
        group: 1
    },
    {
        id: "cam",
        name: "Cam Latto",
        team: "Maroon",
        group: 1
    },
    {
        id: "collin",
        name: "Collin Ross",
        team: "White",
        group: 1
    },
    {
        id: "mike",
        name: "Mike Chen",
        team: "White",
        group: 1
    },
    {
        id: "jake",
        name: "Jake Parker",
        team: "Maroon",
        group: 2
    },
    {
        id: "pete",
        name: "Pete Peabody",
        team: "Maroon",
        group: 2
    },
    {
        id: "alex",
        name: "Alex Rivera",
        team: "White",
        group: 2
    },
    {
        id: "luke",
        name: "Luke Sherrell",
        team: "White",
        group: 2
    }
];
const MEMBER_IDS = SIM_MEMBERS.map((m)=>m.id);
const member = (id)=>SIM_MEMBERS.find((m)=>m.id === id);
const first = (id)=>member(id).name.split(" ")[0];
const SIM_ROUNDS = [
    {
        round: 1,
        course: "Mission Hills (Dinah Shore)",
        startsAt: "2026-10-15T08:00"
    },
    {
        round: 2,
        course: "PGA West Stadium",
        startsAt: "2026-10-16T14:10"
    },
    {
        round: 3,
        course: "PGA West Nicklaus",
        startsAt: "2026-10-17T09:00"
    }
];
const SIM_ITEMS = {
    flight: {
        title: "AA 1234 to Palm Springs",
        startsAt: "2026-10-15T07:30",
        travelers: [
            "cade",
            "cam",
            "jake"
        ],
        values: {
            "Flight Number": "AA 1234",
            Destination: "Palm Springs",
            Time: "7:30 AM"
        }
    },
    pickup: {
        title: "Airport pickup",
        startsAt: "2026-10-15T10:00",
        travelers: [
            "cade",
            "cam",
            "jake"
        ],
        driver: "pete",
        values: {
            Location: "PSP arrivals curb",
            Time: "10:00 AM"
        }
    },
    rental: {
        title: "Rental car (Hertz)",
        startsAt: "2026-10-15T09:30",
        travelers: [
            "pete",
            "alex",
            "luke"
        ],
        driver: "pete",
        values: {
            Location: "Hertz, PSP",
            Time: "9:30 AM"
        }
    },
    rentalReturn: {
        title: "Rental car return",
        startsAt: "2026-10-18T10:00",
        travelers: [
            "pete",
            "alex",
            "luke"
        ],
        driver: "pete",
        values: {
            Location: "Hertz, PSP",
            Time: "10:00 AM"
        }
    },
    carpool: {
        title: "Van 1 to the course",
        startsAt: "2026-10-16T13:30",
        travelers: [
            "cade",
            "jake",
            "pete"
        ],
        driver: "cam",
        values: {
            "Carpool Name": "Van 1",
            Location: "La Quinta main lobby",
            Time: "1:30 PM"
        }
    },
    shuttle: {
        title: "Shuttle to PGA West",
        startsAt: "2026-10-17T07:45",
        travelers: [
            "collin",
            "mike",
            "alex",
            "luke"
        ],
        values: {
            Location: "Hotel front drive",
            Time: "7:45 AM"
        }
    },
    checkIn: {
        title: "La Quinta check-in",
        startsAt: "2026-10-15T15:00",
        travelers: MEMBER_IDS,
        values: {
            Property: "La Quinta Resort",
            Time: "3:00 PM"
        }
    },
    checkOut: {
        title: "La Quinta check-out",
        startsAt: "2026-10-18T11:00",
        travelers: MEMBER_IDS,
        values: {
            Property: "La Quinta Resort",
            Time: "11:00 AM"
        }
    },
    dinner: {
        title: "Team dinner",
        startsAt: "2026-10-16T19:30",
        travelers: [
            "cade",
            "cam",
            "collin",
            "mike",
            "jake",
            "pete",
            "alex"
        ],
        values: {
            Venue: "Mastro's",
            Time: "7:30 PM",
            "Event Name": "Team dinner",
            Date: "Fri, Oct 16"
        }
    },
    activity: {
        title: "Pool + draft night",
        startsAt: "2026-10-15T20:00",
        travelers: MEMBER_IDS,
        values: {
            "Event Name": "Pool + draft night",
            Time: "8:00 PM",
            Date: "Thu, Oct 15"
        }
    },
    teeTime: {
        title: "Round 2 · PGA West Stadium",
        startsAt: "2026-10-16T14:10",
        travelers: MEMBER_IDS,
        values: {
            Course: "PGA West Stadium",
            Time: "2:10 PM",
            Round: "2"
        }
    },
    arrival: {
        title: "Trip starts",
        startsAt: "2026-10-15T07:00",
        travelers: MEMBER_IDS,
        values: {}
    }
};
const VARIATION_CHOICES = [
    "random",
    "V01",
    "V02",
    "V03"
];
const DELIVERY_STATES = [
    [
        "delivered",
        "Delivered (shown now)"
    ],
    [
        "scheduled",
        "Scheduled (not sent yet)"
    ],
    [
        "withdrawn",
        "Withdrawn after a score correction"
    ]
];
const DEFAULT_HIGHLIGHT_SIM = {
    source: "engine",
    scenario: "hl001-3",
    tripType: "match+individual",
    teamCompetition: true,
    matchFormat: "singles",
    swapSides: false,
    subject: "jake",
    recipient: "cade",
    intensity: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$preferences$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DEFAULT_PREFERENCES"].golf,
    tripIntensity: "inherit",
    categoriesOff: [],
    variation: "random",
    seed: 1,
    previewDrafts: true,
    round: 2,
    hole: 7,
    read: false,
    delivery: "delivered",
    detectionFixture: "correct-restore",
    correction: false,
    restore: false,
    rerun: false,
    volumeMax: 3,
    exceptional: "always-send"
};
const DETECTION_FIXTURE_IDS = [
    "correct-restore",
    "birdies",
    "big-plays",
    "burst",
    "unconfirmed",
    "no-pars",
    "out-of-order",
    "shotgun",
    "pars-course",
    "pars-manual",
    "pars-missing",
    "shotgun-pars"
];
function parseHighlightSim(value) {
    if (!value || typeof value !== "object") return null;
    const v = value;
    const oneOf = (x, list)=>list.includes(x);
    const ok = oneOf(v.source, [
        "design",
        "engine",
        "detection"
    ]) && typeof v.scenario === "string" && SCENARIOS.some((s)=>s.id === v.scenario) && oneOf(v.tripType, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$metadata$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["TRIP_TYPES"]) && typeof v.teamCompetition === "boolean" && oneOf(v.matchFormat, [
        "singles",
        "fourball"
    ]) && typeof v.swapSides === "boolean" && oneOf(v.subject, MEMBER_IDS) && oneOf(v.recipient, MEMBER_IDS) && oneOf(v.intensity, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$preferences$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["GOLF_INTENSITIES"]) && oneOf(v.tripIntensity, [
        "inherit",
        ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$preferences$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["GOLF_INTENSITIES"]
    ]) && Array.isArray(v.categoriesOff) && v.categoriesOff.every((c)=>oneOf(c, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$metadata$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["PREFERENCE_CATEGORIES"])) && oneOf(v.variation, VARIATION_CHOICES) && Number.isSafeInteger(v.seed) && v.seed >= 0 && typeof v.previewDrafts === "boolean" && oneOf(v.round, [
        1,
        2,
        3
    ]) && Number.isInteger(v.hole) && v.hole >= 1 && v.hole <= 18 && typeof v.read === "boolean" && oneOf(v.delivery, DELIVERY_STATES.map(([id])=>id)) && oneOf(v.detectionFixture, DETECTION_FIXTURE_IDS) && typeof v.correction === "boolean" && typeof v.restore === "boolean" && typeof v.rerun === "boolean" && oneOf(v.volumeMax, [
        0,
        2,
        3,
        5
    ]) && oneOf(v.exceptional, [
        "always-send",
        "prioritize"
    ]);
    return ok ? value : null;
}
const roundValues = (s)=>({
        Round: String(s.round),
        Course: SIM_ROUNDS[s.round - 1].course,
        Hole: String(s.hole)
    });
const teamName = (team, s)=>s.teamCompetition ? `Team ${team}` : null;
/** The match the subject is in: their tee group, their partner (fourball) vs the other team's players in that group. */ function sides(s) {
    const me = member(s.subject);
    const group = SIM_MEMBERS.filter((m)=>m.group === me.group);
    const partner = group.find((m)=>m.team === me.team && m.id !== me.id);
    const others = group.filter((m)=>m.team !== me.team);
    const otherTeam = me.team === "Maroon" ? "White" : "Maroon";
    const a = {
        team: teamName(me.team, s),
        players: s.matchFormat === "fourball" ? [
            first(me.id),
            first(partner.id)
        ] : [
            first(me.id)
        ]
    };
    const b = {
        team: teamName(otherTeam, s),
        players: (s.matchFormat === "fourball" ? others : others.slice(0, 1)).map((m)=>first(m.id))
    };
    return s.swapSides ? [
        b,
        a
    ] : [
        a,
        b
    ];
}
const golf = (id, label, ruleId, build)=>({
        id,
        label,
        group: "Golf",
        ruleId,
        build
    });
const player = (s)=>({
        Player: first(s.subject),
        ...roundValues(s)
    });
const match = (s, extra = {})=>{
    const [a, b] = sides(s);
    return {
        values: {
            ...(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$values$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["matchValues"])(a, b),
            ...roundValues(s),
            ...extra
        },
        sides: {
            a: a.players.length,
            b: b.players.length
        },
        format: s.matchFormat
    };
};
const roundPlayers = ()=>({
        players: [
            ...MEMBER_IDS
        ],
        teeGroup: []
    });
const SCENARIOS = [
    golf("hl001-3", "Birdie streak · 3 in a row (HL-001)", "HL-001", (s)=>({
            tier: 3,
            values: {
                ...player(s),
                Count: "3"
            }
        })),
    golf("hl001-5", "Birdie streak · 5 in a row (HL-001)", "HL-001", (s)=>({
            tier: 5,
            values: {
                ...player(s),
                Count: "5"
            }
        })),
    golf("hl002", "Eagle (HL-002)", "HL-002", (s)=>({
            values: player(s)
        })),
    golf("hl004", "Hole-in-one (HL-004)", "HL-004", (s)=>({
            values: player(s)
        })),
    golf("hl012", "Match · 3 holes won in a row (HL-012)", "HL-012", (s)=>match(s)),
    golf("hl013", "Match comeback (HL-013)", "HL-013", (s)=>match(s, {
            Count: "3"
        })),
    golf("hl014", "Match lead change (HL-014)", "HL-014", (s)=>match(s)),
    golf("hl017", "Match won on No. 18 (HL-017)", "HL-017", (s)=>match(s, {
            Hole: "18"
        })),
    golf("hl019", "Match clinched · 3&2 (HL-019)", "HL-019", (s)=>match(s, {
            Margin: "3&2"
        })),
    golf("hl031", "Leaderboard · new solo leader (HL-031)", "HL-031", (s)=>({
            values: player(s)
        })),
    golf("hl033", "Leaderboard · breakaway by 3 (HL-033)", "HL-033", (s)=>({
            values: {
                ...player(s),
                Count: "3"
            }
        })),
    golf("hl022", "Team takes the lead (HL-022)", "HL-022", (s)=>{
        const mine = member(s.subject).team, other = mine === "Maroon" ? "White" : "Maroon";
        const [team, rival] = s.swapSides ? [
            other,
            mine
        ] : [
            mine,
            other
        ];
        return {
            values: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$values$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["teamValues"])(`Team ${team}`, `Team ${rival}`)
        };
    }),
    golf("hl040", "Tournament begins (HL-040)", "HL-040", ()=>({
            values: {}
        })),
    golf("hl049", "Shared birdies · same group (HL-049)", "HL-049", (s)=>{
        const group = SIM_MEMBERS.filter((m)=>m.group === member(s.subject).group).map((m)=>m.id);
        const players = [
            s.subject,
            ...group.filter((id)=>id !== s.subject)
        ].slice(0, 3).map(first);
        return {
            values: {
                ...(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$values$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["groupValues"])(players),
                Hole: String(s.hole)
            }
        };
    }),
    golf("hl053", "Shared birdies · different groups (HL-053)", "HL-053", (s)=>{
        const other = SIM_MEMBERS.filter((m)=>m.group !== member(s.subject).group).slice(0, 2).map((m)=>m.id);
        return {
            values: {
                ...(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$values$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["groupValues"])([
                    s.subject,
                    ...other
                ].map(first)),
                Hole: String(s.hole)
            }
        };
    })
];
const travel = (id, label, ruleId, itemId, extra = {})=>({
        id,
        label,
        group: "Travel",
        ruleId,
        build: ()=>({
                ...extra,
                itemId,
                values: {
                    ...itemId ? SIM_ITEMS[itemId].values : {},
                    ...extra.values ?? {}
                }
            })
    });
/** Round 2's first tee group (fixture): Cade, Cam, Collin, Mike. */ const TEE_GROUP_1 = SIM_MEMBERS.filter((m)=>m.group === 1).map((m)=>m.id);
SCENARIOS.push(travel("tr001", "Flight tomorrow (TR-001)", "TR-001", "flight"), travel("tr002", "Flight in 3 hours (TR-002)", "TR-002", "flight"), travel("tr003", "Flight details edited (TR-003)", "TR-003", "flight"), travel("tr004", "Flight delayed · confirmed by organizer (TR-004)", "TR-004", "flight", {
    confirmed: true,
    values: {
        "Flight Status": "Delayed 45 min"
    }
}), travel("tr004-unconfirmed", "Flight delay · NOT confirmed (TR-004, refused)", "TR-004", "flight", {
    confirmed: false,
    values: {
        "Flight Status": "Delayed 45 min"
    }
}), travel("tr005", "Airport pickup (TR-005)", "TR-005", "pickup"), travel("tr006", "Carpool leaving soon (TR-006)", "TR-006", "carpool"), travel("tr007", "Carpool changed (TR-007)", "TR-007", "carpool"), travel("tr008", "Rental car pickup (TR-008)", "TR-008", "rental"), travel("tr009", "Rental car return (TR-009)", "TR-009", "rentalReturn"), travel("tr010", "Shuttle pickup (TR-010)", "TR-010", "shuttle"), travel("tr011", "Golf round tomorrow (TR-011)", "TR-011", "teeTime", {
    round: {
        players: [
            ...MEMBER_IDS
        ],
        teeGroup: []
    }
}), travel("tr012", "Tee time in 60 min · tee group 1 only (TR-012)", "TR-012", "teeTime", {
    round: {
        players: [
            ...MEMBER_IDS
        ],
        teeGroup: TEE_GROUP_1
    }
}), travel("tr013", "Tee time changed (TR-013)", "TR-013", "teeTime", {
    round: roundPlayers()
}), travel("tr014", "Pairings ready (TR-014)", "TR-014", "teeTime", {
    round: roundPlayers()
}), travel("tr015", "Lodging check-in (TR-015)", "TR-015", "checkIn"), travel("tr016", "Lodging check-out · evening before (TR-016)", "TR-016", "checkOut"), travel("tr017", "Lodging instructions updated (TR-017)", "TR-017", "checkIn"), travel("tr018", "Dinner in 60 min (TR-018)", "TR-018", "dinner"), travel("tr019", "Activity changed (TR-019)", "TR-019", "activity"), travel("tr020", "Organizer announcement · everyone (TR-020)", "TR-020", null, {
    values: {
        Announcement: "Shuttle leaves at 7:15 sharp."
    },
    selected: null
}), travel("tr021", "Event cancelled (TR-021)", "TR-021", "dinner"), travel("tr022", "Trip starts tomorrow (TR-022)", "TR-022", "arrival"));
const hash = (text)=>[
        ...text
    ].reduce((h, c)=>h * 31 + c.charCodeAt(0) >>> 0, 7);
const fmtTripTime = (iso)=>new Date(iso).toLocaleString("en-US", {
        timeZone: SIM_TRIP.timeZone,
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZoneName: "short"
    });
function simulate(sim, scenarioId = sim.scenario) {
    const scenario = SCENARIOS.find((s)=>s.id === scenarioId) ?? SCENARIOS[0];
    const built = scenario.build(sim);
    const item = built.itemId ? SIM_ITEMS[built.itemId] : null;
    const me = member(sim.subject);
    const audience = {
        members: [
            ...MEMBER_IDS
        ],
        item: item ? {
            travelers: [
                ...item.travelers
            ],
            driver: "driver" in item ? item.driver ?? null : null
        } : null,
        round: built.round ?? {
            players: [
                ...MEMBER_IDS
            ],
            teeGroup: TEE_GROUP_1
        },
        selected: built.selected ?? null
    };
    const event = {
        tripId: SIM_TRIP.id,
        ruleId: scenario.ruleId,
        tier: built.tier ?? null,
        values: built.values,
        itemId: built.itemId ?? null,
        confirmed: built.confirmed,
        sides: built.sides ?? null,
        format: built.format ?? null,
        key: `${scenario.ruleId}:${built.itemId ?? me.id}:${sim.round}:${sim.hole}`
    };
    const account = {
        golf: sim.intensity,
        categories: {
            ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$preferences$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DEFAULT_PREFERENCES"].categories,
            ...Object.fromEntries(sim.categoriesOff.map((c)=>[
                    c,
                    false
                ]))
        }
    };
    const rule0 = SNAPSHOT.config.rules.find((r)=>r.id === scenario.ruleId);
    const conditionalId = rule0 ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$evaluate$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["findConditional"])(rule0, {
        tier: built.tier ?? null,
        format: built.format ?? null
    })?.id ?? rule0.conditionals[0]?.id : undefined;
    const evaluation = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$evaluate$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["evaluateAlert"])(event, {
        config: SNAPSHOT.config,
        configVersion: null,
        competition: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$competition$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["competitionProfile"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$competition$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["setupFor"])(sim.tripType, sim.teamCompetition)),
        audience,
        recipientId: sim.recipient,
        preferences: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$preferences$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["effectivePreferences"])(account, sim.tripIntensity === "inherit" ? null : {
            golf: sim.tripIntensity
        }),
        previewDrafts: sim.previewDrafts,
        forcedVariation: sim.variation === "random" || !conditionalId ? null : `${conditionalId}-${sim.variation}`,
        random: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$selection$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["seededRandom"])(sim.seed + hash(scenario.id))
    });
    const rule = SNAPSHOT.config.rules.find((r)=>r.id === scenario.ruleId);
    const profile = rule ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$metadata$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["ruleProfile"])(rule) : null;
    const sendAt = profile?.trigger && item ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$delivery$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["reminderSendAt"])(profile.trigger, item.startsAt, SIM_TRIP.timeZone) : null;
    const trigger = profile?.family === "travel" ? `${rule.meta.reminderTrigger}${sendAt ? ` → sends ${fmtTripTime(sendAt)}` : " → sends when it happens"}` : "Detected from scores (live scoring, H5B)";
    const scope = profile?.family === "travel" ? profile.audience : "trip-members";
    return {
        scenario,
        event,
        evaluation,
        sendAt,
        trigger,
        audienceNames: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$audience$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["recipients"])(scope, audience).map((id)=>member(id).name)
    };
}
const KIND = {
    "golf-performance": "highlight",
    "match-competition": "highlight",
    "individual-leaderboard": "highlight",
    "fun-social": "highlight",
    "trip-essentials": "travel",
    "flights-transportation": "travel",
    "group-announcements": "announcement"
};
function toAppNotification(result, createdAt, read) {
    const alert = result.evaluation.alert;
    if (!alert) return null;
    const golfSchedule = /^TR-01[1-4]$/.test(alert.ruleId);
    return {
        id: `${result.scenario.id}:${alert.variationId}`,
        kind: golfSchedule ? "teeTime" : KIND[alert.category],
        title: alert.title,
        body: alert.body,
        link: alert.link,
        groupId: SIM_TRIP.id,
        groupName: SIM_TRIP.name,
        createdAt,
        read
    };
}
function simulatedInbox(sim, now) {
    const minutesAgo = (m)=>new Date(now.getTime() - m * 60000).toISOString();
    const others = SCENARIOS.filter((s)=>s.id !== sim.scenario && s.id !== "tr004-unconfirmed");
    const list = [];
    if (sim.delivery === "delivered") {
        const current = simulate(sim);
        const note = current.evaluation.outcome === "delivered" ? toAppNotification(current, minutesAgo(0), sim.read) : null;
        if (note) list.push(note);
    }
    others.forEach((scenario, index)=>{
        const result = simulate(sim, scenario.id);
        const note = result.evaluation.outcome === "delivered" ? toAppNotification(result, minutesAgo(9 + index * 23), index > 2) : null;
        if (note) list.push(note);
    });
    return list;
}
function previewNotes(sim, now) {
    const result = simulate(sim);
    const current = sim.delivery !== "scheduled" && result.evaluation.outcome === "delivered" ? toAppNotification(result, now.toISOString(), sim.read) : null;
    return {
        current,
        inbox: simulatedInbox(sim, now)
    };
}
}),
"[project]/lib/dev/highlightsSnapshot.json.[json].cjs [app-rsc] (ecmascript)", ((__turbopack_context__, module, exports) => {

module.exports = JSON.parse("{\"note\":\"DEV FIXTURE — a snapshot of the Highlights Google Sheet for the /dev simulator. Not published, not read by production.\",\"label\":\"Google Sheet export, 2026-10-20 9:21 AM (Drive modified time) — fourball triggers added\",\"fileFingerprint\":\"sha256:5b431d14f83696196b7c0f325bdcdc5ab3d15ea345b20cd609c1da78b23fafb2\",\"configFingerprint\":\"sha256:364ed812aef6dbdf5a5cab5176f228b32bf8d8297cbd7f770702f707852624bc\",\"report\":{\"errors\":[],\"warnings\":0},\"counts\":{\"rules\":75,\"conditionals\":88,\"variations\":264,\"liveRules\":0,\"liveConditionals\":0,\"liveVariations\":0},\"config\":{\"schemaVersion\":3,\"rules\":[{\"id\":\"HL-001\",\"category\":\"Individual performance\",\"name\":\"Birdie streak\",\"status\":\"Draft\",\"notes\":\"Birdie tier; extend through 10.\",\"meta\":{\"notificationCategory\":\"Individual performance\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-001-C01\",\"condition\":\"3 consecutive birdies\",\"tier\":3,\"status\":\"Draft\",\"notes\":\"Birdie tier; extend through 10.\",\"variations\":[{\"id\":\"HL-001-C01-V01\",\"label\":\"\",\"headline\":\"{Player}’s heating up! 🔥\",\"body\":\"3 birdies in a row.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-001-C01-V02\",\"label\":\"\",\"headline\":\"Is that three?! 🐦\",\"body\":\"{Player} has stacked 3 birdies. The flagsticks are nervous.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-001-C01-V03\",\"label\":\"\",\"headline\":\"Birdie, birdie, BIRDIE! 🔥\",\"body\":\"Three straight red numbers for {Player}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-001-C02\",\"condition\":\"4 consecutive birdies\",\"tier\":4,\"status\":\"Draft\",\"notes\":\"Birdie tier.\",\"variations\":[{\"id\":\"HL-001-C02-V01\",\"label\":\"\",\"headline\":\"Somebody stop {Player}! 🔥\",\"body\":\"4 straight birdies.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-001-C02-V02\",\"label\":\"\",\"headline\":\"Four the record! 🔥\",\"body\":\"{Player} makes it 4 birdies in a row. This is getting silly.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-001-C02-V03\",\"label\":\"\",\"headline\":\"Is anyone keeping up? 👀\",\"body\":\"Four straight birdies. {Player} forgot how to make par.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-001-C03\",\"condition\":\"5 consecutive birdies\",\"tier\":5,\"status\":\"Draft\",\"notes\":\"Birdie tier.\",\"variations\":[{\"id\":\"HL-001-C03-V01\",\"label\":\"\",\"headline\":\"{Player} is actually on fire! 🔥\",\"body\":\"5 birdies in a row\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-001-C03-V02\",\"label\":\"\",\"headline\":\"Five-alarm fire! 🚒\",\"body\":\"Five straight birdies for {Player}. Somebody check the scorecard!\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-001-C03-V03\",\"label\":\"\",\"headline\":\"Par? Never heard of it. 🐦\",\"body\":\"{Player} has 5 consecutive birdies. Unbelievable stuff.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-001-C04\",\"condition\":\"6 consecutive birdies\",\"tier\":6,\"status\":\"Draft\",\"notes\":\"Birdie tier.\",\"variations\":[{\"id\":\"HL-001-C04-V01\",\"label\":\"\",\"headline\":\"{Player}, give everyone else a chance! 🔥\",\"body\":\"6 birdies in a row\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-001-C04-V02\",\"label\":\"\",\"headline\":\"Six straight?! 🤯\",\"body\":\"{Player} has birdied six holes in a row. That's outrageous.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-001-C04-V03\",\"label\":\"\",\"headline\":\"The course needs a timeout! 🚨\",\"body\":\"Six consecutive birdies for {Player}. Somebody defend these flags.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-001-C05\",\"condition\":\"7 consecutive birdies\",\"tier\":7,\"status\":\"Draft\",\"notes\":\"Same detector; tier-specific headline and body\",\"variations\":[{\"id\":\"HL-001-C05-V01\",\"label\":\"\",\"headline\":\"{Player} is ACTUALLY COOKING! 👨‍🍳\",\"body\":\"7 birdies in a row\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-001-C05-V02\",\"label\":\"\",\"headline\":\"Seven from heaven! 🐦\",\"body\":\"{Player} is on SEVEN straight birdies. Yes, seven.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-001-C05-V03\",\"label\":\"\",\"headline\":\"This is not a drill! 🚨\",\"body\":\"Seven birdies in a row for {Player}. What are we watching?!\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-001-C06\",\"condition\":\"8 consecutive birdies\",\"tier\":8,\"status\":\"Draft\",\"notes\":\"Same detector; tier-specific headline and body\",\"variations\":[{\"id\":\"HL-001-C06-V01\",\"label\":\"\",\"headline\":\"{Player}, this is getting RIDICULOUS! 🔥\",\"body\":\"8 birdies in a row\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-001-C06-V02\",\"label\":\"\",\"headline\":\"Eight is absurd! 🤯\",\"body\":\"{Player} makes it 8 birdies in a row. Somebody save the course.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-001-C06-V03\",\"label\":\"\",\"headline\":\"Breaking birdie news! 📣\",\"body\":\"Eight straight red numbers. {Player} is rewriting the script.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-001-C07\",\"condition\":\"9 consecutive birdies\",\"tier\":9,\"status\":\"Draft\",\"notes\":\"Same detector; tier-specific headline and body\",\"variations\":[{\"id\":\"HL-001-C07-V01\",\"label\":\"\",\"headline\":\"You CANNOT Make This Up! 🔥\",\"body\":\"{Player} has made 9 birdies in a row. That's one serious heater!\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-001-C07-V02\",\"label\":\"\",\"headline\":\"Nine lives, nine birdies! 🔥\",\"body\":\"{Player} has made 9 consecutive birdies. The golf gods are watching.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-001-C07-V03\",\"label\":\"\",\"headline\":\"This can't be legal! 👀\",\"body\":\"Nine straight birdies for {Player}. We're running out of superlatives.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-001-C08\",\"condition\":\"10 consecutive birdies\",\"tier\":10,\"status\":\"Draft\",\"notes\":\"Same detector; tier-specific headline and body\",\"variations\":[{\"id\":\"HL-001-C08-V01\",\"label\":\"\",\"headline\":\"SOMEONE CALL THE BIG TOUR! 🔥\",\"body\":\"That's 10! {Player} has made double-digit birdies in a row!\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-001-C08-V02\",\"label\":\"\",\"headline\":\"DOUBLE DIGITS?! 🚨\",\"body\":\"{Player} has made TEN birdies in a row. Somebody call the tour!\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-001-C08-V03\",\"label\":\"\",\"headline\":\"Ten out of ten! 🏆\",\"body\":\"A 10-hole birdie streak for {Player}. That's video-game golf.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-002\",\"category\":\"Individual performance\",\"name\":\"Eagle\",\"status\":\"Draft\",\"notes\":\"Use player and hole variables.\",\"meta\":{\"notificationCategory\":\"Individual performance\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-002-C01\",\"condition\":\"Eagle\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Use player and hole variables.\",\"variations\":[{\"id\":\"HL-002-C01-V01\",\"label\":\"\",\"headline\":\"An eagle has landed! 🦅\",\"body\":\"{Player} makes eagle on No. 8.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-002-C01-V02\",\"label\":\"\",\"headline\":\"The big bird has landed! 🦅\",\"body\":\"{Player} cards an eagle on hole {Hole}. Two under on one hole!\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-002-C01-V03\",\"label\":\"\",\"headline\":\"Eagle-eyed! 🎯\",\"body\":\"{Player} just took two shots off par on No. {Hole}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-003\",\"category\":\"Individual performance\",\"name\":\"Albatross\",\"status\":\"Draft\",\"notes\":\"Use player and hole variables.\",\"meta\":{\"notificationCategory\":\"Individual performance\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-003-C01\",\"condition\":\"Albatross\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Use player and hole variables.\",\"variations\":[{\"id\":\"HL-003-C01-V01\",\"label\":\"\",\"headline\":\"That’s one BIG Bird! 🦅\",\"body\":\"{Player} makes albatross on No. {Hole}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-003-C01-V02\",\"label\":\"\",\"headline\":\"That's a rare bird! 🦅\",\"body\":\"An albatross for {Player} on {Hole}. Are you KIDDING?!\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-003-C01-V03\",\"label\":\"\",\"headline\":\"THREE UNDER?! 🤯\",\"body\":\"{Player} makes an albatross on hole {Hole}. Legendary stuff.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-004\",\"category\":\"Individual performance\",\"name\":\"Hole-in-one\",\"status\":\"Draft\",\"notes\":\"Use player and hole variables.\",\"meta\":{\"notificationCategory\":\"Individual performance\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-004-C01\",\"condition\":\"Hole-in-one\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Use player and hole variables.\",\"variations\":[{\"id\":\"HL-004-C01-V01\",\"label\":\"\",\"headline\":\"ACE ALERT! 🚨\",\"body\":\"{Player} just made a hole-in-one on No. {Hole}!\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-004-C01-V02\",\"label\":\"\",\"headline\":\"ONE SHOT. ONE HOLE. 🚨\",\"body\":\"{Player} just aced No. {Hole}. Drinks might be on somebody!\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-004-C01-V03\",\"label\":\"\",\"headline\":\"Somebody frame that ball! 🏌️\",\"body\":\"Hole-in-one for {Player} on {Hole}. Absolute scenes.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-005\",\"category\":\"Individual performance\",\"name\":\"4 consecutive bogeys or worse\",\"status\":\"Draft\",\"notes\":\"Every hole bogey or worse; confirm tone and push preference later.\",\"meta\":{\"notificationCategory\":\"Individual performance\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-005-C01\",\"condition\":\"4 consecutive bogeys or worse\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Every hole bogey or worse; confirm tone and push preference later.\",\"variations\":[{\"id\":\"HL-005-C01-V01\",\"label\":\"\",\"headline\":\"A rough stretch 😬\",\"body\":\"{Player} has made 4 bogeys+ in a row.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-005-C01-V02\",\"label\":\"\",\"headline\":\"Golf is humbling 😬\",\"body\":\"Four straight bogeys or worse for {Player}. Time for a reset.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-005-C01-V03\",\"label\":\"\",\"headline\":\"The bounce-back is loading… ⏳\",\"body\":\"{Player} has had a tough 4-hole stretch. The next one's a fresh start.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-006\",\"category\":\"Individual performance\",\"name\":\"9 consecutive pars\",\"status\":\"Draft\",\"notes\":\"Distinct from all-par round.\",\"meta\":{\"notificationCategory\":\"Individual performance\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-006-C01\",\"condition\":\"9 consecutive pars\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Distinct from all-par round.\",\"variations\":[{\"id\":\"HL-006-C01-V01\",\"label\":\"\",\"headline\":\"Steady as they come 🚂\",\"body\":\"{Player} has made 9 straight pars.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-006-C01-V02\",\"label\":\"\",\"headline\":\"All aboard the par train! 🚂\",\"body\":\"Nine straight pars for {Player}. Consistency is a superpower.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-006-C01-V03\",\"label\":\"\",\"headline\":\"Cruise control activated 🛤️\",\"body\":\"{Player} has parred 9 holes running. No drama, just golf.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-007\",\"category\":\"Individual performance\",\"name\":\"Bogey-free front/back nine\",\"status\":\"Draft\",\"notes\":\"Wording preserved as supplied; consider typo later.\",\"meta\":{\"notificationCategory\":\"Individual performance\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-007-C01\",\"condition\":\"Bogey-free front/back nine\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Wording preserved as supplied; consider typo later.\",\"variations\":[{\"id\":\"HL-007-C01-V01\",\"label\":\"\",\"headline\":\"Who said golf was hard? ✨\",\"body\":\"{Player} cards a bogey-free front (or back) nine.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-007-C01-V02\",\"label\":\"\",\"headline\":\"Not a bogey in sight ✨\",\"body\":\"{Player} survives the nine without a single bogey.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-007-C01-V03\",\"label\":\"\",\"headline\":\"A squeaky-clean nine! 🧼\",\"body\":\"Bogey-free through this side for {Player}. That's tidy golf.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-008\",\"category\":\"Individual performance\",\"name\":\"Bogey-free round\",\"status\":\"Draft\",\"notes\":\"Not the same as 18 pars.\",\"meta\":{\"notificationCategory\":\"Individual performance\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-008-C01\",\"condition\":\"Bogey-free round\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Not the same as 18 pars.\",\"variations\":[{\"id\":\"HL-008-C01-V01\",\"label\":\"\",\"headline\":\"Squeaky clean ✨\",\"body\":\"{Player} finishes Round 2 without a bogey.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-008-C01-V02\",\"label\":\"\",\"headline\":\"No squares on this card! ✨\",\"body\":\"{Player} completes round {Round} without a bogey.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-008-C01-V03\",\"label\":\"\",\"headline\":\"Clean as a whistle 🧼\",\"body\":\"A bogey-free round for {Player}. Now THAT is golf.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-009\",\"category\":\"Individual performance\",\"name\":\"Personal best score\",\"status\":\"Draft\",\"notes\":\"Requires comparable historical rounds.\",\"meta\":{\"notificationCategory\":\"Individual performance\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-009-C01\",\"condition\":\"Personal best score\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Requires comparable historical rounds.\",\"variations\":[{\"id\":\"HL-009-C01-V01\",\"label\":\"\",\"headline\":\"NEW PR! 💪\",\"body\":\"{Player} just posted his lowest ever recorded round.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-009-C01-V02\",\"label\":\"\",\"headline\":\"New number to beat! 💪\",\"body\":\"{Player} just set a personal low. Put that score in the scrapbook.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-009-C01-V03\",\"label\":\"\",\"headline\":\"Career day! 🏆\",\"body\":\"Lowest recorded round yet for {Player}. This one deserves a picture.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-010\",\"category\":\"Individual performance\",\"name\":\"Bounce-back birdie after double bogey or worse\",\"status\":\"Draft\",\"notes\":\"Use prior-hole score category.\",\"meta\":{\"notificationCategory\":\"Individual performance\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-010-C01\",\"condition\":\"Bounce-back birdie after double bogey or worse\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Use prior-hole score category.\",\"variations\":[{\"id\":\"HL-010-C01-V01\",\"label\":\"\",\"headline\":\"That’s how you respond! 💪\",\"body\":\"{Player} gets one back after his {Score}\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-010-C01-V02\",\"label\":\"\",\"headline\":\"No dwelling on that one! 🔥\",\"body\":\"{Player} follows a tough hole with a birdie. That's a bounce-back.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-010-C01-V03\",\"label\":\"\",\"headline\":\"Mental game strong! 💪\",\"body\":\"{Player} shakes off the last hole and answers with a birdie.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-011\",\"category\":\"Match play drama\",\"name\":\"Returns all square after 5+ holes not square\",\"status\":\"Draft\",\"notes\":\"Define counting of 5+ holes away from all square.\",\"meta\":{\"notificationCategory\":\"Match play drama\",\"competitionEligibility\":\"Match + Individual; Match Only\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-011-C01\",\"condition\":\"Returns all square after 5+ holes not square\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Define counting of 5+ holes away from all square.\",\"variations\":[{\"id\":\"HL-011-C01-V01\",\"label\":\"\",\"headline\":\"We have a match! ⚖️\",\"body\":\"{Player 1, Team A} and {Player 1, Team B} are back to square.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-011-C01-V02\",\"label\":\"\",\"headline\":\"Back where we started! ⚖️\",\"body\":\"{Player 1, Team A} and {Player 1, Team B} are level again after a long battle.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-011-C01-V03\",\"label\":\"\",\"headline\":\"Nobody blink! 👀\",\"body\":\"After five-plus holes apart, this match is all square again.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-012\",\"category\":\"Match play drama\",\"name\":\"3 consecutive holes won\",\"status\":\"Draft\",\"notes\":\"Match hole streak.\",\"meta\":{\"notificationCategory\":\"Match play drama\",\"competitionEligibility\":\"Match + Individual; Match Only\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-012-C01\",\"condition\":\"3 consecutive holes won\",\"tier\":\"Team of 3+\",\"status\":\"Draft\",\"notes\":\"Match hole streak.\",\"variations\":[{\"id\":\"HL-012-C01-V01\",\"label\":\"\",\"headline\":\"{Team A} is on a roll! 🔥\",\"body\":\"3 Straight holes won against {Team B}\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-012-C01-V02\",\"label\":\"\",\"headline\":\"Three-hole takeover! 🔥\",\"body\":\"{Team A} has won three holes running against {Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-012-C01-V03\",\"label\":\"\",\"headline\":\"The run is real! ⚡\",\"body\":\"Three straight holes belong to {Team A}. {Team B} needs an answer.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-012-C02\",\"condition\":\"3 consecutive holes won\",\"tier\":\"Team of 2\",\"status\":\"Draft\",\"notes\":\"Match hole streak.\",\"variations\":[{\"id\":\"HL-012-C02-V01\",\"label\":\"\",\"headline\":\"{Player 1, Team A} & {Player 2, Team A} are on a roll! 🔥\",\"body\":\"3 Straight holes won against {Player 1, Team B} & {Player 2, Team B}\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-012-C02-V02\",\"label\":\"\",\"headline\":\"Can't stop this duo! 🤝\",\"body\":\"{Player 1, Team A} & {Player 2, Team A} have taken 3 straight holes from {Player 1, Team B} & {Player 2, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-012-C02-V03\",\"label\":\"\",\"headline\":\"Pair pressure! 🔥\",\"body\":\"Three holes on the bounce for {Player 1, Team A} & {Player 2, Team A} against {Player 1, Team B} & {Player 2, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-012-C03\",\"condition\":\"3 consecutive holes won\",\"tier\":\"Single\",\"status\":\"Draft\",\"notes\":\"Match hole streak.\",\"variations\":[{\"id\":\"HL-012-C03-V01\",\"label\":\"\",\"headline\":\"{Player 1, Team A} is on a roll! 🔥\",\"body\":\"3 Straight holes won against {Player 1, Team B}\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-012-C03-V02\",\"label\":\"\",\"headline\":\"Three in a row! 🎯\",\"body\":\"{Player 1, Team A} has claimed 3 consecutive holes against {Player 1, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-012-C03-V03\",\"label\":\"\",\"headline\":\"A little separation! 👀\",\"body\":\"Three straight holes for {Player 1, Team A}. {Player 1, Team B} is feeling it.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-013\",\"category\":\"Match play drama\",\"name\":\"Match comeback\",\"status\":\"Draft\",\"notes\":\"Tiered 3, 4, 5, 6, 7+; variations TBD. Use largest erased deficit, avoid duplicates.\",\"meta\":{\"notificationCategory\":\"Match play drama\",\"competitionEligibility\":\"Match + Individual; Match Only\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-013-C01\",\"condition\":\"Comeback from 3+ down\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Tiered 3, 4, 5, 6, 7+; variations TBD. Use largest erased deficit, avoid duplicates.\",\"variations\":[{\"id\":\"HL-013-C01-V01\",\"label\":\"\",\"headline\":\"The comeback is ON! 💪\",\"body\":\"{Player 1, Team A} has erased a 3-hole deficit.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-013-C01-V02\",\"label\":\"\",\"headline\":\"Down, not out! 💪\",\"body\":\"{Player 1, Team A} was three down and has brought the match level.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-013-C01-V03\",\"label\":\"\",\"headline\":\"What a fightback! 🚨\",\"body\":\"A 3-hole deficit is gone. {Player 1, Team A} is back in this match.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-013-C02\",\"condition\":\"Comeback from 3+ down — Fourball\",\"tier\":\"Fourball\",\"status\":\"Draft\",\"notes\":\"Requires two players on each side of a Fourball match; distinct from singles.\",\"variations\":[{\"id\":\"HL-013-C02-V01\",\"label\":\"\",\"headline\":\"The duo fights back! 💪\",\"body\":\"{Player 1, Team A} and {Player 2, Team A} erase a {Count}-hole deficit against {Player 1, Team B} and {Player 2, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-013-C02-V02\",\"label\":\"\",\"headline\":\"Never count out the partners! 🔥\",\"body\":\"Down {Count}, {Player 1, Team A} and {Player 2, Team A} battle back to all square against {Player 1, Team B} and {Player 2, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-013-C02-V03\",\"label\":\"\",\"headline\":\"Fourball comeback alert! 🚨\",\"body\":\"{Player 1, Team A} and {Player 2, Team A} wipe away a {Count}-hole deficit. {Player 1, Team B} and {Player 2, Team B} can't shake them.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-014\",\"category\":\"Match play drama\",\"name\":\"Lead change\",\"status\":\"Draft\",\"notes\":\"Differentiate first lead vs reclaiming lead.\",\"meta\":{\"notificationCategory\":\"Match play drama\",\"competitionEligibility\":\"Match + Individual; Match Only\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-014-C01\",\"condition\":\"Lead change\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Differentiate first lead vs reclaiming lead.\",\"variations\":[{\"id\":\"HL-014-C01-V01\",\"label\":\"\",\"headline\":\"Momentum shift ⚡\",\"body\":\"{Player 1, Team A} takes the lead for the first time (or since hole 3)\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-014-C01-V02\",\"label\":\"\",\"headline\":\"Lead stolen! ⚡\",\"body\":\"{Player 1, Team A} takes control against {Player 1, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-014-C01-V03\",\"label\":\"\",\"headline\":\"New leader, same battle 👀\",\"body\":\"{Player 1, Team A} moves ahead in this match. The pressure flips.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-014-C02\",\"condition\":\"Lead change — Fourball\",\"tier\":\"Fourball\",\"status\":\"Draft\",\"notes\":\"Requires two players on each side of a Fourball match; distinct from singles.\",\"variations\":[{\"id\":\"HL-014-C02-V01\",\"label\":\"\",\"headline\":\"The lead just flipped! ⚡\",\"body\":\"{Player 1, Team A} and {Player 2, Team A} move ahead of {Player 1, Team B} and {Player 2, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-014-C02-V02\",\"label\":\"\",\"headline\":\"Partners with the momentum! 🔥\",\"body\":\"{Player 1, Team A} and {Player 2, Team A} take the Fourball lead. {Player 1, Team B} and {Player 2, Team B} have work to do.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-014-C02-V03\",\"label\":\"\",\"headline\":\"New leaders on the card! 👀\",\"body\":\"The pair of {Player 1, Team A} and {Player 2, Team A} grabs the lead over {Player 1, Team B} and {Player 2, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-015\",\"category\":\"Match play drama\",\"name\":\"Dormie reached\",\"status\":\"Draft\",\"notes\":\"Dynamic by hole; example only. Confirm phrasing and interpretation.\",\"meta\":{\"notificationCategory\":\"Match play drama\",\"competitionEligibility\":\"Match + Individual; Match Only\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-015-C01\",\"condition\":\"Dormie reached\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Dynamic by hole; example only. Confirm phrasing and interpretation.\",\"variations\":[{\"id\":\"HL-015-C01-V01\",\"label\":\"\",\"headline\":\"One hole away 👀\",\"body\":\"{Player 1, Team A} and {Player 1, Team B} are dormie going into 18\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-015-C01-V02\",\"label\":\"\",\"headline\":\"Dormie drama! 👀\",\"body\":\"{Player 1, Team A} is dormie with {Count} hole(s) left.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-015-C01-V03\",\"label\":\"\",\"headline\":\"The finish is looming 🏁\",\"body\":\"{Player 1, Team A} cannot lose in regulation from this dormie position.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-016\",\"category\":\"Match play drama\",\"name\":\"Match reaches final hole\",\"status\":\"Draft\",\"notes\":\"User explicitly wants to revisit scenarios and copy.\",\"meta\":{\"notificationCategory\":\"Match play drama\",\"competitionEligibility\":\"Match + Individual; Match Only\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-016-C01\",\"condition\":\"Match reaches final hole\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"User explicitly wants to revisit scenarios and copy.\",\"variations\":[{\"id\":\"HL-016-C01-V01\",\"label\":\"\",\"headline\":\"Going the distance 🏁\",\"body\":\"This match is heading to No. 18.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-016-C01-V02\",\"label\":\"\",\"headline\":\"All roads lead to 18 🏁\",\"body\":\"{Player 1, Team A} and {Player 1, Team B} are taking this one to the last.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-016-C01-V03\",\"label\":\"\",\"headline\":\"One hole to settle it! 👀\",\"body\":\"This match is headed for No. 18. Don't look away.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-017\",\"category\":\"Match play drama\",\"name\":\"Winning on No. 18\",\"status\":\"Draft\",\"notes\":\"Different from ordinary match win.\",\"meta\":{\"notificationCategory\":\"Match play drama\",\"competitionEligibility\":\"Match + Individual; Match Only\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-017-C01\",\"condition\":\"Winning on No. 18\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Different from ordinary match win.\",\"variations\":[{\"id\":\"HL-017-C01-V01\",\"label\":\"\",\"headline\":\"Clutched up! 🏆\",\"body\":\"{Player 1, Team A} wins his match on 18.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-017-C01-V02\",\"label\":\"\",\"headline\":\"Eighteen delivers! 🏆\",\"body\":\"{Player 1, Team A} closes it out on the final hole against {Player 1, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-017-C01-V03\",\"label\":\"\",\"headline\":\"Last-hole heroics! 🔥\",\"body\":\"{Player 1, Team A} wins on No. 18. That's a finish.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-017-C02\",\"condition\":\"Winning on No. 18 — Fourball\",\"tier\":\"Fourball\",\"status\":\"Draft\",\"notes\":\"Requires two players on each side of a Fourball match; distinct from singles.\",\"variations\":[{\"id\":\"HL-017-C02-V01\",\"label\":\"\",\"headline\":\"Eighteen belongs to the duo! 🏆\",\"body\":\"{Player 1, Team A} and {Player 2, Team A} close out {Player 1, Team B} and {Player 2, Team B} on No. 18.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-017-C02-V02\",\"label\":\"\",\"headline\":\"Last-hole teamwork! 🔥\",\"body\":\"{Player 1, Team A} and {Player 2, Team A} win the Fourball match on the final hole against {Player 1, Team B} and {Player 2, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-017-C02-V03\",\"label\":\"\",\"headline\":\"Four players. One final answer. ⛳\",\"body\":\"No. 18 decides it: {Player 1, Team A} and {Player 2, Team A} take the win over {Player 1, Team B} and {Player 2, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-018\",\"category\":\"Match play drama\",\"name\":\"Match halved\",\"status\":\"Draft\",\"notes\":\"Exact phrasing preserved.\",\"meta\":{\"notificationCategory\":\"Match play drama\",\"competitionEligibility\":\"Match + Individual; Match Only\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-018-C01\",\"condition\":\"Match halved\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Exact phrasing preserved.\",\"variations\":[{\"id\":\"HL-018-C01-V01\",\"label\":\"\",\"headline\":\"Nothing between them 🤝\",\"body\":\"{Player 1, Team A} and {Player 1, Team B} match finish all square.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-018-C01-V02\",\"label\":\"\",\"headline\":\"Nothing settled! 🤝\",\"body\":\"{Player 1, Team A} and {Player 1, Team B} finish their match all square.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-018-C01-V03\",\"label\":\"\",\"headline\":\"Split the spoils ⚖️\",\"body\":\"Eighteen holes couldn't separate {Player 1, Team A} and {Player 1, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-019\",\"category\":\"Match play drama\",\"name\":\"Match clinched\",\"status\":\"Draft\",\"notes\":\"Include actual result/opponent; avoid duplicate final-hole alert.\",\"meta\":{\"notificationCategory\":\"Match play drama\",\"competitionEligibility\":\"Match + Individual; Match Only\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-019-C01\",\"condition\":\"Match clinched\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Include actual result/opponent; avoid duplicate final-hole alert.\",\"variations\":[{\"id\":\"HL-019-C01-V01\",\"label\":\"\",\"headline\":\"Match secured! 🏆\",\"body\":\"{Player 1, Team A} wins 3 & 2 over {Player 1, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-019-C01-V02\",\"label\":\"\",\"headline\":\"Point in the bag! 🏆\",\"body\":\"{Player 1, Team A} defeats {Player 1, Team B}, {Margin}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-019-C01-V03\",\"label\":\"\",\"headline\":\"Signed, sealed, delivered ✅\",\"body\":\"{Player 1, Team A} gets the match win over {Player 1, Team B}, {Margin}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-019-C02\",\"condition\":\"Match clinched — Fourball\",\"tier\":\"Fourball\",\"status\":\"Draft\",\"notes\":\"Requires two players on each side of a Fourball match; distinct from singles.\",\"variations\":[{\"id\":\"HL-019-C02-V01\",\"label\":\"\",\"headline\":\"Match secured, together! 🏆\",\"body\":\"{Player 1, Team A} and {Player 2, Team A} beat {Player 1, Team B} and {Player 2, Team B}, {Margin}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-019-C02-V02\",\"label\":\"\",\"headline\":\"Two against two. Point secured! 🤝\",\"body\":\"The pair of {Player 1, Team A} and {Player 2, Team A} clinches the match over {Player 1, Team B} and {Player 2, Team B}, {Margin}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-019-C02-V03\",\"label\":\"\",\"headline\":\"That's a team effort! 🏆\",\"body\":\"{Player 1, Team A} and {Player 2, Team A} seal the Fourball win against {Player 1, Team B} and {Player 2, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-020\",\"category\":\"Match play drama\",\"name\":\"Lower-ranked beats higher-ranked (singles only)\",\"status\":\"Draft\",\"notes\":\"Requires explicit ranking criteria.\",\"meta\":{\"notificationCategory\":\"Match play drama\",\"competitionEligibility\":\"Match + Individual; Match Only\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-020-C01\",\"condition\":\"Lower-ranked beats higher-ranked (singles only)\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Requires explicit ranking criteria.\",\"variations\":[{\"id\":\"HL-020-C01-V01\",\"label\":\"\",\"headline\":\"Upset alert! 🚨\",\"body\":\"{Player 1, Team B} gets it done against the odds 3&2\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-020-C01-V02\",\"label\":\"\",\"headline\":\"Underdog energy! 🐕\",\"body\":\"{Player 1, Team A} shocks {Player 1, Team B} with a {Margin} victory.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-020-C01-V03\",\"label\":\"\",\"headline\":\"The rankings didn't play! 👀\",\"body\":\"{Player 1, Team A} beats the higher-ranked {Player 1, Team B}, {Margin}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-021\",\"category\":\"Match play drama\",\"name\":\"Match ends 4&3 or better / by hole 15\",\"status\":\"Draft\",\"notes\":\"Interpret winner margin and end hole; discuss edge cases.\",\"meta\":{\"notificationCategory\":\"Match play drama\",\"competitionEligibility\":\"Match + Individual; Match Only\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-021-C01\",\"condition\":\"Match ends 4&3 or better / by hole 15\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Interpret winner margin and end hole; discuss edge cases.\",\"variations\":[{\"id\":\"HL-021-C01-V01\",\"label\":\"\",\"headline\":\"Never had a chance! 💥\",\"body\":\"{Player 1, Team A} beats {Player 1, Team B} 5&3\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-021-C01-V02\",\"label\":\"\",\"headline\":\"A statement win! 💥\",\"body\":\"{Player 1, Team A} takes down {Player 1, Team B}, {Margin}, before No. 16.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-021-C01-V03\",\"label\":\"\",\"headline\":\"That was QUICK! ⏱️\",\"body\":\"{Player 1, Team A} puts this match away early against {Player 1, Team B}, {Margin}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-022\",\"category\":\"Team competition\",\"name\":\"Team takes/retakes overall lead\",\"status\":\"Draft\",\"notes\":\"Combined two overlapping rules; first lead vs later lead change.\",\"meta\":{\"notificationCategory\":\"Team competition\",\"competitionEligibility\":\"Match + Individual; Match Only (team competition active)\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-022-C01\",\"condition\":\"Team takes/retakes overall lead\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Combined two overlapping rules; first lead vs later lead change.\",\"variations\":[{\"id\":\"HL-022-C01-V01\",\"label\":\"\",\"headline\":\"{Team} takes control! 🌊\",\"body\":\"{Team} moves into the overall lead.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-022-C01-V02\",\"label\":\"\",\"headline\":\"Scoreboard takeover! ⚡\",\"body\":\"{Team} is officially in front.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-022-C01-V03\",\"label\":\"\",\"headline\":\"Look who's leading 👀\",\"body\":\"{Team} has the edge in the standings.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-023\",\"category\":\"Team competition\",\"name\":\"Teams become tied\",\"status\":\"Draft\",\"notes\":\"Exact text preserved; correct typo after review; must tie to confirmed team points.\",\"meta\":{\"notificationCategory\":\"Team competition\",\"competitionEligibility\":\"Match + Individual; Match Only (team competition active)\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-023-C01\",\"condition\":\"Teams become tied\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Exact text preserved; correct typo after review; must tie to confirmed team points.\",\"variations\":[{\"id\":\"HL-023-C01-V01\",\"label\":\"\",\"headline\":\"Tied at the top! ⚖️\",\"body\":\"{Player} ties the overall team competition with a match victory.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-023-C01-V02\",\"label\":\"\",\"headline\":\"Back to even! ⚖️\",\"body\":\"There's nothing between the teams now.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-023-C01-V03\",\"label\":\"\",\"headline\":\"All tied up! 🤝\",\"body\":\"The overall team score is level.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-024\",\"category\":\"Team competition\",\"name\":\"3 consecutive match wins\",\"status\":\"Draft\",\"notes\":\"Consider tiered counts later.\",\"meta\":{\"notificationCategory\":\"Team competition\",\"competitionEligibility\":\"Match + Individual; Match Only (team competition active)\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-024-C01\",\"condition\":\"3 consecutive match wins\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Consider tiered counts later.\",\"variations\":[{\"id\":\"HL-024-C01-V01\",\"label\":\"\",\"headline\":\"They’re rolling! 🔥\",\"body\":\"{Team} wins 3 straight matches.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-024-C01-V02\",\"label\":\"\",\"headline\":\"Three's a streak! 🔥\",\"body\":\"{Team} has won three matches in a row.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-024-C01-V03\",\"label\":\"\",\"headline\":\"Winning is contagious 🏆\",\"body\":\"Three consecutive match victories for {Team}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-025\",\"category\":\"Team competition\",\"name\":\"Team comeback\",\"status\":\"Draft\",\"notes\":\"Tiered to prior largest team-points deficit.\",\"meta\":{\"notificationCategory\":\"Team competition\",\"competitionEligibility\":\"Match + Individual; Match Only (team competition active)\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-025-C01\",\"condition\":\"Team comeback\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Tiered to prior largest team-points deficit.\",\"variations\":[{\"id\":\"HL-025-C01-V01\",\"label\":\"\",\"headline\":\"Never count them out 💪\",\"body\":\"{Team} erases a 3-point deficit.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-025-C01-V02\",\"label\":\"\",\"headline\":\"They won't go away! 💪\",\"body\":\"{Team} has erased a {Count}-point hole.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-025-C01-V03\",\"label\":\"\",\"headline\":\"Back in the fight! ⚡\",\"body\":\"A {Count}-point deficit is gone for {Team}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-026\",\"category\":\"Team competition\",\"name\":\"Team reaches match point\",\"status\":\"Draft\",\"notes\":\"Requires total points available and clinch calculation.\",\"meta\":{\"notificationCategory\":\"Team competition\",\"competitionEligibility\":\"Match + Individual; Match Only (team competition active)\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-026-C01\",\"condition\":\"Team reaches match point\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Requires total points available and clinch calculation.\",\"variations\":[{\"id\":\"HL-026-C01-V01\",\"label\":\"\",\"headline\":\"On the doorstep! 🏆\",\"body\":\"{Team} is one point from the title.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-026-C01-V02\",\"label\":\"\",\"headline\":\"Almost trophy time! 👀\",\"body\":\"Just one more point for {Team}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-026-C01-V03\",\"label\":\"\",\"headline\":\"On the brink! 🏆\",\"body\":\"{Team} is a single point away from clinching.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-027\",\"category\":\"Team competition\",\"name\":\"Tournament victory secured\",\"status\":\"Draft\",\"notes\":\"Only when mathematically clinched.\",\"meta\":{\"notificationCategory\":\"Team competition\",\"competitionEligibility\":\"Match + Individual; Match Only (team competition active)\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-027-C01\",\"condition\":\"Tournament victory secured\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Only when mathematically clinched.\",\"variations\":[{\"id\":\"HL-027-C01-V01\",\"label\":\"\",\"headline\":\"CHAMPIONS! 🏆\",\"body\":\"{Team} has clinched the Cup.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-027-C01-V02\",\"label\":\"\",\"headline\":\"CROWN THEM! 👑\",\"body\":\"{Team} has secured the Cup.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-027-C01-V03\",\"label\":\"\",\"headline\":\"Job finished! 🏆\",\"body\":\"The title is officially {Team}'s.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-028\",\"category\":\"Team competition\",\"name\":\"Final match decides title\",\"status\":\"Draft\",\"notes\":\"Confirm whether actually decisive.\",\"meta\":{\"notificationCategory\":\"Team competition\",\"competitionEligibility\":\"Match + Individual; Match Only (team competition active)\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-028-C01\",\"condition\":\"Final match decides title\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Confirm whether actually decisive.\",\"variations\":[{\"id\":\"HL-028-C01-V01\",\"label\":\"\",\"headline\":\"It all comes down to this! 🎯\",\"body\":\"The last match will determine the champion\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-028-C01-V02\",\"label\":\"\",\"headline\":\"One match. One trophy. 🏆\",\"body\":\"Everything depends on the final result.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-028-C01-V03\",\"label\":\"\",\"headline\":\"The whole Cup on one card 👀\",\"body\":\"The championship comes down to the last match.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-029\",\"category\":\"Team competition\",\"name\":\"Team sweep of session\",\"status\":\"Draft\",\"notes\":\"Requires session finalized.\",\"meta\":{\"notificationCategory\":\"Team competition\",\"competitionEligibility\":\"Match + Individual; Match Only (team competition active)\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-029-C01\",\"condition\":\"Team sweep of session\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Requires session finalized.\",\"variations\":[{\"id\":\"HL-029-C01-V01\",\"label\":\"\",\"headline\":\"Clean sweep! 🧹\",\"body\":\"{Team} wins every match in the session\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-029-C01-V02\",\"label\":\"\",\"headline\":\"Brooms out! 🧹\",\"body\":\"{Team} swept the entire session.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-029-C01-V03\",\"label\":\"\",\"headline\":\"No leftovers! 💥\",\"body\":\"Every match in the session goes to {Team}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-030\",\"category\":\"Team competition\",\"name\":\"Team dominates front nine\",\"status\":\"Draft\",\"notes\":\"Clarify at-turn condition for simultaneous matches.\",\"meta\":{\"notificationCategory\":\"Team competition\",\"competitionEligibility\":\"Match + Individual; Match Only (team competition active)\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-030-C01\",\"condition\":\"Team dominates front nine\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Clarify at-turn condition for simultaneous matches.\",\"variations\":[{\"id\":\"HL-030-C01-V01\",\"label\":\"\",\"headline\":\"Well that’s a statement! 💥\",\"body\":\"{Team} leads in every active match after 9\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-030-C01-V02\",\"label\":\"\",\"headline\":\"Nine-hole statement! 🔥\",\"body\":\"{Team} leads every active match through nine.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-030-C01-V03\",\"label\":\"\",\"headline\":\"The turn tells a story 👀\",\"body\":\"All active matches favor {Team} after the front nine.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-031\",\"category\":\"Individual leaderboard\",\"name\":\"New solo leader\",\"status\":\"Draft\",\"notes\":\"Must be individual leaderboard.\",\"meta\":{\"notificationCategory\":\"Individual leaderboard\",\"competitionEligibility\":\"Match + Individual; Individual Only\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-031-C01\",\"condition\":\"New solo leader\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Must be individual leaderboard.\",\"variations\":[{\"id\":\"HL-031-C01-V01\",\"label\":\"\",\"headline\":\"New sheriff in town! 👑\",\"body\":\"{Player} takes sole possession of first.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-031-C01-V02\",\"label\":\"\",\"headline\":\"Top of the heap! 👑\",\"body\":\"{Player} stands alone in first.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-031-C01-V03\",\"label\":\"\",\"headline\":\"Nobody sharing this spot! 📈\",\"body\":\"{Player} is the outright leader.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-032\",\"category\":\"Individual leaderboard\",\"name\":\"Player ties the lead\",\"status\":\"Draft\",\"notes\":\"Avoid repeats from rescoring.\",\"meta\":{\"notificationCategory\":\"Individual leaderboard\",\"competitionEligibility\":\"Match + Individual; Individual Only\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-032-C01\",\"condition\":\"Player ties the lead\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Avoid repeats from rescoring.\",\"variations\":[{\"id\":\"HL-032-C01-V01\",\"label\":\"\",\"headline\":\"Well howdy there 👀\",\"body\":\"{Player} joins the lead.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-032-C01-V02\",\"label\":\"\",\"headline\":\"Welcome to first! 👋\",\"body\":\"{Player} has joined the leaders.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-032-C01-V03\",\"label\":\"\",\"headline\":\"It's getting crowded! 👀\",\"body\":\"{Player} moves into a tie at the top.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-033\",\"category\":\"Individual leaderboard\",\"name\":\"Leaderboard breakaway\",\"status\":\"Draft\",\"notes\":\"Tier at 3, 5, 7, 10 shots; 10 has double-digit quip TBD.\",\"meta\":{\"notificationCategory\":\"Individual leaderboard\",\"competitionEligibility\":\"Match + Individual; Individual Only\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-033-C01\",\"condition\":\"Player breaks away\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Tier at 3, 5, 7, 10 shots; 10 has double-digit quip TBD.\",\"variations\":[{\"id\":\"HL-033-C01-V01\",\"label\":\"\",\"headline\":\"Pulling away 📈\",\"body\":\"{Player} opens a 3-shot lead.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-033-C01-V02\",\"label\":\"\",\"headline\":\"Catch me if you can! 🏃\",\"body\":\"{Player} now holds a {Count}-shot lead.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-033-C01-V03\",\"label\":\"\",\"headline\":\"Room to breathe! 🌬️\",\"body\":\"The lead grows to {Count} strokes for {Player}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-034\",\"category\":\"Individual leaderboard\",\"name\":\"Leaderboard shakeup\",\"status\":\"Draft\",\"notes\":\"Define first time condition.\",\"meta\":{\"notificationCategory\":\"Individual leaderboard\",\"competitionEligibility\":\"Match + Individual; Individual Only\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-034-C01\",\"condition\":\"Leaderboard shakeup\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Define first time condition.\",\"variations\":[{\"id\":\"HL-034-C01-V01\",\"label\":\"\",\"headline\":\"We’ve got company 👀\",\"body\":\"3 players are now within a shot of the lead.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-034-C01-V02\",\"label\":\"\",\"headline\":\"Anybody's game! 👀\",\"body\":\"Three golfers are separated by just one shot.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-034-C01-V03\",\"label\":\"\",\"headline\":\"Crowded up top! ⛳\",\"body\":\"One stroke covers three contenders.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-035\",\"category\":\"Individual leaderboard\",\"name\":\"Big leaderboard climb\",\"status\":\"Draft\",\"notes\":\"Define baseline and timing.\",\"meta\":{\"notificationCategory\":\"Individual leaderboard\",\"competitionEligibility\":\"Match + Individual; Individual Only\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-035-C01\",\"condition\":\"Big leaderboard climb\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Define baseline and timing.\",\"variations\":[{\"id\":\"HL-035-C01-V01\",\"label\":\"\",\"headline\":\"Making moves 📈\",\"body\":\"{Player} jumps 5+ places.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-035-C01-V02\",\"label\":\"\",\"headline\":\"Up goes {Player}! 🚀\",\"body\":\"A jump of {Count} spots on the board.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-035-C01-V03\",\"label\":\"\",\"headline\":\"Making noise! 📈\",\"body\":\"{Player} climbs {Count} positions.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-036\",\"category\":\"Individual leaderboard\",\"name\":\"Final-hole lead change\",\"status\":\"Draft\",\"notes\":\"Clarify individual vs group/tournament and delayed entry.\",\"meta\":{\"notificationCategory\":\"Individual leaderboard\",\"competitionEligibility\":\"Match + Individual; Individual Only\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-036-C01\",\"condition\":\"Final-hole lead change\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Clarify individual vs group/tournament and delayed entry.\",\"variations\":[{\"id\":\"HL-036-C01-V01\",\"label\":\"\",\"headline\":\"Down to the wire! 🚨\",\"body\":\"The lead changes on No. 18.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-036-C01-V02\",\"label\":\"\",\"headline\":\"Eighteen changes everything! 🚨\",\"body\":\"The lead changes on the last hole.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-036-C01-V03\",\"label\":\"\",\"headline\":\"What a finish! 🤯\",\"body\":\"Hole 18 flips the top of the leaderboard.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-037\",\"category\":\"Individual leaderboard\",\"name\":\"New tournament scoring record\",\"status\":\"Draft\",\"notes\":\"Requires comparable tournament records.\",\"meta\":{\"notificationCategory\":\"Individual leaderboard\",\"competitionEligibility\":\"Match + Individual; Individual Only\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-037-C01\",\"condition\":\"New tournament scoring record\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Requires comparable tournament records.\",\"variations\":[{\"id\":\"HL-037-C01-V01\",\"label\":\"\",\"headline\":\"Record breaker! 🏆\",\"body\":\"{Player} sets a new tournament scoring record.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-037-C01-V02\",\"label\":\"\",\"headline\":\"Write it in the books! 📚\",\"body\":\"{Player} sets a new tournament scoring record.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-037-C01-V03\",\"label\":\"\",\"headline\":\"History on the scorecard! 🏆\",\"body\":\"A tournament scoring record for {Player}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-038\",\"category\":\"Individual leaderboard\",\"name\":\"Playoff required\",\"status\":\"Draft\",\"notes\":\"Only if event rules specify playoff.\",\"meta\":{\"notificationCategory\":\"Individual leaderboard\",\"competitionEligibility\":\"Match + Individual; Individual Only\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-038-C01\",\"condition\":\"Playoff required\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Only if event rules specify playoff.\",\"variations\":[{\"id\":\"HL-038-C01-V01\",\"label\":\"\",\"headline\":\"Extra golf! ⛳\",\"body\":\"A tie for first forces a playoff.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-038-C01-V02\",\"label\":\"\",\"headline\":\"Bonus golf! ⛳\",\"body\":\"The lead is tied, so we're going to a playoff.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-038-C01-V03\",\"label\":\"\",\"headline\":\"Not done yet! 👀\",\"body\":\"Extra holes will decide first place.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-039\",\"category\":\"Individual leaderboard\",\"name\":\"Individual champion\",\"status\":\"Draft\",\"notes\":\"Official verified result.\",\"meta\":{\"notificationCategory\":\"Individual leaderboard\",\"competitionEligibility\":\"Match + Individual; Individual Only\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-039-C01\",\"condition\":\"Individual champion\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Official verified result.\",\"variations\":[{\"id\":\"HL-039-C01-V01\",\"label\":\"\",\"headline\":\"Your champion! 🏆\",\"body\":\"{Player} wins the individual title.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-039-C01-V02\",\"label\":\"\",\"headline\":\"The champ is here! 👑\",\"body\":\"{Player} wins the individual crown.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-039-C01-V03\",\"label\":\"\",\"headline\":\"Raise that trophy! 🏆\",\"body\":\"The individual title belongs to {Player}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-040\",\"category\":\"Trip and tournament milestones\",\"name\":\"Tournament begins\",\"status\":\"Draft\",\"notes\":\"Define actual tournament start.\",\"meta\":{\"notificationCategory\":\"Trip and tournament milestones\",\"competitionEligibility\":\"Match + Individual; Match Only; Individual Only (tournament configured)\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-040-C01\",\"condition\":\"Tournament begins\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Define actual tournament start.\",\"variations\":[{\"id\":\"HL-040-C01-V01\",\"label\":\"\",\"headline\":\"Let the games begin! ⛳\",\"body\":\"The first round is underway.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-040-C01-V02\",\"label\":\"\",\"headline\":\"Game on! ⛳\",\"body\":\"The tournament is underway.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-040-C01-V03\",\"label\":\"\",\"headline\":\"Time to settle it on grass! 🔥\",\"body\":\"The opening round has begun.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-041\",\"category\":\"Trip and tournament milestones\",\"name\":\"First score submitted\",\"status\":\"Draft\",\"notes\":\"Submission vs live first hole needs decision.\",\"meta\":{\"notificationCategory\":\"Trip and tournament milestones\",\"competitionEligibility\":\"Match + Individual; Match Only; Individual Only (tournament configured)\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-041-C01\",\"condition\":\"First score submitted\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Submission vs live first hole needs decision.\",\"variations\":[{\"id\":\"HL-041-C01-V01\",\"label\":\"\",\"headline\":\"We’re officially live 📲\",\"body\":\"The first scorecard is in.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-041-C01-V02\",\"label\":\"\",\"headline\":\"We have a score! 📲\",\"body\":\"The first scorecard is officially in.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-041-C01-V03\",\"label\":\"\",\"headline\":\"The board is alive! 📊\",\"body\":\"Tournament scoring has its first submitted card.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-042\",\"category\":\"Trip and tournament milestones\",\"name\":\"Round completed\",\"status\":\"Draft\",\"notes\":\"All required cards completed and verified? clarify.\",\"meta\":{\"notificationCategory\":\"Trip and tournament milestones\",\"competitionEligibility\":\"Match + Individual; Match Only; Individual Only (tournament configured)\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-042-C01\",\"condition\":\"Round completed\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"All required cards completed and verified? clarify.\",\"variations\":[{\"id\":\"HL-042-C01-V01\",\"label\":\"\",\"headline\":\"That’s a wrap ✅\",\"body\":\"All scorecards for Round 1 are in.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-042-C01-V02\",\"label\":\"\",\"headline\":\"Pencils down! ✏️\",\"body\":\"All round {Round} scorecards are submitted.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-042-C01-V03\",\"label\":\"\",\"headline\":\"Another round in the books! ✅\",\"body\":\"Round {Round} is complete.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-043\",\"category\":\"Trip and tournament milestones\",\"name\":\"Final round begins\",\"status\":\"Draft\",\"notes\":\"Account for tournaments that can tie.\",\"meta\":{\"notificationCategory\":\"Trip and tournament milestones\",\"competitionEligibility\":\"Match + Individual; Match Only; Individual Only (tournament configured)\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-043-C01\",\"condition\":\"Final round begins\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Account for tournaments that can tie.\",\"variations\":[{\"id\":\"HL-043-C01-V01\",\"label\":\"\",\"headline\":\"Today a winner will be crowned 🏆\",\"body\":\"The final round is underway.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-043-C01-V02\",\"label\":\"\",\"headline\":\"This is the big one! 🏆\",\"body\":\"The last round is officially underway.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-043-C01-V03\",\"label\":\"\",\"headline\":\"Championship day is here! 🔥\",\"body\":\"One final round to settle the standings.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-044\",\"category\":\"Trip and tournament milestones\",\"name\":\"Final group approaching 18\",\"status\":\"Draft\",\"notes\":\"Trigger when all scores through hole 17 submitted for final group.\",\"meta\":{\"notificationCategory\":\"Trip and tournament milestones\",\"competitionEligibility\":\"Match + Individual; Match Only; Individual Only (tournament configured)\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-044-C01\",\"condition\":\"Final group approaching 18\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Trigger when all scores through hole 17 submitted for final group.\",\"variations\":[{\"id\":\"HL-044-C01-V01\",\"label\":\"\",\"headline\":\"The finish line is near 🏁\",\"body\":\"The final group is on No. 18.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-044-C01-V02\",\"label\":\"\",\"headline\":\"The last hole awaits! 🏁\",\"body\":\"The final group has finished 17.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-044-C01-V03\",\"label\":\"\",\"headline\":\"Here comes eighteen! 👀\",\"body\":\"The last group is headed to the closing hole.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-045\",\"category\":\"Trip and tournament milestones\",\"name\":\"Trip finished\",\"status\":\"Draft\",\"notes\":\"Defined trip completion state.\",\"meta\":{\"notificationCategory\":\"Trip and tournament milestones\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-045-C01\",\"condition\":\"Trip finished\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Defined trip completion state.\",\"variations\":[{\"id\":\"HL-045-C01-V01\",\"label\":\"\",\"headline\":\"One for the books 📸\",\"body\":\"The trip is complete.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-045-C01-V02\",\"label\":\"\",\"headline\":\"One for the group chat! 📸\",\"body\":\"This trip is officially complete.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-045-C01-V03\",\"label\":\"\",\"headline\":\"Until the next tee time! ⛳\",\"body\":\"The golf trip has come to an end.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-046\",\"category\":\"Fun and social highlights\",\"name\":\"First birdie of trip\",\"status\":\"Draft\",\"notes\":\"First known birdie from actual scored holes.\",\"meta\":{\"notificationCategory\":\"Fun and social highlights\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-046-C01\",\"condition\":\"First birdie of trip\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"First known birdie from actual scored holes.\",\"variations\":[{\"id\":\"HL-046-C01-V01\",\"label\":\"\",\"headline\":\"First birdie on the board! 🐦\",\"body\":\"{Player} gets things started.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-046-C01-V02\",\"label\":\"\",\"headline\":\"First birdie flies! 🐦\",\"body\":\"{Player} records the trip's opening birdie.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-046-C01-V03\",\"label\":\"\",\"headline\":\"The birdie party begins! 🎉\",\"body\":\"{Player} gets the first red number on the board.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-047\",\"category\":\"Fun and social highlights\",\"name\":\"First eagle of trip\",\"status\":\"Draft\",\"notes\":\"First known eagle.\",\"meta\":{\"notificationCategory\":\"Fun and social highlights\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-047-C01\",\"condition\":\"First eagle of trip\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"First known eagle.\",\"variations\":[{\"id\":\"HL-047-C01-V01\",\"label\":\"\",\"headline\":\"First eagle! 🦅\",\"body\":\"{Player} delivers the first eagle.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-047-C01-V02\",\"label\":\"\",\"headline\":\"The first big bird! 🦅\",\"body\":\"{Player} makes the trip's first eagle.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-047-C01-V03\",\"label\":\"\",\"headline\":\"Eagle season is open! 👀\",\"body\":\"First eagle of the trip goes to {Player}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-048\",\"category\":\"Fun and social highlights\",\"name\":\"Birdie streak ends\",\"status\":\"Draft\",\"notes\":\"At streak ending; avoid separate alert if too short. (Streaks start at 3+ birdies or better)\",\"meta\":{\"notificationCategory\":\"Fun and social highlights\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-048-C01\",\"condition\":\"Birdie streak ends\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"At streak ending; avoid separate alert if too short. (Streaks start at 3+ birdies or better)\",\"variations\":[{\"id\":\"HL-048-C01-V01\",\"label\":\"\",\"headline\":\"What a run! 👏\",\"body\":\"{Player}’s streak ends at 4 birdies.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-048-C01-V02\",\"label\":\"\",\"headline\":\"The streak was sweet! 🔥\",\"body\":\"{Player} finishes a run of {Count} straight birdies.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-048-C01-V03\",\"label\":\"\",\"headline\":\"What a heater! 👏\",\"body\":\"That's {Count} birdies in a row before {Player}'s streak ends.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-049\",\"category\":\"Fun and social highlights\",\"name\":\"Shared hot streak in same group\",\"status\":\"Draft\",\"notes\":\"Clarify same group/same course hole and concurrent time.\",\"meta\":{\"notificationCategory\":\"Fun and social highlights\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-049-C01\",\"condition\":\"Shared hot streak\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Clarify same course hole and concurrent or different times.\",\"variations\":[{\"id\":\"HL-049-C01-V01\",\"label\":\"\",\"headline\":\"The whole group is cooking! 👨‍🍳\",\"body\":\"{Player 1}, {Player 2}, and {Player 3} all birdie hole {Hole} in the same group.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-049-C01-V02\",\"label\":\"\",\"headline\":\"The kitchen is OPEN! 👨‍🍳\",\"body\":\"{Players} in the same group all make birdie on {Hole}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-049-C01-V03\",\"label\":\"\",\"headline\":\"Chef's special: birdies! 👨‍🍳\",\"body\":\"One group, plenty of birdies. {Players} all birdie hole {Hole}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-050\",\"category\":\"Fun and social highlights\",\"name\":\"Biggest comeback of trip\",\"status\":\"Draft\",\"notes\":\"Must have baseline of completed match comebacks.\",\"meta\":{\"notificationCategory\":\"Fun and social highlights\",\"competitionEligibility\":\"Match + Individual; Match Only\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-050-C01\",\"condition\":\"Biggest comeback of trip\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Must have baseline of completed match comebacks.\",\"variations\":[{\"id\":\"HL-050-C01-V01\",\"label\":\"\",\"headline\":\"Comeback king 👑\",\"body\":\"{Player} completes the biggest rally so far.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-050-C01-V02\",\"label\":\"\",\"headline\":\"The comeback crown! 👑\",\"body\":\"{Player} owns the trip's biggest rally so far.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-050-C01-V03\",\"label\":\"\",\"headline\":\"Never out of it! 💪\",\"body\":\"Biggest match comeback of the trip belongs to {Player}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-051\",\"category\":\"Fun and social highlights\",\"name\":\"18 consecutive pars / all-par round\",\"status\":\"Draft\",\"notes\":\"Separate from bogey-free round; event can qualify for both.\",\"meta\":{\"notificationCategory\":\"Fun and social highlights\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-051-C01\",\"condition\":\"18 consecutive pars / all-par round\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Separate from bogey-free round; event can qualify for both.\",\"variations\":[{\"id\":\"HL-051-C01-V01\",\"label\":\"\",\"headline\":\"The par train 🚂\",\"body\":\"{Player} makes 18 pars in a row.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-051-C01-V02\",\"label\":\"\",\"headline\":\"The parfect round! 🚂\",\"body\":\"{Player} makes 18 straight pars.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-051-C01-V03\",\"label\":\"\",\"headline\":\"Consistency is king! 👑\",\"body\":\"Eighteen holes, eighteen pars for {Player}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-052\",\"category\":\"Fun and social highlights\",\"name\":\"Round’s most birdies\",\"status\":\"Draft\",\"notes\":\"Clarify when comparison is final vs ongoing.\",\"meta\":{\"notificationCategory\":\"Fun and social highlights\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-052-C01\",\"condition\":\"Round’s most birdies\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Clarify when comparison is final vs ongoing.\",\"variations\":[{\"id\":\"HL-052-C01-V01\",\"label\":\"\",\"headline\":\"Birdie machine 🐦\",\"body\":\"{Player} leads the round with 6 birdies.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-052-C01-V02\",\"label\":\"\",\"headline\":\"Birdie collector! 🐦\",\"body\":\"{Player} leads the round with {Count} birdies.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-052-C01-V03\",\"label\":\"\",\"headline\":\"Feeding the birdies! 🍽️\",\"body\":\"A round-leading {Count} birdies for {Player}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-053\",\"category\":\"Fun and social highlights\",\"name\":\"Shared hot streak in different groups\",\"status\":\"Draft\",\"notes\":\"Clarify same group/same course hole and concurrent time.\",\"meta\":{\"notificationCategory\":\"Fun and social highlights\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-053-C01\",\"condition\":\"Shared hot streak\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Clarify same group/same course hole and concurrent time.\",\"variations\":[{\"id\":\"HL-053-C01-V01\",\"label\":\"\",\"headline\":\"Birdies for everybody! 🐦\",\"body\":\"{Players} in different groups all birdie hole {Hole}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-053-C01-V02\",\"label\":\"\",\"headline\":\"Group project: birdies ✅\",\"body\":\"{Players} from different groups each make birdie on hole {Hole}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-053-C01-V03\",\"label\":\"\",\"headline\":\"The birdie bug is spreading! 🐦\",\"body\":\"Different groups, same result: {Players} all birdie hole {Hole}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-001\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Flight tomorrow\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Flights\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Flight travelers\",\"reminderTrigger\":\"24h before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-001-C01\",\"condition\":\"Flight tomorrow\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-001-C01-V01\",\"label\":\"\",\"headline\":\"Takeoff tomorrow! ✈️\",\"body\":\"Flight {Flight Number} leaves at {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-001-C01-V02\",\"label\":\"\",\"headline\":\"Wheels up soon! 🧳\",\"body\":\"Your flight to {Destination} is tomorrow.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-001-C01-V03\",\"label\":\"\",\"headline\":\"Don't forget the clubs! ✈️\",\"body\":\"Double-check flight {Flight Number} and your departure time.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-002\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Flight approaching\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Flights\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Flight travelers\",\"reminderTrigger\":\"3h before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-002-C01\",\"condition\":\"Flight approaching\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-002-C01-V01\",\"label\":\"\",\"headline\":\"Airport day! ✈️\",\"body\":\"Flight {Flight Number} departs at {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-002-C01-V02\",\"label\":\"\",\"headline\":\"Time to travel! 🧳\",\"body\":\"Your flight is scheduled for {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-002-C01-V03\",\"label\":\"\",\"headline\":\"Cleared for takeoff? ✈️\",\"body\":\"Review your flight details before heading out.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-003\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Flight itinerary changed\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Flights\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Affected travelers\",\"reminderTrigger\":\"On edit\",\"sourceRequirement\":\"Itinerary edit\"},\"conditionals\":[{\"id\":\"TR-003-C01\",\"condition\":\"Flight itinerary changed\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-003-C01-V01\",\"label\":\"\",\"headline\":\"Flight plan changed ✈️\",\"body\":\"Your saved flight details were updated.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-003-C01-V02\",\"label\":\"\",\"headline\":\"New travel details! 📋\",\"body\":\"Review the latest entry for {Flight Number}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-003-C01-V03\",\"label\":\"\",\"headline\":\"Check your flight 👀\",\"body\":\"Your itinerary has new flight information.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-004\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Confirmed flight disruption\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Flights\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Affected travelers\",\"reminderTrigger\":\"On verified change\",\"sourceRequirement\":\"Live feed/manual confirmation\"},\"conditionals\":[{\"id\":\"TR-004-C01\",\"condition\":\"Confirmed flight disruption\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-004-C01-V01\",\"label\":\"\",\"headline\":\"Flight update! ⚠️\",\"body\":\"Confirmed status for {Flight Number}: {Flight Status}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-004-C01-V02\",\"label\":\"\",\"headline\":\"Travel plans shifted ✈️\",\"body\":\"Your flight status has changed: {Flight Status}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-004-C01-V03\",\"label\":\"\",\"headline\":\"New flight status 🧳\",\"body\":\"Check the verified update for {Flight Number}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-005\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Airport pickup\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Transportation\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Assigned travelers and driver\",\"reminderTrigger\":\"60m before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-005-C01\",\"condition\":\"Airport pickup\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-005-C01-V01\",\"label\":\"\",\"headline\":\"Airport pickup soon! 🚗\",\"body\":\"Meet at {Location} at {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-005-C01-V02\",\"label\":\"\",\"headline\":\"Ride plan ready 🧳\",\"body\":\"Your airport pickup is scheduled for {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-005-C01-V03\",\"label\":\"\",\"headline\":\"Find your ride 🚙\",\"body\":\"Check the pickup location in your itinerary.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-006\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Carpool leaving soon\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Transportation\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Carpool members and driver\",\"reminderTrigger\":\"30m before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-006-C01\",\"condition\":\"Carpool leaving soon\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-006-C01-V01\",\"label\":\"\",\"headline\":\"Convoy in 30! 🚗\",\"body\":\"Carpool {Carpool Name} leaves {Location} at {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-006-C01-V02\",\"label\":\"\",\"headline\":\"Who's riding shotgun? 🚙\",\"body\":\"Your carpool is scheduled to depart at {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-006-C01-V03\",\"label\":\"\",\"headline\":\"Let's roll! 🚗\",\"body\":\"Be at {Location} before the carpool leaves.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-007\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Carpool changed\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Transportation\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Carpool members and driver\",\"reminderTrigger\":\"On edit\",\"sourceRequirement\":\"Itinerary edit\"},\"conditionals\":[{\"id\":\"TR-007-C01\",\"condition\":\"Carpool changed\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-007-C01-V01\",\"label\":\"\",\"headline\":\"Carpool update! 📍\",\"body\":\"Pickup or driver details have changed.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-007-C01-V02\",\"label\":\"\",\"headline\":\"New convoy plans 🚗\",\"body\":\"Review the latest carpool details.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-007-C01-V03\",\"label\":\"\",\"headline\":\"Don't miss your ride 🚙\",\"body\":\"Check the updated location and driver.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-008\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Rental car pickup\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Transportation\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Rental group and driver\",\"reminderTrigger\":\"60m before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-008-C01\",\"condition\":\"Rental car pickup\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-008-C01-V01\",\"label\":\"\",\"headline\":\"Grab the keys! 🔑\",\"body\":\"Rental pickup at {Location} is at {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-008-C01-V02\",\"label\":\"\",\"headline\":\"Time for some wheels 🚗\",\"body\":\"Your rental pickup is coming up.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-008-C01-V03\",\"label\":\"\",\"headline\":\"Keys, please! 🔑\",\"body\":\"Check the rental collection details.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-009\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Rental car return\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Transportation\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Rental group and driver\",\"reminderTrigger\":\"24h before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-009-C01\",\"condition\":\"Rental car return\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-009-C01-V01\",\"label\":\"\",\"headline\":\"Rental return soon 🔑\",\"body\":\"Drop-off at {Location} is due {Date} at {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-009-C01-V02\",\"label\":\"\",\"headline\":\"Don't forget the return! 🚗\",\"body\":\"Your rental vehicle is due back tomorrow.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-009-C01-V03\",\"label\":\"\",\"headline\":\"Return those wheels 📅\",\"body\":\"Check the rental return time and location.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-010\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Shuttle or rideshare pickup\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Transportation\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Ride passengers\",\"reminderTrigger\":\"30m before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-010-C01\",\"condition\":\"Shuttle or rideshare pickup\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-010-C01-V01\",\"label\":\"\",\"headline\":\"Your ride is coming up! 🚕\",\"body\":\"Scheduled pickup at {Location} is at {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-010-C01-V02\",\"label\":\"\",\"headline\":\"Lobby check! 🚐\",\"body\":\"Your shuttle pickup is scheduled for {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-010-C01-V03\",\"label\":\"\",\"headline\":\"Time to meet the ride 🚕\",\"body\":\"Check your scheduled pickup details.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-011\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Golf round tomorrow\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Golf schedule\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Round players\",\"reminderTrigger\":\"24h before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-011-C01\",\"condition\":\"Golf round tomorrow\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-011-C01-V01\",\"label\":\"\",\"headline\":\"Tee time tomorrow! ⛳\",\"body\":\"Round {Round} at {Course} starts at {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-011-C01-V02\",\"label\":\"\",\"headline\":\"Tomorrow's agenda: golf 🏌️\",\"body\":\"See you at {Course} tomorrow.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-011-C01-V03\",\"label\":\"\",\"headline\":\"Sleep fast, golf early ⛳\",\"body\":\"Check tomorrow's assigned tee time.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-012\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Golf round soon\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Golf schedule\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Assigned tee group\",\"reminderTrigger\":\"60m before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-012-C01\",\"condition\":\"Golf round soon\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-012-C01-V01\",\"label\":\"\",\"headline\":\"You're on deck! ⛳\",\"body\":\"Your tee time at {Course} is {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-012-C01-V02\",\"label\":\"\",\"headline\":\"Find those golf shoes! 🏌️\",\"body\":\"Round {Round} is coming up.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-012-C01-V03\",\"label\":\"\",\"headline\":\"Tee time creeping up 👀\",\"body\":\"Review your pairing and tee time.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-013\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Tee time or course change\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Golf schedule\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Affected round players\",\"reminderTrigger\":\"On edit\",\"sourceRequirement\":\"Itinerary edit\"},\"conditionals\":[{\"id\":\"TR-013-C01\",\"condition\":\"Tee time or course change\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-013-C01-V01\",\"label\":\"\",\"headline\":\"Tee-time update! ⛳\",\"body\":\"Round {Round} details have changed.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-013-C01-V02\",\"label\":\"\",\"headline\":\"Golf plans shifted 📅\",\"body\":\"Check the latest course and start time.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-013-C01-V03\",\"label\":\"\",\"headline\":\"Read before you tee off 👀\",\"body\":\"There's a change to your round.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-014\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Pairings ready or changed\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Golf schedule\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Affected round players\",\"reminderTrigger\":\"On organizer publish\",\"sourceRequirement\":\"Itinerary edit\"},\"conditionals\":[{\"id\":\"TR-014-C01\",\"condition\":\"Pairings ready or changed\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-014-C01-V01\",\"label\":\"\",\"headline\":\"Your group is set! 🏌️\",\"body\":\"Pairings for Round {Round} are available.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-014-C01-V02\",\"label\":\"\",\"headline\":\"Your pairing is official ⛳\",\"body\":\"Check who's in your playing group.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-014-C01-V03\",\"label\":\"\",\"headline\":\"New pairing alert 📋\",\"body\":\"Your Round {Round} group has been updated.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-015\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Lodging check-in\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Lodging\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Lodging guests\",\"reminderTrigger\":\"24h before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-015-C01\",\"condition\":\"Lodging check-in\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-015-C01-V01\",\"label\":\"\",\"headline\":\"Home base tomorrow! 🏡\",\"body\":\"Check-in at {Property} is at {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-015-C01-V02\",\"label\":\"\",\"headline\":\"Trip headquarters awaits 🏠\",\"body\":\"Review your arrival instructions.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-015-C01-V03\",\"label\":\"\",\"headline\":\"House-bound! 🧳\",\"body\":\"Check your lodging address in the itinerary.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-016\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Lodging check-out\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Lodging\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Lodging guests\",\"reminderTrigger\":\"Evening before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-016-C01\",\"condition\":\"Lodging check-out\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-016-C01-V01\",\"label\":\"\",\"headline\":\"Pack those clubs! 🧳\",\"body\":\"Check-out at {Property} is tomorrow at {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-016-C01-V02\",\"label\":\"\",\"headline\":\"Don't leave a wedge! 🏡\",\"body\":\"Your lodging check-out is coming up.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-016-C01-V03\",\"label\":\"\",\"headline\":\"Last look around 👀\",\"body\":\"Check the departure instructions.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-017\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Lodging instructions updated\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Lodging\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Lodging guests\",\"reminderTrigger\":\"On edit\",\"sourceRequirement\":\"Itinerary edit\"},\"conditionals\":[{\"id\":\"TR-017-C01\",\"condition\":\"Lodging instructions updated\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-017-C01-V01\",\"label\":\"\",\"headline\":\"House update! 🏡\",\"body\":\"Arrival information for {Property} has changed.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-017-C01-V02\",\"label\":\"\",\"headline\":\"New lodging details 📍\",\"body\":\"Open the app for secure arrival instructions.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-017-C01-V03\",\"label\":\"\",\"headline\":\"Home-base update 🏠\",\"body\":\"Review the latest lodging information.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-018\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Dinner reminder\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Group activities\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Event attendees\",\"reminderTrigger\":\"60m before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-018-C01\",\"condition\":\"Dinner reminder\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-018-C01-V01\",\"label\":\"\",\"headline\":\"Dinner with the crew! 🍽️\",\"body\":\"Your group dinner at {Venue} is at {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-018-C01-V02\",\"label\":\"\",\"headline\":\"Put the clubs down 🍴\",\"body\":\"It's almost dinner time at {Venue}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-018-C01-V03\",\"label\":\"\",\"headline\":\"The next tee time is a table 🍽️\",\"body\":\"Check your dinner meetup details.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-019\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Activity changed\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Group activities\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Event attendees\",\"reminderTrigger\":\"On edit\",\"sourceRequirement\":\"Itinerary edit\"},\"conditionals\":[{\"id\":\"TR-019-C01\",\"condition\":\"Activity changed\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-019-C01-V01\",\"label\":\"\",\"headline\":\"Change of plans 📅\",\"body\":\"{Event Name} has new time or location details.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-019-C01-V02\",\"label\":\"\",\"headline\":\"New meetup instructions 📍\",\"body\":\"Check the updated {Event Name} itinerary.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-019-C01-V03\",\"label\":\"\",\"headline\":\"Heads up, crew 👀\",\"body\":\"Your activity details have been updated.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-020\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Organizer announcement\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Organizer messages\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Selected audience or everyone\",\"reminderTrigger\":\"Immediate\",\"sourceRequirement\":\"Manual send\"},\"conditionals\":[{\"id\":\"TR-020-C01\",\"condition\":\"Organizer announcement\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-020-C01-V01\",\"label\":\"\",\"headline\":\"From your organizer 📣\",\"body\":\"{Announcement}\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-020-C01-V02\",\"label\":\"\",\"headline\":\"Heads up, crew! 📣\",\"body\":\"Organizer message: {Announcement}\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-020-C01-V03\",\"label\":\"\",\"headline\":\"Trip news 📬\",\"body\":\"{Announcement}\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-021\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Itinerary event cancelled\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Trip changes\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Affected attendees\",\"reminderTrigger\":\"On cancellation\",\"sourceRequirement\":\"Itinerary edit\"},\"conditionals\":[{\"id\":\"TR-021-C01\",\"condition\":\"Itinerary event cancelled\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-021-C01-V01\",\"label\":\"\",\"headline\":\"Event cancelled ⚠️\",\"body\":\"{Event Name} on {Date} has been cancelled.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-021-C01-V02\",\"label\":\"\",\"headline\":\"Change to the plan 📅\",\"body\":\"{Event Name} is no longer scheduled.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-021-C01-V03\",\"label\":\"\",\"headline\":\"Schedule update 📋\",\"body\":\"Check your itinerary for changes.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-022\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Trip starting tomorrow\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Trip milestones\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Entire trip or selected travelers\",\"reminderTrigger\":\"24h before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-022-C01\",\"condition\":\"Trip starting tomorrow\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-022-C01-V01\",\"label\":\"\",\"headline\":\"Countdown is ON! 🧳\",\"body\":\"Your golf trip starts tomorrow.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-022-C01-V02\",\"label\":\"\",\"headline\":\"Almost time to roll! ⛳\",\"body\":\"Review your plans before departure.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-022-C01-V03\",\"label\":\"\",\"headline\":\"Golf trip loading… ⏳\",\"body\":\"Tomorrow's the day. Check the itinerary.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]}]}}");
}),
"[project]/lib/dev/homeSections.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * DEV ONLY: Golf Trip → Home, one simulator Conditional per state of each Home section (Overview, Momentum, Upcoming,
 * Competition, Players). "source" (or unset) = the section shows the trip's own data. ("source" is spelled out because
 * the Conditionals list comes from the server, and a value left undefined is dropped on the way.) Pure data, safe to import anywhere.
 */ __turbopack_context__.s([
    "HOME_COMPETITION_STAGES",
    ()=>HOME_COMPETITION_STAGES,
    "HOME_INVITE_STAGES",
    ()=>HOME_INVITE_STAGES,
    "HOME_MOMENTUM_STAGES",
    ()=>HOME_MOMENTUM_STAGES,
    "HOME_OVERVIEW_STAGES",
    ()=>HOME_OVERVIEW_STAGES,
    "HOME_PLAYERS_STAGES",
    ()=>HOME_PLAYERS_STAGES,
    "HOME_UPCOMING_STAGES",
    ()=>HOME_UPCOMING_STAGES,
    "SAMPLE_DATE_RANGE",
    ()=>SAMPLE_DATE_RANGE,
    "SAMPLE_DESTINATION",
    ()=>SAMPLE_DESTINATION,
    "SAMPLE_HIGHLIGHTS",
    ()=>SAMPLE_HIGHLIGHTS,
    "SAMPLE_LEADER_SCORE",
    ()=>SAMPLE_LEADER_SCORE,
    "SAMPLE_SPLIT_SCORE",
    ()=>SAMPLE_SPLIT_SCORE,
    "SAMPLE_TEAM_SCORE",
    ()=>SAMPLE_TEAM_SCORE,
    "SAMPLE_WEATHER",
    ()=>SAMPLE_WEATHER,
    "daysAfter",
    ()=>daysAfter,
    "forcedStage",
    ()=>forcedStage,
    "sampleNextRound",
    ()=>sampleNextRound,
    "samplePlayers",
    ()=>samplePlayers,
    "sampleUpcoming",
    ()=>sampleUpcoming
]);
const HOME_OVERVIEW_STAGES = [
    "source",
    "normal",
    "weather-loading",
    "no-destination",
    "no-dates"
];
const HOME_MOMENTUM_STAGES = [
    "source",
    "team-scores",
    "split",
    "leader",
    "highlights",
    "arrival",
    "next-round",
    "empty"
];
const HOME_UPCOMING_STAGES = [
    "source",
    "live",
    "next",
    "none",
    "flights"
];
const HOME_COMPETITION_STAGES = [
    "source",
    "none",
    "empty"
];
const HOME_INVITE_STAGES = [
    "source",
    "ready",
    "loading",
    "off",
    "copied"
];
const HOME_PLAYERS_STAGES = [
    "source",
    "none",
    "list",
    "photos"
];
const forcedStage = (stage)=>stage === "source" ? undefined : stage;
const SAMPLE_DESTINATION = "Scottsdale, AZ";
const SAMPLE_DATE_RANGE = "Apr 22 – Apr 26, 2027";
const SAMPLE_WEATHER = {
    status: "ok",
    weather: {
        temperature: 78,
        temperatureUnit: "F",
        condition: "Sunny",
        high: 84,
        low: 61,
        precipitationChance: 5,
        windSpeed: "6 mph",
        windDirection: "SW",
        updatedAt: "2027-04-22T08:00:00Z"
    }
};
const SAMPLE_HIGHLIGHTS = [
    {
        id: "sim-h1",
        cause: null,
        subject_name: "Cam",
        result_label: null,
        kind: "milestone",
        title: "Heating Up!",
        detail: "3 birdies in a row for Cam",
        round_number: 1,
        created_at: "2027-04-22T15:00:00Z"
    },
    {
        id: "sim-h2",
        cause: null,
        subject_name: "Drew",
        result_label: null,
        kind: "score",
        title: "Eagle!",
        detail: "Drew eagles the 7th",
        round_number: 1,
        created_at: "2027-04-22T14:40:00Z"
    }
];
const SAMPLE_TEAM_SCORE = {
    kind: "team",
    left: {
        name: "Maroon",
        points: 7.5
    },
    right: {
        name: "Gold",
        points: 5.5
    },
    toWin: 10.5,
    line: "Round 3 · Fourball"
};
const SAMPLE_SPLIT_SCORE = {
    kind: "both",
    left: {
        name: "Maroon",
        points: 7.5
    },
    right: {
        name: "Gold",
        points: 5.5
    },
    toWin: 10.5,
    line: "Round 3 · Fourball",
    top: [
        {
            position: "1",
            name: "Cam Latto",
            total: "-4"
        },
        {
            position: "2",
            name: "Drew Weisser",
            total: "-2"
        },
        {
            position: "T3",
            name: "Cade Barone",
            total: "E"
        },
        {
            position: "T3",
            name: "Kyle Schnabel",
            total: "E"
        },
        {
            position: "5",
            name: "Jake Parker",
            total: "+1"
        }
    ]
};
const SAMPLE_LEADER_SCORE = {
    kind: "individual",
    leader: "Cam Latto",
    total: "-4",
    thru: "Thru 14",
    line: "Round 2 · Stroke Play"
};
const sampleNextRound = (today)=>[
        {
            number: 1,
            date: today,
            course: "Troon North · Monument",
            format: "Best Ball"
        }
    ];
function daysAfter(today, days) {
    const date = new Date(`${today}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}
function sampleUpcoming(stage, now) {
    const day = now.slice(0, 10);
    const round = {
        id: "sim-round",
        kind: "teeTime",
        title: "Troon North · Monument",
        detail: "Round 1 · 4 players",
        startsAt: `${day}T08:30`,
        round: 1
    };
    const dinner = {
        id: "sim-dinner",
        kind: "dining",
        title: "Mastro's City Hall",
        detail: "Team dinner",
        startsAt: `${day}T19:00`
    };
    const ride = {
        id: "sim-ride",
        kind: "ride",
        title: "Shuttle to the course",
        detail: "Pickup at the villa",
        startsAt: `${daysAfter(day, 1)}T07:15`
    };
    const round2 = {
        id: "sim-round-2",
        kind: "teeTime",
        title: "Troon North · Pinnacle",
        detail: "Round 2 · 4 players",
        startsAt: `${daysAfter(day, 1)}T08:40`,
        round: 2
    };
    const villa = {
        id: "sim-villa",
        kind: "lodging",
        title: "Desert Mountain Villas",
        detail: "Check-out",
        startsAt: `${daysAfter(day, 2)}T11:00`
    };
    return stage === "live" ? [
        {
            status: "LIVE",
            item: round
        },
        {
            status: "NEXT",
            item: dinner
        },
        {
            status: "UPCOMING",
            item: ride
        },
        {
            status: "UPCOMING",
            item: round2
        },
        {
            status: "UPCOMING",
            item: villa
        }
    ] : [
        {
            status: "NEXT",
            item: dinner
        },
        {
            status: "UPCOMING",
            item: ride
        },
        {
            status: "UPCOMING",
            item: round2
        },
        {
            status: "UPCOMING",
            item: villa
        }
    ];
}
function samplePlayers(withPhotos) {
    const people = [
        [
            "Cade Barone",
            "/players/cade-barone/avatar.png"
        ],
        [
            "Cam Latto",
            "/players/cam-latto/avatar.png"
        ],
        [
            "Jake Parker",
            null
        ],
        [
            "Drew Weisser",
            "/players/drew-weisser/avatar.png"
        ],
        [
            "Mike Chen",
            null
        ],
        [
            "Collin Ross",
            "/players/collin-ross/avatar.png"
        ]
    ];
    return people.map(([name, photo])=>({
            name,
            avatarUrl: withPhotos ? photo : null
        }));
}
}),
"[project]/lib/dev/livePreviews.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * The Maroon Live group in the dev simulator: which sample screen each Conditional shows (components/dev/DevLivePreview).
 * Kept tiny so lib/dev/simulator.ts can check the value without loading the sample data.
 */ __turbopack_context__.s([
    "LIVE_PREVIEWS",
    ()=>LIVE_PREVIEWS,
    "LIVE_SURFACES",
    ()=>LIVE_SURFACES,
    "TV_GROUPS",
    ()=>TV_GROUPS,
    "TV_KINDS",
    ()=>TV_KINDS,
    "TV_TEAMS",
    ()=>TV_TEAMS,
    "isLivePreview",
    ()=>isLivePreview,
    "isLiveSurface",
    ()=>isLiveSurface,
    "isTvGroup",
    ()=>isTvGroup,
    "isTvKind",
    ()=>isTvKind,
    "isTvTeams",
    ()=>isTvTeams
]);
const LIVE_PREVIEWS = [
    "dir-events",
    "dir-empty",
    "dir-unavailable",
    "event-trip",
    "event-tournament",
    "event-league",
    "event-missing",
    "watch-organizer-link",
    "watch-organizer-public",
    "watch-organizer-private",
    "watch-player-share",
    "watch-player-no-share"
];
const isLivePreview = (value)=>LIVE_PREVIEWS.includes(value);
const LIVE_SURFACES = [
    [
        "desktop",
        "Website desktop"
    ],
    [
        "mobile",
        "Website mobile"
    ],
    [
        "app",
        "App"
    ]
];
const isLiveSurface = (value)=>LIVE_SURFACES.some(([id])=>id === value);
const TV_KINDS = [
    [
        "trip",
        "Golf trip"
    ],
    [
        "tournament",
        "Tournament"
    ],
    [
        "league",
        "League"
    ]
];
const isTvKind = (value)=>TV_KINDS.some(([id])=>id === value);
const TV_TEAMS = [
    [
        "two",
        "2 Teams"
    ],
    [
        "pairs",
        "Pairs"
    ],
    [
        "3ball",
        "3-Ball"
    ],
    [
        "4ball",
        "4-Ball"
    ]
];
const isTvTeams = (value)=>TV_TEAMS.some(([id])=>id === value);
const TV_GROUPS = [
    [
        "2",
        "Groups of 2"
    ],
    [
        "3",
        "Groups of 3"
    ],
    [
        "4",
        "Groups of 4"
    ]
];
const isTvGroup = (value)=>TV_GROUPS.some(([id])=>id === value);
}),
"[project]/lib/dev/mockDraft.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "MOCK_DRAFT_EVENT",
    ()=>MOCK_DRAFT_EVENT,
    "MOCK_DRAFT_PRESETS",
    ()=>MOCK_DRAFT_PRESETS,
    "MOCK_DRAFT_PRESET_IDS",
    ()=>MOCK_DRAFT_PRESET_IDS,
    "MOCK_DRAFT_TRIP",
    ()=>MOCK_DRAFT_TRIP,
    "mockChecks",
    ()=>mockChecks,
    "mockDraftControl",
    ()=>mockDraftControl,
    "mockDraftTransport",
    ()=>mockDraftTransport,
    "mockInstruction",
    ()=>mockInstruction,
    "mockPick",
    ()=>mockPick,
    "mockRead",
    ()=>mockRead,
    "mockStart",
    ()=>mockStart,
    "mockTurn",
    ()=>mockTurn,
    "mockViewerId",
    ()=>mockViewerId,
    "mockViewerLabel",
    ()=>mockViewerLabel,
    "mockViewers",
    ()=>mockViewers,
    "newMockDraft",
    ()=>newMockDraft,
    "readMockDraft",
    ()=>readMockDraft,
    "subscribeMockDraft",
    ()=>subscribeMockDraft,
    "validMockViewer",
    ()=>validMockViewer,
    "writeMockDraft",
    ()=>writeMockDraft
]);
/**
 * DEV ONLY: Mock draft test runs (project_specs.md "Dev simulator: Mock Draft + Mock Match Selection test runs").
 * A pretend Team Draft server that lives in browser storage and follows the SAME rules as the real route
 * (lib/platform/teamDraftPicks.ts): the phone's real Draft Room talks to it in live mode, and the simulator's test panel
 * reads the same store to show who's in control, what to do next, the checks and the log. Never touches the database.
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraftPicks$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/teamDraftPicks.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/teamDraft.ts [app-rsc] (ecmascript)");
;
;
const MOCK_DRAFT_TRIP = "mock-team-draft";
const MOCK_DRAFT_PRESETS = [
    {
        id: "2t-8-snake",
        label: "2 Teams · 8 players · Snake",
        teamType: "2 Teams",
        players: 8,
        order: "Snake"
    },
    {
        id: "2t-6-straight",
        label: "2 Teams · 6 players · Straight",
        teamType: "2 Teams",
        players: 6,
        order: "Straight"
    },
    {
        id: "pairs-8",
        label: "Pairs · 8 players (4 teams)",
        teamType: "Pairs",
        players: 8,
        order: "Snake"
    },
    {
        id: "3ball-12",
        label: "3-Ball · 12 players · Straight",
        teamType: "3-Ball",
        players: 12,
        order: "Straight"
    },
    {
        id: "4ball-16",
        label: "4-Ball · 16 players (4 teams)",
        teamType: "4-Ball",
        players: 16,
        order: "Snake"
    },
    // Wrong number of players (everyone must be on a team, every team the same size): the draft must refuse to start.
    {
        id: "2t-7",
        label: "Can't start · 2 Teams with 7 (odd)",
        teamType: "2 Teams",
        players: 7,
        order: "Snake",
        wrongCount: true
    },
    {
        id: "pairs-7",
        label: "Can't start · Pairs with 7",
        teamType: "Pairs",
        players: 7,
        order: "Snake",
        wrongCount: true
    },
    {
        id: "3ball-10",
        label: "Can't start · 3-Ball with 10",
        teamType: "3-Ball",
        players: 10,
        order: "Snake",
        wrongCount: true
    },
    {
        id: "4ball-10",
        label: "Can't start · 4-Ball with 10",
        teamType: "4-Ball",
        players: 10,
        order: "Snake",
        wrongCount: true
    },
    {
        id: "no-captain",
        label: "2 Teams · a team has no captain",
        teamType: "2 Teams",
        players: 8,
        order: "Snake",
        missingCaptain: true
    }
];
const MOCK_DRAFT_PRESET_IDS = MOCK_DRAFT_PRESETS.map((preset)=>preset.id);
const validMockViewer = (value)=>value === "organizer" || value === "player" || typeof value === "string" && /^captain-([0-9]|[1-5][0-9]|6[0-3])$/.test(value);
const NAMES = [
    "Cade",
    "Alex",
    "Jordan",
    "Sam",
    "Casey",
    "Riley",
    "Jamie",
    "Drew",
    "Morgan",
    "Taylor",
    "Avery",
    "Parker",
    "Quinn",
    "Reese",
    "Blake",
    "Hayden"
];
function newMockDraft(id) {
    const preset = MOCK_DRAFT_PRESETS.find((item)=>item.id === id) ?? MOCK_DRAFT_PRESETS[0];
    const members = NAMES.slice(0, preset.players).map((name, index)=>({
            profileId: `mock-${index}`,
            name: index === 0 ? `${name} (organizer)` : name
        }));
    const settings = {
        teamType: preset.teamType,
        order: preset.order,
        method: "Captain's Picks"
    };
    const teams = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraftPicks$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["draftBoardFor"])(members, {}, settings, []).teamCount;
    const captains = Object.fromEntries(Array.from({
        length: teams
    }, (_, team)=>[
            String(team),
            members[team + 1].profileId
        ]).filter(([team])=>!("missingCaptain" in preset && preset.missingCaptain && team === String(teams - 1))));
    return {
        preset: preset.id,
        members,
        captains,
        settings,
        organizer: members[0].profileId,
        draft: {
            startedAt: null,
            completedAt: null,
            picks: []
        },
        submittedTeams: null,
        log: []
    };
}
function mockViewerId(store, viewer) {
    if (viewer === "organizer") return store.organizer;
    if (viewer === "player") {
        const special = new Set([
            store.organizer,
            ...Object.values(store.captains)
        ]);
        return [
            ...store.members
        ].reverse().find((member)=>!special.has(member.profileId))?.profileId ?? store.organizer;
    }
    return store.captains[viewer.slice("captain-".length)] ?? `no-captain-${viewer}`;
}
function mockViewerLabel(store, viewer) {
    if (viewer === "organizer") return "Organizer";
    const id = mockViewerId(store, viewer);
    const name = store.members.find((member)=>member.profileId === id)?.name ?? "nobody";
    return viewer === "player" ? `Player (${name})` : `Team ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["teamLetter"])(Number(viewer.slice(8)))} captain (${name})`;
}
function mockViewers(store) {
    const teams = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraftPicks$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["draftBoardFor"])(store.members, store.captains, store.settings, []).teamCount;
    return [
        "organizer",
        ...Array.from({
            length: teams
        }, (_, team)=>`captain-${team}`),
        "player"
    ];
}
const boardOf = (store)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraftPicks$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["draftBoardFor"])(store.members, store.captains, store.settings, store.draft.picks);
const nameOf = (store, id)=>store.members.find((member)=>member.profileId === id)?.name ?? id;
const log = (store, entry)=>({
        ...store,
        log: [
            ...store.log,
            {
                ...entry,
                at: store.log.length + 1
            }
        ]
    });
function mockRead(store, viewer) {
    const id = mockViewerId(store, viewer);
    const captains = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraftPicks$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["draftCaptainsFor"])(store.captains, store.members, boardOf(store).teamCount);
    const captainOf = captains.indexOf(id);
    return {
        members: store.members,
        captains,
        settings: store.settings,
        draft: store.draft,
        viewer: {
            profileId: id,
            isOrganizer: id === store.organizer,
            captainOf: captainOf < 0 ? null : captainOf
        }
    };
}
function mockStart(store, viewer, kind = "start") {
    const who = mockViewerLabel(store, viewer);
    const refuse = (error)=>({
            store: log(store, {
                who,
                text: `Start refused: ${error}`,
                ok: false,
                kind: kind === "probe" ? "probe" : "refused"
            }),
            error
        });
    if (mockViewerId(store, viewer) !== store.organizer) return refuse("Only the organizer can start the draft.");
    if (boardOf(store).countError) return refuse(boardOf(store).countError);
    if (boardOf(store).missingCaptains.length) return refuse("Every team needs a captain first (Settings → Players).");
    if (store.draft.startedAt) return {
        store,
        error: null
    };
    return {
        store: log({
            ...store,
            draft: {
                ...store.draft,
                startedAt: new Date(Date.UTC(2027, 3, 20, 18)).toISOString()
            }
        }, {
            who,
            text: "Started the draft",
            ok: true,
            kind: "start"
        }),
        error: null
    };
}
function mockPick(store, viewer, player, pickNumber, kind = "pick") {
    const id = mockViewerId(store, viewer);
    const who = mockViewerLabel(store, viewer);
    const board = boardOf(store);
    const error = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraftPicks$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["draftPickError"])(board, store.captains, store.members, {
        viewer: id,
        isOrganizer: id === store.organizer,
        started: !!store.draft.startedAt,
        completed: !!store.draft.completedAt,
        settings: store.settings,
        player,
        pickNumber,
        picksSoFar: store.draft.picks.length
    });
    if (error) return {
        store: log(store, {
            who,
            text: `Tried to draft ${nameOf(store, player)} — refused: ${error}`,
            ok: false,
            kind: kind === "probe" ? "probe" : "refused"
        }),
        error
    };
    const pick = {
        pickNumber,
        profileId: player,
        team: board.turn,
        pickedBy: id,
        pickedAt: new Date(Date.UTC(2027, 3, 20, 18, pickNumber)).toISOString()
    };
    const next = log({
        ...store,
        draft: {
            ...store.draft,
            picks: [
                ...store.draft.picks,
                pick
            ]
        }
    }, {
        who,
        text: `Drafted ${nameOf(store, player)} → Team ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["teamLetter"])(board.turn)}`,
        ok: true,
        kind: "pick"
    });
    return {
        store: next,
        error: null
    };
}
function mockDraftControl(store, viewer, action) {
    if (mockViewerId(store, viewer) !== store.organizer) return {
        store,
        error: "Only the organizer can reset or confirm."
    };
    if (store.draft.completedAt) return {
        store,
        error: "Selections are already confirmed."
    };
    if (action === "reset") return {
        store: {
            ...store,
            submittedTeams: null,
            draft: {
                startedAt: null,
                completedAt: null,
                picks: []
            }
        },
        error: null
    };
    const board = boardOf(store);
    if (!board.done || !store.draft.startedAt) return {
        store,
        error: "Complete all selections first."
    };
    return {
        store: {
            ...store,
            submittedTeams: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraftPicks$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["draftTeamsAsSetup"])(board, store.members),
            draft: {
                ...store.draft,
                completedAt: new Date().toISOString()
            }
        },
        error: null
    };
}
function mockTurn(store) {
    const board = boardOf(store);
    if (board.turn === null || !store.draft.startedAt || store.draft.completedAt) return {
        onClock: null,
        wrong: null
    };
    const onClock = `captain-${board.turn}`;
    const wrong = mockViewers(store).find((viewer)=>viewer.startsWith("captain-") && viewer !== onClock) ?? "player";
    return {
        onClock,
        wrong
    };
}
function mockChecks(store) {
    const refused = (match)=>store.log.some((entry)=>!entry.ok && match.test(entry.text));
    const board = boardOf(store);
    const preset = MOCK_DRAFT_PRESETS.find((item)=>item.id === store.preset);
    if ("wrongCount" in preset && preset.wrongCount) return [
        {
            id: "no-start",
            label: "The draft can't start with the wrong number of players",
            state: refused(/multiples of|even number|at least/) ? "pass" : store.draft.startedAt ? "fail" : "pending"
        },
        {
            id: "no-pick",
            label: "Nobody can pick",
            state: store.draft.picks.length ? "fail" : refused(/refused/) ? "pass" : "pending"
        }
    ];
    if ("missingCaptain" in preset && preset.missingCaptain) return [
        {
            id: "no-start",
            label: "The draft can't start while a team has no captain",
            state: refused(/captain first/) ? "pass" : store.draft.startedAt ? "fail" : "pending"
        },
        {
            id: "no-pick",
            label: "Nobody can pick",
            state: store.draft.picks.length ? "fail" : refused(/refused/) ? "pass" : "pending"
        }
    ];
    // Replay the saved picks: each must have gone to the team the rules said was on the clock.
    let orderOk = true;
    for(let index = 0; index < store.draft.picks.length; index++){
        const before = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraftPicks$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["draftBoardFor"])(store.members, store.captains, store.settings, store.draft.picks.slice(0, index));
        if (before.turn !== store.draft.picks[index].team) orderOk = false;
    }
    const pickedBeforeStart = store.draft.picks.some((pick)=>store.draft.startedAt && pick.pickedAt < store.draft.startedAt);
    return [
        {
            id: "before-start",
            label: "Picking can't start before Start team draft",
            state: pickedBeforeStart ? "fail" : refused(/hasn't started/) ? "pass" : "pending"
        },
        {
            id: "on-clock",
            label: "Only the captain on the clock (or the organizer) can pick",
            state: refused(/not your pick/) ? "pass" : "pending"
        },
        {
            id: "order",
            label: `Pick order follows ${store.settings.order}${Number.isFinite(board.capacity) ? ", skipping full teams" : ""}`,
            state: !orderOk ? "fail" : store.draft.picks.length >= 2 ? "pass" : "pending"
        },
        {
            id: "no-double",
            label: "A drafted player can't be drafted again",
            state: refused(/already on a team/) ? "pass" : "pending"
        },
        {
            id: "full",
            label: `Every team ends with exactly ${board.capacity} players (no team goes over)`,
            state: board.teams.some((team)=>team.length > board.capacity) ? "fail" : board.done ? board.teams.every((team)=>team.length === board.capacity) ? "pass" : "fail" : "pending"
        },
        {
            id: "saved",
            label: "The last pick finishes the draft, everyone is on a team, and the teams are saved",
            state: store.draft.completedAt ? store.submittedTeams?.flat().length === store.members.length ? "pass" : "fail" : "pending"
        }
    ];
}
function mockInstruction(store, viewer) {
    const board = boardOf(store);
    const label = mockViewerLabel(store, viewer);
    if (store.draft.completedAt) return "Draft complete — the teams are saved. Press Reset, or pick another setup.";
    if (board.countError) return `Wrong number of players: ${board.countError} As the Organizer, try Start team draft (or press "Try a wrong move") — it should be refused.`;
    if (board.missingCaptains.length) return `Team ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["teamLetter"])(board.missingCaptains[0])} has no captain. As the Organizer, try Start team draft (or press "Try a wrong move") — it should be refused.`;
    if (!store.draft.startedAt) return viewer === "organizer" ? "You're the Organizer. Tap Start team draft in the phone. (Optional first: press \"Try a wrong move\" — an early pick should be refused.)" : `You're ${label}: you should see "Waiting for the organizer to start the draft" and no Draft buttons. Switch to Organizer to start.`;
    const { onClock } = mockTurn(store);
    const clockLabel = mockViewerLabel(store, onClock);
    if (viewer === onClock) return `You're on the clock (Team ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["teamLetter"])(board.turn)}). Open Players in the phone and tap Draft on anyone.`;
    if (viewer === "organizer") return `${clockLabel} is on the clock. As the Organizer you can pick for them too — or switch to ${clockLabel}.`;
    return `${clockLabel} is on the clock. You're ${label}: you shouldn't see any Draft buttons. Switch to ${clockLabel} to pick.`;
}
// --- Browser storage (shared by the simulator panel and the phone, same origin) ---------------------------------------
const KEY = "maroon-mock-team-draft";
const MOCK_DRAFT_EVENT = "maroon-mock-team-draft";
function readMockDraft(preset) {
    try {
        const saved = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
        if (saved?.preset === preset && Array.isArray(saved.members)) return saved;
    } catch  {}
    return writeMockDraft(newMockDraft(preset));
}
function writeMockDraft(store) {
    try {
        window.localStorage.setItem(KEY, JSON.stringify(store));
    } catch  {}
    window.dispatchEvent(new Event(MOCK_DRAFT_EVENT));
    return store;
}
function subscribeMockDraft(change) {
    const storage = (event)=>{
        if (event.key === KEY) change();
    };
    window.addEventListener("storage", storage);
    window.addEventListener(MOCK_DRAFT_EVENT, change);
    return ()=>{
        window.removeEventListener("storage", storage);
        window.removeEventListener(MOCK_DRAFT_EVENT, change);
    };
}
function mockDraftTransport(preset, viewer) {
    return {
        load: async ()=>({
                ok: true,
                body: mockRead(readMockDraft(preset), viewer)
            }),
        send: async (payload)=>{
            const store = readMockDraft(preset);
            const result = payload.action === "reset" || payload.action === "confirm" ? mockDraftControl(store, viewer, payload.action) : payload.action === "start" ? mockStart(store, viewer) : mockPick(store, viewer, String(payload.player), Number(payload.pickNumber));
            writeMockDraft(result.store);
            return result.error ? {
                ok: false,
                body: {
                    error: result.error
                }
            } : {
                ok: true,
                body: mockRead(result.store, viewer)
            };
        },
        subscribe: subscribeMockDraft
    };
}
}),
"[project]/lib/dev/mockMatchSelection.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "MATCH_SEL_VIEWERS",
    ()=>MATCH_SEL_VIEWERS,
    "MOCK_MATCH_EVENT",
    ()=>MOCK_MATCH_EVENT,
    "MOCK_MATCH_PRESETS",
    ()=>MOCK_MATCH_PRESETS,
    "MOCK_MATCH_PRESET_IDS",
    ()=>MOCK_MATCH_PRESET_IDS,
    "catchUpMock",
    ()=>catchUpMock,
    "jumpMockClock",
    ()=>jumpMockClock,
    "matchViewer",
    ()=>matchViewer,
    "matchViewerLabel",
    ()=>matchViewerLabel,
    "mockMatchAct",
    ()=>mockMatchAct,
    "mockMatchChecks",
    ()=>mockMatchChecks,
    "mockMatchInstruction",
    ()=>mockMatchInstruction,
    "mockMatchNext",
    ()=>mockMatchNext,
    "mockMatchRaw",
    ()=>mockMatchRaw,
    "mockMatchRead",
    ()=>mockMatchRead,
    "mockMatchTransport",
    ()=>mockMatchTransport,
    "mockMatchWrongMove",
    ()=>mockMatchWrongMove,
    "newLocalMatch",
    ()=>newLocalMatch,
    "newMockMatch",
    ()=>newMockMatch,
    "readMockMatch",
    ()=>readMockMatch,
    "subscribeMockMatch",
    ()=>subscribeMockMatch,
    "writeMockMatch",
    ()=>writeMockMatch
]);
/**
 * DEV ONLY: a pretend Match Selection server in browser storage (project_specs.md "Match Selection: rebuilt room,
 * captains, saved and final" → Mock match selection). It runs the SAME rules as the real route
 * (lib/platform/matchSelection.ts) with its own clock (so "Jump the clock" can test timers), and powers:
 *   - the simulator's Mock match selection test run (setups, controller, checks, log), and
 *   - Match Selection on simulator samples and dev trips that aren't saved trips (no database there).
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchSelection$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/matchSelection.ts [app-rsc] (ecmascript)");
;
const MATCH_SEL_VIEWERS = [
    "organizer",
    "captain-0",
    "captain-1",
    "player"
];
const NAMES = [
    "Alex",
    "Jordan",
    "Sam",
    "Casey",
    "Riley",
    "Jamie",
    "Drew",
    "Morgan",
    "Taylor",
    "Avery",
    "Parker",
    "Quinn",
    "Reese",
    "Blake",
    "Hayden",
    "Rowan"
];
const round = (type, perSide, matches, extra = {})=>({
        key: "1-0",
        number: 2,
        course: "Troon North · Monument",
        format: perSide === 2 ? "Fourball" : "Singles",
        type,
        matches,
        perSide,
        rankMinutes: 10,
        putForwardMinutes: 5,
        responseMinutes: 3,
        ...extra
    });
const MOCK_MATCH_PRESETS = [
    {
        id: "response-singles",
        label: "Response · Singles 4 v 4",
        round: round("Response", 1, 4),
        perTeam: 4
    },
    {
        id: "response-pairs",
        label: "Response · Pairs (2 v 2), 4 per team",
        round: round("Response", 2, 2),
        perTeam: 4
    },
    {
        id: "response-singles-partial",
        label: "Some selected · Singles (2 of 4 matches)",
        round: round("Response", 1, 4),
        perTeam: 4,
        partial: true
    },
    {
        id: "response-pairs-partial",
        label: "Some selected · Pairs (1 of 2 matches)",
        round: round("Response", 2, 2),
        perTeam: 4,
        partial: true
    },
    {
        id: "ranks-singles",
        label: "Ranks · Singles 4 v 4",
        round: round("Ranks", 1, 4),
        perTeam: 4
    },
    {
        id: "ranks-pairs",
        label: "Ranks · Pairs (2 v 2), 4 per team",
        round: round("Ranks", 2, 2),
        perTeam: 4
    },
    {
        id: "randomized",
        label: "Randomized · Singles 4 v 4",
        round: round("Randomized", 1, 4),
        perTeam: 4
    },
    {
        id: "response-timeout",
        label: "Response · a turn times out (use Jump the clock)",
        round: round("Response", 1, 4, {
            putForwardMinutes: 1,
            responseMinutes: 1
        }),
        perTeam: 4,
        timeout: true
    },
    {
        id: "ranks-timeout",
        label: "Ranks · the window times out (use Jump the clock)",
        round: round("Ranks", 1, 4, {
            rankMinutes: 1
        }),
        perTeam: 4,
        timeout: true
    },
    {
        id: "locked",
        label: "Round already played (locked)",
        round: round("Response", 1, 4),
        perTeam: 4,
        locked: true
    },
    {
        id: "short-teams",
        label: "Teams too small (can't start)",
        round: round("Response", 1, 4),
        perTeam: 3
    }
];
const MOCK_MATCH_PRESET_IDS = MOCK_MATCH_PRESETS.map((preset)=>preset.id);
function newMockMatch(id) {
    const preset = MOCK_MATCH_PRESETS.find((item)=>item.id === id) ?? MOCK_MATCH_PRESETS[0];
    const members = [
        {
            profileId: "mm-org",
            name: "Cade (organizer)"
        },
        ...NAMES.slice(0, preset.perTeam * 2).map((name, index)=>({
                profileId: `mm-${index}`,
                name,
                handicap: 4 + index
            }))
    ];
    const rosters = [
        members.slice(1, 1 + preset.perTeam).map((m)=>m.profileId),
        members.slice(1 + preset.perTeam).map((m)=>m.profileId)
    ];
    let store = {
        key: `mock:${id}`,
        members,
        rosters,
        captains: [
            rosters[0][0],
            rosters[1][0]
        ],
        teamNames: [
            "Maroon",
            "White"
        ],
        organizer: "mm-org",
        rounds: {
            [preset.round.key]: {
                round: preset.round,
                locked: "locked" in preset && preset.locked,
                state: null
            }
        },
        clockOffset: 0,
        log: []
    };
    // Use the real selection rules to submit half the matches, leaving the remaining slots open.
    if ("partial" in preset && preset.partial) {
        const target = Math.floor(preset.round.matches / 2) * 2 * preset.round.perSide;
        for(let step = 0; step < 100 && (store.rounds[preset.round.key].state?.spots.filter((spot)=>spot.submitted).length ?? 0) < target; step++){
            const next = mockMatchNext(store);
            if (!next) break;
            const result = mockMatchAct(store, preset.round.key, next.viewer, next.input, {
                random: ()=>0.42
            });
            if (result.error) throw new Error(result.error);
            store = result.store;
        }
    }
    return store;
}
function newLocalMatch(key, members, rosters, teamNames, rounds) {
    return {
        key,
        members,
        rosters,
        captains: [
            rosters[0][0] ?? null,
            rosters[1][0] ?? null
        ],
        teamNames,
        organizer: "local-organizer",
        rounds: Object.fromEntries(rounds.map((item)=>[
                item.round.key,
                {
                    round: item.round,
                    locked: item.locked,
                    state: null
                }
            ])),
        clockOffset: 0,
        log: []
    };
}
function matchViewer(store, viewer) {
    if (viewer === "organizer") return {
        profileId: store.organizer,
        isOrganizer: true,
        captainOf: null,
        team: null
    };
    if (viewer === "player") {
        const id = [
            ...store.rosters[1]
        ].reverse().find((member)=>member !== store.captains[1]) ?? store.rosters[1][0];
        return {
            profileId: id,
            isOrganizer: false,
            captainOf: null,
            team: 1
        };
    }
    const team = viewer === "captain-0" ? 0 : 1;
    return {
        profileId: store.captains[team] ?? `no-captain-${team}`,
        isOrganizer: false,
        captainOf: store.captains[team] ? team : null,
        team
    };
}
function matchViewerLabel(store, viewer) {
    if (viewer === "organizer") return "Organizer";
    const id = matchViewer(store, viewer).profileId;
    const name = store.members.find((member)=>member.profileId === id)?.name ?? "nobody";
    return viewer === "player" ? `Player (${name}, ${store.teamNames[1]})` : `${store.teamNames[viewer === "captain-0" ? 0 : 1]} captain (${name})`;
}
const now = (store)=>Date.now() + store.clockOffset;
const add = (store, entry)=>({
        ...store,
        log: [
            ...store.log,
            {
                ...entry,
                at: store.log.length + 1
            }
        ]
    });
function catchUpMock(store, random = Math.random) {
    let next = store;
    for (const [key, item] of Object.entries(store.rounds)){
        if (!item.state) continue;
        const { state, events } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchSelection$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["catchUpSelection"])(item.round, store.rosters, item.state, now(store), random);
        if (state === item.state) continue;
        next = {
            ...next,
            rounds: {
                ...next.rounds,
                [key]: {
                    ...item,
                    state
                }
            }
        };
        for (const event of events)next = add(next, event);
        if (state.completedAt && !item.state.completedAt) next = add(next, {
            who: "Server",
            text: "All matches set — the round's selection is complete and saved",
            ok: true
        });
    }
    return next;
}
function mockMatchRead(store, roundKey, viewer) {
    const item = store.rounds[roundKey];
    if (!item) return {
        ok: false,
        error: "This round isn't set up for match selection."
    };
    return {
        ok: true,
        body: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchSelection$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["selectionResponse"])({
            round: item.round,
            members: store.members,
            rosters: store.rosters,
            captains: store.captains,
            teamNames: store.teamNames,
            state: item.state,
            viewer: matchViewer(store, viewer),
            now: now(store)
        })
    };
}
function mockMatchAct(store, roundKey, viewer, input, options = {}) {
    let next = catchUpMock(store, options.random);
    const item = next.rounds[roundKey];
    const who = matchViewerLabel(next, viewer);
    if (!item) return {
        store: next,
        error: "This round isn't set up for match selection."
    };
    const describe = (text)=>input.action === "place" ? `${text} (${next.members.find((m)=>m.profileId === input.player)?.name ?? input.player})` : text;
    if (item.locked && !item.state?.completedAt) {
        const error = "This round has been played — its matches are locked.";
        return {
            store: add(next, {
                who,
                text: describe(`Tried to ${input.action} — refused: ${error}`),
                ok: false,
                probe: options.probe
            }),
            error
        };
    }
    const result = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchSelection$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["applySelection"])(item.round, next.rosters, item.state, matchViewer(next, viewer), input, now(next), options.random);
    if (result.error) return {
        store: add(next, {
            who,
            text: describe(`Tried to ${input.action} — refused: ${result.error}`),
            ok: false,
            probe: options.probe
        }),
        error: result.error
    };
    next = add({
        ...next,
        rounds: {
            ...next.rounds,
            [roundKey]: {
                ...item,
                state: result.state
            }
        }
    }, {
        who,
        text: describe(result.event),
        ok: true
    });
    if (result.state?.confirmedAt) next = add(next, {
        who: "Server",
        text: `All matches set — saved: ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchSelection$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["selectionResults"])(item.round, result.state).map((m, i)=>`M${i + 1} ${m.a.map((id)=>nameOf(next, id)).join("+")} v ${m.b.map((id)=>nameOf(next, id)).join("+")}`).join(" · ")}`,
        ok: true
    });
    // The check "the other team can't see unsubmitted / unlocked picks": look at it from the other captain's side.
    const hiddenNow = (result.state?.spots ?? []).filter((spot)=>!spot.submitted);
    if (hiddenNow.length && hiddenNow.every((spot)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchSelection$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["visibleSpots"])(result.state, matchViewer(next, spot.team === 0 ? "captain-1" : "captain-0")).some((v)=>v.match === spot.match && v.team === spot.team && v.slot === spot.slot && v.hidden))) next = {
        ...next,
        hiddenVerified: true
    };
    return {
        store: next,
        error: null
    };
}
const nameOf = (store, id)=>store.members.find((member)=>member.profileId === id)?.name ?? id;
function mockMatchChecks(store, presetId) {
    const preset = MOCK_MATCH_PRESETS.find((item)=>item.id === presetId);
    const item = Object.values(store.rounds)[0];
    const refused = (pattern)=>store.log.some((entry)=>!entry.ok && pattern.test(entry.text));
    const state = item.state;
    const complete = !!state?.completedAt;
    if ("locked" in preset && preset.locked) return [
        {
            id: "locked",
            label: "A played round can't be changed",
            state: refused(/locked/) ? "pass" : state ? "fail" : "pending"
        }
    ];
    if (preset.perTeam < preset.round.matches * preset.round.perSide) return [
        {
            id: "short",
            label: "Can't start when a team is too small for the round",
            state: refused(/needs \d+ players/) ? "pass" : state ? "fail" : "pending"
        }
    ];
    const unique = !state || new Set(state.spots.map((spot)=>spot.profileId)).size === state.spots.length;
    const sidesOk = !state || state.spots.every((spot)=>store.rosters[spot.team].includes(spot.profileId));
    const base = preset.round.type === "Randomized" ? [
        {
            id: "org-only",
            label: "Only the organizer can randomize",
            state: refused(/Only the organizer can randomize/) ? "pass" : "pending"
        },
        {
            id: "draw",
            label: "The draw uses every player once, each on their own team",
            state: complete ? unique && sidesOk && state.spots.length === preset.round.matches * preset.round.perSide * 2 ? "pass" : "fail" : "pending"
        }
    ] : [
        {
            id: "right-captain",
            label: "Only the right captain (or the organizer) can place",
            state: refused(/Only .* captain|turn on Match/) ? "pass" : "pending"
        },
        {
            id: "hidden",
            label: preset.round.type === "Ranks" ? "The other team can't see ranks until they're locked" : "The other team can't see a pick until it's submitted",
            state: store.hiddenVerified ? "pass" : "pending"
        },
        {
            id: "no-double",
            label: "A player can't be in two matches",
            state: !unique ? "fail" : refused(/already in a match/) || complete ? "pass" : "pending"
        }
    ];
    const timeout = "timeout" in preset && preset.timeout;
    return [
        ...base,
        ...timeout ? [
            {
                id: "timer",
                label: "When time runs out, only empty spots are filled, from that team",
                state: store.log.some((entry)=>entry.who === "Timer") ? sidesOk && unique ? "pass" : "fail" : "pending"
            }
        ] : [],
        {
            id: "saved",
            label: "When every match is set, the round is complete and the matches are saved",
            state: complete ? unique && sidesOk ? "pass" : "fail" : "pending"
        }
    ];
}
function mockMatchInstruction(store, presetId, viewer) {
    const preset = MOCK_MATCH_PRESETS.find((item)=>item.id === presetId);
    const item = Object.values(store.rounds)[0];
    const state = item.state;
    const label = matchViewerLabel(store, viewer);
    if (state?.completedAt) return "Done — every match is set and saved. Press Reset or pick another setup.";
    if (item.locked) return "This round has been played. Try anything (or press \"Try a wrong move\") — it must be refused.";
    if (preset.perTeam < preset.round.matches * preset.round.perSide) return "A team is too small for this round. As the Organizer, try Start — it must be refused.";
    if (!state) return viewer === "organizer" ? preset.round.type === "Randomized" ? "Tap Randomize in the phone (try it as a captain first — it should be refused)." : "Tap Start in the phone." : `You're ${label}: nothing to do until the organizer starts. Switch to Organizer.`;
    const timeout = "timeout" in preset && preset.timeout;
    if (preset.round.type === "Response") {
        const turn = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchSelection$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["responseTurn"])(item.round, state.spots);
        const who = store.teamNames[turn.team];
        const verb = turn.opening ? "put forward" : "respond";
        if (timeout) return `${who} is on the clock to ${verb} for Match ${turn.match + 1}. Press "Jump the clock" to let the time run out — the empty spot should be filled at random from ${who}.`;
        return viewer === `captain-${turn.team}` || viewer === "organizer" ? `Your turn (${who}) to ${verb} for Match ${turn.match + 1}: tap the glowing box, pick ${item.round.perSide === 1 ? "a player" : `${item.round.perSide} players`}, then Submit.` : `${who} captain is on the clock. As ${label} you can't place for them, and you shouldn't see their pick until it's submitted. Switch to ${who} captain.`;
    }
    if (timeout) return "Rank a spot or two, then press \"Jump the clock\": the empty ranks should fill at random and both teams be revealed.";
    const mineTeam = viewer === "captain-0" ? 0 : viewer === "captain-1" ? 1 : null;
    if (mineTeam === null) return viewer === "organizer" ? "Switch to each captain to rank their team (the organizer can too). The other captain shouldn't see them until both lock in." : `As ${label} you can't see either team's ranks until both lock in.`;
    return state.locked[mineTeam] ? `${store.teamNames[mineTeam]} is locked in. Switch to the other captain — they still shouldn't see your ranks.` : `Rank ${store.teamNames[mineTeam]}: tap each Rank box and pick a player, then Lock in ranks.`;
}
function jumpMockClock(store) {
    const deadline = Object.values(store.rounds).map((item)=>item.state?.deadline).find(Boolean);
    if (!deadline) return store;
    const jumped = {
        ...store,
        clockOffset: store.clockOffset + Math.max(0, Date.parse(deadline) - now(store)) + 1000
    };
    return catchUpMock(add(jumped, {
        who: "Test panel",
        text: "Jumped the clock past the deadline",
        ok: true
    }));
}
function mockMatchNext(store) {
    const [roundKey, item] = Object.entries(store.rounds)[0];
    void roundKey;
    const state = item.state;
    if (item.locked || state?.completedAt) return null;
    if (!state) return {
        viewer: "organizer",
        input: item.round.type === "Randomized" ? {
            action: "randomize"
        } : {
            action: "start"
        }
    };
    const free = (team)=>store.rosters[team].filter((id)=>!state.spots.some((spot)=>spot.profileId === id));
    if (item.round.type === "Response") {
        const turn = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchSelection$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["responseTurn"])(item.round, state.spots);
        const viewer = `captain-${turn.team}`;
        for(let slot = 0; slot < item.round.perSide; slot++)if (!state.spots.some((spot)=>spot.match === turn.match && spot.team === turn.team && spot.slot === slot)) return {
            viewer,
            input: {
                action: "place",
                match: turn.match,
                team: turn.team,
                slot,
                player: free(turn.team)[0]
            }
        };
        return {
            viewer,
            input: {
                action: "submit"
            }
        };
    }
    for (const team of [
        0,
        1
    ]){
        if (state.locked[team]) continue;
        const viewer = `captain-${team}`;
        for(let match = 0; match < item.round.matches; match++)for(let slot = 0; slot < item.round.perSide; slot++)if (!state.spots.some((spot)=>spot.match === match && spot.team === team && spot.slot === slot)) return {
            viewer,
            input: {
                action: "place",
                match,
                team,
                slot,
                player: free(team)[0]
            }
        };
        return {
            viewer,
            input: {
                action: "lock",
                team
            }
        };
    }
    return null;
}
function mockMatchWrongMove(store) {
    const item = Object.values(store.rounds)[0];
    const state = item.state;
    if (item.locked || !state) return item.round.type === "Randomized" && !item.locked ? {
        viewer: "captain-0",
        input: {
            action: "randomize"
        }
    } : {
        viewer: item.locked ? "organizer" : "captain-0",
        input: item.round.type === "Randomized" ? {
            action: "randomize"
        } : {
            action: "start"
        }
    };
    const finalSpot = state.spots.find((spot)=>spot.submitted);
    if (item.round.type === "Response") {
        const turn = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchSelection$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["responseTurn"])(item.round, state.spots);
        if (turn && finalSpot && finalSpot.team === turn.team) return {
            viewer: `captain-${turn.team}`,
            input: {
                action: "place",
                match: turn.match,
                team: turn.team,
                slot: 0,
                player: finalSpot.profileId
            }
        };
        if (turn) return {
            viewer: `captain-${turn.team === 0 ? 1 : 0}`,
            input: {
                action: "place",
                match: turn.match,
                team: turn.team,
                slot: 0,
                player: store.rosters[turn.team][0]
            }
        };
    }
    const team = state.locked[0] ? 1 : 0;
    return {
        viewer: `captain-${team === 0 ? 1 : 0}`,
        input: {
            action: "place",
            match: 0,
            team,
            slot: 0,
            player: store.rosters[team][0]
        }
    };
}
// --- Browser storage (shared by the simulator panel and the phone) ----------------------------------------------------
const PREFIX = "maroon-mock-match:";
const MOCK_MATCH_EVENT = "maroon-mock-match";
function readMockMatch(key, fresh) {
    try {
        const saved = JSON.parse(window.localStorage.getItem(PREFIX + key) ?? "null");
        if (saved?.key === key && saved.rounds) return saved;
    } catch  {}
    return writeMockMatch(fresh());
}
function writeMockMatch(store) {
    try {
        window.localStorage.setItem(PREFIX + store.key, JSON.stringify(store));
    } catch  {}
    window.dispatchEvent(new Event(MOCK_MATCH_EVENT));
    return store;
}
function subscribeMockMatch(change) {
    const storage = (event)=>{
        if (event.key?.startsWith(PREFIX)) change();
    };
    window.addEventListener("storage", storage);
    window.addEventListener(MOCK_MATCH_EVENT, change);
    return ()=>{
        window.removeEventListener("storage", storage);
        window.removeEventListener(MOCK_MATCH_EVENT, change);
    };
}
const mockMatchRaw = (key)=>{
    try {
        return window.localStorage.getItem(PREFIX + key) ?? "";
    } catch  {
        return "";
    }
};
function mockMatchTransport(key, fresh, viewer) {
    return {
        subscribe: subscribeMockMatch,
        load: async (roundKey)=>{
            const before = readMockMatch(key, fresh);
            const store = catchUpMock(before);
            if (store !== before) writeMockMatch(store);
            const read = mockMatchRead(store, roundKey, viewer);
            return read.ok ? {
                ok: true,
                body: read.body
            } : {
                ok: false,
                body: {
                    error: read.error
                }
            };
        },
        send: async (roundKey, payload)=>{
            const result = mockMatchAct(readMockMatch(key, fresh), roundKey, viewer, payload);
            writeMockMatch(result.store);
            if (result.error) return {
                ok: false,
                body: {
                    error: result.error
                }
            };
            const read = mockMatchRead(result.store, roundKey, viewer);
            return read.ok ? {
                ok: true,
                body: read.body
            } : {
                ok: false,
                body: {
                    error: read.error
                }
            };
        }
    };
}
}),
"[project]/lib/dev/mockPeople.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "DEFAULT_MOCK_PERSON",
    ()=>DEFAULT_MOCK_PERSON,
    "MOCK_PERSON_IDS",
    ()=>MOCK_PERSON_IDS,
    "daysFromToday",
    ()=>daysFromToday,
    "isMockPersonId",
    ()=>isMockPersonId,
    "mockPeople",
    ()=>mockPeople,
    "mockPerson",
    ()=>mockPerson,
    "mockPersonFriends",
    ()=>mockPersonFriends,
    "mockPersonHistory",
    ()=>mockPersonHistory,
    "mockPersonProfile",
    ()=>mockPersonProfile
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleProfile.ts [app-rsc] (ecmascript)");
;
const MOCK_PERSON_IDS = [
    "cade",
    "jake",
    "mike",
    "alex",
    "sam"
];
const DEFAULT_MOCK_PERSON = "cade";
function daysFromToday(days, today = new Date()) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + days, 12);
    return date.toLocaleDateString("en-CA");
}
let tripCount = 0;
function trip(name, destination, startIn, length, players, role, today) {
    tripCount += 1;
    // A real-looking id (UUID): the profile's trip list only accepts those.
    return {
        id: `00000000-0000-4000-9000-${String(tripCount).padStart(12, "0")}`,
        name,
        destination,
        startDate: daysFromToday(startIn, today),
        endDate: daysFromToday(startIn + length - 1, today),
        status: "active",
        expectedTravelerCount: players,
        memberCount: players,
        role
    };
}
function past(name, destination, daysAgo) {
    const start = daysFromToday(-daysAgo);
    const year = Number(start.slice(0, 4));
    // Each row needs its own link (the list is keyed by it); these public-site links don't exist, like every tap-in here.
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return {
        name,
        year,
        destination,
        startDate: start,
        endDate: daysFromToday(-daysAgo + 2),
        href: `/t/${slug}/${year}`
    };
}
function coded(id, name, status, startIn, course) {
    return {
        id,
        name,
        status,
        firstDate: daysFromToday(startIn),
        lastDate: daysFromToday(startIn + 1),
        course
    };
}
function league(id, name, status, dayIn, course, playerCount) {
    return {
        id,
        name,
        status,
        date: daysFromToday(dayIn),
        course,
        playerCount
    };
}
const signedIn = (tournaments)=>({
        signedIn: true,
        ok: true,
        tournaments
    });
function mockPeople(today = new Date()) {
    tripCount = 0;
    return [
        {
            id: "cade",
            label: "Cade Barone (heavy user)",
            name: "Cade Barone",
            username: "cadebarone",
            bio: "Organizer of too many golf trips. Dallas. Will drive the green on any par 4 under 320.",
            profilePreview: "sample",
            friends: [
                "jakeparker",
                "mikechen",
                "sarahlopez",
                "tomreed",
                "chrispatel",
                "benwalker",
                "drewmorgan",
                "lukekerr"
            ],
            trips: [
                trip("Scottsdale Spring Swing", "Scottsdale, AZ", 12, 4, 12, "organizer", today),
                trip("Bandon Dunes Bucket List Trip With The Whole College Crew", "Bandon, OR", 64, 5, 16, "member", today),
                trip("The Maroon Masters 2026", "Hot Springs, AR", -40, 4, 16, "organizer", today),
                trip("Pinehurst Long Weekend", "Pinehurst, NC", -120, 3, 8, "member", today),
                trip("Myrtle Beach Bachelor Party", "Myrtle Beach, SC", -210, 4, 12, "member", today),
                trip("Kiawah Fall Classic", "Kiawah Island, SC", -330, 3, 8, "organizer", today)
            ],
            tourneys: {
                past: signedIn([
                    past("Texas Cup", "Austin, TX", 90),
                    past("Member-Guest Invitational", "Dallas, TX", 160),
                    past("Turkey Shoot", "Fort Worth, TX", 365)
                ]),
                codeTournaments: [
                    coded("mock-tourney-1", "Saturday Skins Showdown", "live", 0, "Cowboys Golf Club"),
                    coded("mock-tourney-2", "Office Scramble", "live", -1, "TPC Craig Ranch")
                ]
            },
            leagues: [
                league("mock-league-1", "Thursday Night League", "live", 0, "Stevens Park", 24),
                league("mock-league-2", "Weekend Warriors", "live", 9, "Tenison Highlands", 16),
                league("mock-league-3", "Summer Twilight Series", "ended", -70, "Cedar Crest", 20)
            ]
        },
        {
            id: "jake",
            label: "Jake Parker (organizer)",
            name: "Jake Parker",
            username: "jakeparker",
            bio: "Plays fast, putts slow. I make the spreadsheets.",
            profilePreview: "sample",
            friends: [
                "mikechen",
                "sarahlopez",
                "benwalker",
                "kylebrooks"
            ],
            trips: [
                trip("Lake Tahoe Golf + Ski", "Lake Tahoe, NV", 30, 4, 8, "organizer", today),
                trip("Hill Country Getaway", "Horseshoe Bay, TX", -95, 3, 8, "organizer", today)
            ],
            tourneys: {
                past: signedIn([
                    past("Club Championship", "Plano, TX", 140)
                ]),
                codeTournaments: [
                    coded("mock-tourney-3", "Jake's Fall Invitational", "live", 2, "The Tribute")
                ]
            },
            leagues: [
                league("mock-league-4", "Tuesday Dawn Patrol", "live", 4, "Keeton Park", 12)
            ]
        },
        {
            id: "mike",
            label: "Mike Chen (casual)",
            name: "Mike Chen",
            username: "mikechen",
            bio: "Scratch-ish on a good day. Keeping it casual.",
            profilePreview: "few",
            friends: [
                "jakeparker",
                "tomreed",
                "ryanhughes"
            ],
            trips: [
                trip("Branson Buddies Trip", "Branson, MO", -60, 3, 6, "member", today)
            ],
            tourneys: {
                past: signedIn([]),
                codeTournaments: [
                    coded("mock-tourney-4", "Charity Scramble", "ended", -20, "Timarron CC")
                ]
            },
            leagues: []
        },
        {
            id: "alex",
            label: "Alex Rivera (just invited)",
            name: "Alex Rivera",
            username: "alexrivera",
            bio: "",
            profilePreview: "few",
            friends: [
                "sarahlopez"
            ],
            trips: [
                trip("Sarah's 30th Birthday Golf Trip", "Palm Springs, CA", 21, 3, 8, "member", today)
            ],
            tourneys: {
                past: signedIn([]),
                codeTournaments: []
            },
            leagues: []
        },
        {
            id: "sam",
            label: "Sam Taylor (brand new)",
            name: "Sam Taylor",
            username: "samtaylor",
            bio: "",
            profilePreview: "none",
            friends: [],
            trips: [],
            tourneys: {
                past: signedIn([]),
                codeTournaments: []
            },
            leagues: []
        }
    ];
}
function mockPerson(id, today = new Date()) {
    const people = mockPeople(today);
    return people.find((person)=>person.id === id) ?? people[0];
}
const isMockPersonId = (value)=>MOCK_PERSON_IDS.includes(value);
function mockPersonProfile(person) {
    return {
        ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DEFAULT_SAMPLE_PROFILE"],
        displayName: person.name,
        username: person.username,
        bio: person.bio,
        links: []
    };
}
function mockPersonHistory(person) {
    const tournaments = person.tourneys.past.signedIn && person.tourneys.past.ok ? person.tourneys.past.tournaments : [];
    return {
        restricted: false,
        trips: person.trips.map((t)=>({
                id: t.id,
                name: t.name,
                destination: t.destination,
                startDate: t.startDate,
                endDate: t.endDate,
                role: t.role,
                playerCount: t.memberCount
            })),
        tournaments: tournaments.map((t, index)=>({
                slug: t.href.split("/")[2],
                name: t.name,
                year: t.year,
                label: String(t.year),
                destination: t.destination,
                startDate: t.startDate,
                endDate: t.endDate,
                team: index % 2 ? {
                    name: "Team White",
                    color: "#f4efe6"
                } : {
                    name: "Team Maroon",
                    color: "#500001"
                },
                isCaptain: index === 0
            }))
    };
}
const mockPersonFriends = (person)=>__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["SAMPLE_GOLFERS"].filter((golfer)=>person.friends.includes(golfer.username));
}),
"[project]/lib/dev/sampleNotifications.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ALL_NOTIFICATION_PREVIEWS",
    ()=>ALL_NOTIFICATION_PREVIEWS,
    "NOTIFICATION_PREVIEWS",
    ()=>NOTIFICATION_PREVIEWS,
    "NOTIFICATION_PREVIEW_LABELS",
    ()=>NOTIFICATION_PREVIEW_LABELS,
    "NOTIFICATION_TYPE_CHOICES",
    ()=>NOTIFICATION_TYPE_CHOICES,
    "NOTIFICATION_WORDINGS",
    ()=>NOTIFICATION_WORDINGS,
    "SAMPLE_BY_TYPE",
    ()=>SAMPLE_BY_TYPE,
    "SAMPLE_LIVE_ROUND",
    ()=>SAMPLE_LIVE_ROUND,
    "SAMPLE_LIVE_TEAM",
    ()=>SAMPLE_LIVE_TEAM,
    "SAMPLE_LIVE_TOP3",
    ()=>SAMPLE_LIVE_TOP3,
    "SAMPLE_LOCAL_NOW",
    ()=>SAMPLE_LOCAL_NOW,
    "SAMPLE_LOST",
    ()=>SAMPLE_LOST,
    "SAMPLE_NOTIFICATIONS",
    ()=>SAMPLE_NOTIFICATIONS,
    "SAMPLE_NOW",
    ()=>SAMPLE_NOW,
    "SAMPLE_PAIRS",
    ()=>SAMPLE_PAIRS,
    "SAMPLE_TEAM_STEPS",
    ()=>SAMPLE_TEAM_STEPS,
    "SAMPLE_TRIP",
    ()=>SAMPLE_TRIP,
    "minutesAgo",
    ()=>minutesAgo,
    "previewClock",
    ()=>previewClock
]);
/**
 * DEV ONLY: made-up notifications for the simulator's Notifications group. Highlight wording is the Highlights sheet's
 * (HL-001, HL-019 — emoji included, like real sends); the other lines are preview wording, not approved for real sending yet.
 * `person` = the golfer a notification is about: their avatar shows on the right (owner 2026-11-23).
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamColors$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/teamColors.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$courseShortName$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/courseShortName.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$notifications$2f$catalog$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/notifications/catalog.ts [app-rsc] (ecmascript)");
;
;
;
const NOTIFICATION_PREVIEWS = {
    phone: [
        "lock",
        "lock-stack",
        "banner",
        "signed-out-lock",
        "signed-out-tap",
        "android-note"
    ],
    live: [
        "both-live",
        "both-live-top3",
        "both-pre",
        "both-over",
        "both-final",
        "both-pairs-live",
        "both-pairs-over",
        "both-lost",
        "both-expanded",
        "pill-pre",
        "pill-live",
        "pill-over",
        "pill-final",
        "pill-lost",
        "individual-live",
        "individual-pill",
        "team-live",
        "team-pill",
        "none-live",
        "none-pill",
        "android-pre",
        "android-live",
        "android-over",
        "android-final",
        "android-lost",
        "android-update-pre",
        "android-update-live",
        "android-update-over",
        "android-update-final",
        "android-update-individual",
        "android-update-none"
    ],
    inApp: [
        "bell-unread",
        "bell-read",
        "bell-empty",
        "top-banner"
    ]
};
const NOTIFICATION_PREVIEW_LABELS = {
    "lock": "Locked phone · one notification",
    "lock-stack": "Locked phone · several from one group (stacked)",
    "banner": "Unlocked phone · banner over the home screen",
    "signed-out-lock": "Signed out · real notifications still arrive",
    "signed-out-tap": "Signed out · after tapping (sign in, then the update)",
    "android-note": "Android lock screen · notification",
    "pill-pre": "Pill · popped up, 13m to a 2:24 tee time",
    "pill-live": "Pill · live round (+2, 3 up, thru 15)",
    "pill-over": "Pill · round over, next tee time 2:00",
    "pill-final": "Pill · after the last round (W 3&2)",
    "pill-lost": "Pill · after the last round, lost (L 2&1)",
    "individual-live": "Individual only · lock screen (live)",
    "individual-pill": "Individual only · pill (live)",
    "team-live": "Team only · lock screen (live)",
    "team-pill": "Team only · pill (live)",
    "none-live": "No competition · lock screen (live)",
    "none-pill": "No competition · pill (live)",
    "android-pre": "Android chip · popped up (13m)",
    "android-live": "Android chip · live round (3▲)",
    "android-over": "Android chip · round over, next tee time",
    "android-final": "Android chip · after the last round (won)",
    "android-lost": "Android chip · after the last round (lost)",
    "android-update-pre": "Android pinned Live Update · popped up",
    "android-update-live": "Android pinned Live Update · live round",
    "android-update-over": "Android pinned Live Update · round over, next tee time",
    "android-update-final": "Android pinned Live Update · after the last round",
    "android-update-individual": "Android pinned Live Update · Individual only",
    "android-update-none": "Android pinned Live Update · No competition",
    "both-live": "Lock screen · live, I'm 6th (top 2 + me)",
    "both-live-top3": "Lock screen · live, I'm 2nd (top 3)",
    "both-pre": "Lock screen · popped up, 13m to tee time",
    "both-over": "Lock screen · round over, next tee time",
    "both-final": "Lock screen · after the last round",
    "both-pairs-live": "Lock screen · fourball (pairs), live",
    "both-pairs-over": "Lock screen · fourball (pairs), round over",
    "both-lost": "Lock screen · after the last round, lost (L 2&1)",
    "both-expanded": "Dynamic Island · expanded (long press)",
    "bell-unread": "Bell · new notifications",
    "bell-read": "Bell · all read",
    "bell-empty": "Bell · nothing yet",
    "top-banner": "Top banner while using the app"
};
const ALL_NOTIFICATION_PREVIEWS = Object.values(NOTIFICATION_PREVIEWS).flat();
const SAMPLE_NOW = new Date("2026-10-16T21:41:00.000Z");
const minutesAgo = (minutes)=>new Date(SAMPLE_NOW.getTime() - minutes * 60000).toISOString();
const SAMPLE_TRIP = {
    groupId: "sample-desert-classic",
    groupName: "Desert Classic"
};
const link = `/golf-trips/00000000-0000-4000-8000-000000000001#momentum`;
const SAMPLE_NOTIFICATIONS = [
    {
        ...SAMPLE_TRIP,
        id: "s1",
        kind: "highlight",
        title: "Cam’s heating up! 🔥",
        body: "3 birdies in a row.",
        person: {
            name: "Cam Latto"
        },
        link,
        createdAt: minutesAgo(0),
        read: false
    },
    {
        ...SAMPLE_TRIP,
        id: "s2",
        kind: "highlight",
        title: "Match secured! 🏆",
        body: "Mike wins 3 & 2 over Collin.",
        person: {
            name: "Mike Chen"
        },
        link,
        createdAt: minutesAgo(6),
        read: false
    },
    {
        ...SAMPLE_TRIP,
        id: "s3",
        kind: "opponentSubmitted",
        title: "Jake submitted Round 2",
        body: "Check his card against yours before you submit.",
        person: {
            name: "Jake Parker"
        },
        link,
        createdAt: minutesAgo(18),
        read: false
    },
    {
        ...SAMPLE_TRIP,
        id: "s4",
        kind: "teeTime",
        title: "Tee time in 30 minutes",
        body: "Round 2 · PGA West Stadium · 2:10 PM",
        link,
        createdAt: minutesAgo(95),
        read: true
    },
    {
        ...SAMPLE_TRIP,
        id: "s5",
        kind: "joinRequest",
        title: "Alex Rivera wants to join",
        body: "Desert Classic · tap to accept or decline",
        person: {
            name: "Alex Rivera"
        },
        link,
        createdAt: minutesAgo(60 * 26),
        read: true
    }
];
const SAMPLE_LIVE_ROUND = {
    ...SAMPLE_TRIP,
    round: 2,
    course: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$courseShortName$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["courseDisplayName"])("PGA West Stadium Course"),
    playerName: "Cade Barone",
    toPar: -2,
    thru: 12,
    holes: 18,
    position: "T2",
    match: null,
    state: "live",
    teeTime: null,
    result: null,
    updatedAt: minutesAgo(2)
};
const SAMPLE_LOCAL_NOW = "2026-10-16T14:11";
function previewClock(local = SAMPLE_LOCAL_NOW) {
    const date = new Date(`${local.slice(0, 16)}:00Z`);
    const hours = date.getUTCHours() % 12 || 12;
    const part = (options)=>date.toLocaleDateString("en-US", {
            ...options,
            timeZone: "UTC"
        });
    return {
        time: `${hours}:${String(date.getUTCMinutes()).padStart(2, "0")}`,
        long: part({
            weekday: "long",
            month: "long",
            day: "numeric"
        }),
        short: part({
            weekday: "short",
            month: "short",
            day: "numeric"
        })
    };
}
/** Maroon vs White in the app's own team colors (lib/platform/teamColors.ts). */ function sampleTeams(mine, other) {
    const team = (id, points)=>{
        const color = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamColors$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["teamColor"])(id);
        return {
            name: color.name,
            color: color.base,
            onDark: color.onDark,
            points
        };
    };
    return {
        mine: team("maroon", mine),
        other: team("white", other)
    };
}
/** Owner's example leaderboard (2026-10-17): Cam -4, Collin +1, … Cade 6th at +5. */ const LEADERBOARD = [
    [
        "1",
        "Cam Latto",
        -4
    ],
    [
        "2",
        "Collin Ross",
        1
    ],
    [
        "T3",
        "Jake Parker",
        2
    ],
    [
        "T3",
        "Mike Chen",
        2
    ],
    [
        "5",
        "Pete Peabody",
        4
    ],
    [
        "6",
        "Cade Barone",
        5
    ],
    [
        "7",
        "Alex Rivera",
        7
    ]
].map(([position, name, toPar])=>({
        position,
        name,
        toPar,
        me: name === "Cade Barone"
    }));
/** Same trip with Cade 2nd at -5: Cam, Cade, Collin. */ const LEADERBOARD_SECOND = [
    [
        "1",
        "Cam Latto",
        -6
    ],
    [
        "2",
        "Cade Barone",
        -5
    ],
    [
        "3",
        "Collin Ross",
        1
    ],
    [
        "T4",
        "Jake Parker",
        2
    ]
].map(([position, name, toPar])=>({
        position,
        name,
        toPar,
        me: name === "Cade Barone"
    }));
const SAMPLE_LIVE_TEAM = {
    ...SAMPLE_LIVE_ROUND,
    playerName: "Cade Barone",
    leaderboard: LEADERBOARD,
    nextCourse: null,
    toPar: 2,
    thru: 15,
    match: {
        status: "3 UP",
        opponents: [
            "Collin Ross"
        ]
    },
    teams: sampleTeams(3.5, 1.5)
};
const SAMPLE_LIVE_TOP3 = {
    ...SAMPLE_LIVE_TEAM,
    toPar: -2,
    match: {
        status: "1 DN",
        opponents: [
            "Collin Ross"
        ]
    },
    leaderboard: LEADERBOARD_SECOND
};
/** The team Live Activity at each lifecycle step (pill previews). */ const teams = sampleTeams;
const SAMPLE_TEAM_STEPS = {
    pre: {
        ...SAMPLE_LIVE_TEAM,
        state: "pre",
        toPar: 0,
        thru: 0,
        match: {
            status: "AS",
            opponents: [
                "Collin Ross"
            ]
        },
        teeTime: "2026-10-16T14:24"
    },
    live: SAMPLE_LIVE_TEAM,
    over: {
        ...SAMPLE_LIVE_TEAM,
        state: "over",
        thru: 18,
        match: {
            status: "Won 3&2",
            opponents: [
                "Collin Ross"
            ]
        },
        result: "W 3&2",
        teeTime: "2026-10-16T14:00",
        nextCourse: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$courseShortName$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["courseDisplayName"])("PGA West - Jack Nicklaus Tournament Course"),
        teams: teams(4.5, 1.5)
    },
    final: {
        ...SAMPLE_LIVE_TEAM,
        state: "final",
        thru: 18,
        match: {
            status: "Won 3&2",
            opponents: [
                "Collin Ross"
            ]
        },
        result: "W 3&2",
        teams: teams(10.5, 7.5)
    }
};
const SAMPLE_BY_TYPE = {
    individual: {
        ...SAMPLE_LIVE_TEAM,
        teams: null,
        match: null
    },
    team: {
        ...SAMPLE_LIVE_TEAM,
        leaderboard: []
    },
    none: {
        ...SAMPLE_LIVE_TEAM,
        teams: null,
        match: null,
        leaderboard: []
    }
};
/** Pairs format (fourball): Cade's side vs Luke Sherrell & Collin Ross (owner example 2026-10-17). */ const PAIR = [
    "Luke Sherrell",
    "Collin Ross"
];
const SAMPLE_PAIRS = {
    live: {
        ...SAMPLE_TEAM_STEPS.live,
        match: {
            status: "3 UP",
            opponents: PAIR
        }
    },
    over: {
        ...SAMPLE_TEAM_STEPS.over,
        match: {
            status: "Won 3&2",
            opponents: PAIR
        }
    }
};
const SAMPLE_LOST = {
    ...SAMPLE_TEAM_STEPS.final,
    match: {
        status: "Lost 2&1",
        opponents: [
            "Collin Ross"
        ]
    },
    result: "L 2&1"
};
const NOTIFICATION_TYPE_CHOICES = [
    "mixed",
    ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$notifications$2f$catalog$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["NOTIFICATION_CATALOG"].map((entry)=>entry.kind)
];
const NOTIFICATION_WORDINGS = [
    1,
    2,
    3
];
}),
"[project]/lib/dev/sampleProfile.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "DEFAULT_SAMPLE_PROFILE",
    ()=>DEFAULT_SAMPLE_PROFILE,
    "PROFILE_PREVIEWS",
    ()=>PROFILE_PREVIEWS,
    "SAMPLE_FRIENDS",
    ()=>SAMPLE_FRIENDS,
    "SAMPLE_GOLFERS",
    ()=>SAMPLE_GOLFERS,
    "sampleGolfer",
    ()=>sampleGolfer,
    "sampleProfileReadModel",
    ()=>sampleProfileReadModel
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$preferences$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/preferences.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileReadModel$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/profileReadModel.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfileRounds$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleProfileRounds.ts [app-rsc] (ecmascript)");
;
;
;
const PROFILE_PREVIEWS = [
    "sample",
    "few",
    "none",
    "public",
    "private"
];
const DEFAULT_SAMPLE_PROFILE = {
    displayName: "Sample Golfer",
    username: "samplegolfer",
    bio: "Weekend golfer chasing a single-digit handicap. Dallas based, always down for 36 on a Saturday. Fades everything, buys the first round.",
    photoUrl: null,
    visibility: "private",
    preferences: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$preferences$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DEFAULT_PREFERENCES"],
    gender: "",
    links: [
        {
            platform: "instagram",
            title: "samplegolfer",
            url: "https://instagram.com/samplegolfer"
        },
        {
            platform: "tiktok",
            title: "samplegolfer",
            url: "https://tiktok.com/@samplegolfer"
        },
        {
            platform: "youtube",
            title: "samplegolfs",
            url: "https://youtube.com/@samplegolfs"
        }
    ]
};
const SAMPLE_FRIENDS = 6;
const ME = "00000000-0000-4000-8000-000000000001";
const ROUNDS = {
    sample: 25,
    few: 2,
    none: 0
};
const ig = (name)=>({
        platform: "instagram",
        title: name,
        url: `https://instagram.com/${name}`
    });
const golferId = (n)=>`00000000-0000-4000-8000-0000000001${String(n).padStart(2, "0")}`;
const SAMPLE_GOLFERS = [
    {
        id: "00000000-0000-4000-8000-000000000002",
        displayName: "Jake Parker",
        username: "jakeparker",
        roundsVisibility: "public",
        bio: "Plays fast, putts slow.",
        links: [
            ig("jakeparker"),
            {
                platform: "x",
                title: "jakeparker",
                url: "https://x.com/jakeparker"
            }
        ],
        rounds: 18,
        skill: 2,
        mutuals: 3
    },
    {
        id: "00000000-0000-4000-8000-000000000003",
        displayName: "Mike Chen",
        username: "mikechen",
        roundsVisibility: "private",
        bio: "Scratch-ish on a good day. Keeps his rounds to himself.",
        links: [
            ig("mikechen")
        ],
        rounds: 12,
        skill: -2,
        mutuals: 2
    },
    {
        id: golferId(1),
        displayName: "Sarah Lopez",
        username: "sarahlopez",
        roundsVisibility: "public",
        bio: "Lefty. Muni golf lover. Always walking.",
        links: [
            ig("sarahlopez"),
            {
                platform: "tiktok",
                title: "sarahswings",
                url: "https://tiktok.com/@sarahswings"
            }
        ],
        rounds: 22,
        skill: 1,
        mutuals: 2
    },
    {
        id: golferId(2),
        displayName: "Tom Reed",
        username: "tomreed",
        roundsVisibility: "private",
        bio: "Weekend hacker.",
        links: [],
        rounds: 6,
        skill: 6,
        mutuals: 1
    },
    {
        id: golferId(3),
        displayName: "Chris Patel",
        username: "chrispatel",
        roundsVisibility: "public",
        bio: "Chasing my first eagle.",
        links: [
            ig("chrispatel")
        ],
        rounds: 9,
        skill: 5,
        mutuals: 1
    },
    {
        id: golferId(4),
        displayName: "Ben Walker",
        username: "benwalker",
        roundsVisibility: "public",
        bio: "Houston. Course rater on weekends.",
        links: [
            {
                platform: "linkedin",
                title: "ben-walker",
                url: "https://linkedin.com/in/ben-walker"
            }
        ],
        rounds: 30,
        skill: 0,
        mutuals: 0
    },
    {
        id: golferId(5),
        displayName: "Kyle Brooks",
        username: "kylebrooks",
        roundsVisibility: "private",
        bio: "",
        links: [],
        rounds: 4,
        skill: 8,
        mutuals: 0
    },
    {
        id: golferId(6),
        displayName: "Drew Morgan",
        username: "drewmorgan",
        roundsVisibility: "public",
        bio: "Fairways and greens. Mostly greens.",
        links: [
            {
                platform: "youtube",
                title: "drewgolfs",
                url: "https://youtube.com/@drewgolfs"
            }
        ],
        rounds: 15,
        skill: 3,
        mutuals: 0
    },
    {
        id: golferId(7),
        displayName: "Luke Kerr",
        username: "lukekerr",
        roundsVisibility: "public",
        bio: "Scotland born, Texas based.",
        links: [
            ig("lukekerr")
        ],
        rounds: 27,
        skill: -1,
        mutuals: 0
    },
    {
        id: golferId(8),
        displayName: "Ryan Hughes",
        username: "ryanhughes",
        roundsVisibility: "private",
        bio: "Here for the 19th hole.",
        links: [],
        rounds: 3,
        skill: 9,
        mutuals: 0
    }
];
const sampleGolfer = (username)=>SAMPLE_GOLFERS.find((g)=>g.username === username) ?? null;
const PREVIEW_GOLFER = {
    public: "jakeparker",
    private: "mikechen"
};
/** The same shape get_profile_history returns. */ const HISTORY = {
    restricted: false,
    trips: [
        {
            id: "00000000-0000-4000-8000-000000000011",
            name: "Pinehurst Weekend",
            destination: "Pinehurst, NC",
            startDate: "2026-11-06",
            endDate: "2026-11-09",
            role: "organizer",
            playerCount: 8
        },
        {
            id: "00000000-0000-4000-8000-000000000012",
            name: "Austin Golf Trip",
            destination: "Austin, TX",
            startDate: "2026-03-12",
            endDate: "2026-03-15",
            role: "member",
            playerCount: 12
        }
    ],
    tournaments: [
        {
            slug: "sample-invitational",
            name: "Sample Invitational",
            year: 2026,
            label: "2026",
            destination: "Dallas, TX",
            startDate: "2026-05-01",
            endDate: "2026-05-03",
            team: {
                name: "Team Maroon",
                color: "#500001"
            },
            isCaptain: true
        },
        {
            slug: "sample-invitational",
            name: "Sample Invitational",
            year: 2025,
            label: "2025",
            destination: "Austin, TX",
            startDate: "2025-05-02",
            endDate: "2025-05-04",
            team: {
                name: "Team White",
                color: "#f4efe6"
            },
            isCaptain: false
        }
    ]
};
function sampleProfileReadModel(preview, mine, today, username, history = HISTORY) {
    const other = sampleGolfer(username) ?? (preview === "public" || preview === "private" ? sampleGolfer(PREVIEW_GOLFER[preview]) : null);
    if (other) {
        const { rounds: count, skill, mutuals: _mutuals, ...row } = other;
        void _mutuals;
        const subject = {
            ...row,
            roundsVisibility: row.roundsVisibility,
            bio: row.bio || null,
            createdAt: "2025-02-14T12:00:00Z",
            legacyMaroonPlayerSlug: null,
            avatarUrl: null
        };
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileReadModel$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["buildProfileReadModel"])(ME, subject, {
            history: HISTORY,
            rounds: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfileRounds$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["sampleProfileRounds"])(count, skill, 31 + SAMPLE_GOLFERS.indexOf(other)),
            legacy: null
        }, ()=>false, today);
    }
    const subject = {
        id: ME,
        displayName: mine.displayName,
        username: mine.username,
        createdAt: "2025-04-02T12:00:00Z",
        legacyMaroonPlayerSlug: null,
        roundsVisibility: mine.visibility,
        bio: mine.bio,
        avatarUrl: mine.photoUrl,
        links: mine.links
    };
    const rounds = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfileRounds$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["sampleProfileRounds"])(ROUNDS[preview], 0, 7);
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileReadModel$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["buildProfileReadModel"])(ME, subject, {
        history,
        rounds,
        legacy: null
    }, ()=>false, today);
}
}),
"[project]/lib/dev/sampleProfileRounds.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "sampleProfileRounds",
    ()=>sampleProfileRounds
]);
/**
 * DEV ONLY: made-up rounds for previewing Profile → Stats (/dev/profile-stats and Compare's "Sample golfer"). Same
 * shape as real saved rounds, with hole-by-hole stats, a few 9-hole rounds and some old-Maroon-style rounds (hits only,
 * misses blank) so every card has something to show. `skill` shifts scores: higher = more strokes.
 */ const PAR = [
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
const COURSES = [
    "Stevens Golf Course",
    "Cedar Crest",
    "Tenison Park",
    "Mission Hills · Pete Dye",
    "Pebble Beach Golf Links"
];
const SHOTS = [
    "center",
    "center",
    "center",
    "left",
    "right",
    "center",
    "up",
    "down"
];
/** A small repeatable random number generator, so the sample looks the same every time. */ function random(seed) {
    let s = seed;
    return ()=>{
        s = (s * 1664525 + 1013904223) % 4294967296;
        return s / 4294967296;
    };
}
const SOURCES = [
    {
        source: "personal"
    },
    {
        source: "trip",
        sourceLabel: "Pinehurst Weekend"
    },
    {
        source: "league",
        sourceLabel: "Thursday Night League"
    },
    {
        source: "personal"
    },
    {
        source: "tourney",
        sourceLabel: "Club Championship"
    }
];
function sampleProfileRounds(count = 25, skill = 0, seed = 7) {
    const next = random(seed);
    return Array.from({
        length: count
    }, (_, n)=>{
        const nine = n % 8 === 5;
        const legacy = n % 6 === 4;
        const pars = nine ? PAR.slice(0, 9) : PAR;
        const holes = pars.map((par, i)=>{
            const roll = next() + skill * 0.06;
            const strokes = Math.max(2, par + (roll < 0.06 ? -1 : roll < 0.5 ? 0 : roll < 0.85 ? 1 : roll < 0.97 ? 2 : 3));
            const fairway = par === 3 ? null : SHOTS[Math.floor(next() * SHOTS.length)];
            const green = SHOTS[Math.floor(next() * SHOTS.length)];
            const putts = strokes <= par - 1 ? 1 : next() < 0.12 ? 3 : next() < 0.2 ? 1 : 2;
            // Old Maroon rounds kept only hits: a miss came through blank.
            return legacy ? {
                number: i + 1,
                par,
                strokes,
                putts: null,
                fairway: fairway === "center" ? "center" : null,
                green: green === "center" ? "center" : null
            } : {
                number: i + 1,
                par,
                strokes,
                putts,
                fairway,
                green
            };
        });
        const total = holes.reduce((sum, h)=>sum + h.strokes, 0);
        const month = 12 - Math.floor(n / 2.2);
        const date = `${month > 0 ? 2026 : 2025}-${String((month - 1 + 12) % 12 + 1).padStart(2, "0")}-${String(3 + n * 5 % 25).padStart(2, "0")}`;
        const counts = !nine;
        return {
            // A mix of where rounds come from, so Profile → Rounds shows each letter (P Play, T Trip, L League, C Tourney).
            id: `sample-${seed}-${n}`,
            ...legacy ? {
                source: "legacy",
                sourceLabel: "Maroon Tournament"
            } : SOURCES[n % SOURCES.length],
            datePlayed: date,
            course: {
                ref: null,
                name: COURSES[n % COURSES.length],
                place: "Sample"
            },
            tee: {
                name: "Blue",
                rating: 71.6,
                slope: 128
            },
            holesPlayed: nine ? 9 : 18,
            format: "Stroke Play",
            holes,
            total,
            countsForHandicap: counts,
            notCountedReason: counts ? null : "9 holes: counts when combined with another 9",
            differential: counts ? Math.round((total - 71.6) * 113 / 128 * 10) / 10 : null,
            enteredBy: "player",
            status: "submitted"
        };
    });
}
}),
"[project]/lib/dev/sampleRoundGames.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ROUND_MOMENTS",
    ()=>ROUND_MOMENTS,
    "ROUND_SAMPLE_DEFAULTS",
    ()=>ROUND_SAMPLE_DEFAULTS,
    "SAMPLE_GAME_SIZES",
    ()=>SAMPLE_GAME_SIZES,
    "defaultSamplePlayers",
    ()=>defaultSamplePlayers,
    "roundSampleOptionsFor",
    ()=>roundSampleOptionsFor,
    "samplePlayersFor",
    ()=>samplePlayersFor,
    "sampleSharedRound",
    ()=>sampleSharedRound
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/roundGames.ts [app-rsc] (ecmascript)");
;
const ROUND_MOMENTS = [
    [
        3,
        "Early (thru 3)"
    ],
    [
        9,
        "Halfway (thru 9)"
    ],
    [
        15,
        "Late (thru 15)"
    ],
    [
        17,
        "One hole left (thru 17)"
    ],
    [
        18,
        "Round complete"
    ]
];
const ROUND_SAMPLE_DEFAULTS = {
    thru: 9,
    net: false,
    birdies: "off",
    money: false,
    doubled: false,
    carryovers: true,
    autoPress: false,
    sideGames: false,
    viewer: "host"
};
function roundSampleOptionsFor(id) {
    const def = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["gameDef"])(id);
    return {
        net: !def.teamFormat,
        birdies: def.points,
        doubles: def.points || id === "skins",
        carryovers: id === "skins",
        autoPress: id === "nassau"
    };
}
const PAR = [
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
    4,
    3,
    5,
    4,
    4,
    3,
    5,
    4
];
const SI = [
    7,
    13,
    17,
    1,
    9,
    3,
    15,
    11,
    5,
    8,
    14,
    18,
    2,
    10,
    4,
    16,
    12,
    6
];
// Each person's strokes over par, hole by hole: a believable card with birdies, bogeys and ties (so skins carry over),
// Cam 2 down to Cade after 6 (so a Nassau presses) and the odd eagle (Cam on 4, Jake on 13).
const OVER = [
    [
        0,
        0,
        0,
        -2,
        1,
        1,
        0,
        0,
        1,
        0,
        -1,
        0,
        1,
        0,
        0,
        1,
        0,
        0
    ],
    [
        0,
        0,
        -1,
        0,
        0,
        0,
        1,
        0,
        0,
        0,
        0,
        1,
        0,
        2,
        0,
        0,
        -1,
        1
    ],
    [
        0,
        1,
        0,
        0,
        1,
        1,
        0,
        -1,
        0,
        1,
        1,
        0,
        -2,
        0,
        1,
        0,
        0,
        0
    ],
    [
        1,
        0,
        1,
        1,
        0,
        0,
        1,
        0,
        2,
        1,
        0,
        1,
        0,
        0,
        2,
        1,
        1,
        0
    ],
    [
        2,
        1,
        0,
        1,
        1,
        0,
        2,
        1,
        1,
        0,
        1,
        2,
        1,
        1,
        0,
        1,
        2,
        1
    ]
];
const PEOPLE = [
    {
        key: "dev-cam",
        name: "Cam Latto",
        handicap: 6.2,
        guest: false
    },
    {
        key: "dev-cade",
        name: "Cade Turner",
        handicap: 11.4,
        guest: false
    },
    {
        key: "dev-jake",
        name: "Jake Morris",
        handicap: 3.8,
        guest: false
    },
    {
        key: "g-luke",
        name: "Luke",
        handicap: 15.0,
        guest: true
    },
    {
        key: "g-rob",
        name: "Uncle Rob",
        handicap: 20.0,
        guest: true
    }
];
const HOST = PEOPLE[0].key;
const defaultSamplePlayers = (id)=>{
    const sizes = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["gameDef"])(id).players;
    return sizes.includes(4) ? 4 : sizes[0];
};
const samplePlayersFor = (id, asked)=>asked && (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["gameDef"])(id).players.includes(asked) ? asked : defaultSamplePlayers(id);
/** The extra pick each played hole needs (Wolf partner, Daytona spots, Bingo Bango Bongo, Snake), varied hole to hole. */ function holePick(id, h, n) {
    if (id === "wolf") {
        const wolf = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["wolfFor"])(h, [
            0,
            18
        ], n);
        return {
            wolfPartner: h % 4 === 2 ? null : (wolf + 1 + h % (n - 1)) % n
        };
    }
    if (id === "daytona") {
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
    }
    if (id === "bbb") return {
        bbb: {
            bingo: h % n,
            bango: (h + 1) % n,
            bongo: (h + 2) % n
        }
    };
    if (id === "snake") return h === 2 ? {
        snake: 1
    } : h === 7 ? {
        snake: n - 1
    } : h === 13 ? {
        snake: 0
    } : {};
    return {};
}
const SIDE_GAMES = {
    greenies: {
        value: 2
    },
    longestDrive: {
        value: 5,
        holes: [
            4,
            13
        ]
    },
    closestPin: {
        value: 5,
        holes: [
            7
        ]
    }
};
/** Side-game winners on played holes: greenies on the par 3s (the second one carries over), longest drive, closest to the pin. */ function sidePick(h, n) {
    const pick = {};
    if (PAR[h] === 3) pick.greenie = h === 6 ? null : (h + 1) % n;
    if (h === 3 || h === 12) pick.longestDrive = h % n;
    if (h === 6) pick.closestPin = 2 % n;
    return pick;
}
function sampleSharedRound(o) {
    const def = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["gameDef"])(o.game), offers = roundSampleOptionsFor(o.game);
    const n = samplePlayersFor(o.game, o.players);
    const people = PEOPLE.slice(0, n);
    const game = {
        id: o.game,
        net: offers.net && o.net,
        birdiesDouble: offers.birdies && o.birdies !== "off",
        eaglesTriple: offers.birdies && o.birdies === "eagles",
        ...def.teams ? {
            teams: people.map((_, i)=>i % 2)
        } : {},
        ...o.money ? o.game === "nassau" ? {
            nassauStakes: [
                10,
                10,
                20
            ]
        } : {
            stake: o.game === "skins" ? 5 : 2
        } : {},
        ...offers.carryovers ? {
            carryovers: o.carryovers
        } : {},
        ...offers.autoPress && o.autoPress ? {
            autoPress: true
        } : {},
        ...offers.doubles && o.doubled ? {
            doubles: true
        } : {}
    };
    const accounts = people.filter((p)=>!p.guest), guests = people.filter((p)=>p.guest);
    const setup = {
        course: {
            ref: "dev-eagle-pointe",
            name: "Eagle Pointe Golf Club",
            place: "Tracy, CA",
            par: PAR,
            strokeIndex: SI,
            tees: [
                {
                    name: "Blue",
                    rating: 70.4,
                    slope: 124
                }
            ]
        },
        tee: {
            name: "Blue",
            rating: 70.4,
            slope: 124
        },
        holes: "18",
        stats: false,
        countForHandicap: !def.teamFormat,
        datePlayed: "2026-11-24",
        players: accounts.slice(1).map((p)=>({
                name: p.name,
                profileId: p.key,
                handicap: p.handicap
            })),
        myHandicap: PEOPLE[0].handicap,
        game,
        guests: guests.map((p)=>({
                id: p.key,
                name: p.name,
                handicap: p.handicap
            })),
        ...o.sideGames ? {
            sideGames: SIDE_GAMES
        } : {}
    };
    const played = Array.from({
        length: o.thru
    }, (_, h)=>h);
    const strokes = (p, h)=>PAR[h] + OVER[p][h];
    const picks = played.map((h)=>{
        const pick = {
            ...holePick(o.game, h, n),
            ...o.sideGames ? sidePick(h, n) : {},
            ...game.doubles && h === 4 ? {
                doubled: true
            } : {}
        };
        return {
            hole: h + 1,
            pick
        };
    }).filter((p)=>Object.keys(p.pick).length > 0);
    const round = {
        id: `dev-sample-${o.game}`,
        host: HOST,
        status: o.thru === 18 && o.viewer === "player" ? "ended" : "live",
        setup,
        startedAt: "2026-11-24T08:10:00.000Z",
        players: accounts.map((p, i)=>({
                profileId: p.key,
                name: p.name,
                position: i,
                status: "joined"
            })),
        holes: accounts.flatMap((p)=>played.map((h)=>({
                    profileId: p.key,
                    hole: h + 1,
                    strokes: strokes(people.indexOf(p), h)
                }))),
        guestHoles: guests.flatMap((p)=>played.map((h)=>({
                    guestId: p.key,
                    hole: h + 1,
                    strokes: strokes(people.indexOf(p), h)
                }))),
        picks
    };
    return {
        round,
        me: o.viewer === "player" ? PEOPLE[1].key : HOST,
        inviteCode: "K7Q4MZ"
    };
}
const SAMPLE_GAME_SIZES = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["GAMES"].flatMap((g)=>g.players.map((players)=>({
            game: g.id,
            players
        })));
}),
"[project]/lib/dev/sampleTourney.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SAMPLE_LOOKUP",
    ()=>SAMPLE_LOOKUP,
    "SAMPLE_ME",
    ()=>SAMPLE_ME,
    "TOURNEY_PREVIEWS",
    ()=>TOURNEY_PREVIEWS,
    "sampleTourney",
    ()=>sampleTourney
]);
const TOURNEY_PREVIEWS = [
    "player",
    "player-net",
    "organizer",
    "organizer-out",
    "spectator",
    "final",
    "create",
    "join"
];
const SAMPLE_ME = "me";
const PAR = [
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
    4,
    3,
    5,
    4,
    4,
    3,
    5,
    4
];
const SI = [
    7,
    13,
    17,
    1,
    9,
    3,
    15,
    11,
    5,
    8,
    14,
    18,
    2,
    10,
    4,
    16,
    12,
    6
];
const PLAYERS = [
    [
        SAMPLE_ME,
        "Cam Latto",
        6.2
    ],
    [
        "p2",
        "Cade Barone",
        11.4
    ],
    [
        "p3",
        "Jake Hill",
        3.8
    ],
    [
        "p4",
        "Luke Sherrell",
        15.0
    ],
    [
        "p5",
        "Drew Weisser",
        8.9
    ],
    [
        "p6",
        "Jackson Collins",
        19.6
    ],
    [
        "p7",
        "Nate Brooks",
        1.2
    ],
    [
        "p8",
        "Ryan Ortiz",
        24.3
    ]
];
const day = (offset)=>{
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d.toLocaleDateString("en-CA");
};
/** The same made-up score every time: par plus a small, steady wobble by player and hole. */ const strokes = (player, round, hole)=>PAR[hole] + [
        0,
        1,
        0,
        -1,
        1,
        0,
        2,
        0,
        1,
        0
    ][(player * 7 + hole * 3 + round * 5) % 10] + (player >= 5 ? 1 : 0) * (hole % 3 === 0 ? 1 : 0);
function build({ scoring, roundsPlayed, holesToday, status, organizerPlays }) {
    const setup = (name)=>({
            course: {
                ref: "sample",
                name,
                place: "Dallas, TX",
                par: PAR,
                strokeIndex: SI
            },
            tee: {
                name: "Blue",
                rating: 70.4,
                slope: 124
            }
        });
    const players = PLAYERS.filter(([id])=>organizerPlays || id !== SAMPLE_ME);
    const holes = [], cards = [];
    players.forEach(([id], p)=>{
        for(let round = 1; round <= roundsPlayed; round++){
            for(let hole = 0; hole < 18; hole++)holes.push({
                profileId: id,
                round,
                hole: hole + 1,
                strokes: strokes(p, round, hole)
            });
            cards.push({
                profileId: id,
                round,
                submittedAt: day(roundsPlayed - round - 1)
            });
        }
        const today = holesToday[p] ?? 0;
        for(let hole = 0; hole < today; hole++)holes.push({
            profileId: id,
            round: roundsPlayed + 1,
            hole: hole + 1,
            strokes: strokes(p, roundsPlayed + 1, hole)
        });
    });
    const rounds = [
        {
            number: 1,
            setup: setup("Stevens Golf Course"),
            date: day(roundsPlayed ? -1 : 0)
        },
        {
            number: 2,
            setup: setup("Cedar Crest Golf Course"),
            date: day(roundsPlayed ? 0 : 1)
        }
    ];
    return {
        id: "sample",
        code: "K7Q4MZ",
        name: "Fall Classic",
        organizer: SAMPLE_ME,
        organizerPlays,
        scoring,
        status,
        createdAt: "",
        rounds,
        players: players.map(([profileId, name, handicap])=>({
                profileId,
                name,
                username: null,
                handicap
            })),
        holes,
        cards
    };
}
function sampleTourney(preview) {
    const midRound = [
        7,
        9,
        5,
        12,
        0,
        3,
        14,
        6
    ];
    switch(preview){
        case "player-net":
            return {
                tournament: {
                    ...build({
                        scoring: "Net",
                        roundsPlayed: 1,
                        holesToday: midRound,
                        status: "live",
                        organizerPlays: true
                    }),
                    organizer: "p2"
                },
                meId: SAMPLE_ME,
                spectator: false
            };
        case "organizer":
            return {
                tournament: build({
                    scoring: "Gross",
                    roundsPlayed: 0,
                    holesToday: midRound,
                    status: "live",
                    organizerPlays: true
                }),
                meId: SAMPLE_ME,
                spectator: false
            };
        case "organizer-out":
            return {
                tournament: build({
                    scoring: "Gross",
                    roundsPlayed: 0,
                    holesToday: midRound.slice(1),
                    status: "live",
                    organizerPlays: false
                }),
                meId: SAMPLE_ME,
                spectator: false
            };
        case "spectator":
            return {
                tournament: build({
                    scoring: "Gross",
                    roundsPlayed: 0,
                    holesToday: midRound,
                    status: "live",
                    organizerPlays: true
                }),
                meId: null,
                spectator: true
            };
        case "final":
            return {
                tournament: {
                    ...build({
                        scoring: "Gross",
                        roundsPlayed: 2,
                        holesToday: [],
                        status: "ended",
                        organizerPlays: true
                    }),
                    organizer: "p2"
                },
                meId: SAMPLE_ME,
                spectator: false
            };
        default:
            return {
                tournament: {
                    ...build({
                        scoring: "Gross",
                        roundsPlayed: 0,
                        holesToday: midRound,
                        status: "live",
                        organizerPlays: true
                    }),
                    organizer: "p2"
                },
                meId: SAMPLE_ME,
                spectator: false
            };
    }
}
const SAMPLE_LOOKUP = {
    id: "sample",
    name: "Fall Classic",
    status: "live",
    scoring: "Net",
    organizerName: "Cade Barone",
    member: false,
    playerCount: 8,
    rounds: [
        {
            number: 1,
            course: "Stevens Golf Course",
            date: day(0)
        },
        {
            number: 2,
            course: "Cedar Crest Golf Course",
            date: day(1)
        }
    ]
};
}),
"[project]/lib/dev/sampleWidget.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * DEV ONLY: made-up rounds for the simulator's Notifications → Home screen widget preview (lib/notifications/widget.ts).
 */ __turbopack_context__.s([
    "WIDGET_PHONES",
    ()=>WIDGET_PHONES,
    "WIDGET_SAMPLE_NOW",
    ()=>WIDGET_SAMPLE_NOW,
    "WIDGET_SIZES",
    ()=>WIDGET_SIZES,
    "WIDGET_STATES",
    ()=>WIDGET_STATES,
    "sampleWidgetItems",
    ()=>sampleWidgetItems
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleNotifications.ts [app-rsc] (ecmascript)");
;
const WIDGET_SIZES = [
    "small",
    "medium",
    "large",
    "lock"
];
const WIDGET_STATES = [
    "nothing",
    "next",
    "live",
    "long"
];
const WIDGET_PHONES = [
    "ios",
    "android"
];
const WIDGET_SAMPLE_NOW = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["SAMPLE_LOCAL_NOW"];
const TRIP = "Pinehurst Weekend";
/** Coming up: a trip round in 2 days, then a league round, a round on my own and a tournament round. */ const UPCOMING = [
    {
        id: "trip-r1",
        source: "trip",
        groupName: TRIP,
        course: "Pinehurst No. 2",
        teeTime: "2026-10-18T08:40",
        link: "/golf-trips/sample",
        live: null
    },
    {
        id: "trip-r2",
        source: "trip",
        groupName: TRIP,
        course: "Pinehurst No. 4",
        teeTime: "2026-10-19T09:10",
        link: "/golf-trips/sample",
        live: null
    },
    {
        id: "league",
        source: "league",
        groupName: "Tuesday Night League",
        course: "Cedar Crest",
        teeTime: "2026-10-20T17:30",
        link: "/leagues",
        live: null
    },
    {
        id: "solo",
        source: "solo",
        groupName: "Your round",
        course: "Stevens Park",
        teeTime: "2026-10-23T07:50",
        link: "/rounds/new",
        live: null
    },
    {
        id: "tourney",
        source: "tournament",
        groupName: "Turkey Shoot",
        course: "Tenison Highlands",
        teeTime: "2026-10-24T11:00",
        link: "/tournaments/join",
        live: null
    }
];
const liveRound = (course, groupName)=>({
        id: "trip-live",
        source: "trip",
        groupName,
        course,
        teeTime: "2026-10-16T11:20",
        link: "/golf-trips/sample",
        live: {
            ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["SAMPLE_TEAM_STEPS"].live,
            groupName,
            course,
            toPar: 3,
            thru: 12,
            match: {
                status: "2 UP",
                opponents: [
                    "Collin Ross"
                ]
            },
            updatedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["minutesAgo"])(2)
        },
        group: [
            {
                name: "Cade Barone",
                toPar: 3,
                thru: 12
            },
            {
                name: "Collin Ross",
                toPar: 5,
                thru: 12
            },
            {
                name: "Jake Parker",
                toPar: 1,
                thru: 12
            },
            {
                name: "Mike Chen",
                toPar: 8,
                thru: 12
            }
        ],
        holes: [
            {
                hole: 10,
                par: 5,
                strokes: 5
            },
            {
                hole: 11,
                par: 3,
                strokes: 2
            },
            {
                hole: 12,
                par: 4,
                strokes: 6
            }
        ]
    });
function sampleWidgetItems(state) {
    switch(state){
        case "nothing":
            return [];
        case "next":
            return UPCOMING;
        case "live":
            return [
                liveRound("Pinehurst No. 2", TRIP),
                ...UPCOMING.slice(1)
            ];
        case "long":
            return [
                liveRound("Bandon Dunes Sheep Ranch Links", "Annual Fall Pacific Northwest Classic"),
                ...UPCOMING.slice(1)
            ];
    }
}
}),
"[project]/lib/dev/simulator.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "COMPETITION_SETUPS",
    ()=>COMPETITION_SETUPS,
    "DEFAULT_SIMULATOR_STATE",
    ()=>DEFAULT_SIMULATOR_STATE,
    "LEGACY_SIMULATOR_GROUPS",
    ()=>LEGACY_SIMULATOR_GROUPS,
    "SIMULATOR_CHANNEL",
    ()=>SIMULATOR_CHANNEL,
    "SIMULATOR_DEVICES",
    ()=>SIMULATOR_DEVICES,
    "SIMULATOR_FEATURES",
    ()=>SIMULATOR_FEATURES,
    "SIMULATOR_SOURCES",
    ()=>SIMULATOR_SOURCES,
    "SIMULATOR_STAGES",
    ()=>SIMULATOR_STAGES,
    "SIMULATOR_STATES",
    ()=>SIMULATOR_STATES,
    "SIMULATOR_VIEWS",
    ()=>SIMULATOR_VIEWS,
    "TRIP_BUILDER_STAGES",
    ()=>TRIP_BUILDER_STAGES,
    "competitionSetupTypes",
    ()=>competitionSetupTypes,
    "isSimulatorPath",
    ()=>isSimulatorPath,
    "liveSurfaceForView",
    ()=>liveSurfaceForView,
    "parseGpsCommand",
    ()=>parseGpsCommand,
    "parseGpsState",
    ()=>parseGpsState,
    "parseSimulatorConfig",
    ()=>parseSimulatorConfig,
    "parseSimulatorLocation",
    ()=>parseSimulatorLocation,
    "sameSimulatorNavigation",
    ()=>sameSimulatorNavigation,
    "simulatorPageForLocation",
    ()=>simulatorPageForLocation,
    "simulatorViewDevices",
    ()=>simulatorViewDevices,
    "syncSimulatorNavigation",
    ()=>syncSimulatorNavigation
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripScenario$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/tripScenario.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleTourney$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleTourney.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$livePreviews$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/livePreviews.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleRoundGames$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleRoundGames.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/roundGames.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$liveTv$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/liveTv.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripNavigation$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/golfTripNavigation.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$devAccounts$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/devAccounts.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleProfile.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$mockPeople$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/mockPeople.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleWidget$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleWidget.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$notifications$2f$widgetDesign$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/notifications/widgetDesign.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleNotifications.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$highlightScenarios$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/highlightScenarios.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$draftSim$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/draftSim.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$mockDraft$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/mockDraft.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$mockMatchSelection$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/mockMatchSelection.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$homeSections$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/homeSections.ts [app-rsc] (ecmascript)");
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
const SIMULATOR_DEVICES = [
    {
        id: "iphone16",
        label: "iPhone 16",
        width: 393,
        height: 852,
        top: 59,
        bottom: 34
    },
    {
        id: "iphone16pro",
        label: "iPhone 16 Pro",
        width: 402,
        height: 874,
        top: 62,
        bottom: 34
    },
    {
        id: "iphone16promax",
        label: "iPhone 16 Pro Max",
        width: 440,
        height: 956,
        top: 62,
        bottom: 34
    },
    {
        id: "iphone17",
        label: "iPhone 17",
        width: 402,
        height: 874,
        top: 62,
        bottom: 34
    },
    {
        id: "iphone17pro",
        label: "iPhone 17 Pro",
        width: 402,
        height: 874,
        top: 62,
        bottom: 34
    },
    {
        id: "iphone17promax",
        label: "iPhone 17 Pro Max",
        width: 440,
        height: 956,
        top: 62,
        bottom: 34
    },
    {
        id: "pixel9",
        label: "Google Pixel (9)",
        width: 412,
        height: 924,
        top: 24,
        bottom: 24
    },
    {
        id: "pixel9pro",
        label: "Google Pixel Pro (9 Pro)",
        width: 412,
        height: 918,
        top: 24,
        bottom: 24
    },
    // Apple Watch + CarPlay (project_specs.md "Simulator: Apple Watch + CarPlay devices"). Width × height = our app's area;
    // the CarPlay side bar (80 px) and the Dashboard's pretend map are drawn around it by the simulator.
    {
        id: "applewatch",
        label: "Apple Watch (46mm)",
        width: 208,
        height: 248,
        top: 0,
        bottom: 0
    },
    {
        id: "carplay",
        label: "CarPlay · Full screen",
        width: 720,
        height: 480,
        top: 0,
        bottom: 0
    },
    // Dashboard: the right column holds two stacked cards; our app gets one of them (top or bottom), never the whole column.
    {
        id: "carplaydashtop",
        label: "CarPlay · Dashboard · top card",
        width: 300,
        height: 237,
        top: 0,
        bottom: 0
    },
    {
        id: "carplaydashbottom",
        label: "CarPlay · Dashboard · bottom card",
        width: 300,
        height: 237,
        top: 0,
        bottom: 0
    },
    {
        id: "desktop",
        label: "Desktop browser",
        width: 1440,
        height: 900,
        top: 0,
        bottom: 0
    },
    {
        id: "tv",
        label: "TV",
        width: 1920,
        height: 1080,
        top: 0,
        bottom: 0
    },
    {
        id: "custom",
        label: "Custom viewport",
        width: 402,
        height: 874,
        top: 0,
        bottom: 0
    }
];
const SIMULATOR_VIEWS = [
    [
        "app",
        "App"
    ],
    [
        "mobileweb",
        "Mobile website"
    ],
    [
        "desktop",
        "Desktop"
    ],
    [
        "tv",
        "TV"
    ],
    [
        "carplay",
        "CarPlay"
    ],
    [
        "watch",
        "Apple Watch"
    ]
];
function simulatorViewDevices(view) {
    if (view === "app" || view === "mobileweb") return SIMULATOR_DEVICES.filter((item)=>item.id.startsWith("iphone") || item.id.startsWith("pixel")).map((item)=>item.id);
    if (view === "carplay") return SIMULATOR_DEVICES.filter((item)=>item.id.startsWith("carplay")).map((item)=>item.id);
    return [
        view === "watch" ? "applewatch" : view
    ];
}
function liveSurfaceForView(view) {
    return view === "mobileweb" ? "mobile" : view === "desktop" || view === "tv" ? "desktop" : "app";
}
const TRIP_BUILDER_STAGES = [
    "join-signed-out",
    "join-open",
    "join-member",
    "join-expired",
    "join-invalid",
    "tour-first",
    "tour-seen",
    "tips-organizer",
    "tips-member",
    "tips-seen"
];
const SIMULATOR_SOURCES = [
    {
        id: "maroon",
        label: "Real development golf trip data"
    },
    {
        id: "mock",
        label: "Mock golf trip data"
    },
    {
        id: "empty",
        label: "Just created (onboarding finished)"
    },
    {
        id: "busy",
        label: "Populated / busy-state data"
    },
    {
        id: "masters",
        label: "The Maroon Masters (official)"
    }
];
const SIMULATOR_FEATURES = [
    "Golf Trips",
    "Tourneys",
    "Leagues",
    "Play"
];
const SIMULATOR_STAGES = [
    "Main",
    "Active",
    "Onboarding"
];
const LEGACY_SIMULATOR_GROUPS = {
    "Golf Trip Active": [
        "Golf Trips",
        "Active"
    ],
    "Golf Trip Onboarding": [
        "Golf Trips",
        "Onboarding"
    ],
    "Tournament Active": [
        "Tourneys",
        "Active"
    ],
    "Mock people": [
        "Golf Trips",
        "Main"
    ],
    "Invitations": [
        "Golf Trips",
        "Onboarding"
    ]
};
const SIMULATOR_STATES = [
    {
        id: "competition",
        label: "Trip / tournament status",
        kind: "select",
        options: [
            [
                "source",
                "From data source"
            ],
            [
                "yes",
                "Competitive trip"
            ],
            [
                "no",
                "Social golf trip"
            ]
        ]
    },
    {
        id: "format",
        label: "Golf format",
        kind: "format"
    },
    {
        id: "playerCount",
        label: "Player count",
        kind: "number"
    },
    {
        id: "roundStatus",
        label: "Round state",
        kind: "select",
        options: [
            [
                "source",
                "From data source"
            ],
            [
                "scheduled",
                "Pre-tournament / before round 1"
            ],
            [
                "live",
                "Live round"
            ],
            [
                "roundEnd",
                "End of round, scores not submitted"
            ],
            [
                "between",
                "Between rounds (round 3 done, round 4 next)"
            ],
            [
                "complete",
                "Trip complete"
            ]
        ]
    },
    {
        id: "loading",
        label: "Loading state",
        kind: "select",
        options: [
            [
                "off",
                "Normal"
            ],
            [
                "weather",
                "Weather loading (Venue)"
            ]
        ]
    },
    {
        id: "opponentCard",
        label: "Opponent's scorecard",
        kind: "select",
        options: [
            [
                "match",
                "Matches mine"
            ],
            [
                "mismatch",
                "Has a mismatch"
            ]
        ]
    },
    {
        id: "role",
        label: "User role",
        kind: "pending",
        note: "Uses the current session; role simulation adapter pending."
    },
    {
        id: "notifications",
        label: "Notifications state",
        kind: "pending",
        note: "No notification-state adapter yet."
    }
];
const COMPETITION_SETUPS = [
    [
        "none",
        "No competition"
    ],
    [
        "individual",
        "Individual only"
    ],
    [
        "team",
        "Match only"
    ],
    [
        "both",
        "Individual + match"
    ]
];
function competitionSetupTypes(setup) {
    return {
        individual: setup === "individual" || setup === "both" ? "Stroke Play" : null,
        team: setup === "team" || setup === "both" ? "2 Teams" : null
    };
}
const DEFAULT_SIMULATOR_STATE = {
    competition: "source",
    format: "source",
    playerCount: null,
    roundStatus: "source",
    loading: "off",
    opponentCard: "match",
    viewAs: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$devAccounts$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DEFAULT_DEV_ACCOUNT"]
};
const SIMULATOR_CHANNEL = "maroon-dev-simulator-v1";
const isMode = (value)=>value === "real" || value === "mock";
const isStep = (value)=>value === -1 || value === 0 || value === 1;
function parseGpsCommand(value) {
    if (!value || typeof value !== "object") return null;
    const record = value;
    if ("mode" in record) return isMode(record.mode) ? {
        mode: record.mode
    } : null;
    if ("reset" in record) return record.reset === true ? {
        reset: true
    } : null;
    if ("move" in record && record.move && typeof record.move === "object") {
        const { north, east } = record.move;
        return isStep(north) && isStep(east) && (north !== 0 || east !== 0) ? {
            move: {
                north,
                east
            }
        } : null;
    }
    return null;
}
function parseGpsState(value) {
    if (!value || typeof value !== "object") return null;
    const record = value;
    if (!isMode(record.mode) || record.source !== null && !isMode(record.source)) return null;
    if (record.accuracyMeters !== null && (typeof record.accuracyMeters !== "number" || !Number.isFinite(record.accuracyMeters) || record.accuracyMeters < 0)) return null;
    return {
        mode: record.mode,
        source: record.source,
        accuracyMeters: record.accuracyMeters
    };
}
function isSimulatorPath(path) {
    // A plain query is allowed too (/dev/round?game=wolf).
    return typeof path === "string" && /^\/[a-zA-Z0-9/_-]*(\?[a-zA-Z0-9=&_-]*)?$/.test(path) && !path.startsWith("//") && path !== "/dev";
}
function parseSimulatorLocation(value) {
    if (!value || typeof value !== "object") return null;
    const record = value;
    if (!isSimulatorPath(record.path)) return null;
    const navigation = record.navigation;
    if (navigation !== undefined && (!navigation || !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripNavigation$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["GOLF_TRIP_TABS"].includes(navigation.tab) || navigation.golfSection !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripNavigation$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["GOLF_TRIP_SECTIONS"].includes(navigation.golfSection))) return null;
    if (navigation?.settingsView !== undefined && !/^(player|organizer|players|schedule|match-selection|match-draft-room|competition|competition-rounds|skins|game-[a-z0-9-]+|games|history|placeholder-[1-8]|round-[a-z0-9-]+)$/.test(navigation.settingsView)) return null;
    return {
        path: record.path,
        navigation
    };
}
function simulatorPageForLocation(pages, location, currentId) {
    // Pages can carry a query (/dev/round?game=wolf); the phone reports only its path, so the current page stays picked.
    const candidates = pages.filter((page)=>page.path.split("?")[0] === location.path);
    if (location.navigation) {
        const { tab, golfSection, settingsView } = location.navigation;
        if (settingsView) return candidates.find((page)=>page.navigation?.settingsView === settingsView);
        return candidates.find((page)=>page.navigation?.tab === tab && (tab !== "Golf" || (page.navigation.golfSection ?? "Overview") === (golfSection ?? "Overview")));
    }
    return candidates.find((page)=>page.id === currentId) ?? candidates.find((page)=>!page.navigation) ?? candidates[0];
}
function sameSimulatorNavigation(left, right) {
    return left?.tab === right?.tab && left?.golfSection === right?.golfSection && left?.settingsView === right?.settingsView && left?.command === right?.command;
}
function syncSimulatorNavigation(current, reported) {
    if (!reported) return current;
    const next = {
        ...reported,
        command: current?.command
    };
    return sameSimulatorNavigation(current, next) ? current : next;
}
function parseSimulatorConfig(value) {
    if (!value || typeof value !== "object") return null;
    const record = value;
    if (!SIMULATOR_SOURCES.some((source)=>source.id === record.source)) return null;
    if (!record.state || typeof record.state !== "object") return null;
    const state = record.state;
    if (![
        "source",
        "yes",
        "no"
    ].includes(String(state.competition)) || ![
        "source",
        "scheduled",
        "live",
        "roundEnd",
        "between",
        "complete"
    ].includes(String(state.roundStatus)) || ![
        "off",
        "weather"
    ].includes(String(state.loading))) return null;
    if (state.opponentCard !== undefined && ![
        "match",
        "mismatch"
    ].includes(String(state.opponentCard))) return null;
    if (state.viewAs !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$devAccounts$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DEV_ACCOUNTS"].some((account)=>account.id === state.viewAs)) return null;
    if (typeof state.format !== "string" || state.format.length > 32) return null;
    if (state.seed !== undefined && (typeof state.seed !== "number" || !Number.isSafeInteger(state.seed) || state.seed < 1 || state.seed > 2 ** 31)) return null;
    if (state.competitionSetup !== undefined && !COMPETITION_SETUPS.some(([id])=>id === state.competitionSetup)) return null;
    if (state.profilePreview !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["PROFILE_PREVIEWS"].includes(state.profilePreview)) return null;
    if (state.profileSearch !== undefined && ![
        "empty",
        "results",
        "none",
        "friends",
        "suggested"
    ].includes(String(state.profileSearch))) return null;
    if (state.settingsPreview !== undefined && ![
        "default",
        "allOff",
        "offer",
        "admin"
    ].includes(String(state.settingsPreview))) return null;
    if (state.keyboard !== undefined && ![
        "ios",
        "android",
        "off"
    ].includes(String(state.keyboard))) return null;
    if (state.playerRoleViewer !== undefined && ![
        "organizer",
        "captain-a",
        "captain-b",
        "player"
    ].includes(String(state.playerRoleViewer))) return null;
    if (state.matchDraftPreview !== undefined && ![
        "off",
        "Response",
        "Ranks",
        "Randomized"
    ].includes(String(state.matchDraftPreview))) return null;
    if (state.dualDraftMomentum !== undefined && typeof state.dualDraftMomentum !== "boolean") return null;
    if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$draftSim$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["validDraftSim"])(state)) return null;
    if (state.mockDraft !== undefined && state.mockDraft !== "off" && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$mockDraft$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["MOCK_DRAFT_PRESET_IDS"].includes(state.mockDraft)) return null;
    if (state.mockDraftViewer !== undefined && !(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$mockDraft$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["validMockViewer"])(state.mockDraftViewer)) return null;
    if (state.mockMatch !== undefined && state.mockMatch !== "off" && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$mockMatchSelection$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["MOCK_MATCH_PRESET_IDS"].includes(state.mockMatch)) return null;
    if (state.mockMatchViewer !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$mockMatchSelection$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["MATCH_SEL_VIEWERS"].includes(state.mockMatchViewer)) return null;
    if (state.notificationPreview !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["ALL_NOTIFICATION_PREVIEWS"].includes(String(state.notificationPreview))) return null;
    if (state.notificationType !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["NOTIFICATION_TYPE_CHOICES"].includes(state.notificationType)) return null;
    if (state.notificationWording !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["NOTIFICATION_WORDINGS"].includes(state.notificationWording)) return null;
    if (state.wallpaper !== undefined && ![
        "default",
        "dark",
        "light"
    ].includes(String(state.wallpaper))) return null;
    if (state.widgetSize !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleWidget$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["WIDGET_SIZES"].includes(state.widgetSize)) return null;
    if (state.widgetState !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleWidget$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["WIDGET_STATES"].includes(state.widgetState)) return null;
    if (state.widgetPhone !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleWidget$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["WIDGET_PHONES"].includes(state.widgetPhone)) return null;
    if (state.widgetIphone !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$notifications$2f$widgetDesign$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["WIDGET_IPHONES"].includes(state.widgetIphone)) return null;
    if (state.highlightSim !== undefined && !(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$highlightScenarios$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["parseHighlightSim"])(state.highlightSim)) return null;
    if (state.brandStyle !== undefined && ![
        "clean",
        "gold"
    ].includes(String(state.brandStyle))) return null;
    if (state.brandStage !== undefined && ![
        "drawing",
        "finished",
        "reduced"
    ].includes(String(state.brandStage))) return null;
    if (state.brandDuration !== undefined && (typeof state.brandDuration !== "number" || !Number.isFinite(state.brandDuration) || state.brandDuration < 600 || state.brandDuration > 2400)) return null;
    if (state.tourneyPreview !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleTourney$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["TOURNEY_PREVIEWS"].includes(state.tourneyPreview)) return null;
    if (state.livePreview !== undefined && !(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$livePreviews$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["isLivePreview"])(state.livePreview)) return null;
    if (state.liveSurface !== undefined && !(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$livePreviews$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["isLiveSurface"])(state.liveSurface)) return null;
    if (state.tvPhase !== undefined && !(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$liveTv$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["isTvPhase"])(state.tvPhase)) return null;
    if (state.tvKind !== undefined && !(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$livePreviews$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["isTvKind"])(state.tvKind)) return null;
    if (state.tvTeams !== undefined && !(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$livePreviews$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["isTvTeams"])(state.tvTeams)) return null;
    if (state.liveMode !== undefined && ![
        "board",
        "tv"
    ].includes(String(state.liveMode))) return null;
    if (state.liveStats !== undefined && ![
        "closed",
        "open"
    ].includes(String(state.liveStats))) return null;
    if (state.liveFull !== undefined && ![
        "off",
        "on"
    ].includes(String(state.liveFull))) return null;
    if (state.tvGroup !== undefined && !(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$livePreviews$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["isTvGroup"])(state.tvGroup)) return null;
    if (state.mockPerson !== undefined && !(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$mockPeople$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["isMockPersonId"])(state.mockPerson)) return null;
    if (state.roundPlayers !== undefined && ![
        2,
        3,
        4,
        5
    ].includes(state.roundPlayers)) return null;
    if (state.roundThru !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleRoundGames$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["ROUND_MOMENTS"].some(([thru])=>thru === state.roundThru)) return null;
    for (const key of [
        "roundNet",
        "roundMoney",
        "roundDoubled",
        "roundCarry",
        "roundPress",
        "roundSide",
        "sampleGamesStarted"
    ])if (state[key] !== undefined && typeof state[key] !== "boolean") return null;
    if (state.roundBirdies !== undefined && ![
        "off",
        "birdies",
        "eagles"
    ].includes(String(state.roundBirdies))) return null;
    if (state.roundViewer !== undefined && ![
        "host",
        "player"
    ].includes(String(state.roundViewer))) return null;
    if (state.sampleGame !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["GAMES"].some((g)=>g.id === state.sampleGame)) return null;
    if (state.ratingStage !== undefined && ![
        "off",
        "prompt",
        "one",
        "done"
    ].includes(String(state.ratingStage))) return null;
    if (state.venueStage !== undefined && ![
        "list",
        "loading",
        "category",
        "saved",
        "empty",
        "no-destination"
    ].includes(String(state.venueStage))) return null;
    for (const [key, allowed] of [
        [
            "homeOverview",
            __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$homeSections$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["HOME_OVERVIEW_STAGES"]
        ],
        [
            "homeMomentum",
            __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$homeSections$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["HOME_MOMENTUM_STAGES"]
        ],
        [
            "homeUpcoming",
            __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$homeSections$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["HOME_UPCOMING_STAGES"]
        ],
        [
            "homeCompetition",
            __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$homeSections$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["HOME_COMPETITION_STAGES"]
        ],
        [
            "homeInvite",
            __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$homeSections$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["HOME_INVITE_STAGES"]
        ],
        [
            "homePlayers",
            __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$homeSections$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["HOME_PLAYERS_STAGES"]
        ]
    ])if (state[key] !== undefined && !allowed.includes(state[key])) return null;
    if (state.birthdayStage !== undefined && ![
        "empty",
        "calendar",
        "picked"
    ].includes(String(state.birthdayStage))) return null;
    if (state.signUpStage !== undefined && ![
        "empty",
        "account-exists"
    ].includes(String(state.signUpStage))) return null;
    if (state.signUpSimCase !== undefined && ![
        "new",
        "exists",
        "under13",
        "wrong-code"
    ].includes(String(state.signUpSimCase))) return null;
    if (state.tripBuilderStage !== undefined && !TRIP_BUILDER_STAGES.includes(state.tripBuilderStage)) return null;
    if (state.photoStage !== undefined && ![
        "empty",
        "crop",
        "chosen",
        "ios-menu",
        "ios-library",
        "android-picker"
    ].includes(String(state.photoStage))) return null;
    if (state.brandReplay !== undefined && (typeof state.brandReplay !== "number" || !Number.isSafeInteger(state.brandReplay) || state.brandReplay < 0)) return null;
    if (state.playerCount !== null && (typeof state.playerCount !== "number" || !Number.isInteger(state.playerCount) || state.playerCount < 1 || state.playerCount > 64)) return null;
    for (const key of [
        "tripLength",
        "tripDay"
    ])if (state[key] !== undefined && (typeof state[key] !== "number" || !Number.isInteger(state[key]) || state[key] < 1 || state[key] > 14)) return null;
    for (const key of [
        "tripRoundsPerDay",
        "tripRoundSlot"
    ])if (state[key] !== undefined && ![
        1,
        2
    ].includes(state[key])) return null;
    if (state.tripMoment !== undefined && ![
        "30-days",
        "day-before",
        "during",
        "complete"
    ].includes(String(state.tripMoment))) return null;
    if (state.draftProgress !== undefined && ![
        "team-draft",
        "match-draft",
        "ready"
    ].includes(String(state.draftProgress))) return null;
    const navigation = record.navigation;
    if (navigation && (!__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripNavigation$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["GOLF_TRIP_TABS"].includes(navigation.tab) || navigation.golfSection && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripNavigation$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["GOLF_TRIP_SECTIONS"].includes(navigation.golfSection) || navigation.command !== undefined && !Number.isSafeInteger(navigation.command))) return null;
    if (!parseSimulatorLocation({
        path: "/dev/tournament/settings",
        navigation
    })) return null;
    return {
        source: record.source,
        state: record.source === "mock" || record.source === "busy" ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripScenario$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["normalizeTripScenario"])({
            ...state,
            viewAs: state.viewAs ?? __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$devAccounts$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DEFAULT_DEV_ACCOUNT"]
        }) : {
            ...state,
            viewAs: state.viewAs ?? __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$devAccounts$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DEFAULT_DEV_ACCOUNT"]
        },
        navigation
    };
}
}),
"[project]/lib/dev/simulatorRoutes.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "simulatorPages",
    ()=>simulatorPages
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripGames$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/golfTripGames.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$fs__$5b$external$5d$__$28$node$3a$fs$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/node:fs [external] (node:fs, cjs)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$path__$5b$external$5d$__$28$node$3a$path$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/node:path [external] (node:path, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripNavigation$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/golfTripNavigation.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$simulator$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/simulator.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$devAccounts$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/devAccounts.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$livePreviews$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/livePreviews.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$liveTv$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/liveTv.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/roundGames.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleRoundGames$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleRoundGames.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$authScreens$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/authScreens.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$onboardingFlag$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/account/onboardingFlag.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/golfTripPreviewFixture.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleNotifications.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$notifications$2f$catalog$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/notifications/catalog.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$draftSim$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/draftSim.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/teamDraft.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$mockDraft$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/mockDraft.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$mockMatchSelection$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/mockMatchSelection.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$mockPeople$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/mockPeople.ts [app-rsc] (ecmascript)");
;
;
;
;
;
;
;
;
;
;
;
/** TV mode Conditionals, "When" section: the four stages of an event. */ const TV_PHASE_LABEL = {
    before: "Before it starts",
    live: "During a round",
    between: "Between rounds",
    final: "Completed"
};
;
;
;
;
;
;
;
;
;
;
/** The MM-Website-authdev workspace's dev server (node authdev-start.mjs), connected only to maroon-auth-dev. */ const AUTHDEV_ORIGIN = "http://localhost:3002";
function simulatorPages() {
    const pages = [];
    function walk(directory, path) {
        if ((0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$fs__$5b$external$5d$__$28$node$3a$fs$2c$__cjs$29$__["existsSync"])((0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$path__$5b$external$5d$__$28$node$3a$path$2c$__cjs$29$__["join"])(directory, "page.tsx")) && path !== "/dev") {
            // Same condition as isPlayDemoEnabled() in lib/platform/playDemo.ts, checked here because only /dev/play may import
            // the demo module (playDemo.test.ts). This only hides list entries; the /dev/play pages enforce the real gate.
            if (path.startsWith("/dev/play") && !(("TURBOPACK compile-time value", "development") === "development" && process.env.DEV_PLAY_DEMO === "true")) return;
            pages.push({
                id: path,
                path,
                label: path === "/dev/tournament" ? "Golf Trip · Home" : path === "/dev/tournament/settings" ? "Golf Trip · Settings preview" : path.replace("/dev/play", "Tournament app").replaceAll("/", " · "),
                fixtures: path.startsWith("/dev/tournament")
            });
        }
        for (const entry of (0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$fs__$5b$external$5d$__$28$node$3a$fs$2c$__cjs$29$__["readdirSync"])(directory, {
            withFileTypes: true
        })){
            if (entry.isDirectory() && !/[\[(@]/.test(entry.name)) walk((0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$path__$5b$external$5d$__$28$node$3a$path$2c$__cjs$29$__["join"])(directory, entry.name), `${path}/${entry.name}`);
        }
    }
    walk((0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$path__$5b$external$5d$__$28$node$3a$path$2c$__cjs$29$__["join"])(process.cwd(), "app/dev"), "/dev");
    // Each feature's Onboarding ends with receiving an invite to it.
    for (const [slug, label, group] of [
        [
            "trip-accept",
            "Golf Trip · Receive invite",
            "Golf Trips"
        ],
        [
            "tourney-accept",
            "Tournament · Receive invite",
            "Tourneys"
        ],
        [
            "league-accept",
            "League · Receive invite",
            "Leagues"
        ],
        [
            "play-accept",
            "Play · Receive invite",
            "Play"
        ]
    ]){
        pages.push({
            id: `invite-${slug}`,
            path: `/dev/invites/${slug}`,
            label,
            group,
            stage: "Onboarding",
            fixtures: false,
            conditions: []
        });
    }
    pages.push(// Website: each page once; the Website desktop / Website mobile switch up top picks the size (owner request 2026-11-21).
    {
        id: "website-landing",
        path: "/dev-website",
        label: "Landing page",
        group: "Website",
        fixtures: false,
        viewport: "desktop",
        standalone: true,
        conditions: []
    }, ...[
        0,
        1,
        3,
        12
    ].map((count)=>({
            id: `website-live-${count}`,
            path: `/dev-website?view=live&trips=${count}`,
            label: `The Maroon Live / ${count} ${count === 1 ? "trip" : "trips"}`,
            group: "Website",
            fixtures: false,
            viewport: "desktop",
            standalone: true,
            conditions: []
        })));
    const brandStudio = pages.find((page)=>page.path === "/dev/brand");
    if (brandStudio) Object.assign(brandStudio, {
        group: "App Launch",
        label: "Logo studio",
        conditions: []
    });
    const brandIntro = pages.find((page)=>page.path === "/dev/brand/intro");
    if (brandIntro) Object.assign(brandIntro, {
        group: "App Launch",
        label: "Logo entrance",
        conditions: [
            {
                id: "brand-gold",
                label: "Gold shimmer",
                state: {
                    brandStyle: "gold"
                }
            },
            {
                id: "brand-clean",
                label: "Clean handwriting",
                state: {
                    brandStyle: "clean"
                }
            },
            {
                id: "brand-drawing",
                label: "Drawing entrance",
                state: {
                    brandStage: "drawing"
                }
            },
            {
                id: "brand-finished",
                label: "Finished logo",
                state: {
                    brandStage: "finished"
                }
            },
            {
                id: "brand-reduced",
                label: "Reduced motion",
                state: {
                    brandStage: "reduced"
                }
            }
        ]
    });
    const home = pages.find((page)=>page.path === "/dev/tournament");
    if (home) {
        home.navigation = {
            tab: "Home"
        };
        pages.splice(pages.indexOf(home) + 1, 0, ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripNavigation$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["GOLF_TRIP_TABS"].filter((tab)=>tab !== "Home").map((tab)=>({
                ...home,
                id: `trip-${tab}`,
                label: `Golf Trip · ${tab}`,
                navigation: {
                    tab
                }
            })), ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripNavigation$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["GOLF_TRIP_SECTIONS"].filter((section)=>section !== "Overview").map((section)=>({
                ...home,
                id: `trip-${section}`,
                label: `Golf Trip · ${section}`,
                navigation: {
                    tab: "Golf",
                    golfSection: section
                }
            })));
    }
    // Authentication: every account screen, numbered in signup order (placeholders until each is designed).
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$authScreens$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["AUTH_SCREENS"].forEach(([slug, label], index)=>pages.push({
            id: "auth-" + slug,
            path: "/dev/auth/" + slug,
            label: `${index + 1}. ${label}`,
            group: "Authentication",
            fixtures: false,
            conditions: []
        }));
    // Sign up: the plain screen, and an email that already has an account (owner decision 2026-11-20).
    const signUp = pages.find((page)=>page.id === "auth-sign-up");
    if (signUp) signUp.conditions = [
        {
            id: "sign-up-empty",
            label: "New email",
            state: {
                signUpStage: "empty"
            }
        },
        {
            id: "sign-up-account-exists",
            label: "Email already has an account",
            state: {
                signUpStage: "account-exists"
            }
        }
    ];
    // Sign-up simulation (owner request 2026-11-21): the real screens with fake answers, start to End of simulation.
    pages.push({
        id: "auth-signup-sim",
        path: "/dev/signup-sim",
        label: "Sign-up simulation",
        group: "Authentication",
        fixtures: false,
        conditions: [
            {
                id: "signup-sim-new",
                label: "New person",
                state: {
                    signUpSimCase: "new"
                }
            },
            {
                id: "signup-sim-exists",
                label: "Email already has an account",
                state: {
                    signUpSimCase: "exists"
                }
            },
            {
                id: "signup-sim-under13",
                label: "Under 13",
                state: {
                    signUpSimCase: "under13"
                }
            },
            {
                id: "signup-sim-wrong-code",
                label: "Wrong code first",
                state: {
                    signUpSimCase: "wrong-code"
                }
            }
        ]
    });
    // Profile Photo: each state of the photo step (pick -> Move and scale -> round result), so the cropper can be designed.
    const birthday = pages.find((page)=>page.id === "auth-age-check");
    if (birthday) birthday.conditions = [
        {
            id: "birthday-empty",
            label: "No birthday yet",
            state: {
                birthdayStage: "empty"
            }
        },
        {
            id: "birthday-calendar",
            label: "Calendar open",
            state: {
                birthdayStage: "calendar"
            }
        },
        {
            id: "birthday-picked",
            label: "Birthday picked",
            state: {
                birthdayStage: "picked"
            }
        }
    ];
    const photo = pages.find((page)=>page.id === "auth-photo");
    if (photo) photo.conditions = [
        {
            id: "photo-empty",
            label: "No photo yet",
            state: {
                photoStage: "empty"
            }
        },
        {
            id: "photo-ios-menu",
            label: "iPhone: choose source",
            state: {
                photoStage: "ios-menu"
            }
        },
        {
            id: "photo-ios-library",
            label: "iPhone: photo library",
            state: {
                photoStage: "ios-library"
            }
        },
        {
            id: "photo-android",
            label: "Android: photo picker",
            state: {
                photoStage: "android-picker"
            }
        },
        {
            id: "photo-crop",
            label: "Move and scale (sample photo)",
            state: {
                photoStage: "crop"
            }
        },
        {
            id: "photo-chosen",
            label: "Photo chosen",
            state: {
                photoStage: "chosen"
            }
        }
    ];
    // Live V2 Auth (dev project): the REAL sign-up / onboarding screens, served by the MM-Website-authdev workspace
    // (http://localhost:3002, maroon-auth-dev) and shown in this phone. Only where V2 is off here, so a server connected to
    // another Supabase project never runs these screens itself.
    if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$onboardingFlag$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["onboardingEnabled"])()) {
        for (const [path, label] of [
            [
                "/start",
                "Welcome"
            ],
            [
                "/start/sign-up",
                "Sign up (real)"
            ],
            [
                "/start/log-in",
                "Log in (real)"
            ],
            [
                "/start/forgot",
                "Forgot password (real)"
            ],
            [
                "/onboarding",
                "Carry on setup"
            ],
            [
                "/account/status",
                "Account status"
            ]
        ]){
            pages.push({
                id: "authdev-v2" + path.replaceAll("/", "-"),
                path,
                origin: AUTHDEV_ORIGIN,
                label,
                group: "Live V2 Auth (dev project)",
                fixtures: false,
                conditions: []
            });
        }
    } else {
        // Live V2 Auth: the REAL sign-up / onboarding routes (not previews), against this server's own Supabase project. Listed
        // only where those routes exist (MAROON_V2_ONBOARDING=on); each screen moves on by itself inside the phone.
        for (const [path, label] of [
            [
                "/start",
                "Welcome"
            ],
            [
                "/start/sign-up",
                "Sign up (real)"
            ],
            [
                "/start/log-in",
                "Log in (real)"
            ],
            [
                "/start/forgot",
                "Forgot password (real)"
            ],
            [
                "/onboarding",
                "Carry on setup"
            ],
            [
                "/account/status",
                "Account status"
            ]
        ]){
            pages.push({
                id: "live-v2" + path.replaceAll("/", "-"),
                path,
                label,
                group: "Live V2 Auth",
                fixtures: false,
                conditions: []
            });
        }
    }
    for (const [path, label] of [
        [
            "/new-user",
            "New User"
        ],
        [
            "/signup",
            "Create an Account"
        ],
        [
            "/",
            "Play / Home"
        ],
        [
            "/golf-trips",
            "Golf Trips"
        ],
        [
            "/profile",
            "Profile"
        ],
        [
            "/tournaments/join",
            "Tourneys"
        ],
        [
            "/leagues",
            "Leagues"
        ],
        [
            "/golf-trips/new",
            "Create Golf Trip"
        ],
        [
            "/golf-trips/trip/settings",
            "Golf Trip · App settings"
        ],
        [
            "/login",
            "Log In welcome"
        ],
        [
            "/login/email",
            "Email sign in"
        ]
    ]){
        if ((0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$fs__$5b$external$5d$__$28$node$3a$fs$2c$__cjs$29$__["existsSync"])((0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$path__$5b$external$5d$__$28$node$3a$path$2c$__cjs$29$__["join"])(process.cwd(), "app", path, "page.tsx"))) pages.push({
            id: path,
            path,
            label,
            fixtures: false
        });
    }
    // Trip Builder: the first-time Learn screen and the full tour.
    pages.push({
        id: "/golf-trips/new/learn",
        path: "/golf-trips/new/learn",
        label: "Learn about Golf Trips",
        fixtures: false,
        group: "Golf Trip Onboarding",
        conditions: []
    });
    pages.push({
        id: "/golf-trips/new/tour",
        path: "/golf-trips/new/tour",
        label: "Golf Trips tour",
        fixtures: false,
        group: "Golf Trip Onboarding",
        conditions: []
    });
    pages.push({
        id: "trip-tips",
        path: "/dev/trip-builder/tips",
        label: "Trip home tips (coach marks)",
        fixtures: false,
        group: "Golf Trip Onboarding",
        conditions: [
            {
                id: "tips-organizer",
                label: "Organizer, first visit",
                state: {
                    tripBuilderStage: "tips-organizer"
                }
            },
            {
                id: "tips-member",
                label: "Member, first visit",
                state: {
                    tripBuilderStage: "tips-member"
                }
            },
            {
                id: "tips-seen",
                label: "Already seen",
                state: {
                    tripBuilderStage: "tips-seen"
                }
            }
        ]
    });
    pages.push({
        id: "trip-ready",
        path: "/dev/trip-builder/ready",
        label: "Your trip is ready + invite",
        fixtures: false,
        group: "Golf Trip Onboarding",
        conditions: []
    });
    // Trip Builder: the shareable link's "Join this trip" page, in every state.
    pages.push({
        id: "trip-join-link",
        path: "/dev/trip-builder/join",
        label: "Join this trip",
        fixtures: false,
        group: "Golf Trip Onboarding",
        conditions: [
            {
                id: "join-signed-out",
                label: "Signed out",
                state: {
                    tripBuilderStage: "join-signed-out"
                }
            },
            {
                id: "join-open",
                label: "Signed in, not on trip",
                state: {
                    tripBuilderStage: "join-open"
                }
            },
            {
                id: "join-member",
                label: "Already on trip",
                state: {
                    tripBuilderStage: "join-member"
                }
            },
            {
                id: "join-expired",
                label: "Link expired (30 min)",
                state: {
                    tripBuilderStage: "join-expired"
                }
            },
            {
                id: "join-invalid",
                label: "Link not working",
                state: {
                    tripBuilderStage: "join-invalid"
                }
            }
        ]
    });
    // Dynamic setup route has a real, fixed Golf Trip branch.
    // Trip Builder steps (Flights, Transportation and Review are no longer in the flow, owner 2026-11-03).
    const stepLabels = {
        dates: "Dates + travel",
        players: "People + competing",
        teams: "Team structure",
        golf: "Where are you playing",
        courses: "Courses",
        format: "Formats",
        lodging: "Lodging + Create"
    };
    for (const step of Object.keys(stepLabels)){
        const path = "/golf-trips/new/" + step;
        if ((0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$fs__$5b$external$5d$__$28$node$3a$fs$2c$__cjs$29$__["existsSync"])((0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$path__$5b$external$5d$__$28$node$3a$path$2c$__cjs$29$__["join"])(process.cwd(), "app", path, "page.tsx"))) pages.push({
            id: path,
            path,
            label: stepLabels[step],
            fixtures: false
        });
    }
    for (const page of pages){
        page.group ??= page.path.startsWith("/golf-trips/new") ? "Golf Trip Onboarding" : page.path.startsWith("/dev/tournament") || page.path === "/golf-trips/trip/settings" || page.path === "/dev/gps" ? "Golf Trip Active" : page.path.startsWith("/dev/play") ? "Tournament Active" : [
            "/login",
            "/login/email",
            "/signup",
            "/new-user"
        ].includes(page.path) ? "Authentication" : "Public / Marketing";
        page.label = page.label.replace(/^Golf Trip \u00b7 /, "");
        if (page.path === "/golf-trips/new") page.label = "Trip Basics";
        if (page.conditions) continue;
        page.conditions = [];
        if (!page.path.startsWith("/dev/tournament")) continue;
        page.conditions = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$simulator$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["SIMULATOR_SOURCES"].map((item)=>({
                id: "source-" + item.id,
                label: item.label,
                source: item.id
            }));
        if (page.navigation?.tab === "Home") page.conditions.push({
            id: "dual-draft-momentum",
            label: "Upcoming Team Draft",
            state: {
                dualDraftMomentum: true,
                matchDraftPreview: "off"
            }
        });
        if (page.navigation?.tab === "Home") page.conditions.push(...[
            "Response",
            "Ranks",
            "Randomized"
        ].map((method)=>({
                id: "home-match-draft-" + method.toLowerCase(),
                label: "Match Draft - " + method,
                state: {
                    dualDraftMomentum: true,
                    matchDraftPreview: method
                }
            })));
        if (page.navigation?.tab === "Home") page.conditions.push({
            id: "home-draft-configured",
            label: "Use configured draft rounds",
            state: {
                dualDraftMomentum: false,
                matchDraftPreview: "off"
            }
        });
        if (page.navigation?.tab === "Home" || page.navigation?.tab === "Golf") page.conditions.push({
            id: "competition-source",
            label: "Competition from data source",
            state: {
                competition: "source"
            }
        }, {
            id: "competitive",
            label: "Competitive",
            state: {
                competition: "yes"
            }
        }, {
            id: "social",
            label: "Non-competitive",
            state: {
                competition: "no"
            }
        }, {
            id: "players",
            label: "Player count",
            playerCount: true
        });
        if (page.navigation?.tab === "Golf" && page.navigation.golfSection !== "Games") page.conditions.push({
            id: "format-source",
            label: "Format from data source",
            state: {
                format: "source"
            }
        }, ...Object.entries(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["GOLF_MATCH_PREVIEWS"]).map(([key, sample])=>({
                id: "format-" + key,
                label: sample.format,
                state: {
                    format: key
                }
            })));
        // Round state, on every Golf Trip Active trip page.
        if (page.navigation?.tab) page.conditions.push({
            id: "round-source",
            label: "Round state from data source",
            state: {
                roundStatus: "source"
            }
        }, {
            id: "scheduled",
            label: "Pre-tournament / before round 1",
            state: {
                roundStatus: "scheduled"
            }
        }, {
            id: "round-live",
            label: "Live round",
            state: {
                roundStatus: "live"
            }
        }, {
            id: "round-end-match",
            label: "End of round, unsubmitted — scores match",
            state: {
                roundStatus: "roundEnd",
                opponentCard: "match"
            }
        }, {
            id: "round-end-mismatch",
            label: "End of round, unsubmitted — scores don't match",
            state: {
                roundStatus: "roundEnd",
                opponentCard: "mismatch"
            }
        }, {
            id: "round-between",
            label: "Between rounds (round 3 done, round 4 next)",
            state: {
                roundStatus: "between"
            }
        }, {
            id: "round-complete",
            label: "Trip complete (all rounds done)",
            state: {
                roundStatus: "complete"
            }
        });
        // The Scoring sheet sits on every trip tab.
        if (page.navigation?.tab) page.conditions.push({
            id: "opponent-card-match",
            label: "Opponent's card matches",
            state: {
                opponentCard: "match"
            }
        }, {
            id: "opponent-card-mismatch",
            label: "Opponent's card has a mismatch",
            state: {
                opponentCard: "mismatch"
            }
        });
        // Player rounds preview: which mock account is signed in (trip Submit & Save saves to them).
        if (page.navigation?.tab) page.conditions.push(...signedInAs());
        if (page.navigation?.golfSection === "Games") page.conditions.push({
            id: "games-saved",
            label: "Your saved games",
            state: {
                sampleGames: false
            }
        }, {
            id: "games-sample",
            label: "Sample games, mid-round (every game)",
            state: {
                sampleGames: true,
                sampleGame: undefined,
                roundStatus: "live"
            }
        }, // One game at a time (owner request 2026-11-24): use with the round state above (Live round / End of round / Trip complete).
        ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["GAMES"].map((game)=>({
                id: `games-sample-${game.id}`,
                label: game.name,
                section: "Sample game",
                state: {
                    sampleGames: true,
                    sampleGame: game.id
                }
            })), {
            id: "games-started",
            label: "Started",
            section: "Sample game setup",
            state: {
                sampleGamesStarted: true
            }
        }, {
            id: "games-not-started",
            label: "Not started yet (pre-round options)",
            section: "Sample game setup",
            state: {
                sampleGamesStarted: false
            }
        });
        if (page.navigation?.golfSection === "Stats") page.conditions.push({
            id: "trip-stats-saved",
            label: "Trip stats from saved cards",
            state: {
                sampleTripStats: false
            }
        }, {
            id: "trip-stats-sample",
            label: "Sample trip stats (every player, 3 courses)",
            state: {
                sampleTripStats: true
            }
        });
        if (page.navigation?.tab === "Venue") page.conditions.push({
            id: "weather-off",
            label: "Normal weather",
            state: {
                loading: "off"
            }
        }, {
            id: "weather-loading",
            label: "Weather loading",
            state: {
                loading: "weather"
            }
        });
    }
    const gps = pages.find((page)=>page.path === "/dev/gps");
    if (gps) gps.label = "GPS prototype";
    const settings = pages.find((page)=>page.path === "/dev/tournament/settings");
    if (settings) {
        settings.label = "Settings preview";
        const add = (view, label, parentId, section)=>pages.push({
                ...settings,
                id: `settings-${view}`,
                label,
                parentId,
                section,
                navigation: {
                    tab: "Home",
                    settingsView: view
                },
                conditions: settings.conditions?.map((condition)=>({
                        ...condition
                    }))
            });
        add("player", "Player settings", settings.id, "Player");
        for(let index = 1; index <= 6; index++)add(`placeholder-${index}`, `Place holder ${index}`, settings.id, "Player");
        add("organizer", "Organizer settings", settings.id, "Organizer");
        add("match-selection", "Match Selection settings", settings.id, "Organizer");
        pages.push({
            ...settings,
            id: "trip-match-selector",
            label: "Match Selector",
            parentId: undefined,
            navigation: {
                tab: "Home",
                settingsView: "match-draft-room"
            },
            conditions: [
                ...settings.conditions ?? [],
                ...[
                    "Response",
                    "Ranks",
                    "Randomized"
                ].map((method)=>({
                        id: "match-draft-" + method.toLowerCase(),
                        label: method + " match draft",
                        state: {
                            matchDraftPreview: method
                        }
                    })),
                {
                    id: "match-draft-configured",
                    label: "Use configured draft rounds",
                    state: {
                        matchDraftPreview: "off"
                    }
                }
            ]
        });
        for (const [view, label] of [
            [
                "players",
                "Players"
            ],
            [
                "schedule",
                "Golf Schedule"
            ],
            [
                "competition",
                "Competition"
            ],
            [
                "skins",
                "Skins"
            ],
            [
                "games",
                "Games"
            ],
            [
                "history",
                "History"
            ],
            [
                "placeholder-7",
                "Place holder 1"
            ],
            [
                "placeholder-8",
                "Place holder 2"
            ]
        ])add(view, label, settings.id, "Organizer");
        const rolePlayers = pages.find((page)=>page.id === "settings-players");
        if (rolePlayers) rolePlayers.conditions?.push(...[
            [
                "organizer",
                "View as organizer"
            ],
            [
                "captain-a",
                "View as first captain"
            ],
            [
                "captain-b",
                "View as second captain"
            ],
            [
                "player",
                "View as player"
            ]
        ].map(([value, label])=>({
                id: "player-role-" + value,
                label,
                state: {
                    playerRoleViewer: value
                }
            })));
        add("competition-rounds", "Rounds", "settings-competition");
        for (const game of [
            {
                id: "skins",
                name: "Skins"
            },
            ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripGames$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["SIDE_GAME_REGISTRY"].filter((game)=>game.id !== "skins" && game.id !== "coin-flip")
        ])add(`game-${game.id}`, game.name, "settings-games");
    }
    // Notifications group: phone notifications, Live Activity and in-app, each with its preview screens (spec: Notifications).
    for (const [path, label, surface] of [
        [
            "/dev/notifications/phone",
            "Phone notifications",
            "phone"
        ],
        [
            "/dev/notifications/live-activity",
            "Live Activity",
            "live"
        ],
        [
            "/dev/notifications/in-app",
            "In-app notifications",
            "inApp"
        ]
    ]){
        const page = pages.find((item)=>item.path === path);
        if (page) {
            const walls = surface === "inApp" ? [] : [
                {
                    id: "wall-default",
                    label: "Wallpaper · default",
                    state: {
                        wallpaper: "default"
                    }
                },
                {
                    id: "wall-dark",
                    label: "Wallpaper · darker",
                    state: {
                        wallpaper: "dark"
                    }
                },
                {
                    id: "wall-light",
                    label: "Wallpaper · lighter",
                    state: {
                        wallpaper: "light"
                    }
                }
            ];
            // Phone + In-app: every screen can draw any type from the master list, in any wording version (cleanup 2026-11-19).
            const types = surface === "live" ? [] : notificationTypeConditions();
            Object.assign(page, {
                label,
                group: "Notifications",
                conditions: [
                    ...walls,
                    ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["NOTIFICATION_PREVIEWS"][surface].map((id)=>({
                            id: "notify-" + id,
                            label: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["NOTIFICATION_PREVIEW_LABELS"][id],
                            state: {
                                notificationPreview: id
                            }
                        })),
                    ...types
                ]
            });
            pages.push(...pages.splice(pages.indexOf(page), 1)); // keep this order: phone, Live Activity, in-app
        }
    }
    // Home screen widget (spec: Home screen widget): sits after Live Activity, before In-app.
    const widget = pages.find((item)=>item.path === "/dev/notifications/widget");
    if (widget) {
        const choices = (section, key, labels)=>Object.entries(labels).map(([value, label])=>({
                    id: `widget-${key}-${value}`,
                    section,
                    label,
                    state: {
                        [`widget${key[0].toUpperCase()}${key.slice(1)}`]: value
                    }
                }));
        Object.assign(widget, {
            label: "Home screen widget",
            group: "Notifications",
            conditions: [
                ...choices("Size", "size", {
                    small: "Small (square)",
                    medium: "Medium (rectangle)",
                    large: "Large (big square)",
                    lock: "Lock screen"
                }),
                ...choices("State", "state", {
                    next: "Coming up",
                    live: "Live round",
                    long: "Live · long names",
                    nothing: "Nothing coming up"
                }),
                ...choices("Phone", "phone", {
                    ios: "iPhone",
                    android: "Android"
                }),
                ...choices("iPhone size", "iphone", {
                    pro: "Pro (158 / 338)",
                    proMax: "Pro Max (170 / 364)"
                })
            ]
        });
        pages.splice(pages.indexOf(widget), 1);
        const inApp = pages.findIndex((item)=>item.path === "/dev/notifications/in-app");
        pages.splice(inApp >= 0 ? inApp : pages.length, 0, widget);
    }
    const allTypes = pages.find((item)=>item.path === "/dev/notifications/types");
    if (allTypes) {
        Object.assign(allTypes, {
            label: "All types",
            group: "Notifications",
            conditions: notificationTypeConditions()
        });
        pages.push(...pages.splice(pages.indexOf(allTypes), 1));
    }
    // Tourneys group: a sample tournament joined by code (lib/dev/sampleTourney.ts), no sign-in, nothing saved.
    const tourney = pages.find((page)=>page.path === "/dev/tourney");
    if (tourney) Object.assign(tourney, {
        label: "Tournament (sample)",
        group: "Tourneys",
        stage: "Active",
        state: {
            tourneyPreview: "player"
        },
        conditions: [
            {
                id: "tourney-player",
                label: "Player · round in progress",
                state: {
                    tourneyPreview: "player"
                }
            },
            {
                id: "tourney-player-net",
                label: "Player · Net, round 2 (round 1 done)",
                state: {
                    tourneyPreview: "player-net"
                }
            },
            {
                id: "tourney-organizer",
                label: "Organizer (playing) · settings wheel",
                state: {
                    tourneyPreview: "organizer"
                }
            },
            {
                id: "tourney-organizer-out",
                label: "Organizer not playing",
                state: {
                    tourneyPreview: "organizer-out"
                }
            },
            {
                id: "tourney-spectator",
                label: "Spectator (watch code)",
                state: {
                    tourneyPreview: "spectator"
                }
            },
            {
                id: "tourney-final",
                label: "Tournament ended (final)",
                state: {
                    tourneyPreview: "final"
                }
            }
        ]
    });
    // Tourneys → Onboarding: the sample's create and join screens, each its own page (owner request 2026-11-21).
    if (tourney) for (const [view, label] of [
        [
            "create",
            "Create a tournament"
        ],
        [
            "join",
            "Join with code"
        ]
    ]){
        pages.push({
            ...tourney,
            id: `tourney-${view}`,
            label,
            stage: "Onboarding",
            state: {
                tourneyPreview: view
            },
            conditions: []
        });
    }
    // The Maroon Live group (project_specs.md, "Feature: The Maroon Live"): every screen on made-up data, in the order a
    // person meets them: the directory, an event's live page, who can watch (settings), then TV mode (desktop size).
    const LIVE_PAGES = [
        [
            "/dev/live/directory",
            "Directory (/tap-in)",
            [
                [
                    "dir-events",
                    "Live, Upcoming and Past events"
                ],
                [
                    "dir-empty",
                    "Nothing public yet"
                ],
                [
                    "dir-unavailable",
                    "Not set up (database)"
                ]
            ]
        ],
        [
            "/dev/live/event",
            "Event live page (/tap-in/<code>)",
            [
                [
                    "event-trip",
                    "Golf trip"
                ],
                [
                    "event-tournament",
                    "Tournament"
                ],
                [
                    "event-league",
                    "League"
                ],
                [
                    "event-missing",
                    "Private or deleted (not available)"
                ]
            ]
        ],
        [
            "/dev/live/settings",
            "Who can watch (Trip Settings)",
            [
                [
                    "watch-organizer-link",
                    "Organizer · Link only"
                ],
                [
                    "watch-organizer-public",
                    "Organizer · Public"
                ],
                [
                    "watch-organizer-private",
                    "Organizer · Private"
                ],
                [
                    "watch-player-share",
                    "Player · can share the link"
                ],
                [
                    "watch-player-no-share",
                    "Player · sharing turned off"
                ]
            ]
        ]
    ];
    for (const [path, label, conditions] of LIVE_PAGES){
        const page = pages.find((item)=>item.path === path);
        if (!page) continue;
        Object.assign(page, {
            label,
            group: "The Maroon Live",
            conditions: conditions.map(([id, name])=>({
                    id: `live-${id}`,
                    label: name,
                    state: {
                        livePreview: id
                    }
                }))
        });
        // Event live page, Board / TV mode pills (owner 2026-11-23): Board always first; TV mode with the stats panel open
        // (big screens) or the phone's TV screen full screen. Pick the View (App / Mobile web / Desktop / TV) to see each.
        if (path === "/dev/live/event") page.conditions.push({
            id: "live-mode-board",
            label: "Board",
            section: "Board / TV mode",
            state: {
                liveMode: "board"
            }
        }, {
            id: "live-mode-tv",
            label: "TV mode",
            section: "Board / TV mode",
            state: {
                liveMode: "tv"
            }
        }, {
            id: "live-stats-closed",
            label: "Stats closed",
            section: "TV mode",
            state: {
                liveStats: "closed"
            }
        }, {
            id: "live-stats-open",
            label: "Stats open (desktop / TV slide-out)",
            section: "TV mode",
            state: {
                liveMode: "tv",
                liveStats: "open"
            }
        }, {
            id: "live-full-off",
            label: "Not full screen",
            section: "Phone full screen",
            state: {
                liveFull: "off"
            }
        }, {
            id: "live-full-on",
            label: "Full screen (phone)",
            section: "Phone full screen",
            state: {
                liveMode: "tv",
                liveFull: "on"
            }
        });
        pages.push(...pages.splice(pages.indexOf(page), 1));
    }
    const tv = pages.find((item)=>item.path === "/dev/tv");
    if (tv) pages.splice(pages.indexOf(tv), 1);
    // Each TV page: the stage (before the trip / league / tourney, during a round, between rounds, completed) and which
    // kind of event it is (owner 2026-11-22). The simulator passes them to the page's address (phase=, kind=).
    const tvConditions = ()=>[
            ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$liveTv$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["TV_PHASES"].map((phase)=>({
                    id: `tv-phase-${phase}`,
                    label: TV_PHASE_LABEL[phase],
                    section: "When",
                    state: {
                        tvPhase: phase
                    }
                })),
            ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$livePreviews$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["TV_KINDS"].map(([kind, label])=>({
                    id: `tv-kind-${kind}`,
                    label,
                    section: "Event",
                    state: {
                        tvKind: kind
                    }
                })),
            // Our comp structure (owner 2026-11-23): the team type, and players per tee time (lines between groups before a round).
            ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$livePreviews$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["TV_TEAMS"].map(([teams, label])=>({
                    id: `tv-teams-${teams}`,
                    label,
                    section: "Teams",
                    state: {
                        tvTeams: teams
                    }
                })),
            ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$livePreviews$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["TV_GROUPS"].map(([group, label])=>({
                    id: `tv-group-${group}`,
                    label,
                    section: "Group size",
                    state: {
                        tvGroup: group
                    }
                }))
        ];
    for (const [show, label] of [
        [
            "both",
            "TV mode · both boards take turns"
        ],
        [
            "individual",
            "TV mode · individual"
        ],
        [
            "match",
            "TV mode · match play"
        ]
    ]){
        pages.push({
            id: `live-tv-${show}`,
            path: `/dev/tv?show=${show}`,
            label,
            group: "The Maroon Live",
            fixtures: false,
            viewport: "desktop",
            standalone: true,
            conditions: tvConditions()
        });
    }
    pages.push({
        id: "live-tv-few",
        path: "/dev/tv?show=individual&players=8",
        label: "TV mode · 8 players (fits, no scroll)",
        group: "The Maroon Live",
        fixtures: false,
        viewport: "desktop",
        standalone: true,
        conditions: tvConditions()
    });
    // Play → Cancel round (2026-11-22): the host's Save & exit / Delete round, and a player's Leave round, on the sample round.
    pages.push({
        id: "play-round-cancel",
        path: "/dev/round?view=cancel",
        label: "Round · Cancel round (host)",
        fixtures: false,
        conditions: []
    });
    pages.push({
        id: "play-round-player",
        path: "/dev/round?view=player",
        label: "Round · Leave round (player)",
        fixtures: false,
        conditions: []
    });
    // Play → Games mid round (owner request 2026-11-24): one page per game on the real round screen, with only the group
    // sizes and options that game has. Picking a game starts on a foursome when it allows one.
    for (const game of __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["GAMES"]){
        const offers = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleRoundGames$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["roundSampleOptionsFor"])(game.id);
        const pair = (section, key, off, on, onFirst = false)=>(onFirst ? [
                [
                    true,
                    on
                ],
                [
                    false,
                    off
                ]
            ] : [
                [
                    false,
                    off
                ],
                [
                    true,
                    on
                ]
            ]).map(([value, label])=>({
                    id: `round-${game.id}-${key}-${value}`,
                    label,
                    section,
                    state: {
                        [key]: value
                    }
                }));
        pages.push({
            id: `play-game-${game.id}`,
            path: `/dev/round?game=${game.id}`,
            label: game.name,
            group: "Play",
            stage: "Active",
            section: "Games mid round",
            fixtures: false,
            state: {
                roundPlayers: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleRoundGames$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["defaultSamplePlayers"])(game.id)
            },
            conditions: [
                ...game.players.map((n)=>({
                        id: `round-${game.id}-players-${n}`,
                        label: `${n} players`,
                        section: "Players",
                        state: {
                            roundPlayers: n
                        }
                    })),
                ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleRoundGames$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["ROUND_MOMENTS"].map(([thru, label])=>({
                        id: `round-${game.id}-thru-${thru}`,
                        label,
                        section: "Where in the round",
                        state: {
                            roundThru: thru
                        }
                    })),
                ...offers.net ? pair("Scoring", "roundNet", "Gross", "Net") : [],
                ...offers.birdies ? [
                    "off",
                    "birdies",
                    "eagles"
                ].map((b)=>({
                        id: `round-${game.id}-birdies-${b}`,
                        label: ({
                            off: "No bonus",
                            birdies: "Birdies double points",
                            eagles: "Eagles triple, birdies double"
                        })[b],
                        section: "Birdies",
                        state: {
                            roundBirdies: b
                        }
                    })) : [],
                ...pair("Money", "roundMoney", "No money", "Money on"),
                ...offers.doubles ? pair("Double bet", "roundDoubled", "Off", "On (hole 5 doubled)") : [],
                ...offers.carryovers ? pair("Carry-overs", "roundCarry", "Off (tied skins are dead)", "On", true) : [],
                ...offers.autoPress ? pair("Auto-press", "roundPress", "Off", "On") : [],
                ...pair("Side games", "roundSide", "None", "Greenies, longest drive, closest to the pin"),
                ...[
                    "host",
                    "player"
                ].map((v)=>({
                        id: `round-${game.id}-viewer-${v}`,
                        label: v === "host" ? "Scorekeeper (host)" : "Player watching",
                        section: "You are",
                        state: {
                            roundViewer: v
                        }
                    }))
            ]
        });
    }
    // Mock people: each main tab for 5 pretend people (lib/dev/mockPeople.ts) sits in that feature's Main (Profile in Profile).
    for (const [slug, group] of [
        [
            "play",
            "Play"
        ],
        [
            "golf-trips",
            "Golf Trips"
        ],
        [
            "tourneys",
            "Tourneys"
        ],
        [
            "leagues",
            "Leagues"
        ],
        [
            "profile",
            "Profile"
        ]
    ]){
        const page = pages.find((item)=>item.path === `/dev/people/${slug}`);
        if (!page) continue;
        Object.assign(page, {
            label: group === "Profile" ? "Profile · mock people" : "Mock people",
            group,
            stage: group === "Profile" ? undefined : "Main",
            conditions: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$mockPeople$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["mockPeople"])().map((person)=>({
                    id: `mock-person-${person.id}`,
                    label: `Signed in as ${person.label}`,
                    state: {
                        mockPerson: person.id
                    }
                }))
        });
        pages.push(...pages.splice(pages.indexOf(page), 1));
    }
    // Golf Trips → Import past trip on sample data: real checks, nothing saved (lib/dev/samplePastTrips.ts).
    const importTrip = pages.find((page)=>page.path === "/dev/import-trip");
    if (importTrip) Object.assign(importTrip, {
        label: "Import past trip (sample)",
        group: "Golf Trip Active",
        conditions: []
    });
    // Golf Trip Active → Home: the after-visit rating prompt ("How was yesterday?", phase 4 of the Venue places plan).
    // Home's Conditionals are grouped under headings: the whole trip first, then each Home section top to bottom.
    const tripHome = pages.find((page)=>page.id === "/dev/tournament");
    if (tripHome) {
        const isDraft = (id)=>id === "dual-draft-momentum" || id === "home-draft-configured" || id.startsWith("home-match-draft-");
        const existing = tripHome.conditions ?? [];
        const section = (name, conditions)=>conditions.map((condition)=>({
                    ...condition,
                    section: name
                }));
        // Home keeps the whole-trip conditionals; each thing on Home gets its own page under it, with its own conditionals.
        tripHome.conditions = section("Whole trip", existing.filter((condition)=>!isDraft(condition.id)));
        const sub = (slug, label, conditions)=>pages.splice(pages.indexOf(tripHome) + 1 + pages.filter((page)=>page.parentId === tripHome.id).length, 0, {
                ...tripHome,
                id: "home-" + slug,
                label,
                parentId: tripHome.id,
                section: undefined,
                navigation: {
                    tab: "Home"
                },
                conditions
            });
        sub("overview", "Overview", [
            ...section("Overview", [
                {
                    id: "home-overview-source",
                    label: "From trip data",
                    state: {
                        homeOverview: "source"
                    }
                },
                {
                    id: "home-overview-normal",
                    label: "Normal (destination, dates, weather)",
                    state: {
                        homeOverview: "normal"
                    }
                },
                {
                    id: "home-overview-weather-loading",
                    label: "Weather loading",
                    state: {
                        homeOverview: "weather-loading"
                    }
                },
                {
                    id: "home-overview-no-destination",
                    label: "No destination (no weather)",
                    state: {
                        homeOverview: "no-destination"
                    }
                },
                {
                    id: "home-overview-no-dates",
                    label: "No dates yet",
                    state: {
                        homeOverview: "no-dates"
                    }
                }
            ])
        ]);
        sub("big-board", "Big Board", [
            ...section("Big Board · top", [
                {
                    id: "home-momentum-source",
                    label: "From trip data",
                    state: {
                        homeMomentum: "source"
                    }
                },
                {
                    id: "home-momentum-team-scores",
                    label: "Team scores + highlights",
                    state: {
                        homeMomentum: "team-scores"
                    }
                },
                {
                    id: "home-momentum-split",
                    label: "Team + Top 5 split (Team & Individual)",
                    state: {
                        homeMomentum: "split"
                    }
                },
                {
                    id: "home-momentum-leader",
                    label: "Individual leader + highlights",
                    state: {
                        homeMomentum: "leader"
                    }
                },
                {
                    id: "home-momentum-highlights",
                    label: "Highlights rotating",
                    state: {
                        homeMomentum: "highlights"
                    }
                },
                {
                    id: "home-momentum-arrival",
                    label: "Countdown to arrival",
                    state: {
                        homeMomentum: "arrival"
                    }
                },
                {
                    id: "home-momentum-next-round",
                    label: "Next round",
                    state: {
                        homeMomentum: "next-round"
                    }
                },
                {
                    id: "home-momentum-empty",
                    label: "Nothing yet",
                    state: {
                        homeMomentum: "empty"
                    }
                }
            ]),
            ...section("Big Board · upcoming", [
                {
                    id: "home-upcoming-source",
                    label: "From trip data",
                    state: {
                        homeUpcoming: "source"
                    }
                },
                {
                    id: "home-upcoming-live",
                    label: "Live round, then 4 more plans",
                    state: {
                        homeUpcoming: "live"
                    }
                },
                {
                    id: "home-upcoming-next",
                    label: "Next, then 3 more plans",
                    state: {
                        homeUpcoming: "next"
                    }
                },
                {
                    id: "home-upcoming-none",
                    label: "Nothing else coming up",
                    state: {
                        homeUpcoming: "none"
                    }
                },
                {
                    id: "home-upcoming-flights",
                    label: "No itinerary (Flights slide)",
                    state: {
                        homeUpcoming: "flights"
                    }
                }
            ])
        ]);
        sub("team-draft", "Team Draft", teamDraftConditions());
        // Team Draft → one room page per team type; its "start here" sample opens the room.
        const teamDraftPage = pages.find((page)=>page.id === "home-team-draft");
        pages.splice(pages.indexOf(teamDraftPage) + 1, 0, ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$draftSim$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["TEAM_DRAFT_TYPES"].map((type)=>({
                ...teamDraftPage,
                id: "home-team-draft-" + type.toLowerCase().replace(/\s+/g, "-"),
                label: type + " room",
                parentId: teamDraftPage.id,
                conditions: teamDraftConditions(type)
            })));
        // Team Draft → Mock draft (test run): run a whole saved draft against a pretend server, with the test panel beside the
        // phone (who's in control, what to do next, checks, log). Each conditional = one setup; picking one starts it fresh.
        pages.splice(pages.indexOf(teamDraftPage) + 1 + __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$draftSim$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["TEAM_DRAFT_TYPES"].length, 0, {
            ...teamDraftPage,
            id: "home-team-draft-mock",
            label: "Mock draft (test run)",
            parentId: teamDraftPage.id,
            conditions: [
                {
                    id: "mock-draft-off",
                    label: "Off (trip data)",
                    section: "Setup",
                    state: {
                        mockDraft: "off"
                    }
                },
                ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$mockDraft$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["MOCK_DRAFT_PRESETS"].map((preset)=>({
                        id: "mock-draft-" + preset.id,
                        label: preset.label,
                        section: "Setup",
                        state: {
                            mockDraft: preset.id,
                            draftSim: "off",
                            mockDraftViewer: "organizer"
                        }
                    }))
            ]
        });
        sub("match-selection", "Match Selection", matchSelectionConditions());
        // Match Selection → Mock match selection (test run): a whole saved selection against a pretend server, with the test
        // panel beside the phone (who's in control, what to do next, checks, log, Jump the clock).
        const matchPage = pages.find((page)=>page.id === "home-match-selection");
        pages.splice(pages.indexOf(matchPage) + 1, 0, {
            ...matchPage,
            id: "home-match-selection-mock",
            label: "Mock match selection (test run)",
            parentId: matchPage.id,
            conditions: [
                {
                    id: "mock-match-off",
                    label: "Off (trip data)",
                    section: "Setup",
                    state: {
                        mockMatch: "off"
                    }
                },
                ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$mockMatchSelection$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["MOCK_MATCH_PRESETS"].map((preset)=>({
                        id: "mock-match-" + preset.id,
                        label: preset.label,
                        section: "Setup",
                        state: {
                            mockMatch: preset.id,
                            mockDraft: "off",
                            draftSim: "off",
                            mockMatchViewer: "organizer"
                        }
                    }))
            ]
        });
        sub("invite", "Invite players", [
            ...section("Invite players", [
                {
                    id: "home-invite-source",
                    label: "From trip data",
                    state: {
                        homeInvite: "source"
                    }
                },
                {
                    id: "home-invite-ready",
                    label: "Link ready",
                    state: {
                        homeInvite: "ready"
                    }
                },
                {
                    id: "home-invite-loading",
                    label: "Getting the link",
                    state: {
                        homeInvite: "loading"
                    }
                },
                {
                    id: "home-invite-copied",
                    label: "Link copied",
                    state: {
                        homeInvite: "copied"
                    }
                },
                {
                    id: "home-invite-off",
                    label: "Invite links switched off",
                    state: {
                        homeInvite: "off"
                    }
                }
            ])
        ]);
        sub("players", "Players", [
            ...section("Players", [
                {
                    id: "home-players-source",
                    label: "From trip data",
                    state: {
                        homePlayers: "source"
                    }
                },
                {
                    id: "home-players-none",
                    label: "No players yet",
                    state: {
                        homePlayers: "none"
                    }
                },
                {
                    id: "home-players-list",
                    label: "Players list",
                    state: {
                        homePlayers: "list"
                    }
                },
                {
                    id: "home-players-photos",
                    label: "Some players with profile photos",
                    state: {
                        homePlayers: "photos"
                    }
                }
            ]),
            // After the team draft: the Team Draft section goes away and Players becomes Teams (gold team names). Each one is a
            // finished sample draft (lib/dev/draftSim.ts); "Before the draft" and "one left over" should still say Players.
            ...section("After the team draft", [
                {
                    id: "home-teams-before",
                    label: "Before the draft (Players + Team Draft)",
                    state: {
                        homePlayers: "source",
                        draftSim: "team",
                        teamDraftType: "2 Teams",
                        teamDraftPlayers: 8,
                        teamDraftPicked: "none",
                        draftWhen: "countdown",
                        draftRoom: "closed"
                    }
                },
                ...[
                    [
                        "2 Teams",
                        8,
                        "2 teams of 4"
                    ],
                    [
                        "Pairs",
                        8,
                        "4 pairs"
                    ],
                    [
                        "3-Ball",
                        12,
                        "4 teams of 3"
                    ],
                    [
                        "4-Ball",
                        16,
                        "4 teams of 4"
                    ]
                ].map(([type, count, shape])=>({
                        id: "home-teams-" + type.toLowerCase().replace(/\s+/g, "-"),
                        label: `After the draft · ${type} (${shape})`,
                        state: {
                            homePlayers: "source",
                            draftSim: "team",
                            teamDraftType: type,
                            teamDraftPlayers: count,
                            teamDraftPicked: "all",
                            draftWhen: "reached",
                            draftRoom: "closed"
                        }
                    })),
                {
                    id: "home-teams-leftover",
                    label: "Wrong number · Pairs with 7 (can't draft, stays Players)",
                    state: {
                        homePlayers: "source",
                        draftSim: "team",
                        teamDraftType: "Pairs",
                        teamDraftPlayers: 7,
                        teamDraftPicked: "all",
                        draftWhen: "reached",
                        draftRoom: "closed"
                    }
                },
                {
                    id: "home-teams-off",
                    label: "Back to trip data",
                    state: {
                        homePlayers: "source",
                        draftSim: "off"
                    }
                }
            ])
        ]);
        sub("competition", "Competition", [
            ...section("Competition", [
                {
                    id: "home-competition-source",
                    label: "From trip data",
                    state: {
                        homeCompetition: "source",
                        dualDraftMomentum: false,
                        matchDraftPreview: "off"
                    }
                },
                {
                    id: "home-competition-none",
                    label: "No competition",
                    state: {
                        homeCompetition: "none",
                        dualDraftMomentum: false,
                        matchDraftPreview: "off"
                    }
                },
                {
                    id: "home-competition-empty",
                    label: "Sample summary",
                    state: {
                        homeCompetition: "empty",
                        dualDraftMomentum: false,
                        matchDraftPreview: "off"
                    }
                }
            ])
        ]);
        sub("rating", "Rating prompt", [
            ...section("Rating prompt", [
                {
                    id: "rating-off",
                    label: "Rating prompt · hidden",
                    state: {
                        ratingStage: "off"
                    }
                },
                {
                    id: "rating-prompt",
                    label: "Rating prompt · How was yesterday?",
                    state: {
                        ratingStage: "prompt"
                    }
                },
                {
                    id: "rating-one",
                    label: "Rating prompt · one place rated",
                    state: {
                        ratingStage: "one"
                    }
                },
                {
                    id: "rating-done",
                    label: "Rating prompt · thank you",
                    state: {
                        ratingStage: "done"
                    }
                }
            ])
        ]);
    }
    // Golf Trip Active → Venue: the place-recommendation states (project_specs.md "Venue tab → Places recommendations").
    const venue = pages.find((page)=>page.id === "trip-Venue");
    if (venue) venue.conditions = [
        ...venue.conditions ?? [],
        {
            id: "venue-list",
            label: "Places list",
            state: {
                venueStage: "list"
            }
        },
        {
            id: "venue-loading",
            label: "Loading places",
            state: {
                venueStage: "loading"
            }
        },
        {
            id: "venue-category",
            label: "Category picked (Bars & Breweries)",
            state: {
                venueStage: "category"
            }
        },
        {
            id: "venue-saved",
            label: "Place saved + added to itinerary",
            state: {
                venueStage: "saved"
            }
        },
        {
            id: "venue-empty",
            label: "No places found",
            state: {
                venueStage: "empty"
            }
        },
        {
            id: "venue-no-destination",
            label: "No destination set",
            state: {
                venueStage: "no-destination"
            }
        }
    ];
    // Profile group. First (the default): the real profile screens on a sample profile, no sign-in needed.
    const profile = pages.find((page)=>page.path === "/dev/profile");
    if (profile) Object.assign(profile, {
        label: "Profile (sample)",
        group: "Profile",
        conditions: [
            {
                id: "profile-preview-sample",
                label: "My profile · sample stats (25 rounds)",
                state: {
                    profilePreview: "sample",
                    sampleStats: true,
                    profileSearch: undefined
                }
            },
            {
                id: "profile-preview-few",
                label: "My profile · not enough rounds for a handicap (2 rounds)",
                state: {
                    profilePreview: "few",
                    sampleStats: false,
                    profileSearch: undefined
                }
            },
            {
                id: "profile-preview-none",
                label: "My profile · no rounds yet",
                state: {
                    profilePreview: "none",
                    sampleStats: false,
                    profileSearch: undefined
                }
            },
            {
                id: "profile-preview-public",
                label: "Someone else's Public profile (Instagram layout)",
                state: {
                    profilePreview: "public",
                    sampleStats: false,
                    profileSearch: undefined
                }
            },
            {
                id: "profile-preview-private",
                label: "Someone else's Private profile (no Friends count, tabs greyed out)",
                state: {
                    profilePreview: "private",
                    sampleStats: false,
                    profileSearch: undefined
                }
            }
        ]
    });
    // Every Profile screen listed straight under the Profile group (owner request 2026-11-19), not hidden as sub-pages.
    for (const [path, label] of [
        [
            "/dev/profile/settings",
            "Settings (sample)"
        ],
        [
            "/dev/profile/edit",
            "Edit profile (sample)"
        ]
    ]){
        const page = pages.find((item)=>item.path === path);
        if (page) Object.assign(page, {
            label,
            group: "Profile",
            conditions: path === "/dev/profile/settings" ? [
                {
                    id: "settings-default",
                    label: "Default (sample choices)",
                    state: {
                        settingsPreview: "default"
                    }
                },
                {
                    id: "settings-all-off",
                    label: "Notifications all off",
                    state: {
                        settingsPreview: "allOff"
                    }
                },
                {
                    id: "settings-offer",
                    label: "Organizer · an offer waiting",
                    state: {
                        settingsPreview: "offer"
                    }
                },
                {
                    id: "settings-admin",
                    label: "Organizer · content admin",
                    state: {
                        settingsPreview: "admin"
                    }
                }
            ] : []
        });
    }
    // Search page (2026-11-19, Instagram-style) on sample golfers.
    const searchPage = pages.find((item)=>item.path === "/dev/profile/search");
    if (searchPage) Object.assign(searchPage, {
        label: "Search (sample)",
        group: "Profile",
        conditions: [
            {
                id: "profile-search-empty",
                label: "Before typing · friend requests, Recent, Suggested for you",
                state: {
                    profileSearch: "empty"
                }
            },
            {
                id: "profile-search-results",
                label: "2 letters typed (\"ke\") · results, Public + Private",
                state: {
                    profileSearch: "results"
                }
            },
            {
                id: "profile-search-none",
                label: "No results",
                state: {
                    profileSearch: "none"
                }
            },
            {
                id: "profile-search-friends",
                label: "Friends tab · your friends (type to narrow)",
                state: {
                    profileSearch: "friends"
                }
            },
            {
                id: "profile-search-suggested",
                label: "Suggested tab · Suggested for you",
                state: {
                    profileSearch: "suggested"
                }
            }
        ]
    });
    // Someone else's profile, as you'd see it after searching (Instagram layout).
    for (const [path, label] of [
        [
            "/dev/profile/public",
            "Public profile (sample · Jake Parker)"
        ],
        [
            "/dev/profile/private",
            "Private profile (sample · Mike Chen)"
        ]
    ]){
        const page = pages.find((item)=>item.path === path);
        if (page) Object.assign(page, {
            label,
            group: "Profile",
            conditions: []
        });
    }
    // The real Profile (signed-in account): real data, or made-up rounds to preview the Stats tab and Compare.
    const realProfile = pages.find((page)=>page.path === "/profile");
    if (realProfile) Object.assign(realProfile, {
        label: "My profile (live account)",
        group: "Profile",
        conditions: [
            {
                id: "profile-real-data",
                label: "My real rounds",
                state: {
                    sampleStats: false
                }
            },
            {
                id: "profile-sample-data",
                label: "Sample stats data (25 made-up rounds + a sample golfer to compare)",
                state: {
                    sampleStats: true
                }
            }
        ]
    });
    // Profile group order: my profile, Edit profile, Settings, Search, Public, Private, then the live account.
    const profileOrder = [
        "/dev/profile",
        "/dev/profile/edit",
        "/dev/profile/settings",
        "/dev/profile/search",
        "/dev/profile/public",
        "/dev/profile/private"
    ].map((path)=>pages.find((page)=>page.path === path)).filter((page)=>Boolean(page));
    const profileList = [
        ...profileOrder,
        ...realProfile ? [
            realProfile
        ] : []
    ];
    const profileAt = profileList.length ? Math.min(...profileList.map((page)=>pages.indexOf(page))) : -1;
    if (profileAt >= 0) {
        for (const page of profileList)pages.splice(pages.indexOf(page), 1);
        pages.splice(profileAt, 0, ...profileList);
    }
    const onboardingOrder = [
        "/golf-trips/new/learn",
        "/golf-trips/new/tour",
        "/golf-trips/new",
        ...Object.keys(stepLabels).map((step)=>"/golf-trips/new/" + step),
        "/dev/trip-builder/join"
    ];
    // The 4 feature groups (owner request 2026-11-21): Golf Trips, Tourneys, Leagues, Play, each split into Main (the
    // bottom-menu page), Active (inside the feature, its samples and tests) and Onboarding (getting into one).
    const MOVED = {
        "Golf Trip Active": [
            "Golf Trips",
            "Active"
        ],
        "Golf Trip Onboarding": [
            "Golf Trips",
            "Onboarding"
        ],
        "Tournament Active": [
            "Tourneys",
            "Active"
        ]
    };
    const BY_PATH = {
        "/golf-trips": [
            "Golf Trips",
            "Main"
        ],
        "/tournaments/join": [
            "Tourneys",
            "Main"
        ],
        "/leagues": [
            "Leagues",
            "Main"
        ],
        "/": [
            "Play",
            "Main"
        ],
        "/dev/leagues": [
            "Leagues",
            "Active"
        ],
        "/dev/round": [
            "Play",
            "Active"
        ],
        "/dev/round?view=cancel": [
            "Play",
            "Active"
        ],
        "/dev/round?view=player": [
            "Play",
            "Active"
        ],
        "/dev/round-complete": [
            "Play",
            "Active"
        ],
        "/dev/simulators/scoring": [
            "Simulators",
            undefined
        ]
    };
    for (const page of pages){
        const moved = BY_PATH[page.path] ?? MOVED[page.group ?? ""];
        if (moved) [page.group, page.stage] = moved;
        if (page.path === "/dev/leagues") page.label = "League (sample)";
        if (page.path === "/dev/round") page.label = "Round (sample)";
        if (page.path === "/dev/round-complete") page.label = "Round complete (sample)";
        // Simulators > Scoring: the control page for the pretend phones (npm run sim); a plain desktop page.
        if (page.path === "/dev/simulators/scoring") Object.assign(page, {
            label: "Scoring",
            standalone: true,
            viewport: "desktop",
            fixtures: false,
            conditions: []
        });
    }
    const features = [
        ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$simulator$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["SIMULATOR_FEATURES"]
    ];
    const reviewGroups = [
        "Simulators",
        "Website"
    ];
    const groupOrder = [
        ...features,
        ...reviewGroups,
        ...Array.from(new Set(pages.map((page)=>page.group ?? "Other"))).filter((group)=>!features.includes(group) && !reviewGroups.includes(group))
    ];
    const stageRank = (page)=>__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$simulator$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["SIMULATOR_STAGES"].indexOf(page.stage ?? "Main");
    // Onboarding: the invite last. Golf Trips follows the trip builder's order (pages not in it, coach marks + ready, first).
    const onboardingRank = (page)=>page.id.startsWith("invite-") ? 999 : page.group === "Golf Trips" ? onboardingOrder.indexOf(page.path) : 0;
    return pages.sort((a, b)=>a.group !== b.group ? groupOrder.indexOf(a.group ?? "Other") - groupOrder.indexOf(b.group ?? "Other") : stageRank(a) !== stageRank(b) ? stageRank(a) - stageRank(b) : a.stage === "Onboarding" ? onboardingRank(a) - onboardingRank(b) : 0);
}
/**
 * Home → Team Draft: every way the team draft can be set up (lib/dev/draftSim.ts). Each one turns the sample on. With a
 * team type (the room pages), every conditional keeps that type and the sample opens the room.
 */ function teamDraftConditions(type) {
    const team = (id, label, section, state)=>({
            id: "team-draft-" + id,
            label,
            section,
            state: {
                draftSim: "team",
                ...type ? {
                    teamDraftType: type
                } : {},
                ...state
            }
        });
    return [
        {
            id: "team-draft-source",
            label: "From trip data",
            section: "Show",
            state: {
                draftSim: "off"
            }
        },
        type ? team("sample", `Sample ${type} draft, room open (start here)`, "Show", {
            ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$draftSim$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DRAFT_SIM_DEFAULTS"],
            teamDraftType: type,
            teamDraftPlayers: type === "3-Ball" ? 12 : 8,
            draftRoom: "open"
        }) : team("sample", "Sample team draft (start here)", "Show", {
            ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$draftSim$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DRAFT_SIM_DEFAULTS"]
        }),
        ...type ? [] : __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$draftSim$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["TEAM_DRAFT_TYPES"].map((item)=>team("type-" + item.toLowerCase().replace(/\s+/g, "-"), item, "Team type", {
                teamDraftType: item
            })),
        team("captains", "Captain's Picks", "Draft type", {
            teamDraftMethod: "Captain's Picks"
        }),
        team("duck-race", "Duck Race", "Draft type", {
            teamDraftMethod: "Duck Race"
        }),
        team("snake", "Snake (A, B, B, A…)", "Draft order", {
            teamDraftOrder: "Snake"
        }),
        team("straight", "Straight (A, B, A, B…)", "Draft order", {
            teamDraftOrder: "Straight"
        }),
        ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$draftSim$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["TEAM_DRAFT_PAGE_COUNTS"][type ?? "2 Teams"].map((count)=>{
            const size = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["teamDraftSize"])(type), over = size ? count % size : 0;
            // Everyone on a team, equal teams (owner rule): counts that don't fit are there to check the room refuses.
            return team("players-" + count, `${count} players` + (over || !size && count % 2 ? " (wrong number — can't draft)" : size ? ` (${count / size} teams)` : ""), "Players", {
                teamDraftPlayers: count
            });
        }),
        team("when-unset", "No date set yet", "When", {
            draftWhen: "unset"
        }),
        team("when-countdown", "Countdown running (about a day away)", "When", {
            draftWhen: "countdown"
        }),
        team("when-reached", "Draft time reached", "When", {
            draftWhen: "reached"
        }),
        team("viewer-organizer", "Viewing as the organizer (Start Draft Now)", "Viewing as", {
            draftViewer: "organizer"
        }),
        team("viewer-player", "Viewing as a player (Waiting To Start at zero)", "Viewing as", {
            draftViewer: "player"
        }),
        team("picked-none", "No one picked yet", "Teams", {
            teamDraftPicked: "none"
        }),
        team("picked-half", "Half the players picked", "Teams", {
            teamDraftPicked: "half"
        }),
        team("partial-room", "Some players chosen (open room)", "Teams", {
            ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$draftSim$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DRAFT_SIM_DEFAULTS"],
            ...type ? {
                teamDraftType: type,
                teamDraftPlayers: type === "3-Ball" ? 12 : 8
            } : {},
            teamDraftPicked: "half",
            draftWhen: "reached",
            draftRoom: "open",
            mockDraft: "off",
            mockMatch: "off"
        }),
        team("picked-all", "Everyone picked", "Teams", {
            teamDraftPicked: "all"
        }),
        team("room-closed", "Draft Room closed", "Draft Room", {
            draftRoom: "closed"
        }),
        team("room-open", "Draft Room open", "Draft Room", {
            draftRoom: "open"
        })
    ];
}
/** Home → Match Selection: every way a round's match selection can be set up (lib/dev/draftSim.ts). */ function matchSelectionConditions() {
    const match = (id, label, section, state)=>({
            id: "match-sel-" + id,
            label,
            section,
            state: {
                draftSim: "match",
                ...state
            }
        });
    return [
        {
            id: "match-sel-source",
            label: "From trip data",
            section: "Show",
            state: {
                draftSim: "off"
            }
        },
        match("sample", "Sample match selection (start here)", "Show", {
            ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$draftSim$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DRAFT_SIM_DEFAULTS"]
        }),
        {
            id: "match-sel-partial-singles",
            label: "Some matches selected · Singles (open room)",
            section: "Progress",
            state: {
                draftSim: "off",
                mockDraft: "off",
                mockMatch: "response-singles-partial",
                mockMatchViewer: "organizer"
            }
        },
        {
            id: "match-sel-partial-pairs",
            label: "Some matches selected · Pairs (open room)",
            section: "Progress",
            state: {
                draftSim: "off",
                mockDraft: "off",
                mockMatch: "response-pairs-partial",
                mockMatchViewer: "organizer"
            }
        },
        ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$draftSim$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["MATCH_SEL_TYPES"].map((type)=>match("type-" + type.toLowerCase(), type, "Type", {
                matchSelType: type
            })),
        match("singles", "Singles (1 v 1)", "Format", {
            matchSelFormat: "singles"
        }),
        match("pairs", "Pairs (2 v 2)", "Format", {
            matchSelFormat: "pairs"
        }),
        ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$draftSim$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["MATCH_SEL_PER_TEAM"].map((size)=>match("size-" + size, size === "5v4" ? "Uneven teams (5 v 4)" : size + " players per team", "Players per team", {
                matchSelPerTeam: size
            })),
        match("when-unset", "No date set yet", "When", {
            draftWhen: "unset"
        }),
        match("when-countdown", "Countdown running (about a day away)", "When", {
            draftWhen: "countdown"
        }),
        match("when-reached", "Start time reached", "When", {
            draftWhen: "reached"
        }),
        match("viewer-organizer", "Viewing as the organizer (Start Draft Now)", "Viewing as", {
            draftViewer: "organizer"
        }),
        match("viewer-player", "Viewing as a player (Waiting To Start at zero)", "Viewing as", {
            draftViewer: "player"
        }),
        match("open-round", "Round not played yet", "Round", {
            matchSelLocked: false
        }),
        match("locked", "Round already played (locked)", "Round", {
            matchSelLocked: true
        }),
        match("room-closed", "Match Room closed", "Match Room", {
            draftRoom: "closed"
        }),
        match("room-open", "Match Room open", "Match Room", {
            draftRoom: "open"
        })
    ];
}
/** "Signed in as <mock account>" conditions for the player-rounds preview. */ function signedInAs() {
    return __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$devAccounts$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DEV_ACCOUNTS"].map((account)=>({
            id: `view-as-${account.id}`,
            label: `Signed in as ${account.name}`,
            state: {
                viewAs: account.id
            }
        }));
}
/** Notifications group: "Type" (mixed samples or one catalog type) and "Wording" (V1–V3) choices. */ function notificationTypeConditions() {
    return [
        ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["NOTIFICATION_TYPE_CHOICES"].map((kind)=>({
                id: "notify-type-" + kind,
                section: "Type",
                label: kind === "mixed" ? "Mixed samples (default)" : (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$notifications$2f$catalog$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["catalogEntry"])(kind).name,
                state: {
                    notificationType: kind
                }
            })),
        ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["NOTIFICATION_WORDINGS"].map((version)=>({
                id: "notify-wording-" + version,
                section: "Wording",
                label: `V${version}`,
                state: {
                    notificationWording: version
                }
            }))
    ];
}
}),
"[project]/lib/dev/tripScenario.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SCENARIO_START",
    ()=>SCENARIO_START,
    "isTripScenario",
    ()=>isTripScenario,
    "normalizeTripScenario",
    ()=>normalizeTripScenario,
    "scenarioClock",
    ()=>scenarioClock,
    "scenarioDay",
    ()=>scenarioDay,
    "tripScenarioSetup",
    ()=>tripScenarioSetup
]);
const SCENARIO_START = "2027-04-22";
const scenarioDay = (day, offset)=>new Date(Date.parse(day + "T12:00:00Z") + offset * 86400000).toISOString().slice(0, 10);
function isTripScenario(config) {
    return (config.source === "mock" || config.source === "busy") && config.state.tripLength !== undefined;
}
function normalizeTripScenario(state) {
    if (state.tripLength === undefined) return state;
    const length = Math.max(1, Math.min(14, state.tripLength));
    const moment = state.tripMoment ?? "during";
    const setup = state.competition === "no" ? "none" : state.competitionSetup === "none" ? "none" : state.competitionSetup ?? "both";
    const team = setup === "both" || setup === "team";
    const before = moment === "30-days" || moment === "day-before";
    const status = before ? "scheduled" : moment === "complete" ? "complete" : [
        "live",
        "roundEnd",
        "between",
        "scheduled"
    ].includes(state.roundStatus) ? state.roundStatus : "live";
    return {
        ...state,
        tripLength: length,
        tripDay: Math.max(1, Math.min(length, state.tripDay ?? 1)),
        tripMoment: moment,
        tripRoundsPerDay: state.tripRoundsPerDay ?? 1,
        tripRoundSlot: Math.min(state.tripRoundSlot ?? 1, state.tripRoundsPerDay ?? 1),
        competition: setup === "none" ? "no" : "yes",
        competitionSetup: setup,
        playerCount: Math.max(team ? 2 : 1, state.playerCount ?? 8),
        roundStatus: status,
        draftProgress: !team || !before ? "ready" : state.draftProgress ?? "ready",
        dualDraftMomentum: false,
        matchDraftPreview: "off"
    };
}
function scenarioClock(state) {
    const s = normalizeTripScenario(state), moment = s.tripMoment;
    if (moment === "30-days") return scenarioDay(SCENARIO_START, -30) + "T12:00:00";
    if (moment === "day-before") return scenarioDay(SCENARIO_START, -1) + "T12:00:00";
    if (moment === "complete") return scenarioDay(SCENARIO_START, s.tripLength ?? 4) + "T12:00:00";
    const afternoon = s.tripRoundSlot === 2;
    const time = s.roundStatus === "scheduled" ? afternoon ? "13:00" : "08:00" : s.roundStatus === "live" ? afternoon ? "15:30" : "10:30" : afternoon ? "18:30" : "13:30";
    return scenarioDay(SCENARIO_START, (s.tripDay ?? 1) - 1) + "T" + time + ":00";
}
function tripScenarioSetup(config) {
    if (!isTripScenario(config)) return {};
    const s = normalizeTripScenario(config.state), count = s.playerCount ?? 8, team = s.competitionSetup === "both" || s.competitionSetup === "team";
    const types = {
        individual: s.competitionSetup === "both" || s.competitionSetup === "individual" ? "Stroke Play" : null,
        team: team ? "2 Teams" : null
    };
    const ready = team && s.draftProgress !== "team-draft";
    const split = [
        Array.from({
            length: Math.ceil(count / 2)
        }, (_, i)=>i),
        Array.from({
            length: Math.floor(count / 2)
        }, (_, i)=>Math.ceil(count / 2) + i)
    ];
    const before = s.tripMoment === "30-days" || s.tripMoment === "day-before";
    const date = before ? scenarioClock(s).slice(0, 10) : scenarioDay(SCENARIO_START, -1);
    const teamTime = s.draftProgress === "team-draft" ? "13:00" : "09:00", matchTime = s.draftProgress === "team-draft" ? "13:20" : s.draftProgress === "match-draft" ? "13:00" : "09:20";
    return {
        scenarioInitialized: true,
        dayCount: s.tripLength,
        golfOnArrival: true,
        golfOnDeparture: true,
        localCompetitionType: types,
        teamNames: team ? [
            "Maroon",
            "White"
        ] : [],
        teamSelection: team ? "Draft" : null,
        draftDate: date,
        draftTime: teamTime,
        draftType: "Snake",
        draftMethod: "Captain's Picks",
        submittedTeams: ready ? split : null,
        teamPicks: ready ? Object.fromEntries(split.flatMap((indices, t)=>indices.map((index)=>[
                    index,
                    t
                ]))) : {},
        roundsPerDay: Object.fromEntries(Array.from({
            length: s.tripLength ?? 4
        }, (_, i)=>[
                i,
                s.tripRoundsPerDay ?? 1
            ])),
        allRoundsMatch: {
            method: team ? "Match Draft" : "Randomized",
            draftType: "Ranks",
            date,
            time: matchTime
        },
        matchPerRound: false,
        completedMatchDrafts: s.draftProgress === "ready" ? Array.from({
            length: (s.tripLength ?? 4) * (s.tripRoundsPerDay ?? 1)
        }, (_, index)=>Math.floor(index / (s.tripRoundsPerDay ?? 1)) + "-" + index % (s.tripRoundsPerDay ?? 1)) : []
    };
}
}),
"[project]/lib/handicap/whs.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

// lib/handicap/whs.ts
/**
 * USGA World Handicap System math: differential per round, and Handicap
 * Index as the (adjusted) average of the best differentials from a player's
 * most recent rounds, using the real WHS Rule 5.2a "rounds used" table.
 * Deliberately excludes the Playing Conditions Calculation (PCC) and the
 * official soft-cap/hard-cap rules that limit how fast a real GHIN index
 * can rise — see the design spec's "Out of scope". Everything else here
 * matches the real table: no index is produced with fewer than 3 rounds,
 * and no adjustment is ever positive.
 */ __turbopack_context__.s([
    "calculateDifferential",
    ()=>calculateDifferential,
    "calculateHandicapIndex",
    ()=>calculateHandicapIndex,
    "calculateLowIndex",
    ()=>calculateLowIndex,
    "contributingDifferentialIndexes",
    ()=>contributingDifferentialIndexes
]);
// Index 0 = 3 rounds used, index 17 = 20 rounds used. Real WHS Rule 5.2a
// table — fewer than 3 rounds produces no index at all (see
// calculateHandicapIndex's early return).
const ROUNDS_USED_TABLE = [
    {
        use: 1,
        adjustment: -2.0
    },
    {
        use: 1,
        adjustment: -1.0
    },
    {
        use: 1,
        adjustment: 0
    },
    {
        use: 2,
        adjustment: -1.0
    },
    {
        use: 2,
        adjustment: 0
    },
    {
        use: 2,
        adjustment: 0
    },
    {
        use: 3,
        adjustment: 0
    },
    {
        use: 3,
        adjustment: 0
    },
    {
        use: 3,
        adjustment: 0
    },
    {
        use: 4,
        adjustment: 0
    },
    {
        use: 4,
        adjustment: 0
    },
    {
        use: 4,
        adjustment: 0
    },
    {
        use: 5,
        adjustment: 0
    },
    {
        use: 5,
        adjustment: 0
    },
    {
        use: 6,
        adjustment: 0
    },
    {
        use: 6,
        adjustment: 0
    },
    {
        use: 7,
        adjustment: 0
    },
    {
        use: 8,
        adjustment: 0
    }
];
const MIN_ROUNDS_FOR_INDEX = 3;
function round1(value) {
    return Math.round(value * 10) / 10;
}
function calculateDifferential(totalScore, rating, slope) {
    return round1((totalScore - rating) * 113 / slope);
}
function contributingDifferentialIndexes(differentials) {
    if (differentials.length < MIN_ROUNDS_FOR_INDEX) return [];
    const considered = differentials.slice(0, 20);
    return considered.map((value, index)=>({
            value,
            index
        })).sort((a, b)=>a.value - b.value).slice(0, ROUNDS_USED_TABLE[considered.length - MIN_ROUNDS_FOR_INDEX].use).map((entry)=>entry.index);
}
function calculateHandicapIndex(differentials) {
    if (differentials.length < MIN_ROUNDS_FOR_INDEX) return null;
    const considered = differentials.slice(0, 20);
    const row = ROUNDS_USED_TABLE[considered.length - MIN_ROUNDS_FOR_INDEX];
    const lowest = contributingDifferentialIndexes(considered).map((index)=>considered[index]);
    const average = lowest.reduce((sum, d)=>sum + d, 0) / lowest.length;
    return round1(average + row.adjustment);
}
function calculateLowIndex(differentialsChronological) {
    let low = null;
    for(let i = 0; i < differentialsChronological.length; i++){
        const windowStart = Math.max(0, i + 1 - 20);
        const asOfThisRound = differentialsChronological.slice(windowStart, i + 1);
        const index = calculateHandicapIndex(asOfThisRound);
        if (index !== null && (low === null || index < low)) low = index;
    }
    return low;
}
}),
"[project]/lib/highlights/engine/audience.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "AUDIENCE_LABELS",
    ()=>AUDIENCE_LABELS,
    "recipients",
    ()=>recipients
]);
function recipients(scope, context) {
    const members = new Set(context.members);
    const list = (()=>{
        switch(scope){
            case "trip-members":
            case "trip":
                return context.members;
            case "item-travelers":
            case "event-attendees":
                return context.item?.travelers ?? [];
            case "transport-group":
                return [
                    ...context.item?.travelers ?? [],
                    ...context.item?.driver ? [
                        context.item.driver
                    ] : []
                ];
            case "round-players":
                return context.round?.players ?? [];
            case "tee-group":
                return context.round?.teeGroup ?? [];
            case "selected":
                return context.selected?.length ? context.selected : context.members;
        }
    })();
    return [
        ...new Set(list)
    ].filter((id)=>members.has(id));
}
const AUDIENCE_LABELS = {
    "trip-members": "Everyone on the trip",
    trip: "Entire trip",
    "item-travelers": "Travelers on this item",
    "transport-group": "Passengers and driver",
    "round-players": "Players in this round",
    "tee-group": "This tee group",
    "event-attendees": "Event attendees",
    selected: "Selected travelers (or everyone)"
};
}),
"[project]/lib/highlights/engine/competition.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "competitionProfile",
    ()=>competitionProfile,
    "eligibleForTrip",
    ()=>eligibleForTrip,
    "setupFor",
    ()=>setupFor
]);
function competitionProfile(setup) {
    const individual = setup.individual !== null;
    const match = setup.team !== null && setup.roundMatchType !== "Stroke Play";
    const teamCompetition = setup.team === "2 Teams";
    const tripType = match && individual ? "match+individual" : match ? "match-only" : individual ? "individual-only" : "noncompetitive";
    return {
        individual,
        match,
        teamCompetition,
        tournament: individual || match || teamCompetition,
        tripType
    };
}
function setupFor(tripType, teamCompetition) {
    const team = teamCompetition ? "2 Teams" : "Pairs";
    if (tripType === "match+individual") return {
        individual: "Stroke Play",
        team,
        roundMatchType: "Match Play"
    };
    if (tripType === "match-only") return {
        individual: null,
        team,
        roundMatchType: "Match Play"
    };
    if (tripType === "individual-only") return {
        individual: "Stroke Play",
        team: null
    };
    return {
        individual: null,
        team: null
    };
}
function eligibleForTrip(eligibility, profile) {
    if (!eligibility.tripTypes.includes(profile.tripType)) {
        return {
            ok: false,
            reason: `Not for ${profile.tripType === "noncompetitive" ? "noncompetitive trips" : `${label(profile.tripType)} trips`} (rule: ${eligibility.tripTypes.map(label).join(", ")}).`
        };
    }
    if (eligibility.requiresTeamCompetition && !profile.teamCompetition) return {
        ok: false,
        reason: "Needs an overall team competition, and this trip has none."
    };
    if (eligibility.requiresTournament && !profile.tournament) return {
        ok: false,
        reason: "Needs a competition set up, and this trip has none."
    };
    return {
        ok: true,
        reason: `Trip is ${label(profile.tripType)}${profile.teamCompetition ? " with a team competition" : ""}.`
    };
}
const label = (type)=>({
        "match+individual": "Match + Individual",
        "match-only": "Match Only",
        "individual-only": "Individual Only",
        noncompetitive: "Noncompetitive"
    })[type];
}),
"[project]/lib/highlights/engine/delivery.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "DEFAULT_VOLUME_POLICY",
    ()=>DEFAULT_VOLUME_POLICY,
    "applyVolumeCap",
    ()=>applyVolumeCap,
    "isDuplicate",
    ()=>isDuplicate,
    "localToUtc",
    ()=>localToUtc,
    "reconcile",
    ()=>reconcile,
    "reminderKey",
    ()=>reminderKey,
    "reminderSendAt",
    ()=>reminderSendAt,
    "rescheduleReminders",
    ()=>rescheduleReminders,
    "zoneOffsetMinutes",
    ()=>zoneOffsetMinutes
]);
function zoneOffsetMinutes(utcMs, timeZone) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
        timeZone,
        hourCycle: "h23",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
    }).formatToParts(new Date(utcMs)).map((part)=>[
            part.type,
            part.value
        ]));
    const asUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute), Number(parts.second));
    return Math.round((asUtc - Math.floor(utcMs / 1000) * 1000) / 60000);
}
function localToUtc(local, timeZone) {
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
    if (!match) throw new Error(`Not a trip-local time: ${local}`);
    const wall = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4]), Number(match[5]));
    let utc = wall - zoneOffsetMinutes(wall, timeZone) * 60000;
    utc = wall - zoneOffsetMinutes(utc, timeZone) * 60000; // second pass settles DST boundaries
    return new Date(utc).toISOString();
}
function reminderSendAt(trigger, startsAtLocal, timeZone) {
    if (trigger.type === "event") return null;
    if (trigger.type === "before") return new Date(Date.parse(localToUtc(startsAtLocal, timeZone)) - trigger.minutes * 60000).toISOString();
    const day = new Date(`${startsAtLocal.slice(0, 10)}T00:00:00Z`);
    day.setUTCDate(day.getUTCDate() - 1);
    return localToUtc(`${day.toISOString().slice(0, 10)}T${trigger.localTime}`, timeZone);
}
const reminderKey = (ruleId, itemId, startsAtLocal)=>`${ruleId}:${itemId}:${startsAtLocal}`;
function rescheduleReminders(ruleIds, before, after) {
    const keys = (item)=>item && !item.cancelled ? ruleIds.map((rule)=>reminderKey(rule, item.id, item.startsAt)) : [];
    const old = keys(before), next = keys(after);
    return {
        cancel: old.filter((key)=>!next.includes(key)),
        schedule: next.filter((key)=>!old.includes(key))
    };
}
function reconcile(recorded, detected) {
    return {
        withdraw: recorded.filter((key)=>!detected.includes(key)),
        add: detected.filter((key)=>!recorded.includes(key)),
        keep: recorded.filter((key)=>detected.includes(key))
    };
}
const isDuplicate = (key, recipient, delivered)=>delivered.has(`${key}:${recipient}`);
const DEFAULT_VOLUME_POLICY = {
    maxPerWindow: 3,
    windowMinutes: 15,
    exceptional: "always-send"
};
function applyVolumeCap(alerts, policy = DEFAULT_VOLUME_POLICY) {
    const priority = {
        "big-plays": 0,
        balanced: 1,
        all: 2
    };
    const exempt = (a)=>policy.exceptional === "always-send" && a.level === "big-plays";
    const ordered = [
        ...alerts
    ].sort((a, b)=>priority[a.level] - priority[b.level] || a.at.localeCompare(b.at));
    const sent = [];
    const muted = [];
    for (const alert of ordered){
        if (exempt(alert) || policy.maxPerWindow <= 0) {
            sent.push(alert);
            continue;
        }
        const t = Date.parse(alert.at);
        const nearby = sent.filter((s)=>!exempt(s) && Math.abs(Date.parse(s.at) - t) < policy.windowMinutes * 60000).length;
        if (nearby < policy.maxPerWindow) sent.push(alert);
        else muted.push(alert.key);
    }
    return {
        send: sent.sort((a, b)=>a.at.localeCompare(b.at)).map((a)=>a.key),
        muted
    };
}
}),
"[project]/lib/highlights/engine/destinations.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "destinationFor",
    ()=>destinationFor
]);
const RULE_TARGETS = {
    "Individual performance": {
        query: "tab=Golf&section=Overview",
        anchor: "scoring",
        label: "Golf → round / scoring"
    },
    "Match play drama": {
        query: "tab=Golf&section=Competition",
        anchor: "matches",
        label: "Golf → Competition → match results"
    },
    "Team competition": {
        query: "tab=Golf&section=Competition",
        anchor: "teams",
        label: "Golf → Competition → team standings"
    },
    "Individual leaderboard": {
        query: "tab=Golf&section=Competition",
        anchor: "leaderboard",
        label: "Golf → Competition → leaderboard"
    },
    "Trip and tournament milestones": {
        query: "tab=Home",
        anchor: "momentum",
        label: "Home → trip activity"
    },
    "Fun and social highlights": {
        query: "tab=Home",
        anchor: "momentum",
        label: "Home → trip activity"
    }
};
const TRAVEL_TARGETS = {
    "flights-transportation": {
        query: "tab=Itinerary",
        label: "Itinerary → this flight / ride"
    },
    "trip-essentials": {
        query: "tab=Itinerary",
        label: "Itinerary → this item"
    },
    "group-announcements": {
        query: "tab=Home",
        label: "Home → announcements"
    }
};
function destinationFor(tripId, rule, category, itemId) {
    const base = `/golf-trips/${tripId}`;
    const golf = RULE_TARGETS[rule.category];
    if (golf) return {
        path: `${base}?${golf.query}#${golf.anchor}`,
        label: golf.label
    };
    // Tee times and pairings open the golf schedule rather than the general itinerary.
    if (/^TR-01[1-4]$/.test(rule.id)) return {
        path: `${base}?tab=Itinerary${itemId ? `#item-${itemId}` : ""}`,
        label: "Itinerary → golf schedule"
    };
    const travel = TRAVEL_TARGETS[category] ?? {
        query: "tab=Itinerary",
        label: "Itinerary"
    };
    const anchor = travel.query === "tab=Itinerary" && itemId ? `#item-${itemId}` : category === "group-announcements" && rule.id === "TR-020" ? "#announcements" : "";
    return {
        path: `${base}?${travel.query}${anchor}`,
        label: travel.label
    };
}
}),
"[project]/lib/highlights/engine/evaluate.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "FORMAT_TIER_LABELS",
    ()=>FORMAT_TIER_LABELS,
    "evaluateAlert",
    ()=>evaluateAlert,
    "findConditional",
    ()=>findConditional,
    "partnerProblem",
    ()=>partnerProblem
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$metadata$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/metadata.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$template$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/template.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$audience$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/engine/audience.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$competition$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/engine/competition.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$destinations$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/engine/destinations.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$preferences$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/engine/preferences.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$selection$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/engine/selection.ts [app-rsc] (ecmascript)");
;
;
;
;
;
;
;
function partnerProblem(text, sides) {
    if (!sides) return null;
    for (const [team, size] of [
        [
            "A",
            sides.a
        ],
        [
            "B",
            sides.b
        ]
    ]){
        const named = [
            1,
            2
        ].filter((n)=>new RegExp("\\{\\s*player\\s*" + n + "\\s*,\\s*team\\s*" + team + "\\s*\\}", "i").test(text)).length;
        if (named > 0 && named < size) return `names ${named} of the ${size} golfers on Team ${team}`;
    }
    return null;
}
const LABELS = {
    competition: "Competition / activity enabled",
    audience: "Recipient is in the audience",
    category: "Category is on",
    intensity: "Golf intensity includes it",
    approved: "Rule and wording approved",
    placeholders: "Every placeholder can be filled"
};
const FORMAT_TIER_LABELS = {
    singles: [
        "single",
        "singles"
    ],
    fourball: [
        "fourball",
        "team of 2",
        "pairs"
    ],
    team: [
        "team of 3+"
    ]
};
function findConditional(rule, event) {
    if (event.conditionalId) return rule.conditionals.find((c)=>c.id === event.conditionalId) ?? null;
    const label = (c)=>c.tier === null ? null : String(c.tier).toLowerCase();
    if (event.tier !== undefined && event.tier !== null) {
        const wanted = String(event.tier).toLowerCase();
        return rule.conditionals.find((c)=>label(c) === wanted) ?? null;
    }
    const unlabeled = rule.conditionals.filter((c)=>c.tier === null);
    if (event.format) {
        const labels = FORMAT_TIER_LABELS[event.format];
        return rule.conditionals.find((c)=>labels.includes(label(c) ?? "")) ?? (unlabeled.length === 1 ? unlabeled[0] : null);
    }
    return rule.conditionals.length === 1 ? rule.conditionals[0] : unlabeled.length === 1 && rule.conditionals.every((c)=>c.tier === null || typeof c.tier === "string") ? unlabeled[0] : null;
}
function evaluateAlert(event, options) {
    const checks = [];
    const check = (id, status, detail)=>checks.push({
            id,
            label: LABELS[id],
            status,
            detail
        });
    const rule = options.config.rules.find((r)=>r.id === event.ruleId);
    if (!rule) {
        for (const id of Object.keys(LABELS))check(id, id === "approved" ? "fail" : "skip", id === "approved" ? `Rule ${event.ruleId} isn't in this configuration.` : "—");
        return {
            outcome: "not-created",
            checks,
            alert: null,
            summary: `Not created: rule ${event.ruleId} isn't in this configuration.`
        };
    }
    const profile = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$metadata$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["ruleProfile"])(rule);
    // 1 — competition (golf) / activity (travel).
    if (!profile) check("competition", "fail", "The rule's metadata (category, eligibility, alert level / audience, trigger, source) can't be read.");
    else if (profile.family === "golf") {
        const eligible = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$competition$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["eligibleForTrip"])(profile.eligibility, options.competition);
        check("competition", eligible.ok ? "pass" : "fail", eligible.reason);
    } else if (profile.source === "live-or-manual" && !event.confirmed) {
        check("competition", "fail", "Needs a confirmed status (an airline feed or the organizer). The app never assumes live airline or rideshare data.");
    } else if (profile.audience !== "selected" && profile.trigger?.type !== "event" && !event.itemId) {
        check("competition", "fail", "There's no itinerary item for this reminder.");
    } else check("competition", "pass", profile.source === "live-or-manual" ? "Confirmed status supplied." : event.itemId ? "The itinerary item exists." : "Trip-wide message.");
    // 2 — audience.
    const scope = profile?.family === "travel" ? profile.audience : "trip-members";
    const audience = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$audience$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["recipients"])(scope, options.audience);
    check("audience", audience.includes(options.recipientId) ? "pass" : "fail", audience.includes(options.recipientId) ? `In the audience (${audience.length} ${audience.length === 1 ? "person" : "people"}).` : `Not in the audience (${audience.length} other ${audience.length === 1 ? "person" : "people"} get it).`);
    // 3 — category preference.
    if (!profile) check("category", "skip", "—");
    else check("category", options.preferences.categories[profile.category] ? "pass" : "fail", `${profile.category} is ${options.preferences.categories[profile.category] ? "on" : "off for this person"}.`);
    // 4 — golf intensity (travel ignores it).
    if (!profile) check("intensity", "skip", "—");
    else if (profile.family === "travel") check("intensity", "skip", "Travel alerts don't use golf intensity.");
    else {
        const ok = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$preferences$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["intensityIncludes"])(options.preferences.golf, profile.alertLevel);
        check("intensity", ok ? "pass" : "fail", `Rule level ${profile.alertLevel}; setting ${options.preferences.golf}.`);
    }
    // 5 — approval.
    const conditional = findConditional(rule, event);
    const allowed = (status)=>status === "Approved" || options.previewDrafts && status === "Draft";
    let candidates = [];
    if (!conditional) check("approved", "fail", `No trigger of ${rule.id} matches ${event.tier !== undefined && event.tier !== null ? `tier "${event.tier}"` : "this event"}.`);
    else if (!allowed(rule.status) || !allowed(conditional.status)) check("approved", "fail", `${rule.status !== "Approved" ? `${rule.id} is ${rule.status}` : `${conditional.id} is ${conditional.status}`}.`);
    else {
        candidates = conditional.variations.filter((v)=>allowed(v.status));
        const draft = [
            rule.status,
            conditional.status
        ].includes("Draft") || candidates.some((v)=>v.status === "Draft");
        if (!candidates.length) check("approved", "fail", `${conditional.id} has no Approved wording.`);
        else check("approved", draft ? "warn" : "pass", draft ? `Draft copy previewed (${candidates.length} wording${candidates.length === 1 ? "" : "s"}) — would NOT be sent until Approved.` : `${candidates.length} Approved wording${candidates.length === 1 ? "" : "s"}.`);
    }
    // 6 — placeholders: skip wordings this event can't fill; pick from the rest.
    const missingOf = (v)=>{
        const partners = partnerProblem(`${v.headline} ${v.body}`, event.sides);
        return [
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$template$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["renderTemplate"])(v.headline, event.values),
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$template$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["renderTemplate"])(v.body, event.values)
        ].flatMap((r)=>r.ok ? [] : [
                ...r.missing,
                ...r.problems
            ]).concat(partners ? [
            `a pairs wording (it ${partners})`
        ] : []);
    };
    const needs = (v)=>missingOf(v).map((m)=>m.startsWith("a pairs wording") ? m : `{${m}}`).join(", ");
    const usable = candidates.filter((v)=>missingOf(v).length === 0);
    const skipped = candidates.filter((v)=>missingOf(v).length > 0);
    const forcedBad = options.forcedVariation && skipped.find((v)=>v.id === options.forcedVariation);
    const picked = forcedBad ? {
        variation: null
    } : (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$selection$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["pickVariation"])(usable, {
        recent: options.recent ?? [],
        random: options.random ?? Math.random,
        forced: options.forcedVariation
    });
    if (!candidates.length) check("placeholders", "skip", "—");
    else if (!picked.variation) check("placeholders", "fail", forcedBad ? `${forcedBad.id} needs ${needs(forcedBad)} — not known for this event.` : `No wording can be filled: ${skipped.map((v)=>`${short(v.id)} needs ${needs(v)}`).join("; ")}.`);
    else check("placeholders", "pass", `${short(picked.variation.id)} fills completely.${skipped.length ? ` Skipped: ${skipped.map((v)=>`${short(v.id)} (needs ${needs(v)})`).join(", ")}.` : ""}`);
    const failed = (id)=>checks.find((c)=>c.id === id)?.status === "fail";
    const blocked = [
        "competition",
        "audience",
        "approved",
        "placeholders"
    ].filter(failed);
    const muted = [
        "category",
        "intensity"
    ].filter(failed);
    let alert = null;
    if (!blocked.length && picked.variation && conditional && profile) {
        const v = picked.variation;
        const destination = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$destinations$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["destinationFor"])(event.tripId, rule, profile.category, event.itemId);
        alert = {
            ruleId: rule.id,
            conditionalId: conditional.id,
            variationId: v.id,
            configVersion: options.configVersion,
            title: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$template$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["renderTemplate"])(v.headline, event.values).text,
            body: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$template$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["renderTemplate"])(v.body, event.values).text,
            link: destination.path,
            linkLabel: destination.label,
            family: profile.family,
            category: profile.category,
            draft: [
                rule.status,
                conditional.status,
                v.status
            ].includes("Draft")
        };
    }
    const outcome = blocked.length ? "not-created" : muted.length ? "muted" : "delivered";
    const summary = outcome === "delivered" ? `Delivered${alert?.draft ? " (Draft copy — preview only)" : ""}: ${alert?.title}` : outcome === "muted" ? `Muted by preferences (${muted.map((id)=>LABELS[id].toLowerCase()).join(", ")}): kept in the trip's history, no push or inbox entry.` : `Not created: ${blocked.map((id)=>LABELS[id].toLowerCase()).join(", ")} failed.`;
    return {
        outcome,
        checks,
        alert,
        summary
    };
}
const short = (variationId)=>variationId.slice(-3);
}),
"[project]/lib/highlights/engine/preferences.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "DEFAULT_PREFERENCES",
    ()=>DEFAULT_PREFERENCES,
    "GOLF_INTENSITIES",
    ()=>GOLF_INTENSITIES,
    "GOLF_INTENSITY_LABELS",
    ()=>GOLF_INTENSITY_LABELS,
    "effectivePreferences",
    ()=>effectivePreferences,
    "intensityIncludes",
    ()=>intensityIncludes
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$metadata$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/metadata.ts [app-rsc] (ecmascript)");
;
const GOLF_INTENSITIES = [
    "off",
    ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$metadata$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["ALERT_LEVELS"]
];
const GOLF_INTENSITY_LABELS = {
    off: "Off",
    "big-plays": "Big Plays",
    balanced: "Balanced (recommended)",
    all: "All Highlights"
};
const DEFAULT_PREFERENCES = {
    golf: "balanced",
    categories: Object.fromEntries(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$metadata$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["PREFERENCE_CATEGORIES"].map((category)=>[
            category,
            true
        ]))
};
function effectivePreferences(account, override) {
    return {
        golf: override?.golf ?? account.golf,
        categories: {
            ...account.categories,
            ...override?.categories ?? {}
        }
    };
}
const RANK = {
    "big-plays": 0,
    balanced: 1,
    all: 2
};
function intensityIncludes(setting, ruleLevel) {
    return setting !== "off" && RANK[ruleLevel] <= RANK[setting];
}
}),
"[project]/lib/highlights/engine/selection.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "pickVariation",
    ()=>pickVariation,
    "seededRandom",
    ()=>seededRandom
]);
function pickVariation(usable, options) {
    if (usable.length === 0) return {
        variation: null,
        excluded: []
    };
    const forced = options.forced ? usable.find((v)=>v.id === options.forced) : undefined;
    if (forced) return {
        variation: forced,
        excluded: []
    };
    const ids = new Set(usable.map((v)=>v.id));
    const excluded = options.recent.filter((id)=>ids.has(id)).filter((id, i, all)=>all.indexOf(id) === i).slice(0, Math.floor(usable.length / 2));
    const pool = usable.filter((v)=>!excluded.includes(v.id));
    const index = Math.min(pool.length - 1, Math.floor(options.random() * pool.length));
    return {
        variation: pool[index],
        excluded
    };
}
function seededRandom(seed) {
    let a = seed >>> 0;
    return ()=>{
        a = a + 0x6d2b79f5 >>> 0;
        let t = a;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}
}),
"[project]/lib/highlights/engine/values.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "formatList",
    ()=>formatList,
    "groupValues",
    ()=>groupValues,
    "matchValues",
    ()=>matchValues,
    "sideName",
    ()=>sideName,
    "teamValues",
    ()=>teamValues
]);
function formatList(names) {
    if (names.length <= 1) return names[0] ?? "";
    if (names.length === 2) return `${names[0]} and ${names[1]}`;
    return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}
const sideName = (side)=>side.players.join(" & ");
function matchValues(sideA, sideB) {
    const values = {
        Player: sideName(sideA),
        Opponent: sideB.team ?? sideName(sideB)
    };
    sideA.players.slice(0, 2).forEach((name, i)=>{
        values[`Player ${i + 1}, Team A`] = name;
    });
    sideB.players.slice(0, 2).forEach((name, i)=>{
        values[`Player ${i + 1}, Team B`] = name;
    });
    if (sideA.team) {
        values.Team = sideA.team;
        values["Team A"] = sideA.team;
    }
    if (sideB.team) values["Team B"] = sideB.team;
    return values;
}
function groupValues(players) {
    const values = {
        Players: formatList(players)
    };
    players.slice(0, 3).forEach((name, i)=>{
        values[`Player ${i + 1}`] = name;
    });
    if (players.length === 1) values.Player = players[0];
    return values;
}
function teamValues(team, otherTeam) {
    return {
        Team: team,
        "Team A": team,
        ...otherTeam ? {
            "Team B": otherTeam,
            Opponent: otherTeam
        } : {}
    };
}
}),
"[project]/lib/highlights/metadata.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ALERT_LEVELS",
    ()=>ALERT_LEVELS,
    "ALERT_LEVEL_LABELS",
    ()=>ALERT_LEVEL_LABELS,
    "AUDIENCE_SCOPES",
    ()=>AUDIENCE_SCOPES,
    "PREFERENCE_CATEGORIES",
    ()=>PREFERENCE_CATEGORIES,
    "PREFERENCE_CATEGORY_LABELS",
    ()=>PREFERENCE_CATEGORY_LABELS,
    "SOURCE_REQUIREMENTS",
    ()=>SOURCE_REQUIREMENTS,
    "TRIP_TYPES",
    ()=>TRIP_TYPES,
    "TRIP_TYPE_LABELS",
    ()=>TRIP_TYPE_LABELS,
    "parseAlertLevel",
    ()=>parseAlertLevel,
    "parseAudience",
    ()=>parseAudience,
    "parseEligibility",
    ()=>parseEligibility,
    "parsePreferenceCategory",
    ()=>parsePreferenceCategory,
    "parseSourceRequirement",
    ()=>parseSourceRequirement,
    "parseTrigger",
    ()=>parseTrigger,
    "ruleMetaProblems",
    ()=>ruleMetaProblems,
    "ruleProfile",
    ()=>ruleProfile
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$types$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/types.ts [app-rsc] (ecmascript)");
;
const fail = (message)=>({
        ok: false,
        message
    });
const norm = (text)=>text.replace(/\s+/g, " ").trim().toLowerCase();
const TRIP_TYPES = [
    "match+individual",
    "match-only",
    "individual-only",
    "noncompetitive"
];
const TRIP_TYPE_LABELS = {
    "match+individual": "Match + Individual",
    "match-only": "Match Only",
    "individual-only": "Individual Only",
    noncompetitive: "Noncompetitive"
};
function parseEligibility(text) {
    if (!text.trim()) return fail("Competition Eligibility is blank.");
    let rest = text.trim(), requiresTeamCompetition = false, requiresTournament = false;
    const condition = /\(([^)]*)\)\s*$/.exec(rest);
    if (condition) {
        const words = norm(condition[1]);
        if (words === "team competition active") requiresTeamCompetition = true;
        else if (words === "tournament configured") requiresTournament = true;
        else return fail(`Unknown condition "(${condition[1]})". Use "(team competition active)" or "(tournament configured)".`);
        rest = rest.slice(0, condition.index).trim();
    }
    if (norm(rest) === "all trip types") return {
        ok: true,
        value: {
            tripTypes: [
                ...TRIP_TYPES
            ],
            requiresTeamCompetition,
            requiresTournament
        }
    };
    const tripTypes = [];
    for (const part of rest.split(";").map((p)=>p.trim()).filter(Boolean)){
        const match = TRIP_TYPES.find((type)=>norm(TRIP_TYPE_LABELS[type]) === norm(part));
        if (!match) return fail(`Unknown trip type "${part}". Use All trip types, or any of: ${Object.values(TRIP_TYPE_LABELS).join("; ")}.`);
        if (!tripTypes.includes(match)) tripTypes.push(match);
    }
    return tripTypes.length ? {
        ok: true,
        value: {
            tripTypes,
            requiresTeamCompetition,
            requiresTournament
        }
    } : fail("Competition Eligibility lists no trip types.");
}
const ALERT_LEVELS = [
    "big-plays",
    "balanced",
    "all"
];
const ALERT_LEVEL_LABELS = {
    "big-plays": "Big Plays",
    balanced: "Balanced",
    all: "All"
};
function parseAlertLevel(text) {
    const found = ALERT_LEVELS.find((level)=>norm(ALERT_LEVEL_LABELS[level]) === norm(text) || level === "all" && norm(text) === "all highlights");
    return found ? {
        ok: true,
        value: found
    } : fail(text.trim() ? `Unknown alert level "${text}". Use Big Plays, Balanced or All.` : "Minimum Alert Level is blank.");
}
const PREFERENCE_CATEGORIES = [
    "trip-essentials",
    "golf-performance",
    "match-competition",
    "individual-leaderboard",
    "flights-transportation",
    "group-announcements",
    "fun-social"
];
const PREFERENCE_CATEGORY_LABELS = {
    "trip-essentials": "Trip essentials",
    "golf-performance": "Golf performance",
    "match-competition": "Match and competition",
    "individual-leaderboard": "Individual leaderboard",
    "flights-transportation": "Flights and transportation",
    "group-announcements": "Group announcements",
    "fun-social": "Fun and social"
};
/** The sheet's Notification Category (golf) / Category (travel) → the user-facing preference it belongs to. */ const SHEET_CATEGORIES = {
    "individual performance": "golf-performance",
    "match play drama": "match-competition",
    "team competition": "match-competition",
    "individual leaderboard": "individual-leaderboard",
    "trip and tournament milestones": "trip-essentials",
    "fun and social highlights": "fun-social",
    flights: "flights-transportation",
    transportation: "flights-transportation",
    "golf schedule": "trip-essentials",
    lodging: "trip-essentials",
    "trip changes": "trip-essentials",
    "trip milestones": "trip-essentials",
    "group activities": "group-announcements",
    "organizer messages": "group-announcements"
};
function parsePreferenceCategory(text) {
    const found = SHEET_CATEGORIES[norm(text)];
    return found ? {
        ok: true,
        value: found
    } : fail(text.trim() ? `Unknown category "${text}".` : "Category is blank.");
}
const AUDIENCE_SCOPES = [
    "trip",
    "item-travelers",
    "transport-group",
    "round-players",
    "tee-group",
    "event-attendees",
    "selected"
];
const SHEET_AUDIENCES = {
    "flight travelers": "item-travelers",
    "affected travelers": "item-travelers",
    "lodging guests": "item-travelers",
    "assigned travelers and driver": "transport-group",
    "carpool members and driver": "transport-group",
    "rental group and driver": "transport-group",
    "ride passengers": "transport-group",
    "round players": "round-players",
    "affected round players": "round-players",
    "assigned tee group": "tee-group",
    "event attendees": "event-attendees",
    "affected attendees": "event-attendees",
    "selected audience or everyone": "selected",
    "entire trip or selected travelers": "selected"
};
function parseAudience(text) {
    const found = SHEET_AUDIENCES[norm(text)];
    return found ? {
        ok: true,
        value: found
    } : fail(text.trim() ? `Unknown audience "${text}".` : "Audience is blank.");
}
function parseTrigger(text) {
    const t = norm(text);
    const before = /^(\d+)\s*(m|h)\s+before$/.exec(t);
    if (before) return {
        ok: true,
        value: {
            type: "before",
            minutes: Number(before[1]) * (before[2] === "h" ? 60 : 1)
        }
    };
    if (t === "evening before") return {
        ok: true,
        value: {
            type: "evening-before",
            localTime: "19:00"
        }
    };
    const events = {
        "on edit": "edit",
        "on verified change": "verified-change",
        "on organizer publish": "organizer-publish",
        immediate: "immediate",
        "on cancellation": "cancellation"
    };
    if (events[t]) return {
        ok: true,
        value: {
            type: "event",
            event: events[t]
        }
    };
    return fail(text.trim() ? `Unknown reminder / trigger "${text}". Use e.g. "24h before", "30m before", "Evening before", "On edit", "Immediate".` : "Reminder / trigger is blank.");
}
const SOURCE_REQUIREMENTS = [
    "schedule",
    "itinerary-edit",
    "live-or-manual",
    "manual"
];
function parseSourceRequirement(text) {
    const found = {
        scheduled: "schedule",
        "itinerary edit": "itinerary-edit",
        "live feed/manual confirmation": "live-or-manual",
        "manual send": "manual"
    };
    const value = found[norm(text)];
    return value ? {
        ok: true,
        value
    } : fail(text.trim() ? `Unknown source requirement "${text}".` : "Source requirement is blank.");
}
/** Which metadata each family needs, and how to read it. */ const NEEDS = {
    golf: [
        {
            key: "notificationCategory",
            parse: parsePreferenceCategory
        },
        {
            key: "competitionEligibility",
            parse: parseEligibility
        },
        {
            key: "minimumAlertLevel",
            parse: parseAlertLevel
        }
    ],
    travel: [
        {
            key: "notificationCategory",
            parse: parsePreferenceCategory
        },
        {
            key: "audience",
            parse: parseAudience
        },
        {
            key: "reminderTrigger",
            parse: parseTrigger
        },
        {
            key: "sourceRequirement",
            parse: parseSourceRequirement
        }
    ]
};
function ruleMetaProblems(rule) {
    return NEEDS[(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$types$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["familyOfTab"])(rule.category)].flatMap(({ key, parse })=>{
        const parsed = parse(rule.meta?.[key] ?? "");
        return parsed.ok ? [] : [
            {
                key,
                message: parsed.message
            }
        ];
    });
}
function ruleProfile(rule) {
    if (ruleMetaProblems(rule).length) return null;
    const family = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$types$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["familyOfTab"])(rule.category);
    const value = (parsed)=>parsed.value;
    const category = value(parsePreferenceCategory(rule.meta.notificationCategory));
    if (family === "golf") {
        return {
            family,
            category,
            eligibility: value(parseEligibility(rule.meta.competitionEligibility)),
            alertLevel: value(parseAlertLevel(rule.meta.minimumAlertLevel)),
            audience: null,
            trigger: null,
            source: null
        };
    }
    return {
        family,
        category,
        eligibility: null,
        alertLevel: null,
        audience: value(parseAudience(rule.meta.audience)),
        trigger: value(parseTrigger(rule.meta.reminderTrigger)),
        source: value(parseSourceRequirement(rule.meta.sourceRequirement))
    };
}
}),
"[project]/lib/highlights/template.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Notification copy templates: plain text with {Placeholder} slots, e.g. "{Player}’s heating up! 🔥". Pure.
 * Placeholders match case- and spacing-insensitively ("{player}", "{Player 1,Team A}" and "{Player 1, Team A}" are the
 * same slot). No other syntax: a stray "{" or "}" is a problem, so a typo can never reach a player's lock screen.
 */ /**
 * Every supported slot, by its canonical (sheet) spelling.
 * Player: one golfer, or a whole match side ("Cam & Cade"). Players: a list of golfers ("Cam, Drew, and Cade").
 * Player 1–3: the golfers of a shared moment, in order. Player N, Team A / B: a match side's golfers.
 * Team: the team the moment is about. Team A: that side's team. Team B: the other side's. Opponent: the other side (v2).
 * Score: a hole result in words ("double bogey", "triple bogey").
 */ __turbopack_context__.s([
    "LONG_SAMPLE_VALUES",
    ()=>LONG_SAMPLE_VALUES,
    "SAMPLE_VALUES",
    ()=>SAMPLE_VALUES,
    "TEMPLATE_VARIABLES",
    ()=>TEMPLATE_VARIABLES,
    "canonicalVariable",
    ()=>canonicalVariable,
    "checkTemplate",
    ()=>checkTemplate,
    "renderTemplate",
    ()=>renderTemplate,
    "requiredVariables",
    ()=>requiredVariables,
    "variableKey",
    ()=>variableKey
]);
const TEMPLATE_VARIABLES = [
    "Player",
    "Players",
    "Player 1",
    "Player 2",
    "Player 3",
    "Player 1, Team A",
    "Player 2, Team A",
    "Player 1, Team B",
    "Player 2, Team B",
    "Team",
    "Team A",
    "Team B",
    "Opponent",
    "Hole",
    "Count",
    "Margin",
    "Round",
    "Course",
    "Score",
    "Time",
    "Date",
    "Destination",
    "Flight Number",
    "Flight Status",
    "Location",
    "Carpool Name",
    "Property",
    "Venue",
    "Event Name",
    "Announcement"
];
const variableKey = (name)=>name.trim().toLowerCase().replace(/\s*,\s*/g, ",").replace(/\s+/g, " ");
const CANONICAL = new Map(TEMPLATE_VARIABLES.map((name)=>[
        variableKey(name),
        name
    ]));
const canonicalVariable = (name)=>CANONICAL.get(variableKey(name)) ?? null;
const SAMPLE_VALUES = {
    Player: "Alex",
    Players: "Alex, Sam, and Jordan",
    "Player 1": "Alex",
    "Player 2": "Sam",
    "Player 3": "Jordan",
    "Player 1, Team A": "Alex",
    "Player 2, Team A": "Sam",
    "Player 1, Team B": "Jordan",
    "Player 2, Team B": "Riley",
    Team: "Team Maroon",
    "Team A": "Team Maroon",
    "Team B": "Team White",
    Opponent: "Team White",
    Hole: "12",
    Count: "4",
    Margin: "3&2",
    Round: "2",
    Course: "Mission Hills",
    Score: "double bogey",
    Time: "2:10 PM",
    Date: "Fri, Oct 16",
    Destination: "Palm Springs",
    "Flight Number": "AA 1234",
    "Flight Status": "Delayed 45 min",
    Location: "Terminal 4 pickup",
    "Carpool Name": "Van 1",
    Property: "La Quinta Resort",
    Venue: "Mastro's",
    "Event Name": "Team dinner",
    Announcement: "Shuttle leaves at 7:15 sharp."
};
const LONG_SAMPLE_VALUES = {
    ...SAMPLE_VALUES,
    Player: "Christopher Williams & Alexander Thompson",
    Players: "Christopher, Alexander, Jonathan, and Benjamin",
    "Player 1": "Christopher Williams",
    "Player 2": "Alexander Thompson",
    "Player 3": "Jonathan Richardson",
    "Player 1, Team A": "Christopher Williams",
    "Player 2, Team A": "Alexander Thompson",
    "Player 1, Team B": "Jonathan Richardson",
    "Player 2, Team B": "Benjamin Hutchinson",
    Team: "The Weekend Warriors",
    "Team A": "The Weekend Warriors",
    "Team B": "The Sunday Slicers",
    Opponent: "Christopher Williams & Alexander Thompson",
    Hole: "18",
    Count: "10",
    Margin: "10&8",
    Round: "10",
    Course: "Pinehurst Resort Course No. 2",
    Score: "quadruple bogey or worse",
    Destination: "Scottsdale / Phoenix Sky Harbor",
    "Flight Status": "Cancelled — rebooked on a later flight",
    Location: "Terminal 4, Door 7, ride-share pickup",
    "Carpool Name": "The Big White Suburban",
    Property: "La Quinta Resort & Club, Casita 214",
    Venue: "The Steakhouse at Mission Hills",
    "Event Name": "Welcome dinner and team draft",
    Announcement: "Shuttle to the course leaves at 7:15 sharp from the main lobby — don't be late."
};
const PLACEHOLDER = /\{([^{}]*)\}/g;
function checkTemplate(text) {
    const variables = [], unknown = [];
    let empty = false;
    for (const match of text.matchAll(PLACEHOLDER)){
        const raw = match[1].trim();
        if (!raw) {
            empty = true;
            continue;
        }
        const name = canonicalVariable(raw) ?? raw;
        if (!variables.includes(name)) variables.push(name);
        if (!canonicalVariable(raw) && !unknown.includes(raw)) unknown.push(raw);
    }
    const problems = [];
    if (/[{}]/.test(text.replace(PLACEHOLDER, ""))) problems.push('Has a "{" or "}" that isn\'t part of a {placeholder}.');
    if (empty) problems.push("Has an empty {} placeholder.");
    return {
        variables,
        unknown,
        problems
    };
}
function renderTemplate(text, values) {
    const check = checkTemplate(text);
    const byKey = new Map();
    for (const [name, value] of Object.entries(values))if (value !== undefined && String(value).trim() !== "") byKey.set(variableKey(name), String(value));
    const missing = check.variables.filter((name)=>!check.unknown.includes(name) && !byKey.has(variableKey(name)));
    const problems = [
        ...check.problems,
        ...check.unknown.map((name)=>`{${name}} is not a supported placeholder.`)
    ];
    if (missing.length || problems.length) return {
        ok: false,
        missing,
        problems
    };
    return {
        ok: true,
        text: text.replace(PLACEHOLDER, (_, name)=>byKey.get(variableKey(name)))
    };
}
const requiredVariables = (...texts)=>[
        ...new Set(texts.flatMap((text)=>checkTemplate(text).variables))
    ];
}),
"[project]/lib/highlights/types.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Highlights Engine configuration (project_specs.md → "Highlights Engine", decisions 2026-10-16, -17 and -19).
 *
 * The Google Sheet "The_Maroon_Highlights_Source_of_Truth" is the editable rulebook; only its seven category tabs are
 * read: six golf tabs (rules HL-001 …) and Travel and itinerary alerts (rules TR-001 …). Each tab lists PARENT rows (one
 * rule), each followed by CONDITIONAL rows (one trigger / outcome tier, ID "HL-001-C03"), each followed by VARIATION rows
 * (more wordings, ID "HL-001-C03-V02"), with blank separator rows between rules. Detection and scheduling logic stay in
 * TypeScript; the sheet controls tiers, copy and the rule's notification metadata.
 *
 * The CONDITIONAL row's own Headline / Notification text is its first wording, variation "<conditional ID>-V01"
 * (schema 3). Stored schema-2 configs used "-V00" for it and are upgraded on read (upgrade.ts).
 */ /** The six golf tabs, then the travel tab — exactly as named in the sheet. Every other tab is ignored. */ __turbopack_context__.s([
    "CONDITIONAL_ID_PATTERN",
    ()=>CONDITIONAL_ID_PATTERN,
    "GOLF_TABS",
    ()=>GOLF_TABS,
    "HIGHLIGHT_COLUMNS",
    ()=>HIGHLIGHT_COLUMNS,
    "HIGHLIGHT_HEADERS",
    ()=>HIGHLIGHT_HEADERS,
    "HIGHLIGHT_STATUSES",
    ()=>HIGHLIGHT_STATUSES,
    "HIGHLIGHT_TABS",
    ()=>HIGHLIGHT_TABS,
    "OWN_VARIATION_SUFFIX",
    ()=>OWN_VARIATION_SUFFIX,
    "REQUIRED_COLUMNS",
    ()=>REQUIRED_COLUMNS,
    "RULE_ID_PATTERN",
    ()=>RULE_ID_PATTERN,
    "RULE_META_KEYS",
    ()=>RULE_META_KEYS,
    "TRAVEL_TAB",
    ()=>TRAVEL_TAB,
    "V2_OWN_VARIATION_SUFFIX",
    ()=>V2_OWN_VARIATION_SUFFIX,
    "VARIATION_ID_PATTERN",
    ()=>VARIATION_ID_PATTERN,
    "emptyRuleMeta",
    ()=>emptyRuleMeta,
    "familyOfId",
    ()=>familyOfId,
    "familyOfTab",
    ()=>familyOfTab
]);
const GOLF_TABS = [
    "Individual performance",
    "Match play drama",
    "Team competition",
    "Individual leaderboard",
    "Trip and tournament milestones",
    "Fun and social highlights"
];
const TRAVEL_TAB = "Travel and itinerary alerts";
const HIGHLIGHT_TABS = [
    ...GOLF_TABS,
    TRAVEL_TAB
];
const familyOfTab = (tab)=>tab === TRAVEL_TAB ? "travel" : "golf";
const familyOfId = (id)=>id.startsWith("HL-") ? "golf" : id.startsWith("TR-") ? "travel" : null;
const HIGHLIGHT_COLUMNS = {
    id: [
        "Rule ID"
    ],
    rowType: [
        "Row type"
    ],
    label: [
        "Rule / conditional"
    ],
    tier: [
        "Tier"
    ],
    version: [
        "Version",
        "Variation"
    ],
    headline: [
        "Headline"
    ],
    body: [
        "Notification text"
    ],
    status: [
        "Status"
    ],
    notes: [
        "Detection notes",
        "Notes"
    ],
    notificationCategory: [
        "Notification Category",
        "Category"
    ],
    competitionEligibility: [
        "Competition Eligibility"
    ],
    minimumAlertLevel: [
        "Minimum Alert Level"
    ],
    audience: [
        "Audience"
    ],
    reminderTrigger: [
        "Reminder / trigger"
    ],
    sourceRequirement: [
        "Source requirement"
    ]
};
const REQUIRED_COLUMNS = [
    "id",
    "rowType",
    "label",
    "headline",
    "body",
    "status"
];
const HIGHLIGHT_HEADERS = Object.fromEntries(Object.entries(HIGHLIGHT_COLUMNS).map(([key, names])=>[
        key,
        names[0]
    ]));
const RULE_META_KEYS = [
    "notificationCategory",
    "competitionEligibility",
    "minimumAlertLevel",
    "audience",
    "reminderTrigger",
    "sourceRequirement"
];
const emptyRuleMeta = ()=>({
        notificationCategory: "",
        competitionEligibility: "",
        minimumAlertLevel: "",
        audience: "",
        reminderTrigger: "",
        sourceRequirement: ""
    });
const HIGHLIGHT_STATUSES = [
    "Draft",
    "Approved",
    "Disabled"
];
const RULE_ID_PATTERN = /^(?:HL|TR)-\d{3}$/;
const CONDITIONAL_ID_PATTERN = /^((?:HL|TR)-\d{3})-C\d{2}$/;
const VARIATION_ID_PATTERN = /^((?:HL|TR)-\d{3}-C\d{2})-V\d{2}$/;
const OWN_VARIATION_SUFFIX = "-V01";
const V2_OWN_VARIATION_SUFFIX = "-V00";
}),
"[project]/lib/notifications/catalog.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * The master list of every notification The Maroon sends: one entry per type. The kinds list (`NOTIFICATION_KINDS`) and
 * the Settings → Notifications switches (`lib/profile/preferences.ts`) are both built from this file, so they can't drift
 * apart. Spec: project_specs.md → "Notifications cleanup — one catalog, every type on every screen" (2026-11-19).
 *
 * Wording: types written here have three versions (V1–V3); the app picks one. Golf highlights, travel alerts and organizer
 * messages keep their wording in the Highlights sheet (lib/highlights), so they point at its categories instead.
 * `approved: false` = preview wording only. All 3 versions of every type written here were approved 2026-11-21;
 * each send picks one at random with `pickWording` (never the same version twice in a row for one person).
 */ /** Settings → Notifications switches, in the order Settings shows them. Ids are saved in profile_preferences. */ __turbopack_context__.s([
    "CATALOG_LONG_VALUES",
    ()=>CATALOG_LONG_VALUES,
    "CATALOG_SAMPLE_VALUES",
    ()=>CATALOG_SAMPLE_VALUES,
    "GOLF_SHEET_CATEGORIES",
    ()=>GOLF_SHEET_CATEGORIES,
    "NOTIFICATION_CATALOG",
    ()=>NOTIFICATION_CATALOG,
    "NOTIFICATION_ICONS",
    ()=>NOTIFICATION_ICONS,
    "NOTIFICATION_KINDS",
    ()=>NOTIFICATION_KINDS,
    "NOTIFICATION_SWITCHES",
    ()=>NOTIFICATION_SWITCHES,
    "TRAVEL_SHEET_CATEGORIES",
    ()=>TRAVEL_SHEET_CATEGORIES,
    "blanksIn",
    ()=>blanksIn,
    "catalogEntry",
    ()=>catalogEntry,
    "fillBlanks",
    ()=>fillBlanks,
    "kindsForSwitch",
    ()=>kindsForSwitch,
    "pickWording",
    ()=>pickWording
]);
const NOTIFICATION_SWITCHES = [
    {
        id: "friendRequests",
        label: "Friend requests",
        email: true
    },
    {
        id: "tripInvites",
        label: "Trip invites & requests",
        email: true
    },
    {
        id: "scoresPosted",
        label: "Round updates",
        email: false
    },
    {
        id: "bigMoments",
        label: "Big moments",
        email: false
    },
    {
        id: "travel",
        label: "Travel reminders",
        email: false
    },
    {
        id: "draftStarting",
        label: "Draft starting",
        email: false
    },
    {
        id: "yourPick",
        label: "Your turn to pick",
        email: false
    },
    {
        id: "chat",
        label: "Chat messages",
        email: false
    }
];
const NOTIFICATION_ICONS = [
    "flame",
    "calendarClock",
    "clipboardCheck",
    "alertTriangle",
    "trophy",
    "userPlus",
    "check",
    "x",
    "mail",
    "link",
    "plane",
    "megaphone",
    "users",
    "listOrdered",
    "timer",
    "messageCircle"
];
const ALL = [
    "phone",
    "bell",
    "banner"
];
const TRIP = "/golf-trips/{Trip ID}";
const GOLF_SHEET_CATEGORIES = [
    "Individual performance",
    "Match play drama",
    "Team competition",
    "Individual leaderboard",
    "Trip and tournament milestones",
    "Fun and social highlights"
];
const TRAVEL_SHEET_CATEGORIES = [
    "Flights",
    "Transportation",
    "Golf schedule",
    "Lodging",
    "Group activities",
    "Trip changes",
    "Trip milestones"
];
const NOTIFICATION_CATALOG = [
    // ---------- Round updates ----------
    {
        kind: "teeTime",
        name: "Tee time soon",
        switch: "scoresPosted",
        icon: "calendarClock",
        audience: "Players with a tee time",
        trigger: "30 minutes before my tee time",
        link: `${TRIP}#golf`,
        surfaces: ALL,
        approved: true,
        wording: [
            {
                title: "Tee time in 30 minutes",
                body: "Round {Round} · {Course} · {Time}"
            },
            {
                title: "Almost go time ⛳",
                body: "You tee off at {Time} at {Course}."
            },
            {
                title: "Head to the first tee",
                body: "Round {Round} starts at {Time}. Good luck!"
            }
        ]
    },
    {
        kind: "startRound",
        name: "Start your round",
        switch: "scoresPosted",
        icon: "timer",
        audience: "Players in a tee time that hasn't started",
        trigger: "5 minutes before my group's tee time (spec \"Start round\")",
        link: `${TRIP}/start`,
        surfaces: [
            "phone"
        ],
        approved: true,
        wording: [
            {
                title: "Tee time in 5 minutes",
                body: "Start your round · Round {Round} · {Course} · {Time}"
            },
            {
                title: "Time to start your round",
                body: "Tap to start Round {Round} at {Course}. You tee off at {Time}."
            },
            {
                title: "On the tee at {Time}",
                body: "One tap starts the round for your whole group."
            }
        ]
    },
    {
        kind: "opponentSubmitted",
        name: "Opponent submitted",
        switch: "scoresPosted",
        icon: "clipboardCheck",
        audience: "Players in the same match or group",
        trigger: "Someone in my match submits their card before me",
        link: `${TRIP}#golf`,
        surfaces: ALL,
        approved: true,
        wording: [
            {
                title: "{Player} submitted Round {Round}",
                body: "Check their card against yours before you submit."
            },
            {
                title: "{Player}'s card is in",
                body: "Compare scores, then submit yours."
            },
            {
                title: "Your turn to submit",
                body: "{Player} already turned in Round {Round}."
            }
        ]
    },
    {
        kind: "cardMismatch",
        name: "Card mismatch",
        switch: "scoresPosted",
        icon: "alertTriangle",
        audience: "Both players whose cards disagree",
        trigger: "Submitted cards in a match have different scores on a hole",
        link: `${TRIP}#golf`,
        surfaces: ALL,
        approved: true,
        wording: [
            {
                title: "Scores don't match on hole {Hole}",
                body: "You and {Player} have different scores. Take a look."
            },
            {
                title: "Quick check on hole {Hole}",
                body: "Your card and {Player}'s don't agree yet."
            },
            {
                title: "Card mismatch",
                body: "Hole {Hole} needs a second look before Round {Round} is final."
            }
        ]
    },
    {
        kind: "roundFinal",
        name: "Round final",
        switch: "scoresPosted",
        icon: "trophy",
        audience: "Everyone on the trip",
        trigger: "Every card in the round is submitted",
        link: `${TRIP}#golf`,
        surfaces: ALL,
        approved: true,
        wording: [
            {
                title: "Round {Round} is final",
                body: "See where you finished on the leaderboard."
            },
            {
                title: "That's a wrap on Round {Round} 🏁",
                body: "Results are in for {Course}."
            },
            {
                title: "Final scores are in",
                body: "Round {Round} at {Course} is locked. Check the standings."
            }
        ]
    },
    // ---------- Big moments (Highlights sheet) ----------
    {
        kind: "highlight",
        name: "Big moment",
        switch: "bigMoments",
        icon: "flame",
        audience: "Everyone on the trip (per rule)",
        trigger: "A Highlights rule fires during live scoring (birdie streaks, match swings, team leads …)",
        link: `${TRIP}#momentum`,
        surfaces: ALL,
        approved: false,
        wording: null,
        sheetCategories: GOLF_SHEET_CATEGORIES
    },
    // ---------- Travel (Highlights sheet, travel tab) ----------
    {
        kind: "travel",
        name: "Travel reminder",
        switch: "travel",
        icon: "plane",
        audience: "Travelers the item belongs to (per rule)",
        trigger: "A travel rule's reminder time (e.g. 24h before a flight)",
        link: `${TRIP}#itinerary`,
        surfaces: ALL,
        approved: false,
        wording: null,
        sheetCategories: TRAVEL_SHEET_CATEGORIES
    },
    {
        kind: "announcement",
        name: "Organizer message",
        switch: null,
        icon: "megaphone",
        audience: "Everyone on the trip",
        trigger: "The organizer posts an announcement",
        link: TRIP,
        surfaces: ALL,
        approved: false,
        wording: null,
        sheetCategories: [
            "Organizer messages"
        ],
        note: "Always on: players can't turn off messages from their organizer."
    },
    // ---------- Trip invites & requests ----------
    {
        kind: "invited",
        name: "Trip invite",
        switch: "tripInvites",
        icon: "mail",
        audience: "The person invited",
        trigger: "Someone invites me to a trip",
        link: TRIP,
        surfaces: ALL,
        approved: true,
        wording: [
            {
                title: "You're invited to {Trip}",
                body: "{Player} invited you. Tap to accept or decline."
            },
            {
                title: "New trip invite ⛳",
                body: "{Player} wants you on {Trip}."
            },
            {
                title: "Join {Trip}?",
                body: "{Player} sent you an invite."
            }
        ]
    },
    {
        kind: "joinRequest",
        name: "Join request",
        switch: "tripInvites",
        icon: "userPlus",
        audience: "The trip organizer",
        trigger: "Someone asks to join the trip",
        link: `${TRIP}/settings`,
        surfaces: ALL,
        approved: true,
        wording: [
            {
                title: "{Player} wants to join",
                body: "{Trip} · tap to accept or decline"
            },
            {
                title: "New join request",
                body: "{Player} asked to join {Trip}."
            },
            {
                title: "Someone wants in",
                body: "{Player} would like to join {Trip}. Accept or decline."
            }
        ]
    },
    {
        kind: "requestAccepted",
        name: "Request accepted",
        switch: "tripInvites",
        icon: "check",
        audience: "The person who asked",
        trigger: "The organizer accepts my join request",
        link: TRIP,
        surfaces: ALL,
        approved: true,
        wording: [
            {
                title: "You're in! 🎉",
                body: "{Player} accepted your request to join {Trip}."
            },
            {
                title: "Welcome to {Trip}",
                body: "Your request was accepted. Take a look around."
            },
            {
                title: "Request accepted",
                body: "You've joined {Trip}."
            }
        ]
    },
    {
        kind: "requestDeclined",
        name: "Request declined",
        switch: "tripInvites",
        icon: "x",
        audience: "The person who asked",
        trigger: "The organizer declines my join request",
        link: "/golf-trips",
        surfaces: [
            "phone",
            "bell"
        ],
        approved: true,
        wording: [
            {
                title: "Request not accepted",
                body: "{Trip} isn't taking new players right now."
            },
            {
                title: "No spot this time",
                body: "Your request to join {Trip} wasn't accepted."
            },
            {
                title: "Join request update",
                body: "{Trip} declined your request."
            }
        ]
    },
    {
        kind: "linkRequest",
        name: "Add past rounds",
        switch: "tripInvites",
        icon: "link",
        audience: "The player whose past rounds were entered",
        trigger: "An organizer links past trip rounds to my account",
        link: "/profile",
        surfaces: ALL,
        approved: true,
        wording: [
            {
                title: "{Trip} wants to add past rounds",
                body: "Add {Count} past rounds to your profile? Accept or decline."
            },
            {
                title: "Past rounds found",
                body: "{Trip} has {Count} rounds of yours. Add them to your profile?"
            },
            {
                title: "Link your history",
                body: "Accept to add {Count} rounds from {Trip} to your profile."
            }
        ]
    },
    // ---------- Friends ----------
    {
        kind: "friendRequest",
        name: "Friend request",
        switch: "friendRequests",
        icon: "users",
        audience: "The person asked",
        trigger: "Someone sends me a friend request",
        link: "/profile/friends",
        surfaces: ALL,
        approved: true,
        personal: true,
        wording: [
            {
                title: "{Player} sent you a friend request",
                body: "Tap to accept or decline."
            },
            {
                title: "New friend request",
                body: "{Player} wants to be friends on The Maroon."
            },
            {
                title: "{Player} wants to connect",
                body: "Accept to see each other's rounds."
            }
        ]
    },
    // ---------- Drafts ----------
    {
        kind: "draftStarting",
        name: "Draft starting",
        switch: "draftStarting",
        icon: "listOrdered",
        audience: "Everyone in the draft",
        trigger: "15 minutes before the scheduled draft",
        link: `${TRIP}#draft`,
        surfaces: ALL,
        approved: true,
        wording: [
            {
                title: "The draft starts in 15 minutes",
                body: "{Trip} · get your picks ready."
            },
            {
                title: "Draft day 📋",
                body: "The {Trip} draft starts at {Time}."
            },
            {
                title: "Draft room is opening",
                body: "Join the {Trip} draft at {Time}."
            }
        ]
    },
    {
        kind: "yourPick",
        name: "Your turn to pick",
        switch: "yourPick",
        icon: "timer",
        audience: "The captain on the clock",
        trigger: "It becomes my pick in a draft",
        link: `${TRIP}#draft`,
        surfaces: ALL,
        approved: true,
        wording: [
            {
                title: "You're on the clock ⏱️",
                body: "It's your pick in the {Trip} draft."
            },
            {
                title: "Your turn to pick",
                body: "Make your pick in the {Trip} draft."
            },
            {
                title: "Pick time",
                body: "The {Trip} draft is waiting on you."
            }
        ]
    },
    // ---------- Chat ----------
    {
        kind: "chat",
        name: "Chat message",
        switch: "chat",
        icon: "messageCircle",
        audience: "Everyone in the chat except the sender",
        trigger: "A new message in a trip chat",
        link: `${TRIP}#chat`,
        surfaces: [
            "phone",
            "banner"
        ],
        approved: true,
        wording: [
            {
                title: "{Player} · {Trip}",
                body: "{Message}"
            },
            {
                title: "{Player} in {Trip}",
                body: "{Message}"
            },
            {
                title: "{Trip}",
                body: "{Player}: {Message}"
            }
        ],
        note: "The message itself is the body. Chat stays in the chat, not the bell."
    }
];
const NOTIFICATION_KINDS = NOTIFICATION_CATALOG.map((entry)=>entry.kind);
function catalogEntry(kind) {
    return NOTIFICATION_CATALOG.find((entry)=>entry.kind === kind);
}
function kindsForSwitch(id) {
    return NOTIFICATION_CATALOG.filter((entry)=>entry.switch === id).map((entry)=>entry.kind);
}
function fillBlanks(text, values) {
    return text.replace(/\{([^{}]+)\}/g, (slot, name)=>name in values ? String(values[name]) : slot);
}
function blanksIn(text) {
    return [
        ...text.matchAll(/\{([^{}]+)\}/g)
    ].map((match)=>match[1]);
}
const CATALOG_SAMPLE_VALUES = {
    Player: "Collin Ross",
    Trip: "Desert Classic",
    "Trip ID": "00000000-0000-4000-8000-000000000001",
    Round: "2",
    Course: "PGA West Stadium",
    Time: "2:10 PM",
    Hole: "14",
    Count: "2",
    Message: "Who's driving to dinner tonight? I can take four."
};
const CATALOG_LONG_VALUES = {
    ...CATALOG_SAMPLE_VALUES,
    Player: "Christopher Montgomery-Wellington",
    Trip: "Annual Scottsdale Spring Classic 2027",
    Course: "PGA West Jack Nicklaus",
    Message: "Running ten minutes late, save me a seat and order the wings. Also, does anyone have an extra sleeve of balls? Lost mine on 14."
};
function pickWording(kind, lastVersion, random = Math.random) {
    const wording = catalogEntry(kind).wording;
    if (!wording?.length) return null;
    const choices = wording.map((_, index)=>index + 1).filter((version)=>wording.length === 1 || version !== lastVersion);
    const version = choices[Math.min(choices.length - 1, Math.floor(random() * choices.length))];
    return {
        version,
        wording: wording[version - 1]
    };
}
}),
"[project]/lib/notifications/widgetDesign.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * The home screen widget's look: every color, font, spacing and box size in one place.
 * Spec: project_specs.md → "Widget handoff pack". The /dev preview reads these numbers, and
 * `npm run widget:handoff` writes them to docs/native/widget-handoff/design.json for the SwiftUI / Kotlin widgets.
 * Sizes are iPhone points (Android dp is close enough: Android resizes widgets freely).
 */ __turbopack_context__.s([
    "WIDGET_DESIGN",
    ()=>WIDGET_DESIGN,
    "WIDGET_IPHONES",
    ()=>WIDGET_IPHONES,
    "widgetBox",
    ()=>widgetBox,
    "widgetCssVars",
    ()=>widgetCssVars
]);
const WIDGET_IPHONES = [
    "pro",
    "proMax"
];
const WIDGET_DESIGN = {
    /** Apple's published widget sizes: regular phone (e.g. iPhone 15 Pro, 393 wide) and Max phone (430 wide). */ iphoneSizes: {
        pro: {
            small: {
                width: 158,
                height: 158
            },
            medium: {
                width: 338,
                height: 158
            },
            large: {
                width: 338,
                height: 354
            },
            lockCircle: {
                width: 72,
                height: 72
            },
            lockRect: {
                width: 160,
                height: 72
            }
        },
        proMax: {
            small: {
                width: 170,
                height: 170
            },
            medium: {
                width: 364,
                height: 170
            },
            large: {
                width: 364,
                height: 382
            },
            lockCircle: {
                width: 76,
                height: 76
            },
            lockRect: {
                width: 172,
                height: 76
            }
        }
    },
    colors: {
        /** Background: a gradient from top-left to bottom-right. */ backgroundTop: "#4a0f19",
        backgroundBottom: "#2c0910",
        text: "#fbf8f1",
        /** Top label and under-par hole scores. */ gold: "#c9a86e",
        liveDot: "#e2554f",
        /** Divider lines and hole boxes are the text color at low opacity. */ dividerOpacity: 0.12,
        holeBoxOpacity: 0.07,
        overParOpacity: 0.75
    },
    /** Text styles, sizes in points. letterSpacing is in points too. */ text: {
        label: {
            font: "Barlow",
            weight: 600,
            size: 10,
            lineHeight: 14,
            uppercase: true,
            letterSpacing: 0.8
        },
        title: {
            font: "Spectral",
            weight: 600,
            size: 17,
            lineHeight: 20
        },
        score: {
            font: "Spectral",
            weight: 700,
            size: 22,
            lineHeight: 25
        },
        detail: {
            font: "Spectral",
            weight: 400,
            size: 13,
            lineHeight: 17,
            opacity: 0.8
        },
        row: {
            font: "Spectral",
            weight: 400,
            size: 13,
            lineHeight: 16
        },
        rowSmall: {
            font: "Barlow",
            weight: 500,
            size: 11,
            lineHeight: 11,
            opacity: 0.7
        },
        holeScore: {
            font: "Spectral",
            weight: 700,
            size: 18,
            lineHeight: 20
        },
        holeSmall: {
            font: "Barlow",
            weight: 500,
            size: 10,
            lineHeight: 10,
            opacity: 0.7
        }
    },
    spacing: {
        padding: 14,
        /** Space between the main block and the extra block (rows / holes). */ gap: 10,
        /** Medium: space on each side of the line between the left and right halves. */ mediumColumnGap: 14,
        /** Space above the title, between the live dot and label, and inside a row (name ↔ score ↔ thru). */ titleTop: 4,
        labelDotGap: 5,
        rowInnerGap: 8,
        rowGap: 7,
        holeGap: 8,
        holeBoxRadius: 10,
        holeBoxPaddingY: 6,
        liveDot: 6,
        /** iPhone draws its own widget corners; this is only for the preview. Android uses its own too. */ cornerRadiusPreviewIos: 22,
        cornerRadiusPreviewAndroid: 28
    }
};
function widgetBox(iphone, box) {
    return WIDGET_DESIGN.iphoneSizes[iphone][box];
}
const px = (value)=>`${value}px`;
function widgetCssVars(iphone) {
    const sizes = WIDGET_DESIGN.iphoneSizes[iphone];
    const { colors, spacing, text } = WIDGET_DESIGN;
    const vars = {
        "--wd-bg-top": colors.backgroundTop,
        "--wd-bg-bottom": colors.backgroundBottom,
        "--wd-text": colors.text,
        "--wd-gold": colors.gold,
        "--wd-live-dot": colors.liveDot,
        "--wd-divider-opacity": String(colors.dividerOpacity),
        "--wd-hole-box-opacity": String(colors.holeBoxOpacity),
        "--wd-over-opacity": String(colors.overParOpacity),
        "--wd-padding": px(spacing.padding),
        "--wd-gap": px(spacing.gap),
        "--wd-medium-gap": px(spacing.mediumColumnGap),
        "--wd-row-gap": px(spacing.rowGap),
        "--wd-hole-gap": px(spacing.holeGap),
        "--wd-hole-radius": px(spacing.holeBoxRadius),
        "--wd-dot": px(spacing.liveDot),
        "--wd-title-top": px(spacing.titleTop),
        "--wd-dot-gap": px(spacing.labelDotGap),
        "--wd-row-inner-gap": px(spacing.rowInnerGap),
        "--wd-hole-pad": px(spacing.holeBoxPaddingY),
        "--wd-radius-ios": px(spacing.cornerRadiusPreviewIos),
        "--wd-radius-android": px(spacing.cornerRadiusPreviewAndroid)
    };
    for (const [name, box] of Object.entries(sizes)){
        const key = name.replace(/[A-Z]/g, (letter)=>`-${letter.toLowerCase()}`);
        vars[`--wd-${key}-w`] = px(box.width);
        vars[`--wd-${key}-h`] = px(box.height);
    }
    for (const [role, style] of Object.entries(text)){
        const key = role.replace(/[A-Z]/g, (letter)=>`-${letter.toLowerCase()}`);
        vars[`--wd-${key}-size`] = px(style.size);
        vars[`--wd-${key}-line`] = px(style.lineHeight);
        vars[`--wd-${key}-weight`] = String(style.weight);
        vars[`--wd-${key}-opacity`] = String(style.opacity ?? 1);
    }
    return vars;
}
}),
"[project]/lib/platform/courseShortName.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Short course names for tight spots (Live Activity, Dynamic Island, Android chip). Spec: project_specs.md → "Short
 * course names". The full name still shows wherever there's room; the organizer can type their own short name.
 */ /** Longest short name the organizer can type (and what the automatic one aims for). */ __turbopack_context__.s([
    "COURSE_SHORT_NAME_MAX",
    ()=>COURSE_SHORT_NAME_MAX,
    "courseDisplayName",
    ()=>courseDisplayName,
    "courseOverviewName",
    ()=>courseOverviewName,
    "courseShortName",
    ()=>courseShortName
]);
const COURSE_SHORT_NAME_MAX = 24;
function courseOverviewName(course, venue) {
    let name = course.replace(/\s+/g, " ").trim();
    const layouts = {
        "pete dye": "Pete Dye",
        "pete dye challenge": "Pete Dye",
        "pete dye challenge course": "Pete Dye",
        palmer: "Palmer",
        tournament: "Dinah Shore Tournament",
        "dinah shore": "Dinah Shore Tournament"
    };
    if (/\bmission hills\b/i.test(venue ?? "") && layouts[name.toLowerCase()]) name = `Mission Hills CC ${layouts[name.toLowerCase()]}`;
    return name.replace(/\bCountry Club\b/gi, "CC").replace(/\bGolf Club\b/gi, "GC").replace(/\b(Pete Dye)\s+Challenge(?:\s+Course)?\b/gi, "$1").replace(/\s+[–—-]\s+|\s*[·|]\s*/g, " ").replace(/\s+/g, " ").trim() || "Course not set";
}
// Filler that adds nothing at a glance, longest first so "Golf & Country Club" goes before "Country Club".
const FILLER = [
    "golf and country club",
    "golf & country club",
    "golf resort and spa",
    "golf resort & spa",
    "resort and spa",
    "resort & spa",
    "country club",
    "golf club",
    "golf course",
    "golf links",
    "golf resort",
    "golf & spa",
    "golf center",
    "golf centre",
    "tournament course",
    "championship course",
    "resort",
    "course",
    "golf",
    "club",
    "cc",
    "gc"
];
const escape = (text)=>text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const FILLER_PATTERN = new RegExp(`(^|\\s)(${FILLER.map(escape).join("|")})(?=\\s|$)`, "gi");
/** ALL-CAPS words read as shouting: "THE PLAYERS" → "Players"; short acronyms (TPC, PGA, GC) stay as they are. */ const calmCaps = (text)=>text.replace(/\b[A-Z]{4,}\b/g, (word)=>word[0] + word.slice(1).toLowerCase());
function tidy(part) {
    let text = calmCaps(part).replace(FILLER_PATTERN, " ").replace(/\s+/g, " ").trim();
    text = text.replace(/^the\s+/i, "").replace(/[\s,&-]+$/, "").trim();
    return text;
}
function courseShortName(fullName) {
    const full = fullName.replace(/\s+/g, " ").trim();
    if (!full) return "";
    const [club, ...rest] = full.split(/\s+[–—-]\s+|\s*[:,]\s+/).map(tidy).filter(Boolean);
    const course = rest.join(" ");
    const together = [
        club,
        course
    ].filter(Boolean).join(" ");
    const candidates = [
        together,
        course.split(" ").length >= 2 ? course : "",
        club ?? ""
    ].filter(Boolean);
    const fits = candidates.find((name)=>name.length <= COURSE_SHORT_NAME_MAX);
    return fits ?? candidates[0] ?? full;
}
function courseDisplayName(fullName, shortName) {
    const typed = shortName?.replace(/\s+/g, " ").trim().slice(0, COURSE_SHORT_NAME_MAX);
    return typed || courseShortName(fullName);
}
}),
"[project]/lib/platform/formats.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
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
}),
"[project]/lib/platform/golfTripGames.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "GAME_PREVIEW_PLAYERS",
    ()=>GAME_PREVIEW_PLAYERS,
    "GAME_PREVIEW_ROUNDS",
    ()=>GAME_PREVIEW_ROUNDS,
    "GAME_PREVIEW_ROUNDS_PLAYED",
    ()=>GAME_PREVIEW_ROUNDS_PLAYED,
    "SIDE_GAME_REGISTRY",
    ()=>SIDE_GAME_REGISTRY,
    "recommendedGames",
    ()=>recommendedGames
]);
const define = (game)=>({
        ...game,
        supportedScopes: [
            "tournament",
            "round"
        ],
        supportsHandicap: true,
        scoringStatus: "local-engine"
    });
const SIDE_GAME_REGISTRY = [
    define({
        id: "skins",
        name: "Skins",
        supportedGroupSizes: [
            2,
            3,
            4
        ],
        description: "Lowest score on a hole wins the skin. Ties carry over.",
        gameType: "individual",
        futureConfig: [
            "skin-value",
            "carryover",
            "bonuses"
        ]
    }),
    define({
        id: "match-play",
        name: "Match Play",
        supportedGroupSizes: [
            1,
            2,
            4
        ],
        description: "Go head to head, one hole at a time.",
        gameType: "individual",
        futureConfig: [
            "handicap",
            "pairings"
        ]
    }),
    define({
        id: "9-point",
        name: "9 Point",
        supportedGroupSizes: [
            3
        ],
        description: "Three players share nine points on every hole.",
        gameType: "individual",
        futureConfig: [
            "ties",
            "point-allocation"
        ]
    }),
    define({
        id: "wolf",
        name: "Wolf",
        supportedGroupSizes: [
            3,
            4,
            5
        ],
        description: "Take turns as the Wolf. Pick a partner or go alone.",
        gameType: "rotating",
        futureConfig: [
            "rotation",
            "lone-wolf",
            "points"
        ]
    }),
    define({
        id: "vegas",
        name: "Vegas",
        supportedGroupSizes: [
            4
        ],
        description: "Two teams of two combine their scores into a Vegas number.",
        gameType: "teams",
        futureConfig: [
            "team-assignment",
            "score-order"
        ]
    }),
    define({
        id: "coin-flip",
        name: "Coin Flip",
        supportedGroupSizes: [
            4,
            5
        ],
        description: "Set Heads or Tails to form new sides every hole.",
        gameType: "rotating",
        futureConfig: [
            "partner-method",
            "odd-player"
        ]
    }),
    define({
        id: "round-robin",
        name: "Round Robin / Sixes",
        supportedGroupSizes: [
            4
        ],
        description: "Mix it up with rotating partners and opponents.",
        gameType: "rotating",
        futureConfig: [
            "rotation",
            "segments"
        ]
    })
];
function recommendedGames(size, scope) {
    return SIDE_GAME_REGISTRY.filter((game)=>game.supportedGroupSizes.includes(size) && game.supportedScopes.includes(scope));
}
const GAME_PREVIEW_PLAYERS = [
    {
        id: "you",
        name: "Alex Morgan (you)",
        group: "Your group"
    },
    {
        id: "sam",
        name: "Sam Parker",
        group: "Your group"
    },
    {
        id: "jordan",
        name: "Jordan Reed",
        group: "Your group"
    },
    {
        id: "casey",
        name: "Casey Brooks",
        group: "Your group"
    },
    {
        id: "riley",
        name: "Riley Quinn",
        group: "Another group"
    },
    {
        id: "avery",
        name: "Avery Lane",
        group: "Another group"
    },
    {
        id: "taylor",
        name: "Taylor Ellis",
        group: "Another group"
    },
    {
        id: "jamie",
        name: "Jamie Rowan",
        group: "Another group"
    }
];
const GAME_PREVIEW_ROUNDS_PLAYED = 0;
const GAME_PREVIEW_ROUNDS = [
    {
        id: "round-1",
        number: 1,
        course: "Maroon Pines",
        date: "Apr 16, 2027"
    },
    {
        id: "round-2",
        number: 2,
        course: "Gold Dunes",
        date: "Apr 17, 2027"
    },
    {
        id: "round-3",
        number: 3,
        course: "Weekend Links",
        date: "Apr 18, 2027"
    }
];
}),
"[project]/lib/platform/golfTripNavigation.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/** Shared navigation vocabulary for the trip UI and development page shortcuts. */ __turbopack_context__.s([
    "GOLF_TRIP_SECTIONS",
    ()=>GOLF_TRIP_SECTIONS,
    "GOLF_TRIP_TABS",
    ()=>GOLF_TRIP_TABS,
    "golfSections",
    ()=>golfSections
]);
const GOLF_TRIP_TABS = [
    "Home",
    "Golf",
    "Venue",
    "Itinerary"
];
const GOLF_TRIP_SECTIONS = [
    "Overview",
    "Competition",
    "Games",
    "Stats",
    "Predict"
];
function golfSections(structure, stats = false, predict = false) {
    const withPredict = (list)=>predict ? [
            ...list,
            {
                id: "Predict",
                label: "Predict"
            }
        ] : list;
    const { individual, team } = structure;
    const statsTab = stats ? [
        {
            id: "Stats",
            label: "Stats"
        }
    ] : [];
    if (!individual && !team) return withPredict([
        {
            id: "Overview",
            label: "Overview"
        },
        {
            id: "Games",
            label: "Games"
        },
        {
            id: "Stats",
            label: "Stats"
        }
    ]);
    // Individual only: the same as no competition, with Overview called Board (owner 2026-11-13, was Leaderboard).
    if (individual && !team) return withPredict([
        {
            id: "Overview",
            label: "Board"
        },
        {
            id: "Games",
            label: "Games"
        },
        {
            id: "Stats",
            label: "Stats"
        }
    ]);
    // Team only: Overview (the tee sheet) and Match (the matchups), then Games · Stats.
    if (team && !individual) return withPredict([
        {
            id: "Overview",
            label: "Overview"
        },
        {
            id: "Competition",
            label: "Match"
        },
        {
            id: "Games",
            label: "Games"
        },
        {
            id: "Stats",
            label: "Stats"
        }
    ]);
    return withPredict([
        ...individual ? [
            {
                id: "Overview",
                label: "Board"
            }
        ] : [],
        ...team ? [
            {
                id: "Competition",
                label: "Matches"
            }
        ] : [],
        {
            id: "Games",
            label: "Games"
        },
        ...statsTab
    ]);
}
}),
"[project]/lib/platform/golfTripPreviewFixture.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2026$2d$palm$2d$springs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/2026-palm-springs.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/formats.ts [app-rsc] (ecmascript)");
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
const GOLF_TRIP_PREVIEW_DRAFT = tournamentTripDraftFromTournament(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2026$2d$palm$2d$springs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["palmSprings2026"]);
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
    formatDef: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["FORMATS"].Singles,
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
    formatDef: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["FORMATS"].Fourball,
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
    formatDef: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["FORMATS"].Foursome,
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
    formatDef: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["FORMATS"].Scramble,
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
    formatDef: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["FORMATS"].Stableford,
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
        formatDef: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["FORMATS"].BestBall
    },
    shamble: {
        ...GOLF_MATCH_PREVIEW_SCRAMBLE,
        format: "Shamble",
        formatDef: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["FORMATS"].Shamble
    },
    chapman: {
        ...GOLF_MATCH_PREVIEW_FOURSOME,
        format: "Chapman",
        formatDef: {
            ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["FORMATS"].Foursome,
            label: "Chapman",
            description: "Pairs play both tee shots, switch balls for the second shot, then choose one ball and alternate shots."
        }
    },
    singlesstroke: {
        ...GOLF_MATCH_PREVIEW_SINGLES,
        format: "Singles Stroke Play",
        formatDef: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["FORMATS"].SinglesStroke
    },
    custom: {
        ...GOLF_MATCH_PREVIEW_SINGLES,
        format: "Custom Format",
        formatDef: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["FORMATS"].Custom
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
}),
"[project]/lib/platform/liveTv.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * The Maroon Live, Step 4 (project_specs.md, "Feature: The Maroon Live"): TV mode, a BlueGolf-style scrolling
 * leaderboard for a big screen. The shapes the board draws and the small rules it follows. Pure, no React.
 */ __turbopack_context__.s([
    "TV_PHASES",
    ()=>TV_PHASES,
    "TV_PHASE_WORD",
    ()=>TV_PHASE_WORD,
    "isTvPhase",
    ()=>isTvPhase,
    "isTvShow",
    ()=>isTvShow,
    "pointsText",
    ()=>pointsText,
    "toParText",
    ()=>toParText,
    "tvBoards",
    ()=>tvBoards,
    "tvSideScore",
    ()=>tvSideScore
]);
const TV_PHASES = [
    "before",
    "live",
    "between",
    "final"
];
const isTvPhase = (value)=>TV_PHASES.includes(value);
const TV_PHASE_WORD = {
    before: "Upcoming",
    live: "Live",
    between: "Up next",
    final: "Final"
};
function tvSideScore(row, side) {
    if (!row.score) return "";
    return row.leader === null ? row.score : row.leader === side ? row.score : "";
}
function toParText(value) {
    if (value == null) return "–";
    return value === 0 ? "E" : value > 0 ? `+${value}` : String(value);
}
function tvBoards(data, show) {
    const has = {
        individual: Boolean(data.individual?.length),
        match: Boolean(data.match)
    };
    const wanted = show === "both" ? [
        "individual",
        "match"
    ] : [
        show
    ];
    const boards = wanted.filter((board)=>has[board]);
    return boards.length ? boards : [
        "individual",
        "match"
    ].filter((board)=>has[board]);
}
const isTvShow = (value)=>value === "individual" || value === "match" || value === "both";
function pointsText(points) {
    const whole = Math.floor(points);
    return points - whole === 0.5 ? `${whole || ""}½` : String(points);
}
}),
"[project]/lib/platform/matchSelection.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "applySelection",
    ()=>applySelection,
    "catchUpSelection",
    ()=>catchUpSelection,
    "mayActFor",
    ()=>mayActFor,
    "responseTurn",
    ()=>responseTurn,
    "selectionMinutes",
    ()=>selectionMinutes,
    "selectionResponse",
    ()=>selectionResponse,
    "selectionResults",
    ()=>selectionResults,
    "selectionStartError",
    ()=>selectionStartError,
    "selectionStateFromJson",
    ()=>selectionStateFromJson,
    "visibleSpots",
    ()=>visibleSpots
]);
/**
 * Match Selection, saved and final (project_specs.md "Match Selection: rebuilt room, captains, saved and final").
 * The one place that runs a round's selection: who may act, whose turn it is, the timers, what each person may see, and
 * when the round is done. The server route, the Match Selection Room and the simulator's Mock match selection all use it,
 * so they always agree. Pure: no React, no database. Time comes in as `now` (ms); randomness as `random`.
 *
 * Owner decisions (2026-11-12): each team's captain sets their own team (the organizer can step in for either team);
 * Response groups are shown to the other team once submitted; Ranks stay hidden from the other team until locked;
 * nothing can be undone once submitted / revealed.
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/teamDraft.ts [app-rsc] (ecmascript)");
;
const selectionMinutes = (value)=>Number.isInteger(value) && value >= 1 && value <= 120 ? value : 10;
const iso = (ms)=>new Date(ms).toISOString();
const sideName = (team)=>`Team ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["teamLetter"])(team)}`;
const total = (round)=>round.matches * round.perSide;
function responseTurn(round, spots) {
    for(let match = 0; match < round.matches; match++){
        const order = match % 2 ? [
            1,
            0
        ] : [
            0,
            1
        ];
        for (const [index, team] of order.entries()){
            if (spots.filter((spot)=>spot.match === match && spot.team === team && spot.submitted).length < round.perSide) return {
                match,
                team,
                opening: index === 0
            };
        }
    }
    return null;
}
function selectionStartError(round, rosters) {
    if (!round.matches) return "This round has no matches to set.";
    for (const team of [
        0,
        1
    ])if (rosters[team].length < total(round)) return `${sideName(team)} needs ${total(round)} players for this round (it has ${rosters[team].length}).`;
    return null;
}
const mayActFor = (viewer, team)=>viewer.isOrganizer || viewer.captainOf === team;
const shuffle = (ids, random)=>{
    const list = [
        ...ids
    ];
    for(let index = list.length - 1; index > 0; index--){
        const other = Math.floor(random() * (index + 1));
        [list[index], list[other]] = [
            list[other],
            list[index]
        ];
    }
    return list;
};
const done = (round, spots)=>spots.filter((spot)=>spot.submitted).length >= total(round) * 2;
/** Fill a team's empty spots (in the given matches) at random from its players not yet placed; keeps what's there. */ function fillEmpty(round, rosters, spots, team, matches, at, random) {
    const used = new Set(spots.filter((spot)=>spot.team === team).map((spot)=>spot.profileId));
    const pool = shuffle(rosters[team].filter((id)=>!used.has(id)), random);
    const added = [];
    for (const match of matches)for(let slot = 0; slot < round.perSide; slot++){
        if (!spots.some((spot)=>spot.match === match && spot.team === team && spot.slot === slot) && pool.length) added.push({
            match,
            team,
            slot,
            profileId: pool.shift(),
            placedBy: null,
            placedAt: at,
            submitted: false
        });
    }
    return [
        ...spots,
        ...added
    ];
}
function catchUpSelection(round, rosters, state, now, random = Math.random) {
    let next = state;
    const events = [];
    if (next.completedAt || !next.deadline) return {
        state: next,
        events
    };
    if (round.type === "Response") {
        for(let guard = 0; guard < round.matches * 2 + 2 && next.deadline && Date.parse(next.deadline) <= now; guard++){
            const turn = responseTurn(round, next.spots);
            if (!turn) break;
            const at = next.deadline;
            const filled = fillEmpty(round, rosters, next.spots, turn.team, [
                turn.match
            ], at, random).map((spot)=>spot.match === turn.match && spot.team === turn.team ? {
                    ...spot,
                    submitted: true
                } : spot);
            events.push({
                who: "Timer",
                text: `${sideName(turn.team)}'s time ran out — Match ${turn.match + 1} filled at random and submitted`,
                ok: true
            });
            const following = responseTurn(round, filled);
            next = {
                ...next,
                spots: filled,
                deadline: following ? iso(Date.parse(at) + selectionMinutes(following.opening ? round.putForwardMinutes : round.responseMinutes) * 60000) : null
            };
        }
    } else if (round.type === "Ranks" && Date.parse(next.deadline) <= now) {
        const matches = Array.from({
            length: round.matches
        }, (_, match)=>match);
        let spots = fillEmpty(round, rosters, next.spots, 0, matches, next.deadline, random);
        spots = fillEmpty(round, rosters, spots, 1, matches, next.deadline, random).map((spot)=>({
                ...spot,
                submitted: true
            }));
        events.push({
            who: "Timer",
            text: "Ranking time ran out — empty spots filled at random, both teams' ranks revealed",
            ok: true
        });
        next = {
            ...next,
            spots,
            deadline: null,
            locked: [
                next.locked[0] ?? next.deadline,
                next.locked[1] ?? next.deadline
            ]
        };
    }
    if (!next.completedAt && done(round, next.spots)) next = {
        ...next,
        completedAt: iso(now),
        deadline: null
    };
    return {
        state: next,
        events
    };
}
function applySelection(round, rosters, state, viewer, input, now, random = Math.random) {
    const refuse = (error)=>({
            state,
            error,
            event: ""
        });
    const at = iso(now);
    if (input.action === "reset") {
        if (!viewer.isOrganizer) return refuse("Only the organizer can reset match selection.");
        if (state?.confirmedAt) return refuse("Confirmed matches cannot be reset here.");
        return {
            state: null,
            error: null,
            event: "Reset match selection; organizer must start again"
        };
    }
    if (input.action === "confirm") {
        if (!viewer.isOrganizer) return refuse("Only the organizer can confirm selections.");
        if (!state?.completedAt || !done(round, state.spots)) return refuse("Complete every selection first.");
        if (state.confirmedAt) return refuse("Selections are already confirmed.");
        return {
            state: {
                ...state,
                confirmedAt: at
            },
            error: null,
            event: "Confirmed selections"
        };
    }
    if (input.action === "start" || input.action === "randomize") {
        if (!viewer.isOrganizer) return refuse(input.action === "start" ? "Only the organizer can start match selection." : "Only the organizer can randomize the matches.");
        if (state) return refuse(state.completedAt ? "This round's matches are already set." : "Match selection has already started.");
        const problem = selectionStartError(round, rosters);
        if (problem) return refuse(problem);
        if (round.type === "Randomized" ? input.action !== "randomize" : input.action !== "start") return refuse(round.type === "Randomized" ? "Randomized rounds are drawn with Randomize." : "Start match selection first.");
        if (round.type === "Randomized") {
            const spots = [
                0,
                1
            ].flatMap((team)=>shuffle(rosters[team], random).slice(0, total(round)).map((profileId, index)=>({
                        match: Math.floor(index / round.perSide),
                        team,
                        slot: index % round.perSide,
                        profileId,
                        placedBy: viewer.profileId,
                        placedAt: at,
                        submitted: true
                    })));
            return {
                state: {
                    startedAt: at,
                    deadline: null,
                    locked: [
                        at,
                        at
                    ],
                    completedAt: at,
                    confirmedAt: null,
                    spots
                },
                error: null,
                event: "Randomized the matches"
            };
        }
        const minutes = round.type === "Ranks" ? selectionMinutes(round.rankMinutes) : selectionMinutes(round.putForwardMinutes);
        return {
            state: {
                startedAt: at,
                deadline: iso(now + minutes * 60000),
                locked: [
                    null,
                    null
                ],
                completedAt: null,
                confirmedAt: null,
                spots: []
            },
            error: null,
            event: `Started match selection (${round.type})`
        };
    }
    if (!state) return refuse("Match selection hasn't started yet.");
    if (state.completedAt) return refuse("This round's matches are already set.");
    if (input.action === "place" || input.action === "remove") {
        const { match, team, slot } = input;
        if (![
            0,
            1
        ].includes(team) || !Number.isInteger(match) || match < 0 || match >= round.matches || !Number.isInteger(slot) || slot < 0 || slot >= round.perSide) return refuse("That spot doesn't exist.");
        if (!mayActFor(viewer, team)) return refuse(`Only ${sideName(team)}'s captain (or the organizer) can set ${sideName(team)}.`);
        if (round.type === "Response") {
            const turn = responseTurn(round, state.spots);
            if (!turn || turn.match !== match || turn.team !== team) return refuse(turn ? `It's ${sideName(turn.team)}'s turn on Match ${turn.match + 1}.` : "Every match is set.");
        }
        if (round.type === "Ranks" && state.locked[team]) return refuse(`${sideName(team)} has locked in its ranks.`);
        const current = state.spots.find((spot)=>spot.match === match && spot.team === team && spot.slot === slot);
        if (current?.submitted) return refuse("That spot is already final.");
        if (input.action === "remove") {
            if (!current) return refuse("That spot is empty.");
            return {
                state: {
                    ...state,
                    spots: state.spots.filter((spot)=>spot !== current)
                },
                error: null,
                event: `Cleared ${sideName(team)} Match ${match + 1}`
            };
        }
        if (!rosters[team].includes(input.player)) return refuse(`That player isn't on ${sideName(team)}.`);
        const elsewhere = state.spots.find((spot)=>spot.profileId === input.player);
        if (elsewhere?.submitted) return refuse("That player is already in a match.");
        // Moving a player within their own team (not final yet) is fine: they leave their old spot.
        const spots = [
            ...state.spots.filter((spot)=>spot !== current && spot !== elsewhere),
            {
                match,
                team,
                slot,
                profileId: input.player,
                placedBy: viewer.profileId,
                placedAt: at,
                submitted: false
            }
        ];
        return {
            state: {
                ...state,
                spots
            },
            error: null,
            event: `${round.type === "Ranks" ? "Ranked" : "Placed"} a player for ${sideName(team)} · ${round.type === "Ranks" ? "Rank" : "Match"} ${match + 1}`
        };
    }
    if (input.action === "submit") {
        if (round.type !== "Response") return refuse("Only Response rounds submit groups.");
        const turn = responseTurn(round, state.spots);
        if (!turn) return refuse("Every match is set.");
        if (!mayActFor(viewer, turn.team)) return refuse(`It's ${sideName(turn.team)}'s turn.`);
        const group = state.spots.filter((spot)=>spot.match === turn.match && spot.team === turn.team);
        if (group.length < round.perSide) return refuse(round.perSide === 1 ? "Choose a player first." : `Choose ${round.perSide} players first.`);
        const spots = state.spots.map((spot)=>spot.match === turn.match && spot.team === turn.team ? {
                ...spot,
                submitted: true
            } : spot);
        const following = responseTurn(round, spots);
        const completedAt = following ? null : at;
        return {
            state: {
                ...state,
                spots,
                completedAt,
                deadline: following ? iso(now + selectionMinutes(following.opening ? round.putForwardMinutes : round.responseMinutes) * 60000) : null
            },
            error: null,
            event: `${sideName(turn.team)} ${turn.opening ? "put forward" : "responded"} on Match ${turn.match + 1}`
        };
    }
    // Lock in ranks.
    if (round.type !== "Ranks") return refuse("Only Ranks rounds lock in.");
    if (!mayActFor(viewer, input.team)) return refuse(`Only ${sideName(input.team)}'s captain (or the organizer) can lock in ${sideName(input.team)}.`);
    if (state.locked[input.team]) return refuse(`${sideName(input.team)} has already locked in.`);
    if (state.spots.filter((spot)=>spot.team === input.team).length < total(round)) return refuse("Rank every spot first.");
    const locked = input.team === 0 ? [
        at,
        state.locked[1]
    ] : [
        state.locked[0],
        at
    ];
    const reveal = !!(locked[0] && locked[1]);
    return {
        state: {
            ...state,
            locked,
            spots: reveal ? state.spots.map((spot)=>({
                    ...spot,
                    submitted: true
                })) : state.spots,
            deadline: reveal ? null : state.deadline,
            completedAt: reveal ? at : null
        },
        error: null,
        event: `${sideName(input.team)} locked in its ranks${reveal ? " — both revealed" : ""}`
    };
}
function visibleSpots(state, viewer) {
    return (state?.spots ?? []).map((full)=>{
        const spot = {
            match: full.match,
            team: full.team,
            slot: full.slot,
            placedAt: full.placedAt,
            submitted: full.submitted
        };
        const mine = viewer.isOrganizer || viewer.team === full.team || viewer.captainOf === full.team;
        return mine || full.submitted ? {
            ...spot,
            profileId: full.profileId,
            hidden: false
        } : {
            ...spot,
            profileId: null,
            hidden: true
        };
    });
}
function selectionResults(round, state) {
    return Array.from({
        length: round.matches
    }, (_, match)=>({
            a: state.spots.filter((spot)=>spot.match === match && spot.team === 0).sort((x, y)=>x.slot - y.slot).map((spot)=>spot.profileId),
            b: state.spots.filter((spot)=>spot.match === match && spot.team === 1).sort((x, y)=>x.slot - y.slot).map((spot)=>spot.profileId)
        }));
}
function selectionResponse(input) {
    const { round, state } = input;
    return {
        round: input.round,
        members: input.members,
        rosters: input.rosters,
        captains: input.captains,
        teamNames: input.teamNames,
        started: !!state,
        completed: !!state?.completedAt,
        confirmed: !!state?.confirmedAt,
        deadline: state?.deadline ?? null,
        locked: [
            !!state?.locked[0],
            !!state?.locked[1]
        ],
        spots: visibleSpots(state, input.viewer),
        turn: round.type === "Response" && state && !state.completedAt ? responseTurn(round, state.spots) : null,
        viewer: input.viewer,
        startError: selectionStartError(round, input.rosters),
        now: iso(input.now)
    };
}
function selectionStateFromJson(value) {
    if (!value || typeof value !== "object") return null;
    const raw = value;
    const text = (item)=>typeof item === "string" ? item : null;
    if (!text(raw.startedAt)) return null;
    const locked = Array.isArray(raw.locked) ? raw.locked : [];
    const spots = Array.isArray(raw.spots) ? raw.spots.flatMap((item)=>{
        const spot = item;
        return Number.isInteger(spot.match) && (spot.team === 0 || spot.team === 1) && Number.isInteger(spot.slot) && typeof spot.profileId === "string" ? [
            {
                match: spot.match,
                team: spot.team,
                slot: spot.slot,
                profileId: spot.profileId,
                placedBy: text(spot.placedBy),
                placedAt: text(spot.placedAt) ?? "",
                submitted: spot.submitted === true
            }
        ] : [];
    }) : [];
    return {
        startedAt: raw.startedAt,
        deadline: text(raw.deadline),
        locked: [
            text(locked[0]),
            text(locked[1])
        ],
        completedAt: text(raw.completedAt),
        confirmedAt: "confirmedAt" in raw ? text(raw.confirmedAt) : text(raw.completedAt),
        spots
    };
}
}),
"[project]/lib/platform/personalRound.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ALL_STATS",
    ()=>ALL_STATS,
    "NO_STATS",
    ()=>NO_STATS,
    "STAT_TYPES",
    ()=>STAT_TYPES,
    "customCourse",
    ()=>customCourse,
    "holeRange",
    ()=>holeRange,
    "personalRound",
    ()=>personalRound,
    "playOrder",
    ()=>playOrder,
    "roundStats",
    ()=>roundStats,
    "scoringCourse",
    ()=>scoringCourse,
    "trackedStats",
    ()=>trackedStats
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRounds$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/playerRounds.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/roundGames.ts [app-rsc] (ecmascript)");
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
const STAT_TYPES = [
    {
        id: "putts",
        label: "Putts"
    },
    {
        id: "fairways",
        label: "Fairways"
    },
    {
        id: "greens",
        label: "Greens in regulation"
    },
    {
        id: "penalties",
        label: "Penalties"
    }
];
const ALL_STATS = {
    putts: true,
    fairways: true,
    greens: true,
    penalties: true
};
const NO_STATS = {
    putts: false,
    fairways: false,
    greens: false,
    penalties: false
};
function trackedStats(stats) {
    return stats === true ? ALL_STATS : stats === false ? NO_STATS : stats;
}
function roundStats(setup) {
    return setup.stats ? setup.statsTracked ?? ALL_STATS : NO_STATS;
}
function playOrder(range, startHole) {
    const holes = Array.from({
        length: range[1] - range[0]
    }, (_, i)=>range[0] + i);
    if (startHole !== 10 || range[0] !== 0 || range[1] !== 18) return holes;
    return [
        ...holes.slice(9),
        ...holes.slice(0, 9)
    ];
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
    const tracked = roundStats(setup);
    const holes = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRounds$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["holesFromCard"])({
        strokes: slice(card.strokes),
        putts: tracked.putts ? slice(card.putts) : slice(card.putts).map(()=>null),
        fairways: tracked.fairways ? slice(card.fairways) : slice(card.fairways).map(()=>null),
        greens: tracked.greens ? slice(card.greens) : slice(card.greens).map(()=>null),
        ...tracked.penalties && card.penalties ? {
            penalties: slice(card.penalties)
        } : {}
    }, slice(setup.course.par)).map((hole, i)=>({
            ...hole,
            number: start + i + 1
        }));
    const round = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRounds$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["buildPlayerRound"])({
        id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRounds$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["playerRoundId"])("personal", profileId, startedAt),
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
        format: setup.game ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["gameDef"])(setup.game.id).name : "Stroke Play",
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
}),
"[project]/lib/platform/playerRounds.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "buildPlayerRound",
    ()=>buildPlayerRound,
    "cardFromHoles",
    ()=>cardFromHoles,
    "countingDifferentials",
    ()=>countingDifferentials,
    "handicapEligibility",
    ()=>handicapEligibility,
    "handicapSummary",
    ()=>handicapSummary,
    "holesFromCard",
    ()=>holesFromCard,
    "nineHolePairs",
    ()=>nineHolePairs,
    "nineHoleQualifies",
    ()=>nineHoleQualifies,
    "personalRoundSourceKey",
    ()=>personalRoundSourceKey,
    "playerRoundId",
    ()=>playerRoundId,
    "tournamentRoundSourceKey",
    ()=>tournamentRoundSourceKey,
    "tripRoundSourceKey",
    ()=>tripRoundSourceKey
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/whs.ts [app-rsc] (ecmascript)");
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
    // A 9 on its own isn't a handicap round: it counts when combined with another 9 (nineHolePairs).
    if (round.holesPlayed === 9) return {
        counts: false,
        reason: "9 holes: counts when combined with another 9"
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
        differential: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["calculateDifferential"])(round.total, tee.rating, tee.slope)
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
function nineHoleQualifies(round) {
    if (round.holesPlayed !== 9 || round.removedFromProfile || round.enteredBy === "organizer" || TEAM_FORMAT.test(round.format) || round.holes.length !== 9) return false;
    const { tee } = round;
    return Boolean(tee && tee.rating !== null && tee.slope !== null && tee.slope >= 55 && tee.slope <= 155);
}
/** A 9-hole course rating: courses list an 18-hole rating, so half of it (a rating under 50 is already a 9-hole one). */ const nineRating = (rating)=>rating < 50 ? rating : rating / 2;
function nineHolePairs(rounds) {
    const nines = rounds.filter(nineHoleQualifies).sort((a, b)=>a.datePlayed.localeCompare(b.datePlayed) || a.id.localeCompare(b.id));
    const pairs = new Map();
    for(let i = 0; i < nines.length; i += 2){
        const first = nines[i], second = nines[i + 1];
        if (!second) {
            pairs.set(first.id, "waiting");
            break;
        }
        const rating = nineRating(first.tee.rating) + nineRating(second.tee.rating);
        const slope = Math.round((first.tee.slope + second.tee.slope) / 2);
        const differential = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["calculateDifferential"])(first.total + second.total, rating, slope);
        pairs.set(first.id, {
            differential,
            with: second.id,
            datePlayed: second.datePlayed
        });
        pairs.set(second.id, {
            differential,
            with: first.id,
            datePlayed: second.datePlayed
        });
    }
    return pairs;
}
function countingDifferentials(rounds) {
    const eighteens = rounds.filter((round)=>!round.removedFromProfile && round.countsForHandicap && round.differential !== null).map((round)=>({
            date: round.datePlayed,
            id: round.id,
            differential: round.differential
        }));
    const combined = [];
    for (const [id, pair] of nineHolePairs(rounds))if (pair !== "waiting" && id < pair.with) combined.push({
        date: pair.datePlayed,
        id,
        differential: pair.differential
    });
    return [
        ...eighteens,
        ...combined
    ].sort((a, b)=>b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).map((d)=>d.differential);
}
function handicapSummary(rounds) {
    const newestFirst = countingDifferentials(rounds);
    return {
        index: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["calculateHandicapIndex"])(newestFirst.slice(0, 20)),
        lowIndex: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["calculateLowIndex"])([
            ...newestFirst
        ].reverse()),
        counting: newestFirst.length
    };
}
}),
"[project]/lib/platform/playerRoundsPrivacy.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/** Settings → Privacy. Private: only you see your Rounds; people you play with still see your handicap index (games need it). */ __turbopack_context__.s([
    "DEFAULT_ROUNDS_VISIBILITY",
    ()=>DEFAULT_ROUNDS_VISIBILITY,
    "profileAccess",
    ()=>profileAccess,
    "roundsVisibilityFromBody",
    ()=>roundsVisibilityFromBody
]);
const DEFAULT_ROUNDS_VISIBILITY = "private";
function profileAccess({ viewerId, ownerId, visibility, playTogether }) {
    if (viewerId === ownerId || visibility === "public") return {
        rounds: true,
        handicapIndex: true
    };
    return {
        rounds: false,
        handicapIndex: playTogether
    };
}
function roundsVisibilityFromBody(body) {
    const value = body && typeof body === "object" ? body.visibility : undefined;
    return value === "public" || value === "private" ? value : null;
}
}),
"[project]/lib/platform/roundGames.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Play a round → games. Plain scoring rules for every game a group can play, so they're easy to test.
 * Players are indexes into the group (0 = the scorekeeper). Holes are 0-based; only holes in `range` are played.
 * A hole counts once every player has a score on it (`null` = not played yet).
 *
 * Points games use one model: when a side wins a hole, each winner takes 1 point from each loser (so points add up to
 * zero across the group). "Birdies double points" doubles a hole's points when the winning score is birdie or better;
 * "Eagles triple" triples them for eagle or better.
 *
 * Stakes (Play a round, owner request 2026-11-21): with `stake` set, each standing also shows money up / down, always
 * adding up to zero across the group — points / skins / strokes are settled between every pair of players. Money is
 * only shown; nothing is paid in the app.
 */ __turbopack_context__.s([
    "GAMES",
    ()=>GAMES,
    "courseHandicap",
    ()=>courseHandicap,
    "gameDef",
    ()=>gameDef,
    "gamesFor",
    ()=>gamesFor,
    "moneyByHole",
    ()=>moneyByHole,
    "pairwiseMoney",
    ()=>pairwiseMoney,
    "scoreGame",
    ()=>scoreGame,
    "sixesTeams",
    ()=>sixesTeams,
    "stakeUnit",
    ()=>stakeUnit,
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
function stakeUnit(id) {
    if (id === "skins") return "skin";
    if (id === "stroke" || id === "bestball" || id === "scramble" || id === "shamble" || id === "alternate" || id === "chapman") return "stroke";
    if (id === "match" || id === "nassau") return "match";
    if (id === "snake") return "player";
    return "point";
}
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
function courseHandicap(index, course, range, allowance = 100) {
    const par = course.par.reduce((sum, p)=>sum + p, 0);
    const full = course.rating != null && course.slope != null ? index * course.slope / 113 + (course.rating - par) : index;
    return Math.round((range[1] - range[0] === 9 ? full / 2 : full) * allowance / 100);
}
const pairwiseMoney = (counts, stake)=>counts.map((c)=>stake * counts.reduce((sum, other)=>sum + (c - other), 0));
const withMoney = (standings, money, order)=>money ? standings.map((s, i)=>({
            ...s,
            money: money[order[i]]
        })) : standings;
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
    const received = players.map((p)=>config.net && p.handicap != null ? strokesReceived(courseHandicap(p.handicap, course, range, config.allowance ?? 100), course, range) : new Array(course.par.length).fill(0));
    const holes = Array.from({
        length: range[1] - range[0]
    }, (_, i)=>range[0] + i).filter((h)=>strokes.every((row)=>row[h] != null));
    const score = (p, h)=>strokes[p][h] - received[p][h];
    const teams = config.teams ?? players.map((_, i)=>i < n / 2 ? 0 : 1);
    const side = (t)=>players.map((_, i)=>i).filter((i)=>teams[i] === t);
    const sideName = (members)=>members.map((i)=>players[i].name).join(" & ");
    const best = (members, h)=>lowest(members.map((p)=>score(p, h)));
    // A hole's multiplier: eagles triple / birdies double for the winning score, times 2 when the hole was doubled mid-round.
    const birdie = (value, h)=>(config.eaglesTriple && value <= course.par[h] - 2 ? 3 : config.birdiesDouble && value <= course.par[h] - 1 ? 2 : 1) * (config.doubles && inputs[h]?.doubled ? 2 : 1);
    const stake = config.stake && config.stake > 0 ? config.stake : 0;
    /** Standings sorted best first, each with its $ when there's a stake (`counts` higher = better, settled pairwise). */ const ranked = (title, rows, counts, note)=>{
        const money = stake && counts ? pairwiseMoney(counts, stake) : null;
        const order = rows.map((_, i)=>i).sort((a, b)=>rows[b].rank - rows[a].rank);
        // Rows are players unless the game ranks sides (team formats).
        return {
            title,
            note,
            standings: withMoney(order.map((i)=>rows[i]), money, order),
            ...money && rows.length === n ? {
                playerMoney: money
            } : {}
        };
    };
    const points = new Array(n).fill(0);
    /** Each winner takes `each` points from each loser. */ const pay = (winners, losers, each)=>{
        for (const w of winners)for (const l of losers){
            points[w] += each;
            points[l] -= each;
        }
    };
    // Zero-sum points: each point is already won from someone, so it's worth the stake as it stands.
    const pointStandings = (title, note)=>{
        const order = players.map((_, i)=>i).sort((a, b)=>points[b] - points[a]);
        const money = stake ? points.map((p)=>p * stake) : null;
        return {
            title,
            note,
            standings: withMoney(order.map((i)=>({
                    label: players[i].name,
                    value: signed(points[i]),
                    rank: points[i]
                })), money, order),
            ...money ? {
                playerMoney: money
            } : {}
        };
    };
    const thru = holes.length ? ` · thru ${holes.at(-1) + 1}` : "";
    switch(config.id){
        case "stroke":
            {
                const totals = players.map((_, p)=>holes.reduce((sum, h)=>sum + score(p, h), 0));
                const par = holes.reduce((sum, h)=>sum + course.par[h], 0);
                return ranked(`${def.name}${config.net ? " (net)" : ""}${thru}`, players.map((p, i)=>({
                        label: p.name,
                        value: `${totals[i]} (${totals[i] === par ? "E" : signed(totals[i] - par)})`,
                        rank: -totals[i]
                    })), totals.map((t)=>-t));
            }
        case "stableford":
            {
                const pts = players.map((_, p)=>holes.reduce((sum, h)=>{
                        const diff = score(p, h) - course.par[h];
                        const base = Math.max(0, 2 - diff);
                        return sum + base * birdie(score(p, h), h);
                    }, 0));
                return ranked(`${def.name}${thru}`, players.map((p, i)=>({
                        label: p.name,
                        value: `${pts[i]} pts`,
                        rank: pts[i]
                    })), pts);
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
                // A bet's $ goes to each player on the side that's up (from each player on the other side); all square = nothing.
                const settle = (up, amount, money)=>{
                    if (!amount || up === 0) return;
                    const [win, lose] = up > 0 ? [
                        a,
                        b
                    ] : [
                        b,
                        a
                    ];
                    for (const w of win)for (const l of lose){
                        money[w] += amount;
                        money[l] -= amount;
                    }
                };
                if (config.id === "match") {
                    const m = match(range[0], range[1]);
                    const money = new Array(n).fill(0);
                    settle(m.up, stake, money);
                    const rows = [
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
                    ];
                    return {
                        title: `${def.name}${thru}`,
                        note: m.label,
                        standings: stake ? rows.map((row, i)=>({
                                ...row,
                                money: money[(i === 0 ? a : b)[0]]
                            })) : rows,
                        ...stake ? {
                            playerMoney: money
                        } : {}
                    };
                }
                const full = range[1] - range[0] === 18;
                const segments = full ? [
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
                const amounts = config.nassauStakes ?? [
                    stake,
                    stake,
                    stake
                ];
                const money = new Array(n).fill(0);
                const rows = segments.map(([label, from, to], i)=>{
                    const m = match(from, to);
                    settle(m.up, amounts[i] ?? 0, money);
                    // Presses on the nines: whenever the newest bet in a nine reaches 2 down, another starts on the next hole.
                    const presses = config.autoPress && label !== "Overall" ? pressBets(from, to) : [];
                    presses.forEach((start)=>settle(match(start, to).up, amounts[i] ?? 0, money));
                    return {
                        label,
                        value: presses.length ? `${m.label} · ${presses.length} press${presses.length > 1 ? "es" : ""}` : m.label,
                        rank: 0
                    };
                });
                function pressBets(from, to) {
                    const starts = [];
                    let newest = from;
                    for (const h of holes){
                        if (h < from || h >= to - 1) continue;
                        if (Math.abs(match(newest, h + 1).up) >= 2 && !starts.includes(h + 1)) {
                            starts.push(h + 1);
                            newest = h + 1;
                        }
                    }
                    return starts;
                }
                const totals = stake || config.nassauStakes ? [
                    {
                        label: sideName(a),
                        value: "",
                        rank: money[a[0]],
                        money: money[a[0]]
                    },
                    {
                        label: sideName(b),
                        value: "",
                        rank: money[b[0]],
                        money: money[b[0]]
                    }
                ] : [];
                return {
                    title: `${def.name}${thru}`,
                    standings: [
                        ...rows,
                        ...totals
                    ],
                    ...totals.length ? {
                        playerMoney: money
                    } : {}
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
                return ranked(`${def.name}${thru}`, sides.map((s, i)=>({
                        label: sideName(s),
                        value: String(totals[i]),
                        rank: -totals[i]
                    })), totals.map((t)=>-t));
            }
        case "skins":
            {
                const skins = new Array(n).fill(0);
                let pot = 0;
                for (const h of holes){
                    const scores = players.map((_, p)=>score(p, h));
                    pot = config.carryovers === false ? 1 : pot + 1;
                    const winner = outrightLow(scores);
                    if (winner >= 0) {
                        skins[winner] += pot * birdie(scores[winner], h);
                        pot = 0;
                    }
                }
                return ranked(`${def.name}${thru}`, players.map((p, i)=>({
                        label: p.name,
                        value: `${skins[i]} skin${skins[i] === 1 ? "" : "s"}`,
                        rank: skins[i]
                    })), skins, pot && config.carryovers !== false ? `${pot} skin${pot > 1 ? "s" : ""} carrying over` : undefined);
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
                return ranked(`${def.name}${thru}`, players.map((p, i)=>({
                        label: p.name,
                        value: `${points[i]} pts`,
                        rank: points[i]
                    })), points);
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
                return ranked(`${def.name}${thru}`, players.map((p, i)=>({
                        label: p.name,
                        value: `${points[i]} pts`,
                        rank: points[i]
                    })), points);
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
function moneyByHole(config, players, course, range, strokes, inputs = []) {
    if (!(config.stake || config.nassauStakes)) return null;
    const out = players.map(()=>new Array(course.par.length).fill(null));
    let before = players.map(()=>0);
    for(let h = range[0]; h < range[1]; h++){
        if (strokes.some((row)=>row[h] == null)) continue;
        const upTo = strokes.map((row)=>row.map((value, i)=>i <= h ? value : null));
        const after = scoreGame(config, players, course, range, upTo, inputs).playerMoney;
        if (!after) return null;
        after.forEach((value, p)=>{
            out[p][h] = Math.round((value - before[p]) * 100) / 100;
        });
        before = after;
    }
    return out;
}
}),
"[project]/lib/platform/teamColors.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Team colors the organizer picks from (Competition → Team → Team Color). Each color comes with the colors that go with
 * it, so anything drawn in a team's color stays readable:
 * - `text`: lettering on the team color (white or near-black, whichever reads better).
 * - `secondary`: a softer shade of the color for borders, bars and tints next to it.
 * - `onDark`: the color as it shows on the app's dark maroon (the win % and its bar) — the color itself when it already
 *   stands out there, otherwise lightened just enough to read (navy, black, maroon…).
 */ __turbopack_context__.s([
    "DARK_BACKGROUND",
    ()=>DARK_BACKGROUND,
    "TEAM_COLORS",
    ()=>TEAM_COLORS,
    "contrast",
    ()=>contrast,
    "teamColor",
    ()=>teamColor
]);
const DARK_BACKGROUND = "#240001";
const PALETTE = [
    [
        "maroon",
        "Maroon",
        "#6b1e2a"
    ],
    [
        "red",
        "Red",
        "#c62828"
    ],
    [
        "orange",
        "Orange",
        "#e8710a"
    ],
    [
        "gold",
        "Gold",
        "#d4a62a"
    ],
    [
        "green",
        "Green",
        "#2e7d32"
    ],
    [
        "teal",
        "Teal",
        "#00796b"
    ],
    [
        "navy",
        "Navy",
        "#1a2f5a"
    ],
    [
        "royal",
        "Royal Blue",
        "#1e5bc6"
    ],
    [
        "sky",
        "Sky Blue",
        "#5fa8e0"
    ],
    [
        "purple",
        "Purple",
        "#5e35b1"
    ],
    [
        "black",
        "Black",
        "#1c1c1c"
    ],
    [
        "white",
        "White",
        "#f7f3ea"
    ]
];
const DARK_TEXT = "#1a1a1a";
const LIGHT_TEXT = "#ffffff";
function channels(hex) {
    const value = parseInt(hex.slice(1), 16);
    return [
        value >> 16 & 255,
        value >> 8 & 255,
        value & 255
    ];
}
/** How bright a color looks (WCAG relative luminance, 0 = black, 1 = white). */ function luminance(hex) {
    const [r, g, b] = channels(hex).map((channel)=>{
        const c = channel / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
    const [light, dark] = [
        luminance(a),
        luminance(b)
    ].sort((x, y)=>y - x);
    return (light + 0.05) / (dark + 0.05);
}
/** The color part-way toward white (amount 0–1), as #rrggbb. */ function mix(hex, toward, amount) {
    const from = channels(hex), to = channels(toward);
    return `#${from.map((c, i)=>Math.round(c + (to[i] - c) * amount).toString(16).padStart(2, "0")).join("")}`;
}
const TEAM_COLORS = PALETTE.map(([id, name, base])=>{
    const text = contrast(base, LIGHT_TEXT) >= contrast(base, DARK_TEXT) ? LIGHT_TEXT : DARK_TEXT;
    // Dark colors soften toward white; light ones deepen toward black.
    const secondary = text === LIGHT_TEXT ? mix(base, "#ffffff", 0.45) : mix(base, "#000000", 0.25);
    let onDark = base;
    for(let amount = 0.05; contrast(onDark, DARK_BACKGROUND) < 4.5 && amount <= 1; amount += 0.05)onDark = mix(base, "#ffffff", amount);
    return {
        id,
        name,
        base,
        text,
        secondary,
        onDark
    };
});
function teamColor(id) {
    return TEAM_COLORS.find((color)=>color.id === id);
}
}),
"[project]/lib/platform/teamDraft.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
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
    ()=>ordinal,
    "teamCountError",
    ()=>teamCountError,
    "teamDraftCapacity",
    ()=>teamDraftCapacity,
    "teamDraftSize",
    ()=>teamDraftSize,
    "teamDraftTeamCount",
    ()=>teamDraftTeamCount,
    "teamDraftTurn",
    ()=>teamDraftTurn,
    "teamLetter",
    ()=>teamLetter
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
function teamDraftSize(teamType) {
    return ({
        Pairs: 2,
        "3-Ball": 3,
        "4-Ball": 4
    })[teamType ?? ""] ?? null;
}
function teamCountError(teamType, players) {
    const type = teamType || "2 Teams";
    const size = teamDraftSize(type);
    const step = size ?? 2;
    if (players % step !== 0) return size ? `${type} needs players in multiples of ${size} (you have ${players}). Add or remove a player first.` : `2 Teams needs an even number of players (you have ${players}). Add or remove a player first.`;
    if (players < step * 2) return `${type} needs at least ${step * 2} players (you have ${players}).`;
    return null;
}
function teamDraftCapacity(teamType, players) {
    return teamDraftSize(teamType) ?? (players % 2 === 0 && players > 0 ? players / 2 : Infinity);
}
function teamDraftTeamCount(teamType, players) {
    const size = teamDraftSize(teamType);
    return size ? Math.max(1, Math.floor(players / size)) : 2;
}
const teamLetter = (team)=>String.fromCharCode(65 + team);
function teamDraftTurn(order, counts, start, capacity) {
    const teams = counts.length;
    if (!teams || counts.every((count)=>count >= capacity)) return null;
    const teamAt = (step)=>{
        const round = Math.floor(step / teams), place = step % teams;
        return order === "Snake" && round % 2 ? teams - 1 - place : place;
    };
    const made = Math.max(0, counts.reduce((sum, count)=>sum + count, 0) - start.reduce((sum, count)=>sum + count, 0));
    // Replay the picks made so far (skipping teams that would already be full), then find the next team with room.
    const replay = [
        ...start
    ];
    let step = 0;
    for(let done = 0; done < made && step < made * teams + teams * 2; step++){
        const team = teamAt(step);
        if (replay[team] < capacity) {
            replay[team]++;
            done++;
        }
    }
    for(let look = 0; look < teams * 2; look++, step++)if (counts[teamAt(step)] < capacity) return teamAt(step);
    return counts.findIndex((count)=>count < capacity);
}
}),
"[project]/lib/platform/teamDraftPicks.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "draftBoardFor",
    ()=>draftBoardFor,
    "draftCaptainsFor",
    ()=>draftCaptainsFor,
    "draftPickError",
    ()=>draftPickError,
    "draftRoomPlayersFrom",
    ()=>draftRoomPlayersFrom,
    "draftSetupFrom",
    ()=>draftSetupFrom,
    "draftTeamsAsSetup",
    ()=>draftTeamsAsSetup,
    "savedDraftFromJson",
    ()=>savedDraftFromJson,
    "teamDraftRoomState",
    ()=>teamDraftRoomState
]);
/**
 * Saved Team Draft (project_specs.md "Team Draft: picks are saved and final"): the one place that turns a trip's members,
 * captains and saved picks into the draft board — the teams, who is still available, whose turn it is, and whether a pick
 * is allowed. The Draft Room and the server route both use it, so they always agree. Pure: no React, no database.
 *
 * A drafted player belongs to that team for good: there is no undo and no moving. Captains sit in spot 1 of their team.
 * Everyone ends up on a team and every team is the same size (teamCountError): a draft with the wrong number of players
 * can't start.
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/teamDraft.ts [app-rsc] (ecmascript)");
;
function draftCaptainsFor(captains, members, teamCount) {
    const ids = new Set(members.map((member)=>member.profileId));
    const seen = new Set();
    return Array.from({
        length: teamCount
    }, (_, team)=>{
        const id = captains?.[String(team)];
        if (!id || !ids.has(id) || seen.has(id)) return null;
        seen.add(id);
        return id;
    });
}
function draftBoardFor(members, captains, settings, picks) {
    const teamCount = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["teamDraftTeamCount"])(settings.teamType, members.length);
    const capacity = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["teamDraftCapacity"])(settings.teamType, members.length);
    const countError = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["teamCountError"])(settings.teamType, members.length);
    const captainIds = draftCaptainsFor(captains, members, teamCount);
    const ordered = [
        ...picks
    ].sort((a, b)=>a.pickNumber - b.pickNumber);
    const teams = captainIds.map((captain, team)=>[
            ...captain ? [
                captain
            ] : [],
            ...ordered.filter((pick)=>pick.team === team).map((pick)=>pick.profileId)
        ]);
    const taken = new Set(teams.flat());
    const available = members.map((member)=>member.profileId).filter((id)=>!taken.has(id));
    const start = captainIds.map((captain)=>captain ? 1 : 0);
    const turn = available.length ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["teamDraftTurn"])(settings.order, teams.map((team)=>team.length), start, capacity) : null;
    return {
        teamCount,
        capacity,
        teams,
        available,
        turn,
        done: turn === null,
        countError,
        missingCaptains: captainIds.flatMap((captain, team)=>captain ? [] : [
                team
            ])
    };
}
function draftPickError(board, captains, members, input) {
    if (input.settings.method !== "Captain's Picks") return "This draft type doesn't use picks.";
    if (board.countError) return board.countError;
    if (input.completed || board.done || board.turn === null) return "The draft is over.";
    if (!input.started) return "The draft hasn't started yet.";
    if (board.missingCaptains.length) return "Every team needs a captain first (Settings → Players).";
    if (input.pickNumber !== input.picksSoFar + 1) return "That pick was already made.";
    if (!board.available.includes(input.player)) return "That player is already on a team.";
    const captainOfTurn = draftCaptainsFor(captains, members, board.teamCount)[board.turn];
    if (!input.isOrganizer && captainOfTurn !== input.viewer) return "It's not your pick.";
    return null;
}
function draftTeamsAsSetup(board, members) {
    const position = new Map(members.map((member, index)=>[
            member.profileId,
            index
        ]));
    return board.teams.map((team)=>team.map((id)=>position.get(id)).filter((index)=>index !== undefined));
}
function savedDraftFromJson(value) {
    if (!value || typeof value !== "object") return null;
    const raw = value;
    const text = (item)=>typeof item === "string" ? item : null;
    const picks = Array.isArray(raw.picks) ? raw.picks.flatMap((item)=>{
        const p = item;
        return Number.isInteger(p.pickNumber) && typeof p.profileId === "string" && Number.isInteger(p.team) ? [
            {
                pickNumber: p.pickNumber,
                profileId: p.profileId,
                team: p.team,
                pickedBy: text(p.pickedBy) ?? "",
                pickedAt: text(p.pickedAt) ?? ""
            }
        ] : [];
    }) : [];
    return {
        startedAt: text(raw.startedAt),
        completedAt: text(raw.completedAt),
        picks
    };
}
function draftSetupFrom(values) {
    const types = values.localCompetitionType;
    const captains = values.draftCaptains && typeof values.draftCaptains === "object" && !Array.isArray(values.draftCaptains) ? Object.fromEntries(Object.entries(values.draftCaptains).filter(([, id])=>typeof id === "string")) : {};
    return {
        isDraft: values.teamSelection === "Draft",
        settings: {
            teamType: typeof types?.team === "string" ? types.team : "2 Teams",
            order: values.draftType === "Straight" ? "Straight" : "Snake",
            method: values.draftMethod === "Duck Race" ? "Duck Race" : "Captain's Picks"
        },
        captains
    };
}
function draftRoomPlayersFrom(res) {
    const captains = Object.fromEntries(res.captains.flatMap((id, team)=>id ? [
            [
                String(team),
                id
            ]
        ] : []));
    const board = draftBoardFor(res.members, captains, res.settings, res.draft.picks);
    const byId = new Map(res.members.map((member)=>[
            member.profileId,
            member
        ]));
    const placed = board.teams.flatMap((team, teamIndex)=>team.map((id, spot)=>({
                id,
                teamIndex,
                captain: spot === 0 && captains[String(teamIndex)] === id
            })));
    return [
        ...placed,
        ...board.available.map((id)=>({
                id,
                teamIndex: undefined,
                captain: false
            }))
    ].map(({ id, teamIndex, captain })=>{
        const member = byId.get(id);
        return {
            id,
            name: member.name,
            avatarUrl: member.avatarUrl,
            username: member.username,
            ...teamIndex === undefined ? {} : {
                teamIndex,
                captain
            }
        };
    });
}
function teamDraftRoomState(data) {
    const captains = data ? Object.fromEntries(data.captains.flatMap((id, team)=>id ? [
            [
                String(team),
                id
            ]
        ] : [])) : {};
    const board = data ? draftBoardFor(data.members, captains, data.settings, data.draft.picks) : null;
    const ready = !!data && !!board && !board.missingCaptains.length && !board.countError;
    const organizer = !!data?.viewer.isOrganizer;
    const status = !data ? "Loading the draft…" : data.draft.completedAt ? "Draft complete — the teams are saved." : board?.countError ? board.countError : !ready ? organizer ? "Every team needs a captain first (Settings → Players)." : "Waiting for the organizer to set captains." : !data.draft.startedAt ? organizer ? "Tap Start Draft Now when everyone's ready." : "Waiting for the organizer to start the draft." : "";
    return {
        board,
        ready,
        organizer,
        status,
        started: !!data?.draft.startedAt && !data.draft.completedAt,
        completed: !!data?.draft.completedAt,
        canPick: (team)=>ready && (organizer || data.viewer.captainOf === team),
        canStart: ready && organizer
    };
}
}),
"[project]/lib/platform/tournamentHome.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "PAIRINGS_HOLDING",
    ()=>PAIRINGS_HOLDING,
    "PLAY_TABS",
    ()=>PLAY_TABS,
    "PLAY_TAB_LABELS",
    ()=>PLAY_TAB_LABELS,
    "SCORING_HOLDING",
    ()=>SCORING_HOLDING,
    "findYourMatch",
    ()=>findYourMatch,
    "formatPostedAt",
    ()=>formatPostedAt,
    "nextSession",
    ()=>nextSession,
    "parTone",
    ()=>parTone,
    "playPath",
    ()=>playPath,
    "positionLabel",
    ()=>positionLabel,
    "sessionFor",
    ()=>sessionFor,
    "splitFeed",
    ()=>splitFeed,
    "tabPath",
    ()=>tabPath,
    "todayIn",
    ()=>todayIn
]);
function tabPath(basePath, tab) {
    return tab === "home" ? basePath : `${basePath}/${tab}`;
}
function findYourMatch(home) {
    if (!home.yourMatch) return null;
    const match = home.site.matches.find((m)=>m.id === home.yourMatch?.matchId);
    if (!match) return null;
    const onA = match.sideA.players.includes(home.yourMatch.playerId);
    if (!onA && !match.sideB.players.includes(home.yourMatch.playerId)) return null;
    return {
        match,
        mine: onA ? match.sideA : match.sideB,
        theirs: onA ? match.sideB : match.sideA,
        session: sessionFor(home, match.id)
    };
}
function sessionFor(home, matchId) {
    const id = home.matchSessions[matchId];
    return id ? home.site.days.flatMap((d)=>d.sessions).find((s)=>s.id === id) ?? null : null;
}
function positionLabel(position, all) {
    return all.filter((p)=>p === position).length > 1 ? `T${position}` : String(position);
}
function parTone(score) {
    const s = score.trim();
    return s.startsWith("-") ? "under" : s === "E" || s === "0" ? "even" : "over";
}
const PLAY_TABS = [
    "home",
    "matches",
    "leaderboard",
    "players",
    "more"
];
const PLAY_TAB_LABELS = {
    home: "Home",
    matches: "Matches",
    leaderboard: "Leaderboard",
    players: "Players",
    more: "More"
};
function playPath(slug, year, tab = "home") {
    const base = `/play/${encodeURIComponent(slug)}/${year}`;
    return tab === "home" ? base : `${base}/${tab}`;
}
const PAIRINGS_HOLDING = "Pairings have not been posted yet.";
const SCORING_HOLDING = "Scores appear once live scoring opens.";
function todayIn(timezone, now = new Date()) {
    try {
        return new Intl.DateTimeFormat("en-CA", {
            timeZone: timezone,
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).format(now);
    } catch  {
        return now.toISOString().slice(0, 10);
    }
}
function nextSession(days, today) {
    const dated = days.filter((day)=>day.date !== "tbd" && day.sessions.length);
    const upcoming = dated.find((day)=>day.date >= today) ?? days.find((day)=>day.date === "tbd" && day.sessions.length);
    if (upcoming) return {
        state: "upcoming",
        day: upcoming,
        session: upcoming.sessions[0]
    };
    return dated.length ? {
        state: "complete"
    } : {
        state: "none"
    };
}
function splitFeed(feed) {
    return {
        announcements: feed.activity.filter((item)=>item.type === "commissioner_announcement"),
        events: feed.activity.filter((item)=>item.type !== "commissioner_announcement")
    };
}
function formatPostedAt(iso, timezone) {
    const date = new Date(iso);
    if (!iso || Number.isNaN(date.getTime())) return "";
    const format = (timeZone)=>{
        const day = date.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            timeZone
        });
        const time = date.toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
            timeZone
        });
        return `${day} · ${time}`;
    };
    try {
        return format(timezone);
    } catch  {
        return format("UTC");
    }
}
}),
"[project]/lib/profile/initials.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/** A person's initials for their avatar: the first letter of up to two words, or "?" with no name. Shared by the
 *  website and the Expo app (mobile/), so both show the same letters. */ __turbopack_context__.s([
    "initialsFor",
    ()=>initialsFor
]);
function initialsFor(name) {
    const letters = name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((word)=>word[0].toUpperCase());
    return letters.length ? letters.join("") : "?";
}
}),
"[project]/lib/profile/myProfile.ts [app-rsc] (ecmascript) <locals>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "STATS_EVENT",
    ()=>STATS_EVENT,
    "careerStats",
    ()=>careerStats,
    "legacyMaroonYears",
    ()=>legacyMaroonYears,
    "memberSinceLabel",
    ()=>memberSinceLabel,
    "playerFullName",
    ()=>playerFullName,
    "profileDisplayName",
    ()=>profileDisplayName
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$stats$2f$careerColumns$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/stats/careerColumns.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/index.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/index.ts [app-rsc] (ecmascript)");
;
;
;
const filled = (value)=>value && value.trim() ? value.trim() : null;
function profileDisplayName(n) {
    return filled(n.fullName) ?? filled(n.displayName) ?? filled(n.username) ?? filled(n.email?.split("@")[0]) ?? "Golfer";
}
function playerFullName(slotName, staticName) {
    return filled(slotName) ?? filled(staticName);
}
;
function memberSinceLabel(createdAt) {
    if (!createdAt) return null;
    const date = new Date(createdAt);
    if (Number.isNaN(date.getTime())) return null;
    return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC"
    });
}
const onRoster = (names, playerSlug)=>names.some((name)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getPlayerSlug"])(name) === playerSlug);
function legacyMaroonYears(playerSlug, tournaments = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["pastTournaments"]) {
    return tournaments.flatMap((t)=>{
        const team = onRoster(t.roster.maroon, playerSlug) ? "maroon" : onRoster(t.roster.white, playerSlug) ? "white" : null;
        return team ? [
            {
                year: t.year,
                team,
                destination: t.location || null,
                href: `/leaderboard/${t.slug}`
            }
        ] : [];
    }).sort((a, b)=>b.year - a.year);
}
const STATS_EVENT = "The Maroon Tournament";
function careerStats(yearStats) {
    const played = yearStats.filter((y)=>y.stats != null).sort((a, b)=>a.year - b.year);
    if (!played.length) return null;
    return {
        columns: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$stats$2f$careerColumns$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["CAREER_STAT_COLUMNS"].map((c)=>c.label),
        rows: played.map((y)=>({
                year: y.year,
                event: STATS_EVENT,
                values: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$stats$2f$careerColumns$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["CAREER_STAT_COLUMNS"].map((c)=>c.value(y.stats))
            })),
        totals: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$stats$2f$careerColumns$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["CAREER_STAT_COLUMNS"].map((c)=>c.total?.(played.map((y)=>y.stats)) ?? null),
        played
    };
}
}),
"[project]/lib/profile/preferences.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ALLOWANCES",
    ()=>ALLOWANCES,
    "DEFAULT_GOLF_PRESETS",
    ()=>DEFAULT_GOLF_PRESETS,
    "DEFAULT_PREFERENCES",
    ()=>DEFAULT_PREFERENCES,
    "DISTANCE_UNITS",
    ()=>DISTANCE_UNITS,
    "NOTIFICATION_TYPES",
    ()=>NOTIFICATION_TYPES,
    "SCORE_ENTRIES",
    ()=>SCORE_ENTRIES,
    "TEE_CHOICES",
    ()=>TEE_CHOICES,
    "applyPreferenceChange",
    ()=>applyPreferenceChange,
    "golfPresetsFrom",
    ()=>golfPresetsFrom,
    "preferenceChangeFromBody",
    ()=>preferenceChangeFromBody,
    "preferencesFromRow",
    ()=>preferencesFromRow
]);
/**
 * Settings → Notifications and Golf preferences (project_specs.md "Settings redo", 2026-11-19;
 * supabase/profile_preferences.sql). One set per profile. Shared by the screens, the save route and the server.
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$notifications$2f$catalog$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/notifications/catalog.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$theme$2f$colorSchemes$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/theme/colorSchemes.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$personalRound$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/personalRound.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/roundGames.ts [app-rsc] (ecmascript)");
;
;
;
;
const NOTIFICATION_TYPES = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$notifications$2f$catalog$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["NOTIFICATION_SWITCHES"];
const DISTANCE_UNITS = [
    {
        id: "yards",
        label: "Yards"
    },
    {
        id: "meters",
        label: "Meters"
    }
];
const TEE_CHOICES = [
    "Black",
    "Blue",
    "White",
    "Gold",
    "Red",
    "Green"
];
const SCORE_ENTRIES = [
    {
        id: "simple",
        label: "Simple",
        hint: "Strokes only"
    },
    {
        id: "full",
        label: "Full",
        hint: "Strokes, putts, fairways, greens"
    }
];
const DEFAULT_GOLF_PRESETS = {
    holes: "18",
    startHole: 1,
    stats: {
        ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$personalRound$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["ALL_STATS"]
    },
    gameId: "",
    net: false,
    allowance: 100,
    greenies: false,
    longest: false,
    closest: false,
    countForHandicap: true
};
const ALLOWANCES = [
    100,
    90,
    80
];
function golfPresetsFrom(value) {
    const r = record(value) ?? {};
    const d = DEFAULT_GOLF_PRESETS;
    const bool = (v, fallback)=>typeof v === "boolean" ? v : fallback;
    const stats = record(r.stats) ?? {};
    return {
        holes: r.holes === "18" || r.holes === "front" || r.holes === "back" ? r.holes : d.holes,
        startHole: r.startHole === 10 ? 10 : 1,
        stats: Object.fromEntries(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$personalRound$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["STAT_TYPES"].map(({ id })=>[
                id,
                bool(stats[id], d.stats[id])
            ])),
        gameId: typeof r.gameId === "string" && __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["GAMES"].some((g)=>g.id === r.gameId) ? r.gameId : "",
        net: bool(r.net, d.net),
        allowance: ALLOWANCES.includes(r.allowance) ? r.allowance : d.allowance,
        greenies: bool(r.greenies, d.greenies),
        longest: bool(r.longest, d.longest),
        closest: bool(r.closest, d.closest),
        countForHandicap: bool(r.countForHandicap, d.countForHandicap)
    };
}
const DEFAULT_PREFERENCES = {
    notifications: Object.fromEntries(NOTIFICATION_TYPES.map(({ id, email })=>[
            id,
            {
                push: true,
                email
            }
        ])),
    distance: "yards",
    usualTees: "",
    scoreEntry: "simple",
    colorScheme: "maroon",
    golf: DEFAULT_GOLF_PRESETS
};
const record = (v)=>v && typeof v === "object" && !Array.isArray(v) ? v : null;
const isNotificationType = (v)=>NOTIFICATION_TYPES.some((t)=>t.id === v);
function preferencesFromRow(row) {
    const r = record(row) ?? {};
    const saved = record(r.notifications) ?? {};
    const notifications = Object.fromEntries(NOTIFICATION_TYPES.map(({ id })=>{
        const one = record(saved[id]) ?? {};
        const fallback = DEFAULT_PREFERENCES.notifications[id];
        return [
            id,
            {
                push: typeof one.push === "boolean" ? one.push : fallback.push,
                email: typeof one.email === "boolean" ? one.email : fallback.email
            }
        ];
    }));
    const distance = DISTANCE_UNITS.some((d)=>d.id === (r.distance ?? r.distance_unit)) ? r.distance ?? r.distance_unit : DEFAULT_PREFERENCES.distance;
    const tees = r.usualTees ?? r.usual_tees;
    const usualTees = TEE_CHOICES.includes(tees) ? tees : "";
    const scoreEntry = SCORE_ENTRIES.some((s)=>s.id === (r.scoreEntry ?? r.score_entry)) ? r.scoreEntry ?? r.score_entry : DEFAULT_PREFERENCES.scoreEntry;
    return {
        notifications,
        distance,
        usualTees,
        scoreEntry,
        colorScheme: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$theme$2f$colorSchemes$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["colorScheme"])(r.colorScheme ?? r.color_scheme),
        golf: golfPresetsFrom(r.golf ?? r.golf_presets)
    };
}
function preferenceChangeFromBody(body) {
    const r = record(body);
    if (!r) return {
        ok: false,
        error: "Nothing to save."
    };
    if (typeof r.notification === "string") {
        if (!isNotificationType(r.notification) || r.channel !== "push" && r.channel !== "email" || typeof r.on !== "boolean") return {
            ok: false,
            error: "That notification setting isn't one we know."
        };
        return {
            ok: true,
            change: {
                notification: r.notification,
                channel: r.channel,
                on: r.on
            }
        };
    }
    if ("distance" in r) return DISTANCE_UNITS.some((d)=>d.id === r.distance) ? {
        ok: true,
        change: {
            distance: r.distance
        }
    } : {
        ok: false,
        error: "Choose Yards or Meters."
    };
    if ("usualTees" in r) return r.usualTees === "" || TEE_CHOICES.includes(r.usualTees) ? {
        ok: true,
        change: {
            usualTees: r.usualTees
        }
    } : {
        ok: false,
        error: "Choose one of the tee colours."
    };
    if ("scoreEntry" in r) return SCORE_ENTRIES.some((s)=>s.id === r.scoreEntry) ? {
        ok: true,
        change: {
            scoreEntry: r.scoreEntry
        }
    } : {
        ok: false,
        error: "Choose Simple or Full."
    };
    if ("golf" in r) return record(r.golf) ? {
        ok: true,
        change: {
            golf: golfPresetsFrom(r.golf)
        }
    } : {
        ok: false,
        error: "Those golf settings are not valid."
    };
    if ("colorScheme" in r) return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$theme$2f$colorSchemes$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["isColorSchemeId"])(r.colorScheme) ? {
        ok: true,
        change: {
            colorScheme: r.colorScheme
        }
    } : {
        ok: false,
        error: "Choose one of the colour schemes."
    };
    return {
        ok: false,
        error: "Nothing to save."
    };
}
function applyPreferenceChange(prefs, change) {
    if ("notification" in change) return {
        ...prefs,
        notifications: {
            ...prefs.notifications,
            [change.notification]: {
                ...prefs.notifications[change.notification],
                [change.channel]: change.on
            }
        }
    };
    return {
        ...prefs,
        ...change
    };
}
}),
"[project]/lib/profile/profileReadModel.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "LEGACY_TOURNAMENT_NAME",
    ()=>LEGACY_TOURNAMENT_NAME,
    "assembleProfileReadModel",
    ()=>assembleProfileReadModel,
    "buildProfileReadModel",
    ()=>buildProfileReadModel,
    "modernStats",
    ()=>modernStats,
    "profileTournamentsFromJson",
    ()=>profileTournamentsFromJson,
    "profileTripsFromJson",
    ()=>profileTripsFromJson,
    "splitTrips",
    ()=>splitTrips,
    "teamHistory",
    ()=>teamHistory
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/whs.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRounds$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/playerRounds.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRoundsPrivacy$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/playerRoundsPrivacy.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$tournamentHome$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/tournamentHome.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$myProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/lib/profile/myProfile.ts [app-rsc] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$initials$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/initials.ts [app-rsc] (ecmascript)");
;
;
;
;
;
const isObject = (v)=>Boolean(v) && typeof v === "object" && !Array.isArray(v);
const text = (v)=>typeof v === "string" && v.trim() ? v : null;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function profileTripsFromJson(raw) {
    return (Array.isArray(raw) ? raw : []).flatMap((row)=>{
        if (!isObject(row) || typeof row.id !== "string" || !UUID.test(row.id) || !text(row.name)) return [];
        return [
            {
                name: text(row.name),
                destination: text(row.destination),
                startDate: text(row.startDate),
                endDate: text(row.endDate),
                role: row.role === "organizer" ? "organizer" : "member",
                playerCount: typeof row.playerCount === "number" ? row.playerCount : 0,
                href: `/golf-trips/${row.id}`
            }
        ];
    });
}
function profileTournamentsFromJson(raw, isLegacyTournament) {
    return (Array.isArray(raw) ? raw : []).flatMap((row)=>{
        if (!isObject(row)) return [];
        const [slug, name] = [
            text(row.slug),
            text(row.name)
        ];
        if (!slug || !name || !Number.isInteger(row.year) || isLegacyTournament(slug)) return [];
        const team = isObject(row.team) && text(row.team.name) ? {
            name: text(row.team.name),
            color: text(row.team.color) ?? "#500001"
        } : null;
        return [
            {
                name,
                year: row.year,
                label: text(row.label) ?? String(row.year),
                destination: text(row.destination),
                startDate: text(row.startDate),
                endDate: text(row.endDate),
                team,
                isCaptain: row.isCaptain === true,
                href: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$tournamentHome$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["playPath"])(slug, row.year)
            }
        ];
    });
}
function splitTrips(trips, today) {
    const lastDay = (t)=>t.endDate ?? t.startDate;
    const past = trips.filter((t)=>{
        const d = lastDay(t);
        return d !== null && d < today;
    });
    const current = trips.filter((t)=>!past.includes(t)).sort((a, b)=>(a.startDate ?? "9999").localeCompare(b.startDate ?? "9999"));
    return {
        current,
        past: past.sort((a, b)=>(lastDay(b) ?? "").localeCompare(lastDay(a) ?? ""))
    };
}
const LEGACY_TEAM = {
    maroon: "Team Maroon",
    white: "Team White"
};
const LEGACY_TOURNAMENT_NAME = "The Maroon Tournament";
function teamHistory(tournaments, legacyYears) {
    return [
        ...tournaments.flatMap((t)=>t.team ? [
                {
                    year: t.year,
                    tournament: t.name,
                    team: t.team.name,
                    color: t.team.color,
                    isCaptain: t.isCaptain,
                    source: "profile"
                }
            ] : []),
        ...legacyYears.map((y)=>({
                year: y.year,
                tournament: LEGACY_TOURNAMENT_NAME,
                team: LEGACY_TEAM[y.team],
                color: null,
                isCaptain: null,
                source: "legacy"
            }))
    ].sort((a, b)=>b.year - a.year || a.tournament.localeCompare(b.tournament));
}
function modernStats(rounds) {
    if (!rounds.length) return null;
    const eighteens = rounds.filter((r)=>r.holesPlayed === 18).map((r)=>r.total);
    // 18-hole rounds that count, and each pair of 9-hole rounds combined into one (countingDifferentials).
    const counting = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRounds$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["countingDifferentials"])(rounds);
    return {
        roundsPlayed: rounds.length,
        eighteenHoleRounds: eighteens.length,
        average18: eighteens.length ? Math.round(eighteens.reduce((a, b)=>a + b, 0) / eighteens.length * 10) / 10 : null,
        best18: eighteens.length ? Math.min(...eighteens) : null,
        handicapIndex: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["calculateHandicapIndex"])(counting.slice(0, 20)),
        countingRounds: counting.length
    };
}
const accessFor = (viewerId, subject)=>viewerId === subject.id ? "owner" : subject.roundsVisibility === "public" ? "public" : "private";
async function assembleProfileReadModel(viewerId, subjectId, sources, today) {
    const subject = await sources.subject(subjectId);
    if (!subject) return null;
    // Someone else, Private profile: the profile row, plus their rounds read as theirs only to count them (rounds played
    // and handicap index show; the rounds themselves never leave this function).
    if (accessFor(viewerId, subject) === "private") {
        const all = await sources.rounds(subject.id, subject.id).catch(()=>null);
        return buildProfileReadModel(viewerId, subject, {
            history: null,
            rounds: all,
            legacy: null
        }, sources.isLegacyTournament, today);
    }
    const slug = subject.legacyMaroonPlayerSlug;
    const [history, rounds, legacy] = await Promise.all([
        sources.history(viewerId, subject.id).catch(()=>null),
        sources.rounds(viewerId, subject.id).catch(()=>null),
        slug ? sources.legacy(slug, viewerId === subject.id ? "full" : "public").catch(()=>null) : Promise.resolve(null)
    ]);
    return buildProfileReadModel(viewerId, subject, {
        history,
        rounds,
        legacy
    }, sources.isLegacyTournament, today);
}
function buildProfileReadModel(viewerId, subject, data, isLegacyTournament, today) {
    const isOwner = viewerId === subject.id;
    const access = accessFor(viewerId, subject);
    if (access === "private") {
        // Someone else, Private profile: who it is and their headline numbers (from `data.rounds`, counted only), nothing else.
        const name = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$myProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__["profileDisplayName"])({
            displayName: subject.displayName,
            username: subject.username
        });
        const totals = data.rounds ? modernStats(data.rounds) : null;
        return {
            isOwner,
            access,
            // The whole top shows whatever the privacy (owner requests 2026-10-26 photo, 2026-11-13 bio + socials): name, photo,
            // bio and socials. Only the bottom (Overview, Rounds, Stats) is hidden.
            identity: {
                displayName: name,
                username: subject.username,
                initials: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$initials$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["initialsFor"])(name),
                memberSince: null,
                avatarSrc: subject.avatarUrl ?? null,
                bio: subject.bio?.trim() || null,
                canEditBio: false,
                roundsVisibility: "private",
                links: subject.links ?? []
            },
            rounds: {
                status: "hidden"
            },
            trips: {
                status: "hidden"
            },
            tournaments: {
                status: "hidden"
            },
            teamHistory: [],
            legacy: null,
            // Only the counts: rounds played and handicap index (no averages, bests or anything from a round).
            modernStats: totals && {
                roundsPlayed: totals.roundsPlayed,
                eighteenHoleRounds: 0,
                average18: null,
                best18: null,
                handicapIndex: totals.handicapIndex,
                countingRounds: 0
            }
        };
    }
    const { history, rounds, legacy } = data;
    const historyOk = isObject(history) && history.restricted === false;
    const tournaments = historyOk ? profileTournamentsFromJson(history.tournaments, isLegacyTournament) : [];
    // The profile is only what the golfer sets now — nothing from the old Maroon player page.
    const name = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$myProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__["profileDisplayName"])({
        displayName: subject.displayName,
        username: subject.username
    });
    const section = (value)=>historyOk ? {
            status: "ok",
            value
        } : {
            status: "unavailable"
        };
    return {
        isOwner,
        access,
        identity: {
            displayName: name,
            username: subject.username,
            initials: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$initials$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["initialsFor"])(name),
            memberSince: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$myProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__["memberSinceLabel"])(subject.createdAt),
            avatarSrc: subject.avatarUrl ?? null,
            bio: subject.bio?.trim() || null,
            canEditBio: isOwner,
            roundsVisibility: subject.roundsVisibility ?? __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRoundsPrivacy$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DEFAULT_ROUNDS_VISIBILITY"],
            links: subject.links ?? []
        },
        rounds: rounds ? {
            status: "ok",
            value: rounds
        } : {
            status: "unavailable"
        },
        // Golf trips are only ever the owner's to see.
        trips: isOwner ? section(splitTrips(historyOk ? profileTripsFromJson(history.trips) : [], today)) : {
            status: "hidden"
        },
        tournaments: section(tournaments),
        teamHistory: teamHistory(tournaments, legacy?.years ?? []),
        modernStats: rounds ? modernStats(rounds) : null,
        legacy
    };
}
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__0rp_sw8._.js.map