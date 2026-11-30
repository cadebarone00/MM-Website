module.exports = [
"[project]/components/dev/DevProfilePreview.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "DevEditProfilePreview",
    ()=>DevEditProfilePreview,
    "DevProfilePreview",
    ()=>DevProfilePreview,
    "DevSettingsPreview",
    ()=>DevSettingsPreview
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorBridge$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/dev/SimulatorBridge.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$useSampleProfile$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/dev/useSampleProfile.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$profile$2f$ProfileForm$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/profile/ProfileForm.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$profile$2f$ProfileView$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/profile/ProfileView.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$PhotoSetting$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/settings/PhotoSetting.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$PrivacySetting$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/settings/PrivacySetting.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$ProfileFieldsSetting$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/settings/ProfileFieldsSetting.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$SettingsScreen$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/settings/SettingsScreen.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfile$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleProfile.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$myProfile$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/myProfile.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileEdit$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/profileEdit.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/components/settings/Settings.module.css [app-ssr] (css module)");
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
/**
 * DEV ONLY: the real Profile, Settings and Edit profile screens, run on the sample profile (lib/dev/sampleProfile.ts)
 * instead of a signed-in account. Saves go to the sample profile store (useSampleProfile), never to the server.
 */ const LINKS = {
    settings: "/dev/profile/settings",
    edit: "/dev/profile/edit"
};
function DevProfilePreview() {
    const preview = (0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorBridge$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useSimulator"])()?.state.profilePreview ?? "sample";
    const mine = (0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$useSampleProfile$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useSampleProfile"])();
    const profile = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useMemo"])(()=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfile$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["sampleProfileReadModel"])(preview, mine, new Date().toISOString().slice(0, 10)), [
        preview,
        mine
    ]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$profile$2f$ProfileView$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ProfileView"], {
        profile: profile,
        friendsCount: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfile$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["SAMPLE_FRIENDS"],
        links: LINKS
    }, void 0, false, {
        fileName: "[project]/components/dev/DevProfilePreview.tsx",
        lineNumber: 27,
        columnNumber: 10
    }, this);
}
/** The same checks the real save route makes (the database's username checks aren't simulated). */ function checked(body) {
    const result = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileEdit$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["profileEditFromBody"])(body);
    if (!result.ok) throw new Error(result.error);
    return result.input;
}
const readPhoto = (file)=>new Promise((resolve, reject)=>{
        const reader = new FileReader();
        reader.onload = ()=>resolve(String(reader.result));
        reader.onerror = ()=>reject(new Error("Couldn't read that photo. Try another."));
        reader.readAsDataURL(file);
    });
