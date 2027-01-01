/**
 * Full-trip rehearsal, Place 1 (project_specs.md "Full-trip rehearsal", owner 2026-12-31): the practice copy.
 * Starts a practice database holding EVERY supabase/*.sql file, and the website on this computer talking only to it.
 * Nothing here can reach the live site: the website is given the practice database's address and blank keys for every
 * outside service, and it refuses to start if that address is not this computer.
 */
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { startFakeSupabase } from "../fake-supabase.mjs";
import { checkPortsFree } from "../../lib/dev/sim/ports";
import { PRACTICE_CHAIN, PRACTICE_SKIP } from "./practiceChain";

const APP_PORT = Number(process.env.REHEARSAL_APP_PORT ?? 3026);
const DB_PORT = Number(process.env.REHEARSAL_DB_PORT ?? 3027);
const BUILD_DIR = ".next-sim-rehearsal";

// What a real Supabase has that the files expect: the sign-in service's role and columns, and "who is calling?".
const SETUP_SQL = `
  create role supabase_auth_admin;
  alter table auth.users add column email_confirmed_at timestamptz, add column confirmed_at timestamptz,
    add column created_at timestamptz default now(), add column raw_user_meta_data jsonb, add column raw_app_meta_data jsonb,
    add column last_sign_in_at timestamptz;
  create or replace function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid$$;
`;

export type Practice = {
  site: string;
  /** Runs SQL on the practice database (as its owner). */
  sql<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
  /** A brand-new confirmed login with no profile yet (what Supabase holds right after the email is confirmed). */
  newLogin(email: string): Promise<{ userId: string; token: string }>;
  /** Calls the practice database made that it could not answer (a gap in the practice copy, not in Balata). */
  unsupported: string[];
  /** How busy the practice database has been (recycles so far; refusals and calls since the last one). */
  stats(): { recycles: number; refusals: number; served: number; inFlight: number };
  close(): Promise<void>;
};

