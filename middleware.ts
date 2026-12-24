import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isCatalogScope, catalogScopeForPath } from "@/lib/website/settings";
import { enforceAccountAccess } from "@/lib/account/accessGate";
import { appCorsHeaders, isAppOrigin } from "@/lib/app/appCors";
import { isPublicSitePath, publicSiteLockEnabled } from "@/lib/website/publicSite";
import { accessConfig, engineSetting, evaluateSiteAccess, isApiRequest, loggablePath, QUICK_PASS_KINDS, refusalMessage } from "@/lib/website/siteAccess";
import { decideAccess, STRANGER, type Decision } from "@/lib/website/siteMode";
import { createClient } from "@supabase/supabase-js";
import { createAdminFlagCache } from "@/lib/website/adminFlagCache";

export async function middleware(request: NextRequest) {
  // The iPhone / Android app calling /api (lib/app/appCors.ts): answer the browser's permission check, and label every
  // response so the app may read it. Website requests have no app origin and are untouched.
  const origin = request.headers.get("origin");
  const fromApp = request.nextUrl.pathname.startsWith("/api/") && isAppOrigin(origin);
  if (fromApp && request.method === "OPTIONS") return new NextResponse(null, { status: 204, headers: appCorsHeaders(origin) });
  const result = await handle(request);
  if (fromApp) for (const [key, value] of Object.entries(appCorsHeaders(origin))) result.headers.set(key, value);
  return result;
}

// Refreshes the Supabase auth cookie on every non-static request. Without
// this, a session's access token silently expires (~1hr) and Server
// Components (which can't write cookies themselves) would see the user as
// logged out even though their refresh token is still valid.
async function handle(request: NextRequest) {
  const requestedSection = request.nextUrl.searchParams.get("section");
  // Replace incoming headers rather than trusting a caller-supplied section.
  request.headers.set("x-mm-website-section", request.nextUrl.pathname.startsWith("/api/") && isCatalogScope(requestedSection)
    ? requestedSection : catalogScopeForPath(request.nextUrl.pathname));
  // This header is replaced (never trusted from the visitor) and tells the root layout when it can skip
  // the app-only season catalog for the public editorial pages.
  request.headers.set("x-balata-public-editorial", ["/", "/balata-press", "/about", "/contact", "/privacy", "/terms", "/guidelines"].includes(request.nextUrl.pathname) ? "1" : "0");

  // The site access engine (lib/website/siteMode.ts, siteAccess.ts). SITE_ACCESS_ENGINE: off (default) = nothing below changes;
  // shadow = only log what the engine would do; on = the engine decides who may open what (admins only for now).
  const engine = engineSetting();
  const path = request.nextUrl.pathname;
  const config = engine === "off" ? null : accessConfig();
  if (engine === "on" && config) {
    // Plain public files (approved images, fonts, robots.txt...) need no session work at all.
    const quick = decideAccess({ path: request.nextUrl.pathname, method: request.method }, STRANGER, config);
    if (quick.action === "allow" && QUICK_PASS_KINDS.has(quick.kind)) return NextResponse.next({ request });
  }

  // Without these, an unconfigured deployment would 500 on every single
  // page (not just account pages) since this middleware runs on almost
  // every request. Skip Supabase entirely rather than crash the whole site.
  const supabaseConfigured = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY);
  if (!supabaseConfigured && engine !== "on") {
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = supabaseConfigured ? createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  }) : null;

  const user = supabase ? (await supabase.auth.getUser()).data.user : null;

  if (engine !== "off" && config) {
    const outcome = await evaluateSiteAccess(
      { path: request.nextUrl.pathname, method: request.method, authorization: request.headers.get("authorization") },
      { cookieUserId: async () => user?.id ?? null, bearerUserId, isAdmin: isPlatformAdminOrThrow },
      config,
    );
    if (engine === "shadow") {
      // Watch only: say where the engine and today's lock disagree. Never a code, token, id or email in the log.
      const oldLockAllows = !publicSiteLockEnabled() || isPublicSitePath(path) || outcome.visitor.admin;
      if ((outcome.decision.action === "allow") !== oldLockAllows) {
        console.warn("[site-access shadow]", JSON.stringify({
          path: loggablePath(path), method: request.method, engineWould: describe(outcome.decision), todaysLockWould: oldLockAllows ? "allow" : "redirect",
          kind: outcome.decision.kind, signedIn: outcome.visitor.signedIn, admin: outcome.visitor.admin, mode: config.mode.mode,
        }));
      }
    } else {
      const refusal = refuse(outcome.decision, request, response);
      if (refusal) return refusal;
    }
  }

  // Public "coming soon" website (lib/website/publicSite.ts): strangers and non-admins only see the marketing site.
  // (Replaced by the engine above when SITE_ACCESS_ENGINE=on.)
  // API requests (the phone app, including log in) are never locked: the lock is for website pages only (owner Cam 2026-12-16).
  const appApi = isApiRequest({ path });
  if (engine !== "on" && !appApi && publicSiteLockEnabled() && !isPublicSitePath(path) && !(await isPlatformAdmin(user?.id))) {
    const home = NextResponse.redirect(new URL("/", request.url), 307);
    response.cookies.getAll().forEach((cookie) => home.cookies.set(cookie));
    return home;
  }
  // Pending accounts Phase 5: Active-only access. Inert unless MAROON_ACCOUNT_ENFORCEMENT=on (lib/account/accessGate.ts).
  const blocked = await enforceAccountAccess(request, user);
  if (blocked) {
    response.cookies.getAll().forEach((cookie) => blocked.cookies.set(cookie));
    return blocked;
  }
  return response;
}

