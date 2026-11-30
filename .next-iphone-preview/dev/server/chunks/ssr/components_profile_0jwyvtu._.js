module.exports = [
"[project]/components/profile/CompareRings.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "CompareRings",
    ()=>CompareRings
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$search$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Search$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/search.mjs [app-ssr] (ecmascript) <export default as Search>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/x.mjs [app-ssr] (ecmascript) <export default as X>");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$roundStats$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/roundStats.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfileRounds$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleProfileRounds.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$FixtureIsolation$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/dev/FixtureIsolation.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorBridge$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/dev/SimulatorBridge.tsx [app-ssr] (ecmascript)");
"use client";
;
;
;
;
;
;
;
/**
 * Profile → Stats → Compare (owner only): a ring per stat, my arc (outer, maroon) and a friend's (inner, amber) on the
 * same ring, with both numbers written under it. Pick who (people I've played with, or search any Public profile) and
 * which stats. Colours validated for colour-blind separation; numbers are always written, never colour alone.
 */ const ME = "#9e2a44";
const THEM = "#c07d1a";
const METRICS = [
    {
        key: "fairways",
        label: "Fairways",
        value: (s)=>s.driving?.fairwayPct ?? null
    },
    {
        key: "gir",
        label: "Greens (GIR)",
        value: (s)=>s.approach?.girPct ?? null
    },
    {
        key: "birdie",
        label: "Birdie or better",
        value: (s)=>s.scoring?.birdiePct ?? null
    },
    {
        key: "parPlus",
        label: "Par or better",
        value: (s)=>s.scoring?.parOrBetterPct ?? null
    },
    {
        key: "scrambling",
        label: "Scrambling",
        value: (s)=>s.scrambling?.pct ?? null
    },
    {
        key: "onePutt",
        label: "1-putts",
        value: (s)=>s.putting?.onePuttPct ?? null
    },
    {
        key: "threePutt",
        label: "3-putts",
        lowerIsBetter: true,
        value: (s)=>s.putting?.threePuttPct ?? null
    },
    {
        key: "doubles",
        label: "Double or worse",
        lowerIsBetter: true,
        value: (s)=>s.scoring?.doublePct ?? null
    }
];
const DEFAULT = [
    "fairways",
    "gir",
    "birdie",
    "scrambling"
];
/** DEV ONLY: only offered when the app simulator's Profile condition "Sample stats data" is on. */ const SAMPLE = {
    username: "__sample__",
    name: "Sample golfer"
};
/** The Golf Trip's pill look (GolfTripMatch.module.css .profileRoundTabs): gold outline, filled gold when picked. */ const pill = (on)=>`min-h-[32.3px] flex-none whitespace-nowrap rounded-full border px-[15.3px] font-sans text-[12.75px] font-bold leading-none tracking-[.02em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dcc495] ${on ? "border-[#dcc495] bg-[#dcc495] text-[#240001]" : "border-[rgba(220,196,149,.55)] bg-transparent text-[#dcc495]"}`;
/** One row of pills that scrolls sideways (runs to the screen edges; no scrollbar). */ const pillRow = "-mx-4 flex gap-2 overflow-x-auto overscroll-x-contain px-4 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";
const firstName = (name)=>name.trim().split(/\s+/)[0] || name;
function CompareRings({ mine }) {
    const isolated = (0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$FixtureIsolation$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useFixtureIsolation"])();
    const [picked, setPicked] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(DEFAULT);
    const sampleOn = (0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorBridge$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useSimulator"])()?.state.sampleStats === true;
    const [people, setPeople] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])([]);
    const [loaded, setLoaded] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])({
        status: "idle"
    });
    const [query, setQuery] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const [found, setFound] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])([]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        if (isolated) return;
        fetch("/api/profile/compare/people", {
            cache: "no-store"
        }).then((r)=>r.json()).then((body)=>setPeople(body.people ?? [])).catch(()=>{});
    }, [
        isolated
    ]);
    const text = query.trim();
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        if (isolated || text.length < 2) return;
        const controller = new AbortController();
        const timer = window.setTimeout(()=>{
            fetch(`/api/account/search?q=${encodeURIComponent(text)}`, {
                signal: controller.signal
            }).then((r)=>r.json()).then((body)=>setFound((body.accounts ?? []).map((a)=>({
                        username: a.username,
                        name: a.name
                    })))).catch(()=>{});
        }, 300);
        return ()=>{
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [
        text,
        isolated
    ]);
    async function compare(person) {
        setQuery("");
        setFound([]);
        // DEV ONLY (simulator condition): a made-up golfer to compare against, without anyone's real data.
        if (person.username === SAMPLE.username) {
            setLoaded({
                status: "ok",
                person,
                stats: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$roundStats$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["roundStats"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfileRounds$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["sampleProfileRounds"])(20, 2, 31))
            });
            return;
        }
        if (isolated) return;
        setLoaded({
            status: "loading"
        });
        try {
            const body = await fetch(`/api/profile/compare?u=${encodeURIComponent(person.username)}`, {
                cache: "no-store"
            }).then((r)=>r.json());
            const result = body.result;
            if (result?.status === "ok" && result.person) setLoaded({
                status: "ok",
                person: result.person,
                stats: result.stats ?? null
            });
            else setLoaded({
                status: result?.status === "private" ? "private" : result?.status === "not_found" ? "not_found" : "error",
                person: result?.person ?? person
            });
        } catch  {
            setLoaded({
                status: "error",
                person
            });
        }
    }
    const them = loaded.status === "ok" ? loaded : null;
    const shown = METRICS.filter((m)=>picked.includes(m.key));
    const toggle = (key)=>setPicked((all)=>all.includes(key) ? all.filter((k)=>k !== key) : [
                ...all,
                key
            ]);
    const activeName = "person" in loaded ? loaded.person?.username : undefined;
    // On the profile's maroon background (no box): gold pills that scroll sideways, light text.
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        "aria-label": "Compare",
        className: "mt-2 min-w-0 text-cream-50",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                className: "m-0 font-condensed text-xs font-semibold uppercase tracking-[0.14em] text-gold-300",
                children: "Compare"
            }, void 0, false, {
                fileName: "[project]/components/profile/CompareRings.tsx",
                lineNumber: 85,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: `mt-3 ${pillRow}`,
                role: "group",
                "aria-label": "Compare with",
                children: [
                    (sampleOn ? [
                        ...people,
                        SAMPLE
                    ] : people).map((p)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            "aria-pressed": activeName === p.username,
                            onClick: ()=>compare(p),
                            className: pill(activeName === p.username),
                            "aria-label": `${p.name}${p.friend ? " (friend)" : ""}`,
                            children: [
                                firstName(p.name),
                                p.friend && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    "aria-hidden": "true",
                                    className: "ml-1 text-[10px] opacity-70",
                                    children: "★"
                                }, void 0, false, {
                                    fileName: "[project]/components/profile/CompareRings.tsx",
                                    lineNumber: 90,
                                    columnNumber: 96
                                }, this)
                            ]
                        }, p.username, true, {
                            fileName: "[project]/components/profile/CompareRings.tsx",
                            lineNumber: 88,
                            columnNumber: 61
                        }, this)),
                    them && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        onClick: ()=>setLoaded({
                                status: "idle"
                            }),
                        className: "inline-flex min-h-[32.3px] flex-none items-center gap-1 rounded-full px-2 text-sm text-cream-50/70",
                        "aria-label": "Stop comparing",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__["X"], {
                                size: 14,
                                "aria-hidden": "true"
                            }, void 0, false, {
                                fileName: "[project]/components/profile/CompareRings.tsx",
                                lineNumber: 91,
                                columnNumber: 223
                            }, this),
                            " Clear"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/profile/CompareRings.tsx",
                        lineNumber: 91,
                        columnNumber: 16
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/profile/CompareRings.tsx",
                lineNumber: 87,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                className: "mt-2 flex min-h-11 items-center gap-2 rounded-full border border-[rgba(220,196,149,.55)] px-4 text-cream-50",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$search$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Search$3e$__["Search"], {
                        size: 16,
                        "aria-hidden": "true",
                        className: "text-[#dcc495]"
                    }, void 0, false, {
                        fileName: "[project]/components/profile/CompareRings.tsx",
                        lineNumber: 94,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "sr-only",
                        children: "Find a player to compare with"
                    }, void 0, false, {
                        fileName: "[project]/components/profile/CompareRings.tsx",
                        lineNumber: 95,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                        type: "search",
                        value: query,
                        onChange: (event)=>setQuery(event.target.value),
                        placeholder: people.length ? "Or search any player" : "Search a player to compare with",
                        className: "min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-cream-50/50"
                    }, void 0, false, {
                        fileName: "[project]/components/profile/CompareRings.tsx",
                        lineNumber: 96,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/profile/CompareRings.tsx",
                lineNumber: 93,
                columnNumber: 5
            }, this),
            text.length >= 2 && found.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                className: "mt-1 grid gap-1",
                children: found.slice(0, 5).map((p)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            onClick: ()=>compare(p),
                            className: "flex min-h-10 w-full items-center justify-between rounded-lg px-3 text-left text-sm hover:bg-cream-50/10",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "font-semibold",
                                    children: p.name
                                }, void 0, false, {
                                    fileName: "[project]/components/profile/CompareRings.tsx",
                                    lineNumber: 100,
                                    columnNumber: 9
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "text-cream-50/55",
                                    children: [
                                        "@",
                                        p.username
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/components/profile/CompareRings.tsx",
                                    lineNumber: 100,
                                    columnNumber: 56
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/profile/CompareRings.tsx",
                            lineNumber: 99,
                            columnNumber: 58
                        }, this)
                    }, p.username, false, {
                        fileName: "[project]/components/profile/CompareRings.tsx",
                        lineNumber: 99,
                        columnNumber: 37
                    }, this))
            }, void 0, false, {
                fileName: "[project]/components/profile/CompareRings.tsx",
                lineNumber: 98,
                columnNumber: 46
            }, this),
            loaded.status === "loading" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mt-3 text-sm text-cream-50/70",
                children: "Loading their stats…"
            }, void 0, false, {
                fileName: "[project]/components/profile/CompareRings.tsx",
                lineNumber: 103,
                columnNumber: 37
            }, this),
            (loaded.status === "private" || loaded.status === "not_found" || loaded.status === "error") && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mt-3 text-sm text-cream-50/75",
                children: loaded.status === "private" ? `${loaded.person?.name ?? "That player"}'s profile is private, so their stats can't be compared.` : loaded.status === "not_found" ? "Couldn't find that player." : "Couldn't load their stats. Try again."
            }, void 0, false, {
                fileName: "[project]/components/profile/CompareRings.tsx",
                lineNumber: 104,
                columnNumber: 101
            }, this),
            them && !them.stats && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mt-3 text-sm text-cream-50/75",
                children: [
                    them.person.name,
                    " hasn't finished any rounds yet."
                ]
            }, void 0, true, {
                fileName: "[project]/components/profile/CompareRings.tsx",
                lineNumber: 106,
                columnNumber: 29
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: `mt-3 ${pillRow}`,
                role: "group",
                "aria-label": "Stats to show",
                children: METRICS.map((m)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        "aria-pressed": picked.includes(m.key),
                        onClick: ()=>toggle(m.key),
                        className: pill(picked.includes(m.key)),
                        children: m.label
                    }, m.key, false, {
                        fileName: "[project]/components/profile/CompareRings.tsx",
                        lineNumber: 109,
                        columnNumber: 27
                    }, this))
            }, void 0, false, {
                fileName: "[project]/components/profile/CompareRings.tsx",
                lineNumber: 108,
                columnNumber: 5
            }, this),
            them?.stats && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mt-3 flex items-center gap-4 text-xs text-cream-50/80",
                "aria-label": "Legend",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "inline-flex items-center gap-1.5",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "h-2.5 w-2.5 rounded-full",
                                style: {
                                    background: ME
                                }
                            }, void 0, false, {
                                fileName: "[project]/components/profile/CompareRings.tsx",
                                lineNumber: 114,
                                columnNumber: 58
                            }, this),
                            " You (outer)"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/profile/CompareRings.tsx",
                        lineNumber: 114,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "inline-flex items-center gap-1.5",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "h-2.5 w-2.5 rounded-full",
                                style: {
                                    background: THEM
                                }
                            }, void 0, false, {
                                fileName: "[project]/components/profile/CompareRings.tsx",
                                lineNumber: 115,
                                columnNumber: 58
                            }, this),
                            " ",
                            firstName(them.person.name),
                            " (inner)"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/profile/CompareRings.tsx",
                        lineNumber: 115,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/profile/CompareRings.tsx",
                lineNumber: 113,
                columnNumber: 21
            }, this),
            shown.length === 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mt-3 text-sm text-cream-50/70",
                children: "Pick a stat above."
            }, void 0, false, {
                fileName: "[project]/components/profile/CompareRings.tsx",
                lineNumber: 117,
                columnNumber: 27
            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                className: "mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4",
                children: shown.map((m)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(Ring, {
                        metric: m,
                        me: m.value(mine),
                        them: them?.stats ? m.value(them.stats) : undefined,
                        theirName: them ? firstName(them.person.name) : null
                    }, m.key, false, {
                        fileName: "[project]/components/profile/CompareRings.tsx",
                        lineNumber: 119,
                        columnNumber: 27
                    }, this))
            }, void 0, false, {
                fileName: "[project]/components/profile/CompareRings.tsx",
                lineNumber: 118,
                columnNumber: 9
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/profile/CompareRings.tsx",
        lineNumber: 84,
        columnNumber: 10
    }, this);
}
/** One stat: outer arc = me, inner arc = them (if comparing). Numbers written below; "lower is better" noted. */ function Ring({ metric, me, them, theirName }) {
    const arc = (r, value, color)=>{
        const c = 2 * Math.PI * r;
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                    cx: "50",
                    cy: "50",
                    r: r,
                    fill: "none",
                    stroke: "#1d0b11",
                    strokeOpacity: ".08",
                    strokeWidth: "8"
                }, void 0, false, {
                    fileName: "[project]/components/profile/CompareRings.tsx",
                    lineNumber: 129,
                    columnNumber: 7
                }, this),
                value !== null && value > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                    cx: "50",
                    cy: "50",
                    r: r,
                    fill: "none",
                    stroke: color,
                    strokeWidth: "8",
                    strokeLinecap: "round",
                    strokeDasharray: `${Math.min(value, 100) / 100 * c} ${c}`,
                    transform: "rotate(-90 50 50)"
                }, void 0, false, {
                    fileName: "[project]/components/profile/CompareRings.tsx",
                    lineNumber: 130,
                    columnNumber: 39
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/components/profile/CompareRings.tsx",
            lineNumber: 128,
            columnNumber: 12
        }, this);
    };
    const comparing = them !== undefined;
    const better = comparing && me !== null && them !== null && me !== them ? metric.lowerIsBetter ? me < them : me > them : null;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
        className: "flex flex-col items-center rounded-xl bg-cream-50 px-2 py-3 text-center",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                viewBox: "0 0 100 100",
                className: "h-24 w-24",
                role: "img",
                "aria-label": `${metric.label}: you ${me ?? "no data"}%${comparing ? `, ${theirName} ${them ?? "no data"}%` : ""}`,
                children: [
                    arc(40, me, ME),
                    comparing && arc(29, them ?? null, THEM),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                        x: "50",
                        y: "55",
                        textAnchor: "middle",
                        fontSize: "18",
                        fontWeight: "700",
                        fill: "#1d0b11",
                        children: me === null ? "—" : `${me}%`
                    }, void 0, false, {
                        fileName: "[project]/components/profile/CompareRings.tsx",
                        lineNumber: 140,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/profile/CompareRings.tsx",
                lineNumber: 137,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "mt-1 text-xs font-semibold text-maroon-900",
                children: [
                    metric.label,
                    metric.lowerIsBetter && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "font-normal text-maroon-900/55",
                        children: " · lower is better"
                    }, void 0, false, {
                        fileName: "[project]/components/profile/CompareRings.tsx",
                        lineNumber: 142,
                        columnNumber: 105
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/profile/CompareRings.tsx",
                lineNumber: 142,
                columnNumber: 5
            }, this),
            comparing && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "mt-0.5 text-xs text-maroon-900/70",
                children: [
                    "You ",
                    me ?? "—",
                    me !== null && "%",
                    " · ",
                    theirName,
                    " ",
                    them ?? "—",
                    them != null && "%"
                ]
            }, void 0, true, {
                fileName: "[project]/components/profile/CompareRings.tsx",
                lineNumber: 143,
                columnNumber: 19
            }, this),
            better !== null && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: `mt-0.5 text-[11px] font-semibold ${better ? "text-maroon-700" : "text-maroon-900/55"}`,
                children: better ? "You lead" : `${theirName} leads`
            }, void 0, false, {
                fileName: "[project]/components/profile/CompareRings.tsx",
                lineNumber: 144,
                columnNumber: 25
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/profile/CompareRings.tsx",
        lineNumber: 136,
        columnNumber: 10
    }, this);
}
}),
"[project]/components/profile/PlayerRoundsList.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "PlayerRoundsList",
    ()=>PlayerRoundsList
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$profile$2f$ProfileRoundSheet$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/profile/ProfileRoundSheet.tsx [app-ssr] (ecmascript)");
"use client";
;
;
;
const SOURCE = {
    trip: "Golf trip",
    tournament: "Tournament",
    personal: "Logged myself",
    history: "Past trip",
    legacy: "The Maroon (imported)"
};
const day = (iso)=>new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC"
    }).format(new Date(`${iso}T12:00:00Z`));
