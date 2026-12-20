// Whole-page browser check for the website trip dashboard (/dashboard/trips/<id>), on the local sample trip.
// Run (dev server for this worktree on port 3002):  node components/website/trip/tripDashboard.browser.mjs
// It opens each tab, then adds, edits and removes a round, checks the leave question and the locked round, and fails
// (non-zero exit) on any page error or console error. Course lookups never reach the live course service: they are
// answered from the fixed data below. Screenshots go to out/trip-dashboard/final-*.png (git-ignored).
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

const DIR = "out/trip-dashboard";
const BASE = "http://localhost:3002/dashboard/trips/sample";
const T = { timeout: 180000 };

// Never hang: give up after 8 minutes.
setTimeout(() => { console.error("FAIL: the run took longer than 8 minutes"); process.exit(1); }, 8 * 60 * 1000).unref();

// ---- Fixed course data (same reply shapes as /api/courses/search, /api/courses/<ref>, /api/rounds/course/<ref>) ----
const REF = "fixture-links-1";
const TEES = [
  { name: "Black", yards: 6912, rating: 74.1, slope: 139 },
  { name: "Blue", yards: 6544, rating: 71.8, slope: 132 },
  { name: "White", yards: 6107, rating: 69.3, slope: 125 },
];
const PARS = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const SEARCH_REPLY = { ok: true, courses: [{ ref: REF, name: "Fixture Links Golf Club", city: "Pebble Beach", state: "CA", par: 72 }], attribution: "" };
const PREVIEW_REPLY = {
  ok: true,
  course: {
    name: "Fixture Links Golf Club", city: "Pebble Beach", state: "CA", holeCount: 18,
    teeSets: TEES.map((t) => ({ name: t.name, totalYards: t.yards })),
    scorecard: PARS.map((par, i) => ({ number: i + 1, par, strokeIndex: i + 1, yards: Object.fromEntries(TEES.map((t) => [t.name, Math.round(t.yards / 18)])) })),
    library: { saved: false, gpsAvailable: false, gpsScoringReady: false, mapAvailable: false, canPrepareGps: false },
    attribution: "",
  },
};
const SCORING_REPLY = {
  ok: true,
  course: { ref: REF, name: "Fixture Links Golf Club", place: "Pebble Beach, CA", par: PARS, strokeIndex: PARS.map((_, i) => i + 1), tees: TEES.map((t) => ({ name: t.name, rating: t.rating, slope: t.slope, yards: t.yards })) },
};
const json = (route, body) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
const answerCourses = (route) => {
  const path = new URL(route.request().url()).pathname;
  if (path === "/api/courses/search") return json(route, SEARCH_REPLY);
  if (path.startsWith("/api/rounds/course/")) return json(route, SCORING_REPLY);
  return json(route, PREVIEW_REPLY);
};

