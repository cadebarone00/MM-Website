(globalThis["TURBOPACK"] || (globalThis["TURBOPACK"] = [])).push([typeof document === "object" ? document.currentScript : undefined,
"[project]/components/AccountBadge.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "AccountBadge",
    ()=>AccountBadge
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$chevron$2d$right$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ChevronRight$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/chevron-right.mjs [app-client] (ecmascript) <export default as ChevronRight>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$log$2d$out$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__LogOut$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/log-out.mjs [app-client] (ecmascript) <export default as LogOut>");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$ui$2f$Avatar$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/ui/Avatar.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$ui$2f$AdminAvatar$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/ui/AdminAvatar.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$useAccountSession$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/useAccountSession.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$SignOutConfirmDialog$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/SignOutConfirmDialog.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/index.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
;
;
;
;
;
function AccountBadge({ position }) {
    _s();
    const session = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$useAccountSession$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useAccountSession"])();
    const [open, setOpen] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [confirmingSignOut, setConfirmingSignOut] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const containerRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "AccountBadge.useEffect": ()=>{
            if (!open) return;
            function closeWhenClickedOutside(event) {
                if (!containerRef.current?.contains(event.target)) setOpen(false);
            }
            document.addEventListener("mousedown", closeWhenClickedOutside);
            return ({
                "AccountBadge.useEffect": ()=>document.removeEventListener("mousedown", closeWhenClickedOutside)
            })["AccountBadge.useEffect"];
        }
    }["AccountBadge.useEffect"], [
        open
    ]);
    if (!session) {
        if (position !== "footer") {
            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex items-center gap-2",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                        href: "/login",
                        className: "font-sans text-sm font-semibold text-white/90 hover:text-white",
                        children: "Login"
                    }, void 0, false, {
                        fileName: "[project]/components/AccountBadge.tsx",
                        lineNumber: 31,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                        href: "/signup",
                        className: "rounded-full border border-white/30 px-3 py-1.5 font-sans text-sm font-semibold text-white hover:bg-white/10",
                        children: "Sign Up"
                    }, void 0, false, {
                        fileName: "[project]/components/AccountBadge.tsx",
                        lineNumber: 34,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/AccountBadge.tsx",
                lineNumber: 30,
                columnNumber: 9
            }, this);
        }
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
            href: "/login",
            "aria-label": "Login",
            className: "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full sm:h-9 sm:w-9",
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$ui$2f$Avatar$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Avatar"], {
                size: "xs"
            }, void 0, false, {
                fileName: "[project]/components/AccountBadge.tsx",
                lineNumber: 49,
                columnNumber: 9
            }, this)
        }, void 0, false, {
            fileName: "[project]/components/AccountBadge.tsx",
            lineNumber: 44,
            columnNumber: 7
        }, this);
    }
    const label = session.kind === "host" ? session.username : session.displayName;
    const portalLabel = session.kind === "host" ? "Admin Center" : session.kind === "player" ? "Player Portal" : null;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        ref: containerRef,
        className: "relative",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                type: "button",
                onClick: ()=>setOpen((current)=>!current),
                "aria-label": "Your account",
                className: "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full sm:h-9 sm:w-9",
                children: session.kind === "host" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$ui$2f$AdminAvatar$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["AdminAvatar"], {
                    size: "xs"
                }, void 0, false, {
                    fileName: "[project]/components/AccountBadge.tsx",
                    lineNumber: 66,
                    columnNumber: 11
                }, this) : session.kind === "player" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$ui$2f$Avatar$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Avatar"], {
                    name: label,
                    src: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getPlayerAvatar"])(session.playerSlug),
                    size: "xs",
                    team: session.team
                }, void 0, false, {
                    fileName: "[project]/components/AccountBadge.tsx",
                    lineNumber: 68,
                    columnNumber: 11
                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$ui$2f$Avatar$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Avatar"], {
                    name: label,
                    size: "xs"
                }, void 0, false, {
                    fileName: "[project]/components/AccountBadge.tsx",
                    lineNumber: 70,
                    columnNumber: 11
                }, this)
            }, void 0, false, {
                fileName: "[project]/components/AccountBadge.tsx",
                lineNumber: 59,
                columnNumber: 7
            }, this),
            open && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: [
                    "absolute right-0 w-48 overflow-hidden rounded-lg border border-ink-200 bg-white shadow-xl",
                    position === "footer" ? "bottom-full mb-2" : "top-full mt-2"
                ].join(" "),
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "px-4 py-3 font-sans text-sm font-semibold text-ink-900 border-b border-ink-100",
                        children: [
                            "Hi, ",
                            label
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/AccountBadge.tsx",
                        lineNumber: 81,
                        columnNumber: 11
                    }, this),
                    portalLabel && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                        href: "/portal",
                        onClick: ()=>setOpen(false),
                        className: "flex items-center justify-between px-4 py-3 font-sans text-sm text-ink-700 hover:bg-cream-50",
                        children: [
                            portalLabel,
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$chevron$2d$right$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ChevronRight$3e$__["ChevronRight"], {
                                size: 14
                            }, void 0, false, {
                                fileName: "[project]/components/AccountBadge.tsx",
                                lineNumber: 89,
                                columnNumber: 15
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/AccountBadge.tsx",
                        lineNumber: 83,
                        columnNumber: 13
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        onClick: ()=>{
                            setOpen(false);
                            setConfirmingSignOut(true);
                        },
                        className: "flex w-full items-center justify-between px-4 py-3 font-sans text-sm text-ink-700 hover:bg-cream-50",
                        children: [
                            "Sign Out",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$log$2d$out$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__LogOut$3e$__["LogOut"], {
                                size: 14
                            }, void 0, false, {
                                fileName: "[project]/components/AccountBadge.tsx",
                                lineNumber: 101,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/AccountBadge.tsx",
                        lineNumber: 92,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/AccountBadge.tsx",
                lineNumber: 75,
                columnNumber: 9
            }, this),
            confirmingSignOut && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$SignOutConfirmDialog$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SignOutConfirmDialog"], {
                onClose: ()=>setConfirmingSignOut(false)
            }, void 0, false, {
                fileName: "[project]/components/AccountBadge.tsx",
                lineNumber: 105,
                columnNumber: 29
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/AccountBadge.tsx",
        lineNumber: 58,
        columnNumber: 5
    }, this);
}
_s(AccountBadge, "+oAVh2N//kxv4xBegCeghmd2VTM=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$useAccountSession$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useAccountSession"]
    ];
});
_c = AccountBadge;
var _c;
__turbopack_context__.k.register(_c, "AccountBadge");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/Footer.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "Footer",
    ()=>Footer
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/image.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Wordmark$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/Wordmark.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$sponsors$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/sponsors.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$chevron$2d$up$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ChevronUp$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/chevron-up.mjs [app-client] (ecmascript) <export default as ChevronUp>");
;
;
;
;
;
;
// Pages that don't exist yet point at "#" until they're built.
const footerLinks = [
    [
        {
            label: "About The Maroon",
            href: "/"
        },
        {
            label: "About the Course",
            href: "/the-maroon/courses"
        },
        {
            label: "Attendance Info",
            href: "/schedule"
        }
    ],
    [
        {
            label: "Sponsorship Information",
            href: "/sponsorship"
        },
        {
            label: "Shop",
            href: "/merchandise"
        },
        {
            label: "Search",
            href: "#"
        }
    ],
    [
        {
            label: "Feedback",
            href: "#"
        },
        {
            label: "Privacy Statement",
            href: "#"
        },
        {
            label: "Terms Of Use",
            href: "#"
        }
    ],
    [
        {
            label: "Community Impact",
            href: "#"
        }
    ]
];
function Footer({ nextTournamentOverride, showSponsors = false }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("footer", {
        className: "relative hidden overflow-hidden lg:block",
        children: [
            showSponsors && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        "aria-hidden": "true",
                        className: "pointer-events-none absolute bottom-0 left-[3%] top-6 z-10 w-[29%]",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                            src: "/assets/footer-maroon-jacket.webp",
                            alt: "",
                            fill: true,
                            sizes: "29vw",
                            className: "object-cover object-top"
                        }, void 0, false, {
                            fileName: "[project]/components/Footer.tsx",
                            lineNumber: 33,
                            columnNumber: 9
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/Footer.tsx",
                        lineNumber: 32,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "bg-white",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "ml-[35%] mr-[10%] flex min-h-60 items-center gap-8 py-12",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                    className: "shrink-0 font-serif text-3xl leading-tight text-maroon-700 xl:text-4xl",
                                    children: [
                                        "Thank You to",
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                            fileName: "[project]/components/Footer.tsx",
                                            lineNumber: 38,
                                            columnNumber: 25
                                        }, this),
                                        "our sponsors"
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/components/Footer.tsx",
                                    lineNumber: 37,
                                    columnNumber: 11
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "grid min-w-0 flex-1 grid-cols-2 items-center gap-6 xl:gap-10",
                                    children: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$sponsors$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SPONSORS"].map((sponsor)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                            src: sponsor.logoSrc,
                                            alt: sponsor.name,
                                            width: sponsor.logoWidth,
                                            height: sponsor.logoHeight,
                                            sizes: "18vw",
                                            className: "h-auto w-full"
                                        }, sponsor.logoSrc, false, {
                                            fileName: "[project]/components/Footer.tsx",
                                            lineNumber: 42,
                                            columnNumber: 15
                                        }, this))
                                }, void 0, false, {
                                    fileName: "[project]/components/Footer.tsx",
                                    lineNumber: 40,
                                    columnNumber: 11
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/Footer.tsx",
                            lineNumber: 36,
                            columnNumber: 9
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/Footer.tsx",
                        lineNumber: 35,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/Footer.tsx",
                lineNumber: 31,
                columnNumber: 24
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "bg-maroon-900 text-white",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "ml-[35%] mr-[10%] pb-10",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "border-b border-white/50 py-10",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Wordmark$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Wordmark"], {
                                className: "text-5xl text-cream-50"
                            }, void 0, false, {
                                fileName: "[project]/components/Footer.tsx",
                                lineNumber: 53,
                                columnNumber: 13
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/components/Footer.tsx",
                            lineNumber: 52,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
                            "aria-label": "Footer",
                            className: "grid grid-cols-2 gap-x-6 gap-y-6 pt-9 xl:grid-cols-4",
                            children: footerLinks.map((column, index)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                                    className: "space-y-3",
                                    children: column.map((link)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                                href: link.href,
                                                className: "font-sans text-base text-maroon-100 hover:text-white hover:underline",
                                                children: link.label
                                            }, void 0, false, {
                                                fileName: "[project]/components/Footer.tsx",
                                                lineNumber: 61,
                                                columnNumber: 21
                                            }, this)
                                        }, link.label, false, {
                                            fileName: "[project]/components/Footer.tsx",
                                            lineNumber: 60,
                                            columnNumber: 19
                                        }, this))
                                }, index, false, {
                                    fileName: "[project]/components/Footer.tsx",
                                    lineNumber: 58,
                                    columnNumber: 15
                                }, this))
                        }, void 0, false, {
                            fileName: "[project]/components/Footer.tsx",
                            lineNumber: 56,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mt-10 flex items-center justify-between gap-6",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "font-sans text-sm text-maroon-100",
                                    children: [
                                        "© ",
                                        new Date().getFullYear(),
                                        " The Maroon · Next up ",
                                        nextTournamentOverride.dateLabel
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/components/Footer.tsx",
                                    lineNumber: 71,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                    href: "#",
                                    className: "flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-full bg-maroon-800 text-white hover:bg-maroon-700",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$chevron$2d$up$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ChevronUp$3e$__["ChevronUp"], {
                                            size: 26,
                                            strokeWidth: 1.5
                                        }, void 0, false, {
                                            fileName: "[project]/components/Footer.tsx",
                                            lineNumber: 78,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "font-sans text-[8px] font-semibold uppercase",
                                            children: "Back to top"
                                        }, void 0, false, {
                                            fileName: "[project]/components/Footer.tsx",
                                            lineNumber: 79,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/components/Footer.tsx",
                                    lineNumber: 74,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/Footer.tsx",
                            lineNumber: 70,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/Footer.tsx",
                    lineNumber: 51,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/components/Footer.tsx",
                lineNumber: 50,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/Footer.tsx",
        lineNumber: 30,
        columnNumber: 5
    }, this);
}
_c = Footer;
var _c;
__turbopack_context__.k.register(_c, "Footer");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/Header.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "Header",
    ()=>Header
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$SeasonCatalogProvider$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/SeasonCatalogProvider.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Wordmark$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/Wordmark.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$AreaNavigation$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/nav/AreaNavigation.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/image.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$user$2d$round$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__UserRound$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/user-round.mjs [app-client] (ecmascript) <export default as UserRound>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$left$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowLeft$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/arrow-left.mjs [app-client] (ecmascript) <export default as ArrowLeft>");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$ui$2f$RoundCountdown$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/ui/RoundCountdown.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$ui$2f$Avatar$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/ui/Avatar.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$ui$2f$AdminAvatar$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/ui/AdminAvatar.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$AccountBadge$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/AccountBadge.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$SponsorRotator$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/nav/SponsorRotator.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$MorePanel$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/nav/MorePanel.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$AccountMenu$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/nav/AccountMenu.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$useAccountSession$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/useAccountSession.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/index.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/index.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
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
;
;
;
;
;
;
const nav = [
    {
        href: "/website",
        label: "Home"
    },
    {
        href: "/leaderboard",
        label: "Leaderboard"
    },
    {
        href: "/watch-live",
        label: "Watch Live"
    },
    {
        href: "/teams",
        label: "Teams"
    }
];
function isSet(value) {
    return value.trim().length > 0 && value.trim().toLowerCase() !== "tbd";
}
// The "home" page of each section of the app — Website, Player Portal,
// Scoring, and the Admin Center. The mobile header's top-left sponsor
// logo only shows on these; every other page (anything you had to click
// into) shows a real back arrow there instead, matching the "the whole
// site should be uniform about this" requirement. Exact match only — a
// sub-page under one of these (e.g. /leaderboard/2027) still gets a back
// arrow, only the bare hub itself is exempt.
const HOME_PAGES = new Set([
    "/website",
    "/leaderboard",
    "/watch-live",
    "/teams",
    "/portal",
    "/portal/scoring",
    "/portal/admin"
]);
function isHomePage(pathname) {
    return HOME_PAGES.has(pathname);
}
function Header({ nextTournamentOverride }) {
    _s();
    const { latestCompleted, nextTournament, isLiveNow } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$SeasonCatalogProvider$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSeasonCatalog"])();
    const pathname = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"])();
    const back = (0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$AreaNavigation$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useAreaBack"])();
    const live = isLiveNow();
    const champ = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["champion"])(latestCompleted);
    const nextVenueKnown = isSet(nextTournamentOverride.venue);
    const session = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$useAccountSession$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useAccountSession"])();
    const showBack = !isHomePage(pathname);
    const [moreOpen, setMoreOpen] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [accountMenuOpen, setAccountMenuOpen] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [lastPathname, setLastPathname] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(pathname);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "Header.useEffect": ()=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$MorePanel$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["onOpenMoreMenuRequested"])({
                "Header.useEffect": ()=>setMoreOpen(true)
            }["Header.useEffect"])
    }["Header.useEffect"], []);
    const moreOn = pathname.startsWith("/the-maroon") || __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$MorePanel$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["MORE_LINKS"].some((l)=>pathname.startsWith(l.href));
    // Close both panels on route change (e.g. Back/Forward navigation).
    // Adjusted during render rather than in a useEffect, since Header never
    // unmounts across navigations (it lives outside {children} in the root
    // layout) — this is React's recommended pattern for resetting state when
    // a value changes, and avoids a synchronous setState-in-effect.
    if (pathname !== lastPathname) {
        setLastPathname(pathname);
        setMoreOpen(false);
        setAccountMenuOpen(false);
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
        className: "sticky top-0 z-[300] relative shadow-lg",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "bg-gradient-maroon",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "lg:hidden grid grid-cols-3 items-end gap-2 bg-white px-4 pb-2 pt-[calc(0px+0.5rem+2vh)]",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "flex min-w-0 items-center gap-1.5 justify-self-start",
                                children: showBack ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                    href: back.href,
                                    onNavigate: back.onNavigate,
                                    "aria-label": "Back",
                                    title: "Back",
                                    className: "inline-flex h-6 w-6 shrink-0 items-center justify-center text-maroon-700",
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$left$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowLeft$3e$__["ArrowLeft"], {
                                        size: 16
                                    }, void 0, false, {
                                        fileName: "[project]/components/Header.tsx",
                                        lineNumber: 86,
                                        columnNumber: 17
                                    }, this)
                                }, void 0, false, {
                                    fileName: "[project]/components/Header.tsx",
                                    lineNumber: 79,
                                    columnNumber: 15
                                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$SponsorRotator$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SponsorRotator"], {
                                    variant: "mobile"
                                }, void 0, false, {
                                    fileName: "[project]/components/Header.tsx",
                                    lineNumber: 89,
                                    columnNumber: 15
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/components/Header.tsx",
                                lineNumber: 77,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                href: "/website",
                                className: "justify-self-center",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Wordmark$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Wordmark"], {
                                    className: "text-2xl text-maroon-700"
                                }, void 0, false, {
                                    fileName: "[project]/components/Header.tsx",
                                    lineNumber: 94,
                                    columnNumber: 13
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/components/Header.tsx",
                                lineNumber: 93,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                onClick: ()=>setAccountMenuOpen(true),
                                "aria-label": "Your account",
                                className: "inline-flex h-6 w-6 shrink-0 items-center justify-center justify-self-end rounded-full",
                                children: session?.kind === "host" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$ui$2f$AdminAvatar$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["AdminAvatar"], {
                                    size: "xs"
                                }, void 0, false, {
                                    fileName: "[project]/components/Header.tsx",
                                    lineNumber: 104,
                                    columnNumber: 15
                                }, this) : session?.kind === "player" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$ui$2f$Avatar$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Avatar"], {
                                    name: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getPlayerDisplayName"])(session.playerSlug),
                                    src: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getPlayerAvatar"])(session.playerSlug),
                                    size: "xs",
                                    team: session.team
                                }, void 0, false, {
                                    fileName: "[project]/components/Header.tsx",
                                    lineNumber: 106,
                                    columnNumber: 15
                                }, this) : session?.kind === "fan" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$ui$2f$Avatar$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Avatar"], {
                                    name: session.displayName,
                                    size: "xs"
                                }, void 0, false, {
                                    fileName: "[project]/components/Header.tsx",
                                    lineNumber: 108,
                                    columnNumber: 15
                                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$user$2d$round$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__UserRound$3e$__["UserRound"], {
                                    size: 16,
                                    className: "text-maroon-700"
                                }, void 0, false, {
                                    fileName: "[project]/components/Header.tsx",
                                    lineNumber: 110,
                                    columnNumber: 15
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/components/Header.tsx",
                                lineNumber: 97,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/Header.tsx",
                        lineNumber: 76,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "hidden lg:grid lg:grid-cols-[auto_1fr_auto] min-[1400px]:grid-cols-[1fr_auto_1fr] items-center gap-6 px-7 h-[64px]",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "flex min-w-0 items-center",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$SponsorRotator$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SponsorRotator"], {
                                    variant: "desktop"
                                }, void 0, false, {
                                    fileName: "[project]/components/Header.tsx",
                                    lineNumber: 118,
                                    columnNumber: 13
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/components/Header.tsx",
                                lineNumber: 117,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
                                className: "flex items-center gap-0 justify-self-center",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                        href: "/website",
                                        className: "mr-3 shrink-0 xl:mr-5",
                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Wordmark$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Wordmark"], {
                                            className: "text-3xl text-white"
                                        }, void 0, false, {
                                            fileName: "[project]/components/Header.tsx",
                                            lineNumber: 123,
                                            columnNumber: 15
                                        }, this)
                                    }, void 0, false, {
                                        fileName: "[project]/components/Header.tsx",
                                        lineNumber: 122,
                                        columnNumber: 13
                                    }, this),
                                    nav.map((n)=>{
                                        const on = n.href === "/website" ? pathname === "/website" : pathname.startsWith(n.href);
                                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                            href: n.href,
                                            className: [
                                                "px-2.5 xl:px-4 h-[64px] flex items-center font-sans text-[15px] whitespace-nowrap border-b-2 transition-colors duration-150",
                                                on ? "font-bold text-white border-b-gold-400" : "font-medium text-white/65 border-b-transparent hover:text-white/90"
                                            ].join(" "),
                                            children: n.label
                                        }, n.href, false, {
                                            fileName: "[project]/components/Header.tsx",
                                            lineNumber: 128,
                                            columnNumber: 17
                                        }, this);
                                    }),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        onClick: ()=>setMoreOpen(true),
                                        className: [
                                            "px-2.5 xl:px-4 h-[64px] flex items-center font-sans text-[15px] whitespace-nowrap border-b-2 transition-colors duration-150",
                                            moreOn ? "font-bold text-white border-b-gold-400" : "font-medium text-white/65 border-b-transparent hover:text-white/90"
                                        ].join(" "),
                                        children: "More"
                                    }, void 0, false, {
                                        fileName: "[project]/components/Header.tsx",
                                        lineNumber: 140,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/Header.tsx",
                                lineNumber: 121,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "flex items-center justify-end gap-3",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$ui$2f$RoundCountdown$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["RoundCountdown"], {
                                        className: "text-white"
                                    }, void 0, false, {
                                        fileName: "[project]/components/Header.tsx",
                                        lineNumber: 153,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$AccountBadge$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["AccountBadge"], {
                                        position: "header"
                                    }, void 0, false, {
                                        fileName: "[project]/components/Header.tsx",
                                        lineNumber: 154,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                        src: "/assets/emblem.svg",
                                        alt: "",
                                        width: 240,
                                        height: 240,
                                        className: "h-9 w-auto"
                                    }, void 0, false, {
                                        fileName: "[project]/components/Header.tsx",
                                        lineNumber: 155,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/Header.tsx",
                                lineNumber: 152,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/Header.tsx",
                        lineNumber: 116,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/Header.tsx",
                lineNumber: 74,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "hidden lg:flex items-center justify-center gap-[18px] px-7 py-[7px] flex-wrap shadow-[inset_0_1px_0_rgba(0,0,0,0.25)] bg-maroon-900",
                children: live ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                    className: "font-condensed text-[10px] font-semibold tracking-eyebrow uppercase text-gold-300 text-center",
                    children: [
                        nextTournament.editionLabel,
                        " · ",
                        nextTournamentOverride.venue,
                        " · Underway now"
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/Header.tsx",
                    lineNumber: 162,
                    columnNumber: 11
                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: "font-condensed text-[10px] font-semibold tracking-eyebrow uppercase text-gold-300 text-center",
                            children: [
                                "Defending Champions: Team ",
                                champ === "maroon" ? "Maroon" : "White",
                                " · ",
                                latestCompleted.year
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/Header.tsx",
                            lineNumber: 167,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: "block w-px h-[14px] bg-white/15"
                        }, void 0, false, {
                            fileName: "[project]/components/Header.tsx",
                            lineNumber: 170,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: "font-sans text-[11px] text-white/55 text-center",
                            children: [
                                (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["fmtPt"])(latestCompleted.maroonPts),
                                "–",
                                (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["fmtPt"])(latestCompleted.whitePts),
                                " at ",
                                latestCompleted.venue,
                                " · Next up",
                                " ",
                                nextVenueKnown ? `${nextTournamentOverride.venue} - ${nextTournamentOverride.dateLabel}` : nextTournamentOverride.dateLabel
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/Header.tsx",
                            lineNumber: 171,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/Header.tsx",
                    lineNumber: 166,
                    columnNumber: 11
                }, this)
            }, void 0, false, {
                fileName: "[project]/components/Header.tsx",
                lineNumber: 160,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "h-[2px] bg-gold-500"
            }, void 0, false, {
                fileName: "[project]/components/Header.tsx",
                lineNumber: 179,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$MorePanel$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["MorePanel"], {
                open: moreOpen,
                onClose: ()=>setMoreOpen(false)
            }, void 0, false, {
                fileName: "[project]/components/Header.tsx",
                lineNumber: 181,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$AccountMenu$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["AccountMenu"], {
                open: accountMenuOpen,
                onClose: ()=>setAccountMenuOpen(false)
            }, void 0, false, {
                fileName: "[project]/components/Header.tsx",
                lineNumber: 182,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/Header.tsx",
        lineNumber: 73,
        columnNumber: 5
    }, this);
}
_s(Header, "pWGQpclR7h21r+MUnEWXzsIyvQ4=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$SeasonCatalogProvider$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSeasonCatalog"],
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"],
        __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$AreaNavigation$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useAreaBack"],
        __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$useAccountSession$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useAccountSession"]
    ];
});
_c = Header;
var _c;
__turbopack_context__.k.register(_c, "Header");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/InstallPrompt.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "InstallPrompt",
    ()=>InstallPrompt
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2d$dom$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react-dom/index.js [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
const STORAGE_KEY = "mm-a2hs-dismissed";
function detectPlatform() {
    const ua = window.navigator.userAgent;
    const isIOS = /iPad|iPhone|iPod/.test(ua) || ua.includes("Macintosh") && navigator.maxTouchPoints > 1;
    if (isIOS) return "ios";
    if (/Android/.test(ua)) return "android";
    return null;
}
function isStandalone() {
    return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
}
const STEPS = {
    ios: [
        'Tap the "•••" button in the bottom-left corner.',
        "Tap the Share button.",
        'Tap "View More" in the bottom-right.',
        'Scroll down and tap "Add to Home Screen."'
    ],
    android: [
        "Tap the ⋮ menu in the top right of Chrome.",
        'Tap "Add to Home screen" (or "Install app").',
        'Tap "Add" / "Install" to confirm.'
    ]
};
function InstallPrompt() {
    _s();
    const [platform, setPlatform] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "InstallPrompt.useEffect": ()=>{
            // Deferred via setTimeout (rather than called directly in the effect
            // body) to avoid a synchronous setState-during-effect cascade, the same
            // pattern HomeEntrySplash uses.
            const timer = setTimeout({
                "InstallPrompt.useEffect.timer": ()=>{
                    if (localStorage.getItem(STORAGE_KEY)) return;
                    if (isStandalone()) return;
                    setPlatform(detectPlatform());
                }
            }["InstallPrompt.useEffect.timer"], 0);
            return ({
                "InstallPrompt.useEffect": ()=>clearTimeout(timer)
            })["InstallPrompt.useEffect"];
        }
    }["InstallPrompt.useEffect"], []);
    if (!platform) return null;
    function dismiss() {
        localStorage.setItem(STORAGE_KEY, "1");
        setPlatform(null);
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2d$dom$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["createPortal"])(/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "fixed inset-0 z-[500] flex items-center justify-center bg-black/60 p-4",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            role: "dialog",
            "aria-modal": "true",
            "aria-labelledby": "install-prompt-title",
            className: "w-full max-w-sm rounded-2xl bg-cream-50 p-6 text-ink-900 shadow-xl",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                    id: "install-prompt-title",
                    className: "font-title text-xl font-bold text-maroon-700",
                    children: "Add The Maroon to your Home Screen"
                }, void 0, false, {
                    fileName: "[project]/components/InstallPrompt.tsx",
                    lineNumber: 72,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ol", {
                    className: "mt-3 list-decimal space-y-1.5 pl-5 text-sm text-ink-700",
                    children: STEPS[platform].map((step)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                            children: step
                        }, step, false, {
                            fileName: "[project]/components/InstallPrompt.tsx",
                            lineNumber: 77,
                            columnNumber: 13
                        }, this))
                }, void 0, false, {
                    fileName: "[project]/components/InstallPrompt.tsx",
                    lineNumber: 75,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                    type: "button",
                    onClick: dismiss,
                    className: "mt-5 w-full rounded-pill bg-maroon-700 px-4 py-3 font-condensed text-sm font-semibold uppercase tracking-wide text-white",
                    children: "Got it"
                }, void 0, false, {
                    fileName: "[project]/components/InstallPrompt.tsx",
                    lineNumber: 80,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/components/InstallPrompt.tsx",
            lineNumber: 71,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/InstallPrompt.tsx",
        lineNumber: 70,
        columnNumber: 5
    }, this), document.body);
}
_s(InstallPrompt, "q6MeZnr/FAQggp8oyPEVtH1QgXs=");
_c = InstallPrompt;
var _c;
__turbopack_context__.k.register(_c, "InstallPrompt");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/ModalScrollLock.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ModalScrollLock",
    ()=>ModalScrollLock
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
"use client";
;
function ModalScrollLock() {
    _s();
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "ModalScrollLock.useEffect": ()=>{
            const selector = 'dialog[open], [role="dialog"], [role="alertdialog"], [data-scroll-modal="true"]';
            const style = document.createElement("style");
            style.textContent = "html,body{overflow:hidden!important;overscroll-behavior:none!important}";
            let active;
            let touch;
            const sync = {
                "ModalScrollLock.useEffect.sync": ()=>{
                    const panels = [
                        ...document.querySelectorAll(selector)
                    ].filter({
                        "ModalScrollLock.useEffect.sync.panels": (panel)=>!(panel instanceof HTMLDialogElement && !panel.open) && !panel.closest('[hidden], [inert], [aria-hidden="true"]') && panel.getClientRects().length > 0 && getComputedStyle(panel).visibility !== "hidden"
                    }["ModalScrollLock.useEffect.sync.panels"]);
                    // Native modal dialogs occupy the browser top layer, above ordinary overlays.
                    const native = panels.filter({
                        "ModalScrollLock.useEffect.sync.native": (panel)=>panel.matches(":modal")
                    }["ModalScrollLock.useEffect.sync.native"]).at(-1);
                    active = native ? panels.filter({
                        "ModalScrollLock.useEffect.sync": (panel)=>native.contains(panel)
                    }["ModalScrollLock.useEffect.sync"]).at(-1) : panels.at(-1);
                    if (active && !style.isConnected) document.head.append(style);
                    if (!active && style.isConnected) style.remove();
                }
            }["ModalScrollLock.useEffect.sync"];
            const canScroll = {
                "ModalScrollLock.useEffect.canScroll": (target, dx, dy)=>{
                    if (!active || !(target instanceof Element) || !active.contains(target)) return false;
                    const horizontal = Math.abs(dx) > Math.abs(dy);
                    for(let node = target; node; node = node.parentElement){
                        const css = getComputedStyle(node);
                        const overflow = horizontal ? css.overflowX : css.overflowY;
                        const position = horizontal ? node.scrollLeft : node.scrollTop;
                        const maximum = horizontal ? node.scrollWidth - node.clientWidth : node.scrollHeight - node.clientHeight;
                        const delta = horizontal ? dx : dy;
                        if (/(auto|scroll)/.test(overflow) && maximum > 1 && (delta < 0 ? position > 0 : delta > 0 && position < maximum - 1)) return true;
                        if (node === active) break;
                    }
                    return false;
                }
            }["ModalScrollLock.useEffect.canScroll"];
            const wheel = {
                "ModalScrollLock.useEffect.wheel": (event)=>{
                    if (active && !event.ctrlKey && !canScroll(event.target, event.deltaX, event.deltaY)) event.preventDefault();
                }
            }["ModalScrollLock.useEffect.wheel"];
            const start = {
                "ModalScrollLock.useEffect.start": (event)=>{
                    const point = event.touches[0];
                    touch = point ? {
                        x: point.clientX,
                        y: point.clientY
                    } : undefined;
                }
            }["ModalScrollLock.useEffect.start"];
            const move = {
                "ModalScrollLock.useEffect.move": (event)=>{
                    const point = event.touches[0];
                    if (!point || !touch || event.touches.length !== 1) return;
                    const dx = touch.x - point.clientX, dy = touch.y - point.clientY;
                    touch = {
                        x: point.clientX,
                        y: point.clientY
                    };
                    if (active && !canScroll(event.target, dx, dy) && event.cancelable) event.preventDefault();
                }
            }["ModalScrollLock.useEffect.move"];
            const observer = new MutationObserver(sync);
            observer.observe(document.body, {
                subtree: true,
                childList: true,
                attributes: true,
                attributeFilter: [
                    "open",
                    "hidden",
                    "inert",
                    "aria-hidden",
                    "role",
                    "data-scroll-modal",
                    "class",
                    "style",
                    "aria-modal"
                ]
            });
            document.addEventListener("wheel", wheel, {
                passive: false,
                capture: true
            });
            document.addEventListener("touchstart", start, {
                passive: true,
                capture: true
            });
            document.addEventListener("touchmove", move, {
                passive: false,
                capture: true
            });
            sync();
            return ({
                "ModalScrollLock.useEffect": ()=>{
                    observer.disconnect();
                    style.remove();
                    document.removeEventListener("wheel", wheel, true);
                    document.removeEventListener("touchstart", start, true);
                    document.removeEventListener("touchmove", move, true);
                }
            })["ModalScrollLock.useEffect"];
        }
    }["ModalScrollLock.useEffect"], []);
    return null;
}
_s(ModalScrollLock, "OD7bBpZva5O2jO+Puf00hKivP7c=");
_c = ModalScrollLock;
var _c;
__turbopack_context__.k.register(_c, "ModalScrollLock");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/SeasonCatalogProvider.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SeasonCatalogProvider",
    ()=>SeasonCatalogProvider,
    "useSeasonCatalog",
    ()=>useSeasonCatalog
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$website$2f$settings$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/website/settings.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/index.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature(), _s1 = __turbopack_context__.k.signature();
"use client";
;
;
;
;
const Context = /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["createContext"])({
    nextTournament: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["nextTournament"],
    pastTournaments: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["pastTournaments"],
    latestCompleted: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["latestCompleted"],
    scheduled: false,
    leaderboardOpen: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isPastLeaderboardSwitchover"])()
});
function SeasonCatalogProvider({ initial, children, section: fixedSection }) {
    _s();
    const [data, setData] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(initial);
    const router = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRouter"])();
    const pathname = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"])();
    const section = fixedSection ?? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$website$2f$settings$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["catalogScopeForPath"])(pathname);
    const currentYear = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(initial.nextTournament.year);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "SeasonCatalogProvider.useEffect": ()=>{
            let alive = true;
            const refresh = {
                "SeasonCatalogProvider.useEffect.refresh": async ()=>{
                    try {
                        const response = await fetch("/api/season-catalog?section=" + section, {
                            cache: "no-store"
                        });
                        if (!response.ok) return;
                        const next = await response.json();
                        if (alive) {
                            if (currentYear.current !== next.nextTournament.year) {
                                currentYear.current = next.nextTournament.year;
                                router.refresh();
                            }
                            setData(next);
                        }
                    } catch  {}
                }
            }["SeasonCatalogProvider.useEffect.refresh"];
            void refresh();
            const timer = setInterval({
                "SeasonCatalogProvider.useEffect.timer": ()=>{
                    void refresh();
                }
            }["SeasonCatalogProvider.useEffect.timer"], 10000);
            return ({
                "SeasonCatalogProvider.useEffect": ()=>{
                    alive = false;
                    clearInterval(timer);
                }
            })["SeasonCatalogProvider.useEffect"];
        }
    }["SeasonCatalogProvider.useEffect"], [
        router,
        section
    ]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Context.Provider, {
        value: data,
        children: children
    }, void 0, false, {
        fileName: "[project]/components/SeasonCatalogProvider.tsx",
        lineNumber: 22,
        columnNumber: 10
    }, this);
}
_s(SeasonCatalogProvider, "d5P61d+YLLxoPuGKr900OVYASN8=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRouter"],
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"]
    ];
});
_c = SeasonCatalogProvider;
function useSeasonCatalog() {
    _s1();
    const data = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useContext"])(Context);
    const status = (now = new Date())=>{
        const start = Date.parse(data.nextTournament.liveAt), end = Date.parse(data.nextTournament.endDate + "T23:59:59");
        return now.getTime() < start || !Number.isFinite(start) ? "upcoming" : now.getTime() > end ? "completed" : "live";
    };
    return {
        ...data,
        getNextTournamentStatus: status,
        isLiveNow: ()=>status() === "live",
        isPastLeaderboardSwitchover: ()=>data.leaderboardOpen
    };
}
_s1(useSeasonCatalog, "QDbvtl2XjZhCafbmMBOV/hNJip4=");
var _c;
__turbopack_context__.k.register(_c, "SeasonCatalogProvider");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/SignOutConfirmDialog.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SignOutConfirmDialog",
    ()=>SignOutConfirmDialog
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2d$dom$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react-dom/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$useAccountSession$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/useAccountSession.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
function SignOutConfirmDialog({ onClose }) {
    _s();
    const cancelRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const [signingOut, setSigningOut] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "SignOutConfirmDialog.useEffect": ()=>{
            cancelRef.current?.focus();
        }
    }["SignOutConfirmDialog.useEffect"], []);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "SignOutConfirmDialog.useEffect": ()=>{
            const onKey = {
                "SignOutConfirmDialog.useEffect.onKey": (event)=>{
                    if (event.key === "Escape") onClose();
                }
            }["SignOutConfirmDialog.useEffect.onKey"];
            window.addEventListener("keydown", onKey);
            return ({
                "SignOutConfirmDialog.useEffect": ()=>window.removeEventListener("keydown", onKey)
            })["SignOutConfirmDialog.useEffect"];
        }
    }["SignOutConfirmDialog.useEffect"], [
        onClose
    ]);
    async function handleSignOut() {
        setSigningOut(true);
        setError(null);
        try {
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$useAccountSession$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["signOutAccount"])();
        } catch  {
            setSigningOut(false);
            setError("Couldn't sign out. Please try again.");
        }
    }
    // Portaled to the page root so no ancestor's stacking context can put the site header on top of it.
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2d$dom$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["createPortal"])(/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        onClick: onClose,
        className: "fixed inset-0 z-[400] flex items-center justify-center bg-black/50 p-4",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            role: "dialog",
            "aria-modal": "true",
            "aria-labelledby": "sign-out-title",
            onClick: (event)=>event.stopPropagation(),
            className: "w-full max-w-sm rounded-md bg-white p-5 text-ink-900 shadow-xl",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                    id: "sign-out-title",
                    className: "font-serif text-xl font-bold",
                    children: "Are you sure?"
                }, void 0, false, {
                    fileName: "[project]/components/SignOutConfirmDialog.tsx",
                    lineNumber: 35,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: "mt-2 font-sans text-sm text-ink-600",
                    children: "Any unsaved data will not be stored."
                }, void 0, false, {
                    fileName: "[project]/components/SignOutConfirmDialog.tsx",
                    lineNumber: 36,
                    columnNumber: 9
                }, this),
                error && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    role: "alert",
                    className: "mt-3 font-sans text-sm text-red-700",
                    children: error
                }, void 0, false, {
                    fileName: "[project]/components/SignOutConfirmDialog.tsx",
                    lineNumber: 37,
                    columnNumber: 19
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "mt-5 flex gap-3",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            ref: cancelRef,
                            type: "button",
                            onClick: onClose,
                            className: "flex-1 rounded-pill border border-ink-300 px-4 py-3 font-condensed text-sm font-semibold uppercase tracking-wide text-ink-900 hover:bg-cream-50",
                            children: "Cancel"
                        }, void 0, false, {
                            fileName: "[project]/components/SignOutConfirmDialog.tsx",
                            lineNumber: 39,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            onClick: ()=>void handleSignOut(),
                            disabled: signingOut,
                            className: "flex-1 rounded-pill bg-red-600 px-4 py-3 font-condensed text-sm font-semibold uppercase tracking-wide text-white hover:bg-red-700 disabled:opacity-60",
                            children: signingOut ? "Signing Out…" : "Sign Out"
                        }, void 0, false, {
                            fileName: "[project]/components/SignOutConfirmDialog.tsx",
                            lineNumber: 42,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/SignOutConfirmDialog.tsx",
                    lineNumber: 38,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/components/SignOutConfirmDialog.tsx",
            lineNumber: 34,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/SignOutConfirmDialog.tsx",
        lineNumber: 33,
        columnNumber: 5
    }, this), document.body);
}
_s(SignOutConfirmDialog, "/xEb+l++2aXqtb4XaylxSxpWA60=");
_c = SignOutConfirmDialog;
var _c;
__turbopack_context__.k.register(_c, "SignOutConfirmDialog");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/Wordmark.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

