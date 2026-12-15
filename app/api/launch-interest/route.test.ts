import { test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { POST } from "./route";

// Owner E3 (2026-12-15): the waiting list is closed until the privacy text, consent and unsubscribe are approved.
// While closed the route must answer before it reads the body or touches the database (no Supabase settings are set here).
test("while the waitlist is closed the route refuses with 503 and saves nothing", async () => {
  const before = process.env.WAITLIST_OPEN;
  delete process.env.WAITLIST_OPEN;
  try {
    const res = await POST(new NextRequest("https://www.balatagolfapp.com/api/launch-interest", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "someone@example.com" }) }));
    assert.equal(res.status, 503);
    const body = await res.json();
    assert.equal(body.ok, false);
    assert.equal(body.code, "waitlist_closed");
    assert.equal(res.headers.get("cache-control"), "no-store");
  } finally {
    if (before !== undefined) process.env.WAITLIST_OPEN = before;
  }
});
