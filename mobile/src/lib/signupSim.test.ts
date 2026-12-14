/// <reference types="node" />
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ACCOUNT_EXISTS } from "@/lib/auth/signup";
import { NETWORK_ERROR } from "./apiReply.ts";
import { passwordCheck } from "./onboardingFlow.ts";
import { SIM_BAD_LOGIN, SIM_CODE, SIM_PASSWORD, SIM_SCREENS, SIM_WRONG_CODE, SIM_WRONG_PASSWORD, simBack, simPassword, simBirthday, simCode, simLogIn, simSave, simSignUp, simStartBirthday } from "./signupSim.ts";

test("the wrong-code words are the server's own (lib/auth/verifyCode.ts WRONG_CODE)", () => {
  const server = readFileSync(join(import.meta.dirname, "..", "..", "..", "lib", "auth", "verifyCode.ts"), "utf8");
  assert.ok(server.includes(`export const WRONG_CODE = ${JSON.stringify(SIM_WRONG_CODE)};`));
});

test("Sign up: new person gets a code, existing email gets the real message, no internet the usual one", () => {
  assert.deepEqual(simSignUp("new", "none"), { ok: true });
  assert.deepEqual(simSignUp("exists", "none"), { ok: false, code: "account_exists", error: ACCOUNT_EXISTS });
  assert.deepEqual(simSignUp("new", "offline"), { ok: false, error: NETWORK_ERROR });
});

test("Code: only 123456 works, Wrong code makes every code wrong, short codes ask for 6 digits", () => {
  assert.deepEqual(simCode(SIM_CODE, "none"), { ok: true });
  assert.deepEqual(simCode("654321", "none"), { ok: false, error: SIM_WRONG_CODE });
  assert.deepEqual(simCode(SIM_CODE, "wrong-code"), { ok: false, error: SIM_WRONG_CODE });
  assert.equal(simCode("12", "none").ok, false);
  assert.deepEqual(simCode(SIM_CODE, "offline"), { ok: false, error: NETWORK_ERROR });
});

test("the pretend password 1234567890! meets the real password rules", () => {
  assert.equal(passwordCheck(SIM_PASSWORD, SIM_PASSWORD).ready, true);
});

test("Password: only 1234567890! creates a password or logs in; not verified → new code", () => {
  assert.deepEqual(simPassword(SIM_PASSWORD, "none"), { ok: true });
  assert.deepEqual(simPassword("SomethingElse99!", "none"), { ok: false, error: SIM_WRONG_PASSWORD });
  assert.deepEqual(simPassword(SIM_PASSWORD, "offline"), { ok: false, error: NETWORK_ERROR });
  for (const person of ["new", "exists", "under13"] as const) assert.deepEqual(simLogIn(person, "none", SIM_PASSWORD), { ok: true });
  assert.deepEqual(simLogIn("exists", "none", "wrong"), { ok: false, error: SIM_BAD_LOGIN });
  assert.equal((simLogIn("unverified", "none", SIM_PASSWORD) as { code?: string }).code, "unverified");
  assert.deepEqual(simLogIn("exists", "offline", SIM_PASSWORD), { ok: false, error: NETWORK_ERROR });
  assert.deepEqual(simSave("none"), { ok: true });
  assert.deepEqual(simSave("offline"), { ok: false, error: NETWORK_ERROR });
});

test("Birthday: the real 13+ rule; Under 13 starts the wheel 10 years back", () => {
  const today = new Date(2026, 11, 13);
  assert.deepEqual(simBirthday(new Date(2000, 0, 1), "none", today), { ok: true, eligible: true });
  assert.deepEqual(simBirthday(new Date(2013, 11, 13), "none", today), { ok: true, eligible: true }); // 13 today
  assert.deepEqual(simBirthday(new Date(2013, 11, 14), "none", today), { ok: true, eligible: false }); // 13 tomorrow
  assert.deepEqual(simBirthday(simStartBirthday("under13", today), "none", today), { ok: true, eligible: false });
  assert.deepEqual(simBirthday(simStartBirthday("new", today), "none", today), { ok: true, eligible: true });
});

test("every screen is listed once and back arrows only lead to real screens", () => {
  const ids = SIM_SCREENS.map(([id]) => id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) { const back = simBack(id); if (back) assert.ok(ids.includes(back)); }
  assert.equal(simBack("welcome"), null);
  assert.equal(simBack("password"), null); // after the code there's no going back, like the real app
});