export async function startPractice(log: (line: string) => void = console.log): Promise<Practice> {
  if (process.env.NODE_ENV === "production") throw new Error("The practice copy is dev only.");
  const busy = await checkPortsFree([APP_PORT, DB_PORT]);
  if (busy !== null) throw new Error(`Port ${busy} is in use. Stop what is using it, or set REHEARSAL_APP_PORT / REHEARSAL_DB_PORT.`);

  // Every file in supabase/, the listed ones in their order, then any new file the list does not know yet.
  const listed = new Set(PRACTICE_CHAIN);
  const extra = readdirSync("supabase").filter((f) => f.endsWith(".sql") && !listed.has(f) && !PRACTICE_SKIP.test(f)).sort();
  if (extra.length) log(`New database files not in practiceChain.ts yet (loaded last): ${extra.join(", ")}`);
  log(`Building the practice database from ${PRACTICE_CHAIN.length + extra.length} files (about a minute)…`);
  const fake = await startFakeSupabase({ port: DB_PORT, migrations: [...PRACTICE_CHAIN, ...extra], extensions: { pgcrypto }, setupSql: SETUP_SQL, userClaims: true, tableWrites: true, recycleAfterErrors: 800 });

  const env: NodeJS.ProcessEnv = { ...process.env, SUPABASE_URL: fake.url, SUPABASE_ANON_KEY: "test-anon", SUPABASE_SERVICE_ROLE_KEY: "test-service",
    NEXT_BUILD_OUTPUT: BUILD_DIR, NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_ANON_KEY: "" };
  delete env.MAROON_ACCOUNT_ENFORCEMENT;
  // Next fills any key that is undefined from .env, so every key that reaches a real outside service is set to "" here
  // (the same list the simulator uses, scripts/sim/start.ts).
  const BLANK_PREFIXES = ["R2_", "WEB_PUSH_", "NEXT_PUBLIC_WEB_PUSH_", "INSTAGRAM_", "PYTHON_API_", "OPENAI_", "GOOGLE_OAUTH_", "APNS_", "FCM_", "EXPO_"];
  const BLANK_NAMES = ["GOOGLE_PLACES_API_KEY", "NEXT_PUBLIC_GOOGLE_MAPS_API_KEY", "RESEND_API_KEY", "EMAIL_FROM", "LIVE_FEED_URL", "MAROON_V2_ONBOARDING",
    "SCOREKEEPER_SERVER_SECRET", "CRON_SECRET", "NEXT_PUBLIC_YOUTUBE_LIVE_VIDEO_ID", "GOLF_COURSE_API_KEY", "ANTHROPIC_API_KEY"];
  const envFileKeys: string[] = [];
  for (const file of [".env", ".env.local", ".env.development", ".env.example"]) {
    try { for (const line of readFileSync(file, "utf8").split(/\r?\n/)) { const m = /^\s*#?\s*([A-Z][A-Z0-9_]*)=/.exec(line); if (m) envFileKeys.push(m[1]); } } catch { /* file not there */ }
  }
  for (const key of new Set([...envFileKeys, ...Object.keys(process.env), ...BLANK_NAMES])) {
    if (BLANK_NAMES.includes(key) || BLANK_PREFIXES.some((p) => key.startsWith(p))) env[key] = "";
  }
  // Hard guard: the practice website may only ever be pointed at the practice database on this computer.
  if (!new RegExp(String.raw`^http://(127\.0\.0\.1|localhost):${DB_PORT}/?$`).test(String(env.SUPABASE_URL))) {
    await fake.close().catch(() => undefined);
    throw new Error(`Refusing to start: SUPABASE_URL (${env.SUPABASE_URL}) is not the practice database on port ${DB_PORT}.`);
  }
  (env as Record<string, string | undefined>).NODE_ENV = "development";

  const win = process.platform === "win32";
  log("Starting the practice website (the first start can take a minute)…");
  const child: ChildProcess = win
    ? spawn(`npx next dev -p ${APP_PORT}`, { env, stdio: ["ignore", "ignore", "inherit"], shell: true })
    : spawn("npx", ["next", "dev", "-p", String(APP_PORT)], { env, stdio: ["ignore", "ignore", "inherit"] });
  let closed = false;
  const close = async () => {
    if (closed) return;
    closed = true;
    if (child.pid && child.exitCode === null) {
      if (win) spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
      else child.kill("SIGTERM");
    }
    await fake.close().catch(() => undefined);
  };
  const site = `http://127.0.0.1:${APP_PORT}`;
  const deadline = Date.now() + 120_000;
  for (;;) {
    if (child.exitCode !== null) { await close(); throw new Error(`The practice website stopped on its own (exit ${child.exitCode}).`); }
    try { await fetch(`${site}/api/app/version`, { signal: AbortSignal.timeout(5000) }); break; }
    catch { if (Date.now() > deadline) { await close(); throw new Error("The practice website did not answer within two minutes."); } await new Promise((r) => setTimeout(r, 500)); }
  }

  return {
    site,
    unsupported: fake.unsupported,
    stats: () => fake.stats,
    close,
    async sql<T>(text: string, params: unknown[] = []) { return (await fake.run(text, params)) as T[]; },
    async newLogin(email: string) {
      const userId = randomUUID();
      await fake.run("insert into auth.users(id, email, email_confirmed_at, confirmed_at, raw_user_meta_data) values ($1, $2, now(), now(), $3)",
        [userId, email, JSON.stringify({ balata_test_player: true })]);
      // Shaped like the app's login token (the server checks its shape and who it says it is); the practice database
      // is what vouches for it, so it carries no real signature.
      const part = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
      const token = `${part({ alg: "none", typ: "JWT" })}.${part({ sub: userId, role: "authenticated", exp: Math.floor(Date.now() / 1000) + 86_400, session_id: randomUUID() })}.practice`;
      fake.addToken(token, { id: userId, email });
      return { userId, token };
    },
  };
}

// ---- The practice copy as something that stays running ------------------------------------------------------------
//   npx tsx scripts/test-players/practice.ts      start it and leave it up (Ctrl+C stops it)
// full-trip.ts uses one that is already up (so runs start in seconds), or starts its own.
const DOOR_PORT = Number(process.env.REHEARSAL_DOOR_PORT ?? 3028);
const DOOR = `http://127.0.0.1:${DOOR_PORT}`;

/** A small door on this computer only, so the rehearsal script can ask the practice copy for logins and run SQL. */
export async function servePracticeDoor(p: Practice): Promise<() => Promise<void>> {
  const { createServer } = await import("node:http");
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    const answer = (status: number, value: unknown) => { res.writeHead(status, { "Content-Type": "application/json" }); res.end(JSON.stringify(value)); };
    try {
      const input = body ? JSON.parse(body) as { email?: string; sql?: string; params?: unknown[] } : {};
      if (req.url === "/hello") return answer(200, { site: p.site });
      if (req.url === "/unsupported") return answer(200, p.unsupported);
      if (req.url === "/stats") return answer(200, p.stats());
      if (req.url === "/login" && input.email) return answer(200, await p.newLogin(input.email));
      if (req.url === "/sql" && input.sql) return answer(200, await p.sql(input.sql, input.params ?? []));
      answer(404, { error: "Not found." });
    } catch (error) { answer(400, { error: error instanceof Error ? error.message : String(error) }); }
  });
  await new Promise<void>((resolve) => server.listen(DOOR_PORT, "127.0.0.1", resolve));
  return () => new Promise((resolve) => server.close(() => resolve()));
}

/** The practice copy that is already running on this computer, or null. */
export async function connectPractice(): Promise<Practice | null> {
  const ask = async <T>(path: string, body?: unknown): Promise<T> => {
    const res = await fetch(`${DOOR}${path}`, { method: "POST", body: JSON.stringify(body ?? {}), signal: AbortSignal.timeout(60_000) });
    const value = await res.json() as T & { error?: string };
    if (!res.ok) throw new Error(value?.error ?? `practice door answered ${res.status}`);
    return value;
  };
  let site: string;
  try { site = (await ask<{ site: string }>("/hello")).site; } catch { return null; }
  const unsupported: string[] = [];
  return {
    site, unsupported,
    stats: () => ({ recycles: 0, refusals: 0, served: 0, inFlight: 0 }),
    sql: (text, params) => ask("/sql", { sql: text, params }),
    newLogin: (email) => ask("/login", { email }),
    // Refreshes the list of calls the practice database could not answer; the running copy is left up.
    async close() { unsupported.splice(0, unsupported.length, ...(await ask<string[]>("/unsupported"))); },
  };
}

if (process.argv[1] && /practice\.ts$/.test(process.argv[1])) {
  (async () => {
    const p = await startPractice();
    const closeDoor = await servePracticeDoor(p);
    console.log(`Practice copy ready: ${p.site} (Ctrl+C stops it).`);
    const stop = async () => { await closeDoor(); await p.close(); process.exit(0); };
    process.on("SIGINT", () => void stop());
    process.on("SIGTERM", () => void stop());
  })().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exit(1); });
}
