import { test } from "node:test";
import assert from "node:assert/strict";
import { appPathFromQrUrl, qrWebUrl } from "./qrLinks.ts";

const BASE = "https://www.balatagolfapp.com";

test("builds the website link that goes in each QR code", () => {
  assert.equal(qrWebUrl("trip", "AB12CD-k9x"), `${BASE}/golf-trips/join/AB12CD-k9x`);
  assert.equal(qrWebUrl("league", "ABCDEF"), `${BASE}/leagues/join?code=ABCDEF`);
  assert.equal(qrWebUrl("tourney", "ABCDEF"), `${BASE}/tourneys/join?code=ABCDEF`);
  assert.equal(qrWebUrl("round", "ABCDEF"), `${BASE}/rounds/join?code=ABCDEF`);
  assert.equal(qrWebUrl("friend", "t.1.s"), `${BASE}/f/t.1.s`);
  assert.equal(qrWebUrl("round", "A B<"), `${BASE}/rounds/join?code=A%20B%3C`);
});

test("turns a scanned link into the app screen", () => {
  assert.equal(appPathFromQrUrl(qrWebUrl("trip", "AB12CD-k9x")), "/trips/join?code=AB12CD-k9x");
  assert.equal(appPathFromQrUrl(qrWebUrl("league", "ABCDEF")), "/leagues/join?code=ABCDEF");
  assert.equal(appPathFromQrUrl(qrWebUrl("tourney", "ABCDEF")), "/tourneys?code=ABCDEF");
  assert.equal(appPathFromQrUrl(qrWebUrl("round", "ABCDEF")), "/rounds/join?code=ABCDEF");
  assert.equal(appPathFromQrUrl(qrWebUrl("friend", "t.1.s")), "/friend-qr/t.1.s");
  assert.equal(appPathFromQrUrl(qrWebUrl("round", "A B<")), "/rounds/join?code=A%20B%3C");
});

test("accepts the bare domain and the app's own scheme; refuses anything else", () => {
  assert.equal(appPathFromQrUrl("https://themaroon.site/rounds/join?code=X"), "/rounds/join?code=X");
  assert.equal(appPathFromQrUrl("themaroon://rounds/join?code=X"), "/rounds/join?code=X");
  assert.equal(appPathFromQrUrl("https://balatagolfapp.com/rounds/join?code=X"), "/rounds/join?code=X");
  assert.equal(appPathFromQrUrl("https://www.themaroon.site/f/abc"), "/friend-qr/abc");
  assert.equal(appPathFromQrUrl("https://balatagolfapp.com.evil.com/f/x"), null);
  assert.equal(appPathFromQrUrl("/f/abc"), "/friend-qr/abc");
  assert.equal(appPathFromQrUrl("https://evil.com/f/x"), null);
  assert.equal(appPathFromQrUrl("hello"), null);
  assert.equal(appPathFromQrUrl("https://www.themaroon.site/rounds/join"), null);
  assert.equal(appPathFromQrUrl("https://www.themaroon.site/profile"), null);
});