function DevSettingsPreview() {
    const mine = (0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$useSampleProfile$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useSampleProfile"])();
    // Keys remount each card when the sample profile changes underneath it (e.g. after Edit profile).
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$SettingsScreen$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["SettingsScreen"], {
        backHref: "/dev/profile",
        photo: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$PhotoSetting$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["PhotoSetting"], {
            initialUrl: mine.photoUrl,
            initials: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$myProfile$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["initialsFor"])(mine.displayName || mine.username),
            available: true,
            onSave: async (file)=>{
                const photoUrl = file ? await readPhoto(file) : null;
                (0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$useSampleProfile$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["updateSampleProfile"])({
                    photoUrl
                });
                return photoUrl;
            }
        }, mine.photoUrl ?? "none", false, {
            fileName: "[project]/components/dev/DevProfilePreview.tsx",
            lineNumber: 48,
            columnNumber: 12
        }, this),
        account: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$ProfileFieldsSetting$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ProfileFieldsSetting"], {
            email: "sample.golfer@example.com",
            bioAvailable: true,
            initial: {
                displayName: mine.displayName,
                username: mine.username,
                bio: mine.bio
            },
            onSave: async (field, value)=>{
                (0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$useSampleProfile$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["updateSampleProfile"])(checked({
                    [field]: value
                }));
            }
        }, `${mine.displayName}|${mine.username}|${mine.bio}`, false, {
            fileName: "[project]/components/dev/DevProfilePreview.tsx",
            lineNumber: 50,
            columnNumber: 14
        }, this),
        privacy: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$PrivacySetting$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["PrivacySetting"], {
            initial: mine.visibility,
            onSave: async (visibility)=>{
                (0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$useSampleProfile$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["updateSampleProfile"])({
                    visibility
                });
            }
        }, mine.visibility, false, {
            fileName: "[project]/components/dev/DevProfilePreview.tsx",
            lineNumber: 53,
            columnNumber: 14
        }, this),
        signOut: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].note,
            children: "Sample profile: changes stay in this preview. Sign Out is on the live Settings."
        }, void 0, false, {
            fileName: "[project]/components/dev/DevProfilePreview.tsx",
            lineNumber: 54,
            columnNumber: 14
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/dev/DevProfilePreview.tsx",
        lineNumber: 47,
        columnNumber: 10
    }, this);
}
function DevEditProfilePreview({ onDone, onCancel } = {}) {
    const mine = (0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$useSampleProfile$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useSampleProfile"])();
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$profile$2f$ProfileForm$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ProfileForm"], {
        mode: "edit",
        doneHref: "/dev/profile",
        onDone: onDone,
        onCancel: onCancel,
        initial: {
            displayName: mine.displayName,
            username: mine.username,
            bio: mine.bio
        },
        onSave: async (body)=>{
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$useSampleProfile$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["updateSampleProfile"])(checked(body));
        }
    }, `${mine.displayName}|${mine.username}|${mine.bio}`, false, {
        fileName: "[project]/components/dev/DevProfilePreview.tsx",
        lineNumber: 59,
        columnNumber: 10
    }, this);
}
}),
"[project]/components/dev/FixtureIsolation.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "FixtureIsolation",
    ()=>FixtureIsolation,
    "useFixtureIsolation",
    ()=>useFixtureIsolation
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
"use client";
;
const FixtureIsolation = /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["createContext"])(false);
function useFixtureIsolation() {
    const isolated = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useContext"])(FixtureIsolation);
    return ("TURBOPACK compile-time value", "development") === "development" && isolated;
}
}),
"[project]/components/dev/IphonePreview.module.css [app-ssr] (css module)", ((__turbopack_context__) => {

__turbopack_context__.v({
  "canvas": "IphonePreview-module__Iyjzaa__canvas",
  "overlay": "IphonePreview-module__Iyjzaa__overlay",
  "panel": "IphonePreview-module__Iyjzaa__panel",
  "restore": "IphonePreview-module__Iyjzaa__restore",
  "toggle": "IphonePreview-module__Iyjzaa__toggle",
});
}),
"[project]/components/dev/IphonePreview.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "IphonePreview",
    ()=>IphonePreview
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripHome$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/platform/GolfTripHome.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$DevProfilePreview$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/dev/DevProfilePreview.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$FixtureIsolation$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/dev/FixtureIsolation.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorBridge$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/dev/SimulatorBridge.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$simulator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/simulator.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$golfTripSimulatorData$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/golfTripSimulatorData.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/golfTripPreviewFixture.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleTripRounds$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleTripRounds.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$IphonePreview$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/components/dev/IphonePreview.module.css [app-ssr] (css module)");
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
const subscribeNever = ()=>()=>{};
const MOCK = {
    preview: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["GOLF_TRIP_MOCK_DRAFT"],
    previewMatch: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["GOLF_MATCH_PREVIEW"],
    travel: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$golfTripPreviewFixture$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["GOLF_TRIP_MOCK_TRAVEL"]
};
const SCENARIOS = [
    {
        id: "scheduled",
        label: "Before round",
        roundStatus: "scheduled"
    },
    {
        id: "live",
        label: "Live round",
        roundStatus: "live"
    },
    {
        id: "roundEnd",
        label: "Finished, unsubmitted",
        roundStatus: "roundEnd"
    },
    {
        id: "complete",
        label: "Trip complete",
        roundStatus: "complete"
    }
];
function IphonePreview({ pages }) {
    const hydrated = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useSyncExternalStore"])(subscribeNever, ()=>true, ()=>false);
    const [pageId, setPageId] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(pages[0]?.id ?? "/dev/tournament");
    const [scenarioId, setScenarioId] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("live");
    const [profileCondition, setProfileCondition] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("profile-preview-sample");
    const [open, setOpen] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [hidden, setHidden] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [navigation, setNavigation] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])({
        tab: "Home"
    });
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        const restore = (event)=>{
            if (event.key === "Escape") {
                setHidden(false);
                setOpen(false);
            }
        };
        window.addEventListener("keydown", restore);
        return ()=>window.removeEventListener("keydown", restore);
    }, []);
    const page = pages.find((item)=>item.id === pageId);
    const profilePage = pages.find((item)=>item.path === "/dev/profile");
    const profile = pageId.startsWith("/dev/profile");
    const scenario = SCENARIOS.find((item)=>item.id === scenarioId) ?? SCENARIOS[1];
    const condition = profilePage?.conditions?.find((item)=>item.id === profileCondition);
    const config = {
        source: "mock",
        state: {
            ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$simulator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["DEFAULT_SIMULATOR_STATE"],
            roundStatus: scenario.roundStatus,
            sampleGames: true,
            ...profile ? condition?.state : {}
        },
        navigation
    };
    const data = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$golfTripSimulatorData$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["simulatorTripData"])(MOCK, MOCK, config);
    const stats = data.previewMatch ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleTripRounds$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["sampleTripStatsView"])(data.previewMatch.leaderboard.map((row)=>({
            id: row.golfer.name,
            name: row.golfer.name,
            hcp: row.golfer.hcp
        }))) : undefined;
    function selectPage(id) {
        const next = pages.find((item)=>item.id === id);
        if (!next && ![
            "/dev/profile/edit",
            "/dev/profile/settings"
        ].includes(id)) return;
        setPageId(id);
        if (next?.navigation) setNavigation({
            ...next.navigation
        });
        window.scrollTo(0, 0);
    }
    function containLinks(event) {
        const anchor = event.target.closest("a");
        if (!anchor) return;
        event.preventDefault();
        event.stopPropagation();
        const url = new URL(anchor.href, window.location.href);
        if (url.origin === window.location.origin) selectPage(url.pathname);
    }
    if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
    ;
    // All links are contained before Next's Link handlers. CSP also prevents speculative RSC/API fetches.
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$FixtureIsolation$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FixtureIsolation"].Provider, {
        value: true,
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$SimulatorBridge$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["SimulatorFixtureProvider"], {
            config: config,
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$IphonePreview$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].canvas,
                    "data-iphone-preview": true,
                    onClickCapture: containLinks,
                    onAuxClickCapture: containLinks,
                    children: hydrated && (profile ? pageId === "/dev/profile/edit" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$DevProfilePreview$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["DevEditProfilePreview"], {
                        onDone: ()=>selectPage("/dev/profile"),
                        onCancel: ()=>selectPage("/dev/profile")
                    }, void 0, false, {
                        fileName: "[project]/components/dev/IphonePreview.tsx",
                        lineNumber: 67,
                        columnNumber: 64
                    }, this) : pageId === "/dev/profile/settings" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$DevProfilePreview$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["DevSettingsPreview"], {}, void 0, false, {
                        fileName: "[project]/components/dev/IphonePreview.tsx",
                        lineNumber: 67,
                        columnNumber: 215
                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$DevProfilePreview$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["DevProfilePreview"], {}, void 0, false, {
                        fileName: "[project]/components/dev/IphonePreview.tsx",
                        lineNumber: 67,
                        columnNumber: 240
                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripHome$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["GolfTripHome"], {
                        ...data,
                        settingsHref: "/dev-iphone",
                        organizer: false,
                        navigation: navigation,
                        onNavigationChange: setNavigation,
                        now: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$golfTripSimulatorData$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["simulatorNow"])(config, data, scenario.id === "live"),
                        roundLive: scenario.id === "live" || scenario.id === "roundEnd",
                        tripStats: stats,
                        scoringPrefill: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$golfTripSimulatorData$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["simulatorScorecard"])(config.state.roundStatus, data.previewMatch?.par, "match"),
                        opponentCardMatches: true,
                        signedInName: data.previewMatch?.leaderboard[0]?.golfer.name,
                        competitionKey: "dev-iphone",
                        savedCompetitionType: {
                            individual: "Stroke Play",
                            team: "2 Teams"
                        }
                    }, scenario.id, false, {
                        fileName: "[project]/components/dev/IphonePreview.tsx",
                        lineNumber: 68,
                        columnNumber: 11
                    }, this))
                }, void 0, false, {
                    fileName: "[project]/components/dev/IphonePreview.tsx",
                    lineNumber: 66,
                    columnNumber: 5
                }, this),
                hidden ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                    type: "button",
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$IphonePreview$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].restore,
                    "aria-label": "Restore development controls",
                    onClick: ()=>setHidden(false)
                }, void 0, false, {
                    fileName: "[project]/components/dev/IphonePreview.tsx",
                    lineNumber: 75,
                    columnNumber: 15
                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("aside", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$IphonePreview$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].overlay,
                    "aria-label": "Development preview controls",
                    children: !open ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$IphonePreview$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].toggle,
                        "aria-label": "Open development controls",
                        onClick: ()=>setOpen(true),
                        children: "☰"
                    }, void 0, false, {
                        fileName: "[project]/components/dev/IphonePreview.tsx",
                        lineNumber: 77,
                        columnNumber: 18
                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$dev$2f$IphonePreview$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].panel,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                children: [
                                    "Page",
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
                                        "aria-label": "Page",
                                        value: page?.id ?? pageId,
                                        onChange: (event)=>selectPage(event.target.value),
                                        children: [
                                            pages.map((item)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                    value: item.id,
                                                    children: item.label
                                                }, item.id, false, {
                                                    fileName: "[project]/components/dev/IphonePreview.tsx",
                                                    lineNumber: 80,
                                                    columnNumber: 34
                                                }, this)),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                value: "/dev/profile/edit",
                                                children: "Edit profile"
                                            }, void 0, false, {
                                                fileName: "[project]/components/dev/IphonePreview.tsx",
                                                lineNumber: 81,
                                                columnNumber: 15
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                value: "/dev/profile/settings",
                                                children: "Profile settings"
                                            }, void 0, false, {
                                                fileName: "[project]/components/dev/IphonePreview.tsx",
                                                lineNumber: 81,
                                                columnNumber: 70
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/dev/IphonePreview.tsx",
                                        lineNumber: 79,
                                        columnNumber: 24
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/dev/IphonePreview.tsx",
                                lineNumber: 79,
                                columnNumber: 13
                            }, this),
                            profile ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                children: [
                                    "Profile scenario",
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
                                        "aria-label": "Profile scenario",
                                        value: profileCondition,
                                        onChange: (event)=>setProfileCondition(event.target.value),
                                        children: profilePage?.conditions?.map((item)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                value: item.id,
                                                children: item.label
                                            }, item.id, false, {
                                                fileName: "[project]/components/dev/IphonePreview.tsx",
                                                lineNumber: 84,
                                                columnNumber: 53
                                            }, this))
                                    }, void 0, false, {
                                        fileName: "[project]/components/dev/IphonePreview.tsx",
                                        lineNumber: 83,
                                        columnNumber: 47
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/dev/IphonePreview.tsx",
                                lineNumber: 83,
                                columnNumber: 24
                            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                children: [
                                    "Trip scenario",
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
                                        "aria-label": "Trip scenario",
                                        value: scenarioId,
                                        onChange: (event)=>setScenarioId(event.target.value),
                                        children: SCENARIOS.map((item)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                value: item.id,
                                                children: item.label
                                            }, item.id, false, {
                                                fileName: "[project]/components/dev/IphonePreview.tsx",
                                                lineNumber: 86,
                                                columnNumber: 38
                                            }, this))
                                    }, void 0, false, {
                                        fileName: "[project]/components/dev/IphonePreview.tsx",
                                        lineNumber: 85,
                                        columnNumber: 53
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/dev/IphonePreview.tsx",
                                lineNumber: 85,
                                columnNumber: 33
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                onClick: ()=>setOpen(false),
                                children: "Close controls"
                            }, void 0, false, {
                                fileName: "[project]/components/dev/IphonePreview.tsx",
                                lineNumber: 88,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                onClick: ()=>{
                                    setOpen(false);
                                    setHidden(true);
                                },
                                children: "Hide for screenshot"
                            }, void 0, false, {
                                fileName: "[project]/components/dev/IphonePreview.tsx",
                                lineNumber: 89,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/dev/IphonePreview.tsx",
                        lineNumber: 78,
                        columnNumber: 13
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/components/dev/IphonePreview.tsx",
                    lineNumber: 76,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/components/dev/IphonePreview.tsx",
            lineNumber: 65,
            columnNumber: 43
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/dev/IphonePreview.tsx",
        lineNumber: 65,
        columnNumber: 10
    }, this);
}
}),
"[project]/components/dev/useSampleProfile.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "updateSampleProfile",
    ()=>updateSampleProfile,
    "useSampleProfile",
    ()=>useSampleProfile
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfile$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/sampleProfile.ts [app-ssr] (ecmascript)");
"use client";
;
;
/** DEV ONLY: the sample profile's edits (Settings, Edit profile), one per browser tab (sessionStorage). Never a real account. */ const KEY = "maroon-dev-sample-profile-v1";
const listeners = new Set();
let state = null;
function parse(raw) {
    try {
        const value = raw ? JSON.parse(raw) : {};
        const text = (v, fallback)=>typeof v === "string" ? v : fallback;
        return {
            displayName: text(value.displayName, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfile$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["DEFAULT_SAMPLE_PROFILE"].displayName),
            username: text(value.username, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfile$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["DEFAULT_SAMPLE_PROFILE"].username),
            bio: text(value.bio, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfile$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["DEFAULT_SAMPLE_PROFILE"].bio),
            photoUrl: typeof value.photoUrl === "string" && value.photoUrl.startsWith("data:image/") ? value.photoUrl : null,
            visibility: value.visibility === "public" ? "public" : "private"
        };
    } catch  {
        return __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfile$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["DEFAULT_SAMPLE_PROFILE"];
    }
}
function current() {
    if (state) return state;
    try {
        state = parse(sessionStorage.getItem(KEY));
    } catch  {
        state = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfile$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["DEFAULT_SAMPLE_PROFILE"];
    }
    return state;
}
function updateSampleProfile(patch) {
    state = {
        ...current(),
        ...patch
    };
    try {
        sessionStorage.setItem(KEY, JSON.stringify(state));
    } catch  {}
    listeners.forEach((listener)=>listener());
}
const subscribe = (listener)=>{
    listeners.add(listener);
    return ()=>{
        listeners.delete(listener);
    };
};
const useSampleProfile = ()=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useSyncExternalStore"])(subscribe, current, ()=>__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$sampleProfile$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["DEFAULT_SAMPLE_PROFILE"]);
}),
"[project]/components/dev/useSimulatorGps.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "useSimulatorGps",
    ()=>useSimulatorGps
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$simulator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dev/simulator.ts [app-ssr] (ecmascript)");
"use client";
;
;
function useSimulatorGps({ mode, setMode, fix, moveMock, resetMock }) {
    const inSimulator = ("TURBOPACK compile-time value", "development") === "development" && ("TURBOPACK compile-time value", "undefined") !== "undefined" && window.parent !== window;
    const state = {
        mode,
        source: fix?.source ?? null,
        accuracyMeters: fix?.accuracy ?? null
    };
    const stateRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(state);
    const actions = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])({
        setMode,
        moveMock,
        resetMock
    });
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        actions.current = {
            setMode,
            moveMock,
            resetMock
        };
    }, [
        setMode,
        moveMock,
        resetMock
    ]);
    const post = (value)=>window.parent.postMessage({
            channel: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$simulator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["SIMULATOR_CHANNEL"],
            type: "gps-state",
            state: value
        }, window.location.origin);
    // Report every change.
    const key = `${state.mode}|${state.source}|${state.accuracyMeters}`;
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        stateRef.current = state;
        if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
        ;
    // `key` captures everything in `state`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        inSimulator,
        key
    ]);
    // Commands from the panel; also re-report whenever the simulator (re)sends its config, e.g. after the frame reloads.
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        if ("TURBOPACK compile-time truthy", 1) return;
        //TURBOPACK unreachable
        ;
        function receive(event) {
            if (event.origin !== window.location.origin || event.source !== window.parent || event.data?.channel !== __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$simulator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["SIMULATOR_CHANNEL"]) return;
            if (event.data.type === "config") {
                post(stateRef.current);
                return;
            }
            if (event.data.type !== "gps-command") return;
            const command = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dev$2f$simulator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["parseGpsCommand"])(event.data.command);
            if (!command) return;
            if ("mode" in command) actions.current.setMode(command.mode);
            else if ("reset" in command) actions.current.resetMock();
            else actions.current.moveMock(command.move.north, command.move.east);
        }
    }, [
        inSimulator
    ]);
}
}),
"[project]/components/portal/handicap/HandicapHome.module.css [app-ssr] (css module)", ((__turbopack_context__) => {

__turbopack_context__.v({
  "columns": "HandicapHome-module__4npHna__columns",
  "leaderboard": "HandicapHome-module__4npHna__leaderboard",
  "rows": "HandicapHome-module__4npHna__rows",
});
}),
"[project]/components/portal/handicap/HandicapHome.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "HandicapHome",
    ()=>HandicapHome
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$portal$2f$handicap$2f$HandicapHome$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/components/portal/handicap/HandicapHome.module.css [app-ssr] (css module)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/image.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$history$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/history.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$archiveIndex$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/archiveIndex.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/whs.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$format$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/format.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$roundLabel$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/data/roundLabel.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$portal$2f$handicap$2f$RoundInProgressCard$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/portal/handicap/RoundInProgressCard.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$portal$2f$handicap$2f$SubmitScoreButton$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/portal/handicap/SubmitScoreButton.tsx [app-ssr] (ecmascript)");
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
function HandicapHome({ playerName, playerSlug, summary, archivedRounds, team, initialTab = "maroon-tournament", readOnly = false, appearance = "default" }) {
    const [activeTab, setActiveTab] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialTab);
    const [scoreView, setScoreView] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("recent");
    const rounds = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$history$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["selectHandicapScores"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$history$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["handicapHistory"])(archivedRounds, summary.rounds, activeTab), scoreView);
    const contributing = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$archiveIndex$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["contributingRoundIds"])(summary.rounds, archivedRounds, activeTab);
    const index = summary.index;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: `w-full pb-10 ${appearance === "leaderboard" ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$portal$2f$handicap$2f$HandicapHome$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].leaderboard : ""}`,
        children: [
            !readOnly && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "relative isolate overflow-hidden bg-maroon-950",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "relative aspect-[16/7] min-h-52 sm:min-h-64",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                                        src: "/loading/desktop.png",
                                        alt: "Maroon Tournament course view",
                                        fill: true,
                                        priority: true,
                                        sizes: "100vw",
                                        className: "object-cover"
                                    }, void 0, false, {
                                        fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                        lineNumber: 27,
                                        columnNumber: 11
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: `absolute inset-0 bg-gradient-to-t ${team === "white" ? "from-maroon-950/95 via-maroon-900/65 to-maroon-950/50" : "from-maroon-950/90 via-maroon-950/40 to-maroon-950/35"}`
                                    }, void 0, false, {
                                        fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                        lineNumber: 28,
                                        columnNumber: 11
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                lineNumber: 26,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "absolute right-4 top-4 flex flex-col items-end gap-3 text-white sm:right-6 sm:top-6",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                                        className: "font-serif text-2xl font-bold sm:text-3xl",
                                        children: "My Handicap"
                                    }, void 0, false, {
                                        fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                        lineNumber: 31,
                                        columnNumber: 11
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$portal$2f$handicap$2f$SubmitScoreButton$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["SubmitScoreButton"], {
                                        playerSlug: playerSlug
                                    }, void 0, false, {
                                        fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                        lineNumber: 32,
                                        columnNumber: 11
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                lineNumber: 30,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-white sm:p-6",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            className: "font-condensed text-2xs font-semibold uppercase tracking-[0.16em] text-white/75",
                                            children: playerName
                                        }, void 0, false, {
                                            fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                            lineNumber: 36,
                                            columnNumber: 13
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "mt-2 flex items-end gap-4 sm:gap-6",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    children: [
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                            className: "font-serif text-4xl font-bold leading-none",
                                                            children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$format$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["formatHandicapIndex"])(index)
                                                        }, void 0, false, {
                                                            fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                                            lineNumber: 39,
                                                            columnNumber: 17
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                            className: "mt-1 font-condensed text-2xs font-semibold uppercase tracking-wide text-white/75",
                                                            children: "Overall Handicap"
                                                        }, void 0, false, {
                                                            fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                                            lineNumber: 40,
                                                            columnNumber: 17
                                                        }, this)
                                                    ]
                                                }, void 0, true, {
                                                    fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                                    lineNumber: 38,
                                                    columnNumber: 15
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: summary.maroonTournamentIndex == null ? "text-stone-300" : undefined,
                                                    title: summary.maroonTournamentIndex == null ? "Maroon Tournament handicap will be available once archived rounds have the required tee data." : undefined,
                                                    children: [
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                            className: "font-serif text-2xl font-bold leading-none",
                                                            children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$format$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["formatHandicapIndex"])(summary.maroonTournamentIndex)
                                                        }, void 0, false, {
                                                            fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                                            lineNumber: 43,
                                                            columnNumber: 17
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                            className: "mt-1 font-condensed text-[10px] font-semibold uppercase tracking-wide",
                                                            children: "Maroon Tournament"
                                                        }, void 0, false, {
                                                            fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                                            lineNumber: 44,
                                                            columnNumber: 17
                                                        }, this)
                                                    ]
                                                }, void 0, true, {
                                                    fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                                    lineNumber: 42,
                                                    columnNumber: 15
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                            lineNumber: 37,
                                            columnNumber: 13
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                    lineNumber: 35,
                                    columnNumber: 11
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                lineNumber: 34,
                                columnNumber: 9
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                        lineNumber: 25,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "mx-auto max-w-[720px] px-4 pt-6 sm:px-7 sm:pt-8",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "flex justify-center border-b border-ink-200",
                            role: "tablist",
                            "aria-label": "Handicap scores",
                            children: [
                                {
                                    id: "maroon-tournament",
                                    label: "Maroon Tournament"
                                },
                                {
                                    id: "overall",
                                    label: "Overall"
                                }
                            ].map((tab)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    id: `handicap-tab-${tab.id}`,
                                    type: "button",
                                    role: "tab",
                                    "aria-selected": activeTab === tab.id,
                                    "aria-controls": "handicap-scores",
                                    onClick: ()=>setActiveTab(tab.id),
                                    className: `relative px-5 pb-3 font-condensed text-sm font-bold uppercase tracking-wide transition-colors ${activeTab === tab.id ? "text-maroon-700" : "text-ink-400 hover:text-ink-700"}`,
                                    children: [
                                        tab.label,
                                        activeTab === tab.id && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "absolute inset-x-0 bottom-0 h-0.5 bg-maroon-700"
                                        }, void 0, false, {
                                            fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                            lineNumber: 56,
                                            columnNumber: 40
                                        }, this)
                                    ]
                                }, tab.id, true, {
                                    fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                    lineNumber: 54,
                                    columnNumber: 13
                                }, this))
                        }, void 0, false, {
                            fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                            lineNumber: 52,
                            columnNumber: 9
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                        lineNumber: 51,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$portal$2f$handicap$2f$RoundInProgressCard$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["RoundInProgressCard"], {
                        playerSlug: playerSlug
                    }, void 0, false, {
                        fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                        lineNumber: 62,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                lineNumber: 24,
                columnNumber: 21
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                id: "handicap-scores",
                role: "tabpanel",
                "aria-labelledby": readOnly ? undefined : `handicap-tab-${activeTab}`,
                "aria-label": readOnly ? "Player handicap scores" : undefined,
                className: "mx-auto mt-6 max-w-4xl px-4 sm:px-6",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "flex items-center gap-2 border-b border-stone-200 pb-3",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
                            "aria-label": "Score display order",
                            value: scoreView,
                            onChange: (event)=>setScoreView(event.target.value),
                            className: "min-w-0 rounded bg-transparent py-2 pr-2 font-condensed text-sm font-bold text-maroon-700 focus-visible:outline-2 focus-visible:outline-maroon-700",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                    value: "recent",
                                    children: "20 Most Recent"
                                }, void 0, false, {
                                    fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                    lineNumber: 68,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                    value: "all",
                                    children: "All Scores"
                                }, void 0, false, {
                                    fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                    lineNumber: 69,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                    value: "highest",
                                    children: "Highest to Lowest"
                                }, void 0, false, {
                                    fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                    lineNumber: 70,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                    value: "lowest",
                                    children: "Lowest to Highest"
                                }, void 0, false, {
                                    fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                    lineNumber: 71,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                            lineNumber: 67,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                        lineNumber: 66,
                        columnNumber: 9
                    }, this),
                    rounds.length === 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "mt-3 font-sans text-sm text-ink-500",
                        children: activeTab === "maroon-tournament" ? "No archived Maroon Tournament rounds yet." : readOnly ? "No rounds yet." : "No rounds yet — submit your first score above."
                    }, void 0, false, {
                        fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                        lineNumber: 75,
                        columnNumber: 11
                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: `mt-3 divide-y divide-stone-200 border-y border-stone-200 bg-white ${appearance === "leaderboard" ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$portal$2f$handicap$2f$HandicapHome$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].rows : ""}`,
                        children: [
                            appearance === "leaderboard" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$portal$2f$handicap$2f$HandicapHome$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].columns,
                                "aria-hidden": "true",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: "Score"
                                    }, void 0, false, {
                                        fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                        lineNumber: 78,
                                        columnNumber: 97
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: "Diff"
                                    }, void 0, false, {
                                        fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                        lineNumber: 78,
                                        columnNumber: 115
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: "Round / Course"
                                    }, void 0, false, {
                                        fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                        lineNumber: 78,
                                        columnNumber: 132
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: "Rating / Slope"
                                    }, void 0, false, {
                                        fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                        lineNumber: 78,
                                        columnNumber: 159
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                lineNumber: 78,
                                columnNumber: 46
                            }, this),
                            rounds.map((entry)=>{
                                const differential = entry.source === "archive" ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$archiveIndex$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["archivedDifferential"])(entry.round) : (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["calculateDifferential"])(entry.round.totalScore, entry.round.rating, entry.round.slope);
                                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("article", {
                                    className: "grid grid-cols-[42px_50px_minmax(0,1fr)_70px] items-center gap-1.5 py-3 pr-2 sm:grid-cols-[60px_64px_minmax(0,1fr)_90px]",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "border-r border-stone-200 px-1 text-center",
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                className: "font-sans text-2xl font-medium tabular-nums text-maroon-700",
                                                children: entry.round.totalScore ?? "—"
                                            }, void 0, false, {
                                                fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                                lineNumber: 84,
                                                columnNumber: 19
                                            }, this)
                                        }, void 0, false, {
                                            fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                            lineNumber: 83,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "text-center font-sans text-lg font-medium tabular-nums text-maroon-700",
                                            "aria-label": "Score differential",
                                            children: [
                                                (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$format$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["formatDifferential"])(differential),
                                                contributing.has(entry.source + "-" + entry.round.id) && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("sup", {
                                                    className: "ml-0.5 text-xs",
                                                    "aria-label": "Used in handicap calculation",
                                                    children: "*"
                                                }, void 0, false, {
                                                    fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                                    lineNumber: 87,
                                                    columnNumber: 111
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                            lineNumber: 86,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "min-w-0 pl-1",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                    className: "truncate font-sans text-xs text-ink-600",
                                                    children: entry.source === "submitted" ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$format$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["formatRoundDate"])(entry.round.datePlayed) : `${entry.round.tournamentLabel} · ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$data$2f$roundLabel$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["formatRoundLabel"])(entry.round.round)}`
                                                }, void 0, false, {
                                                    fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                                    lineNumber: 90,
                                                    columnNumber: 19
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                                    title: entry.round.courseName,
                                                    className: "mt-1 truncate font-sans text-sm font-semibold text-ink-900",
                                                    children: entry.round.courseName
                                                }, void 0, false, {
                                                    fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                                    lineNumber: 91,
                                                    columnNumber: 19
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                    className: "mt-0.5 truncate font-sans text-xs text-ink-500",
                                                    children: entry.source === "submitted" ? entry.round.teeSetName : entry.round.teeSetup?.teeSetName ?? entry.round.format
                                                }, void 0, false, {
                                                    fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                                    lineNumber: 92,
                                                    columnNumber: 19
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                            lineNumber: 89,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "border-l border-stone-200 pl-2 text-right font-sans text-xs tabular-nums",
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                "aria-label": "Course rating and slope",
                                                className: "text-maroon-700",
                                                children: entry.source === "submitted" ? `${entry.round.rating}/${entry.round.slope}` : entry.round.teeSetup?.rating != null && entry.round.teeSetup?.slope != null ? `${entry.round.teeSetup.rating}/${entry.round.teeSetup.slope}` : "— / —"
                                            }, void 0, false, {
                                                fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                                lineNumber: 95,
                                                columnNumber: 19
                                            }, this)
                                        }, void 0, false, {
                                            fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                            lineNumber: 94,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, `${entry.source}-${entry.round.id}`, true, {
                                    fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                                    lineNumber: 82,
                                    columnNumber: 15
                                }, this);
                            })
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                        lineNumber: 77,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
                lineNumber: 65,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/portal/handicap/HandicapHome.tsx",
        lineNumber: 23,
        columnNumber: 5
    }, this);
}
}),
"[project]/components/portal/handicap/RoundInProgressCard.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "RoundInProgressCard",
    ()=>RoundInProgressCard
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$format$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/format.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$useRoundInProgress$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/useRoundInProgress.ts [app-ssr] (ecmascript)");
"use client";
;
;
;
;
;
function RoundInProgressCard({ playerSlug }) {
    const { round, deleteRound } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$useRoundInProgress$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRoundInProgress"])(playerSlug);
    const [open, setOpen] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [confirming, setConfirming] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    if (!round) return null;
    function handleDelete() {
        deleteRound();
        setOpen(false);
        setConfirming(false);
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        "aria-label": "Round in progress",
        className: "mx-auto mt-6 max-w-4xl px-4 sm:px-6",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                className: "border-b border-stone-200 pb-3 font-condensed text-sm font-bold text-maroon-700",
                children: "Round in progress"
            }, void 0, false, {
                fileName: "[project]/components/portal/handicap/RoundInProgressCard.tsx",
                lineNumber: 29,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "border-b border-stone-200 bg-white",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        "aria-expanded": open,
                        onClick: ()=>{
                            setOpen((current)=>!current);
                            setConfirming(false);
                        },
                        className: "grid w-full grid-cols-[42px_50px_minmax(0,1fr)_70px] items-center gap-1.5 py-3 pr-2 text-left sm:grid-cols-[60px_64px_minmax(0,1fr)_90px]",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                "aria-label": "To par",
                                className: "block border-r border-stone-200 px-1 text-center font-sans text-2xl font-medium tabular-nums text-maroon-700",
                                children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$format$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["formatToPar"])(round.toPar)
                            }, void 0, false, {
                                fileName: "[project]/components/portal/handicap/RoundInProgressCard.tsx",
                                lineNumber: 37,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                "aria-hidden": true,
                                className: "block"
                            }, void 0, false, {
                                fileName: "[project]/components/portal/handicap/RoundInProgressCard.tsx",
                                lineNumber: 38,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "block min-w-0 pl-1",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "block truncate font-sans text-xs text-ink-600",
                                        children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$format$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["formatRoundDate"])(round.datePlayed)
                                    }, void 0, false, {
                                        fileName: "[project]/components/portal/handicap/RoundInProgressCard.tsx",
                                        lineNumber: 40,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        title: round.courseName,
                                        className: "mt-1 block truncate font-sans text-sm font-semibold text-ink-900",
                                        children: round.courseName
                                    }, void 0, false, {
                                        fileName: "[project]/components/portal/handicap/RoundInProgressCard.tsx",
                                        lineNumber: 41,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "mt-0.5 block truncate font-sans text-xs text-ink-500",
                                        children: round.teeName
                                    }, void 0, false, {
                                        fileName: "[project]/components/portal/handicap/RoundInProgressCard.tsx",
                                        lineNumber: 42,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/portal/handicap/RoundInProgressCard.tsx",
                                lineNumber: 39,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                "aria-label": "Course rating and slope",
                                className: "block border-l border-stone-200 pl-2 text-right font-sans text-xs tabular-nums text-maroon-700",
                                children: [
                                    round.rating,
                                    "/",
                                    round.slope
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/portal/handicap/RoundInProgressCard.tsx",
                                lineNumber: 44,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/portal/handicap/RoundInProgressCard.tsx",
                        lineNumber: 31,
                        columnNumber: 9
                    }, this),
                    open && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "flex flex-wrap items-center gap-2 border-t border-stone-200 px-3 py-3",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                                href: "/portal/handicap/new",
                                className: "rounded-pill bg-maroon-700 px-4 py-2.5 font-condensed text-xs font-bold uppercase tracking-wide text-white",
                                children: "Continue playing"
                            }, void 0, false, {
                                fileName: "[project]/components/portal/handicap/RoundInProgressCard.tsx",
                                lineNumber: 48,
                                columnNumber: 13
                            }, this),
                            confirming ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "font-sans text-sm text-ink-700",
                                        children: "Delete this round? This can't be undone."
                                    }, void 0, false, {
                                        fileName: "[project]/components/portal/handicap/RoundInProgressCard.tsx",
                                        lineNumber: 51,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        onClick: handleDelete,
                                        className: "rounded-pill bg-red-700 px-4 py-2.5 font-condensed text-xs font-bold uppercase tracking-wide text-white",
                                        children: "Delete"
                                    }, void 0, false, {
                                        fileName: "[project]/components/portal/handicap/RoundInProgressCard.tsx",
                                        lineNumber: 52,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        onClick: ()=>setConfirming(false),
                                        className: "font-condensed text-xs font-bold uppercase tracking-wide text-maroon-700 underline",
                                        children: "Cancel"
                                    }, void 0, false, {
                                        fileName: "[project]/components/portal/handicap/RoundInProgressCard.tsx",
                                        lineNumber: 53,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/portal/handicap/RoundInProgressCard.tsx",
                                lineNumber: 50,
                                columnNumber: 15
                            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                onClick: ()=>setConfirming(true),
                                className: "rounded-pill border border-maroon-700 px-4 py-2.5 font-condensed text-xs font-bold uppercase tracking-wide text-maroon-700",
                                children: "Delete round"
                            }, void 0, false, {
                                fileName: "[project]/components/portal/handicap/RoundInProgressCard.tsx",
                                lineNumber: 56,
                                columnNumber: 15
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/portal/handicap/RoundInProgressCard.tsx",
                        lineNumber: 47,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/portal/handicap/RoundInProgressCard.tsx",
                lineNumber: 30,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/portal/handicap/RoundInProgressCard.tsx",
        lineNumber: 28,
        columnNumber: 5
    }, this);
}
}),
"[project]/components/portal/handicap/SubmitScoreButton.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SubmitScoreButton",
    ()=>SubmitScoreButton
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$dom$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-dom.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$format$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/format.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$useRoundInProgress$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/useRoundInProgress.ts [app-ssr] (ecmascript)");
"use client";
;
;
;
;
;
;
const BUTTON_CLASS = "rounded-lg border border-white/30 bg-maroon-700 px-4 py-2.5 font-condensed text-xs font-bold uppercase tracking-wide text-white shadow-sm transition hover:bg-maroon-800 sm:text-sm";
/** Shown instead of a second round: pick up the one in progress, or throw it away and start over. Continue is the default focus so the destructive choice is never one stray tap away. */ function RoundInProgressDialog({ round, onClose, onStartNew }) {
    const continueRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        continueRef.current?.focus();
    }, []);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        const onKey = (event)=>{
            if (event.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKey);
        return ()=>window.removeEventListener("keydown", onKey);
    }, [
        onClose
    ]);
    // Portaled to the page root so no ancestor's stacking context can put the site header on top of it.
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$dom$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["createPortal"])(/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        onClick: onClose,
        className: "fixed inset-0 z-[400] flex items-end justify-center bg-black/50 p-4 sm:items-center",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            role: "dialog",
            "aria-modal": "true",
            "aria-labelledby": "round-in-progress-title",
            onClick: (event)=>event.stopPropagation(),
            className: "w-full max-w-sm rounded-md bg-white p-5 text-ink-900 shadow-xl",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                    id: "round-in-progress-title",
                    className: "font-serif text-xl font-bold",
                    children: "Already have a round in progress"
                }, void 0, false, {
                    fileName: "[project]/components/portal/handicap/SubmitScoreButton.tsx",
                    lineNumber: 25,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "mt-3 rounded-sm bg-cream-50 px-3 py-2",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            className: "font-sans text-sm font-semibold text-ink-900",
                            children: round.courseName
                        }, void 0, false, {
                            fileName: "[project]/components/portal/handicap/SubmitScoreButton.tsx",
                            lineNumber: 27,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            className: "font-sans text-sm text-ink-600",
                            children: [
                                "To par: ",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    "aria-label": "To par",
                                    className: "font-bold text-maroon-700",
                                    children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$format$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["formatToPar"])(round.toPar)
                                }, void 0, false, {
                                    fileName: "[project]/components/portal/handicap/SubmitScoreButton.tsx",
                                    lineNumber: 28,
                                    columnNumber: 65
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/portal/handicap/SubmitScoreButton.tsx",
                            lineNumber: 28,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/portal/handicap/SubmitScoreButton.tsx",
                    lineNumber: 26,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "mt-4 flex flex-col gap-2",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                            ref: continueRef,
                            href: "/portal/handicap/new",
                            className: "w-full rounded-pill bg-maroon-700 px-4 py-3 text-center font-condensed text-sm font-semibold uppercase tracking-wide text-white",
                            children: "Continue round"
                        }, void 0, false, {
                            fileName: "[project]/components/portal/handicap/SubmitScoreButton.tsx",
                            lineNumber: 31,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                            href: "/portal/handicap/new",
                            onClick: onStartNew,
                            className: "w-full rounded-pill border border-maroon-700 px-4 py-3 text-center font-condensed text-sm font-semibold uppercase tracking-wide text-maroon-700",
                            children: "Start a new round"
                        }, void 0, false, {
                            fileName: "[project]/components/portal/handicap/SubmitScoreButton.tsx",
                            lineNumber: 32,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            className: "text-center font-sans text-xs text-ink-500",
                            children: "Starting a new round deletes the round in progress."
                        }, void 0, false, {
                            fileName: "[project]/components/portal/handicap/SubmitScoreButton.tsx",
                            lineNumber: 33,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/portal/handicap/SubmitScoreButton.tsx",
                    lineNumber: 30,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/components/portal/handicap/SubmitScoreButton.tsx",
            lineNumber: 24,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/portal/handicap/SubmitScoreButton.tsx",
        lineNumber: 23,
        columnNumber: 5
    }, this), document.body);
}
function SubmitScoreButton({ playerSlug }) {
    const { round, deleteRound } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$useRoundInProgress$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRoundInProgress"])(playerSlug);
    const [open, setOpen] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    if (!round) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
        href: "/portal/handicap/new",
        className: BUTTON_CLASS,
        children: "Submit a score"
    }, void 0, false, {
        fileName: "[project]/components/portal/handicap/SubmitScoreButton.tsx",
        lineNumber: 50,
        columnNumber: 22
    }, this);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                type: "button",
                onClick: ()=>setOpen(true),
                className: BUTTON_CLASS,
                children: "Submit a score"
            }, void 0, false, {
                fileName: "[project]/components/portal/handicap/SubmitScoreButton.tsx",
                lineNumber: 53,
                columnNumber: 7
            }, this),
            open && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(RoundInProgressDialog, {
                round: round,
                onClose: ()=>setOpen(false),
                onStartNew: ()=>{
                    deleteRound();
                    setOpen(false);
                }
            }, void 0, false, {
                fileName: "[project]/components/portal/handicap/SubmitScoreButton.tsx",
                lineNumber: 54,
                columnNumber: 16
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/portal/handicap/SubmitScoreButton.tsx",
        lineNumber: 52,
        columnNumber: 5
    }, this);
}
}),
"[project]/components/settings/PhotoSetting.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "PhotoSetting",
    ()=>PhotoSetting
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$camera$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Camera$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/camera.mjs [app-ssr] (ecmascript) <export default as Camera>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$trash$2d$2$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Trash2$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/trash-2.mjs [app-ssr] (ecmascript) <export default as Trash2>");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/components/settings/Settings.module.css [app-ssr] (css module)");
"use client";
;
;
;
;
;
function PhotoSetting({ initialUrl, initials, available, onSave }) {
    const router = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRouter"])();
    const input = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    const [url, setUrl] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialUrl);
    const [busy, setBusy] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    async function send(request, file) {
        setBusy(true);
        setError(null);
        try {
            if (onSave) {
                setUrl(await onSave(file));
                return;
            }
            const response = await request();
            const body = await response.json().catch(()=>null);
            if (!response.ok || !body?.ok) throw new Error(body?.error ?? "Couldn't change your photo. Try again.");
            setUrl(body.url ?? null);
            router.refresh();
        } catch (problem) {
            setError(problem instanceof Error ? problem.message : "Couldn't change your photo. Try again.");
        } finally{
            setBusy(false);
            if (input.current) input.current.value = "";
        }
    }
    function upload(file) {
        if (!file) return;
        if (file.size > 3 * 1024 * 1024) {
            setError("That photo is too big. Use one under 3 MB.");
            return;
        }
        const form = new FormData();
        form.append("photo", file);
        void send(()=>fetch("/api/account/photo", {
                method: "POST",
                body: form
            }), file);
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].photoRow,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].avatar,
                "aria-hidden": "true",
                children: url ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                    src: url,
                    alt: ""
                }, void 0, false, {
                    fileName: "[project]/components/settings/PhotoSetting.tsx",
                    lineNumber: 45,
                    columnNumber: 14
                }, this) : initials
            }, void 0, false, {
                fileName: "[project]/components/settings/PhotoSetting.tsx",
                lineNumber: 43,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].photoActions,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                        ref: input,
                        type: "file",
                        accept: "image/jpeg,image/png,image/webp",
                        hidden: true,
                        onChange: (event)=>upload(event.target.files?.[0])
                    }, void 0, false, {
                        fileName: "[project]/components/settings/PhotoSetting.tsx",
                        lineNumber: 48,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].primary,
                        disabled: busy || !available,
                        onClick: ()=>input.current?.click(),
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$camera$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Camera$3e$__["Camera"], {
                                size: 16,
                                "aria-hidden": "true"
                            }, void 0, false, {
                                fileName: "[project]/components/settings/PhotoSetting.tsx",
                                lineNumber: 50,
                                columnNumber: 9
                            }, this),
                            " ",
                            busy ? "Saving…" : url ? "Change photo" : "Add a photo"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/settings/PhotoSetting.tsx",
                        lineNumber: 49,
                        columnNumber: 7
                    }, this),
                    url && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].secondary,
                        disabled: busy,
                        onClick: ()=>void send(()=>fetch("/api/account/photo", {
                                    method: "DELETE"
                                }), null),
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$trash$2d$2$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Trash2$3e$__["Trash2"], {
                                size: 16,
                                "aria-hidden": "true"
                            }, void 0, false, {
                                fileName: "[project]/components/settings/PhotoSetting.tsx",
                                lineNumber: 53,
                                columnNumber: 9
                            }, this),
                            " Remove"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/settings/PhotoSetting.tsx",
                        lineNumber: 52,
                        columnNumber: 15
                    }, this),
                    !available && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].note,
                        children: "Profile photos are coming soon."
                    }, void 0, false, {
                        fileName: "[project]/components/settings/PhotoSetting.tsx",
                        lineNumber: 55,
                        columnNumber: 22
                    }, this),
                    error && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        role: "alert",
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].error,
                        children: error
                    }, void 0, false, {
                        fileName: "[project]/components/settings/PhotoSetting.tsx",
                        lineNumber: 56,
                        columnNumber: 17
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/settings/PhotoSetting.tsx",
                lineNumber: 47,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/settings/PhotoSetting.tsx",
        lineNumber: 42,
        columnNumber: 10
    }, this);
}
}),
"[project]/components/settings/PrivacySetting.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "PrivacySetting",
    ()=>PrivacySetting
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$info$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Info$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/info.mjs [app-ssr] (ecmascript) <export default as Info>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/x.mjs [app-ssr] (ecmascript) <export default as X>");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/components/settings/Settings.module.css [app-ssr] (css module)");
"use client";
;
;
;
;
const OPTIONS = [
    {
        value: "public",
        label: "Public"
    },
    {
        value: "private",
        label: "Private"
    }
];
const EXPLAIN = {
    public: "Anyone can see your profile: your bio, rounds and public tournaments. Your golf trips stay private.",
    private: "Others see just your name. Your friends (anyone you've been on a golf trip with) can still see and compare your stats, and people you play with see your handicap index."
};
function PrivacySetting({ initial, onSave }) {
    const [visibility, setVisibility] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initial);
    const [saving, setSaving] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [info, setInfo] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    async function choose(next) {
        if (next === visibility || saving) return;
        const previous = visibility;
        setVisibility(next);
        setSaving(true);
        setError(null);
        try {
            if (onSave) {
                await onSave(next);
                return;
            }
            const response = await fetch("/api/account/privacy", {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    visibility: next
                })
            });
            const body = await response.json().catch(()=>null);
            if (!response.ok || !body?.ok) throw new Error(body?.error ?? "We couldn't save that. Try again.");
        } catch (problem) {
            setVisibility(previous);
            setError(problem instanceof Error ? problem.message : "We couldn't save that. Try again.");
        } finally{
            setSaving(false);
        }
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].cardHead,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        id: "settings-privacy",
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].cardTitle,
                        children: "Privacy"
                    }, void 0, false, {
                        fileName: "[project]/components/settings/PrivacySetting.tsx",
                        lineNumber: 47,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].infoButton,
                        "aria-expanded": info,
                        "aria-controls": "privacy-info",
                        "aria-label": info ? "Hide what Public and Private mean" : "What do Public and Private mean?",
                        onClick: ()=>setInfo((open)=>!open),
                        children: info ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__["X"], {
                            size: 16,
                            "aria-hidden": "true"
                        }, void 0, false, {
                            fileName: "[project]/components/settings/PrivacySetting.tsx",
                            lineNumber: 49,
                            columnNumber: 17
                        }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$info$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Info$3e$__["Info"], {
                            size: 18,
                            "aria-hidden": "true"
                        }, void 0, false, {
                            fileName: "[project]/components/settings/PrivacySetting.tsx",
                            lineNumber: 49,
                            columnNumber: 54
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/settings/PrivacySetting.tsx",
                        lineNumber: 48,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/settings/PrivacySetting.tsx",
                lineNumber: 46,
                columnNumber: 5
            }, this),
            info && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dl", {
                id: "privacy-info",
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].infoPanel,
                children: OPTIONS.map((option)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dt", {
                                children: option.label
                            }, void 0, false, {
                                fileName: "[project]/components/settings/PrivacySetting.tsx",
                                lineNumber: 53,
                                columnNumber: 56
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dd", {
                                children: EXPLAIN[option.value]
                            }, void 0, false, {
                                fileName: "[project]/components/settings/PrivacySetting.tsx",
                                lineNumber: 53,
                                columnNumber: 79
                            }, this)
                        ]
                    }, option.value, true, {
                        fileName: "[project]/components/settings/PrivacySetting.tsx",
                        lineNumber: 53,
                        columnNumber: 32
                    }, this))
            }, void 0, false, {
                fileName: "[project]/components/settings/PrivacySetting.tsx",
                lineNumber: 52,
                columnNumber: 14
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                role: "group",
                "aria-label": "Profile privacy",
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].segmented,
                children: OPTIONS.map((option)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        "aria-pressed": visibility === option.value,
                        disabled: saving,
                        onClick: ()=>choose(option.value),
                        children: option.label
                    }, option.value, false, {
                        fileName: "[project]/components/settings/PrivacySetting.tsx",
                        lineNumber: 56,
                        columnNumber: 32
                    }, this))
            }, void 0, false, {
                fileName: "[project]/components/settings/PrivacySetting.tsx",
                lineNumber: 55,
                columnNumber: 5
            }, this),
            error && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                role: "alert",
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].error,
                children: error
            }, void 0, false, {
                fileName: "[project]/components/settings/PrivacySetting.tsx",
                lineNumber: 59,
                columnNumber: 15
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/settings/PrivacySetting.tsx",
        lineNumber: 45,
        columnNumber: 10
    }, this);
}
}),
"[project]/components/settings/ProfileFieldsSetting.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ProfileFieldsSetting",
    ()=>ProfileFieldsSetting
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$pencil$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Pencil$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/pencil.mjs [app-ssr] (ecmascript) <export default as Pencil>");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileEdit$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/profileEdit.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/components/settings/Settings.module.css [app-ssr] (css module)");
"use client";
;
;
;
;
;
;
const LABELS = {
    displayName: "Name",
    username: "Username",
    bio: "Bio"
};
function ProfileFieldsSetting({ initial, bioAvailable, email, onSave }) {
    const router = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRouter"])();
    const [values, setValues] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initial);
    const [editing, setEditing] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [draft, setDraft] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const [saving, setSaving] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const start = (field)=>{
        setEditing(field);
        setDraft(values[field]);
        setError(null);
    };
    async function save(field) {
        setSaving(true);
        setError(null);
        try {
            if (onSave) await onSave(field, draft);
            else {
                const response = await fetch("/api/account/profile", {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        [field]: draft
                    })
                });
                const body = await response.json().catch(()=>null);
                if (!response.ok || !body?.ok) throw new Error(body?.error ?? "Couldn't save that. Try again.");
            }
            setValues((all)=>({
                    ...all,
                    [field]: draft.trim()
                }));
            setEditing(null);
            router.refresh();
        } catch (problem) {
            setError(problem instanceof Error ? problem.message : "Couldn't save that. Try again.");
        } finally{
            setSaving(false);
        }
    }
    const fields = bioAvailable ? [
        "displayName",
        "username",
        "bio"
    ] : [
        "displayName",
        "username"
    ];
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].fieldList,
        children: [
            email && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].fieldRow,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].fieldLabel,
                        children: "Email"
                    }, void 0, false, {
                        fileName: "[project]/components/settings/ProfileFieldsSetting.tsx",
                        lineNumber: 48,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].fieldText,
                        children: email
                    }, void 0, false, {
                        fileName: "[project]/components/settings/ProfileFieldsSetting.tsx",
                        lineNumber: 49,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {}, void 0, false, {
                        fileName: "[project]/components/settings/ProfileFieldsSetting.tsx",
                        lineNumber: 50,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/settings/ProfileFieldsSetting.tsx",
                lineNumber: 47,
                columnNumber: 15
            }, this),
            fields.map((field)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                    className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].fieldRow} ${editing === field ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].fieldRowEditing : ""}`,
                    children: editing === field ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].fieldEdit,
                        onSubmit: (event)=>{
                            event.preventDefault();
                            void save(field);
                        },
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].fieldLabel,
                                htmlFor: `edit-${field}`,
                                children: LABELS[field]
                            }, void 0, false, {
                                fileName: "[project]/components/settings/ProfileFieldsSetting.tsx",
                                lineNumber: 54,
                                columnNumber: 9
                            }, this),
                            field === "bio" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("textarea", {
                                id: `edit-${field}`,
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].fieldInput,
                                rows: 4,
                                maxLength: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileEdit$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["BIO_MAX"],
                                value: draft,
                                onChange: (event)=>setDraft(event.target.value),
                                autoFocus: true
                            }, void 0, false, {
                                fileName: "[project]/components/settings/ProfileFieldsSetting.tsx",
                                lineNumber: 56,
                                columnNumber: 13
                            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                id: `edit-${field}`,
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].fieldInput,
                                value: draft,
                                onChange: (event)=>setDraft(event.target.value),
                                autoFocus: true,
                                maxLength: field === "displayName" ? __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileEdit$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["NAME_MAX"] : 30,
                                autoComplete: field === "displayName" ? "name" : "username",
                                autoCapitalize: field === "username" ? "none" : undefined
                            }, void 0, false, {
                                fileName: "[project]/components/settings/ProfileFieldsSetting.tsx",
                                lineNumber: 57,
                                columnNumber: 13
                            }, this),
                            field === "username" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].note,
                                children: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileEdit$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["USERNAME_RULE"]
                            }, void 0, false, {
                                fileName: "[project]/components/settings/ProfileFieldsSetting.tsx",
                                lineNumber: 59,
                                columnNumber: 34
                            }, this),
                            field === "bio" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].note,
                                children: [
                                    draft.length,
                                    " / ",
                                    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileEdit$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["BIO_MAX"]
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/settings/ProfileFieldsSetting.tsx",
                                lineNumber: 60,
                                columnNumber: 29
                            }, this),
                            error && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                role: "alert",
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].error,
                                children: error
                            }, void 0, false, {
                                fileName: "[project]/components/settings/ProfileFieldsSetting.tsx",
                                lineNumber: 61,
                                columnNumber: 19
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].fieldButtons,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "submit",
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].primary,
                                        disabled: saving,
                                        children: saving ? "Saving…" : "Save"
                                    }, void 0, false, {
                                        fileName: "[project]/components/settings/ProfileFieldsSetting.tsx",
                                        lineNumber: 63,
                                        columnNumber: 11
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].secondary,
                                        disabled: saving,
                                        onClick: ()=>{
                                            setEditing(null);
                                            setError(null);
                                        },
                                        children: "Cancel"
                                    }, void 0, false, {
                                        fileName: "[project]/components/settings/ProfileFieldsSetting.tsx",
                                        lineNumber: 64,
                                        columnNumber: 11
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/settings/ProfileFieldsSetting.tsx",
                                lineNumber: 62,
                                columnNumber: 9
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/settings/ProfileFieldsSetting.tsx",
                        lineNumber: 53,
                        columnNumber: 28
                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].fieldLabel,
                                children: LABELS[field]
                            }, void 0, false, {
                                fileName: "[project]/components/settings/ProfileFieldsSetting.tsx",
                                lineNumber: 67,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: field === "bio" ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].fieldBio : __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].fieldText,
                                children: values[field] ? field === "username" ? `@${values[field]}` : values[field] : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("em", {
                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].muted,
                                    children: "Not set"
                                }, void 0, false, {
                                    fileName: "[project]/components/settings/ProfileFieldsSetting.tsx",
                                    lineNumber: 68,
                                    columnNumber: 160
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/components/settings/ProfileFieldsSetting.tsx",
                                lineNumber: 68,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].editButton,
                                disabled: editing !== null,
                                onClick: ()=>start(field),
                                "aria-label": `Edit ${LABELS[field].toLowerCase()}`,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$pencil$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Pencil$3e$__["Pencil"], {
                                        size: 14,
                                        "aria-hidden": "true"
                                    }, void 0, false, {
                                        fileName: "[project]/components/settings/ProfileFieldsSetting.tsx",
                                        lineNumber: 69,
                                        columnNumber: 169
                                    }, this),
                                    " Edit"
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/settings/ProfileFieldsSetting.tsx",
                                lineNumber: 69,
                                columnNumber: 9
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/settings/ProfileFieldsSetting.tsx",
                        lineNumber: 66,
                        columnNumber: 17
                    }, this)
                }, field, false, {
                    fileName: "[project]/components/settings/ProfileFieldsSetting.tsx",
                    lineNumber: 52,
                    columnNumber: 28
                }, this))
        ]
    }, void 0, true, {
        fileName: "[project]/components/settings/ProfileFieldsSetting.tsx",
        lineNumber: 46,
        columnNumber: 10
    }, this);
}
}),
"[project]/components/settings/Settings.module.css [app-ssr] (css module)", ((__turbopack_context__) => {

__turbopack_context__.v({
  "avatar": "Settings-module__MvE9AG__avatar",
  "back": "Settings-module__MvE9AG__back",
  "backLabel": "Settings-module__MvE9AG__backLabel",
  "card": "Settings-module__MvE9AG__card",
  "cardHead": "Settings-module__MvE9AG__cardHead",
  "cardTitle": "Settings-module__MvE9AG__cardTitle",
  "compactCard": "Settings-module__MvE9AG__compactCard",
  "editButton": "Settings-module__MvE9AG__editButton",
  "error": "Settings-module__MvE9AG__error",
  "fieldBio": "Settings-module__MvE9AG__fieldBio",
  "fieldButtons": "Settings-module__MvE9AG__fieldButtons",
  "fieldEdit": "Settings-module__MvE9AG__fieldEdit",
  "fieldInput": "Settings-module__MvE9AG__fieldInput",
  "fieldLabel": "Settings-module__MvE9AG__fieldLabel",
  "fieldList": "Settings-module__MvE9AG__fieldList",
  "fieldRow": "Settings-module__MvE9AG__fieldRow",
  "fieldRowEditing": "Settings-module__MvE9AG__fieldRowEditing",
  "fieldText": "Settings-module__MvE9AG__fieldText",
  "header": "Settings-module__MvE9AG__header",
  "infoButton": "Settings-module__MvE9AG__infoButton",
  "infoPanel": "Settings-module__MvE9AG__infoPanel",
  "inner": "Settings-module__MvE9AG__inner",
  "linkButton": "Settings-module__MvE9AG__linkButton",
  "muted": "Settings-module__MvE9AG__muted",
  "note": "Settings-module__MvE9AG__note",
  "page": "Settings-module__MvE9AG__page",
  "photoActions": "Settings-module__MvE9AG__photoActions",
  "photoRow": "Settings-module__MvE9AG__photoRow",
  "primary": "Settings-module__MvE9AG__primary",
  "secondary": "Settings-module__MvE9AG__secondary",
  "segmented": "Settings-module__MvE9AG__segmented",
  "signOut": "Settings-module__MvE9AG__signOut",
  "text": "Settings-module__MvE9AG__text",
});
}),
"[project]/components/settings/SettingsScreen.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SettingsScreen",
    ()=>SettingsScreen
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$left$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowLeft$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/arrow-left.mjs [app-ssr] (ecmascript) <export default as ArrowLeft>");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/components/settings/Settings.module.css [app-ssr] (css module)");
;
;
;
;
function SettingsScreen({ backHref, photo, account, offers, privacy, signOut }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].page,
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].inner,
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].header,
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                            href: backHref,
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].back,
                            "aria-label": "Back to Profile",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$left$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowLeft$3e$__["ArrowLeft"], {
                                size: 18,
                                "aria-hidden": "true"
                            }, void 0, false, {
                                fileName: "[project]/components/settings/SettingsScreen.tsx",
                                lineNumber: 14,
                                columnNumber: 84
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/components/settings/SettingsScreen.tsx",
                            lineNumber: 14,
                            columnNumber: 9
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].backLabel,
                            children: "Profile"
                        }, void 0, false, {
                            fileName: "[project]/components/settings/SettingsScreen.tsx",
                            lineNumber: 15,
                            columnNumber: 9
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                            className: "sr-only",
                            children: "Settings"
                        }, void 0, false, {
                            fileName: "[project]/components/settings/SettingsScreen.tsx",
                            lineNumber: 15,
                            columnNumber: 58
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/settings/SettingsScreen.tsx",
                    lineNumber: 13,
                    columnNumber: 7
                }, this),
                photo && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                    "aria-labelledby": "settings-photo",
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].card,
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                            id: "settings-photo",
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].cardTitle,
                            children: "Profile photo"
                        }, void 0, false, {
                            fileName: "[project]/components/settings/SettingsScreen.tsx",
                            lineNumber: 19,
                            columnNumber: 9
                        }, this),
                        photo
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/settings/SettingsScreen.tsx",
                    lineNumber: 18,
                    columnNumber: 17
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                    "aria-labelledby": "settings-account",
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].card,
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                            id: "settings-account",
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].cardTitle,
                            children: "Account"
                        }, void 0, false, {
                            fileName: "[project]/components/settings/SettingsScreen.tsx",
                            lineNumber: 24,
                            columnNumber: 9
                        }, this),
                        account
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/settings/SettingsScreen.tsx",
                    lineNumber: 23,
                    columnNumber: 7
                }, this),
                offers && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                    "aria-labelledby": "settings-offers",
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].card,
                    children: offers
                }, void 0, false, {
                    fileName: "[project]/components/settings/SettingsScreen.tsx",
                    lineNumber: 29,
                    columnNumber: 18
                }, this),
                privacy && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                    "aria-labelledby": "settings-privacy",
                    className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].card} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].compactCard}`,
                    children: privacy
                }, void 0, false, {
                    fileName: "[project]/components/settings/SettingsScreen.tsx",
                    lineNumber: 33,
                    columnNumber: 19
                }, this),
                signOut && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$settings$2f$Settings$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].signOut,
                    children: signOut
                }, void 0, false, {
                    fileName: "[project]/components/settings/SettingsScreen.tsx",
                    lineNumber: 38,
                    columnNumber: 19
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/components/settings/SettingsScreen.tsx",
            lineNumber: 12,
            columnNumber: 5
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/settings/SettingsScreen.tsx",
        lineNumber: 11,
        columnNumber: 10
    }, this);
}
}),
];

//# sourceMappingURL=components_022pkcw._.js.map