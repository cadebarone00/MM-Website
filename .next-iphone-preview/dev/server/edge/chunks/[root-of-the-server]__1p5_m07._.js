(globalThis["TURBOPACK"] || (globalThis["TURBOPACK"] = [])).push(["chunks/[root-of-the-server]__1p5_m07._.js",
"[externals]/node:async_hooks [external] (node:async_hooks, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("node:async_hooks", () => require("node:async_hooks"));

module.exports = mod;
}),
"[externals]/node:buffer [external] (node:buffer, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("node:buffer", () => require("node:buffer"));

module.exports = mod;
}),
"[project]/lib/account/accessGate.ts [middleware-edge] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "enforceAccountAccess",
    ()=>enforceAccountAccess
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$esm$2f$api$2f$server$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/next/dist/esm/api/server.js [middleware-edge] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$esm$2f$server$2f$web$2f$spec$2d$extension$2f$response$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/esm/server/web/spec-extension/response.js [middleware-edge] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$supabase$2d$js$2f$dist$2f$index$2e$mjs__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/@supabase/supabase-js/dist/index.mjs [middleware-edge] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$accessPolicy$2e$ts__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/account/accessPolicy.ts [middleware-edge] (ecmascript)");
;
;
;
/**
 * Pending accounts Phase 5 — the single enforcement checkpoint, called by middleware.ts for every page and API request.
 * Does NOTHING unless MAROON_ACCOUNT_ENFORCEMENT=on (off by default): with it off this returns before any work, so the
 * app behaves exactly as before. With it on:
 *   - classifies the path (lib/account/accessPolicy.ts); public / account / internal paths pass untouched;
 *   - identifies the caller from the app's Bearer token or the web session cookie (both verified by Supabase Auth, so a
 *     revoked or expired token is simply "signed out"); a cookie for one account plus a token for another is refused;
 *   - reads the account's lifecycle from the database (account_lifecycle_state, service role) and fails CLOSED when it
 *     can't (missing migration, database error) — never treats an unknown state as Active;
 *   - pages: non-Active accounts are sent to /account/status; APIs: a JSON 401/403/503 with a fixed code, no details.
 * Signed-out requests always pass through to the route's own handling.
 */ const LIFECYCLE_WORDS = new Set([
    "pending",
    "active",
    "active_needs_birthday",
    "ineligible",
    "review",
    "closed"
]);
async function bearerUser(request) {
    const token = /^Bearer\s+(\S+)$/i.exec(request.headers.get("authorization") ?? "")?.[1];
    if (!token) return {
        present: false,
        user: null
    };
    const client = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$supabase$2d$js$2f$dist$2f$index$2e$mjs__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__$3c$locals$3e$__["createClient"])(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, {
        auth: {
            persistSession: false,
            autoRefreshToken: false
        }
    });
    const { data, error } = await client.auth.getUser(token);
    return {
        present: true,
        user: error ? null : data.user
    };
}
async function lifecycleWord(accountId) {
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return "unavailable";
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$supabase$2d$js$2f$dist$2f$index$2e$mjs__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__$3c$locals$3e$__["createClient"])(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
        auth: {
            persistSession: false,
            autoRefreshToken: false
        }
    });
    const { data, error } = await service.rpc("account_lifecycle_state", {
        p_account: accountId
    });
    if (error || typeof data !== "string" || !LIFECYCLE_WORDS.has(data)) return "unavailable";
    return data;
}
async function enforceAccountAccess(request, cookieUser) {
    if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$accessPolicy$2e$ts__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["enforcementEnabled"])()) return null;
    const { pathname } = request.nextUrl;
    const { category } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$accessPolicy$2e$ts__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["classifyPath"])(pathname, request.method);
    if (category === "public" || category === "account" || category === "internal") return null;
    const isApi = pathname.startsWith("/api/");
    const bearer = await bearerUser(request);
    if (bearer.user && cookieUser && bearer.user.id !== cookieUser.id) {
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$esm$2f$server$2f$web$2f$spec$2d$extension$2f$response$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["NextResponse"].json({
            ok: false,
            code: "session_conflict",
            error: "Sign out and sign in again.",
            next: null
        }, {
            status: 401,
            headers: {
                "Cache-Control": "no-store"
            }
        });
    }
    // An app request carrying a token answers for that token only (a dead token is signed out, not the cookie's account).
    const user = bearer.present ? bearer.user : cookieUser;
    if (!user) return null;
    const decision = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$accessPolicy$2e$ts__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["accessDecision"])(category, await lifecycleWord(user.id), isApi);
    if (decision.type === "allow") return null;
    if (decision.type === "redirect") return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$esm$2f$server$2f$web$2f$spec$2d$extension$2f$response$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["NextResponse"].redirect(new URL(decision.location, request.url), 307);
    return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$esm$2f$server$2f$web$2f$spec$2d$extension$2f$response$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["NextResponse"].json(decision.body, {
        status: decision.status,
        headers: {
            "Cache-Control": "no-store"
        }
    });
}
}),
"[project]/lib/account/accessPolicy.ts [middleware-edge] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Pending accounts Phase 5 — WHO may use WHICH page / API, by account lifecycle state (project_specs.md "Pending
 * accounts, onboarding activation & 13+ eligibility" §3). One table for the whole app, used by middleware.ts when
 * account enforcement is switched on (MAROON_ACCOUNT_ENFORCEMENT=on; OFF by default, so nothing changes until approved).
 * Pure: no network, unit tested, and a coverage test fails if any page or API file isn't matched by an explicit rule.
 *
 * Categories:
 *   public   — anyone, no account check (marketing, auth flows, public read-only data, retired V1 redirect pages).
 *   account  — any signed-in state, never blocked here (onboarding, settings, deletion, correction, recovery).
 *   invite   — invitation links: Pending may view / hold; Ineligible, restricted and closed accounts may not.
 *   active   — golf and social features: Active only.
 *   internal — server-to-server (cron secret); no user session involved.
 * SIGNED-OUT requests always pass through to the route's own handling (its existing login redirect / 401): the gate
 * only ever narrows what a signed-in, non-Active account can do.
 */ __turbopack_context__.s([
    "API_RULES",
    ()=>API_RULES,
    "ENFORCEMENT_FLAG",
    ()=>ENFORCEMENT_FLAG,
    "PAGE_RULES",
    ()=>PAGE_RULES,
    "STATUS_PAGE",
    ()=>STATUS_PAGE,
    "accessDecision",
    ()=>accessDecision,
    "classifyPath",
    ()=>classifyPath,
    "enforcementEnabled",
    ()=>enforcementEnabled
]);
const READS = [
    "GET",
    "HEAD"
];
const API_RULES = [
    {
        pattern: /^\/api\/internal\//,
        category: "internal",
        why: "cron jobs (CRON_SECRET), no user"
    },
    {
        pattern: /^\/api\/auth\//,
        category: "public",
        why: "sign-up / log-in / recovery flows"
    },
    {
        pattern: /^\/api\/account\/(activation-seen|birthday|birthday-correction|delete|finish|initialize|me|onboarding|password|photo|privacy|profile|sessions|terms)$/,
        category: "account",
        why: "onboarding steps, recovery, correction and deletion must work for Pending / Ineligible accounts"
    },
    {
        pattern: /^\/api\/account\/(links|preferences)$/,
        category: "active",
        methods: [
            "PUT"
        ],
        why: "profile links and preferences require an active account and a completed profile"
    },
    {
        pattern: /^\/api\/account\/preferences$/,
        category: "account",
        methods: [
            "GET"
        ],
        why: "read your own saved colour scheme (asked on every page load, signed out gets a quiet nothing)"
    },
    {
        pattern: /^\/api\/golf-trips\/invitations\/[^/]+(\/decline)?$/,
        category: "invite",
        why: "view / hold (Pending) / accept (Active) / decline a trip invitation"
    },
    {
        pattern: /^\/api\/(platform\/tournament-invitations|code-tournaments\/invite)\/[^/]+$/,
        category: "invite",
        methods: READS,
        why: "view a tournament invitation"
    },
    {
        pattern: /^\/api\/platform\/tournament-invitations\/[^/]+\/decline$/,
        category: "invite",
        why: "decline a tournament invitation"
    },
    {
        pattern: /^\/api\/code-tournaments\/public(\/[^/]+)?$/,
        category: "public",
        why: "public tournament search / spectator view"
    },
    {
        pattern: /^\/api\/watch\/[^/]+$/,
        category: "public",
        why: "watch code, read-only, no sign-in"
    },
    {
        pattern: /^\/api\/courses\/(search|near)$/,
        category: "public",
        why: "course search (read-only)"
    },
    {
        pattern: /^\/api\/courses\/library\/[^/]+\/gps$/,
        category: "public",
        why: "course GPS data (read-only)"
    },
    {
        pattern: /^\/api\/courses\/[^/]+$/,
        category: "public",
        methods: READS,
        why: "course details (read-only)"
    },
    {
        pattern: /^\/api\/rounds\/course\/[^/]+$/,
        category: "public",
        methods: READS,
        why: "course scorecard (read-only)"
    },
    {
        pattern: /^\/api\/places\/(autocomplete|details)$/,
        category: "public",
        why: "place lookup (no account data)"
    },
    {
        pattern: /^\/api\/(broadcast|live|live-feed|players|player-archive-stats|confirmed-roster|countdown|home-team-rosters|instagram-reels|season-catalog|season-feed|upcoming-round-schedule)(\/|$)/,
        category: "public",
        why: "V1 public read-only data (no account)"
    },
    {
        pattern: /^\/api\/wagers\/(hole-in-one|low-individual|player-birdies|player-doubles|team-winner|total-birdies|published-types|mm-coins\/settled-markets|player-tournament-birdies\/[^/]+)$/,
        category: "public",
        methods: READS,
        why: "V1 public odds / market reads"
    },
    {
        pattern: /^\/api\/(account\/search|code-tournaments|content|courses\/[^/]+\/gps|fantasy|golf-trips|invites|leagues|platform|portal|profile|rounds|tap-in|wagers)(\/|$)/,
        category: "active",
        why: "golf / social / organizer / admin features"
    },
    // The iPhone / Android app's data for Play, Golf Trips and Profile (project_specs.md "The Maroon as a real iPhone app"):
    // the same Active-only rule as those pages.
    {
        pattern: /^\/api\/app\/(play|golf-trips|profile|tourneys|tournament|code-tournaments|live-activity)(\/|$)/,
        category: "active",
        why: "the app's Play, Golf Trips, Profile and Tourneys screens (and its code tournaments), and the trip round Live Activity"
    },
    {
        pattern: /^\/api\/app\/version$/,
        category: "public",
        why: "the oldest app build the server still supports, checked before sign-in"
    },
    {
        pattern: /^\/api\/app\/(push-devices|push-test)$/,
        category: "active",
        why: "the app turns phone notifications on / off and sends itself a test (Expo app Step 6)"
    },
    {
        pattern: /^\/api\/app\/announcements(\/seen)?$/,
        category: "active",
        why: "scheduled full-screen announcements shown in the app (Feature: Announcements)"
    },
    {
        pattern: /^\/api\/admin\/announcements$/,
        category: "active",
        why: "platform admins create announcements (the route checks platform_role)"
    }
];
const PAGE_RULES = [
    {
        pattern: /^\/account\/status$/,
        category: "account",
        why: "where blocked accounts are sent (must never loop)"
    },
    {
        pattern: /^\/(login|login\/email|signup|new-user|forgot-password|reset-password)$/,
        category: "public",
        why: "sign-in / sign-up / recovery"
    },
    {
        pattern: /^\/auth\//,
        category: "public",
        why: "email-link and provider callbacks"
    },
    {
        pattern: /^\/start(\/[a-z-]+)?$/,
        category: "public",
        why: "Phase 6 sign-up / log-in / password-reset screens (MAROON_V2_ONBOARDING)"
    },
    {
        pattern: /^\/onboarding(\/[a-z-]+)?$/,
        category: "account",
        why: "Phase 6 onboarding steps: Pending accounts must reach them (each page checks the step itself)"
    },
    {
        pattern: /^\/(settings|settings\/delete-account|account\/choose)$/,
        category: "account",
        why: "settings, deletion and correction stay reachable"
    },
    {
        pattern: /^\/settings\/content-team$/,
        category: "active",
        why: "Play page content team (Admins only)"
    },
    {
        pattern: /^\/(golf-trips\/invite|tournaments\/invite|tournaments\/code\/invite)\/[^/]+$/,
        category: "invite",
        why: "invitation landing pages"
    },
    {
        pattern: /^\/join-team\/[^/]+$/,
        category: "active",
        why: "Content team invite link"
    },
    {
        pattern: /^\/tournaments\/live\/[^/]+$/,
        category: "public",
        why: "public tournament view"
    },
    {
        pattern: /^\/watch\/[^/]+$/,
        category: "public",
        why: "watch code, no sign-in"
    },
    {
        pattern: /^\/tap-in(?:\/[^/]+)?$/,
        category: "public",
        why: "The Maroon Live directory and code-based spectator pages, no sign-in"
    },
    {
        pattern: /^\/t\//,
        category: "public",
        why: "public tournament websites"
    },
    {
        pattern: /^\/(website(\/(features|tutorials|games|help))?|contact|merchandise|sponsorship|the-maroon(\/.*)?|schedule(\/.*)?|videos(\/.*)?)$/,
        category: "public",
        why: "marketing / public info"
    },
    {
        pattern: /^\/(portal|wagers|fantasy|my-team|vault|history|leaderboard|players|teams|watch-live|broadcast)(\/.*)?$/,
        category: "public",
        why: "retired V1 pages: they only redirect to pages that are themselves gated"
    },
    {
        pattern: /^\/$/,
        category: "active",
        why: "Play (home)"
    },
    {
        pattern: /^\/(play|golf-trips|tournaments|rounds|profile|pickems|leagues|tap-in|dashboard|admin)(\/.*)?$/,
        category: "active",
        why: "golf / social / organizer / admin"
    }
];
function classifyPath(pathname, method = "GET") {
    const rules = pathname.startsWith("/api/") ? API_RULES : PAGE_RULES;
    const m = method.toUpperCase();
    const rule = rules.find((r)=>r.pattern.test(pathname) && (!r.methods || r.methods.includes(m))) ?? null;
    return {
        category: rule?.category ?? "active",
        rule
    };
}
const STATUS_PAGE = "/account/status";
const allowedIn = {
    invite: [
        "pending",
        "active",
        "active_needs_birthday"
    ],
    active: [
        "active"
    ]
};
function accessDecision(category, state, isApi) {
    if (category === "public" || category === "account" || category === "internal" || state === "signed-out") return {
        type: "allow"
    };
    if (allowedIn[category].includes(state)) return {
        type: "allow"
    };
    if (!isApi) return {
        type: "redirect",
        location: STATUS_PAGE
    };
    const deny = (status, code, error, next)=>({
            type: "deny",
            status,
            body: {
                ok: false,
                code,
                error,
                next
            }
        });
    switch(state){
        case "pending":
            return deny(403, "finish_onboarding", "Finish setting up your account first.", "onboarding");
        case "active_needs_birthday":
            return deny(403, "finish_onboarding", "Add your birthday to continue.", "birthday");
        case "ineligible":
            return deny(403, "not_eligible", "This account can't use The Maroon.", "ineligible");
        case "review":
            return deny(403, "restricted", "This account is being reviewed. Contact support.", "restricted");
        case "closed":
            return deny(401, "account_closed", "This account is closed.", null);
        default:
            return deny(503, "unavailable", "We couldn't check your account. Try again.", null);
    }
}
const ENFORCEMENT_FLAG = "MAROON_ACCOUNT_ENFORCEMENT";
const enforcementEnabled = (env = process.env)=>env[ENFORCEMENT_FLAG] === "on";
}),
"[project]/lib/app/appCors.ts [middleware-edge] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "appCorsHeaders",
    ()=>appCorsHeaders,
    "isAppOrigin",
    ()=>isAppOrigin
]);
/**
 * Which origins may call /api from the iPhone / Android app (project_specs.md "The Maroon as a real iPhone app"):
 * Capacitor's own app origins, plus the app build's dev server on this Mac (development only). The app signs requests
 * with `Authorization: Bearer`, never cookies, so credentials are never allowed cross-origin. Every other site is still
 * refused by the browser.
 */ const APP_ORIGINS = [
    "capacitor://localhost",
    "https://localhost"
];
const DEV_APP_ORIGINS = [
    "http://localhost:3002"
];
function isAppOrigin(origin, development = ("TURBOPACK compile-time value", "development") === "development") {
    return !!origin && (APP_ORIGINS.includes(origin) || development && DEV_APP_ORIGINS.includes(origin));
}
function appCorsHeaders(origin) {
    return {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Authorization, Content-Type",
        "Access-Control-Max-Age": "600",
        Vary: "Origin"
    };
}
}),
"[project]/lib/website/settings.ts [middleware-edge] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/** Shared registry: both Admin editing surfaces and public reads use these keys. */ __turbopack_context__.s([
    "DISPLAY_YEARS",
    ()=>DISPLAY_YEARS,
    "WEBSITE_SECTIONS",
    ()=>WEBSITE_SECTIONS,
    "catalogScopeForPath",
    ()=>catalogScopeForPath,
    "emptyWebsiteSettings",
    ()=>emptyWebsiteSettings,
    "isCatalogScope",
    ()=>isCatalogScope,
    "isDisplayYear",
    ()=>isDisplayYear,
    "isWebsiteSection",
    ()=>isWebsiteSection,
    "parseYearChange",
    ()=>parseYearChange,
    "resolveDisplayYear",
    ()=>resolveDisplayYear,
    "sectionForPath",
    ()=>sectionForPath
]);
const WEBSITE_SECTIONS = [
    {
        key: "home",
        label: "Home · tournament and hero",
        path: "/website"
    },
    {
        key: "home_results",
        label: "Home · results strip",
        path: "/website"
    },
    {
        key: "home_schedule",
        label: "Home · schedule",
        path: "/website"
    },
    {
        key: "home_teams",
        label: "Home · teams",
        path: "/website"
    },
    {
        key: "leaderboard",
        label: "Leaderboard",
        path: "/leaderboard"
    },
    {
        key: "teams",
        label: "Teams and player profiles",
        path: "/teams"
    },
    {
        key: "schedule",
        label: "Schedule",
        path: "/schedule"
    },
    {
        key: "portal",
        label: "Player portal · tournament and matches",
        path: "/portal"
    }
];
function isCatalogScope(value) {
    return value === "operations" || isWebsiteSection(value);
}
function catalogScopeForPath(path) {
    return /^\/(?:wagers|api\/live)(?:\/|$)/.test(path) ? "operations" : sectionForPath(path);
}
const DISPLAY_YEARS = Array.from({
    length: 10
}, (_, index)=>2024 + index);
function isWebsiteSection(value) {
    return WEBSITE_SECTIONS.some((section)=>section.key === value);
}
function emptyWebsiteSettings() {
    return Object.fromEntries(WEBSITE_SECTIONS.map((section)=>[
            section.key,
            null
        ]));
}
function isDisplayYear(value) {
    return typeof value === "number" && DISPLAY_YEARS.includes(value);
}
function sectionForPath(path) {
    if (/^\/portal(?:\/|$)/.test(path)) return "portal";
    if (/^\/teams(?:\/|$)/.test(path)) return "teams";
    if (/^\/schedule(?:\/|$)/.test(path)) return "schedule";
    if (/^\/(?:leaderboard|api\/live)(?:\/|$)/.test(path)) return "leaderboard";
    return "home";
}
function parseYearChange(value) {
    if (!value || typeof value !== "object") return null;
    const { section, year } = value;
    return isWebsiteSection(section) && (year === null || isDisplayYear(year)) ? {
        section,
        year
    } : null;
}
function resolveDisplayYear(selected, calendar, legacyYear) {
    return selected ?? (calendar.scheduled ? calendar.activeYear : legacyYear);
}
}),
"[project]/middleware.ts [middleware-edge] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "config",
    ()=>config,
    "middleware",
    ()=>middleware
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$esm$2f$api$2f$server$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/next/dist/esm/api/server.js [middleware-edge] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$esm$2f$server$2f$web$2f$spec$2d$extension$2f$response$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/esm/server/web/spec-extension/response.js [middleware-edge] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$ssr$2f$dist$2f$module$2f$createServerClient$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@supabase/ssr/dist/module/createServerClient.js [middleware-edge] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$website$2f$settings$2e$ts__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/website/settings.ts [middleware-edge] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$accessGate$2e$ts__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/account/accessGate.ts [middleware-edge] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$app$2f$appCors$2e$ts__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/app/appCors.ts [middleware-edge] (ecmascript)");
;
;
;
;
;
async function middleware(request) {
    // The iPhone / Android app calling /api (lib/app/appCors.ts): answer the browser's permission check, and label every
    // response so the app may read it. Website requests have no app origin and are untouched.
    const origin = request.headers.get("origin");
    const fromApp = request.nextUrl.pathname.startsWith("/api/") && (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$app$2f$appCors$2e$ts__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["isAppOrigin"])(origin);
    if (fromApp && request.method === "OPTIONS") return new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$esm$2f$server$2f$web$2f$spec$2d$extension$2f$response$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["NextResponse"](null, {
        status: 204,
        headers: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$app$2f$appCors$2e$ts__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["appCorsHeaders"])(origin)
    });
    const result = await handle(request);
    if (fromApp) for (const [key, value] of Object.entries((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$app$2f$appCors$2e$ts__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["appCorsHeaders"])(origin)))result.headers.set(key, value);
    return result;
}
// Refreshes the Supabase auth cookie on every non-static request. Without
// this, a session's access token silently expires (~1hr) and Server
// Components (which can't write cookies themselves) would see the user as
// logged out even though their refresh token is still valid.
async function handle(request) {
    const requestedSection = request.nextUrl.searchParams.get("section");
    // Replace incoming headers rather than trusting a caller-supplied section.
    request.headers.set("x-mm-website-section", request.nextUrl.pathname.startsWith("/api/") && (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$website$2f$settings$2e$ts__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["isCatalogScope"])(requestedSection) ? requestedSection : (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$website$2f$settings$2e$ts__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["catalogScopeForPath"])(request.nextUrl.pathname));
    // Without these, an unconfigured deployment would 500 on every single
    // page (not just account pages) since this middleware runs on almost
    // every request. Skip Supabase entirely rather than crash the whole site.
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$esm$2f$server$2f$web$2f$spec$2d$extension$2f$response$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["NextResponse"].next({
            request
        });
    }
    let response = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$esm$2f$server$2f$web$2f$spec$2d$extension$2f$response$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["NextResponse"].next({
        request
    });
    const supabase = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$ssr$2f$dist$2f$module$2f$createServerClient$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["createServerClient"])(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, {
        cookies: {
            getAll () {
                return request.cookies.getAll();
            },
            setAll (cookiesToSet) {
                cookiesToSet.forEach(({ name, value })=>request.cookies.set(name, value));
                response = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$esm$2f$server$2f$web$2f$spec$2d$extension$2f$response$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["NextResponse"].next({
                    request
                });
                cookiesToSet.forEach(({ name, value, options })=>response.cookies.set(name, value, options));
            }
        }
    });
    const { data: { user } } = await supabase.auth.getUser();
    // Pending accounts Phase 5: Active-only access. Inert unless MAROON_ACCOUNT_ENFORCEMENT=on (lib/account/accessGate.ts).
    const blocked = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$accessGate$2e$ts__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["enforceAccountAccess"])(request, user);
    if (blocked) {
        response.cookies.getAll().forEach((cookie)=>blocked.cookies.set(cookie));
        return blocked;
    }
    return response;
}
const config = {
    matcher: [
        "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|mp4)$).*)"
    ]
};
}),
]);

//# sourceMappingURL=%5Broot-of-the-server%5D__1p5_m07._.js.map