// "The Maroon" logo, set as live text in the site's title font (Spectral)
// so it always matches The Maroon header. Callers pick the size and color.
__turbopack_context__.s([
    "Wordmark",
    ()=>Wordmark
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
;
function Wordmark({ className = "" }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
        className: `block whitespace-nowrap font-title font-bold leading-none tracking-tight ${className}`,
        children: "The Maroon"
    }, void 0, false, {
        fileName: "[project]/components/Wordmark.tsx",
        lineNumber: 4,
        columnNumber: 10
    }, this);
}
_c = Wordmark;
var _c;
__turbopack_context__.k.register(_c, "Wordmark");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/dev/SimulatorBridge.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SimulatorBridge",
    ()=>SimulatorBridge,
    "SimulatorFixtureProvider",
    ()=>SimulatorFixtureProvider,
    "useSimulator",
    ()=>useSimulator,
    "useSimulatorNavigationReporter",
    ()=>useSimulatorNavigationReporter
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripSetupStore$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/tripSetupStore.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$simulator$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/simulator.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature(), _s1 = __turbopack_context__.k.signature(), _s2 = __turbopack_context__.k.signature();
"use client";
;
;
;
;
const SimulatorContext = /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["createContext"])(null);
const useSimulator = ()=>{
    _s();
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useContext"])(SimulatorContext);
};
_s(useSimulator, "gDsCjeeItUuvgOWf1v4qoK9RF6k=");
const NavigationReporter = /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["createContext"])(undefined);
const useSimulatorNavigationReporter = ()=>{
    _s1();
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useContext"])(NavigationReporter);
};
_s1(useSimulatorNavigationReporter, "gDsCjeeItUuvgOWf1v4qoK9RF6k=");
function SimulatorBridge({ children }) {
    _s2();
    const [config, setConfig] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const pathname = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"])();
    const router = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRouter"])();
    const active = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(false);
    const allowedRoutes = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(new Set());
    const lastReport = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])("");
    const reportNavigation = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useCallback"])({
        "SimulatorBridge.useCallback[reportNavigation]": (navigation, rounds)=>{
            if (!active.current) return;
            const location = {
                rounds,
                path: window.location.pathname,
                navigation: {
                    tab: navigation.tab,
                    golfSection: navigation.golfSection,
                    settingsView: navigation.settingsView
                }
            };
            const signature = JSON.stringify(location);
            if (lastReport.current === signature) return;
            lastReport.current = signature;
            window.parent.postMessage({
                channel: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$simulator$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SIMULATOR_CHANNEL"],
                type: "location",
                location
            }, window.location.origin);
        }
    }["SimulatorBridge.useCallback[reportNavigation]"], []);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "SimulatorBridge.useEffect": ()=>{
            if (window.parent === window) return;
            try {
                if (window.parent.location.origin !== window.location.origin || window.parent.location.pathname !== "/dev") return;
            } catch  {
                return;
            }
            function receive(event) {
                if (event.origin !== window.location.origin || event.source !== window.parent || event.data?.channel !== __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$simulator$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SIMULATOR_CHANNEL"]) return;
                if (event.data.type === "config") {
                    const next = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$simulator$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parseSimulatorConfig"])(event.data.config);
                    if (!next) return;
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripSetupStore$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["initializeTripScenario"])(next);
                    active.current = true;
                    if (Array.isArray(event.data.routes)) allowedRoutes.current = new Set(event.data.routes.filter(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$simulator$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isSimulatorPath"]));
                    // Fixture updates must not replay a previous tab command after in-app navigation.
                    setConfig({
                        "SimulatorBridge.useEffect.receive": (current)=>({
                                ...next,
                                navigation: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$simulator$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["sameSimulatorNavigation"])(current?.navigation, next.navigation) ? current?.navigation : next.navigation
                            })
                    }["SimulatorBridge.useEffect.receive"]);
                } else if (active.current && event.data.type === "navigate" && (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$simulator$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isSimulatorPath"])(event.data.path) && allowedRoutes.current.has(event.data.path)) {
                    if (window.location.pathname !== event.data.path) router.push(`${event.data.path}?simulator=1`);
                }
            }
            window.addEventListener("message", receive);
            window.parent.postMessage({
                channel: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$simulator$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SIMULATOR_CHANNEL"],
                type: "ready",
                location: {
                    path: window.location.pathname
                }
            }, window.location.origin);
            return ({
                "SimulatorBridge.useEffect": ()=>window.removeEventListener("message", receive)
            })["SimulatorBridge.useEffect"];
        }
    }["SimulatorBridge.useEffect"], [
        router
    ]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "SimulatorBridge.useEffect": ()=>{
            if (!active.current) return;
            lastReport.current = "";
            window.parent.postMessage({
                channel: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$simulator$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SIMULATOR_CHANNEL"],
                type: "location",
                location: {
                    path: pathname
                }
            }, window.location.origin);
        }
    }["SimulatorBridge.useEffect"], [
        pathname
    ]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(SimulatorContext.Provider, {
        value: config,
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(NavigationReporter.Provider, {
            value: config ? reportNavigation : undefined,
            children: children
        }, void 0, false, {
            fileName: "[project]/components/dev/SimulatorBridge.tsx",
            lineNumber: 56,
            columnNumber: 52
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/dev/SimulatorBridge.tsx",
        lineNumber: 56,
        columnNumber: 10
    }, this);
}
_s2(SimulatorBridge, "DTLtPXWpiNg/yAxVnG2nDyEGc2w=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"],
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRouter"]
    ];
});
_c = SimulatorBridge;
function SimulatorFixtureProvider({ config, children }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(SimulatorContext.Provider, {
        value: config,
        children: children
    }, void 0, false, {
        fileName: "[project]/components/dev/SimulatorBridge.tsx",
        lineNumber: 61,
        columnNumber: 10
    }, this);
}
_c1 = SimulatorFixtureProvider;
var _c, _c1;
__turbopack_context__.k.register(_c, "SimulatorBridge");
__turbopack_context__.k.register(_c1, "SimulatorFixtureProvider");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/maroon/MaroonHeader.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "MaroonHeader",
    ()=>MaroonHeader
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$up$2d$right$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowUpRight$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/arrow-up-right.mjs [app-client] (ecmascript) <export default as ArrowUpRight>");
;
;
;
function MaroonHeader() {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
        className: "sticky top-0 z-[300] border-b border-white/15 bg-maroon-900 text-white",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
            "aria-label": "Main Page navigation",
            className: "flex min-h-16 w-full items-center flex-wrap justify-between gap-x-4 gap-y-3 px-4 py-3 sm:min-h-20 sm:px-7",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "flex items-center gap-4 sm:gap-7",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                            href: "/",
                            "aria-label": "Main Page",
                            className: "shrink-0 font-title text-xl font-bold tracking-tight sm:text-3xl",
                            children: "The Maroon"
                        }, void 0, false, {
                            fileName: "[project]/components/maroon/MaroonHeader.tsx",
                            lineNumber: 7,
                            columnNumber: 57
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                            href: "/contact",
                            className: "font-condensed text-[10px] font-semibold uppercase tracking-wider text-white/85 hover:text-white sm:text-xs",
                            children: "Contact Us"
                        }, void 0, false, {
                            fileName: "[project]/components/maroon/MaroonHeader.tsx",
                            lineNumber: 8,
                            columnNumber: 9
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/maroon/MaroonHeader.tsx",
                    lineNumber: 7,
                    columnNumber: 7
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "ml-auto flex items-center gap-4 sm:gap-6",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                            href: "/login",
                            className: "font-condensed text-[10px] font-semibold uppercase tracking-wider text-white/85 hover:text-white sm:text-xs",
                            children: "Sign In"
                        }, void 0, false, {
                            fileName: "[project]/components/maroon/MaroonHeader.tsx",
                            lineNumber: 11,
                            columnNumber: 9
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                            href: "/website",
                            className: "flex items-center gap-2 border-l border-white/25 pl-4 text-right font-condensed text-[10px] font-semibold uppercase tracking-wider text-white/85 hover:text-white sm:pl-6 sm:text-xs",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "block text-[9px] font-normal text-white/50 sm:text-[10px]",
                                            children: "Our tournament site"
                                        }, void 0, false, {
                                            fileName: "[project]/components/maroon/MaroonHeader.tsx",
                                            lineNumber: 12,
                                            columnNumber: 228
                                        }, this),
                                        "The Maroon Tournament"
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/components/maroon/MaroonHeader.tsx",
                                    lineNumber: 12,
                                    columnNumber: 222
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$up$2d$right$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowUpRight$3e$__["ArrowUpRight"], {
                                    size: 15,
                                    "aria-hidden": true
                                }, void 0, false, {
                                    fileName: "[project]/components/maroon/MaroonHeader.tsx",
                                    lineNumber: 12,
                                    columnNumber: 358
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/maroon/MaroonHeader.tsx",
                            lineNumber: 12,
                            columnNumber: 7
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/maroon/MaroonHeader.tsx",
                    lineNumber: 10,
                    columnNumber: 7
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/components/maroon/MaroonHeader.tsx",
            lineNumber: 6,
            columnNumber: 5
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/maroon/MaroonHeader.tsx",
        lineNumber: 5,
        columnNumber: 10
    }, this);
}
_c = MaroonHeader;
var _c;
__turbopack_context__.k.register(_c, "MaroonHeader");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/nav/AccountMenu.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "AccountMenu",
    ()=>AccountMenu
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/x.mjs [app-client] (ecmascript) <export default as X>");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$useAccountSession$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/useAccountSession.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$SignOutConfirmDialog$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/SignOutConfirmDialog.tsx [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
;
;
const PERSONAL_LINKS = [
    {
        href: "/my-team",
        label: "My Team"
    },
    {
        href: "/fantasy",
        label: "Fantasy"
    },
    {
        href: "/vault",
        label: "The MM Vault"
    },
    {
        href: "/merchandise",
        label: "Merchandise"
    },
    {
        href: "/settings",
        label: "Settings"
    }
];
const INFO_LINKS = [
    {
        href: "/sponsorship",
        label: "Sponsorship Opportunities"
    },
    {
        href: "/players",
        label: "Learn More About the Players"
    }
];
function welcomeLabel(session) {
    if (!session) return "Welcome";
    const firstName = session.kind === "host" ? session.username : session.displayName.split(" ")[0];
    return `Welcome, ${firstName}`;
}
function AccountMenu({ open, onClose }) {
    _s();
    const session = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$useAccountSession$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useAccountSession"])();
    const [confirmingSignOut, setConfirmingSignOut] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    if (!open) return null;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "lg:hidden fixed inset-0 z-[110] flex flex-col bg-white",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex items-center justify-between border-b border-ink-100 px-5 py-4",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "font-sans text-lg font-bold text-ink-900",
                        children: welcomeLabel(session)
                    }, void 0, false, {
                        fileName: "[project]/components/nav/AccountMenu.tsx",
                        lineNumber: 38,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        "aria-label": "Close menu",
                        onClick: onClose,
                        className: "inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-500 hover:bg-cream-50",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__["X"], {
                            size: 20
                        }, void 0, false, {
                            fileName: "[project]/components/nav/AccountMenu.tsx",
                            lineNumber: 45,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/nav/AccountMenu.tsx",
                        lineNumber: 39,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/nav/AccountMenu.tsx",
                lineNumber: 37,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
                className: "flex flex-1 flex-col overflow-y-auto",
                children: [
                    PERSONAL_LINKS.map((link)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                            href: link.href,
                            onClick: onClose,
                            className: "border-b border-ink-100 px-5 py-4 font-sans text-base font-semibold text-ink-900 hover:bg-cream-50",
                            children: link.label
                        }, link.href, false, {
                            fileName: "[project]/components/nav/AccountMenu.tsx",
                            lineNumber: 51,
                            columnNumber: 11
                        }, this)),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "h-2 bg-cream-50"
                    }, void 0, false, {
                        fileName: "[project]/components/nav/AccountMenu.tsx",
                        lineNumber: 60,
                        columnNumber: 9
                    }, this),
                    INFO_LINKS.map((link)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                            href: link.href,
                            onClick: onClose,
                            className: "border-b border-ink-100 px-5 py-4 font-sans text-base font-semibold text-ink-900 hover:bg-cream-50",
                            children: link.label
                        }, link.href, false, {
                            fileName: "[project]/components/nav/AccountMenu.tsx",
                            lineNumber: 62,
                            columnNumber: 11
                        }, this))
                ]
            }, void 0, true, {
                fileName: "[project]/components/nav/AccountMenu.tsx",
                lineNumber: 49,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "border-t border-ink-100 p-5",
                children: session ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                    type: "button",
                    onClick: ()=>setConfirmingSignOut(true),
                    className: "w-full rounded-sm bg-maroon-700 px-5 py-3 text-center font-condensed text-sm font-semibold uppercase tracking-wide text-cream-50",
                    children: "Log Out"
                }, void 0, false, {
                    fileName: "[project]/components/nav/AccountMenu.tsx",
                    lineNumber: 75,
                    columnNumber: 11
                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "flex gap-3",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                            href: "/signup",
                            onClick: onClose,
                            className: "flex-1 rounded-sm border border-ink-300 px-5 py-3 text-center font-condensed text-sm font-semibold uppercase tracking-wide text-ink-900 hover:bg-cream-50",
                            children: "Sign Up"
                        }, void 0, false, {
                            fileName: "[project]/components/nav/AccountMenu.tsx",
                            lineNumber: 84,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                            href: "/login",
                            onClick: onClose,
                            className: "flex-1 rounded-sm bg-maroon-700 px-5 py-3 text-center font-condensed text-sm font-semibold uppercase tracking-wide text-cream-50",
                            children: "Login"
                        }, void 0, false, {
                            fileName: "[project]/components/nav/AccountMenu.tsx",
                            lineNumber: 91,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/nav/AccountMenu.tsx",
                    lineNumber: 83,
                    columnNumber: 11
                }, this)
            }, void 0, false, {
                fileName: "[project]/components/nav/AccountMenu.tsx",
                lineNumber: 73,
                columnNumber: 7
            }, this),
            confirmingSignOut && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$SignOutConfirmDialog$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SignOutConfirmDialog"], {
                onClose: ()=>setConfirmingSignOut(false)
            }, void 0, false, {
                fileName: "[project]/components/nav/AccountMenu.tsx",
                lineNumber: 101,
                columnNumber: 29
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/nav/AccountMenu.tsx",
        lineNumber: 36,
        columnNumber: 5
    }, this);
}
_s(AccountMenu, "TGLJlTX/9iIz8cCUMeLF7is/8wg=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$useAccountSession$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useAccountSession"]
    ];
});
_c = AccountMenu;
var _c;
__turbopack_context__.k.register(_c, "AccountMenu");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/nav/AreaNavigation.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "AreaNavigation",
    ()=>AreaNavigation,
    "useAreaBack",
    ()=>useAreaBack
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$navigation$2f$areaHistory$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/navigation/areaHistory.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature(), _s1 = __turbopack_context__.k.signature();
"use client";
;
;
;
const Context = /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["createContext"])({
    href: "/website",
    onNavigate: ()=>{}
});
const KEY = "mm-area-navigation-v1";
function persist(history) {
    try {
        sessionStorage.setItem(KEY, JSON.stringify(history));
    } catch  {}
}
function AreaNavigation({ children }) {
    _s();
    const pathname = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"])();
    const [history, setHistory] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])({});
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "AreaNavigation.useEffect": ()=>{
            let stored = {};
            try {
                const raw = JSON.parse(sessionStorage.getItem(KEY) ?? "{}");
                for (const area of [
                    "website",
                    "portal",
                    "scoring",
                    "admin"
                ]){
                    if (Array.isArray(raw?.[area])) stored[area] = raw[area].filter({
                        "AreaNavigation.useEffect": (path)=>typeof path === "string" && path.startsWith("/") && !path.startsWith("//")
                    }["AreaNavigation.useEffect"]).slice(-100);
                }
            } catch  {
                stored = {};
            }
            const next = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$navigation$2f$areaHistory$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["visitArea"])(stored, pathname);
            persist(next);
            // eslint-disable-next-line react-hooks/set-state-in-effect -- synchronize committed routes with tab-local navigation history.
            setHistory(next);
        }
    }["AreaNavigation.useEffect"], [
        pathname
    ]);
    const current = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$navigation$2f$areaHistory$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["visitArea"])(history, pathname);
    const href = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$navigation$2f$areaHistory$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["areaBack"])(current, pathname);
    function onNavigate() {
        const next = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$navigation$2f$areaHistory$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["popArea"])(current, pathname);
        persist(next);
        setHistory(next);
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Context.Provider, {
        value: {
            href,
            onNavigate
        },
        children: children
    }, void 0, false, {
        fileName: "[project]/components/nav/AreaNavigation.tsx",
        lineNumber: 34,
        columnNumber: 10
    }, this);
}
_s(AreaNavigation, "jAidtFlqcV1Tq0Ym/nOT9KbrQqI=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"]
    ];
});
_c = AreaNavigation;
function useAreaBack() {
    _s1();
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useContext"])(Context);
}
_s1(useAreaBack, "gDsCjeeItUuvgOWf1v4qoK9RF6k=");
var _c;
__turbopack_context__.k.register(_c, "AreaNavigation");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/nav/ImageIcons.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ExploreIcon",
    ()=>ExploreIcon,
    "PickemsIcon",
    ()=>PickemsIcon
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
;
;
// Bottom-nav icons drawn from white-on-black pictures in /public/icons.
// The picture is used as a mask, so the icon is painted in currentColor and
// follows the nav's normal/active colors like the lucide icons do.
function imageIcon(src) {
    var _s = __turbopack_context__.k.signature();
    return _s(function ImageIcon({ size = 24, ...rest }) {
        _s();
        const maskId = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useId"])();
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
            width: size,
            height: size,
            viewBox: "0 0 24 24",
            ...rest,
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("mask", {
                    id: maskId,
                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("image", {
                        href: src,
                        width: "24",
                        height: "24"
                    }, void 0, false, {
                        fileName: "[project]/components/nav/ImageIcons.tsx",
                        lineNumber: 14,
                        columnNumber: 11
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/components/nav/ImageIcons.tsx",
                    lineNumber: 13,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                    width: "24",
                    height: "24",
                    fill: "currentColor",
                    mask: `url(#${maskId})`
                }, void 0, false, {
                    fileName: "[project]/components/nav/ImageIcons.tsx",
                    lineNumber: 16,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/components/nav/ImageIcons.tsx",
            lineNumber: 12,
            columnNumber: 7
        }, this);
    }, "JMYUwB2sSvpFYKefLVCA+RLS5aQ=", false, function() {
        return [
            __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useId"]
        ];
    });
}
const ExploreIcon = imageIcon("/icons/explore.png");
const PickemsIcon = imageIcon("/icons/pickems.png");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/nav/LeaderboardIcon.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

// Golf leaderboard sign on a post — used for the "Tourneys" bottom-nav tab.
// Takes the same size/aria props as the lucide icons beside it.
__turbopack_context__.s([
    "LeaderboardIcon",
    ()=>LeaderboardIcon
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
;
function LeaderboardIcon({ size = 24, ...rest }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeLinecap: "round",
        strokeLinejoin: "round",
        ...rest,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                x: "2",
                y: "3",
                width: "20",
                height: "11.5",
                rx: "1.5",
                strokeWidth: "2"
            }, void 0, false, {
                fileName: "[project]/components/nav/LeaderboardIcon.tsx",
                lineNumber: 19,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                d: "M2 6.2h20M2 9h20M2 11.8h20",
                strokeWidth: "1.25"
            }, void 0, false, {
                fileName: "[project]/components/nav/LeaderboardIcon.tsx",
                lineNumber: 21,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                d: "M17 6.2v8.3M19.5 6.2v8.3",
                strokeWidth: "1.25"
            }, void 0, false, {
                fileName: "[project]/components/nav/LeaderboardIcon.tsx",
                lineNumber: 23,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                d: "M12 14.5V21",
                strokeWidth: "2"
            }, void 0, false, {
                fileName: "[project]/components/nav/LeaderboardIcon.tsx",
                lineNumber: 25,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/nav/LeaderboardIcon.tsx",
        lineNumber: 8,
        columnNumber: 5
    }, this);
}
_c = LeaderboardIcon;
var _c;
__turbopack_context__.k.register(_c, "LeaderboardIcon");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/nav/MorePanel.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "MORE_LINKS",
    ()=>MORE_LINKS,
    "MorePanel",
    ()=>MorePanel,
    "onOpenMoreMenuRequested",
    ()=>onOpenMoreMenuRequested,
    "openMoreMenu",
    ()=>openMoreMenu
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/image.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$theMaroon$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/theMaroon.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/x.mjs [app-client] (ecmascript) <export default as X>");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$useAccountSession$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/useAccountSession.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
;
;
const MORE_LINKS = [
    {
        href: "/schedule",
        label: "Schedule"
    },
    {
        href: "/history",
        label: "History"
    },
    {
        href: "/wagers",
        label: "Wagers"
    },
    {
        href: "/fantasy",
        label: "Fantasy"
    }
];
// Shown as an icon row under the last More link, in this order. An empty
// href hides that icon until the account link is filled in.
const SOCIAL_LINKS = [
    {
        label: "Instagram",
        href: "https://www.instagram.com/themaroonmasters/",
        icon: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
            viewBox: "0 0 24 24",
            fill: "none",
            stroke: "currentColor",
            strokeWidth: "2",
            strokeLinecap: "round",
            strokeLinejoin: "round",
            width: 20,
            height: 20,
            "aria-hidden": "true",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                    x: "2",
                    y: "2",
                    width: "20",
                    height: "20",
                    rx: "5"
                }, void 0, false, {
                    fileName: "[project]/components/nav/MorePanel.tsx",
                    lineNumber: 25,
                    columnNumber: 9
                }, ("TURBOPACK compile-time value", void 0)),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                    cx: "12",
                    cy: "12",
                    r: "4"
                }, void 0, false, {
                    fileName: "[project]/components/nav/MorePanel.tsx",
                    lineNumber: 26,
                    columnNumber: 9
                }, ("TURBOPACK compile-time value", void 0)),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                    cx: "17.5",
                    cy: "6.5",
                    r: "0.6",
                    fill: "currentColor",
                    stroke: "none"
                }, void 0, false, {
                    fileName: "[project]/components/nav/MorePanel.tsx",
                    lineNumber: 27,
                    columnNumber: 9
                }, ("TURBOPACK compile-time value", void 0))
            ]
        }, void 0, true, {
            fileName: "[project]/components/nav/MorePanel.tsx",
            lineNumber: 24,
            columnNumber: 7
        }, ("TURBOPACK compile-time value", void 0))
    },
    {
        label: "Facebook",
        href: "",
        icon: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
            viewBox: "0 0 24 24",
            fill: "currentColor",
            width: 20,
            height: 20,
            "aria-hidden": "true",
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                d: "M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.5 1.6-1.5h1.7V4.4c-.3 0-1.3-.1-2.5-.1-2.4 0-4.1 1.5-4.1 4.2v2.3H7.5V14h2.7v8h3.3z"
            }, void 0, false, {
                fileName: "[project]/components/nav/MorePanel.tsx",
                lineNumber: 36,
                columnNumber: 9
            }, ("TURBOPACK compile-time value", void 0))
        }, void 0, false, {
            fileName: "[project]/components/nav/MorePanel.tsx",
            lineNumber: 35,
            columnNumber: 7
        }, ("TURBOPACK compile-time value", void 0))
    },
    {
        label: "TikTok",
        href: "https://www.tiktok.com/@maroonmasters",
        icon: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
            viewBox: "0 0 24 24",
            fill: "currentColor",
            width: 20,
            height: 20,
            "aria-hidden": "true",
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                d: "M16.6 3c.3 2.2 1.6 3.6 3.9 3.8v2.6c-1.4.1-2.7-.3-3.9-1v5.9c0 3.8-2.9 5.9-5.8 5.7-2.9-.2-5-2.6-4.8-5.5.3-3.2 3.3-5.3 6.5-4.6v2.8c-.4-.1-.8-.2-1.2-.2-1.4 0-2.5 1.1-2.4 2.5.1 1.3 1.1 2.3 2.4 2.3 1.4 0 2.4-1 2.4-2.6V3h2.9z"
            }, void 0, false, {
                fileName: "[project]/components/nav/MorePanel.tsx",
                lineNumber: 45,
                columnNumber: 9
            }, ("TURBOPACK compile-time value", void 0))
        }, void 0, false, {
            fileName: "[project]/components/nav/MorePanel.tsx",
            lineNumber: 44,
            columnNumber: 7
        }, ("TURBOPACK compile-time value", void 0))
    },
    {
        label: "YouTube",
        href: "https://www.youtube.com/channel/UCEtpZLOqQB-vie93NHSqIfw",
        icon: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
            viewBox: "0 0 24 24",
            fill: "currentColor",
            width: 20,
            height: 20,
            "aria-hidden": "true",
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                d: "M21.6 7.2c-.2-.9-.9-1.6-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4c-.9.2-1.6.9-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8c.2.9.9 1.6 1.8 1.8 1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4c.9-.2 1.6-.9 1.8-1.8.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3L10 15z"
            }, void 0, false, {
                fileName: "[project]/components/nav/MorePanel.tsx",
                lineNumber: 54,
                columnNumber: 9
            }, ("TURBOPACK compile-time value", void 0))
        }, void 0, false, {
            fileName: "[project]/components/nav/MorePanel.tsx",
            lineNumber: 53,
            columnNumber: 7
        }, ("TURBOPACK compile-time value", void 0))
    }
];
const OPEN_EVENT = "mm:open-more-menu";
function openMoreMenu() {
    window.dispatchEvent(new CustomEvent(OPEN_EVENT));
}
function onOpenMoreMenuRequested(handler) {
    window.addEventListener(OPEN_EVENT, handler);
    return ()=>window.removeEventListener(OPEN_EVENT, handler);
}
function MorePanel({ open, onClose }) {
    _s();
    const session = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$useAccountSession$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useAccountSession"])();
    if (!open) return null;
    const links = session?.kind === "host" ? [
        ...MORE_LINKS,
        {
            href: "/portal",
            label: "Admin Center"
        }
    ] : MORE_LINKS;
    return(// z-[110] only orders this above MobileTabBar within <header>'s own stacking context (header itself is z-[100]) — not a page-wide guarantee.
    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "fixed inset-0 z-[110]",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "hidden lg:block absolute inset-0 bg-black/50",
                onClick: onClose
            }, void 0, false, {
                fileName: "[project]/components/nav/MorePanel.tsx",
                lineNumber: 97,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "absolute inset-0 flex flex-col overflow-y-auto bg-maroon-900 pb-[env(safe-area-inset-bottom)] shadow-xl lg:inset-y-0 lg:left-auto lg:right-0 lg:w-1/4",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "flex items-center justify-between border-b border-white/15 px-5 py-4",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "font-sans text-lg font-bold text-white",
                                children: "More"
                            }, void 0, false, {
                                fileName: "[project]/components/nav/MorePanel.tsx",
                                lineNumber: 100,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                "aria-label": "Close menu",
                                onClick: onClose,
                                className: "inline-flex h-9 w-9 items-center justify-center rounded-full text-white hover:bg-white/10",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__["X"], {
                                    size: 20
                                }, void 0, false, {
                                    fileName: "[project]/components/nav/MorePanel.tsx",
                                    lineNumber: 107,
                                    columnNumber: 13
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/components/nav/MorePanel.tsx",
                                lineNumber: 101,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/nav/MorePanel.tsx",
                        lineNumber: 99,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
                        className: "flex flex-col",
                        children: links.map((link)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                href: link.href,
                                onClick: onClose,
                                className: "border-b border-white/10 px-5 py-4 font-sans text-base font-semibold text-white hover:bg-white/10",
                                children: link.label
                            }, link.href, false, {
                                fileName: "[project]/components/nav/MorePanel.tsx",
                                lineNumber: 112,
                                columnNumber: 13
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/components/nav/MorePanel.tsx",
                        lineNumber: 110,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "flex items-center gap-3 px-5 py-5",
                        children: SOCIAL_LINKS.filter((social)=>social.href).map((social)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                href: social.href,
                                target: "_blank",
                                rel: "noopener noreferrer",
                                "aria-label": `The Maroon ${social.label}`,
                                title: `The Maroon ${social.label}`,
                                className: "inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20",
                                children: social.icon
                            }, social.label, false, {
                                fileName: "[project]/components/nav/MorePanel.tsx",
                                lineNumber: 124,
                                columnNumber: 13
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/components/nav/MorePanel.tsx",
                        lineNumber: 122,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        "aria-label": "The Maroon",
                        className: "px-5 pb-6",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                href: "/",
                                onClick: onClose,
                                className: "relative flex min-h-28 items-end overflow-hidden rounded-lg border border-gold-400 bg-maroon-800 p-4 text-white",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                        src: "/schedule/mission-hills.webp",
                                        alt: "",
                                        fill: true,
                                        sizes: "(max-width: 1024px) 100vw, 25vw",
                                        className: "object-cover"
                                    }, void 0, false, {
                                        fileName: "[project]/components/nav/MorePanel.tsx",
                                        lineNumber: 139,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "absolute inset-0 bg-gradient-to-t from-black/80 to-black/10"
                                    }, void 0, false, {
                                        fileName: "[project]/components/nav/MorePanel.tsx",
                                        lineNumber: 140,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "relative",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "block font-title text-2xl font-bold",
                                                children: "The Maroon Journal"
                                            }, void 0, false, {
                                                fileName: "[project]/components/nav/MorePanel.tsx",
                                                lineNumber: 141,
                                                columnNumber: 40
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "font-condensed text-[10px] uppercase tracking-widest text-white/80",
                                                children: "Home · Our golf journal"
                                            }, void 0, false, {
                                                fileName: "[project]/components/nav/MorePanel.tsx",
                                                lineNumber: 141,
                                                columnNumber: 119
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/nav/MorePanel.tsx",
                                        lineNumber: 141,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/nav/MorePanel.tsx",
                                lineNumber: 138,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
                                "aria-label": "The Maroon categories",
                                className: "mt-2 grid grid-cols-2 gap-2",
                                children: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$theMaroon$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["maroonCategories"].map((category)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                        href: `/the-maroon/${category.slug}`,
                                        onClick: onClose,
                                        className: "rounded-md border border-white/20 px-3 py-2.5 text-center font-condensed text-xs font-semibold uppercase tracking-wide text-white hover:bg-white/10",
                                        children: category.label
                                    }, category.slug, false, {
                                        fileName: "[project]/components/nav/MorePanel.tsx",
                                        lineNumber: 144,
                                        columnNumber: 49
                                    }, this))
                            }, void 0, false, {
                                fileName: "[project]/components/nav/MorePanel.tsx",
                                lineNumber: 143,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/nav/MorePanel.tsx",
                        lineNumber: 137,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/nav/MorePanel.tsx",
                lineNumber: 98,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/nav/MorePanel.tsx",
        lineNumber: 95,
        columnNumber: 5
    }, this));
}
_s(MorePanel, "atRby7kCmDH7FP8IRzRlrzmYd18=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$useAccountSession$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useAccountSession"]
    ];
});
_c = MorePanel;
var _c;
__turbopack_context__.k.register(_c, "MorePanel");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/nav/PageScrollBackground.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "PageScrollBackground",
    ()=>PageScrollBackground
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
"use client";
;
;
function PageScrollBackground() {
    _s();
    const pathname = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"])();
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "PageScrollBackground.useEffect": ()=>{
            let frame = 0;
            const root = document.documentElement;
            function update() {
                frame = 0;
                const width = window.innerWidth;
                let color = "";
                for(let y = window.innerHeight - 2; y > 0 && !color; y -= 24){
                    for (const element of document.elementsFromPoint(width / 2, y)){
                        if (!(element instanceof HTMLElement) || !element.closest(".app-camera-buffer")) continue;
                        if (element.matches("header, nav, button, dialog") || element.getBoundingClientRect().width < width * 0.9) continue;
                        let floating = false;
                        for(let parent = element; parent && parent !== document.body; parent = parent.parentElement){
                            const position = getComputedStyle(parent).position;
                            if (position === "fixed" || position === "sticky") {
                                floating = true;
                                break;
                            }
                        }
                        if (floating) continue;
                        const style = getComputedStyle(element);
                        // Multi-section gradients finish in their final color at the lower edge.
                        const stops = style.backgroundImage.includes("gradient(") ? style.backgroundImage.match(/rgba?\([^)]+\)/g) : null;
                        const candidate = stops?.at(-1) ?? style.backgroundColor;
                        if (candidate !== "transparent" && candidate !== "rgba(0, 0, 0, 0)") {
                            color = candidate;
                            break;
                        }
                    }
                }
                if (color) root.style.setProperty("--app-scroll-background", color);
                else root.style.removeProperty("--app-scroll-background");
            }
            function schedule() {
                if (!frame) frame = requestAnimationFrame(update);
            }
            const observer = new MutationObserver(schedule);
            const content = document.querySelector(".app-camera-buffer");
            if (content) observer.observe(content, {
                subtree: true,
                childList: true,
                attributes: true,
                attributeFilter: [
                    "class",
                    "style"
                ]
            });
            window.addEventListener("scroll", schedule, {
                passive: true
            });
            window.addEventListener("resize", schedule);
            schedule();
            return ({
                "PageScrollBackground.useEffect": ()=>{
                    cancelAnimationFrame(frame);
                    observer.disconnect();
                    window.removeEventListener("scroll", schedule);
                    window.removeEventListener("resize", schedule);
                    root.style.removeProperty("--app-scroll-background");
                }
            })["PageScrollBackground.useEffect"];
        }
    }["PageScrollBackground.useEffect"], [
        pathname
    ]);
    return null;
}
_s(PageScrollBackground, "V/ldUoOTYUs0Cb2F6bbxKSn7KxI=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"]
    ];
});
_c = PageScrollBackground;
var _c;
__turbopack_context__.k.register(_c, "PageScrollBackground");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/nav/PlayerAreaNav.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "PlayerAreaNav",
    ()=>PlayerAreaNav
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$useAccountSession$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/useAccountSession.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature(), _s1 = __turbopack_context__.k.signature();
"use client";
;
;
;
;
const SEGMENTS = [
    {
        href: "/website",
        label: "Website"
    },
    {
        href: "/portal",
        label: "Portal"
    },
    {
        href: "/portal/scoring",
        label: "Scoring"
    }
];
const ADMIN_SEGMENTS = [
    {
        href: "/website",
        label: "Website"
    },
    {
        href: "/portal/admin",
        label: "Admin Center"
    }
];
function activeSegment(pathname) {
    if (pathname.startsWith("/portal/scoring")) return "/portal/scoring";
    if (pathname.startsWith("/portal")) return "/portal";
    return "/website";
}
function adminActiveSegment(pathname) {
    return pathname.startsWith("/portal/admin") ? "/portal/admin" : "/website";
}
function useHeaderOffset() {
    _s();
    const [offset, setOffset] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(0);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "useHeaderOffset.useEffect": ()=>{
            function measure() {
                const header = document.querySelector("header");
                setOffset(header ? header.getBoundingClientRect().height : 0);
            }
            measure();
            window.addEventListener("resize", measure);
            return ({
                "useHeaderOffset.useEffect": ()=>window.removeEventListener("resize", measure)
            })["useHeaderOffset.useEffect"];
        }
    }["useHeaderOffset.useEffect"], []);
    return offset;
}
_s(useHeaderOffset, "WzXr9uhGfXxPyY3YDt08E2OJQzY=");
function PlayerAreaNav() {
    _s1();
    const session = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$useAccountSession$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useAccountSession"])();
    const pathname = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"])();
    const headerOffset = useHeaderOffset();
    if (session?.kind !== "player" && session?.kind !== "host") return null;
    const isAdmin = session.kind === "host";
    const segments = isAdmin ? ADMIN_SEGMENTS : SEGMENTS;
    const active = isAdmin ? adminActiveSegment(pathname) : activeSegment(pathname);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
        "data-player-area-nav": true,
        className: "sticky z-[210] flex h-12 items-stretch bg-maroon-900",
        style: {
            top: headerOffset
        },
        children: segments.map((segment)=>{
            const on = segment.href === active;
            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                href: segment.href,
                className: [
                    "flex flex-1 items-center justify-center border-b-2 font-condensed text-xs font-bold uppercase tracking-wide transition-colors",
                    isAdmin ? on ? "border-gold-400 text-white" : "border-transparent text-white/75 hover:text-white" : on ? "border-transparent bg-cream-50 text-maroon-700" : "border-transparent text-white"
                ].join(" "),
                children: segment.label
            }, segment.href, false, {
                fileName: "[project]/components/nav/PlayerAreaNav.tsx",
                lineNumber: 70,
                columnNumber: 11
            }, this);
        })
    }, void 0, false, {
        fileName: "[project]/components/nav/PlayerAreaNav.tsx",
        lineNumber: 66,
        columnNumber: 5
    }, this);
}
_s1(PlayerAreaNav, "6DKwNj9doLavvMGakHa/vuJmkq8=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$useAccountSession$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useAccountSession"],
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"],
        useHeaderOffset
    ];
});
_c = PlayerAreaNav;
var _c;
__turbopack_context__.k.register(_c, "PlayerAreaNav");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/nav/PortalHeader.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "PortalHeader",
    ()=>PortalHeader
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Wordmark$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/Wordmark.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$left$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowLeft$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/arrow-left.mjs [app-client] (ecmascript) <export default as ArrowLeft>");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$AreaNavigation$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/nav/AreaNavigation.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$RoundExit$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/nav/RoundExit.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$AccountBadge$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/AccountBadge.tsx [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
;
;
;
;
// The "home" page of each Portal-chrome area — Player Portal, Scoring, and
// the Admin Center. Mirrors HOME_PAGES in components/Header.tsx: exact
// match only, so a sub-page like /portal/admin/matchups still gets a back
// arrow and only the bare hub itself is exempt.
const HOME_PAGES = new Set([
    "/portal",
    "/portal/scoring",
    "/portal/admin"
]);
function isHomePage(pathname) {
    return HOME_PAGES.has(pathname);
}
function PortalHeader() {
    _s();
    const pathname = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"])();
    const back = (0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$AreaNavigation$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useAreaBack"])();
    const inPlayerLookup = pathname === "/portal/player-lookup";
    const inAdminCenter = pathname.startsWith("/portal/admin");
    const adminChildPage = inAdminCenter && pathname !== "/portal/admin";
    const title = inAdminCenter ? "The Admin Center" : pathname.startsWith("/portal/scoring") ? "Official Scoring" : "The Player Portal";
    const showBack = !isHomePage(pathname);
    // Mid-round on My Handicap the arrow becomes "Exit": the draft is already
    // saved on every tap, so leaving just goes back to the round-in-progress box.
    const showExit = (0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$RoundExit$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRoundExitActive"])();
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
        className: "sticky top-0 z-[300] shadow-lg bg-maroon-900",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "grid grid-cols-3 items-center gap-2 px-4 pb-3 pt-[calc(0px+0.75rem)] lg:px-7 lg:py-4",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "justify-self-start shrink-0",
                    children: [
                        showExit ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                            href: "/portal/handicap",
                            onNavigate: back.onNavigate,
                            "aria-label": "Exit round",
                            title: "Exit",
                            className: "inline-flex items-center gap-1 font-condensed text-2xs font-bold uppercase text-cream-50",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$left$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowLeft$3e$__["ArrowLeft"], {
                                    size: 18
                                }, void 0, false, {
                                    fileName: "[project]/components/nav/PortalHeader.tsx",
                                    lineNumber: 51,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    children: "Exit"
                                }, void 0, false, {
                                    fileName: "[project]/components/nav/PortalHeader.tsx",
                                    lineNumber: 52,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/nav/PortalHeader.tsx",
                            lineNumber: 50,
                            columnNumber: 13
                        }, this) : showBack && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                            href: inPlayerLookup ? "/portal" : back.href,
                            onNavigate: inPlayerLookup ? undefined : back.onNavigate,
                            "aria-label": "Back within this area",
                            title: "Back",
                            className: adminChildPage || inPlayerLookup ? "inline-flex items-center gap-1 font-condensed text-2xs font-bold uppercase text-cream-50" : "inline-flex h-6 w-6 items-center justify-center text-cream-50 lg:hidden",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$left$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowLeft$3e$__["ArrowLeft"], {
                                    size: 18
                                }, void 0, false, {
                                    fileName: "[project]/components/nav/PortalHeader.tsx",
                                    lineNumber: 56,
                                    columnNumber: 15
                                }, this),
                                adminChildPage && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    children: "Back"
                                }, void 0, false, {
                                    fileName: "[project]/components/nav/PortalHeader.tsx",
                                    lineNumber: 57,
                                    columnNumber: 34
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/nav/PortalHeader.tsx",
                            lineNumber: 55,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                            href: pathname.startsWith("/portal/scoring") ? "/portal/scoring" : inAdminCenter ? "/portal/admin" : "/portal",
                            className: adminChildPage || inPlayerLookup || showExit ? "hidden" : showBack ? "hidden lg:block" : "block",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Wordmark$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Wordmark"], {
                                className: "text-2xl text-white lg:text-3xl"
                            }, void 0, false, {
                                fileName: "[project]/components/nav/PortalHeader.tsx",
                                lineNumber: 61,
                                columnNumber: 13
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/components/nav/PortalHeader.tsx",
                            lineNumber: 60,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/nav/PortalHeader.tsx",
                    lineNumber: 48,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                    className: "justify-self-center text-center font-serif text-base font-bold uppercase tracking-wide text-cream-50 sm:text-lg lg:text-2xl",
                    children: title
                }, void 0, false, {
                    fileName: "[project]/components/nav/PortalHeader.tsx",
                    lineNumber: 64,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "justify-self-end",
                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$AccountBadge$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["AccountBadge"], {
                        position: "header"
                    }, void 0, false, {
                        fileName: "[project]/components/nav/PortalHeader.tsx",
                        lineNumber: 68,
                        columnNumber: 11
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/components/nav/PortalHeader.tsx",
                    lineNumber: 67,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/components/nav/PortalHeader.tsx",
            lineNumber: 47,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/nav/PortalHeader.tsx",
        lineNumber: 46,
        columnNumber: 5
    }, this);
}
_s(PortalHeader, "v5HX6WnjS9t18Zh+obpvOpulwpU=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"],
        __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$AreaNavigation$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useAreaBack"],
        __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$RoundExit$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRoundExitActive"]
    ];
});
_c = PortalHeader;
var _c;
__turbopack_context__.k.register(_c, "PortalHeader");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/nav/RoundExit.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "RoundExitProvider",
    ()=>RoundExitProvider,
    "useRegisterRoundInProgress",
    ()=>useRegisterRoundInProgress,
    "useRoundExitActive",
    ()=>useRoundExitActive
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature(), _s1 = __turbopack_context__.k.signature(), _s2 = __turbopack_context__.k.signature();
"use client";
;
const Context = /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["createContext"])({
    active: false,
    setActive: ()=>{}
});
function RoundExitProvider({ children }) {
    _s();
    const [active, setActive] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const value = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useMemo"])({
        "RoundExitProvider.useMemo[value]": ()=>({
                active,
                setActive
            })
    }["RoundExitProvider.useMemo[value]"], [
        active
    ]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Context.Provider, {
        value: value,
        children: children
    }, void 0, false, {
        fileName: "[project]/components/nav/RoundExit.tsx",
        lineNumber: 15,
        columnNumber: 10
    }, this);
}
_s(RoundExitProvider, "5xbySznaEiOqmIIBzlEQEuTHWEU=");
_c = RoundExitProvider;
function useRoundExitActive() {
    _s1();
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useContext"])(Context).active;
}
_s1(useRoundExitActive, "gDsCjeeItUuvgOWf1v4qoK9RF6k=");
function useRegisterRoundInProgress(active) {
    _s2();
    const { setActive } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useContext"])(Context);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "useRegisterRoundInProgress.useEffect": ()=>{
            setActive(active);
            return ({
                "useRegisterRoundInProgress.useEffect": ()=>setActive(false)
            })["useRegisterRoundInProgress.useEffect"];
        }
    }["useRegisterRoundInProgress.useEffect"], [
        active,
        setActive
    ]);
}
_s2(useRegisterRoundInProgress, "OKPvSXGHUVfIRMA454NNBpUN30k=");
var _c;
__turbopack_context__.k.register(_c, "RoundExitProvider");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/nav/SiteBottomNav.module.css [app-client] (css module)", ((__turbopack_context__) => {

