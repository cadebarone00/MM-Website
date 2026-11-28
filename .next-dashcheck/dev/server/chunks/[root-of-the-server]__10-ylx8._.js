module.exports = [
"[externals]/crypto [external] (crypto, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("crypto", () => require("crypto"));

module.exports = mod;
}),
"[externals]/next/dist/compiled/@opentelemetry/api [external] (next/dist/compiled/@opentelemetry/api, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/@opentelemetry/api", () => require("next/dist/compiled/@opentelemetry/api"));

module.exports = mod;
}),
"[externals]/next/dist/compiled/next-server/app-page-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-page-turbo.runtime.dev.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js"));

module.exports = mod;
}),
"[externals]/next/dist/compiled/next-server/app-route-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-route-turbo.runtime.dev.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/action-async-storage.external.js [external] (next/dist/server/app-render/action-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/action-async-storage.external.js", () => require("next/dist/server/app-render/action-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/after-task-async-storage.external.js [external] (next/dist/server/app-render/after-task-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/after-task-async-storage.external.js", () => require("next/dist/server/app-render/after-task-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-async-storage.external.js [external] (next/dist/server/app-render/work-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/work-async-storage.external.js", () => require("next/dist/server/app-render/work-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-unit-async-storage.external.js [external] (next/dist/server/app-render/work-unit-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/work-unit-async-storage.external.js", () => require("next/dist/server/app-render/work-unit-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/runtime-reacts.external.js [external] (next/dist/server/runtime-reacts.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/runtime-reacts.external.js", () => require("next/dist/server/runtime-reacts.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/shared/lib/no-fallback-error.external.js [external] (next/dist/shared/lib/no-fallback-error.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/shared/lib/no-fallback-error.external.js", () => require("next/dist/shared/lib/no-fallback-error.external.js"));

module.exports = mod;
}),
"[externals]/node:stream [external] (node:stream, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("node:stream", () => require("node:stream"));

module.exports = mod;
}),
"[externals]/path [external] (path, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("path", () => require("path"));