function PlayerRoundsList({ rounds, name, avatarUrl }) {
    const [open, setOpen] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        "aria-label": "Golf rounds",
        className: "px-4 py-5",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                className: "m-0 font-condensed text-sm font-semibold uppercase tracking-wide text-gold-300",
                children: "Golf rounds"
            }, void 0, false, {
                fileName: "[project]/components/profile/PlayerRoundsList.tsx",
                lineNumber: 18,
                columnNumber: 5
            }, this),
            rounds.length === 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mt-2 text-cream-50/70",
                children: "Rounds you finish will show here."
            }, void 0, false, {
                fileName: "[project]/components/profile/PlayerRoundsList.tsx",
                lineNumber: 19,
                columnNumber: 28
            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ol", {
                className: "mt-2",
                children: rounds.map((round)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                        className: "border-t border-cream-50/10 first:border-t-0",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            onClick: ()=>setOpen(round),
                            "aria-haspopup": "dialog",
                            className: "flex w-full items-start justify-between gap-3 py-3 text-left focus-visible:rounded focus-visible:outline-2 focus-visible:outline-gold-300",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "min-w-0",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            className: "font-semibold text-cream-50",
                                            children: round.course.name
                                        }, void 0, false, {
                                            fileName: "[project]/components/profile/PlayerRoundsList.tsx",
                                            lineNumber: 24,
                                            columnNumber: 13
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            className: "text-sm text-cream-50/70",
                                            children: [
                                                day(round.datePlayed),
                                                " · ",
                                                round.sourceLabel ?? SOURCE[round.source],
                                                round.enteredBy === "organizer" ? " · Entered by organizer" : ""
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/components/profile/PlayerRoundsList.tsx",
                                            lineNumber: 25,
                                            columnNumber: 13
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            className: "text-sm text-cream-50/55",
                                            children: round.countsForHandicap ? `Counts · differential ${round.differential}` : `Not counted · ${round.notCountedReason}`
                                        }, void 0, false, {
                                            fileName: "[project]/components/profile/PlayerRoundsList.tsx",
                                            lineNumber: 26,
                                            columnNumber: 13
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/components/profile/PlayerRoundsList.tsx",
                                    lineNumber: 23,
                                    columnNumber: 11
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "text-xl font-bold text-cream-50",
                                    children: round.total
                                }, void 0, false, {
                                    fileName: "[project]/components/profile/PlayerRoundsList.tsx",
                                    lineNumber: 28,
                                    columnNumber: 11
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/profile/PlayerRoundsList.tsx",
                            lineNumber: 21,
                            columnNumber: 9
                        }, this)
                    }, round.id, false, {
                        fileName: "[project]/components/profile/PlayerRoundsList.tsx",
                        lineNumber: 20,
                        columnNumber: 53
                    }, this))
            }, void 0, false, {
                fileName: "[project]/components/profile/PlayerRoundsList.tsx",
                lineNumber: 20,
                columnNumber: 9
            }, this),
            open && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$profile$2f$ProfileRoundSheet$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ProfileRoundSheet"], {
                round: open,
                name: name,
                avatarUrl: avatarUrl,
                onClose: ()=>setOpen(null)
            }, open.id, false, {
                fileName: "[project]/components/profile/PlayerRoundsList.tsx",
                lineNumber: 31,
                columnNumber: 14
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/profile/PlayerRoundsList.tsx",
        lineNumber: 17,
        columnNumber: 10
    }, this);
}
}),
"[project]/components/profile/ProfileForm.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ProfileForm",
    ()=>ProfileForm
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileEdit$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/profileEdit.ts [app-ssr] (ecmascript)");
"use client";
;
;
;
;
const field = "flex flex-col gap-1.5 font-condensed text-sm font-semibold uppercase tracking-wide text-maroon-700";
const hint = "m-0 text-xs text-maroon-900/60";
const input = "min-h-12 w-full rounded-md border border-maroon-900/25 bg-white px-3 py-2 font-sans text-base normal-case tracking-normal text-maroon-900";
function ProfileForm({ mode, initial, onSave, onDone, onCancel, doneHref = "/profile" }) {
    const router = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRouter"])();
    const [displayName, setDisplayName] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initial.displayName);
    const [username, setUsername] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initial.username);
    const [bio, setBio] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initial.bio);
    const [saving, setSaving] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const usernameChanged = username.trim() !== initial.username;
    async function submit() {
        // Same checks as the server; the database still decides whether a username is free.
        const problem = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileEdit$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["nameProblem"])(displayName) ?? (mode === "setup" || usernameChanged ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileEdit$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["usernameProblem"])(username.trim()) : null);
        if (problem) {
            setError(problem);
            return;
        }
        setSaving(true);
        setError("");
        const body = mode === "setup" ? {
            displayName,
            username: username.trim()
        } : {
            displayName,
            ...usernameChanged && {
                username: username.trim()
            },
            ...initial.bioAvailable !== false && {
                bio
            }
        };
        try {
            if (onSave) {
                try {
                    await onSave(body);
                } catch (problem) {
                    setError(problem instanceof Error ? problem.message : "Couldn't save your profile.");
                    setSaving(false);
                    return;
                }
                if (onDone) onDone();
                else router.push(doneHref);
                return;
            }
            const response = await fetch("/api/account/profile", {
                method: mode === "setup" ? "POST" : "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(body)
            });
            const reply = await response.json().catch(()=>null);
            if (response.ok && reply?.ok) {
                if (onDone) onDone();
                else router.push(doneHref);
                router.refresh();
                return;
            }
            setError(reply?.error ?? "Couldn't save your profile. Try again.");
        } catch  {
            setError("Couldn't reach the server. Nothing was saved.");
        }
        setSaving(false);
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
        className: "mx-auto flex w-full max-w-[480px] flex-col gap-5 px-5 pb-32 pt-24 text-maroon-900",
        noValidate: true,
        "aria-label": mode === "setup" ? "Finish profile setup" : "Edit profile",
        onSubmit: (event)=>{
            event.preventDefault();
            void submit();
        },
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "m-0 font-serif text-2xl font-bold",
                        children: mode === "setup" ? "Finish setting up your profile" : "Edit profile"
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileForm.tsx",
                        lineNumber: 56,
                        columnNumber: 7
                    }, this),
                    mode === "setup" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "mt-2 text-maroon-900/70",
                        children: "Pick the name people see and a username for your profile link."
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileForm.tsx",
                        lineNumber: 57,
                        columnNumber: 28
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/profile/ProfileForm.tsx",
                lineNumber: 55,
                columnNumber: 5
            }, this),
            error && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                role: "alert",
                className: "rounded-md bg-red-50 px-3 py-2 text-sm text-red-800",
                children: error
            }, void 0, false, {
                fileName: "[project]/components/profile/ProfileForm.tsx",
                lineNumber: 59,
                columnNumber: 15
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                className: field,
                children: [
                    "Name",
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                        className: input,
                        value: displayName,
                        maxLength: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileEdit$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["NAME_MAX"],
                        autoComplete: "name",
                        onChange: (e)=>setDisplayName(e.target.value),
                        required: true
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileForm.tsx",
                        lineNumber: 61,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/profile/ProfileForm.tsx",
                lineNumber: 60,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex flex-col gap-1.5",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                        className: field,
                        children: [
                            "Username",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                className: input,
                                value: username,
                                maxLength: 30,
                                autoCapitalize: "none",
                                autoCorrect: "off",
                                spellCheck: false,
                                onChange: (e)=>setUsername(e.target.value),
                                required: true,
                                "aria-describedby": "username-rule"
                            }, void 0, false, {
                                fileName: "[project]/components/profile/ProfileForm.tsx",
                                lineNumber: 65,
                                columnNumber: 9
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/profile/ProfileForm.tsx",
                        lineNumber: 64,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        id: "username-rule",
                        className: hint,
                        children: [
                            __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileEdit$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["USERNAME_RULE"],
                            " Your profile link is /profile/",
                            username.trim() || "username",
                            "."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/profile/ProfileForm.tsx",
                        lineNumber: 67,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/profile/ProfileForm.tsx",
                lineNumber: 63,
                columnNumber: 5
            }, this),
            mode === "edit" && initial.bioAvailable !== false && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex flex-col gap-1.5",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                        className: field,
                        children: [
                            "Bio",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("textarea", {
                                className: `${input} min-h-32`,
                                value: bio,
                                maxLength: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileEdit$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["BIO_MAX"],
                                onChange: (e)=>setBio(e.target.value),
                                "aria-describedby": "bio-count"
                            }, void 0, false, {
                                fileName: "[project]/components/profile/ProfileForm.tsx",
                                lineNumber: 71,
                                columnNumber: 9
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/profile/ProfileForm.tsx",
                        lineNumber: 70,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        id: "bio-count",
                        className: hint,
                        children: [
                            bio.length,
                            " / ",
                            __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileEdit$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["BIO_MAX"]
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/profile/ProfileForm.tsx",
                        lineNumber: 73,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/profile/ProfileForm.tsx",
                lineNumber: 69,
                columnNumber: 59
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex gap-3",
                children: [
                    mode === "edit" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        className: "min-h-12 flex-1 rounded-pill border border-maroon-900/30 font-condensed text-sm font-semibold uppercase tracking-wide",
                        onClick: ()=>onCancel ? onCancel() : router.back(),
                        disabled: saving,
                        children: "Cancel"
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileForm.tsx",
                        lineNumber: 76,
                        columnNumber: 27
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "submit",
                        className: "min-h-12 flex-1 rounded-pill bg-maroon-900 font-condensed text-sm font-semibold uppercase tracking-wide text-cream-50 disabled:opacity-60",
                        disabled: saving,
                        children: saving ? "Saving…" : mode === "setup" ? "Create my profile" : "Save"
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileForm.tsx",
                        lineNumber: 77,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/profile/ProfileForm.tsx",
                lineNumber: 75,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/profile/ProfileForm.tsx",
        lineNumber: 53,
        columnNumber: 10
    }, this);
}
}),
"[project]/components/profile/ProfileHistory.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ProfileHistory",
    ()=>ProfileHistory
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-ssr] (ecmascript)");
;
;
const day = (iso)=>iso ? new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC"
    }).format(new Date(`${iso}T12:00:00Z`)) : null;