__turbopack_context__.v({
  "item": "SiteBottomNav-module__gKakna__item",
  "nav": "SiteBottomNav-module__gKakna__nav",
});
}),
"[project]/components/nav/SiteBottomNav.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SiteBottomNav",
    ()=>SiteBottomNav
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$land$2d$plot$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__LandPlot$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/land-plot.mjs [app-client] (ecmascript) <export default as LandPlot>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$plane$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Plane$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/plane.mjs [app-client] (ecmascript) <export default as Plane>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$user$2d$round$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__UserRound$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/user-round.mjs [app-client] (ecmascript) <export default as UserRound>");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$navigation$2f$siteBottomNav$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/navigation/siteBottomNav.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$ImageIcons$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/nav/ImageIcons.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$LeaderboardIcon$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/nav/LeaderboardIcon.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$SiteBottomNav$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/components/nav/SiteBottomNav.module.css [app-client] (css module)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
;
;
;
;
const ICON_SIZE = 26;
const TABS = [
    {
        href: "/",
        label: "Play",
        icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$land$2d$plot$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__LandPlot$3e$__["LandPlot"]
    },
    {
        href: "/golf-trips",
        label: "Golf Trips",
        icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$plane$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Plane$3e$__["Plane"]
    },
    {
        href: "/profile",
        label: "Profile",
        icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$user$2d$round$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__UserRound$3e$__["UserRound"]
    },
    {
        href: "/tournaments/join",
        label: "Tourneys",
        icon: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$LeaderboardIcon$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["LeaderboardIcon"]
    },
    {
        href: "/pickems",
        label: "Pick'ems",
        icon: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$ImageIcons$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PickemsIcon"],
        size: 32
    }
];
function SiteBottomNav() {
    _s();
    const pathname = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"])();
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
        "data-site-bottom-nav": true,
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$SiteBottomNav$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].nav,
        "aria-label": "Site",
        children: TABS.map((tab)=>{
            const active = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$navigation$2f$siteBottomNav$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["siteBottomNavTabActive"])(pathname, tab.href);
            const Icon = tab.icon;
            const size = "size" in tab ? tab.size : ICON_SIZE;
            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                href: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$navigation$2f$siteBottomNav$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["siteBottomNavTabHref"])(pathname, tab.href),
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$SiteBottomNav$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].item,
                "aria-current": active ? "page" : undefined,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Icon, {
                        size: size,
                        style: {
                            margin: `${(ICON_SIZE - size) / 2}px 0`
                        },
                        "aria-hidden": "true"
                    }, void 0, false, {
                        fileName: "[project]/components/nav/SiteBottomNav.tsx",
                        lineNumber: 38,
                        columnNumber: 13
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        children: tab.label
                    }, void 0, false, {
                        fileName: "[project]/components/nav/SiteBottomNav.tsx",
                        lineNumber: 39,
                        columnNumber: 13
                    }, this)
                ]
            }, tab.href, true, {
                fileName: "[project]/components/nav/SiteBottomNav.tsx",
                lineNumber: 31,
                columnNumber: 11
            }, this);
        })
    }, void 0, false, {
        fileName: "[project]/components/nav/SiteBottomNav.tsx",
        lineNumber: 25,
        columnNumber: 5
    }, this);
}
_s(SiteBottomNav, "xbyQPtUVMO7MNj7WjJlpdWqRcTo=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"]
    ];
});
_c = SiteBottomNav;
var _c;
__turbopack_context__.k.register(_c, "SiteBottomNav");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/nav/SiteChrome.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SiteChrome",
    ()=>SiteChrome
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = /*#__PURE__*/ __turbopack_context__.i("[project]/node_modules/next/dist/build/polyfills/process.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Header$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/Header.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Footer$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/Footer.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$maroon$2f$MaroonHeader$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/maroon/MaroonHeader.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlatformHeader$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/platform/PlatformHeader.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$InstallPrompt$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/InstallPrompt.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$PortalHeader$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/nav/PortalHeader.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$PlayerAreaNav$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/nav/PlayerAreaNav.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$SiteBottomNav$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/nav/SiteBottomNav.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$navigation$2f$siteBottomNav$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/navigation/siteBottomNav.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$AreaNavigation$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/nav/AreaNavigation.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$RoundExit$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/nav/RoundExit.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$portal$2f$admin$2f$WebsiteFrameBridge$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/portal/admin/WebsiteFrameBridge.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorBridge$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/dev/SimulatorBridge.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$PageScrollBackground$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/nav/PageScrollBackground.tsx [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature(), _s1 = __turbopack_context__.k.signature(), _s2 = __turbopack_context__.k.signature();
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
;
;
;
function SiteChrome({ children, nextTournamentOverride }) {
    _s();
    const pathname = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"])();
    // Independent development canvases own their navigation and page surface.
    if (pathname === "/dev-website" || pathname === "/dev-v1" || pathname === "/dashboard") return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
        children: children
    }, void 0, false, {
        fileName: "[project]/components/nav/SiteChrome.tsx",
        lineNumber: 38,
        columnNumber: 98
    }, this);
    const content = /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "app-camera-buffer",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$AreaNavigation$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["AreaNavigation"], {
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$RoundExit$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["RoundExitProvider"], {
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$portal$2f$admin$2f$WebsiteFrameBridge$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["WebsiteFrameBridge"], {}, void 0, false, {
                        fileName: "[project]/components/nav/SiteChrome.tsx",
                        lineNumber: 42,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$PageScrollBackground$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PageScrollBackground"], {}, void 0, false, {
                        fileName: "[project]/components/nav/SiteChrome.tsx",
                        lineNumber: 43,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(SiteChromeBody, {
                        nextTournamentOverride: nextTournamentOverride,
                        children: children
                    }, void 0, false, {
                        fileName: "[project]/components/nav/SiteChrome.tsx",
                        lineNumber: 44,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/nav/SiteChrome.tsx",
                lineNumber: 41,
                columnNumber: 7
            }, this)
        }, void 0, false, {
            fileName: "[project]/components/nav/SiteChrome.tsx",
            lineNumber: 40,
            columnNumber: 40
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/nav/SiteChrome.tsx",
        lineNumber: 40,
        columnNumber: 5
    }, this);
    return ("TURBOPACK compile-time truthy", 1) ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorBridge$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SimulatorBridge"], {
        children: content
    }, void 0, false, {
        fileName: "[project]/components/nav/SiteChrome.tsx",
        lineNumber: 48,
        columnNumber: 51
    }, this) : "TURBOPACK unreachable";
}
_s(SiteChrome, "xbyQPtUVMO7MNj7WjJlpdWqRcTo=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"]
    ];
});
_c = SiteChrome;
function SiteChromeBody({ children, nextTournamentOverride }) {
    _s1();
    const pathname = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"])();
    // The /dev/gps prototype is a full-screen map, so no header or bottom menu over it.
    if (pathname === "/dev" || pathname === "/new-user" || pathname === "/signup" || pathname === "/login" || pathname === "/dev/gps" || pathname.startsWith("/dev/notifications/") || pathname === "/dev/brand" || pathname.startsWith("/dev/brand/")) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
        children: children
    }, void 0, false, {
        fileName: "[project]/components/nav/SiteChrome.tsx",
        lineNumber: 54,
        columnNumber: 256
    }, this);
    const hideBottomNav = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$navigation$2f$siteBottomNav$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isSiteBottomNavHidden"])(pathname);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: `app-camera-content ${hideBottomNav ? "" : __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$navigation$2f$siteBottomNav$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SITE_BOTTOM_NAV_CONTENT_CLASS"]}`,
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(AreaChrome, {
                    nextTournamentOverride: nextTournamentOverride,
                    children: children
                }, void 0, false, {
                    fileName: "[project]/components/nav/SiteChrome.tsx",
                    lineNumber: 59,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/components/nav/SiteChrome.tsx",
                lineNumber: 58,
                columnNumber: 7
            }, this),
            !hideBottomNav && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$SiteBottomNav$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SiteBottomNav"], {}, void 0, false, {
                fileName: "[project]/components/nav/SiteChrome.tsx",
                lineNumber: 61,
                columnNumber: 26
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/nav/SiteChrome.tsx",
        lineNumber: 57,
        columnNumber: 5
    }, this);
}
_s1(SiteChromeBody, "xbyQPtUVMO7MNj7WjJlpdWqRcTo=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"]
    ];
});
_c1 = SiteChromeBody;
function AreaChrome({ children, nextTournamentOverride }) {
    _s2();
    const pathname = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$navigation$2f$siteBottomNav$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["chromePathname"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"])());
    const inPortal = pathname.startsWith("/portal");
    const inBroadcast = pathname.startsWith("/broadcast");
    // Customer tournament sites (/t/...) bring their own header, nav and footer
    // from the public UI kit — never The Maroon's chrome, countdown or champions ribbon.
    // The organizer studio (/tournaments/..., including its preview) and platform
    // administration (/admin/...) bring their own neutral OrganizerStudioShell instead.
    // The logged-in Tournament Home (/play/...) and its local dev demo (/dev/play) bring their own app shell and bottom navigation.
    const inCustomerTournamentSite = pathname === "/t" || pathname.startsWith("/t/") || pathname === "/tournaments" || pathname.startsWith("/tournaments/") || pathname.startsWith("/admin/") || pathname.startsWith("/play/") || pathname === "/dev/play" || pathname.startsWith("/dev/play/");
    if (inBroadcast || inCustomerTournamentSite || pathname === "/portal/admin/scoring-preview/mobile") {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
            children: children
        }, void 0, false, {
            fileName: "[project]/components/nav/SiteChrome.tsx",
            lineNumber: 78,
            columnNumber: 12
        }, this);
    }
    if (pathname === "/login/email") {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "min-h-dvh",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlatformHeader$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PlatformHeader"], {}, void 0, false, {
                    fileName: "[project]/components/nav/SiteChrome.tsx",
                    lineNumber: 82,
                    columnNumber: 39
                }, this),
                children
            ]
        }, void 0, true, {
            fileName: "[project]/components/nav/SiteChrome.tsx",
            lineNumber: 82,
            columnNumber: 12
        }, this);
    }
    // Main platform pages share a compact title beside the menu icon.
    if (pathname === "/") return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlatformHeader$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PlatformHeader"], {
                home: true,
                title: "The Maroon"
            }, void 0, false, {
                fileName: "[project]/components/nav/SiteChrome.tsx",
                lineNumber: 85,
                columnNumber: 34
            }, this),
            children
        ]
    }, void 0, true, {
        fileName: "[project]/components/nav/SiteChrome.tsx",
        lineNumber: 85,
        columnNumber: 32
    }, this);
    if (pathname === "/pickems" || pathname === "/profile" || pathname === "/settings") return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlatformHeader$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PlatformHeader"], {
                title: pathname === "/pickems" ? "Pick'ems" : pathname === "/settings" ? "Settings" : "Profile"
            }, void 0, false, {
                fileName: "[project]/components/nav/SiteChrome.tsx",
                lineNumber: 86,
                columnNumber: 96
            }, this),
            children
        ]
    }, void 0, true, {
        fileName: "[project]/components/nav/SiteChrome.tsx",
        lineNumber: 86,
        columnNumber: 94
    }, this);
    // Golf Trips on phones has no top bar: its photo panel and title run to the top of the screen. Wide screens have no
    // bottom menu, so they keep the menu and account buttons, floating transparent over the photo (owner request 2026-10-02).
    if (pathname === "/golf-trips") return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "hidden lg:absolute lg:inset-x-0 lg:top-0 lg:z-10 lg:block",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlatformHeader$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PlatformHeader"], {
                    wordmark: false
                }, void 0, false, {
                    fileName: "[project]/components/nav/SiteChrome.tsx",
                    lineNumber: 90,
                    columnNumber: 80
                }, this)
            }, void 0, false, {
                fileName: "[project]/components/nav/SiteChrome.tsx",
                lineNumber: 90,
                columnNumber: 5
            }, this),
            children
        ]
    }, void 0, true, {
        fileName: "[project]/components/nav/SiteChrome.tsx",
        lineNumber: 89,
        columnNumber: 42
    }, this);
    // The Golf Trip questionnaire has no header, like Create Tournament.
    if (pathname === "/golf-trips/new" || pathname.startsWith("/golf-trips/new/")) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
        children: children
    }, void 0, false, {
        fileName: "[project]/components/nav/SiteChrome.tsx",
        lineNumber: 94,
        columnNumber: 89
    }, this);
    // Golf Trip Home (draft and saved trips), Trip Settings and their local dev preview have no top nav either.
    if (pathname.startsWith("/golf-trips/") || pathname === "/dev/tournament" || pathname.startsWith("/dev/tournament/")) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
        children: children
    }, void 0, false, {
        fileName: "[project]/components/nav/SiteChrome.tsx",
        lineNumber: 96,
        columnNumber: 128
    }, this);
    // Play a round is app-only too: no website top nav.
    if (pathname.startsWith("/rounds/")) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
        children: children
    }, void 0, false, {
        fileName: "[project]/components/nav/SiteChrome.tsx",
        lineNumber: 98,
        columnNumber: 47
    }, this);
    if (inPortal) {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$PortalHeader$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PortalHeader"], {}, void 0, false, {
                    fileName: "[project]/components/nav/SiteChrome.tsx",
                    lineNumber: 103,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$PlayerAreaNav$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PlayerAreaNav"], {}, void 0, false, {
                    fileName: "[project]/components/nav/SiteChrome.tsx",
                    lineNumber: 104,
                    columnNumber: 9
                }, this),
                children
            ]
        }, void 0, true, {
            fileName: "[project]/components/nav/SiteChrome.tsx",
            lineNumber: 102,
            columnNumber: 7
        }, this);
    }
    if (pathname === "/" || pathname === "/contact" || pathname === "/login" || pathname === "/signup" || pathname === "/the-maroon" || pathname.startsWith("/the-maroon/")) {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$maroon$2f$MaroonHeader$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["MaroonHeader"], {}, void 0, false, {
                    fileName: "[project]/components/nav/SiteChrome.tsx",
                    lineNumber: 111,
                    columnNumber: 14
                }, this),
                children,
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Footer$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Footer"], {
                    nextTournamentOverride: nextTournamentOverride
                }, void 0, false, {
                    fileName: "[project]/components/nav/SiteChrome.tsx",
                    lineNumber: 111,
                    columnNumber: 40
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/components/nav/SiteChrome.tsx",
            lineNumber: 111,
            columnNumber: 12
        }, this);
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Header$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Header"], {
                nextTournamentOverride: nextTournamentOverride
            }, void 0, false, {
                fileName: "[project]/components/nav/SiteChrome.tsx",
                lineNumber: 116,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$InstallPrompt$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["InstallPrompt"], {}, void 0, false, {
                fileName: "[project]/components/nav/SiteChrome.tsx",
                lineNumber: 117,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$PlayerAreaNav$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PlayerAreaNav"], {}, void 0, false, {
                fileName: "[project]/components/nav/SiteChrome.tsx",
                lineNumber: 118,
                columnNumber: 7
            }, this),
            children,
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Footer$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Footer"], {
                nextTournamentOverride: nextTournamentOverride,
                showSponsors: pathname === "/website"
            }, void 0, false, {
                fileName: "[project]/components/nav/SiteChrome.tsx",
                lineNumber: 120,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/nav/SiteChrome.tsx",
        lineNumber: 115,
        columnNumber: 5
    }, this);
}
_s2(AreaChrome, "wVXOWZKWdId76kQQO0KX6Oz3JDA=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"]
    ];
});
_c2 = AreaChrome;
var _c, _c1, _c2;
__turbopack_context__.k.register(_c, "SiteChrome");
__turbopack_context__.k.register(_c1, "SiteChromeBody");
__turbopack_context__.k.register(_c2, "AreaChrome");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/nav/SponsorRotator.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SponsorRotator",
    ()=>SponsorRotator
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/image.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$sponsors$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/sponsors.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
const SHOW_MS = 15_000;
const FADE_MS = 500;
function SponsorRotator({ variant }) {
    _s();
    const [index, setIndex] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(0);
    const [visible, setVisible] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(true);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "SponsorRotator.useEffect": ()=>{
            if (__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$sponsors$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SPONSORS"].length < 2) return;
            let fadeTimer;
            const timer = setInterval({
                "SponsorRotator.useEffect.timer": ()=>{
                    setVisible(false);
                    fadeTimer = setTimeout({
                        "SponsorRotator.useEffect.timer": ()=>{
                            setIndex({
                                "SponsorRotator.useEffect.timer": (i)=>(i + 1) % __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$sponsors$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SPONSORS"].length
                            }["SponsorRotator.useEffect.timer"]);
                            setVisible(true);
                        }
                    }["SponsorRotator.useEffect.timer"], FADE_MS);
                }
            }["SponsorRotator.useEffect.timer"], SHOW_MS);
            return ({
                "SponsorRotator.useEffect": ()=>{
                    clearInterval(timer);
                    clearTimeout(fadeTimer);
                }
            })["SponsorRotator.useEffect"];
        }
    }["SponsorRotator.useEffect"], []);
    const sponsor = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$sponsors$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SPONSORS"][index];
    if (!sponsor) return null;
    const logo = /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
        src: sponsor.logoSrc,
        alt: sponsor.name,
        width: sponsor.logoWidth,
        height: sponsor.logoHeight,
        className: [
            "w-auto transition-opacity ease-in-out",
            variant === "desktop" ? "h-7" : "h-6",
            visible ? "opacity-100" : "opacity-0"
        ].join(" "),
        style: {
            transitionDuration: `${FADE_MS}ms`
        }
    }, void 0, false, {
        fileName: "[project]/components/nav/SponsorRotator.tsx",
        lineNumber: 38,
        columnNumber: 5
    }, this);
    if (variant === "mobile") return logo;
    // White tile so the logo's white background reads as intentional on the maroon bar.
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "rounded-md bg-white px-2 py-1",
        children: logo
    }, void 0, false, {
        fileName: "[project]/components/nav/SponsorRotator.tsx",
        lineNumber: 55,
        columnNumber: 10
    }, this);
}
_s(SponsorRotator, "vmT8oEFNR/HPx0nQUu82NE5xu6U=");
_c = SponsorRotator;
var _c;
__turbopack_context__.k.register(_c, "SponsorRotator");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/platform/PlatformEntry.module.css [app-client] (css module)", ((__turbopack_context__) => {

__turbopack_context__.v({
  "account": "PlatformEntry-module__4iLGMa__account",
  "actions": "PlatformEntry-module__4iLGMa__actions",
  "eyebrow": "PlatformEntry-module__4iLGMa__eyebrow",
  "feedNote": "PlatformEntry-module__4iLGMa__feedNote",
  "footer": "PlatformEntry-module__4iLGMa__footer",
  "header": "PlatformEntry-module__4iLGMa__header",
  "headerInner": "PlatformEntry-module__4iLGMa__headerInner",
  "home": "PlatformEntry-module__4iLGMa__home",
  "homeHeader": "PlatformEntry-module__4iLGMa__homeHeader",
  "intro": "PlatformEntry-module__4iLGMa__intro",
  "join": "PlatformEntry-module__4iLGMa__join",
  "joinLink": "PlatformEntry-module__4iLGMa__joinLink",
  "login": "PlatformEntry-module__4iLGMa__login",
  "menu": "PlatformEntry-module__4iLGMa__menu",
  "pageTitle": "PlatformEntry-module__4iLGMa__pageTitle",
  "primary": "PlatformEntry-module__4iLGMa__primary",
  "sectionHeading": "PlatformEntry-module__4iLGMa__sectionHeading",
  "story": "PlatformEntry-module__4iLGMa__story",
  "storyCopy": "PlatformEntry-module__4iLGMa__storyCopy",
  "storyImage": "PlatformEntry-module__4iLGMa__storyImage",
  "wordmark": "PlatformEntry-module__4iLGMa__wordmark",
});
}),
"[project]/components/platform/PlatformHeader.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "PlatformHeader",
    ()=>PlatformHeader
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$menu$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Menu$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/menu.mjs [app-client] (ecmascript) <export default as Menu>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$user$2d$round$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__UserRound$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/user-round.mjs [app-client] (ecmascript) <export default as UserRound>");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$SignInRequiredLink$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/platform/SignInRequiredLink.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlatformEntry$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/components/platform/PlatformEntry.module.css [app-client] (css module)");
;
;
;
;
;
function PlatformHeader({ home = false, wordmark = true, title }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
        className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlatformEntry$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].header} ${home ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlatformEntry$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].homeHeader : ""}`,
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlatformEntry$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].headerInner,
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("details", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlatformEntry$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].menu,
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("summary", {
                            "aria-label": "Open navigation",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$menu$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Menu$3e$__["Menu"], {
                                size: 22,
                                "aria-hidden": "true"
                            }, void 0, false, {
                                fileName: "[project]/components/platform/PlatformHeader.tsx",
                                lineNumber: 11,
                                columnNumber: 47
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/components/platform/PlatformHeader.tsx",
                            lineNumber: 11,
                            columnNumber: 9
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
                            "aria-label": "Platform navigation",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                    href: "/",
                                    children: "Home"
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/PlatformHeader.tsx",
                                    lineNumber: 13,
                                    columnNumber: 11
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                    href: "/golf-trips",
                                    children: "Golf Trips"
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/PlatformHeader.tsx",
                                    lineNumber: 14,
                                    columnNumber: 11
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                    href: "/tournaments/mine",
                                    children: "My Tournaments"
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/PlatformHeader.tsx",
                                    lineNumber: 15,
                                    columnNumber: 11
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$SignInRequiredLink$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SignInRequiredLink"], {
                                    href: "/tournaments/create",
                                    message: "Sign in to create a tournament",
                                    children: "Create Tournament"
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/PlatformHeader.tsx",
                                    lineNumber: 16,
                                    columnNumber: 11
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                    href: "/",
                                    children: "Explore The Maroon"
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/PlatformHeader.tsx",
                                    lineNumber: 17,
                                    columnNumber: 11
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                    href: "/contact",
                                    children: "Contact Us"
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/PlatformHeader.tsx",
                                    lineNumber: 18,
                                    columnNumber: 11
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/platform/PlatformHeader.tsx",
                            lineNumber: 12,
                            columnNumber: 9
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/platform/PlatformHeader.tsx",
                    lineNumber: 10,
                    columnNumber: 7
                }, this),
                title ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlatformEntry$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].pageTitle,
                    children: title
                }, void 0, false, {
                    fileName: "[project]/components/platform/PlatformHeader.tsx",
                    lineNumber: 21,
                    columnNumber: 16
                }, this) : wordmark ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                    href: "/",
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlatformEntry$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].wordmark,
                    children: "The Maroon"
                }, void 0, false, {
                    fileName: "[project]/components/platform/PlatformHeader.tsx",
                    lineNumber: 21,
                    columnNumber: 75
                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                    "aria-hidden": "true"
                }, void 0, false, {
                    fileName: "[project]/components/platform/PlatformHeader.tsx",
                    lineNumber: 21,
                    columnNumber: 138
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                    href: "/profile",
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlatformEntry$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].account,
                    "aria-label": "Your account",
                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$user$2d$round$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__UserRound$3e$__["UserRound"], {
                        size: 22,
                        "aria-hidden": "true"
                    }, void 0, false, {
                        fileName: "[project]/components/platform/PlatformHeader.tsx",
                        lineNumber: 22,
                        columnNumber: 82
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/components/platform/PlatformHeader.tsx",
                    lineNumber: 22,
                    columnNumber: 7
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/components/platform/PlatformHeader.tsx",
            lineNumber: 9,
            columnNumber: 5
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/platform/PlatformHeader.tsx",
        lineNumber: 8,
        columnNumber: 10
    }, this);
}
_c = PlatformHeader;
var _c;
__turbopack_context__.k.register(_c, "PlatformHeader");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/platform/SignInRequiredLink.module.css [app-client] (css module)", ((__turbopack_context__) => {

