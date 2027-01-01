/**
 * Pending accounts Phase 5 — WHO may use WHICH page / API, by account lifecycle state (project_specs.md "Pending
 * accounts, onboarding activation & 13+ eligibility" §3). One table for the whole app, used by middleware.ts when
 * account enforcement is switched on (MAROON_ACCOUNT_ENFORCEMENT=on; OFF by default, so nothing changes until approved).
 * Pure: no network, unit tested, and a coverage test fails if any page or API file isn't matched by an explicit rule.
 *
 * Categories:
 *   public   — anyone, no account check (marketing, auth flows, public read-only data, retired V1 redirect pages).
 *   account  — any signed-in state, never blocked here (onboarding, settings, deletion, correction, recovery).
 *   invite   — invitation links: Pending may view / hold; Ineligible, restricted and closed accounts may not.
 *   active   — golf and social features: Active only.
 *   internal — server-to-server (cron secret); no user session involved.
 * SIGNED-OUT requests always pass through to the route's own handling (its existing login redirect / 401): the gate
 * only ever narrows what a signed-in, non-Active account can do.
 */

export type AccessCategory = "public" | "account" | "invite" | "active" | "internal";
export type LifecycleWord = "signed-out" | "pending" | "active" | "active_needs_birthday" | "ineligible" | "review" | "closed" | "unavailable";
export type AccessRule = { pattern: RegExp; category: AccessCategory; methods?: readonly string[]; why: string };

const READS = ["GET", "HEAD"] as const;