module.exports = mod;
}),
"[project]/app/api/account/preferences/route.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "GET",
    ()=>GET,
    "PUT",
    ()=>PUT
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$selfServiceRequest$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/account/selfServiceRequest.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$preferences$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/preferences.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$preferencesServer$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/preferencesServer.ts [app-route] (ecmascript)");
;
;
;
async function PUT(request) {
    const caller = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$selfServiceRequest$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["selfServiceCaller"])(request);
    if ("error" in caller) return caller.error;
    const { current } = caller;
    if (current.status === "signed-out") return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$selfServiceRequest$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["privateJson"])({
        ok: false,
        error: "Log in first."
    }, 401);
    if (current.status !== "ok") return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$selfServiceRequest$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["privateJson"])({
        ok: false,
        error: "Finish setting up your profile first."
    }, 409);
    const parsed = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$preferences$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["preferenceChangeFromBody"])(await request.json().catch(()=>null));
    if (!parsed.ok) return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$selfServiceRequest$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["privateJson"])({
        ok: false,
        error: parsed.error
    }, 400);
    const result = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$preferencesServer$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["saveMyPreference"])(current.profile.profileId, parsed.change);
    if (result.status === "ok") return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$selfServiceRequest$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["privateJson"])({
        ok: true,
        preferences: result.preferences
    });
    if (result.status === "invalid") return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$selfServiceRequest$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["privateJson"])({
        ok: false,
        error: result.error
    }, 400);
    if (result.status === "unavailable") return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$selfServiceRequest$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["privateJson"])({
        ok: false,
        error: "These settings aren't switched on yet."
    }, 503);
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$selfServiceRequest$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["privateJson"])({
        ok: false,
        error: "Couldn't save that. Try again."
    }, 500);
}
async function GET(request) {
    const caller = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$selfServiceRequest$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["selfServiceCaller"])(request);
    if ("error" in caller) return caller.error;
    const { current } = caller;
    // Signed out is normal here (every page load asks): a quiet "nothing saved", not an error.
    if (current.status !== "ok") return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$selfServiceRequest$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["privateJson"])({
        ok: false
    });
    const preferences = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$preferencesServer$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getMyPreferences"])(current.profile.profileId);
    if (!preferences) return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$selfServiceRequest$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["privateJson"])({
        ok: false
    }, 503);
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$selfServiceRequest$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["privateJson"])({
        ok: true,
        colorScheme: preferences.colorScheme
    });
}
}),
"[project]/lib/account/onboardingApi.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Pending accounts Phase 3 — the pure rules behind the account onboarding APIs (unit tested, no network):
 * which onboarding step comes next, and how database answers become API replies. Nothing here ever carries a
 * birthdate, an age, or another account's data.
 */ __turbopack_context__.s([
    "CORRECTION_REASON_MAX",
    ()=>CORRECTION_REASON_MAX,
    "acceptedVersionsFromBody",
    ()=>acceptedVersionsFromBody,
    "apiError",
    ()=>apiError,
    "birthdayReply",
    ()=>birthdayReply,
    "blockedLifecycle",
    ()=>blockedLifecycle,
    "correctionReasonFromBody",
    ()=>correctionReasonFromBody,
    "correctionReply",
    ()=>correctionReply,
    "finishReply",
    ()=>finishReply,
    "originMatchesHost",
    ()=>originMatchesHost,
    "resumeReply",
    ()=>resumeReply
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$auth$2f$signup$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/auth/signup.ts [app-route] (ecmascript)");
;
function resumeReply(lifecycle, progress) {
    switch(lifecycle.state){
        case "signed-out":
            return {
                status: 401,
                body: {
                    ok: false,
                    code: "signed_out",
                    next: "welcome"
                }
            };
        case "unavailable":
            return {
                status: 503,
                body: {
                    ok: false,
                    code: "unavailable",
                    next: null
                }
            };
        case "deleted":
            return ok(lifecycle.state, "closed", false);
        case "ineligible":
            return ok(lifecycle.state, "ineligible", false);
        case "restricted":
            return ok(lifecycle.state, "restricted", false);
        case "active":
            return ok(lifecycle.state, "play", false);
        case "active_needs_birthday":
            return ok(lifecycle.state, "birthday", false);
        case "pending":
            {
                if (!progress) return {
                    status: 503,
                    body: {
                        ok: false,
                        code: "unavailable",
                        next: null
                    }
                };
                const available = progress.activationEnabled && progress.termsConfigured;
                if (!progress.verified) return ok("pending", "verification", available);
                // Verified, but still on the throwaway sign-up password (owner decision 2026-11-20): Create a password comes first.
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$auth$2f$signup$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["passwordPending"])(lifecycle.account)) return ok("pending", "password", available);
                if (lifecycle.details !== "complete") return ok("pending", "name_username", available);
                if (!progress.birthday) return ok("pending", "birthday", available);
                if (progress.termsConfigured && !progress.termsAccepted) return ok("pending", "terms", available);
                return ok("pending", "settings", available);
            }
    }
}
const ok = (state, next, activationAvailable)=>({
        status: 200,
        body: {
            ok: true,
            state,
            next,
            activationAvailable
        }
    });
function originMatchesHost(origin, hosts) {
    let host;
    try {
        host = new URL(origin).host.toLowerCase();
    } catch  {
        return false;
    }
    return hosts.some((h)=>!!h && h.split(",")[0].trim().toLowerCase() === host);
}
const apiError = (status, code, error, extra = {})=>({
        status,
        body: {
            ok: false,
            code,
            error,
            ...extra
        }
    });
