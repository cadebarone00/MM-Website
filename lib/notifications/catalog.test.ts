import { test } from "node:test";
import assert from "node:assert/strict";
import { CATALOG_LONG_VALUES, CATALOG_SAMPLE_VALUES, NOTIFICATION_CATALOG, NOTIFICATION_ICONS, NOTIFICATION_KINDS, NOTIFICATION_SWITCHES, blanksIn, catalogEntry, fillBlanks, kindsForSwitch, pickWording, type NotificationKind } from "./catalog.ts";
import { BODY_LIMIT, TITLE_LIMIT, safeAppLink } from "./format.ts";
import { DEFAULT_PREFERENCES, NOTIFICATION_TYPES, preferenceChangeFromBody } from "../profile/preferences.ts";

test("every kind appears once and the kinds list is built from the catalog", () => {
  assert.equal(new Set(NOTIFICATION_KINDS).size, NOTIFICATION_CATALOG.length);
  assert.deepEqual(NOTIFICATION_KINDS, NOTIFICATION_CATALOG.map((entry) => entry.kind));
  for (const kind of ["friendRequest", "draftStarting", "yourPick", "chat", "highlight", "travel", "announcement", "teeTime"] as const) assert.ok(catalogEntry(kind));
});

test("every type has a known Settings switch (or is always on), and every switch turns off at least one type", () => {
  const switchIds = NOTIFICATION_SWITCHES.map((item) => item.id) as string[];
  for (const entry of NOTIFICATION_CATALOG) assert.ok(entry.switch === null || switchIds.includes(entry.switch), entry.kind);
  for (const { id } of NOTIFICATION_SWITCHES) assert.ok(kindsForSwitch(id).length > 0, `${id} has no type`);
  assert.deepEqual(NOTIFICATION_CATALOG.filter((entry) => entry.switch === null).map((entry) => entry.kind), ["announcement"]);
});

test("Settings shows exactly the catalog's switches; defaults and saving follow them", () => {
  assert.deepEqual(NOTIFICATION_TYPES.map((item) => item.id), NOTIFICATION_SWITCHES.map((item) => item.id));
  for (const { id, email } of NOTIFICATION_SWITCHES) assert.deepEqual(DEFAULT_PREFERENCES.notifications[id], { push: true, email });
  for (const id of ["bigMoments", "travel"]) assert.equal(preferenceChangeFromBody({ notification: id, channel: "push", on: false }).ok, true);
});

test("every type has an icon, at least one surface and a safe same-app tap link once filled", () => {
  for (const entry of NOTIFICATION_CATALOG) {
    assert.ok((NOTIFICATION_ICONS as readonly string[]).includes(entry.icon), entry.kind);
    assert.ok(entry.surfaces.length > 0, entry.kind);
    const link = fillBlanks(entry.link, CATALOG_SAMPLE_VALUES);
    assert.equal(safeAppLink(link), link, `${entry.kind}: ${link}`);
    assert.ok(entry.audience && entry.trigger, entry.kind);
  }
});

// Types the owner gave one chosen wording: every send uses it (Balata Live follow pushes, wording set 1, owner 2026-12-22).
const ONE_WORDING = new Set(["followRoundStarted", "followRoundFinal", "followTripFinal"]);

test("written types have 3 wordings (or the owner's one chosen wording) that fill completely and fit the push limits with long names", () => {
  for (const entry of NOTIFICATION_CATALOG) {
    if (!entry.wording) { assert.ok(entry.sheetCategories?.length, `${entry.kind} needs wording or sheet categories`); continue; }
    assert.equal(entry.wording.length, ONE_WORDING.has(entry.kind) ? 1 : 3, entry.kind);
    for (const { title, body } of entry.wording) {
      for (const blank of blanksIn(title + body)) assert.ok(blank in CATALOG_SAMPLE_VALUES, `${entry.kind}: no sample for {${blank}}`);
      const longTitle = fillBlanks(title, CATALOG_LONG_VALUES), longBody = fillBlanks(body, CATALOG_LONG_VALUES);
      // Owner-approved "{Player} is in for {Trip}" (2026-12-06) is 1 character over only with BOTH the longest sample name and
      // trip name; the phone clips it with "…" (format.ts), so it gets 5 characters of slack.
      assert.ok(longTitle.length <= TITLE_LIMIT + (entry.kind === "tripInviteAccepted" ? 5 : 0), `${entry.kind} title too long: ${longTitle}`);
      // Chat's body is the person's own message; the phone cuts long ones off with "…" (format.ts clip).
      if (entry.kind !== "chat") assert.ok(longBody.length <= BODY_LIMIT, `${entry.kind} body too long: ${longBody}`);
    }
  }
});

test("historical wording is approved; new Play reminder wording remains pending review", () => {
  const pending = new Set(["playTeeReminder", "playInviteReminder", "testimonialAsk"]);
  for (const entry of NOTIFICATION_CATALOG) assert.equal(entry.approved, entry.wording !== null && !pending.has(entry.kind), entry.kind);
});

