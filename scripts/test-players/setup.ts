/**
 * Test players setup (project_specs.md "Test players for trips", owner 2026-12-15):
 *   npx tsx scripts/test-players/setup.ts            make Test 1 … Test 10 (skips ones already made) and finish their sign-up
 *   npx tsx scripts/test-players/setup.ts --delete   delete every test account (and forget their logins)
 * Each account is made confirmed (no email is sent), then walks the app's own sign-up steps signed in as itself.
 */
import { randomBytes } from "node:crypto";
import { admin, asPlayer, HANDICAPS, needEnv, readAccounts, writeAccounts, type TestAccount } from "./common";

const COUNT = 10;
const pad = (n: number) => String(n).padStart(2, "0");

async function makeAccount(n: number): Promise<TestAccount> {
  const email = `test${pad(n)}@test-players.balatagolfapp.com`, password = randomBytes(18).toString("base64url");
  const made = await admin<{ id?: string; msg?: string; message?: string }>("/auth/v1/admin/users", {
    method: "POST", body: { email, password, email_confirm: true, user_metadata: { balata_test_player: true } },
  });
  if (made.status >= 300 || !made.body?.id) throw new Error(`Couldn't make ${email}: ${made.body?.msg ?? made.body?.message ?? made.status}`);
  return { number: n, email, password, username: `test${pad(n)}`, name: `Test ${n}`, handicap: HANDICAPS[n - 1] ?? 18, userId: made.body.id };
}

/** The app's sign-up steps, in order; each step that's already done just answers again. */
async function finishSignUp(account: TestAccount) {
  const step = async (label: string, path: string, body?: unknown) => {
    const r = await asPlayer<{ ok?: boolean; error?: string; missing?: string[] }>(account, path, { method: "POST", body });
    if (r.status >= 400 || r.status === 0) console.log(`   ${label}: ${r.status} ${r.body?.error ?? ""} ${r.body?.missing ? `(missing: ${r.body.missing.join(", ")})` : ""}`);
    return r;
  };
  await step("start", "/api/account/initialize");
  await step("birthday", "/api/account/birthday", { birthdate: "1990-06-15" });
  await step("name", "/api/account/profile", { displayName: account.name, username: account.username });
  const versions = await asPlayer<{ terms?: unknown; privacy?: unknown }>(account, "/api/account/terms");
  await step("terms", "/api/account/terms", { termsVersion: versions.body?.terms, privacyVersion: versions.body?.privacy });
  await step("finish", "/api/account/finish");
  const next = await asPlayer<{ next?: unknown }>(account, "/api/account/onboarding");
  return next.body?.next;
}

async function main() {
  needEnv();
  const accounts = readAccounts();
  if (process.argv.includes("--delete")) {
    const kept: TestAccount[] = [];
    for (const a of accounts) {
      const r = await admin(`/auth/v1/admin/users/${a.userId}`, { method: "DELETE" });
      console.log(`${a.name}: ${r.status < 300 ? "deleted" : `couldn't delete (${r.status} ${JSON.stringify(r.body)})`}`);
      if (r.status >= 300) kept.push(a); // keep the login of one that's still there
    }
    writeAccounts(kept);
    return;
  }
  for (let n = 1; n <= COUNT; n++) {
    let account = accounts.find((a) => a.number === n);
    if (!account) {
      account = await makeAccount(n);
      accounts.push(account);
      writeAccounts(accounts); // saved straight away, so a later failure never loses a login
      console.log(`${account.name} (@${account.username}, handicap ${account.handicap}): made`);
    }
    const next = await finishSignUp(account);
    console.log(`${account.name}: sign-up ${next === "play" ? "done" : `stopped at "${String(next)}"`}`);
  }
  console.log(`\nLogins saved in scripts/test-players/accounts.local.json (this Mac only).`);
}

main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exit(1); });
