module.exports = [
"[project]/app/layout.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>RootLayout,
    "dynamic",
    ()=>dynamic,
    "metadata",
    ()=>metadata,
    "viewport",
    ()=>viewport
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-jsx-dev-runtime.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$headers$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/headers.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$iphonePreview$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/iphonePreview.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$SeasonCatalogProvider$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/SeasonCatalogProvider.tsx [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$ModalScrollLock$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/ModalScrollLock.tsx [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$seasonCatalog$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/seasonCatalog.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$brand$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/lib/fonts/brand.ts [app-rsc] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$spectral_cad0c733$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$export__default__as__spectral$3e$__ = __turbopack_context__.i("[project]/lib/fonts/spectral_cad0c733.js [app-rsc] (ecmascript) <export default as spectral>");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$barlow_c49a644f$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$export__default__as__barlow$3e$__ = __turbopack_context__.i("[project]/lib/fonts/barlow_c49a644f.js [app-rsc] (ecmascript) <export default as barlow>");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$barlowcondensed_f12b07af$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$export__default__as__barlowCondensed$3e$__ = __turbopack_context__.i("[project]/lib/fonts/barlowcondensed_f12b07af.js [app-rsc] (ecmascript) <export default as barlowCondensed>");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$SiteChrome$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/nav/SiteChrome.tsx [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$activeSeasonOverlay$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/activeSeasonOverlay.ts [app-rsc] (ecmascript)");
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
const dynamic = "force-dynamic";
const metadata = {
    title: "The Maroon — Live",
    description: "The Maroon Tournament — a fictional invitational match-play golf championship. Live leaderboard, pairings, and team rosters."
};
const viewport = {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
    maximumScale: 1,
    userScalable: false
};
async function RootLayout({ children }) {
    // The middleware marker is erased/recomputed for every request, never trusted from callers.
    if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$iphonePreview$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["iphonePreviewEnabled"])() && (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$headers$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["headers"])()).get(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$iphonePreview$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["IPHONE_PREVIEW_HEADER"]) === "1") {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("html", {
            lang: "en",
            className: `${__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$spectral_cad0c733$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$export__default__as__spectral$3e$__["spectral"].variable} ${__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$barlow_c49a644f$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$export__default__as__barlow$3e$__["barlow"].variable} ${__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$barlowcondensed_f12b07af$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$export__default__as__barlowCondensed$3e$__["barlowCondensed"].variable}`,
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("body", {
                className: "min-h-dvh bg-cream-50 font-sans text-ink-900 antialiased",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$ModalScrollLock$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["ModalScrollLock"], {}, void 0, false, {
                        fileName: "[project]/app/layout.tsx",
                        lineNumber: 39,
                        columnNumber: 82
                    }, this),
                    children
                ]
            }, void 0, true, {
                fileName: "[project]/app/layout.tsx",
                lineNumber: 39,
                columnNumber: 7
            }, this)
        }, void 0, false, {
            fileName: "[project]/app/layout.tsx",
            lineNumber: 38,
            columnNumber: 12
        }, this);
    }
    const [nextTournamentOverride, catalog] = await Promise.all([
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$activeSeasonOverlay$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getNextTournamentOverride"])(),
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$seasonCatalog$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getSeasonCatalog"])()
    ]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("html", {
        lang: "en",
        className: `${__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$spectral_cad0c733$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$export__default__as__spectral$3e$__["spectral"].variable} ${__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$barlow_c49a644f$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$export__default__as__barlow$3e$__["barlow"].variable} ${__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$barlowcondensed_f12b07af$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$export__default__as__barlowCondensed$3e$__["barlowCondensed"].variable}`,
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("body", {
            className: "min-h-screen bg-cream-50 font-sans text-ink-900 antialiased",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$ModalScrollLock$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["ModalScrollLock"], {}, void 0, false, {
                    fileName: "[project]/app/layout.tsx",
                    lineNumber: 49,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$SeasonCatalogProvider$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["SeasonCatalogProvider"], {
                    initial: catalog,
                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$SiteChrome$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["SiteChrome"], {
                        nextTournamentOverride: nextTournamentOverride,
                        children: children
                    }, void 0, false, {
                        fileName: "[project]/app/layout.tsx",
                        lineNumber: 50,
                        columnNumber: 50
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/app/layout.tsx",
                    lineNumber: 50,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/app/layout.tsx",
            lineNumber: 48,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/app/layout.tsx",
        lineNumber: 44,
        columnNumber: 5
    }, this);
}
}),
"[project]/app/layout.tsx [app-rsc] (ecmascript, Next.js Server Component)", (function(__turbopack_context__){

__turbopack_context__.n(__turbopack_context__.i("[project]/app/layout.tsx [app-rsc] (ecmascript)"));
}),
"[project]/components/ModalScrollLock.tsx [app-rsc] (client reference proxy)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ModalScrollLock",
    ()=>ModalScrollLock
]);
// This file is generated by next-core EcmascriptClientReferenceModule.
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-server-dom-turbopack-server.js [app-rsc] (ecmascript)");
;
const ModalScrollLock = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["registerClientReference"])(function() {
    throw new Error("Attempted to call ModalScrollLock() from the server but ModalScrollLock is on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.");
}, "[project]/components/ModalScrollLock.tsx", "ModalScrollLock");
}),
"[project]/components/ModalScrollLock.tsx [app-rsc] (client reference proxy) <module evaluation>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ModalScrollLock",
    ()=>ModalScrollLock
]);
// This file is generated by next-core EcmascriptClientReferenceModule.
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-server-dom-turbopack-server.js [app-rsc] (ecmascript)");
;
const ModalScrollLock = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["registerClientReference"])(function() {
    throw new Error("Attempted to call ModalScrollLock() from the server but ModalScrollLock is on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.");
}, "[project]/components/ModalScrollLock.tsx <module evaluation>", "ModalScrollLock");
}),
"[project]/components/ModalScrollLock.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$ModalScrollLock$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__$3c$module__evaluation$3e$__ = __turbopack_context__.i("[project]/components/ModalScrollLock.tsx [app-rsc] (client reference proxy) <module evaluation>");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$ModalScrollLock$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__ = __turbopack_context__.i("[project]/components/ModalScrollLock.tsx [app-rsc] (client reference proxy)");
;
__turbopack_context__.n(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$ModalScrollLock$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__);
}),
"[project]/components/SeasonCatalogProvider.tsx [app-rsc] (client reference proxy)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SeasonCatalogProvider",
    ()=>SeasonCatalogProvider,
    "useSeasonCatalog",
    ()=>useSeasonCatalog
]);
// This file is generated by next-core EcmascriptClientReferenceModule.
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-server-dom-turbopack-server.js [app-rsc] (ecmascript)");
;
const SeasonCatalogProvider = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["registerClientReference"])(function() {
    throw new Error("Attempted to call SeasonCatalogProvider() from the server but SeasonCatalogProvider is on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.");
}, "[project]/components/SeasonCatalogProvider.tsx", "SeasonCatalogProvider");
const useSeasonCatalog = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["registerClientReference"])(function() {
    throw new Error("Attempted to call useSeasonCatalog() from the server but useSeasonCatalog is on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.");
}, "[project]/components/SeasonCatalogProvider.tsx", "useSeasonCatalog");
}),
"[project]/components/SeasonCatalogProvider.tsx [app-rsc] (client reference proxy) <module evaluation>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SeasonCatalogProvider",
    ()=>SeasonCatalogProvider,
    "useSeasonCatalog",
    ()=>useSeasonCatalog
]);
// This file is generated by next-core EcmascriptClientReferenceModule.
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-server-dom-turbopack-server.js [app-rsc] (ecmascript)");
;
const SeasonCatalogProvider = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["registerClientReference"])(function() {
    throw new Error("Attempted to call SeasonCatalogProvider() from the server but SeasonCatalogProvider is on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.");
}, "[project]/components/SeasonCatalogProvider.tsx <module evaluation>", "SeasonCatalogProvider");
const useSeasonCatalog = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["registerClientReference"])(function() {
    throw new Error("Attempted to call useSeasonCatalog() from the server but useSeasonCatalog is on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.");
}, "[project]/components/SeasonCatalogProvider.tsx <module evaluation>", "useSeasonCatalog");
}),
"[project]/components/SeasonCatalogProvider.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$SeasonCatalogProvider$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__$3c$module__evaluation$3e$__ = __turbopack_context__.i("[project]/components/SeasonCatalogProvider.tsx [app-rsc] (client reference proxy) <module evaluation>");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$SeasonCatalogProvider$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__ = __turbopack_context__.i("[project]/components/SeasonCatalogProvider.tsx [app-rsc] (client reference proxy)");
;
__turbopack_context__.n(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$SeasonCatalogProvider$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__);
}),
"[project]/components/nav/SiteChrome.tsx [app-rsc] (client reference proxy)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SiteChrome",
    ()=>SiteChrome
]);
// This file is generated by next-core EcmascriptClientReferenceModule.
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-server-dom-turbopack-server.js [app-rsc] (ecmascript)");
;
const SiteChrome = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["registerClientReference"])(function() {
    throw new Error("Attempted to call SiteChrome() from the server but SiteChrome is on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.");
}, "[project]/components/nav/SiteChrome.tsx", "SiteChrome");
}),
"[project]/components/nav/SiteChrome.tsx [app-rsc] (client reference proxy) <module evaluation>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SiteChrome",
    ()=>SiteChrome
]);
// This file is generated by next-core EcmascriptClientReferenceModule.
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-server-dom-turbopack-server.js [app-rsc] (ecmascript)");
;
const SiteChrome = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["registerClientReference"])(function() {
    throw new Error("Attempted to call SiteChrome() from the server but SiteChrome is on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.");
}, "[project]/components/nav/SiteChrome.tsx <module evaluation>", "SiteChrome");
}),
"[project]/components/nav/SiteChrome.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$SiteChrome$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__$3c$module__evaluation$3e$__ = __turbopack_context__.i("[project]/components/nav/SiteChrome.tsx [app-rsc] (client reference proxy) <module evaluation>");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$SiteChrome$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__ = __turbopack_context__.i("[project]/components/nav/SiteChrome.tsx [app-rsc] (client reference proxy)");
;
__turbopack_context__.n(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$SiteChrome$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__);
}),
"[project]/lib/broadcast/liveSnapshot.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "buildLiveTournamentSnapshot",
    ()=>buildLiveTournamentSnapshot
]);
// lib/broadcast/liveSnapshot.ts
//
// Server-only. Builds the same LiveTournamentSnapshot shape
// lib/live/scoring.ts and lib/live/orchestration.ts already operate on
// (see lib/live/types.ts), from the real live_* Supabase tables for one
// season — this is the piece that was still missing: everything built so
// far reads/writes one round or one match box at a time, nothing yet
// assembles the whole tournament's live state in one shot. Broadcast scenes
// need the whole thing (a leaderboard is every player, every round).
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/supabase/server.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$types$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/live/types.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/editionScope.ts [app-rsc] (ecmascript)");
;
;
;
async function buildLiveTournamentSnapshot(edition, options = {}) {
    const { seasonYear } = edition;
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    async function pages(label, query) {
        const rows = [];
        for(let from = 0;; from += 1000){
            const result = await query(from, from + 999);
            if (result.error) throw new Error(label + ": " + result.error.message);
            rows.push(...result.data ?? []);
            if ((result.data?.length ?? 0) < 1000) return rows;
        }
    }
    const [rosterRows, courseRows, roundRows, boxRows, scoreRows] = await Promise.all([
        pages("Roster", (from, to)=>service.from("live_roster").select("player_slug, team").match((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["editionFilter"])(edition)).order("player_slug").range(from, to)),
        pages("Courses", (from, to)=>service.from("live_courses").select("id, name, holes, rating, slope").order("id").range(from, to)),
        pages("Rounds", (from, to)=>service.from("live_round_state").select("round, course_id, course_setup").match((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["editionFilter"])(edition)).order("round").range(from, to)),
        pages("Matches", (from, to)=>service.from("live_match_boxes").select("id, round, box_number, format, tee_time, maroon_players, white_players, state, started").match((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["editionFilter"])(edition)).order("id").range(from, to)),
        pages("Scores", (from, to)=>{
            let query = service.from("live_hole_scores").select("player_slug, round, hole, score, putts, fir, gir, host_edited").match((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["editionFilter"])(edition));
            if (options.confirmedOnly) query = query.not("confirmed_by", "is", null);
            return query.order("player_slug").order("round").order("hole").range(from, to);
        })
    ]);
    const players = {};
    for (const row of rosterRows ?? []){
        players[row.player_slug] = {
            team: row.team
        };
    }
    const courses = {};
    for (const row of courseRows ?? []){
        courses[row.id] = {
            id: row.id,
            name: row.name,
            holes: row.holes,
            rating: row.rating,
            slope: row.slope
        };
    }
    const roundCourses = {};
    for (const row of roundRows ?? []){
        if (!row.course_id) continue;
        const baseCourse = courses[row.course_id];
        if (row.course_setup?.holes?.length === 18 && baseCourse) {
            const setupId = `round-${row.round}`;
            courses[setupId] = {
                ...baseCourse,
                id: setupId,
                holes: row.course_setup.holes,
                rating: row.course_setup.rating ?? null,
                slope: row.course_setup.slope ?? null
            };
            roundCourses[row.round] = setupId;
        } else {
            roundCourses[row.round] = row.course_id;
        }
    }
    const matchBoxes = (boxRows ?? []).map((row)=>({
            id: row.id,
            seasonYear,
            session: row.round,
            matchNumber: row.box_number,
            format: row.format,
            teeTime: new Date(row.tee_time),
            maroonPlayers: row.maroon_players,
            whitePlayers: row.white_players,
            state: row.state,
            started: row.started
        }));
    const scores = new Map();
    for (const row of scoreRows ?? []){
        scores.set((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$types$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["scoreKey"])(row.player_slug, row.round, row.hole), {
            player: row.player_slug,
            seasonYear,
            round: row.round,
            hole: row.hole,
            score: row.score,
            putts: row.putts,
            fir: row.fir,
            gir: row.gir,
            hostEdited: row.host_edited
        });
    }
    return {
        players,
        courses,
        roundCourses,
        scores,
        matchBoxes
    };
}
}),
"[project]/lib/data/2024-pinehurst.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "pinehurst2024",
    ()=>pinehurst2024
]);
const pinehurst2024 = {
    slug: "2024-pinehurst",
    editionLabel: "The Maroon Tournament 2024",
    year: 2024,
    venue: "Pinehurst",
    location: "Pinehurst, NC",
    dateLabel: "January 9–12, 2024",
    startDate: "2024-01-09",
    endDate: "2024-01-12",
    dayDates: {
        1: "2024-01-09",
        2: "2024-01-10",
        3: "2024-01-11",
        4: "2024-01-12"
    },
    roster: {
        maroon: [
            "cam-latto",
            "drew-weisser",
            "jackson-collins",
            "luke-sherrell"
        ],
        white: [
            "cade-barone",
            "collin-ross",
            "dalton-spriggs",
            "peyton-vos"
        ]
    },
    maroonPts: 13.5,
    whitePts: 19.5,
    pointsAvailable: 33,
    pointsToWin: 17.75,
    matches: [
        // Day 1 — Mid Pines GC, Morning, Fourball
        {
            id: "p24-g1",
            day: 1,
            session: "Morning",
            format: "Fourball",
            maroonPlayers: [
                "luke-sherrell",
                "jackson-collins"
            ],
            whitePlayers: [
                "dalton-spriggs",
                "collin-ross"
            ],
            maroonPts: 2,
            whitePts: 0,
            margin: 3,
            holesRemaining: 1,
            teeTimeCst: "8:05 AM"
        },
        {
            id: "p24-g2",
            day: 1,
            session: "Morning",
            format: "Fourball",
            maroonPlayers: [
                "cam-latto",
                "drew-weisser"
            ],
            whitePlayers: [
                "cade-barone",
                "peyton-vos"
            ],
            maroonPts: 0.25,
            whitePts: 1.75,
            margin: 3,
            holesRemaining: 2,
            teeTimeCst: "8:15 AM"
        },
        // Day 1 Afternoon: a "Scramble" at Talamore Golf Resort was scheduled in
        // the source sheet but never played — every score cell is blank
        // (confirmed with Cade, 2026-09-15) — so no match here.
        // Day 2 — The Mid South Club, Morning, Fourball
        {
            id: "p24-g5",
            day: 2,
            session: "Morning",
            format: "Fourball",
            maroonPlayers: [
                "drew-weisser",
                "luke-sherrell"
            ],
            whitePlayers: [
                "collin-ross",
                "cade-barone"
            ],
            maroonPts: 1,
            whitePts: 1,
            teeTimeCst: "8:30 AM"
        },
        {
            id: "p24-g6",
            day: 2,
            session: "Morning",
            format: "Fourball",
            maroonPlayers: [
                "cam-latto",
                "jackson-collins"
            ],
            whitePlayers: [
                "peyton-vos",
                "dalton-spriggs"
            ],
            maroonPts: 2,
            whitePts: 0,
            margin: 3,
            holesRemaining: 1,
            teeTimeCst: "8:40 AM"
        },
        // Day 2 — The Cradle (9-hole short course), Afternoon, Play 4 Take 3 —
        // a team format (best 3 of 4 scores per hole), not an individual format;
        // excluded from individual scoring.
        {
            id: "p24-g7",
            day: 2,
            session: "Afternoon",
            format: "Play 4, Take 3",
            maroonPlayers: [
                "cam-latto",
                "drew-weisser",
                "jackson-collins",
                "luke-sherrell"
            ],
            whitePlayers: [
                "cade-barone",
                "collin-ross",
                "dalton-spriggs",
                "peyton-vos"
            ],
            maroonPts: 0,
            whitePts: 3,
            margin: 3,
            holesRemaining: 0
        },
        // Day 3 — Pine Needles GC, Morning, Fourball
        {
            id: "p24-g8",
            day: 3,
            session: "Morning",
            format: "Fourball",
            maroonPlayers: [
                "luke-sherrell",
                "cam-latto"
            ],
            whitePlayers: [
                "cade-barone",
                "dalton-spriggs"
            ],
            maroonPts: 1,
            whitePts: 1,
            teeTimeCst: "8:10 AM"
        },
        {
            id: "p24-g9",
            day: 3,
            session: "Morning",
            format: "Fourball",
            maroonPlayers: [
                "jackson-collins",
                "drew-weisser"
            ],
            whitePlayers: [
                "collin-ross",
                "peyton-vos"
            ],
            maroonPts: 0,
            whitePts: 2,
            teeTimeCst: "8:20 AM"
        },
        // Day 3 — Pine Needles GC, Afternoon, Alternate Shot
        {
            id: "p24-g10",
            day: 3,
            session: "Afternoon",
            format: "Alt Shot",
            maroonPlayers: [
                "drew-weisser",
                "cam-latto"
            ],
            whitePlayers: [
                "dalton-spriggs",
                "collin-ross"
            ],
            maroonPts: 2,
            whitePts: 0,
            teeTimeCst: "12:50 PM"
        },
        {
            id: "p24-g11",
            day: 3,
            session: "Afternoon",
            format: "Alt Shot",
            maroonPlayers: [
                "luke-sherrell",
                "jackson-collins"
            ],
            whitePlayers: [
                "cade-barone",
                "peyton-vos"
            ],
            maroonPts: 0,
            whitePts: 2,
            teeTimeCst: "1:00 PM"
        },
        // Day 4 — Tobacco Road GC, Morning, Singles
        {
            id: "p24-g12",
            day: 4,
            session: "Morning",
            format: "Singles",
            maroonPlayers: [
                "cam-latto"
            ],
            whitePlayers: [
                "cade-barone"
            ],
            maroonPts: 0,
            whitePts: 2,
            teeTimeCst: "7:24 AM"
        },
        {
            id: "p24-g13",
            day: 4,
            session: "Morning",
            format: "Singles",
            maroonPlayers: [
                "luke-sherrell"
            ],
            whitePlayers: [
                "dalton-spriggs"
            ],
            maroonPts: 1.5,
            whitePts: 0.5,
            teeTimeCst: "7:24 AM"
        },
        {
            id: "p24-g14",
            day: 4,
            session: "Morning",
            format: "Singles",
            maroonPlayers: [
                "drew-weisser"
            ],
            whitePlayers: [
                "peyton-vos"
            ],
            maroonPts: 0.5,
            whitePts: 1.5,
            teeTimeCst: "7:36 AM"
        },
        {
            id: "p24-g15",
            day: 4,
            session: "Morning",
            format: "Singles",
            maroonPlayers: [
                "jackson-collins"
            ],
            whitePlayers: [
                "collin-ross"
            ],
            maroonPts: 1.75,
            whitePts: 0.25,
            teeTimeCst: "7:36 AM"
        },
        // Day 4 — Tobacco Road GC, Afternoon, Singles
        {
            id: "p24-g16",
            day: 4,
            session: "Afternoon",
            format: "Singles",
            maroonPlayers: [
                "drew-weisser"
            ],
            whitePlayers: [
                "cade-barone"
            ],
            maroonPts: 0,
            whitePts: 2
        },
        {
            id: "p24-g17",
            day: 4,
            session: "Afternoon",
            format: "Singles",
            maroonPlayers: [
                "cam-latto"
            ],
            whitePlayers: [
                "peyton-vos"
            ],
            maroonPts: 0,
            whitePts: 2
        },
        {
            id: "p24-g18",
            day: 4,
            session: "Afternoon",
            format: "Singles",
            maroonPlayers: [
                "jackson-collins"
            ],
            whitePlayers: [
                "dalton-spriggs"
            ],
            maroonPts: 1.5,
            whitePts: 0.5
        }
    ],
    // Day 4 PM's 4th singles match (Luke vs Collin) never happened — Luke
    // couldn't play, no points were awarded, and it was never a real match
    // (confirmed with Cade, 2026-09-15). Collin's individual score is real,
    // just not a match result, so it lives here rather than in `matches` —
    // the Round & Format Archive shows it as a solo entry; every public page
    // (which only reads `matches`) never sees it.
    archiveOnlyMatches: [
        {
            id: "p24-g19",
            day: 4,
            session: "Afternoon",
            format: "Singles",
            maroonPlayers: [],
            whitePlayers: [
                "collin-ross"
            ],
            maroonPts: 0,
            whitePts: 0
        }
    ],
    individualLeaderboard: [
        {
            player: "cade-barone",
            team: "white",
            toPar: 10
        },
        {
            player: "luke-sherrell",
            team: "maroon",
            toPar: 31
        },
        {
            player: "cam-latto",
            team: "maroon",
            toPar: 39
        },
        {
            player: "peyton-vos",
            team: "white",
            toPar: 42
        },
        {
            player: "collin-ross",
            team: "white",
            toPar: 45
        },
        {
            player: "drew-weisser",
            team: "maroon",
            toPar: 51
        },
        {
            player: "dalton-spriggs",
            team: "white",
            toPar: 53
        },
        {
            player: "jackson-collins",
            team: "maroon",
            toPar: 58
        }
    ],
    notes: "Full match pairings and tee times for every round confirmed from the original trip spreadsheet (2026-09-15) — the prior note about missing Day 2–4 pairings was wrong. Two open items: the Talamore Golf Resort \"Scramble\" scheduled for Day 1 afternoon was never played (blank scorecard, no match here), and Day 4's 4th afternoon singles match (Luke vs Collin) never happened — Luke couldn't play, no points were awarded; Collin's individual score is recorded separately (see archiveOnlyMatches), not as a match result. Final team result and individual standings are complete.",
    individualChampion: "cade-barone",
    individualChampionPhoto: "/champions/2024.jpg"
};
}),
"[project]/lib/data/2024-venue.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "venue2024",
    ()=>venue2024
]);
const venue2024 = {
    year: 2024,
    venueName: "Pinehurst",
    courses: [],
    sessions: []
};
}),
"[project]/lib/data/2025-danzante.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "danzante2025",
    ()=>danzante2025
]);
const danzante2025 = {
    slug: "2025-danzante",
    editionLabel: "The Maroon Tournament 2025",
    year: 2025,
    venue: "Danzante Bay",
    location: "Loreto, Mexico",
    dateLabel: "January 7–12, 2025",
    startDate: "2025-01-07",
    endDate: "2025-01-12",
    // Day 3 (Jan 10) had no golf — a fishing day, confirmed against the trip
    // spreadsheet's own "Day 3" sheet ("8 Retards Attempt Fishing").
    dayDates: {
        1: "2025-01-08",
        2: "2025-01-09",
        3: "2025-01-10",
        4: "2025-01-11"
    },
    roster: {
        maroon: [
            "cam-latto",
            "drew-weisser",
            "luke-sherrell",
            "nate-wojciechowski"
        ],
        white: [
            "cade-barone",
            "collin-ross",
            "dalton-spriggs",
            "peyton-vos"
        ]
    },
    maroonPts: 32.5,
    whitePts: 31.5,
    pointsAvailable: 64,
    pointsToWin: 32.5,
    matches: [
        {
            id: "d25-m1",
            day: 1,
            session: "Morning",
            format: "Fourball",
            maroonPlayers: [
                "nate-wojciechowski",
                "luke-sherrell"
            ],
            whitePlayers: [
                "cade-barone",
                "collin-ross"
            ],
            maroonPts: 3.5,
            whitePts: 0.5,
            margin: 1,
            holesRemaining: 0
        },
        {
            id: "d25-m2",
            day: 1,
            session: "Morning",
            format: "Fourball",
            maroonPlayers: [
                "cam-latto",
                "drew-weisser"
            ],
            whitePlayers: [
                "dalton-spriggs",
                "peyton-vos"
            ],
            maroonPts: 3,
            whitePts: 1,
            margin: 2,
            holesRemaining: 1
        },
        {
            id: "d25-m3",
            day: 1,
            session: "Afternoon",
            format: "Alt Shot",
            maroonPlayers: [
                "cam-latto",
                "luke-sherrell"
            ],
            whitePlayers: [
                "cade-barone",
                "dalton-spriggs"
            ],
            maroonPts: 4,
            whitePts: 0,
            margin: 3,
            holesRemaining: 2
        },
        {
            id: "d25-m4",
            day: 1,
            session: "Afternoon",
            format: "Alt Shot",
            maroonPlayers: [
                "drew-weisser",
                "nate-wojciechowski"
            ],
            whitePlayers: [
                "collin-ross",
                "peyton-vos"
            ],
            maroonPts: 3.5,
            whitePts: 0.5,
            margin: 4,
            holesRemaining: 3
        },
        {
            id: "d25-m5",
            day: 2,
            session: "Morning",
            format: "Fourball",
            maroonPlayers: [
                "cam-latto",
                "nate-wojciechowski"
            ],
            whitePlayers: [
                "collin-ross",
                "dalton-spriggs"
            ],
            maroonPts: 2,
            whitePts: 2
        },
        {
            id: "d25-m6",
            day: 2,
            session: "Morning",
            format: "Fourball",
            maroonPlayers: [
                "drew-weisser",
                "luke-sherrell"
            ],
            whitePlayers: [
                "cade-barone",
                "peyton-vos"
            ],
            maroonPts: 0,
            whitePts: 4,
            margin: 3,
            holesRemaining: 2
        },
        {
            id: "d25-m7",
            day: 2,
            session: "Afternoon",
            format: "Alt Shot",
            maroonPlayers: [
                "luke-sherrell",
                "nate-wojciechowski"
            ],
            whitePlayers: [
                "dalton-spriggs",
                "peyton-vos"
            ],
            maroonPts: 4,
            whitePts: 0,
            margin: 4,
            holesRemaining: 3
        },
        {
            id: "d25-m8",
            day: 2,
            session: "Afternoon",
            format: "Alt Shot",
            maroonPlayers: [
                "cam-latto",
                "drew-weisser"
            ],
            whitePlayers: [
                "cade-barone",
                "collin-ross"
            ],
            maroonPts: 0.5,
            whitePts: 3.5,
            margin: 1,
            holesRemaining: 0
        },
        {
            id: "d25-m9",
            day: 4,
            session: "Morning",
            format: "Singles",
            maroonPlayers: [
                "nate-wojciechowski"
            ],
            whitePlayers: [
                "peyton-vos"
            ],
            maroonPts: 0.5,
            whitePts: 3.5,
            margin: 1,
            holesRemaining: 0
        },
        {
            id: "d25-m10",
            day: 4,
            session: "Morning",
            format: "Singles",
            maroonPlayers: [
                "luke-sherrell"
            ],
            whitePlayers: [
                "dalton-spriggs"
            ],
            maroonPts: 4,
            whitePts: 0,
            margin: 9,
            holesRemaining: 7
        },
        {
            id: "d25-m11",
            day: 4,
            session: "Morning",
            format: "Singles",
            maroonPlayers: [
                "cam-latto"
            ],
            whitePlayers: [
                "cade-barone"
            ],
            maroonPts: 0.5,
            whitePts: 3.5,
            margin: 5,
            holesRemaining: 4
        },
        {
            id: "d25-m12",
            day: 4,
            session: "Morning",
            format: "Singles",
            maroonPlayers: [
                "drew-weisser"
            ],
            whitePlayers: [
                "collin-ross"
            ],
            maroonPts: 1,
            whitePts: 3,
            margin: 3,
            holesRemaining: 2
        },
        {
            id: "d25-m13",
            day: 4,
            session: "Afternoon",
            format: "Singles",
            maroonPlayers: [
                "nate-wojciechowski"
            ],
            whitePlayers: [
                "cade-barone"
            ],
            maroonPts: 1,
            whitePts: 3,
            margin: 1,
            holesRemaining: 0
        },
        {
            id: "d25-m14",
            day: 4,
            session: "Afternoon",
            format: "Singles",
            maroonPlayers: [
                "luke-sherrell"
            ],
            whitePlayers: [
                "collin-ross"
            ],
            maroonPts: 1,
            whitePts: 3,
            margin: 1,
            holesRemaining: 0
        },
        {
            id: "d25-m15",
            day: 4,
            session: "Afternoon",
            format: "Singles",
            maroonPlayers: [
                "cam-latto"
            ],
            whitePlayers: [
                "dalton-spriggs"
            ],
            maroonPts: 3,
            whitePts: 1,
            margin: 1,
            holesRemaining: 0
        },
        {
            id: "d25-m16",
            day: 4,
            session: "Afternoon",
            format: "Singles",
            maroonPlayers: [
                "drew-weisser"
            ],
            whitePlayers: [
                "peyton-vos"
            ],
            maroonPts: 1,
            whitePts: 3,
            margin: 1,
            holesRemaining: 0
        }
    ],
    individualLeaderboard: [
        {
            player: "cade-barone",
            team: "white",
            toPar: 13
        },
        {
            player: "luke-sherrell",
            team: "maroon",
            toPar: 29
        },
        {
            player: "cam-latto",
            team: "maroon",
            toPar: 33
        },
        {
            player: "collin-ross",
            team: "white",
            toPar: 40
        },
        {
            player: "drew-weisser",
            team: "maroon",
            toPar: 42
        },
        {
            player: "peyton-vos",
            team: "white",
            toPar: 42
        },
        {
            player: "nate-wojciechowski",
            team: "maroon",
            toPar: 43
        },
        {
            player: "dalton-spriggs",
            team: "white",
            toPar: 60
        }
    ],
    notes: "Day 3 was a free/fishing day at Danzante Bay — no matches were played.",
    individualChampion: "cade-barone",
    individualChampionPhoto: "/champions/2025.jpg"
};
}),
"[project]/lib/data/2025-venue.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "venue2025",
    ()=>venue2025
]);
const venue2025 = {
    year: 2025,
    venueName: "Danzante Bay",
    courses: [],
    sessions: []
};
}),
"[project]/lib/data/2026-palm-springs.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "palmSprings2026",
    ()=>palmSprings2026
]);
const palmSprings2026 = {
    slug: "2026-palm-springs",
    editionLabel: "The Maroon Tournament 2026",
    year: 2026,
    venue: "Mission Hills CC",
    location: "Palm Springs, CA",
    dateLabel: "January 7-10, 2026",
    startDate: "2026-01-07",
    endDate: "2026-01-10",
    dayDates: {
        1: "2026-01-07",
        2: "2026-01-08",
        3: "2026-01-09",
        4: "2026-01-10"
    },
    roster: {
        maroon: [
            "cam-latto",
            "drew-weisser",
            "hugo-moebel",
            "luke-sherrell",
            "nate-wojciechowski",
            "pete-peabody"
        ],
        white: [
            "cade-barone",
            "collin-ross",
            "dalton-spriggs",
            "jackson-collins",
            "kyle-schnabel",
            "quez-currier"
        ]
    },
    maroonPts: 17,
    whitePts: 16,
    pointsAvailable: 33,
    pointsToWin: 17,
    matches: [
        {
            id: "p26-m1",
            day: 1,
            session: "Morning",
            format: "Fourball",
            maroonPlayers: [
                "drew-weisser",
                "luke-sherrell"
            ],
            whitePlayers: [
                "cade-barone",
                "jackson-collins"
            ],
            maroonPts: 1,
            whitePts: 0,
            margin: 1,
            holesRemaining: 0
        },
        {
            id: "p26-m2",
            day: 1,
            session: "Morning",
            format: "Fourball",
            maroonPlayers: [
                "cam-latto",
                "pete-peabody"
            ],
            whitePlayers: [
                "kyle-schnabel",
                "quez-currier"
            ],
            maroonPts: 0,
            whitePts: 1,
            margin: 1,
            holesRemaining: 0
        },
        {
            id: "p26-m3",
            day: 1,
            session: "Morning",
            format: "Fourball",
            maroonPlayers: [
                "hugo-moebel",
                "nate-wojciechowski"
            ],
            whitePlayers: [
                "collin-ross",
                "dalton-spriggs"
            ],
            maroonPts: 1,
            whitePts: 0,
            margin: 4,
            holesRemaining: 3
        },
        {
            id: "p26-m4",
            day: 1,
            session: "Afternoon",
            format: "Alt Shot",
            maroonPlayers: [
                "nate-wojciechowski",
                "pete-peabody"
            ],
            whitePlayers: [
                "collin-ross",
                "quez-currier"
            ],
            maroonPts: 1,
            whitePts: 0,
            margin: 1,
            holesRemaining: 0
        },
        {
            id: "p26-m5",
            day: 1,
            session: "Afternoon",
            format: "Alt Shot",
            maroonPlayers: [
                "cam-latto",
                "hugo-moebel"
            ],
            whitePlayers: [
                "jackson-collins",
                "kyle-schnabel"
            ],
            maroonPts: 1,
            whitePts: 0,
            margin: 2,
            holesRemaining: 0
        },
        {
            id: "p26-m6",
            day: 1,
            session: "Afternoon",
            format: "Alt Shot",
            maroonPlayers: [
                "drew-weisser",
                "luke-sherrell"
            ],
            whitePlayers: [
                "cade-barone",
                "dalton-spriggs"
            ],
            maroonPts: 0.5,
            whitePts: 0.5
        },
        {
            id: "p26-m7",
            day: 2,
            session: "Morning",
            format: "Fourball",
            maroonPlayers: [
                "hugo-moebel",
                "pete-peabody"
            ],
            whitePlayers: [
                "jackson-collins",
                "dalton-spriggs"
            ],
            maroonPts: 0,
            whitePts: 1,
            margin: 3,
            holesRemaining: 2
        },
        {
            id: "p26-m8",
            day: 2,
            session: "Morning",
            format: "Fourball",
            maroonPlayers: [
                "drew-weisser",
                "nate-wojciechowski"
            ],
            whitePlayers: [
                "cade-barone",
                "quez-currier"
            ],
            maroonPts: 0,
            whitePts: 1,
            margin: 1,
            holesRemaining: 0
        },
        {
            id: "p26-m9",
            day: 2,
            session: "Morning",
            format: "Fourball",
            maroonPlayers: [
                "cam-latto",
                "luke-sherrell"
            ],
            whitePlayers: [
                "collin-ross",
                "kyle-schnabel"
            ],
            maroonPts: 1,
            whitePts: 0,
            margin: 2,
            holesRemaining: 1
        },
        {
            id: "p26-m10",
            day: 2,
            session: "Afternoon",
            format: "Singles",
            maroonPlayers: [
                "cam-latto"
            ],
            whitePlayers: [
                "cade-barone"
            ],
            maroonPts: 1,
            whitePts: 0,
            margin: 1,
            holesRemaining: 0
        },
        {
            id: "p26-m11",
            day: 2,
            session: "Afternoon",
            format: "Singles",
            maroonPlayers: [
                "drew-weisser"
            ],
            whitePlayers: [
                "jackson-collins"
            ],
            maroonPts: 1,
            whitePts: 0,
            margin: 4,
            holesRemaining: 3
        },
        {
            id: "p26-m12",
            day: 2,
            session: "Afternoon",
            format: "Singles",
            maroonPlayers: [
                "hugo-moebel"
            ],
            whitePlayers: [
                "kyle-schnabel"
            ],
            maroonPts: 0,
            whitePts: 1,
            margin: 3,
            holesRemaining: 2
        },
        {
            id: "p26-m13",
            day: 2,
            session: "Afternoon",
            format: "Singles",
            maroonPlayers: [
                "luke-sherrell"
            ],
            whitePlayers: [
                "dalton-spriggs"
            ],
            maroonPts: 1,
            whitePts: 0,
            margin: 4,
            holesRemaining: 2
        },
        {
            id: "p26-m14",
            day: 2,
            session: "Afternoon",
            format: "Singles",
            maroonPlayers: [
                "nate-wojciechowski"
            ],
            whitePlayers: [
                "collin-ross"
            ],
            maroonPts: 0,
            whitePts: 1,
            margin: 5,
            holesRemaining: 3
        },
        {
            id: "p26-m15",
            day: 2,
            session: "Afternoon",
            format: "Singles",
            maroonPlayers: [
                "pete-peabody"
            ],
            whitePlayers: [
                "quez-currier"
            ],
            maroonPts: 0,
            whitePts: 1,
            margin: 2,
            holesRemaining: 1
        },
        {
            id: "p26-m16",
            day: 3,
            session: "Morning",
            format: "Fourball",
            maroonPlayers: [
                "cam-latto",
                "drew-weisser"
            ],
            whitePlayers: [
                "quez-currier",
                "collin-ross"
            ],
            maroonPts: 0.5,
            whitePts: 0.5
        },
        {
            id: "p26-m17",
            day: 3,
            session: "Morning",
            format: "Fourball",
            maroonPlayers: [
                "luke-sherrell",
                "pete-peabody"
            ],
            whitePlayers: [
                "cade-barone",
                "kyle-schnabel"
            ],
            maroonPts: 0.5,
            whitePts: 0.5
        },
        {
            id: "p26-m18",
            day: 3,
            session: "Morning",
            format: "Fourball",
            maroonPlayers: [
                "hugo-moebel",
                "nate-wojciechowski"
            ],
            whitePlayers: [
                "dalton-spriggs",
                "jackson-collins"
            ],
            maroonPts: 1,
            whitePts: 0,
            margin: 3,
            holesRemaining: 1
        },
        {
            id: "p26-m19",
            day: 3,
            session: "Afternoon",
            format: "Alt Shot",
            maroonPlayers: [
                "nate-wojciechowski",
                "pete-peabody"
            ],
            whitePlayers: [
                "cade-barone",
                "kyle-schnabel"
            ],
            maroonPts: 0,
            whitePts: 1,
            margin: 4,
            holesRemaining: 3
        },
        {
            id: "p26-m20",
            day: 3,
            session: "Afternoon",
            format: "Alt Shot",
            maroonPlayers: [
                "cam-latto",
                "drew-weisser"
            ],
            whitePlayers: [
                "collin-ross",
                "jackson-collins"
            ],
            maroonPts: 0,
            whitePts: 1,
            margin: 6,
            holesRemaining: 4
        },
        {
            id: "p26-m21",
            day: 3,
            session: "Afternoon",
            format: "Alt Shot",
            maroonPlayers: [
                "luke-sherrell",
                "hugo-moebel"
            ],
            whitePlayers: [
                "dalton-spriggs",
                "quez-currier"
            ],
            maroonPts: 0,
            whitePts: 1,
            margin: 3,
            holesRemaining: 2
        },
        {
            id: "p26-m22",
            day: 4,
            session: "Morning",
            format: "Singles",
            maroonPlayers: [
                "cam-latto"
            ],
            whitePlayers: [
                "kyle-schnabel"
            ],
            maroonPts: 1,
            whitePts: 0,
            margin: 4,
            holesRemaining: 3
        },
        {
            id: "p26-m23",
            day: 4,
            session: "Morning",
            format: "Singles",
            maroonPlayers: [
                "drew-weisser"
            ],
            whitePlayers: [
                "quez-currier"
            ],
            maroonPts: 1,
            whitePts: 0,
            margin: 1,
            holesRemaining: 0
        },
        {
            id: "p26-m24",
            day: 4,
            session: "Morning",
            format: "Singles",
            maroonPlayers: [
                "hugo-moebel"
            ],
            whitePlayers: [
                "dalton-spriggs"
            ],
            maroonPts: 0,
            whitePts: 1,
            margin: 4,
            holesRemaining: 2
        },
        {
            id: "p26-m25",
            day: 4,
            session: "Morning",
            format: "Singles",
            maroonPlayers: [
                "luke-sherrell"
            ],
            whitePlayers: [
                "jackson-collins"
            ],
            maroonPts: 1,
            whitePts: 0,
            margin: 2,
            holesRemaining: 1
        },
        {
            id: "p26-m26",
            day: 4,
            session: "Morning",
            format: "Singles",
            maroonPlayers: [
                "nate-wojciechowski"
            ],
            whitePlayers: [
                "cade-barone"
            ],
            maroonPts: 0.5,
            whitePts: 0.5
        },
        {
            id: "p26-m27",
            day: 4,
            session: "Morning",
            format: "Singles",
            maroonPlayers: [
                "pete-peabody"
            ],
            whitePlayers: [
                "collin-ross"
            ],
            maroonPts: 0,
            whitePts: 1,
            margin: 1,
            holesRemaining: 0
        },
        {
            id: "p26-m28",
            day: 4,
            session: "Afternoon",
            format: "Singles",
            maroonPlayers: [
                "luke-sherrell"
            ],
            whitePlayers: [
                "collin-ross"
            ],
            maroonPts: 0,
            whitePts: 1,
            margin: 2,
            holesRemaining: 1
        },
        {
            id: "p26-m29",
            day: 4,
            session: "Afternoon",
            format: "Singles",
            maroonPlayers: [
                "drew-weisser"
            ],
            whitePlayers: [
                "kyle-schnabel"
            ],
            maroonPts: 1,
            whitePts: 0,
            margin: 3,
            holesRemaining: 1
        },
        {
            id: "p26-m30",
            day: 4,
            session: "Afternoon",
            format: "Singles",
            maroonPlayers: [
                "cam-latto"
            ],
            whitePlayers: [
                "dalton-spriggs"
            ],
            maroonPts: 1,
            whitePts: 0,
            margin: 2,
            holesRemaining: 0
        },
        {
            id: "p26-m31",
            day: 4,
            session: "Afternoon",
            format: "Singles",
            maroonPlayers: [
                "pete-peabody"
            ],
            whitePlayers: [
                "cade-barone"
            ],
            maroonPts: 0,
            whitePts: 1,
            margin: 2,
            holesRemaining: 1
        },
        {
            id: "p26-m32",
            day: 4,
            session: "Afternoon",
            format: "Singles",
            maroonPlayers: [
                "nate-wojciechowski"
            ],
            whitePlayers: [
                "quez-currier"
            ],
            maroonPts: 1,
            whitePts: 0,
            margin: 5,
            holesRemaining: 3
        },
        {
            id: "p26-m33",
            day: 4,
            session: "Afternoon",
            format: "Singles",
            maroonPlayers: [
                "hugo-moebel"
            ],
            whitePlayers: [
                "jackson-collins"
            ],
            maroonPts: 0,
            whitePts: 1,
            margin: 4,
            holesRemaining: 3
        }
    ],
    individualLeaderboard: [
        {
            player: "nate-wojciechowski",
            team: "maroon",
            toPar: 13
        },
        {
            player: "collin-ross",
            team: "white",
            toPar: 15
        },
        {
            player: "cade-barone",
            team: "white",
            toPar: 16
        },
        {
            player: "pete-peabody",
            team: "maroon",
            toPar: 23
        },
        {
            player: "kyle-schnabel",
            team: "white",
            toPar: 27
        },
        {
            player: "cam-latto",
            team: "maroon",
            toPar: 29
        },
        {
            player: "drew-weisser",
            team: "maroon",
            toPar: 36
        },
        {
            player: "luke-sherrell",
            team: "maroon",
            toPar: 43
        },
        {
            player: "quez-currier",
            team: "white",
            toPar: 43
        },
        {
            player: "jackson-collins",
            team: "white",
            toPar: 57
        },
        {
            player: "dalton-spriggs",
            team: "white",
            toPar: 60
        },
        {
            player: "hugo-moebel",
            team: "maroon",
            toPar: 61
        }
    ],
    notes: "Played over four dated tournament days and eight sessions at Mission Hills.",
    individualChampion: "nate-wojciechowski",
    individualChampionPhoto: "/champions/2026.jpg"
};
}),
"[project]/lib/data/2026-venue.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "venue2026",
    ()=>venue2026
]);
const venue2026 = {
    year: 2026,
    venueName: "Mission Hills CC",
    courses: [],
    sessions: []
};
}),
"[project]/lib/data/2027-upcoming.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "upcoming2027",
    ()=>upcoming2027
]);
const upcoming2027 = {
    slug: "2027",
    editionLabel: "The Maroon Tournament 2027",
    year: 2027,
    venue: "Mission Hills CC",
    location: "Palm Springs, CA",
    dateLabel: "January 6–9, 2027",
    startDate: "2027-01-06",
    endDate: "2027-01-09",
    liveAt: "2027-01-06T09:30:00-06:00",
    notes: "Roster and the first tee time will be added once the 2027 sheet is finalized."
};
}),
"[project]/lib/data/2027-venue.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "venue2027",
    ()=>venue2027
]);
function blankHoles() {
    return Array.from({
        length: 18
    }, (_, i)=>({
            hole: i + 1,
            par: null,
            yards: null
        }));
}
const courses = [
    {
        id: "tournament",
        name: "Mission Hills CC Tournament",
        par: null,
        yards: null,
        photos: [],
        holes: blankHoles()
    },
    {
        id: "arnold-palmer",
        name: "Mission Hills CC Arnold Palmer",
        par: null,
        yards: null,
        photos: [],
        holes: blankHoles()
    },
    {
        id: "pete-dye",
        name: "Mission Hills CC Pete Dye",
        par: null,
        yards: null,
        photos: [],
        holes: blankHoles()
    },
    {
        id: "north",
        name: "Mission Hills North Course",
        par: null,
        yards: null,
        photos: [],
        holes: blankHoles()
    },
    {
        id: "golf-course",
        name: "Mission Hills Golf Course",
        par: null,
        yards: null,
        photos: [],
        holes: blankHoles()
    }
];
const venue2027 = {
    year: 2027,
    venueName: "Mission Hills CC",
    courses,
    sessions: Array.from({
        length: 8
    }, (_, i)=>({
            session: i + 1,
            courseId: null,
            format: null
        }))
};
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
"[project]/lib/data/index.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "champion",
    ()=>champion,
    "daySummary",
    ()=>daySummary,
    "defendingChampion",
    ()=>defendingChampion,
    "defendingIndividualChampion",
    ()=>defendingIndividualChampion,
    "fmtPt",
    ()=>fmtPt,
    "getHoleStat",
    ()=>getHoleStat,
    "getNextTournamentStatus",
    ()=>getNextTournamentStatus,
    "getPlayerScorecard",
    ()=>getPlayerScorecard,
    "getRoundScorecard",
    ()=>getRoundScorecard,
    "getTournament",
    ()=>getTournament,
    "getVenueBySlug",
    ()=>getVenueBySlug,
    "holeMarker",
    ()=>holeMarker,
    "individualTitleCount",
    ()=>individualTitleCount,
    "isLiveNow",
    ()=>isLiveNow,
    "isPastLeaderboardSwitchover",
    ()=>isPastLeaderboardSwitchover,
    "latestCompleted",
    ()=>latestCompleted,
    "matchesByDay",
    ()=>matchesByDay,
    "nextTournament",
    ()=>nextTournament,
    "nextVenue",
    ()=>nextVenue,
    "pastTournaments",
    ()=>pastTournaments,
    "pastVenues",
    ()=>pastVenues,
    "playersOf",
    ()=>playersOf,
    "shortCourseName",
    ()=>shortCourseName
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/index.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2024$2d$pinehurst$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/2024-pinehurst.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2025$2d$danzante$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/2025-danzante.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2026$2d$palm$2d$springs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/2026-palm-springs.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2027$2d$upcoming$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/2027-upcoming.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2024$2d$venue$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/2024-venue.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2025$2d$venue$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/2025-venue.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2026$2d$venue$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/2026-venue.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2027$2d$venue$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/2027-venue.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$golf$2f$holeResult$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/golf/holeResult.ts [app-rsc] (ecmascript)");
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
const pastTournaments = [
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2024$2d$pinehurst$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["pinehurst2024"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2025$2d$danzante$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["danzante2025"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2026$2d$palm$2d$springs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["palmSprings2026"]
];
const nextTournament = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2027$2d$upcoming$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["upcoming2027"];
const nextVenue = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2027$2d$venue$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["venue2027"];
const pastVenues = {
    "2024-pinehurst": __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2024$2d$venue$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["venue2024"],
    "2025-danzante": __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2025$2d$venue$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["venue2025"],
    "2026-palm-springs": __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2026$2d$venue$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["venue2026"]
};
function getVenueBySlug(slug) {
    if (slug === nextTournament.slug) return nextVenue;
    return pastVenues[slug];
}
function champion(t) {
    return t.maroonPts >= t.whitePts ? "maroon" : "white";
}
function defendingChampion(t) {
    const index = pastTournaments.findIndex((p)=>p.slug === t.slug);
    if (index === -1) return champion(latestCompleted);
    if (index === 0) return null;
    return champion(pastTournaments[index - 1]);
}
function fmtPt(v) {
    return v % 1 === 0.5 ? Math.floor(v) + "½" : String(v);
}
function getNextTournamentStatus(now = new Date()) {
    const start = new Date(nextTournament.liveAt);
    const end = new Date(nextTournament.endDate + "T23:59:59");
    if (now >= start && now <= end) return "live";
    if (now < start) return "upcoming";
    return "completed";
}
function isLiveNow(now = new Date()) {
    return getNextTournamentStatus(now) === "live";
}
function isPastLeaderboardSwitchover(now = new Date()) {
    // A date-only string ("2027-01-01") parses as UTC midnight, while a
    // datetime string with no offset parses as local time — comparing the two
    // directly makes the boundary shift by the server's UTC offset. Adding an
    // explicit local midnight keeps both sides of the comparison in the same
    // (local) time.
    return now >= new Date(`${nextTournament.year}-01-01T00:00:00`);
}
const latestCompleted = pastTournaments[pastTournaments.length - 1];
function getTournament(slug) {
    return pastTournaments.find((t)=>t.slug === slug);
}
function individualTitleCount(playerId) {
    return pastTournaments.filter((t)=>t.individualChampion === (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getPlayerSlug"])(playerId)).length;
}
function defendingIndividualChampion(t) {
    const index = pastTournaments.findIndex((p)=>p.slug === t.slug);
    if (index === -1) return latestCompleted.individualChampion ?? null;
    if (index === 0) return null;
    return pastTournaments[index - 1].individualChampion ?? null;
}
function playersOf(t) {
    return [
        ...t.roster.maroon.map((name)=>({
                name,
                team: "maroon"
            })),
        ...t.roster.white.map((name)=>({
                name,
                team: "white"
            }))
    ];
}
function matchesByDay(t) {
    const days = [
        ...new Set(t.matches.map((m)=>m.day))
    ].sort((a, b)=>a - b);
    return days.map((day)=>({
            day,
            matches: t.matches.filter((m)=>m.day === day)
        }));
}
function getPlayerScorecard(t, player) {
    return t.scorecards?.find((s)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getPlayerSlug"])(s.player) === (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getPlayerSlug"])(player));
}
function getRoundScorecard(t, player, round) {
    return getPlayerScorecard(t, player)?.rounds.find((r)=>r.round === round);
}
function getHoleStat(t, player, round, hole) {
    return getRoundScorecard(t, player, round)?.holes.find((h)=>h.hole === hole);
}
function holeMarker(diff) {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$golf$2f$holeResult$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["markerForToPar"])(diff);
}
// Short, informal course names for spots where a round needs to be labeled
// by what was played rather than by round number (e.g. the per-round mini
// charts in the Statistics section) — the full course field stays as the
// record of truth (shown in the round picker), this is display-only.
const SHORT_COURSE_NAMES = {
    Cove: "IW Cove",
    Classic: "IW Classic",
    Tournament: "Tourney"
};
function shortCourseName(course) {
    return SHORT_COURSE_NAMES[course] ?? course;
}
function daySummary(matches) {
    const maroonPts = matches.reduce((sum, m)=>sum + m.maroonPts, 0);
    const whitePts = matches.reduce((sum, m)=>sum + m.whitePts, 0);
    const sessions = [
        ...new Set(matches.map((m)=>m.session))
    ];
    const bySession = sessions.map((session)=>({
            session,
            formats: [
                ...new Set(matches.filter((m)=>m.session === session).map((m)=>m.format))
            ],
            count: matches.filter((m)=>m.session === session).length
        }));
    return {
        maroonPts,
        whitePts,
        bySession
    };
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
"[project]/lib/data/players/cade-barone.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "cadeBarone",
    ()=>cadeBarone
]);
const cadeBarone = {
    id: "cade-barone",
    slug: "cade-barone",
    fullName: "Cade Barone",
    avatarSrc: "/players/cade-barone/avatar-headshot.png",
    instagram: "https://www.instagram.com/cade_barone/",
    linkedin: "https://www.linkedin.com/in/cade-barone/",
    bio: "Cade Barone is a Texas A&M Class of 2025 Business – Entrepreneurial Leadership graduate and a real estate professional. From Boerne, Texas (born in San Antonio), Cade now resides in Dallas but still plays out of his hometown roots. Standing 5'10\" and 190 lbs, the 23-year-old is one of the most accomplished players in The Maroon Tournament field. Cade made his debut in 2024 at Pinehurst and immediately made his mark — he has won the Maroon Tournament in both 2024 and 2025, along with three total top-3 finishes. Currently ranked 3rd in the group, he brings proven winning experience and strong competitive ability to every match. Before transferring to Texas A&M, Cade also played golf at the University of Mary Hardin-Baylor (UMHB). He is the son of Shelly Vaughn and Derek Barone. As a back-to-back champion, Cade will be the player to beat as he looks to continue his dominance this year at Mission Hills Country Club.",
    history: [
        "2024 Maroon Tournament debut at Pinehurst",
        "Won the Maroon Tournament in 2024",
        "Won the Maroon Tournament in 2025"
    ],
    nickname: "-",
    classYear: "2025",
    major: "Business - Entrepreneurial Leadership",
    occupation: "Real Estate Professional",
    hometown: "Boerne, TX",
    birthplace: "San Antonio, TX",
    residence: "Dallas, TX",
    playsFrom: "Boerne, TX",
    status: "Amateur",
    clubGolfYears: "2022-2025",
    college: "Texas A&M",
    height: "5'10",
    weight: "190",
    age: "23",
    birthday: "April 14, 2003",
    handicap: "-",
    rankingNotes: "3rd",
    debut: "2024",
    debutLocation: "Pinehurst",
    strengths: "-",
    careerHighlights: "Two wins and 3 top 3s",
    personal: "Mom - Shelly Vaughn; Dad - Derek Barone",
    hobbies: "Played golf at UMHB (The University of Mary Hardin-Baylor) 2025-2026",
    goals: "-",
    misc: "-"
};
}),
"[project]/lib/data/players/cam-latto.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "camLatto",
    ()=>camLatto
]);
const camLatto = {
    id: "cam-latto",
    slug: "cam-latto",
    fullName: "Cam Latto",
    avatarSrc: "/players/cam-latto/avatar.png",
    instagram: "https://www.instagram.com/camlatto_/",
    linkedin: "https://www.linkedin.com/in/cam-latto",
    bio: "Cam Latto is Texas A&M Class of 2024. He was a Finance major and now trades energy at Vistra Corp. Hailing from Scotland, Cam brings international flair and a competitive edge to Team Maroon. He holds a strong +2.4 handicap and has consistently performed at a high level, earning his best finishes of 3rd place in both the 2024 and 2025 Maroon Tournament events. Renowned among his teammates as the straightest driver of the ball, Cam's driving accuracy serves as one of his greatest strengths on the course. His precision off the tee sets up strong scoring opportunities and makes him a reliable anchor in match play formats. Whether navigating tight fairways or competing under pressure, Cam's consistency and composure shine through. Off the course, Cam enjoys a good sweet treat and embodies the Aggie spirit that unites the Maroon Tournament participants.",
    history: [
        "2024 Maroon Tournament debut at Pinehurst",
        "3rd-place finish in 2024",
        "3rd-place finish in 2025"
    ],
    nickname: "-",
    classYear: "2024",
    major: "Business - Finance",
    occupation: "Energy Trader / Vistra Corp",
    hometown: "Atescotia, TX",
    birthplace: "Calgary, Alberta, Canada",
    residence: "Dallas, TX",
    playsFrom: "Scotland",
    status: "Amateur",
    clubGolfYears: "2021-2024",
    college: "Texas A&M",
    height: "5'10",
    weight: "150",
    age: "24",
    birthday: "December 4, 2001",
    handicap: "+2.4",
    rankingNotes: "6th",
    debut: "2024",
    debutLocation: "Pinehurst",
    strengths: "-",
    careerHighlights: "-",
    personal: "Mum - Al Latto; Dad - Dave Latto",
    hobbies: "Club Golf Vice President 2023 season",
    goals: "-",
    misc: "-"
};
}),
"[project]/lib/data/players/collin-ross.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "collinRoss",
    ()=>collinRoss
]);
const collinRoss = {
    id: "collin-ross",
    slug: "collin-ross",
    fullName: "Collin Ross",
    avatarSrc: "/players/collin-ross/avatar.png",
    bio: "Collin Ross is a Texas A&M Class of 2025 Construction Science graduate from Lufkin, Texas, and a standout competitor in The Maroon Tournament. A true good ole boy at heart, Collin brings Southern charm, competitive fire, and Aggie pride to the tournament. Collin made his Maroon Tournament debut in 2024 at Pinehurst and has established himself as one of the stronger players in the field, currently holding a +1 handicap and sitting ranked 2nd among the participants. He continues to compete as an amateur after wrapping up his club golf years from 2022-2025. Off the course, Collin works in insurance sales with Allstate. He is a dedicated family man, married to Baylee Ross, with parents Amy and Jeremy Ross supporting him every step of the way. Known for his steady play and down-to-earth personality, Collin is a fan favorite who embodies the hardworking, no-nonsense spirit of Texas golf. He will be looking to make a strong run this year at Mission Hills Country Club.",
    history: [
        "2024 Maroon Tournament debut at Pinehurst"
    ],
    nickname: "-",
    classYear: "2025",
    major: "Construction Science",
    occupation: "Insurance Sales / Allstate",
    hometown: "Lufkin, TX",
    birthplace: "Lufkin, TX",
    residence: "Lufkin, TX",
    playsFrom: "Lufkin, TX",
    status: "Amateur",
    clubGolfYears: "2022-2025",
    college: "Texas A&M",
    height: "5'11",
    weight: "-",
    age: "21",
    birthday: "-",
    handicap: "+1",
    rankingNotes: "2nd",
    debut: "2024",
    debutLocation: "Pinehurst",
    strengths: "-",
    careerHighlights: "-",
    personal: "Wife - Baylee Ross; Mom - Amy Ross; Dad - Jeremy Ross",
    hobbies: "-",
    goals: "-",
    misc: "-"
};
}),
"[project]/lib/data/players/dalton-spriggs.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "daltonSpriggs",
    ()=>daltonSpriggs
]);
const daltonSpriggs = {
    id: "dalton-spriggs",
    slug: "dalton-spriggs",
    fullName: "Dalton Spriggs",
    avatarSrc: "/players/dalton-spriggs/avatar-headshot.png",
    instagram: "https://www.instagram.com/daltonspriggs/",
    linkedin: "https://www.linkedin.com/in/dalton-spriggs-26a174230/",
    bio: "Dalton Spriggs is a Texas A&M Class of 2025 Engineering graduate and currently works as an Engineer at Marathon. Originally from League City, Texas, Dalton now resides in El Paso but still plays out of his hometown roots. A dedicated amateur who competed in club golf from 2022-2025, he made his Maroon Tournament debut in 2024 at Pinehurst. When he's not on the course, Dalton serves as the team's official drone video guy, capturing epic footage of the Maroon Tournament action from above. Known for his engineering precision on the golf course, he's equally famous among teammates for being pretty forgetful — constantly leaving stuff behind and needing reminders. It's all part of his easygoing charm. Married to Emily Spriggs, Dalton brings a fun, light-hearted energy to the group while remaining a competitive presence in the field. He'll be looking to make his mark again this year at Mission Hills Country Club.",
    history: [
        "2024 Maroon Tournament debut at Pinehurst"
    ],
    nickname: "-",
    classYear: "2025",
    major: "Engineering",
    occupation: "Engineer / Marathon",
    hometown: "League City, TX",
    birthplace: "League City, TX",
    residence: "El Paso, TX",
    playsFrom: "League City, TX",
    status: "Amateur",
    clubGolfYears: "2022-2025",
    college: "Texas A&M",
    height: "5'8",
    weight: "-",
    age: "23",
    birthday: "-",
    handicap: "-",
    rankingNotes: "-",
    debut: "2024",
    debutLocation: "Pinehurst",
    strengths: "-",
    careerHighlights: "-",
    personal: "Wife - Emily Spriggs",
    hobbies: "Team's official drone video guy",
    goals: "-",
    misc: "-"
};
}),
"[project]/lib/data/players/drew-weisser.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "drewWeisser",
    ()=>drewWeisser
]);
const drewWeisser = {
    id: "drew-weisser",
    slug: "drew-weisser",
    fullName: "Drew Weisser",
    avatarSrc: "/players/drew-weisser/avatar.png",
    bio: "Drew Weisser is a Texas A&M student pursuing a Business Finance degree (Class of 2025) along with a Master of Real Estate (Class of 2026). Originally from New Jersey, he now calls College Station home and has been a mainstay in Aggie club golf from 2022-2026. A smart, reliable competitor, Drew is the lefty everyone counts on in the Maroon Tournament field. He holds a +0.01 handicap and currently ranks 7th among the participants. He made his tournament debut in 2024 at Pinehurst and returns this year looking to improve on that performance at Mission Hills Country Club. Known for his sharp mind and steady presence both on and off the course, Drew brings consistency and dependability to the team. As a dedicated student-athlete, he balances academics with a strong competitive drive.",
    history: [
        "2024 Maroon Tournament debut at Pinehurst"
    ],
    nickname: "-",
    classYear: "2025 & 2026",
    major: "Business Finance & Master of Real Estate",
    occupation: "Student / Texas A&M",
    hometown: "New Jersey",
    birthplace: "New Jersey",
    residence: "College Station, TX",
    playsFrom: "New Jersey",
    status: "Amateur",
    clubGolfYears: "2022-2026",
    college: "Texas A&M",
    height: "5'10",
    weight: "-",
    age: "23",
    birthday: "-",
    handicap: "+0.01",
    rankingNotes: "7th",
    debut: "2024",
    debutLocation: "Pinehurst",
    strengths: "-",
    careerHighlights: "-",
    personal: "-",
    hobbies: "-",
    goals: "-",
    misc: "-"
};
}),
"[project]/lib/data/players/hugo-moebel.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "hugoMoebel",
    ()=>hugoMoebel
]);
const hugoMoebel = {
    id: "hugo-moebel",
    slug: "hugo-moebel",
    fullName: "Hugo Moebel",
    avatarSrc: "/players/hugo-moebel/avatar.png",
    bio: "Hugo Moebel is a 23-year-old Texas A&M graduate who is currently a graduate student at Texas Tech, working toward his goal of attending medical school. The 6'4\" Dallas native now resides in Lubbock but continues to represent his hometown when he plays. Hugo made his Maroon Tournament debut in 2025 at Mission Hills Country Club and currently ranks 12th in the competitive field. As a tall, athletic amateur, he brings a unique presence to the match play format. Known for his academic drive and ambition, Hugo balances a rigorous graduate workload with his passion for golf. He is determined to make a stronger impact in this year's tournament while chasing his dream of medical school.",
    history: [
        "2025 Maroon Tournament debut at Mission Hills Country Club"
    ],
    nickname: "-",
    classYear: "2025",
    major: "-",
    occupation: "-",
    hometown: "Dallas, TX",
    birthplace: "Dallas, TX",
    residence: "Lubbock, TX",
    playsFrom: "Dallas, TX",
    status: "Amateur",
    clubGolfYears: "-",
    college: "Texas A&M & Texas Tech",
    height: "6'4",
    weight: "-",
    age: "23",
    birthday: "-",
    handicap: "-",
    rankingNotes: "12th",
    debut: "2025",
    debutLocation: "Mission Hills Country Club",
    strengths: "-",
    careerHighlights: "-",
    personal: "-",
    hobbies: "-",
    goals: "-",
    misc: "-"
};
}),
"[project]/lib/data/players/index.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getPlayerAvatar",
    ()=>getPlayerAvatar,
    "getPlayerDisplayName",
    ()=>getPlayerDisplayName,
    "getPlayerFirstName",
    ()=>getPlayerFirstName,
    "getPlayerLastName",
    ()=>getPlayerLastName,
    "getPlayerProfile",
    ()=>getPlayerProfile,
    "getPlayerProfileBySlug",
    ()=>getPlayerProfileBySlug,
    "getPlayerSlug",
    ()=>getPlayerSlug,
    "playerProfiles",
    ()=>playerProfiles,
    "requirePlayerSlug",
    ()=>requirePlayerSlug
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$resolvePlayer$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/resolvePlayer.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$cade$2d$barone$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/cade-barone.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$cam$2d$latto$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/cam-latto.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$collin$2d$ross$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/collin-ross.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$dalton$2d$spriggs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/dalton-spriggs.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$drew$2d$weisser$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/drew-weisser.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$hugo$2d$moebel$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/hugo-moebel.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$jackson$2d$collins$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/jackson-collins.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$kyle$2d$schnabel$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/kyle-schnabel.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$luke$2d$sherrell$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/luke-sherrell.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$nate$2d$wojciechowski$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/nate-wojciechowski.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$pete$2d$peabody$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/pete-peabody.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$peyton$2d$vos$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/peyton-vos.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$quez$2d$currier$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/quez-currier.ts [app-rsc] (ecmascript)");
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
const playerProfiles = [
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$cade$2d$barone$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["cadeBarone"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$cam$2d$latto$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["camLatto"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$collin$2d$ross$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["collinRoss"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$dalton$2d$spriggs$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["daltonSpriggs"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$drew$2d$weisser$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["drewWeisser"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$hugo$2d$moebel$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["hugoMoebel"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$jackson$2d$collins$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jacksonCollins"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$kyle$2d$schnabel$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["kyleSchnabel"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$luke$2d$sherrell$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["lukeSherrell"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$nate$2d$wojciechowski$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["nateWojciechowski"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$pete$2d$peabody$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["petePeabody"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$peyton$2d$vos$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["peytonVos"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$quez$2d$currier$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["quezCurrier"]
];
const resolvePlayer = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$resolvePlayer$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createPlayerResolver"])(playerProfiles);
const bySlug = new Map(playerProfiles.map((profile)=>[
        profile.slug,
        profile
    ]));
function getPlayerProfile(player) {
    return resolvePlayer(player);
}
function getPlayerProfileBySlug(slug) {
    return bySlug.get(slug);
}
function getPlayerDisplayName(player) {
    return getPlayerProfile(player)?.fullName ?? player;
}
function getPlayerAvatar(player) {
    return getPlayerProfile(player)?.avatarSrc ?? null;
}
function getPlayerSlug(player) {
    return getPlayerProfile(player)?.slug ?? player.trim().toLowerCase();
}
function requirePlayerSlug(player) {
    const profile = getPlayerProfile(player);
    if (!profile) throw new Error(`Unknown player: ${player}`);
    return profile.slug;
}
function getPlayerFirstName(player) {
    return getPlayerDisplayName(player).split(" ")[0];
}
function getPlayerLastName(player) {
    return getPlayerDisplayName(player).split(" ").at(-1) ?? player;
}
}),
"[project]/lib/data/players/jackson-collins.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "jacksonCollins",
    ()=>jacksonCollins
]);
const jacksonCollins = {
    id: "jackson-collins",
    slug: "jackson-collins",
    fullName: "Jackson Collins",
    avatarSrc: null,
    bio: "",
    history: []
};
}),
"[project]/lib/data/players/kyle-schnabel.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "kyleSchnabel",
    ()=>kyleSchnabel
]);
const kyleSchnabel = {
    id: "kyle-schnabel",
    slug: "kyle-schnabel",
    fullName: "Kyle Schnabel",
    avatarSrc: null,
    instagram: "https://www.instagram.com/kyle_schnabel/",
    bio: "Kyle \"Lil Jit\" Schnabel is a Texas A&M Class of 2027 student and the young dawg of the Maroon Tournament group. A local product from College Station, Texas, the 20-year-old 5'7\" competitor has been competing in Aggie club golf since 2022. Kyle holds an impressive +2.6 handicap and currently ranks 2nd in the field. He will make his Maroon Tournament debut this year at Mission Hills Country Club, bringing youthful energy and serious talent to the match play event. As the youngest competitor in the group, \"Lil Jit\" is known for his competitive fire and bright future in the game. He's a player many will be keeping an eye on as he looks to make an immediate statement in his first Maroon Tournament appearance.",
    history: [
        "2026 Maroon Tournament debut at Mission Hills Country Club"
    ],
    nickname: "Lil Jit",
    classYear: "2027",
    major: "-",
    occupation: "Student / Texas A&M",
    hometown: "College Station, TX",
    birthplace: "College Station, TX",
    residence: "College Station, TX",
    playsFrom: "College Station, TX",
    status: "Amateur",
    clubGolfYears: "2022-2026",
    college: "Texas A&M",
    height: "5'7",
    weight: "-",
    age: "20",
    birthday: "-",
    handicap: "+2.6",
    rankingNotes: "5th",
    debut: "2026",
    debutLocation: "Mission Hills Country Club",
    strengths: "-",
    careerHighlights: "-",
    personal: "-",
    hobbies: "-",
    goals: "-",
    misc: "-"
};
}),
"[project]/lib/data/players/luke-sherrell.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "lukeSherrell",
    ()=>lukeSherrell
]);
const lukeSherrell = {
    id: "luke-sherrell",
    slug: "luke-sherrell",
    fullName: "Luke Sherrell",
    avatarSrc: "/players/luke-sherrell/avatar.png",
    instagram: "https://www.instagram.com/the_sherrell/",
    linkedin: "https://www.linkedin.com/in/luke-sherrell-38a01b227/",
    bio: "Luke \"The Shark\" Sherrell is a Texas A&M Class of 2026 Engineering major and a business owner. Originally from Washington, the 23-year-old 5'10\" competitor has been a key member of Aggie club golf from 2022-2026. Luke made his Maroon Tournament debut in 2024 at Pinehurst and currently holds a 0.9 handicap, ranking 8th in the field. Known as \"The Shark,\" he brings a sharp, aggressive edge to match play. Off the course, Luke is an avid fisherman and hunter who clearly carries that competitive instinct onto the golf course. He is the son of Sheri and Gary Sherrell. With his well-rounded athletic background and steady play, Luke is a reliable and dangerous competitor who will be looking to make a big move this year at Mission Hills Country Club.",
    history: [
        "2024 Maroon Tournament debut at Pinehurst"
    ],
    nickname: "The Shark",
    classYear: "2026",
    major: "Engineering",
    occupation: "Business Owner",
    hometown: "Washington",
    birthplace: "Washington",
    residence: "Washington",
    playsFrom: "Washington",
    status: "Amateur",
    clubGolfYears: "2022-2026",
    college: "Texas A&M",
    height: "5'10",
    weight: "-",
    age: "23",
    birthday: "-",
    handicap: "0.9",
    rankingNotes: "8th",
    debut: "2024",
    debutLocation: "Pinehurst",
    strengths: "-",
    careerHighlights: "-",
    personal: "Mom - Sheri Sherrell; Dad - Gary Sherrell",
    hobbies: "Fisherman and hunter",
    goals: "-",
    misc: "-"
};
}),
"[project]/lib/data/players/nate-wojciechowski.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "nateWojciechowski",
    ()=>nateWojciechowski
]);
const nateWojciechowski = {
    id: "nate-wojciechowski",
    slug: "nate-wojciechowski",
    fullName: "Nate Wojciechowski",
    avatarSrc: "/players/nate-wojciechowski/avatar.png",
    linkedin: "https://www.linkedin.com/in/nathan-wojciechowski-65a3a6252/",
    bio: "Nate \"Quez's Father\" Wojciechowski is a Texas A&M Class of 2025 Ag Economics major from Virginia and one of the top competitors in The Maroon Tournament. A highly focused and intent player, Nate has set his sights on turning professional after his collegiate career. Nate made history by winning the individual title at last year's Maroon Tournament at Mission Hills Country Club, and he returns this year as the defending champion. He famously earned permanent bragging rights by defeating Quez Currier in a friendly first to 10 wins match over the course of their senior year at Texas A&M, cementing his reputation as \"Quez's Father\" among the group. Known for his intense focus and competitive drive, Nate brings a professional-level mindset to every round. His ability to stay locked in under pressure makes him a formidable opponent in match play. As a proud Aggie, Nate continues the strong Texas A&M tradition within the Maroon Tournament field and will be one of the players to watch as he defends his title.",
    history: [
        "2025 Maroon Tournament debut at Danzante Bay",
        "Won the 2026 Maroon Tournament individual title"
    ],
    nickname: "Quez's Father",
    classYear: "2025",
    major: "Ag Economics",
    occupation: "Aspiring Professional Golfer",
    hometown: "Virginia",
    birthplace: "Virginia",
    residence: "Virginia",
    playsFrom: "Virginia",
    status: "Amateur",
    clubGolfYears: "2022-2026",
    college: "Texas A&M",
    height: "6'1",
    weight: "-",
    age: "23",
    birthday: "-",
    handicap: "+.06",
    rankingNotes: "1st",
    debut: "2025",
    debutLocation: "Danzante Bay",
    strengths: "-",
    careerHighlights: "-",
    personal: "-",
    hobbies: "-",
    goals: "-",
    misc: "-"
};
}),
"[project]/lib/data/players/pete-peabody.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "petePeabody",
    ()=>petePeabody
]);
const petePeabody = {
    id: "pete-peabody",
    slug: "pete-peabody",
    fullName: "Pete Peabody",
    avatarSrc: "/players/pete-peabody/avatar-headshot.png",
    bio: "Pete Peabody is a Texas A&M Class of 2025 graduate and currently works as a Financial Advisor at Ascend Collateral. A highly ranked player in the Maroon Tournament field, Pete made a strong impression in his first appearance last year, finishing 4th overall. Known for his consistency and ability to avoid mistakes on the course, Pete is expected to be one of the higher-odds contenders this year as he aims to improve on his already impressive debut. His steady play and low-error approach make him a tough matchup in the match play format. Beyond golf, Pete is also a hell of a basketball player, showcasing his well-rounded athletic talent. As a proud Aggie, he continues to represent Texas A&M with skill and competitiveness in The Maroon Tournament.",
    history: [
        "2025 Maroon Tournament debut at Mission Hills Country Club",
        "4th place finish in 2025"
    ],
    nickname: "-",
    classYear: "2025",
    major: "-",
    occupation: "Financial Advisor / Ascend Collateral",
    hometown: "Dallas, TX",
    birthplace: "Dallas, TX",
    residence: "Dallas, TX",
    playsFrom: "Dallas, TX",
    status: "Amateur",
    clubGolfYears: "-",
    college: "Texas A&M",
    height: "6'3",
    weight: "-",
    age: "22",
    birthday: "January 13, 2004",
    handicap: "+4.1",
    rankingNotes: "4th",
    debut: "2025",
    debutLocation: "Mission Hills Country Club",
    strengths: "-",
    careerHighlights: "4th place in first year",
    personal: "-",
    hobbies: "Basketball",
    goals: "-",
    misc: "-"
};
}),
"[project]/lib/data/players/peyton-vos.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "peytonVos",
    ()=>peytonVos
]);
const peytonVos = {
    id: "peyton-vos",
    slug: "peyton-vos",
    fullName: "Peyton Vos",
    avatarSrc: null,
    bio: "",
    history: []
};
}),
"[project]/lib/data/players/quez-currier.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "quezCurrier",
    ()=>quezCurrier
]);
const quezCurrier = {
    id: "quez-currier",
    slug: "quez-currier",
    fullName: "Quez Currier",
    avatarSrc: null,
    bio: "Quez Currier is a Texas A&M Class of 2025 member from Houston, Texas, and a rising competitor in The Maroon Tournament match play tournament. Last year marked his first appearance in the event, where he finished a respectable 9th place. He returns to Mission Hills Country Club this year hungry for improvement and looking to climb the leaderboard. Despite falling to Nate Wojciechowski in a memorable friendly match (which earned Nate the eternal title of \"Quez's Father\"), Quez remains motivated and focused on having a stronger showing in the upcoming tournament. His competitive spirit and determination to improve make him a player to watch as he gains more experience in the format. As a proud Texas A&M Aggie from Houston, Quez brings local energy and Texas pride to the Maroon Tournament field. He is eager to build on his debut performance and make a bigger impact this year.",
    history: [
        "2025 Maroon Tournament debut at Mission Hills Country Club",
        "9th place finish in 2025"
    ],
    nickname: "Nate's Son",
    classYear: "2025",
    major: "-",
    occupation: "-",
    hometown: "Houston, TX",
    birthplace: "Houston, TX",
    residence: "Houston, TX",
    playsFrom: "Houston, TX",
    status: "Amateur",
    clubGolfYears: "-",
    college: "Texas A&M",
    height: "6'0",
    weight: "-",
    age: "22",
    birthday: "-",
    handicap: "-",
    rankingNotes: "9th",
    debut: "2025",
    debutLocation: "Mission Hills Country Club",
    strengths: "-",
    careerHighlights: "-",
    personal: "-",
    hobbies: "-",
    goals: "-",
    misc: "-"
};
}),
"[project]/lib/data/players/resolvePlayer.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "createPlayerResolver",
    ()=>createPlayerResolver
]);
const nameKey = (value)=>value.trim().replace(/\s+/g, " ").toLowerCase();
function createPlayerResolver(players) {
    const ids = new Map();
    const names = new Map();
    for (const player of players){
        ids.set(nameKey(player.id), player);
        ids.set(nameKey(player.slug), player);
        const fullName = nameKey(player.fullName);
        const parts = fullName.split(" ");
        for (const alias of [
            fullName,
            parts[0],
            parts.at(-1)
        ]){
            const matches = names.get(alias) ?? new Map();
            matches.set(player.slug, player);
            names.set(alias, matches);
        }
    }
    return (input)=>{
        const key = nameKey(input);
        const exact = ids.get(key);
        if (exact) return exact;
        const matches = names.get(key);
        return matches?.size === 1 ? matches.values().next().value : undefined;
    };
}
}),
"[project]/lib/data/seasonCatalog.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getCatalogTournament",
    ()=>getCatalogTournament,
    "getSeasonCatalog",
    ()=>getSeasonCatalog,
    "getSeasonTournament",
    ()=>getSeasonTournament,
    "nativeSeasonYear",
    ()=>nativeSeasonYear,
    "seasonSlug",
    ()=>seasonSlug
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/index.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/supabase/server.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$seasonCalendarServer$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/live/seasonCalendarServer.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$broadcast$2f$liveSnapshot$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/broadcast/liveSnapshot.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$playerProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/live/playerProfile.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$seasonYears$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/live/seasonYears.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$website$2f$settingsServer$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/website/settingsServer.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$website$2f$settings$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/website/settings.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$activeSeason$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/lib/live/activeSeason.ts [app-rsc] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/editionScope.ts [app-rsc] (ecmascript)");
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
function seasonSlug(year) {
    return __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["pastTournaments"].find((row)=>row.year === year)?.slug ?? (year === __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["nextTournament"].year ? __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["nextTournament"].slug : year + "-maroon-masters");
}
function nativeSeasonYear(slug) {
    return __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$seasonYears$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["SEASON_YEARS"].find((year)=>seasonSlug(year) === slug) ?? null;
}
const getSeasonTournament = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["cache"])(async (year)=>{
    const edition = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["maroonEdition"])(year);
    const historical = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["pastTournaments"].find((row)=>row.year === year);
    if (historical) return historical;
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const [settings, snapshot, roundRows] = await Promise.all([
        service.from("live_tournament_settings").select("venue_name, venue_locked, begin_date, end_date, dates_locked").match((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["editionFilter"])(edition)).maybeSingle(),
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$broadcast$2f$liveSnapshot$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["buildLiveTournamentSnapshot"])(edition, {
            confirmedOnly: true
        }),
        service.from("live_round_state").select("round, date").match((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["editionFilter"])(edition)).order("round")
    ]);
    const payload = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$playerProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["playerProfilePayload"])(snapshot, Object.keys(snapshot.players)[0] ?? "");
    const dates = [
        ...new Set((roundRows.data ?? []).flatMap((row)=>row.date ? [
                row.date
            ] : []))
    ].sort();
    const matches = (payload.matches ?? []).map((match)=>{
        const round = roundRows.data?.find((row)=>row.round === match.day);
        const dayRounds = roundRows.data?.filter((row)=>row.date === round?.date) ?? [];
        return {
            ...match,
            day: round?.date ? dates.indexOf(round.date) + 1 : match.day,
            session: dayRounds[0]?.round === round?.round ? "Morning" : "Afternoon"
        };
    });
    const scorecards = Object.keys(snapshot.players).flatMap((player)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$playerProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["playerProfilePayload"])(snapshot, player).scorecards ?? []);
    const startDate = settings.data?.dates_locked ? settings.data.begin_date ?? "" : "";
    const endDate = settings.data?.dates_locked ? settings.data.end_date ?? "" : "";
    const standings = payload.individualLeaderboard ?? [];
    const winner = matches.length && matches.every((match)=>match.status === "final") && standings.length && (standings.length === 1 || standings[0].toPar < standings[1].toPar) ? standings[0].player : undefined;
    return {
        dayDates: Object.fromEntries(dates.map((date, index)=>[
                index + 1,
                date
            ])),
        individualChampion: winner,
        slug: seasonSlug(year),
        year,
        editionLabel: "Maroon Tournament " + year,
        venue: settings.data?.venue_locked ? settings.data.venue_name ?? "Venue pending" : "Venue pending",
        location: "",
        dateLabel: startDate && endDate ? startDate + " - " + endDate : "Dates pending",
        startDate,
        endDate,
        roster: payload.roster ?? {
            maroon: [],
            white: []
        },
        matches,
        scorecards,
        individualLeaderboard: payload.individualLeaderboard ?? [],
        maroonPts: matches.reduce((sum, row)=>sum + row.maroonPts, 0),
        whitePts: matches.reduce((sum, row)=>sum + row.whitePts, 0),
        pointsAvailable: matches.length,
        pointsToWin: Math.floor(matches.length / 2) + 1
    };
});
const getSeasonCatalog = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["cache"])(async (requestedSection)=>{
    const section = requestedSection ?? await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$website$2f$settingsServer$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getRequestWebsiteSection"])();
    const { settings: websiteSettings } = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$website$2f$settingsServer$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getWebsiteSettings"])();
    const selectedYear = requestedSection === null || section === "operations" ? null : websiteSettings[section];
    const calendar = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$seasonCalendarServer$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getSeasonCalendar"])();
    const year = section === "operations" ? await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$activeSeason$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__["getActiveSeasonYear"])() : (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$website$2f$settings$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["resolveDisplayYear"])(selectedYear, calendar, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["nextTournament"].year);
    const edition = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["maroonEdition"])(year);
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const { data: settings } = await service.from("live_tournament_settings").select("venue_name, venue_locked, begin_date, end_date, dates_locked").match((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["editionFilter"])(edition)).maybeSingle();
    const historical = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["pastTournaments"].find((row)=>row.year === year);
    const base = historical ? {
        ...historical,
        liveAt: historical.startDate + "T00:00:00"
    } : year === __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["nextTournament"].year ? __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["nextTournament"] : {
        ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["nextTournament"],
        year,
        slug: seasonSlug(year),
        editionLabel: "Maroon Tournament " + year,
        venue: "Venue pending",
        location: "",
        dateLabel: "Dates pending",
        startDate: "",
        endDate: "",
        liveAt: ""
    };
    const current = {
        ...base,
        venue: settings?.venue_locked && settings.venue_name ? settings.venue_name : base.venue,
        startDate: settings?.dates_locked && settings.begin_date ? settings.begin_date : base.startDate,
        endDate: settings?.dates_locked && settings.end_date ? settings.end_date : base.endDate
    };
    if (settings?.dates_locked) current.liveAt = current.startDate ? current.startDate + "T00:00:00" : "";
    if (settings?.dates_locked && settings.begin_date && settings.end_date) current.dateLabel = settings.begin_date + " - " + settings.end_date;
    const archives = await Promise.all(calendar.archivedYears.filter((year)=>year !== 2034).map(getSeasonTournament));
    const featured = calendar.scheduled || selectedYear !== null ? await getSeasonTournament(year) : null;
    const completed = featured && featured.matches.length > 0 && featured.matches.every((match)=>match.status === "final" || historical && !match.status) ? featured : archives.at(-1) ?? __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["pastTournaments"][0];
    return {
        section,
        selectedYear,
        nextTournament: current,
        pastTournaments: archives,
        latestCompleted: completed,
        scheduled: section === "operations" || calendar.scheduled || selectedYear !== null,
        leaderboardOpen: selectedYear !== null || calendar.scheduled || (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["isPastLeaderboardSwitchover"])()
    };
});
async function getCatalogTournament(slug) {
    const historical = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["pastTournaments"].find((row)=>row.slug === slug);
    if (historical) return historical;
    const year = nativeSeasonYear(slug);
    if (!year) return undefined;
    return getSeasonTournament(year);
}
}),
"[project]/lib/dev/iphonePreview.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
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
"[project]/lib/fonts/barlow_c49a644f.js [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$barlow_c49a644f$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/lib/fonts/barlow_c49a644f.module.css [app-rsc] (css module)");
;
const fontData = {
    className: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$barlow_c49a644f$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].className,
    style: {
        fontFamily: "'barlow', Barlow Fallback"
    }
};
if (__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$barlow_c49a644f$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].variable != null) {
    fontData.variable = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$barlow_c49a644f$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].variable;
}
const __TURBOPACK__default__export__ = fontData;
}),
"[project]/lib/fonts/barlow_c49a644f.js [app-rsc] (ecmascript) <export default as barlow>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "barlow",
    ()=>__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$barlow_c49a644f$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"]
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$barlow_c49a644f$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/fonts/barlow_c49a644f.js [app-rsc] (ecmascript)");
}),
"[project]/lib/fonts/barlow_c49a644f.module.css [app-rsc] (css module)", ((__turbopack_context__) => {

__turbopack_context__.v({
  "className": "barlow_c49a644f-module__jOimFa__className",
  "variable": "barlow_c49a644f-module__jOimFa__variable",
});
}),
"[project]/lib/fonts/barlowcondensed_f12b07af.js [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$barlowcondensed_f12b07af$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/lib/fonts/barlowcondensed_f12b07af.module.css [app-rsc] (css module)");
;
const fontData = {
    className: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$barlowcondensed_f12b07af$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].className,
    style: {
        fontFamily: "'barlowCondensed', Barlow Semi Condensed Fallback"
    }
};
if (__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$barlowcondensed_f12b07af$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].variable != null) {
    fontData.variable = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$barlowcondensed_f12b07af$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].variable;
}
const __TURBOPACK__default__export__ = fontData;
}),
"[project]/lib/fonts/barlowcondensed_f12b07af.js [app-rsc] (ecmascript) <export default as barlowCondensed>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "barlowCondensed",
    ()=>__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$barlowcondensed_f12b07af$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"]
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$barlowcondensed_f12b07af$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/fonts/barlowcondensed_f12b07af.js [app-rsc] (ecmascript)");
}),
"[project]/lib/fonts/barlowcondensed_f12b07af.module.css [app-rsc] (css module)", ((__turbopack_context__) => {

__turbopack_context__.v({
  "className": "barlowcondensed_f12b07af-module__JiW7zG__className",
  "variable": "barlowcondensed_f12b07af-module__JiW7zG__variable",
});
}),
"[project]/lib/fonts/brand.ts [app-rsc] (ecmascript) <locals>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$spectral_cad0c733$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/fonts/spectral_cad0c733.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$barlow_c49a644f$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/fonts/barlow_c49a644f.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$barlowcondensed_f12b07af$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/fonts/barlowcondensed_f12b07af.js [app-rsc] (ecmascript)");
;
;
;
;
;
;
}),
"[project]/lib/fonts/spectral_cad0c733.js [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$spectral_cad0c733$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/lib/fonts/spectral_cad0c733.module.css [app-rsc] (css module)");
;
const fontData = {
    className: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$spectral_cad0c733$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].className,
    style: {
        fontFamily: "'spectral', Spectral Fallback"
    }
};
if (__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$spectral_cad0c733$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].variable != null) {
    fontData.variable = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$spectral_cad0c733$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].variable;
}
const __TURBOPACK__default__export__ = fontData;
}),
"[project]/lib/fonts/spectral_cad0c733.js [app-rsc] (ecmascript) <export default as spectral>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "spectral",
    ()=>__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$spectral_cad0c733$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"]
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$fonts$2f$spectral_cad0c733$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/fonts/spectral_cad0c733.js [app-rsc] (ecmascript)");
}),
"[project]/lib/fonts/spectral_cad0c733.module.css [app-rsc] (css module)", ((__turbopack_context__) => {

__turbopack_context__.v({
  "className": "spectral_cad0c733-module__-69Llq__className",
  "variable": "spectral_cad0c733-module__-69Llq__variable",
});
}),
"[project]/lib/golf/holeResult.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * THE hole-result classification, shared by scorecards (shapes), stats, skins labels and Highlights detection.
 * Pure. Everything is derived from strokes and the hole's real par — never a stored label, never a guessed par.
 *
 * Two views of the same score:
 *  - `result` names what happened, for highlights: an ace (1 stroke, whatever the par — even when par is unknown),
 *    albatross (exactly 3 under, not a 1), eagle (2 under), birdie, par, bogey, double bogey, triple or worse.
 *  - The scorecard view (shape, marker bucket, words) depends on strokes − par only, exactly as every scorecard has drawn
 *    it: 2+ under = double circle, 1 under = circle, par = none, 1 over = square, 2+ over = double square. So an ace on a
 *    par 3 keeps the eagle double circle. Without a par there is no scorecard view (drawn as a plain number).
 */ __turbopack_context__.s([
    "MARKER_SHAPES",
    ()=>MARKER_SHAPES,
    "classifyHole",
    ()=>classifyHole,
    "isBirdieOrBetter",
    ()=>isBirdieOrBetter,
    "isBogeyOrWorse",
    ()=>isBogeyOrWorse,
    "isKnownPar",
    ()=>isKnownPar,
    "isParOrBetter",
    ()=>isParOrBetter,
    "markerForToPar",
    ()=>markerForToPar,
    "resultFor",
    ()=>resultFor,
    "scoreNameForToPar",
    ()=>scoreNameForToPar,
    "shapeForToPar",
    ()=>shapeForToPar
]);
const isKnownPar = (par)=>Number.isInteger(par) && par >= 2 && par <= 7;
function classifyHole(strokes, par) {
    if (!isKnownPar(par)) return {
        result: strokes === 1 ? "ace" : null,
        toPar: null,
        marker: null,
        shape: null
    };
    const toPar = strokes - par;
    return {
        result: resultFor(strokes, toPar),
        toPar,
        marker: markerForToPar(toPar),
        shape: shapeForToPar(toPar)
    };
}
function resultFor(strokes, toPar) {
    if (strokes === 1) return "ace";
    if (toPar <= -4) return null;
    if (toPar === -3) return "albatross";
    if (toPar === -2) return "eagle";
    if (toPar === -1) return "birdie";
    if (toPar === 0) return "par";
    if (toPar === 1) return "bogey";
    if (toPar === 2) return "double-bogey";
    return "triple-or-worse";
}
function markerForToPar(toPar) {
    if (toPar <= -2) return "eagle";
    if (toPar === -1) return "birdie";
    if (toPar === 0) return "par";
    if (toPar === 1) return "bogey";
    return "double-or-worse";
}
const MARKER_SHAPES = {
    eagle: {
        outline: "circle",
        rings: 2
    },
    birdie: {
        outline: "circle",
        rings: 1
    },
    par: {
        outline: "none",
        rings: 0
    },
    bogey: {
        outline: "square",
        rings: 1
    },
    "double-or-worse": {
        outline: "square",
        rings: 2
    }
};
const shapeForToPar = (toPar)=>MARKER_SHAPES[markerForToPar(toPar)];
function scoreNameForToPar(toPar) {
    if (toPar === 0) return "Par";
    if (toPar === -1) return "Birdie";
    if (toPar === -2) return "Eagle";
    if (toPar === -3) return "Albatross";
    if (toPar === 1) return "Bogey";
    if (toPar === 2) return "Double bogey";
    if (toPar === 3) return "Triple bogey";
    return `${Math.abs(toPar)} ${toPar < 0 ? "under" : "over"} par`;
}
const isBirdieOrBetter = (toPar)=>toPar < 0;
const isParOrBetter = (toPar)=>toPar <= 0;
const isBogeyOrWorse = (toPar)=>toPar > 0;
}),
"[project]/lib/leaderboard/sort.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Score determines placement. Holes completed only order players within the
 * same score group, placing the player farther through first.
 */ __turbopack_context__.s([
    "compareLeaderboardOrder",
    ()=>compareLeaderboardOrder
]);
function compareLeaderboardOrder(a, b) {
    const aThru = a.thru ?? a.played ?? 0;
    const bThru = b.thru ?? b.played ?? 0;
    return a.toPar - b.toPar || bThru - aThru || (a.gross ?? 0) - (b.gross ?? 0) || (a.player ?? "").localeCompare(b.player ?? "");
}
}),
"[project]/lib/live/activeSeason.ts [app-rsc] (ecmascript) <locals>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getActiveEdition",
    ()=>getActiveEdition,
    "getActiveSeasonYear",
    ()=>getActiveSeasonYear
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$seasonCalendarServer$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/live/seasonCalendarServer.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/supabase/server.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$seasonYears$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/live/seasonYears.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/editionScope.ts [app-rsc] (ecmascript)");
;
;
;
;
;
async function getActiveSeasonYear() {
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const { data, error } = await service.from("live_active_season").select("season_year").eq("id", true).single();
    if (error || !data) {
        console.warn("No active season is configured; using the default season.");
        return __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$seasonYears$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["SEASON_YEARS"][0];
    }
    if (data.season_year === 2034) return 2034;
    return (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$seasonCalendarServer$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getSeasonCalendar"])()).activeYear;
}
async function getActiveEdition() {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["maroonEdition"])(await getActiveSeasonYear());
}
}),
"[project]/lib/live/matchProfile.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "matchProfileScorecard",
    ()=>matchProfileScorecard,
    "profileMatch",
    ()=>profileMatch
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$viewerLocalTime$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/live/viewerLocalTime.ts [app-rsc] (ecmascript)");
;
function matchProfileScorecard(snapshot, id) {
    const box = snapshot.matchBoxes.find((match)=>match.id === id);
    if (!box) return null;
    const course = snapshot.courses[snapshot.roundCourses[box.session]];
    if (!course) return null;
    return {
        courseName: course.name,
        holes: [
            ...course.holes
        ].sort((a, b)=>a.number - b.number).map((hole)=>({
                number: hole.number,
                par: hole.par,
                yards: hole.yards,
                scores: Object.fromEntries([
                    ...box.maroonPlayers,
                    ...box.whitePlayers
                ].map((player)=>{
                    const score = snapshot.scores.get(`${player}:${box.session}:${hole.number}`)?.score;
                    return [
                        player,
                        score != null && score > 0 ? score : null
                    ];
                }))
            }))
    };
}
function profileMatch({ match, officialState: state, odds }) {
    const final = state?.status === "complete" || state?.status === "closed_out";
    return {
        id: match.id,
        day: match.round,
        session: "Morning",
        format: match.format,
        maroonPlayers: match.maroon_players,
        whitePlayers: match.white_players,
        maroonPts: final ? state.leader === "maroon" ? 1 : state.leader === "tie" ? 0.5 : 0 : 0,
        whitePts: final ? state.leader === "white" ? 1 : state.leader === "tie" ? 0.5 : 0 : 0,
        status: final ? "final" : state?.status === "live" ? "live" : "scheduled",
        thru: state?.thru,
        leader: state?.leader,
        margin: state?.margin,
        holesRemaining: 18 - (state?.thru ?? 0),
        teeTimeCst: match.tee_time && Number.isFinite(Date.parse(match.tee_time)) ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$viewerLocalTime$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["formatViewerLocalTeeTime"])(new Date(match.tee_time)) : undefined,
        maroonWinProbability: odds?.maroon_win_probability,
        whiteWinProbability: odds?.white_win_probability,
        tieProbability: odds?.tie_probability
    };
}
}),
"[project]/lib/live/officialMatchState.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "buildOfficialMatchState",
    ()=>buildOfficialMatchState
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$orchestration$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/live/orchestration.ts [app-rsc] (ecmascript)");
;
function buildOfficialMatchState(snapshot, box, now = new Date()) {
    const startedState = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$orchestration$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["effectiveMatchState"])(snapshot, box, now);
    const result = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$orchestration$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["matchBoxResult"])(snapshot, box);
    const thru = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$orchestration$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["matchBoxStartedThru"])(snapshot, box);
    const mathematicallyComplete = result.margin > result.holesRemaining || thru === 18;
    const officialResult = mathematicallyComplete ? result.leader : null;
    const status = mathematicallyComplete ? "complete" : startedState === "Live" ? "live" : "upcoming";
    return {
        status,
        thru: mathematicallyComplete ? 18 - result.holesRemaining : thru,
        maroonHoles: result.maroonHoles ?? 0,
        whiteHoles: result.whiteHoles ?? 0,
        leader: result.leader,
        margin: result.margin,
        mathematicallyComplete,
        officialResult
    };
}
}),
"[project]/lib/live/orchestration.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "canScoreStrokesFor",
    ()=>canScoreStrokesFor,
    "effectiveMatchState",
    ()=>effectiveMatchState,
    "holeComplete",
    ()=>holeComplete,
    "matchBoxPayload",
    ()=>matchBoxPayload,
    "matchBoxResult",
    ()=>matchBoxResult,
    "matchBoxStartedThru",
    ()=>matchBoxStartedThru,
    "matchIsScoreable",
    ()=>matchIsScoreable,
    "matchesPerSession",
    ()=>matchesPerSession,
    "playersPerTeamPerMatch",
    ()=>playersPerTeamPerMatch,
    "scoresAgree",
    ()=>scoresAgree,
    "sessionIsComplete",
    ()=>sessionIsComplete,
    "thruLabel",
    ()=>thruLabel,
    "validateMatchBox",
    ()=>validateMatchBox
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$types$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/live/types.ts [app-rsc] (ecmascript)");
;
const ROSTER_SIZE = 12; // 6 Maroon + 6 White — fixed roster size across formats
function matchesPerSession(format) {
    return format === "Singles" ? 6 : 3;
}
function playersPerTeamPerMatch(format) {
    return format === "Singles" ? 1 : 2;
}
function validateMatchBox(snapshot, matchBox) {
    const errors = [];
    const maxBoxes = matchesPerSession(matchBox.format);
    if (matchBox.matchNumber < 1 || matchBox.matchNumber > maxBoxes) {
        errors.push(`Match box must be between 1 and ${maxBoxes} for ${matchBox.format}.`);
    }
    const perTeam = playersPerTeamPerMatch(matchBox.format);
    if (matchBox.maroonPlayers.length !== perTeam) errors.push(`Pick exactly ${perTeam} Maroon player${perTeam === 1 ? "" : "s"}.`);
    if (matchBox.whitePlayers.length !== perTeam) errors.push(`Pick exactly ${perTeam} White player${perTeam === 1 ? "" : "s"}.`);
    for (const player of matchBox.maroonPlayers){
        if (snapshot.players[player]?.team !== "maroon") errors.push(`${player} is not on Team Maroon.`);
    }
    for (const player of matchBox.whitePlayers){
        if (snapshot.players[player]?.team !== "white") errors.push(`${player} is not on Team White.`);
    }
    const roundBoxes = snapshot.matchBoxes.filter((box)=>box.session === matchBox.session && box.matchNumber !== matchBox.matchNumber);
    const used = new Set(roundBoxes.flatMap((box)=>[
            ...box.maroonPlayers,
            ...box.whitePlayers
        ]));
    const duplicates = [
        ...matchBox.maroonPlayers,
        ...matchBox.whitePlayers
    ].filter((player)=>used.has(player));
    if (duplicates.length > 0) errors.push(`Players already assigned in this round: ${[
        ...new Set(duplicates)
    ].sort().join(", ")}.`);
    return errors;
}
function canScoreStrokesFor(matchBox, scorerSlug, targetSlugs) {
    const onMaroon = matchBox.maroonPlayers.includes(scorerSlug);
    const onWhite = matchBox.whitePlayers.includes(scorerSlug);
    if (!onMaroon && !onWhite) return false;
    const opposingSide = onMaroon ? matchBox.whitePlayers : matchBox.maroonPlayers;
    if (matchBox.format === "Foursome") {
        return targetSlugs.length === opposingSide.length && opposingSide.every((slug)=>targetSlugs.includes(slug));
    }
    const ownSide = onMaroon ? matchBox.maroonPlayers : matchBox.whitePlayers;
    const position = ownSide.indexOf(scorerSlug);
    const expectedTarget = opposingSide[position];
    return targetSlugs.length === 1 && targetSlugs[0] === expectedTarget;
}
function scoresAgree(officialScore, selfReportedScore) {
    return officialScore !== null && selfReportedScore !== null && officialScore === selfReportedScore;
}
function sessionIsComplete(snapshot, round, format) {
    const boxes = snapshot.matchBoxes.filter((box)=>box.session === round);
    if (boxes.length !== matchesPerSession(format)) return false;
    const players = boxes.flatMap((box)=>[
            ...box.maroonPlayers,
            ...box.whitePlayers
        ]);
    return players.length === ROSTER_SIZE && new Set(players).size === ROSTER_SIZE;
}
function effectiveMatchState(snapshot, matchBox, now) {
    if (matchBox.state === "Final") return "Final";
    if (matchBoxStartedThru(snapshot, matchBox) === 18) return "Final";
    if (!matchBox.started) return "Scheduled";
    const current = now ?? new Date();
    return current >= matchBox.teeTime ? "Live" : "Armed";
}
function matchBoxStartedThru(snapshot, matchBox) {
    let completed = 0;
    for(let hole = 1; hole <= 18; hole++){
        if (!holeComplete(snapshot, matchBox, hole)) break;
        completed = hole;
    }
    return completed;
}
function thruLabel(snapshot, matchBox) {
    const thru = matchBoxStartedThru(snapshot, matchBox);
    if (thru === 0) return "Thru";
    if (thru >= 18) return "Final";
    return `Thru ${thru}`;
}
function holeComplete(snapshot, matchBox, hole) {
    const players = [
        ...matchBox.maroonPlayers,
        ...matchBox.whitePlayers
    ];
    return players.every((player)=>{
        const score = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$types$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["readScore"])(snapshot, player, matchBox.session, hole);
        return score.score !== null && score.score > 0;
    });
}
function matchBoxResult(snapshot, matchBox) {
    const round = matchBox.session;
    let maroonHoles = 0;
    let whiteHoles = 0;
    let completed = 0;
    for(let hole = 1; hole <= 18; hole++){
        if (!holeComplete(snapshot, matchBox, hole)) break;
        completed = hole;
        const maroonBest = Math.min(...matchBox.maroonPlayers.map((player)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$types$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["readScore"])(snapshot, player, round, hole).score ?? 0));
        const whiteBest = Math.min(...matchBox.whitePlayers.map((player)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$types$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["readScore"])(snapshot, player, round, hole).score ?? 0));
        if (maroonBest < whiteBest) maroonHoles++;
        else if (whiteBest < maroonBest) whiteHoles++;
        // Scores after a match is won belong to the individual round, not its result.
        if (Math.abs(maroonHoles - whiteHoles) > 18 - completed) break;
    }
    const holesRemaining = 18 - completed;
    const margin = Math.abs(maroonHoles - whiteHoles);
    const leader = maroonHoles > whiteHoles ? "maroon" : whiteHoles > maroonHoles ? "white" : "tie";
    const matchClosed = completed === 18 || margin > holesRemaining;
    let maroonPts = 0;
    let whitePts = 0;
    if (matchClosed) {
        if (maroonHoles > whiteHoles) maroonPts = 1;
        else if (whiteHoles > maroonHoles) whitePts = 1;
        else {
            maroonPts = 0.5;
            whitePts = 0.5;
        }
    }
    return {
        maroonHoles,
        whiteHoles,
        maroonPts,
        whitePts,
        leader,
        margin,
        holesRemaining
    };
}
function matchIsScoreable(matchBox, now = new Date()) {
    return matchBox.started && matchBox.state !== "Final" && (matchBox.state === "Live" || now >= matchBox.teeTime);
}
function matchBoxPayload(snapshot, matchBox, now) {
    const state = effectiveMatchState(snapshot, matchBox, now);
    const result = matchBoxResult(snapshot, matchBox);
    return {
        id: matchBox.id,
        round: matchBox.session,
        boxNumber: matchBox.matchNumber,
        format: matchBox.format,
        teeTime: matchBox.teeTime.toISOString(),
        state,
        thru: state === "Scheduled" ? "" : thruLabel(snapshot, matchBox),
        maroonPlayers: matchBox.maroonPlayers,
        whitePlayers: matchBox.whitePlayers,
        ...result
    };
}
}),
"[project]/lib/live/playerProfile.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "playerProfilePayload",
    ()=>playerProfilePayload
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$scoring$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/live/scoring.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$officialMatchState$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/live/officialMatchState.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$matchProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/live/matchProfile.ts [app-rsc] (ecmascript)");
;
;
;
function playerProfilePayload(snapshot, player) {
    const team = snapshot.players[player]?.team;
    const rounds = [];
    for (const number of [
        ...new Set(snapshot.matchBoxes.filter((box)=>box.format !== "Foursome" && [
                ...box.maroonPlayers,
                ...box.whitePlayers
            ].includes(player)).map((box)=>box.session))
    ].sort((a, b)=>a - b)){
        const course = snapshot.courses[snapshot.roundCourses[number]];
        if (!course) continue;
        const holes = [
            ...course.holes
        ].sort((a, b)=>a.number - b.number).map((hole)=>{
            const value = snapshot.scores.get(`${player}:${number}:${hole.number}`);
            const score = value?.score != null && value.score > 0 ? value.score : 0;
            return {
                hole: hole.number,
                par: hole.par,
                yards: hole.yards,
                score,
                putts: value?.putts ?? 0,
                fir: hole.par === 3 || value?.fir == null ? "X" : Number(value.fir),
                gir: Number(value?.gir === true),
                diff: score > 0 ? score - hole.par : 0
            };
        });
        const played = holes.filter((hole)=>hole.score > 0);
        if (!played.length) continue;
        rounds.push({
            round: number,
            course: course.name,
            format: snapshot.matchBoxes.find((box)=>box.session === number)?.format,
            total: played.reduce((sum, hole)=>sum + hole.score, 0),
            toPar: played.reduce((sum, hole)=>sum + hole.diff, 0),
            putts: played.reduce((sum, hole)=>sum + hole.putts, 0),
            girHit: played.filter((hole)=>hole.gir === 1).length,
            girTotal: played.length,
            firHit: played.filter((hole)=>hole.fir === 1).length,
            firTotal: played.filter((hole)=>hole.fir !== "X").length,
            holes
        });
    }
    const scorecards = team ? [
        {
            player,
            team,
            rounds
        }
    ] : [];
    return {
        roster: {
            maroon: Object.keys(snapshot.players).filter((key)=>snapshot.players[key].team === "maroon"),
            white: Object.keys(snapshot.players).filter((key)=>snapshot.players[key].team === "white")
        },
        matches: snapshot.matchBoxes.filter((box)=>box.id).map((box)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$matchProfile$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["profileMatch"])({
                match: {
                    id: box.id,
                    season_year: box.seasonYear,
                    round: box.session,
                    format: box.format,
                    tee_time: box.teeTime.toISOString(),
                    maroon_players: box.maroonPlayers,
                    white_players: box.whitePlayers
                },
                officialState: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$officialMatchState$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["buildOfficialMatchState"])(snapshot, box),
                odds: null,
                oddsHistory: [],
                scorecard: null
            })),
        individualLeaderboard: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$scoring$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["leaderboard"])(snapshot).filter((entry)=>entry.played > 0).map(({ player, team, toPar })=>({
                player,
                team,
                toPar
            })),
        scorecards
    };
}
}),
"[project]/lib/live/scoring.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "leaderboard",
    ()=>leaderboard,
    "normalizeBool",
    ()=>normalizeBool,
    "playerRoundScores",
    ()=>playerRoundScores,
    "summarizePlayer",
    ()=>summarizePlayer,
    "teamTotals",
    ()=>teamTotals,
    "updateScore",
    ()=>updateScore
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$types$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/live/types.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$leaderboard$2f$sort$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/leaderboard/sort.ts [app-rsc] (ecmascript)");
;
;
function holeByNumber(holes) {
    return new Map(holes.map((hole)=>[
            hole.number,
            hole
        ]));
}
/**
 * Alt-shot (Foursome) rounds have one shared score per side, not a real
 * personal gross score — they count fully toward the team match result
 * (lib/live/orchestration.ts) but never toward an individual player's own
 * stats. Derives the round's format from its match boxes rather than
 * adding a new field to LiveTournamentSnapshot — a box's format always
 * equals its round's format (the plan's own long-standing invariant).
 */ function isIndividualStatsExcluded(snapshot, round) {
    return snapshot.matchBoxes.find((box)=>box.session === round)?.format === "Foursome";
}
function normalizeBool(value) {
    if (value === null || value === undefined || value === "") return null;
    if (typeof value === "boolean") return value;
    if (typeof value === "number") return value === 1;
    const text = String(value).trim().toLowerCase();
    if (text === "x" || text === "na" || text === "n/a") return null;
    return text === "1" || text === "true" || text === "yes" || text === "y";
}
function updateScore(snapshot, player, round, hole, score, putts, fir, gir) {
    const course = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$types$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["courseForRound"])(snapshot, round);
    const holeInfo = course ? holeByNumber(course.holes).get(hole) : undefined;
    const entry = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$types$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["scoreFor"])(snapshot, player, round, hole);
    entry.score = score;
    entry.putts = putts;
    entry.fir = holeInfo?.par === 3 ? null : normalizeBool(fir);
    entry.gir = normalizeBool(gir) ?? false;
    return entry;
}
function playerRoundScores(snapshot, player, round) {
    const course = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$types$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["courseForRound"])(snapshot, round);
    if (!course) return [];
    return course.holes.map((hole)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$types$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["scoreFor"])(snapshot, player, round, hole.number));
}
function summarizePlayer(snapshot, player, rounds) {
    const playerInfo = snapshot.players[player];
    if (!playerInfo) throw new Error(`Unknown player: ${player}`);
    const roundFilter = rounds ? new Set(rounds) : null;
    const played = [];
    for (const score of snapshot.scores.values()){
        if (score.player !== player) continue;
        if (score.score === null || score.score <= 0) continue;
        if (roundFilter && !roundFilter.has(score.round)) continue;
        if (isIndividualStatsExcluded(snapshot, score.round)) continue;
        played.push(score);
    }
    const parFor = (score)=>{
        const course = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$types$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["courseForRound"])(snapshot, score.round);
        const holeInfo = course ? holeByNumber(course.holes).get(score.hole) : undefined;
        return holeInfo?.par ?? 0;
    };
    const gross = played.reduce((sum, score)=>sum + (score.score ?? 0), 0);
    const par = played.reduce((sum, score)=>sum + parFor(score), 0);
    const putts = played.reduce((sum, score)=>sum + (score.putts ?? 0), 0);
    const firScores = played.filter((score)=>parFor(score) !== 3);
    const girScores = played;
    return {
        player,
        team: playerInfo.team,
        gross,
        par,
        toPar: gross - par,
        played: played.length,
        putts,
        firHit: firScores.filter((score)=>score.fir === true).length,
        firTotal: firScores.length,
        girHit: girScores.filter((score)=>score.gir === true).length,
        girTotal: girScores.length,
        birdieOrBetter: played.filter((score)=>(score.score ?? 0) <= parFor(score) - 1).length,
        doubleOrWorse: played.filter((score)=>(score.score ?? 0) >= parFor(score) + 2).length
    };
}
function leaderboard(snapshot, rounds) {
    const summaries = Object.keys(snapshot.players).map((player)=>summarizePlayer(snapshot, player, rounds));
    return summaries.sort(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$leaderboard$2f$sort$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["compareLeaderboardOrder"]);
}
function teamTotals(snapshot) {
    const totals = {
        maroon: 0,
        white: 0
    };
    for (const summary of leaderboard(snapshot)){
        totals[summary.team] += summary.toPar;
    }
    return totals;
}
}),
"[project]/lib/live/seasonCalendar.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "CALENDAR_TIMEZONE",
    ()=>CALENDAR_TIMEZONE,
    "OVERVIEW_YEARS",
    ()=>OVERVIEW_YEARS,
    "calendarDate",
    ()=>calendarDate,
    "resolveSeasonCalendar",
    ()=>resolveSeasonCalendar,
    "seasonYearStatus",
    ()=>seasonYearStatus,
    "upcomingSeasonYear",
    ()=>upcomingSeasonYear,
    "validCalendarDate",
    ()=>validCalendarDate
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$seasonYears$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/live/seasonYears.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$testSeason$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/live/testSeason.ts [app-rsc] (ecmascript)");
;
;
const OVERVIEW_YEARS = [
    2026,
    ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$seasonYears$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["SEASON_YEARS"]
];
const CALENDAR_TIMEZONE = "America/Chicago";
function upcomingSeasonYear(activeYear, endDate, today) {
    return endDate && validCalendarDate(endDate) && today > endDate && activeYear + 1 < __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$testSeason$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["TEST_SEASON_YEAR"] ? activeYear + 1 : null;
}
function seasonYearStatus(year, activeYear, upcomingYear, archivedYears) {
    if (year === __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$testSeason$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["TEST_SEASON_YEAR"]) return "Test season";
    if (year === activeYear) return "Active";
    if (year === upcomingYear) return "Upcoming";
    if (archivedYears.includes(year) || year < activeYear) return "Archived";
    return "Future";
}
function calendarDate(now = new Date()) {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: CALENDAR_TIMEZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(now);
}
function validCalendarDate(value) {
    return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}