function blockedLifecycle(lifecycle, allow) {
    if (allow.includes(lifecycle.state)) return null;
    switch(lifecycle.state){
        case "signed-out":
            return apiError(401, "signed_out", "Log in first.");
        case "unavailable":
            return apiError(503, "unavailable", "Accounts aren't switched on yet. Try again later.");
        case "deleted":
            return apiError(403, "account_closed", "This account is closed.");
        case "ineligible":
            return apiError(403, "not_eligible", "This account can't use The Maroon.");
        case "restricted":
            return apiError(403, "restricted", "This account is being reviewed. Contact support.");
        default:
            return apiError(409, "not_allowed_now", "That isn't available for this account right now.");
    }
}
const isMissing = (e)=>!!e && (e.code === "PGRST202" || e.code === "42883" || /could not find the function|does not exist/i.test(e.message ?? ""));
function birthdayReply(error, data) {
    if (error) {
        if (isMissing(error)) return apiError(503, "unavailable", "Birthdays aren't switched on yet. Try again later.");
        if (/already saved/i.test(error.message ?? "")) return apiError(409, "birthday_already_saved", "Your birthday is already saved. Contact support to correct it.");
        if (/real date/i.test(error.message ?? "")) return apiError(400, "invalid_birthdate", "Enter your real date of birth.");
        if (/closed/i.test(error.message ?? "")) return apiError(403, "account_closed", "This account is closed.");
        // G4: a login made after the sign-up gate only gets its birthday from its age pass (supabase/signup_gate.sql).
        if (/Birthday check required/i.test(error.message ?? "")) return apiError(403, "age_check_required", "This account can't be set up. Start again with your birthday.");
        return apiError(500, "failed", "We couldn't save that. Try again.");
    }
    const eligible = data?.eligible;
    if (typeof eligible !== "boolean") return apiError(500, "failed", "We couldn't save that. Try again.");
    return {
        status: 200,
        body: {
            ok: true,
            eligible,
            next: eligible ? "settings" : "ineligible"
        }
    };
}
function finishReply(error, data, confirmedState) {
    if (error) {
        if (isMissing(error)) return apiError(503, "unavailable", "Accounts aren't switched on yet. Try again later.");
        if (error.code === "55000" || /not enabled/i.test(error.message ?? "")) return apiError(503, "activation_disabled", "Finishing sign-up isn't open yet. Your progress is saved.");
        if (/closed/i.test(error.message ?? "")) return apiError(403, "account_closed", "This account is closed.");
        return apiError(500, "failed", "We couldn't finish that. Your progress is saved — try again.");
    }
    const r = data ?? {};
    if (r.activated !== true) {
        if (r.state === "ineligible") return apiError(403, "not_eligible", "This account can't use The Maroon.");
        if (r.state === "review") return apiError(403, "restricted", "This account is being reviewed. Contact support.");
        const missing = Array.isArray(r.missing) ? r.missing.filter((m)=>typeof m === "string") : [];
        if (missing.length) return apiError(409, "incomplete", "A few things are still needed before you can finish.", {
            missing
        });
        return apiError(500, "failed", "We couldn't finish that. Your progress is saved — try again.");
    }
    if (confirmedState !== "active") return apiError(500, "not_confirmed", "We couldn't confirm your account. Your progress is saved — try again.");
    const invitations = (Array.isArray(r.invitations) ? r.invitations : []).map((i)=>{
        const x = i ?? {};
        return {
            outcome: typeof x.outcome === "string" ? x.outcome : "skipped",
            tripId: typeof x.tripId === "string" ? x.tripId : null
        };
    });
    return {
        status: 200,
        body: {
            ok: true,
            activated: true,
            already: r.already === true,
            invitations
        }
    };
}
const CORRECTION_REASON_MAX = 500;
function correctionReasonFromBody(body) {
    const reason = body?.reason;
    if (typeof reason !== "string") return null;
    const trimmed = reason.trim();
    return trimmed.length >= 1 && trimmed.length <= CORRECTION_REASON_MAX ? trimmed : null;
}
function correctionReply(error) {
    if (!error) return {
        status: 200,
        body: {
            ok: true,
            status: "received"
        }
    };
    if (isMissing(error)) return apiError(503, "unavailable", "Corrections aren't switched on yet. Contact support.");
    if (error.code === "54000" || /too many/i.test(error.message ?? "")) return apiError(429, "too_many_requests", "Too many correction requests. Contact support.");
    if (/already have an open/i.test(error.message ?? "")) return apiError(409, "already_open", "You already have a correction request open. We'll be in touch.");
    if (/no birthday/i.test(error.message ?? "")) return apiError(409, "no_birthday", "There's no birthday to correct yet.");
    if (/closed/i.test(error.message ?? "")) return apiError(403, "account_closed", "This account is closed.");
    return apiError(500, "failed", "We couldn't send that. Try again.");
}
function acceptedVersionsFromBody(body, current) {
    if (!current.terms || !current.privacy) return apiError(503, "terms_not_configured", "The Terms aren't available yet.");
    const b = body ?? {};
    if (b.termsVersion !== current.terms || b.privacyVersion !== current.privacy) {
        return apiError(409, "version_mismatch", "The Terms or Privacy Policy changed. Review the latest version and accept again.");
    }
    return {
        terms: current.terms,
        privacy: current.privacy
    };
}
}),
"[project]/lib/account/onboardingApiServer.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "accountIdOf",
    ()=>accountIdOf,
    "callerAccessToken",
    ()=>callerAccessToken,
    "callerLifecycle",
    ()=>callerLifecycle,
    "crossSiteCookieRequest",
    ()=>crossSiteCookieRequest,
    "logFailure",
    ()=>logFailure,
    "reply",
    ()=>reply,
    "replyError",
    ()=>replyError,
    "service",
    ()=>service,
    "signOutThisBrowser",
    ()=>signOutThisBrowser
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/supabase/server.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$currentProfile$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/currentProfile.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$onboardingApi$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/account/onboardingApi.ts [app-route] (ecmascript)");
;
;
;
;
;
const reply = (status, body)=>__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json(body, {
        status,
        headers: {
            "Cache-Control": "no-store"
        }
    });