const heading = "m-0 mt-8 font-condensed text-sm font-semibold uppercase tracking-wide text-gold-300";
const muted = "mt-2 text-cream-50/70";
const row = "flex items-start justify-between gap-3 border-t border-cream-50/10 py-3 first:border-t-0";
function ProfileHistory({ trips, tournaments, teamHistory, isOwner }) {
    if (trips.status === "hidden" && tournaments.status === "hidden") return null;
    const legacyYears = teamHistory.filter((entry)=>entry.source === "legacy");
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
        children: [
            tournaments.status !== "hidden" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                "aria-label": "Tournaments",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                        className: heading,
                        children: "Tournaments"
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileHistory.tsx",
                        lineNumber: 19,
                        columnNumber: 7
                    }, this),
                    tournaments.status === "unavailable" && !legacyYears.length ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: muted,
                        children: "Tournaments can't be loaded right now."
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileHistory.tsx",
                        lineNumber: 20,
                        columnNumber: 70
                    }, this) : tournaments.status === "ok" && !tournaments.value.length && !legacyYears.length ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: muted,
                        children: isOwner ? "Tournaments you play in will show here." : "No public tournaments yet."
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileHistory.tsx",
                        lineNumber: 21,
                        columnNumber: 93
                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ol", {
                        className: "mt-2",
                        children: [
                            tournaments.status === "ok" && tournaments.value.map((t)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                    className: row,
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                                        href: t.href,
                                        className: "min-w-0",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                className: "font-semibold",
                                                children: [
                                                    t.year,
                                                    " · ",
                                                    t.name
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/components/profile/ProfileHistory.tsx",
                                                lineNumber: 25,
                                                columnNumber: 15
                                            }, this),
                                            t.team && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                className: "text-sm text-cream-50/70",
                                                children: [
                                                    t.team.name,
                                                    t.isCaptain ? " · Captain" : ""
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/components/profile/ProfileHistory.tsx",
                                                lineNumber: 26,
                                                columnNumber: 26
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/profile/ProfileHistory.tsx",
                                        lineNumber: 24,
                                        columnNumber: 13
                                    }, this)
                                }, t.href, false, {
                                    fileName: "[project]/components/profile/ProfileHistory.tsx",
                                    lineNumber: 23,
                                    columnNumber: 72
                                }, this)),
                            legacyYears.map((entry)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                    className: row,
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "min-w-0",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                className: "font-semibold",
                                                children: [
                                                    entry.year,
                                                    " · ",
                                                    entry.tournament
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/components/profile/ProfileHistory.tsx",
                                                lineNumber: 31,
                                                columnNumber: 15
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                className: "text-sm text-cream-50/70",
                                                children: entry.team
                                            }, void 0, false, {
                                                fileName: "[project]/components/profile/ProfileHistory.tsx",
                                                lineNumber: 32,
                                                columnNumber: 15
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/profile/ProfileHistory.tsx",
                                        lineNumber: 30,
                                        columnNumber: 13
                                    }, this)
                                }, `legacy-${entry.year}`, false, {
                                    fileName: "[project]/components/profile/ProfileHistory.tsx",
                                    lineNumber: 29,
                                    columnNumber: 39
                                }, this))
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/profile/ProfileHistory.tsx",
                        lineNumber: 22,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/profile/ProfileHistory.tsx",
                lineNumber: 18,
                columnNumber: 41
            }, this),
            trips.status !== "hidden" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                "aria-label": "Golf trips",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                        className: heading,
                        children: "Golf trips"
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileHistory.tsx",
                        lineNumber: 38,
                        columnNumber: 7
                    }, this),
                    trips.status === "unavailable" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: muted,
                        children: "Golf trips can't be loaded right now."
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileHistory.tsx",
                        lineNumber: 39,
                        columnNumber: 41
                    }, this) : trips.status === "ok" && !trips.value.current.length && !trips.value.past.length ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: muted,
                        children: "Golf trips you join will show here."
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileHistory.tsx",
                        lineNumber: 40,
                        columnNumber: 94
                    }, this) : trips.status === "ok" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ol", {
                        className: "mt-2",
                        children: [
                            ...trips.value.current,
                            ...trips.value.past
                        ].map((trip)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(TripRow, {
                                trip: trip,
                                past: trips.value.past.includes(trip)
                            }, trip.href, false, {
                                fileName: "[project]/components/profile/ProfileHistory.tsx",
                                lineNumber: 41,
                                columnNumber: 118
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileHistory.tsx",
                        lineNumber: 41,
                        columnNumber: 36
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/profile/ProfileHistory.tsx",
                lineNumber: 37,
                columnNumber: 35
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/profile/ProfileHistory.tsx",
        lineNumber: 17,
        columnNumber: 10
    }, this);
}
function TripRow({ trip, past }) {
    const dates = [
        day(trip.startDate),
        day(trip.endDate)
    ].filter(Boolean).join(" – ");
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
        className: row,
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
            href: trip.href,
            className: "min-w-0",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: "font-semibold",
                    children: trip.name
                }, void 0, false, {
                    fileName: "[project]/components/profile/ProfileHistory.tsx",
                    lineNumber: 50,
                    columnNumber: 7
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: "text-sm text-cream-50/70",
                    children: [
                        trip.destination,
                        dates || null,
                        past ? "Past" : null
                    ].filter(Boolean).join(" · ")
                }, void 0, false, {
                    fileName: "[project]/components/profile/ProfileHistory.tsx",
                    lineNumber: 51,
                    columnNumber: 7
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/components/profile/ProfileHistory.tsx",
            lineNumber: 49,
            columnNumber: 5
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/profile/ProfileHistory.tsx",
        lineNumber: 48,
        columnNumber: 10
    }, this);
}
}),
"[project]/components/profile/ProfileRoundSheet.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ProfileRoundSheet",
    ()=>ProfileRoundSheet
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$dom$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-dom.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/x.mjs [app-ssr] (ecmascript) <export default as X>");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$golf$2f$holeResult$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/golf/holeResult.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/components/platform/GolfTripMatch.module.css [app-ssr] (css module)");
"use client";
;
;
;
;
;
;
/**
 * Profile → Rounds → one round: the Golf Trip's public trip profile sheet (PlayerPublicTripProfile in
 * components/platform/GolfTripMatch.tsx), with the same styles, for just this round. One round tab (course · date), its
 * scorecard, then the snapshot: Round (+/−, Thru) and this round's Score and Handicap differential.
 *
 * The sheet, scorecard and drag-to-close are a copy of the trip's while GolfTripMatch.tsx is being worked on elsewhere;
 * later both should share one component so they can't drift apart.
 */ const shortDay = (iso)=>new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC"
    }).format(new Date(`${iso}T12:00:00Z`));
