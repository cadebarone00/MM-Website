(globalThis["TURBOPACK"] || (globalThis["TURBOPACK"] = [])).push([typeof document === "object" ? document.currentScript : undefined,
"[project]/components/ColorSchemeSync.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ColorSchemeSync",
    ()=>ColorSchemeSync,
    "savedScheme",
    ()=>savedScheme,
    "syncColorScheme",
    ()=>syncColorScheme
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$theme$2f$colorSchemes$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/theme/colorSchemes.ts [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
"use client";
;
;
const savedScheme = ()=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$theme$2f$colorSchemes$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["colorScheme"])(document.cookie.split("; ").find((c)=>c.startsWith(`${__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$theme$2f$colorSchemes$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SCHEME_COOKIE"]}=`))?.split("=")[1]);
async function syncColorScheme() {
    const body = await fetch("/api/account/preferences", {
        cache: "no-store"
    }).then((r)=>r.json()).catch(()=>null);
    if (body?.ok) (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$theme$2f$colorSchemes$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["applyScheme"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$theme$2f$colorSchemes$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["colorScheme"])(body.colorScheme));
}
function ColorSchemeSync() {
    _s();
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "ColorSchemeSync.useEffect": ()=>{
            void syncColorScheme();
        }
    }["ColorSchemeSync.useEffect"], []);
    return null;
}
_s(ColorSchemeSync, "OD7bBpZva5O2jO+Puf00hKivP7c=");
_c = ColorSchemeSync;
var _c;
__turbopack_context__.k.register(_c, "ColorSchemeSync");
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
"[project]/components/dev/SimulatorBridge.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SimulatorBridge",
    ()=>SimulatorBridge,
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
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/dev/SimulatorKeyboard.tsx [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature(), _s1 = __turbopack_context__.k.signature(), _s2 = __turbopack_context__.k.signature();
"use client";
;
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
                    // A page can carry a query (/dev/round?game=wolf): go there unless this phone is already on it, then add simulator=1.
                    const target = new URL(event.data.path, window.location.origin), here = new URLSearchParams(window.location.search);
                    if (window.location.pathname !== target.pathname || [
                        ...target.searchParams
                    ].some({
                        "SimulatorBridge.useEffect.receive": ([key, value])=>here.get(key) !== value
                    }["SimulatorBridge.useEffect.receive"])) {
                        target.searchParams.set("simulator", "1");
                        router.push(`${target.pathname}${target.search}`);
                    }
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
            children: [
                children,
                config && config.state.keyboard && config.state.keyboard !== "off" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SimulatorKeyboard"], {
                    kind: config.state.keyboard
                }, void 0, false, {
                    fileName: "[project]/components/dev/SimulatorBridge.tsx",
                    lineNumber: 63,
                    columnNumber: 76
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/components/dev/SimulatorBridge.tsx",
            lineNumber: 62,
            columnNumber: 52
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/dev/SimulatorBridge.tsx",
        lineNumber: 62,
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
var _c;
__turbopack_context__.k.register(_c, "SimulatorBridge");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/dev/SimulatorKeyboard.module.css [app-client] (css module)", ((__turbopack_context__) => {

__turbopack_context__.v({
  "android": "SimulatorKeyboard-module__usjkTG__android",
  "androidBottom": "SimulatorKeyboard-module__usjkTG__androidBottom",
  "dim": "SimulatorKeyboard-module__usjkTG__dim",
  "home": "SimulatorKeyboard-module__usjkTG__home",
  "homePill": "SimulatorKeyboard-module__usjkTG__homePill",
  "ios": "SimulatorKeyboard-module__usjkTG__ios",
  "iosBottom": "SimulatorKeyboard-module__usjkTG__iosBottom",
  "key": "SimulatorKeyboard-module__usjkTG__key",
  "keyboard": "SimulatorKeyboard-module__usjkTG__keyboard",
  "mod": "SimulatorKeyboard-module__usjkTG__mod",
  "on": "SimulatorKeyboard-module__usjkTG__on",
  "pad": "SimulatorKeyboard-module__usjkTG__pad",
  "padKey": "SimulatorKeyboard-module__usjkTG__padKey",
  "primary": "SimulatorKeyboard-module__usjkTG__primary",
  "row": "SimulatorKeyboard-module__usjkTG__row",
  "rows": "SimulatorKeyboard-module__usjkTG__rows",
  "space": "SimulatorKeyboard-module__usjkTG__space",
  "suggest": "SimulatorKeyboard-module__usjkTG__suggest",
  "suggestNote": "SimulatorKeyboard-module__usjkTG__suggestNote",
  "up": "SimulatorKeyboard-module__usjkTG__up",
  "wide": "SimulatorKeyboard-module__usjkTG__wide",
});
}),
"[project]/components/dev/SimulatorKeyboard.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SimulatorKeyboard",
    ()=>SimulatorKeyboard
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/components/dev/SimulatorKeyboard.module.css [app-client] (css module)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
const TEXT_TYPES = new Set([
    "",
    "text",
    "search",
    "email",
    "password",
    "tel",
    "number",
    "url"
]);
const HEIGHT = {
    ios: 336,
    android: 312
};
function editable(el) {
    if (el instanceof HTMLTextAreaElement) return el.readOnly || el.disabled ? null : el;
    if (el instanceof HTMLInputElement && TEXT_TYPES.has(el.type) && !el.readOnly && !el.disabled) return el;
    return null;
}
function padFor(field) {
    const mode = field.getAttribute("inputmode") ?? "";
    if (field instanceof HTMLInputElement && field.type === "tel" || mode === "tel") return "phone";
    if (field instanceof HTMLInputElement && field.type === "number" || mode === "numeric" || mode === "decimal") return "number";
    return "letters";
}
/** What the return key says (iOS) / which icon it shows (Android), from enterkeyhint or the field type. */ function returnKey(field) {
    const hint = field.getAttribute("enterkeyhint");
    if (hint === "search" || hint === "go" || hint === "next" || hint === "done" || hint === "send") return hint;
    if (field instanceof HTMLInputElement && field.type === "search") return "search";
    return field instanceof HTMLTextAreaElement ? "return" : "done";
}
/** Types into a React-controlled field the way a real keystroke does (native setter + input event). */ function setValue(field, value) {
    const proto = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(field, value);
    field.dispatchEvent(new Event("input", {
        bubbles: true
    }));
}
function caret(field) {
    try {
        if (field.selectionStart !== null && field.selectionEnd !== null) return [
            field.selectionStart,
            field.selectionEnd
        ];
    } catch  {}
    return [
        field.value.length,
        field.value.length
    ];
}
function insert(field, text) {
    const [start, end] = caret(field);
    const next = field.value.slice(0, start) + text + field.value.slice(end);
    if (field.maxLength > 0 && next.length > field.maxLength) return;
    setValue(field, next);
    try {
        field.setSelectionRange(start + text.length, start + text.length);
    } catch  {}
}
function backspace(field) {
    const [start, end] = caret(field);
    if (start === end && start === 0) return;
    const from = start === end ? start - 1 : start;
    setValue(field, field.value.slice(0, from) + field.value.slice(end));
    try {
        field.setSelectionRange(from, from);
    } catch  {}
}
function pressReturn(field) {
    if (field instanceof HTMLTextAreaElement) {
        insert(field, "\n");
        return;
    }
    const enter = new KeyboardEvent("keydown", {
        key: "Enter",
        code: "Enter",
        bubbles: true,
        cancelable: true
    });
    const go = field.dispatchEvent(enter);
    if (go && field.form) field.form.requestSubmit();
    field.blur();
}
const ROWS = [
    "qwertyuiop",
    "asdfghjkl",
    "zxcvbnm"
];
const SYMBOLS = [
    "1234567890",
    "-/:;()$&@\"",
    ".,?!'"
];
const PAD = [
    [
        "1",
        "2",
        "3"
    ],
    [
        "4",
        "5",
        "6"
    ],
    [
        "7",
        "8",
        "9"
    ]
];
const PAD_LETTERS = {
    2: "ABC",
    3: "DEF",
    4: "GHI",
    5: "JKL",
    6: "MNO",
    7: "PQRS",
    8: "TUV",
    9: "WXYZ"
};
function SimulatorKeyboard({ kind }) {
    _s();
    const [field, setField] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const [layout, setLayout] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])("letters");
    const [shift, setShift] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [, setTick] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(0);
    const height = HEIGHT[kind];
    // Follow focus: a text field gets the keyboard; anything else (or nothing) hides it.
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "SimulatorKeyboard.useEffect": ()=>{
            let hideTimer = 0;
            const onFocusIn = {
                "SimulatorKeyboard.useEffect.onFocusIn": (event)=>{
                    const next = editable(event.target);
                    window.clearTimeout(hideTimer);
                    if (!next) {
                        setField(null);
                        return;
                    }
                    setField(next);
                    setLayout(padFor(next));
                    setShift(next.value.length === 0 && padFor(next) === "letters" && !(next instanceof HTMLInputElement && [
                        "email",
                        "url",
                        "password",
                        "search"
                    ].includes(next.type)));
                }
            }["SimulatorKeyboard.useEffect.onFocusIn"];
            const onFocusOut = {
                "SimulatorKeyboard.useEffect.onFocusOut": ()=>{
                    hideTimer = window.setTimeout({
                        "SimulatorKeyboard.useEffect.onFocusOut": ()=>{
                            if (!editable(document.activeElement)) setField(null);
                        }
                    }["SimulatorKeyboard.useEffect.onFocusOut"], 60);
                }
            }["SimulatorKeyboard.useEffect.onFocusOut"];
            const onInput = {
                "SimulatorKeyboard.useEffect.onInput": ()=>setTick({
                        "SimulatorKeyboard.useEffect.onInput": (n)=>n + 1
                    }["SimulatorKeyboard.useEffect.onInput"])
            }["SimulatorKeyboard.useEffect.onInput"];
            document.addEventListener("focusin", onFocusIn);
            document.addEventListener("focusout", onFocusOut);
            document.addEventListener("input", onInput);
            const initial = editable(document.activeElement);
            if (initial) queueMicrotask({
                "SimulatorKeyboard.useEffect": ()=>{
                    setField(initial);
                    setLayout(padFor(initial));
                }
            }["SimulatorKeyboard.useEffect"]);
            return ({
                "SimulatorKeyboard.useEffect": ()=>{
                    window.clearTimeout(hideTimer);
                    document.removeEventListener("focusin", onFocusIn);
                    document.removeEventListener("focusout", onFocusOut);
                    document.removeEventListener("input", onInput);
                }
            })["SimulatorKeyboard.useEffect"];
        }
    }["SimulatorKeyboard.useEffect"], []);
    // While it's up the page can scroll the field above it (like a real phone), and the field is brought into view.
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "SimulatorKeyboard.useEffect": ()=>{
            if (!field) return;
            const before = document.body.style.paddingBottom;
            document.body.style.paddingBottom = `${height}px`;
            const timer = window.setTimeout({
                "SimulatorKeyboard.useEffect.timer": ()=>{
                    const box = field.getBoundingClientRect();
                    const visible = window.innerHeight - height;
                    if (box.bottom > visible - 12 || box.top < 0) window.scrollBy({
                        top: box.bottom - visible + 24,
                        behavior: "smooth"
                    });
                }
            }["SimulatorKeyboard.useEffect.timer"], 230);
            return ({
                "SimulatorKeyboard.useEffect": ()=>{
                    window.clearTimeout(timer);
                    document.body.style.paddingBottom = before;
                }
            })["SimulatorKeyboard.useEffect"];
        }
    }["SimulatorKeyboard.useEffect"], [
        field,
        height
    ]);
    if (!field) return null;
    const type = field instanceof HTMLInputElement ? field.type : "textarea";
    const email = type === "email" || field.getAttribute("inputmode") === "email";
    const secret = type === "password";
    const ret = returnKey(field);
    // Keys never take focus from the field (pointerdown default prevented), so the caret stays put.
    const key = (label, onPress, className = "", aria)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
            type: "button",
            tabIndex: -1,
            "aria-label": aria,
            className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].key} ${className}`,
            onPointerDown: (e)=>{
                e.preventDefault();
                onPress();
            },
            children: label
        }, void 0, false, {
            fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
            lineNumber: 120,
            columnNumber: 5
        }, this);
    const type1 = (ch)=>{
        insert(field, shift ? ch.toUpperCase() : ch);
        if (shift) setShift(false);
    };
    const word = field.value.split(/\s+/).pop() ?? "";
    const returnLabel = kind === "ios" ? ret === "return" ? "return" : ret : ret === "search" ? "⌕" : ret === "next" ? "→" : ret === "return" ? "↵" : "✓";
    const returnClass = kind === "ios" && ret !== "return" ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].primary : kind === "android" ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].primary : __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].mod;
    const letters = layout === "letters" || layout === "symbols";
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].keyboard} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"][kind]}`,
        style: {
            height
        },
        role: "group",
        "aria-label": `${kind === "ios" ? "iPhone" : "Android"} keyboard (simulator)`,
        onPointerDown: (e)=>e.preventDefault(),
        children: [
            letters && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].suggest,
                "aria-hidden": "true",
                children: secret ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].suggestNote,
                    children: kind === "ios" ? "🔑 Passwords" : "Password"
                }, void 0, false, {
                    fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                    lineNumber: 131,
                    columnNumber: 17
                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        word ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            children: [
                                "“",
                                word,
                                "”"
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                            lineNumber: 132,
                            columnNumber: 21
                        }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {}, void 0, false, {
                            fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                            lineNumber: 132,
                            columnNumber: 57
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].dim,
                            children: word ? `${word}s` : "I"
                        }, void 0, false, {
                            fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                            lineNumber: 132,
                            columnNumber: 66
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].dim,
                            children: word ? `${word}ing` : "The"
                        }, void 0, false, {
                            fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                            lineNumber: 132,
                            columnNumber: 127
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                    lineNumber: 132,
                    columnNumber: 11
                }, this)
            }, void 0, false, {
                fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                lineNumber: 130,
                columnNumber: 17
            }, this),
            letters ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].rows,
                children: [
                    (layout === "letters" ? ROWS : SYMBOLS).map((row, r)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].row,
                            children: [
                                r === 2 && (layout === "letters" ? key("⇧", ()=>setShift((s)=>!s), `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].mod} ${shift ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].on : ""}`, "Shift") : key("#+=", ()=>{}, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].mod, "More symbols")),
                                row.split("").map((ch)=>key(layout === "letters" && shift ? ch.toUpperCase() : ch, ()=>layout === "letters" ? type1(ch) : insert(field, ch), "", ch)),
                                r === 2 && key("⌫", ()=>backspace(field), __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].mod, "Delete")
                            ]
                        }, r, true, {
                            fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                            lineNumber: 136,
                            columnNumber: 64
                        }, this)),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].row,
                        children: [
                            key(layout === "letters" ? kind === "ios" ? "123" : "?123" : "ABC", ()=>setLayout(layout === "letters" ? "symbols" : "letters"), `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].mod} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].wide}`, "Switch keys"),
                            kind === "android" && key(email ? "@" : ",", ()=>insert(field, email ? "@" : ","), __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].mod),
                            kind === "ios" && email && key("@", ()=>insert(field, "@"), __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].mod),
                            key(kind === "ios" ? "space" : "", ()=>insert(field, " "), __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].space, "Space"),
                            (kind === "android" || email) && key(".", ()=>insert(field, "."), __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].mod),
                            key(returnLabel, ()=>pressReturn(field), `${returnClass} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].wide}`, ret)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                        lineNumber: 143,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                lineNumber: 135,
                columnNumber: 16
            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].pad,
                children: [
                    PAD.map((row, r)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].row,
                            children: row.map((d)=>key(/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                            children: d
                                        }, void 0, false, {
                                            fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                                            lineNumber: 152,
                                            columnNumber: 86
                                        }, this),
                                        layout === "phone" && kind === "ios" && PAD_LETTERS[d] && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("small", {
                                            children: PAD_LETTERS[d]
                                        }, void 0, false, {
                                            fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                                            lineNumber: 152,
                                            columnNumber: 155
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                                    lineNumber: 152,
                                    columnNumber: 84
                                }, this), ()=>insert(field, d), __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].padKey, d))
                        }, r, false, {
                            fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                            lineNumber: 152,
                            columnNumber: 28
                        }, this)),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].row,
                        children: [
                            layout === "phone" ? key("+ * #", ()=>insert(field, "+"), `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].padKey} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].mod}`, "Plus") : key(".", ()=>insert(field, "."), `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].padKey} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].mod}`, "Point"),
                            key(/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                children: "0"
                            }, void 0, false, {
                                fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                                lineNumber: 155,
                                columnNumber: 14
                            }, this), ()=>insert(field, "0"), __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].padKey, "0"),
                            key("⌫", ()=>backspace(field), `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].padKey} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].mod}`, "Delete")
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                        lineNumber: 153,
                        columnNumber: 7
                    }, this),
                    kind === "android" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].row,
                        children: key(returnLabel, ()=>pressReturn(field), `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].primary} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].padKey}`, ret)
                    }, void 0, false, {
                        fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                        lineNumber: 158,
                        columnNumber: 30
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                lineNumber: 151,
                columnNumber: 14
            }, this),
            kind === "ios" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].iosBottom,
                "aria-hidden": "true",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        children: "🌐"
                    }, void 0, false, {
                        fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                        lineNumber: 162,
                        columnNumber: 76
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].home
                    }, void 0, false, {
                        fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                        lineNumber: 162,
                        columnNumber: 91
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        children: "🎤"
                    }, void 0, false, {
                        fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                        lineNumber: 162,
                        columnNumber: 123
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                lineNumber: 162,
                columnNumber: 23
            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].androidBottom,
                "aria-hidden": "true",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        children: "▼"
                    }, void 0, false, {
                        fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                        lineNumber: 163,
                        columnNumber: 66
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorKeyboard$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].homePill
                    }, void 0, false, {
                        fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                        lineNumber: 163,
                        columnNumber: 80
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        children: "⌨"
                    }, void 0, false, {
                        fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                        lineNumber: 163,
                        columnNumber: 116
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
                lineNumber: 163,
                columnNumber: 9
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/dev/SimulatorKeyboard.tsx",
        lineNumber: 127,
        columnNumber: 10
    }, this);
}
_s(SimulatorKeyboard, "s4Yu7PJqh+O/iCSDFNm25nPOv/M=");
_c = SimulatorKeyboard;
var _c;
__turbopack_context__.k.register(_c, "SimulatorKeyboard");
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
  "iconWrap": "SiteBottomNav-module__gKakna__iconWrap",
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
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$flag$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Flag$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/flag.mjs [app-client] (ecmascript) <export default as Flag>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$handshake$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Handshake$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/handshake.mjs [app-client] (ecmascript) <export default as Handshake>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$plane$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Plane$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/plane.mjs [app-client] (ecmascript) <export default as Plane>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$user$2d$round$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__UserRound$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/user-round.mjs [app-client] (ecmascript) <export default as UserRound>");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$navigation$2f$siteBottomNav$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/navigation/siteBottomNav.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$profile$2f$FriendRequestBadge$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/profile/FriendRequestBadge.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$RoundInviteBadge$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/platform/RoundInviteBadge.tsx [app-client] (ecmascript)");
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
;
const ICON_SIZE = 26;
const TABS = [
    {
        href: "/",
        label: "Play",
        icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$flag$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Flag$3e$__["Flag"]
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
        href: "/leagues",
        label: "Leagues",
        icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$handshake$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Handshake$3e$__["Handshake"]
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
            // A tab can ask for a bigger icon (none does right now).
            const size = tab.size ?? ICON_SIZE;
            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                href: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$navigation$2f$siteBottomNav$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["siteBottomNavTabHref"])(pathname, tab.href),
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$SiteBottomNav$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].item,
                "aria-current": active ? "page" : undefined,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$SiteBottomNav$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].iconWrap,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Icon, {
                                size: size,
                                style: {
                                    margin: `${(ICON_SIZE - size) / 2}px 0`
                                },
                                "aria-hidden": "true"
                            }, void 0, false, {
                                fileName: "[project]/components/nav/SiteBottomNav.tsx",
                                lineNumber: 41,
                                columnNumber: 47
                            }, this),
                            tab.href === "/profile" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$profile$2f$FriendRequestBadge$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["FriendRequestBadge"], {}, void 0, false, {
                                fileName: "[project]/components/nav/SiteBottomNav.tsx",
                                lineNumber: 41,
                                columnNumber: 166
                            }, this),
                            tab.href === "/" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$RoundInviteBadge$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["RoundInviteBadge"], {}, void 0, false, {
                                fileName: "[project]/components/nav/SiteBottomNav.tsx",
                                lineNumber: 41,
                                columnNumber: 210
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/nav/SiteBottomNav.tsx",
                        lineNumber: 41,
                        columnNumber: 13
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        children: tab.label
                    }, void 0, false, {
                        fileName: "[project]/components/nav/SiteBottomNav.tsx",
                        lineNumber: 42,
                        columnNumber: 13
                    }, this)
                ]
            }, tab.href, true, {
                fileName: "[project]/components/nav/SiteBottomNav.tsx",
                lineNumber: 33,
                columnNumber: 11
            }, this);
        })
    }, void 0, false, {
        fileName: "[project]/components/nav/SiteBottomNav.tsx",
        lineNumber: 26,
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
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$SeasonCatalogProvider$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/SeasonCatalogProvider.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlatformHeader$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/platform/PlatformHeader.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$SiteBottomNav$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/nav/SiteBottomNav.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$navigation$2f$siteBottomNav$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/navigation/siteBottomNav.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$AreaNavigation$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/nav/AreaNavigation.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$RoundExit$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/nav/RoundExit.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorBridge$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/dev/SimulatorBridge.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$PageScrollBackground$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/nav/PageScrollBackground.tsx [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature(), _s1 = __turbopack_context__.k.signature();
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
function SiteChrome({ children, catalog }) {
    _s();
    const pathname = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"])();
    if (pathname.startsWith("/tap-in/")) return children;
    // "/" is the marketing website now (owner 2026-11-28), so it gets no app bar either.
    if ([
        "/",
        "/website",
        "/dev-website",
        "/dashboard",
        "/tap-in",
        "/broadcast"
    ].includes(pathname) || pathname.startsWith("/website/") || pathname.startsWith("/dashboard/")) return children;
    const content = /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "app-camera-buffer",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$AreaNavigation$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["AreaNavigation"], {
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$RoundExit$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["RoundExitProvider"], {
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$PageScrollBackground$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PageScrollBackground"], {}, void 0, false, {
                        fileName: "[project]/components/nav/SiteChrome.tsx",
                        lineNumber: 21,
                        columnNumber: 5
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(AppChrome, {
                        children: children
                    }, void 0, false, {
                        fileName: "[project]/components/nav/SiteChrome.tsx",
                        lineNumber: 21,
                        columnNumber: 29
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/nav/SiteChrome.tsx",
                lineNumber: 20,
                columnNumber: 70
            }, this)
        }, void 0, false, {
            fileName: "[project]/components/nav/SiteChrome.tsx",
            lineNumber: 20,
            columnNumber: 54
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/nav/SiteChrome.tsx",
        lineNumber: 20,
        columnNumber: 19
    }, this);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$SeasonCatalogProvider$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SeasonCatalogProvider"], {
        initial: catalog,
        children: ("TURBOPACK compile-time truthy", 1) ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorBridge$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SimulatorBridge"], {
            children: content
        }, void 0, false, {
            fileName: "[project]/components/nav/SiteChrome.tsx",
            lineNumber: 23,
            columnNumber: 93
        }, this) : "TURBOPACK unreachable"
    }, void 0, false, {
        fileName: "[project]/components/nav/SiteChrome.tsx",
        lineNumber: 23,
        columnNumber: 10
    }, this);
}
_s(SiteChrome, "xbyQPtUVMO7MNj7WjJlpdWqRcTo=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"]
    ];
});
_c = SiteChrome;
function AppChrome({ children }) {
    _s1();
    const rawPathname = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"])();
    const pathname = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$navigation$2f$siteBottomNav$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["chromePathname"])(rawPathname);
    if (pathname === "/dev" || pathname.startsWith("/dev/auth/") || isOnboardingScreen(pathname) || [
        "/new-user",
        "/signup",
        "/login",
        "/dev/gps",
        "/dev/signup-sim",
        "/dev/tv"
    ].includes(pathname) || pathname.startsWith("/dev/live/") || pathname.startsWith("/dev/notifications/") || pathname === "/dev/brand" || pathname.startsWith("/dev/brand/")) return children;
    const hideBottomNav = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$navigation$2f$siteBottomNav$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isSiteBottomNavHidden"])(rawPathname);
    const ownShell = pathname === "/t" || pathname.startsWith("/t/") || pathname === "/tournaments" || pathname.startsWith("/tournaments/") || pathname.startsWith("/admin/") || pathname.startsWith("/play/") || pathname === "/dev/play" || pathname.startsWith("/dev/play/") || pathname.startsWith("/dev/invites/") || pathname.startsWith("/golf-trips/") || pathname === "/dev/tournament" || pathname.startsWith("/dev/tournament/") || pathname.startsWith("/rounds/") || pathname === "/dev/tourney" || pathname.startsWith("/leagues/") || pathname === "/dev/leagues" || pathname === "/profile" || pathname === "/profile/user" || /^\/profile\/[^/]+\/?$/.test(pathname) || pathname === "/settings" || pathname === "/profile/edit" || pathname === "/profile/search" || pathname === "/profile/user-friends" || /^\/profile\/[^/]+\/friends\/?$/.test(pathname);
    const title = pathname === "/" ? "The Maroon" : pathname === "/leagues" ? "Leagues" : pathname === "/settings" ? "Settings" : pathname === "/profile/search" ? "Find Golfers" : pathname === "/profile/friends" ? "Friends" : pathname === "/profile" || pathname.startsWith("/profile/") ? "Profile" : undefined;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: `app-camera-content ${hideBottomNav ? "" : __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$navigation$2f$siteBottomNav$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SITE_BOTTOM_NAV_CONTENT_CLASS"]}`,
                children: [
                    pathname === "/" || pathname === "/golf-trips" || pathname === "/leagues" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "hidden lg:absolute lg:inset-x-0 lg:top-0 lg:z-10 lg:block",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlatformHeader$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PlatformHeader"], {
                            wordmark: false
                        }, void 0, false, {
                            fileName: "[project]/components/nav/SiteChrome.tsx",
                            lineNumber: 41,
                            columnNumber: 159
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/nav/SiteChrome.tsx",
                        lineNumber: 41,
                        columnNumber: 84
                    }, this) : !ownShell && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlatformHeader$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PlatformHeader"], {
                        home: pathname === "/",
                        title: title
                    }, void 0, false, {
                        fileName: "[project]/components/nav/SiteChrome.tsx",
                        lineNumber: 41,
                        columnNumber: 216
                    }, this),
                    children
                ]
            }, void 0, true, {
                fileName: "[project]/components/nav/SiteChrome.tsx",
                lineNumber: 40,
                columnNumber: 5
            }, this),
            !hideBottomNav && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$nav$2f$SiteBottomNav$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SiteBottomNav"], {}, void 0, false, {
                fileName: "[project]/components/nav/SiteChrome.tsx",
                lineNumber: 44,
                columnNumber: 24
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/nav/SiteChrome.tsx",
        lineNumber: 39,
        columnNumber: 10
    }, this);
}
_s1(AppChrome, "ciaK1uenVkXPWTNUc7w7nX7cUEg=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"]
    ];
});
_c1 = AppChrome;
/** The real sign-up / onboarding screens (Pending accounts Phase 6) are full-screen, like their /dev/auth designs. */ const isOnboardingScreen = (pathname)=>pathname === "/start" || pathname.startsWith("/start/") || pathname === "/onboarding" || pathname.startsWith("/onboarding/");
var _c, _c1;
__turbopack_context__.k.register(_c, "SiteChrome");
__turbopack_context__.k.register(_c1, "AppChrome");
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
                                lineNumber: 12,
                                columnNumber: 47
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/components/platform/PlatformHeader.tsx",
                            lineNumber: 12,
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
                                    lineNumber: 14,
                                    columnNumber: 11
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                    href: "/golf-trips",
                                    children: "Golf Trips"
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/PlatformHeader.tsx",
                                    lineNumber: 15,
                                    columnNumber: 11
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                    href: "/tournaments/mine",
                                    children: "My Tournaments"
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/PlatformHeader.tsx",
                                    lineNumber: 16,
                                    columnNumber: 11
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$SignInRequiredLink$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SignInRequiredLink"], {
                                    href: "/tournaments/code/new",
                                    message: "Sign in to create a tournament",
                                    children: "Create Tournament"
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/PlatformHeader.tsx",
                                    lineNumber: 17,
                                    columnNumber: 11
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                    href: "/",
                                    children: "Explore The Maroon"
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/PlatformHeader.tsx",
                                    lineNumber: 18,
                                    columnNumber: 11
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                    href: "/contact",
                                    children: "Contact Us"
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/PlatformHeader.tsx",
                                    lineNumber: 19,
                                    columnNumber: 11
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/platform/PlatformHeader.tsx",
                            lineNumber: 13,
                            columnNumber: 9
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/platform/PlatformHeader.tsx",
                    lineNumber: 11,
                    columnNumber: 7
                }, this),
                title ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlatformEntry$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].pageTitle,
                    children: title
                }, void 0, false, {
                    fileName: "[project]/components/platform/PlatformHeader.tsx",
                    lineNumber: 22,
                    columnNumber: 16
                }, this) : wordmark ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                    href: "/",
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$PlatformEntry$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].wordmark,
                    children: "The Maroon"
                }, void 0, false, {
                    fileName: "[project]/components/platform/PlatformHeader.tsx",
                    lineNumber: 22,
                    columnNumber: 75
                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                    "aria-hidden": "true"
                }, void 0, false, {
                    fileName: "[project]/components/platform/PlatformHeader.tsx",
                    lineNumber: 22,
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
                        lineNumber: 23,
                        columnNumber: 82
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/components/platform/PlatformHeader.tsx",
                    lineNumber: 23,
                    columnNumber: 7
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/components/platform/PlatformHeader.tsx",
            lineNumber: 10,
            columnNumber: 5
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/platform/PlatformHeader.tsx",
        lineNumber: 9,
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
"[project]/components/platform/RoundInviteBadge.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "RoundInviteBadge",
    ()=>RoundInviteBadge
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$profile$2f$FriendRequestBadge$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/components/profile/FriendRequestBadge.module.css [app-client] (css module)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
function RoundInviteBadge({ className }) {
    _s();
    const [count, setCount] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(0);
    const pathname = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"])();
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "RoundInviteBadge.useEffect": ()=>{
            let live = true;
            const check = {
                "RoundInviteBadge.useEffect.check": ()=>fetch("/api/rounds/invites", {
                        cache: "no-store"
                    }).then({
                        "RoundInviteBadge.useEffect.check": (r)=>r.json()
                    }["RoundInviteBadge.useEffect.check"]).then({
                        "RoundInviteBadge.useEffect.check": (body)=>{
                            if (live) setCount(body.invites?.length ?? 0);
                        }
                    }["RoundInviteBadge.useEffect.check"]).catch({
                        "RoundInviteBadge.useEffect.check": ()=>{}
                    }["RoundInviteBadge.useEffect.check"])
            }["RoundInviteBadge.useEffect.check"];
            void check();
            const timer = window.setInterval({
                "RoundInviteBadge.useEffect.timer": ()=>{
                    if (document.visibilityState === "visible") void check();
                }
            }["RoundInviteBadge.useEffect.timer"], 60000);
            return ({
                "RoundInviteBadge.useEffect": ()=>{
                    live = false;
                    window.clearInterval(timer);
                }
            })["RoundInviteBadge.useEffect"];
        }
    }["RoundInviteBadge.useEffect"], [
        pathname
    ]);
    if (!count) return null;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
        className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$profile$2f$FriendRequestBadge$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].badge} ${className ?? ""}`,
        "aria-label": `${count} round ${count === 1 ? "invite" : "invites"}`,
        children: count > 9 ? "9+" : count
    }, void 0, false, {
        fileName: "[project]/components/platform/RoundInviteBadge.tsx",
        lineNumber: 23,
        columnNumber: 10
    }, this);
}
_s(RoundInviteBadge, "zFUs2XYlxpEaxGgXHZYk5P9dSOU=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"]
    ];
});
_c = RoundInviteBadge;
var _c;
__turbopack_context__.k.register(_c, "RoundInviteBadge");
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$signInWall$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/signInWall.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$SignInRequiredLink$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/components/platform/SignInRequiredLink.module.css [app-client] (css module)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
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
        if (signedIn !== false || (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$signInWall$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["skipSignInWall"])()) return;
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
                lineNumber: 43,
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
                        lineNumber: 46,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                        href: "/login",
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$SignInRequiredLink$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].signIn,
                        children: "Sign in"
                    }, void 0, false, {
                        fileName: "[project]/components/platform/SignInRequiredLink.tsx",
                        lineNumber: 47,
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
                            lineNumber: 48,
                            columnNumber: 108
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/platform/SignInRequiredLink.tsx",
                        lineNumber: 48,
                        columnNumber: 9
                    }, this)
                ]
            }, toastKey, true, {
                fileName: "[project]/components/platform/SignInRequiredLink.tsx",
                lineNumber: 45,
                columnNumber: 7
            }, this), document.body)
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/SignInRequiredLink.tsx",
        lineNumber: 42,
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
"[project]/components/profile/FriendRequestBadge.module.css [app-client] (css module)", ((__turbopack_context__) => {

__turbopack_context__.v({
  "badge": "FriendRequestBadge-module__VC_SvG__badge",
});
}),
"[project]/components/profile/FriendRequestBadge.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "FriendRequestBadge",
    ()=>FriendRequestBadge
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$profile$2f$FriendRequestBadge$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/components/profile/FriendRequestBadge.module.css [app-client] (css module)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
function FriendRequestBadge({ className }) {
    _s();
    const [count, setCount] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(0);
    const pathname = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"])();
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "FriendRequestBadge.useEffect": ()=>{
            let live = true;
            const check = {
                "FriendRequestBadge.useEffect.check": ()=>fetch("/api/profile/friends", {
                        cache: "no-store"
                    }).then({
                        "FriendRequestBadge.useEffect.check": (r)=>r.json()
                    }["FriendRequestBadge.useEffect.check"]).then({
                        "FriendRequestBadge.useEffect.check": (body)=>{
                            if (live) setCount(body.count ?? 0);
                        }
                    }["FriendRequestBadge.useEffect.check"]).catch({
                        "FriendRequestBadge.useEffect.check": ()=>{}
                    }["FriendRequestBadge.useEffect.check"])
            }["FriendRequestBadge.useEffect.check"];
            void check();
            const timer = window.setInterval({
                "FriendRequestBadge.useEffect.timer": ()=>{
                    if (document.visibilityState === "visible") void check();
                }
            }["FriendRequestBadge.useEffect.timer"], 60000);
            return ({
                "FriendRequestBadge.useEffect": ()=>{
                    live = false;
                    window.clearInterval(timer);
                }
            })["FriendRequestBadge.useEffect"];
        }
    }["FriendRequestBadge.useEffect"], [
        pathname
    ]);
    if (!count) return null;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
        className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$profile$2f$FriendRequestBadge$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].badge} ${className ?? ""}`,
        "aria-label": `${count} friend ${count === 1 ? "request" : "requests"}`,
        children: count > 9 ? "9+" : count
    }, void 0, false, {
        fileName: "[project]/components/profile/FriendRequestBadge.tsx",
        lineNumber: 23,
        columnNumber: 10
    }, this);
}
_s(FriendRequestBadge, "zFUs2XYlxpEaxGgXHZYk5P9dSOU=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"]
    ];
});
_c = FriendRequestBadge;
var _c;
__turbopack_context__.k.register(_c, "FriendRequestBadge");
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
"[project]/lib/dev/draftSim.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/teamDraft.ts [app-client] (ecmascript)");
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
        const size = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["teamDraftSize"])(s.teamDraftType);
        const teams = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["teamDraftTeamCount"])(s.teamDraftType, s.teamDraftPlayers);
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
            const team = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["teamDraftTurn"])(s.teamDraftOrder, counts, start, size ?? Infinity);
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
                when: date ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["draftWhenLabel"])(date, time) : "Draft date not set yet",
                locked: s.matchSelLocked
            }
        ]
    };
}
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
"[project]/lib/dev/homeSections.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/dev/livePreviews.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/dev/mockDraft.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraftPicks$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/teamDraftPicks.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/teamDraft.ts [app-client] (ecmascript)");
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
const MOCK_DRAFT_PRESET_IDS = MOCK_DRAFT_PRESETS.map(_c = (preset)=>preset.id);
_c1 = MOCK_DRAFT_PRESET_IDS;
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
    const teams = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraftPicks$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["draftBoardFor"])(members, {}, settings, []).teamCount;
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
    return viewer === "player" ? `Player (${name})` : `Team ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["teamLetter"])(Number(viewer.slice(8)))} captain (${name})`;
}
function mockViewers(store) {
    const teams = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraftPicks$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["draftBoardFor"])(store.members, store.captains, store.settings, []).teamCount;
    return [
        "organizer",
        ...Array.from({
            length: teams
        }, (_, team)=>`captain-${team}`),
        "player"
    ];
}
const boardOf = (store)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraftPicks$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["draftBoardFor"])(store.members, store.captains, store.settings, store.draft.picks);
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
    const captains = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraftPicks$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["draftCaptainsFor"])(store.captains, store.members, boardOf(store).teamCount);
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
    const error = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraftPicks$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["draftPickError"])(board, store.captains, store.members, {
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
        text: `Drafted ${nameOf(store, player)} → Team ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["teamLetter"])(board.turn)}`,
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
            submittedTeams: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraftPicks$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["draftTeamsAsSetup"])(board, store.members),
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
        const before = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraftPicks$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["draftBoardFor"])(store.members, store.captains, store.settings, store.draft.picks.slice(0, index));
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
    if (board.missingCaptains.length) return `Team ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["teamLetter"])(board.missingCaptains[0])} has no captain. As the Organizer, try Start team draft (or press "Try a wrong move") — it should be refused.`;
    if (!store.draft.startedAt) return viewer === "organizer" ? "You're the Organizer. Tap Start team draft in the phone. (Optional first: press \"Try a wrong move\" — an early pick should be refused.)" : `You're ${label}: you should see "Waiting for the organizer to start the draft" and no Draft buttons. Switch to Organizer to start.`;
    const { onClock } = mockTurn(store);
    const clockLabel = mockViewerLabel(store, onClock);
    if (viewer === onClock) return `You're on the clock (Team ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["teamLetter"])(board.turn)}). Open Players in the phone and tap Draft on anyone.`;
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
var _c, _c1;
__turbopack_context__.k.register(_c, "MOCK_DRAFT_PRESET_IDS$MOCK_DRAFT_PRESETS.map");
__turbopack_context__.k.register(_c1, "MOCK_DRAFT_PRESET_IDS");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/dev/mockMatchSelection.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchSelection$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/matchSelection.ts [app-client] (ecmascript)");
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
const MOCK_MATCH_PRESET_IDS = MOCK_MATCH_PRESETS.map(_c = (preset)=>preset.id);
_c1 = MOCK_MATCH_PRESET_IDS;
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
        const { state, events } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchSelection$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["catchUpSelection"])(item.round, store.rosters, item.state, now(store), random);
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
        body: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchSelection$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["selectionResponse"])({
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
    const result = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchSelection$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["applySelection"])(item.round, next.rosters, item.state, matchViewer(next, viewer), input, now(next), options.random);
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
        text: `All matches set — saved: ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchSelection$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["selectionResults"])(item.round, result.state).map((m, i)=>`M${i + 1} ${m.a.map((id)=>nameOf(next, id)).join("+")} v ${m.b.map((id)=>nameOf(next, id)).join("+")}`).join(" · ")}`,
        ok: true
    });
    // The check "the other team can't see unsubmitted / unlocked picks": look at it from the other captain's side.
    const hiddenNow = (result.state?.spots ?? []).filter((spot)=>!spot.submitted);
    if (hiddenNow.length && hiddenNow.every((spot)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchSelection$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["visibleSpots"])(result.state, matchViewer(next, spot.team === 0 ? "captain-1" : "captain-0")).some((v)=>v.match === spot.match && v.team === spot.team && v.slot === spot.slot && v.hidden))) next = {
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
        const turn = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchSelection$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["responseTurn"])(item.round, state.spots);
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
        const turn = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchSelection$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["responseTurn"])(item.round, state.spots);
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
        const turn = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$matchSelection$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["responseTurn"])(item.round, state.spots);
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
var _c, _c1;
__turbopack_context__.k.register(_c, "MOCK_MATCH_PRESET_IDS$MOCK_MATCH_PRESETS.map");
__turbopack_context__.k.register(_c1, "MOCK_MATCH_PRESET_IDS");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/dev/mockPeople.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfile$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleProfile.ts [app-client] (ecmascript)");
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
        ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfile$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["DEFAULT_SAMPLE_PROFILE"],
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
const mockPersonFriends = (person)=>__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfile$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SAMPLE_GOLFERS"].filter((golfer)=>person.friends.includes(golfer.username));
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
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamColors$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/teamColors.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$courseShortName$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/courseShortName.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$notifications$2f$catalog$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/notifications/catalog.ts [app-client] (ecmascript)");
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
const NOTIFICATION_TYPE_CHOICES = [
    "mixed",
    ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$notifications$2f$catalog$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["NOTIFICATION_CATALOG"].map((entry)=>entry.kind)
];
const NOTIFICATION_WORDINGS = [
    1,
    2,
    3
];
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
    "SAMPLE_GOLFERS",
    ()=>SAMPLE_GOLFERS,
    "sampleGolfer",
    ()=>sampleGolfer,
    "sampleProfileReadModel",
    ()=>sampleProfileReadModel
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$preferences$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/preferences.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileReadModel$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/profileReadModel.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfileRounds$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleProfileRounds.ts [app-client] (ecmascript)");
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
    preferences: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$preferences$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["DEFAULT_PREFERENCES"],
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
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileReadModel$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["buildProfileReadModel"])(ME, subject, {
            history: HISTORY,
            rounds: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfileRounds$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["sampleProfileRounds"])(count, skill, 31 + SAMPLE_GOLFERS.indexOf(other)),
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
    const rounds = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfileRounds$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["sampleProfileRounds"])(ROUNDS[preview], 0, 7);
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileReadModel$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["buildProfileReadModel"])(ME, subject, {
        history,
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/dev/sampleRoundGames.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/roundGames.ts [app-client] (ecmascript)");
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
    const def = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["gameDef"])(id);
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
    const sizes = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["gameDef"])(id).players;
    return sizes.includes(4) ? 4 : sizes[0];
};
const samplePlayersFor = (id, asked)=>asked && (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["gameDef"])(id).players.includes(asked) ? asked : defaultSamplePlayers(id);
/** The extra pick each played hole needs (Wolf partner, Daytona spots, Bingo Bango Bongo, Snake), varied hole to hole. */ function holePick(id, h, n) {
    if (id === "wolf") {
        const wolf = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["wolfFor"])(h, [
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
    const def = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["gameDef"])(o.game), offers = roundSampleOptionsFor(o.game);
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
const SAMPLE_GAME_SIZES = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GAMES"].flatMap(_c = (g)=>g.players.map((players)=>({
            game: g.id,
            players
        })));