// API rules, first match wins. `methods` limits a rule to those HTTP methods.
export const API_RULES: readonly AccessRule[] = [
  { pattern: /^\/api\/internal\//, category: "internal", why: "cron jobs (CRON_SECRET), no user" },
  { pattern: /^\/api\/auth\//, category: "public", why: "sign-up / log-in / recovery flows" },
  { pattern: /^\/api\/account\/(activation-seen|birthday|birthday-correction|delete|finish|initialize|me|onboarding|password|photo|privacy|profile|sessions|terms)$/, category: "account",
    why: "onboarding steps, recovery, correction and deletion must work for Pending / Ineligible accounts" },
  { pattern: /^\/api\/account\/(links|preferences)$/, category: "active", methods: ["PUT"],
    why: "profile links and preferences require an active account and a completed profile" },
  { pattern: /^\/api\/account\/preferences$/, category: "account", methods: ["GET"],
    why: "read your own saved color scheme (asked on every page load, signed out gets a quiet nothing)" },
  { pattern: /^\/api\/golf-trips\/invitations\/[^/]+(\/decline)?$/, category: "invite", why: "view / hold (Pending) / accept (Active) / decline a trip invitation" },
  { pattern: /^\/api\/(platform\/tournament-invitations|code-tournaments\/invite)\/[^/]+$/, category: "invite", methods: READS, why: "view a tournament invitation" },
  { pattern: /^\/api\/platform\/tournament-invitations\/[^/]+\/decline$/, category: "invite", why: "decline a tournament invitation" },
  { pattern: /^\/api\/code-tournaments\/public(\/[^/]+)?$/, category: "public", why: "public tournament search / spectator view" },
  { pattern: /^\/api\/watch\/[^/]+$/, category: "public", why: "watch code, read-only, no sign-in" },
  { pattern: /^\/api\/watch\/[^/]+\/follow$/, category: "public", why: "Balata Live Follow: signed out follows count by browser (rate-limited); signed in saves to the account (owner 2026-12-16)" },
  { pattern: /^\/api\/courses\/(search|near)$/, category: "public", why: "course search (read-only)" },
  { pattern: /^\/api\/courses\/library\/[^/]+\/gps$/, category: "public", why: "course GPS data (read-only)" },
  { pattern: /^\/api\/courses\/[^/]+$/, category: "public", methods: READS, why: "course details (read-only)" },
  { pattern: /^\/api\/rounds\/course\/[^/]+$/, category: "public", methods: READS, why: "course scorecard (read-only)" },
  { pattern: /^\/api\/places\/(autocomplete|details)$/, category: "public", why: "place lookup (no account data)" },
  { pattern: /^\/api\/(broadcast|live|live-feed|players|player-archive-stats|confirmed-roster|countdown|home-team-rosters|instagram-reels|season-catalog|season-feed|upcoming-round-schedule)(\/|$)/,
    category: "public", why: "V1 public read-only data (no account)" },
  { pattern: /^\/api\/wagers\/(hole-in-one|low-individual|player-birdies|player-doubles|team-winner|total-birdies|published-types|mm-coins\/settled-markets|player-tournament-birdies\/[^/]+)$/,
    category: "public", methods: READS, why: "V1 public odds / market reads" },
  { pattern: /^\/api\/(account\/search|code-tournaments|content|courses\/[^/]+\/gps(-scoring)?|fantasy|golf-trips|invites|leagues|platform|portal|profile|rounds|tap-in|wagers)(\/|$)/,
    category: "active", why: "golf / social / organizer / admin features" },
  // The iPhone / Android app's data for Play, Golf Trips and Profile (project_specs.md "The Maroon as a real iPhone app"):
  // the same Active-only rule as those pages.
  { pattern: /^\/api\/app\/(play|golf-trips|profile|tourneys|tournament|code-tournaments|live-activity)(\/|$)/, category: "active", why: "the app's Play, Golf Trips, Profile and Tourneys screens (and its code tournaments), and the trip round Live Activity" },
  { pattern: /^\/api\/app\/invites(\/|$)/, category: "active", why: "friends' Trip / Tourney / League invites: send, list, answer, and the organizer's setting (spec \"Invite friends …\")" },
  { pattern: /^\/api\/app\/messages(\/|$)/, category: "active", why: "Messages: one-on-one chats, Message Requests, block and report (spec \"Feature: Messages\")" },
  { pattern: /^\/api\/app\/live-rounds(\/|$)/, category: "active", why: "friends' live rounds: the Playing tab and one player's live round page (spec 2026-12-06 friends live rounds)" },
  { pattern: /^\/api\/app\/rounds\/[^/]+\/post$/, category: "active", why: "round posts: a saved round's page (comments key, owner's Private / Comments switches; owner 2026-12-07)" },
  { pattern: /^\/api\/app\/rounds\/mine\/stats$/, category: "active", why: "edit my stats after a round is submitted (owner 2026-12-10)" },
  { pattern: /^\/api\/app\/live-events(\/|$)/, category: "active", why: "the live round sheet's event profile: a Trip / Tourney / League's Balata Live view for a member or a Public event (owner 2026-12-07)" },
  { pattern: /^\/api\/app\/gps-sim$/, category: "active", why: "the GPS Scoring simulator's own practice round: each signed-in account reads, saves and empties its own, never a real round" },
  { pattern: /^\/api\/app\/version$/, category: "public", why: "the oldest app build the server still supports, checked before sign-in" },
  { pattern: /^\/api\/launch-interest$/, category: "public", methods: ["POST"], why: "website \"Notify me\" box: saves an email for launch news, no account" },
  { pattern: /^\/api\/app\/(push-devices|push-test)$/, category: "active", why: "the app turns phone notifications on / off and sends itself a test (Expo app Step 6)" },
  { pattern: /^\/api\/app\/announcements(\/seen)?$/, category: "active", why: "scheduled full-screen announcements shown in the app (Feature: Announcements)" },
  { pattern: /^\/api\/app\/whats-new$/, category: "active", why: "the What's new lines HQ picked for this app build, shown once after an update (HQ → Releases)" },
  { pattern: /^\/api\/admin\/message-reports$/, category: "active", why: "platform admins read message reports (the route and database check platform_role)" },
  { pattern: /^\/api\/admin\/announcements$/, category: "active", why: "platform admins create announcements (the route checks platform_role)" },
  { pattern: /^\/api\/email\/unsubscribe$/, category: "public", why: "unsubscribe from Balata list email with the private code in the link; no login (owner 2026-12-19)" },
  { pattern: /^\/api\/admin\/email-list$/, category: "active", why: "platform admins add waitlist yeses to the Resend email list (the route checks platform_role; owner 2026-12-17)" },
  { pattern: /^\/api\/admin\//, category: "active", why: "Balata HQ / admin tools (board ads, course library, feed, testimonials, HQ): each route also checks platform_role" },
  { pattern: /^\/api\/app\/live$/, category: "public", methods: READS, why: "the public Balata Live directory, same list as the website's /balata-live" },
  { pattern: /^\/api\/app\/feedback$/, category: "account", why: "send / read my own feedback: any signed-in account may report a problem" },
  { pattern: /^\/api\/app\/(activity|board-video|destinations|drills|feed|leagues|play-lobby|qr|rounds|testimonials|weather)(\/|$)/, category: "active",
    why: "the app's activity, Play board, destination snapshots, drills, Play feed, leagues, round lobby, QR invites, my rounds + appeals, reviews and weather (each route checks sign-in)" },
];

// Page rules, first match wins (paths without query strings).
export const PAGE_RULES: readonly AccessRule[] = [
  { pattern: /^\/account\/status$/, category: "account", why: "where blocked accounts are sent (must never loop)" },
  { pattern: /^\/(login|login\/email|signup|new-user|forgot-password|reset-password)$/, category: "public", why: "sign-in / sign-up / recovery" },
  { pattern: /^\/auth\//, category: "public", why: "email-link and provider callbacks" },
  { pattern: /^\/start(\/[a-z-]+)?$/, category: "public", why: "Phase 6 sign-up / log-in / password-reset screens (MAROON_V2_ONBOARDING)" },
  { pattern: /^\/onboarding(\/[a-z-]+)?$/, category: "account", why: "Phase 6 onboarding steps: Pending accounts must reach them (each page checks the step itself)" },
  { pattern: /^\/(settings|settings\/delete-account|account\/choose)$/, category: "account", why: "settings, deletion and correction stay reachable" },
  { pattern: /^\/settings\/content-team$/, category: "active", why: "Play page content team (Admins only)" },
  { pattern: /^\/(golf-trips\/invite|tournaments\/invite|tournaments\/code\/invite)\/[^/]+$/, category: "invite", why: "invitation landing pages" },
  { pattern: /^\/join-team\/[^/]+$/, category: "active", why: "Content team invite link" },
  { pattern: /^\/tournaments\/live\/[^/]+$/, category: "public", why: "public tournament view" },
  { pattern: /^\/watch\/[^/]+$/, category: "public", why: "watch code, no sign-in" },
  { pattern: /^\/(?:balata-live|tap-in)(?:\/[^/]+)?$/, category: "public", why: "Balata Live directory and code-based spectator pages (old /tap-in links redirect), no sign-in" },
  { pattern: /^\/t\//, category: "public", why: "public tournament websites" },
  { pattern: /^\/(website(\/(features|tutorials|games|help))?|contact|merchandise|sponsorship|the-maroon(\/.*)?|schedule(\/.*)?|videos(\/.*)?)$/, category: "public", why: "marketing / public info" },
  { pattern: /^\/email\/unsubscribe$/, category: "public", why: "unsubscribe page list emails link to; works with no login (owner 2026-12-19)" },
  { pattern: /^\/(about|balata-press|website\/open|website\/games\/[^/]+)$/, category: "public", why: "Balata public teaser pages, the \"Open Balata\" link and the golf games rules library" },
  { pattern: /^\/(privacy|terms|guidelines)$/, category: "public", why: "Privacy Policy, Terms and Community Guidelines (App Store; owner 2026-12-21)" },
  { pattern: /^\/(f\/[^/]+|tourneys\/join)$/, category: "public", why: "QR invites opened without the app: who it is / which tourney + Get Balata, nothing private" },
  { pattern: /^\/(portal|wagers|fantasy|my-team|vault|history|leaderboard|players|teams|watch-live|broadcast)(\/.*)?$/, category: "public",
    why: "retired V1 pages: they only redirect to pages that are themselves gated" },
  { pattern: /^\/$/, category: "active", why: "Play (home)" },
  { pattern: /^\/(play|golf-trips|tournaments|rounds|profile|pickems|leagues|tap-in|balata-live|dashboard|admin)(\/.*)?$/, category: "active", why: "golf / social / organizer / admin" },
];

export type Classified = { category: AccessCategory; rule: AccessRule | null };

/** The category for a request. Unmatched paths are "active" (fail closed); the coverage test keeps that from mattering. */
export function classifyPath(pathname: string, method = "GET"): Classified {
  const rules = pathname.startsWith("/api/") ? API_RULES : PAGE_RULES;
  const m = method.toUpperCase();
  const rule = rules.find((r) => r.pattern.test(pathname) && (!r.methods || r.methods.includes(m))) ?? null;
  return { category: rule?.category ?? "active", rule };
}

export const STATUS_PAGE = "/account/status";

export type AccessDecision =
  | { type: "allow" }
  | { type: "redirect"; location: string }
  | { type: "deny"; status: number; body: { ok: false; code: string; error: string; next: string | null } };

const allowedIn: Record<"invite" | "active", readonly LifecycleWord[]> = {
  invite: ["pending", "active", "active_needs_birthday"],
  active: ["active"],
};

/** What to do with a request in `category` from an account in `state`. Signed-out always passes through. */
export function accessDecision(category: AccessCategory, state: LifecycleWord, isApi: boolean): AccessDecision {
  if (category === "public" || category === "account" || category === "internal" || state === "signed-out") return { type: "allow" };
  if (allowedIn[category].includes(state)) return { type: "allow" };
  if (!isApi) return { type: "redirect", location: STATUS_PAGE };
  const deny = (status: number, code: string, error: string, next: string | null): AccessDecision => ({ type: "deny", status, body: { ok: false, code, error, next } });
  switch (state) {
    case "pending": return deny(403, "finish_onboarding", "Finish setting up your account first.", "onboarding");
    case "active_needs_birthday": return deny(403, "finish_onboarding", "Add your birthday to continue.", "birthday");
    case "ineligible": return deny(403, "not_eligible", "This account can't use The Maroon.", "ineligible");
    case "review": return deny(403, "restricted", "This account is being reviewed. Contact support.", "restricted");
    case "closed": return deny(401, "account_closed", "This account is closed.", null);
    default: return deny(503, "unavailable", "We couldn't check your account. Try again.", null);
  }
}

export const ENFORCEMENT_FLAG = "MAROON_ACCOUNT_ENFORCEMENT";
/** OFF unless the server environment says exactly "on". */
export const enforcementEnabled = (env: Record<string, string | undefined> = process.env) => env[ENFORCEMENT_FLAG] === "on";