const toPar = (n)=>n === 0 ? "E" : n > 0 ? `+${n}` : String(n);
const initials = (name)=>name.trim().split(/\s+/).slice(0, 2).map((word)=>word[0]?.toUpperCase() ?? "").join("") || "?";
function ProfileRoundSheet({ round, name, avatarUrl, onClose }) {
    const dialogRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        const dialog = dialogRef.current;
        if (!dialog) return;
        dialog.showModal();
        return ()=>dialog.close();
    }, []);
    // Put it away: slide the sheet down, then close. Same for the X, a tap on the line at the top, and a drag down.
    const dismiss = ()=>{
        const dialog = dialogRef.current;
        if (!dialog || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            onClose();
            return;
        }
        dialog.style.transition = "translate 200ms ease-in";
        dialog.style.translate = "0 100%";
        window.setTimeout(onClose, 200);
    };
    // Drag the header down: past 90px (or a quick flick) closes it, otherwise it springs back. A still press on the line is a tap.
    const drag = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    const onDragStart = (event)=>{
        const target = event.target;
        if (target.closest("button")) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = {
            startY: event.clientY,
            startTime: event.timeStamp,
            dy: 0,
            onHandle: !!target.closest("[data-handle]")
        };
        if (dialogRef.current) dialogRef.current.style.transition = "none";
    };
    const onDragMove = (event)=>{
        const gesture = drag.current;
        if (!gesture || !dialogRef.current) return;
        gesture.dy = Math.max(0, event.clientY - gesture.startY);
        dialogRef.current.style.translate = `0 ${gesture.dy}px`;
    };
    const onDragEnd = (event)=>{
        const gesture = drag.current;
        drag.current = null;
        const dialog = dialogRef.current;
        if (!gesture || !dialog) return;
        const flick = gesture.dy / Math.max(1, event.timeStamp - gesture.startTime) > 0.5;
        if (gesture.dy > 90 || gesture.dy > 20 && flick || gesture.dy < 6 && gesture.onHandle) {
            dismiss();
            return;
        }
        dialog.style.transition = "translate 200ms ease-out";
        dialog.style.translate = "0 0";
    };
    // Holes in order; a hole with no par or score stays blank on the card and out of the +/−.
    const holes = Array.from({
        length: 18
    }, (_, i)=>round.holes.find((h)=>h.number === i + 1) ?? null);
    const scored = holes.filter((h)=>h !== null && Number.isInteger(h.strokes) && Number.isInteger(h.par));
    const roundToPar = scored.length ? toPar(scored.reduce((s, h)=>s + h.strokes - h.par, 0)) : "—";
    const tab = `${round.course.name} · ${shortDay(round.datePlayed)}`;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$dom$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["createPortal"])(/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dialog", {
        ref: dialogRef,
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].leaderboardScoreSheet,
        "aria-label": `${name} · ${tab}`,
        onCancel: onClose,
        onClick: (event)=>{
            if (event.target === event.currentTarget) {
                const r = event.currentTarget.getBoundingClientRect();
                if (event.clientY < r.top || event.clientX < r.left || event.clientX > r.right) onClose();
            }
        },
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].playerTripProfileHeader,
                onPointerDown: onDragStart,
                onPointerMove: onDragMove,
                onPointerUp: onDragEnd,
                onPointerCancel: onDragEnd,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].playerTripProfileHandle,
                        "data-handle": true,
                        "aria-hidden": true,
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].scoreSheetHandle
                        }, void 0, false, {
                            fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                            lineNumber: 73,
                            columnNumber: 80
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                        lineNumber: 73,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].playerTripProfileAvatar,
                        "aria-hidden": true,
                        children: avatarUrl ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                            src: avatarUrl,
                            alt: ""
                        }, void 0, false, {
                            fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                            lineNumber: 76,
                            columnNumber: 22
                        }, this) : initials(name)
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                        lineNumber: 74,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        children: name
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                        lineNumber: 78,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].playerTripProfileClose,
                        onClick: dismiss,
                        autoFocus: true,
                        "aria-label": "Close round",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__["X"], {
                            size: 18,
                            strokeWidth: 2.25,
                            "aria-hidden": true
                        }, void 0, false, {
                            fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                            lineNumber: 79,
                            columnNumber: 124
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                        lineNumber: 79,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                lineNumber: 72,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].profileRoundTabs,
                role: "tablist",
                "aria-label": "Round",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                    type: "button",
                    role: "tab",
                    id: "profile-history-round-tab",
                    "aria-controls": "profile-history-round-panel",
                    "aria-selected": true,
                    children: tab
                }, void 0, false, {
                    fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                    lineNumber: 82,
                    columnNumber: 7
                }, this)
            }, void 0, false, {
                fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                lineNumber: 81,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                id: "profile-history-round-panel",
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].playerTripProfileScorecard,
                role: "tabpanel",
                "aria-labelledby": "profile-history-round-tab",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(Scorecard, {
                    par: holes.map((h)=>h?.par ?? null),
                    scores: holes.map((h)=>h?.strokes ?? null),
                    name: name
                }, void 0, false, {
                    fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                    lineNumber: 85,
                    columnNumber: 7
                }, this)
            }, void 0, false, {
                fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                lineNumber: 84,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].profileRoundSnapshot,
                "aria-label": "Round snapshot",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].snapshotSections,
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].snapshotColumn,
                            role: "group",
                            "aria-label": "Round snapshot",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h4", {
                                    children: "Round"
                                }, void 0, false, {
                                    fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                                    lineNumber: 90,
                                    columnNumber: 11
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dl", {
                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].snapshotPill,
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dt", {
                                                    children: "+/−"
                                                }, void 0, false, {
                                                    fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                                                    lineNumber: 92,
                                                    columnNumber: 18
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dd", {
                                                    children: roundToPar
                                                }, void 0, false, {
                                                    fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                                                    lineNumber: 92,
                                                    columnNumber: 36
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                                            lineNumber: 92,
                                            columnNumber: 13
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dt", {
                                                    children: "Thru"
                                                }, void 0, false, {
                                                    fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                                                    lineNumber: 93,
                                                    columnNumber: 18
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dd", {
                                                    children: scored.length || "—"
                                                }, void 0, false, {
                                                    fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                                                    lineNumber: 93,
                                                    columnNumber: 31
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                                            lineNumber: 93,
                                            columnNumber: 13
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                                    lineNumber: 91,
                                    columnNumber: 11
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                            lineNumber: 89,
                            columnNumber: 9
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].snapshotDivider,
                            "aria-hidden": true
                        }, void 0, false, {
                            fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                            lineNumber: 96,
                            columnNumber: 9
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].snapshotColumn,
                            role: "group",
                            "aria-label": "Score and handicap",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h4", {
                                    children: [
                                        round.holesPlayed,
                                        " holes"
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                                    lineNumber: 98,
                                    columnNumber: 11
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dl", {
                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].snapshotPill,
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dt", {
                                                    children: "Score"
                                                }, void 0, false, {
                                                    fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                                                    lineNumber: 100,
                                                    columnNumber: 18
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dd", {
                                                    children: round.total
                                                }, void 0, false, {
                                                    fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                                                    lineNumber: 100,
                                                    columnNumber: 32
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                                            lineNumber: 100,
                                            columnNumber: 13
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dt", {
                                                    children: "Handicap"
                                                }, void 0, false, {
                                                    fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                                                    lineNumber: 102,
                                                    columnNumber: 18
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dd", {
                                                    "aria-label": round.countsForHandicap && round.differential !== null ? undefined : "Not counted",
                                                    children: round.countsForHandicap && round.differential !== null ? round.differential.toFixed(1) : "—"
                                                }, void 0, false, {
                                                    fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                                                    lineNumber: 102,
                                                    columnNumber: 35
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                                            lineNumber: 102,
                                            columnNumber: 13
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                                    lineNumber: 99,
                                    columnNumber: 11
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                            lineNumber: 97,
                            columnNumber: 9
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                    lineNumber: 88,
                    columnNumber: 7
                }, this)
            }, void 0, false, {
                fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                lineNumber: 87,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
        lineNumber: 71,
        columnNumber: 23
    }, this), document.body);
}
/** The trip's scorecard (Hole / Par / Score, OUT / IN / TOT, birdie circles and bogey boxes). */ function Scorecard({ par, scores, name }) {
    const sum = (values)=>{
        const played = values.filter((v)=>v !== null);
        return played.length ? played.reduce((a, b)=>a + b, 0) : null;
    };
    const nine = (start)=>Array.from({
            length: 9
        }, (_, i)=>start + i);
    const columns = [
        ...nine(0).map((i)=>({
                label: String(i + 1),
                par: par[i],
                score: scores[i]
            })),
        {
            label: "OUT",
            par: sum(par.slice(0, 9)),
            score: sum(scores.slice(0, 9)),
            total: true
        },
        ...nine(9).map((i)=>({
                label: String(i + 1),
                par: par[i],
                score: scores[i]
            })),
        {
            label: "IN",
            par: sum(par.slice(9, 18)),
            score: sum(scores.slice(9, 18)),
            total: true
        },
        {
            label: "TOT",
            par: sum(par),
            score: sum(scores),
            total: true
        }
    ];
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].scorecard,
        role: "region",
        "aria-label": `${name} scorecard`,
        tabIndex: 0,
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("table", {
            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].scorecardTable,
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tbody", {
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tr", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                scope: "row",
                                children: "Hole"
                            }, void 0, false, {
                                fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                                lineNumber: 127,
                                columnNumber: 13
                            }, this),
                            columns.map((c)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                    className: c.total ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].totalCell : "",
                                    children: c.label
                                }, c.label, false, {
                                    fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                                    lineNumber: 127,
                                    columnNumber: 58
                                }, this))
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                        lineNumber: 127,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tr", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                scope: "row",
                                children: "Par"
                            }, void 0, false, {
                                fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                                lineNumber: 128,
                                columnNumber: 13
                            }, this),
                            columns.map((c)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                    className: c.total ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].totalCell : "",
                                    children: c.par ?? ""
                                }, c.label, false, {
                                    fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                                    lineNumber: 128,
                                    columnNumber: 57
                                }, this))
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                        lineNumber: 128,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tr", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                scope: "row",
                                children: "Score"
                            }, void 0, false, {
                                fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                                lineNumber: 129,
                                columnNumber: 13
                            }, this),
                            columns.map((c)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                    className: c.total ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].totalCell : "",
                                    children: c.score === null ? "" : c.total || c.par === null ? c.score : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: scoreMark(c.score - c.par),
                                        children: c.score
                                    }, void 0, false, {
                                        fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                                        lineNumber: 130,
                                        columnNumber: 74
                                    }, this)
                                }, c.label, false, {
                                    fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                                    lineNumber: 129,
                                    columnNumber: 59
                                }, this))
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                        lineNumber: 129,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
                lineNumber: 126,
                columnNumber: 7
            }, this)
        }, void 0, false, {
            fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
            lineNumber: 125,
            columnNumber: 5
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/profile/ProfileRoundSheet.tsx",
        lineNumber: 124,
        columnNumber: 10
    }, this);
}
/** Birdie circle / eagle-or-better double circle / bogey box / double box, from the shared hole classifier. */ function scoreMark(diff) {
    const { outline, rings } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$golf$2f$holeResult$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["shapeForToPar"])(diff);
    if (outline === "none") return __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].mark;
    return `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].mark} ${outline === "circle" ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].circle : __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].box}${rings === 2 ? ` ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripMatch$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].double}` : ""}`;
}
}),
"[project]/components/profile/ProfileStats.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ProfileStats",
    ()=>ProfileStats
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$roundStats$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/roundStats.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$profile$2f$CompareRings$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/profile/CompareRings.tsx [app-ssr] (ecmascript)");
"use client";
;
;
;
;
/**
 * Profile → Stats: every stat the rounds support (lib/profile/roundStats.ts), as tiles, one score-trend line, simple
 * single-colour bars and meters. Sections without data (e.g. putting when no round kept stats) are left out.
 */ const card = "rounded-2xl border border-maroon-900/12 bg-white p-4 shadow-[0_1px_2px_rgba(29,11,17,.05)]";
