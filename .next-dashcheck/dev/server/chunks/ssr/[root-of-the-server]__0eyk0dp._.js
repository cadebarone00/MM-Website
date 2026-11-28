module.exports = [
"[externals]/next/dist/shared/lib/no-fallback-error.external.js [external] (next/dist/shared/lib/no-fallback-error.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/shared/lib/no-fallback-error.external.js", () => require("next/dist/shared/lib/no-fallback-error.external.js"));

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
"[project]/app/dashboard/stats/page.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>StatsPage,
    "dynamic",
    ()=>dynamic,
    "metadata",
    ()=>metadata,
    "viewport",
    ()=>viewport
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-jsx-dev-runtime.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$api$2f$navigation$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/next/dist/api/navigation.react-server.js [app-rsc] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$components$2f$navigation$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/components/navigation.react-server.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$website$2f$playerGolf$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/website/playerGolf.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$WebsiteGolfPages$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/website/WebsiteGolfPages.tsx [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$insights$2f$stats$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/insights/stats.ts [app-rsc] (ecmascript)");
;
;
;
;
;
const viewport = {
    width: "device-width",
    initialScale: 1,
    maximumScale: 5,
    userScalable: true
};
const dynamic = "force-dynamic";
const metadata = {
    title: "Stats | The Maroon",
    robots: {
        index: false,
        follow: false
    }
};
async function StatsPage({ searchParams }) {
    const params = await searchParams;
    const sample = params.sample === "1";
    const golf = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$website$2f$playerGolf$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["loadWebsiteGolf"])(sample);
    if (golf === "signed-out") (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$components$2f$navigation$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["redirect"])("/login/email?next=%2Fdashboard%2Fstats");
    if (golf === "unfinished") return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$WebsiteGolfPages$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["WebsiteUnfinished"], {
        active: "stats"
    }, void 0, false, {
        fileName: "[project]/app/dashboard/stats/page.tsx",
        lineNumber: 16,
        columnNumber: 37
    }, this);
    const range = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$insights$2f$stats$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["INSIGHTS_RANGES"].some(([id])=>id === params.range) ? params.range : "all";
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$WebsiteGolfPages$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["WebsiteStats"], {
        golf: golf,
        sampleQuery: sample ? "?sample=1" : "",
        filter: {
            range,
            only18: params.only18 === "1",
            today: new Date().toISOString().slice(0, 10)
        }
    }, void 0, false, {
        fileName: "[project]/app/dashboard/stats/page.tsx",
        lineNumber: 18,
        columnNumber: 10
    }, this);
}
}),
"[project]/app/dashboard/stats/page.tsx [app-rsc] (ecmascript, Next.js Server Component)", (function(__turbopack_context__){

__turbopack_context__.n(__turbopack_context__.i("[project]/app/dashboard/stats/page.tsx [app-rsc] (ecmascript)"));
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
"[project]/components/leaderboard/matchUtils.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "LIVE_START_LABEL",
    ()=>LIVE_START_LABEL,
    "centralDateLabel",
    ()=>centralDateLabel,
    "currentRoundDay",
    ()=>currentRoundDay,
    "liveLabel",
    ()=>liveLabel,
    "matchLabel",
    ()=>matchLabel,
    "matchLeader",
    ()=>matchLeader,
    "matchStatus",
    ()=>matchStatus,
    "matchWinner",
    ()=>matchWinner,
    "sideScore",
    ()=>sideScore,
    "teamSideColor",
    ()=>teamSideColor
]);
function matchStatus(match) {
    return match.status ?? "final";
}
function matchLeader(match) {
    if (match.leader) return match.leader;
    if (match.maroonPts > match.whitePts) return "maroon";
    if (match.whitePts > match.maroonPts) return "white";
    return "tie";
}
function matchLabel(match) {
    const leader = matchLeader(match);
    const status = matchStatus(match);
    const margin = match.margin ?? Math.abs(match.maroonPts - match.whitePts);
    const remaining = match.holesRemaining;
    if (status === "scheduled") return "VS";
    if (leader === "tie") return "AS";
    if (status === "final" && remaining != null && remaining > 0) return `${margin}&${remaining}`;
    return status === "final" ? `${margin} UP` : `${margin} ▲`;
}
function liveLabel(match) {
    const status = matchStatus(match);
    const leader = matchLeader(match);
    const hasMatchPlayMargin = match.margin != null;
    const margin = match.margin ?? Math.abs(match.maroonPts - match.whitePts);
    const remaining = match.holesRemaining ?? null;
    if (status === "scheduled") return match.teeTimeCst ?? "VS";
    if (leader === "tie") return "AS";
    if (!hasMatchPlayMargin) return "Won";
    if (status === "final" && remaining != null && remaining > 0) return `${margin}&${remaining}`;
    return status === "final" ? `${margin} UP` : `${margin} ▲`;
}
function matchWinner(match) {
    const leader = matchLeader(match);
    return matchStatus(match) === "final" && leader !== "tie" ? leader : null;
}
function teamSideColor(team, won) {
    if (!won) return "bg-cream-100 text-maroon-700";
    return team === "maroon" ? "bg-maroon-700 text-white" : "bg-white text-maroon-700";
}
function sideScore(match, team) {
    const leader = matchLeader(match);
    if (matchStatus(match) === "scheduled") return null;
    return leader === team || leader === "tie" ? liveLabel(match) : null;
}
function currentRoundDay(tournament) {
    const days = [
        ...new Set(tournament.matches.map((m)=>m.day))
    ].sort((a, b)=>a - b);
    if (days.length === 0) return 1;
    const activeDay = days.find((day)=>tournament.matches.some((m)=>m.day === day && matchStatus(m) !== "final"));
    return activeDay ?? days[days.length - 1];
}
const LIVE_START_LABEL = "7:30 AM PST on January 6";
function centralDateLabel() {
    const parts = new Intl.DateTimeFormat("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "America/Chicago"
    }).formatToParts(new Date());
    const month = parts.find((part)=>part.type === "month")?.value ?? "";
    const day = Number(parts.find((part)=>part.type === "day")?.value ?? 0);
    const year = parts.find((part)=>part.type === "year")?.value ?? "";
    const suffix = day % 10 === 1 && day % 100 !== 11 ? "st" : day % 10 === 2 && day % 100 !== 12 ? "nd" : day % 10 === 3 && day % 100 !== 13 ? "rd" : "th";
    return `${month} ${day}${suffix} ${year}`;
}
}),
"[project]/components/marketing/MarketingWebsite.module.css [app-rsc] (css module)", ((__turbopack_context__) => {

__turbopack_context__.v({
  "appNote": "MarketingWebsite-module__2PTDDa__appNote",
  "brand": "MarketingWebsite-module__2PTDDa__brand",
  "brandSub": "MarketingWebsite-module__2PTDDa__brandSub",
  "checkList": "MarketingWebsite-module__2PTDDa__checkList",
  "chipNav": "MarketingWebsite-module__2PTDDa__chipNav",
  "cta": "MarketingWebsite-module__2PTDDa__cta",
  "download": "MarketingWebsite-module__2PTDDa__download",
  "example": "MarketingWebsite-module__2PTDDa__example",
  "explore": "MarketingWebsite-module__2PTDDa__explore",
  "eyebrow": "MarketingWebsite-module__2PTDDa__eyebrow",
  "faq": "MarketingWebsite-module__2PTDDa__faq",
  "feature": "MarketingWebsite-module__2PTDDa__feature",
  "featureGrid": "MarketingWebsite-module__2PTDDa__featureGrid",
  "featureList": "MarketingWebsite-module__2PTDDa__featureList",
  "featureRow": "MarketingWebsite-module__2PTDDa__featureRow",
  "featureTop": "MarketingWebsite-module__2PTDDa__featureTop",
  "footer": "MarketingWebsite-module__2PTDDa__footer",
  "footerBottom": "MarketingWebsite-module__2PTDDa__footerBottom",
  "footerLinks": "MarketingWebsite-module__2PTDDa__footerLinks",
  "footerTop": "MarketingWebsite-module__2PTDDa__footerTop",
  "header": "MarketingWebsite-module__2PTDDa__header",
  "hero": "MarketingWebsite-module__2PTDDa__hero",
  "heroCopy": "MarketingWebsite-module__2PTDDa__heroCopy",
  "heroImage": "MarketingWebsite-module__2PTDDa__heroImage",
  "heroOverlay": "MarketingWebsite-module__2PTDDa__heroOverlay",
  "heroPhone": "MarketingWebsite-module__2PTDDa__heroPhone",
  "heroProduct": "MarketingWebsite-module__2PTDDa__heroProduct",
  "heroProductCaption": "MarketingWebsite-module__2PTDDa__heroProductCaption",
  "heroReveal": "MarketingWebsite-module__2PTDDa__heroReveal",
  "heroScreen": "MarketingWebsite-module__2PTDDa__heroScreen",
  "how": "MarketingWebsite-module__2PTDDa__how",
  "intro": "MarketingWebsite-module__2PTDDa__intro",
  "lead": "MarketingWebsite-module__2PTDDa__lead",
  "navActions": "MarketingWebsite-module__2PTDDa__navActions",
  "navDownload": "MarketingWebsite-module__2PTDDa__navDownload",
  "navSignIn": "MarketingWebsite-module__2PTDDa__navSignIn",
  "pageIntro": "MarketingWebsite-module__2PTDDa__pageIntro",
  "ribbon": "MarketingWebsite-module__2PTDDa__ribbon",
  "section": "MarketingWebsite-module__2PTDDa__section",
  "sectionHeading": "MarketingWebsite-module__2PTDDa__sectionHeading",
  "skip": "MarketingWebsite-module__2PTDDa__skip",
  "stepNumber": "MarketingWebsite-module__2PTDDa__stepNumber",
  "steps": "MarketingWebsite-module__2PTDDa__steps",
  "store": "MarketingWebsite-module__2PTDDa__store",
  "storeRow": "MarketingWebsite-module__2PTDDa__storeRow",
  "story": "MarketingWebsite-module__2PTDDa__story",
  "storyMark": "MarketingWebsite-module__2PTDDa__storyMark",
  "storySign": "MarketingWebsite-module__2PTDDa__storySign",
  "tabs": "MarketingWebsite-module__2PTDDa__tabs",
  "textLink": "MarketingWebsite-module__2PTDDa__textLink",
  "tutorial": "MarketingWebsite-module__2PTDDa__tutorial",
  "tutorialGrid": "MarketingWebsite-module__2PTDDa__tutorialGrid",
  "website": "MarketingWebsite-module__2PTDDa__website",
  "wordmark": "MarketingWebsite-module__2PTDDa__wordmark",
});
}),
"[project]/components/marketing/WebsiteBrand.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "WebsiteBrand",
    ()=>WebsiteBrand
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-jsx-dev-runtime.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/components/marketing/MarketingWebsite.module.css [app-rsc] (css module)");
;
;
function WebsiteBrand({ href = "#top" }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].brand,
        href: href,
        "aria-label": "The Maroon home",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].wordmark,
                children: "The Maroon"
            }, void 0, false, {
                fileName: "[project]/components/marketing/WebsiteBrand.tsx",
                lineNumber: 6,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].brandSub,
                children: "FOR THE LOVE OF THE GAME"
            }, void 0, false, {
                fileName: "[project]/components/marketing/WebsiteBrand.tsx",
                lineNumber: 7,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/marketing/WebsiteBrand.tsx",
        lineNumber: 5,
        columnNumber: 10
    }, this);
}
}),
"[project]/components/marketing/WebsiteShell.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "GetTheApp",
    ()=>GetTheApp,
    "PageIntro",
    ()=>PageIntro,
    "SectionHeading",
    ()=>SectionHeading,
    "WebsiteShell",
    ()=>WebsiteShell
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-jsx-dev-runtime.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.react-server.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$up$2d$right$2e$mjs__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowUpRight$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/arrow-up-right.mjs [app-rsc] (ecmascript) <export default as ArrowUpRight>");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$WebsiteBrand$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/marketing/WebsiteBrand.tsx [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$websiteContent$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/marketing/websiteContent.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/components/marketing/MarketingWebsite.module.css [app-rsc] (css module)");
;
;
;
;
;
;
function WebsiteShell({ active, accountActions, children }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].website,
        id: "top",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].skip,
                href: "#main",
                children: "Skip to content"
            }, void 0, false, {
                fileName: "[project]/components/marketing/WebsiteShell.tsx",
                lineNumber: 14,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].header,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$WebsiteBrand$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["WebsiteBrand"], {
                        href: "/website"
                    }, void 0, false, {
                        fileName: "[project]/components/marketing/WebsiteShell.tsx",
                        lineNumber: 16,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
                        "aria-label": "Website navigation",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].tabs,
                                children: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$websiteContent$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["WEBSITE_TABS"].map((tab)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
                                        href: tab.href,
                                        "aria-current": tab.label === active ? "page" : undefined,
                                        children: tab.label
                                    }, tab.label, false, {
                                        fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                        lineNumber: 18,
                                        columnNumber: 66
                                    }, this))
                            }, void 0, false, {
                                fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                lineNumber: 18,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].navActions,
                                children: [
                                    accountActions ?? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].navSignIn,
                                        href: "/login/email?next=%2Fdashboard",
                                        children: "Sign In"
                                    }, void 0, false, {
                                        fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                        lineNumber: 19,
                                        columnNumber: 64
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].navDownload,
                                        href: "/website#download",
                                        children: [
                                            "Download ",
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$up$2d$right$2e$mjs__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowUpRight$3e$__["ArrowUpRight"], {
                                                size: 15,
                                                "aria-hidden": "true"
                                            }, void 0, false, {
                                                fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                                lineNumber: 19,
                                                columnNumber: 214
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                        lineNumber: 19,
                                        columnNumber: 146
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                lineNumber: 19,
                                columnNumber: 9
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/marketing/WebsiteShell.tsx",
                        lineNumber: 17,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/marketing/WebsiteShell.tsx",
                lineNumber: 15,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
                id: "main",
                children: children
            }, void 0, false, {
                fileName: "[project]/components/marketing/WebsiteShell.tsx",
                lineNumber: 22,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("footer", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].footer,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].footerTop,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$WebsiteBrand$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["WebsiteBrand"], {
                                href: "/website"
                            }, void 0, false, {
                                fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                lineNumber: 24,
                                columnNumber: 41
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                children: "Golf is better together."
                            }, void 0, false, {
                                fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                lineNumber: 24,
                                columnNumber: 73
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/marketing/WebsiteShell.tsx",
                        lineNumber: 24,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].footerLinks,
                        "aria-label": "Footer destinations",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                        children: "The Maroon"
                                    }, void 0, false, {
                                        fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                        lineNumber: 26,
                                        columnNumber: 14
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                        href: "/website#our-story",
                                        children: "About The Maroon"
                                    }, void 0, false, {
                                        fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                        lineNumber: 26,
                                        columnNumber: 33
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
                                        href: "/website/features",
                                        children: "Features"
                                    }, void 0, false, {
                                        fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                        lineNumber: 26,
                                        columnNumber: 82
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                        href: "/website#how-it-works",
                                        children: "How It Works"
                                    }, void 0, false, {
                                        fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                        lineNumber: 26,
                                        columnNumber: 128
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                lineNumber: 26,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                        children: "Your game"
                                    }, void 0, false, {
                                        fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                        lineNumber: 27,
                                        columnNumber: 14
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                        href: "/dashboard",
                                        children: "Stats & History"
                                    }, void 0, false, {
                                        fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                        lineNumber: 27,
                                        columnNumber: 32
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
                                        href: "/tap-in",
                                        children: "The Maroon Live"
                                    }, void 0, false, {
                                        fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                        lineNumber: 27,
                                        columnNumber: 76
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                        href: "/website#download",
                                        children: "iOS & Android"
                                    }, void 0, false, {
                                        fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                        lineNumber: 27,
                                        columnNumber: 119
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                lineNumber: 27,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                        children: "Learn"
                                    }, void 0, false, {
                                        fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                        lineNumber: 28,
                                        columnNumber: 14
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
                                        href: "/website/tutorials",
                                        children: "Tutorials"
                                    }, void 0, false, {
                                        fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                        lineNumber: 28,
                                        columnNumber: 28
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
                                        href: "/website/games",
                                        children: "Game rules"
                                    }, void 0, false, {
                                        fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                        lineNumber: 28,
                                        columnNumber: 76
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
                                        href: "/website/help",
                                        children: "Help & FAQ"
                                    }, void 0, false, {
                                        fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                        lineNumber: 28,
                                        columnNumber: 121
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                lineNumber: 28,
                                columnNumber: 9
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/marketing/WebsiteShell.tsx",
                        lineNumber: 25,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].footerBottom,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                children: [
                                    "© ",
                                    new Date().getFullYear(),
                                    " The Maroon"
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                lineNumber: 30,
                                columnNumber: 44
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                href: "#top",
                                children: "BACK TO TOP ↑"
                            }, void 0, false, {
                                fileName: "[project]/components/marketing/WebsiteShell.tsx",
                                lineNumber: 30,
                                columnNumber: 101
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/marketing/WebsiteShell.tsx",
                        lineNumber: 30,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/marketing/WebsiteShell.tsx",
                lineNumber: 23,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/marketing/WebsiteShell.tsx",
        lineNumber: 13,
        columnNumber: 10
    }, this);
}
function PageIntro({ label, title, copy }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].pageIntro,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].eyebrow,
                children: label
            }, void 0, false, {
                fileName: "[project]/components/marketing/WebsiteShell.tsx",
                lineNumber: 37,
                columnNumber: 48
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                children: title
            }, void 0, false, {
                fileName: "[project]/components/marketing/WebsiteShell.tsx",
                lineNumber: 37,
                columnNumber: 89
            }, this),
            copy && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                children: copy
            }, void 0, false, {
                fileName: "[project]/components/marketing/WebsiteShell.tsx",
                lineNumber: 37,
                columnNumber: 114
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/marketing/WebsiteShell.tsx",
        lineNumber: 37,
        columnNumber: 10
    }, this);
}
function SectionHeading({ label, title, copy }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].sectionHeading,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].eyebrow,
                children: label
            }, void 0, false, {
                fileName: "[project]/components/marketing/WebsiteShell.tsx",
                lineNumber: 42,
                columnNumber: 49
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                children: title
            }, void 0, false, {
                fileName: "[project]/components/marketing/WebsiteShell.tsx",
                lineNumber: 42,
                columnNumber: 90
            }, this),
            copy && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                children: copy
            }, void 0, false, {
                fileName: "[project]/components/marketing/WebsiteShell.tsx",
                lineNumber: 42,
                columnNumber: 115
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/marketing/WebsiteShell.tsx",
        lineNumber: 42,
        columnNumber: 10
    }, this);
}
function GetTheApp({ copy = "Everything here happens in the app." }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].download,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].eyebrow,
                children: "READY FOR THE FIRST TEE?"
            }, void 0, false, {
                fileName: "[project]/components/marketing/WebsiteShell.tsx",
                lineNumber: 47,
                columnNumber: 47
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                children: [
                    copy,
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                        fileName: "[project]/components/marketing/WebsiteShell.tsx",
                        lineNumber: 47,
                        columnNumber: 115
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("em", {
                        children: "Get The Maroon."
                    }, void 0, false, {
                        fileName: "[project]/components/marketing/WebsiteShell.tsx",
                        lineNumber: 47,
                        columnNumber: 121
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/marketing/WebsiteShell.tsx",
                lineNumber: 47,
                columnNumber: 105
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                children: "Coming to iOS and Android."
            }, void 0, false, {
                fileName: "[project]/components/marketing/WebsiteShell.tsx",
                lineNumber: 47,
                columnNumber: 150
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                    className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].navDownload} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].cta}`,
                    href: "/website#download",
                    children: [
                        "Download ",
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$up$2d$right$2e$mjs__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowUpRight$3e$__["ArrowUpRight"], {
                            size: 15,
                            "aria-hidden": "true"
                        }, void 0, false, {
                            fileName: "[project]/components/marketing/WebsiteShell.tsx",
                            lineNumber: 47,
                            columnNumber: 273
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/marketing/WebsiteShell.tsx",
                    lineNumber: 47,
                    columnNumber: 186
                }, this)
            }, void 0, false, {
                fileName: "[project]/components/marketing/WebsiteShell.tsx",
                lineNumber: 47,
                columnNumber: 183
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/marketing/WebsiteShell.tsx",
        lineNumber: 47,
        columnNumber: 10
    }, this);
}
}),
"[project]/components/marketing/websiteContent.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Words for the website's tabs (project_specs.md "The Maroon website … read-only stats and history"). Plain copy kept
 * here so the pages stay simple. The website only shows and explains: every "do something" points to the app.
 * Game rules are written out here on purpose: marketing must not import the app's scoring code (README boundary).
 */ __turbopack_context__.s([
    "FAQ",
    ()=>FAQ,
    "FEATURES",
    ()=>FEATURES,
    "GAME_RULES",
    ()=>GAME_RULES,
    "SIDE_GAMES",
    ()=>SIDE_GAMES,
    "TUTORIALS",
    ()=>TUTORIALS,
    "WEBSITE_TABS",
    ()=>WEBSITE_TABS
]);
const WEBSITE_TABS = [
    {
        href: "/website",
        label: "Home"
    },
    {
        href: "/website/features",
        label: "Features"
    },
    {
        href: "/website/tutorials",
        label: "Tutorials"
    },
    {
        href: "/website/games",
        label: "Games"
    },
    {
        href: "/tap-in",
        label: "Live"
    },
    {
        href: "/dashboard/stats",
        label: "Stats"
    },
    {
        href: "/dashboard/history",
        label: "History"
    },
    {
        href: "/website/help",
        label: "Help"
    }
];
const FEATURES = [
    {
        id: "golf-trips",
        title: "Golf Trips",
        lead: "The whole weekend in one place.",
        points: [
            "Dates, destination, weather and the itinerary everyone can see.",
            "Flights, lodging and who's arriving when.",
            "Team draft and match selection for trips with a competition.",
            "A Home screen that always shows what's next."
        ]
    },
    {
        id: "play",
        title: "Play a round",
        lead: "Any round, any game, with anyone.",
        points: [
            "One scorekeeper for the group, friends join with a code, guests welcome.",
            "17 games, from Skins and Wolf to Nassau and Scramble.",
            "Side games: greenies, longest drive, closest to the pin.",
            "Money is tracked for you, settled between you."
        ]
    },
    {
        id: "tourneys",
        title: "Tourneys",
        lead: "Give your annual tradition a proper home.",
        points: [
            "Multiple rounds, gross or net, stroke play.",
            "Join by code, watch by code.",
            "Next year's edition starts from this year's."
        ]
    },
    {
        id: "leagues",
        title: "Leagues",
        lead: "A season of golf, week after week.",
        points: [
            "Every qualifying round counts toward the standings.",
            "Skins and pairs alongside the leaderboard.",
            "Share the standings with anyone you like."
        ]
    },
    {
        id: "live",
        title: "The Maroon Live",
        lead: "Follow every shot from anywhere.",
        points: [
            "A live leaderboard for every trip, tournament and league.",
            "Public, link only or private: the organizer decides.",
            "TV mode: a scrolling leaderboard for the big screen."
        ]
    },
    {
        id: "gps",
        title: "GPS",
        lead: "Know the hole before you hit.",
        points: [
            "Distances to the front, middle and back of the green.",
            "Works on the course in your hand."
        ]
    },
    {
        id: "profiles",
        title: "Profiles & stats",
        lead: "Your golf identity, kept for good.",
        points: [
            "Handicap, scoring average, best round and trends.",
            "Every round saved, with the scorecard.",
            "Public or private: you choose who sees it."
        ]
    }
];
const TUTORIALS = [
    {
        id: "create-trip",
        title: "Create a golf trip",
        time: "3 min",
        steps: [
            "Open the Golf Trips tab and tap Create a trip.",
            "Name the trip, pick the dates and search for the destination.",
            "Add the courses for each day; the scorecards come with them.",
            "Choose whether the trip has a competition (individual, teams or both).",
            "Tap Create. Your trip's Home screen is ready to share."
        ]
    },
    {
        id: "invite",
        title: "Invite your crew",
        time: "1 min",
        steps: [
            "Open the trip and go to Settings, then Players.",
            "Share the join code or send invites by email.",
            "Friends tap the link or type the code in the app to join.",
            "Everyone who joins shows up in Players straight away."
        ]
    },
    {
        id: "draft",
        title: "Team draft and match selection",
        time: "4 min",
        steps: [
            "As organizer, set the team format (2 Teams, Pairs, 3-Ball or 4-Ball) and pick captains.",
            "Start the draft: captains take turns picking players, and every pick is saved.",
            "Before each round, captains set their matches in Match Selection.",
            "Matches lock when both captains are done, and show on the Golf tab."
        ]
    },
    {
        id: "start-round",
        title: "Start a round with friends",
        time: "2 min",
        steps: [
            "On the Play tab tap Play a round and search for the course.",
            "Pick the tees and 18, front 9 or back 9.",
            "Add players: invite friends with the app, or add guests by name.",
            "Choose a game and side games if you want them, then Start."
        ]
    },
    {
        id: "keep-score",
        title: "Keep score",
        time: "2 min",
        steps: [
            "One person keeps score for the group.",
            "Pull up Scoring and set each player's score with + and −.",
            "Make the hole's game pick if there is one (Wolf partner, Bingo Bango Bongo …).",
            "Tap Next hole. Everyone in the round sees the leaderboard update.",
            "After the last hole, Round complete shows the results; Save & exit saves everyone's round."
        ]
    },
    {
        id: "pick-game",
        title: "Pick a game",
        time: "1 min",
        steps: [
            "When starting a round, open Game and choose from 17 games.",
            "The app only offers games that fit your group size.",
            "Set the options: net or gross, birdie bonuses, money per point, carry-overs.",
            "Not sure which? The Games tab on this website explains every one."
        ]
    },
    {
        id: "watch-live",
        title: "Watch live and TV mode",
        time: "1 min",
        steps: [
            "Organizers choose who can watch in Settings: Public, Link only or Private.",
            "Share the live link; anyone with it can follow along, no app needed.",
            "Add /tv to the end of the link for a full-screen leaderboard on a TV."
        ]
    },
    {
        id: "import-trip",
        title: "Import a past trip",
        time: "5 min",
        steps: [
            "Go to Golf Trips and choose Import a past trip.",
            "Walk through it in the app, or fill in the spreadsheet template.",
            "Players check and fix their own scores.",
            "The trip, its results and everyone's rounds join your history."
        ]
    }
];
const GAME_RULES = [
    {
        name: "Stroke Play",
        players: "2–5",
        kind: "Match & stroke",
        how: "Count every shot. Lowest total wins. Net uses handicap strokes.",
        example: "Cam shoots 78, Cade 81: Cam wins by 3."
    },
    {
        name: "Stableford",
        players: "2–5",
        kind: "Points",
        how: "Points each hole: par 2, birdie 3, eagle 4, bogey 1. Most points wins.",
        example: "Par, birdie, bogey = 2 + 3 + 1 = 6 points."
    },
    {
        name: "Match Play",
        players: "2 or 4",
        kind: "Match & stroke",
        how: "Win holes, not strokes. 1 v 1, or 2 v 2 best ball. Most holes won takes the match.",
        example: "3 holes won, 2 lost: 1 UP."
    },
    {
        name: "Nassau",
        players: "2 or 4",
        kind: "Match & stroke",
        how: "Three matches in one: front 9, back 9 and overall. Optional auto-press when a side goes 2 down.",
        example: "Win the front, lose the back, win overall: 2 of 3."
    },
    {
        name: "Best Ball",
        players: "4",
        kind: "Match & stroke",
        how: "2 v 2. Each team's best score on a hole counts.",
        example: "Team scores 4 and 5 on a hole: the team's 4 counts."
    },
    {
        name: "Skins",
        players: "2–5",
        kind: "Points",
        how: "The outright low score wins the hole's skin. Ties carry the skin to the next hole (or kill it, if carry-overs are off).",
        example: "Holes 1–2 tied, Jake wins 3: Jake takes 3 skins."
    },
    {
        name: "Wolf",
        players: "4–5",
        kind: "Points",
        how: "The Wolf rotates. After each drive they pick a partner, or go Lone Wolf for double points.",
        example: "Lone Wolf wins the hole: double points from everyone."
    },
    {
        name: "Vegas",
        players: "4",
        kind: "Points",
        how: "2 v 2. Team scores make a 2-digit number (4 and 5 = 45). Low number wins the difference. A birdie flips the other team's number.",
        example: "45 v 56: the first team wins 11 points."
    },
    {
        name: "Daytona",
        players: "5",
        kind: "Points",
        how: "Left pair v right pair, best ball. The middle player can't lose, and wins from everyone with the outright low.",
        example: "The middle player makes the only birdie: wins from all four."
    },
    {
        name: "Bingo Bango Bongo",
        players: "2–5",
        kind: "Points",
        how: "A point each hole for first on the green, closest once everyone's on, and first in the hole.",
        example: "Cade is first on and first in: 2 points."
    },
    {
        name: "Nines (5-3-1)",
        players: "3",
        kind: "Points",
        how: "9 points a hole: 5 for low, 3 for middle, 1 for high. Ties split.",
        example: "Scores 4, 5, 6: 5, 3 and 1 points."
    },
    {
        name: "Sixes",
        players: "4",
        kind: "Points",
        how: "2 v 2 best ball. Partners change every 6 holes so everyone partners everyone.",
        example: "Holes 1–6 Cam & Cade, 7–12 Cam & Jake, 13–18 Cam & Luke."
    },
    {
        name: "Snake",
        players: "2–5",
        kind: "Match & stroke",
        how: "Three-putt and you hold the snake. Whoever has it at the end pays everyone.",
        example: "Luke three-putts 17: Luke holds the snake."
    },
    {
        name: "Scramble",
        players: "2–5",
        kind: "Team format",
        how: "Everyone hits, the team picks the best shot, and all play from there. One team score per hole.",
        example: "Best drive, best approach, best putt: team makes 3."
    },
    {
        name: "Shamble",
        players: "2–5",
        kind: "Team format",
        how: "Best drive, then everyone plays their own ball in. The team's best score counts.",
        example: "From the best drive, scores 4, 5, 5: team scores 4."
    },
    {
        name: "Alternate Shot",
        players: "2 or 4",
        kind: "Team format",
        how: "Partners take turns hitting one ball. One team score per hole.",
        example: "Cam drives, Cade hits the approach, Cam putts."
    },
    {
        name: "Chapman",
        players: "2 or 4",
        kind: "Team format",
        how: "Both drive, swap balls for the second shot, pick one ball, then alternate in.",
        example: "Swap, keep Cade's ball, alternate from there."
    }
];
const SIDE_GAMES = [
    {
        name: "Greenies",
        how: "On every par 3, closest to the pin who's on the green wins. Nobody on? It carries to the next par 3."
    },
    {
        name: "Longest drive",
        how: "On the holes the host picks, the longest drive in the fairway wins."
    },
    {
        name: "Closest to the pin",
        how: "On the holes the host picks, the closest shot to the pin wins."
    }
];
const FAQ = [
    {
        q: "Can I play or keep score on the website?",
        a: "No. The website is for looking back: your stats, your history and how things work. Rounds, trips, tournaments and leagues all happen in the app."
    },
    {
        q: "Is my account the same on the app and the website?",
        a: "Yes. Sign in with the same email and you'll see the same rounds and stats."
    },
    {
        q: "Who can see my stats?",
        a: "You choose. A Public profile shows your stats to other golfers; a Private profile keeps them to you."
    },
    {
        q: "Why are some stats blank?",
        a: "Putts, fairways and greens only count rounds where Track stats was on. Scoring average needs at least one 18-hole round."
    },
    {
        q: "How do I watch a trip or tournament?",
        a: "Open the live link the organizer shared, or find a Public event on the Live tab. No account needed."
    },
    {
        q: "When is the app available?",
        a: "The Maroon is coming to iOS and Android. Sign up for updates from the Download section on the Home page."
    }
];
}),
"[project]/components/website/DashboardShell.tsx [app-rsc] (client reference proxy)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "DashboardShell",
    ()=>DashboardShell
]);
// This file is generated by next-core EcmascriptClientReferenceModule.
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-server-dom-turbopack-server.js [app-rsc] (ecmascript)");
;
const DashboardShell = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["registerClientReference"])(function() {
    throw new Error("Attempted to call DashboardShell() from the server but DashboardShell is on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.");
}, "[project]/components/website/DashboardShell.tsx", "DashboardShell");
}),
"[project]/components/website/DashboardShell.tsx [app-rsc] (client reference proxy) <module evaluation>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "DashboardShell",
    ()=>DashboardShell
]);
// This file is generated by next-core EcmascriptClientReferenceModule.
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-server-dom-turbopack-server.js [app-rsc] (ecmascript)");
;
const DashboardShell = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["registerClientReference"])(function() {
    throw new Error("Attempted to call DashboardShell() from the server but DashboardShell is on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.");
}, "[project]/components/website/DashboardShell.tsx <module evaluation>", "DashboardShell");
}),
"[project]/components/website/DashboardShell.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$DashboardShell$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__$3c$module__evaluation$3e$__ = __turbopack_context__.i("[project]/components/website/DashboardShell.tsx [app-rsc] (client reference proxy) <module evaluation>");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$DashboardShell$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__ = __turbopack_context__.i("[project]/components/website/DashboardShell.tsx [app-rsc] (client reference proxy)");
;
__turbopack_context__.n(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$DashboardShell$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__);
}),
"[project]/components/website/Insights.module.css [app-rsc] (css module)", ((__turbopack_context__) => {

__turbopack_context__.v({
  "approach": "Insights-module__6uYN6a__approach",
  "card": "Insights-module__6uYN6a__card",
  "cardGrid": "Insights-module__6uYN6a__cardGrid",
  "cardTable": "Insights-module__6uYN6a__cardTable",
  "chart": "Insights-module__6uYN6a__chart",
  "chartEmpty": "Insights-module__6uYN6a__chartEmpty",
  "chartLine": "Insights-module__6uYN6a__chartLine",
  "chartMean": "Insights-module__6uYN6a__chartMean",
  "charts": "Insights-module__6uYN6a__charts",
  "connected": "Insights-module__6uYN6a__connected",
  "empty": "Insights-module__6uYN6a__empty",
  "filters": "Insights-module__6uYN6a__filters",
  "green": "Insights-module__6uYN6a__green",
  "holeBars": "Insights-module__6uYN6a__holeBars",
  "legend": "Insights-module__6uYN6a__legend",
  "mixBar": "Insights-module__6uYN6a__mixBar",
  "notConnected": "Insights-module__6uYN6a__notConnected",
  "open": "Insights-module__6uYN6a__open",
  "partCard": "Insights-module__6uYN6a__partCard",
  "partTop": "Insights-module__6uYN6a__partTop",
  "roundCourse": "Insights-module__6uYN6a__roundCourse",
  "roundDate": "Insights-module__6uYN6a__roundDate",
  "roundRow": "Insights-module__6uYN6a__roundRow",
  "roundScore": "Insights-module__6uYN6a__roundScore",
  "rounds": "Insights-module__6uYN6a__rounds",
  "segment": "Insights-module__6uYN6a__segment",
  "split": "Insights-module__6uYN6a__split",
  "statSection": "Insights-module__6uYN6a__statSection",
  "subhead": "Insights-module__6uYN6a__subhead",
  "table": "Insights-module__6uYN6a__table",
  "tableWrap": "Insights-module__6uYN6a__tableWrap",
  "tile": "Insights-module__6uYN6a__tile",
  "tiles": "Insights-module__6uYN6a__tiles",
  "toggle": "Insights-module__6uYN6a__toggle",
});
}),
"[project]/components/website/WebsiteGolfPages.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "WebsiteDashboard",
    ()=>WebsiteDashboard,
    "WebsiteHistory",
    ()=>WebsiteHistory,
    "WebsiteStats",
    ()=>WebsiteStats,
    "WebsiteTournaments",
    ()=>WebsiteTournaments,
    "WebsiteTrips",
    ()=>WebsiteTrips,
    "WebsiteUnfinished",
    ()=>WebsiteUnfinished
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-jsx-dev-runtime.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.react-server.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$chart$2d$column$2e$mjs__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$export__default__as__BarChart3$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/chart-column.mjs [app-rsc] (ecmascript) <export default as BarChart3>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$calendar$2d$days$2e$mjs__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$export__default__as__CalendarDays$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/calendar-days.mjs [app-rsc] (ecmascript) <export default as CalendarDays>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$flag$2e$mjs__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$export__default__as__Flag$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/flag.mjs [app-rsc] (ecmascript) <export default as Flag>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$trophy$2e$mjs__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$export__default__as__Trophy$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/trophy.mjs [app-rsc] (ecmascript) <export default as Trophy>");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$WebsiteShell$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/marketing/WebsiteShell.tsx [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$DashboardShell$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/website/DashboardShell.tsx [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$insights$2f$stats$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/insights/stats.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/components/marketing/MarketingWebsite.module.css [app-rsc] (css module)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/components/website/Insights.module.css [app-rsc] (css module)");
;
;
;
;
;
;
;
;
/**
 * The website's signed-in pages (project_specs.md "Connected dashboard", "Stats tab, the full breakdown"): the
 * dashboard (every part Connected, with a way in), Stats, Round history, Golf trips and Tournaments, inside the dashboard's
 * own frame with the side menu (DashboardShell). Look-only: nothing here changes anything.
 */ const signed = (n, digits = 1)=>n === null ? "–" : `${n > 0 ? "+" : ""}${n.toFixed(digits)}`;
const num = (n, digits = 1)=>n === null ? "–" : n.toFixed(digits);
const percent = (n)=>n === null ? "–" : `${Math.round(n)}%`;
const day = (iso)=>new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
    });
const toPar = (r)=>r.holes.reduce((a, h)=>a + h.strokes - h.par, 0);
const toParText = (n)=>n === 0 ? "E" : n > 0 ? `+${n}` : String(n);
function WebsiteDashboard({ golf, sampleQuery }) {
    const rounds = golf.rounds.connected ? golf.rounds.value : [];
    const s = golf.rounds.connected ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$insights$2f$stats$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["insights"])(rounds, {
        range: "all",
        only18: false,
        today: new Date().toISOString().slice(0, 10)
    }) : null;
    const trips = golf.trips.connected ? golf.trips.value.current.length + golf.trips.value.past.length : 0;
    const cards = [
        {
            icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$chart$2d$column$2e$mjs__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$export__default__as__BarChart3$3e$__["BarChart3"],
            title: "Stats",
            part: golf.rounds,
            detail: s?.overview.handicapIndex != null ? `Handicap ${s.overview.handicapIndex.toFixed(1)} · ${rounds.length} rounds` : `${rounds.length} rounds`,
            href: `/dashboard/stats${sampleQuery}`
        },
        {
            icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$flag$2e$mjs__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$export__default__as__Flag$3e$__["Flag"],
            title: "Round history",
            part: golf.rounds,
            detail: `${rounds.length} saved round${rounds.length === 1 ? "" : "s"}`,
            href: `/dashboard/history${sampleQuery}`
        },
        {
            icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$calendar$2d$days$2e$mjs__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$export__default__as__CalendarDays$3e$__["CalendarDays"],
            title: "Golf trips",
            part: golf.trips,
            detail: `${trips} trip${trips === 1 ? "" : "s"}`,
            href: `/dashboard/trips${sampleQuery}`
        },
        {
            icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$trophy$2e$mjs__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$export__default__as__Trophy$3e$__["Trophy"],
            title: "Tournaments",
            part: golf.tournaments,
            detail: `${golf.tournaments.connected ? golf.tournaments.value.length : 0} tournament${golf.tournaments.connected && golf.tournaments.value.length === 1 ? "" : "s"}`,
            href: `/dashboard/tournaments${sampleQuery}`
        }
    ];
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$DashboardShell$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DashboardShell"], {
        active: "overview",
        displayName: golf.displayName,
        sampleQuery: sampleQuery,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$WebsiteShell$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["PageIntro"], {
                label: "YOUR PLAYER DASHBOARD",
                title: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        "Welcome back,",
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                            lineNumber: 36,
                            columnNumber: 68
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("em", {
                            children: [
                                golf.displayName,
                                "."
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                            lineNumber: 36,
                            columnNumber: 74
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                    lineNumber: 36,
                    columnNumber: 53
                }, this),
                copy: "Everything you've played in The Maroon, connected to your account."
            }, void 0, false, {
                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                lineNumber: 36,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].section,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$WebsiteShell$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["SectionHeading"], {
                        label: "YOUR GOLF, IN ONE PLACE",
                        title: "Connected to your account"
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 38,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].cardGrid,
                        children: cards.map(({ icon: Icon, title, part, detail, href })=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("article", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].partCard,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].partTop,
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Icon, {
                                                size: 24,
                                                strokeWidth: 1.4,
                                                "aria-hidden": "true"
                                            }, void 0, false, {
                                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                                lineNumber: 40,
                                                columnNumber: 41
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: part.connected ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].connected : __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].notConnected,
                                                children: part.connected ? "● Connected" : "Can't load right now"
                                            }, void 0, false, {
                                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                                lineNumber: 40,
                                                columnNumber: 96
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                        lineNumber: 40,
                                        columnNumber: 9
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                        children: title
                                    }, void 0, false, {
                                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                        lineNumber: 41,
                                        columnNumber: 9
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        children: part.connected ? detail : "We couldn't read this part of your account. Try again soon."
                                    }, void 0, false, {
                                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                        lineNumber: 41,
                                        columnNumber: 25
                                    }, this),
                                    part.connected && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].open,
                                        href: href,
                                        children: [
                                            "Open ",
                                            title.toLowerCase(),
                                            " →"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                        lineNumber: 42,
                                        columnNumber: 28
                                    }, this)
                                ]
                            }, title, true, {
                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                lineNumber: 39,
                                columnNumber: 98
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 39,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                lineNumber: 37,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
        lineNumber: 35,
        columnNumber: 10
    }, this);
}
function WebsiteStats({ golf, filter, sampleQuery }) {
    const rounds = golf.rounds.connected ? golf.rounds.value : [];
    const s = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$insights$2f$stats$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["insights"])(rounds, filter);
    const link = (part)=>{
        const next = {
            ...filter,
            ...part
        };
        const q = new URLSearchParams(sampleQuery.replace(/^\?/, ""));
        q.set("range", next.range);
        if (next.only18) q.set("only18", "1");
        else q.delete("only18");
        return `/dashboard/stats?${q}`;
    };
    const statsNote = (n)=>n ? `From ${n} round${n === 1 ? "" : "s"} with stats tracked.` : "Turn on Track stats in the app to see these.";
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$DashboardShell$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DashboardShell"], {
        active: "stats",
        displayName: golf.displayName,
        sampleQuery: sampleQuery,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$WebsiteShell$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["PageIntro"], {
                label: "YOUR STATS",
                title: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        "Every round,",
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                            lineNumber: 55,
                            columnNumber: 56
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("em", {
                            children: "broken down."
                        }, void 0, false, {
                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                            lineNumber: 55,
                            columnNumber: 62
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                    lineNumber: 55,
                    columnNumber: 42
                }, this),
                copy: `${golf.displayName} · ${s.rounds} round${s.rounds === 1 ? "" : "s"} in this view`
            }, void 0, false, {
                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                lineNumber: 55,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].filters,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
                        "aria-label": "Rounds to include",
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].segment,
                        children: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$insights$2f$stats$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["INSIGHTS_RANGES"].map(([id, label])=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
                                href: link({
                                    range: id
                                }),
                                "aria-current": filter.range === id ? "true" : undefined,
                                children: label
                            }, id, false, {
                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                lineNumber: 57,
                                columnNumber: 108
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 57,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].toggle,
                        href: link({
                            only18: !filter.only18
                        }),
                        "aria-pressed": filter.only18,
                        children: "18-hole rounds only"
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 58,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                lineNumber: 56,
                columnNumber: 5
            }, this),
            !golf.rounds.connected ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].section,
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].empty,
                    children: "We couldn't load your rounds right now. Try again soon."
                }, void 0, false, {
                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                    lineNumber: 60,
                    columnNumber: 65
                }, this)
            }, void 0, false, {
                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                lineNumber: 60,
                columnNumber: 31
            }, this) : s.rounds === 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].section,
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].empty,
                    children: "No rounds here yet. Play a round in the app and your stats show up here."
                }, void 0, false, {
                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                    lineNumber: 61,
                    columnNumber: 60
                }, this)
            }, void 0, false, {
                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                lineNumber: 61,
                columnNumber: 26
            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["Fragment"], {
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Section, {
                        label: "01 · OVERVIEW",
                        title: "The big picture",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Tiles, {
                            items: [
                                [
                                    "Handicap index",
                                    num(s.overview.handicapIndex),
                                    s.overview.handicapChange === null ? undefined : `${signed(s.overview.handicapChange)} over 5 rounds`
                                ],
                                [
                                    "Rounds",
                                    String(s.overview.rounds),
                                    `${s.overview.eighteens} × 18 · ${s.overview.nines} × 9`
                                ],
                                [
                                    "Scoring average",
                                    num(s.overview.scoringAverage),
                                    "18-hole rounds"
                                ],
                                [
                                    "Average to par",
                                    signed(s.overview.averageToPar),
                                    "per 18 holes"
                                ],
                                [
                                    "Best round",
                                    s.overview.best ? String(s.overview.best.total) : "–",
                                    s.overview.best ? `${s.overview.best.course.name} · ${day(s.overview.best.datePlayed)}` : undefined
                                ],
                                [
                                    "Worst round",
                                    s.overview.worst ? String(s.overview.worst.total) : "–",
                                    s.overview.worst?.course.name
                                ],
                                [
                                    "Lowest 9",
                                    num(s.overview.lowestNine, 0)
                                ],
                                [
                                    "Last 5 vs career",
                                    num(s.overview.last5Average),
                                    s.overview.last5Average !== null && s.overview.careerAverage !== null ? s.overview.last5Average <= s.overview.careerAverage ? `▼ better than ${s.overview.careerAverage.toFixed(1)}` : `▲ worse than ${s.overview.careerAverage.toFixed(1)}` : undefined
                                ]
                            ]
                        }, void 0, false, {
                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                            lineNumber: 63,
                            columnNumber: 9
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 62,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Section, {
                        label: "02 · SCORING",
                        title: "How you score",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].mixBar,
                                role: "img",
                                "aria-label": "Score mix",
                                children: Object.keys(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$insights$2f$stats$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["SCORE_KIND_LABEL"]).map((k)=>s.scoring.mixPct[k] ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        "data-kind": k,
                                        style: {
                                            flexGrow: s.scoring.mixPct[k]
                                        },
                                        title: `${__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$insights$2f$stats$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["SCORE_KIND_LABEL"][k]} ${percent(s.scoring.mixPct[k])}`
                                    }, k, false, {
                                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                        lineNumber: 70,
                                        columnNumber: 155
                                    }, this) : null)
                            }, void 0, false, {
                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                lineNumber: 70,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].legend,
                                children: Object.keys(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$insights$2f$stats$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["SCORE_KIND_LABEL"]).map((k)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                "data-kind": k
                                            }, void 0, false, {
                                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                                lineNumber: 71,
                                                columnNumber: 110
                                            }, this),
                                            __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$insights$2f$stats$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["SCORE_KIND_LABEL"][k],
                                            " ",
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                                children: percent(s.scoring.mixPct[k])
                                            }, void 0, false, {
                                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                                lineNumber: 71,
                                                columnNumber: 151
                                            }, this),
                                            " ",
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("small", {
                                                children: [
                                                    "(",
                                                    s.scoring.mix[k],
                                                    ")"
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                                lineNumber: 71,
                                                columnNumber: 189
                                            }, this)
                                        ]
                                    }, k, true, {
                                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                        lineNumber: 71,
                                        columnNumber: 98
                                    }, this))
                            }, void 0, false, {
                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                lineNumber: 71,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Tiles, {
                                items: [
                                    [
                                        "Birdies per round",
                                        num(s.scoring.birdiesPerRound)
                                    ],
                                    [
                                        "Bogey-free rounds",
                                        String(s.scoring.bogeyFreeRounds)
                                    ],
                                    [
                                        "Bounce-back",
                                        percent(s.scoring.bounceBackPct),
                                        "birdie right after a bogey+"
                                    ],
                                    ...s.scoring.byPar.map((p)=>[
                                            `Par ${p.par}s`,
                                            signed(p.averageToPar, 2),
                                            `average to par · ${p.holes} holes`
                                        ]),
                                    [
                                        "Front 9",
                                        signed(s.scoring.frontNine),
                                        "average to par"
                                    ],
                                    [
                                        "Back 9",
                                        signed(s.scoring.backNine),
                                        "average to par"
                                    ]
                                ]
                            }, void 0, false, {
                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                lineNumber: 72,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].subhead,
                                children: "Average to par on each hole"
                            }, void 0, false, {
                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                lineNumber: 74,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].holeBars,
                                children: s.scoring.byHole.map((h)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        title: `Hole ${h.hole}: ${signed(h.averageToPar, 2)}`,
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                style: {
                                                    height: `${Math.min(100, Math.max(4, ((h.averageToPar ?? 0) + 0.5) * 60))}%`
                                                },
                                                "data-good": (h.averageToPar ?? 0) <= 0 || undefined
                                            }, void 0, false, {
                                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                                lineNumber: 75,
                                                columnNumber: 144
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("small", {
                                                children: h.hole
                                            }, void 0, false, {
                                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                                lineNumber: 75,
                                                columnNumber: 293
                                            }, this)
                                        ]
                                    }, h.hole, true, {
                                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                        lineNumber: 75,
                                        columnNumber: 71
                                    }, this))
                            }, void 0, false, {
                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                lineNumber: 75,
                                columnNumber: 9
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 69,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Section, {
                        label: "03 · OFF THE TEE",
                        title: "Driving",
                        note: statsNote(s.offTheTee.rounds),
                        children: [
                            s.offTheTee.drives > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].split,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        style: {
                                            flexGrow: s.offTheTee.missLeftPct ?? 0
                                        },
                                        children: [
                                            "Left ",
                                            percent(s.offTheTee.missLeftPct)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                        lineNumber: 78,
                                        columnNumber: 66
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        "data-hit": true,
                                        style: {
                                            flexGrow: s.offTheTee.fairwaysPct ?? 0
                                        },
                                        children: [
                                            "Fairway ",
                                            percent(s.offTheTee.fairwaysPct)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                        lineNumber: 78,
                                        columnNumber: 169
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        style: {
                                            flexGrow: s.offTheTee.missRightPct ?? 0
                                        },
                                        children: [
                                            "Right ",
                                            percent(s.offTheTee.missRightPct)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                        lineNumber: 78,
                                        columnNumber: 284
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                lineNumber: 78,
                                columnNumber: 36
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Tiles, {
                                items: [
                                    [
                                        "Fairways hit",
                                        percent(s.offTheTee.fairwaysPct),
                                        `${s.offTheTee.drives} drives`
                                    ],
                                    [
                                        "Penalties per round",
                                        num(s.offTheTee.penaltiesPerRound)
                                    ],
                                    [
                                        "When you hit the fairway",
                                        signed(s.offTheTee.toParWhenHit, 2),
                                        "average to par"
                                    ],
                                    [
                                        "When you miss it",
                                        signed(s.offTheTee.toParWhenMissed, 2),
                                        "average to par"
                                    ]
                                ]
                            }, void 0, false, {
                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                lineNumber: 79,
                                columnNumber: 9
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 77,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Section, {
                        label: "04 · APPROACH",
                        title: "Greens in regulation",
                        note: statsNote(s.approach.rounds),
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].approach,
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].green,
                                    "aria-label": "Where you miss greens",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            "data-dir": "long",
                                            children: [
                                                "Long",
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                                    lineNumber: 83,
                                                    columnNumber: 102
                                                }, this),
                                                percent(s.approach.miss.long)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                            lineNumber: 83,
                                            columnNumber: 76
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            "data-dir": "left",
                                            children: [
                                                "Left",
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                                    lineNumber: 83,
                                                    columnNumber: 172
                                                }, this),
                                                percent(s.approach.miss.left)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                            lineNumber: 83,
                                            columnNumber: 146
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                            children: [
                                                percent(s.approach.girPct),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("small", {
                                                    children: "GIR"
                                                }, void 0, false, {
                                                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                                    lineNumber: 83,
                                                    columnNumber: 247
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                            lineNumber: 83,
                                            columnNumber: 216
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            "data-dir": "right",
                                            children: [
                                                "Right",
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                                    lineNumber: 83,
                                                    columnNumber: 297
                                                }, this),
                                                percent(s.approach.miss.right)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                            lineNumber: 83,
                                            columnNumber: 269
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            "data-dir": "short",
                                            children: [
                                                "Short",
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                                    lineNumber: 83,
                                                    columnNumber: 370
                                                }, this),
                                                percent(s.approach.miss.short)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                            lineNumber: 83,
                                            columnNumber: 342
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                    lineNumber: 83,
                                    columnNumber: 11
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Tiles, {
                                    items: [
                                        ...s.approach.girByPar.map((p)=>[
                                                `GIR on par ${p.par}s`,
                                                percent(p.pct)
                                            ]),
                                        [
                                            "With the green",
                                            signed(s.approach.toParWithGreen, 2),
                                            "average to par"
                                        ],
                                        [
                                            "Without it",
                                            signed(s.approach.toParWithoutGreen, 2),
                                            "average to par"
                                        ]
                                    ]
                                }, void 0, false, {
                                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                    lineNumber: 84,
                                    columnNumber: 11
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                            lineNumber: 82,
                            columnNumber: 9
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 81,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Section, {
                        label: "05 · SHORT GAME & PUTTING",
                        title: "On and around the green",
                        note: statsNote(s.putting.rounds),
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Tiles, {
                            items: [
                                [
                                    "Putts per round",
                                    num(s.putting.puttsPerRound)
                                ],
                                [
                                    "Putts per green hit",
                                    num(s.putting.puttsPerGir, 2)
                                ],
                                [
                                    "1-putts",
                                    percent(s.putting.onePuttPct)
                                ],
                                [
                                    "3-putts",
                                    percent(s.putting.threePuttPct),
                                    `${num(s.putting.threePuttsPerRound)} per round`
                                ],
                                [
                                    "Scrambling",
                                    percent(s.putting.scramblingPct),
                                    "par or better after missing the green"
                                ]
                            ]
                        }, void 0, false, {
                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                            lineNumber: 88,
                            columnNumber: 9
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 87,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Section, {
                        label: "06 · TRENDS",
                        title: "Over time",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].charts,
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Chart, {
                                    title: "Score (18 holes)",
                                    points: s.trends.score,
                                    lowerIsBetter: true
                                }, void 0, false, {
                                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                    lineNumber: 92,
                                    columnNumber: 11
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Chart, {
                                    title: "Handicap index",
                                    points: s.trends.handicap,
                                    lowerIsBetter: true
                                }, void 0, false, {
                                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                    lineNumber: 93,
                                    columnNumber: 11
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Chart, {
                                    title: "Fairways hit %",
                                    points: s.trends.fairways
                                }, void 0, false, {
                                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                    lineNumber: 94,
                                    columnNumber: 11
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Chart, {
                                    title: "Greens hit %",
                                    points: s.trends.greens
                                }, void 0, false, {
                                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                    lineNumber: 95,
                                    columnNumber: 11
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Chart, {
                                    title: "Putts per round",
                                    points: s.trends.putts,
                                    lowerIsBetter: true
                                }, void 0, false, {
                                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                    lineNumber: 96,
                                    columnNumber: 11
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                            lineNumber: 91,
                            columnNumber: 9
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 90,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Section, {
                        label: "07 · COURSES",
                        title: "Where you've played",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Table, {
                            head: [
                                "Course",
                                "Rounds",
                                "Average",
                                "Best"
                            ],
                            rows: s.courses.map((c)=>[
                                    c.name,
                                    String(c.rounds),
                                    num(c.average),
                                    c.best === null ? "–" : String(c.best)
                                ])
                        }, void 0, false, {
                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                            lineNumber: 100,
                            columnNumber: 9
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 99,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Section, {
                        label: "08 · BY TYPE OF ROUND",
                        title: "Play, trips, tournaments, leagues",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Table, {
                            head: [
                                "Type",
                                "Rounds",
                                "Average",
                                "Best"
                            ],
                            rows: s.sources.map((c)=>[
                                    c.name,
                                    String(c.rounds),
                                    num(c.average),
                                    c.best === null ? "–" : String(c.best)
                                ])
                        }, void 0, false, {
                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                            lineNumber: 103,
                            columnNumber: 9
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 102,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Section, {
                        label: "09 · RECORDS",
                        title: "Your best moments",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Tiles, {
                            items: [
                                [
                                    "Best round",
                                    s.records.best ? String(s.records.best.total) : "–",
                                    s.records.best ? `${s.records.best.course.name} · ${day(s.records.best.datePlayed)}` : undefined
                                ],
                                [
                                    "Most birdies in a round",
                                    s.records.mostBirdies ? String(s.records.mostBirdies.birdies) : "–",
                                    s.records.mostBirdies ? `${s.records.mostBirdies.round.course.name} · ${day(s.records.mostBirdies.round.datePlayed)}` : undefined
                                ],
                                [
                                    "Longest run of pars or better",
                                    `${s.records.longestParStreak} holes`
                                ],
                                [
                                    "Eagles",
                                    String(s.records.eagles.length),
                                    s.records.eagles[0] ? `Latest: hole ${s.records.eagles.at(-1).hole}, ${s.records.eagles.at(-1).course}` : undefined
                                ],
                                [
                                    "Holes-in-one",
                                    String(s.records.holesInOne.length),
                                    s.records.holesInOne[0] ? `Hole ${s.records.holesInOne[0].hole}, ${s.records.holesInOne[0].course} · ${day(s.records.holesInOne[0].date)}` : undefined
                                ]
                            ]
                        }, void 0, false, {
                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                            lineNumber: 106,
                            columnNumber: 9
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 105,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                lineNumber: 61,
                columnNumber: 177
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
        lineNumber: 54,
        columnNumber: 10
    }, this);
}
function WebsiteHistory({ golf, sampleQuery }) {
    const rounds = golf.rounds.connected ? [
        ...golf.rounds.value
    ].sort((a, b)=>b.datePlayed.localeCompare(a.datePlayed)) : [];
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$DashboardShell$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DashboardShell"], {
        active: "history",
        displayName: golf.displayName,
        sampleQuery: sampleQuery,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$WebsiteShell$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["PageIntro"], {
                label: "YOUR HISTORY",
                title: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        "Every round,",
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                            lineNumber: 119,
                            columnNumber: 58
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("em", {
                            children: "card by card."
                        }, void 0, false, {
                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                            lineNumber: 119,
                            columnNumber: 64
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                    lineNumber: 119,
                    columnNumber: 44
                }, this),
                copy: "Look back at every round you've played. Open one to see the scorecard."
            }, void 0, false, {
                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                lineNumber: 119,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].section,
                id: "rounds",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$WebsiteShell$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["SectionHeading"], {
                        label: `${rounds.length} SAVED ROUNDS`,
                        title: "Rounds"
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 121,
                        columnNumber: 7
                    }, this),
                    !golf.rounds.connected ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].empty,
                        children: "We couldn't load your rounds right now."
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 122,
                        columnNumber: 33
                    }, this) : rounds.length === 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].empty,
                        children: "No rounds yet. Play a round in the app and it shows up here."
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 122,
                        columnNumber: 134
                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].rounds,
                        children: rounds.map((r)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("details", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].roundRow,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("summary", {
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].roundDate,
                                                children: day(r.datePlayed)
                                            }, void 0, false, {
                                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                                lineNumber: 124,
                                                columnNumber: 20
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].roundCourse,
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                                        children: r.course.name
                                                    }, void 0, false, {
                                                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                                        lineNumber: 124,
                                                        columnNumber: 118
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("small", {
                                                        children: [
                                                            r.tee?.name,
                                                            r.holesPlayed === 9 ? "9 holes" : "18 holes",
                                                            r.format
                                                        ].filter(Boolean).join(" · ")
                                                    }, void 0, false, {
                                                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                                        lineNumber: 124,
                                                        columnNumber: 140
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                                lineNumber: 124,
                                                columnNumber: 81
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].roundScore,
                                                children: [
                                                    r.total,
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("small", {
                                                        children: toParText(toPar(r))
                                                    }, void 0, false, {
                                                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                                        lineNumber: 124,
                                                        columnNumber: 306
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                                lineNumber: 124,
                                                columnNumber: 261
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                        lineNumber: 124,
                                        columnNumber: 11
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Scorecard, {
                                        round: r
                                    }, void 0, false, {
                                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                        lineNumber: 125,
                                        columnNumber: 11
                                    }, this)
                                ]
                            }, r.id, true, {
                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                lineNumber: 123,
                                columnNumber: 61
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 123,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                lineNumber: 120,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
        lineNumber: 118,
        columnNumber: 10
    }, this);
}
function WebsiteTrips({ golf, sampleQuery }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$DashboardShell$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DashboardShell"], {
        active: "trips",
        displayName: golf.displayName,
        sampleQuery: sampleQuery,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$WebsiteShell$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["PageIntro"], {
                label: "YOUR GOLF TRIPS",
                title: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        "Every trip,",
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                            lineNumber: 134,
                            columnNumber: 60
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("em", {
                            children: "in one place."
                        }, void 0, false, {
                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                            lineNumber: 134,
                            columnNumber: 66
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                    lineNumber: 134,
                    columnNumber: 47
                }, this),
                copy: "The trips you're on and the ones you've played. Open the app to plan, score and chat."
            }, void 0, false, {
                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                lineNumber: 134,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].how,
                id: "trips",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$WebsiteShell$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["SectionHeading"], {
                        label: "GOLF TRIPS",
                        title: "Trips"
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 136,
                        columnNumber: 7
                    }, this),
                    !golf.trips.connected ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].empty,
                        children: "We couldn't load your trips right now."
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 137,
                        columnNumber: 32
                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].cardGrid,
                        children: [
                            [
                                ...golf.trips.value.current.map((t)=>({
                                        t,
                                        when: "Coming up"
                                    })),
                                ...golf.trips.value.past.map((t)=>({
                                        t,
                                        when: "Played"
                                    }))
                            ].map(({ t, when })=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("article", {
                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].partCard,
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].eyebrow,
                                            children: [
                                                when.toUpperCase(),
                                                t.role === "organizer" ? " · ORGANIZER" : ""
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                            lineNumber: 139,
                                            columnNumber: 11
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                            children: t.name
                                        }, void 0, false, {
                                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                            lineNumber: 139,
                                            columnNumber: 109
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            children: [
                                                t.destination,
                                                t.startDate ? day(t.startDate) : null,
                                                `${t.playerCount} players`
                                            ].filter(Boolean).join(" · ")
                                        }, void 0, false, {
                                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                            lineNumber: 139,
                                            columnNumber: 126
                                        }, this)
                                    ]
                                }, `${t.name}${t.startDate}`, true, {
                                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                    lineNumber: 138,
                                    columnNumber: 162
                                }, this)),
                            golf.trips.value.current.length + golf.trips.value.past.length === 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].empty,
                                children: "No trips yet."
                            }, void 0, false, {
                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                lineNumber: 141,
                                columnNumber: 82
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 137,
                        columnNumber: 110
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                lineNumber: 135,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
        lineNumber: 133,
        columnNumber: 10
    }, this);
}
function WebsiteTournaments({ golf, sampleQuery }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$DashboardShell$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DashboardShell"], {
        active: "tournaments",
        displayName: golf.displayName,
        sampleQuery: sampleQuery,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$WebsiteShell$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["PageIntro"], {
                label: "YOUR TOURNAMENTS",
                title: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        "Every tournament,",
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                            lineNumber: 150,
                            columnNumber: 67
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("em", {
                            children: "every team."
                        }, void 0, false, {
                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                            lineNumber: 150,
                            columnNumber: 73
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                    lineNumber: 150,
                    columnNumber: 48
                }, this),
                copy: "The tournaments you've played, where, and who you played for."
            }, void 0, false, {
                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                lineNumber: 150,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].section,
                id: "tournaments",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$WebsiteShell$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["SectionHeading"], {
                        label: "TOURNAMENTS",
                        title: "Tournaments"
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 152,
                        columnNumber: 7
                    }, this),
                    !golf.tournaments.connected ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].empty,
                        children: "We couldn't load your tournaments right now."
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 153,
                        columnNumber: 38
                    }, this) : golf.tournaments.value.length === 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].empty,
                        children: "No tournaments yet."
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 153,
                        columnNumber: 160
                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(Table, {
                        head: [
                            "Tournament",
                            "Year",
                            "Where",
                            "Team"
                        ],
                        rows: golf.tournaments.value.map((t)=>[
                                t.name,
                                String(t.year),
                                t.destination ?? "–",
                                t.team ? `${t.team.name}${t.isCaptain ? " (captain)" : ""}` : "–"
                            ])
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 154,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                lineNumber: 151,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
        lineNumber: 149,
        columnNumber: 10
    }, this);
}
function WebsiteUnfinished({ active }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$DashboardShell$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DashboardShell"], {
        active: active,
        displayName: null,
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$WebsiteShell$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["PageIntro"], {
            label: "ALMOST THERE",
            title: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["Fragment"], {
                children: [
                    "Finish setting up",
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 162,
                        columnNumber: 63
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("em", {
                        children: "in the app."
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 162,
                        columnNumber: 69
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                lineNumber: 162,
                columnNumber: 44
            }, this),
            copy: "Your account is signed in, but its setup isn't finished. Open The Maroon app to finish, then your stats and history show up here."
        }, void 0, false, {
            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
            lineNumber: 162,
            columnNumber: 5
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
        lineNumber: 161,
        columnNumber: 10
    }, this);
}
function Tiles({ items }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].tiles,
        children: items.map(([label, value, note])=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].tile,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: label
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 168,
                        columnNumber: 118
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                        children: value
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 168,
                        columnNumber: 132
                    }, this),
                    note && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("small", {
                        children: note
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 168,
                        columnNumber: 155
                    }, this)
                ]
            }, label, true, {
                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                lineNumber: 168,
                columnNumber: 77
            }, this))
    }, void 0, false, {
        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
        lineNumber: 168,
        columnNumber: 10
    }, this);
}
function Section({ label, title, note, children }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].statSection,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].sectionHeading,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$marketing$2f$MarketingWebsite$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].eyebrow,
                        children: label
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 171,
                        columnNumber: 87
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        children: title
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 171,
                        columnNumber: 126
                    }, this),
                    note && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: note
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 171,
                        columnNumber: 151
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                lineNumber: 171,
                columnNumber: 50
            }, this),
            children
        ]
    }, void 0, true, {
        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
        lineNumber: 171,
        columnNumber: 10
    }, this);
}
function Table({ head, rows }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].tableWrap,
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("table", {
            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].table,
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("thead", {
                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("tr", {
                        children: head.map((h)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                scope: "col",
                                children: h
                            }, h, false, {
                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                lineNumber: 174,
                                columnNumber: 104
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 174,
                        columnNumber: 83
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                    lineNumber: 174,
                    columnNumber: 76
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("tbody", {
                    children: rows.map((row)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("tr", {
                            children: row.map((cell, i)=>i === 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                    scope: "row",
                                    children: cell
                                }, i, false, {
                                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                    lineNumber: 174,
                                    columnNumber: 233
                                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                    children: cell
                                }, i, false, {
                                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                    lineNumber: 174,
                                    columnNumber: 271
                                }, this))
                        }, row.join("|"), false, {
                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                            lineNumber: 174,
                            columnNumber: 177
                        }, this))
                }, void 0, false, {
                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                    lineNumber: 174,
                    columnNumber: 151
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
            lineNumber: 174,
            columnNumber: 44
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
        lineNumber: 174,
        columnNumber: 10
    }, this);
}
/** A small line chart: newest on the right; a dashed line at the average. */ function Chart({ title, points, lowerIsBetter = false }) {
    if (points.length < 2) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("figure", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].chart,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("figcaption", {
                children: title
            }, void 0, false, {
                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                lineNumber: 179,
                columnNumber: 66
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].chartEmpty,
                children: "Not enough rounds yet."
            }, void 0, false, {
                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                lineNumber: 179,
                columnNumber: 98
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
        lineNumber: 179,
        columnNumber: 33
    }, this);
    const values = points.map((p)=>p.value), min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
    const x = (i)=>i / (points.length - 1) * 300, y = (v)=>90 - (v - min) / span * 80;
    const mean = values.reduce((a, b)=>a + b, 0) / values.length;
    const first = values[0], last = values.at(-1), better = lowerIsBetter ? last < first : last > first;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("figure", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].chart,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("figcaption", {
                children: [
                    title,
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        "data-better": better || undefined,
                        children: last.toFixed(title.includes("%") ? 0 : 1)
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 185,
                        columnNumber: 24
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                lineNumber: 185,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                viewBox: "0 0 300 100",
                role: "img",
                "aria-label": `${title}: from ${first} to ${last}`,
                preserveAspectRatio: "none",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("line", {
                        x1: "0",
                        x2: "300",
                        y1: y(mean),
                        y2: y(mean),
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].chartMean
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 187,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("polyline", {
                        points: points.map((p, i)=>`${x(i)},${y(p.value)}`).join(" "),
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].chartLine
                    }, void 0, false, {
                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                        lineNumber: 188,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                lineNumber: 186,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("small", {
                children: [
                    day(points[0].date),
                    " – ",
                    day(points.at(-1).date)
                ]
            }, void 0, true, {
                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                lineNumber: 190,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
        lineNumber: 184,
        columnNumber: 10
    }, this);
}
/** One round's card: front and back nine with par, score and (when tracked) putts. */ function Scorecard({ round }) {
    const nines = [
        round.holes.filter((h)=>h.number <= 9),
        round.holes.filter((h)=>h.number > 9)
    ].filter((n)=>n.length);
    const putts = round.holes.some((h)=>h.putts != null);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].card,
        children: nines.map((nine, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].tableWrap,
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("table", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$website$2f$Insights$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].cardTable,
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("thead", {
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("tr", {
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                        scope: "row",
                                        children: "Hole"
                                    }, void 0, false, {
                                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                        lineNumber: 199,
                                        columnNumber: 16
                                    }, this),
                                    nine.map((h)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                            children: h.number
                                        }, h.number, false, {
                                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                            lineNumber: 199,
                                            columnNumber: 58
                                        }, this)),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                        children: i === 0 ? "Out" : "In"
                                    }, void 0, false, {
                                        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                        lineNumber: 199,
                                        columnNumber: 94
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                lineNumber: 199,
                                columnNumber: 12
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                            lineNumber: 199,
                            columnNumber: 5
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("tbody", {
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("tr", {
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                            scope: "row",
                                            children: "Par"
                                        }, void 0, false, {
                                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                            lineNumber: 201,
                                            columnNumber: 11
                                        }, this),
                                        nine.map((h)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                                children: h.par
                                            }, h.number, false, {
                                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                                lineNumber: 201,
                                                columnNumber: 52
                                            }, this)),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                            children: nine.reduce((a, h)=>a + h.par, 0)
                                        }, void 0, false, {
                                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                            lineNumber: 201,
                                            columnNumber: 85
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                    lineNumber: 201,
                                    columnNumber: 7
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("tr", {
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                            scope: "row",
                                            children: "Score"
                                        }, void 0, false, {
                                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                            lineNumber: 202,
                                            columnNumber: 11
                                        }, this),
                                        nine.map((h)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                                "data-mark": h.strokes - h.par <= -2 ? "eagle" : h.strokes < h.par ? "birdie" : h.strokes === h.par ? undefined : h.strokes - h.par === 1 ? "bogey" : "double",
                                                children: h.strokes
                                            }, h.number, false, {
                                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                                lineNumber: 202,
                                                columnNumber: 54
                                            }, this)),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                                children: nine.reduce((a, h)=>a + h.strokes, 0)
                                            }, void 0, false, {
                                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                                lineNumber: 202,
                                                columnNumber: 253
                                            }, this)
                                        }, void 0, false, {
                                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                            lineNumber: 202,
                                            columnNumber: 249
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                    lineNumber: 202,
                                    columnNumber: 7
                                }, this),
                                putts && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("tr", {
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                            scope: "row",
                                            children: "Putts"
                                        }, void 0, false, {
                                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                            lineNumber: 203,
                                            columnNumber: 21
                                        }, this),
                                        nine.map((h)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                                children: h.putts ?? "–"
                                            }, h.number, false, {
                                                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                                lineNumber: 203,
                                                columnNumber: 64
                                            }, this)),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                            children: nine.reduce((a, h)=>a + (h.putts ?? 0), 0)
                                        }, void 0, false, {
                                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                            lineNumber: 203,
                                            columnNumber: 106
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                                    lineNumber: 203,
                                    columnNumber: 17
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                            lineNumber: 200,
                            columnNumber: 5
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                    lineNumber: 198,
                    columnNumber: 105
                }, this)
            }, i, false, {
                fileName: "[project]/components/website/WebsiteGolfPages.tsx",
                lineNumber: 198,
                columnNumber: 63
            }, this))
    }, void 0, false, {
        fileName: "[project]/components/website/WebsiteGolfPages.tsx",
        lineNumber: 198,
        columnNumber: 10
    }, this);
}
}),
"[project]/lib/data/activeSeasonOverlay.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "formatDateLabel",
    ()=>formatDateLabel,
    "getConfirmedRoster",
    ()=>getConfirmedRoster,
    "getLiveTeamForPlayer",
    ()=>getLiveTeamForPlayer,
    "getNextTournament",
    ()=>getNextTournament,
    "getNextTournamentOverride",
    ()=>getNextTournamentOverride,
    "getNextVenue",
    ()=>getNextVenue,
    "getUpcomingRoundSchedule",
    ()=>getUpcomingRoundSchedule,
    "getVenueBySlugAsync",
    ()=>getVenueBySlugAsync
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$seasonCatalog$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/seasonCatalog.ts [app-rsc] (ecmascript)");
// lib/data/activeSeasonOverlay.ts
//
// Server-only. This file imports @/lib/supabase/server, which pulls in
// next/headers transitively — importing it from anywhere reachable by a
// Client Component breaks `npm run build`. Only import this file from a
// true Server Component (see Task 10). Never import it from
// lib/data/index.ts itself, and never re-export its functions from there
// — that would poison every Client Component that imports anything else
// from lib/data/index.ts.
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/supabase/server.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/index.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$liveCourseSchedule$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/liveCourseSchedule.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$confirmedRoster$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/confirmedRoster.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/index.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$portal$2f$allPlayers$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/portal/allPlayers.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/editionScope.ts [app-rsc] (ecmascript)");
;
;
;
;
;
;
;
;
function formatDateLabel(begin, end) {
    const b = new Date(`${begin}T00:00:00`);
    const e = new Date(`${end}T00:00:00`);
    const monthFmt = new Intl.DateTimeFormat("en-US", {
        month: "long"
    });
    if (b.getFullYear() === e.getFullYear() && b.getMonth() === e.getMonth()) {
        return `${monthFmt.format(b)} ${b.getDate()}–${e.getDate()}, ${e.getFullYear()}`;
    }
    const dayFmt = new Intl.DateTimeFormat("en-US", {
        month: "long",
        day: "numeric"
    });
    const beginStr = b.getFullYear() === e.getFullYear() ? `${dayFmt.format(b)}` : `${dayFmt.format(b)}, ${b.getFullYear()}`;
    return `${beginStr} – ${dayFmt.format(e)}, ${e.getFullYear()}`;
}
async function getNextTournament() {
    return (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$seasonCatalog$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getSeasonCatalog"])()).nextTournament;
}
/**
 * The courses assigned to any of this season's rounds in Admin Center's
 * round setup (`live_round_state.course_id` -> `live_courses`), converted
 * to the public VenueCourse shape. Empty until a host assigns at least one
 * course to a round.
 */ async function getActiveSeasonCourses(edition) {
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const { data: rounds } = await service.from("live_round_state").select("course_id").match((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["editionFilter"])(edition)).eq("course_locked", true);
    const courseIds = [
        ...new Set((rounds ?? []).map((round)=>round.course_id).filter((id)=>Boolean(id)))
    ];
    if (!courseIds.length) return [];
    const { data: courses } = await service.from("live_courses").select("id, name, holes").in("id", courseIds);
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$liveCourseSchedule$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["buildVenueCoursesFromLive"])((courses ?? []).map((course)=>({
            id: course.id,
            name: course.name,
            holes: course.holes
        })));
}
async function getNextVenue() {
    const current = await getNextTournament();
    const courses = await getActiveSeasonCourses((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["maroonEdition"])(current.year));
    return {
        year: current.year,
        venueName: current.venue,
        courses,
        sessions: []
    };
}
async function getVenueBySlugAsync(slug) {
    const year = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$seasonCatalog$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["nativeSeasonYear"])(slug);
    if (year) {
        const edition = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["maroonEdition"])(year);
        const courses = await getActiveSeasonCourses(edition);
        const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
        const { data: settings } = await service.from("live_tournament_settings").select("venue_name, venue_locked").match((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["editionFilter"])(edition)).maybeSingle();
        return {
            year,
            venueName: settings?.venue_locked ? settings.venue_name ?? undefined : undefined,
            courses,
            sessions: []
        };
    }
    return __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["pastVenues"][slug];
}
async function getNextTournamentOverride() {
    const t = await getNextTournament();
    return {
        venue: t.venue,
        dateLabel: t.dateLabel
    };
}
async function getUpcomingRoundSchedule(seasonYear) {
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const active = {
        season_year: (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$seasonCatalog$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getSeasonCatalog"])()).nextTournament.year
    };
    if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
    ;
    const edition = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["maroonEdition"])(seasonYear ?? active.season_year);
    const { data: rounds, error } = await service.from("live_round_state").select("round, date, format, course_id").match((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["editionFilter"])(edition)).eq("course_locked", true).order("round");
    if (error || !rounds?.length) return [];
    const courseIds = [
        ...new Set(rounds.map((round)=>round.course_id).filter((id)=>Boolean(id)))
    ];
    const { data: courses } = courseIds.length ? await service.from("live_courses").select("id, name").in("id", courseIds) : {
        data: []
    };
    const courseNames = new Map((courses ?? []).map((course)=>[
            course.id,
            course.name
        ]));
    return rounds.map((round)=>({
            session: round.round,
            date: round.date ?? null,
            courseName: round.course_id ? courseNames.get(round.course_id) ?? null : null,
            format: round.format ?? null
        }));
}
async function getConfirmedRoster(section) {
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const active = {
        season_year: (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$seasonCatalog$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getSeasonCatalog"])(section)).nextTournament.year
    };
    const edition = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["maroonEdition"])(active.season_year);
    if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
    ;
    const [{ data: roster, error }, { data: locks, error: locksError }] = await Promise.all([
        service.from("live_roster").select("player_slug, team").match((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["editionFilter"])(edition)),
        service.from("live_roster_assignment_locks").select("player_slug").match((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["editionFilter"])(edition))
    ]);
    if (error || locksError || !roster?.length) return [];
    const entries = roster.map((row)=>({
            seasonYear: active.season_year,
            playerSlug: row.player_slug,
            team: row.team
        }));
    const filtered = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$confirmedRoster$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["filterLockedRoster"])(entries, (locks ?? []).map((lock)=>lock.player_slug));
    if (!filtered.length) return [];
    const allPlayers = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$portal$2f$allPlayers$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getAllPlayerRows"])();
    const nameBySlug = new Map(allPlayers.map((p)=>[
            p.playerSlug,
            p.fullName
        ]));
    return filtered.map((entry)=>({
            ...entry,
            displayName: nameBySlug.get(entry.playerSlug) ?? entry.playerSlug,
            avatarSrc: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getPlayerProfileBySlug"])(entry.playerSlug)?.avatarSrc ?? null
        }));
}
async function getLiveTeamForPlayer(playerSlug) {
    const roster = await getConfirmedRoster();
    return roster.find((entry)=>entry.playerSlug === playerSlug)?.team ?? null;
}
}),
"[project]/lib/data/archivedScorecards.ts [app-rsc] (ecmascript) <locals>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "assignArchiveTeeSetup",
    ()=>assignArchiveTeeSetup,
    "getArchivedHandicapRounds",
    ()=>getArchivedHandicapRounds,
    "getArchivedRoundLabels",
    ()=>getArchivedRoundLabels,
    "getArchivedRoundScorecard",
    ()=>getArchivedRoundScorecard,
    "getArchivedTournamentRounds",
    ()=>getArchivedTournamentRounds,
    "getOrphanArchivedRounds",
    ()=>getOrphanArchivedRounds,
    "getScorecardsForTournament",
    ()=>getScorecardsForTournament,
    "getShotVideoUrls",
    ()=>getShotVideoUrls
]);
// lib/data/archivedScorecards.ts
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$seasonCatalog$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/seasonCatalog.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/supabase/server.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$r2$2f$client$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/r2/client.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$courseLibraryMatch$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/courseLibraryMatch.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$canonicalCourse$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/canonicalCourse.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/index.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$roundFormatSetups$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/roundFormatSetups.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$futureRounds$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/futureRounds.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/index.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$teeSetup$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/teeSetup.ts [app-rsc] (ecmascript)");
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
async function getArchivedHandicapRounds(playerSlug) {
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const rounds = [];
    for(let from = 0;; from += 1000){
        const { data, error } = await service.from("archived_scorecard_rounds").select("id, player_slug, tournament_slug, round, course, format, handicap_setup, played_on").eq("player_slug", playerSlug).order("id").range(from, from + 999);
        if (error) throw new Error("Could not load archived handicap rounds.");
        rounds.push(...data ?? []);
        if (!data || data.length < 1000) break;
    }
    const totals = new Map();
    // Batch IDs and paginate holes so a long career cannot hit the response cap.
    for(let offset = 0; offset < rounds.length; offset += 100){
        const ids = rounds.slice(offset, offset + 100).map((round)=>round.id);
        for(let from = 0;; from += 1000){
            const { data, error } = await service.from("archived_scorecard_holes").select("round_id, hole, score").in("round_id", ids).order("round_id").order("hole").range(from, from + 999);
            if (error) throw new Error("Could not load archived handicap scores.");
            for (const hole of data ?? []){
                if (hole.score <= 0) continue;
                const total = totals.get(hole.round_id) ?? {
                    total: 0,
                    holes: 0
                };
                total.total += hole.score;
                total.holes += 1;
                totals.set(hole.round_id, total);
            }
            if (!data || data.length < 1000) break;
        }
    }
    const { data: library, error: libraryError } = await service.from("live_courses").select("id, name");
    if (libraryError) throw new Error("Could not match archived courses to the course library.");
    const setups = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$roundFormatSetups$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getRoundFormatSetups"])();
    const historical = rounds.map((round)=>{
        const tournament = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getTournament"])(round.tournament_slug);
        const total = totals.get(round.id);
        const setup = setups.find((entry)=>entry.seasonYear === tournament?.year && entry.round === round.round);
        const teeSetup = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$teeSetup$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["mapHandicapSetup"])(setup ? setup.teeSetup : round.handicap_setup);
        const course = (library ?? []).find((entry)=>entry.id === teeSetup?.courseId) ?? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$courseLibraryMatch$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["matchCourseLibrary"])(round.course, library ?? []);
        return {
            id: round.id,
            tournamentSlug: round.tournament_slug,
            tournamentLabel: tournament?.editionLabel ?? round.tournament_slug,
            tournamentDate: tournament?.startDate ?? "",
            round: round.round,
            courseName: setup?.courseName ?? course?.name ?? round.course,
            courseLibraryId: course?.id ?? null,
            format: round.format,
            totalScore: total?.total ?? null,
            holesPlayed: total?.holes ?? 0,
            datePlayed: setup?.datePlayed ?? round.played_on ?? null,
            teeSetup
        };
    });
    const future = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$futureRounds$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getFutureHandicapRounds"])(playerSlug, setups);
    const historicalKeys = new Set(rounds.map((r)=>`${(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getTournament"])(r.tournament_slug)?.year}:${r.round}`));
    return [
        ...historical,
        ...future.filter((r)=>!historicalKeys.has(`${r.seasonYear}:${r.round}`))
    ];
}
async function getOrphanArchivedRounds(tournamentSlug, knownRounds) {
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const rows = await fetchAllRows("getOrphanArchivedRounds", (from, to)=>service.from("archived_scorecard_rounds").select("round, format, player_slug").eq("tournament_slug", tournamentSlug).range(from, to));
    const groups = new Map();
    for (const row of rows){
        if (row.round >= 1 && row.round <= knownRounds) continue; // already covered by the match schedule
        const group = groups.get(row.round) ?? {
            round: row.round,
            format: row.format,
            players: []
        };
        group.players.push(row.player_slug);
        groups.set(row.round, group);
    }
    return [
        ...groups.values()
    ].map((group)=>({
            ...group,
            players: group.players.sort()
        })).sort((a, b)=>a.round - b.round);
}
// PostgREST caps a single request at 1000 rows by default — silently, with
// no error, just a truncated result. A whole tournament's hole rows (players
// × rounds × 18) crosses that once there are enough players/rounds (2026
// Palm Springs already does: 12 players × 6 rounds × 18 holes = 1296), so
// any query that can return "every hole row for a tournament" has to page
// through results rather than assume one request covers everything.
const MAX_ROWS_PER_PAGE = 1000;
async function fetchAllRows(label, runQuery) {
    const rows = [];
    let from = 0;
    for(;;){
        const { data, error } = await runQuery(from, from + MAX_ROWS_PER_PAGE - 1);
        if (error) {
            console.error(`${label}: failed to load a page`, error);
            break;
        }
        const page = data ?? [];
        rows.push(...page);
        if (page.length < MAX_ROWS_PER_PAGE) break;
        from += MAX_ROWS_PER_PAGE;
    }
    return rows;
}
function toHoleStat(row) {
    return {
        hole: row.hole,
        par: row.par,
        yards: row.yards,
        score: row.score,
        putts: row.putts,
        fir: row.fir === "X" ? "X" : Number(row.fir),
        gir: row.gir ? 1 : 0,
        diff: row.score > 0 ? row.score - row.par : 0
    };
}
function toRoundScorecard(round, holes) {
    const holeStats = holes.filter((h)=>h.round_id === round.id).sort((a, b)=>a.hole - b.hole).map(toHoleStat);
    const played = holeStats.filter((h)=>h.score > 0);
    const firApplicable = holeStats.filter((h)=>h.fir !== "X");
    return {
        round: round.round,
        course: round.course,
        format: round.format ?? undefined,
        total: played.reduce((s, h)=>s + h.score, 0),
        toPar: played.reduce((s, h)=>s + (h.score - h.par), 0),
        putts: played.reduce((s, h)=>s + h.putts, 0),
        girHit: holeStats.filter((h)=>h.gir === 1).length,
        girTotal: holeStats.length,
        firHit: firApplicable.filter((h)=>h.fir === 1).length,
        firTotal: firApplicable.length,
        holes: holeStats
    };
}
function teamFor(roster, playerId) {
    return roster.maroon.some((n)=>n.toLowerCase() === playerId.toLowerCase()) ? "maroon" : "white";
}
async function getScorecardsForTournament(tournament) {
    const nativeYear = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$seasonCatalog$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["nativeSeasonYear"])(tournament.slug);
    if (nativeYear) return (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$seasonCatalog$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getSeasonTournament"])(nativeYear)).scorecards ?? [];
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const rounds = await fetchAllRows("getScorecardsForTournament", (from, to)=>service.from("archived_scorecard_rounds").select("id, player_slug, round, course, format").eq("tournament_slug", tournament.slug).range(from, to));
    if (rounds.length === 0) return [];
    const roundIds = rounds.map((r)=>r.id);
    const holes = await fetchAllRows("getScorecardsForTournament", (from, to)=>service.from("archived_scorecard_holes").select("round_id, hole, par, yards, score, putts, fir, gir").in("round_id", roundIds).range(from, to));
    const bySlug = new Map();
    for (const round of rounds){
        const arr = bySlug.get(round.player_slug) ?? [];
        arr.push(round);
        bySlug.set(round.player_slug, arr);
    }
    return [
        ...bySlug.entries()
    ].map(([slug, playerRounds])=>{
        const profile = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["playerProfiles"].find((p)=>p.slug === slug);
        const playerId = profile?.id ?? slug;
        return {
            player: playerId,
            team: teamFor(tournament.roster, playerId),
            rounds: playerRounds.sort((a, b)=>a.round - b.round).map((r)=>toRoundScorecard(r, holes))
        };
    });
}
async function getArchivedTournamentRounds(tournamentSlug) {
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const { data, error } = await service.from("archived_scorecard_rounds").select("round, course, format, handicap_setup").eq("tournament_slug", tournamentSlug).order("round");
    if (error) {
        console.error("getArchivedTournamentRounds: failed to load rounds", error);
        return [];
    }
    const sharedSetups = (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$roundFormatSetups$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getRoundFormatSetups"])()).filter((s)=>s.seasonYear === (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getTournament"])(tournamentSlug)?.year);
    const byRound = new Map();
    for (const row of data ?? []){
        const existing = byRound.get(row.round);
        const shared = sharedSetups.find((s)=>s.round === row.round);
        const assigned = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$teeSetup$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["mapHandicapSetup"])(shared ? shared.teeSetup : row.handicap_setup) != null;
        // canonicalCourseName matches how the round archive on Career Stats
        // (CareerRoundArchive.tsx, via getCareerStatsDatabase) displays course
        // names, so Admin sees the same label in both places for the same round.
        const course = shared?.courseName ?? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$canonicalCourse$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["canonicalCourseName"])(row.course);
        if (!existing) byRound.set(row.round, {
            round: row.round,
            course,
            format: row.format,
            assigned
        });
        else if (assigned) existing.assigned = true;
    }
    return [
        ...byRound.values()
    ].sort((a, b)=>a.round - b.round);
}
async function assignArchiveTeeSetup(tournamentSlug, round, teeSetup, datePlayed) {
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const tournament = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getTournament"])(tournamentSlug);
    if (!tournament) return {
        ok: false,
        error: "Unknown archived tournament."
    };
    const { count, error } = await service.from("archived_scorecard_rounds").select("id", {
        count: "exact",
        head: true
    }).eq("tournament_slug", tournamentSlug).eq("round", round);
    if (error || !count) return {
        ok: false,
        error: "No archived rounds found for that tournament and round."
    };
    const { data: course } = await service.from("live_courses").select("name").eq("id", teeSetup.courseId).maybeSingle();
    try {
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$roundFormatSetups$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["saveRoundFormatSetup"])({
            seasonYear: tournament.year,
            round,
            courseName: course?.name ?? teeSetup.courseId,
            datePlayed,
            teeSetup
        });
        return {
            ok: true,
            updated: count
        };
    } catch (error) {
        return {
            ok: false,
            error: error instanceof Error ? error.message : "Could not save round setup."
        };
    }
}
async function getArchivedRoundLabels(tournamentSlug, playerSlug) {
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const { data, error } = await service.from("archived_scorecard_rounds").select("round, course, format").eq("tournament_slug", tournamentSlug).eq("player_slug", playerSlug).order("round");
    if (error) {
        console.error("getArchivedRoundLabels: failed to load round labels", error);
    }
    return data ?? [];
}
async function getArchivedRoundScorecard(tournamentSlug, playerSlug, round) {
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const { data: roundRow, error: roundError } = await service.from("archived_scorecard_rounds").select("id, player_slug, round, course, format").eq("tournament_slug", tournamentSlug).eq("player_slug", playerSlug).eq("round", round).maybeSingle();
    if (roundError) {
        console.error("getArchivedRoundScorecard: failed to load round", roundError);
    }
    if (!roundRow) return null;
    const { data: holeRows, error: holesError } = await service.from("archived_scorecard_holes").select("round_id, hole, par, yards, score, putts, fir, gir").eq("round_id", roundRow.id);
    if (holesError) {
        console.error("getArchivedRoundScorecard: failed to load holes", holesError);
    }
    return toRoundScorecard(roundRow, holeRows ?? []);
}
async function getShotVideoUrls(tournamentSlug, playerSlug, round) {
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const { data: roundRow, error: roundError } = await service.from("archived_scorecard_rounds").select("id").eq("tournament_slug", tournamentSlug).eq("player_slug", playerSlug).eq("round", round).maybeSingle();
    if (roundError) {
        console.error("getShotVideoUrls: failed to load round", roundError);
    }
    if (!roundRow) return {};
    const { data: videoRows, error: videosError } = await service.from("archived_shot_videos").select("hole, shot_number, storage_path").eq("round_id", roundRow.id);
    if (videosError) {
        console.error("getShotVideoUrls: failed to load videos", videosError);
    }
    const result = {};
    for (const row of videoRows ?? []){
        result[row.hole] = result[row.hole] ?? {};
        result[row.hole][row.shot_number] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$r2$2f$client$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["r2PublicUrl"])(row.storage_path);
    }
    return result;
}
}),
"[project]/lib/data/canonicalCourse.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * A scorecard/setup suffix identifies a particular visit or configuration, not
 * a different golf course. Keep this normalization at every archive/model
 * boundary so historical course experience aggregates correctly.
 */ __turbopack_context__.s([
    "canonicalCourseName",
    ()=>canonicalCourseName
]);
function canonicalCourseName(course) {
    return course.replace(/\s*#\d+\s*$/u, "").trim();
}
}),
"[project]/lib/data/confirmedRoster.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "filterLockedRoster",
    ()=>filterLockedRoster
]);
function filterLockedRoster(roster, lockedPlayerSlugs) {
    const locked = new Set(lockedPlayerSlugs);
    return roster.filter((entry)=>locked.has(entry.playerSlug));
}
}),
"[project]/lib/data/courseLibraryMatch.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "matchCourseLibrary",
    ()=>matchCourseLibrary
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$canonicalCourse$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/canonicalCourse.ts [app-rsc] (ecmascript)");
;
function normalized(name) {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$canonicalCourse$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["canonicalCourseName"])(name).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();
}
// Historical scorecards abbreviate these layouts. Keep distinct courses at
// the same club separate; never choose a course merely because it is similar.
const aliases = {
    palmer: "Mission Hills CC - Palmer",
    "pete dye": "Mission Hills CC - Pete Dye",
    tournament: "Mission Hills CC - Dinah Shore Tournament",
    "dinah shore": "Mission Hills CC - Dinah Shore Tournament",
    classic: "Indian Wells CC - Classic",
    cove: "Indian Wells CC - Cove"
};
function matchCourseLibrary(name, courses) {
    const key = normalized(name);
    if (!key) return null;
    const target = normalized(aliases[key] ?? name);
    const exact = courses.filter((course)=>normalized(course.name) === target);
    if (exact.length) return exact.length === 1 ? exact[0] : null;
    // Club suffix spelling is cosmetic, but layout names are not.
    const clubKey = (value)=>normalized(value).replace(/\b(country club|golf club|golf course|cc)\b/g, "").replace(/^the\s+/, "").replace(/\s+/g, " ").trim();
    const candidates = courses.filter((course)=>clubKey(course.name) === clubKey(aliases[key] ?? name));
    return candidates.length === 1 ? candidates[0] : null;
}
}),
"[project]/lib/data/liveCourseSchedule.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "buildVenueCoursesFromLive",
    ()=>buildVenueCoursesFromLive
]);
function buildVenueCoursesFromLive(courses) {
    return courses.map((course)=>{
        const holes = [
            ...course.holes
        ].sort((a, b)=>a.number - b.number).map((hole)=>({
                hole: hole.number,
                par: hole.par,
                yards: hole.yards
            }));
        return {
            id: course.id,
            name: course.name,
            par: holes.length ? holes.reduce((sum, hole)=>sum + (hole.par ?? 0), 0) : null,
            yards: holes.length ? holes.reduce((sum, hole)=>sum + (hole.yards ?? 0), 0) : null,
            photos: [],
            holes
        };
    });
}
}),
"[project]/lib/data/roundFormatSetups.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getRoundFormatSetups",
    ()=>getRoundFormatSetups,
    "saveRoundFormatSetup",
    ()=>saveRoundFormatSetup
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/supabase/server.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/editionScope.ts [app-rsc] (ecmascript)");
;
;
async function getRoundFormatSetups() {
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const result = [];
    for(let from = 0;; from += 1000){
        const { data, error } = await service.from("round_format_setups").select("season_year, round, course_name, played_on, tee_setup").order("season_year").order("round").range(from, from + 999);
        // Old snapshots remain readable during rollout, before the migration.
        if (error?.code === "42P01" || error?.code === "PGRST205") return [];
        if (error) throw new Error("Could not load Round & Format Archive setups.");
        result.push(...(data ?? []).map((r)=>({
                seasonYear: r.season_year,
                round: r.round,
                courseName: r.course_name,
                datePlayed: r.played_on,
                teeSetup: r.tee_setup
            })));
        if (!data || data.length < 1000) return result;
    }
}
async function saveRoundFormatSetup(setup) {
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const { error } = await service.from("round_format_setups").upsert({
        ...(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["editionColumns"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["maroonEdition"])(setup.seasonYear)),
        round: setup.round,
        course_name: setup.courseName,
        played_on: setup.datePlayed,
        tee_setup: setup.teeSetup,
        source: "archive",
        updated_at: new Date().toISOString()
    }, {
        onConflict: "season_year,round"
    });
    if (error) throw new Error("Could not save round setup. Apply round_format_setups.sql before using the archive editor.");
}
}),
"[project]/lib/data/roundIdentity.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "generatedCareerRound",
    ()=>generatedCareerRound,
    "legacyScorecardRound",
    ()=>legacyScorecardRound,
    "matchRound",
    ()=>matchRound
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$tournamentRoundSequence$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/tournamentRoundSequence.ts [app-rsc] (ecmascript)");
;
function matchRound(tournament, match) {
    const index = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$tournamentRoundSequence$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["tournamentRoundSequence"])(tournament).findIndex((entry)=>entry.day === match.day && entry.session === match.session);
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
}),
"[project]/lib/data/roundLabel.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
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
"[project]/lib/data/tournamentRoundSequence.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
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
}),
"[project]/lib/data/usStates.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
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
}),
"[project]/lib/dev/sampleInsightsRounds.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "sampleInsightsRounds",
    ()=>sampleInsightsRounds
]);
/**
 * DEV ONLY: a made-up golfer's saved rounds for the website's Stats and History (`/dashboard/…?sample=1` on the local
 * dev server). 32 rounds over two seasons on four courses, mostly with stats tracked, a few 9-hole rounds, one eagle
 * and one hole-in-one. The same rounds every time.
 */ const COURSES = [
    {
        name: "Eagle Pointe Golf Club",
        place: "Tracy, CA",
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
            4,
            3,
            5,
            4,
            4,
            3,
            5,
            4
        ],
        rating: 70.4,
        slope: 124
    },
    {
        name: "Stevens Park Golf Course",
        place: "Dallas, TX",
        par: [
            4,
            5,
            3,
            4,
            4,
            3,
            4,
            5,
            4,
            4,
            3,
            4,
            5,
            4,
            3,
            4,
            4,
            5
        ],
        rating: 69.1,
        slope: 121
    },
    {
        name: "Pine Valley Golf Club",
        place: "Palm Springs, CA",
        par: [
            4,
            4,
            5,
            3,
            4,
            4,
            3,
            4,
            5,
            4,
            3,
            4,
            4,
            5,
            3,
            4,
            4,
            5
        ],
        rating: 72.3,
        slope: 131
    },
    {
        name: "Willow Pines GC",
        place: "Palm Springs, CA",
        par: [
            5,
            4,
            3,
            4,
            4,
            5,
            3,
            4,
            4,
            4,
            4,
            3,
            5,
            4,
            3,
            4,
            5,
            4
        ],
        rating: 71.0,
        slope: 127
    }
];
const SOURCES = [
    "personal",
    "personal",
    "trip",
    "league",
    "tourney"
];
/** A small seeded random number generator, so the sample is the same on every load. */ function seeded(seed) {
    let s = seed;
    return ()=>{
        s = (s * 1664525 + 1013904223) % 4294967296;
        return s / 4294967296;
    };
}
function sampleInsightsRounds() {
    const rand = seeded(7);
    const pick = (items)=>items[Math.floor(rand() * items.length)];
    return Array.from({
        length: 32
    }, (_, i)=>{
        const course = COURSES[i % COURSES.length];
        const nine = i % 9 === 4;
        const statsTracked = i % 7 !== 3;
        const improving = i / 32; // scores drift down over time
        const holes = course.par.slice(0, nine ? 9 : 18).map((par, h)=>{
            const r = rand();
            let over = r < 0.1 - improving * 0.03 ? 2 : r < 0.42 - improving * 0.1 ? 1 : r < 0.9 ? 0 : -1;
            if (i === 20 && h === 3) over = -2;
            const strokes = i === 26 && h === 2 ? 1 : par + over;
            const green = strokes - par <= 0 && rand() < 0.7 ? "center" : pick([
                "center",
                "left",
                "right",
                "up",
                "down"
            ]);
            const fairway = par === 3 ? null : rand() < 0.55 ? "center" : pick([
                "left",
                "right"
            ]);
            const putts = strokes === 1 ? 0 : Math.max(1, Math.min(3, (green === "center" ? strokes - (par - 2) : strokes - (par - 1)) + (rand() < 0.15 ? 1 : 0)));
            return {
                number: h + 1,
                par,
                strokes,
                putts: statsTracked ? putts : null,
                fairway: statsTracked ? fairway : null,
                green: statsTracked ? green : null,
                ...statsTracked ? {
                    penalties: {
                        fairway: rand() < 0.04,
                        green: false
                    }
                } : {}
            };
        });
        const total = holes.reduce((a, h)=>a + h.strokes, 0);
        const month = String(i % 10 + 3).padStart(2, "0");
        return {
            id: `sample-${String(i).padStart(2, "0")}`,
            source: SOURCES[i % SOURCES.length],
            datePlayed: `${i < 16 ? 2025 : 2026}-${month}-${String(i * 3 % 27 + 1).padStart(2, "0")}`,
            course: {
                ref: null,
                name: course.name,
                place: course.place
            },
            tee: {
                name: "Blue",
                rating: course.rating,
                slope: course.slope
            },
            holesPlayed: nine ? 9 : 18,
            format: "Stroke Play",
            holes,
            total,
            countsForHandicap: !nine,
            notCountedReason: nine ? "9 holes" : null,
            differential: nine ? null : Math.round((total - course.rating) * 113 / course.slope * 10) / 10,
            enteredBy: "player",
            status: "submitted"
        };
    });
}
}),
"[project]/lib/handicap/archiveIndex.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/whs.ts [app-rsc] (ecmascript)");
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
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["calculateDifferential"])(round.totalScore, tee.rating, tee.slope);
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
                differential: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["calculateDifferential"])(r.totalScore, r.rating, r.slope),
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
    return new Set((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["contributingDifferentialIndexes"])(inputs.map((r)=>r.differential)).map((index)=>inputs[index].id));
}
function combinedHandicapIndexes(submitted, archived) {
    const { all, eligible } = handicapInputs(submitted, archived);
    return {
        index: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["calculateHandicapIndex"])(all.map((r)=>r.differential)),
        maroonTournamentIndex: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["calculateHandicapIndex"])(eligible.map((r)=>r.differential)),
        lowIndex: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["calculateLowIndex"])([
            ...all
        ].reverse().map((r)=>r.differential))
    };
}
}),
"[project]/lib/handicap/data.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "buildArchiveTeeSetup",
    ()=>buildArchiveTeeSetup,
    "getCourseLibraryForHandicap",
    ()=>getCourseLibraryForHandicap,
    "getHandicapSummaryForPlayer",
    ()=>getHandicapSummaryForPlayer,
    "mapCourseRow",
    ()=>mapCourseRow,
    "mapRoundRow",
    ()=>mapRoundRow,
    "submitHandicapRound",
    ()=>submitHandicapRound
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/supabase/server.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/whs.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$validate$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/validate.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$teeSets$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/live/teeSets.ts [app-rsc] (ecmascript)");
;
;
;
;
function isWellFormedTeeSet(value) {
    const t = value;
    return !!t && typeof t.id === "string" && typeof t.name === "string" && typeof t.rating === "number" && typeof t.slope === "number" && Array.isArray(t.holes);
}
function mapCourseRow(row) {
    const teeSets = Array.isArray(row.tee_sets) ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$teeSets$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["availableTeeSets"])(row.tee_sets).filter(isWellFormedTeeSet) : [];
    return {
        id: row.id,
        name: row.name,
        city: row.city ?? null,
        state: row.state ?? null,
        teeSets
    };
}
function buildArchiveTeeSetup(course, teeSetId) {
    const teeSet = course.teeSets.find((t)=>t.id === teeSetId);
    if (!teeSet) return null;
    return {
        courseId: course.id,
        teeSetId: teeSet.id,
        teeSetName: teeSet.name,
        rating: teeSet.rating,
        slope: teeSet.slope,
        holes: teeSet.holes
    };
}
async function getCourseLibraryForHandicap(includeCoursesWithoutTees = false) {
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const { data, error } = await service.from("live_courses").select("id, name, tee_sets, city, state").order("name");
    if (error) throw new Error("Could not load the course library.");
    return (data ?? []).map(mapCourseRow).filter((course)=>includeCoursesWithoutTees || course.teeSets.length > 0);
}
function courseNameFromJoin(joined) {
    if (!joined) return "Unknown course";
    return Array.isArray(joined) ? joined[0]?.name ?? "Unknown course" : joined.name;
}
function mapRoundRow(row) {
    return {
        id: row.id,
        courseId: row.course_id,
        courseName: courseNameFromJoin(row.live_courses),
        teeSetName: row.tee_set_name,
        rating: row.rating,
        slope: row.slope,
        datePlayed: row.date_played,
        teeTime: row.tee_time,
        totalScore: row.total_score,
        differential: row.differential
    };
}
async function getHandicapSummaryForPlayer(playerSlug) {
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const { data, error } = await service.from("handicap_rounds").select("id, course_id, tee_set_name, rating, slope, date_played, tee_time, total_score, differential, live_courses(name)").eq("player_slug", playerSlug).order("date_played", {
        ascending: false
    }).order("created_at", {
        ascending: false
    });
    if (error) throw new Error("Could not load handicap rounds.");
    const rows = data ?? [];
    const rounds = rows.map(mapRoundRow);
    const mostRecent20Differentials = rounds.slice(0, 20).map((r)=>r.differential);
    const chronologicalDifferentials = [
        ...rounds
    ].reverse().map((r)=>r.differential);
    return {
        index: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["calculateHandicapIndex"])(mostRecent20Differentials),
        lowIndex: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["calculateLowIndex"])(chronologicalDifferentials),
        rounds
    };
}
async function submitHandicapRound(playerSlug, input) {
    const validation = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$validate$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["validateSubmitInput"])(input);
    if (!validation.ok) return validation;
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const { data: courseRow, error: courseError } = await service.from("live_courses").select("id, name, tee_sets").eq("id", input.courseId).maybeSingle();
    if (courseError || !courseRow) return {
        ok: false,
        error: "Course not found."
    };
    const course = mapCourseRow(courseRow);
    const teeSet = course.teeSets.find((t)=>t.id === input.teeSetId);
    if (!teeSet) return {
        ok: false,
        error: "Tee set not found."
    };
    const holeInfoByNumber = new Map(teeSet.holes.map((h)=>[
            h.number,
            h
        ]));
    for (const hole of input.holes){
        if (holeInfoByNumber.get(hole.hole)?.par !== 3 && !hole.fir && !hole.firDirection) return {
            ok: false,
            error: `Complete fairway information for hole ${hole.hole}.`
        };
        if (!holeInfoByNumber.has(hole.hole)) return {
            ok: false,
            error: `Tee set has no data for hole ${hole.hole}.`
        };
    }
    const totalScore = input.holes.reduce((sum, h)=>sum + h.score, 0);
    const differential = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["calculateDifferential"])(totalScore, teeSet.rating, teeSet.slope);
    const holeRows = input.holes.map((hole)=>{
        const info = holeInfoByNumber.get(hole.hole);
        const firMissed = info.par !== 3 && !hole.fir;
        return {
            hole: hole.hole,
            par: info.par,
            yards: info.yards,
            score: hole.score,
            putts: hole.putts,
            fir: info.par === 3 ? "X" : hole.fir ? "1" : "0",
            gir: hole.gir,
            fir_direction: firMissed ? hole.firDirection : null,
            gir_direction: hole.gir ? null : hole.girDirection
        };
    });
    if (!input.submissionId) return {
        ok: false,
        error: "Refresh the score entry page before submitting."
    };
    const { data: roundId, error: saveError } = await service.rpc("save_handicap_round_atomic", {
        p_player: playerSlug,
        p_request: input.submissionId,
        p_round: {
            course_id: course.id,
            tee_set_id: teeSet.id,
            tee_set_name: teeSet.name,
            rating: teeSet.rating,
            slope: teeSet.slope,
            date_played: input.datePlayed,
            tee_time: input.teeTime,
            total_score: totalScore,
            differential
        },
        p_holes: holeRows
    });
    if (saveError) return {
        ok: false,
        error: saveError.code === "P0001" ? saveError.message : "Could not save this round. Your draft is retained; retry when connected."
    };
    return {
        ok: true,
        roundId
    };
}
}),
"[project]/lib/handicap/futureRoundMapping.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "mapFutureHandicapRounds",
    ()=>mapFutureHandicapRounds
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$teeSetup$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/teeSetup.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$testSeason$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/live/testSeason.ts [app-rsc] (ecmascript)");
;
;
function mapFutureHandicapRounds(rows, holes, setups, options = {}) {
    return rows.flatMap((row)=>{
        if (!options.includeTestSeason && (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$testSeason$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["isTestSeason"])(row.season_year)) return [];
        if (row.status !== "submitted" && row.status !== "final") return [];
        const confirmed = holes.filter((hole)=>hole.season_year === row.season_year && hole.round === row.round && hole.score != null && hole.score > 0);
        if (!confirmed.length) return [];
        const setup = setups.find((s)=>s.seasonYear === row.season_year && s.round === row.round);
        const teeSetup = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$teeSetup$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["mapHandicapSetup"])(setup ? setup.teeSetup : row.handicap_setup);
        return [
            {
                id: `live-${row.season_year}-${row.round}`,
                seasonYear: row.season_year,
                live: true,
                tournamentSlug: String(row.season_year),
                tournamentLabel: `${row.season_year} Maroon Tournament`,
                tournamentDate: setup?.datePlayed ?? row.played_on ?? "",
                round: row.round,
                courseName: setup?.courseName ?? row.course,
                courseLibraryId: teeSetup?.courseId ?? null,
                format: row.format,
                datePlayed: setup?.datePlayed ?? row.played_on,
                teeSetup,
                totalScore: confirmed.reduce((sum, hole)=>sum + hole.score, 0),
                // Pickups are not completed individual holes. Disputed scores are absent
                // from this confirmed archive, so neither can create an eligible round.
                holesPlayed: new Set(confirmed.filter((hole)=>!hole.did_not_finish).map((hole)=>hole.hole)).size
            }
        ];
    });
}
}),
"[project]/lib/handicap/futureRounds.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getFutureHandicapRounds",
    ()=>getFutureHandicapRounds
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/supabase/server.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$futureRoundMapping$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/futureRoundMapping.ts [app-rsc] (ecmascript)");
;
;
async function getFutureHandicapRounds(player, setups) {
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const rows = [];
    const holes = [];
    for(let from = 0;; from += 1000){
        const { data, error } = await service.from("career_archive_rounds").select("season_year, round, course, played_on, format, handicap_setup, status").eq("player_slug", player).order("season_year").order("round").range(from, from + 999);
        if (error) throw new Error("Could not load tournament handicap rounds.");
        rows.push(...data ?? []);
        if (!data || data.length < 1000) break;
    }
    for(let from = 0;; from += 1000){
        const { data, error } = await service.from("career_archive_live_holes").select("season_year, round, hole, score, did_not_finish").eq("player_slug", player).order("season_year").order("round").order("hole").range(from, from + 999);
        if (error) throw new Error("Could not load confirmed tournament scores.");
        holes.push(...data ?? []);
        if (!data || data.length < 1000) break;
    }
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$futureRoundMapping$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["mapFutureHandicapRounds"])(rows, holes, setups);
}
}),
"[project]/lib/handicap/teeSetup.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "mapHandicapSetup",
    ()=>mapHandicapSetup
]);
function mapHandicapSetup(value) {
    if (!value || typeof value !== "object") return null;
    const v = value;
    if (typeof v.courseId !== "string" || typeof v.teeSetId !== "string" || typeof v.teeSetName !== "string") return null;
    if (!Array.isArray(v.holes)) return null;
    if (v.rating !== null && typeof v.rating !== "number") return null;
    if (v.slope !== null && typeof v.slope !== "number") return null;
    return {
        courseId: v.courseId,
        teeSetId: v.teeSetId,
        teeSetName: v.teeSetName,
        rating: v.rating ?? null,
        slope: v.slope ?? null,
        holes: v.holes,
        ...v.holeTeeSetIds ? {
            holeTeeSetIds: v.holeTeeSetIds
        } : {}
    };
}
}),
"[project]/lib/handicap/validate.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "validateAssignArchiveTeesInput",
    ()=>validateAssignArchiveTeesInput,
    "validateSubmitInput",
    ()=>validateSubmitInput
]);
const validDirections = new Set([
    "left",
    "right",
    "short",
    "long",
    "penalty"
]);
function isValidDirection(value) {
    return value == null || typeof value === "string" && validDirections.has(value);
}
function validateSubmitInput(input) {
    if (!input || typeof input !== "object") return {
        ok: false,
        error: "Invalid submission."
    };
    if (typeof input.courseId !== "string" || !input.courseId) return {
        ok: false,
        error: "Course is required."
    };
    if (typeof input.teeSetId !== "string" || !input.teeSetId) return {
        ok: false,
        error: "Tee set is required."
    };
    if (typeof input.datePlayed !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(input.datePlayed)) {
        return {
            ok: false,
            error: "A valid date played is required."
        };
    }
    if (!Array.isArray(input.holes) || input.holes.length !== 18) {
        return {
            ok: false,
            error: "All 18 holes are required."
        };
    }
    const seenHoles = new Set();
    for (const hole of input.holes){
        if (!hole || typeof hole !== "object") return {
            ok: false,
            error: "Invalid hole entry."
        };
        if (!Number.isInteger(hole.hole) || hole.hole < 1 || hole.hole > 18) {
            return {
                ok: false,
                error: "Invalid hole number."
            };
        }
        if (seenHoles.has(hole.hole)) {
            return {
                ok: false,
                error: `Hole ${hole.hole} was entered more than once.`
            };
        }
        seenHoles.add(hole.hole);
        if (typeof hole.score !== "number" || !Number.isInteger(hole.score) || hole.score < 1) {
            return {
                ok: false,
                error: `Hole ${hole.hole} needs a score.`
            };
        }
        if (typeof hole.putts !== "number" || !Number.isInteger(hole.putts) || hole.putts < 0 || hole.putts > hole.score) {
            return {
                ok: false,
                error: `Hole ${hole.hole} needs a valid putts count.`
            };
        }
        if (typeof hole.fir !== "boolean" || typeof hole.gir !== "boolean" || !hole.gir && !hole.girDirection) return {
            ok: false,
            error: `Complete green information for hole ${hole.hole}.`
        };
        if (!isValidDirection(hole.firDirection)) {
            return {
                ok: false,
                error: `Hole ${hole.hole} has an invalid fairway direction.`
            };
        }
        if (!isValidDirection(hole.girDirection)) {
            return {
                ok: false,
                error: `Hole ${hole.hole} has an invalid green direction.`
            };
        }
    }
    if (seenHoles.size !== 18) return {
        ok: false,
        error: "All 18 holes are required."
    };
    return {
        ok: true
    };
}
function validateAssignArchiveTeesInput(input) {
    if (!input || typeof input !== "object") return {
        ok: false,
        error: "Invalid submission."
    };
    if (typeof input.tournamentSlug !== "string" || !input.tournamentSlug) return {
        ok: false,
        error: "Tournament is required."
    };
    // 0 is a valid archived round number — the individual-champion "Round INDI"
    // sentinel (see scripts/rebuild-2025-round-numbering.ts) — only negative or
    // non-integer values are rejected.
    if (typeof input.round !== "number" || !Number.isInteger(input.round) || input.round < 0) return {
        ok: false,
        error: "Invalid round number."
    };
    if (typeof input.courseId !== "string" || !input.courseId) return {
        ok: false,
        error: "Course is required."
    };
    if (typeof input.teeSetId !== "string" || !input.teeSetId) return {
        ok: false,
        error: "Tee set is required."
    };
    if (typeof input.datePlayed !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(input.datePlayed)) {
        return {
            ok: false,
            error: "A valid date played is required."
        };
    }
    return {
        ok: true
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
"[project]/lib/insights/stats.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "INSIGHTS_RANGES",
    ()=>INSIGHTS_RANGES,
    "SCORE_KIND_LABEL",
    ()=>SCORE_KIND_LABEL,
    "SOURCE_LABEL",
    ()=>SOURCE_LABEL,
    "filterRounds",
    ()=>filterRounds,
    "insights",
    ()=>insights
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/whs.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRounds$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/playerRounds.ts [app-rsc] (ecmascript)");
;
;
const INSIGHTS_RANGES = [
    [
        "last10",
        "Last 10"
    ],
    [
        "last20",
        "Last 20"
    ],
    [
        "year",
        "This year"
    ],
    [
        "all",
        "All time"
    ]
];
const SCORE_KINDS = [
    "eagle",
    "birdie",
    "par",
    "bogey",
    "double",
    "triple"
];
const SCORE_KIND_LABEL = {
    eagle: "Eagle or better",
    birdie: "Birdie",
    par: "Par",
    bogey: "Bogey",
    double: "Double",
    triple: "Triple+"
};
const SOURCE_LABEL = {
    personal: "Play rounds",
    trip: "Golf trips",
    tourney: "Tournaments",
    league: "Leagues",
    historical: "Past trips",
    legacy: "The Maroon (archive)"
};
const sum = (values)=>values.reduce((a, b)=>a + b, 0);
const avg = (values)=>values.length ? sum(values) / values.length : null;
const pct = (part, whole)=>whole ? part / whole * 100 : null;
const round1 = (n)=>n === null ? null : Math.round(n * 10) / 10;
const kindOf = (h)=>{
    const d = h.strokes - h.par;
    return d <= -2 ? "eagle" : d === -1 ? "birdie" : d === 0 ? "par" : d === 1 ? "bogey" : d === 2 ? "double" : "triple";
};
const toPar = (r)=>sum(r.holes.map((h)=>h.strokes - h.par));
const tracked = (rounds, key)=>rounds.filter((r)=>r.holes.some((h)=>h[key] != null));
function filterRounds(rounds, f) {
    const kept = [
        ...rounds
    ].filter((r)=>r.holes.length > 0 && (!f.only18 || r.holesPlayed === 18)).sort((a, b)=>b.datePlayed.localeCompare(a.datePlayed) || b.id.localeCompare(a.id));
    if (f.range === "last10") return kept.slice(0, 10);
    if (f.range === "last20") return kept.slice(0, 20);
    if (f.range === "year") return kept.filter((r)=>r.datePlayed.slice(0, 4) === f.today.slice(0, 4));
    return kept;
}
/** Score (or average) per 18: 9-hole rounds count as half. */ const per18 = (rounds, value)=>{
    const holes = sum(rounds.map((r)=>r.holes.length));
    return holes ? sum(rounds.map(value)) / holes * 18 : null;
};
function insights(all, f) {
    const rounds = filterRounds(all, f);
    const holes = rounds.flatMap((r)=>r.holes);
    const eighteens = rounds.filter((r)=>r.holesPlayed === 18);
    const nines = rounds.filter((r)=>r.holesPlayed === 9);
    const career18 = all.filter((r)=>r.holesPlayed === 18);
    const last5 = [
        ...career18
    ].sort((a, b)=>b.datePlayed.localeCompare(a.datePlayed)).slice(0, 5);
    // Handicap: today's index from every saved round, and the index after each round for the trend.
    const chronological = [
        ...all
    ].sort((a, b)=>a.datePlayed.localeCompare(b.datePlayed) || a.id.localeCompare(b.id));
    const handicapTrend = chronological.map((r, i)=>({
            date: r.datePlayed,
            value: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["calculateHandicapIndex"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRounds$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["countingDifferentials"])(chronological.slice(0, i + 1)).slice(0, 20))
        })).filter((p)=>p.value !== null);
    const overview = {
        rounds: rounds.length,
        eighteens: eighteens.length,
        nines: nines.length,
        handicapIndex: handicapTrend.at(-1)?.value ?? null,
        handicapChange: handicapTrend.length > 1 ? round1(handicapTrend.at(-1).value - handicapTrend[Math.max(0, handicapTrend.length - 6)].value) : null,
        scoringAverage: round1(avg(eighteens.map((r)=>r.total))),
        averageToPar: round1(per18(rounds, toPar)),
        best: eighteens.length ? [
            ...eighteens
        ].sort((a, b)=>a.total - b.total)[0] : null,
        worst: eighteens.length ? [
            ...eighteens
        ].sort((a, b)=>b.total - a.total)[0] : null,
        lowestNine: round1(lowestNine(rounds)),
        last5Average: round1(avg(last5.map((r)=>r.total))),
        careerAverage: round1(avg(career18.map((r)=>r.total)))
    };
    // Scoring
    const mix = Object.fromEntries(SCORE_KINDS.map((k)=>[
            k,
            holes.filter((h)=>kindOf(h) === k).length
        ]));
    const byPar = [
        3,
        4,
        5
    ].map((par)=>{
        const on = holes.filter((h)=>h.par === par);
        return {
            par,
            holes: on.length,
            averageToPar: round1(avg(on.map((h)=>h.strokes - h.par)))
        };
    });
    const front = rounds.flatMap((r)=>r.holes.filter((h)=>h.number <= 9)), back = rounds.flatMap((r)=>r.holes.filter((h)=>h.number > 9));
    const byHole = Array.from({
        length: 18
    }, (_, i)=>{
        const on = holes.filter((h)=>h.number === i + 1);
        return {
            hole: i + 1,
            played: on.length,
            averageToPar: round1(avg(on.map((h)=>h.strokes - h.par)))
        };
    });
    let bounceChances = 0, bounceBacks = 0;
    for (const r of rounds)for(let i = 1; i < r.holes.length; i++)if (r.holes[i - 1].strokes > r.holes[i - 1].par) {
        bounceChances++;
        if (r.holes[i].strokes < r.holes[i].par) bounceBacks++;
    }
    const scoring = {
        mix,
        holes: holes.length,
        mixPct: Object.fromEntries(SCORE_KINDS.map((k)=>[
                k,
                round1(pct(mix[k], holes.length))
            ])),
        birdiesPerRound: round1(per18(rounds, (r)=>r.holes.filter((h)=>h.strokes < h.par).length)),
        bogeyFreeRounds: rounds.filter((r)=>r.holes.every((h)=>h.strokes <= h.par)).length,
        byPar,
        frontNine: nineToPar(front),
        backNine: nineToPar(back),
        byHole,
        bounceBackPct: round1(pct(bounceBacks, bounceChances))
    };
    // Off the tee (par 4s and 5s with a fairway entered)
    const teeRounds = tracked(rounds, "fairway");
    const drives = holes.filter((h)=>h.par >= 4 && h.fairway != null);
    const fairwayHit = drives.filter((h)=>h.fairway === "center");
    const missed = drives.filter((h)=>h.fairway !== "center");
    const offTheTee = {
        rounds: teeRounds.length,
        drives: drives.length,
        fairwaysPct: round1(pct(fairwayHit.length, drives.length)),
        missLeftPct: round1(pct(drives.filter((h)=>h.fairway === "left").length, drives.length)),
        missRightPct: round1(pct(drives.filter((h)=>h.fairway === "right").length, drives.length)),
        penaltiesPerRound: round1(avg(rounds.filter((r)=>r.holes.some((h)=>h.penalties)).map((r)=>r.holes.filter((h)=>h.penalties?.fairway || h.penalties?.green).length))),
        toParWhenHit: round1(avg(fairwayHit.map((h)=>h.strokes - h.par))),
        toParWhenMissed: round1(avg(missed.map((h)=>h.strokes - h.par)))
    };
    // Approach (greens in regulation)
    const greenRounds = tracked(rounds, "green");
    const approaches = holes.filter((h)=>h.green != null);
    const greenHit = approaches.filter((h)=>h.green === "center"), greenMissed = approaches.filter((h)=>h.green !== "center");
    const missDir = (dir)=>round1(pct(greenMissed.filter((h)=>h.green === dir).length, greenMissed.length));
    const approach = {
        rounds: greenRounds.length,
        holes: approaches.length,
        girPct: round1(pct(greenHit.length, approaches.length)),
        miss: {
            long: missDir("up"),
            short: missDir("down"),
            left: missDir("left"),
            right: missDir("right")
        },
        girByPar: [
            3,
            4,
            5
        ].map((par)=>{
            const on = approaches.filter((h)=>h.par === par);
            return {
                par,
                pct: round1(pct(on.filter((h)=>h.green === "center").length, on.length))
            };
        }),
        toParWithGreen: round1(avg(greenHit.map((h)=>h.strokes - h.par))),
        toParWithoutGreen: round1(avg(greenMissed.map((h)=>h.strokes - h.par)))
    };
    // Short game and putting
    const puttRounds = tracked(rounds, "putts");
    const putted = holes.filter((h)=>h.putts != null);
    const scrambles = holes.filter((h)=>h.green != null && h.green !== "center");
    const putting = {
        rounds: puttRounds.length,
        holes: putted.length,
        puttsPerRound: round1(per18(puttRounds, (r)=>sum(r.holes.map((h)=>h.putts ?? 0)))),
        puttsPerGir: round1(avg(putted.filter((h)=>h.green === "center").map((h)=>h.putts))),
        onePuttPct: round1(pct(putted.filter((h)=>h.putts === 1).length, putted.length)),
        threePuttPct: round1(pct(putted.filter((h)=>(h.putts ?? 0) >= 3).length, putted.length)),
        threePuttsPerRound: round1(per18(puttRounds, (r)=>r.holes.filter((h)=>(h.putts ?? 0) >= 3).length)),
        scramblingPct: round1(pct(scrambles.filter((h)=>h.strokes <= h.par).length, scrambles.length))
    };
    // Trends (oldest first, the filtered rounds)
    const oldestFirst = [
        ...rounds
    ].reverse();
    const trends = {
        score: oldestFirst.filter((r)=>r.holesPlayed === 18).map((r)=>({
                date: r.datePlayed,
                value: r.total
            })),
        handicap: handicapTrend.filter((p)=>rounds.some((r)=>r.datePlayed === p.date)),
        fairways: oldestFirst.flatMap((r)=>{
            const d = r.holes.filter((h)=>h.par >= 4 && h.fairway != null);
            return d.length ? [
                {
                    date: r.datePlayed,
                    value: round1(pct(d.filter((h)=>h.fairway === "center").length, d.length))
                }
            ] : [];
        }),
        greens: oldestFirst.flatMap((r)=>{
            const g = r.holes.filter((h)=>h.green != null);
            return g.length ? [
                {
                    date: r.datePlayed,
                    value: round1(pct(g.filter((h)=>h.green === "center").length, g.length))
                }
            ] : [];
        }),
        putts: oldestFirst.flatMap((r)=>r.holes.every((h)=>h.putts != null) ? [
                {
                    date: r.datePlayed,
                    value: round1(per18([
                        r
                    ], (x)=>sum(x.holes.map((h)=>h.putts ?? 0))))
                }
            ] : [])
    };
    // Courses, where you played
    const groupBy = (key)=>{
        const groups = new Map();
        for (const r of rounds)groups.set(key(r), [
            ...groups.get(key(r)) ?? [],
            r
        ]);
        return [
            ...groups.entries()
        ].map(([name, list])=>{
            const e = list.filter((r)=>r.holesPlayed === 18);
            return {
                name,
                rounds: list.length,
                average: round1(avg(e.map((r)=>r.total))),
                best: e.length ? Math.min(...e.map((r)=>r.total)) : null
            };
        }).sort((a, b)=>b.rounds - a.rounds || a.name.localeCompare(b.name));
    };
    const courses = groupBy((r)=>r.course.name);
    const sources = groupBy((r)=>SOURCE_LABEL[r.source] ?? "Other");
    // Records
    const records = {
        best: overview.best,
        mostBirdies: rounds.length ? [
            ...rounds
        ].map((r)=>({
                round: r,
                birdies: r.holes.filter((h)=>h.strokes < h.par).length
            })).sort((a, b)=>b.birdies - a.birdies)[0] : null,
        longestParStreak: Math.max(0, ...rounds.map((r)=>{
            let best = 0, run = 0;
            for (const h of r.holes){
                run = h.strokes <= h.par ? run + 1 : 0;
                best = Math.max(best, run);
            }
            return best;
        })),
        eagles: rounds.flatMap((r)=>r.holes.filter((h)=>h.strokes <= h.par - 2 && h.strokes > 1).map((h)=>({
                    date: r.datePlayed,
                    course: r.course.name,
                    hole: h.number
                }))),
        holesInOne: rounds.flatMap((r)=>r.holes.filter((h)=>h.strokes === 1).map((h)=>({
                    date: r.datePlayed,
                    course: r.course.name,
                    hole: h.number
                })))
    };
    return {
        rounds: rounds.length,
        overview,
        scoring,
        offTheTee,
        approach,
        putting,
        trends,
        courses,
        sources,
        records
    };
}
/** Average to par over 9 holes, from every hole played on that nine. */ function nineToPar(holes) {
    const each = avg(holes.map((h)=>h.strokes - h.par));
    return each === null ? null : round1(each * 9);
}
/** Lowest 9-hole score: a 9-hole round, or the front or back of an 18. */ function lowestNine(rounds) {
    const nines = rounds.flatMap((r)=>r.holesPlayed === 9 ? [
            r.total
        ] : [
            sum(r.holes.filter((h)=>h.number <= 9).map((h)=>h.strokes)),
            sum(r.holes.filter((h)=>h.number > 9).map((h)=>h.strokes))
        ]);
    return nines.length ? Math.min(...nines) : null;
}
}),
"[project]/lib/leaderboard/placement.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Competition-style placement for an already score-sorted leaderboard.
 * The first row in an equal-score group carries the tied label (T4); the
 * following tied rows stay blank, and the next player skips occupied places
 * (T4, blank, then 6).
 */ __turbopack_context__.s([
    "placementLabel",
    ()=>placementLabel,
    "placementNumber",
    ()=>placementNumber,
    "placementValueLabel",
    ()=>placementValueLabel
]);
function placementNumber(ranked, index) {
    const entry = ranked[index];
    if (!entry) return null;
    return ranked.findIndex((candidate)=>candidate.toPar === entry.toPar) + 1;
}
function placementLabel(ranked, index) {
    const entry = ranked[index];
    const placement = placementNumber(ranked, index);
    if (!entry || placement == null) return "-";
    const firstAtScore = ranked.findIndex((candidate)=>candidate.toPar === entry.toPar);
    const tied = ranked.filter((candidate)=>candidate.toPar === entry.toPar).length > 1;
    if (tied && index !== firstAtScore) return "";
    return `${tied ? "T" : ""}${placement}`;
}
function placementValueLabel(ranked, index) {
    const entry = ranked[index];
    const placement = placementNumber(ranked, index);
    if (!entry || placement == null) return "-";
    const tied = ranked.filter((candidate)=>candidate.toPar === entry.toPar).length > 1;
    return `${tied ? "T" : ""}${placement}`;
}
}),
"[project]/lib/live/teeSets.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "availableTeeSets",
    ()=>availableTeeSets,
    "validTeeSets",
    ()=>validTeeSets
]);
function validTeeSets(value) {
    if (!Array.isArray(value) || !value.length) return false;
    const ids = new Set();
    return value.every((tee)=>{
        if (!tee || typeof tee.id !== "string" || !tee.id.trim() || ids.has(tee.id) || typeof tee.name !== "string" || !tee.name.trim()) return false;
        ids.add(tee.id);
        if (tee.color !== undefined && (typeof tee.color !== "string" || !/^#[0-9a-f]{6}$/i.test(tee.color))) return false;
        if (tee.locked !== undefined && typeof tee.locked !== "boolean") return false;
        if (tee.rating != null && (!Number.isFinite(tee.rating) || tee.rating <= 0)) return false;
        if (tee.slope != null && (!Number.isInteger(tee.slope) || tee.slope < 55 || tee.slope > 155)) return false;
        if (!Array.isArray(tee.holes) || tee.holes.length !== 18) return false;
        const numbers = new Set();
        if (!tee.holes.every((hole)=>{
            if (!hole || !Number.isInteger(hole.number) || hole.number < 1 || hole.number > 18 || numbers.has(hole.number)) return false;
            numbers.add(hole.number);
            return Number.isInteger(hole.par) && (hole.par === 0 && !tee.locked || hole.par >= 3 && hole.par <= 6) && Number.isInteger(hole.yards) && hole.yards >= 0;
        })) return false;
        return !tee.locked || tee.rating != null && tee.slope != null && tee.holes.every((hole)=>hole.yards > 0);
    });
}
function availableTeeSets(tees) {
    return (tees ?? []).filter((tee)=>validTeeSets([
            tee
        ]) && tee.locked === true);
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
"[project]/lib/platform/legacyTournaments.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "legacyAdapterFor",
    ()=>legacyAdapterFor,
    "loadLegacyPastRows",
    ()=>loadLegacyPastRows,
    "loadLegacyPlayingRows",
    ()=>loadLegacyPlayingRows,
    "withoutLegacyRows",
    ()=>withoutLegacyRows
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$maroonAdapterServer$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/maroonAdapterServer.ts [app-rsc] (ecmascript)");
;
const ADAPTERS = [
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$maroonAdapterServer$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["maroonLegacyAdapter"]
];
function legacyAdapterFor(slug) {
    return ADAPTERS.find((adapter)=>adapter.slug === slug) ?? null;
}
async function loadLegacyPlayingRows(viewerId) {
    return (await Promise.all(ADAPTERS.map((adapter)=>adapter.loadPlayingRows(viewerId)))).flat();
}
async function loadLegacyPastRows(viewerId) {
    return (await Promise.all(ADAPTERS.map((adapter)=>adapter.loadPastRows(viewerId)))).flat();
}
function withoutLegacyRows(raw) {
    return (Array.isArray(raw) ? raw : []).filter((row)=>{
        const slug = row?.slug;
        return !(typeof slug === "string" && legacyAdapterFor(slug));
    });
}
}),
"[project]/lib/platform/maroonAdapter.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "formatTeeTime",
    ()=>formatTeeTime,
    "liveMatchRound",
    ()=>liveMatchRound,
    "maroonCanEnter",
    ()=>maroonCanEnter,
    "maroonMoreLinks",
    ()=>maroonMoreLinks,
    "maroonPastEditions",
    ()=>maroonPastEditions,
    "maroonPlayingEditions",
    ()=>maroonPlayingEditions,
    "maroonSiteData",
    ()=>maroonSiteData,
    "matchResult",
    ()=>matchResult,
    "toParLabel",
    ()=>toParLabel,
    "yourMaroonMatch",
    ()=>yourMaroonMatch
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/index.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/index.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$roundLabel$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/roundLabel.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$roundIdentity$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/roundIdentity.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$tournamentRoundSequence$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/tournamentRoundSequence.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$leaderboard$2f$placement$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/leaderboard/placement.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$leaderboard$2f$matchUtils$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/leaderboard/matchUtils.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$publicSite$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/publicSite.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$tournamentHome$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/tournamentHome.ts [app-rsc] (ecmascript)");
;
;
;
;
;
;
;
;
;
function formatTeeTime(iso, timezone) {
    const date = iso ? new Date(iso) : null;
    if (!date || Number.isNaN(date.getTime())) return null;
    const format = (timeZone)=>date.toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
            timeZone,
            timeZoneName: "short"
        });
    try {
        return format(timezone);
    } catch  {
        return format("UTC");
    }
}
const LEGACY_TEAMS = [
    "maroon",
    "white"
];
const MONTHS = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December"
];
const WEEKDAYS = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday"
];
function dayLabel(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return `${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} · ${MONTHS[m - 1]} ${d}`;
}
const hex = (value, fallback)=>typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
function toParLabel(toPar) {
    return toPar === 0 ? "E" : toPar > 0 ? `+${toPar}` : String(toPar);
}
/** "Maroon" from "Team Maroon", for result sentences the match card colors by team. */ function teamWord(name) {
    return name.replace(/^Team\s+/i, "");
}
function matchResult(match, teamName) {
    const status = (0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$leaderboard$2f$matchUtils$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["matchStatus"])(match);
    if (status === "scheduled") return undefined;
    const leader = (0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$leaderboard$2f$matchUtils$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["matchLeader"])(match);
    if (status === "final") {
        if (leader === "tie") return "Halved";
        const winner = `${teamWord(teamName(leader))} wins`;
        return match.margin == null ? winner : `${winner} ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$leaderboard$2f$matchUtils$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["matchLabel"])(match)}`;
    }
    if (leader === "tie") return "All square";
    return match.margin == null ? undefined : `${teamWord(teamName(leader))} ${match.margin} UP`;
}
function sessionStatus(matches) {
    if (!matches.length) return "scheduled";
    const statuses = matches.map(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$leaderboard$2f$matchUtils$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["matchStatus"]);
    if (statuses.includes("live")) return "live";
    if (statuses.every((s)=>s === "final")) return "final";
    return statuses.includes("final") ? "live" : "scheduled";
}
function liveMatchRound(match, rounds, dayDates) {
    const date = dayDates[match.day];
    if (!date) return rounds.some((r)=>r.round === match.day && !r.date) ? match.day : null;
    const sameDay = rounds.filter((r)=>r.date === date).sort((a, b)=>a.round - b.round);
    if (match.session === "Morning") return sameDay[0]?.round ?? null;
    return sameDay.length === 2 ? sameDay[1].round : null;
}
function maroonSiteData(input) {
    const { edition, tournament, names, liveRounds } = input;
    const year = edition.seasonYear;
    const teamRow = (key)=>edition.teams.find((t)=>t.key === key);
    const teamName = (key)=>teamRow(key)?.name ?? key;
    const anyPlayed = tournament.matches.some((m)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$leaderboard$2f$matchUtils$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["matchStatus"])(m) !== "scheduled");
    const points = {
        maroon: tournament.maroonPts,
        white: tournament.whitePts
    };
    const teams = LEGACY_TEAMS.flatMap((key)=>{
        const row = teamRow(key);
        if (!row) return [];
        return [
            {
                id: key,
                name: row.name,
                color: hex(row.color, key === "maroon" ? "#500001" : "#fbf8f1"),
                ...anyPlayed ? {
                    points: points[key]
                } : {}
            }
        ];
    });
    // Players: the year's roster, plus anyone who appears in a match but not on it.
    const slugTeam = new Map();
    for (const key of LEGACY_TEAMS)for (const raw of tournament.roster[key])slugTeam.set((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getPlayerSlug"])(raw), key);
    for (const m of tournament.matches){
        for (const raw of m.maroonPlayers)if (!slugTeam.has((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getPlayerSlug"])(raw))) slugTeam.set((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getPlayerSlug"])(raw), "maroon");
        for (const raw of m.whitePlayers)if (!slugTeam.has((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getPlayerSlug"])(raw))) slugTeam.set((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getPlayerSlug"])(raw), "white");
    }
    const players = [
        ...slugTeam
    ].map(([slug, team])=>({
            id: slug,
            name: names[slug] ?? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getPlayerDisplayName"])(slug),
            teamId: team
        }));
    // Rounds and which round each match belongs to.
    const matchSessions = {};
    const days = [];
    const addSession = (date, label, session)=>{
        let day = days.find((d)=>d.date === date && d.label === label);
        if (!day) {
            day = {
                date,
                label,
                sessions: []
            };
            days.push(day);
        }
        day.sessions.push(session);
    };
    // Live years: the raw tee time in the tournament's timezone; history years: the hand-entered text.
    const matchTee = (m)=>input.teeTimes ? formatTeeTime(input.teeTimes[m.id], edition.timezone) : m.teeTimeCst ?? null;
    const teeTime = (matches)=>matches.map(matchTee).find(Boolean) ?? "Time TBD";
    if (liveRounds === null) {
        for (const rep of (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$tournamentRoundSequence$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["tournamentRoundSequence"])(tournament)){
            const round = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$roundIdentity$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["matchRound"])(tournament, rep);
            if (round == null) continue;
            const inRound = tournament.matches.filter((m)=>m.day === rep.day && m.session === rep.session);
            for (const m of inRound)matchSessions[m.id] = `r${round}`;
            const date = tournament.dayDates?.[rep.day];
            addSession(date ?? "tbd", date ? dayLabel(date) : `Day ${rep.day}`, {
                id: `r${round}`,
                label: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$roundLabel$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["formatRoundLabel"])(round),
                courseId: "",
                format: rep.format,
                teeTime: teeTime(inRound),
                status: sessionStatus(inRound)
            });
        }
    } else {
        const roundOf = new Map(tournament.matches.map((m)=>[
                m.id,
                liveMatchRound(m, liveRounds, tournament.dayDates ?? {})
            ]));
        for (const row of [
            ...liveRounds
        ].sort((a, b)=>a.round - b.round)){
            const inRound = tournament.matches.filter((m)=>roundOf.get(m.id) === row.round);
            // Shown once the host locked its course (old home schedule rule) or it has matches posted.
            if (!row.courseLocked && !inRound.length) continue;
            for (const m of inRound)matchSessions[m.id] = `r${row.round}`;
            addSession(row.date ?? "tbd", row.date ? dayLabel(row.date) : "Date to be announced", {
                id: `r${row.round}`,
                label: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$roundLabel$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["formatRoundLabel"])(row.round),
                courseId: row.courseLocked ? row.courseId ?? "" : "",
                format: row.format ?? "Format to be announced",
                teeTime: teeTime(inRound),
                status: sessionStatus(inRound)
            });
        }
    }
    days.sort((a, b)=>a.date === "tbd" ? 1 : b.date === "tbd" ? -1 : a.date.localeCompare(b.date));
    // archiveOnlyMatches are never read: like every old public page, only `matches`.
    const matches = tournament.matches.map((m)=>{
        const status = (0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$leaderboard$2f$matchUtils$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["matchStatus"])(m);
        return {
            id: m.id,
            sideA: {
                teamId: "maroon",
                players: m.maroonPlayers.map(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getPlayerSlug"])
            },
            sideB: {
                teamId: "white",
                players: m.whitePlayers.map(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getPlayerSlug"])
            },
            format: m.format,
            teeTime: matchTee(m) ?? "Time TBD",
            status,
            ...status === "live" && m.thru != null ? {
                progress: `Thru ${m.thru}`
            } : {},
            ...(()=>{
                const result = matchResult(m, teamName);
                return result ? {
                    result
                } : {};
            })()
        };
    });
    const overall = sessionStatus(tournament.matches);
    const status = !tournament.matches.length ? "scheduled" : overall === "final" ? "final" : overall === "live" ? "live" : "scheduled";
    // Same order as the old leaderboard table (score only, stable), same tie places.
    const ranked = [
        ...tournament.individualLeaderboard
    ].sort((a, b)=>a.toPar - b.toPar);
    const standingStatus = status === "final" ? "final" : status === "live" ? "live" : "scheduled";
    const standings = ranked.map((s, index)=>({
            playerId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getPlayerSlug"])(s.player),
            position: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$leaderboard$2f$placement$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["placementNumber"])(ranked, index) ?? index + 1,
            score: toParLabel(s.toPar),
            status: standingStatus
        }));
    const courses = input.courses.map((c)=>({
            id: c.id,
            name: c.name,
            location: tournament.location || edition.destination || "Location to be announced",
            tee: "TBD",
            ...c.par != null ? {
                par: c.par
            } : {},
            ...c.yards != null ? {
                yardage: c.yards
            } : {}
        }));
    const venue = tournament.venue && tournament.venue !== "Venue pending" ? tournament.venue : edition.destination ?? "";
    const startDate = tournament.startDate || edition.startDate;
    const endDate = tournament.endDate || edition.endDate;
    const branding = {
        name: `${edition.name} ${year}`,
        shortName: edition.shortName,
        primary: hex(edition.branding.primary, "#500001"),
        secondary: hex(edition.branding.secondary, "#fbf8f1"),
        accent: hex(edition.branding.accent, "#b8945a")
    };
    const information = [
        {
            label: "Dates",
            value: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$publicSite$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["formatDateRange"])(startDate || null, endDate || null)
        },
        {
            label: "Where",
            value: venue || "To be announced"
        },
        {
            label: "Field",
            value: `${players.length} player${players.length === 1 ? "" : "s"} · ${teams.length} teams`
        },
        {
            label: "Competition",
            value: `Team match play${teams.length === 2 ? ` · ${teams[0].name} vs ${teams[1].name}` : ""}`
        }
    ];
    if (edition.scoring) {
        const { pointsForWin: win, pointsForHalve: halve } = edition.scoring;
        information.push({
            label: "Scoring",
            value: `${win} point${win === 1 ? "" : "s"} for a win · ${halve === 0.5 ? "½" : halve} for a halve`
        });
    }
    information.push({
        label: "Times shown in",
        value: edition.timezone
    });
    let results;
    if (status === "final" && teams.length === 2) {
        const [a, b] = [
            points.maroon,
            points.white
        ];
        const score = `${(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["fmtPt"])(Math.max(a, b))}–${(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["fmtPt"])(Math.min(a, b))}`;
        const headline = a === b ? `Tied ${score}` : `${teamName(a > b ? "maroon" : "white")} wins ${score}`;
        const champion = tournament.individualChampion ? names[(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getPlayerSlug"])(tournament.individualChampion)] ?? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getPlayerDisplayName"])(tournament.individualChampion) : null;
        results = {
            headline,
            detail: champion ? `Individual champion: ${champion}` : ""
        };
    }
    return {
        matchSessions,
        site: {
            branding,
            status,
            competition: "teams",
            dates: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$publicSite$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["formatDateRange"])(startDate || null, endDate || null),
            destination: venue,
            timezone: edition.timezone,
            description: `${edition.name} ${year}.`,
            teams,
            players,
            standings,
            matches,
            days,
            courses,
            information,
            ...results ? {
                results
            } : {},
            mediaLinks: []
        }
    };
}
/** One edition list for the viewer: unfinished years ("playing", soonest first) or finished ones ("past", newest first). */ function maroonEditionRows(input, which) {
    const years = new Set(input.rosterYears);
    const rows = [];
    for (const edition of input.editions){
        if (edition.isTest || !years.has(edition.seasonYear)) continue;
        const s = input.settings.find((row)=>row.seasonYear === edition.seasonYear);
        const startDate = s?.datesLocked && s.beginDate ? s.beginDate : edition.startDate;
        const endDate = s?.datesLocked && s.endDate ? s.endDate : edition.endDate;
        const last = endDate ?? startDate;
        // A year with no dates yet counts as upcoming, never finished.
        const finished = Boolean(last && last < (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$tournamentHome$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["todayIn"])(edition.timezone, input.now));
        if (finished !== (which === "past")) continue;
        rows.push({
            name: input.name,
            year: edition.seasonYear,
            destination: s?.venueLocked && s.venueName ? s.venueName : edition.destination,
            startDate,
            endDate,
            href: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$tournamentHome$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["playPath"])(input.slug, edition.seasonYear)
        });
    }
    return rows.sort((a, b)=>which === "past" ? b.year - a.year : a.year - b.year);
}
function maroonPlayingEditions(input) {
    return maroonEditionRows(input, "playing");
}
function maroonPastEditions(input) {
    return maroonEditionRows(input, "past");
}
function maroonCanEnter(input) {
    if (input.isHost || input.platformRole === "admin") return true;
    if (input.memberRole === "owner" || input.memberRole === "organizer") return true;
    const roster = new Set(input.rosterSlugs);
    return input.viewerSlugs.some((slug)=>roster.has(slug));
}
function yourMaroonMatch(site, matchSessions, viewerSlugs) {
    const mine = site.matches.flatMap((match)=>{
        const slugs = viewerSlugs.filter((slug)=>match.sideA.players.includes(slug) || match.sideB.players.includes(slug));
        return slugs.length ? [
            {
                match,
                slugs
            }
        ] : [];
    });
    // More than one of the viewer's players in play: which one is "you" is ambiguous.
    if (new Set(mine.flatMap((m)=>m.slugs)).size > 1) return null;
    const pick = (entry)=>({
            matchId: entry.match.id,
            playerId: entry.slugs[0]
        });
    const live = mine.filter((m)=>m.match.status === "live");
    if (live.length) return live.length === 1 ? pick(live[0]) : null;
    const upcoming = mine.filter((m)=>m.match.status === "scheduled" || m.match.status === "waiting");
    if (upcoming.length <= 1) return upcoming.length ? pick(upcoming[0]) : null;
    const round = (id)=>/^r(\d+)$/.exec(matchSessions[id] ?? "")?.[1];
    if (upcoming.some((m)=>round(m.match.id) === undefined)) return null;
    const ordered = [
        ...upcoming
    ].sort((a, b)=>Number(round(a.match.id)) - Number(round(b.match.id)));
    return round(ordered[0].match.id) === round(ordered[1].match.id) ? null : pick(ordered[0]);
}
function maroonMoreLinks(input) {
    const links = [];
    const player = input.playerSlug;
    if (input.historySlug) {
        links.push({
            label: "Results & scorecards",
            note: `The ${input.year} leaderboard and every scorecard`,
            href: `/leaderboard/${input.historySlug}`
        });
        if (player && input.onRoster) links.push({
            label: "My scorecards",
            note: `Your ${input.year} rounds`,
            href: `/leaderboard/${input.historySlug}/players/${player}`
        });
        links.push({
            label: "Teams",
            note: `The ${input.year} teams and players`,
            href: `/teams/${input.historySlug}`
        });
    }
    if (input.year === input.activeYear) {
        if (player) links.push({
            label: "Live scoring",
            note: "Enter your scores",
            href: "/portal/scoring"
        });
        links.push({
            label: "Fantasy",
            note: "Draft and standings",
            href: "/fantasy"
        }, {
            label: "Wagers",
            note: "MM Coins markets",
            href: "/wagers"
        }, {
            label: "Watch Live",
            note: "Live coverage",
            href: "/watch-live"
        }, {
            label: "Broadcast",
            note: "The TV broadcast screen",
            href: "/broadcast"
        });
        if (player) links.push({
            label: "Round videos",
            note: "Your shot videos",
            href: "/portal/round-video"
        }, {
            label: "Skins",
            note: "Skins results",
            href: "/portal/skins"
        });
    }
    if (player) links.push({
        label: "Career stats",
        note: "Your stats across every year",
        href: "/portal/career"
    });
    return links;
}
}),
"[project]/lib/platform/maroonAdapterServer.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "loadMaroonHome",
    ()=>loadMaroonHome,
    "loadMaroonSite",
    ()=>loadMaroonSite,
    "loadMyMaroonEditions",
    ()=>loadMyMaroonEditions,
    "loadMyPastMaroonEditions",
    ()=>loadMyPastMaroonEditions,
    "maroonLegacyAdapter",
    ()=>maroonLegacyAdapter
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/index.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/index.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$activeSeasonOverlay$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/activeSeasonOverlay.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$seasonCatalog$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/seasonCatalog.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$activeSeason$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/lib/live/activeSeason.ts [app-rsc] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$portal$2f$allPlayers$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/portal/allPlayers.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$portal$2f$requireHost$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/portal/requireHost.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$portal$2f$requirePlayer$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/portal/requirePlayer.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/supabase/server.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/editionScope.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$maroonAdapter$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/maroonAdapter.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$tournamentHome$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/tournamentHome.ts [app-rsc] (ecmascript)");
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
async function loadMaroonSite(year) {
    if (!Number.isInteger(year)) return null;
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const { data: tournament, error: tournamentError } = await service.from("tournaments").select("id, name, short_name, branding").eq("slug", __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["MAROON_TOURNAMENT_SLUG"]).eq("is_legacy", true).maybeSingle();
    if (tournamentError) throw new Error(`Could not read The Maroon Tournament: ${tournamentError.message}`);
    if (!tournament) return null;
    const { data: edition, error: editionError } = await service.from("tournament_editions").select("id, season_year, destination, start_date, end_date, timezone, is_test").eq("tournament_id", tournament.id).eq("season_year", year).maybeSingle();
    if (editionError) throw new Error(`Could not read the ${year} edition: ${editionError.message}`);
    if (!edition || edition.is_test) return null;
    const isHistory = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["pastTournaments"].some((t)=>t.year === year);
    const [teams, settings, legacy, names, rounds, boxes] = await Promise.all([
        service.from("edition_teams").select("key, name, color").eq("edition_id", edition.id).order("sort_order"),
        service.from("edition_settings").select("scoring").eq("edition_id", edition.id).maybeSingle(),
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$seasonCatalog$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getSeasonTournament"])(year),
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$portal$2f$allPlayers$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getPlayerNameMap"])(),
        isHistory ? Promise.resolve(null) : service.from("live_round_state").select("round, date, format, course_id, course_locked").match((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["editionFilter"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["maroonEdition"])(year))).order("round"),
        // Raw tee times, so the adapter can show them in the tournament's timezone (live years only).
        isHistory ? Promise.resolve(null) : service.from("live_match_boxes").select("id, tee_time").match((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["editionFilter"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["maroonEdition"])(year)))
    ]);
    if (teams.error) throw new Error(`Could not read the ${year} teams: ${teams.error.message}`);
    if (settings.error) throw new Error(`Could not read the ${year} settings: ${settings.error.message}`);
    if (rounds?.error) throw new Error(`Could not read the ${year} rounds: ${rounds.error.message}`);
    if (boxes?.error) throw new Error(`Could not read the ${year} tee times: ${boxes.error.message}`);
    const venue = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$activeSeasonOverlay$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getVenueBySlugAsync"])(legacy.slug);
    const scoring = settings.data?.scoring;
    const liveRounds = rounds === null ? null : (rounds.data ?? []).map((row)=>({
            round: row.round,
            date: row.date ?? null,
            format: row.format ?? null,
            courseId: row.course_id ?? null,
            courseLocked: row.course_locked === true
        }));
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$maroonAdapter$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["maroonSiteData"])({
        edition: {
            name: tournament.name,
            shortName: tournament.short_name,
            branding: tournament.branding ?? {},
            seasonYear: edition.season_year,
            destination: edition.destination,
            startDate: edition.start_date,
            endDate: edition.end_date,
            timezone: edition.timezone,
            scoring: typeof scoring?.pointsForWin === "number" && typeof scoring.pointsForHalve === "number" ? {
                pointsForWin: scoring.pointsForWin,
                pointsForHalve: scoring.pointsForHalve
            } : null,
            teams: teams.data ?? []
        },
        tournament: legacy,
        names,
        courses: venue?.courses ?? [],
        liveRounds,
        ...boxes ? {
            teeTimes: Object.fromEntries((boxes.data ?? []).flatMap((box)=>box.tee_time ? [
                    [
                        String(box.id),
                        String(box.tee_time)
                    ]
                ] : []))
        } : {}
    });
}
/**
 * The account's player(s) and every year one of them is on a roster (history
 * files + Admin Center). A player is linked by the claim (player_slots.claimed_by)
 * or by profiles.player_slug, the field the old portal's requirePlayer reads;
 * sign-up and invites set both, and only the server ever writes either.
 */ async function loadViewerRoster(viewerId) {
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const [slots, profile] = await Promise.all([
        service.from("player_slots").select("player_slug").eq("claimed_by", viewerId),
        service.from("profiles").select("player_slug").eq("id", viewerId).maybeSingle()
    ]);
    if (slots.error) throw new Error(`Could not read your player: ${slots.error.message}`);
    if (profile.error) throw new Error(`Could not read your profile: ${profile.error.message}`);
    const slugs = [
        ...new Set([
            ...(slots.data ?? []).map((row)=>row.player_slug),
            ...profile.data?.player_slug ? [
                profile.data.player_slug
            ] : []
        ])
    ];
    if (!slugs.length) return {
        slugs,
        rosterYears: new Set()
    };
    // A multi-year read of The Maroon's own roster (C4 list: becomes edition-keyed later).
    const { data: roster, error: rosterError } = await service.from("live_roster").select("season_year").in("player_slug", slugs);
    if (rosterError) throw new Error(`Could not read the roster: ${rosterError.message}`);
    const rosterYears = new Set((roster ?? []).map((row)=>row.season_year));
    for (const t of __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["pastTournaments"]){
        if ([
            ...t.roster.maroon,
            ...t.roster.white
        ].some((raw)=>slugs.includes((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getPlayerSlug"])(raw)))) rosterYears.add(t.year);
    }
    return {
        slugs,
        rosterYears
    };
}
/**
 * The Maroon Tournament's rows for one account's lists, read live: unfinished
 * years for My Tournaments ("playing") or finished ones for Past Tournaments
 * and Profile ("past"). Roster = the history files for 2024–2026 and Admin
 * Center's live_roster after (not the one-time copy in edition_roster); venue
 * and dates = Admin Center's locked values. Throws on a database error.
 */ async function loadMaroonEditionRows(viewerId, which) {
    const { rosterYears } = await loadViewerRoster(viewerId);
    if (!rosterYears.size) return [];
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const { data: tournament, error: tournamentError } = await service.from("tournaments").select("id, slug, name").eq("slug", __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["MAROON_TOURNAMENT_SLUG"]).eq("is_legacy", true).maybeSingle();
    if (tournamentError) throw new Error(`Could not read The Maroon Tournament: ${tournamentError.message}`);
    if (!tournament) return [];
    const years = [
        ...rosterYears
    ];
    const [editions, settings] = await Promise.all([
        service.from("tournament_editions").select("season_year, destination, start_date, end_date, timezone, is_test").eq("tournament_id", tournament.id).in("season_year", years),
        service.from("live_tournament_settings").select("season_year, venue_name, venue_locked, begin_date, end_date, dates_locked").in("season_year", years)
    ]);
    if (editions.error) throw new Error(`Could not read the editions: ${editions.error.message}`);
    if (settings.error) throw new Error(`Could not read the tournament settings: ${settings.error.message}`);
    const input = {
        slug: tournament.slug,
        name: tournament.name,
        rosterYears: years,
        editions: (editions.data ?? []).map((e)=>({
                seasonYear: e.season_year,
                destination: e.destination,
                startDate: e.start_date,
                endDate: e.end_date,
                timezone: e.timezone,
                isTest: e.is_test
            })),
        settings: (settings.data ?? []).map((row)=>({
                seasonYear: row.season_year,
                venueName: row.venue_name,
                venueLocked: row.venue_locked === true,
                beginDate: row.begin_date,
                endDate: row.end_date,
                datesLocked: row.dates_locked === true
            }))
    };
    return which === "playing" ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$maroonAdapter$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["maroonPlayingEditions"])(input) : (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$maroonAdapter$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["maroonPastEditions"])(input);
}
function loadMyMaroonEditions(viewerId) {
    return loadMaroonEditionRows(viewerId, "playing");
}
function loadMyPastMaroonEditions(viewerId) {
    return loadMaroonEditionRows(viewerId, "past");
}
async function loadMaroonHome(year, viewerId) {
    if (!/^\d{4}$/.test(year)) return null;
    const seasonYear = Number(year);
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const { data: tournament, error } = await service.from("tournaments").select("id").eq("slug", __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["MAROON_TOURNAMENT_SLUG"]).eq("is_legacy", true).maybeSingle();
    if (error) throw new Error(`Could not read The Maroon Tournament: ${error.message}`);
    if (!tournament) return null;
    const [host, player, profile, member, viewer, editions] = await Promise.all([
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$portal$2f$requireHost$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["requireHost"])(),
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$portal$2f$requirePlayer$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["requirePlayer"])(),
        service.from("profiles").select("platform_role").eq("id", viewerId).maybeSingle(),
        service.from("tournament_members").select("role").eq("tournament_id", tournament.id).eq("profile_id", viewerId).maybeSingle(),
        loadViewerRoster(viewerId),
        service.from("tournament_editions").select("season_year, is_test").eq("tournament_id", tournament.id)
    ]);
    for (const result of [
        profile,
        member,
        editions
    ]){
        if (result.error) throw new Error(`Could not check access: ${result.error.message}`);
    }
    const canEnter = (y)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$maroonAdapter$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["maroonCanEnter"])({
            isHost: host !== null,
            platformRole: profile.data?.platform_role ?? null,
            memberRole: member.data?.role ?? null,
            viewerSlugs: viewer.slugs,
            rosterSlugs: viewer.rosterYears.has(y) ? viewer.slugs : []
        });
    if (!canEnter(seasonYear)) return null;
    const [maroon, activeYear] = await Promise.all([
        loadMaroonSite(seasonYear),
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$activeSeason$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__["getActiveSeasonYear"])()
    ]);
    if (!maroon) return null;
    const { site, matchSessions } = maroon;
    const history = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["pastTournaments"].find((t)=>t.year === seasonYear);
    return {
        slug: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["MAROON_TOURNAMENT_SLUG"],
        year: seasonYear,
        site,
        colors: {
            primary: site.branding.primary,
            accent: site.branding.accent
        },
        feed: null,
        basePath: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$tournamentHome$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["playPath"])(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["MAROON_TOURNAMENT_SLUG"], seasonYear),
        announcementsUrl: null,
        links: {
            website: "/website",
            commissioner: host ? {
                href: "/portal/admin",
                label: "Admin Center",
                note: "Rosters, matchups, scoring and settings"
            } : null,
            allTournaments: "/tournaments/join"
        },
        moreLinks: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$maroonAdapter$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["maroonMoreLinks"])({
            year: seasonYear,
            activeYear,
            historySlug: history?.slug ?? null,
            playerSlug: player?.playerSlug ?? null,
            onRoster: viewer.rosterYears.has(seasonYear)
        }),
        pastSeasons: (editions.data ?? []).filter((e)=>!e.is_test && e.season_year < seasonYear && canEnter(e.season_year)).map((e)=>e.season_year).sort((a, b)=>b - a).map((y)=>({
                year: y,
                href: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$tournamentHome$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["playPath"])(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["MAROON_TOURNAMENT_SLUG"], y)
            })),
        yourMatch: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$maroonAdapter$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["yourMaroonMatch"])(site, matchSessions, viewer.slugs),
        matchSessions,
        demo: false
    };
}
const maroonLegacyAdapter = {
    slug: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["MAROON_TOURNAMENT_SLUG"],
    loadHome: loadMaroonHome,
    loadPlayingRows: loadMyMaroonEditions,
    loadPastRows: loadMyPastMaroonEditions
};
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
"[project]/lib/platform/playerRoundsRows.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "playerRoundPayload",
    ()=>playerRoundPayload,
    "playerRoundsFromJson",
    ()=>playerRoundsFromJson,
    "profileHistoryFromJson",
    ()=>profileHistoryFromJson
]);
function playerRoundPayload(round, sourceLabel) {
    return {
        source: round.source,
        sourceKey: round.id,
        sourceLabel,
        datePlayed: round.datePlayed,
        course: round.course,
        tee: round.tee,
        holesPlayed: round.holesPlayed,
        format: round.format,
        holes: round.holes,
        total: round.total,
        countsForHandicap: round.countsForHandicap,
        notCountedReason: round.notCountedReason,
        differential: round.differential,
        enteredBy: round.enteredBy
    };
}
const SOURCES = [
    "trip",
    "tournament",
    "personal",
    "history",
    "legacy",
    "tourney",
    "league"
];
const isObject = (value)=>Boolean(value) && typeof value === "object" && !Array.isArray(value);
const text = (value)=>typeof value === "string" ? value : null;
const num = (value)=>typeof value === "number" && Number.isFinite(value) ? value : null;
function fromRow(row) {
    if (!isObject(row) || !isObject(row.course) || !Array.isArray(row.holes)) return null;
    const [id, profileId, datePlayed, name, format] = [
        text(row.sourceKey),
        text(row.profileId),
        text(row.datePlayed),
        text(row.course.name),
        text(row.format)
    ];
    const total = num(row.total);
    const source = SOURCES.find((s)=>s === row.source);
    if (!id || !profileId || !datePlayed || !name || !format || total === null || !source || row.holesPlayed !== 9 && row.holesPlayed !== 18) return null;
    const tee = isObject(row.tee) && text(row.tee.name) ? {
        name: text(row.tee.name),
        rating: num(row.tee.rating),
        slope: num(row.tee.slope)
    } : null;
    const label = text(row.sourceLabel);
    const ids = Object.fromEntries([
        "tripId",
        "tripRoundId",
        "editionId",
        "editionRoundId",
        "tournamentPlayerId",
        "personalRoundId",
        "scorecardSubmissionId"
    ].flatMap((key)=>text(row[key]) ? [
            [
                key,
                text(row[key])
            ]
        ] : []));
    const revision = num(row.submissionRevision);
    const visibility = row.visibility === "public" || row.visibility === "private" ? row.visibility : null;
    const p = isObject(row.provenance) && text(row.provenance.system) ? row.provenance : null;
    const provenance = p ? {
        system: text(p.system),
        ...num(p.seasonYear) !== null && {
            seasonYear: num(p.seasonYear)
        },
        ...num(p.round) !== null && {
            round: num(p.round)
        },
        ...text(p.tournamentSlug) && {
            tournamentSlug: text(p.tournamentSlug)
        }
    } : null;
    return {
        id,
        profileId,
        source,
        ...ids,
        ...label && {
            sourceLabel: label
        },
        datePlayed,
        course: {
            ref: text(row.course.ref),
            name,
            place: text(row.course.place) ?? ""
        },
        tee,
        holesPlayed: row.holesPlayed,
        format,
        holes: row.holes,
        total,
        countsForHandicap: row.countsForHandicap === true,
        notCountedReason: text(row.notCountedReason),
        differential: num(row.differential),
        enteredBy: row.enteredBy === "organizer" ? "organizer" : "player",
        status: "submitted",
        ...revision !== null && {
            submissionRevision: revision
        },
        ...visibility && {
            visibility
        },
        ...row.removedFromProfile === true && {
            removedFromProfile: true
        },
        ...provenance && {
            provenance
        }
    };
}
function playerRoundsFromJson(value) {
    return Array.isArray(value) ? value.map(fromRow).filter((round)=>round !== null) : [];
}
function profileHistoryFromJson(value) {
    if (!Array.isArray(value)) return [];
    return value.flatMap((row)=>{
        const round = isObject(row) ? fromRow({
            ...row,
            profileId: "shown"
        }) : null;
        if (!round) return [];
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { profileId, scorecardSubmissionId, tournamentPlayerId, removedFromProfile, provenance, ...shown } = round;
        return [
            shown
        ];
    });
}
}),
"[project]/lib/platform/publicSite.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SCORING_NOTICE",
    ()=>SCORING_NOTICE,
    "formatDateRange",
    ()=>formatDateRange,
    "isPublicPage",
    ()=>isPublicPage,
    "previewBasePath",
    ()=>previewBasePath,
    "publicBasePath",
    ()=>publicBasePath,
    "publicPages",
    ()=>publicPages,
    "publicSiteLinks",
    ()=>publicSiteLinks,
    "robotsFor",
    ()=>robotsFor,
    "toSiteData",
    ()=>toSiteData
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/formats.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$theme$2f$tournamentTheme$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/theme/tournamentTheme.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$usStates$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/usStates.ts [app-rsc] (ecmascript)");
;
;
;
const SCORING_NOTICE = "Scores, matches and results will appear here once live scoring opens for this tournament.";
function publicPages(site) {
    const on = (key)=>site[key] !== false;
    const pages = [
        "home"
    ];
    for (const page of [
        "schedule",
        "teams",
        "players",
        "courses",
        "leaderboard",
        "matches",
        "results"
    ])if (on(page)) pages.push(page);
    pages.push("information");
    return pages;
}
function isPublicPage(value, site) {
    return value !== "home" && publicPages(site).includes(value);
}
function publicBasePath(slug, year) {
    return `/t/${encodeURIComponent(slug)}/${year}`;
}
function previewBasePath(slug, year) {
    return `/tournaments/${encodeURIComponent(slug)}/${year}/preview`;
}
function publicSiteLinks(slug, year, pages, base = publicBasePath(slug, year)) {
    const links = {
        home: base
    };
    for (const page of pages)if (page !== "home") links[page] = `${base}/${page}`;
    return links;
}
function robotsFor(visibility) {
    return visibility === "public" ? {
        index: true,
        follow: true
    } : {
        index: false,
        follow: false
    };
}
const MONTHS = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December"
];
const parts = (iso)=>({
        y: Number(iso.slice(0, 4)),
        m: Number(iso.slice(5, 7)) - 1,
        d: Number(iso.slice(8, 10))
    });