const describe = (d: Decision) => d.action === "allow" ? "allow" : d.action === "redirect" ? `redirect ${d.to}` : `deny ${d.status} ${d.code}`;

/** Turns a refusal into the response: a redirect for pages, JSON for the API (never marketing HTML), short text for rare page errors. */
function refuse(decision: Decision, request: NextRequest, response: NextResponse): NextResponse | null {
  if (decision.action === "allow") return null;
  let out: NextResponse;
  if (decision.action === "redirect") {
    out = NextResponse.redirect(new URL(decision.to, request.url), 307);
  } else if (request.nextUrl.pathname.startsWith("/api/")) {
    out = NextResponse.json({ ok: false, code: decision.code, error: refusalMessage(decision.code) }, { status: decision.status });
  } else {
    out = new NextResponse(refusalMessage(decision.code), { status: decision.status, headers: { "content-type": "text/plain; charset=utf-8" } });
  }
  if (decision.action !== "redirect") out.headers.set("Cache-Control", "no-store");
  response.cookies.getAll().forEach((cookie) => out.cookies.set(cookie));
  return out;
}

/** The account behind an app "Authorization: Bearer" token, or null when the token is dead or unknown. */
async function bearerUserId(token: string): Promise<string | null> {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) return null;
  const client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.auth.getUser(token);
  return error ? null : data.user?.id ?? null;
}

/** profiles.platform_role = 'admin', read from the database; an error is thrown (never a quiet "no"). */
async function readAdminFlag(userId: string): Promise<boolean> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.SUPABASE_URL) throw new Error("admin check not configured");
  const service = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await service.from("profiles").select("platform_role").eq("id", userId).maybeSingle();
  if (error) throw new Error("admin check failed");
  return data?.platform_role === "admin";
}
/** The answer is remembered per account for 60 seconds (lib/website/adminFlagCache.ts): not a profiles read on every page. */
const adminFlags = createAdminFlagCache();

/** Admins (profiles.platform_role = 'admin') may open every page while the public site is locked. */
async function isPlatformAdmin(userId: string | undefined): Promise<boolean> {
  if (!userId || !process.env.SUPABASE_SERVICE_ROLE_KEY) return false;
  return adminFlags.get(userId, readAdminFlag).catch(() => false);
}

/** Same check for the engine, but a failed look-up is an ERROR (so the engine refuses with 503) rather than a quiet "no". */
async function isPlatformAdminOrThrow(userId: string): Promise<boolean> {
  return adminFlags.get(userId, readAdminFlag);
}

export const config = {
  // Named asset folders are allowed by the classifier; do not skip extensions here.
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico).*)"],
};
