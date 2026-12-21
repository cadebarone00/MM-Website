// Checks the sign-in wall from the outside, the way a stranger sees it: plain requests, no cookies, no secrets.
// Run a server with the wall switched on, then:   node scripts/test-site-access.mjs http://localhost:3001
//   SITE_ACCESS_ENGINE=on npm run dev          (local)         or point it at a preview deployment you approve.
// It only READS pages and sends harmless, empty POSTs to endpoints that must refuse them. Exit code 0 = every check passed.
const base = (process.argv[2] || "http://localhost:3001").replace(/\/$/, "");
let failed = 0, passed = 0;
const fail = (name, why) => { failed++; console.log(`FAIL  ${name}\n      ${why}`); };
const pass = (name) => { passed++; console.log(`ok    ${name}`); };

async function call(method, path, init = {}) {
  const res = await fetch(base + path, { method, redirect: "manual", headers: { "user-agent": "balata-wall-check/1" }, ...init });
  const text = res.headers.get("content-type")?.match(/text|json|xml/) ? await res.text() : "";
  return { status: res.status, location: res.headers.get("location"), type: res.headers.get("content-type") || "", text };
}
const path_ = (loc) => (loc ? new URL(loc, base).pathname : null);

async function expectOpen(path, mustContain = []) {
  const r = await call("GET", path);
  if (r.status !== 200) return fail(`public ${path}`, `expected 200, got ${r.status} ${r.location ?? ""}`);
  for (const t of mustContain) if (!r.text.includes(t)) return fail(`public ${path}`, `page does not contain "${t}"`);
  pass(`public ${path}`);
}
async function expectWalled(path, method = "GET") {
  const r = await call(method, path);
  if (r.status === 307 && path_(r.location) === "/") return pass(`walled ${method} ${path} -> home page`);
  fail(`walled ${method} ${path}`, `expected a 307 to "/", got ${r.status} ${r.location ?? ""}`);
}
async function expectJson(method, path, status, code) {
  const r = await call(method, path, method === "POST" ? { headers: { "content-type": "application/json" }, body: "{}" } : {});
  let body = null; try { body = JSON.parse(r.text); } catch { /* not json */ }
  if (r.status === status && r.type.includes("json") && body && (!code || body.code === code)) return pass(`${method} ${path} -> ${status} ${code ?? ""}`);
  fail(`${method} ${path}`, `expected JSON ${status}${code ? " " + code : ""}, got ${r.status} ${r.type} ${r.text.slice(0, 80)}`);
}
async function expectNotWalled(path, why, method = "GET") {
  const r = await call(method, path);
  if (r.status === 307 && path_(r.location) === "/") return fail(`reachable ${path}`, `${why}: but it was sent to the home page`);
  if (r.status === 401 && r.type.includes("json")) { try { if (JSON.parse(r.text).code === "sign_in_required") return fail(`reachable ${path}`, `${why}: but the wall refused it`); } catch { /* fine */ } }
  pass(`reachable ${path} (${why}) -> ${r.status}`);
}

// Optional third argument "waitlist-preview": the page was built with NEXT_PUBLIC_WAITLIST_OPEN=on (the email box shows) while the server's
// WAITLIST_OPEN is still off, so pressing the button must be refused and nothing is saved.
const preview = process.argv[3] === "waitlist-preview";