function formatDateRange(start, end) {
    if (!start) return "Dates to be announced";
    const a = parts(start);
    const b = parts(end ?? start);
    if (a.y === b.y && a.m === b.m) return a.d === b.d ? `${MONTHS[a.m]} ${a.d}, ${a.y}` : `${MONTHS[a.m]} ${a.d}–${b.d}, ${a.y}`;
    if (a.y === b.y) return `${MONTHS[a.m]} ${a.d} – ${MONTHS[b.m]} ${b.d}, ${a.y}`;
    return `${MONTHS[a.m]} ${a.d}, ${a.y} – ${MONTHS[b.m]} ${b.d}, ${b.y}`;
}
function formatTime(hhmm, startType) {
    if (!hhmm) return "Time TBD";
    const [h, m] = hhmm.split(":").map(Number);
    const time = `${(h + 11) % 12 + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
    return startType === "shotgun" ? `Shotgun · ${time}` : time;
}
function dayLabel(iso) {
    const { y, m, d } = parts(iso);
    const weekday = [
        "Sunday",
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday"
    ][new Date(Date.UTC(y, m, d)).getUTCDay()];
    return `${weekday} · ${MONTHS[m]} ${d}`;
}
const STATUS = {
    scheduled: "scheduled",
    live: "live",
    completed: "final",
    archived: "archived"
};
function toSiteData(p) {
    const on = (key)=>p.site[key] !== false;
    const { theme } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$theme$2f$tournamentTheme$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["resolveTournamentTheme"])(p.tournament.branding);
    const branding = {
        name: `${p.tournament.name} ${p.edition.seasonYear}`,
        shortName: p.tournament.shortName,
        primary: theme.primary,
        secondary: theme.secondary,
        accent: theme.accent,
        // The kit only renders root-relative or https images; nothing is uploaded or hosted for commercial tournaments.
        logo: typeof p.tournament.branding.logoUrl === "string" ? p.tournament.branding.logoUrl : undefined,
        heroImage: typeof p.tournament.branding.heroImageUrl === "string" ? p.tournament.branding.heroImageUrl : undefined
    };
    const teams = p.competitionType === "teams" ? p.teams.map((team)=>({
            id: team.ref,
            name: team.name,
            color: team.color
        })) : [];
    const players = on("players") ? p.players.map((player)=>({
            id: player.ref,
            name: player.name,
            teamId: player.teamRef ?? undefined,
            captain: player.captain
        })) : [];
    const courses = on("courses") ? p.courses.map((course)=>({
            id: course.ref,
            name: course.name,
            location: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$usStates$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["cityState"])(course.city, course.state) || "Location to be announced",
            tee: course.teeName ?? "TBD",
            par: course.par ?? undefined,
            yardage: course.yards ?? undefined
        })) : [];
    const days = [];
    if (on("schedule")) {
        for (const round of p.rounds){
            const key = round.playDate ?? "tbd";
            let day = days.find((d)=>d.date === key);
            if (!day) {
                day = {
                    date: key,
                    label: round.playDate ? dayLabel(round.playDate) : "Date to be announced",
                    sessions: []
                };
                days.push(day);
            }
            day.sessions.push({
                id: `r${round.number}`,
                label: round.label ? `Round ${round.number} · ${round.label}` : `Round ${round.number}`,
                courseId: round.courseRef ?? "",
                format: round.format && (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["isFormatKey"])(round.format) ? __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$formats$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["FORMATS"][round.format].label : "Format to be announced",
                teeTime: formatTime(round.startTime, round.startType),
                status: "scheduled"
            });
        }
        days.sort((a, b)=>a.date === "tbd" ? 1 : b.date === "tbd" ? -1 : a.date.localeCompare(b.date));
    }
    const information = [
        {
            label: "Dates",
            value: formatDateRange(p.edition.startDate, p.edition.endDate)
        },
        {
            label: "Where",
            value: p.edition.destination ?? "To be announced"
        },
        {
            label: "Field",
            value: `${p.players.length} player${p.players.length === 1 ? "" : "s"}${teams.length ? ` · ${teams.length} teams` : ""}`
        },
        {
            label: "Competition",
            value: p.competitionType === "teams" ? `Team match play${teams.length === 2 ? ` · ${teams[0].name} vs ${teams[1].name}` : ""}` : "Individual"
        }
    ];
    if (p.scoring) {
        information.push({
            label: "Scoring",
            value: `${p.scoring.pointsForWin} point${p.scoring.pointsForWin === 1 ? "" : "s"} for a win · ${p.scoring.pointsForHalve === 0.5 ? "½" : p.scoring.pointsForHalve} for a halve`
        });
        information.push({
            label: "Handicaps",
            value: p.scoring.handicap === "net" ? `Net · ${p.scoring.allowancePercent}% allowance` : "Gross"
        });
    }
    information.push({
        label: "Times shown in",
        value: p.edition.timezone
    });
    return {
        branding,
        status: STATUS[p.edition.status] ?? "scheduled",
        competition: p.competitionType,
        dates: formatDateRange(p.edition.startDate, p.edition.endDate),
        destination: p.edition.destination ?? "",
        timezone: p.edition.timezone,
        description: p.tournament.description ?? `${p.tournament.name} ${p.edition.seasonYear}.`,
        teams,
        players,
        courses,
        days,
        information,
        standings: [],
        matches: [],
        scoringNotice: SCORING_NOTICE,
        mediaLinks: on("media") && p.media.mode === "device_external" ? p.media.links : []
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
"[project]/lib/portal/allPlayers.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getAllPlayerRows",
    ()=>getAllPlayerRows,
    "getPlayerNameMap",
    ()=>getPlayerNameMap
]);
// Server-only: imports @/lib/supabase/server, which pulls in next/headers
// transitively — never import this from a Client Component.
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/supabase/server.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/index.ts [app-rsc] (ecmascript)");
;
;
async function getAllPlayerRows() {
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const { data: slots, error } = await service.from("player_slots").select("player_slug, username, claimed_by, email, full_name");
    if (error) console.error("getAllPlayerRows: could not read player_slots:", error.message);
    const bySlug = new Map((slots ?? []).map((s)=>[
            s.player_slug,
            s
        ]));
    const staticRows = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["playerProfiles"].map((p)=>{
        const slot = bySlug.get(p.slug);
        return {
            playerSlug: p.slug,
            fullName: slot?.full_name ?? p.fullName,
            username: slot?.username ?? null,
            claimedBy: slot?.claimed_by ?? null,
            email: slot?.email ?? null
        };
    });
    const staticSlugs = new Set(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["playerProfiles"].map((p)=>p.slug));
    const dynamicRows = (slots ?? []).filter((s)=>!staticSlugs.has(s.player_slug)).map((s)=>({
            playerSlug: s.player_slug,
            fullName: s.full_name ?? s.player_slug,
            username: s.username,
            claimedBy: s.claimed_by,
            email: s.email
        }));
    return [
        ...staticRows,
        ...dynamicRows
    ];
}
async function getPlayerNameMap() {
    const rows = await getAllPlayerRows();
    return Object.fromEntries(rows.map((row)=>[
            row.playerSlug,
            row.fullName
        ]));
}
}),
"[project]/lib/portal/requireHost.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "requireHost",
    ()=>requireHost
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/supabase/server.ts [app-rsc] (ecmascript)");
;
async function requireHost() {
    const supabase = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServerClient"])();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const { data: profile } = await supabase.from("profiles").select("is_host").eq("id", user.id).single();
    if (!profile?.is_host) return null;
    return {
        userId: user.id
    };
}
}),
"[project]/lib/portal/requirePlayer.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "identityFromSlot",
    ()=>identityFromSlot,
    "requirePlayer",
    ()=>requirePlayer
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/supabase/server.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/index.ts [app-rsc] (ecmascript)");
;
;
function identityFromSlot(playerSlug, fullName) {
    const name = fullName?.trim() || playerSlug;
    return {
        playerFullName: name,
        playerFirstName: name.split(/\s+/)[0]
    };
}
async function requirePlayer() {
    const supabase = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServerClient"])();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const { data: profile } = await supabase.from("profiles").select("player_slug").eq("id", user.id).single();
    if (!profile?.player_slug) return null;
    const playerProfile = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getPlayerProfileBySlug"])(profile.player_slug);
    if (playerProfile) {
        return {
            userId: user.id,
            playerSlug: profile.player_slug,
            playerFullName: playerProfile.fullName,
            playerFirstName: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getPlayerFirstName"])(playerProfile.slug)
        };
    }
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const { data: slot } = await service.from("player_slots").select("full_name").eq("player_slug", profile.player_slug).single();
    return {
        userId: user.id,
        playerSlug: profile.player_slug,
        ...identityFromSlot(profile.player_slug, slot?.full_name ?? null)
    };
}
}),
"[project]/lib/profile/currentProfile.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getAccountLifecycle",
    ()=>getAccountLifecycle,
    "getAccountLifecycleForRequest",
    ()=>getAccountLifecycleForRequest,
    "getCurrentProfile",
    ()=>getCurrentProfile,
    "getCurrentProfileForRequest",
    ()=>getCurrentProfileForRequest,
    "isMissingFunctionError",
    ()=>isMissingFunctionError,
    "lifecycleFromLookup",
    ()=>lifecycleFromLookup,
    "notGolfer",
    ()=>notGolfer,
    "tripProfileId",
    ()=>tripProfileId
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/supabase/server.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileIdentity$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/profileIdentity.ts [app-rsc] (ecmascript)");
;
;
;
const filled = (value)=>typeof value === "string" && value.trim() !== "";
/** Deletion requested or done for this account (supabase/account_deletion.sql)? False until that file is installed. */ async function isClosedAccount(accountId) {
    const { data, error } = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])().rpc("account_deletion_state", {
        p_account: accountId
    });
    return !error && !!(data ?? {}).state;
}
const getCurrentProfile = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["cache"])(async ()=>{
    return loadCurrentProfile(await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServerClient"])());
});
async function getCurrentProfileForRequest(request) {
    return loadCurrentProfile(await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServerClient"])(request), true);
}
async function loadCurrentProfile(supabase, strict = false) {
    const read = await readCurrentProfile(supabase, strict);
    if (read.lookupFailed) throw new Error("Profile lookup unavailable.");
    return read.current;
}
/**
 * The session's login (if any) and its CurrentProfile; the lifecycle below reuses it so the session is read once.
 * `strictRead`: a failed profile query is reported (lookupFailed) instead of being treated as "no profile" — exactly
 * what getCurrentProfileForRequest has always done (it throws on it). The lifecycle first checks whether the failure is a
 * closed account (whose token can no longer read its row) before treating it as an error.
 */ async function readCurrentProfile(supabase, strictRead, checkClosedOnFailure = false) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return {
        user: null,
        closed: false,
        current: {
            status: "signed-out"
        },
        lookupFailed: false
    };
    // Own row only (RLS profiles_select_own: auth.uid() = id).
    const { data: row, error } = await supabase.from("profiles").select("id, display_name, username, email, player_slug").eq("id", user.id).maybeSingle();
    if (strictRead && error) {
        const closed = checkClosedOnFailure && await isClosedAccount(user.id);
        return {
            user,
            closed,
            current: {
                status: "signed-out"
            },
            lookupFailed: true
        };
    }
    const profile = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileIdentity$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["profileIdentityFromRow"])(row);
    // A closed account (deletion requested or done; supabase/account_deletion.sql) can't read its own row any more:
    // treat it as signed out, never as "finish your profile".
    if (!profile) {
        const closed = await isClosedAccount(user.id);
        return {
            user,
            closed,
            current: closed ? {
                status: "signed-out"
            } : {
                status: "no-profile",
                account: user
            },
            lookupFailed: false
        };
    }
    if (!filled(row?.username) || !filled(row?.display_name)) {
        return {
            user,
            closed: false,
            current: {
                status: "incomplete",
                account: user,
                profileId: profile.profileId,
                displayName: filled(row?.display_name) ? String(row?.display_name) : null
            },
            lookupFailed: false
        };
    }
    return {
        user,
        closed: false,
        current: {
            status: "ok",
            account: user,
            profile
        },
        lookupFailed: false
    };
}
function notGolfer(current) {
    return current.status === "signed-out" ? "signed-out" : "no-profile";
}
const MISSING_FUNCTION_CODES = new Set([
    "PGRST202",
    "42883"
]);
function isMissingFunctionError(error) {
    if (!error) return false;
    return MISSING_FUNCTION_CODES.has(error.code ?? "") || /could not find the function|function .* does not exist/i.test(error.message ?? "");
}
function lifecycleFromLookup(user, closed, current, lookup) {
    if (!user) return {
        state: "signed-out"
    };
    if (closed) return {
        state: "deleted",
        account: user
    };
    if (!lookup.ok) return {
        state: "unavailable",
        account: user,
        reason: lookup.missing ? "foundation_missing" : "lookup_failed"
    };
    switch(lookup.state){
        case "closed":
            return {
                state: "deleted",
                account: user
            };
        case "ineligible":
            return {
                state: "ineligible",
                account: user
            };
        case "review":
            return {
                state: "restricted",
                account: user
            };
        case "pending":
            if (current.status === "ok") return {
                state: "pending",
                account: user,
                profileId: current.profile.profileId,
                details: "complete"
            };
            if (current.status === "incomplete") return {
                state: "pending",
                account: user,
                profileId: current.profileId,
                details: "incomplete"
            };
            if (current.status === "no-profile") return {
                state: "pending",
                account: user,
                profileId: null,
                details: "missing"
            };
            return {
                state: "unavailable",
                account: user,
                reason: "inconsistent"
            };
        case "active":
        case "active_needs_birthday":
            // Activation requires a finished profile; anything else means the data disagrees, so don't call it active.
            if (current.status !== "ok") return {
                state: "unavailable",
                account: user,
                reason: "inconsistent"
            };
            return {
                state: lookup.state,
                account: user,
                profile: current.profile
            };
        default:
            // "no_account" for a live session, or a word this code doesn't know: never guess.
            return {
                state: "unavailable",
                account: user,
                reason: "inconsistent"
            };
    }
}
async function lookupLifecycle(accountId) {
    // account_lifecycle_state() is granted to service_role only (browsers can't call it); the id comes from the session.
    const { data, error } = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])().rpc("account_lifecycle_state", {
        p_account: accountId
    });
    if (error) return {
        ok: false,
        missing: isMissingFunctionError(error)
    };
    return typeof data === "string" ? {
        ok: true,
        state: data
    } : {
        ok: false,
        missing: false
    };
}
async function loadAccountLifecycle(supabase, strict) {
    const { user, closed, current, lookupFailed } = await readCurrentProfile(supabase, true, true);
    if (!user) return {
        state: "signed-out"
    };
    if (closed) return {
        state: "deleted",
        account: user
    };
    if (lookupFailed) {
        if (strict) throw new Error("Account state unavailable.");
        return {
            state: "unavailable",
            account: user,
            reason: "lookup_failed"
        };
    }
    const lookup = await lookupLifecycle(user.id);
    if (strict && !lookup.ok && !lookup.missing) throw new Error("Account state unavailable.");
    return lifecycleFromLookup(user, closed, current, lookup);
}
const getAccountLifecycle = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["cache"])(async ()=>{
    return loadAccountLifecycle(await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServerClient"])(), false);
});
async function getAccountLifecycleForRequest(request) {
    return loadAccountLifecycle(await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServerClient"])(request), true);
}
function tripProfileId(current) {
    if (current.status === "ok") return current.profile.profileId;
    if (current.status === "incomplete") return current.profileId;
    return null;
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
"[project]/lib/profile/profileEdit.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Profile V1 forms (Finish profile setup, Edit profile): the shape checks shared by the screens and the route. The
 * database (supabase/profile_v1.sql) has the final say on usernames (uniqueness, reserved names) and lengths.
 * Only display name, username and bio are ever read from a request — nothing else about a profile is editable here.
 */ __turbopack_context__.s([
    "BIO_MAX",
    ()=>BIO_MAX,
    "BIO_MAX_LINES",
    ()=>BIO_MAX_LINES,
    "GENDERS",
    ()=>GENDERS,
    "NAME_MAX",
    ()=>NAME_MAX,
    "USERNAME_PATTERN",
    ()=>USERNAME_PATTERN,
    "USERNAME_RULE",
    ()=>USERNAME_RULE,
    "bioProblem",
    ()=>bioProblem,
    "genderLabel",
    ()=>genderLabel,
    "limitBio",
    ()=>limitBio,
    "nameProblem",
    ()=>nameProblem,
    "profileEditFromBody",
    ()=>profileEditFromBody,
    "profileHref",
    ()=>profileHref,
    "profileSetupFromBody",
    ()=>profileSetupFromBody,
    "suggestUsername",
    ()=>suggestUsername,
    "usernameProblem",
    ()=>usernameProblem
]);
const USERNAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_.]{2,29}$/;
const USERNAME_RULE = "3–30 letters, numbers, _ or . — starting with a letter or number.";
const NAME_MAX = 60;
const BIO_MAX = 150;
const BIO_MAX_LINES = 3;
function limitBio(text) {
    const lines = text.split("\n");
    return (lines.length > BIO_MAX_LINES ? `${lines.slice(0, BIO_MAX_LINES).join("\n")}${lines.slice(BIO_MAX_LINES).join(" ")}` : text).slice(0, BIO_MAX);
}
function bioProblem(bio) {
    if (bio.length > BIO_MAX) return `Bios are ${BIO_MAX} characters at most.`;
    if (bio.split("\n").length > BIO_MAX_LINES) return `Bios are ${BIO_MAX_LINES} lines at most.`;
    return null;
}
const GENDERS = [
    {
        value: "man",
        label: "Man"
    },
    {
        value: "woman",
        label: "Woman"
    },
    {
        value: "prefer_not_to_say",
        label: "Prefer not to say"
    }
];
const genderLabel = (gender)=>GENDERS.find((g)=>g.value === gender)?.label ?? "";
const isGender = (v)=>v === "" || GENDERS.some((g)=>g.value === v);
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
        if (typeof r.bio !== "string") return {
            ok: false,
            field: "bio",
            error: `Bios are ${BIO_MAX} characters at most.`
        };
        const problem = bioProblem(r.bio.trim());
        if (problem) return {
            ok: false,
            field: "bio",
            error: problem
        };
        input.bio = r.bio.trim();
    }
    if (r.gender !== undefined) {
        if (!isGender(r.gender)) return {
            ok: false,
            field: "gender",
            error: "Choose Man, Woman or Prefer not to say."
        };
        input.gender = r.gender;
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
function suggestUsername(first, last) {
    return (first + last).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 30);
}
}),
"[project]/lib/profile/profileEditServer.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getMyProfileForm",
    ()=>getMyProfileForm,
    "getProfileLinks",
    ()=>getProfileLinks,
    "setMyProfileLinks",
    ()=>setMyProfileLinks,
    "updateMyProfile",
    ()=>updateMyProfile
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/supabase/server.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileEdit$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/profileEdit.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileSocials$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/profileSocials.ts [app-rsc] (ecmascript)");
;
;
;
function failure(fn, error) {
    if (error.code === "22023") return {
        status: "invalid",
        error: error.message
    };
    if (error.code === "PGRST202" || error.code === "42883") return {
        status: "unavailable"
    };
    console.error(`${fn} failed:`, error.message);
    return {
        status: "failed"
    };
}
async function updateMyProfile(profileId, input) {
    const { data, error } = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])().rpc("update_my_profile", {
        p_profile: profileId,
        p_input: input
    });
    if (error) return failure("update_my_profile", error);
    const reply = data;
    return typeof reply?.username === "string" ? {
        status: "ok",
        username: reply.username
    } : {
        status: "failed"
    };
}
async function getMyProfileForm(profileId) {
    const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    let row = null;
    let bioAvailable = false;
    let genderAvailable = false;
    for (const [columns, bio, gender] of [
        [
            "display_name, username, bio, gender",
            true,
            true
        ],
        [
            "display_name, username, bio",
            true,
            false
        ],
        [
            "display_name, username",
            false,
            false
        ]
    ]){
        const reply = await db.from("profiles").select(columns).eq("id", profileId).maybeSingle();
        if (!reply.error) {
            row = reply.data;
            bioAvailable = bio;
            genderAvailable = gender;
            break;
        }
    }
    if (!row) return null;
    const text = (v)=>typeof v === "string" ? v : "";
    const gender = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileEdit$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["GENDERS"].find((g)=>g.value === row.gender)?.value ?? "";
    const links = await getProfileLinks(profileId);
    return {
        displayName: text(row.display_name),
        username: text(row.username),
        bio: text(row.bio),
        bioAvailable,
        gender,
        genderAvailable,
        links: links ?? [],
        linksAvailable: links !== null
    };
}
async function getProfileLinks(profileId) {
    const { data, error } = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])().from("profile_links").select("platform, title, url, position").eq("profile_id", profileId).order("position");
    if (error) return null;
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileSocials$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["profileSocialsFromRows"])(data);
}
async function setMyProfileLinks(profileId, links) {
    const { data, error } = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])().rpc("set_my_profile_links", {
        p_profile: profileId,
        p_links: links.map(({ platform, url })=>({
                platform,
                url
            }))
    });
    if (error) {
        const result = failure("set_my_profile_links", error);
        return result.status === "ok" ? {
            status: "failed"
        } : result;
    }
    return {
        status: "ok",
        links: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileSocials$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["profileSocialsFromRows"])(data)
    };
}
}),
"[project]/lib/profile/profileIdentity.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * The golfer's identity. ACCOUNT (Supabase auth) = login only; PROFILE = the person. `profileId` is profiles.id —
 * the permanent profile_id every golf / product record should point at. It equals the owning login account's id
 * (one account, one profile — supabase/profile_identity.sql), so the lookup is always direct, never by email,
 * username, name or player_slug. Teams are never part of a profile: they belong to a trip / edition roster.
 */ /** profiles.id. A plain string at runtime; the name says which id it is. */ __turbopack_context__.s([
    "profileIdentityFromRow",
    ()=>profileIdentityFromRow
]);
function profileIdentityFromRow(row) {
    if (!row || typeof row.id !== "string") return null;
    const text = (value)=>typeof value === "string" ? value : "";
    return {
        profileId: row.id,
        displayName: text(row.display_name),
        username: text(row.username),
        email: text(row.email),
        legacyMaroonPlayerSlug: typeof row.player_slug === "string" && row.player_slug ? row.player_slug : null
    };
}
}),
"[project]/lib/profile/profilePhoto.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "MAX_PHOTO_BYTES",
    ()=>MAX_PHOTO_BYTES,
    "PHOTO_BUCKET",
    ()=>PHOTO_BUCKET,
    "myPhotoPath",
    ()=>myPhotoPath,
    "profilePhotoUrl",
    ()=>profilePhotoUrl,
    "removeMyPhoto",
    ()=>removeMyPhoto,
    "setMyPhoto",
    ()=>setMyPhoto
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/supabase/server.ts [app-rsc] (ecmascript)");
;
;
const PHOTO_BUCKET = "profile-photos";
const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
const TYPES = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
};
function profilePhotoUrl(path) {
    const base = process.env.SUPABASE_URL;
    return path && base ? `${base}/storage/v1/object/public/${PHOTO_BUCKET}/${path.split("/").map(encodeURIComponent).join("/")}` : null;
}
async function myPhotoPath(profileId) {
    const { data, error } = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])().from("profiles").select("avatar_path").eq("id", profileId).maybeSingle();
    if (error) return {
        path: null,
        installed: false
    };
    return {
        path: data?.avatar_path ?? null,
        installed: true
    };
}
async function setMyPhoto(profileId, file) {
    const ext = TYPES[file.type];
    if (!ext) return {
        ok: false,
        code: "bad_file",
        message: "Use a JPG, PNG or WebP photo."
    };
    if (file.size > MAX_PHOTO_BYTES) return {
        ok: false,
        code: "bad_file",
        message: "That photo is too big. Use one under 3 MB."
    };
    const current = await myPhotoPath(profileId);
    if (!current.installed) return {
        ok: false,
        code: "not_installed",
        message: "Profile photos aren't set up yet (supabase/profile_photos.sql)."
    };
    const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const path = `${profileId}/${Date.now()}.${ext}`;
    const upload = await db.storage.from(PHOTO_BUCKET).upload(path, file, {
        contentType: file.type,
        upsert: false,
        cacheControl: "31536000"
    });
    if (upload.error) {
        console.error("Profile photo upload failed:", upload.error.message);
        return /bucket/i.test(upload.error.message) ? {
            ok: false,
            code: "not_installed",
            message: "Profile photos aren't set up yet (supabase/profile_photos.sql)."
        } : {
            ok: false,
            code: "failed",
            message: "Couldn't upload that photo. Try again."
        };
    }
    const saved = await db.from("profiles").update({
        avatar_path: path
    }).eq("id", profileId);
    if (saved.error) {
        await db.storage.from(PHOTO_BUCKET).remove([
            path
        ]);
        console.error("Profile photo save failed:", saved.error.message);
        return {
            ok: false,
            code: "failed",
            message: "Couldn't save that photo. Try again."
        };
    }
    if (current.path) await db.storage.from(PHOTO_BUCKET).remove([
        current.path
    ]);
    return {
        ok: true,
        url: profilePhotoUrl(path)
    };
}
async function removeMyPhoto(profileId) {
    const current = await myPhotoPath(profileId);
    if (!current.installed) return {
        ok: false,
        code: "not_installed",
        message: "Profile photos aren't set up yet (supabase/profile_photos.sql)."
    };
    const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const saved = await db.from("profiles").update({
        avatar_path: null
    }).eq("id", profileId);
    if (saved.error) return {
        ok: false,
        code: "failed",
        message: "Couldn't remove the photo. Try again."
    };
    if (current.path) await db.storage.from(PHOTO_BUCKET).remove([
        current.path
    ]);
    return {
        ok: true,
        url: null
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
"[project]/lib/profile/profileReadModelServer.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "loadProfileReadModel",
    ()=>loadProfileReadModel,
    "profileIdForUsername",
    ()=>profileIdForUsername
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profilePhoto$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/profilePhoto.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileEditServer$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/profileEditServer.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/supabase/server.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/index.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$seasonCatalog$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/seasonCatalog.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/index.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$data$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/data.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$archivedScorecards$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/lib/data/archivedScorecards.ts [app-rsc] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$archiveIndex$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/archiveIndex.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$legacyTournaments$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/legacyTournaments.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRoundsRows$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/playerRoundsRows.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$myProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/lib/profile/myProfile.ts [app-rsc] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileReadModel$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/profileReadModel.ts [app-rsc] (ecmascript)");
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
/**
 * The profile read model's Supabase side (lib/profile/profileReadModel.ts). Server only — never import this from a
 * client component. The viewer id must come from the session (getCurrentProfile), never from the request; the subject
 * is whose profile is being shown. Every read uses the service-role key and the functions below decide what the viewer
 * gets; a read that fails leaves its section "unavailable" instead of breaking the page.
 */ const SUBJECT_COLUMNS = "id, display_name, username, created_at, player_slug";
async function subject(subjectId) {
    const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    // bio comes with profile_v1.sql, rounds_visibility with player_rounds.sql and avatar_path with profile_photos.sql;
    // until they're run, read without them.
    let data = null;
    for (const columns of [
        `${SUBJECT_COLUMNS}, rounds_visibility, bio, avatar_path`,
        `${SUBJECT_COLUMNS}, rounds_visibility, bio`,
        `${SUBJECT_COLUMNS}, rounds_visibility`,
        SUBJECT_COLUMNS
    ]){
        const reply = await db.from("profiles").select(columns).eq("id", subjectId).maybeSingle();
        if (!reply.error) {
            data = reply.data;
            break;
        }
    }
    if (!data) return null;
    const row = data;
    const text = (v)=>typeof v === "string" ? v : "";
    return {
        id: text(row.id),
        displayName: text(row.display_name),
        username: text(row.username),
        createdAt: text(row.created_at) || null,
        legacyMaroonPlayerSlug: text(row.player_slug) || null,
        roundsVisibility: row.rounds_visibility === "public" ? "public" : "private",
        bio: text(row.bio) || null,
        avatarUrl: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profilePhoto$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["profilePhotoUrl"])(text(row.avatar_path) || null),
        // buildProfileReadModel drops them for someone else's Private profile.
        links: await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileEditServer$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getProfileLinks"])(subjectId) ?? []
    };
}
async function rpc(fn, args) {
    const { data, error } = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])().rpc(fn, args);
    if (error) {
        console.error(`${fn} failed:`, error.message);
        return null;
    }
    return data;
}
/**
 * LEGACY HISTORY: original Maroon golf data found through the old player slot (archived years with their team,
 * handicap history, latest scorecard). Read-only; only ever called for a profile that has a slug. The old profile
 * (name, bio, photo, player details) is retired and never read. "public" (someone else viewing a Public profile) is
 * the archive years only.
 */ async function legacy(playerSlug, detail) {
    const full = detail === "full";
    const [handicap, latestScorecard] = await Promise.all([
        !full ? null : Promise.all([
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$data$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getHandicapSummaryForPlayer"])(playerSlug),
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$archivedScorecards$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__["getArchivedHandicapRounds"])(playerSlug)
        ]).then(([summary, archivedRounds])=>({
                summary: {
                    ...summary,
                    ...(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$archiveIndex$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["combinedHandicapIndexes"])(summary.rounds, archivedRounds)
                },
                archivedRounds
            })).catch(()=>{
            console.error("Profile round history could not be loaded.");
            return null;
        }),
        !full ? null : latestLegacyScorecard(playerSlug).catch(()=>{
            console.error("Profile player page could not be loaded.");
            return null;
        })
    ]);
    return {
        playerSlug,
        years: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$myProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__["legacyMaroonYears"])(playerSlug),
        handicap,
        latestScorecard
    };
}
/** The newest Maroon edition this player has a scorecard in. */ async function latestLegacyScorecard(playerSlug) {
    const catalog = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$seasonCatalog$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getSeasonCatalog"])("teams");
    const editions = [
        catalog.nextTournament,
        ...catalog.pastTournaments
    ].sort((a, b)=>b.year - a.year);
    for (const candidate of editions){
        const edition = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$seasonCatalog$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getCatalogTournament"])(candidate.slug);
        if (!edition) continue;
        const team = edition.roster.maroon.some((name)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getPlayerSlug"])(name) === playerSlug) ? "maroon" : edition.roster.white.some((name)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getPlayerSlug"])(name) === playerSlug) ? "white" : null;
        if (!team) continue;
        const tournament = {
            ...edition,
            scorecards: await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$archivedScorecards$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__["getScorecardsForTournament"])(edition)
        };
        const scorecard = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getPlayerScorecard"])(tournament, playerSlug);
        if (!scorecard?.rounds.length) continue;
        const shotVideos = Object.fromEntries(await Promise.all(scorecard.rounds.map(async (round)=>[
                round.round,
                await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$archivedScorecards$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__["getShotVideoUrls"])(edition.slug, playerSlug, round.round)
            ])));
        return {
            tournament,
            scorecard,
            team,
            shotVideos
        };
    }
    return null;
}
const SOURCES = {
    subject,
    history: (viewerId, subjectId)=>rpc("get_profile_history", {
            p_viewer: viewerId,
            p_subject: subjectId
        }),
    // Modern rounds plus historical rounds read through linked participants (supabase/historical_import.sql) — never
    // copies. Until historical_import.sql is run there are simply no historical rounds.
    rounds: async (viewerId, subjectId)=>{
        const [data, historical] = await Promise.all([
            rpc("list_profile_rounds", {
                p_viewer: viewerId,
                p_owner: subjectId
            }),
            rpc("list_profile_historical_rounds", {
                p_viewer: viewerId,
                p_owner: subjectId
            })
        ]);
        if (!Array.isArray(data)) return null;
        const linked = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRoundsRows$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["profileHistoryFromJson"])(Array.isArray(historical) ? historical : []);
        // The superseded legacy import (source 'legacy', DEV test data) holds copies of the same real rounds; once linked
        // history exists it is the record, so the old copies never show twice.
        const own = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRoundsRows$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["profileHistoryFromJson"])(data).filter((round)=>!linked.length || round.source !== "legacy");
        return [
            ...own,
            ...linked
        ].sort((a, b)=>b.datePlayed.localeCompare(a.datePlayed) || a.id.localeCompare(b.id));
    },
    legacy,
    isLegacyTournament: (slug)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$legacyTournaments$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["legacyAdapterFor"])(slug) !== null
};
async function profileIdForUsername(username) {
    const data = await rpc("profile_id_for_username", {
        p_username: username
    });
    return typeof data === "string" ? data : null;
}
function loadProfileReadModel(viewerId, subjectId) {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileReadModel$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["assembleProfileReadModel"])(viewerId, subjectId, SOURCES, new Date().toISOString().slice(0, 10));
}
}),
"[project]/lib/profile/profileSocials.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Profile socials (project_specs.md "Profile socials", 2026-11-13; supabase/profile_socials.sql): up to 4 social
 * profiles, one per app, shown 2 × 2 under the bio. People type a username (or paste their profile link) and the
 * address is built here, so a social always points at that app's own site. The database checks the same rules again
 * (profile_social_url_ok / profile_social_title) — keep the two in step.
 */ __turbopack_context__.s([
    "SOCIALS_MAX",
    ()=>SOCIALS_MAX,
    "SOCIAL_PLATFORMS",
    ()=>SOCIAL_PLATFORMS,
    "isSocialPlatform",
    ()=>isSocialPlatform,
    "profileSocialsFromBody",
    ()=>profileSocialsFromBody,
    "profileSocialsFromRows",
    ()=>profileSocialsFromRows,
    "socialDisplay",
    ()=>socialDisplay,
    "socialFromInput",
    ()=>socialFromInput,
    "socialHint",
    ()=>socialHint,
    "socialLabel",
    ()=>socialLabel,
    "socialTitle",
    ()=>socialTitle,
    "socialUrlOk",
    ()=>socialUrlOk
]);
const SOCIALS_MAX = 4;
const SOCIAL_PLATFORMS = [
    {
        id: "instagram",
        label: "Instagram",
        prefix: "https://instagram.com/",
        handle: /^[A-Za-z0-9._]{1,30}$/,
        at: true,
        hosts: [
            "instagram.com"
        ],
        hint: "Username"
    },
    {
        id: "facebook",
        label: "Facebook",
        prefix: "https://facebook.com/",
        handle: /^[A-Za-z0-9.]{1,50}$/,
        at: false,
        hosts: [
            "facebook.com",
            "fb.com"
        ],
        hint: "Username"
    },
    {
        id: "youtube",
        label: "YouTube",
        prefix: "https://youtube.com/@",
        handle: /^[A-Za-z0-9._-]{3,30}$/,
        at: true,
        hosts: [
            "youtube.com"
        ],
        hint: "Handle"
    },
    {
        id: "tiktok",
        label: "TikTok",
        prefix: "https://tiktok.com/@",
        handle: /^[A-Za-z0-9._]{2,24}$/,
        at: true,
        hosts: [
            "tiktok.com"
        ],
        hint: "Username"
    },
    {
        id: "linkedin",
        label: "LinkedIn",
        prefix: "https://linkedin.com/in/",
        handle: /^[A-Za-z0-9-]{3,100}$/,
        at: false,
        hosts: [
            "linkedin.com"
        ],
        hint: "Profile name (linkedin.com/in/…)"
    },
    {
        id: "x",
        label: "X (Twitter)",
        prefix: "https://x.com/",
        handle: /^[A-Za-z0-9_]{1,15}$/,
        at: true,
        hosts: [
            "x.com",
            "twitter.com"
        ],
        hint: "Username"
    },
    {
        id: "threads",
        label: "Threads",
        prefix: "https://threads.net/@",
        handle: /^[A-Za-z0-9._]{1,30}$/,
        at: true,
        hosts: [
            "threads.net",
            "threads.com"
        ],
        hint: "Username"
    },
    {
        id: "snapchat",
        label: "Snapchat",
        prefix: "https://snapchat.com/add/",
        handle: /^[A-Za-z0-9._-]{3,15}$/,
        at: true,
        hosts: [
            "snapchat.com"
        ],
        hint: "Username"
    },
    {
        id: "strava",
        label: "Strava",
        prefix: "https://strava.com/athletes/",
        handle: /^[0-9]{1,12}$/,
        at: false,
        hosts: [
            "strava.com"
        ],
        hint: "Athlete number or profile link"
    },
    {
        id: "website",
        label: "Website",
        prefix: "https://",
        handle: /^[^\s/$.?#][^\s]*$/,
        at: false,
        hosts: [],
        hint: "Web address"
    }
];
const rule = (platform)=>SOCIAL_PLATFORMS.find((p)=>p.id === platform);
const isSocialPlatform = (v)=>typeof v === "string" && Boolean(rule(v));
const socialLabel = (platform)=>rule(platform).label;
const socialHint = (platform)=>rule(platform).hint;
const WEBSITE = /^https:\/\/[^\s/$.?#][^\s]*$/;
function socialUrlOk(platform, url) {
    const r = rule(platform);
    if (!r || url.length > 300) return false;
    if (r.id === "website") return WEBSITE.test(url);
    return url.startsWith(r.prefix) && r.handle.test(url.slice(r.prefix.length));
}
function socialTitle(platform, url) {
    if (platform === "website") return url.replace(/^https:\/\//, "").replace(/\/$/, "").slice(0, 100);
    return url.slice(rule(platform).prefix.length).slice(0, 100);
}
function socialDisplay(social) {
    const r = rule(social.platform);
    if (social.platform === "strava") return "Strava";
    return r.at ? `@${social.title}` : social.title;
}
/** The username out of a pasted profile link for that app (instagram.com/me, https://www.tiktok.com/@me?lang=en, …). */ function handleFromLink(platform, typed) {
    const r = rule(platform);
    let url;
    try {
        url = new URL(/^[a-z]+:\/\//i.test(typed) ? typed : `https://${typed}`);
    } catch  {
        return null;
    }
    const host = url.hostname.toLowerCase().replace(/^(www|m|mobile)\./, "");
    if (!r.hosts.includes(host)) return null;
    const parts = url.pathname.split("/").filter(Boolean);
    const first = platform === "linkedin" ? parts[parts[0] === "in" ? 1 : 0] : platform === "snapchat" ? parts[parts[0] === "add" ? 1 : 0] : platform === "strava" ? parts[parts[0] === "athletes" ? 1 : 0] : parts[0];
    return first ? decodeURIComponent(first).replace(/^@/, "") : null;
}
function socialFromInput(platform, typed) {
    const text = typed.trim();
    const r = rule(platform);
    if (!text) return {
        ok: false,
        error: platform === "website" ? "Type a web address." : `Type your ${r.label} username.`
    };
    if (platform === "website") {
        if (/^http:\/\//i.test(text)) return {
            ok: false,
            error: "Use the https:// address of your website."
        };
        const url = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;
        return socialUrlOk("website", url) ? {
            ok: true,
            social: {
                platform,
                title: socialTitle(platform, url),
                url
            }
        } : {
            ok: false,
            error: "That doesn't look like a web address."
        };
    }
    const looksLikeLink = /[/]|\.(com|net)\b/i.test(text);
    const handle = looksLikeLink ? handleFromLink(platform, text) : text.replace(/^@/, "");
    if (looksLikeLink && handle === null) return {
        ok: false,
        error: `That link isn't from ${r.label}.`
    };
    const url = r.prefix + handle;
    return handle && socialUrlOk(platform, url) ? {
        ok: true,
        social: {
            platform,
            title: socialTitle(platform, url),
            url
        }
    } : {
        ok: false,
        error: `That doesn't look like a ${r.label} ${platform === "strava" ? "athlete number" : "username"}.`
    };
}
function profileSocialsFromBody(body) {
    const list = body && typeof body === "object" && !Array.isArray(body) ? body.links : null;
    if (!Array.isArray(list)) return {
        ok: false,
        error: "Socials must be a list."
    };
    if (list.length > SOCIALS_MAX) return {
        ok: false,
        error: `You can add up to ${SOCIALS_MAX} socials.`
    };
    const socials = [];
    for (const item of list){
        const r = item && typeof item === "object" ? item : null;
        if (!r || !isSocialPlatform(r.platform) || typeof r.url !== "string" || !socialUrlOk(r.platform, r.url)) return {
            ok: false,
            error: "That username doesn't look right for that app."
        };
        if (socials.some((s)=>s.platform === r.platform)) return {
            ok: false,
            error: "Each app can be added once."
        };
        socials.push({
            platform: r.platform,
            title: socialTitle(r.platform, r.url),
            url: r.url
        });
    }
    return {
        ok: true,
        socials
    };
}
function profileSocialsFromRows(rows) {
    const seen = new Set();
    return (Array.isArray(rows) ? rows : []).flatMap((row)=>{
        const r = row && typeof row === "object" ? row : null;
        if (!r || !isSocialPlatform(r.platform) || typeof r.url !== "string" || !socialUrlOk(r.platform, r.url) || seen.has(r.platform)) return [];
        seen.add(r.platform);
        return [
            {
                platform: r.platform,
                title: socialTitle(r.platform, r.url),
                url: r.url
            }
        ];
    }).slice(0, SOCIALS_MAX);
}
}),
"[project]/lib/r2/client.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "R2_BUCKET",
    ()=>R2_BUCKET,
    "createR2Client",
    ()=>createR2Client,
    "r2PublicUrl",
    ()=>r2PublicUrl
]);
// lib/r2/client.ts
var __TURBOPACK__imported__module__$5b$externals$5d2f40$aws$2d$sdk$2f$client$2d$s3__$5b$external$5d$__$2840$aws$2d$sdk$2f$client$2d$s3$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$aws$2d$sdk$2f$client$2d$s3$29$__ = __turbopack_context__.i("[externals]/@aws-sdk/client-s3 [external] (@aws-sdk/client-s3, cjs, [project]/node_modules/@aws-sdk/client-s3)");
;
function createR2Client() {
    return new __TURBOPACK__imported__module__$5b$externals$5d2f40$aws$2d$sdk$2f$client$2d$s3__$5b$external$5d$__$2840$aws$2d$sdk$2f$client$2d$s3$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$aws$2d$sdk$2f$client$2d$s3$29$__["S3Client"]({
        region: "auto",
        endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
        credentials: {
            accessKeyId: process.env.R2_ACCESS_KEY_ID,
            secretAccessKey: process.env.R2_SECRET_ACCESS_KEY
        }
    });
}
const R2_BUCKET = process.env.R2_BUCKET_NAME ?? "shot-videos";
function r2PublicUrl(key) {
    return `${process.env.R2_PUBLIC_URL}/${key}`;
}
}),
"[project]/lib/theme/tournamentTheme.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

