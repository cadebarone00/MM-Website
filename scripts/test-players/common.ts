/**
 * Test players (project_specs.md "Test players for trips", owner 2026-12-15): shared pieces for setup.ts and server.ts.
 * Test players act through the real Balata routes, signed in as themselves (like the app does), so the trip treats them
 * exactly like real people. Their logins live only in accounts.local.json on this Mac (never in GitHub).
 */
import { loadEnvConfig } from "@next/env";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

loadEnvConfig(process.cwd());

export const SUPABASE_URL = (process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "");
export const ANON_KEY = process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
/** The live site by default; TEST_PLAYERS_SITE=http://localhost:3000 to use a local website. */
export const SITE = (process.env.TEST_PLAYERS_SITE ?? "https://www.balatagolfapp.com").replace(/\/$/, "");

export const ACCOUNTS_FILE = join(process.cwd(), "scripts/test-players/accounts.local.json");
export type TestAccount = { number: number; email: string; password: string; username: string; name: string; handicap: number; userId: string };

export function readAccounts(): TestAccount[] {
  if (!existsSync(ACCOUNTS_FILE)) return [];
  return JSON.parse(readFileSync(ACCOUNTS_FILE, "utf8")) as TestAccount[];
}
export function writeAccounts(accounts: TestAccount[]) {
  writeFileSync(ACCOUNTS_FILE, `${JSON.stringify(accounts, null, 2)}\n`, { mode: 0o600 });
}

export function needEnv() {
  const missing = [!SUPABASE_URL && "SUPABASE_URL", !ANON_KEY && "SUPABASE_ANON_KEY", !SERVICE_KEY && "SUPABASE_SERVICE_ROLE_KEY"].filter(Boolean);
  if (missing.length) { console.error(`Missing in .env: ${missing.join(", ")}`); process.exit(1); }
}

// Sign-ins are kept for 50 minutes (Supabase logins last an hour).
const sessions = new Map<string, { token: string; until: number }>();
export async function signIn(account: TestAccount, fresh = false): Promise<string> {
  const kept = sessions.get(account.email);
  if (!fresh && kept && kept.until > Date.now()) return kept.token;
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST", headers: { apikey: ANON_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email: account.email, password: account.password }),
  });
  const body = await res.json().catch(() => null) as { access_token?: string; error_description?: string; msg?: string } | null;
  if (!res.ok || !body?.access_token) throw new Error(`${account.name} couldn't sign in: ${body?.error_description ?? body?.msg ?? res.status}`);
  sessions.set(account.email, { token: body.access_token, until: Date.now() + 50 * 60_000 });
  return body.access_token;
}

/** Calls a Balata route as a test player. Never throws: { status, body } (status 0 = no answer). */
export async function asPlayer<T = unknown>(account: TestAccount, path: string, init: { method?: string; body?: unknown } = {}): Promise<{ status: number; body: T | null }> {
  const call = async (token: string) => {
    const res = await fetch(`${SITE}${path}`, {
      method: init.method ?? "GET",
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json", ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
    return { status: res.status, body: await res.json().catch(() => null) as T | null };
  };
  try {
    const first = await call(await signIn(account));
    return first.status === 401 ? await call(await signIn(account, true)) : first;
  } catch (error) {
    return { status: 0, body: { error: error instanceof Error ? error.message : String(error) } as T };
  }
}

/** Supabase as the database owner (this Mac only): makes / deletes the test accounts and runs cleanup functions. */
export async function admin<T = unknown>(path: string, init: { method?: string; body?: unknown } = {}): Promise<{ status: number; body: T | null }> {
  const res = await fetch(`${SUPABASE_URL}${path}`, {
    method: init.method ?? "GET",
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, "Content-Type": "application/json" },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return { status: res.status, body: await res.json().catch(() => null) as T | null };
}

/** The test players' handicaps, low to high (Test 1 = 2 … Test 10 = 28), then Test 11 = 14. */
export const HANDICAPS = [2, 5, 8, 10, 12, 15, 18, 21, 24, 28, 14];
