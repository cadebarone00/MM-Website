import { test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { POST } from "./route";

// The waitlist is open by default (owner 2026-12-16); WAITLIST_OPEN=off is the emergency switch.
// While switched off the route must answer before it reads the body or touches the database (no Supabase settings are set here).
test("when the waitlist is switched off the route refuses with 503 and saves nothing", async () => {
  const before = process.env.WAITLIST_OPEN;
  process.env.WAITLIST_OPEN = "off";
  try {
    const res = await POST(new NextRequest("https://www.balatagolfapp.com/api/launch-interest", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "someone@example.com" }) }));
    assert.equal(res.status, 503);
    const body = await res.json();
    assert.equal(body.ok, false);
    assert.equal(body.code, "waitlist_closed");
    assert.equal(res.headers.get("cache-control"), "no-store");
  } finally {
    if (before !== undefined) process.env.WAITLIST_OPEN = before; else delete process.env.WAITLIST_OPEN;
  }
});

test("while open, a bad email is refused before anything is saved or emailed", async () => {
  delete process.env.WAITLIST_OPEN;
  const res = await POST(new NextRequest("https://www.balatagolfapp.com/api/launch-interest", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "10.0.0.9" }, body: JSON.stringify({ email: "not-an-email" }) }));
  assert.equal(res.status, 400);
});