// 1. what a visitor sees (the same page at "/" and at "/balata-press")
for (const p of ["/", "/balata-press"]) await expectOpen(p, ["Golf is better together", "Balata Press", "Rules and Scoring", "Presented by", "Cade Barone", "minute read", "fantasy-style golf leaderboard app", "Learn more", "balata-press-foursome.jpg", "What is Balata Press?", "How do the rules work?", "How does scoring work?", "Join the waitlist", "Notify me", "balatagolfapp@gmail.com"]);
await expectOpen("/about", ["About Balata", "Golf is better together", "Balata Press"]);
await expectWalled("/contact");
{
  const privacy = await call("GET", "/privacy");
  if (privacy.status === 200) fail("privacy remains unpublished", "legal copy must be approved before release"); else pass("privacy remains unpublished pending approval");
}
{
  const home = await call("GET", "/");
  if (/href="\/login/i.test(home.text) || /\bsign in\b|\blog in\b|\bdashboard\b|\badmin\b/i.test(home.text.replace(/<script[\s\S]*?<\/script>/g, ""))) fail("home page hides the way in", "a sign-in, dashboard or admin word or link is visible on the home page");
  else pass("home page shows no sign-in link (you type /login yourself)");
  /Notify me/i.test(home.text) ? pass("the waitlist email box is showing (open by default, owner 2026-12-16)") : fail("waitlist box", "the email box is not showing");
  if (!/<link rel="canonical" href="https:\/\/www\.balatagolfapp\.com\/balata-press"/.test(home.text)) fail("home canonical", "the home page must point search engines at /balata-press"); else pass("home page points search engines at /balata-press");
for (const gone of ["Strategy", "FAQ"]) if (home.text.includes(">" + gone + "<")) fail("page is tight", gone + " is still on the page");
}
{
  const guide = await call("GET", "/balata-press");
  if (!/<link rel="canonical" href="https:\/\/www\.balatagolfapp\.com\/balata-press"/.test(guide.text)) fail("guide canonical", "missing canonical tag"); else pass("guide has its canonical address");
  if (!guide.text.includes("application/ld+json")) fail("guide structured data", "missing"); else pass("guide has structured data");
  for (const t of ["Win a hole", "press", "gross", "last hole", "Example: 6 holes"]) if (!guide.text.toLowerCase().includes(t.toLowerCase())) fail("guide text is readable by search engines", `missing "${t}" in the page HTML`);
}
const robots = await call("GET", "/robots.txt");
robots.status === 200 && robots.text.includes("Sitemap:") ? pass("robots.txt") : fail("robots.txt", `status ${robots.status}`);
const sitemap = await call("GET", "/sitemap.xml");
{
  const urls = [...sitemap.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).sort();
  JSON.stringify(urls) === JSON.stringify(["https://www.balatagolfapp.com/", "https://www.balatagolfapp.com/about", "https://www.balatagolfapp.com/balata-press"])
    ? pass("sitemap lists only the approved public pages, at their permanent addresses") : fail("sitemap", `lists ${JSON.stringify(urls)}`);
}

// 2. the wall: every one of these must send a stranger back to the home page
for (const p of ["/website", "/website/features", "/website/games", "/website/games/best-ball", "/website/help", "/website/open", "/admin", "/admin/launch-interest",
  "/dashboard", "/dev", "/golf-trips", "/profile", "/play/x/2026", "/settings", "/signup", "/start/email", "/balata-live", "/t/maroon/2027",
  "/templates/past-trip-team.xlsx", "/icons/maroon-m.prompt.txt", "/fonts/barlow/OFL.txt", "/players/not-a-real-photo.png", "/videos/not-a-real-video.mp4"]) await expectWalled(p);

// 3. the file-type trick must not open anything
for (const p of ["/golf-trips/invite/abc.png", "/golf-trips/join/ABC123.json", "/dashboard/trips/00000000-0000-0000-0000-000000000000.txt", "/profile/someone.svg", "/admin.png", "/website/features.webp"]) await expectWalled(p);

// 4. private API calls get a plain refusal, never a web page
for (const p of ["/api/app/play", "/api/app/profile", "/api/golf-trips/00000000-0000-0000-0000-000000000000/scoring", "/api/account/search", "/api/live", "/api/players/names", "/api/season-catalog", "/api/wagers/team-winner", "/api/broadcast", "/api/app/live"]) await expectJson("GET", p, 401, "sign_in_required");
await expectJson("POST", "/api/golf-trips/00000000-0000-0000-0000-000000000000/scoring", 401, "sign_in_required");
await expectJson("POST", "/api/auth/signup", 403, "signups_closed");
await expectJson("POST", "/api/auth/age-check", 403, "signups_closed");
await expectJson("POST", "/api/launch-interest", 400); // open, but an empty email is refused before anything is saved
await expectJson("POST", "/api/account/delete", 401, "sign_in_required");

// 5. what must stay reachable (the wall must not break these)
await expectNotWalled("/login", "typing /login is how you and Cam get in (it forwards to the sign-in screen)");
await expectOpen("/start/log-in");
await expectNotWalled("/login/email", "you and Cam sign in here");
await expectNotWalled("/forgot-password", "password reset");
await expectNotWalled("/.well-known/apple-app-site-association", "iPhone app links");
await expectNotWalled("/api/app/version", "the app's start-up check");
await expectWalled("/balata-live/WC4ZGX");
await expectWalled("/balata-live/WC4ZGX/tv");
{
  // Old /tap-in links are first renamed to /balata-live (next.config.ts); that address must then be walled.
  const r = await call("GET", "/tap-in/WC4ZGX");
  if (r.status === 307 && path_(r.location) === "/balata-live/WC4ZGX") await expectWalled("/balata-live/WC4ZGX");
  else await expectWalled("/tap-in/WC4ZGX");
}
await expectWalled("/watch/WC4ZGX");
await expectJson("GET", "/api/watch/WC4ZGX", 401, "sign_in_required");
await expectNotWalled("/api/internal/account-deletions", "scheduled jobs check their own secret");
await expectNotWalled("/api/internal/csuite/writeup", "Claude's morning write-up checks its own token", "POST");
await expectNotWalled("/marketing/course-hero.jpg", "the home page picture");
await expectNotWalled("/brand/balata.png", "the logo");
await expectNotWalled("/og-balata.png", "link preview picture");

// 6. spectators still cannot reach anything beyond their one code
for (const p of ["/api/watch/WC4ZGX/extra", "/balata-live/WC4ZGX/admin", "/api/live/standings"]) {
  const r = await call("GET", p);
  r.status === 307 || r.status === 401 || r.status === 404 ? pass(`spectator cannot use ${p} -> ${r.status}`) : fail(`spectator ${p}`, `got ${r.status}`);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