function resolveSeasonCalendar(windows, fallback, today = calendarDate()) {
    const locked = windows.filter((row)=>row.locked && row.activeOn && row.passOn && row.year !== __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$testSeason$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["TEST_SEASON_YEAR"]).sort((a, b)=>a.year - b.year);
    const current = locked.find((row)=>row.activeOn <= today && today < row.passOn);
    const ended = locked.filter((row)=>row.passOn <= today);
    const successor = ended.at(-1)?.year;
    const firstFuture = locked.find((row)=>row.activeOn > today);
    const activeYear = current?.year ?? (successor !== undefined && successor + 1 < __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$testSeason$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["TEST_SEASON_YEAR"] ? successor + 1 : firstFuture ? firstFuture.year - 1 : fallback);
    const legacyArchivedYears = [
        2024,
        2025
    ];
    const archivedYears = [
        ...new Set([
            ...legacyArchivedYears.filter((year)=>year < activeYear),
            ...ended.map((row)=>row.year),
            ...windows.filter((row)=>row.archivedAt).map((row)=>row.year)
        ])
    ].filter((year)=>year !== activeYear).sort((a, b)=>a - b);
    return {
        windows,
        activeYear,
        archivedYears,
        scheduled: Boolean(locked.length || windows.some((row)=>row.archivedAt))
    };
}
}),
"[project]/lib/live/seasonCalendarServer.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getSeasonCalendar",
    ()=>getSeasonCalendar
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/supabase/server.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$seasonCalendar$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/live/seasonCalendar.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/index.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/editionScope.ts [app-rsc] (ecmascript)");
;
;
;
;
;
const getSeasonCalendar = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["cache"])(async ()=>{
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const sync = await service.rpc("sync_season_calendar");
    if (sync.error && ![
        "42883",
        "PGRST202"
    ].includes(sync.error.code)) {
        console.warn("Could not synchronize season calendar.", sync.error);
    }
    const [calendar, active] = await Promise.all([
        service.from("season_calendar").select("season_year, active_on, pass_on, locked, archived_at").order("season_year"),
        service.from("live_active_season").select("season_year").eq("id", true).maybeSingle()
    ]);
    if (calendar.error && ![
        "42P01",
        "PGRST205"
    ].includes(calendar.error.code)) {
        console.warn("Could not read season calendar.", calendar.error);
    }
    const windows = (sync.error || calendar.error ? [] : calendar.data ?? []).map((row)=>({
            year: row.season_year,
            activeOn: row.active_on,
            passOn: row.pass_on,
            locked: row.locked,
            archivedAt: row.archived_at
        }));
    const resolved = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$seasonCalendar$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["resolveSeasonCalendar"])(windows, active.data?.season_year ?? 2027);
    const { data: tournament, error: tournamentError } = await service.from("live_tournament_settings").select("end_date, timezone").match((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["editionFilter"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$editionScope$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["maroonEdition"])(resolved.activeYear))).maybeSingle();
    if (tournamentError) console.warn("Could not read the active tournament end date.");
    const endDate = tournament?.end_date ?? __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["pastTournaments"].find((row)=>row.year === resolved.activeYear)?.endDate ?? null;
    const timezone = tournament?.timezone ?? "America/Los_Angeles";
    const today = new Intl.DateTimeFormat("en-CA", {
        timeZone: timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(new Date());
    const upcomingYear = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$seasonCalendar$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["upcomingSeasonYear"])(resolved.activeYear, endDate, today);
    return {
        ...resolved,
        upcomingYear,
        available: !calendar.error && !sync.error,
        manualYear: active.data?.season_year ?? 2027
    };
});
}),
"[project]/lib/live/seasonYears.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SEASON_YEARS",
    ()=>SEASON_YEARS,
    "isValidSeasonYear",
    ()=>isValidSeasonYear
]);
const SEASON_YEARS = [
    2027,
    2028,
    2029,
    2030,
    2031,
    2032,
    2033,
    2034
];
function isValidSeasonYear(value) {
    return typeof value === "number" && Number.isInteger(value) && SEASON_YEARS.includes(value);
}
}),
"[project]/lib/live/testSeason.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * 2034 is reserved for end-to-end rehearsal. It deliberately uses the same
 * application workflow as a real tournament, but its archive rows are never
 * included in normal Career Stats or real-season odds calculations.
 */ __turbopack_context__.s([
    "DEFAULT_REAL_SEASON_YEAR",
    ()=>DEFAULT_REAL_SEASON_YEAR,
    "TEST_SEASON_YEAR",
    ()=>TEST_SEASON_YEAR,
    "isTestSeason",
    ()=>isTestSeason
]);
const TEST_SEASON_YEAR = 2034;
const DEFAULT_REAL_SEASON_YEAR = 2027;
function isTestSeason(year) {
    return year === TEST_SEASON_YEAR;
}
}),
"[project]/lib/live/types.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

