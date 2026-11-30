module.exports = [
"[project]/components/platform/GolfTripScoring.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "DIRECTION_MARK",
    ()=>DIRECTION_MARK,
    "DecideRow",
    ()=>DecideRow,
    "GolfTripScoring",
    ()=>GolfTripScoring,
    "RevisionHistory",
    ()=>RevisionHistory,
    "scoreShape",
    ()=>scoreShape,
    "sumOf",
    ()=>sumOf
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerStatsSetting$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/playerStatsSetting.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$dom$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-dom.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$lock$2d$keyhole$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__LockKeyhole$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/lock-keyhole.mjs [app-ssr] (ecmascript) <export default as LockKeyhole>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$lock$2d$keyhole$2d$open$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__LockKeyholeOpen$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/lock-keyhole-open.mjs [app-ssr] (ecmascript) <export default as LockKeyholeOpen>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$minus$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Minus$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/minus.mjs [app-ssr] (ecmascript) <export default as Minus>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$plus$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Plus$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/plus.mjs [app-ssr] (ecmascript) <export default as Plus>");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$scoringViewPreference$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/scoringViewPreference.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$liveCards$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/liveCards.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$tripCorrections$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/tripCorrections.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$gps$2f$GolfGpsScreen$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/platform/gps/GolfGpsScreen.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$SubmitCelebration$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/platform/SubmitCelebration.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$golf$2f$holeResult$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/golf/holeResult.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/components/platform/GolfTripScoring.module.css [app-ssr] (css module)");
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
const HOLES = 18;
/** How far a drag has to travel before it counts as a drag rather than a tap on the handle. */ const TAP_SLOP = 6;
/** "Hold for scoring": how long a press must last, and how far the finger may wander, before scoring opens. */ const HOLD_MS = 2000;
const HOLD_SLOP = 10;
function GolfTripScoring({ par, parIsReference = false, initialHoles, playerName = "You", opponentCardMatches = false, courseName, prefill, onSubmit, submittedCard, attesteeName, edits, onCardChange, attestedStrokes, onAttestChange, savedCard, attesteeStrokes, scoresVerified = true, syncStatus, conflicts, onResolveConflict, resetCard, corrections, onRequestCorrection, onDecideCorrection, correctionOpen, solo = false, holeRange = [
    0,
    HOLES
], stats = true, startOpen = false, group, gameSlot, remoteHoles, onParChange }) {
    const [firstHole, endHole] = holeRange;
    const inPlay = (i)=>i >= firstHole && i < endHole;
    const [open, updateOpen] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(startOpen);
    // Stats on my card: required by the organizer, or (when optional) I chose to record them. Play a round: the round's own setting.
    const recordMyStats = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerStatsSetting$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRecordMyStats"])();
    const playerStats = solo ? stats : recordMyStats && stats;
    const [holes, setHoles] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(()=>Array.from({
            length: HOLES
        }, (_, i)=>submittedCard?.strokes[i] ?? savedCard?.holes[i] ?? initialHoles?.[i] ?? null));
    const [holesCompetitor, setHolesCompetitor] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(()=>Array.from({
            length: HOLES
        }, (_, i)=>prefill?.opponentHoles[i] ?? savedCard?.opponentHoles[i] ?? initialHoles?.[i] ?? null));
    const [current, setCurrent] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(()=>{
        const next = Array.from({
            length: HOLES
        }, (_, i)=>savedCard?.holes[i] ?? initialHoles?.[i] ?? null).findIndex((h, i)=>h === null && inPlay(i));
        return next === -1 ? endHole - 1 : next;
    });
    // My stats for each hole: putts, and where the drive (fairway) and approach (green) finished; "center" = hit.
    const [putts, setPutts] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(()=>Array.from({
            length: HOLES
        }, (_, i)=>submittedCard?.putts[i] ?? savedCard?.putts[i] ?? prefill?.putts[i] ?? null));
    const [fairways, setFairways] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(()=>Array.from({
            length: HOLES
        }, (_, i)=>submittedCard?.fairways[i] ?? savedCard?.fairways[i] ?? prefill?.fairways[i] ?? null));
    const [greens, setGreens] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(()=>Array.from({
            length: HOLES
        }, (_, i)=>submittedCard?.greens[i] ?? savedCard?.greens[i] ?? prefill?.greens[i] ?? null));
    const [penalties, setPenalties] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(()=>Array.from({
            length: HOLES
        }, (_, i)=>savedCard?.penalties[i] ?? {
                fairway: false,
                green: false
            }));
    const [confirmOpen, setConfirmOpen] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [submitted, setSubmitted] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(Boolean(submittedCard));
    const [resetToken, setResetToken] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(resetCard?.token);
    if (resetCard && resetCard.token !== resetToken) {
        setResetToken(resetCard.token);
        setHoles(resetCard.card.holes);
        setHolesCompetitor(resetCard.card.opponentHoles);
        setPutts(resetCard.card.putts);
        setFairways(resetCard.card.fairways);
        setGreens(resetCard.card.greens);
        setPenalties(resetCard.card.penalties);
    }
    // A saved round can arrive after the first render (the dev store loads after hydration): take it in once, locked.
    const [loadedCard, setLoadedCard] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(submittedCard);
    if (submittedCard !== loadedCard) {
        setLoadedCard(submittedCard);
        // Also after submit: an organizer change to the saved round shows on the locked card right away.
        if (submittedCard) {
            setHoles(submittedCard.strokes);
            setPutts(submittedCard.putts);
            setFairways(submittedCard.fairways);
            setGreens(submittedCard.greens);
            setSubmitted(true);
            if (submittedCard.penalties) setPenalties(submittedCard.penalties);
        } else if (loadedCard) setSubmitted(false); // the server reopened it (an approved correction)
    }
    // Request Correction (saved trips): which holes, and why.
    const [requesting, setRequesting] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [correctionHoles, setCorrectionHoles] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])([]);
    const [correctionReason, setCorrectionReason] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const [correctionError, setCorrectionError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [correctionBusy, setCorrectionBusy] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    async function sendCorrection() {
        if (!onRequestCorrection) return;
        setCorrectionBusy(true);
        setCorrectionError(null);
        const answer = await onRequestCorrection(correctionHoles, correctionReason).catch(()=>({
                ok: false,
                message: "Couldn't send the request. Try again."
            }));
        setCorrectionBusy(false);
        if (!answer.ok) {
            setCorrectionError(answer.message ?? "Couldn't send the request. Try again.");
            return;
        }
        setRequesting(false);
        setCorrectionHoles([]);
        setCorrectionReason("");
    }
    // Shared rounds: take in a score the host changed for me on their phone (holes they didn't change are left alone).
    const remoteKey = remoteHoles ? JSON.stringify(remoteHoles) : null;
    const [seenRemote, setSeenRemote] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(remoteKey);
    if (remoteKey !== seenRemote) {
        setSeenRemote(remoteKey);
        if (remoteHoles && !submitted) setHoles((mine)=>mine.map((h, i)=>remoteHoles[i] != null && remoteHoles[i] !== h ? remoteHoles[i] : h));
    }
    const [madeUpName] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(()=>randomOpponentName());
    const opponentName = attesteeName ?? madeUpName;
    // The GPS and Scorecard pills swap the pulled-up sheet to their own view (same sheet, no page change); tapping again returns to scoring.
    const [view, setView] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("scoring");
    const [lockedView, setLockedView] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(()=>{
        try {
            const saved = localStorage.getItem("golfTripScoringLockedView");
            return saved === "gps" || saved === "scorecard" ? saved : null;
        } catch  {
            return null;
        }
    });
    const setOpen = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useCallback"])((next)=>{
        const value = typeof next === "function" ? next(open) : next;
        if (value && !open) setView(lockedView ?? "scoring");
        updateOpen(value);
    }, [
        open,
        lockedView
    ]);
    function toggleLock(next) {
        const value = lockedView === next ? null : next;
        setLockedView(value);
        if (value) setView(value);
        try {
            if (value) localStorage.setItem("golfTripScoringLockedView", value);
            else localStorage.removeItem("golfTripScoringLockedView");
        } catch  {}
    }
    const toggleView = (next)=>setView((value)=>value === next ? "scoring" : next);
    const sheetRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    const handleRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    const spacerRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    const drag = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    const [dragOffset, setDragOffset] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    // Tapping the bar to tuck the sheet away slides it down fast (100 ms); opening and dragging keep the normal speed.
    const [fastClose, setFastClose] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const tapToggle = ()=>{
        setFastClose(open);
        setOpen(!open);
    };
    /** How far the sheet travels between open and closed, for the grow-to-full-screen progress while dragging. */ const [dragRange, setDragRange] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(0);
    const chipsRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    // The player's scorecard view (General settings). "slide" is the pull-up sheet; the others open scoring full screen.
    const scoringView = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$scoringViewPreference$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useScoringView"])();
    const fullScreen = scoringView !== "slide";
    // Hold for scoring: pressing an empty spot anywhere on the page for HOLD_MS opens scoring. Buttons, links, fields
    // and scrolling still work normally; moving the finger or lifting it early cancels.
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        if (scoringView !== "hold" || open) return;
        let timer, start = null;
        const cancel = ()=>{
            window.clearTimeout(timer);
            timer = undefined;
            start = null;
        };
        const down = (event)=>{
            if (event.target instanceof Element && event.target.closest("button, a, input, select, textarea, label, [role=switch], [role=tab], [role=dialog]")) return;
            start = {
                x: event.clientX,
                y: event.clientY
            };
            timer = window.setTimeout(()=>{
                cancel();
                setView("scoring");
                setOpen(true);
            }, HOLD_MS);
        };
        const move = (event)=>{
            if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > HOLD_SLOP) cancel();
        };
        const menu = (event)=>{
            if (timer !== undefined) event.preventDefault();
        }; // no phone long-press menu mid-hold
        document.addEventListener("pointerdown", down);
        document.addEventListener("pointermove", move);
        document.addEventListener("pointerup", cancel);
        document.addEventListener("pointercancel", cancel);
        document.addEventListener("scroll", cancel, true);
        document.addEventListener("contextmenu", menu);
        return ()=>{
            cancel();
            document.removeEventListener("pointerdown", down);
            document.removeEventListener("pointermove", move);
            document.removeEventListener("pointerup", cancel);
            document.removeEventListener("pointercancel", cancel);
            document.removeEventListener("scroll", cancel, true);
            document.removeEventListener("contextmenu", menu);
        };
    }, [
        scoringView,
        open,
        setOpen
    ]);
    // Keep the current hole's chip in view in the sideways hole picker (on open and whenever the hole changes).
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        const strip = chipsRef.current;
        const chip = strip?.children[current - firstHole];
        if (strip && chip) strip.scrollTo({
            left: chip.offsetLeft - (strip.clientWidth - chip.offsetWidth) / 2,
            behavior: "smooth"
        });
    }, [
        current,
        open,
        firstHole
    ]);
    // Collapsed, the sheet is pushed down so only its handle shows above the strip the bottom menu covers.
    const closedOffset = ()=>(sheetRef.current?.offsetHeight ?? 0) - (handleRef.current?.offsetHeight ?? 0) - (spacerRef.current?.offsetHeight ?? 0);
    const suppressDragClickUntil = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(0);
    // A brief stationary press arms page-wide touch dragging in Slide mode without taking over quick scrolling.
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        if (fullScreen || confirmOpen) return;
        let gesture = null;
        let timer;
        const clear = ()=>{
            clearTimeout(timer);
            gesture = null;
        };
        const start = (event)=>{
            if (event.touches.length !== 1 || event.target instanceof Element && (handleRef.current?.contains(event.target) || event.target.closest('[role="dialog"], input, textarea, select'))) {
                clear();
                return;
            }
            const t = event.touches[0];
            const closed = closedOffset();
            gesture = {
                id: t.identifier,
                x: t.clientX,
                y: t.clientY,
                armed: false,
                moved: false,
                offset: open ? 0 : closed,
                closed
            };
            timer = setTimeout(()=>{
                if (gesture) gesture.armed = true;
            }, 200);
        };
        const move = (event)=>{
            const g = gesture;
            if (!g) return;
            if (event.touches.length !== 1) {
                clear();
                setDragOffset(null);
                return;
            }
            const t = Array.from(event.touches).find((touch)=>touch.identifier === g.id);
            if (!t) return;
            const dy = t.clientY - g.y, dx = t.clientX - g.x;
            if (!g.armed) {
                if (Math.hypot(dx, dy) > TAP_SLOP) clear();
                return;
            }
            if (!g.moved && Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > TAP_SLOP) {
                clear();
                return;
            }
            if (Math.abs(dy) < TAP_SLOP && !g.moved) return;
            if (!event.cancelable) {
                clear();
                setDragOffset(null);
                return;
            }
            event.preventDefault();
            g.moved = true;
            suppressDragClickUntil.current = Date.now() + 800;
            g.offset = Math.min(Math.max((open ? 0 : g.closed) + dy, 0), g.closed);
            setDragRange(g.closed);
            setDragOffset(g.offset);
        };
        const end = ()=>{
            if (gesture?.moved) {
                setFastClose(false);
                setOpen(gesture.offset < gesture.closed / 2);
            }
            clear();
            setDragOffset(null);
        };
        const cancel = ()=>{
            clear();
            setDragOffset(null);
        };
        const click = (event)=>{
            if (Date.now() < suppressDragClickUntil.current) {
                event.preventDefault();
                event.stopImmediatePropagation();
                suppressDragClickUntil.current = 0;
            }
        };
        const menu = (event)=>{
            if (gesture?.armed) event.preventDefault();
        };
        document.addEventListener('touchstart', start, {
            passive: true
        });
        document.addEventListener('touchmove', move, {
            passive: false
        });
        document.addEventListener('touchend', end);
        document.addEventListener('touchcancel', cancel);
        document.addEventListener('click', click, true);
        document.addEventListener('contextmenu', menu);
        return ()=>{
            clear();
            document.removeEventListener('touchstart', start);
            document.removeEventListener('touchmove', move);
            document.removeEventListener('touchend', end);
            document.removeEventListener('touchcancel', cancel);
            document.removeEventListener('click', click, true);
            document.removeEventListener('contextmenu', menu);
        };
    }, [
        fullScreen,
        confirmOpen,
        open,
        setOpen
    ]);
    function onPointerDown(event) {
        const closed = closedOffset();
        drag.current = {
            startY: event.clientY,
            startOffset: open ? 0 : closed,
            closedOffset: closed,
            moved: false,
            onLabel: !!event.target.closest("." + __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].handleLabel)
        };
        setDragRange(closed);
        event.currentTarget.setPointerCapture(event.pointerId);
    }
    function onPointerMove(event) {
        const d = drag.current;
        if (!d) return;
        const dy = event.clientY - d.startY;
        if (!d.moved && Math.abs(dy) < TAP_SLOP) return;
        d.moved = true;
        setDragOffset(Math.min(Math.max(d.startOffset + dy, 0), d.closedOffset));
    }
    function onPointerUp() {
        const d = drag.current;
        drag.current = null;
        if (!d) return;
        // While open, a tap on the Scoring pill is a view button like GPS / Card (back to score entry), not a collapse.
        if (!d.moved && open && d.onLabel) setView("scoring");
        else if (!d.moved) tapToggle(); // a tap toggles
        else {
            setFastClose(false);
            setOpen((dragOffset ?? d.startOffset) < d.closedOffset / 2);
        } // a drag snaps to whichever end is closer
        setDragOffset(null);
    }
    const strokes = holes[current];
    const holePar = par?.[current];
    // What an untouched score box shows: par (dev preview, Play a round), or "—" on saved trips, where par is reference only
    // (it shows as "Par N" on the hole). + / − still start from par and only ever change this hole.
    const shownPar = parIsReference ? undefined : holePar;
    const played = holes.map((h, i)=>({
            h,
            p: par?.[i],
            i
        })).filter((x)=>x.h !== null && inPlay(x.i));
    const thru = played.length;
    const toPar = par ? played.reduce((sum, x)=>sum + x.h - (x.p ?? 0), 0) : null;
    // Step 6: with an open correction only its holes can change (the database refuses the rest too).
    const ownEditable = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$tripCorrections$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["holeEditable"])(correctionOpen?.own, submitted, current + 1);
    const attestEditable = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$tripCorrections$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["holeEditable"])(correctionOpen?.attest, submitted, current + 1);
    function step(delta) {
        if (!ownEditable) return;
        setHoles((current_)=>current_.map((h, i)=>{
                if (i !== current) return h;
                const start = h ?? holePar ?? 4; // untouched scores display par until edited or submitted
                return Math.min(Math.max(start + delta, 1), 15);
            }));
    }
    function stepCompetitor(delta) {
        if (!attestEditable) return;
        setHolesCompetitor((current_)=>current_.map((h, i)=>{
                if (i !== current) return h;
                const start = h ?? holePar ?? 4;
                return Math.min(Math.max(start + delta, 1), 15);
            }));
    }
    function stepGroup(player, delta) {
        if (!group) return;
        group.onChange(group.strokes.map((row, g)=>g !== player ? row : row.map((h, i)=>i !== current ? h : Math.min(Math.max((h ?? holePar ?? 4) + delta, 1), 15))));
    }
    const setForHole = (setter, value)=>setter((values)=>values.map((v, i)=>i === current ? value : v));
    const submittedHoles = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$liveCards$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["countedStrokes"])(holes, par, parIsReference);
    const submittedOpponentHoles = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$liveCards$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["countedStrokes"])(holesCompetitor, par, parIsReference);
    // Player Stats off (Organizer → Player Scoring, or Play a round setup): a hole only needs the score(s).
    const holeFilled = (i)=>submittedHoles[i] !== null && (solo || submittedOpponentHoles[i] !== null) && (!playerStats || putts[i] !== null && greens[i] !== null && (par?.[i] === 3 || fairways[i] !== null));
    const complete = submittedHoles.every((_, i)=>!inPlay(i) || holeFilled(i));
    // The last hole has no next hole: its button opens the Card (where Submit & Save is) once that hole is filled in.
    const lastHole = current === endHole - 1;
    // Each player is checked against the other phone: my scores for myself vs what my opponent entered for me, and what I
    // entered for my opponent vs what they entered for themselves. With a dev prefill the other phone's card is the starting
    // card (plus any otherCardDiff); otherwise opponentCardMatches stands in for both. Green = agrees, red = needs fixing.
    const [otherCard] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(()=>{
        if (!prefill) return null;
        const card = {
            me: Array.from({
                length: HOLES
            }, (_, i)=>initialHoles?.[i] ?? par?.[i] ?? null),
            opponent: Array.from({
                length: HOLES
            }, (_, i)=>prefill.opponentHoles[i] ?? par?.[i] ?? null)
        };
        const diff = prefill.otherCardDiff;
        if (diff) card[diff.player][diff.hole] = Math.max(1, (card[diff.player][diff.hole] ?? par?.[diff.hole] ?? 4) + diff.delta);
        return card;
    });
    const sameAs = (mine, theirs)=>mine.every((value, i)=>value === theirs[i]);
    // My score vs what my attester entered for me: their real entries once there are any, else the simulator stand-in.
    // Someone else's untouched hole counts as par, same as mine.
    // (Saved trips: par is reference only, so nobody's untouched hole counts as anything.)
    const parFilled = (values)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$liveCards$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["countedStrokes"])(values, par, parIsReference);
    const fromAttester = attestedStrokes?.some((h)=>h !== null) ? parFilled(attestedStrokes) : null;
    const meMatches = solo ? true : fromAttester ? sameAs(submittedHoles, fromAttester) : otherCard ? sameAs(submittedHoles, otherCard.me) : opponentCardMatches;
    const opponentMatches = attesteeStrokes ? sameAs(submittedOpponentHoles, parFilled(attesteeStrokes)) : otherCard ? sameAs(submittedOpponentHoles, otherCard.opponent) : opponentCardMatches;
    // Only my own score has to match my attester's (owner decision): the column I keep for someone else is shown, never blocks me.
    // Step 6: corrected holes whose old attestation was cleared and my attester hasn't entered again yet.
    const awaitingAttest = (correctionOpen?.own ?? []).filter((h)=>(attestedStrokes?.[h - 1] ?? null) === null);
    const readyToSubmit = complete && meMatches && awaitingAttest.length === 0 && scoresVerified && (syncStatus === undefined || syncStatus === "synced");
    // Saved trips: one status line. Verified only when everything of mine is synced and my attester agrees on all 18.
    const statusLabel = syncStatus === undefined ? null : submitted ? "Submitted" : syncStatus === "conflict" ? "Conflict" : syncStatus === "pending" ? "Saved locally · Pending sync" : complete && meMatches && scoresVerified ? "Verified" : "Synced";
    // The live card (dev): reported only when something changed, so the store isn't written on every render. My
    // attester's strokes for me come from the other phone (otherCard), or stand in from the simulator's card setting.
    const attestStrokes = fromAttester ?? (otherCard ? otherCard.me : submittedHoles.map((h)=>opponentCardMatches ? h : null));
    const liveKey = !submitted && (thru > 0 || putts.some((p)=>p !== null)) ? JSON.stringify((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$liveCards$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["sheetCardFromScoring"])({
        holes,
        par,
        parIsReference,
        putts,
        fairways,
        greens,
        penalties,
        attestStrokes
    })) : null;
    const reportCard = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(onCardChange);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        reportCard.current = onCardChange;
    }, [
        onCardChange
    ]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        if (liveKey) reportCard.current?.(JSON.parse(liveKey));
    }, [
        liveKey
    ]);
    // The second phone: once I've entered anything for the player I attest, my column (untouched holes = par) goes to their card.
    const attestKey = (!submitted || correctionOpen?.attest) && holesCompetitor.some((h)=>h !== null) ? JSON.stringify({
        strokes: submittedOpponentHoles,
        entered: holesCompetitor.map((h)=>h !== null)
    }) : null;
    const reportAttest = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(onAttestChange);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        reportAttest.current = onAttestChange;
    }, [
        onAttestChange
    ]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        if (!attestKey) return;
        const sent = JSON.parse(attestKey);
        reportAttest.current?.(sent.strokes, sent.entered);
    }, [
        attestKey
    ]);
    // Submit Score plays the full-screen moment over the now-locked card.
    const [celebration, setCelebration] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [submitting, setSubmitting] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [submitError, setSubmitError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    // Colours show once the card is complete (or submitted): green when that player's scores agree, red when they don't.
    const check = (matches)=>(complete || submitted) && (scoresVerified || submitted) ? matches ? "ok" : "wrong" : null;
    // While dragging, the sheet follows the finger and grows toward full screen as it rises (--sheet-open: 0 closed → 1 open).
    const style = dragOffset !== null ? {
        transform: `translateY(${dragOffset}px)`,
        transition: "none",
        "--sheet-open": dragRange > 0 ? 1 - dragOffset / dragRange : 1
    } : undefined;
    // Full-screen views: closed shows nothing ("hold") or a Scoring button where Next hole sits ("button").
    if (fullScreen && !open) return scoringView === "button" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].frame,
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
            type: "button",
            className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].nextHoleButton} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].openScoringButton}`,
            onClick: ()=>{
                setView("scoring");
                setOpen(true);
            },
            children: "Scoring"
        }, void 0, false, {
            fileName: "[project]/components/platform/GolfTripScoring.tsx",
            lineNumber: 399,
            columnNumber: 37
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/platform/GolfTripScoring.tsx",
        lineNumber: 399,
        columnNumber: 7
    }, this) : null;
    // Pulled up (or being dragged), a dimmed layer covers the rest of the page, bottom menu included, so nothing
    // behind the sheet can be tapped; the sheet sits above it.
    const blocking = !fullScreen && (open || dragOffset !== null);
    // The GPS prototype (dev only): its satellite map fills the whole sheet, with the handle, pills and yardages on top.
    const showGpsMap = view === "gps" && ("TURBOPACK compile-time value", "development") === "development";
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
        children: [
            blocking && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].backdrop,
                "aria-hidden": true
            }, void 0, false, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 407,
                columnNumber: 25
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].frame} ${fullScreen ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].frameFull : ""} ${blocking ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].frameAbove : ""}`,
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                    ref: sheetRef,
                    "data-scroll-modal": blocking || undefined,
                    className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].sheet} ${open ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].open : ""} ${dragOffset !== null ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].dragging : ""} ${fastClose ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].fastClose : ""} ${fullScreen ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].sheetFull : ""} ${fullScreen && view === "gps" ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].gpsFullScreen : ""} ${!fullScreen && showGpsMap ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].gpsOverlay : ""}`,
                    style: style,
                    "aria-label": "Scoring",
                    children: [
                        open && [
                            "gps",
                            "scorecard"
                        ].map((target)=>{
                            const label = target === "gps" ? "GPS" : "Card";
                            const locked = lockedView === target;
                            const Icon = locked ? __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$lock$2d$keyhole$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__LockKeyhole$3e$__["LockKeyhole"] : __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$lock$2d$keyhole$2d$open$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__LockKeyholeOpen$3e$__["LockKeyholeOpen"];
                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: [
                                    __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].scorecardButton,
                                    target === "gps" ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].scorecardButtonLeft + " " + __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].gpsButton : ""
                                ].join(" "),
                                "data-active": view === target,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].pillLabel,
                                        "aria-pressed": view === target,
                                        "aria-label": view === target ? "Back to scoring" : "Open " + label,
                                        onClick: ()=>toggleView(target),
                                        children: label
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                        lineNumber: 414,
                                        columnNumber: 9
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].pillLock,
                                        "aria-pressed": locked,
                                        "aria-label": locked ? "Unlock " + label + " default scoring view" : "Lock " + label + " as default scoring view",
                                        onClick: ()=>toggleLock(target),
                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(Icon, {
                                            size: 14,
                                            "aria-hidden": "true"
                                        }, void 0, false, {
                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                            lineNumber: 415,
                                            columnNumber: 229
                                        }, this)
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                        lineNumber: 415,
                                        columnNumber: 9
                                    }, this)
                                ]
                            }, target, true, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 413,
                                columnNumber: 14
                            }, this);
                        }),
                        open && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].exitButton,
                            onClick: ()=>setOpen(false),
                            children: "EXIT"
                        }, void 0, false, {
                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                            lineNumber: 418,
                            columnNumber: 14
                        }, this),
                        fullScreen ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].fullTopBar,
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].handleLabel,
                                onClick: ()=>setView("scoring"),
                                children: "Scoring"
                            }, void 0, false, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 419,
                                columnNumber: 54
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                            lineNumber: 419,
                            columnNumber: 19
                        }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            ref: handleRef,
                            type: "button",
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].handle,
                            "aria-expanded": open,
                            "aria-controls": "trip-scoring-body",
                            onPointerDown: onPointerDown,
                            onPointerMove: onPointerMove,
                            onPointerUp: onPointerUp,
                            onPointerCancel: onPointerUp,
                            onKeyDown: (event)=>{
                                if (event.key === "Enter" || event.key === " ") {
                                    event.preventDefault();
                                    tapToggle();
                                }
                            },
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].grabber,
                                    "aria-hidden": true
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 422,
                                    columnNumber: 7
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].handleMeta,
                                    children: thru > 0 && !open && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                children: toPar !== null ? formatToPar(toPar) : "—"
                                            }, void 0, false, {
                                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                lineNumber: 426,
                                                columnNumber: 11
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                "aria-hidden": true,
                                                children: "•"
                                            }, void 0, false, {
                                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                lineNumber: 427,
                                                columnNumber: 11
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                children: [
                                                    "Thru ",
                                                    thru
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                lineNumber: 428,
                                                columnNumber: 11
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                        lineNumber: 425,
                                        columnNumber: 31
                                    }, this)
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 423,
                                    columnNumber: 7
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].handleLabel,
                                    children: "Scoring"
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 431,
                                    columnNumber: 7
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                            lineNumber: 419,
                            columnNumber: 167
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            id: "trip-scoring-body",
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].body,
                            inert: !open,
                            children: [
                                view === "gps" ? showGpsMap ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$gps$2f$GolfGpsScreen$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["GolfGpsScreen"], {
                                    holeNumber: current + 1,
                                    className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].gpsMap} ${fullScreen ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].gpsMapFull : __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].gpsMapFill}`
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 436,
                                    columnNumber: 38
                                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(GpsSection, {
                                    hole: current + 1,
                                    holePar: holePar
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 436,
                                    columnNumber: 168
                                }, this) : view === "scorecard" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                                    children: [
                                        courseName && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].scorecardCourse,
                                            children: courseName
                                        }, void 0, false, {
                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                            lineNumber: 438,
                                            columnNumber: 26
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(ScorecardSection, {
                                            solo: solo,
                                            holeRange: holeRange,
                                            groupNames: group?.names,
                                            groupHoles: group?.strokes,
                                            par: par,
                                            parIsReference: parIsReference,
                                            holes: holes,
                                            opponentHoles: holesCompetitor,
                                            playerName: playerName,
                                            opponentName: opponentName,
                                            putts: putts,
                                            fairways: fairways,
                                            greens: greens,
                                            myTotal: sumOf(submittedHoles.map((h, i)=>inPlay(i) ? h : null)),
                                            opponentTotal: sumOf(submittedOpponentHoles),
                                            myCheck: check(meMatches),
                                            opponentCheck: check(opponentMatches),
                                            edits: edits
                                        }, void 0, false, {
                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                            lineNumber: 439,
                                            columnNumber: 11
                                        }, this),
                                        conflicts && conflicts.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].conflicts,
                                            role: "group",
                                            "aria-label": "Score conflicts",
                                            children: conflicts.map((c)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].conflictRow,
                                                    children: [
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            children: [
                                                                c.label,
                                                                ": yours ",
                                                                c.mine,
                                                                " · saved ",
                                                                c.saved
                                                            ]
                                                        }, void 0, true, {
                                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                            lineNumber: 443,
                                                            columnNumber: 83
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                            type: "button",
                                                            onClick: ()=>onResolveConflict?.(c.key, "mine"),
                                                            children: "Keep mine"
                                                        }, void 0, false, {
                                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                            lineNumber: 444,
                                                            columnNumber: 15
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                            type: "button",
                                                            onClick: ()=>onResolveConflict?.(c.key, "saved"),
                                                            children: "Use saved"
                                                        }, void 0, false, {
                                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                            lineNumber: 445,
                                                            columnNumber: 15
                                                        }, this)
                                                    ]
                                                }, c.key, true, {
                                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                    lineNumber: 443,
                                                    columnNumber: 35
                                                }, this))
                                        }, void 0, false, {
                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                            lineNumber: 442,
                                            columnNumber: 49
                                        }, this),
                                        statusLabel && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].syncStatus,
                                            "data-state": statusLabel.split(" ")[0].toLowerCase(),
                                            role: "status",
                                            children: [
                                                statusLabel === "Submitted" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$lock$2d$keyhole$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__LockKeyhole$3e$__["LockKeyhole"], {
                                                    size: 11,
                                                    "aria-hidden": "true"
                                                }, void 0, false, {
                                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                    lineNumber: 447,
                                                    columnNumber: 159
                                                }, this),
                                                " ",
                                                statusLabel
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                            lineNumber: 447,
                                            columnNumber: 27
                                        }, this),
                                        submitError && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].syncStatus,
                                            "data-state": "conflict",
                                            role: "alert",
                                            children: submitError
                                        }, void 0, false, {
                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                            lineNumber: 448,
                                            columnNumber: 27
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(CorrectionNotes, {
                                            open: correctionOpen,
                                            awaiting: awaitingAttest,
                                            attesteeName: opponentName
                                        }, void 0, false, {
                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                            lineNumber: 449,
                                            columnNumber: 11
                                        }, this),
                                        corrections && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(CorrectionsPanel, {
                                            corrections: corrections,
                                            submitted: submitted,
                                            requesting: requesting,
                                            busy: correctionBusy,
                                            error: correctionError,
                                            holes: correctionHoles,
                                            reason: correctionReason,
                                            canRequest: Boolean(onRequestCorrection),
                                            onDecide: onDecideCorrection,
                                            onOpen: ()=>{
                                                setRequesting(true);
                                                setCorrectionError(null);
                                            },
                                            onCancel: ()=>setRequesting(false),
                                            onSend: ()=>void sendCorrection(),
                                            onToggleHole: (h)=>setCorrectionHoles((list)=>list.includes(h) ? list.filter((x)=>x !== h) : [
                                                        ...list,
                                                        h
                                                    ].sort((a, b)=>a - b)),
                                            onReason: setCorrectionReason
                                        }, void 0, false, {
                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                            lineNumber: 450,
                                            columnNumber: 27
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                            type: "button",
                                            className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].nextHoleButton} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].submitSave}`,
                                            disabled: !readyToSubmit || submitted || submitting,
                                            onClick: ()=>setConfirmOpen(true),
                                            children: submitted ? "Submitted" : submitting ? "Submitting…" : "Submit & Save"
                                        }, void 0, false, {
                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                            lineNumber: 455,
                                            columnNumber: 11
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 437,
                                    columnNumber: 34
                                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].holeSelection,
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].holeHeader,
                                                    children: [
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dl", {
                                                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].holeStat,
                                                            children: [
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dt", {
                                                                    children: "Thru"
                                                                }, void 0, false, {
                                                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                                    lineNumber: 461,
                                                                    columnNumber: 41
                                                                }, this),
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dd", {
                                                                    children: thru
                                                                }, void 0, false, {
                                                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                                    lineNumber: 461,
                                                                    columnNumber: 54
                                                                }, this)
                                                            ]
                                                        }, void 0, true, {
                                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                            lineNumber: 461,
                                                            columnNumber: 9
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].holeTitle,
                                                            children: [
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].holeNumber,
                                                                    children: [
                                                                        "Hole ",
                                                                        current + 1
                                                                    ]
                                                                }, void 0, true, {
                                                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                                    lineNumber: 463,
                                                                    columnNumber: 11
                                                                }, this),
                                                                onParChange && !submitted ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                                    type: "button",
                                                                    className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].holePar} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].holeParEdit}`,
                                                                    "aria-label": `Par ${holePar ?? 4} for hole ${current + 1}. Tap to change`,
                                                                    onClick: ()=>onParChange(current, (holePar ?? 4) >= 6 ? 3 : (holePar ?? 4) + 1),
                                                                    children: [
                                                                        "Par ",
                                                                        holePar ?? "—",
                                                                        " ✎"
                                                                    ]
                                                                }, void 0, true, {
                                                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                                    lineNumber: 465,
                                                                    columnNumber: 15
                                                                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].holePar,
                                                                    children: [
                                                                        "Par ",
                                                                        holePar ?? "—"
                                                                    ]
                                                                }, void 0, true, {
                                                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                                    lineNumber: 466,
                                                                    columnNumber: 15
                                                                }, this)
                                                            ]
                                                        }, void 0, true, {
                                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                            lineNumber: 462,
                                                            columnNumber: 9
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dl", {
                                                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].holeStat,
                                                            children: [
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dt", {
                                                                    children: "To Par"
                                                                }, void 0, false, {
                                                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                                    lineNumber: 468,
                                                                    columnNumber: 41
                                                                }, this),
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dd", {
                                                                    children: toPar !== null && thru ? formatToPar(toPar) : "—"
                                                                }, void 0, false, {
                                                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                                    lineNumber: 468,
                                                                    columnNumber: 56
                                                                }, this)
                                                            ]
                                                        }, void 0, true, {
                                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                            lineNumber: 468,
                                                            columnNumber: 9
                                                        }, this)
                                                    ]
                                                }, void 0, true, {
                                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                    lineNumber: 460,
                                                    columnNumber: 7
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    ref: chipsRef,
                                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].holes,
                                                    role: "group",
                                                    "aria-label": "Holes",
                                                    children: holes.map((h, i)=>{
                                                        if (!inPlay(i)) return null;
                                                        const correctable = Boolean(correctionOpen?.own?.includes(i + 1) || correctionOpen?.attest?.includes(i + 1));
                                                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                            type: "button",
                                                            "aria-pressed": i === current,
                                                            "aria-label": `Hole ${i + 1}${h !== null ? `, ${h} strokes` : ""}${correctable ? ", can be corrected" : ""}`,
                                                            "data-correctable": correctable || undefined,
                                                            className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].holeChip} ${h !== null ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].holeChipFilled : ""} ${i === current ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].holeChipActive : ""}`,
                                                            onClick: ()=>setCurrent(i),
                                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].holeChipNumber,
                                                                children: i + 1
                                                            }, void 0, false, {
                                                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                                lineNumber: 476,
                                                                columnNumber: 11
                                                            }, this)
                                                        }, i, false, {
                                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                            lineNumber: 473,
                                                            columnNumber: 18
                                                        }, this);
                                                    })
                                                }, void 0, false, {
                                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                    lineNumber: 471,
                                                    columnNumber: 7
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(CorrectionNotes, {
                                                    open: correctionOpen,
                                                    awaiting: awaitingAttest,
                                                    attesteeName: opponentName
                                                }, void 0, false, {
                                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                    lineNumber: 479,
                                                    columnNumber: 7
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                            lineNumber: 459,
                                            columnNumber: 7
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].stepperWrap,
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].scoreSplit,
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(ScoreCard, {
                                                        label: "My Score",
                                                        strokes: strokes,
                                                        holePar: shownPar,
                                                        step: step,
                                                        disabled: !ownEditable,
                                                        compact: true
                                                    }, void 0, false, {
                                                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                        lineNumber: 486,
                                                        columnNumber: 11
                                                    }, this),
                                                    !solo && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(ScoreCard, {
                                                        label: `${opponentName} Score`,
                                                        strokes: holesCompetitor[current],
                                                        holePar: shownPar,
                                                        step: stepCompetitor,
                                                        disabled: !attestEditable,
                                                        compact: true
                                                    }, void 0, false, {
                                                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                        lineNumber: 487,
                                                        columnNumber: 21
                                                    }, this),
                                                    group?.names.map((name, g)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(ScoreCard, {
                                                            label: name,
                                                            strokes: group.strokes[g][current],
                                                            holePar: shownPar,
                                                            step: (delta)=>stepGroup(g, delta),
                                                            disabled: submitted || group.editable?.[g] === false,
                                                            compact: true
                                                        }, g, false, {
                                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                            lineNumber: 488,
                                                            columnNumber: 42
                                                        }, this))
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                lineNumber: 485,
                                                columnNumber: 9
                                            }, this)
                                        }, void 0, false, {
                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                            lineNumber: 483,
                                            columnNumber: 7
                                        }, this),
                                        playerStats && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].puttsWrap,
                                                    "aria-label": "Putts",
                                                    children: [
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].puttsLabel,
                                                            children: "Putts"
                                                        }, void 0, false, {
                                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                            lineNumber: 494,
                                                            columnNumber: 9
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].putts,
                                                            role: "group",
                                                            "aria-label": "Putts selector",
                                                            children: [
                                                                0,
                                                                1,
                                                                2,
                                                                3,
                                                                4
                                                            ].map((value)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                                    type: "button",
                                                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].puttOption,
                                                                    "aria-pressed": putts[current] === value,
                                                                    disabled: !ownEditable,
                                                                    onClick: ()=>setForHole(setPutts, value),
                                                                    children: value === 4 ? "4+" : value
                                                                }, value, false, {
                                                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                                    lineNumber: 496,
                                                                    columnNumber: 43
                                                                }, this))
                                                        }, void 0, false, {
                                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                            lineNumber: 495,
                                                            columnNumber: 9
                                                        }, this)
                                                    ]
                                                }, void 0, true, {
                                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                    lineNumber: 493,
                                                    columnNumber: 7
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].compassRow,
                                                    "aria-label": "Shot direction",
                                                    children: [
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(Compass, {
                                                            label: "FWY",
                                                            value: fairways[current],
                                                            onChange: (value)=>setForHole(setFairways, value),
                                                            disabled: !ownEditable || holePar === 3
                                                        }, void 0, false, {
                                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                            lineNumber: 503,
                                                            columnNumber: 9
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].penaltyColumn,
                                                            role: "group",
                                                            "aria-label": "Penalties",
                                                            children: [
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].compassLabel,
                                                                    children: "PEN"
                                                                }, void 0, false, {
                                                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                                    lineNumber: 505,
                                                                    columnNumber: 11
                                                                }, this),
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].penaltyButtons,
                                                                    children: [
                                                                        [
                                                                            'fairway',
                                                                            'FWY'
                                                                        ],
                                                                        [
                                                                            'green',
                                                                            'GRN'
                                                                        ]
                                                                    ].map(([key, label])=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                                            type: "button",
                                                                            className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].compassCenter} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].penaltyButton}`,
                                                                            "aria-label": `${label} penalty`,
                                                                            "aria-pressed": penalties[current][key],
                                                                            disabled: !ownEditable || key === "fairway" && holePar === 3,
                                                                            onClick: ()=>setPenalties((values)=>values.map((value, i)=>i === current ? {
                                                                                            ...value,
                                                                                            [key]: !value[key]
                                                                                        } : value)),
                                                                            children: label
                                                                        }, key, false, {
                                                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                                            lineNumber: 507,
                                                                            columnNumber: 86
                                                                        }, this))
                                                                }, void 0, false, {
                                                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                                    lineNumber: 506,
                                                                    columnNumber: 11
                                                                }, this)
                                                            ]
                                                        }, void 0, true, {
                                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                            lineNumber: 504,
                                                            columnNumber: 9
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(Compass, {
                                                            label: "GIR",
                                                            value: greens[current],
                                                            onChange: (value)=>setForHole(setGreens, value),
                                                            disabled: !ownEditable
                                                        }, void 0, false, {
                                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                            lineNumber: 513,
                                                            columnNumber: 9
                                                        }, this)
                                                    ]
                                                }, void 0, true, {
                                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                                    lineNumber: 501,
                                                    columnNumber: 7
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                            lineNumber: 492,
                                            columnNumber: 23
                                        }, this),
                                        gameSlot?.(current),
                                        lastHole ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                            type: "button",
                                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].nextHoleButton,
                                            disabled: !holeFilled(current),
                                            onClick: ()=>setView("scorecard"),
                                            children: "Scorecard"
                                        }, void 0, false, {
                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                            lineNumber: 518,
                                            columnNumber: 19
                                        }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                            type: "button",
                                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].nextHoleButton,
                                            "aria-label": "Next hole",
                                            onClick: ()=>setCurrent((value)=>Math.min(value + 1, endHole - 1)),
                                            children: "Next hole"
                                        }, void 0, false, {
                                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                            lineNumber: 520,
                                            columnNumber: 19
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 457,
                                    columnNumber: 11
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    ref: spacerRef,
                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].navSpacer,
                                    "aria-hidden": true
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 524,
                                    columnNumber: 7
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                            lineNumber: 434,
                            columnNumber: 5
                        }, this),
                        confirmOpen && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$dom$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["createPortal"])(/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].confirmOverlay,
                            role: "dialog",
                            "aria-modal": "true",
                            "aria-label": "Submit score confirmation",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].confirmDialog,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].confirmPrompt,
                                        children: "Are you sure?"
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                        lineNumber: 528,
                                        columnNumber: 9
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].keepEditingButton,
                                        onClick: ()=>setConfirmOpen(false),
                                        children: "Keep Editing"
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                        lineNumber: 529,
                                        columnNumber: 9
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].submitScoreButton,
                                        onClick: async ()=>{
                                            setConfirmOpen(false);
                                            setSubmitError(null);
                                            // Saved trips and Play a round: the server decides. Nothing locks or celebrates until it says the card is submitted.
                                            const outcome = onSubmit?.({
                                                strokes: submittedHoles.map((h)=>h ?? 0),
                                                putts,
                                                fairways,
                                                greens,
                                                penalties
                                            });
                                            if (outcome instanceof Promise) {
                                                setSubmitting(true);
                                                const answer = await outcome.catch(()=>({
                                                        ok: false,
                                                        message: "Couldn't submit the card. Try again."
                                                    }));
                                                setSubmitting(false);
                                                if (!answer.ok) {
                                                    setSubmitError(answer.message ?? "Couldn't submit the card. Try again.");
                                                    return;
                                                }
                                            }
                                            setHoles(submittedHoles);
                                            setHolesCompetitor(submittedOpponentHoles);
                                            setSubmitted(true);
                                            const total = submittedHoles.reduce((sum, h, i)=>sum + (inPlay(i) ? h ?? 0 : 0), 0);
                                            setCelebration({
                                                total,
                                                toPar: par ? formatToPar(total - par.reduce((sum, p, i)=>sum + (inPlay(i) ? p : 0), 0)) : ""
                                            });
                                        },
                                        children: "Submit Score"
                                    }, void 0, false, {
                                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                        lineNumber: 530,
                                        columnNumber: 9
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 527,
                                columnNumber: 7
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                            lineNumber: 526,
                            columnNumber: 34
                        }, this), document.body),
                        celebration && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$SubmitCelebration$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["SubmitCelebration"], {
                            total: celebration.total,
                            toPar: celebration.toPar,
                            onDone: ()=>setCelebration(null)
                        }, void 0, false, {
                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                            lineNumber: 545,
                            columnNumber: 21
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                    lineNumber: 407,
                    columnNumber: 183
                }, this)
            }, void 0, false, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 407,
                columnNumber: 73
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/GolfTripScoring.tsx",
        lineNumber: 407,
        columnNumber: 10
    }, this);
}
const CORRECTION_LABEL = {
    pending: "Correction pending",
    approved: "Correction approved · card reopened",
    denied: "Correction denied",
    resubmitted: "Resubmitted"
};
const when = (iso)=>new Date(iso).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit"
    });
