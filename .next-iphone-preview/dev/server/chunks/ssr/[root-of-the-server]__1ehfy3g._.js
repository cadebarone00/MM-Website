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
"[project]/app/dev-iphone/page.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>IphonePreviewPage,
    "dynamic",
    ()=>dynamic,
    "metadata",
    ()=>metadata
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-jsx-dev-runtime.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$api$2f$navigation$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/next/dist/api/navigation.react-server.js [app-rsc] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$components$2f$navigation$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/components/navigation.react-server.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$iphonePreview$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/iphonePreview.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$simulatorRoutes$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/simulatorRoutes.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$IphonePreview$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/dev/IphonePreview.tsx [app-rsc] (ecmascript)");
;
;
;
;
;
const dynamic = "force-dynamic";
const metadata = {
    title: "Maroon iPhone development",
    robots: {
        index: false,
        follow: false
    }
};
async function IphonePreviewPage() {
    if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$iphonePreview$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["iphonePreviewEnabled"])()) (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$components$2f$navigation$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["notFound"])();
    // Only audited fixture components, never the registry's live-account/auth/public routes.
    const pages = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$simulatorRoutes$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["simulatorPages"])().filter((page)=>page.path === "/dev/tournament" || page.path === "/dev/profile");
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$IphonePreview$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["IphonePreview"], {
        pages: pages
    }, void 0, false, {
        fileName: "[project]/app/dev-iphone/page.tsx",
        lineNumber: 14,
        columnNumber: 10
    }, this);
}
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
"[project]/components/dev/IphonePreview.tsx [app-rsc] (client reference proxy)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "IphonePreview",
    ()=>IphonePreview
]);
// This file is generated by next-core EcmascriptClientReferenceModule.
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-server-dom-turbopack-server.js [app-rsc] (ecmascript)");
;
const IphonePreview = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["registerClientReference"])(function() {
    throw new Error("Attempted to call IphonePreview() from the server but IphonePreview is on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.");
}, "[project]/components/dev/IphonePreview.tsx", "IphonePreview");
}),
"[project]/components/dev/IphonePreview.tsx [app-rsc] (client reference proxy) <module evaluation>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "IphonePreview",
    ()=>IphonePreview
]);
// This file is generated by next-core EcmascriptClientReferenceModule.
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-server-dom-turbopack-server.js [app-rsc] (ecmascript)");
;
const IphonePreview = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["registerClientReference"])(function() {
    throw new Error("Attempted to call IphonePreview() from the server but IphonePreview is on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.");
}, "[project]/components/dev/IphonePreview.tsx <module evaluation>", "IphonePreview");
}),
"[project]/components/dev/IphonePreview.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$IphonePreview$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__$3c$module__evaluation$3e$__ = __turbopack_context__.i("[project]/components/dev/IphonePreview.tsx [app-rsc] (client reference proxy) <module evaluation>");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$IphonePreview$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__ = __turbopack_context__.i("[project]/components/dev/IphonePreview.tsx [app-rsc] (client reference proxy)");
;
__turbopack_context__.n(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$IphonePreview$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__);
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
"[project]/lib/dev/sampleNotifications.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ALL_NOTIFICATION_PREVIEWS",
    ()=>ALL_NOTIFICATION_PREVIEWS,
    "NOTIFICATION_PREVIEWS",
    ()=>NOTIFICATION_PREVIEWS,
    "NOTIFICATION_PREVIEW_LABELS",
    ()=>NOTIFICATION_PREVIEW_LABELS,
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
    ()=>SAMPLE_TEAM_STEPS
]);
/**
 * DEV ONLY: made-up notifications for the simulator's Notifications group. Highlight wording comes from the approved
 * momentum copy (lib/platform/momentumCopy.ts); the other lines are preview wording, not approved for real sending yet.
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$momentumCopy$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/momentumCopy.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamColors$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/teamColors.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$courseShortName$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/courseShortName.ts [app-rsc] (ecmascript)");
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
const trip = {
    groupId: "sample-desert-classic",
    groupName: "Desert Classic"
};
const link = `/golf-trips/00000000-0000-4000-8000-000000000001#momentum`;
const SAMPLE_NOTIFICATIONS = [
    {
        ...trip,
        id: "s1",
        kind: "highlight",
        title: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$momentumCopy$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["momentumHeadline"])("birdie_3"),
        body: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$momentumCopy$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["momentumSubheading"])("birdie_3", "Jake Parker"),
        link,
        createdAt: minutesAgo(0),
        read: false
    },
    {
        ...trip,
        id: "s2",
        kind: "highlight",
        title: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$momentumCopy$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["momentumHeadline"])("early_match_win"),
        body: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$momentumCopy$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["momentumSubheading"])("early_match_win", "Mike Chen", "3&2"),
        link,
        createdAt: minutesAgo(6),
        read: false
    },
    {
        ...trip,
        id: "s3",
        kind: "opponentSubmitted",
        title: "Jake submitted Round 2",
        body: "Check his card against yours before you submit.",
        link,
        createdAt: minutesAgo(18),
        read: false
    },
    {
        ...trip,
        id: "s4",
        kind: "teeTime",
        title: "Tee time in 30 minutes",
        body: "Round 2 · PGA West Stadium · 2:10 PM",
        link,
        createdAt: minutesAgo(95),
        read: true
    },
    {
        ...trip,
        id: "s5",
        kind: "joinRequest",
        title: "Alex Rivera wants to join",
        body: "Desert Classic · tap to accept or decline",
        link,
        createdAt: minutesAgo(60 * 26),
        read: true
    }
];
const SAMPLE_LIVE_ROUND = {
    ...trip,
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
    "sampleProfileReadModel",
    ()=>sampleProfileReadModel
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileReadModel$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/profileReadModel.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfileRounds$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleProfileRounds.ts [app-rsc] (ecmascript)");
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
    bio: "Weekend golfer chasing a single-digit handicap.",
    photoUrl: null,
    visibility: "private"
};
const SAMPLE_FRIENDS = 6;
const ME = "00000000-0000-4000-8000-000000000001";
const ROUNDS = {
    sample: 25,
    few: 2,
    none: 0,
    public: 18,
    private: 0
};
const OTHERS = {
    public: {
        id: "00000000-0000-4000-8000-000000000002",
        displayName: "Jake Parker",
        username: "jakeparker",
        roundsVisibility: "public",
        bio: "Plays fast, putts slow."
    },
    private: {
        id: "00000000-0000-4000-8000-000000000003",
        displayName: "Mike Chen",
        username: "mikechen",
        roundsVisibility: "private",
        bio: "Hidden from you: this profile is Private."
    }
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
function sampleProfileReadModel(preview, mine, today) {
    const other = preview === "public" || preview === "private" ? OTHERS[preview] : null;
    const subject = other ? {
        ...other,
        createdAt: "2025-02-14T12:00:00Z",
        legacyMaroonPlayerSlug: null,
        avatarUrl: null
    } : {
        id: ME,
        displayName: mine.displayName,
        username: mine.username,
        createdAt: "2025-04-02T12:00:00Z",
        legacyMaroonPlayerSlug: null,
        roundsVisibility: mine.visibility,
        bio: mine.bio,
        avatarUrl: mine.photoUrl
    };
    const rounds = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfileRounds$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["sampleProfileRounds"])(ROUNDS[preview], other ? 2 : 0, other ? 31 : 7);
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileReadModel$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["buildProfileReadModel"])(ME, subject, {
        history: HISTORY,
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
            id: `sample-${seed}-${n}`,
            source: legacy ? "legacy" : "personal",
            sourceLabel: legacy ? "Maroon Tournament" : undefined,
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
            notCountedReason: counts ? null : "9-hole rounds will count once 9-hole scoring is added",
            differential: counts ? Math.round((total - 71.6) * 113 / 128 * 10) / 10 : null,
            enteredBy: "player",
            status: "submitted"
        };
    });
}
}),
"[project]/lib/dev/simulator.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "COMPETITION_SETUPS",
    ()=>COMPETITION_SETUPS,
    "DEFAULT_SIMULATOR_STATE",
    ()=>DEFAULT_SIMULATOR_STATE,
    "SIMULATOR_CHANNEL",
    ()=>SIMULATOR_CHANNEL,
    "SIMULATOR_DEVICES",
    ()=>SIMULATOR_DEVICES,
    "SIMULATOR_SOURCES",
    ()=>SIMULATOR_SOURCES,
    "SIMULATOR_STATES",
    ()=>SIMULATOR_STATES,
    "competitionSetupTypes",
    ()=>competitionSetupTypes,
    "isSimulatorPath",
    ()=>isSimulatorPath,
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
    "syncSimulatorNavigation",
    ()=>syncSimulatorNavigation
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripScenario$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/tripScenario.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripNavigation$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/golfTripNavigation.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$devAccounts$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/devAccounts.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleProfile.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleNotifications.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$highlightScenarios$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/highlightScenarios.ts [app-rsc] (ecmascript)");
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
    {
        id: "desktop",
        label: "Desktop browser",
        width: 1440,
        height: 900,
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
    return typeof path === "string" && /^\/[a-zA-Z0-9/_-]*$/.test(path) && !path.startsWith("//") && path !== "/dev";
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
    const candidates = pages.filter((page)=>page.path === location.path);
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
    if (state.notificationPreview !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["ALL_NOTIFICATION_PREVIEWS"].includes(String(state.notificationPreview))) return null;
    if (state.wallpaper !== undefined && ![
        "default",
        "dark",
        "light"
    ].includes(String(state.wallpaper))) return null;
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/golfTripPreviewFixture.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleNotifications.ts [app-rsc] (ecmascript)");
;
;
;
;
;
;
;
;
;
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
    pages.push({
        id: "v1-review",
        path: "/dev-v1",
        label: "V1 screens",
        group: "V1",
        fixtures: false,
        viewport: "desktop",
        standalone: true,
        conditions: []
    }, {
        id: "website-desktop",
        path: "/dev-website",
        label: "Landing page",
        group: "Website desktop",
        fixtures: false,
        viewport: "desktop",
        standalone: true,
        conditions: []
    }, {
        id: "website-mobile",
        path: "/dev-website",
        label: "Landing page",
        group: "Website mobile",
        fixtures: false,
        viewport: "mobile",
        standalone: true,
        conditions: []
    });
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
            "/pickems",
            "Pick?ems"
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
    // Dynamic setup route has a real, fixed Golf Trip branch.
    pages.push({
        id: "trip-setup",
        path: "/tournaments/create/golf-trip",
        label: "Golf Trip setup",
        fixtures: false,
        group: "Golf Trip Onboarding",
        conditions: []
    });
    const steps = [
        "",
        "players",
        "golf",
        "courses",
        "format",
        "lodging",
        "flights",
        "transportation",
        "review"
    ];
    for (const step of steps.slice(1)){
        const path = "/golf-trips/new/" + step;
        if ((0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$fs__$5b$external$5d$__$28$node$3a$fs$2c$__cjs$29$__["existsSync"])((0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$path__$5b$external$5d$__$28$node$3a$path$2c$__cjs$29$__["join"])(process.cwd(), "app", path, "page.tsx"))) pages.push({
            id: path,
            path,
            label: step[0].toUpperCase() + step.slice(1),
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
                roundStatus: "live"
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
                        }))
                ]
            });
            pages.push(...pages.splice(pages.indexOf(page), 1)); // keep this order: phone, Live Activity, in-app
        }
    }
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
                    sampleStats: true
                }
            },
            {
                id: "profile-preview-few",
                label: "My profile · not enough rounds for a handicap (2 rounds)",
                state: {
                    profilePreview: "few",
                    sampleStats: false
                }
            },
            {
                id: "profile-preview-none",
                label: "My profile · no rounds yet",
                state: {
                    profilePreview: "none",
                    sampleStats: false
                }
            },
            {
                id: "profile-preview-public",
                label: "Someone else's Public profile",
                state: {
                    profilePreview: "public",
                    sampleStats: false
                }
            },
            {
                id: "profile-preview-private",
                label: "Someone else's Private profile",
                state: {
                    profilePreview: "private",
                    sampleStats: false
                }
            }
        ]
    });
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
            parentId: profile?.id,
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
    // The player-rounds store (moved from /dev/profile): History link requests, removing rounds, Public / Private.
    const requests = pages.find((page)=>page.path === "/dev/profile/requests");
    if (requests) Object.assign(requests, {
        label: "Link requests (dev)",
        group: "Profile",
        conditions: signedInAs()
    });
    // Keep the sample profile first in its group, then the live account, then link requests.
    for (const page of [
        realProfile,
        requests
    ])if (page) pages.push(...pages.splice(pages.indexOf(page), 1));
    const onboardingOrder = [
        "/tournaments/create/golf-trip",
        ...steps.map((step)=>"/golf-trips/new" + (step ? "/" + step : ""))
    ];
    const reviewGroups = [
        "V1",
        "Website desktop",
        "Website mobile"
    ];
    const groupOrder = [
        ...reviewGroups,
        ...Array.from(new Set(pages.map((page)=>page.group))).filter((group)=>!reviewGroups.includes(group ?? ""))
    ];
    groupOrder.splice(groupOrder.indexOf("Golf Trip Onboarding"), 1);
    groupOrder.splice(groupOrder.indexOf("Golf Trip Active") + 1, 0, "Golf Trip Onboarding");
    return pages.sort((a, b)=>a.group !== b.group ? groupOrder.indexOf(a.group) - groupOrder.indexOf(b.group) : a.group === "Golf Trip Onboarding" ? onboardingOrder.indexOf(a.path) - onboardingOrder.indexOf(b.path) : 0);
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
    "courseShortName",
    ()=>courseShortName
]);
const COURSE_SHORT_NAME_MAX = 24;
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
    // Individual only: the same as no competition, with Overview called Leaderboard.
    if (individual && !team) return withPredict([
        {
            id: "Overview",
            label: "Leaderboard"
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
                label: "Leaderboard"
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
"[project]/lib/platform/momentumCopy.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/** Owner-approved response buckets, 2026-10-09. Add wording only after owner approval. */ __turbopack_context__.s([
    "MOMENTUM_RESPONSES",
    ()=>MOMENTUM_RESPONSES,
    "momentumHeadline",
    ()=>momentumHeadline,
    "momentumSubheading",
    ()=>momentumSubheading
]);
const MOMENTUM_RESPONSES = {
    hole_in_one: [
        'All it takes is 1!'
    ],
    birdie_2: [
        'Another one!'
    ],
    birdie_3: [
        'Heating Up!'
    ],
    birdie_4: [
        'Catching fire!'
    ],
    early_match_win: [
        'That was quick!'
    ]
};
function momentumHeadline(cause, turn = 0) {
    const bucket = MOMENTUM_RESPONSES[cause];
    return bucket[(turn % bucket.length + bucket.length) % bucket.length];
}
function momentumSubheading(cause, name, result) {
    if (cause === 'hole_in_one') return 'Hole in 1 for ' + name;
    if (cause === 'early_match_win') return name + ' won ' + (result ?? 'their match') + ' before hole 16';
    return cause.slice(-1) + ' birdies in a row for ' + name;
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
"[project]/lib/profile/myProfile.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "STATS_EVENT",
    ()=>STATS_EVENT,
    "careerStats",
    ()=>careerStats,
    "initialsFor",
    ()=>initialsFor,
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
function initialsFor(name) {
    const letters = name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((word)=>word[0].toUpperCase());
    return letters.length ? letters.join("") : "?";
}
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRoundsPrivacy$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/playerRoundsPrivacy.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$tournamentHome$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/tournamentHome.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$myProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/myProfile.ts [app-rsc] (ecmascript)");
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
    const counting = rounds.filter((r)=>r.countsForHandicap && r.differential !== null).sort((a, b)=>b.datePlayed.localeCompare(a.datePlayed) || b.id.localeCompare(a.id)).map((r)=>r.differential);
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
    // Someone else, Private profile: no lookups beyond the profile row.
    if (accessFor(viewerId, subject) === "private") return buildProfileReadModel(viewerId, subject, {
        history: null,
        rounds: null,
        legacy: null
    }, sources.isLegacyTournament, today);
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
        // Someone else, Private profile: who it is, and nothing else. No lookups beyond the profile row.
        const name = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$myProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["profileDisplayName"])({
            displayName: subject.displayName,
            username: subject.username
        });
        return {
            isOwner,
            access,
            identity: {
                displayName: name,
                username: subject.username,
                initials: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$myProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["initialsFor"])(name),
                memberSince: null,
                avatarSrc: null,
                bio: null,
                canEditBio: false,
                roundsVisibility: "private"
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
            modernStats: null,
            legacy: null
        };
    }
    const { history, rounds, legacy } = data;
    const historyOk = isObject(history) && history.restricted === false;
    const tournaments = historyOk ? profileTournamentsFromJson(history.tournaments, isLegacyTournament) : [];
    // The profile is only what the golfer sets now — nothing from the old Maroon player page.
    const name = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$myProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["profileDisplayName"])({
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
            initials: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$myProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["initialsFor"])(name),
            memberSince: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$myProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["memberSinceLabel"])(subject.createdAt),
            avatarSrc: subject.avatarUrl ?? null,
            bio: subject.bio?.trim() || null,
            canEditBio: isOwner,
            roundsVisibility: subject.roundsVisibility ?? __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRoundsPrivacy$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DEFAULT_ROUNDS_VISIBILITY"]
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

//# sourceMappingURL=%5Broot-of-the-server%5D__1ehfy3g._.js.map