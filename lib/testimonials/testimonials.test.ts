import { test } from "node:test";
import { strict as assert } from "node:assert";
import { changeFromBody, enoughToShow, manualFromBody, publicTestimonials, shownQuote, testimonialFromRow, type Testimonial } from "./testimonials.ts";

const base: Testimonial = { id: "1", displayName: "Cade Barone", role: "Trip organizer", quote: "Balata made our trip so easy.", editedQuote: null, rating: 5, anonymous: false, permission: true, status: "approved", source: "app", milestone: "firstTrip", createdAt: "2026-12-01T00:00:00Z", approvedAt: "2026-12-02T00:00:00Z" };

test("only approved + permission testimonials reach the public, newest first, with no account details", () => {
  const rows: Testimonial[] = [
    base,
    { ...base, id: "2", status: "pending" },
    { ...base, id: "3", status: "hidden" },
    { ...base, id: "4", permission: false },
    { ...base, id: "5", approvedAt: "2026-12-10T00:00:00Z", displayName: "Marcus Lee" },
  ];
  const list = publicTestimonials(rows);
  assert.deepEqual(list.map((t) => t.id), ["5", "1"]);
  assert.deepEqual(Object.keys(list[0]!).sort(), ["id", "name", "quote", "rating", "role"]);
});

test("anonymous ones show as Anonymous with no role, and typo fixes replace the original words", () => {
  const [one] = publicTestimonials([{ ...base, anonymous: true, editedQuote: "Balata made our trip really easy." }]);
  assert.equal(one!.name, "Anonymous");
  assert.equal(one!.role, null);
  assert.equal(one!.quote, "Balata made our trip really easy.");
  assert.equal(shownQuote({ quote: "original words here", editedQuote: "  " }), "original words here");
});

test("the website section waits for 3 approved", () => {
  assert.equal(enoughToShow([1, 2]), false);
  assert.equal(enoughToShow([1, 2, 3]), true);
});

test("a hand-added testimonial needs a name, a real quote and the 'they said OK' tick", () => {
  const ok = { name: "Ryan T.", role: "Trip organizer", quote: "Planning the trip was finally easy.", rating: 5, permission: true };
  const parsed = manualFromBody(ok);
  assert.ok(parsed.ok && parsed.value.role === "Trip organizer" && parsed.value.rating === 5);
  assert.equal(manualFromBody({ ...ok, permission: false }).ok, false);
  assert.equal(manualFromBody({ ...ok, name: " " }).ok, false);
  assert.equal(manualFromBody({ ...ok, quote: "short" }).ok, false);
  assert.equal(manualFromBody({ ...ok, quote: "x".repeat(601) }).ok, false);
  assert.equal(manualFromBody({ ...ok, rating: 7 }).ok, false);
  const bare = manualFromBody({ ...ok, role: "", rating: "" });
  assert.ok(bare.ok && bare.value.role === null && bare.value.rating === null);
  assert.equal(manualFromBody(null).ok, false);
});

test("admin changes: status, typo fix, name, role; nothing else", () => {
  assert.deepEqual(changeFromBody({ status: "approved" }), { ok: true, value: { status: "approved" } });
  assert.equal(changeFromBody({ status: "deleted" }).ok, false);
  assert.deepEqual(changeFromBody({ editedQuote: "" }), { ok: true, value: { editedQuote: null } });
  assert.equal(changeFromBody({ editedQuote: "tiny" }).ok, false);
  assert.equal(changeFromBody({ displayName: " " }).ok, false);
  assert.equal(changeFromBody({}).ok, false);
});

test("a database row becomes a testimonial", () => {
  const t = testimonialFromRow({ id: "x", display_name: "A B", role: null, quote: "q".repeat(12), edited_quote: null, rating: null, anonymous: false, permission: true, status: "pending", source: "manual", milestone: null, created_at: "2026-12-14T00:00:00Z", approved_at: null });
  assert.equal(t.displayName, "A B");
  assert.equal(t.status, "pending");
});
