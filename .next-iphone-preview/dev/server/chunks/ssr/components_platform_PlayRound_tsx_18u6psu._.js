module.exports = [
"[project]/components/platform/PlayRound.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "HolePicks",
    ()=>HolePicks,
    "PlayRound",
    ()=>PlayRound,
    "Standings",
    ()=>Standings
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$DatePicker$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/platform/DatePicker.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$left$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowLeft$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/arrow-left.mjs [app-ssr] (ecmascript) <export default as ArrowLeft>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$right$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowRight$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/arrow-right.mjs [app-ssr] (ecmascript) <export default as ArrowRight>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/x.mjs [app-ssr] (ecmascript) <export default as X>");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$ExploreCourseSearch$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/platform/ExploreCourseSearch.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/platform/GolfTripScoring.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripActionSheet$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/platform/GolfTripActionSheet.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripGames$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/components/platform/GolfTripGames.module.css [app-ssr] (css module)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$personalRound$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/personalRound.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/roundGames.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/components/platform/PlayRound.module.css [app-ssr] (css module)");
"use client";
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
/** The round in progress, kept on this phone so a refresh or closed app doesn't lose it. `sharedId` = an invite round in the database. */ const STORAGE_KEY = "maroonPersonalRound";
const MAX_INVITES = 4;
/** How often every phone in a shared round checks for the others' scores. */ const POLL_MS = 4000;
const today = ()=>new Date().toLocaleDateString("en-CA");
const parse = (text)=>{
    try {
        return JSON.parse(text ?? "null");
    } catch  {
        return null;
    }
};
const storedText = ()=>{
    try {
        return localStorage.getItem(STORAGE_KEY);
    } catch  {
        return null;
    }
};
const read = ()=>parse(storedText());
const subscribeNever = ()=>()=>{};
const write = (value)=>{
    try {
        if (value) localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
        else localStorage.removeItem(STORAGE_KEY);
    } catch  {}
};
/** Saves part of the round in progress, keeping whatever else is already saved. */ const update = (base, part)=>write({
        ...read() ?? base,
        ...part
    });
const firstName = (name)=>name.trim().split(/\s+/)[0] || name;
const handicapValue = (text)=>{
    const n = Number.parseFloat(text);
    return Number.isFinite(n) && n >= -10 && n <= 54 ? n : null;
};
const holesLabel = (holes)=>holes === "18" ? "18 holes" : holes === "front" ? "Front 9" : "Back 9";
/** "2–5 players", "2 or 4 players", "5 players". */ const playersLabel = (sizes)=>sizes.length === 1 ? `${sizes[0]} players` : sizes.every((n, i)=>i === 0 || n === sizes[i - 1] + 1) ? `${sizes[0]}–${sizes.at(-1)} players` : `${sizes.slice(0, -1).join(", ")} or ${sizes.at(-1)} players`;
/** The game picker's groups, as in the trip's New game sheet. */ const GAME_GROUPS = [
    {
        title: "Points games",
        ids: [
            "skins",
            "wolf",
            "daytona",
            "vegas",
            "sixes",
            "nines",
            "bbb",
            "stableford"
        ]
    },
    {
        title: "Match & stroke play",
        ids: [
            "stroke",
            "match",
            "nassau",
            "bestball",
            "snake"
        ]
    },
    {
        title: "Team formats (don't count toward handicap)",
        ids: [
            "scramble",
            "shamble",
            "alternate",
            "chapman"
        ]
    }
];
const post = (url, body)=>fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
    }).then(async (r)=>({
            ...await r.json().catch(()=>({})),
            ok: r.ok
        })).catch(()=>({
            ok: false,
            code: "offline"
        }));
const sharedUrl = (id)=>`/api/rounds/shared/${encodeURIComponent(id)}`;
/** Scorecards players built on courses with none on file, by course ref, so the next round there starts with those pars. */ const BUILT_KEY = "maroonBuiltCourses";
const builtPars = (ref)=>{
    try {
        return JSON.parse(localStorage.getItem(BUILT_KEY) ?? "{}")[ref];
    } catch  {
        return undefined;
    }
};
const saveBuiltPars = (ref, par)=>{
    try {
        localStorage.setItem(BUILT_KEY, JSON.stringify({
            ...JSON.parse(localStorage.getItem(BUILT_KEY) ?? "{}"),
            [ref]: par
        }));
    } catch  {}
};
const withPar = (setup, hole, value)=>({
        ...setup,
        course: {
            ...setup.course,
            par: setup.course.par.map((p, h)=>h === hole ? value : p)
        }
    });