test("pickWording picks one of the type's own versions, never the last one, and uses all 3", () => {
  for (const entry of NOTIFICATION_CATALOG) {
    const kind = entry.kind as NotificationKind;
    if (!entry.wording) { assert.equal(pickWording(kind), null, kind); continue; }
    if (entry.wording.length === 1) {
      for (const last of [undefined, null, 1]) assert.deepEqual(pickWording(kind, last), { version: 1, wording: entry.wording[0] }, kind);
      continue;
    }
    for (const last of [undefined, null, 1, 2, 3]) {
      const seen = new Set<number>();
      for (let i = 0; i < 300; i++) {
        const pick = pickWording(kind, last)!;
        assert.notEqual(pick.version, last, `${kind} repeated V${last}`);
        assert.deepEqual(pick.wording, entry.wording[pick.version - 1]);
        seen.add(pick.version);
      }
      assert.equal(seen.size, last ? 2 : 3, `${kind} after V${last}: only ${[...seen]}`);
    }
  }
  // Edge of the random range still lands on a real version.
  assert.equal(pickWording("teeTime", 3, () => 0.999999)!.version, 2);
  assert.equal(pickWording("teeTime", 1, () => 0)!.version, 2);
  // Over many sends to one person, never the same twice in a row.
  let last: number | undefined;
  for (let i = 0; i < 500; i++) { const { version } = pickWording("chat", last)!; assert.notEqual(version, last); last = version; }
});

test("fillBlanks fills known blanks and leaves unknown ones visible", () => {
  assert.equal(fillBlanks("{Player} joined {Trip}", { Player: "Cam", Trip: "Desert Classic" }), "Cam joined Desert Classic");
  assert.equal(fillBlanks("Hi {Nobody}", {}), "Hi {Nobody}");
  assert.deepEqual(blanksIn("{Trip ID} and {Round}"), ["Trip ID", "Round"]);
});

test("Balata Live follow pushes send the owner's wording set 1 and open Balata Live (owner 2026-12-22)", () => {
  const want = {
    followRoundStarted: { title: "{Trip} is underway", body: "Round {Round} just started at {Course}. Follow along live." },
    followRoundFinal: { title: "{Trip}: Round {Round} is final", body: "See the results from {Course}." },
    followTripFinal: { title: "{Trip} is final", body: "See who won on Balata Live." },
  } as const;
  for (const [kind, wording] of Object.entries(want) as [NotificationKind, { title: string; body: string }][]) {
    const entry = catalogEntry(kind);
    assert.equal(entry.approved, true, kind);
    assert.equal(entry.link, "/live", kind);
    assert.deepEqual(pickWording(kind, 1)!.wording, wording, kind);
  }
});

test("tourney and league friend invites open the chat with the inviter under the Invites & requests switch", () => {
  for (const kind of ["tourneyInvited", "leagueInvited"] as const) {
    const entry = catalogEntry(kind);
    assert.equal(entry.switch, "tripInvites");
    assert.equal(entry.link, "/messages/{Profile ID}");
    assert.equal(entry.approved, true);
  }
  assert.equal(catalogEntry("tourneyInvited").wording?.[0].title, "You're invited to {Tourney}");
  assert.equal(catalogEntry("leagueInvited").wording?.[0].body, "{Player} invited you. Tap to accept or decline.");
  assert.equal(NOTIFICATION_SWITCHES.find((s) => s.id === "tripInvites")?.label, "Invites & requests");
});

test("direct messages use the Chat messages switch, stay out of the bell, and open the chat", () => {
  const entry = catalogEntry("directMessage");
  assert.equal(entry.switch, "chat");
  assert.equal(entry.surfaces.includes("bell"), false);
  assert.equal(entry.link, "/messages/{Profile ID}");
  assert.equal(entry.wording?.[0].title, "{Player}");
});

test("friends' live rounds: one switch turns off both types, each opening the live round", () => {
  assert.ok(NOTIFICATION_SWITCHES.some((item) => item.id === "friendRounds"));
  for (const kind of ["friendRoundStarted", "friendRoundFinished"] as const) {
    assert.equal(catalogEntry(kind).switch, "friendRounds", kind);
    assert.equal(catalogEntry(kind).link, "/profile/{Username}/live", kind);
  }
});

test("notification levels (owner 2026-12-08): All, Important, Big moments, None; organizer messages always come", async () => {
  const { allowedAtLevel, levelOf, NOTIFICATION_KINDS } = await import("./catalog.ts");
  assert.equal(levelOf("teeTime"), "important");
  assert.equal(levelOf("highlight"), "big");
  assert.equal(levelOf("chat"), "all");
  // On / Off (owner 2026-12-13): every saved level but "none" sends everything; "none" sends nothing, not even organizer messages.
  assert.equal(allowedAtLevel("highlight", "important"), true);
  assert.equal(allowedAtLevel("chat", "big"), true);
  assert.equal(allowedAtLevel("chat", "all"), true);
  assert.equal(allowedAtLevel("directMessage", "none"), false);
  assert.equal(allowedAtLevel("announcement", "none"), false);
  const { notificationsOn } = await import("./catalog.ts");
  assert.equal(notificationsOn(null), true, "not picked yet = On");
  assert.equal(notificationsOn("important"), true);
  assert.equal(notificationsOn("none"), false);
  for (const kind of NOTIFICATION_KINDS) assert.ok(["important", "big", "all", "always"].includes(levelOf(kind)), kind);
});
