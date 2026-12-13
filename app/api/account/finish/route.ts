import { after } from "next/server";
import { apiError, blockedLifecycle, finishReply } from "@/lib/account/onboardingApi";
import { sendWelcomeEmailOnce, welcomeEmailSettings, type WelcomeStore } from "@/lib/account/welcomeEmail";
import { ACTIVATION_MARKER_COOKIE, activationIsFresh, markerCookieOptions } from "@/lib/account/activationMarker";
import { accountIdOf, callerLifecycle, crossSiteCookieRequest, logFailure, reply, replyError, service } from "@/lib/account/onboardingApiServer";

/**
 * POST /api/account/finish — no body (Pending accounts Phase 3). The ONLY way to activate a golfer profile: calls the
 * atomic, idempotent activate_my_profile() for the signed-in account, which checks verification, name, username,
 * birthday (13+), privacy setting and the CURRENT Terms/Privacy versions, then accepts held invitations.
 * Success is reported only when the database activated the profile AND the lifecycle read back afterwards is "active".
 * While the activation switch is off (Phase 1 default) every call answers 503 activation_disabled; progress is kept.
 * Website success also sets the one-time Profile Created marker (lib/account/activationMarker.ts) — only when this
 * account's activation is under 10 minutes old, so a Finish repeated long after activation never earns a success screen.
 */
export async function POST(request: Request) {
  const crossSite = crossSiteCookieRequest(request);
  if (crossSite) return replyError(crossSite);
  const caller = await callerLifecycle(request);
  if ("error" in caller) return replyError(caller.error);
  if (caller.lifecycle.state === "active_needs_birthday") {
    return replyError(apiError(409, "incomplete", "Add your birthday to continue.", { missing: ["birthday"] }));
  }
  const blocked = blockedLifecycle(caller.lifecycle, ["pending", "active"]);
  if (blocked) return replyError(blocked);
  const accountId = accountIdOf(caller.lifecycle)!;

  const db = service();
  const { data, error } = await db.rpc("activate_my_profile", { p_account: accountId });
  if (error && error.code !== "55000") logFailure("finish", error);
  let confirmed: string | null = null;
  if (!error && (data as { activated?: unknown } | null)?.activated === true) {
    const check = await db.rpc("account_lifecycle_state", { p_account: accountId });
    confirmed = typeof check.data === "string" ? check.data : null;
  }
  const result = finishReply(error, data, confirmed);
  const response = reply(result.status, result.body);
  if (result.status === 200) {
    const { data: row } = await db.from("profiles").select("activated_at").eq("id", accountId).maybeSingle();
    const activatedAt = (row as { activated_at?: string | null } | null)?.activated_at;
    const fresh = !!activatedAt && activationIsFresh(activatedAt, Date.now());
    if (fresh && !request.headers.get("authorization")) {
      response.cookies.set(ACTIVATION_MARKER_COOKIE, activatedAt!, markerCookieOptions(new URL(request.url).protocol === "https:"));
    }
    // The welcome email (owner 2026-12-13): once per new golfer, after the reply is sent, so sign-up never waits on it.
    if (fresh && welcomeEmailSettings()) after(() => sendWelcomeEmailOnce(accountId, welcomeStore(db)).then(() => {}));
  }
  return response;
}

/** Claims the profile's one welcome email (only if not sent yet) and returns where to send it. */
function welcomeStore(db: ReturnType<typeof service>): WelcomeStore {
  return {
    claim: async (profileId) => {
      const { data, error } = await db.from("profiles").update({ welcome_email_sent_at: new Date().toISOString() })
        .eq("id", profileId).is("welcome_email_sent_at", null).select("email").maybeSingle();
      if (error) throw new Error(error.message);
      const email = (data as { email?: string | null } | null)?.email?.trim();
      if (data && !email) {
        const { data: auth } = await db.auth.admin.getUserById(profileId);
        return auth.user?.email ?? null;
      }
      return email || null;
    },
    release: async (profileId) => {
      await db.from("profiles").update({ welcome_email_sent_at: null }).eq("id", profileId);
    },
  };
}