const heading = "m-0 font-condensed text-xs font-semibold uppercase tracking-[0.14em] text-maroon-700";
function ProfileStats({ rounds, isOwner }) {
    const stats = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$roundStats$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["roundStats"])(rounds);
    if (!stats) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
        className: "px-4 py-5 text-center text-cream-50/70",
        children: isOwner ? "Stats will show here once you finish rounds." : "No stats to show yet."
    }, void 0, false, {
        fileName: "[project]/components/profile/ProfileStats.tsx",
        lineNumber: 17,
        columnNumber: 22
    }, this);
    const showsHoleStats = stats.putting || stats.driving || stats.approach || stats.scrambling;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        "aria-label": "Round stats",
        className: "grid gap-3",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(StatRow, {
                        label: "Headline stats",
                        items: [
                            [
                                "Handicap",
                                stats.handicapIndex === null ? "—" : stats.handicapIndex.toFixed(1)
                            ],
                            [
                                "Scoring Avg.",
                                stats.average18 === null ? "—" : stats.average18.toFixed(1)
                            ],
                            [
                                "Scoring Avg adj",
                                stats.adjustedAverage18 === null ? "—" : stats.adjustedAverage18.toFixed(1)
                            ],
                            [
                                "Low Score",
                                stats.best18 ? String(stats.best18.total) : "—"
                            ]
                        ]
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileStats.tsx",
                        lineNumber: 21,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("hr", {
                        className: "m-0 border-0 border-t border-cream-50/15"
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileStats.tsx",
                        lineNumber: 27,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(StatRow, {
                        label: "Scoring by par",
                        items: [
                            3,
                            4,
                            5
                        ].map((par)=>{
                            const p = stats.byPar.find((entry)=>entry.par === par);
                            return [
                                `Par ${par}s`,
                                p ? p.average.toFixed(2) : "—"
                            ];
                        })
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileStats.tsx",
                        lineNumber: 29,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(StrokesGained, {}, void 0, false, {
                        fileName: "[project]/components/profile/ProfileStats.tsx",
                        lineNumber: 33,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/profile/ProfileStats.tsx",
                lineNumber: 20,
                columnNumber: 5
            }, this),
            isOwner && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$profile$2f$CompareRings$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["CompareRings"], {
                mine: stats
            }, void 0, false, {
                fileName: "[project]/components/profile/ProfileStats.tsx",
                lineNumber: 35,
                columnNumber: 17
            }, this),
            showsHoleStats && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: card,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                        className: heading,
                        children: "Tee to green"
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileStats.tsx",
                        lineNumber: 37,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "mt-3 grid gap-3",
                        children: [
                            stats.driving && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(Meter, {
                                label: "Fairways hit",
                                value: stats.driving.fairwayPct,
                                note: `${stats.driving.missLeftPct !== null ? `Misses left ${stats.driving.missLeftPct}% · right ${stats.driving.missRightPct}% · ` : ""}${stats.driving.holes} drives`
                            }, void 0, false, {
                                fileName: "[project]/components/profile/ProfileStats.tsx",
                                lineNumber: 39,
                                columnNumber: 27
                            }, this),
                            stats.approach && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(Meter, {
                                label: "Greens in regulation",
                                value: stats.approach.girPct,
                                note: `${stats.approach.holes} holes`
                            }, void 0, false, {
                                fileName: "[project]/components/profile/ProfileStats.tsx",
                                lineNumber: 40,
                                columnNumber: 28
                            }, this),
                            stats.scrambling && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(Meter, {
                                label: "Scrambling",
                                value: stats.scrambling.pct,
                                note: `Par or better after missing the green · ${stats.scrambling.chances} chances`
                            }, void 0, false, {
                                fileName: "[project]/components/profile/ProfileStats.tsx",
                                lineNumber: 41,
                                columnNumber: 30
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/profile/ProfileStats.tsx",
                        lineNumber: 38,
                        columnNumber: 7
                    }, this),
                    stats.putting && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dl", {
                        className: "mt-4 grid grid-cols-3 gap-2 border-t border-maroon-900/10 pt-3 text-center",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dt", {
                                        className: "text-xs text-maroon-900/60",
                                        children: "Putts / round"
                                    }, void 0, false, {
                                        fileName: "[project]/components/profile/ProfileStats.tsx",
                                        lineNumber: 44,
                                        columnNumber: 14
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dd", {
                                        className: "m-0 font-serif text-xl font-bold",
                                        children: stats.putting.perRound
                                    }, void 0, false, {
                                        fileName: "[project]/components/profile/ProfileStats.tsx",
                                        lineNumber: 44,
                                        columnNumber: 75
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/profile/ProfileStats.tsx",
                                lineNumber: 44,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dt", {
                                        className: "text-xs text-maroon-900/60",
                                        children: "1-putts"
                                    }, void 0, false, {
                                        fileName: "[project]/components/profile/ProfileStats.tsx",
                                        lineNumber: 45,
                                        columnNumber: 14
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dd", {
                                        className: "m-0 font-serif text-xl font-bold",
                                        children: [
                                            stats.putting.onePuttPct,
                                            "%"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/profile/ProfileStats.tsx",
                                        lineNumber: 45,
                                        columnNumber: 69
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/profile/ProfileStats.tsx",
                                lineNumber: 45,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dt", {
                                        className: "text-xs text-maroon-900/60",
                                        children: "3-putts"
                                    }, void 0, false, {
                                        fileName: "[project]/components/profile/ProfileStats.tsx",
                                        lineNumber: 46,
                                        columnNumber: 14
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dd", {
                                        className: "m-0 font-serif text-xl font-bold",
                                        children: [
                                            stats.putting.threePuttPct,
                                            "%"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/profile/ProfileStats.tsx",
                                        lineNumber: 46,
                                        columnNumber: 69
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/profile/ProfileStats.tsx",
                                lineNumber: 46,
                                columnNumber: 9
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/profile/ProfileStats.tsx",
                        lineNumber: 43,
                        columnNumber: 25
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/profile/ProfileStats.tsx",
                lineNumber: 36,
                columnNumber: 24
            }, this),
            stats.courses.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: card,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                        className: heading,
                        children: "Most played"
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileStats.tsx",
                        lineNumber: 50,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ol", {
                        className: "mt-2",
                        children: stats.courses.map((c)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                className: "flex items-baseline justify-between gap-3 border-t border-maroon-900/10 py-2.5 first:border-t-0",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "min-w-0 truncate font-semibold",
                                        children: c.name
                                    }, void 0, false, {
                                        fileName: "[project]/components/profile/ProfileStats.tsx",
                                        lineNumber: 53,
                                        columnNumber: 11
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "shrink-0 text-sm text-maroon-900/65",
                                        children: [
                                            c.rounds,
                                            " ",
                                            c.rounds === 1 ? "round" : "rounds",
                                            c.best !== null && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                                                children: [
                                                    " · best ",
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                                        className: "text-maroon-900",
                                                        children: c.best
                                                    }, void 0, false, {
                                                        fileName: "[project]/components/profile/ProfileStats.tsx",
                                                        lineNumber: 54,
                                                        columnNumber: 143
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/components/profile/ProfileStats.tsx",
                                                lineNumber: 54,
                                                columnNumber: 133
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/profile/ProfileStats.tsx",
                                        lineNumber: 54,
                                        columnNumber: 11
                                    }, this)
                                ]
                            }, c.name, true, {
                                fileName: "[project]/components/profile/ProfileStats.tsx",
                                lineNumber: 52,
                                columnNumber: 35
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileStats.tsx",
                        lineNumber: 51,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/profile/ProfileStats.tsx",
                lineNumber: 49,
                columnNumber: 34
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/profile/ProfileStats.tsx",
        lineNumber: 19,
        columnNumber: 10
    }, this);
}
const SG_AREAS = [
    "SG Approach",
    "SG Tee",
    "SG Putting",
    "SG Short game"
];
/**
 * Strokes gained, by area: a selector in the same look as the Golf Trip's Home · Golf · Venue · Itinerary tabs
 * (GolfTripHome.module.css .tripTabs). True strokes gained needs each shot's distance to the hole, which rounds don't
 * record yet, so each area says so instead of showing a made-up number.
 */ function StrokesGained() {
    const [area, setArea] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(SG_AREAS[0]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        "aria-label": "Strokes gained",
        className: "mt-2",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                role: "tablist",
                "aria-label": "Strokes gained areas",
                className: "relative grid w-full auto-cols-fr grid-flow-col before:pointer-events-none before:absolute before:inset-x-0 before:bottom-0 before:h-[2px] before:bg-[rgba(251,248,241,.18)]",
                children: SG_AREAS.map((name)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        role: "tab",
                        "aria-selected": area === name,
                        onClick: ()=>setArea(name),
                        className: `relative min-h-11 whitespace-nowrap px-0.5 font-sans text-[13px] font-bold leading-tight tracking-[.01em] transition-[color,text-shadow] duration-150 after:absolute after:inset-x-0 after:bottom-[2px] after:z-[1] after:h-[2px] after:bg-[#dcc495] after:transition-opacity focus-visible:rounded focus-visible:outline-2 focus-visible:outline-[#dcc495] ${area === name ? "text-[#fbf8f1] [text-shadow:0_0_12px_rgba(251,248,241,.55)] after:opacity-100" : "text-white/55 after:opacity-0 hover:text-white/85"}`,
                        children: name
                    }, name, false, {
                        fileName: "[project]/components/profile/ProfileStats.tsx",
                        lineNumber: 73,
                        columnNumber: 31
                    }, this))
            }, void 0, false, {
                fileName: "[project]/components/profile/ProfileStats.tsx",
                lineNumber: 71,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                role: "tabpanel",
                "aria-label": area,
                className: "m-0 px-4 py-5 text-center text-sm text-cream-50/70",
                children: [
                    area,
                    " needs each shot's distance to the hole. It's coming once scoring tracks shot distances."
                ]
            }, void 0, true, {
                fileName: "[project]/components/profile/ProfileStats.tsx",
                lineNumber: 78,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/profile/ProfileStats.tsx",
        lineNumber: 70,
        columnNumber: 10
    }, this);
}
/** A row of stats: the words on one line, each number under its word (no boxes). "—" = not enough rounds yet. */ function StatRow({ label, items }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dl", {
        className: `grid gap-2 py-3 text-center text-cream-50 ${items.length === 4 ? "grid-cols-4" : "grid-cols-3"}`,
        "aria-label": label,
        children: items.map(([label, value])=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex min-w-0 flex-col items-center gap-1",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dt", {
                        className: "whitespace-nowrap font-condensed text-xs text-cream-50/70",
                        children: label
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileStats.tsx",
                        lineNumber: 88,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dd", {
                        className: "m-0 font-serif text-xl font-bold leading-none",
                        children: value
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileStats.tsx",
                        lineNumber: 89,
                        columnNumber: 7
                    }, this)
                ]
            }, label, true, {
                fileName: "[project]/components/profile/ProfileStats.tsx",
                lineNumber: 87,
                columnNumber: 36
            }, this))
    }, void 0, false, {
        fileName: "[project]/components/profile/ProfileStats.tsx",
        lineNumber: 86,
        columnNumber: 10
    }, this);
}
function Meter({ label, value, note }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex items-baseline justify-between gap-2",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "text-sm font-semibold",
                        children: label
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileStats.tsx",
                        lineNumber: 96,
                        columnNumber: 64
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "font-serif text-xl font-bold tabular-nums",
                        children: [
                            value,
                            "%"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/profile/ProfileStats.tsx",
                        lineNumber: 96,
                        columnNumber: 118
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/profile/ProfileStats.tsx",
                lineNumber: 96,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mt-1 h-2.5 overflow-hidden rounded-full bg-maroon-900/8",
                role: "meter",
                "aria-label": label,
                "aria-valuenow": value,
                "aria-valuemin": 0,
                "aria-valuemax": 100,
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                    className: "block h-full rounded-full bg-maroon-700",
                    style: {
                        width: `${value}%`
                    }
                }, void 0, false, {
                    fileName: "[project]/components/profile/ProfileStats.tsx",
                    lineNumber: 97,
                    columnNumber: 170
                }, this)
            }, void 0, false, {
                fileName: "[project]/components/profile/ProfileStats.tsx",
                lineNumber: 97,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "m-0 mt-1 text-xs text-maroon-900/55",
                children: note
            }, void 0, false, {
                fileName: "[project]/components/profile/ProfileStats.tsx",
                lineNumber: 98,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/profile/ProfileStats.tsx",
        lineNumber: 95,
        columnNumber: 10
    }, this);
}
}),
"[project]/components/profile/ProfileView.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ProfileView",
    ()=>ProfileView
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/image.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$pencil$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Pencil$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/pencil.mjs [app-ssr] (ecmascript) <export default as Pencil>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$settings$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Settings$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/settings.mjs [app-ssr] (ecmascript) <export default as Settings>");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$portal$2f$handicap$2f$HandicapHome$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/portal/handicap/HandicapHome.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$profile$2f$PlayerRoundsList$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/profile/PlayerRoundsList.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$profile$2f$ProfileStats$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/profile/ProfileStats.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorBridge$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/dev/SimulatorBridge.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfileRounds$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleProfileRounds.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileReadModel$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/profileReadModel.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$profile$2f$ProfileHistory$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/profile/ProfileHistory.tsx [app-ssr] (ecmascript)");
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
const TABS = [
    {
        key: "overview",
        label: "Overview"
    },
    {
        key: "rounds",
        label: "Rounds"
    },
    {
        key: "stats",
        label: "Stats"
    }
];
const empty = "px-4 py-5 text-center text-cream-50/70";
function ProfileView({ profile: real, friendsCount = null, links = {
    settings: "/settings",
    edit: "/settings"
} }) {
    const [tab, setTab] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("overview");
    // App simulator (dev only) → Profile → "Sample stats data": my own profile shows made-up rounds instead of my real ones.
    const sample = (0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorBridge$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useSimulator"])()?.state.sampleStats === true && real.isOwner;
    const profile = sample ? withSampleRounds(real) : real;
    const { identity, legacy, isOwner } = profile;
    const isPrivate = profile.access === "private";
    return(// Extend the profile background through the bottom-menu padding. Every tab sits on dark maroon, so the top
    // section's curve shows the same way on Overview, Rounds and Stats.
    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "flex min-h-screen min-w-0 flex-col bg-maroon-900 text-maroon-900 mb-[calc(-5.75rem-env(safe-area-inset-bottom))] lg:mb-0",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
                className: "relative z-10 flex min-h-[228px] flex-col rounded-b-3xl bg-cream-50 text-maroon-900 px-5 pb-3 pt-[70px]",
                children: [
                    isOwner && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                        href: links.settings,
                        "aria-label": "Settings",
                        className: "absolute right-4 top-6 flex h-11 w-11 items-center justify-center rounded-full text-maroon-900 hover:text-maroon-700",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$settings$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Settings$3e$__["Settings"], {
                            size: 28,
                            "aria-hidden": "true"
                        }, void 0, false, {
                            fileName: "[project]/components/profile/ProfileView.tsx",
                            lineNumber: 43,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileView.tsx",
                        lineNumber: 42,
                        columnNumber: 21
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "mx-auto w-full max-w-[640px]",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "flex items-center gap-4",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "relative shrink-0",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "flex h-[82px] w-[82px] items-center justify-center overflow-hidden rounded-full bg-cream-50 font-condensed text-[26px] font-bold text-maroon-900 shadow-[0_0_0_3px_#380001]",
                                                children: identity.avatarSrc ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                                                    src: identity.avatarSrc,
                                                    alt: "",
                                                    width: 82,
                                                    height: 82,
                                                    unoptimized: true,
                                                    className: "h-full w-full object-cover"
                                                }, void 0, false, {
                                                    fileName: "[project]/components/profile/ProfileView.tsx",
                                                    lineNumber: 52,
                                                    columnNumber: 21
                                                }, this) : identity.initials
                                            }, void 0, false, {
                                                fileName: "[project]/components/profile/ProfileView.tsx",
                                                lineNumber: 50,
                                                columnNumber: 15
                                            }, this),
                                            identity.canEditBio && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                                                href: links.edit,
                                                "aria-label": "Edit profile in Settings",
                                                className: "absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border-2 border-maroon-900 bg-cream-50 text-maroon-900",
                                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$pencil$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Pencil$3e$__["Pencil"], {
                                                    size: 16,
                                                    "aria-hidden": "true"
                                                }, void 0, false, {
                                                    fileName: "[project]/components/profile/ProfileView.tsx",
                                                    lineNumber: 58,
                                                    columnNumber: 19
                                                }, this)
                                            }, void 0, false, {
                                                fileName: "[project]/components/profile/ProfileView.tsx",
                                                lineNumber: 56,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/profile/ProfileView.tsx",
                                        lineNumber: 49,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "min-w-0 flex-1",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                                className: "truncate text-center font-serif text-sm font-bold leading-tight",
                                                title: identity.displayName,
                                                children: identity.displayName
                                            }, void 0, false, {
                                                fileName: "[project]/components/profile/ProfileView.tsx",
                                                lineNumber: 64,
                                                columnNumber: 13
                                            }, this),
                                            !isPrivate && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dl", {
                                                className: "mt-2 grid grid-cols-3 text-center",
                                                "aria-label": "Profile numbers",
                                                children: [
                                                    [
                                                        "Rounds",
                                                        String(profile.modernStats?.roundsPlayed ?? 0)
                                                    ],
                                                    [
                                                        "Friends",
                                                        friendsCount === null ? "—" : String(friendsCount)
                                                    ],
                                                    [
                                                        "Handicap",
                                                        profile.modernStats?.handicapIndex == null ? "—" : String(profile.modernStats.handicapIndex)
                                                    ]
                                                ].map(([label, value])=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        className: "flex flex-col-reverse items-center gap-1",
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dt", {
                                                                className: "font-condensed text-sm text-maroon-900/70",
                                                                children: label
                                                            }, void 0, false, {
                                                                fileName: "[project]/components/profile/ProfileView.tsx",
                                                                lineNumber: 68,
                                                                columnNumber: 19
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dd", {
                                                                className: "m-0 font-serif text-sm font-bold leading-none",
                                                                children: value
                                                            }, void 0, false, {
                                                                fileName: "[project]/components/profile/ProfileView.tsx",
                                                                lineNumber: 69,
                                                                columnNumber: 19
                                                            }, this)
                                                        ]
                                                    }, label, true, {
                                                        fileName: "[project]/components/profile/ProfileView.tsx",
                                                        lineNumber: 67,
                                                        columnNumber: 17
                                                    }, this))
                                            }, void 0, false, {
                                                fileName: "[project]/components/profile/ProfileView.tsx",
                                                lineNumber: 65,
                                                columnNumber: 28
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/profile/ProfileView.tsx",
                                        lineNumber: 62,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/profile/ProfileView.tsx",
                                lineNumber: 48,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "mt-3 break-all text-sm font-semibold text-maroon-900/80",
                                children: [
                                    "@",
                                    identity.username
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/profile/ProfileView.tsx",
                                lineNumber: 75,
                                columnNumber: 11
                            }, this),
                            identity.bio && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "mt-1 whitespace-pre-line text-[13px] leading-snug text-maroon-900/85",
                                children: identity.bio
                            }, void 0, false, {
                                fileName: "[project]/components/profile/ProfileView.tsx",
                                lineNumber: 76,
                                columnNumber: 28
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/profile/ProfileView.tsx",
                        lineNumber: 45,
                        columnNumber: 9
                    }, this),
                    !isPrivate && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
                        className: "mx-auto mt-4 flex min-h-14 w-full max-w-[640px] justify-around",
                        "aria-label": "Profile sections",
                        children: TABS.map((t)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                onClick: ()=>setTab(t.key),
                                "aria-pressed": tab === t.key,
                                className: `relative flex min-h-14 flex-1 items-center justify-center px-2 font-condensed text-lg tracking-wide ${tab === t.key ? "font-bold text-maroon-900 after:absolute after:bottom-1 after:h-[3px] after:w-8 after:rounded-full after:bg-maroon-900" : "font-medium text-maroon-900/65"}`,
                                children: t.label
                            }, t.key, false, {
                                fileName: "[project]/components/profile/ProfileView.tsx",
                                lineNumber: 80,
                                columnNumber: 13
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/components/profile/ProfileView.tsx",
                        lineNumber: 78,
                        columnNumber: 24
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/profile/ProfileView.tsx",
                lineNumber: 41,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
                className: "relative mx-auto -mt-6 w-full max-w-[640px] flex-1 bg-maroon-900 px-4 pb-32 pt-12",
                children: isPrivate ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: empty,
                    children: "This profile is private."
                }, void 0, false, {
                    fileName: "[project]/components/profile/ProfileView.tsx",
                    lineNumber: 89,
                    columnNumber: 22
                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        tab === "rounds" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                            "aria-label": "Rounds",
                            className: "-mx-4 -mt-6 bg-maroon-900 text-cream-50",
                            children: [
                                legacy?.handicap ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$portal$2f$handicap$2f$HandicapHome$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["HandicapHome"], {
                                    playerName: identity.displayName,
                                    playerSlug: legacy.playerSlug,
                                    summary: legacy.handicap.summary,
                                    archivedRounds: legacy.handicap.archivedRounds,
                                    team: null,
                                    initialTab: "overall",
                                    readOnly: true,
                                    appearance: "leaderboard"
                                }, void 0, false, {
                                    fileName: "[project]/components/profile/ProfileView.tsx",
                                    lineNumber: 94,
                                    columnNumber: 17
                                }, this) : legacy && isOwner && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "px-4 py-5 text-center text-cream-50/70",
                                    children: "Maroon round history is unavailable right now."
                                }, void 0, false, {
                                    fileName: "[project]/components/profile/ProfileView.tsx",
                                    lineNumber: 97,
                                    columnNumber: 40
                                }, this),
                                profile.rounds.status === "unavailable" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "px-4 py-5 text-center text-cream-50/70",
                                    children: "Rounds can't be loaded right now."
                                }, void 0, false, {
                                    fileName: "[project]/components/profile/ProfileView.tsx",
                                    lineNumber: 99,
                                    columnNumber: 19
                                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$profile$2f$PlayerRoundsList$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["PlayerRoundsList"], {
                                    rounds: profile.rounds.status === "ok" ? profile.rounds.value : [],
                                    name: identity.displayName,
                                    avatarUrl: identity.avatarSrc
                                }, void 0, false, {
                                    fileName: "[project]/components/profile/ProfileView.tsx",
                                    lineNumber: 100,
                                    columnNumber: 19
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/profile/ProfileView.tsx",
                            lineNumber: 91,
                            columnNumber: 13
                        }, this),
                        tab === "stats" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                            "aria-label": "Stats",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$profile$2f$ProfileStats$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ProfileStats"], {
                                rounds: profile.rounds.status === "ok" ? profile.rounds.value : [],
                                isOwner: isOwner
                            }, void 0, false, {
                                fileName: "[project]/components/profile/ProfileView.tsx",
                                lineNumber: 105,
                                columnNumber: 15
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/components/profile/ProfileView.tsx",
                            lineNumber: 104,
                            columnNumber: 13
                        }, this),
                        tab === "overview" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                            "aria-label": "Overview",
                            className: "text-cream-50",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$profile$2f$ProfileHistory$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ProfileHistory"], {
                                trips: profile.trips,
                                tournaments: profile.tournaments,
                                teamHistory: profile.teamHistory,
                                isOwner: isOwner
                            }, void 0, false, {
                                fileName: "[project]/components/profile/ProfileView.tsx",
                                lineNumber: 110,
                                columnNumber: 15
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/components/profile/ProfileView.tsx",
                            lineNumber: 109,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/profile/ProfileView.tsx",
                    lineNumber: 89,
                    columnNumber: 74
                }, this)
            }, void 0, false, {
                fileName: "[project]/components/profile/ProfileView.tsx",
                lineNumber: 88,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/profile/ProfileView.tsx",
        lineNumber: 40,
        columnNumber: 5
    }, this));
}
/** DEV ONLY (simulator condition): the same profile with 25 made-up rounds, so Stats and Compare can be previewed. */ function withSampleRounds(profile) {
    const rounds = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfileRounds$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["sampleProfileRounds"])(25, 0, 7);
    return {
        ...profile,
        rounds: {
            status: "ok",
            value: rounds
        },
        modernStats: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileReadModel$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["modernStats"])(rounds)
    };
}
}),
];

//# sourceMappingURL=components_profile_0jwyvtu._.js.map