_c1 = SAMPLE_GAME_SIZES;
var _c, _c1;
__turbopack_context__.k.register(_c, "SAMPLE_GAME_SIZES$GAMES.flatMap");
__turbopack_context__.k.register(_c1, "SAMPLE_GAME_SIZES");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/dev/sampleTourney.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/dev/sampleWidget.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleNotifications.ts [app-client] (ecmascript)");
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
const WIDGET_SAMPLE_NOW = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SAMPLE_LOCAL_NOW"];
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
            ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SAMPLE_TEAM_STEPS"].live,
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
            updatedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["minutesAgo"])(2)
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/dev/signInWall.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * DEV ONLY: on the local dev server (localhost), pages that normally bounce a signed-out visitor to Sign in /
 * Create an Account open in their signed-out state instead. Always false in a production build.
 */ __turbopack_context__.s([
    "skipSignInWall",
    ()=>skipSignInWall
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = /*#__PURE__*/ __turbopack_context__.i("[project]/node_modules/next/dist/build/polyfills/process.js [app-client] (ecmascript)");
const skipSignInWall = ()=>("TURBOPACK compile-time value", "development") === "development";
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$tripScenario$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/tripScenario.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleTourney$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleTourney.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$livePreviews$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/livePreviews.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleRoundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleRoundGames.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/roundGames.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$liveTv$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/liveTv.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripNavigation$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/golfTripNavigation.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$devAccounts$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/devAccounts.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfile$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleProfile.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$mockPeople$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/mockPeople.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleWidget$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleWidget.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$notifications$2f$widgetDesign$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/notifications/widgetDesign.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleNotifications.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$highlightScenarios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/highlightScenarios.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$draftSim$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/draftSim.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$mockDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/mockDraft.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$mockMatchSelection$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/mockMatchSelection.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$homeSections$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/homeSections.ts [app-client] (ecmascript)");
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
    // A plain query is allowed too (/dev/round?game=wolf).
    return typeof path === "string" && /^\/[a-zA-Z0-9/_-]*(\?[a-zA-Z0-9=&_-]*)?$/.test(path) && !path.startsWith("//") && path !== "/dev";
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
    if (state.viewAs !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$devAccounts$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["DEV_ACCOUNTS"].some((account)=>account.id === state.viewAs)) return null;
    if (typeof state.format !== "string" || state.format.length > 32) return null;
    if (state.seed !== undefined && (typeof state.seed !== "number" || !Number.isSafeInteger(state.seed) || state.seed < 1 || state.seed > 2 ** 31)) return null;
    if (state.competitionSetup !== undefined && !COMPETITION_SETUPS.some(([id])=>id === state.competitionSetup)) return null;
    if (state.profilePreview !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfile$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PROFILE_PREVIEWS"].includes(state.profilePreview)) return null;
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
    if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$draftSim$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["validDraftSim"])(state)) return null;
    if (state.mockDraft !== undefined && state.mockDraft !== "off" && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$mockDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["MOCK_DRAFT_PRESET_IDS"].includes(state.mockDraft)) return null;
    if (state.mockDraftViewer !== undefined && !(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$mockDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["validMockViewer"])(state.mockDraftViewer)) return null;
    if (state.mockMatch !== undefined && state.mockMatch !== "off" && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$mockMatchSelection$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["MOCK_MATCH_PRESET_IDS"].includes(state.mockMatch)) return null;
    if (state.mockMatchViewer !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$mockMatchSelection$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["MATCH_SEL_VIEWERS"].includes(state.mockMatchViewer)) return null;
    if (state.notificationPreview !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ALL_NOTIFICATION_PREVIEWS"].includes(String(state.notificationPreview))) return null;
    if (state.notificationType !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["NOTIFICATION_TYPE_CHOICES"].includes(state.notificationType)) return null;
    if (state.notificationWording !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleNotifications$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["NOTIFICATION_WORDINGS"].includes(state.notificationWording)) return null;
    if (state.wallpaper !== undefined && ![
        "default",
        "dark",
        "light"
    ].includes(String(state.wallpaper))) return null;
    if (state.widgetSize !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleWidget$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["WIDGET_SIZES"].includes(state.widgetSize)) return null;
    if (state.widgetState !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleWidget$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["WIDGET_STATES"].includes(state.widgetState)) return null;
    if (state.widgetPhone !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleWidget$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["WIDGET_PHONES"].includes(state.widgetPhone)) return null;
    if (state.widgetIphone !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$notifications$2f$widgetDesign$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["WIDGET_IPHONES"].includes(state.widgetIphone)) return null;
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
    if (state.tourneyPreview !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleTourney$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["TOURNEY_PREVIEWS"].includes(state.tourneyPreview)) return null;
    if (state.livePreview !== undefined && !(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$livePreviews$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isLivePreview"])(state.livePreview)) return null;
    if (state.liveSurface !== undefined && !(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$livePreviews$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isLiveSurface"])(state.liveSurface)) return null;
    if (state.tvPhase !== undefined && !(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$liveTv$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isTvPhase"])(state.tvPhase)) return null;
    if (state.tvKind !== undefined && !(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$livePreviews$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isTvKind"])(state.tvKind)) return null;
    if (state.tvTeams !== undefined && !(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$livePreviews$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isTvTeams"])(state.tvTeams)) return null;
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
    if (state.tvGroup !== undefined && !(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$livePreviews$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isTvGroup"])(state.tvGroup)) return null;
    if (state.mockPerson !== undefined && !(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$mockPeople$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isMockPersonId"])(state.mockPerson)) return null;
    if (state.roundPlayers !== undefined && ![
        2,
        3,
        4,
        5
    ].includes(state.roundPlayers)) return null;
    if (state.roundThru !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleRoundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ROUND_MOMENTS"].some(([thru])=>thru === state.roundThru)) return null;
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
    if (state.sampleGame !== undefined && !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GAMES"].some((g)=>g.id === state.sampleGame)) return null;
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
            __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$homeSections$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["HOME_OVERVIEW_STAGES"]
        ],
        [
            "homeMomentum",
            __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$homeSections$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["HOME_MOMENTUM_STAGES"]
        ],
        [
            "homeUpcoming",
            __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$homeSections$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["HOME_UPCOMING_STAGES"]
        ],
        [
            "homeCompetition",
            __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$homeSections$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["HOME_COMPETITION_STAGES"]
        ],
        [
            "homeInvite",
            __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$homeSections$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["HOME_INVITE_STAGES"]
        ],
        [
            "homePlayers",
            __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$homeSections$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["HOME_PLAYERS_STAGES"]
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
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = /*#__PURE__*/ __turbopack_context__.i("[project]/node_modules/next/dist/build/polyfills/process.js [app-client] (ecmascript)");
const SITE_BOTTOM_NAV_CONTENT_CLASS = "pb-[calc(5.75rem+env(safe-area-inset-bottom))] lg:pb-0";
const ORGANIZER_TOURNAMENT = /^\/tournaments\/[^/]+\/\d+/;
function isSiteBottomNavHidden(rawPathname) {
    // The iPhone app's addresses end in "/" (/rounds/new/); the rules below are written without it.
    const pathname = rawPathname.replace(/(.)\/+$/, "$1");
    if (pathname === "/dev/tournament/settings") return true;
    if (pathname === "/new-user" || pathname === "/login" || pathname.startsWith("/login/") || pathname === "/signup") return true;
    if (pathname.startsWith("/broadcast")) return true;
    if (pathname === "/portal/admin/scoring-preview/mobile") return true;
    if (pathname === "/t" || pathname.startsWith("/t/")) return true;
    if (pathname.startsWith("/admin/")) return true;
    if (pathname.startsWith("/play/") || pathname === "/dev/play" || pathname.startsWith("/dev/play/")) return true;
    // Play a round: setup and scoring are full screen (owner request 2026-11-21), so the scoring tab sits at the bottom.
    if (pathname === "/rounds/new") return true;
    if (pathname === "/tournaments" || pathname === "/tournaments/new" || pathname === "/tournaments/request-access") return true;
    if (ORGANIZER_TOURNAMENT.test(pathname)) return true;
    return false;
}
/** Dev preview screens wear the same chrome (header, background) as the real screens they preview. The coach marks
 *  preview is the real Golf Trip home, so it gets the trip home's chrome (no big site header). */ const DEV_PROFILE_PREVIEW = {
    "/dev/profile": "/profile",
    "/dev/profile/settings": "/settings",
    "/dev/profile/edit": "/profile/edit",
    "/dev/profile/search": "/profile/search",
    "/dev/profile/friends": "/profile/user-friends",
    "/dev/trip-builder/tips": "/golf-trips/preview",
    "/dev/people/play": "/",
    "/dev/people/golf-trips": "/golf-trips",
    "/dev/people/tourneys": "/tournaments/join",
    "/dev/people/leagues": "/leagues",
    "/dev/people/profile": "/profile"
};
function chromePathname(pathname) {
    return DEV_PROFILE_PREVIEW[pathname] ?? pathname;
}
function siteBottomNavTabHref(pathname, href, localDev = ("TURBOPACK compile-time value", "development") === "development") {
    return href === "/profile" && (localDev || pathname === "/dev/profile" || pathname.startsWith("/dev/profile/")) ? "/dev/profile" : href;
}
function siteBottomNavTabActive(pathname, href) {
    pathname = chromePathname(pathname);
    // Tourneys stays lit on its My Tournaments list and the Create Tournament page too.
    if (href === "/tournaments/join") {
        return pathname === "/tournaments/join" || pathname.startsWith("/tournaments/join/") || pathname === "/tournaments/mine" || pathname === "/tournaments/create" || pathname === "/tournaments/code/new";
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
"[project]/lib/notifications/catalog.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
const NOTIFICATION_KINDS = NOTIFICATION_CATALOG.map(_c = (entry)=>entry.kind);
_c1 = NOTIFICATION_KINDS;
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
var _c, _c1;
__turbopack_context__.k.register(_c, "NOTIFICATION_KINDS$NOTIFICATION_CATALOG.map");
__turbopack_context__.k.register(_c1, "NOTIFICATION_KINDS");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/notifications/widgetDesign.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/liveTv.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/matchSelection.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/teamDraft.ts [app-client] (ecmascript)");
;
const selectionMinutes = (value)=>Number.isInteger(value) && value >= 1 && value <= 120 ? value : 10;
const iso = (ms)=>new Date(ms).toISOString();
const sideName = (team)=>`Team ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["teamLetter"])(team)}`;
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/personalRound.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
    const holes = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRounds$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["holesFromCard"])({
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
"[project]/lib/platform/playerRounds.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
        const differential = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["calculateDifferential"])(first.total + second.total, rating, slope);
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
        index: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["calculateHandicapIndex"])(newestFirst.slice(0, 20)),
        lowIndex: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["calculateLowIndex"])([
            ...newestFirst
        ].reverse()),
        counting: newestFirst.length
    };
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
"[project]/lib/platform/roundGames.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/platform/teamDraftPicks.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/teamDraft.ts [app-client] (ecmascript)");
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
    const teamCount = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["teamDraftTeamCount"])(settings.teamType, members.length);
    const capacity = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["teamDraftCapacity"])(settings.teamType, members.length);
    const countError = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["teamCountError"])(settings.teamType, members.length);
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
    const turn = available.length ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$teamDraft$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["teamDraftTurn"])(settings.order, teams.map((team)=>team.length), start, capacity) : null;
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
"[project]/lib/profile/initials.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/profile/myProfile.ts [app-client] (ecmascript) <locals>", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$stats$2f$careerColumns$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/stats/careerColumns.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/index.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$players$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/players/index.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$initials$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/initials.ts [app-client] (ecmascript)");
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
"[project]/lib/profile/preferences.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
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
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$notifications$2f$catalog$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/notifications/catalog.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$theme$2f$colorSchemes$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/theme/colorSchemes.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$personalRound$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/personalRound.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/roundGames.ts [app-client] (ecmascript)");
;
;
;
;
const NOTIFICATION_TYPES = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$notifications$2f$catalog$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["NOTIFICATION_SWITCHES"];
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
        ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$personalRound$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ALL_STATS"]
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
        stats: Object.fromEntries(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$personalRound$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["STAT_TYPES"].map(({ id })=>[
                id,
                bool(stats[id], d.stats[id])
            ])),
        gameId: typeof r.gameId === "string" && __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GAMES"].some((g)=>g.id === r.gameId) ? r.gameId : "",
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
        colorScheme: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$theme$2f$colorSchemes$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["colorScheme"])(r.colorScheme ?? r.color_scheme),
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
    if ("colorScheme" in r) return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$theme$2f$colorSchemes$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isColorSchemeId"])(r.colorScheme) ? {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRounds$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/playerRounds.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRoundsPrivacy$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/playerRoundsPrivacy.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$tournamentHome$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/tournamentHome.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$myProfile$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/lib/profile/myProfile.ts [app-client] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$initials$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/initials.ts [app-client] (ecmascript)");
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
    // 18-hole rounds that count, and each pair of 9-hole rounds combined into one (countingDifferentials).
    const counting = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRounds$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["countingDifferentials"])(rounds);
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
        const name = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$myProfile$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["profileDisplayName"])({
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
                initials: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$initials$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["initialsFor"])(name),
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
    const name = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$myProfile$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["profileDisplayName"])({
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
            initials: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$initials$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["initialsFor"])(name),
            memberSince: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$myProfile$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["memberSinceLabel"])(subject.createdAt),
            avatarSrc: subject.avatarUrl ?? null,
            bio: subject.bio?.trim() || null,
            canEditBio: isOwner,
            roundsVisibility: subject.roundsVisibility ?? __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRoundsPrivacy$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["DEFAULT_ROUNDS_VISIBILITY"],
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/lib/theme/colorSchemes.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Settings → Appearance → Colour scheme (project_specs.md "Colour schemes in Settings → Appearance", 2026-11-23).
 * Saved on the account (profile_preferences.color_scheme) and copied to the "scheme" cookie so the right colours show
 * from the first paint. The Maroon = no attribute; any other scheme sets <html data-scheme="…">, which
 * app/color-schemes.css (built from app/globals.css by `npm run build:schemes`) uses to swap the shared colour tokens.
 *
 * How a scheme recolours: every maroon / gold / cream token keeps its lightness (so text stays exactly as readable as
 * in The Maroon) and takes the scheme's hue and a matching amount of colour.
 */ __turbopack_context__.s([
    "COLOR_SCHEMES",
    ()=>COLOR_SCHEMES,
    "DEFAULT_COLOR_SCHEME",
    ()=>DEFAULT_COLOR_SCHEME,
    "SCHEME_COOKIE",
    ()=>SCHEME_COOKIE,
    "applyScheme",
    ()=>applyScheme,
    "buildSchemeCss",
    ()=>buildSchemeCss,
    "colorFamily",
    ()=>colorFamily,
    "colorScheme",
    ()=>colorScheme,
    "hexToOklch",
    ()=>hexToOklch,
    "isColorSchemeId",
    ()=>isColorSchemeId,
    "oklchToHex",
    ()=>oklchToHex,
    "schemeAttribute",
    ()=>schemeAttribute,
    "schemeColor",
    ()=>schemeColor
]);
const COLOR_SCHEMES = [
    {
        id: "maroon",
        name: "The Maroon",
        deep: "#500001",
        accent: "#b8945a",
        paper: "#f5efe2"
    },
    {
        id: "green",
        name: "Clubhouse Green",
        deep: "#0b4d2c",
        accent: "#e8c547",
        paper: "#f6f3ea"
    },
    {
        id: "navy",
        name: "Links Navy",
        deep: "#14213d",
        accent: "#b33a3a",
        paper: "#f4f1ea"
    },
    {
        id: "desert",
        name: "Desert Resort",
        deep: "#b5562f",
        accent: "#2f7d7a",
        paper: "#faf3e8"
    },
    {
        id: "rivalry",
        name: "Rivalry Cup",
        deep: "#1d3b6e",
        accent: "#c8102e",
        paper: "#ffffff"
    },
    {
        id: "midnight",
        name: "Midnight",
        deep: "#0f1115",
        accent: "#c9a86e",
        paper: "#eef0f3"
    },
    {
        id: "stone",
        name: "Stone",
        deep: "#2b2a27",
        accent: "#8a7f6a",
        paper: "#faf9f6"
    }
];
const DEFAULT_COLOR_SCHEME = "maroon";
const SCHEME_COOKIE = "scheme";
const isColorSchemeId = (value)=>COLOR_SCHEMES.some((s)=>s.id === value);
const colorScheme = (value)=>isColorSchemeId(value) ? value : DEFAULT_COLOR_SCHEME;
const schemeAttribute = (id)=>id === DEFAULT_COLOR_SCHEME ? undefined : id;
function applyScheme(id) {
    const attribute = schemeAttribute(id);
    if (attribute) document.documentElement.setAttribute("data-scheme", attribute);
    else document.documentElement.removeAttribute("data-scheme");
    document.cookie = `${SCHEME_COOKIE}=${id}; path=/; max-age=31536000; samesite=lax`;
}
const toLinear = (n)=>n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
const fromLinear = (n)=>n <= 0.0031308 ? n * 12.92 : 1.055 * n ** (1 / 2.4) - 0.055;
function hexToOklch(hex) {
    const [r, g, b] = [
        1,
        3,
        5
    ].map((i)=>toLinear(parseInt(hex.slice(i, i + 2), 16) / 255));
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
    const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
    return {
        l: L,
        c: Math.hypot(A, B),
        h: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360
    };
}
/** Linear sRGB for an OKLCH colour (may be outside 0–1 when the colour can't be shown). */ function oklchToLinear({ l: L, c, h }) {
    const A = c * Math.cos(h * Math.PI / 180), B = c * Math.sin(h * Math.PI / 180);
    const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
    const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
    const s = (L - 0.0894841775 * A - 1.2914855480 * B) ** 3;
    return [
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    ];
}
function oklchToHex(color) {
    const fits = (c)=>oklchToLinear({
            ...color,
            c
        }).every((n)=>n >= -0.0001 && n <= 1.0001);
    let c = color.c;
    if (!fits(c)) {
        let low = 0, high = c;
        for(let i = 0; i < 24; i++){
            const mid = (low + high) / 2;
            if (fits(mid)) low = mid;
            else high = mid;
        }
        c = low;
    }
    return "#" + oklchToLinear({
        ...color,
        c
    }).map((n)=>Math.round(Math.min(1, Math.max(0, fromLinear(n))) * 255).toString(16).padStart(2, "0")).join("");
}
const MAROON = COLOR_SCHEMES[0];
const inHue = (h, from, to)=>from <= to ? h >= from && h <= to : h >= from || h <= to;
function colorFamily(name, hex) {
    if (name.startsWith("--color-maroon-") || name.startsWith("--brand-")) return "deep";
    if (name.startsWith("--color-gold-")) return "accent";
    const { l, c, h } = hexToOklch(hex);
    if (l >= 0.84 && c < 0.045) return "paper";
    if (c < 0.01) return null;
    if (inHue(h, 50, 110) && c >= 0.045) return "accent";
    if (inHue(h, 330, 50) && l < 0.5) return "deep";
    return null;
}
function schemeColor(hex, family, scheme) {
    const from = hexToOklch(hex), ref = hexToOklch(MAROON[family]), target = hexToOklch(scheme[family]);
    return oklchToHex({
        l: from.l,
        c: ref.c > 0 ? from.c * target.c / ref.c : 0,
        h: target.h
    });
}
// ---------------------------------------------------------------- app/color-schemes.css
/** Only these tokens are recoloured; everything else (ink greys, fairway green, score colours) stays put. */ const SCHEMED_TOKEN = /^--(color-(maroon|gold|cream)|brand|lm)-/;
/** The same selector, only when this scheme is picked (one step more specific, so the original order still holds). */ function schemedSelector(selector, id) {
    const html = `html[data-scheme="${id}"]`;
    return selector.split(",").map((part)=>part.trim()).map((part)=>part === ":root" || part === "@theme" ? html : part.startsWith("html") ? html + part.slice(4) : `${html} ${part}`).join(", ");
}
function buildSchemeCss(globalsCss) {
    const rules = [];
    for (const [, selector, body] of globalsCss.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{};]+)\{([^{}]*)\}/g)){
        const tokens = [
            ...body.matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-fA-F]{6})\b/g)
        ].map(([, name, hex])=>[
                name,
                hex.toLowerCase()
            ]).filter(([name])=>SCHEMED_TOKEN.test(name));
        if (tokens.length) rules.push({
            selector: selector.trim(),
            tokens
        });
    }
    const out = [
        "/* GENERATED by `npm run build:schemes` from app/globals.css and lib/theme/colorSchemes.ts. Don't edit by hand. */"
    ];
    for (const scheme of COLOR_SCHEMES.slice(1)){
        out.push("", `/* ${scheme.name} */`);
        for (const { selector, tokens } of rules){
            const changed = tokens.map(([name, hex])=>{
                const family = colorFamily(name, hex);
                return family ? `${name}:${schemeColor(hex, family, scheme)};` : "";
            }).join("");
            if (changed) out.push(`${schemedSelector(selector, scheme.id)}{${changed}}`);
        }
    }
    return out.join("\n") + "\n";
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

//# sourceMappingURL=_12ya1ru._.js.map