await mkdir(DIR, { recursive: true });
const browser = await chromium.launch({ headless: true });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`console: ${m.text()}`); });
  await page.route("**/api/courses/search**", answerCourses);
  await page.route("**/api/courses/*", answerCourses);
  await page.route("**/api/rounds/course/*", answerCourses);

  const panel = page.locator("#trip-panel aside");
  const saved = page.locator("#trip-panel aside [data-state]");
  const rowTexts = () => page.evaluate(() => [...document.querySelectorAll("#trip-panel tbody tr:has(td):not(aside *)")].map((tr) => tr.innerText.replace(/\s+/g, " ").trim()));
  const param = (name) => new URL(page.url()).searchParams.get(name);
  const shot = (name, opts = {}) => page.screenshot({ path: `${DIR}/final-${name}.png`, fullPage: true, timeout: 180000, ...opts });

  // 1. The four tabs: each opens, survives a reload, and the page text is clean.
  await page.goto(`${BASE}?sample=1`, { waitUntil: "networkidle", ...T });
  const names = await page.getByRole("tab").allInnerTexts();
  console.log("tabs:", names.map((n) => n.replace(/\n/g, " | ")));
  assert.equal(names.length, 4);
  assert.match(await page.getByRole("tab", { selected: true }).innerText(), /Golf Schedule/);
  await shot("schedule");
  for (const [key, label] of [["competition", "Competition"], ["players", "Players"], ["organizer", "Organizer"]]) {
    await page.getByRole("tab", { name: new RegExp(label) }).click();
    await page.waitForURL((u) => u.searchParams.get("tab") === key && u.searchParams.get("sample") === "1", T);
    await page.waitForFunction((l) => document.querySelector('[role="tab"][aria-selected="true"]')?.textContent?.includes(l), label, T);
    await page.reload({ waitUntil: "networkidle", ...T });
    assert.match(await page.getByRole("tab", { selected: true }).innerText(), new RegExp(label), `${key} survives reload`);
    const tabText = await page.locator("#main").innerText();
    assert.ok(!tabText.includes("·"), `${key}: no middle dots`);
    assert.ok(!/crew/i.test(tabText), `${key}: no crew`);
    await shot(key);
  }

  // 2. Golf Schedule: editable in the sample, with its edits kept in memory.
  await page.goto(`${BASE}?sample=1&tab=schedule`, { waitUntil: "networkidle", ...T });
  const before = await rowTexts();
  console.log("rows before", before);
  assert.ok(before.length > 0, "the sample has rounds");
  assert.equal(await page.locator("#trip-panel").getByText("can't be saved on this database yet").count(), 0, "sample is editable");

  // 3. Add a round on the last day, pick the fixture course, set tee, two tee times, start on 10.
  await page.getByRole("link", { name: "+ Add round" }).click();
  await page.waitForURL((u) => u.searchParams.get("round") === "new" && u.searchParams.get("sample") === "1", T);
  assert.equal(await panel.locator("h2").textContent(), "New round");
  assert.equal(await page.getByRole("button", { name: "Save round" }).isDisabled(), true, "no course yet: can't save");
  const dayOptions = await page.locator("#round-day option").evaluateAll((os) => os.map((o) => o.value));
  await page.selectOption("#round-day", dayOptions.at(-1));
  assert.equal(await saved.textContent(), "All changes saved", "a new round without a course isn't dirty");

  await page.getByLabel("Course name").fill("p");
  await page.getByRole("button", { name: "Search" }).click();
  await panel.getByText("Type at least 2 letters.").waitFor(T);
  await page.getByLabel("Course name").fill("Fixture Links");
  await page.getByLabel("Course name").press("Enter");
  await page.locator('[aria-label="Courses found"] button').first().waitFor(T);
  const hits = await page.locator('[aria-label="Courses found"] button').allInnerTexts();
  console.log("hits", hits);
  assert.equal(hits.length, 1);
  assert.match(hits[0], /Fixture Links/);
  assert.match(hits[0], /Pebble Beach, CA/);
  await page.locator('[aria-label="Courses found"] button').first().click();
  await panel.getByRole("button", { name: "Change course" }).waitFor(T);
  assert.equal(await saved.textContent(), "Unsaved changes", "a new round with a course is dirty");
  await panel.locator('input[name="round-tee"]').first().waitFor(T);
  const teeTable = await panel.locator("table").innerText();
  console.log("tees:", teeTable.replace(/\s+/g, " "));
  for (const t of TEES) {
    assert.ok(teeTable.includes(t.name), `${t.name} tee listed`);
    assert.ok(teeTable.includes(t.rating.toFixed(1)) && teeTable.includes(String(t.slope)), `${t.name} rating and slope shown`);
  }
  const radios = panel.locator('input[name="round-tee"]');
  assert.equal(await radios.first().isChecked(), true, "first tee picked for a new course");
  await radios.nth(1).check(); // Blue
  await panel.getByRole("button", { name: "+ Add tee time" }).click();
  await panel.getByRole("button", { name: "+ Add tee time" }).click();
  assert.deepEqual(await panel.locator('input[type="time"]').evaluateAll((is) => is.map((i) => i.value)), ["08:00", "08:10"]);
  await panel.getByLabel("Tee time 1", { exact: true }).fill("09:00");
  await panel.getByLabel("Tee time 2", { exact: true }).fill("09:10");
  await panel.getByRole("group", { name: "Starts on hole" }).getByRole("button", { name: "10" }).click();
  await shot("round-new");

  await page.getByRole("button", { name: "Save round" }).click();
  await page.waitForURL((u) => /^\d+-\d+$/.test(u.searchParams.get("round") ?? "") && u.searchParams.get("sample") === "1", T);
  const key = param("round");
  await page.waitForSelector('#trip-panel tr[aria-current="true"]', T);
  await page.waitForFunction(() => document.querySelector("#trip-panel aside [data-state]")?.textContent === "All changes saved", null, T);
  const added = await page.locator('#trip-panel tr[aria-current="true"]').innerText();
  console.log("added", key, added.replace(/\s+/g, " "));
  assert.equal((await rowTexts()).length, before.length + 1, "one more row");
  assert.match(added, /Fixture/i);
  assert.ok(added.includes("Blue"), "row shows the picked tee");
  assert.match(added, /9:00 AM\s+9:10 AM/);
  assert.match(added, /6,544|6544/, "row shows the tee's yards");
  assert.equal(await panel.getByRole("group", { name: "Starts on hole" }).getByRole("button", { name: "10" }).getAttribute("aria-pressed"), "true");
  await shot("round-saved");

  // 4. Edit: change the tee to Black, save; the row follows.
  await panel.locator('input[name="round-tee"]').first().waitFor(T);
  await panel.locator('input[name="round-tee"]').nth(0).check();
  assert.equal(await saved.textContent(), "Unsaved changes");
  await page.getByRole("button", { name: "Save round" }).click();
  await page.waitForFunction(() => document.querySelector("#trip-panel aside [data-state]")?.textContent === "All changes saved", null, T);
  const changed = await page.locator('#trip-panel tr[aria-current="true"]').innerText();
  console.log("tee changed", changed.replace(/\s+/g, " "));
  assert.ok(changed.includes("Black"));
  assert.match(changed, /6,912|6912/);
  assert.equal(param("round"), key, "same round");

  // Throw away changes resets the draft.
  await panel.getByRole("group", { name: "Starts on hole" }).getByRole("button", { name: "1", exact: true }).click();
  assert.equal(await saved.textContent(), "Unsaved changes");
  await panel.getByRole("button", { name: "Throw away changes" }).click();
  assert.equal(await saved.textContent(), "All changes saved");

  // 5. Remove it (confirm first), back to the rows from before.
  await panel.getByRole("button", { name: "Remove round" }).click();
  const confirmText = await panel.locator('[role="alertdialog"] p').textContent();
  console.log("confirm:", confirmText);
  assert.match(confirmText, /^Remove Round \d+\? Later rounds that day move up\.$/);
  await shot("remove-confirm");
  await panel.locator('[role="alertdialog"]').getByRole("button", { name: "Remove round" }).click();
  await page.waitForURL((u) => !u.searchParams.get("round") && u.searchParams.get("sample") === "1", T);
  await page.waitForFunction((n) => document.querySelectorAll("#trip-panel tbody tr:has(td):not(aside *)").length === n, before.length, T);
  assert.deepEqual(await rowTexts(), before, "back to the rows from before");

  // 6. Leave question: change a field, then click another row, a tab, or Add round.
  const rows = page.locator("#trip-panel tbody tr:has(td):not(aside *)");
  const clickRow = async (i) => { const box = await rows.nth(i).locator("td").nth(3).boundingBox(); await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); };
  const openable = (await rowTexts()).findIndex((t) => !t.includes("Locked"));
  assert.ok(openable >= 0, "an unlocked round to open");
  await clickRow(openable);
  await page.waitForURL((u) => /^\d+-\d+$/.test(u.searchParams.get("round") ?? ""), T);
  const first = param("round");
  await page.waitForSelector('#trip-panel tr[aria-current="true"]', T);
  await panel.getByText("Set this round's pars in the app.").waitFor(T);
  await panel.getByRole("group", { name: "Starts on hole" }).getByRole("button", { name: "10" }).click();
  assert.equal(await saved.textContent(), "Unsaved changes");
  const another = openable === 0 ? 1 : 0;
  await clickRow(another);
  await panel.getByText("Leave this round without saving?").waitFor(T);
  assert.equal(param("round"), first, "the address didn't move");
  await shot("leave-question");
  await panel.getByRole("button", { name: "Keep editing" }).click();
  assert.equal(await panel.getByText("Leave this round without saving?").count(), 0);
  assert.equal(await saved.textContent(), "Unsaved changes", "draft kept");
  await page.getByRole("tab", { name: /Players/ }).click();
  await panel.getByText("Leave this round without saving?").waitFor(T);
  assert.equal(param("tab"), "schedule");
  await panel.getByRole("button", { name: "Keep editing" }).click();
  await page.getByRole("link", { name: "+ Add round" }).click();
  await panel.getByText("Leave this round without saving?").waitFor(T);
  await panel.getByRole("button", { name: "Keep editing" }).click();
  await clickRow(another);
  await panel.getByRole("button", { name: "Leave" }).click();
  await page.waitForURL((u) => u.searchParams.get("round") !== first && /^\d+-\d+$/.test(u.searchParams.get("round") ?? ""), T);
  await page.waitForFunction(() => document.querySelector("#trip-panel aside [data-state]")?.textContent === "All changes saved", null, T);

  // 7. A played round is locked: Unlock to edit, Lock again, and no Remove round.
  await page.goto(`${BASE}?sample=1&tab=schedule&round=0-0`, { waitUntil: "networkidle", ...T });
  await page.waitForTimeout(2000); // let React take over the server-drawn page before clicking
  assert.equal(await panel.getByRole("button", { name: "Remove round" }).count(), 0);
  assert.equal(await page.locator("#round-day").isDisabled(), true);
  await shot("round-locked");
  await panel.getByRole("button", { name: "Unlock to edit" }).click();
  await panel.getByRole("button", { name: "Lock again" }).waitFor(T);
  assert.equal(await page.locator("#round-day").isDisabled(), false, "unlocked: editable");
  await panel.getByRole("button", { name: "Lock again" }).click();
  await panel.getByRole("button", { name: "Unlock to edit" }).waitFor(T);

  // 8. Phone width: no sideways scroll.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}?sample=1`, { waitUntil: "networkidle", ...T });
  const width = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: innerWidth }));
  assert.ok(width.scroll <= width.inner, `no sideways scroll on a phone: ${JSON.stringify(width)}`);
  await shot("phone");

  const text = await page.locator("#main").innerText();
  assert.ok(!text.includes("·"), "no middle dots");
  assert.ok(!/crew/i.test(text), "no crew");
  assert.ok(!/\bnull\b|\bundefined\b|NaN/.test(text), "no null/undefined text");

  console.log("errors:", errors);
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally { await browser.close(); }
