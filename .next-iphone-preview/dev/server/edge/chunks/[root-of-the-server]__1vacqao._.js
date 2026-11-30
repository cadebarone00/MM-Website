(globalThis["TURBOPACK"] || (globalThis["TURBOPACK"] = [])).push(["chunks/[root-of-the-server]__1vacqao._.js",
"[externals]/node:async_hooks [external] (node:async_hooks, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("node:async_hooks", () => require("node:async_hooks"));

module.exports = mod;
}),
"[externals]/node:buffer [external] (node:buffer, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("node:buffer", () => require("node:buffer"));

module.exports = mod;
}),
"[project]/lib/dev/iphonePreview.ts [middleware-edge] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/** Never enabled by a URL, cookie, public flag, or a production build. */ __turbopack_context__.s([
    "IPHONE_PREVIEW_HEADER",
    ()=>IPHONE_PREVIEW_HEADER,
    "IPHONE_PREVIEW_PATH",
    ()=>IPHONE_PREVIEW_PATH,
    "iphonePreviewEnabled",
    ()=>iphonePreviewEnabled,
    "isIphonePreviewPath",
    ()=>isIphonePreviewPath
]);
function iphonePreviewEnabled(env = process.env) {
    return env.NODE_ENV === "development" && env.DEV_IPHONE_PREVIEW === "true" && !env.VERCEL && !env.NETLIFY && !env.AWS_APP_ID && !env.CI;
}
const IPHONE_PREVIEW_PATH = "/dev-iphone";
const IPHONE_PREVIEW_HEADER = "x-maroon-iphone-preview";
function isIphonePreviewPath(path) {
    return path === IPHONE_PREVIEW_PATH || path.startsWith(IPHONE_PREVIEW_PATH + "/");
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$iphonePreview$2e$ts__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/iphonePreview.ts [middleware-edge] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$ssr$2f$dist$2f$module$2f$createServerClient$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@supabase/ssr/dist/module/createServerClient.js [middleware-edge] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$website$2f$settings$2e$ts__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/website/settings.ts [middleware-edge] (ecmascript)");
;
;
;
;
async function middleware(request) {
    // Always erase client input; only this exact isolated namespace can receive the marker.
    request.headers.delete(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$iphonePreview$2e$ts__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["IPHONE_PREVIEW_HEADER"]);
    if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$iphonePreview$2e$ts__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["isIphonePreviewPath"])(request.nextUrl.pathname)) {
        if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$iphonePreview$2e$ts__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["iphonePreviewEnabled"])() || request.nextUrl.pathname !== "/dev-iphone") return new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$esm$2f$server$2f$web$2f$spec$2d$extension$2f$response$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["NextResponse"](null, {
            status: 404
        });
        request.headers.set(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$iphonePreview$2e$ts__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["IPHONE_PREVIEW_HEADER"], "1");
        const preview = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$esm$2f$server$2f$web$2f$spec$2d$extension$2f$response$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["NextResponse"].next({
            request
        });
        preview.headers.set("Cache-Control", "no-store");
        preview.headers.set("X-Robots-Tag", "noindex, nofollow");
        // No HTTP fetch/XHR, API writes, external media, embedding, or form destinations.
        // WebSocket is reserved for local Next development HMR.
        preview.headers.set("Content-Security-Policy", "connect-src ws://localhost:* ws://127.0.0.1:*; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; form-action 'none'; base-uri 'self'");
        return preview;
    }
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
    await supabase.auth.getUser();
    return response;
}
const config = {
    matcher: [
        "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|mp4)$).*)"
    ]
};
}),
]);

//# sourceMappingURL=%5Broot-of-the-server%5D__1vacqao._.js.map