const replyError = (e)=>reply(e.status, e.body);
async function callerLifecycle(request) {
    try {
        return {
            lifecycle: await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$currentProfile$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getAccountLifecycleForRequest"])(request)
        };
    } catch  {
        return {
            error: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$onboardingApi$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["apiError"])(503, "unavailable", "We couldn't check your account. Try again.")
        };
    }
}
const accountIdOf = (lifecycle)=>"account" in lifecycle ? lifecycle.account.id : null;
function crossSiteCookieRequest(request) {
    if (request.headers.get("authorization")) return null;
    const origin = request.headers.get("origin");
    if (!origin) return null;
    // The Host the browser sent (and a proxy's forwarded host) is what the page was loaded from; request.url alone can
    // name a different host under the Next server (found 2026-10-29: every real-browser POST was refused). A cross-site
    // page can't change Host or add X-Forwarded-Host without a CORS preflight, so these stay safe to compare against.
    const hosts = [
        request.headers.get("host"),
        request.headers.get("x-forwarded-host"),
        new URL(request.url).host
    ];
    if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$onboardingApi$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["originMatchesHost"])(origin, hosts)) return null;
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$onboardingApi$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["apiError"])(403, "cross_site", "That request can't be made from another site.");
}
const service = ()=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])();
async function callerAccessToken(request) {
    const bearer = /^Bearer\s+(\S+)$/i.exec(request.headers.get("authorization") ?? "")?.[1];
    if (bearer) return bearer;
    const { data } = await (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createSupabaseServerClient"])()).auth.getSession();
    return data.session?.access_token ?? null;
}
async function signOutThisBrowser(request) {
    if (request.headers.get("authorization")) return;
    await (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createSupabaseServerClient"])()).auth.signOut({
        scope: "local"
    }).catch(()=>undefined);
}
function logFailure(operation, error) {
    if (error) console.error(`account API ${operation} failed:`, error.code ?? "unknown");
}
}),
"[project]/lib/account/selfServiceRequest.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "NO_STORE",
    ()=>NO_STORE,
    "privateJson",
    ()=>privateJson,
    "selfServiceCaller",
    ()=>selfServiceCaller
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$currentProfile$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/currentProfile.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$onboardingApi$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/account/onboardingApi.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$onboardingApiServer$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/account/onboardingApiServer.ts [app-route] (ecmascript)");
;
;
;
;
;
const NO_STORE = {
    "Cache-Control": "private, no-store"
};
const privateJson = (body, status = 200)=>__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json(body, {
        status,
        headers: NO_STORE
    });