__turbopack_context__.v({
  "close": "SignInRequiredLink-module__Va-K9a__close",
  "drop": "SignInRequiredLink-module__Va-K9a__drop",
  "message": "SignInRequiredLink-module__Va-K9a__message",
  "signIn": "SignInRequiredLink-module__Va-K9a__signIn",
  "toast": "SignInRequiredLink-module__Va-K9a__toast",
});
}),
"[project]/components/platform/SignInRequiredLink.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SignInRequiredLink",
    ()=>SignInRequiredLink
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2d$dom$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react-dom/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/x.mjs [app-client] (ecmascript) <export default as X>");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$SignInRequiredLink$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/components/platform/SignInRequiredLink.module.css [app-client] (css module)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
;
;
const TOAST_MS = 6000;
function SignInRequiredLink({ href, className, message, children }) {
    _s();
    const [signedIn, setSignedIn] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const [toastKey, setToastKey] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(0);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "SignInRequiredLink.useEffect": ()=>{
            let cancelled = false;
            fetch("/api/account/me", {
                cache: "no-store"
            }).then({
                "SignInRequiredLink.useEffect": (res)=>res.ok ? res.json() : null
            }["SignInRequiredLink.useEffect"]).then({
                "SignInRequiredLink.useEffect": (data)=>{
                    if (!cancelled && data) setSignedIn(data.session !== null);
                }
            }["SignInRequiredLink.useEffect"]).catch({
                "SignInRequiredLink.useEffect": ()=>{}
            }["SignInRequiredLink.useEffect"]); // Unknown stays unknown: the link just works and the server still checks on save.
            return ({
                "SignInRequiredLink.useEffect": ()=>{
                    cancelled = true;
                }
            })["SignInRequiredLink.useEffect"];
        }
    }["SignInRequiredLink.useEffect"], []);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "SignInRequiredLink.useEffect": ()=>{
            if (toastKey === 0) return;
            const timer = setTimeout({
                "SignInRequiredLink.useEffect.timer": ()=>setToastKey(0)
            }["SignInRequiredLink.useEffect.timer"], TOAST_MS);
            return ({
                "SignInRequiredLink.useEffect": ()=>clearTimeout(timer)
            })["SignInRequiredLink.useEffect"];
        }
    }["SignInRequiredLink.useEffect"], [
        toastKey
    ]);
    const onClick = (event)=>{
        if (signedIn !== false) return;
        event.preventDefault();
        setToastKey((key)=>key + 1); // A new key restarts the timer (and the drop-down) on each tap.
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                href: href,
                className: className,
                onClick: onClick,
                children: children
            }, void 0, false, {
                fileName: "[project]/components/platform/SignInRequiredLink.tsx",
                lineNumber: 42,
                columnNumber: 5
            }, this),
            toastKey > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2d$dom$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["createPortal"])(/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$SignInRequiredLink$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].toast,
                role: "status",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$SignInRequiredLink$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].message,
                        children: message
                    }, void 0, false, {
                        fileName: "[project]/components/platform/SignInRequiredLink.tsx",
                        lineNumber: 45,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                        href: "/login",
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$SignInRequiredLink$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].signIn,
                        children: "Sign in"
                    }, void 0, false, {
                        fileName: "[project]/components/platform/SignInRequiredLink.tsx",
                        lineNumber: 46,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$SignInRequiredLink$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].close,
                        "aria-label": "Dismiss",
                        onClick: ()=>setToastKey(0),
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__["X"], {
                            size: 16,
                            strokeWidth: 2.25,
                            "aria-hidden": true
                        }, void 0, false, {
                            fileName: "[project]/components/platform/SignInRequiredLink.tsx",
                            lineNumber: 47,
                            columnNumber: 108
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/platform/SignInRequiredLink.tsx",
                        lineNumber: 47,
                        columnNumber: 9
                    }, this)
                ]
            }, toastKey, true, {
                fileName: "[project]/components/platform/SignInRequiredLink.tsx",
                lineNumber: 44,
                columnNumber: 7
            }, this), document.body)
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/SignInRequiredLink.tsx",
        lineNumber: 41,
        columnNumber: 10
    }, this);
}
_s(SignInRequiredLink, "DkkMpIqoJzUTvghcYW7tYH3d3Tc=");
_c = SignInRequiredLink;
var _c;
__turbopack_context__.k.register(_c, "SignInRequiredLink");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/portal/admin/WebsiteFrameBridge.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "WebsiteFrameBridge",
    ()=>WebsiteFrameBridge
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
"use client";
;
;
function WebsiteFrameBridge() {
    _s();
    const pathname = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"])();
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "WebsiteFrameBridge.useEffect": ()=>{
            if (window.parent !== window) window.parent.postMessage({
                type: "mm-website-location",
                path: pathname
            }, window.location.origin);
        }
    }["WebsiteFrameBridge.useEffect"], [
        pathname
    ]);
    return null;
}
_s(WebsiteFrameBridge, "V/ldUoOTYUs0Cb2F6bbxKSn7KxI=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"]
    ];
});
_c = WebsiteFrameBridge;
var _c;
__turbopack_context__.k.register(_c, "WebsiteFrameBridge");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/ui/AdminAvatar.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "AdminAvatar",
    ()=>AdminAvatar
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$ui$2f$Avatar$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/ui/Avatar.tsx [app-client] (ecmascript)");
;
;
function AdminAvatar({ size = "md", className = "", ...rest }) {
    const px = __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$ui$2f$Avatar$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["AVATAR_SIZES"][size];
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
        title: "Admin",
        className: [
            "inline-flex items-center justify-center rounded-full shrink-0 border border-gold-400 text-gold-400 font-condensed font-bold",
            className
        ].join(" "),
        style: {
            width: px,
            height: px,
            fontSize: px * 0.5
        },
        ...rest,
        children: "T"
    }, void 0, false, {
        fileName: "[project]/components/ui/AdminAvatar.tsx",
        lineNumber: 13,
        columnNumber: 5
    }, this);
}
_c = AdminAvatar;
var _c;
__turbopack_context__.k.register(_c, "AdminAvatar");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/ui/Avatar.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "AVATAR_SIZES",
    ()=>AVATAR_SIZES,
    "Avatar",
    ()=>Avatar
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/image.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$user$2d$round$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__UserRound$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/user-round.mjs [app-client] (ecmascript) <export default as UserRound>");
;
;
;
const AVATAR_SIZES = {
    xs: 24,
    sm: 32,
    md: 44,
    lg: 60,
    xl: 88
};
function Avatar({ src = null, name = "", size = "md", team = null, className = "", ...rest }) {
    const px = AVATAR_SIZES[size];
    const ring = team === "maroon" ? "shadow-[0_0_0_4px_#500001,0_0_0_6px_#b8945a]" : team === "white" ? "shadow-[0_0_0_4px_#ffffff,0_0_0_6px_#b8945a]" : "";
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
        title: name || undefined,
        className: [
            "inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 bg-maroon-50 text-maroon-700 font-condensed font-bold tracking-[0.02em]",
            ring,
            className
        ].join(" "),
        style: {
            width: px,
            height: px,
            fontSize: px * 0.4
        },
        ...rest,
        children: src ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
            src: src,
            alt: name,
            width: px,
            height: px,
            className: "w-full h-full object-cover block"
        }, void 0, false, {
            fileName: "[project]/components/ui/Avatar.tsx",
            lineNumber: 40,
            columnNumber: 9
        }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$user$2d$round$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__UserRound$3e$__["UserRound"], {
            size: px * 0.48,
            strokeWidth: 1.7,
            "aria-hidden": "true"
        }, void 0, false, {
            fileName: "[project]/components/ui/Avatar.tsx",
            lineNumber: 42,
            columnNumber: 9
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/ui/Avatar.tsx",
        lineNumber: 29,
        columnNumber: 5
    }, this);
}
_c = Avatar;
var _c;
__turbopack_context__.k.register(_c, "Avatar");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/ui/RoundCountdown.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "RoundCountdown",
    ()=>RoundCountdown
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$countdown$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/countdown.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$hooks$2f$useCountdownTarget$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/hooks/useCountdownTarget.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
function RoundCountdown({ className = "", compact = false, target: providedTarget }) {
    _s();
    const tournamentTarget = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$hooks$2f$useCountdownTarget$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useCountdownTarget"])("tournament", providedTarget === undefined);
    const target = providedTarget === undefined ? tournamentTarget : providedTarget;
    const [now, setNow] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "RoundCountdown.useEffect": ()=>{
            const tick = {
                "RoundCountdown.useEffect.tick": ()=>setNow(Date.now())
            }["RoundCountdown.useEffect.tick"];
            tick();
            const timer = setInterval(tick, 1000);
            return ({
                "RoundCountdown.useEffect": ()=>clearInterval(timer)
            })["RoundCountdown.useEffect"];
        }
    }["RoundCountdown.useEffect"], []);
    const parts = now === null ? null : (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$countdown$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["countdownParts"])(target?.targetAt ?? null, now);
    const pad = (value)=>String(value).padStart(2, "0");
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        "aria-label": target?.targetAt ? `Countdown to ${target.title}: ${target.targetAt}` : "Countdown time to be announced",
        className: [
            "shrink-0 font-condensed font-bold tabular-nums",
            compact ? "text-right text-3xs" : "text-xs sm:text-base",
            className
        ].join(" "),
        children: parts ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
            children: [
                parts.days,
                compact ? "d" : " Days",
                " ",
                pad(parts.hours),
                ":",
                pad(parts.minutes),
                ":",
                pad(parts.seconds)
            ]
        }, void 0, true, {
            fileName: "[project]/components/ui/RoundCountdown.tsx",
            lineNumber: 29,
            columnNumber: 9
        }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
            children: target?.targetAt ? "Loading..." : "Time TBD"
        }, void 0, false, {
            fileName: "[project]/components/ui/RoundCountdown.tsx",
            lineNumber: 30,
            columnNumber: 11
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/ui/RoundCountdown.tsx",
        lineNumber: 24,
        columnNumber: 5
    }, this);
}
_s(RoundCountdown, "qyA1+KMnEqUHyr71k56cSzaEpKM=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$hooks$2f$useCountdownTarget$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useCountdownTarget"]
    ];
});
_c = RoundCountdown;
var _c;
__turbopack_context__.k.register(_c, "RoundCountdown");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/countdown.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "countdownParts",
    ()=>countdownParts,
    "parseWatchCountdown",
    ()=>parseWatchCountdown
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$sessionTeeTimes$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/live/sessionTeeTimes.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$timezones$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/timezones.ts [app-client] (ecmascript)");
;
;
function countdownParts(targetAt, now) {
    const target = targetAt ? Date.parse(targetAt) : NaN;
    if (!Number.isFinite(target)) return null;
    const total = Math.max(0, Math.ceil((target - now) / 1000));
    return {
        days: Math.floor(total / 86400),
        hours: Math.floor(total % 86400 / 3600),
        minutes: Math.floor(total % 3600 / 60),
        seconds: total % 60
    };
}
function parseWatchCountdown(value) {
    if (!value || typeof value !== "object") return null;
    const { title, date, time, timezone } = value;
    if (typeof title !== "string" || !title.trim() || title.trim().length > 120 || typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || typeof time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || typeof timezone !== "string" || !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$timezones$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["TIMEZONE_IDS"].has(timezone)) return null;
    const calendarDate = new Date(`${date}T00:00:00Z`);
    if (!Number.isFinite(calendarDate.getTime()) || calendarDate.toISOString().slice(0, 10) !== date) return null;
    const instant = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$live$2f$sessionTeeTimes$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["deriveMatchTeeTime"])(date, time, timezone);
    if (!instant || !Number.isFinite(instant.getTime())) return null;
    // Reject a clock time skipped by the spring daylight-saving transition.
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
        timeZone: timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
    }).formatToParts(instant).map((part)=>[
            part.type,
            part.value
        ]));
    if (`${parts.year}-${parts.month}-${parts.day}` !== date || `${parts.hour}:${parts.minute}` !== time) return null;
    return {
        title: title.trim(),
        date,
        time,
        timezone,
        targetAt: instant.toISOString()
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/2024-pinehurst.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/2024-venue.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/2025-danzante.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/2025-venue.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/2026-palm-springs.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/2026-venue.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/2027-upcoming.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/2027-venue.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/index.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/index.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2024$2d$pinehurst$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/2024-pinehurst.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2025$2d$danzante$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/2025-danzante.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2026$2d$palm$2d$springs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/2026-palm-springs.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2027$2d$upcoming$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/2027-upcoming.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2024$2d$venue$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/2024-venue.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2025$2d$venue$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/2025-venue.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2026$2d$venue$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/2026-venue.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2027$2d$venue$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/2027-venue.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$golf$2f$holeResult$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/golf/holeResult.ts [app-client] (ecmascript)");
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
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2024$2d$pinehurst$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["pinehurst2024"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2025$2d$danzante$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["danzante2025"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2026$2d$palm$2d$springs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["palmSprings2026"]
];
const nextTournament = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2027$2d$upcoming$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["upcoming2027"];
const nextVenue = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2027$2d$venue$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["venue2027"];
const pastVenues = {
    "2024-pinehurst": __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2024$2d$venue$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["venue2024"],
    "2025-danzante": __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2025$2d$venue$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["venue2025"],
    "2026-palm-springs": __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$2026$2d$venue$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["venue2026"]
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
    return pastTournaments.filter((t)=>t.individualChampion === (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getPlayerSlug"])(playerId)).length;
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
    return t.scorecards?.find((s)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getPlayerSlug"])(s.player) === (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getPlayerSlug"])(player));
}
function getRoundScorecard(t, player, round) {
    return getPlayerScorecard(t, player)?.rounds.find((r)=>r.round === round);
}
function getHoleStat(t, player, round, hole) {
    return getRoundScorecard(t, player, round)?.holes.find((h)=>h.hole === hole);
}
function holeMarker(diff) {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$golf$2f$holeResult$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["markerForToPar"])(diff);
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/players/cade-barone.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/players/cam-latto.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/players/collin-ross.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/players/dalton-spriggs.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/players/drew-weisser.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/players/hugo-moebel.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/players/index.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$resolvePlayer$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/resolvePlayer.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$cade$2d$barone$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/cade-barone.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$cam$2d$latto$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/cam-latto.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$collin$2d$ross$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/collin-ross.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$dalton$2d$spriggs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/dalton-spriggs.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$drew$2d$weisser$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/drew-weisser.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$hugo$2d$moebel$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/hugo-moebel.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$jackson$2d$collins$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/jackson-collins.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$kyle$2d$schnabel$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/kyle-schnabel.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$luke$2d$sherrell$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/luke-sherrell.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$nate$2d$wojciechowski$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/nate-wojciechowski.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$pete$2d$peabody$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/pete-peabody.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$peyton$2d$vos$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/peyton-vos.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$quez$2d$currier$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/quez-currier.ts [app-client] (ecmascript)");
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
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$cade$2d$barone$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cadeBarone"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$cam$2d$latto$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["camLatto"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$collin$2d$ross$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["collinRoss"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$dalton$2d$spriggs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["daltonSpriggs"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$drew$2d$weisser$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["drewWeisser"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$hugo$2d$moebel$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["hugoMoebel"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$jackson$2d$collins$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jacksonCollins"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$kyle$2d$schnabel$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["kyleSchnabel"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$luke$2d$sherrell$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["lukeSherrell"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$nate$2d$wojciechowski$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["nateWojciechowski"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$pete$2d$peabody$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["petePeabody"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$peyton$2d$vos$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["peytonVos"],
    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$quez$2d$currier$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["quezCurrier"]
];
const resolvePlayer = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$resolvePlayer$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["createPlayerResolver"])(playerProfiles);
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/players/jackson-collins.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/players/kyle-schnabel.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/players/luke-sherrell.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/players/nate-wojciechowski.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/players/pete-peabody.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/players/peyton-vos.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/players/quez-currier.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/players/resolvePlayer.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/sponsors.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

// Sponsors shown in the header's "Presented By:" slot. The header rotates
// through them in this order, one at a time. To add a sponsor, drop its
// logo in public/sponsors/ and add a line here.
__turbopack_context__.s([
    "SPONSORS",
    ()=>SPONSORS
]);
const SPONSORS = [
    {
        name: "DCS Logo",
        logoSrc: "/sponsors/dcs-logo.png",
        logoWidth: 380,
        logoHeight: 105
    },
    {
        name: "Crown Homes Logo",
        logoSrc: "/sponsors/crown-homes-logo.png",
        logoWidth: 453,
        logoHeight: 140
    }
];
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/stats/careerColumns.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/theMaroon.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "maroonCategories",
    ()=>maroonCategories
]);
const maroonCategories = [
    {
        slug: "courses",
        label: "Courses",
        headline: "The places we play.",
        description: "Course stories, destination guides, and a closer look at the places behind the tournament.",
        image: "/schedule/mission-hills.webp"
    },
    {
        slug: "equipment",
        label: "Equipment",
        headline: "Inside the bag.",
        description: "Clubs, golf balls, and the details that make a bag your own.",
        image: "/teams/maroon/collage/07-medallion.jpg"
    },
    {
        slug: "teaching",
        label: "Teaching",
        headline: "Keep getting better.",
        description: "Practice ideas, on-course decisions, and lessons for the next round.",
        image: "/teams/maroon/collage/04-swing-cloudy.jpg"
    },
    {
        slug: "news",
        label: "News",
        headline: "Around the Maroon Tournament.",
        description: "Tournament stories, familiar faces, and moments from our golf community.",
        image: "/teams/maroon/collage/01-hero-team.jpg"
    }
];
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/data/timezones.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/** Curated venue-timezone choices for a tournament year, same pattern as US_STATES (lib/data/usStates.ts) — a full IANA zone picker (400+ entries) is bad UX for a trip that only ever lands in a handful of real places. Add more the same way as the list grows. */ __turbopack_context__.s([
    "TIMEZONES",
    ()=>TIMEZONES,
    "TIMEZONE_IDS",
    ()=>TIMEZONE_IDS
]);
const TIMEZONES = [
    {
        id: "America/Los_Angeles",
        label: "Pacific Time"
    },
    {
        id: "America/Denver",
        label: "Mountain Time"
    },
    {
        id: "America/Mazatlan",
        label: "Mexican Pacific Time (e.g. Danzante Bay)"
    },
    {
        id: "America/Chicago",
        label: "Central Time"
    },
    {
        id: "America/New_York",
        label: "Eastern Time"
    }
];
const TIMEZONE_IDS = new Set(TIMEZONES.map((zone)=>zone.id));
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/dev/devAccounts.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/dev/highlightScenarios.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$highlightsSnapshot$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/highlightsSnapshot.json.[json].cjs [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$metadata$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/metadata.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$competition$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/engine/competition.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$preferences$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/engine/preferences.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$evaluate$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/engine/evaluate.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$values$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/engine/values.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$delivery$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/engine/delivery.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$selection$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/engine/selection.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$audience$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/engine/audience.ts [app-client] (ecmascript)");
;
;
;
;
;
;
;
;
;
const SNAPSHOT = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$highlightsSnapshot$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"];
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
const MEMBER_IDS = SIM_MEMBERS.map(_c = (m)=>m.id);
_c1 = MEMBER_IDS;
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
    intensity: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$preferences$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["DEFAULT_PREFERENCES"].golf,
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
    ]) && typeof v.scenario === "string" && SCENARIOS.some((s)=>s.id === v.scenario) && oneOf(v.tripType, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$metadata$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["TRIP_TYPES"]) && typeof v.teamCompetition === "boolean" && oneOf(v.matchFormat, [
        "singles",
        "fourball"
    ]) && typeof v.swapSides === "boolean" && oneOf(v.subject, MEMBER_IDS) && oneOf(v.recipient, MEMBER_IDS) && oneOf(v.intensity, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$preferences$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GOLF_INTENSITIES"]) && oneOf(v.tripIntensity, [
        "inherit",
        ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$preferences$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GOLF_INTENSITIES"]
    ]) && Array.isArray(v.categoriesOff) && v.categoriesOff.every((c)=>oneOf(c, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$metadata$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PREFERENCE_CATEGORIES"])) && oneOf(v.variation, VARIATION_CHOICES) && Number.isSafeInteger(v.seed) && v.seed >= 0 && typeof v.previewDrafts === "boolean" && oneOf(v.round, [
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
            ...(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$values$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["matchValues"])(a, b),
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
            values: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$values$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["teamValues"])(`Team ${team}`, `Team ${rival}`)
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
                ...(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$values$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["groupValues"])(players),
                Hole: String(s.hole)
            }
        };
    }),
    golf("hl053", "Shared birdies · different groups (HL-053)", "HL-053", (s)=>{
        const other = SIM_MEMBERS.filter((m)=>m.group !== member(s.subject).group).slice(0, 2).map((m)=>m.id);
        return {
            values: {
                ...(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$values$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["groupValues"])([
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
/** Round 2's first tee group (fixture): Cade, Cam, Collin, Mike. */ const TEE_GROUP_1 = SIM_MEMBERS.filter((m)=>m.group === 1).map(_c2 = (m)=>m.id);
_c3 = TEE_GROUP_1;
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
            ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$preferences$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["DEFAULT_PREFERENCES"].categories,
            ...Object.fromEntries(sim.categoriesOff.map((c)=>[
                    c,
                    false
                ]))
        }
    };
    const rule0 = SNAPSHOT.config.rules.find((r)=>r.id === scenario.ruleId);
    const conditionalId = rule0 ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$evaluate$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["findConditional"])(rule0, {
        tier: built.tier ?? null,
        format: built.format ?? null
    })?.id ?? rule0.conditionals[0]?.id : undefined;
    const evaluation = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$evaluate$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["evaluateAlert"])(event, {
        config: SNAPSHOT.config,
        configVersion: null,
        competition: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$competition$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["competitionProfile"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$competition$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["setupFor"])(sim.tripType, sim.teamCompetition)),
        audience,
        recipientId: sim.recipient,
        preferences: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$preferences$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["effectivePreferences"])(account, sim.tripIntensity === "inherit" ? null : {
            golf: sim.tripIntensity
        }),
        previewDrafts: sim.previewDrafts,
        forcedVariation: sim.variation === "random" || !conditionalId ? null : `${conditionalId}-${sim.variation}`,
        random: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$selection$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["seededRandom"])(sim.seed + hash(scenario.id))
    });
    const rule = SNAPSHOT.config.rules.find((r)=>r.id === scenario.ruleId);
    const profile = rule ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$metadata$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ruleProfile"])(rule) : null;
    const sendAt = profile?.trigger && item ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$delivery$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["reminderSendAt"])(profile.trigger, item.startsAt, SIM_TRIP.timeZone) : null;
    const trigger = profile?.family === "travel" ? `${rule.meta.reminderTrigger}${sendAt ? ` → sends ${fmtTripTime(sendAt)}` : " → sends when it happens"}` : "Detected from scores (live scoring, H5B)";
    const scope = profile?.family === "travel" ? profile.audience : "trip-members";
    return {
        scenario,
        event,
        evaluation,
        sendAt,
        trigger,
        audienceNames: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$audience$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["recipients"])(scope, audience).map((id)=>member(id).name)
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
var _c, _c1, _c2, _c3;
__turbopack_context__.k.register(_c, "MEMBER_IDS$SIM_MEMBERS.map");
__turbopack_context__.k.register(_c1, "MEMBER_IDS");
__turbopack_context__.k.register(_c2, "TEE_GROUP_1$SIM_MEMBERS.filter((m) => m.group === 1).map");
__turbopack_context__.k.register(_c3, "TEE_GROUP_1");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/dev/highlightsSnapshot.json.[json].cjs [app-client] (ecmascript)", ((__turbopack_context__, module, exports) => {