// lib/live/types.ts
__turbopack_context__.s([
    "courseForRound",
    ()=>courseForRound,
    "readScore",
    ()=>readScore,
    "scoreFor",
    ()=>scoreFor,
    "scoreKey",
    ()=>scoreKey
]);
function scoreKey(player, round, hole) {
    return `${player}:${round}:${hole}`;
}
function scoreFor(snapshot, player, round, hole) {
    const key = scoreKey(player, round, hole);
    const existing = snapshot.scores.get(key);
    if (existing) return existing;
    const blank = {
        seasonYear: 0,
        player,
        round,
        hole,
        score: null,
        putts: null,
        fir: null,
        gir: null,
        hostEdited: false
    };
    snapshot.scores.set(key, blank);
    return blank;
}
function readScore(snapshot, player, round, hole) {
    const key = scoreKey(player, round, hole);
    return snapshot.scores.get(key) ?? {
        seasonYear: 0,
        player,
        round,
        hole,
        score: null,
        putts: null,
        fir: null,
        gir: null,
        hostEdited: false
    };
}
function courseForRound(snapshot, round) {
    const courseId = snapshot.roundCourses[round];
    if (courseId && snapshot.courses[courseId]) return snapshot.courses[courseId];
    const first = Object.values(snapshot.courses)[0];
    return first ?? null;
}
}),
"[project]/lib/live/viewerLocalTime.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Formats an absolute instant in whoever is running this code's own local
 * timezone — deliberately passes NO explicit `timeZone` option, which is
 * what makes `toLocaleTimeString` default to the runtime's local zone. Only
 * ever call this from a "use client" component after the component has
 * mounted in a real browser; calling it during server-side rendering
 * formats in the SERVER's zone, not the visitor's, which defeats the point.
 */ __turbopack_context__.s([
    "formatViewerLocalTeeTime",
    ()=>formatViewerLocalTeeTime
]);
function formatViewerLocalTeeTime(date) {
    return date.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        timeZoneName: "short"
    });
}
}),
"[project]/lib/platform/editionScope.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Which tournament (and which year of it) a piece of code is working on
 * (THE_MAROON_PRODUCT_SPEC.md §16, step C3).
 *
 * Every query against a live table goes through editionFilter/
 * editionColumns so the switch from year-keyed to edition-keyed rows (C4)
 * happens here, in one place. Until C4, the live tables can only hold The
 * Maroon Tournament's rows, so these helpers refuse any other tournament
 * rather than quietly reading or writing The Maroon's data.
 *
 * Safe for Client Components: no server imports.
 */ /** Slug of the founding tournament (tournaments.slug in platform_foundation.sql). */ __turbopack_context__.s([
    "EditionNotLiveError",
    ()=>EditionNotLiveError,
    "MAROON_TOURNAMENT_SLUG",
    ()=>MAROON_TOURNAMENT_SLUG,
    "assertLiveTablesReady",
    ()=>assertLiveTablesReady,
    "editionColumns",
    ()=>editionColumns,
    "editionFilter",
    ()=>editionFilter,
    "editionRealtimeFilter",
    ()=>editionRealtimeFilter,
    "editionYearParam",
    ()=>editionYearParam,
    "isMaroon",
    ()=>isMaroon,
    "maroonEdition",
    ()=>maroonEdition,
    "maroonTournament",
    ()=>maroonTournament,
    "withYear",
    ()=>withYear
]);
const MAROON_TOURNAMENT_SLUG = "the-maroon-tournament";
class EditionNotLiveError extends Error {
    constructor(tournamentSlug){
        super(`Live scoring isn't available for "${tournamentSlug}" yet.`);
        this.name = "EditionNotLiveError";
    }
}
function maroonTournament() {
    return {
        tournamentSlug: MAROON_TOURNAMENT_SLUG
    };
}
function maroonEdition(seasonYear) {
    if (!Number.isInteger(seasonYear)) throw new TypeError(`Invalid season year: ${seasonYear}`);
    return {
        tournamentSlug: MAROON_TOURNAMENT_SLUG,
        seasonYear
    };
}
function isMaroon(scope) {
    return scope.tournamentSlug === MAROON_TOURNAMENT_SLUG;
}
function assertLiveTablesReady(scope) {
    if (!isMaroon(scope)) throw new EditionNotLiveError(scope.tournamentSlug);
}
function editionFilter(scope) {
    assertLiveTablesReady(scope);
    return {
        season_year: scope.seasonYear
    };
}
function editionColumns(scope) {
    assertLiveTablesReady(scope);
    return {
        season_year: scope.seasonYear
    };
}
function editionRealtimeFilter(scope) {
    assertLiveTablesReady(scope);
    return `season_year=eq.${scope.seasonYear}`;
}
function editionYearParam(scope) {
    assertLiveTablesReady(scope);
    return scope.seasonYear;
}
function withYear(scope, seasonYear) {
    if (!Number.isInteger(seasonYear)) throw new TypeError(`Invalid season year: ${seasonYear}`);
    return {
        tournamentSlug: scope.tournamentSlug,
        seasonYear
    };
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
"[project]/lib/supabase/server.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "createSupabaseServerClient",
    ()=>createSupabaseServerClient,
    "createSupabaseServiceRoleClient",
    ()=>createSupabaseServiceRoleClient
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$headers$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/headers.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$ssr$2f$dist$2f$module$2f$createServerClient$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@supabase/ssr/dist/module/createServerClient.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$supabase$2d$js$2f$dist$2f$index$2e$mjs__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/@supabase/supabase-js/dist/index.mjs [app-rsc] (ecmascript) <locals>");
;
;
;
async function createSupabaseServerClient() {
    const cookieStore = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$headers$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["cookies"])();
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$ssr$2f$dist$2f$module$2f$createServerClient$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createServerClient"])(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, {
        cookies: {
            getAll () {
                return cookieStore.getAll();
            },
            setAll (cookiesToSet) {
                try {
                    cookiesToSet.forEach(({ name, value, options })=>cookieStore.set(name, value, options));
                } catch  {
                // Called from a Server Component — middleware.ts handles refresh instead.
                }
            }
        }
    });
}
function createSupabaseServiceRoleClient() {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$supabase$2d$js$2f$dist$2f$index$2e$mjs__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__["createClient"])(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
        auth: {
            autoRefreshToken: false,
            persistSession: false
        }
    });
}
}),
"[project]/lib/website/settings.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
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
"[project]/lib/website/settingsServer.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getRequestWebsiteSection",
    ()=>getRequestWebsiteSection,
    "getWebsiteSettings",
    ()=>getWebsiteSettings
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$headers$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/headers.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/supabase/server.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$website$2f$settings$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/website/settings.ts [app-rsc] (ecmascript)");
;
;
;
;
const getWebsiteSettings = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["cache"])(async ()=>{
    const service = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
    const { data, error } = await service.from("website_section_settings").select("section, season_year");
    const settings = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$website$2f$settings$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["emptyWebsiteSettings"])();
    for (const row of data ?? []){
        if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$website$2f$settings$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["isWebsiteSection"])(row.section) && (row.season_year === null || (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$website$2f$settings$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["isDisplayYear"])(row.season_year))) {
            settings[row.section] = row.season_year;
        }
    }
    // Existing sites retain their calendar behavior until the migration is installed.
    return {
        settings,
        available: !error
    };
});
async function getRequestWebsiteSection() {
    const value = (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$headers$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["headers"])()).get("x-mm-website-section");
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$website$2f$settings$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["isCatalogScope"])(value) ? value : "home";
}
}),
];

//# sourceMappingURL=_1qh1q9h._.js.map