function PlayRound({ openRound }) {
    // A round in progress on this phone (undefined while rendering on the server); starting / discarding overrides it.
    const stored = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useSyncExternalStore"])(subscribeNever, storedText, ()=>undefined);
    const [override, setRound] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(undefined);
    const [picked, setPicked] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    if (stored === undefined) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].page
    }, void 0, false, {
        fileName: "[project]/components/platform/PlayRound.tsx",
        lineNumber: 68,
        columnNumber: 36
    }, this);
    const round = override !== undefined ? override : parse(stored);
    const header = /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].header,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                href: "/",
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].back,
                "aria-label": "Back to Play",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$left$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowLeft$3e$__["ArrowLeft"], {
                    size: 18,
                    "aria-hidden": "true"
                }, void 0, false, {
                    fileName: "[project]/components/platform/PlayRound.tsx",
                    lineNumber: 70,
                    columnNumber: 117
                }, this)
            }, void 0, false, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 70,
                columnNumber: 52
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].kicker,
                children: "Play a round"
            }, void 0, false, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 70,
                columnNumber: 166
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/PlayRound.tsx",
        lineNumber: 70,
        columnNumber: 18
    }, this);
    const open = (next)=>{
        write(next);
        setRound(next);
    };
    // Joining from an invite (or another phone): load that shared round onto this phone.
    if (openRound && round?.sharedId !== openRound) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(OpenShared, {
        id: openRound,
        header: header,
        onOpen: open
    }, void 0, false, {
        fileName: "[project]/components/platform/PlayRound.tsx",
        lineNumber: 73,
        columnNumber: 58
    }, this);
    // An unfinished round from earlier: ask before going back into it.
    if (round && override === undefined && !openRound) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].page,
        children: [
            header,
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].panel,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].title,
                        children: "Unfinished round"
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 78,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].place,
                        children: [
                            round.setup.course.name,
                            " · started ",
                            new Date(round.openedAt ?? round.startedAt).toLocaleDateString(undefined, {
                                month: "short",
                                day: "numeric"
                            }),
                            round.sharedId ? " · with friends" : ""
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 79,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].saved,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].primary,
                                onClick: ()=>setRound(round),
                                children: [
                                    "Pick up where I left off ",
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$right$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowRight$3e$__["ArrowRight"], {
                                        size: 16,
                                        "aria-hidden": "true"
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 81,
                                        columnNumber: 115
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 81,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].secondary,
                                onClick: ()=>{
                                    if (window.confirm(round.sharedId ? "Start a new round? You'll leave the round with friends on this phone." : "Start a new round? The unfinished round will be deleted.")) {
                                        write(null);
                                        setRound(null);
                                    }
                                },
                                children: "Start a new round"
                            }, void 0, false, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 82,
                                columnNumber: 9
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 80,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 77,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/PlayRound.tsx",
        lineNumber: 75,
        columnNumber: 61
    }, this);
    const leave = ()=>{
        write(null);
        setRound(null);
        setPicked(null);
    };
    if (round?.sharedId) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SharedPlayStep, {
        saved: round,
        onLeave: leave
    }, void 0, false, {
        fileName: "[project]/components/platform/PlayRound.tsx",
        lineNumber: 87,
        columnNumber: 31
    }, this);
    if (round) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PlayStep, {
        saved: round,
        onDiscard: leave
    }, void 0, false, {
        fileName: "[project]/components/platform/PlayRound.tsx",
        lineNumber: 88,
        columnNumber: 21
    }, this);
    if (picked) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SetupStep, {
        picked: picked,
        onBack: ()=>setPicked(null),
        onStart: open
    }, void 0, false, {
        fileName: "[project]/components/platform/PlayRound.tsx",
        lineNumber: 89,
        columnNumber: 22
    }, this);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].page,
        children: [
            header,
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(LiveRoundBanner, {}, void 0, false, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 92,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].search,
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$ExploreCourseSearch$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ExploreCourseSearch"], {
                    onPick: setPicked,
                    kicker: "Step 1 · Course",
                    title: "Where are you playing?"
                }, void 0, false, {
                    fileName: "[project]/components/platform/PlayRound.tsx",
                    lineNumber: 93,
                    columnNumber: 36
                }, this)
            }, void 0, false, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 93,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/PlayRound.tsx",
        lineNumber: 90,
        columnNumber: 10
    }, this);
}
/** A live round with friends on another phone (or this one after a cleared browser): offer to rejoin it here. */ function LiveRoundBanner() {
    const [id, setId] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        fetch("/api/rounds/shared", {
            cache: "no-store"
        }).then((r)=>r.json()).then((body)=>setId(body.ok && body.id ? body.id : null)).catch(()=>{});
    }, []);
    if (!id) return null;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].panel,
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
            href: `/rounds/new?round=${id}`,
            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].banner,
            children: [
                "You have a round with friends in progress. ",
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                    children: [
                        "Rejoin ",
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$right$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowRight$3e$__["ArrowRight"], {
                            size: 14,
                            "aria-hidden": "true"
                        }, void 0, false, {
                            fileName: "[project]/components/platform/PlayRound.tsx",
                            lineNumber: 105,
                            columnNumber: 158
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/platform/PlayRound.tsx",
                    lineNumber: 105,
                    columnNumber: 148
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/components/platform/PlayRound.tsx",
            lineNumber: 105,
            columnNumber: 40
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/platform/PlayRound.tsx",
        lineNumber: 105,
        columnNumber: 10
    }, this);
}
function OpenShared({ id, header, onOpen }) {
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const opened = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(false);
    const openRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(onOpen);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        openRef.current = onOpen;
    }, [
        onOpen
    ]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        fetch(sharedUrl(id), {
            cache: "no-store"
        }).then((r)=>r.json()).then((body)=>{
            if (body.ok && body.round) {
                if (!opened.current) {
                    opened.current = true;
                    openRef.current({
                        setup: body.round.setup,
                        startedAt: body.round.id,
                        sharedId: body.round.id,
                        openedAt: body.round.startedAt
                    });
                }
                return;
            }
            setError(body.code === "not_in_round" ? "You're not in this round (the invite may have been cancelled)." : "Couldn't open the round. Try again in a moment.");
        }).catch(()=>setError("No connection. Try again when you're back online."));
    }, [
        id
    ]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].page,
        children: [
            header,
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].panel,
                children: error ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].error,
                            role: "alert",
                            children: error
                        }, void 0, false, {
                            fileName: "[project]/components/platform/PlayRound.tsx",
                            lineNumber: 123,
                            columnNumber: 16
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                            href: "/",
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].secondary,
                            children: "Back to Play"
                        }, void 0, false, {
                            fileName: "[project]/components/platform/PlayRound.tsx",
                            lineNumber: 123,
                            columnNumber: 68
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/platform/PlayRound.tsx",
                    lineNumber: 123,
                    columnNumber: 14
                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].note,
                    children: "Opening the round…"
                }, void 0, false, {
                    fileName: "[project]/components/platform/PlayRound.tsx",
                    lineNumber: 123,
                    columnNumber: 137
                }, this)
            }, void 0, false, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 122,
                columnNumber: 48
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/PlayRound.tsx",
        lineNumber: 122,
        columnNumber: 10
    }, this);
}
function SetupStep({ picked, onBack, onStart }) {
    const [course, setCourse] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [tee, setTee] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(0);
    const [holes, setHoles] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("18");
    const [stats, setStats] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(true);
    const [countForHandicap, setCount] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(true);
    const [datePlayed, setDate] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(today);
    const [players, setPlayers] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])([]);
    const [myHandicap, setMyHandicap] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const [gameId, setGameId] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const [net, setNet] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [birdiesDouble, setBirdiesDouble] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [teams, setTeams] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])([]);
    const [pickingGame, setPickingGame] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [starting, setStarting] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [startError, setStartError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [rating, setRating] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const [slope, setSlope] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        const controller = new AbortController();
        fetch(`/api/rounds/course/${encodeURIComponent(picked.ref)}`, {
            signal: controller.signal
        }).then((response)=>response.json()).then((body)=>body.ok && body.course ? setCourse(body.course) : setError(body.code === "no_scorecard" ? "This course doesn't have a scorecard on file yet." : "Couldn't load this course's scorecard right now.")).catch((e)=>{
            if (e.name !== "AbortError") setError("Couldn't reach the course. Check your connection.");
        });
        return ()=>controller.abort();
    }, [
        picked.ref
    ]);
    // A built scorecard has no tees on file: an optional rating / slope from the course's own card lets the round count.
    const ratingValue = Number.parseFloat(rating), slopeValue = Number.parseInt(slope, 10);
    const customTee = ratingValue >= 20 && ratingValue <= 90 && slopeValue >= 55 && slopeValue <= 155 ? {
        name: "From the scorecard",
        rating: ratingValue,
        slope: slopeValue
    } : null;
    const chosenTee = course?.custom ? customTee : course?.tees[tee] ?? null;
    const rated = chosenTee?.rating != null && chosenTee.slope != null;
    const size = players.length + 1;
    const def = gameId ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["gameDef"])(gameId) : null;
    // A game can be picked first; Start waits until the group is the right size for it.
    const fits = !def || def.players.includes(size);
    const needed = def && !fits ? def.players.find((n)=>n > size) ?? null : null;
    const teamOf = (i)=>teams[i] ?? (i < size / 2 ? 0 : 1);
    const teamFormat = def?.teamFormat ?? false;
    const names = [
        "You",
        ...players.map((p)=>p.name)
    ];
    const handicapNote = !countForHandicap ? "Practice round: saved, not counted" : teamFormat ? "Team formats can't count toward a handicap" : !rated ? course?.custom ? "Add the course rating and slope above for it to count" : "This tee has no rating, so it won't count" : holes !== "18" ? "9-hole rounds are saved but don't count yet" : "Counts once you submit";
    async function start() {
        if (!course || !fits) return;
        const game = def ? {
            id: def.id,
            net: net && !def.teamFormat,
            birdiesDouble: def.points && birdiesDouble,
            ...def.teams ? {
                teams: names.map((_, i)=>teamOf(i))
            } : {}
        } : null;
        const setup = {
            course,
            tee: chosenTee,
            holes,
            stats,
            countForHandicap: countForHandicap && !teamFormat,
            datePlayed,
            players,
            myHandicap: handicapValue(myHandicap),
            game
        };
        if (!players.length) {
            onStart({
                setup,
                startedAt: new Date().toISOString()
            });
            return;
        }
        // With invites, the round is created in the database so everyone can join it.
        setStarting(true);
        setStartError(null);
        const result = await post("/api/rounds/shared", {
            setup,
            invites: players.map((p)=>p.profileId)
        });
        setStarting(false);
        if (result.ok && result.id) {
            onStart({
                setup,
                startedAt: result.id,
                sharedId: result.id,
                openedAt: new Date().toISOString()
            });
            return;
        }
        setStartError(result.code === "not_installed" ? "Inviting players needs the shared rounds database set up first (supabase/shared_rounds.sql). Remove the invites to play on your own." : result.message ?? "Couldn't start the round. Try again.");
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].page,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].header,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].back,
                        onClick: onBack,
                        "aria-label": "Pick a different course",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$left$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowLeft$3e$__["ArrowLeft"], {
                            size: 18,
                            "aria-hidden": "true"
                        }, void 0, false, {
                            fileName: "[project]/components/platform/PlayRound.tsx",
                            lineNumber: 186,
                            columnNumber: 139
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 186,
                        columnNumber: 39
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].kicker,
                        children: "Round setup"
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 186,
                        columnNumber: 190
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 186,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].panel,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].title,
                        children: picked.name
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 188,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].place,
                        children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$ExploreCourseSearch$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["place"])(picked)
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 189,
                        columnNumber: 7
                    }, this),
                    error ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].saved,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].note,
                                children: error
                            }, void 0, false, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 191,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].primary,
                                onClick: ()=>{
                                    setCourse((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$personalRound$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["customCourse"])(picked.ref, picked.name, (0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$ExploreCourseSearch$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["place"])(picked), builtPars(picked.ref)));
                                    setError(null);
                                },
                                children: [
                                    "Build the scorecard as I play ",
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$right$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowRight$3e$__["ArrowRight"], {
                                        size: 16,
                                        "aria-hidden": "true"
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 192,
                                        columnNumber: 212
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 192,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].blurb,
                                children: "Every hole starts at par 4. Tap Par on the scoring screen to change it as you go."
                            }, void 0, false, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 193,
                                columnNumber: 9
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 190,
                        columnNumber: 16
                    }, this) : !course ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].note,
                        children: "Loading the scorecard…"
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 194,
                        columnNumber: 26
                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].form,
                        onSubmit: (event)=>{
                            event.preventDefault();
                            void start();
                        },
                        children: [
                            course.custom ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].field,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: "Building this scorecard"
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 195,
                                        columnNumber: 56
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].blurb,
                                        children: [
                                            course.par.some((p)=>p !== 4) ? "Pars from your last round here. " : "Every hole starts at par 4. ",
                                            "Tap Par on the scoring screen to change a hole."
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 196,
                                        columnNumber: 11
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].ratingRow,
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                        children: "Course rating"
                                                    }, void 0, false, {
                                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                                        lineNumber: 198,
                                                        columnNumber: 20
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                        inputMode: "decimal",
                                                        placeholder: "e.g. 71.2",
                                                        value: rating,
                                                        onChange: (event)=>setRating(event.target.value)
                                                    }, void 0, false, {
                                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                                        lineNumber: 198,
                                                        columnNumber: 46
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/components/platform/PlayRound.tsx",
                                                lineNumber: 198,
                                                columnNumber: 13
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                        children: "Slope"
                                                    }, void 0, false, {
                                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                                        lineNumber: 199,
                                                        columnNumber: 20
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                        inputMode: "numeric",
                                                        placeholder: "e.g. 125",
                                                        value: slope,
                                                        onChange: (event)=>setSlope(event.target.value)
                                                    }, void 0, false, {
                                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                                        lineNumber: 199,
                                                        columnNumber: 38
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/components/platform/PlayRound.tsx",
                                                lineNumber: 199,
                                                columnNumber: 13
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 197,
                                        columnNumber: 11
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].blurb,
                                        children: "Optional, from the tee box on the course's scorecard. Without them the round is saved but doesn't count toward your handicap."
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 201,
                                        columnNumber: 11
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 195,
                                columnNumber: 26
                            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].field,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: "Tee box"
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 202,
                                        columnNumber: 50
                                    }, this),
                                    course.tees.length ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
                                        value: tee,
                                        onChange: (event)=>setTee(Number(event.target.value)),
                                        children: course.tees.map((t, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                value: i,
                                                children: [
                                                    t.name,
                                                    t.rating != null && t.slope != null ? ` · ${t.rating} / ${t.slope}` : " · no rating"
                                                ]
                                            }, i, true, {
                                                fileName: "[project]/components/platform/PlayRound.tsx",
                                                lineNumber: 204,
                                                columnNumber: 40
                                            }, this))
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 203,
                                        columnNumber: 33
                                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].note,
                                        children: "No tee boxes listed for this course."
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 205,
                                        columnNumber: 23
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 202,
                                columnNumber: 18
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("fieldset", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].field,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("legend", {
                                        children: "Holes"
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 207,
                                        columnNumber: 44
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].choices,
                                        children: [
                                            [
                                                "18",
                                                "18 holes"
                                            ],
                                            [
                                                "front",
                                                "Front 9"
                                            ],
                                            [
                                                "back",
                                                "Back 9"
                                            ]
                                        ].map(([value, label])=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                type: "button",
                                                "aria-pressed": holes === value,
                                                onClick: ()=>setHoles(value),
                                                children: label
                                            }, value, false, {
                                                fileName: "[project]/components/platform/PlayRound.tsx",
                                                lineNumber: 209,
                                                columnNumber: 13
                                            }, this))
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 208,
                                        columnNumber: 11
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 207,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("fieldset", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].field,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("legend", {
                                        children: "Who's playing?"
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 212,
                                        columnNumber: 44
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].players,
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                        children: [
                                                            "You",
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("small", {
                                                                children: "Host"
                                                            }, void 0, false, {
                                                                fileName: "[project]/components/platform/PlayRound.tsx",
                                                                lineNumber: 214,
                                                                columnNumber: 26
                                                            }, this)
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                                        lineNumber: 214,
                                                        columnNumber: 17
                                                    }, this),
                                                    def && net && !teamFormat && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(HandicapInput, {
                                                        value: myHandicap,
                                                        onChange: setMyHandicap,
                                                        label: "Your handicap"
                                                    }, void 0, false, {
                                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                                        lineNumber: 214,
                                                        columnNumber: 82
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/components/platform/PlayRound.tsx",
                                                lineNumber: 214,
                                                columnNumber: 13
                                            }, this),
                                            players.map((player, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                                    children: [
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            children: [
                                                                player.name,
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("small", {
                                                                    children: "Will be invited"
                                                                }, void 0, false, {
                                                                    fileName: "[project]/components/platform/PlayRound.tsx",
                                                                    lineNumber: 216,
                                                                    columnNumber: 34
                                                                }, this)
                                                            ]
                                                        }, void 0, true, {
                                                            fileName: "[project]/components/platform/PlayRound.tsx",
                                                            lineNumber: 216,
                                                            columnNumber: 15
                                                        }, this),
                                                        def && net && !teamFormat && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(HandicapInput, {
                                                            value: player.handicap?.toString() ?? "",
                                                            onChange: (text)=>setPlayers((all)=>all.map((p, j)=>j === i ? {
                                                                            ...p,
                                                                            handicap: handicapValue(text)
                                                                        } : p)),
                                                            label: `${player.name}'s handicap`
                                                        }, void 0, false, {
                                                            fileName: "[project]/components/platform/PlayRound.tsx",
                                                            lineNumber: 217,
                                                            columnNumber: 45
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                            type: "button",
                                                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].remove,
                                                            "aria-label": `Don't invite ${player.name}`,
                                                            onClick: ()=>{
                                                                setPlayers((all)=>all.filter((_, j)=>j !== i));
                                                                setTeams([]);
                                                            },
                                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__["X"], {
                                                                size: 16,
                                                                "aria-hidden": "true"
                                                            }, void 0, false, {
                                                                fileName: "[project]/components/platform/PlayRound.tsx",
                                                                lineNumber: 218,
                                                                columnNumber: 192
                                                            }, this)
                                                        }, void 0, false, {
                                                            fileName: "[project]/components/platform/PlayRound.tsx",
                                                            lineNumber: 218,
                                                            columnNumber: 15
                                                        }, this)
                                                    ]
                                                }, player.profileId ?? i, true, {
                                                    fileName: "[project]/components/platform/PlayRound.tsx",
                                                    lineNumber: 215,
                                                    columnNumber: 41
                                                }, this))
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 213,
                                        columnNumber: 11
                                    }, this),
                                    players.length < MAX_INVITES && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(InvitePlayer, {
                                        taken: players.flatMap((p)=>p.profileId ? [
                                                p.profileId
                                            ] : []),
                                        onInvite: (player)=>{
                                            setPlayers((all)=>[
                                                    ...all,
                                                    player
                                                ]);
                                            setTeams([]);
                                        }
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 221,
                                        columnNumber: 44
                                    }, this),
                                    players.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].blurb,
                                        children: "Invites go out when you start. Players can join any time during the round."
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 222,
                                        columnNumber: 34
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 212,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("fieldset", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].field,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("legend", {
                                        children: "Game"
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 225,
                                        columnNumber: 44
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(GamePicker, {
                                        gameId: def?.id ?? "",
                                        onPick: setGameId,
                                        open: pickingGame,
                                        setOpen: setPickingGame
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 226,
                                        columnNumber: 11
                                    }, this),
                                    def && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].blurb,
                                        children: def.blurb
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 227,
                                        columnNumber: 19
                                    }, this),
                                    def && !fits && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].needs,
                                        role: "status",
                                        children: needed ? `${def.name} needs ${playersLabel(def.players)}: invite ${needed - size} more.` : `${def.name} needs ${playersLabel(def.players)}: remove ${size - Math.max(...def.players)}.`
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 228,
                                        columnNumber: 28
                                    }, this),
                                    fits && def?.teams && size > 2 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].teams,
                                        role: "group",
                                        "aria-label": "Teams",
                                        children: names.map((name, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                type: "button",
                                                "aria-pressed": teamOf(i) === 1,
                                                onClick: ()=>setTeams(names.map((_, j)=>j === i ? 1 - teamOf(j) : teamOf(j))),
                                                children: [
                                                    firstName(name),
                                                    " ",
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                                        children: teamOf(i) === 0 ? "Team 1" : "Team 2"
                                                    }, void 0, false, {
                                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                                        lineNumber: 231,
                                                        columnNumber: 33
                                                    }, this)
                                                ]
                                            }, i, true, {
                                                fileName: "[project]/components/platform/PlayRound.tsx",
                                                lineNumber: 230,
                                                columnNumber: 37
                                            }, this))
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 229,
                                        columnNumber: 46
                                    }, this),
                                    def && !def.teamFormat && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].toggle,
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                children: [
                                                    "Net (use handicaps)",
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("small", {
                                                        children: "Each player gets strokes from their handicap"
                                                    }, void 0, false, {
                                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                                        lineNumber: 233,
                                                        columnNumber: 96
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/components/platform/PlayRound.tsx",
                                                lineNumber: 233,
                                                columnNumber: 71
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                type: "checkbox",
                                                role: "switch",
                                                checked: net,
                                                onChange: (event)=>setNet(event.target.checked)
                                            }, void 0, false, {
                                                fileName: "[project]/components/platform/PlayRound.tsx",
                                                lineNumber: 233,
                                                columnNumber: 162
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 233,
                                        columnNumber: 38
                                    }, this),
                                    def?.points && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].toggle,
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                children: [
                                                    "Birdies double points",
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("small", {
                                                        children: "A hole won with a birdie or better is worth double"
                                                    }, void 0, false, {
                                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                                        lineNumber: 234,
                                                        columnNumber: 87
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/components/platform/PlayRound.tsx",
                                                lineNumber: 234,
                                                columnNumber: 60
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                type: "checkbox",
                                                role: "switch",
                                                checked: birdiesDouble,
                                                onChange: (event)=>setBirdiesDouble(event.target.checked)
                                            }, void 0, false, {
                                                fileName: "[project]/components/platform/PlayRound.tsx",
                                                lineNumber: 234,
                                                columnNumber: 159
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 234,
                                        columnNumber: 27
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 225,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].toggle,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: [
                                            "Keep stats",
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("small", {
                                                children: "Your putts, fairways and greens"
                                            }, void 0, false, {
                                                fileName: "[project]/components/platform/PlayRound.tsx",
                                                lineNumber: 237,
                                                columnNumber: 58
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 237,
                                        columnNumber: 42
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        type: "checkbox",
                                        role: "switch",
                                        checked: stats,
                                        onChange: (event)=>setStats(event.target.checked)
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 237,
                                        columnNumber: 111
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 237,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].toggle} ${teamFormat ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].toggleOff : ""}`,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: [
                                            "Count toward my handicap",
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("small", {
                                                children: handicapNote
                                            }, void 0, false, {
                                                fileName: "[project]/components/platform/PlayRound.tsx",
                                                lineNumber: 238,
                                                columnNumber: 115
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 238,
                                        columnNumber: 85
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        type: "checkbox",
                                        role: "switch",
                                        checked: countForHandicap && !teamFormat,
                                        disabled: teamFormat,
                                        onChange: (event)=>setCount(event.target.checked)
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 239,
                                        columnNumber: 11
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 238,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].field,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: "Date played"
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 240,
                                        columnNumber: 41
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$DatePicker$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["DatePicker"], {
                                        value: datePlayed,
                                        max: today(),
                                        onChange: (event)=>setDate(event.target.value || today())
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 240,
                                        columnNumber: 65
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 240,
                                columnNumber: 9
                            }, this),
                            startError && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].error,
                                role: "alert",
                                children: startError
                            }, void 0, false, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 241,
                                columnNumber: 24
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "submit",
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].primary,
                                disabled: !fits || starting,
                                children: [
                                    starting ? "Starting…" : players.length ? "Start & send invites" : "Start round",
                                    " ",
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$right$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowRight$3e$__["ArrowRight"], {
                                        size: 16,
                                        "aria-hidden": "true"
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 242,
                                        columnNumber: 170
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 242,
                                columnNumber: 9
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 194,
                        columnNumber: 82
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 187,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/PlayRound.tsx",
        lineNumber: 185,
        columnNumber: 10
    }, this);
}
/** "Choose a game" button + the trip-style game sheet. */ function GamePicker({ gameId, onPick, open, setOpen }) {
    const def = gameId ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["gameDef"])(gameId) : null;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].gamePick,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].gameButton,
                        "aria-haspopup": "dialog",
                        onClick: ()=>setOpen(true),
                        children: [
                            def ? def.name : "Choose a game",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("small", {
                                children: def ? playersLabel(def.players) : "Optional"
                            }, void 0, false, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 253,
                                columnNumber: 146
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 253,
                        columnNumber: 7
                    }, this),
                    def && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].remove,
                        "aria-label": "No game",
                        onClick: ()=>onPick(""),
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__["X"], {
                            size: 16,
                            "aria-hidden": "true"
                        }, void 0, false, {
                            fileName: "[project]/components/platform/PlayRound.tsx",
                            lineNumber: 254,
                            columnNumber: 111
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 254,
                        columnNumber: 15
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 252,
                columnNumber: 5
            }, this),
            open && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripActionSheet$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["GolfTripActionSheet"], {
                label: "Choose a game",
                onClose: ()=>setOpen(false),
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripGames$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].gameSheet,
                style: {
                    top: 24,
                    bottom: 24
                },
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripGames$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].sheetBody,
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripGames$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].sheetTitle,
                            children: "Choose a game"
                        }, void 0, false, {
                            fileName: "[project]/components/platform/PlayRound.tsx",
                            lineNumber: 258,
                            columnNumber: 9
                        }, this),
                        GAME_GROUPS.map((group)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripGames$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].sheetGroup,
                                "aria-label": group.title,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h4", {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripGames$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].sheetGroupTitle,
                                        children: group.title
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 260,
                                        columnNumber: 11
                                    }, this),
                                    group.ids.map((id)=>{
                                        const g = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["gameDef"])(id);
                                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                            type: "button",
                                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripGames$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].sheetGame,
                                            "aria-pressed": gameId === id,
                                            onClick: ()=>{
                                                onPick(id);
                                                setOpen(false);
                                            },
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("strong", {
                                                    children: g.name
                                                }, void 0, false, {
                                                    fileName: "[project]/components/platform/PlayRound.tsx",
                                                    lineNumber: 262,
                                                    columnNumber: 13
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    children: [
                                                        g.blurb,
                                                        " · ",
                                                        playersLabel(g.players)
                                                    ]
                                                }, void 0, true, {
                                                    fileName: "[project]/components/platform/PlayRound.tsx",
                                                    lineNumber: 262,
                                                    columnNumber: 38
                                                }, this)
                                            ]
                                        }, id, true, {
                                            fileName: "[project]/components/platform/PlayRound.tsx",
                                            lineNumber: 261,
                                            columnNumber: 66
                                        }, this);
                                    })
                                ]
                            }, group.title, true, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 259,
                                columnNumber: 37
                            }, this))
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/platform/PlayRound.tsx",
                    lineNumber: 257,
                    columnNumber: 7
                }, this)
            }, void 0, false, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 256,
                columnNumber: 14
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/PlayRound.tsx",
        lineNumber: 251,
        columnNumber: 10
    }, this);
}
function HandicapInput({ value, onChange, label }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].handicap,
        inputMode: "decimal",
        placeholder: "Hcp",
        "aria-label": label,
        value: value,
        onChange: (event)=>onChange(event.target.value)
    }, void 0, false, {
        fileName: "[project]/components/platform/PlayRound.tsx",
        lineNumber: 271,
        columnNumber: 10
    }, this);
}
/** Invite a player: search Maroon accounts by name (accounts only, no guests). */ function InvitePlayer({ taken, onInvite }) {
    const [query, setQuery] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const [found, setFound] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])([]);
    const [searched, setSearched] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const text = query.trim();
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        if (text.length < 2) return;
        const controller = new AbortController();
        const timer = window.setTimeout(()=>{
            fetch(`/api/account/search?q=${encodeURIComponent(text)}`, {
                signal: controller.signal
            }).then((response)=>response.json()).then((body)=>{
                setFound(body.accounts ?? []);
                setSearched(text);
            }).catch(()=>{});
        }, 300);
        return ()=>{
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [
        text
    ]);
    const results = text.length < 2 ? [] : found.filter((account)=>!taken.includes(account.id));
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].addPlayer,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                type: "search",
                placeholder: "Invite a player: search by name",
                "aria-label": "Invite a player",
                value: query,
                onChange: (event)=>setQuery(event.target.value)
            }, void 0, false, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 293,
                columnNumber: 5
            }, this),
            results.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].results,
                children: results.map((account)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            onClick: ()=>{
                                onInvite({
                                    name: account.name,
                                    profileId: account.id,
                                    handicap: null
                                });
                                setQuery("");
                                setFound([]);
                            },
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    children: [
                                        account.name,
                                        " ",
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("small", {
                                            children: [
                                                "@",
                                                account.username
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/components/platform/PlayRound.tsx",
                                            lineNumber: 295,
                                            columnNumber: 171
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/components/platform/PlayRound.tsx",
                                    lineNumber: 295,
                                    columnNumber: 150
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                    children: "Invite"
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/PlayRound.tsx",
                                    lineNumber: 295,
                                    columnNumber: 212
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/platform/PlayRound.tsx",
                            lineNumber: 295,
                            columnNumber: 7
                        }, this)
                    }, account.id, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 294,
                        columnNumber: 85
                    }, this))
            }, void 0, false, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 294,
                columnNumber: 28
            }, this),
            text.length >= 2 && searched === text && results.length === 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].blurb,
                children: [
                    "No Maroon accounts match “",
                    text,
                    "”. Players need an account to be invited."
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 297,
                columnNumber: 71
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/PlayRound.tsx",
        lineNumber: 292,
        columnNumber: 10
    }, this);
}
/** Everyone's strokes for the game. Holes before `upTo` (and any hole someone has entered) count; untouched = par. */ function gameStrokes(rows, par, upTo, touched) {
    return rows.map((row)=>row.map((s, h)=>h < upTo || touched(h) ? s ?? par[h] : null));
}
/** Untouched holes show (and submit) as par, so only holes that differ from par or have stats need restoring. */ function restore(card, par) {
    return {
        initialHoles: card?.strokes.map((s, i)=>s === par[i] && card.putts[i] == null ? null : s),
        prefill: card ? {
            opponentHoles: [],
            putts: card.putts,
            fairways: card.fairways,
            greens: card.greens
        } : undefined
    };
}
async function submitCard(setup, scored, startedAt) {
    try {
        const response = await fetch("/api/rounds/personal", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                setup,
                card: scored,
                startedAt
            })
        });
        const body = await response.json();
        if (body.ok && body.round) return {
            round: body.round
        };
        return {
            error: body.code === "not_installed" ? "Rounds can't be saved yet: the rounds database hasn't been set up. Your scores are kept on this phone." : "Couldn't save the round. Your scores are kept on this phone; try again."
        };
    } catch  {
        return {
            error: "No connection. Your scores are kept on this phone; try again when you're back online."
        };
    }
}
function RoundStatus({ save, onRetry, leave }) {
    if (save.status === "saved") return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].saved,
        role: "status",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].savedTotal,
                children: save.round.total
            }, void 0, false, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 327,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                children: [
                    "Round saved. ",
                    save.round.countsForHandicap ? "It counts toward your handicap." : `Not counted: ${save.round.notCountedReason}.`
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 328,
                columnNumber: 5
            }, this),
            save.game && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(Standings, {
                result: save.game
            }, void 0, false, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 329,
                columnNumber: 19
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                href: "/profile",
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].primary,
                children: [
                    "See my rounds ",
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$right$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowRight$3e$__["ArrowRight"], {
                        size: 16,
                        "aria-hidden": "true"
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 330,
                        columnNumber: 68
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 330,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                href: "/",
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].secondary,
                children: "Back to Play"
            }, void 0, false, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 331,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/PlayRound.tsx",
        lineNumber: 326,
        columnNumber: 39
    }, this);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].note,
                children: save.status === "saving" ? "Saving your round…" : "Pull up Scoring to enter each hole. Submit & Save is on the Card once every hole is in."
            }, void 0, false, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 334,
                columnNumber: 5
            }, this),
            save.status === "error" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].error,
                role: "alert",
                children: save.message
            }, void 0, false, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 335,
                columnNumber: 33
            }, this),
            save.status === "error" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                type: "button",
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].secondary,
                onClick: onRetry,
                children: "Try again"
            }, void 0, false, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 336,
                columnNumber: 33
            }, this),
            leave
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/PlayRound.tsx",
        lineNumber: 333,
        columnNumber: 10
    }, this);
}
/** A round on my own (kept only on this phone). */ function PlayStep({ saved, onDiscard }) {
    const [setup, setSetup] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(saved.setup);
    const range = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$personalRound$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["holeRange"])(setup.holes);
    const [save, setSave] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])({
        status: "idle"
    });
    // "Try again" after a failed save reopens the sheet unlocked from the scores kept on this phone.
    const [attempt, setAttempt] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(0);
    const [card, setCard] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(saved.card);
    const { initialHoles, prefill } = restore(card, setup.course.par);
    async function submit(scored) {
        setSave({
            status: "saving"
        });
        const result = await submitCard(setup, scored, saved.startedAt);
        if ("error" in result) {
            setSave({
                status: "error",
                message: result.error
            });
            return {
                ok: false,
                message: result.error
            };
        }
        write(null);
        setSave({
            status: "saved",
            round: result.round,
            game: null
        });
        return {
            ok: true
        };
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].page,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].header,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                        href: "/",
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].back,
                        "aria-label": "Back to Play (your round is kept)",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$left$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowLeft$3e$__["ArrowLeft"], {
                            size: 18,
                            "aria-hidden": "true"
                        }, void 0, false, {
                            fileName: "[project]/components/platform/PlayRound.tsx",
                            lineNumber: 361,
                            columnNumber: 125
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 361,
                        columnNumber: 39
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].kicker,
                        children: "Play a round"
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 361,
                        columnNumber: 174
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 361,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].panel,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].title,
                        children: setup.course.name
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 363,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].place,
                        children: [
                            setup.tee?.name,
                            holesLabel(setup.holes),
                            setup.countForHandicap ? null : "Practice"
                        ].filter(Boolean).join(" · ")
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 364,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(RoundStatus, {
                        save: save,
                        onRetry: ()=>{
                            setCard(read()?.card);
                            setAttempt((n)=>n + 1);
                            setSave({
                                status: "idle"
                            });
                        },
                        leave: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].discard,
                            onClick: ()=>{
                                if (window.confirm("Discard this round? Scores on this phone will be deleted.")) onDiscard();
                            },
                            children: "Discard round"
                        }, void 0, false, {
                            fileName: "[project]/components/platform/PlayRound.tsx",
                            lineNumber: 366,
                            columnNumber: 16
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 365,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 362,
                columnNumber: 5
            }, this),
            save.status !== "saved" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["GolfTripScoring"], {
                solo: true,
                startOpen: !card,
                stats: setup.stats,
                holeRange: range,
                par: setup.course.par,
                courseName: setup.course.name,
                initialHoles: initialHoles,
                prefill: prefill,
                onSubmit: submit,
                onCardChange: (next)=>update(saved, {
                        card: next
                    }),
                onParChange: setup.course.custom ? (hole, value)=>{
                    const next = withPar(setup, hole, value);
                    setSetup(next);
                    update(saved, {
                        setup: next
                    });
                    saveBuiltPars(next.course.ref, next.course.par);
                } : undefined
            }, attempt, false, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 368,
                columnNumber: 33
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/PlayRound.tsx",
        lineNumber: 360,
        columnNumber: 10
    }, this);
}
/**
 * A round with friends: the round lives in the database and every phone checks it every few seconds. I enter my own
 * strokes; the host can also enter anyone's (others' boxes are view only for everyone else). My stats stay on my phone.
 */ function SharedPlayStep({ saved, onLeave }) {
    const id = saved.sharedId;
    const [snap, setSnap] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [me, setMe] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [problem, setProblem] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [save, setSave] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])({
        status: "idle"
    });
    const [attempt, setAttempt] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(0);
    const [card, setCard] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(saved.card);
    const [liveCard, setLiveCard] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(saved.card);
    const [menu, setMenu] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [pickingGame, setPickingGame] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    /** Changes sent but not confirmed yet ("profile:hole" → strokes; "pick:hole" → pick), so a poll never undoes them. */ const [pending, setPending] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])({});
    /** My strokes as last sent, so only holes I changed are sent. */ const sentMine = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        let stop = false;
        const load = ()=>fetch(sharedUrl(id), {
                cache: "no-store"
            }).then((r)=>r.json()).then((body)=>{
                if (stop) return;
                if (body.ok && body.round && body.me) {
                    setSnap(body.round);
                    setMe(body.me);
                    setProblem(null);
                    return;
                }
                setProblem(body.code === "not_in_round" ? "You're no longer in this round. Your own card is still on this phone." : "Can't reach the round right now. Your scores are kept on this phone.");
            }).catch(()=>{
                if (!stop) setProblem("No connection. Your scores are kept on this phone; changes send again when you're back.");
            });
        load();
        const timer = window.setInterval(load, POLL_MS);
        return ()=>{
            stop = true;
            window.clearInterval(timer);
        };
    }, [
        id
    ]);
    const setup = snap?.setup ?? saved.setup;
    const range = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$personalRound$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["holeRange"])(setup.holes);
    const par = setup.course.par;
    const strokesOf = (profileId)=>{
        const row = Array.from({
            length: 18
        }, ()=>null);
        for (const h of snap?.holes ?? [])if (h.profileId === profileId) row[h.hole - 1] = h.strokes;
        for (const [key, value] of Object.entries(pending)){
            const [who, hole] = key.split(":");
            if (who === profileId) row[Number(hole)] = value;
        }
        return row;
    };
    const inputs = Array.from({
        length: 18
    }, (_, h)=>pending[`pick:${h}`] ?? snap?.picks.find((k)=>k.hole === h + 1)?.pick ?? {});
    async function send(key, value, body) {
        setPending((all)=>({
                ...all,
                [key]: value
            }));
        const result = await post(sharedUrl(id), body);
        // Keep showing the change until the next poll has it (or drop it if the database refused).
        if (!result.ok) {
            setPending((all)=>{
                const next = {
                    ...all
                };
                delete next[key];
                return next;
            });
            setProblem(result.message ?? "A change didn't send. Try again when you're back online.");
        } else window.setTimeout(()=>setPending((all)=>{
                if (all[key] !== value) return all;
                const next = {
                    ...all
                };
                delete next[key];
                return next;
            }), POLL_MS + 1000);
    }
    const sendStrokes = (player, hole, strokes)=>void send(`${player}:${hole}`, strokes, {
            action: "strokes",
            player,
            hole: hole + 1,
            strokes
        });
    async function hostAction(body, confirmText) {
        if (confirmText && !window.confirm(confirmText)) return;
        const result = await post(sharedUrl(id), body);
        if (!result.ok) setProblem(result.message ?? "That didn't work. Try again.");
    }
    if (!snap || !me) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].page,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].header,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                        href: "/",
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].back,
                        "aria-label": "Back to Play",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$left$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowLeft$3e$__["ArrowLeft"], {
                            size: 18,
                            "aria-hidden": "true"
                        }, void 0, false, {
                            fileName: "[project]/components/platform/PlayRound.tsx",
                            lineNumber: 433,
                            columnNumber: 104
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 433,
                        columnNumber: 39
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].kicker,
                        children: "Round with friends"
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 433,
                        columnNumber: 153
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 433,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].panel,
                children: problem ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].error,
                            role: "alert",
                            children: problem
                        }, void 0, false, {
                            fileName: "[project]/components/platform/PlayRound.tsx",
                            lineNumber: 434,
                            columnNumber: 52
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].discard,
                            onClick: onLeave,
                            children: "Leave this round on this phone"
                        }, void 0, false, {
                            fileName: "[project]/components/platform/PlayRound.tsx",
                            lineNumber: 434,
                            columnNumber: 106
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/platform/PlayRound.tsx",
                    lineNumber: 434,
                    columnNumber: 50
                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].note,
                    children: "Loading the round…"
                }, void 0, false, {
                    fileName: "[project]/components/platform/PlayRound.tsx",
                    lineNumber: 434,
                    columnNumber: 218
                }, this)
            }, void 0, false, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 434,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/PlayRound.tsx",
        lineNumber: 432,
        columnNumber: 28
    }, this);
    const active = snap.players.filter((p)=>p.status === "invited" || p.status === "joined").sort((a, b)=>a.position - b.position);
    const isHost = snap.host === me;
    const ended = snap.status === "ended";
    const others = active.filter((p)=>p.profileId !== me);
    const myRemote = strokesOf(me);
    // First open on this phone with scores already in the round: start from them.
    const startCard = card ?? (myRemote.some((s)=>s != null) ? {
        strokes: myRemote.map((s, h)=>s ?? par[h]),
        putts: par.map(()=>null),
        fairways: par.map(()=>null),
        greens: par.map(()=>null),
        penalties: [],
        attestStrokes: []
    } : undefined);
    const { initialHoles, prefill } = restore(startCard, par);
    const nameOf = (p)=>p.profileId === me ? "You" : firstName(p.name);
    const handicapFor = (p)=>p.profileId === snap.host ? setup.myHandicap ?? null : setup.players?.find((x)=>x.profileId === p.profileId)?.handicap ?? null;
    const gamePlayers = active.map((p)=>({
            name: nameOf(p),
            handicap: handicapFor(p)
        }));
    const rowFor = (p)=>p.profileId === me ? liveCard?.strokes.map((s, h)=>s ?? myRemote[h]) ?? myRemote : strokesOf(p.profileId);
    const touched = (h)=>active.some((p)=>strokesOf(p.profileId)[h] != null) || (liveCard ? liveCard.strokes[h] !== par[h] || liveCard.putts[h] != null : false);
    const gameCourse = {
        par,
        strokeIndex: setup.course.strokeIndex,
        rating: setup.tee?.rating ?? null,
        slope: setup.tee?.slope ?? null
    };
    const def = setup.game ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["gameDef"])(setup.game.id) : null;
    const gameFits = !def || def.players.includes(active.length);
    async function submit(scored) {
        setSave({
            status: "saving"
        });
        const result = await submitCard(setup, scored, id);
        if ("error" in result) {
            setSave({
                status: "error",
                message: result.error
            });
            return {
                ok: false,
                message: result.error
            };
        }
        const game = setup.game && gameFits ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["scoreGame"])(setup.game, gamePlayers, gameCourse, range, gameStrokes(active.map((p)=>p.profileId === me ? scored.strokes : strokesOf(p.profileId)), par, 18, ()=>true), inputs) : null;
        write(null);
        setSave({
            status: "saved",
            round: result.round,
            game
        });
        return {
            ok: true
        };
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].page,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].header,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                        href: "/",
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].back,
                        "aria-label": "Back to Play (your round is kept)",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$left$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowLeft$3e$__["ArrowLeft"], {
                            size: 18,
                            "aria-hidden": "true"
                        }, void 0, false, {
                            fileName: "[project]/components/platform/PlayRound.tsx",
                            lineNumber: 465,
                            columnNumber: 125
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 465,
                        columnNumber: 39
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].kicker,
                        children: [
                            "Round with friends",
                            isHost ? " · you're the host" : ""
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 465,
                        columnNumber: 174
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 465,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].panel,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].title,
                        children: setup.course.name
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 467,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].place,
                        children: [
                            setup.tee?.name,
                            holesLabel(setup.holes),
                            def?.name,
                            ended ? "Round ended" : null
                        ].filter(Boolean).join(" · ")
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 468,
                        columnNumber: 7
                    }, this),
                    problem && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].error,
                        role: "alert",
                        children: problem
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 469,
                        columnNumber: 19
                    }, this),
                    save.status !== "saved" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].roster,
                        "aria-label": "Players",
                        children: active.map((p)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: [
                                            p.profileId === me ? "You" : p.name,
                                            p.profileId === snap.host && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("small", {
                                                children: "Host"
                                            }, void 0, false, {
                                                fileName: "[project]/components/platform/PlayRound.tsx",
                                                lineNumber: 471,
                                                columnNumber: 123
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 471,
                                        columnNumber: 50
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                        "data-status": p.status,
                                        children: p.status === "joined" ? "Joined" : "Invited"
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 472,
                                        columnNumber: 11
                                    }, this),
                                    isHost && p.profileId !== me && !ended && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].remove,
                                        "aria-label": p.status === "invited" ? `Cancel ${p.name}'s invite` : `Remove ${p.name}`,
                                        onClick: ()=>hostAction({
                                                action: "remove",
                                                profileId: p.profileId
                                            }, p.status === "invited" ? `Cancel ${p.name}'s invite?` : `Remove ${p.name} from the round?`),
                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__["X"], {
                                            size: 16,
                                            "aria-hidden": "true"
                                        }, void 0, false, {
                                            fileName: "[project]/components/platform/PlayRound.tsx",
                                            lineNumber: 474,
                                            columnNumber: 178
                                        }, this)
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/PlayRound.tsx",
                                        lineNumber: 473,
                                        columnNumber: 54
                                    }, this)
                                ]
                            }, p.profileId, true, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 471,
                                columnNumber: 28
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 470,
                        columnNumber: 35
                    }, this),
                    isHost && !ended && save.status !== "saved" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].hostMenu,
                        role: "group",
                        "aria-label": "Host",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].secondary,
                                "aria-expanded": menu === "players",
                                onClick: ()=>setMenu(menu === "players" ? null : "players"),
                                children: "Invite more"
                            }, void 0, false, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 478,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].secondary,
                                "aria-expanded": menu === "game",
                                onClick: ()=>setMenu(menu === "game" ? null : "game"),
                                children: "Change game"
                            }, void 0, false, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 479,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].secondary,
                                onClick: ()=>hostAction({
                                        action: "end"
                                    }, "End the round for everyone? Players can still submit their own card."),
                                children: "End round"
                            }, void 0, false, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 480,
                                columnNumber: 9
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 477,
                        columnNumber: 55
                    }, this),
                    isHost && menu === "players" && !ended && (active.length < 5 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].form,
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(InvitePlayer, {
                            taken: active.map((p)=>p.profileId),
                            onInvite: (player)=>{
                                void hostAction({
                                    action: "invite",
                                    profileId: player.profileId
                                });
                                setMenu(null);
                            }
                        }, void 0, false, {
                            fileName: "[project]/components/platform/PlayRound.tsx",
                            lineNumber: 483,
                            columnNumber: 40
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 483,
                        columnNumber: 11
                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].note,
                        children: "A round has up to 5 players."
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 484,
                        columnNumber: 11
                    }, this)),
                    isHost && menu === "game" && !ended && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].form,
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(GamePicker, {
                            gameId: setup.game?.id ?? "",
                            open: pickingGame,
                            setOpen: setPickingGame,
                            onPick: (gameId)=>{
                                const next = gameId ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["gameDef"])(gameId) : null;
                                void hostAction({
                                    action: "setup",
                                    setup: {
                                        ...setup,
                                        game: next ? {
                                            id: next.id,
                                            net: !next.teamFormat && (setup.game?.net ?? false),
                                            birdiesDouble: next.points && (setup.game?.birdiesDouble ?? false)
                                        } : null
                                    }
                                });
                                setMenu(null);
                            }
                        }, void 0, false, {
                            fileName: "[project]/components/platform/PlayRound.tsx",
                            lineNumber: 486,
                            columnNumber: 9
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 485,
                        columnNumber: 47
                    }, this),
                    def && !gameFits && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].needs,
                        children: [
                            def.name,
                            " needs ",
                            playersLabel(def.players),
                            "; there are ",
                            active.length,
                            " in the round, so it isn't scored right now."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 492,
                        columnNumber: 28
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(RoundStatus, {
                        save: save,
                        onRetry: ()=>{
                            setCard(read()?.card);
                            setAttempt((n)=>n + 1);
                            setSave({
                                status: "idle"
                            });
                        },
                        leave: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].discard,
                            onClick: ()=>{
                                if (window.confirm("Leave this round on this phone? Scores already sent stay in the round.")) onLeave();
                            },
                            children: "Leave round on this phone"
                        }, void 0, false, {
                            fileName: "[project]/components/platform/PlayRound.tsx",
                            lineNumber: 494,
                            columnNumber: 16
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 493,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 466,
                columnNumber: 5
            }, this),
            save.status !== "saved" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["GolfTripScoring"], {
                solo: true,
                startOpen: !card,
                stats: setup.stats,
                holeRange: range,
                par: par,
                courseName: setup.course.name,
                initialHoles: initialHoles,
                prefill: prefill,
                onSubmit: submit,
                remoteHoles: myRemote,
                onParChange: setup.course.custom && isHost && !ended ? (hole, value)=>{
                    const next = withPar(setup, hole, value);
                    setSnap({
                        ...snap,
                        setup: next
                    });
                    saveBuiltPars(next.course.ref, next.course.par);
                    void hostAction({
                        action: "setup",
                        setup: next
                    });
                } : undefined,
                onCardChange: (next)=>{
                    setLiveCard(next);
                    update(saved, {
                        card: next
                    });
                    // Send only the holes I changed (compared with what the round already has for me, untouched = par).
                    const sent = sentMine.current ??= par.map((p, h)=>myRemote[h] ?? p);
                    next.strokes.forEach((s, h)=>{
                        if (h >= range[0] && h < range[1] && s !== sent[h]) {
                            sent[h] = s;
                            sendStrokes(me, h, s);
                        }
                    });
                },
                group: others.length ? {
                    names: others.map((p)=>`${firstName(p.name)}${p.status === "invited" ? " (inv.)" : ""}`),
                    strokes: others.map((p)=>strokesOf(p.profileId)),
                    editable: others.map(()=>isHost && !ended),
                    onChange: (next)=>next.forEach((row, g)=>{
                            const before = strokesOf(others[g].profileId);
                            row.forEach((s, h)=>{
                                if (s !== before[h]) sendStrokes(others[g].profileId, h, s);
                            });
                        })
                } : undefined,
                gameSlot: setup.game && gameFits ? (hole)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].game,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(HolePicks, {
                                game: setup.game,
                                hole: hole,
                                range: range,
                                names: gamePlayers.map((p)=>p.name),
                                input: inputs[hole],
                                onChange: (part)=>{
                                    const next = {
                                        ...inputs[hole],
                                        ...part
                                    };
                                    void send(`pick:${hole}`, next, {
                                        action: "pick",
                                        hole: hole + 1,
                                        pick: next
                                    });
                                }
                            }, void 0, false, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 512,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(Standings, {
                                result: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["scoreGame"])(setup.game, gamePlayers, gameCourse, range, gameStrokes(active.map(rowFor), par, hole, touched), inputs),
                                compact: true
                            }, void 0, false, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 516,
                                columnNumber: 9
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 511,
                        columnNumber: 52
                    }, this) : undefined
            }, attempt, false, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 496,
                columnNumber: 33
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/PlayRound.tsx",
        lineNumber: 464,
        columnNumber: 10
    }, this);
}
function HolePicks({ game, hole, range, names, input, onChange }) {
    const kind = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["gameDef"])(game.id).holeInput;
    const everyone = names.map((_, i)=>i);
    // Tapping the chosen button again clears it (undefined = nothing picked).
    const pick = (label, chosen, choices, set)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].pickRow,
            role: "group",
            "aria-label": label,
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                    children: label
                }, void 0, false, {
                    fileName: "[project]/components/platform/PlayRound.tsx",
                    lineNumber: 527,
                    columnNumber: 69
                }, this),
                choices.map((choice)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        "aria-pressed": chosen === choice.value,
                        onClick: ()=>set(chosen === choice.value ? undefined : choice.value),
                        children: choice.label
                    }, String(choice.value), false, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 528,
                        columnNumber: 32
                    }, this))
            ]
        }, void 0, true, {
            fileName: "[project]/components/platform/PlayRound.tsx",
            lineNumber: 527,
            columnNumber: 5
        }, this);
    if (kind === "wolf") {
        const wolf = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["wolfFor"])(hole, range, names.length);
        return pick(`Wolf: ${names[wolf]}. Partner`, input.wolfPartner, [
            ...everyone.filter((i)=>i !== wolf).map((i)=>({
                    value: i,
                    label: names[i]
                })),
            {
                value: null,
                label: "Lone Wolf"
            }
        ], (value)=>onChange({
                wolfPartner: value
            }));
    }
    if (kind === "daytona") {
        const spot = input.daytona;
        const middle = spot?.middle;
        const sides = everyone.filter((i)=>i !== middle);
        const left = spot ? [
            ...spot.left
        ] : [];
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
            children: [
                pick("Middle", middle ?? undefined, everyone.map((i)=>({
                        value: i,
                        label: names[i]
                    })), (value)=>{
                    if (value == null) {
                        onChange({
                            daytona: undefined
                        });
                        return;
                    }
                    const rest = everyone.filter((i)=>i !== value);
                    onChange({
                        daytona: {
                            middle: value,
                            left: [
                                rest[0],
                                rest[1]
                            ],
                            right: [
                                rest[2],
                                rest[3]
                            ]
                        }
                    });
                }),
                spot && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].pickRow,
                    role: "group",
                    "aria-label": "Left pair",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            children: "Left pair"
                        }, void 0, false, {
                            fileName: "[project]/components/platform/PlayRound.tsx",
                            lineNumber: 546,
                            columnNumber: 84
                        }, this),
                        sides.map((i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                "aria-pressed": left.includes(i),
                                onClick: ()=>{
                                    const nextLeft = left.includes(i) ? left : [
                                        left[1],
                                        i
                                    ];
                                    const right = sides.filter((j)=>!nextLeft.includes(j));
                                    onChange({
                                        daytona: {
                                            middle: spot.middle,
                                            left: [
                                                nextLeft[0],
                                                nextLeft[1]
                                            ],
                                            right: [
                                                right[0],
                                                right[1]
                                            ]
                                        }
                                    });
                                },
                                children: names[i]
                            }, i, false, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 547,
                                columnNumber: 27
                            }, this))
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/platform/PlayRound.tsx",
                    lineNumber: 546,
                    columnNumber: 16
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/components/platform/PlayRound.tsx",
            lineNumber: 540,
            columnNumber: 12
        }, this);
    }
    if (kind === "bbb") {
        const got = input.bbb ?? {};
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
            children: [
                "bingo",
                "bango",
                "bongo"
            ].map((key)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    children: pick(key === "bingo" ? "Bingo (first on)" : key === "bango" ? "Bango (closest)" : "Bongo (first in)", got[key], everyone.map((i)=>({
                            value: i,
                            label: names[i]
                        })), (value)=>onChange({
                            bbb: {
                                ...got,
                                [key]: value ?? undefined
                            }
                        }))
                }, key, false, {
                    fileName: "[project]/components/platform/PlayRound.tsx",
                    lineNumber: 557,
                    columnNumber: 67
                }, this))
        }, void 0, false, {
            fileName: "[project]/components/platform/PlayRound.tsx",
            lineNumber: 557,
            columnNumber: 12
        }, this);
    }
    if (kind === "snake") return pick("Last 3-putt", input.snake, everyone.map((i)=>({
            value: i,
            label: names[i]
        })), (value)=>onChange({
            snake: value ?? undefined
        }));
    return null;
}
function Standings({ result, compact = false }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].standings} ${compact ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].standingsCompact : ""}`,
        "aria-label": result.title,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].standingsTitle,
                children: result.title
            }, void 0, false, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 566,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ol", {
                children: result.standings.map((s, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                children: s.label
                            }, void 0, false, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 567,
                                columnNumber: 53
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                children: s.value
                            }, void 0, false, {
                                fileName: "[project]/components/platform/PlayRound.tsx",
                                lineNumber: 567,
                                columnNumber: 75
                            }, this)
                        ]
                    }, i, true, {
                        fileName: "[project]/components/platform/PlayRound.tsx",
                        lineNumber: 567,
                        columnNumber: 41
                    }, this))
            }, void 0, false, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 567,
                columnNumber: 5
            }, this),
            result.note && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlayRound$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].standingsNote,
                children: result.note
            }, void 0, false, {
                fileName: "[project]/components/platform/PlayRound.tsx",
                lineNumber: 568,
                columnNumber: 21
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/PlayRound.tsx",
        lineNumber: 565,
        columnNumber: 10
    }, this);
}
}),
];

//# sourceMappingURL=components_platform_PlayRound_tsx_18u6psu._.js.map