module.exports = JSON.parse("{\"note\":\"DEV FIXTURE — a snapshot of the Highlights Google Sheet for the /dev simulator. Not published, not read by production.\",\"label\":\"Google Sheet export, 2026-10-20 9:21 AM (Drive modified time) — fourball triggers added\",\"fileFingerprint\":\"sha256:5b431d14f83696196b7c0f325bdcdc5ab3d15ea345b20cd609c1da78b23fafb2\",\"configFingerprint\":\"sha256:364ed812aef6dbdf5a5cab5176f228b32bf8d8297cbd7f770702f707852624bc\",\"report\":{\"errors\":[],\"warnings\":0},\"counts\":{\"rules\":75,\"conditionals\":88,\"variations\":264,\"liveRules\":0,\"liveConditionals\":0,\"liveVariations\":0},\"config\":{\"schemaVersion\":3,\"rules\":[{\"id\":\"HL-001\",\"category\":\"Individual performance\",\"name\":\"Birdie streak\",\"status\":\"Draft\",\"notes\":\"Birdie tier; extend through 10.\",\"meta\":{\"notificationCategory\":\"Individual performance\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-001-C01\",\"condition\":\"3 consecutive birdies\",\"tier\":3,\"status\":\"Draft\",\"notes\":\"Birdie tier; extend through 10.\",\"variations\":[{\"id\":\"HL-001-C01-V01\",\"label\":\"\",\"headline\":\"{Player}’s heating up! 🔥\",\"body\":\"3 birdies in a row.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-001-C01-V02\",\"label\":\"\",\"headline\":\"Is that three?! 🐦\",\"body\":\"{Player} has stacked 3 birdies. The flagsticks are nervous.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-001-C01-V03\",\"label\":\"\",\"headline\":\"Birdie, birdie, BIRDIE! 🔥\",\"body\":\"Three straight red numbers for {Player}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-001-C02\",\"condition\":\"4 consecutive birdies\",\"tier\":4,\"status\":\"Draft\",\"notes\":\"Birdie tier.\",\"variations\":[{\"id\":\"HL-001-C02-V01\",\"label\":\"\",\"headline\":\"Somebody stop {Player}! 🔥\",\"body\":\"4 straight birdies.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-001-C02-V02\",\"label\":\"\",\"headline\":\"Four the record! 🔥\",\"body\":\"{Player} makes it 4 birdies in a row. This is getting silly.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-001-C02-V03\",\"label\":\"\",\"headline\":\"Is anyone keeping up? 👀\",\"body\":\"Four straight birdies. {Player} forgot how to make par.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-001-C03\",\"condition\":\"5 consecutive birdies\",\"tier\":5,\"status\":\"Draft\",\"notes\":\"Birdie tier.\",\"variations\":[{\"id\":\"HL-001-C03-V01\",\"label\":\"\",\"headline\":\"{Player} is actually on fire! 🔥\",\"body\":\"5 birdies in a row\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-001-C03-V02\",\"label\":\"\",\"headline\":\"Five-alarm fire! 🚒\",\"body\":\"Five straight birdies for {Player}. Somebody check the scorecard!\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-001-C03-V03\",\"label\":\"\",\"headline\":\"Par? Never heard of it. 🐦\",\"body\":\"{Player} has 5 consecutive birdies. Unbelievable stuff.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-001-C04\",\"condition\":\"6 consecutive birdies\",\"tier\":6,\"status\":\"Draft\",\"notes\":\"Birdie tier.\",\"variations\":[{\"id\":\"HL-001-C04-V01\",\"label\":\"\",\"headline\":\"{Player}, give everyone else a chance! 🔥\",\"body\":\"6 birdies in a row\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-001-C04-V02\",\"label\":\"\",\"headline\":\"Six straight?! 🤯\",\"body\":\"{Player} has birdied six holes in a row. That's outrageous.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-001-C04-V03\",\"label\":\"\",\"headline\":\"The course needs a timeout! 🚨\",\"body\":\"Six consecutive birdies for {Player}. Somebody defend these flags.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-001-C05\",\"condition\":\"7 consecutive birdies\",\"tier\":7,\"status\":\"Draft\",\"notes\":\"Same detector; tier-specific headline and body\",\"variations\":[{\"id\":\"HL-001-C05-V01\",\"label\":\"\",\"headline\":\"{Player} is ACTUALLY COOKING! 👨‍🍳\",\"body\":\"7 birdies in a row\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-001-C05-V02\",\"label\":\"\",\"headline\":\"Seven from heaven! 🐦\",\"body\":\"{Player} is on SEVEN straight birdies. Yes, seven.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-001-C05-V03\",\"label\":\"\",\"headline\":\"This is not a drill! 🚨\",\"body\":\"Seven birdies in a row for {Player}. What are we watching?!\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-001-C06\",\"condition\":\"8 consecutive birdies\",\"tier\":8,\"status\":\"Draft\",\"notes\":\"Same detector; tier-specific headline and body\",\"variations\":[{\"id\":\"HL-001-C06-V01\",\"label\":\"\",\"headline\":\"{Player}, this is getting RIDICULOUS! 🔥\",\"body\":\"8 birdies in a row\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-001-C06-V02\",\"label\":\"\",\"headline\":\"Eight is absurd! 🤯\",\"body\":\"{Player} makes it 8 birdies in a row. Somebody save the course.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-001-C06-V03\",\"label\":\"\",\"headline\":\"Breaking birdie news! 📣\",\"body\":\"Eight straight red numbers. {Player} is rewriting the script.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-001-C07\",\"condition\":\"9 consecutive birdies\",\"tier\":9,\"status\":\"Draft\",\"notes\":\"Same detector; tier-specific headline and body\",\"variations\":[{\"id\":\"HL-001-C07-V01\",\"label\":\"\",\"headline\":\"You CANNOT Make This Up! 🔥\",\"body\":\"{Player} has made 9 birdies in a row. That's one serious heater!\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-001-C07-V02\",\"label\":\"\",\"headline\":\"Nine lives, nine birdies! 🔥\",\"body\":\"{Player} has made 9 consecutive birdies. The golf gods are watching.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-001-C07-V03\",\"label\":\"\",\"headline\":\"This can't be legal! 👀\",\"body\":\"Nine straight birdies for {Player}. We're running out of superlatives.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-001-C08\",\"condition\":\"10 consecutive birdies\",\"tier\":10,\"status\":\"Draft\",\"notes\":\"Same detector; tier-specific headline and body\",\"variations\":[{\"id\":\"HL-001-C08-V01\",\"label\":\"\",\"headline\":\"SOMEONE CALL THE BIG TOUR! 🔥\",\"body\":\"That's 10! {Player} has made double-digit birdies in a row!\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-001-C08-V02\",\"label\":\"\",\"headline\":\"DOUBLE DIGITS?! 🚨\",\"body\":\"{Player} has made TEN birdies in a row. Somebody call the tour!\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-001-C08-V03\",\"label\":\"\",\"headline\":\"Ten out of ten! 🏆\",\"body\":\"A 10-hole birdie streak for {Player}. That's video-game golf.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-002\",\"category\":\"Individual performance\",\"name\":\"Eagle\",\"status\":\"Draft\",\"notes\":\"Use player and hole variables.\",\"meta\":{\"notificationCategory\":\"Individual performance\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-002-C01\",\"condition\":\"Eagle\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Use player and hole variables.\",\"variations\":[{\"id\":\"HL-002-C01-V01\",\"label\":\"\",\"headline\":\"An eagle has landed! 🦅\",\"body\":\"{Player} makes eagle on No. 8.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-002-C01-V02\",\"label\":\"\",\"headline\":\"The big bird has landed! 🦅\",\"body\":\"{Player} cards an eagle on hole {Hole}. Two under on one hole!\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-002-C01-V03\",\"label\":\"\",\"headline\":\"Eagle-eyed! 🎯\",\"body\":\"{Player} just took two shots off par on No. {Hole}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-003\",\"category\":\"Individual performance\",\"name\":\"Albatross\",\"status\":\"Draft\",\"notes\":\"Use player and hole variables.\",\"meta\":{\"notificationCategory\":\"Individual performance\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-003-C01\",\"condition\":\"Albatross\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Use player and hole variables.\",\"variations\":[{\"id\":\"HL-003-C01-V01\",\"label\":\"\",\"headline\":\"That’s one BIG Bird! 🦅\",\"body\":\"{Player} makes albatross on No. {Hole}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-003-C01-V02\",\"label\":\"\",\"headline\":\"That's a rare bird! 🦅\",\"body\":\"An albatross for {Player} on {Hole}. Are you KIDDING?!\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-003-C01-V03\",\"label\":\"\",\"headline\":\"THREE UNDER?! 🤯\",\"body\":\"{Player} makes an albatross on hole {Hole}. Legendary stuff.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-004\",\"category\":\"Individual performance\",\"name\":\"Hole-in-one\",\"status\":\"Draft\",\"notes\":\"Use player and hole variables.\",\"meta\":{\"notificationCategory\":\"Individual performance\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-004-C01\",\"condition\":\"Hole-in-one\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Use player and hole variables.\",\"variations\":[{\"id\":\"HL-004-C01-V01\",\"label\":\"\",\"headline\":\"ACE ALERT! 🚨\",\"body\":\"{Player} just made a hole-in-one on No. {Hole}!\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-004-C01-V02\",\"label\":\"\",\"headline\":\"ONE SHOT. ONE HOLE. 🚨\",\"body\":\"{Player} just aced No. {Hole}. Drinks might be on somebody!\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-004-C01-V03\",\"label\":\"\",\"headline\":\"Somebody frame that ball! 🏌️\",\"body\":\"Hole-in-one for {Player} on {Hole}. Absolute scenes.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-005\",\"category\":\"Individual performance\",\"name\":\"4 consecutive bogeys or worse\",\"status\":\"Draft\",\"notes\":\"Every hole bogey or worse; confirm tone and push preference later.\",\"meta\":{\"notificationCategory\":\"Individual performance\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-005-C01\",\"condition\":\"4 consecutive bogeys or worse\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Every hole bogey or worse; confirm tone and push preference later.\",\"variations\":[{\"id\":\"HL-005-C01-V01\",\"label\":\"\",\"headline\":\"A rough stretch 😬\",\"body\":\"{Player} has made 4 bogeys+ in a row.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-005-C01-V02\",\"label\":\"\",\"headline\":\"Golf is humbling 😬\",\"body\":\"Four straight bogeys or worse for {Player}. Time for a reset.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-005-C01-V03\",\"label\":\"\",\"headline\":\"The bounce-back is loading… ⏳\",\"body\":\"{Player} has had a tough 4-hole stretch. The next one's a fresh start.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-006\",\"category\":\"Individual performance\",\"name\":\"9 consecutive pars\",\"status\":\"Draft\",\"notes\":\"Distinct from all-par round.\",\"meta\":{\"notificationCategory\":\"Individual performance\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-006-C01\",\"condition\":\"9 consecutive pars\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Distinct from all-par round.\",\"variations\":[{\"id\":\"HL-006-C01-V01\",\"label\":\"\",\"headline\":\"Steady as they come 🚂\",\"body\":\"{Player} has made 9 straight pars.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-006-C01-V02\",\"label\":\"\",\"headline\":\"All aboard the par train! 🚂\",\"body\":\"Nine straight pars for {Player}. Consistency is a superpower.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-006-C01-V03\",\"label\":\"\",\"headline\":\"Cruise control activated 🛤️\",\"body\":\"{Player} has parred 9 holes running. No drama, just golf.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-007\",\"category\":\"Individual performance\",\"name\":\"Bogey-free front/back nine\",\"status\":\"Draft\",\"notes\":\"Wording preserved as supplied; consider typo later.\",\"meta\":{\"notificationCategory\":\"Individual performance\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-007-C01\",\"condition\":\"Bogey-free front/back nine\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Wording preserved as supplied; consider typo later.\",\"variations\":[{\"id\":\"HL-007-C01-V01\",\"label\":\"\",\"headline\":\"Who said golf was hard? ✨\",\"body\":\"{Player} cards a bogey-free front (or back) nine.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-007-C01-V02\",\"label\":\"\",\"headline\":\"Not a bogey in sight ✨\",\"body\":\"{Player} survives the nine without a single bogey.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-007-C01-V03\",\"label\":\"\",\"headline\":\"A squeaky-clean nine! 🧼\",\"body\":\"Bogey-free through this side for {Player}. That's tidy golf.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-008\",\"category\":\"Individual performance\",\"name\":\"Bogey-free round\",\"status\":\"Draft\",\"notes\":\"Not the same as 18 pars.\",\"meta\":{\"notificationCategory\":\"Individual performance\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-008-C01\",\"condition\":\"Bogey-free round\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Not the same as 18 pars.\",\"variations\":[{\"id\":\"HL-008-C01-V01\",\"label\":\"\",\"headline\":\"Squeaky clean ✨\",\"body\":\"{Player} finishes Round 2 without a bogey.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-008-C01-V02\",\"label\":\"\",\"headline\":\"No squares on this card! ✨\",\"body\":\"{Player} completes round {Round} without a bogey.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-008-C01-V03\",\"label\":\"\",\"headline\":\"Clean as a whistle 🧼\",\"body\":\"A bogey-free round for {Player}. Now THAT is golf.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-009\",\"category\":\"Individual performance\",\"name\":\"Personal best score\",\"status\":\"Draft\",\"notes\":\"Requires comparable historical rounds.\",\"meta\":{\"notificationCategory\":\"Individual performance\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-009-C01\",\"condition\":\"Personal best score\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Requires comparable historical rounds.\",\"variations\":[{\"id\":\"HL-009-C01-V01\",\"label\":\"\",\"headline\":\"NEW PR! 💪\",\"body\":\"{Player} just posted his lowest ever recorded round.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-009-C01-V02\",\"label\":\"\",\"headline\":\"New number to beat! 💪\",\"body\":\"{Player} just set a personal low. Put that score in the scrapbook.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-009-C01-V03\",\"label\":\"\",\"headline\":\"Career day! 🏆\",\"body\":\"Lowest recorded round yet for {Player}. This one deserves a picture.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-010\",\"category\":\"Individual performance\",\"name\":\"Bounce-back birdie after double bogey or worse\",\"status\":\"Draft\",\"notes\":\"Use prior-hole score category.\",\"meta\":{\"notificationCategory\":\"Individual performance\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-010-C01\",\"condition\":\"Bounce-back birdie after double bogey or worse\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Use prior-hole score category.\",\"variations\":[{\"id\":\"HL-010-C01-V01\",\"label\":\"\",\"headline\":\"That’s how you respond! 💪\",\"body\":\"{Player} gets one back after his {Score}\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-010-C01-V02\",\"label\":\"\",\"headline\":\"No dwelling on that one! 🔥\",\"body\":\"{Player} follows a tough hole with a birdie. That's a bounce-back.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-010-C01-V03\",\"label\":\"\",\"headline\":\"Mental game strong! 💪\",\"body\":\"{Player} shakes off the last hole and answers with a birdie.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-011\",\"category\":\"Match play drama\",\"name\":\"Returns all square after 5+ holes not square\",\"status\":\"Draft\",\"notes\":\"Define counting of 5+ holes away from all square.\",\"meta\":{\"notificationCategory\":\"Match play drama\",\"competitionEligibility\":\"Match + Individual; Match Only\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-011-C01\",\"condition\":\"Returns all square after 5+ holes not square\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Define counting of 5+ holes away from all square.\",\"variations\":[{\"id\":\"HL-011-C01-V01\",\"label\":\"\",\"headline\":\"We have a match! ⚖️\",\"body\":\"{Player 1, Team A} and {Player 1, Team B} are back to square.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-011-C01-V02\",\"label\":\"\",\"headline\":\"Back where we started! ⚖️\",\"body\":\"{Player 1, Team A} and {Player 1, Team B} are level again after a long battle.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-011-C01-V03\",\"label\":\"\",\"headline\":\"Nobody blink! 👀\",\"body\":\"After five-plus holes apart, this match is all square again.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-012\",\"category\":\"Match play drama\",\"name\":\"3 consecutive holes won\",\"status\":\"Draft\",\"notes\":\"Match hole streak.\",\"meta\":{\"notificationCategory\":\"Match play drama\",\"competitionEligibility\":\"Match + Individual; Match Only\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-012-C01\",\"condition\":\"3 consecutive holes won\",\"tier\":\"Team of 3+\",\"status\":\"Draft\",\"notes\":\"Match hole streak.\",\"variations\":[{\"id\":\"HL-012-C01-V01\",\"label\":\"\",\"headline\":\"{Team A} is on a roll! 🔥\",\"body\":\"3 Straight holes won against {Team B}\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-012-C01-V02\",\"label\":\"\",\"headline\":\"Three-hole takeover! 🔥\",\"body\":\"{Team A} has won three holes running against {Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-012-C01-V03\",\"label\":\"\",\"headline\":\"The run is real! ⚡\",\"body\":\"Three straight holes belong to {Team A}. {Team B} needs an answer.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-012-C02\",\"condition\":\"3 consecutive holes won\",\"tier\":\"Team of 2\",\"status\":\"Draft\",\"notes\":\"Match hole streak.\",\"variations\":[{\"id\":\"HL-012-C02-V01\",\"label\":\"\",\"headline\":\"{Player 1, Team A} & {Player 2, Team A} are on a roll! 🔥\",\"body\":\"3 Straight holes won against {Player 1, Team B} & {Player 2, Team B}\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-012-C02-V02\",\"label\":\"\",\"headline\":\"Can't stop this duo! 🤝\",\"body\":\"{Player 1, Team A} & {Player 2, Team A} have taken 3 straight holes from {Player 1, Team B} & {Player 2, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-012-C02-V03\",\"label\":\"\",\"headline\":\"Pair pressure! 🔥\",\"body\":\"Three holes on the bounce for {Player 1, Team A} & {Player 2, Team A} against {Player 1, Team B} & {Player 2, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-012-C03\",\"condition\":\"3 consecutive holes won\",\"tier\":\"Single\",\"status\":\"Draft\",\"notes\":\"Match hole streak.\",\"variations\":[{\"id\":\"HL-012-C03-V01\",\"label\":\"\",\"headline\":\"{Player 1, Team A} is on a roll! 🔥\",\"body\":\"3 Straight holes won against {Player 1, Team B}\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-012-C03-V02\",\"label\":\"\",\"headline\":\"Three in a row! 🎯\",\"body\":\"{Player 1, Team A} has claimed 3 consecutive holes against {Player 1, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-012-C03-V03\",\"label\":\"\",\"headline\":\"A little separation! 👀\",\"body\":\"Three straight holes for {Player 1, Team A}. {Player 1, Team B} is feeling it.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-013\",\"category\":\"Match play drama\",\"name\":\"Match comeback\",\"status\":\"Draft\",\"notes\":\"Tiered 3, 4, 5, 6, 7+; variations TBD. Use largest erased deficit, avoid duplicates.\",\"meta\":{\"notificationCategory\":\"Match play drama\",\"competitionEligibility\":\"Match + Individual; Match Only\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-013-C01\",\"condition\":\"Comeback from 3+ down\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Tiered 3, 4, 5, 6, 7+; variations TBD. Use largest erased deficit, avoid duplicates.\",\"variations\":[{\"id\":\"HL-013-C01-V01\",\"label\":\"\",\"headline\":\"The comeback is ON! 💪\",\"body\":\"{Player 1, Team A} has erased a 3-hole deficit.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-013-C01-V02\",\"label\":\"\",\"headline\":\"Down, not out! 💪\",\"body\":\"{Player 1, Team A} was three down and has brought the match level.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-013-C01-V03\",\"label\":\"\",\"headline\":\"What a fightback! 🚨\",\"body\":\"A 3-hole deficit is gone. {Player 1, Team A} is back in this match.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-013-C02\",\"condition\":\"Comeback from 3+ down — Fourball\",\"tier\":\"Fourball\",\"status\":\"Draft\",\"notes\":\"Requires two players on each side of a Fourball match; distinct from singles.\",\"variations\":[{\"id\":\"HL-013-C02-V01\",\"label\":\"\",\"headline\":\"The duo fights back! 💪\",\"body\":\"{Player 1, Team A} and {Player 2, Team A} erase a {Count}-hole deficit against {Player 1, Team B} and {Player 2, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-013-C02-V02\",\"label\":\"\",\"headline\":\"Never count out the partners! 🔥\",\"body\":\"Down {Count}, {Player 1, Team A} and {Player 2, Team A} battle back to all square against {Player 1, Team B} and {Player 2, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-013-C02-V03\",\"label\":\"\",\"headline\":\"Fourball comeback alert! 🚨\",\"body\":\"{Player 1, Team A} and {Player 2, Team A} wipe away a {Count}-hole deficit. {Player 1, Team B} and {Player 2, Team B} can't shake them.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-014\",\"category\":\"Match play drama\",\"name\":\"Lead change\",\"status\":\"Draft\",\"notes\":\"Differentiate first lead vs reclaiming lead.\",\"meta\":{\"notificationCategory\":\"Match play drama\",\"competitionEligibility\":\"Match + Individual; Match Only\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-014-C01\",\"condition\":\"Lead change\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Differentiate first lead vs reclaiming lead.\",\"variations\":[{\"id\":\"HL-014-C01-V01\",\"label\":\"\",\"headline\":\"Momentum shift ⚡\",\"body\":\"{Player 1, Team A} takes the lead for the first time (or since hole 3)\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-014-C01-V02\",\"label\":\"\",\"headline\":\"Lead stolen! ⚡\",\"body\":\"{Player 1, Team A} takes control against {Player 1, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-014-C01-V03\",\"label\":\"\",\"headline\":\"New leader, same battle 👀\",\"body\":\"{Player 1, Team A} moves ahead in this match. The pressure flips.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-014-C02\",\"condition\":\"Lead change — Fourball\",\"tier\":\"Fourball\",\"status\":\"Draft\",\"notes\":\"Requires two players on each side of a Fourball match; distinct from singles.\",\"variations\":[{\"id\":\"HL-014-C02-V01\",\"label\":\"\",\"headline\":\"The lead just flipped! ⚡\",\"body\":\"{Player 1, Team A} and {Player 2, Team A} move ahead of {Player 1, Team B} and {Player 2, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-014-C02-V02\",\"label\":\"\",\"headline\":\"Partners with the momentum! 🔥\",\"body\":\"{Player 1, Team A} and {Player 2, Team A} take the Fourball lead. {Player 1, Team B} and {Player 2, Team B} have work to do.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-014-C02-V03\",\"label\":\"\",\"headline\":\"New leaders on the card! 👀\",\"body\":\"The pair of {Player 1, Team A} and {Player 2, Team A} grabs the lead over {Player 1, Team B} and {Player 2, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-015\",\"category\":\"Match play drama\",\"name\":\"Dormie reached\",\"status\":\"Draft\",\"notes\":\"Dynamic by hole; example only. Confirm phrasing and interpretation.\",\"meta\":{\"notificationCategory\":\"Match play drama\",\"competitionEligibility\":\"Match + Individual; Match Only\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-015-C01\",\"condition\":\"Dormie reached\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Dynamic by hole; example only. Confirm phrasing and interpretation.\",\"variations\":[{\"id\":\"HL-015-C01-V01\",\"label\":\"\",\"headline\":\"One hole away 👀\",\"body\":\"{Player 1, Team A} and {Player 1, Team B} are dormie going into 18\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-015-C01-V02\",\"label\":\"\",\"headline\":\"Dormie drama! 👀\",\"body\":\"{Player 1, Team A} is dormie with {Count} hole(s) left.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-015-C01-V03\",\"label\":\"\",\"headline\":\"The finish is looming 🏁\",\"body\":\"{Player 1, Team A} cannot lose in regulation from this dormie position.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-016\",\"category\":\"Match play drama\",\"name\":\"Match reaches final hole\",\"status\":\"Draft\",\"notes\":\"User explicitly wants to revisit scenarios and copy.\",\"meta\":{\"notificationCategory\":\"Match play drama\",\"competitionEligibility\":\"Match + Individual; Match Only\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-016-C01\",\"condition\":\"Match reaches final hole\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"User explicitly wants to revisit scenarios and copy.\",\"variations\":[{\"id\":\"HL-016-C01-V01\",\"label\":\"\",\"headline\":\"Going the distance 🏁\",\"body\":\"This match is heading to No. 18.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-016-C01-V02\",\"label\":\"\",\"headline\":\"All roads lead to 18 🏁\",\"body\":\"{Player 1, Team A} and {Player 1, Team B} are taking this one to the last.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-016-C01-V03\",\"label\":\"\",\"headline\":\"One hole to settle it! 👀\",\"body\":\"This match is headed for No. 18. Don't look away.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-017\",\"category\":\"Match play drama\",\"name\":\"Winning on No. 18\",\"status\":\"Draft\",\"notes\":\"Different from ordinary match win.\",\"meta\":{\"notificationCategory\":\"Match play drama\",\"competitionEligibility\":\"Match + Individual; Match Only\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-017-C01\",\"condition\":\"Winning on No. 18\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Different from ordinary match win.\",\"variations\":[{\"id\":\"HL-017-C01-V01\",\"label\":\"\",\"headline\":\"Clutched up! 🏆\",\"body\":\"{Player 1, Team A} wins his match on 18.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-017-C01-V02\",\"label\":\"\",\"headline\":\"Eighteen delivers! 🏆\",\"body\":\"{Player 1, Team A} closes it out on the final hole against {Player 1, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-017-C01-V03\",\"label\":\"\",\"headline\":\"Last-hole heroics! 🔥\",\"body\":\"{Player 1, Team A} wins on No. 18. That's a finish.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-017-C02\",\"condition\":\"Winning on No. 18 — Fourball\",\"tier\":\"Fourball\",\"status\":\"Draft\",\"notes\":\"Requires two players on each side of a Fourball match; distinct from singles.\",\"variations\":[{\"id\":\"HL-017-C02-V01\",\"label\":\"\",\"headline\":\"Eighteen belongs to the duo! 🏆\",\"body\":\"{Player 1, Team A} and {Player 2, Team A} close out {Player 1, Team B} and {Player 2, Team B} on No. 18.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-017-C02-V02\",\"label\":\"\",\"headline\":\"Last-hole teamwork! 🔥\",\"body\":\"{Player 1, Team A} and {Player 2, Team A} win the Fourball match on the final hole against {Player 1, Team B} and {Player 2, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-017-C02-V03\",\"label\":\"\",\"headline\":\"Four players. One final answer. ⛳\",\"body\":\"No. 18 decides it: {Player 1, Team A} and {Player 2, Team A} take the win over {Player 1, Team B} and {Player 2, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-018\",\"category\":\"Match play drama\",\"name\":\"Match halved\",\"status\":\"Draft\",\"notes\":\"Exact phrasing preserved.\",\"meta\":{\"notificationCategory\":\"Match play drama\",\"competitionEligibility\":\"Match + Individual; Match Only\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-018-C01\",\"condition\":\"Match halved\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Exact phrasing preserved.\",\"variations\":[{\"id\":\"HL-018-C01-V01\",\"label\":\"\",\"headline\":\"Nothing between them 🤝\",\"body\":\"{Player 1, Team A} and {Player 1, Team B} match finish all square.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-018-C01-V02\",\"label\":\"\",\"headline\":\"Nothing settled! 🤝\",\"body\":\"{Player 1, Team A} and {Player 1, Team B} finish their match all square.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-018-C01-V03\",\"label\":\"\",\"headline\":\"Split the spoils ⚖️\",\"body\":\"Eighteen holes couldn't separate {Player 1, Team A} and {Player 1, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-019\",\"category\":\"Match play drama\",\"name\":\"Match clinched\",\"status\":\"Draft\",\"notes\":\"Include actual result/opponent; avoid duplicate final-hole alert.\",\"meta\":{\"notificationCategory\":\"Match play drama\",\"competitionEligibility\":\"Match + Individual; Match Only\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-019-C01\",\"condition\":\"Match clinched\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Include actual result/opponent; avoid duplicate final-hole alert.\",\"variations\":[{\"id\":\"HL-019-C01-V01\",\"label\":\"\",\"headline\":\"Match secured! 🏆\",\"body\":\"{Player 1, Team A} wins 3 & 2 over {Player 1, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-019-C01-V02\",\"label\":\"\",\"headline\":\"Point in the bag! 🏆\",\"body\":\"{Player 1, Team A} defeats {Player 1, Team B}, {Margin}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-019-C01-V03\",\"label\":\"\",\"headline\":\"Signed, sealed, delivered ✅\",\"body\":\"{Player 1, Team A} gets the match win over {Player 1, Team B}, {Margin}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]},{\"id\":\"HL-019-C02\",\"condition\":\"Match clinched — Fourball\",\"tier\":\"Fourball\",\"status\":\"Draft\",\"notes\":\"Requires two players on each side of a Fourball match; distinct from singles.\",\"variations\":[{\"id\":\"HL-019-C02-V01\",\"label\":\"\",\"headline\":\"Match secured, together! 🏆\",\"body\":\"{Player 1, Team A} and {Player 2, Team A} beat {Player 1, Team B} and {Player 2, Team B}, {Margin}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-019-C02-V02\",\"label\":\"\",\"headline\":\"Two against two. Point secured! 🤝\",\"body\":\"The pair of {Player 1, Team A} and {Player 2, Team A} clinches the match over {Player 1, Team B} and {Player 2, Team B}, {Margin}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-019-C02-V03\",\"label\":\"\",\"headline\":\"That's a team effort! 🏆\",\"body\":\"{Player 1, Team A} and {Player 2, Team A} seal the Fourball win against {Player 1, Team B} and {Player 2, Team B}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-020\",\"category\":\"Match play drama\",\"name\":\"Lower-ranked beats higher-ranked (singles only)\",\"status\":\"Draft\",\"notes\":\"Requires explicit ranking criteria.\",\"meta\":{\"notificationCategory\":\"Match play drama\",\"competitionEligibility\":\"Match + Individual; Match Only\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-020-C01\",\"condition\":\"Lower-ranked beats higher-ranked (singles only)\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Requires explicit ranking criteria.\",\"variations\":[{\"id\":\"HL-020-C01-V01\",\"label\":\"\",\"headline\":\"Upset alert! 🚨\",\"body\":\"{Player 1, Team B} gets it done against the odds 3&2\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-020-C01-V02\",\"label\":\"\",\"headline\":\"Underdog energy! 🐕\",\"body\":\"{Player 1, Team A} shocks {Player 1, Team B} with a {Margin} victory.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-020-C01-V03\",\"label\":\"\",\"headline\":\"The rankings didn't play! 👀\",\"body\":\"{Player 1, Team A} beats the higher-ranked {Player 1, Team B}, {Margin}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-021\",\"category\":\"Match play drama\",\"name\":\"Match ends 4&3 or better / by hole 15\",\"status\":\"Draft\",\"notes\":\"Interpret winner margin and end hole; discuss edge cases.\",\"meta\":{\"notificationCategory\":\"Match play drama\",\"competitionEligibility\":\"Match + Individual; Match Only\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-021-C01\",\"condition\":\"Match ends 4&3 or better / by hole 15\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Interpret winner margin and end hole; discuss edge cases.\",\"variations\":[{\"id\":\"HL-021-C01-V01\",\"label\":\"\",\"headline\":\"Never had a chance! 💥\",\"body\":\"{Player 1, Team A} beats {Player 1, Team B} 5&3\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-021-C01-V02\",\"label\":\"\",\"headline\":\"A statement win! 💥\",\"body\":\"{Player 1, Team A} takes down {Player 1, Team B}, {Margin}, before No. 16.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-021-C01-V03\",\"label\":\"\",\"headline\":\"That was QUICK! ⏱️\",\"body\":\"{Player 1, Team A} puts this match away early against {Player 1, Team B}, {Margin}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-022\",\"category\":\"Team competition\",\"name\":\"Team takes/retakes overall lead\",\"status\":\"Draft\",\"notes\":\"Combined two overlapping rules; first lead vs later lead change.\",\"meta\":{\"notificationCategory\":\"Team competition\",\"competitionEligibility\":\"Match + Individual; Match Only (team competition active)\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-022-C01\",\"condition\":\"Team takes/retakes overall lead\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Combined two overlapping rules; first lead vs later lead change.\",\"variations\":[{\"id\":\"HL-022-C01-V01\",\"label\":\"\",\"headline\":\"{Team} takes control! 🌊\",\"body\":\"{Team} moves into the overall lead.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-022-C01-V02\",\"label\":\"\",\"headline\":\"Scoreboard takeover! ⚡\",\"body\":\"{Team} is officially in front.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-022-C01-V03\",\"label\":\"\",\"headline\":\"Look who's leading 👀\",\"body\":\"{Team} has the edge in the standings.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-023\",\"category\":\"Team competition\",\"name\":\"Teams become tied\",\"status\":\"Draft\",\"notes\":\"Exact text preserved; correct typo after review; must tie to confirmed team points.\",\"meta\":{\"notificationCategory\":\"Team competition\",\"competitionEligibility\":\"Match + Individual; Match Only (team competition active)\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-023-C01\",\"condition\":\"Teams become tied\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Exact text preserved; correct typo after review; must tie to confirmed team points.\",\"variations\":[{\"id\":\"HL-023-C01-V01\",\"label\":\"\",\"headline\":\"Tied at the top! ⚖️\",\"body\":\"{Player} ties the overall team competition with a match victory.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-023-C01-V02\",\"label\":\"\",\"headline\":\"Back to even! ⚖️\",\"body\":\"There's nothing between the teams now.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-023-C01-V03\",\"label\":\"\",\"headline\":\"All tied up! 🤝\",\"body\":\"The overall team score is level.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-024\",\"category\":\"Team competition\",\"name\":\"3 consecutive match wins\",\"status\":\"Draft\",\"notes\":\"Consider tiered counts later.\",\"meta\":{\"notificationCategory\":\"Team competition\",\"competitionEligibility\":\"Match + Individual; Match Only (team competition active)\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-024-C01\",\"condition\":\"3 consecutive match wins\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Consider tiered counts later.\",\"variations\":[{\"id\":\"HL-024-C01-V01\",\"label\":\"\",\"headline\":\"They’re rolling! 🔥\",\"body\":\"{Team} wins 3 straight matches.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-024-C01-V02\",\"label\":\"\",\"headline\":\"Three's a streak! 🔥\",\"body\":\"{Team} has won three matches in a row.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-024-C01-V03\",\"label\":\"\",\"headline\":\"Winning is contagious 🏆\",\"body\":\"Three consecutive match victories for {Team}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-025\",\"category\":\"Team competition\",\"name\":\"Team comeback\",\"status\":\"Draft\",\"notes\":\"Tiered to prior largest team-points deficit.\",\"meta\":{\"notificationCategory\":\"Team competition\",\"competitionEligibility\":\"Match + Individual; Match Only (team competition active)\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-025-C01\",\"condition\":\"Team comeback\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Tiered to prior largest team-points deficit.\",\"variations\":[{\"id\":\"HL-025-C01-V01\",\"label\":\"\",\"headline\":\"Never count them out 💪\",\"body\":\"{Team} erases a 3-point deficit.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-025-C01-V02\",\"label\":\"\",\"headline\":\"They won't go away! 💪\",\"body\":\"{Team} has erased a {Count}-point hole.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-025-C01-V03\",\"label\":\"\",\"headline\":\"Back in the fight! ⚡\",\"body\":\"A {Count}-point deficit is gone for {Team}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-026\",\"category\":\"Team competition\",\"name\":\"Team reaches match point\",\"status\":\"Draft\",\"notes\":\"Requires total points available and clinch calculation.\",\"meta\":{\"notificationCategory\":\"Team competition\",\"competitionEligibility\":\"Match + Individual; Match Only (team competition active)\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-026-C01\",\"condition\":\"Team reaches match point\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Requires total points available and clinch calculation.\",\"variations\":[{\"id\":\"HL-026-C01-V01\",\"label\":\"\",\"headline\":\"On the doorstep! 🏆\",\"body\":\"{Team} is one point from the title.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-026-C01-V02\",\"label\":\"\",\"headline\":\"Almost trophy time! 👀\",\"body\":\"Just one more point for {Team}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-026-C01-V03\",\"label\":\"\",\"headline\":\"On the brink! 🏆\",\"body\":\"{Team} is a single point away from clinching.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-027\",\"category\":\"Team competition\",\"name\":\"Tournament victory secured\",\"status\":\"Draft\",\"notes\":\"Only when mathematically clinched.\",\"meta\":{\"notificationCategory\":\"Team competition\",\"competitionEligibility\":\"Match + Individual; Match Only (team competition active)\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-027-C01\",\"condition\":\"Tournament victory secured\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Only when mathematically clinched.\",\"variations\":[{\"id\":\"HL-027-C01-V01\",\"label\":\"\",\"headline\":\"CHAMPIONS! 🏆\",\"body\":\"{Team} has clinched the Cup.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-027-C01-V02\",\"label\":\"\",\"headline\":\"CROWN THEM! 👑\",\"body\":\"{Team} has secured the Cup.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-027-C01-V03\",\"label\":\"\",\"headline\":\"Job finished! 🏆\",\"body\":\"The title is officially {Team}'s.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-028\",\"category\":\"Team competition\",\"name\":\"Final match decides title\",\"status\":\"Draft\",\"notes\":\"Confirm whether actually decisive.\",\"meta\":{\"notificationCategory\":\"Team competition\",\"competitionEligibility\":\"Match + Individual; Match Only (team competition active)\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-028-C01\",\"condition\":\"Final match decides title\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Confirm whether actually decisive.\",\"variations\":[{\"id\":\"HL-028-C01-V01\",\"label\":\"\",\"headline\":\"It all comes down to this! 🎯\",\"body\":\"The last match will determine the champion\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-028-C01-V02\",\"label\":\"\",\"headline\":\"One match. One trophy. 🏆\",\"body\":\"Everything depends on the final result.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-028-C01-V03\",\"label\":\"\",\"headline\":\"The whole Cup on one card 👀\",\"body\":\"The championship comes down to the last match.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-029\",\"category\":\"Team competition\",\"name\":\"Team sweep of session\",\"status\":\"Draft\",\"notes\":\"Requires session finalized.\",\"meta\":{\"notificationCategory\":\"Team competition\",\"competitionEligibility\":\"Match + Individual; Match Only (team competition active)\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-029-C01\",\"condition\":\"Team sweep of session\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Requires session finalized.\",\"variations\":[{\"id\":\"HL-029-C01-V01\",\"label\":\"\",\"headline\":\"Clean sweep! 🧹\",\"body\":\"{Team} wins every match in the session\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-029-C01-V02\",\"label\":\"\",\"headline\":\"Brooms out! 🧹\",\"body\":\"{Team} swept the entire session.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-029-C01-V03\",\"label\":\"\",\"headline\":\"No leftovers! 💥\",\"body\":\"Every match in the session goes to {Team}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-030\",\"category\":\"Team competition\",\"name\":\"Team dominates front nine\",\"status\":\"Draft\",\"notes\":\"Clarify at-turn condition for simultaneous matches.\",\"meta\":{\"notificationCategory\":\"Team competition\",\"competitionEligibility\":\"Match + Individual; Match Only (team competition active)\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-030-C01\",\"condition\":\"Team dominates front nine\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Clarify at-turn condition for simultaneous matches.\",\"variations\":[{\"id\":\"HL-030-C01-V01\",\"label\":\"\",\"headline\":\"Well that’s a statement! 💥\",\"body\":\"{Team} leads in every active match after 9\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-030-C01-V02\",\"label\":\"\",\"headline\":\"Nine-hole statement! 🔥\",\"body\":\"{Team} leads every active match through nine.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-030-C01-V03\",\"label\":\"\",\"headline\":\"The turn tells a story 👀\",\"body\":\"All active matches favor {Team} after the front nine.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-031\",\"category\":\"Individual leaderboard\",\"name\":\"New solo leader\",\"status\":\"Draft\",\"notes\":\"Must be individual leaderboard.\",\"meta\":{\"notificationCategory\":\"Individual leaderboard\",\"competitionEligibility\":\"Match + Individual; Individual Only\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-031-C01\",\"condition\":\"New solo leader\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Must be individual leaderboard.\",\"variations\":[{\"id\":\"HL-031-C01-V01\",\"label\":\"\",\"headline\":\"New sheriff in town! 👑\",\"body\":\"{Player} takes sole possession of first.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-031-C01-V02\",\"label\":\"\",\"headline\":\"Top of the heap! 👑\",\"body\":\"{Player} stands alone in first.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-031-C01-V03\",\"label\":\"\",\"headline\":\"Nobody sharing this spot! 📈\",\"body\":\"{Player} is the outright leader.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-032\",\"category\":\"Individual leaderboard\",\"name\":\"Player ties the lead\",\"status\":\"Draft\",\"notes\":\"Avoid repeats from rescoring.\",\"meta\":{\"notificationCategory\":\"Individual leaderboard\",\"competitionEligibility\":\"Match + Individual; Individual Only\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-032-C01\",\"condition\":\"Player ties the lead\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Avoid repeats from rescoring.\",\"variations\":[{\"id\":\"HL-032-C01-V01\",\"label\":\"\",\"headline\":\"Well howdy there 👀\",\"body\":\"{Player} joins the lead.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-032-C01-V02\",\"label\":\"\",\"headline\":\"Welcome to first! 👋\",\"body\":\"{Player} has joined the leaders.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-032-C01-V03\",\"label\":\"\",\"headline\":\"It's getting crowded! 👀\",\"body\":\"{Player} moves into a tie at the top.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-033\",\"category\":\"Individual leaderboard\",\"name\":\"Leaderboard breakaway\",\"status\":\"Draft\",\"notes\":\"Tier at 3, 5, 7, 10 shots; 10 has double-digit quip TBD.\",\"meta\":{\"notificationCategory\":\"Individual leaderboard\",\"competitionEligibility\":\"Match + Individual; Individual Only\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-033-C01\",\"condition\":\"Player breaks away\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Tier at 3, 5, 7, 10 shots; 10 has double-digit quip TBD.\",\"variations\":[{\"id\":\"HL-033-C01-V01\",\"label\":\"\",\"headline\":\"Pulling away 📈\",\"body\":\"{Player} opens a 3-shot lead.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-033-C01-V02\",\"label\":\"\",\"headline\":\"Catch me if you can! 🏃\",\"body\":\"{Player} now holds a {Count}-shot lead.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-033-C01-V03\",\"label\":\"\",\"headline\":\"Room to breathe! 🌬️\",\"body\":\"The lead grows to {Count} strokes for {Player}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-034\",\"category\":\"Individual leaderboard\",\"name\":\"Leaderboard shakeup\",\"status\":\"Draft\",\"notes\":\"Define first time condition.\",\"meta\":{\"notificationCategory\":\"Individual leaderboard\",\"competitionEligibility\":\"Match + Individual; Individual Only\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-034-C01\",\"condition\":\"Leaderboard shakeup\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Define first time condition.\",\"variations\":[{\"id\":\"HL-034-C01-V01\",\"label\":\"\",\"headline\":\"We’ve got company 👀\",\"body\":\"3 players are now within a shot of the lead.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-034-C01-V02\",\"label\":\"\",\"headline\":\"Anybody's game! 👀\",\"body\":\"Three golfers are separated by just one shot.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-034-C01-V03\",\"label\":\"\",\"headline\":\"Crowded up top! ⛳\",\"body\":\"One stroke covers three contenders.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-035\",\"category\":\"Individual leaderboard\",\"name\":\"Big leaderboard climb\",\"status\":\"Draft\",\"notes\":\"Define baseline and timing.\",\"meta\":{\"notificationCategory\":\"Individual leaderboard\",\"competitionEligibility\":\"Match + Individual; Individual Only\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-035-C01\",\"condition\":\"Big leaderboard climb\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Define baseline and timing.\",\"variations\":[{\"id\":\"HL-035-C01-V01\",\"label\":\"\",\"headline\":\"Making moves 📈\",\"body\":\"{Player} jumps 5+ places.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-035-C01-V02\",\"label\":\"\",\"headline\":\"Up goes {Player}! 🚀\",\"body\":\"A jump of {Count} spots on the board.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-035-C01-V03\",\"label\":\"\",\"headline\":\"Making noise! 📈\",\"body\":\"{Player} climbs {Count} positions.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-036\",\"category\":\"Individual leaderboard\",\"name\":\"Final-hole lead change\",\"status\":\"Draft\",\"notes\":\"Clarify individual vs group/tournament and delayed entry.\",\"meta\":{\"notificationCategory\":\"Individual leaderboard\",\"competitionEligibility\":\"Match + Individual; Individual Only\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-036-C01\",\"condition\":\"Final-hole lead change\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Clarify individual vs group/tournament and delayed entry.\",\"variations\":[{\"id\":\"HL-036-C01-V01\",\"label\":\"\",\"headline\":\"Down to the wire! 🚨\",\"body\":\"The lead changes on No. 18.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-036-C01-V02\",\"label\":\"\",\"headline\":\"Eighteen changes everything! 🚨\",\"body\":\"The lead changes on the last hole.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-036-C01-V03\",\"label\":\"\",\"headline\":\"What a finish! 🤯\",\"body\":\"Hole 18 flips the top of the leaderboard.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-037\",\"category\":\"Individual leaderboard\",\"name\":\"New tournament scoring record\",\"status\":\"Draft\",\"notes\":\"Requires comparable tournament records.\",\"meta\":{\"notificationCategory\":\"Individual leaderboard\",\"competitionEligibility\":\"Match + Individual; Individual Only\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-037-C01\",\"condition\":\"New tournament scoring record\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Requires comparable tournament records.\",\"variations\":[{\"id\":\"HL-037-C01-V01\",\"label\":\"\",\"headline\":\"Record breaker! 🏆\",\"body\":\"{Player} sets a new tournament scoring record.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-037-C01-V02\",\"label\":\"\",\"headline\":\"Write it in the books! 📚\",\"body\":\"{Player} sets a new tournament scoring record.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-037-C01-V03\",\"label\":\"\",\"headline\":\"History on the scorecard! 🏆\",\"body\":\"A tournament scoring record for {Player}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-038\",\"category\":\"Individual leaderboard\",\"name\":\"Playoff required\",\"status\":\"Draft\",\"notes\":\"Only if event rules specify playoff.\",\"meta\":{\"notificationCategory\":\"Individual leaderboard\",\"competitionEligibility\":\"Match + Individual; Individual Only\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-038-C01\",\"condition\":\"Playoff required\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Only if event rules specify playoff.\",\"variations\":[{\"id\":\"HL-038-C01-V01\",\"label\":\"\",\"headline\":\"Extra golf! ⛳\",\"body\":\"A tie for first forces a playoff.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-038-C01-V02\",\"label\":\"\",\"headline\":\"Bonus golf! ⛳\",\"body\":\"The lead is tied, so we're going to a playoff.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-038-C01-V03\",\"label\":\"\",\"headline\":\"Not done yet! 👀\",\"body\":\"Extra holes will decide first place.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-039\",\"category\":\"Individual leaderboard\",\"name\":\"Individual champion\",\"status\":\"Draft\",\"notes\":\"Official verified result.\",\"meta\":{\"notificationCategory\":\"Individual leaderboard\",\"competitionEligibility\":\"Match + Individual; Individual Only\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-039-C01\",\"condition\":\"Individual champion\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Official verified result.\",\"variations\":[{\"id\":\"HL-039-C01-V01\",\"label\":\"\",\"headline\":\"Your champion! 🏆\",\"body\":\"{Player} wins the individual title.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-039-C01-V02\",\"label\":\"\",\"headline\":\"The champ is here! 👑\",\"body\":\"{Player} wins the individual crown.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-039-C01-V03\",\"label\":\"\",\"headline\":\"Raise that trophy! 🏆\",\"body\":\"The individual title belongs to {Player}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-040\",\"category\":\"Trip and tournament milestones\",\"name\":\"Tournament begins\",\"status\":\"Draft\",\"notes\":\"Define actual tournament start.\",\"meta\":{\"notificationCategory\":\"Trip and tournament milestones\",\"competitionEligibility\":\"Match + Individual; Match Only; Individual Only (tournament configured)\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-040-C01\",\"condition\":\"Tournament begins\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Define actual tournament start.\",\"variations\":[{\"id\":\"HL-040-C01-V01\",\"label\":\"\",\"headline\":\"Let the games begin! ⛳\",\"body\":\"The first round is underway.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-040-C01-V02\",\"label\":\"\",\"headline\":\"Game on! ⛳\",\"body\":\"The tournament is underway.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-040-C01-V03\",\"label\":\"\",\"headline\":\"Time to settle it on grass! 🔥\",\"body\":\"The opening round has begun.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-041\",\"category\":\"Trip and tournament milestones\",\"name\":\"First score submitted\",\"status\":\"Draft\",\"notes\":\"Submission vs live first hole needs decision.\",\"meta\":{\"notificationCategory\":\"Trip and tournament milestones\",\"competitionEligibility\":\"Match + Individual; Match Only; Individual Only (tournament configured)\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-041-C01\",\"condition\":\"First score submitted\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Submission vs live first hole needs decision.\",\"variations\":[{\"id\":\"HL-041-C01-V01\",\"label\":\"\",\"headline\":\"We’re officially live 📲\",\"body\":\"The first scorecard is in.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-041-C01-V02\",\"label\":\"\",\"headline\":\"We have a score! 📲\",\"body\":\"The first scorecard is officially in.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-041-C01-V03\",\"label\":\"\",\"headline\":\"The board is alive! 📊\",\"body\":\"Tournament scoring has its first submitted card.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-042\",\"category\":\"Trip and tournament milestones\",\"name\":\"Round completed\",\"status\":\"Draft\",\"notes\":\"All required cards completed and verified? clarify.\",\"meta\":{\"notificationCategory\":\"Trip and tournament milestones\",\"competitionEligibility\":\"Match + Individual; Match Only; Individual Only (tournament configured)\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-042-C01\",\"condition\":\"Round completed\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"All required cards completed and verified? clarify.\",\"variations\":[{\"id\":\"HL-042-C01-V01\",\"label\":\"\",\"headline\":\"That’s a wrap ✅\",\"body\":\"All scorecards for Round 1 are in.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-042-C01-V02\",\"label\":\"\",\"headline\":\"Pencils down! ✏️\",\"body\":\"All round {Round} scorecards are submitted.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-042-C01-V03\",\"label\":\"\",\"headline\":\"Another round in the books! ✅\",\"body\":\"Round {Round} is complete.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-043\",\"category\":\"Trip and tournament milestones\",\"name\":\"Final round begins\",\"status\":\"Draft\",\"notes\":\"Account for tournaments that can tie.\",\"meta\":{\"notificationCategory\":\"Trip and tournament milestones\",\"competitionEligibility\":\"Match + Individual; Match Only; Individual Only (tournament configured)\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-043-C01\",\"condition\":\"Final round begins\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Account for tournaments that can tie.\",\"variations\":[{\"id\":\"HL-043-C01-V01\",\"label\":\"\",\"headline\":\"Today a winner will be crowned 🏆\",\"body\":\"The final round is underway.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-043-C01-V02\",\"label\":\"\",\"headline\":\"This is the big one! 🏆\",\"body\":\"The last round is officially underway.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-043-C01-V03\",\"label\":\"\",\"headline\":\"Championship day is here! 🔥\",\"body\":\"One final round to settle the standings.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-044\",\"category\":\"Trip and tournament milestones\",\"name\":\"Final group approaching 18\",\"status\":\"Draft\",\"notes\":\"Trigger when all scores through hole 17 submitted for final group.\",\"meta\":{\"notificationCategory\":\"Trip and tournament milestones\",\"competitionEligibility\":\"Match + Individual; Match Only; Individual Only (tournament configured)\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-044-C01\",\"condition\":\"Final group approaching 18\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Trigger when all scores through hole 17 submitted for final group.\",\"variations\":[{\"id\":\"HL-044-C01-V01\",\"label\":\"\",\"headline\":\"The finish line is near 🏁\",\"body\":\"The final group is on No. 18.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-044-C01-V02\",\"label\":\"\",\"headline\":\"The last hole awaits! 🏁\",\"body\":\"The final group has finished 17.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-044-C01-V03\",\"label\":\"\",\"headline\":\"Here comes eighteen! 👀\",\"body\":\"The last group is headed to the closing hole.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-045\",\"category\":\"Trip and tournament milestones\",\"name\":\"Trip finished\",\"status\":\"Draft\",\"notes\":\"Defined trip completion state.\",\"meta\":{\"notificationCategory\":\"Trip and tournament milestones\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-045-C01\",\"condition\":\"Trip finished\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Defined trip completion state.\",\"variations\":[{\"id\":\"HL-045-C01-V01\",\"label\":\"\",\"headline\":\"One for the books 📸\",\"body\":\"The trip is complete.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-045-C01-V02\",\"label\":\"\",\"headline\":\"One for the group chat! 📸\",\"body\":\"This trip is officially complete.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-045-C01-V03\",\"label\":\"\",\"headline\":\"Until the next tee time! ⛳\",\"body\":\"The golf trip has come to an end.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-046\",\"category\":\"Fun and social highlights\",\"name\":\"First birdie of trip\",\"status\":\"Draft\",\"notes\":\"First known birdie from actual scored holes.\",\"meta\":{\"notificationCategory\":\"Fun and social highlights\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-046-C01\",\"condition\":\"First birdie of trip\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"First known birdie from actual scored holes.\",\"variations\":[{\"id\":\"HL-046-C01-V01\",\"label\":\"\",\"headline\":\"First birdie on the board! 🐦\",\"body\":\"{Player} gets things started.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-046-C01-V02\",\"label\":\"\",\"headline\":\"First birdie flies! 🐦\",\"body\":\"{Player} records the trip's opening birdie.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-046-C01-V03\",\"label\":\"\",\"headline\":\"The birdie party begins! 🎉\",\"body\":\"{Player} gets the first red number on the board.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-047\",\"category\":\"Fun and social highlights\",\"name\":\"First eagle of trip\",\"status\":\"Draft\",\"notes\":\"First known eagle.\",\"meta\":{\"notificationCategory\":\"Fun and social highlights\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-047-C01\",\"condition\":\"First eagle of trip\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"First known eagle.\",\"variations\":[{\"id\":\"HL-047-C01-V01\",\"label\":\"\",\"headline\":\"First eagle! 🦅\",\"body\":\"{Player} delivers the first eagle.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-047-C01-V02\",\"label\":\"\",\"headline\":\"The first big bird! 🦅\",\"body\":\"{Player} makes the trip's first eagle.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-047-C01-V03\",\"label\":\"\",\"headline\":\"Eagle season is open! 👀\",\"body\":\"First eagle of the trip goes to {Player}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-048\",\"category\":\"Fun and social highlights\",\"name\":\"Birdie streak ends\",\"status\":\"Draft\",\"notes\":\"At streak ending; avoid separate alert if too short. (Streaks start at 3+ birdies or better)\",\"meta\":{\"notificationCategory\":\"Fun and social highlights\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-048-C01\",\"condition\":\"Birdie streak ends\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"At streak ending; avoid separate alert if too short. (Streaks start at 3+ birdies or better)\",\"variations\":[{\"id\":\"HL-048-C01-V01\",\"label\":\"\",\"headline\":\"What a run! 👏\",\"body\":\"{Player}’s streak ends at 4 birdies.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-048-C01-V02\",\"label\":\"\",\"headline\":\"The streak was sweet! 🔥\",\"body\":\"{Player} finishes a run of {Count} straight birdies.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-048-C01-V03\",\"label\":\"\",\"headline\":\"What a heater! 👏\",\"body\":\"That's {Count} birdies in a row before {Player}'s streak ends.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-049\",\"category\":\"Fun and social highlights\",\"name\":\"Shared hot streak in same group\",\"status\":\"Draft\",\"notes\":\"Clarify same group/same course hole and concurrent time.\",\"meta\":{\"notificationCategory\":\"Fun and social highlights\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-049-C01\",\"condition\":\"Shared hot streak\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Clarify same course hole and concurrent or different times.\",\"variations\":[{\"id\":\"HL-049-C01-V01\",\"label\":\"\",\"headline\":\"The whole group is cooking! 👨‍🍳\",\"body\":\"{Player 1}, {Player 2}, and {Player 3} all birdie hole {Hole} in the same group.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-049-C01-V02\",\"label\":\"\",\"headline\":\"The kitchen is OPEN! 👨‍🍳\",\"body\":\"{Players} in the same group all make birdie on {Hole}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-049-C01-V03\",\"label\":\"\",\"headline\":\"Chef's special: birdies! 👨‍🍳\",\"body\":\"One group, plenty of birdies. {Players} all birdie hole {Hole}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-050\",\"category\":\"Fun and social highlights\",\"name\":\"Biggest comeback of trip\",\"status\":\"Draft\",\"notes\":\"Must have baseline of completed match comebacks.\",\"meta\":{\"notificationCategory\":\"Fun and social highlights\",\"competitionEligibility\":\"Match + Individual; Match Only\",\"minimumAlertLevel\":\"Big Plays\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-050-C01\",\"condition\":\"Biggest comeback of trip\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Must have baseline of completed match comebacks.\",\"variations\":[{\"id\":\"HL-050-C01-V01\",\"label\":\"\",\"headline\":\"Comeback king 👑\",\"body\":\"{Player} completes the biggest rally so far.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-050-C01-V02\",\"label\":\"\",\"headline\":\"The comeback crown! 👑\",\"body\":\"{Player} owns the trip's biggest rally so far.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-050-C01-V03\",\"label\":\"\",\"headline\":\"Never out of it! 💪\",\"body\":\"Biggest match comeback of the trip belongs to {Player}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-051\",\"category\":\"Fun and social highlights\",\"name\":\"18 consecutive pars / all-par round\",\"status\":\"Draft\",\"notes\":\"Separate from bogey-free round; event can qualify for both.\",\"meta\":{\"notificationCategory\":\"Fun and social highlights\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"All\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-051-C01\",\"condition\":\"18 consecutive pars / all-par round\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Separate from bogey-free round; event can qualify for both.\",\"variations\":[{\"id\":\"HL-051-C01-V01\",\"label\":\"\",\"headline\":\"The par train 🚂\",\"body\":\"{Player} makes 18 pars in a row.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-051-C01-V02\",\"label\":\"\",\"headline\":\"The parfect round! 🚂\",\"body\":\"{Player} makes 18 straight pars.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-051-C01-V03\",\"label\":\"\",\"headline\":\"Consistency is king! 👑\",\"body\":\"Eighteen holes, eighteen pars for {Player}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-052\",\"category\":\"Fun and social highlights\",\"name\":\"Round’s most birdies\",\"status\":\"Draft\",\"notes\":\"Clarify when comparison is final vs ongoing.\",\"meta\":{\"notificationCategory\":\"Fun and social highlights\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-052-C01\",\"condition\":\"Round’s most birdies\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Clarify when comparison is final vs ongoing.\",\"variations\":[{\"id\":\"HL-052-C01-V01\",\"label\":\"\",\"headline\":\"Birdie machine 🐦\",\"body\":\"{Player} leads the round with 6 birdies.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-052-C01-V02\",\"label\":\"\",\"headline\":\"Birdie collector! 🐦\",\"body\":\"{Player} leads the round with {Count} birdies.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-052-C01-V03\",\"label\":\"\",\"headline\":\"Feeding the birdies! 🍽️\",\"body\":\"A round-leading {Count} birdies for {Player}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"HL-053\",\"category\":\"Fun and social highlights\",\"name\":\"Shared hot streak in different groups\",\"status\":\"Draft\",\"notes\":\"Clarify same group/same course hole and concurrent time.\",\"meta\":{\"notificationCategory\":\"Fun and social highlights\",\"competitionEligibility\":\"All trip types\",\"minimumAlertLevel\":\"Balanced\",\"audience\":\"\",\"reminderTrigger\":\"\",\"sourceRequirement\":\"\"},\"conditionals\":[{\"id\":\"HL-053-C01\",\"condition\":\"Shared hot streak\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"Clarify same group/same course hole and concurrent time.\",\"variations\":[{\"id\":\"HL-053-C01-V01\",\"label\":\"\",\"headline\":\"Birdies for everybody! 🐦\",\"body\":\"{Players} in different groups all birdie hole {Hole}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"HL-053-C01-V02\",\"label\":\"\",\"headline\":\"Group project: birdies ✅\",\"body\":\"{Players} from different groups each make birdie on hole {Hole}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"HL-053-C01-V03\",\"label\":\"\",\"headline\":\"The birdie bug is spreading! 🐦\",\"body\":\"Different groups, same result: {Players} all birdie hole {Hole}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-001\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Flight tomorrow\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Flights\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Flight travelers\",\"reminderTrigger\":\"24h before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-001-C01\",\"condition\":\"Flight tomorrow\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-001-C01-V01\",\"label\":\"\",\"headline\":\"Takeoff tomorrow! ✈️\",\"body\":\"Flight {Flight Number} leaves at {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-001-C01-V02\",\"label\":\"\",\"headline\":\"Wheels up soon! 🧳\",\"body\":\"Your flight to {Destination} is tomorrow.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-001-C01-V03\",\"label\":\"\",\"headline\":\"Don't forget the clubs! ✈️\",\"body\":\"Double-check flight {Flight Number} and your departure time.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-002\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Flight approaching\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Flights\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Flight travelers\",\"reminderTrigger\":\"3h before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-002-C01\",\"condition\":\"Flight approaching\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-002-C01-V01\",\"label\":\"\",\"headline\":\"Airport day! ✈️\",\"body\":\"Flight {Flight Number} departs at {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-002-C01-V02\",\"label\":\"\",\"headline\":\"Time to travel! 🧳\",\"body\":\"Your flight is scheduled for {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-002-C01-V03\",\"label\":\"\",\"headline\":\"Cleared for takeoff? ✈️\",\"body\":\"Review your flight details before heading out.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-003\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Flight itinerary changed\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Flights\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Affected travelers\",\"reminderTrigger\":\"On edit\",\"sourceRequirement\":\"Itinerary edit\"},\"conditionals\":[{\"id\":\"TR-003-C01\",\"condition\":\"Flight itinerary changed\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-003-C01-V01\",\"label\":\"\",\"headline\":\"Flight plan changed ✈️\",\"body\":\"Your saved flight details were updated.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-003-C01-V02\",\"label\":\"\",\"headline\":\"New travel details! 📋\",\"body\":\"Review the latest entry for {Flight Number}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-003-C01-V03\",\"label\":\"\",\"headline\":\"Check your flight 👀\",\"body\":\"Your itinerary has new flight information.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-004\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Confirmed flight disruption\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Flights\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Affected travelers\",\"reminderTrigger\":\"On verified change\",\"sourceRequirement\":\"Live feed/manual confirmation\"},\"conditionals\":[{\"id\":\"TR-004-C01\",\"condition\":\"Confirmed flight disruption\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-004-C01-V01\",\"label\":\"\",\"headline\":\"Flight update! ⚠️\",\"body\":\"Confirmed status for {Flight Number}: {Flight Status}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-004-C01-V02\",\"label\":\"\",\"headline\":\"Travel plans shifted ✈️\",\"body\":\"Your flight status has changed: {Flight Status}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-004-C01-V03\",\"label\":\"\",\"headline\":\"New flight status 🧳\",\"body\":\"Check the verified update for {Flight Number}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-005\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Airport pickup\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Transportation\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Assigned travelers and driver\",\"reminderTrigger\":\"60m before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-005-C01\",\"condition\":\"Airport pickup\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-005-C01-V01\",\"label\":\"\",\"headline\":\"Airport pickup soon! 🚗\",\"body\":\"Meet at {Location} at {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-005-C01-V02\",\"label\":\"\",\"headline\":\"Ride plan ready 🧳\",\"body\":\"Your airport pickup is scheduled for {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-005-C01-V03\",\"label\":\"\",\"headline\":\"Find your ride 🚙\",\"body\":\"Check the pickup location in your itinerary.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-006\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Carpool leaving soon\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Transportation\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Carpool members and driver\",\"reminderTrigger\":\"30m before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-006-C01\",\"condition\":\"Carpool leaving soon\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-006-C01-V01\",\"label\":\"\",\"headline\":\"Convoy in 30! 🚗\",\"body\":\"Carpool {Carpool Name} leaves {Location} at {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-006-C01-V02\",\"label\":\"\",\"headline\":\"Who's riding shotgun? 🚙\",\"body\":\"Your carpool is scheduled to depart at {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-006-C01-V03\",\"label\":\"\",\"headline\":\"Let's roll! 🚗\",\"body\":\"Be at {Location} before the carpool leaves.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-007\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Carpool changed\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Transportation\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Carpool members and driver\",\"reminderTrigger\":\"On edit\",\"sourceRequirement\":\"Itinerary edit\"},\"conditionals\":[{\"id\":\"TR-007-C01\",\"condition\":\"Carpool changed\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-007-C01-V01\",\"label\":\"\",\"headline\":\"Carpool update! 📍\",\"body\":\"Pickup or driver details have changed.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-007-C01-V02\",\"label\":\"\",\"headline\":\"New convoy plans 🚗\",\"body\":\"Review the latest carpool details.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-007-C01-V03\",\"label\":\"\",\"headline\":\"Don't miss your ride 🚙\",\"body\":\"Check the updated location and driver.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-008\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Rental car pickup\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Transportation\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Rental group and driver\",\"reminderTrigger\":\"60m before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-008-C01\",\"condition\":\"Rental car pickup\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-008-C01-V01\",\"label\":\"\",\"headline\":\"Grab the keys! 🔑\",\"body\":\"Rental pickup at {Location} is at {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-008-C01-V02\",\"label\":\"\",\"headline\":\"Time for some wheels 🚗\",\"body\":\"Your rental pickup is coming up.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-008-C01-V03\",\"label\":\"\",\"headline\":\"Keys, please! 🔑\",\"body\":\"Check the rental collection details.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-009\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Rental car return\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Transportation\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Rental group and driver\",\"reminderTrigger\":\"24h before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-009-C01\",\"condition\":\"Rental car return\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-009-C01-V01\",\"label\":\"\",\"headline\":\"Rental return soon 🔑\",\"body\":\"Drop-off at {Location} is due {Date} at {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-009-C01-V02\",\"label\":\"\",\"headline\":\"Don't forget the return! 🚗\",\"body\":\"Your rental vehicle is due back tomorrow.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-009-C01-V03\",\"label\":\"\",\"headline\":\"Return those wheels 📅\",\"body\":\"Check the rental return time and location.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-010\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Shuttle or rideshare pickup\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Transportation\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Ride passengers\",\"reminderTrigger\":\"30m before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-010-C01\",\"condition\":\"Shuttle or rideshare pickup\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-010-C01-V01\",\"label\":\"\",\"headline\":\"Your ride is coming up! 🚕\",\"body\":\"Scheduled pickup at {Location} is at {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-010-C01-V02\",\"label\":\"\",\"headline\":\"Lobby check! 🚐\",\"body\":\"Your shuttle pickup is scheduled for {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-010-C01-V03\",\"label\":\"\",\"headline\":\"Time to meet the ride 🚕\",\"body\":\"Check your scheduled pickup details.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-011\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Golf round tomorrow\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Golf schedule\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Round players\",\"reminderTrigger\":\"24h before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-011-C01\",\"condition\":\"Golf round tomorrow\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-011-C01-V01\",\"label\":\"\",\"headline\":\"Tee time tomorrow! ⛳\",\"body\":\"Round {Round} at {Course} starts at {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-011-C01-V02\",\"label\":\"\",\"headline\":\"Tomorrow's agenda: golf 🏌️\",\"body\":\"See you at {Course} tomorrow.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-011-C01-V03\",\"label\":\"\",\"headline\":\"Sleep fast, golf early ⛳\",\"body\":\"Check tomorrow's assigned tee time.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-012\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Golf round soon\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Golf schedule\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Assigned tee group\",\"reminderTrigger\":\"60m before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-012-C01\",\"condition\":\"Golf round soon\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-012-C01-V01\",\"label\":\"\",\"headline\":\"You're on deck! ⛳\",\"body\":\"Your tee time at {Course} is {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-012-C01-V02\",\"label\":\"\",\"headline\":\"Find those golf shoes! 🏌️\",\"body\":\"Round {Round} is coming up.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-012-C01-V03\",\"label\":\"\",\"headline\":\"Tee time creeping up 👀\",\"body\":\"Review your pairing and tee time.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-013\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Tee time or course change\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Golf schedule\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Affected round players\",\"reminderTrigger\":\"On edit\",\"sourceRequirement\":\"Itinerary edit\"},\"conditionals\":[{\"id\":\"TR-013-C01\",\"condition\":\"Tee time or course change\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-013-C01-V01\",\"label\":\"\",\"headline\":\"Tee-time update! ⛳\",\"body\":\"Round {Round} details have changed.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-013-C01-V02\",\"label\":\"\",\"headline\":\"Golf plans shifted 📅\",\"body\":\"Check the latest course and start time.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-013-C01-V03\",\"label\":\"\",\"headline\":\"Read before you tee off 👀\",\"body\":\"There's a change to your round.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-014\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Pairings ready or changed\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Golf schedule\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Affected round players\",\"reminderTrigger\":\"On organizer publish\",\"sourceRequirement\":\"Itinerary edit\"},\"conditionals\":[{\"id\":\"TR-014-C01\",\"condition\":\"Pairings ready or changed\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-014-C01-V01\",\"label\":\"\",\"headline\":\"Your group is set! 🏌️\",\"body\":\"Pairings for Round {Round} are available.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-014-C01-V02\",\"label\":\"\",\"headline\":\"Your pairing is official ⛳\",\"body\":\"Check who's in your playing group.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-014-C01-V03\",\"label\":\"\",\"headline\":\"New pairing alert 📋\",\"body\":\"Your Round {Round} group has been updated.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-015\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Lodging check-in\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Lodging\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Lodging guests\",\"reminderTrigger\":\"24h before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-015-C01\",\"condition\":\"Lodging check-in\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-015-C01-V01\",\"label\":\"\",\"headline\":\"Home base tomorrow! 🏡\",\"body\":\"Check-in at {Property} is at {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-015-C01-V02\",\"label\":\"\",\"headline\":\"Trip headquarters awaits 🏠\",\"body\":\"Review your arrival instructions.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-015-C01-V03\",\"label\":\"\",\"headline\":\"House-bound! 🧳\",\"body\":\"Check your lodging address in the itinerary.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-016\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Lodging check-out\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Lodging\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Lodging guests\",\"reminderTrigger\":\"Evening before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-016-C01\",\"condition\":\"Lodging check-out\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-016-C01-V01\",\"label\":\"\",\"headline\":\"Pack those clubs! 🧳\",\"body\":\"Check-out at {Property} is tomorrow at {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-016-C01-V02\",\"label\":\"\",\"headline\":\"Don't leave a wedge! 🏡\",\"body\":\"Your lodging check-out is coming up.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-016-C01-V03\",\"label\":\"\",\"headline\":\"Last look around 👀\",\"body\":\"Check the departure instructions.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-017\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Lodging instructions updated\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Lodging\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Lodging guests\",\"reminderTrigger\":\"On edit\",\"sourceRequirement\":\"Itinerary edit\"},\"conditionals\":[{\"id\":\"TR-017-C01\",\"condition\":\"Lodging instructions updated\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-017-C01-V01\",\"label\":\"\",\"headline\":\"House update! 🏡\",\"body\":\"Arrival information for {Property} has changed.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-017-C01-V02\",\"label\":\"\",\"headline\":\"New lodging details 📍\",\"body\":\"Open the app for secure arrival instructions.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-017-C01-V03\",\"label\":\"\",\"headline\":\"Home-base update 🏠\",\"body\":\"Review the latest lodging information.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-018\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Dinner reminder\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Group activities\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Event attendees\",\"reminderTrigger\":\"60m before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-018-C01\",\"condition\":\"Dinner reminder\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-018-C01-V01\",\"label\":\"\",\"headline\":\"Dinner with the crew! 🍽️\",\"body\":\"Your group dinner at {Venue} is at {Time}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-018-C01-V02\",\"label\":\"\",\"headline\":\"Put the clubs down 🍴\",\"body\":\"It's almost dinner time at {Venue}.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-018-C01-V03\",\"label\":\"\",\"headline\":\"The next tee time is a table 🍽️\",\"body\":\"Check your dinner meetup details.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-019\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Activity changed\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Group activities\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Event attendees\",\"reminderTrigger\":\"On edit\",\"sourceRequirement\":\"Itinerary edit\"},\"conditionals\":[{\"id\":\"TR-019-C01\",\"condition\":\"Activity changed\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-019-C01-V01\",\"label\":\"\",\"headline\":\"Change of plans 📅\",\"body\":\"{Event Name} has new time or location details.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-019-C01-V02\",\"label\":\"\",\"headline\":\"New meetup instructions 📍\",\"body\":\"Check the updated {Event Name} itinerary.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-019-C01-V03\",\"label\":\"\",\"headline\":\"Heads up, crew 👀\",\"body\":\"Your activity details have been updated.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-020\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Organizer announcement\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Organizer messages\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Selected audience or everyone\",\"reminderTrigger\":\"Immediate\",\"sourceRequirement\":\"Manual send\"},\"conditionals\":[{\"id\":\"TR-020-C01\",\"condition\":\"Organizer announcement\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-020-C01-V01\",\"label\":\"\",\"headline\":\"From your organizer 📣\",\"body\":\"{Announcement}\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-020-C01-V02\",\"label\":\"\",\"headline\":\"Heads up, crew! 📣\",\"body\":\"Organizer message: {Announcement}\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-020-C01-V03\",\"label\":\"\",\"headline\":\"Trip news 📬\",\"body\":\"{Announcement}\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-021\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Itinerary event cancelled\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Trip changes\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Affected attendees\",\"reminderTrigger\":\"On cancellation\",\"sourceRequirement\":\"Itinerary edit\"},\"conditionals\":[{\"id\":\"TR-021-C01\",\"condition\":\"Itinerary event cancelled\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-021-C01-V01\",\"label\":\"\",\"headline\":\"Event cancelled ⚠️\",\"body\":\"{Event Name} on {Date} has been cancelled.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-021-C01-V02\",\"label\":\"\",\"headline\":\"Change to the plan 📅\",\"body\":\"{Event Name} is no longer scheduled.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-021-C01-V03\",\"label\":\"\",\"headline\":\"Schedule update 📋\",\"body\":\"Check your itinerary for changes.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]},{\"id\":\"TR-022\",\"category\":\"Travel and itinerary alerts\",\"name\":\"Trip starting tomorrow\",\"status\":\"Draft\",\"notes\":\"Editorial draft; not supported by current golf-only importer\",\"meta\":{\"notificationCategory\":\"Trip milestones\",\"competitionEligibility\":\"\",\"minimumAlertLevel\":\"\",\"audience\":\"Entire trip or selected travelers\",\"reminderTrigger\":\"24h before\",\"sourceRequirement\":\"Scheduled\"},\"conditionals\":[{\"id\":\"TR-022-C01\",\"condition\":\"Trip starting tomorrow\",\"tier\":null,\"status\":\"Draft\",\"notes\":\"\",\"variations\":[{\"id\":\"TR-022-C01-V01\",\"label\":\"\",\"headline\":\"Countdown is ON! 🧳\",\"body\":\"Your golf trip starts tomorrow.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":true},{\"id\":\"TR-022-C01-V02\",\"label\":\"\",\"headline\":\"Almost time to roll! ⛳\",\"body\":\"Review your plans before departure.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false},{\"id\":\"TR-022-C01-V03\",\"label\":\"\",\"headline\":\"Golf trip loading… ⏳\",\"body\":\"Tomorrow's the day. Check the itinerary.\",\"status\":\"Draft\",\"notes\":\"\",\"legacy\":false}]}]}]}}");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/dev/sampleNotifications.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$momentumCopy$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/momentumCopy.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamColors$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/teamColors.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$courseShortName$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/courseShortName.ts [app-client] (ecmascript)");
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
        title: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$momentumCopy$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["momentumHeadline"])("birdie_3"),
        body: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$momentumCopy$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["momentumSubheading"])("birdie_3", "Jake Parker"),
        link,
        createdAt: minutesAgo(0),
        read: false
    },
    {
        ...trip,
        id: "s2",
        kind: "highlight",
        title: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$momentumCopy$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["momentumHeadline"])("early_match_win"),
        body: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$momentumCopy$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["momentumSubheading"])("early_match_win", "Mike Chen", "3&2"),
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
    course: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$courseShortName$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["courseDisplayName"])("PGA West Stadium Course"),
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
        const color = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamColors$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["teamColor"])(id);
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
].map(_c = ([position, name, toPar])=>({
        position,
        name,
        toPar,
        me: name === "Cade Barone"
    }));