/**
 * Saved trips (Step 6), under Submit & Save on the Card: Request Correction on a submitted card (pick holes, say why),
 * my request's status, the organizer's pending requests with Approve / Deny, and a read-only submission history.
 */ function CorrectionsPanel({ corrections, submitted, requesting, busy, error, holes, reason, canRequest, onDecide, onOpen, onCancel, onSend, onToggleHole, onReason }) {
    const [deciding, setDeciding] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [decideError, setDecideError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const mine = corrections.myRequest;
    const open = mine?.status === "pending" || mine?.status === "approved";
    async function decide(id, approve, note) {
        if (!onDecide) return false;
        setDeciding(id);
        setDecideError(null);
        const answer = await onDecide(id, approve, note).catch(()=>({
                ok: false,
                message: "Couldn't save the decision."
            }));
        setDeciding(null);
        if (!answer.ok) setDecideError(answer.message ?? "Couldn't save the decision.");
        return answer.ok;
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].corrections,
        children: [
            mine && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].syncStatus,
                "data-state": mine.status === "denied" ? "conflict" : mine.status === "pending" ? "saved" : "verified",
                role: "status",
                children: [
                    CORRECTION_LABEL[mine.status],
                    " · hole ",
                    mine.holes.join(", "),
                    mine.status === "denied" && mine.decisionNote ? ` · ${mine.decidedByName ? `${mine.decidedByName}: ` : ""}${mine.decisionNote}` : ""
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 574,
                columnNumber: 14
            }, this),
            submitted && canRequest && !open && !requesting && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                type: "button",
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].correctionButton,
                onClick: onOpen,
                children: "Request Correction"
            }, void 0, false, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 576,
                columnNumber: 57
            }, this),
            requesting && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].correctionForm,
                role: "group",
                "aria-label": "Request a correction",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].correctionLabel,
                        children: "Holes to correct"
                    }, void 0, false, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 578,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].correctionHoles,
                        children: Array.from({
                            length: 18
                        }, (_, i)=>i + 1).map((h)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                "aria-pressed": holes.includes(h),
                                onClick: ()=>onToggleHole(h),
                                children: h
                            }, h, false, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 580,
                                columnNumber: 9
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 579,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("textarea", {
                        "aria-label": "Why the card needs correcting",
                        placeholder: "What's wrong? (required)",
                        maxLength: 500,
                        value: reason,
                        onChange: (e)=>onReason(e.target.value)
                    }, void 0, false, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 581,
                        columnNumber: 7
                    }, this),
                    error && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].syncStatus,
                        "data-state": "conflict",
                        role: "alert",
                        children: error
                    }, void 0, false, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 582,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].correctionActions,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                onClick: onCancel,
                                children: "Cancel"
                            }, void 0, false, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 584,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                disabled: busy || holes.length === 0 || reason.trim().length < 3,
                                onClick: onSend,
                                children: busy ? "Sending…" : "Send request"
                            }, void 0, false, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 585,
                                columnNumber: 9
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 583,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 577,
                columnNumber: 20
            }, this),
            corrections.pending.length > 0 && onDecide && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].correctionForm,
                role: "group",
                "aria-label": "Correction requests",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].correctionLabel,
                        children: "Correction requests"
                    }, void 0, false, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 589,
                        columnNumber: 7
                    }, this),
                    corrections.pending.map((p)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(DecideRow, {
                            label: `${p.name} · hole ${p.holes.join(", ")} · ${p.reason}`,
                            busy: deciding === p.id,
                            onApprove: ()=>decide(p.id, true, null),
                            onDeny: (note)=>decide(p.id, false, note)
                        }, p.id, false, {
                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                            lineNumber: 590,
                            columnNumber: 39
                        }, this)),
                    decideError && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].syncStatus,
                        "data-state": "conflict",
                        role: "alert",
                        children: decideError
                    }, void 0, false, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 592,
                        columnNumber: 23
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 588,
                columnNumber: 52
            }, this),
            corrections.revisions.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(RevisionHistory, {
                revisions: corrections.revisions
            }, void 0, false, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 594,
                columnNumber: 42
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/GolfTripScoring.tsx",
        lineNumber: 573,
        columnNumber: 10
    }, this);
}
function DecideRow({ label, busy, onApprove, onDeny }) {
    const [denying, setDenying] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [note, setNote] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].decideRow,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].conflictRow,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        children: label
                    }, void 0, false, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 604,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        disabled: busy,
                        onClick: ()=>void onApprove(),
                        children: "Approve"
                    }, void 0, false, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 605,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        disabled: busy,
                        "aria-expanded": denying,
                        onClick: ()=>setDenying((v)=>!v),
                        children: "Deny"
                    }, void 0, false, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 606,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 603,
                columnNumber: 5
            }, this),
            denying && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].correctionForm,
                role: "group",
                "aria-label": "Deny the request",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("textarea", {
                        "aria-label": "Why the request is denied",
                        placeholder: "Why is it denied? (required, shown to the golfer)",
                        maxLength: 500,
                        value: note,
                        onChange: (e)=>setNote(e.target.value)
                    }, void 0, false, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 609,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].correctionActions,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                onClick: ()=>{
                                    setDenying(false);
                                    setNote("");
                                },
                                children: "Cancel"
                            }, void 0, false, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 611,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                disabled: busy || note.trim().length === 0,
                                onClick: async ()=>{
                                    if (await onDeny(note.trim())) {
                                        setDenying(false);
                                        setNote("");
                                    }
                                },
                                children: busy ? "Saving…" : "Deny request"
                            }, void 0, false, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 612,
                                columnNumber: 9
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 610,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 608,
                columnNumber: 17
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/GolfTripScoring.tsx",
        lineNumber: 602,
        columnNumber: 10
    }, this);
}
function RevisionHistory({ revisions }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("details", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].history,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("summary", {
                children: "Submission history"
            }, void 0, false, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 621,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ol", {
                children: [
                    ...revisions
                ].sort((a, b)=>b.revision - a.revision).map((r)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                        "data-current": r.isCurrent || undefined,
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("details", {
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("summary", {
                                    children: [
                                        "Submission ",
                                        r.revision,
                                        " · ",
                                        r.isCurrent ? "Current official" : "Superseded",
                                        " · ",
                                        r.submittedByName,
                                        " · ",
                                        when(r.submittedAt),
                                        r.reason ? ` · Correction: ${r.reason}` : ""
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 624,
                                    columnNumber: 9
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(RevisionSnapshot, {
                                    card: r.card
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 625,
                                    columnNumber: 9
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                            lineNumber: 623,
                            columnNumber: 7
                        }, this)
                    }, r.revision, false, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 622,
                        columnNumber: 76
                    }, this))
            }, void 0, false, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 622,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/GolfTripScoring.tsx",
        lineNumber: 620,
        columnNumber: 10
    }, this);
}
function RevisionSnapshot({ card }) {
    const mark = (value)=>value && value in DIRECTION_MARK ? DIRECTION_MARK[value] : "—";
    const rows = [
        ...card
    ].sort((a, b)=>a.hole - b.hole);
    const total = (pick)=>sumOf(rows.map(pick));
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("table", {
        className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].scorecardTable} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].snapshotTable}`,
        "aria-label": "Submitted scores",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("thead", {
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tr", {
                    children: [
                        "Hole",
                        "Score",
                        "PUT",
                        "FWY",
                        "GRN",
                        "Attest"
                    ].map((h)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                            scope: "col",
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                            children: h
                        }, h, false, {
                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                            lineNumber: 636,
                            columnNumber: 77
                        }, this))
                }, void 0, false, {
                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                    lineNumber: 636,
                    columnNumber: 12
                }, this)
            }, void 0, false, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 636,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tbody", {
                children: [
                    rows.map((h)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tr", {
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                    scope: "row",
                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                                    children: h.hole
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 638,
                                    columnNumber: 41
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                    className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].myScore}`,
                                    children: h.strokes ?? "—"
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 638,
                                    columnNumber: 97
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                                    children: h.putts ?? "—"
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 639,
                                    columnNumber: 9
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                                    children: mark(h.fairway)
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 639,
                                    columnNumber: 61
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                                    children: mark(h.green)
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 639,
                                    columnNumber: 114
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                                    children: h.attestStrokes ?? "—"
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 640,
                                    columnNumber: 9
                                }, this)
                            ]
                        }, h.hole, true, {
                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                            lineNumber: 638,
                            columnNumber: 24
                        }, this)),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tr", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].totalRow,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                scope: "row",
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                                children: "Total"
                            }, void 0, false, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 641,
                                columnNumber: 39
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].myScore}`,
                                children: total((h)=>h.strokes)
                            }, void 0, false, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 641,
                                columnNumber: 92
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                                children: total((h)=>h.putts)
                            }, void 0, false, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 642,
                                columnNumber: 9
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section
                            }, void 0, false, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 642,
                                columnNumber: 68
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section
                            }, void 0, false, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 642,
                                columnNumber: 101
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                                children: total((h)=>h.attestStrokes)
                            }, void 0, false, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 642,
                                columnNumber: 134
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 641,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 637,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/GolfTripScoring.tsx",
        lineNumber: 635,
        columnNumber: 10
    }, this);
}
/** Step 6: which holes an approved correction reopened, and what the golfer is still waiting for. */ function CorrectionNotes({ open, awaiting, attesteeName }) {
    if (!open?.own && !open?.attest) return null;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
        children: [
            open.own && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].syncStatus,
                "data-state": "saved",
                role: "status",
                children: [
                    "Correction open · only hole ",
                    open.own.join(", "),
                    " can change",
                    awaiting.length ? ` · waiting for your attester to re-attest hole ${awaiting.join(", ")}` : ""
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 651,
                columnNumber: 18
            }, this),
            open.attest && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].syncStatus,
                "data-state": "saved",
                role: "status",
                children: [
                    "Re-attest ",
                    attesteeName,
                    ": enter hole ",
                    open.attest.join(", "),
                    " again"
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 652,
                columnNumber: 21
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/GolfTripScoring.tsx",
        lineNumber: 650,
        columnNumber: 10
    }, this);
}
const DIRECTION_MARK = {
    up: "↑",
    left: "←",
    center: "✓",
    right: "→",
    down: "↓"
};
function sumOf(values) {
    return values.some((v)=>v != null) ? values.reduce((total, v)=>total + (v ?? 0), 0) : "—";
}
/** The GPS section of the scoring sheet: the current hole's yardages. Look only for now: no GPS data yet, so distances show "—". */ function GpsSection({ hole, holePar }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].gps,
        "aria-label": "GPS",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].holeTitle,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].holeNumber,
                        children: [
                            "Hole ",
                            hole
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 668,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].holePar,
                        children: [
                            "Par ",
                            holePar ?? "—"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 669,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 667,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dl", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].summary,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dt", {
                                children: "Front"
                            }, void 0, false, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 672,
                                columnNumber: 12
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dd", {
                                children: "—"
                            }, void 0, false, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 672,
                                columnNumber: 26
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 672,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dt", {
                                children: "Middle"
                            }, void 0, false, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 673,
                                columnNumber: 12
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dd", {
                                children: "—"
                            }, void 0, false, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 673,
                                columnNumber: 27
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 673,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dt", {
                                children: "Back"
                            }, void 0, false, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 674,
                                columnNumber: 12
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dd", {
                                children: "—"
                            }, void 0, false, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 674,
                                columnNumber: 25
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 674,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 671,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].gpsNote,
                children: "Yards to the green will show here once GPS is connected."
            }, void 0, false, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 676,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/GolfTripScoring.tsx",
        lineNumber: 666,
        columnNumber: 10
    }, this);
}
function scoreShape(toPar) {
    // The shape comes from the shared hole classifier (lib/golf/holeResult.ts); this only maps it to this card's classes.
    const { outline, rings } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$golf$2f$holeResult$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["shapeForToPar"])(toPar);
    const base = outline === "circle" ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].shapeCircle : outline === "square" ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].shapeBox : "";
    const shape = outline === "none" ? "" : rings === 2 ? `${base} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].shapeDouble}` : base;
    return `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].shape} ${shape}`;
}
/** A name's last word, at most 8 letters, for a scorecard column heading. */ const shortName = (name)=>(name.trim().split(/\s+/).at(-1) ?? name).slice(0, 8);
/**
 * Three sections, each lightly tinted maroon with a narrow clear gap between them: the hole (Hole · Yds · Par, against the
 * left edge), your stats (FWY · GRN · PUT), then the scores (your last name · the opponent's last name, up to 8 letters).
 */ function ScorecardSection({ solo = false, holeRange = [
    0,
    HOLES
], groupNames = [], groupHoles = [], par, parIsReference = false, holes, opponentHoles, playerName, opponentName, putts, fairways, greens, myTotal, opponentTotal, myCheck, opponentCheck, edits }) {
    // Organizer changes (add-on decision 9): a gold mark on the hole; tapping it shows the reason under the card.
    const [shownEdit, setShownEdit] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const editsFor = (hole)=>(edits ?? []).filter((e)=>e.hole === hole);
    const range = (from, to)=>Array.from({
            length: to - from
        }, (_, i)=>from + i);
    const mark = (value)=>value ? DIRECTION_MARK[value] : "—";
    const hits = (values, index)=>index.some((i)=>values[i] !== null) ? index.filter((i)=>values[i] === "center").length : "—";
    const gap = /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].sectionGap,
        "aria-hidden": true
    }, void 0, false, {
        fileName: "[project]/components/platform/GolfTripScoring.tsx",
        lineNumber: 713,
        columnNumber: 15
    }, this);
    // An untouched hole counts as par (as on the scoring screen), shown faded until it's entered. Saved trips: "—".
    const scoreCell = (strokes, i)=>strokes === null ? par?.[i] !== undefined && !parIsReference ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].untouchedScore,
            children: par[i]
        }, void 0, false, {
            fileName: "[project]/components/platform/GolfTripScoring.tsx",
            lineNumber: 716,
            columnNumber: 51
        }, this) : "—" : par?.[i] === undefined ? strokes : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
            className: scoreShape(strokes - par[i]),
            children: strokes
        }, void 0, false, {
            fileName: "[project]/components/platform/GolfTripScoring.tsx",
            lineNumber: 717,
            columnNumber: 42
        }, this);
    const holeRow = (i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tr", {
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                    scope: "row",
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                    children: [
                        i + 1,
                        editsFor(i + 1).length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].editMark,
                            "aria-label": `Hole ${i + 1} edited by organizer`,
                            onClick: ()=>setShownEdit(shownEdit === i + 1 ? null : i + 1),
                            children: "✎"
                        }, void 0, false, {
                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                            lineNumber: 719,
                            columnNumber: 86
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                    lineNumber: 719,
                    columnNumber: 5
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                    children: "—"
                }, void 0, false, {
                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                    lineNumber: 719,
                    columnNumber: 266
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                    children: par?.[i] ?? "—"
                }, void 0, false, {
                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                    lineNumber: 719,
                    columnNumber: 303
                }, this),
                gap,
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                    children: par?.[i] === 3 ? "" : mark(fairways[i])
                }, void 0, false, {
                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                    lineNumber: 720,
                    columnNumber: 5
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                    children: mark(greens[i])
                }, void 0, false, {
                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                    lineNumber: 720,
                    columnNumber: 82
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                    children: putts[i] ?? "—"
                }, void 0, false, {
                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                    lineNumber: 720,
                    columnNumber: 135
                }, this),
                gap,
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                    className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].myScore}`,
                    children: scoreCell(holes[i], i)
                }, void 0, false, {
                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                    lineNumber: 721,
                    columnNumber: 5
                }, this),
                !solo && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                    children: scoreCell(opponentHoles[i], i)
                }, void 0, false, {
                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                    lineNumber: 721,
                    columnNumber: 98
                }, this),
                groupHoles.map((row, g)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                        children: scoreCell(row[i], i)
                    }, g, false, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 721,
                        columnNumber: 195
                    }, this))
            ]
        }, i, true, {
            fileName: "[project]/components/platform/GolfTripScoring.tsx",
            lineNumber: 718,
            columnNumber: 34
        }, this);
    const totalRow = (label, index)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tr", {
            className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].totalRow,
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                    scope: "row",
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                    children: label
                }, void 0, false, {
                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                    lineNumber: 724,
                    columnNumber: 5
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                    children: "—"
                }, void 0, false, {
                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                    lineNumber: 724,
                    columnNumber: 60
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                    children: sumOf(index.map((i)=>par?.[i]))
                }, void 0, false, {
                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                    lineNumber: 724,
                    columnNumber: 97
                }, this),
                gap,
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                    children: hits(fairways, index)
                }, void 0, false, {
                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                    lineNumber: 725,
                    columnNumber: 5
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                    children: hits(greens, index)
                }, void 0, false, {
                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                    lineNumber: 725,
                    columnNumber: 64
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                    children: sumOf(index.map((i)=>putts[i]))
                }, void 0, false, {
                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                    lineNumber: 725,
                    columnNumber: 121
                }, this),
                gap,
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                    className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].myScore}`,
                    children: sumOf(index.map((i)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$liveCards$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["countedStrokes"])(holes, par, parIsReference)[i]))
                }, void 0, false, {
                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                    lineNumber: 726,
                    columnNumber: 5
                }, this),
                !solo && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                    children: sumOf(index.map((i)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$liveCards$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["countedStrokes"])(opponentHoles, par, parIsReference)[i]))
                }, void 0, false, {
                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                    lineNumber: 726,
                    columnNumber: 146
                }, this),
                groupHoles.map((row, g)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                        children: sumOf(index.map((i)=>row[i] ?? par?.[i]))
                    }, g, false, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 726,
                        columnNumber: 291
                    }, this))
            ]
        }, label, true, {
            fileName: "[project]/components/platform/GolfTripScoring.tsx",
            lineNumber: 723,
            columnNumber: 56
        }, this);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].scorecardView,
        "aria-label": "Scorecard",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("table", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].scorecardTable,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("colgroup", {
                        children: (solo ? [
                            "10%",
                            "10%",
                            "9%",
                            "3%",
                            "10%",
                            "10%",
                            "9%",
                            "3%",
                            ...Array.from({
                                length: 1 + groupNames.length
                            }, ()=>`${36 / (1 + groupNames.length)}%`)
                        ] : [
                            "10%",
                            "10%",
                            "9%",
                            "3%",
                            "10%",
                            "10%",
                            "9%",
                            "3%",
                            "18%",
                            "18%"
                        ]).map((width, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("col", {
                                style: {
                                    width
                                }
                            }, i, false, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 730,
                                columnNumber: 259
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 730,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("thead", {
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tr", {
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                    scope: "col",
                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                                    children: "Hole"
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 732,
                                    columnNumber: 9
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                    scope: "col",
                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                                    children: "Yds"
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 732,
                                    columnNumber: 61
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                    scope: "col",
                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                                    children: "Par"
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 732,
                                    columnNumber: 112
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].sectionGap,
                                    "aria-hidden": true
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 732,
                                    columnNumber: 163
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                    scope: "col",
                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                                    children: "FWY"
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 733,
                                    columnNumber: 9
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                    scope: "col",
                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                                    children: "GRN"
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 733,
                                    columnNumber: 60
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                    scope: "col",
                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section,
                                    children: "PUT"
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 733,
                                    columnNumber: 111
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].sectionGap,
                                    "aria-hidden": true
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 733,
                                    columnNumber: 162
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                    scope: "col",
                                    className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].nameHead}`,
                                    title: playerName,
                                    children: shortName(playerName)
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 734,
                                    columnNumber: 9
                                }, this),
                                !solo && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                    scope: "col",
                                    className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].nameHead}`,
                                    title: opponentName,
                                    children: shortName(opponentName)
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 735,
                                    columnNumber: 19
                                }, this),
                                groupNames.map((name, g)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                        scope: "col",
                                        className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].section} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].nameHead}`,
                                        title: name,
                                        children: shortName(name)
                                    }, g, false, {
                                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                        lineNumber: 736,
                                        columnNumber: 38
                                    }, this))
                            ]
                        }, void 0, true, {
                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                            lineNumber: 731,
                            columnNumber: 14
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 731,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tbody", {
                        children: [
                            holeRange[0] < 9 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                                children: [
                                    range(0, 9).map(holeRow),
                                    totalRow("Out", range(0, 9))
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 739,
                                columnNumber: 30
                            }, this),
                            holeRange[1] > 9 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                                children: [
                                    range(9, 18).map(holeRow),
                                    totalRow("In", range(9, 18))
                                ]
                            }, void 0, true, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 740,
                                columnNumber: 30
                            }, this),
                            holeRange[1] - holeRange[0] === 18 && totalRow("Total", range(0, 18))
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 738,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 729,
                columnNumber: 5
            }, this),
            shownEdit !== null && editsFor(shownEdit).map((e, k)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].editNote,
                    children: [
                        "Hole ",
                        e.hole,
                        " edited by organizer",
                        e.kind === "pushThrough" ? " (push-through)" : "",
                        ": ",
                        String(e.from ?? "—"),
                        " → ",
                        String(e.to ?? "—"),
                        ". ",
                        e.reason
                    ]
                }, k, true, {
                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                    lineNumber: 744,
                    columnNumber: 62
                }, this)),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dl", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].scorecardTotals,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        "data-check": myCheck ?? undefined,
                        "aria-label": myCheck === "wrong" ? `${playerName}: scores don't match` : undefined,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dt", {
                                title: playerName,
                                style: {
                                    "--chars": shortName(playerName).length
                                },
                                children: shortName(playerName)
                            }, void 0, false, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 747,
                                columnNumber: 129
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dd", {
                                children: myTotal
                            }, void 0, false, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 747,
                                columnNumber: 249
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 747,
                        columnNumber: 7
                    }, this),
                    !solo && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        "data-check": opponentCheck ?? undefined,
                        "aria-label": opponentCheck === "wrong" ? `${opponentName}: scores don't match` : undefined,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dt", {
                                title: opponentName,
                                style: {
                                    "--chars": shortName(opponentName).length
                                },
                                children: shortName(opponentName)
                            }, void 0, false, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 748,
                                columnNumber: 153
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dd", {
                                children: opponentTotal
                            }, void 0, false, {
                                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                lineNumber: 748,
                                columnNumber: 279
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 748,
                        columnNumber: 17
                    }, this),
                    groupNames.map((name, g)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dt", {
                                    title: name,
                                    style: {
                                        "--chars": shortName(name).length
                                    },
                                    children: shortName(name)
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 749,
                                    columnNumber: 49
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dd", {
                                    children: sumOf(groupHoles[g].map((h, i)=>i >= holeRange[0] && i < holeRange[1] ? h ?? par?.[i] : null))
                                }, void 0, false, {
                                    fileName: "[project]/components/platform/GolfTripScoring.tsx",
                                    lineNumber: 749,
                                    columnNumber: 151
                                }, this)
                            ]
                        }, g, true, {
                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                            lineNumber: 749,
                            columnNumber: 36
                        }, this))
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 746,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/GolfTripScoring.tsx",
        lineNumber: 728,
        columnNumber: 10
    }, this);
}
function ScoreCard({ label, strokes, holePar, step, disabled = false, compact = false }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].scoreCard} ${compact ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].scoreCardCompact : ""}`,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].scoreCardLabel,
                children: label
            }, void 0, false, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 756,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].stepper,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].stepButton,
                        "aria-label": `One less stroke for ${label}`,
                        disabled: disabled,
                        onClick: ()=>step(-1),
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$minus$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Minus$3e$__["Minus"], {
                            size: compact ? 20 : 26,
                            strokeWidth: 2.5,
                            "aria-hidden": true
                        }, void 0, false, {
                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                            lineNumber: 758,
                            columnNumber: 148
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 758,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].strokes} ${compact ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].strokesCompact : ""}`,
                        "aria-live": "polite",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: strokes === null && holePar === undefined ? __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].strokesEmpty : "",
                            children: strokes ?? holePar ?? "—"
                        }, void 0, false, {
                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                            lineNumber: 760,
                            columnNumber: 9
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 759,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].stepButton,
                        "aria-label": `One more stroke for ${label}`,
                        disabled: disabled,
                        onClick: ()=>step(1),
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$plus$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Plus$3e$__["Plus"], {
                            size: compact ? 20 : 26,
                            strokeWidth: 2.5,
                            "aria-hidden": true
                        }, void 0, false, {
                            fileName: "[project]/components/platform/GolfTripScoring.tsx",
                            lineNumber: 762,
                            columnNumber: 147
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/platform/GolfTripScoring.tsx",
                        lineNumber: 762,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 757,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/GolfTripScoring.tsx",
        lineNumber: 755,
        columnNumber: 10
    }, this);
}
/** Where the shot finished: ✓ in the middle for a hit, or the arrow for the miss. Tapping the picked one again clears it. */ function Compass({ label, value, onChange, disabled = false }) {
    const button = (direction, className, name)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
            type: "button",
            className: className,
            "aria-label": `${label} ${name}`,
            "aria-pressed": value === direction,
            disabled: disabled,
            onClick: ()=>onChange(value === direction ? null : direction),
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                children: DIRECTION_MARK[direction]
            }, void 0, false, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 771,
                columnNumber: 5
            }, this)
        }, void 0, false, {
            fileName: "[project]/components/platform/GolfTripScoring.tsx",
            lineNumber: 769,
            columnNumber: 77
        }, this);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].compass,
        "aria-label": label,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].compassLabel,
                children: label
            }, void 0, false, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 774,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].compassDial,
                children: [
                    button("up", `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].compassButton} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].directionUp}`, "long"),
                    button("left", `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].compassButton} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].directionLeft}`, "left"),
                    button("center", __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].compassCenter, "hit"),
                    button("right", `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].compassButton} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].directionRight}`, "right"),
                    button("down", `${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].compassButton} ${__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$platform$2f$GolfTripScoring$2e$module$2e$css__$5b$app$2d$ssr$5d$__$28$css__module$29$__["default"].directionDown}`, "short")
                ]
            }, void 0, true, {
                fileName: "[project]/components/platform/GolfTripScoring.tsx",
                lineNumber: 775,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/platform/GolfTripScoring.tsx",
        lineNumber: 773,
        columnNumber: 10
    }, this);
}
function randomOpponentName() {
    const names = [
        "Higgins",
        "Mason",
        "Patel",
        "Nguyen",
        "Bennett",
        "Walters",
        "Miller",
        "Chavez"
    ];
    return names[Math.floor(Math.random() * names.length)];
}
function formatToPar(value) {
    return value === 0 ? "E" : value > 0 ? `+${value}` : String(value);
}
}),
];

//# sourceMappingURL=components_platform_GolfTripScoring_tsx_1ytpr24._.js.map