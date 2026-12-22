import { test } from "node:test";
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";

// supabase/signup_gate_apple_google.sql (owner 2026-12-21): the Before User Created hook lets Apple + Google sign-ups
// through, keeping every other rule, and never changes the registration mode.
test("signup gate SQL allows email, apple and google only, keeping the other rules", () => {
  const sql = readFileSync("supabase/signup_gate_apple_google.sql", "utf8");
  assert.ok(sql.includes("v_provider not in ('email', 'apple', 'google')"));
  assert.ok(!sql.includes("v_provider <> 'email'"));
  assert.ok(sql.includes("coalesce(v_mode, 'closed') = 'closed'"));
  assert.ok(sql.includes("testers_any_email"));
  assert.ok(sql.includes("signup_allowlist"));
  assert.ok(sql.includes("v_email = ''"));
  assert.ok(!/update\s+public\.registration_settings/i.test(sql), "must not change the registration mode");
});