_c1 = LEADERBOARD;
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
].map(_c2 = ([position, name, toPar])=>({
        position,
        name,
        toPar,
        me: name === "Cade Barone"
    }));
_c3 = LEADERBOARD_SECOND;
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
        nextCourse: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$courseShortName$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["courseDisplayName"])("PGA West - Jack Nicklaus Tournament Course"),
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
var _c, _c1, _c2, _c3;
__turbopack_context__.k.register(_c, 'LEADERBOARD$([["1", "Cam Latto", -4], ["2", "Collin Ross", 1], ["T3", "Jake Parker", 2], ["T3", "Mike Chen", 2], ["5", "Pete Peabody", 4], ["6", "Cade Barone", 5], ["7", "Alex Rivera", 7]] as const)\n  .map');
__turbopack_context__.k.register(_c1, "LEADERBOARD");
__turbopack_context__.k.register(_c2, 'LEADERBOARD_SECOND$([["1", "Cam Latto", -6], ["2", "Cade Barone", -5], ["3", "Collin Ross", 1], ["T4", "Jake Parker", 2]] as const)\n  .map');
__turbopack_context__.k.register(_c3, "LEADERBOARD_SECOND");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/dev/sampleProfile.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileReadModel$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/profileReadModel.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfileRounds$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleProfileRounds.ts [app-client] (ecmascript)");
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
    const rounds = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfileRounds$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["sampleProfileRounds"])(ROUNDS[preview], other ? 2 : 0, other ? 31 : 7);
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileReadModel$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["buildProfileReadModel"])(ME, subject, {
        history: HISTORY,
        rounds,
        legacy: null
    }, ()=>false, today);
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/dev/sampleProfileRounds.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/dev/simulator.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripScenario$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/tripScenario.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripNavigation$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/golfTripNavigation.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$devAccounts$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/devAccounts.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfile$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleProfile.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleNotifications.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$highlightScenarios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/highlightScenarios.ts [app-client] (ecmascript)");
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
    viewAs: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$devAccounts$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["DEFAULT_DEV_ACCOUNT"]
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
    if (navigation !== undefined && (!navigation || !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripNavigation$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GOLF_TRIP_TABS"].includes(navigation.tab) || navigation.golfSection !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripNavigation$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GOLF_TRIP_SECTIONS"].includes(navigation.golfSection))) return null;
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
    if (state.viewAs !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$devAccounts$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["DEV_ACCOUNTS"].some((account)=>account.id === state.viewAs)) return null;
    if (typeof state.format !== "string" || state.format.length > 32) return null;
    if (state.seed !== undefined && (typeof state.seed !== "number" || !Number.isSafeInteger(state.seed) || state.seed < 1 || state.seed > 2 ** 31)) return null;
    if (state.competitionSetup !== undefined && !COMPETITION_SETUPS.some(([id])=>id === state.competitionSetup)) return null;
    if (state.profilePreview !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfile$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PROFILE_PREVIEWS"].includes(state.profilePreview)) return null;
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
    if (state.notificationPreview !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ALL_NOTIFICATION_PREVIEWS"].includes(String(state.notificationPreview))) return null;
    if (state.wallpaper !== undefined && ![
        "default",
        "dark",
        "light"
    ].includes(String(state.wallpaper))) return null;
    if (state.highlightSim !== undefined && !(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$highlightScenarios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parseHighlightSim"])(state.highlightSim)) return null;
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
    if (navigation && (!__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripNavigation$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GOLF_TRIP_TABS"].includes(navigation.tab) || navigation.golfSection && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripNavigation$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GOLF_TRIP_SECTIONS"].includes(navigation.golfSection) || navigation.command !== undefined && !Number.isSafeInteger(navigation.command))) return null;
    if (!parseSimulatorLocation({
        path: "/dev/tournament/settings",
        navigation
    })) return null;
    return {
        source: record.source,
        state: record.source === "mock" || record.source === "busy" ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripScenario$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeTripScenario"])({
            ...state,
            viewAs: state.viewAs ?? __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$devAccounts$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["DEFAULT_DEV_ACCOUNT"]
        }) : {
            ...state,
            viewAs: state.viewAs ?? __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$devAccounts$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["DEFAULT_DEV_ACCOUNT"]
        },
        navigation
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/dev/tripScenario.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/dev/tripSetupStore.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "devTripScope",
    ()=>devTripScope,
    "initializeTripScenario",
    ()=>initializeTripScenario,
    "readDevSetup",
    ()=>readDevSetup,
    "resetDevSetup",
    ()=>resetDevSetup,
    "useDevSetup",
    ()=>useDevSetup,
    "writeDevSetup",
    ()=>writeDevSetup
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripScenario$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/tripScenario.ts [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
"use client";
;
;
const PREFIX = 'maroon-dev-trip-setup-v1:';
const cache = new Map();
const listeners = new Map();
const EMPTY = {};
const encode = (_key, value)=>value instanceof Set ? {
        $set: [
            ...value
        ]
    } : value;
const decode = (_key, value)=>value && typeof value === 'object' && Array.isArray(value.$set) ? new Set(value.$set) : value;
function devTripScope(config, variant = 'maroon') {
    if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripScenario$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isTripScenario"])(config)) {
        const s = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripScenario$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeTripScenario"])(config.state);
        return 'dev-scenario-v1:' + config.source + ':' + [
            s.seed ?? 0,
            s.playerCount,
            s.competitionSetup,
            s.tripLength,
            s.tripRoundsPerDay,
            s.tripMoment,
            s.tripDay,
            s.tripRoundSlot,
            s.roundStatus,
            s.draftProgress
        ].join(':');
    }
    return config.source === 'maroon' ? 'dev-' + variant : 'dev-' + config.source + ':' + (config.state.seed ?? 0) + ':' + (config.state.playerCount ?? 'default') + ':' + (config.state.competitionSetup ?? 'default');
}
function readDevSetup(scope) {
    if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
    ;
    if (!cache.has(scope)) {
        try {
            cache.set(scope, JSON.parse(localStorage.getItem(PREFIX + scope) ?? '{}', decode));
        } catch  {
            cache.set(scope, {});
        }
    }
    return cache.get(scope);
}
function writeDevSetup(scope, field, value) {
    const next = {
        ...readDevSetup(scope),
        [field]: value
    };
    cache.set(scope, next);
    try {
        localStorage.setItem(PREFIX + scope, JSON.stringify(next, encode));
    } catch  {}
    // Subscribers read the new immutable snapshot after the current React event/update.
    queueMicrotask(()=>listeners.get(scope)?.forEach((listener)=>listener()));
}
function resetDevSetup(scope) {
    cache.set(scope, {});
    try {
        localStorage.removeItem(PREFIX + scope);
    } catch  {}
    queueMicrotask(()=>listeners.get(scope)?.forEach((listener)=>listener()));
}
function useDevSetup(scope) {
    _s();
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"])({
        "useDevSetup.useSyncExternalStore": (listener)=>{
            const set = listeners.get(scope) ?? new Set();
            listeners.set(scope, set);
            set.add(listener);
            const changed = {
                "useDevSetup.useSyncExternalStore.changed": (event)=>{
                    if (event.key === PREFIX + scope || event.key === null) {
                        cache.delete(scope);
                        listener();
                    }
                }
            }["useDevSetup.useSyncExternalStore.changed"];
            window.addEventListener('storage', changed);
            return ({
                "useDevSetup.useSyncExternalStore": ()=>{
                    set.delete(listener);
                    window.removeEventListener('storage', changed);
                }
            })["useDevSetup.useSyncExternalStore"];
        }
    }["useDevSetup.useSyncExternalStore"], {
        "useDevSetup.useSyncExternalStore": ()=>readDevSetup(scope)
    }["useDevSetup.useSyncExternalStore"], {
        "useDevSetup.useSyncExternalStore": ()=>EMPTY
    }["useDevSetup.useSyncExternalStore"]);
}
_s(useDevSetup, "FpwL93IKMLJZuQQXefVtWynbBPQ=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"]
    ];
});
function initializeTripScenario(config) {
    if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripScenario$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isTripScenario"])(config)) return;
    const scope = devTripScope(config);
    if (readDevSetup(scope).scenarioInitialized) return;
    const next = {
        ...(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripScenario$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["tripScenarioSetup"])(config),
        ...readDevSetup(scope)
    };
    cache.set(scope, next);
    try {
        localStorage.setItem(PREFIX + scope, JSON.stringify(next, encode));
    } catch  {}
    queueMicrotask(()=>listeners.get(scope)?.forEach((listener)=>listener()));
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/golf/holeResult.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/handicap/whs.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/highlights/engine/audience.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/highlights/engine/competition.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/highlights/engine/delivery.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/highlights/engine/destinations.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/highlights/engine/evaluate.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$metadata$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/metadata.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$template$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/template.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$audience$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/engine/audience.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$competition$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/engine/competition.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$destinations$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/engine/destinations.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$preferences$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/engine/preferences.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$selection$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/engine/selection.ts [app-client] (ecmascript)");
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
    const profile = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$metadata$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ruleProfile"])(rule);
    // 1 — competition (golf) / activity (travel).
    if (!profile) check("competition", "fail", "The rule's metadata (category, eligibility, alert level / audience, trigger, source) can't be read.");
    else if (profile.family === "golf") {
        const eligible = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$competition$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["eligibleForTrip"])(profile.eligibility, options.competition);
        check("competition", eligible.ok ? "pass" : "fail", eligible.reason);
    } else if (profile.source === "live-or-manual" && !event.confirmed) {
        check("competition", "fail", "Needs a confirmed status (an airline feed or the organizer). The app never assumes live airline or rideshare data.");
    } else if (profile.audience !== "selected" && profile.trigger?.type !== "event" && !event.itemId) {
        check("competition", "fail", "There's no itinerary item for this reminder.");
    } else check("competition", "pass", profile.source === "live-or-manual" ? "Confirmed status supplied." : event.itemId ? "The itinerary item exists." : "Trip-wide message.");
    // 2 — audience.
    const scope = profile?.family === "travel" ? profile.audience : "trip-members";
    const audience = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$audience$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["recipients"])(scope, options.audience);
    check("audience", audience.includes(options.recipientId) ? "pass" : "fail", audience.includes(options.recipientId) ? `In the audience (${audience.length} ${audience.length === 1 ? "person" : "people"}).` : `Not in the audience (${audience.length} other ${audience.length === 1 ? "person" : "people"} get it).`);
    // 3 — category preference.
    if (!profile) check("category", "skip", "—");
    else check("category", options.preferences.categories[profile.category] ? "pass" : "fail", `${profile.category} is ${options.preferences.categories[profile.category] ? "on" : "off for this person"}.`);
    // 4 — golf intensity (travel ignores it).
    if (!profile) check("intensity", "skip", "—");
    else if (profile.family === "travel") check("intensity", "skip", "Travel alerts don't use golf intensity.");
    else {
        const ok = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$preferences$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["intensityIncludes"])(options.preferences.golf, profile.alertLevel);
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
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$template$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["renderTemplate"])(v.headline, event.values),
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$template$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["renderTemplate"])(v.body, event.values)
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
    } : (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$selection$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["pickVariation"])(usable, {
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
        const destination = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$engine$2f$destinations$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["destinationFor"])(event.tripId, rule, profile.category, event.itemId);
        alert = {
            ruleId: rule.id,
            conditionalId: conditional.id,
            variationId: v.id,
            configVersion: options.configVersion,
            title: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$template$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["renderTemplate"])(v.headline, event.values).text,
            body: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$template$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["renderTemplate"])(v.body, event.values).text,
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/highlights/engine/preferences.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$metadata$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/metadata.ts [app-client] (ecmascript)");
;
const GOLF_INTENSITIES = [
    "off",
    ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$metadata$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ALERT_LEVELS"]
];
const GOLF_INTENSITY_LABELS = {
    off: "Off",
    "big-plays": "Big Plays",
    balanced: "Balanced (recommended)",
    all: "All Highlights"
};
const DEFAULT_PREFERENCES = {
    golf: "balanced",
    categories: Object.fromEntries(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$metadata$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PREFERENCE_CATEGORIES"].map((category)=>[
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/highlights/engine/selection.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/highlights/engine/values.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/highlights/metadata.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$types$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/highlights/types.ts [app-client] (ecmascript)");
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
    return NEEDS[(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$types$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["familyOfTab"])(rule.category)].flatMap(({ key, parse })=>{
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
    const family = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$highlights$2f$types$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["familyOfTab"])(rule.category);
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/highlights/template.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/highlights/types.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
const HIGHLIGHT_HEADERS = Object.fromEntries(_c1 = Object.entries(HIGHLIGHT_COLUMNS).map(_c = ([key, names])=>[
        key,
        names[0]
    ]));
_c2 = HIGHLIGHT_HEADERS;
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
var _c, _c1, _c2;
__turbopack_context__.k.register(_c, "HIGHLIGHT_HEADERS$Object.fromEntries$Object.entries(HIGHLIGHT_COLUMNS).map");
__turbopack_context__.k.register(_c1, "HIGHLIGHT_HEADERS$Object.fromEntries");
__turbopack_context__.k.register(_c2, "HIGHLIGHT_HEADERS");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/hooks/useCountdownTarget.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "useCountdownTarget",
    ()=>useCountdownTarget
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
"use client";
;
function useCountdownTarget(source, enabled = true) {
    _s();
    const [target, setTarget] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "useCountdownTarget.useEffect": ()=>{
            if (!enabled) return;
            let alive = true;
            async function refresh() {
                try {
                    const response = await fetch(`/api/countdown?source=${source}`, {
                        cache: "no-store"
                    });
                    if (!response.ok) return;
                    const data = await response.json();
                    if (alive) setTarget(data.target);
                } catch  {}
            }
            void refresh();
            const timer = setInterval(refresh, 10000);
            return ({
                "useCountdownTarget.useEffect": ()=>{
                    alive = false;
                    clearInterval(timer);
                }
            })["useCountdownTarget.useEffect"];
        }
    }["useCountdownTarget.useEffect"], [
        source,
        enabled
    ]);
    return target;
}
_s(useCountdownTarget, "Xl694yrj9ezcwIHrfiUYOMi03f0=");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/live/sessionTeeTimes.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "deriveMatchTeeTime",
    ()=>deriveMatchTeeTime,
    "formatTeeTimeInZone",
    ()=>formatTeeTimeInZone,
    "teeTimeSlotForMatch",
    ()=>teeTimeSlotForMatch
]);
function teeTimeSlotForMatch(format, matchNumber) {
    if (format === "Singles") return Math.floor((matchNumber - 1) / 2);
    return matchNumber - 1;
}
function offsetMinutes(utcGuess, timezone) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
        timeZone: timezone,
        hour12: false,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
    }).formatToParts(utcGuess).map((part)=>[
            part.type,
            part.value
        ]));
    const asUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour === "24" ? "0" : parts.hour), Number(parts.minute), Number(parts.second));
    return (asUtc - utcGuess.getTime()) / 60000;
}
function deriveMatchTeeTime(date, timeOfDay, timezone) {
    if (!date || !timeOfDay) return null;
    const [year, month, day] = date.split("-").map(Number);
    const [hour, minute] = timeOfDay.split(":").map(Number);
    if ([
        year,
        month,
        day,
        hour,
        minute
    ].some((value)=>Number.isNaN(value))) return null;
    // First guess: treat the wall-clock time as if it were already UTC, then
    // measure the zone's real offset at that instant and correct for it. On
    // the two DST transition days each year that first measurement can land
    // on the wrong side of the change — a morning tee time is exactly where
    // this happens, because its UTC-shaped guess falls before the transition
    // while the real instant falls after it (or vice versa in November). So
    // re-measure the offset at the corrected instant and, if it moved, correct
    // again from the original guess using the offset that actually applies.
    const utcGuess = new Date(Date.UTC(year, month - 1, day, hour, minute));
    const firstOffset = offsetMinutes(utcGuess, timezone);
    const firstPass = new Date(utcGuess.getTime() - firstOffset * 60000);
    const secondOffset = offsetMinutes(firstPass, timezone);
    if (secondOffset === firstOffset) return firstPass;
    return new Date(utcGuess.getTime() - secondOffset * 60000);
}
function formatTeeTimeInZone(date, timezone) {
    return date.toLocaleTimeString("en-US", {
        timeZone: timezone,
        hour: "numeric",
        minute: "2-digit",
        timeZoneName: "short"
    });
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/navigation/areaHistory.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "areaBack",
    ()=>areaBack,
    "areaHomes",
    ()=>areaHomes,
    "navigationArea",
    ()=>navigationArea,
    "popArea",
    ()=>popArea,
    "visitArea",
    ()=>visitArea
]);
const areaHomes = {
    website: "/website",
    portal: "/portal",
    scoring: "/portal/scoring",
    admin: "/portal/admin"
};
function navigationArea(path) {
    if (path === "/portal/scoring" || path.startsWith("/portal/scoring/")) return "scoring";
    if (path === "/portal/admin" || path.startsWith("/portal/admin/")) return "admin";
    if (path === "/portal" || path.startsWith("/portal/")) return "portal";
    return "website";
}
function visitArea(history, path) {
    const area = navigationArea(path), trail = history[area] ?? [];
    if (trail.at(-1) === path) return history;
    return {
        ...history,
        [area]: [
            ...trail,
            path
        ].slice(-100)
    };
}
function areaBack(history, path) {
    const area = navigationArea(path), trail = history[area] ?? [];
    const previous = trail.at(-1) === path ? trail.at(-2) : trail.at(-1);
    return previous && previous.startsWith("/") && !previous.startsWith("//") && navigationArea(previous) === area ? previous : areaHomes[area];
}
function popArea(history, path) {
    const area = navigationArea(path), trail = history[area] ?? [];
    return {
        ...history,
        [area]: trail.at(-1) === path ? trail.slice(0, -1) : trail
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/navigation/siteBottomNav.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/** Mobile-only floating bottom nav shown across the public site. */ __turbopack_context__.s([
    "SITE_BOTTOM_NAV_CONTENT_CLASS",
    ()=>SITE_BOTTOM_NAV_CONTENT_CLASS,
    "chromePathname",
    ()=>chromePathname,
    "isSiteBottomNavHidden",
    ()=>isSiteBottomNavHidden,
    "siteBottomNavTabActive",
    ()=>siteBottomNavTabActive,
    "siteBottomNavTabHref",
    ()=>siteBottomNavTabHref
]);
const SITE_BOTTOM_NAV_CONTENT_CLASS = "pb-[calc(5.75rem+env(safe-area-inset-bottom))] lg:pb-0";
const ORGANIZER_TOURNAMENT = /^\/tournaments\/[^/]+\/\d+/;
function isSiteBottomNavHidden(pathname) {
    if (pathname === "/dev/tournament/settings") return true;
    if (pathname === "/new-user" || pathname === "/login" || pathname.startsWith("/login/") || pathname === "/signup") return true;
    if (pathname.startsWith("/broadcast")) return true;
    if (pathname === "/portal/admin/scoring-preview/mobile") return true;
    if (pathname === "/t" || pathname.startsWith("/t/")) return true;
    if (pathname.startsWith("/admin/")) return true;
    if (pathname.startsWith("/play/") || pathname === "/dev/play" || pathname.startsWith("/dev/play/")) return true;
    if (pathname === "/tournaments" || pathname === "/tournaments/new" || pathname === "/tournaments/request-access") return true;
    if (ORGANIZER_TOURNAMENT.test(pathname)) return true;
    return false;
}
/** The dev profile preview's screens wear the same chrome (header, background) as the real screens they preview. */ const DEV_PROFILE_PREVIEW = {
    "/dev/profile": "/profile",
    "/dev/profile/settings": "/settings",
    "/dev/profile/edit": "/profile/edit"
};
function chromePathname(pathname) {
    return DEV_PROFILE_PREVIEW[pathname] ?? pathname;
}
function siteBottomNavTabHref(pathname, href) {
    return href === "/profile" && (pathname === "/dev/profile" || pathname.startsWith("/dev/profile/")) ? "/dev/profile" : href;
}
function siteBottomNavTabActive(pathname, href) {
    // Tourneys stays lit on its My Tournaments list and the Create Tournament page too.
    if (href === "/tournaments/join") {
        return pathname === "/tournaments/join" || pathname.startsWith("/tournaments/join/") || pathname === "/tournaments/mine" || pathname === "/tournaments/create";
    }
    // Profile stays lit on the account screens (e.g. the post-login /account/choose), Settings, and the local dev profile preview.
    if (href === "/profile") {
        return pathname === "/profile" || pathname.startsWith("/profile/") || pathname.startsWith("/account") || pathname === "/settings" || pathname === "/dev/profile" || pathname.startsWith("/dev/profile/");
    }
    // Play is the home page; it stays lit on The Maroon's category sub-pages too.
    if (href === "/") {
        return pathname === "/" || pathname.startsWith("/the-maroon/");
    }
    // Golf Trips stays lit across the trip flow, including the local dev preview used for the mobile mock.
    if (href === "/golf-trips") {
        return pathname === "/golf-trips" || pathname.startsWith("/golf-trips/") || pathname === "/dev/tournament" || pathname.startsWith("/dev/tournament/");
    }
    return pathname === href || pathname.startsWith(`${href}/`);
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/courseShortName.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/golfTripNavigation.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/momentumCopy.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/playerRoundsPrivacy.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/teamColors.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
const TEAM_COLORS = PALETTE.map(_c = ([id, name, base])=>{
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
_c1 = TEAM_COLORS;
function teamColor(id) {
    return TEAM_COLORS.find((color)=>color.id === id);
}
var _c, _c1;
__turbopack_context__.k.register(_c, "TEAM_COLORS$PALETTE.map");
__turbopack_context__.k.register(_c1, "TEAM_COLORS");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/tournamentHome.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/profile/myProfile.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$stats$2f$careerColumns$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/stats/careerColumns.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/index.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/index.ts [app-client] (ecmascript)");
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
const onRoster = (names, playerSlug)=>names.some((name)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getPlayerSlug"])(name) === playerSlug);
function legacyMaroonYears(playerSlug, tournaments = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["pastTournaments"]) {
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
        columns: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$stats$2f$careerColumns$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CAREER_STAT_COLUMNS"].map((c)=>c.label),
        rows: played.map((y)=>({
                year: y.year,
                event: STATS_EVENT,
                values: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$stats$2f$careerColumns$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CAREER_STAT_COLUMNS"].map((c)=>c.value(y.stats))
            })),
        totals: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$stats$2f$careerColumns$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CAREER_STAT_COLUMNS"].map((c)=>c.total?.(played.map((y)=>y.stats)) ?? null),
        played
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/profile/profileReadModel.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/whs.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRoundsPrivacy$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/playerRoundsPrivacy.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$tournamentHome$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/tournamentHome.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$myProfile$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/myProfile.ts [app-client] (ecmascript)");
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
                href: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$tournamentHome$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["playPath"])(slug, row.year)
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
        handicapIndex: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["calculateHandicapIndex"])(counting.slice(0, 20)),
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
        const name = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$myProfile$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["profileDisplayName"])({
            displayName: subject.displayName,
            username: subject.username
        });
        return {
            isOwner,
            access,
            identity: {
                displayName: name,
                username: subject.username,
                initials: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$myProfile$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["initialsFor"])(name),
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
    const name = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$myProfile$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["profileDisplayName"])({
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
            initials: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$myProfile$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["initialsFor"])(name),
            memberSince: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$myProfile$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["memberSinceLabel"])(subject.createdAt),
            avatarSrc: subject.avatarUrl ?? null,
            bio: subject.bio?.trim() || null,
            canEditBio: isOwner,
            roundsVisibility: subject.roundsVisibility ?? __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRoundsPrivacy$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["DEFAULT_ROUNDS_VISIBILITY"]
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/useAccountSession.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "signOutAccount",
    ()=>signOutAccount,
    "useAccountSession",
    ()=>useAccountSession
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
"use client";
;
function useAccountSession() {
    _s();
    const [session, setSession] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "useAccountSession.useEffect": ()=>{
            let cancelled = false;
            async function sync() {
                try {
                    const res = await fetch("/api/account/me", {
                        cache: "no-store"
                    });
                    if (!res.ok) return;
                    const data = await res.json();
                    if (!cancelled) setSession(data.session);
                } catch  {
                // Network hiccup — leave the last known session in place rather than
                // flashing to signed-out.
                }
            }
            void sync();
            window.addEventListener("mm:session-changed", sync);
            return ({
                "useAccountSession.useEffect": ()=>{
                    cancelled = true;
                    window.removeEventListener("mm:session-changed", sync);
                }
            })["useAccountSession.useEffect"];
        }
    }["useAccountSession.useEffect"], []);
    return session;
}
_s(useAccountSession, "my2JknXsLNPscnT9b+5uRmb6O9A=");
async function signOutAccount() {
    let endpoint;
    if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.getRegistration('/').catch(()=>undefined);
        endpoint = (await registration?.pushManager.getSubscription().catch(()=>null))?.endpoint;
    }
    const res = await fetch("/api/auth/signout", {
        method: "POST",
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            endpoint
        })
    });
    if (!res.ok) throw new Error(`Sign out failed (${res.status})`);
    // Deliberately a full load, not router.push: nothing from the signed-in session survives.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/");
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/website/settings.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
]);

//# sourceMappingURL=_1qf8bzh._.js.map