// The one place tournament theme colors are defined and resolved.
// Data: tournaments.branding (primary/secondary/accent) + edition_teams.color.
// See project_specs.md → "Tournament Theme & Personalization System".
__turbopack_context__.s([
    "MAROON_THEME_PRESET",
    ()=>MAROON_THEME_PRESET,
    "NEUTRAL_TEAM_COLOR",
    ()=>NEUTRAL_TEAM_COLOR,
    "SYSTEM_DEFAULT_THEME",
    ()=>SYSTEM_DEFAULT_THEME,
    "contrastRatio",
    ()=>contrastRatio,
    "isHexColor",
    ()=>isHexColor,
    "readableTextOn",
    ()=>readableTextOn,
    "relativeLuminance",
    ()=>relativeLuminance,
    "resolveTournamentTheme",
    ()=>resolveTournamentTheme,
    "themeCssVariables",
    ()=>themeCssVariables
]);
const SYSTEM_DEFAULT_THEME = {
    primary: "#1f2937",
    secondary: "#ffffff",
    accent: "#9ca3af",
    teams: []
};
const MAROON_THEME_PRESET = {
    primary: "#500001",
    secondary: "#f7f4ee",
    accent: "#d6a75c",
    teams: [
        {
            id: "maroon",
            name: "Team Maroon",
            color: "#500001"
        },
        {
            id: "white",
            name: "Team White",
            color: "#f7f4ee"
        }
    ]
};
const NEUTRAL_TEAM_COLOR = "#6b7280";
const TEXT_DARK = "#000000";
const TEXT_LIGHT = "#ffffff";
function isHexColor(value) {
    return typeof value === "string" && /^#[\da-f]{6}$/i.test(value);
}
function relativeLuminance(hex) {
    const [r, g, b] = [
        1,
        3,
        5
    ].map((offset)=>{
        const n = parseInt(hex.slice(offset, offset + 2), 16) / 255;
        return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrastRatio(a, b) {
    const [light, dark] = [
        relativeLuminance(a),
        relativeLuminance(b)
    ].sort((x, y)=>y - x);
    return (light + 0.05) / (dark + 0.05);
}
function readableTextOn(background) {
    const color = isHexColor(background) ? background : SYSTEM_DEFAULT_THEME.primary;
    return contrastRatio(color, TEXT_DARK) >= contrastRatio(color, TEXT_LIGHT) ? TEXT_DARK : TEXT_LIGHT;
}
function resolveTournamentTheme(branding, teams = []) {
    const pick = (value, fallback)=>isHexColor(value) ? value : fallback;
    const primary = pick(branding?.primary, SYSTEM_DEFAULT_THEME.primary);
    const secondary = pick(branding?.secondary, SYSTEM_DEFAULT_THEME.secondary);
    const accent = pick(branding?.accent, SYSTEM_DEFAULT_THEME.accent);
    const resolvedTeams = teams.map((team)=>{
        const color = pick(team.color, NEUTRAL_TEAM_COLOR);
        return {
            id: team.id,
            name: team.name,
            color,
            textOn: readableTextOn(color)
        };
    });
    const [team1, team2] = resolvedTeams;
    return {
        theme: {
            primary,
            secondary,
            accent,
            textOnPrimary: readableTextOn(primary),
            textOnSecondary: readableTextOn(secondary),
            textOnAccent: readableTextOn(accent)
        },
        competition: {
            teams: resolvedTeams,
            team1: team1?.color,
            team2: team2?.color,
            textOnTeam1: team1?.textOn,
            textOnTeam2: team2?.textOn
        }
    };
}
function themeCssVariables(resolved) {
    const { theme, competition } = resolved;
    const variables = {
        "--theme-primary": theme.primary,
        "--theme-secondary": theme.secondary,
        "--theme-accent": theme.accent,
        "--theme-on-primary": theme.textOnPrimary,
        "--theme-on-secondary": theme.textOnSecondary,
        "--theme-on-accent": theme.textOnAccent
    };
    competition.teams.forEach((team, index)=>{
        variables[`--competition-team-${index + 1}`] = team.color;
        variables[`--competition-on-team-${index + 1}`] = team.textOn;
    });
    return variables;
}
}),
"[project]/lib/website/playerGolf.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "loadWebsiteGolf",
    ()=>loadWebsiteGolf
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$currentProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/currentProfile.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileReadModelServer$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/profileReadModelServer.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleInsightsRounds$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleInsightsRounds.ts [app-rsc] (ecmascript)");
;
;
;
;
const part = (section)=>section.status === "ok" ? {
        connected: true,
        value: section.value
    } : {
        connected: false
    };
async function loadWebsiteGolf(sample = false) {
    if (sample && ("TURBOPACK compile-time value", "development") === "development") return SAMPLE;
    const current = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$currentProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getCurrentProfile"])();
    if (current.status === "signed-out") return "signed-out";
    if (current.status !== "ok") return "unfinished";
    const me = current.profile.profileId;
    const model = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileReadModelServer$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["loadProfileReadModel"])(me, me);
    if (!model) return {
        displayName: current.profile.displayName,
        rounds: {
            connected: false
        },
        trips: {
            connected: false
        },
        tournaments: {
            connected: false
        }
    };
    return {
        displayName: current.profile.displayName,
        rounds: part(model.rounds),
        trips: part(model.trips),
        tournaments: part(model.tournaments)
    };
}
const SAMPLE = {
    displayName: "Sample Golfer",
    rounds: {
        connected: true,
        value: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleInsightsRounds$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["sampleInsightsRounds"])()
    },
    trips: {
        connected: true,
        value: {
            current: [
                {
                    name: "Palm Springs 2027",
                    destination: "Palm Springs, CA",
                    startDate: "2027-04-22",
                    endDate: "2027-04-25",
                    role: "member",
                    playerCount: 12,
                    href: "#"
                }
            ],
            past: [
                {
                    name: "Scottsdale Guys Trip",
                    destination: "Scottsdale, AZ",
                    startDate: "2026-03-12",
                    endDate: "2026-03-15",
                    role: "organizer",
                    playerCount: 8,
                    href: "#"
                }
            ]
        }
    },
    tournaments: {
        connected: true,
        value: [
            {
                name: "The Maroon Tournament",
                year: 2026,
                label: "2026 · Palm Springs",
                destination: "Palm Springs, CA",
                startDate: "2026-01-07",
                endDate: "2026-01-10",
                team: {
                    name: "Team Maroon",
                    color: "#500001"
                },
                isCaptain: false,
                href: "#"
            }
        ]
    }
};
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__0eyk0dp._.js.map