async function selfServiceCaller(request) {
    const crossSite = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$onboardingApiServer$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["crossSiteCookieRequest"])(request);
    if (crossSite) return {
        error: withNoStore((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$onboardingApiServer$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["replyError"])(crossSite))
    };
    let current;
    try {
        current = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$currentProfile$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getCurrentProfileForRequest"])(request);
    } catch  {
        return {
            error: privateJson({
                ok: false,
                code: "unavailable",
                error: "We couldn't check your account. Try again."
            }, 503)
        };
    }
    if (current.status === "signed-out") return {
        current
    };
    try {
        const lifecycle = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$currentProfile$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getAccountLifecycleForRequest"])(request);
        if (lifecycle.state === "unavailable" && lifecycle.reason !== "foundation_missing") {
            return {
                error: privateJson({
                    ok: false,
                    code: "unavailable",
                    error: "We couldn't check your account. Try again."
                }, 503)
            };
        }
        const blocked = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$onboardingApi$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["blockedLifecycle"])(lifecycle, [
            "pending",
            "active",
            "active_needs_birthday",
            "unavailable",
            "signed-out"
        ]);
        if (blocked) return {
            error: withNoStore((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$onboardingApiServer$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["replyError"])(blocked))
        };
    } catch  {
        return {
            error: withNoStore((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$onboardingApiServer$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["replyError"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$account$2f$onboardingApi$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["apiError"])(503, "unavailable", "We couldn't check your account. Try again.")))
        };
    }
    return {
        current
    };
}
function withNoStore(response) {
    response.headers.set("Cache-Control", NO_STORE["Cache-Control"]);
    return response;
}
}),
"[project]/lib/auth/passwordErrors.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "passwordErrorMessage",
    ()=>passwordErrorMessage
]);
/**
 * Plain-language messages for Supabase Auth password errors (shared by signup, change password and reset). Pure.
 * Supabase's own checks stay the final word: its minimum length, its 72-byte limit and, when enabled in the dashboard,
 * leaked-password protection ("weak_password" with reasons).
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$auth$2f$passwordPolicy$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/auth/passwordPolicy.ts [app-route] (ecmascript)");
;
function passwordErrorMessage(error) {
    const code = error?.code ?? "";
    const message = error?.message ?? "";
    if (code === "weak_password" && /pwned|leak|breach|compromised/i.test(message)) {
        return "That password has shown up in a data breach somewhere else. Choose a different one.";
    }
    if (code === "weak_password" || /at least|too short/i.test(message)) return `That password is too weak. Use at least ${__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$auth$2f$passwordPolicy$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["PASSWORD_MIN_CHARS"]} characters.`;
    if (/longer than 72/i.test(message)) return "That password is too long. Keep it to about 70 letters (emoji and accents count extra).";
    if (code === "same_password" || /different from the old/i.test(message)) return "Your new password must be different from the current one.";
    if (code === "reauthentication_needed" || code === "reauthentication_not_valid") return "For your security, sign in again and then change your password.";
    return "We couldn't change your password. Try again.";
}
}),
"[project]/lib/auth/passwordPolicy.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Password rules for every place a password is SET: signup, Settings → Change password, the forgot-password / invite
 * "set your password" page (Accounts V2, phase A2). Never applied at sign-in, so existing (V1) passwords keep working.
 *
 * - At least 8 characters (owner decision 2026-11-02, matches the Supabase setting). Passphrases with spaces and any language are welcome; no forced character classes.
 * - At most 72 BYTES (UTF-8). That is Supabase Auth's hard limit (bcrypt): it refuses anything longer, and we don't
 *   hash passwords ourselves. 72 plain letters fit; accented letters / emoji use 2–4 bytes each.
 * - Not just one repeated character or whitespace.
 * Known-breached passwords are refused by Supabase's "leaked password protection" when it's switched on in the
 * dashboard (hosted feature); its answer is passed straight through (lib/auth/passwordErrors.ts).
 */ __turbopack_context__.s([
    "PASSWORD_HINT",
    ()=>PASSWORD_HINT,
    "PASSWORD_MAX_BYTES",
    ()=>PASSWORD_MAX_BYTES,
    "PASSWORD_MIN_CHARS",
    ()=>PASSWORD_MIN_CHARS,
    "checkNewPassword",
    ()=>checkNewPassword
]);
const PASSWORD_MIN_CHARS = 8;
const PASSWORD_MAX_BYTES = 72;
const PASSWORD_HINT = `At least ${PASSWORD_MIN_CHARS} characters. A few words in a row works well.`;
function checkNewPassword(password) {
    if (typeof password !== "string" || password.length === 0) return {
        ok: false,
        error: "Enter a password."
    };
    const chars = [
        ...password
    ].length;
    if (chars < PASSWORD_MIN_CHARS) return {
        ok: false,
        error: `Use at least ${PASSWORD_MIN_CHARS} characters. A few words in a row works well.`
    };
    if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) return {
        ok: false,
        error: "That password is too long. Keep it to about 70 letters (emoji and accents count extra)."
    };
    if (!password.trim()) return {
        ok: false,
        error: "A password can't be only spaces."
    };
    if (new Set([
        ...password
    ]).size === 1) return {
        ok: false,
        error: "Use more than one repeated character."
    };
    return {
        ok: true
    };
}
}),
"[project]/lib/auth/signup.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ACCOUNT_EXISTS",
    ()=>ACCOUNT_EXISTS,
    "ACCOUNT_EXISTS_REPLY",
    ()=>ACCOUNT_EXISTS_REPLY,
    "GATE_REFUSALS",
    ()=>GATE_REFUSALS,
    "PASSWORD_PENDING",
    ()=>PASSWORD_PENDING,
    "isExistingAccount",
    ()=>isExistingAccount,
    "passwordPending",
    ()=>passwordPending,
    "signupInputFromBody",
    ()=>signupInputFromBody,
    "signupReply",
    ()=>signupReply
]);
/**
 * Accounts V2 signup rules (pure, unit-tested). Signing up creates the LOGIN only: no profile, no player claim, and never
 * a delete.
 * Owner decision 2026-11-20 (project_specs.md "Sign up: email already has an account + password AFTER the code"):
 * - Sign up takes the email only. The server gives the login a long random password nobody sees; the person chooses
 *   their real one after the code (POST /api/auth/create-password).
 * - An email that already has a VERIFIED account is told so on Sign up ("already an account... Log in"). This replaces
 *   the old same-answer-for-everyone rule, on purpose. An email that was started but never verified just gets a new code.
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$auth$2f$passwordErrors$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/auth/passwordErrors.ts [app-route] (ecmascript)");
;
function signupInputFromBody(body) {
    const record = body && typeof body === "object" ? body : {};
    if (typeof record.email !== "string") return {
        ok: false,
        error: "Enter your email."
    };
    const email = record.email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return {
        ok: false,
        error: "Enter a valid email address."
    };
    return {
        ok: true,
        input: {
            email
        }
    };
}
const PASSWORD_PENDING = "password_pending";
const passwordPending = (user)=>user?.app_metadata?.[PASSWORD_PENDING] === true;
const isExistingAccount = (user)=>!!user && Array.isArray(user.identities) && user.identities.length === 0;
const ACCOUNT_EXISTS = "There's already an account with this email.";
const CHECK_YOUR_EMAIL = {
    status: 200,
    body: {
        ok: true
    }
};
const ACCOUNT_EXISTS_REPLY = {
    status: 409,
    body: {
        ok: false,
        code: "account_exists",
        error: ACCOUNT_EXISTS
    }
};
const GATE_REFUSALS = [
    "Registration is closed.",
    "New accounts can only be created with email.",
    "Registration is invite-only right now.",
    "Start with your birthday."
];
function signupReply(error) {
    if (!error) return CHECK_YOUR_EMAIL;
    const code = error.code ?? "";
    const message = error.message ?? "";
    // Supabase reports an existing login this way only when email confirmation is off; with it on (ours), the stand-in
    // user of isExistingAccount is how it shows. Both mean "Log in instead".
    if (code === "user_already_exists" || code === "email_exists" || /already registered/i.test(message)) return ACCOUNT_EXISTS_REPLY;
    // A code was emailed under a minute ago: go to the code screen, that code still works.
    if (code === "over_email_send_rate_limit" || /only request this after/i.test(message)) return CHECK_YOUR_EMAIL;
    // Only the old /signup form (V2 off) sends a typed password; the V2 throwaway one always passes.
    if (code === "weak_password" || /longer than 72/i.test(message)) return {
        status: 400,
        body: {
            ok: false,
            error: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$auth$2f$passwordErrors$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["passwordErrorMessage"])(error)
        }
    };
    if (code === "email_address_invalid" || code === "validation_failed") return {
        status: 400,
        body: {
            ok: false,
            error: "Enter a valid email address."
        }
    };
    if (code === "signup_disabled") return {
        status: 403,
        body: {
            ok: false,
            error: "New accounts aren't open yet."
        }
    };
    const refusal = GATE_REFUSALS.find((text)=>message.includes(text));
    if (refusal) return {
        status: 403,
        body: {
            ok: false,
            error: refusal
        }
    };
    if (error.status === 429) return {
        status: 429,
        body: {
            ok: false,
            error: "Too many tries. Wait a minute and try again."
        }
    };
    return {
        status: 503,
        body: {
            ok: false,
            error: "Couldn't create your account. Try again."
        }
    };
}
}),
"[project]/lib/handicap/whs.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
"[project]/lib/notifications/catalog.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
const NOTIFICATION_KINDS = NOTIFICATION_CATALOG.map((entry)=>entry.kind);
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
}),
"[project]/lib/platform/personalRound.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRounds$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/playerRounds.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/roundGames.ts [app-route] (ecmascript)");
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
    const holes = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRounds$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["holesFromCard"])({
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
    const round = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRounds$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["buildPlayerRound"])({
        id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$playerRounds$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["playerRoundId"])("personal", profileId, startedAt),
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
        format: setup.game ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["gameDef"])(setup.game.id).name : "Stroke Play",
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
}),
"[project]/lib/platform/playerRounds.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/handicap/whs.ts [app-route] (ecmascript)");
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
        differential: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["calculateDifferential"])(round.total, tee.rating, tee.slope)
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
        const differential = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["calculateDifferential"])(first.total + second.total, rating, slope);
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
        index: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["calculateHandicapIndex"])(newestFirst.slice(0, 20)),
        lowIndex: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$handicap$2f$whs$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["calculateLowIndex"])([
            ...newestFirst
        ].reverse()),
        counting: newestFirst.length
    };
}
}),
"[project]/lib/platform/roundGames.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
}),
"[project]/lib/profile/currentProfile.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/supabase/server.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileIdentity$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/profileIdentity.ts [app-route] (ecmascript)");
;
;
;
const filled = (value)=>typeof value === "string" && value.trim() !== "";
/** Deletion requested or done for this account (supabase/account_deletion.sql)? False until that file is installed. */ async function isClosedAccount(accountId) {
    const { data, error } = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])().rpc("account_deletion_state", {
        p_account: accountId
    });
    return !error && !!(data ?? {}).state;
}
const getCurrentProfile = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["cache"])(async ()=>{
    return loadCurrentProfile(await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createSupabaseServerClient"])());
});
async function getCurrentProfileForRequest(request) {
    return loadCurrentProfile(await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createSupabaseServerClient"])(request), true);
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
    const profile = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$profileIdentity$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["profileIdentityFromRow"])(row);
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
    const { data, error } = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])().rpc("account_lifecycle_state", {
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
const getAccountLifecycle = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["cache"])(async ()=>{
    return loadAccountLifecycle(await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createSupabaseServerClient"])(), false);
});
async function getAccountLifecycleForRequest(request) {
    return loadAccountLifecycle(await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createSupabaseServerClient"])(request), true);
}
function tripProfileId(current) {
    if (current.status === "ok") return current.profile.profileId;
    if (current.status === "incomplete") return current.profileId;
    return null;
}
}),
"[project]/lib/profile/preferences.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$notifications$2f$catalog$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/notifications/catalog.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$theme$2f$colorSchemes$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/theme/colorSchemes.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$personalRound$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/personalRound.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/platform/roundGames.ts [app-route] (ecmascript)");
;
;
;
;
const NOTIFICATION_TYPES = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$notifications$2f$catalog$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NOTIFICATION_SWITCHES"];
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
        ...__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$personalRound$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ALL_STATS"]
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
        stats: Object.fromEntries(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$personalRound$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["STAT_TYPES"].map(({ id })=>[
                id,
                bool(stats[id], d.stats[id])
            ])),
        gameId: typeof r.gameId === "string" && __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$platform$2f$roundGames$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["GAMES"].some((g)=>g.id === r.gameId) ? r.gameId : "",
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
        colorScheme: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$theme$2f$colorSchemes$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["colorScheme"])(r.colorScheme ?? r.color_scheme),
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
    if ("colorScheme" in r) return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$theme$2f$colorSchemes$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["isColorSchemeId"])(r.colorScheme) ? {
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
}),
"[project]/lib/profile/preferencesServer.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getMyPreferences",
    ()=>getMyPreferences,
    "saveMyPreference",
    ()=>saveMyPreference,
    "wantsNotification",
    ()=>wantsNotification
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/supabase/server.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$preferences$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/profile/preferences.ts [app-route] (ecmascript)");
;
;
;
async function getMyPreferences(profileId) {
    const read = (columns)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])().from("profile_preferences").select(columns).eq("profile_id", profileId).maybeSingle();
    let { data, error } = await read("notifications, distance_unit, usual_tees, score_entry, color_scheme, golf_presets");
    // golf_presets (supabase/golf_presets.sql, 2026-11-28) not added yet: Golf Settings uses the defaults.
    if (error?.code === "42703") ({ data, error } = await read("notifications, distance_unit, usual_tees, score_entry, color_scheme"));
    // color_scheme (2026-11-23) not added yet: everything else still works, the scheme is The Maroon.
    if (error?.code === "42703") ({ data, error } = await read("notifications, distance_unit, usual_tees, score_entry"));
    if (error) return null;
    return data ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$preferences$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["preferencesFromRow"])(data) : __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$preferences$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["DEFAULT_PREFERENCES"];
}
async function saveMyPreference(profileId, change) {
    const { data, error } = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$server$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createSupabaseServiceRoleClient"])().rpc("set_my_preference", {
        p_profile: profileId,
        p_change: change
    });
    if (!error) return {
        status: "ok",
        preferences: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$preferences$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["preferencesFromRow"])(data)
    };
    // Golf Settings before supabase/golf_presets.sql is run: the older function doesn't know { golf } yet.
    if (error.code === "22023" && "golf" in change && error.message === "Nothing to save.") return {
        status: "unavailable"
    };
    if (error.code === "22023") return {
        status: "invalid",
        error: error.message
    };
    if (error.code === "PGRST202" || error.code === "42883" || error.code === "42P01") return {
        status: "unavailable"
    };
    console.error("set_my_preference failed:", error.message);
    return {
        status: "failed"
    };
}
async function wantsNotification(profileId, type, channel) {
    const prefs = await getMyPreferences(profileId);
    return (prefs ?? __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$profile$2f$preferences$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["DEFAULT_PREFERENCES"]).notifications[type][channel];
}
}),
"[project]/lib/profile/profileIdentity.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
"[project]/lib/supabase/requestIdentity.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "bearerToken",
    ()=>bearerToken,
    "requestIdentityClient",
    ()=>requestIdentityClient
]);
function bearerToken(authorization) {
    const match = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i.exec(authorization);
    return match?.[1] ?? null;
}
async function requestIdentityClient(authorization, cookieClient, plainClient) {
    if (authorization === null) return cookieClient();
    const denied = ()=>plainClient();
    const token = bearerToken(authorization);
    if (!token) return denied();
    try {
        const client = plainClient(token);
        // setSession verifies a non-expired access token with Auth's /user endpoint.
        // An expired token cannot refresh using this deliberately invalid placeholder.
        const verified = await client.auth.setSession({
            access_token: token,
            refresh_token: "bearer-only"
        });
        const user = verified.data.user;
        if (verified.error || !user) return denied();
        // Inspect claims only AFTER Auth verification. The existing RPC allows a
        // missing session_id; this boundary requires a session-bound user token.
        const claims = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
        if (claims.sub !== user.id || claims.role !== "authenticated" || typeof claims.exp !== "number" || !Number.isFinite(claims.exp) || claims.exp <= Date.now() / 1000 || typeof claims.session_id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(claims.session_id)) return denied();
        const revoked = await client.rpc("session_is_revoked");
        // Missing schema, unavailable service, null or unexpected replies all fail closed.
        if (revoked.error || revoked.data !== false) return denied();
        const cookie = await cookieClient();
        const existing = await cookie.auth.getUser();
        if (existing.data.user && existing.data.user.id !== user.id) return denied();
        // A missing/stale cookie is allowed; transport/server failures are not.
        if (existing.error && existing.error.name !== "AuthSessionMissingError" && existing.error.status !== 400 && existing.error.status !== 401 && existing.error.status !== 403) return denied();
        return client;
    } catch  {
        return denied();
    }
}
}),
"[project]/lib/supabase/server.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "createSupabaseServerClient",
    ()=>createSupabaseServerClient,
    "createSupabaseServiceRoleClient",
    ()=>createSupabaseServiceRoleClient
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$headers$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/headers.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$ssr$2f$dist$2f$module$2f$createServerClient$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@supabase/ssr/dist/module/createServerClient.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$supabase$2d$js$2f$dist$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/@supabase/supabase-js/dist/index.mjs [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$requestIdentity$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/supabase/requestIdentity.ts [app-route] (ecmascript)");
;
;
;
;
async function createSupabaseServerClient(request) {
    if (request) return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$requestIdentity$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requestIdentityClient"])(request.headers.get("authorization"), createSupabaseCookieClient, plainClient);
    // The iPhone / Android app sends its login as `Authorization: Bearer` instead of a cookie (project_specs.md "The Maroon
    // as a real iPhone app"). A request that carries one is verified the same way as an explicit Request above (with the
    // cookie-conflict check), so every route and loader works for the app without being changed one by one. Browsers never
    // send this header by themselves, so it adds no cross-site risk. No header (every website request): cookies, unchanged.
    const authorization = await requestAuthorization();
    if (authorization !== null) return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$supabase$2f$requestIdentity$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requestIdentityClient"])(authorization, createSupabaseCookieClient, plainClient);
    return createSupabaseCookieClient();
}
/** This request's Authorization header, or null (none sent, or not inside a request — a script or a test). */ async function requestAuthorization() {
    try {
        return (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$headers$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["headers"])()).get("authorization");
    } catch  {
        return null;
    }
}
// Opt-in request identity leaves existing browser-only callers unchanged.
async function createSupabaseCookieClient() {
    const cookieStore = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$headers$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["cookies"])();
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$ssr$2f$dist$2f$module$2f$createServerClient$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createServerClient"])(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, {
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
function plainClient(token) {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$supabase$2d$js$2f$dist$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["createClient"])(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, {
        auth: {
            autoRefreshToken: false,
            persistSession: false,
            detectSessionInUrl: false
        },
        ...token ? {
            global: {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        } : {}
    });
}
function createSupabaseServiceRoleClient() {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$supabase$2d$js$2f$dist$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["createClient"])(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
        auth: {
            autoRefreshToken: false,
            persistSession: false
        }
    });
}
}),
"[project]/lib/theme/colorSchemes.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__10-ylx8._.js.map