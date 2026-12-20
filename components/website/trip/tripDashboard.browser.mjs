// Whole-page browser check for the website trip dashboard (/dashboard/trips/<id>), on the local sample trip.
// Run (dev server for this worktree on port 3002):  node components/website/trip/tripDashboard.browser.mjs
// It opens each tab, then adds, edits and removes a round, checks the Maroon Masters tints, the leave question and the
// locked round (with the Unlock question), and fails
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

  // The side column, and inside it the open round's editor (other rounds with unsaved changes stay mounted, hidden).
  const aside = page.locator("#trip-panel aside");
  const panel = aside.locator("[data-open]");
  const saved = panel.locator("[data-state]");
  const day = panel.locator('select[id^="round-day"]');
  const openRow = page.locator('#trip-panel tr[aria-current="true"]');
  // A round's Save button lives in its own row, far right, only while that round has unsaved changes.
  const SAVE = /^Save (Round \d+|new round)$/;
  const rowSave = (row) => row.getByRole("button", { name: SAVE });
  const allSaves = () => page.locator("#trip-panel tbody").getByRole("button", { name: SAVE });
  const rowTexts = () => page.evaluate(() => [...document.querySelectorAll("#trip-panel tbody tr:has(td):not(aside *)")].map((tr) => tr.innerText.replace(/\s+/g, " ").trim()));
  const param = (name) => new URL(page.url()).searchParams.get(name);
  // React has taken over a server-drawn element (it carries React's own fields), so clicks and picks on it are heard.
  const hydrated = (locator) => locator.evaluate((el, ms) => new Promise((done, fail) => {
    const until = Date.now() + ms;
    const check = () => Object.keys(el).some((k) => k.startsWith("__reactFiber")) ? done() : Date.now() > until ? fail(new Error("never hydrated")) : setTimeout(check, 50);
    check();
  }), 180000);
  const shot = (name, opts = {}) => page.screenshot({ path: `${DIR}/final-${name}.png`, fullPage: true, timeout: 180000, ...opts });

  // 1. The four tabs: each opens, survives a reload, and the page text is clean.
  await page.goto(`${BASE}?sample=1`, { waitUntil: "networkidle", ...T });
  const names = await page.getByRole("tab").allInnerTexts();
  console.log("tabs:", names.map((n) => n.replace(/\n/g, " | ")));
  assert.equal(names.length, 4);
  assert.match(await page.getByRole("tab", { selected: true }).innerText(), /Golf Schedule/);
  await shot("schedule");
  assert.ok((await page.locator("#trip-panel").innerText()).includes("Golf Schedule"), "schedule: its own panel");
  // Each tab with one text only that tab shows (Players: the joined count on its tab, and its members panel).
  const TAB_TEXT = { competition: /Live board/, players: /Players/, organizer: /Only organizers see this tab\./ };
  for (const [key, label] of [["competition", "Competition"], ["players", "Players"], ["organizer", "Organizer"]]) {
    await page.getByRole("tab", { name: new RegExp(label) }).click(T);
    await page.waitForURL((u) => u.searchParams.get("tab") === key && u.searchParams.get("sample") === "1", T);
    await page.waitForFunction((l) => document.querySelector('[role="tab"][aria-selected="true"]')?.textContent?.includes(l), label, T);
    await page.reload({ waitUntil: "networkidle", ...T });
    const selected = await page.getByRole("tab", { selected: true }).innerText();
    assert.match(selected, new RegExp(label), `${key} survives reload`);
    assert.match(await page.locator("#trip-panel").innerText(), TAB_TEXT[key], `${key}: its own content`);
    if (key === "players") assert.match(selected, /\d+ joined/, "players: the joined count");
    const tabText = await page.locator("#main").innerText();
    assert.ok(!tabText.includes("·"), `${key}: no middle dots`);
    assert.ok(!/crew/i.test(tabText), `${key}: no crew`);
    await shot(key);
  }

  // 2. Golf Schedule: editable in the sample, with its edits kept in memory.
  await page.goto(`${BASE}?sample=1&tab=schedule`, { waitUntil: "networkidle", ...T });
  // The server draws the table with its own (UTC) date; the browser's own date follows once React takes over, so the
  // rows are read only after that (two frames later).
  await hydrated(page.getByRole("link", { name: "+ Add round" }));
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const before = await rowTexts();
  console.log("rows before", before);
  assert.ok(before.length > 0, "the sample has rounds");
  assert.equal(await page.locator("#trip-panel").getByText("can't be saved on this database yet").count(), 0, "sample is editable");

  // 3. Add a round on the last day, pick the fixture course, set tee, two tee times, start on 10.
  await hydrated(page.getByRole("link", { name: "+ Add round" }));
  await page.getByRole("link", { name: "+ Add round" }).click(T);
  await page.waitForURL((u) => u.searchParams.get("round") === "new" && u.searchParams.get("sample") === "1", T);
  await hydrated(day);
  assert.equal(await panel.locator("h2").textContent(), "New round");
  assert.match(await openRow.innerText(), /Course not picked yet[\s\S]*Not saved yet/, "a new round has its own row in the table");
  assert.equal(await rowSave(openRow).count(), 0, "no course yet: nothing to save");
  assert.equal(await page.getByRole("button", { name: "Save round" }).count(), 0, "the Save button is in the row, not the panel");
  const dayOptions = await day.locator("option").evaluateAll((os) => os.map((o) => o.value));
  await day.selectOption(dayOptions.at(-1));
  assert.equal(await saved.textContent(), "Not saved yet", "a new round without a course isn't dirty, and isn't saved either");

  await page.getByLabel("Course name").fill("p");
  await page.getByRole("button", { name: "Search" }).click(T);
  await panel.getByText("Type at least 2 letters.").waitFor(T);
  await page.getByLabel("Course name").fill("Fixture Links");
  await page.getByLabel("Course name").press("Enter");
  await page.locator('[aria-label="Courses found"] button').first().waitFor(T);
  const hits = await page.locator('[aria-label="Courses found"] button').allInnerTexts();
  console.log("hits", hits);
  assert.equal(hits.length, 1);
  assert.match(hits[0], /Fixture Links/);
  assert.match(hits[0], /Pebble Beach, CA/);
  await page.locator('[aria-label="Courses found"] button').first().click(T);
  await panel.getByRole("button", { name: "Change course" }).waitFor(T);
  assert.equal(await saved.textContent(), "Unsaved changes", "a new round with a course is dirty");
  await panel.locator('input[name^="round-tee"]').first().waitFor(T);
  const teeTable = await panel.locator("table").innerText();
  console.log("tees:", teeTable.replace(/\s+/g, " "));
  for (const t of TEES) {
    assert.ok(teeTable.includes(t.name), `${t.name} tee listed`);
    assert.ok(teeTable.includes(t.rating.toFixed(1)) && teeTable.includes(String(t.slope)), `${t.name} rating and slope shown`);
  }
  const radios = panel.locator('input[name^="round-tee"]');
  assert.equal(await radios.first().isChecked(), true, "first tee picked for a new course");
  await radios.nth(1).check(); // Blue
  await panel.getByRole("button", { name: "+ Add tee time" }).click();
  await panel.getByRole("button", { name: "+ Add tee time" }).click();
  assert.deepEqual(await panel.locator('input[type="time"]').evaluateAll((is) => is.map((i) => i.value)), ["08:00", "08:10"]);
  await panel.getByLabel("Tee time 1", { exact: true }).fill("09:00");
  await panel.getByLabel("Tee time 2", { exact: true }).fill("09:10");
  await panel.getByRole("group", { name: "Starts on hole" }).getByRole("button", { name: "10" }).click();
  assert.match(await openRow.innerText(), /Fixture/i, "the new round's row shows its picked course");
  await rowSave(openRow).waitFor(T);
  await shot("round-new");

  await rowSave(openRow).click(T);
  await page.waitForURL((u) => /^\d+-\d+$/.test(u.searchParams.get("round") ?? "") && u.searchParams.get("sample") === "1", T);
  const key = param("round");
  assert.equal(key.split("-")[0], dayOptions.at(-1), "saved on the day picked");
  await page.waitForSelector('#trip-panel tr[aria-current="true"]', T);
  await page.waitForFunction(() => document.querySelector("#trip-panel aside [data-open] [data-state]")?.textContent === "All changes saved", null, T);
  assert.equal(await rowSave(openRow).count(), 0, "saved: the row's Save button is gone");
  const added = await openRow.innerText();
  console.log("added", key, added.replace(/\s+/g, " "));
  assert.equal((await rowTexts()).length, before.length + 1, "one more row");
  assert.match(added, /Fixture/i);
  assert.ok(added.includes("Blue"), "row shows the picked tee");
  assert.match(added, /9:00 AM\s+9:10 AM/);
  assert.match(added, /6,544|6544/, "row shows the tee's yards");
  assert.equal(await panel.getByRole("group", { name: "Starts on hole" }).getByRole("button", { name: "10" }).getAttribute("aria-pressed"), "true");
  await shot("round-saved");

  // The Maroon Masters mod swaps --hq-green: the page's pale tints and HQ rules it overrides follow it.
  const tints = () => page.evaluate(() => {
    const rgb = (css) => { const n = (css.match(/[\d.]+/g) ?? []).map(Number); return (css.startsWith("color(") ? n.map((v) => v * 255) : n).slice(0, 3).map(Math.round); };
    const look = document.querySelector('nav[aria-label="Breadcrumb"]').parentElement;
    return {
      open: rgb(getComputedStyle(document.querySelector('#trip-panel tr[aria-current="true"]')).backgroundColor),
      day: rgb(getComputedStyle(document.querySelector("#trip-panel tbody tr:not(:has(td)) th")).backgroundColor),
      crumb: rgb(getComputedStyle(document.querySelector('nav[aria-label="Breadcrumb"] a')).color),
      saved: rgb(getComputedStyle(document.querySelector("#trip-panel aside [data-open] [data-state]")).color),
      mod: look.getAttribute("data-mod"),
    };
  });
  const green = await tints();
  console.log("tints (default)", JSON.stringify(green));
  assert.equal(green.mod, null, "the sample trip has no mod");
  for (const [name, [r, g]] of Object.entries(green).filter(([k]) => k !== "mod")) assert.ok(g > r, `${name} is green by default`);
  // Near the old fixed tints (#f4f7f1 open row, #f8faf6 day row).
  assert.ok(green.open.every((v, i) => Math.abs(v - [244, 247, 241][i]) <= 4), `open row tint unchanged: ${green.open}`);
  assert.ok(green.day.every((v, i) => Math.abs(v - [248, 250, 246][i]) <= 4), `day row tint unchanged: ${green.day}`);
  await page.evaluate(() => document.querySelector('nav[aria-label="Breadcrumb"]').parentElement.setAttribute("data-mod", "maroon-masters"));
  const maroon = await tints();
  console.log("tints (Maroon Masters)", JSON.stringify(maroon));
  for (const [name, [r, g]] of Object.entries(maroon).filter(([k]) => k !== "mod")) assert.ok(r > g, `${name} follows the Maroon Masters mod`);
  await shot("maroon-masters");
  await page.evaluate(() => document.querySelector('nav[aria-label="Breadcrumb"]').parentElement.removeAttribute("data-mod"));

  // 4. Edit: change the tee to Black, save; the row follows.
  await panel.locator('input[name^="round-tee"]').first().waitFor(T);
  await panel.locator('input[name^="round-tee"]').nth(0).check();
  assert.equal(await saved.textContent(), "Unsaved changes");
  await rowSave(openRow).click(T);
  await page.waitForFunction(() => document.querySelector("#trip-panel aside [data-open] [data-state]")?.textContent === "All changes saved", null, T);
  const changed = await page.locator('#trip-panel tr[aria-current="true"]').innerText();
  console.log("tee changed", changed.replace(/\s+/g, " "));
  assert.ok(changed.includes("Black"));
  assert.match(changed, /6,912|6912/);
  assert.equal(param("round"), key, "same round");

  // Throw away changes resets the draft.
  await panel.getByRole("group", { name: "Starts on hole" }).getByRole("button", { name: "1", exact: true }).click(T);
  assert.equal(await saved.textContent(), "Unsaved changes");
  await panel.getByRole("button", { name: "Throw away changes" }).click(T);
  await page.waitForFunction(() => document.querySelector("#trip-panel aside [data-open] [data-state]")?.textContent === "All changes saved", null, T);

  // 5. Remove it (confirm first), back to the rows from before. It has an unsaved change when removed: that goes with it.
  await panel.getByRole("group", { name: "Starts on hole" }).getByRole("button", { name: "1", exact: true }).click(T);
  await rowSave(openRow).waitFor(T);
  await panel.getByRole("button", { name: "Remove round" }).click(T);
  const confirmText = await panel.locator('[role="alertdialog"] p').textContent();
  console.log("confirm:", confirmText);
  assert.match(confirmText, /^Remove Round \d+\? Later rounds that day move up\.$/);
  await shot("remove-confirm");
  await panel.locator('[role="alertdialog"]').getByRole("button", { name: "Remove round" }).click(T);
  await page.waitForURL((u) => !u.searchParams.get("round") && u.searchParams.get("sample") === "1", T);
  await page.waitForFunction((n) => document.querySelectorAll("#trip-panel tbody tr:has(td):not(aside *)").length === n, before.length, T);
  assert.deepEqual(await rowTexts(), before, "back to the rows from before");
  // Nothing is left counted as unsaved: no Save button anywhere, and another tab opens without the leave question.
  assert.equal(await allSaves().count(), 0, "the removed round's unsaved change went with it");
  await page.getByRole("tab", { name: /Players/ }).click(T);
  await page.waitForURL((u) => u.searchParams.get("tab") === "players", T);
  await page.getByRole("tab", { name: /Golf Schedule/ }).click(T);
  await page.waitForURL((u) => (u.searchParams.get("tab") ?? "schedule") === "schedule", T);
  await hydrated(page.getByRole("link", { name: "+ Add round" }));
  assert.deepEqual(await rowTexts(), before, "still the rows from before (sample edits live in memory on this tab)");

  // 6. Several rounds can have unsaved changes at once: each row gets its own Save, clicking another round asks nothing,
  // and only leaving the tab asks.
  const rows = page.locator("#trip-panel tbody tr:has(td):not(aside *)");
  const clickRow = async (i) => { const box = await rows.nth(i).locator("td").nth(3).boundingBox(); await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); };
  const free = (await rowTexts()).map((t, i) => (t.includes("Locked") ? -1 : i)).filter((i) => i >= 0);
  assert.ok(free.length >= 2, "two unlocked rounds to edit");
  const [one, two] = free;
  const toggleStart = () => panel.getByRole("group", { name: "Starts on hole" }).getByRole("button", { name: "10" }).click(T);
  await clickRow(one);
  await page.waitForURL((u) => /^\d+-\d+$/.test(u.searchParams.get("round") ?? ""), T);
  const first = param("round");
  await page.waitForSelector('#trip-panel tr[aria-current="true"]', T);
  await panel.getByText("Set this round's pars in the app.").waitFor(T);
  await toggleStart();
  assert.equal(await saved.textContent(), "Unsaved changes");
  await rowSave(rows.nth(one)).waitFor(T);
  // Click the other round: no question, the address moves, and the first round keeps its Save button.
  const question = aside.getByText("Leave without saving? Your unsaved rounds will be lost.");
  await clickRow(two);
  await page.waitForURL((u) => u.searchParams.get("round") !== first && /^\d+-\d+$/.test(u.searchParams.get("round") ?? ""), T);
  const second = param("round");
  assert.equal(await question.count(), 0, "clicking another round asks nothing");
  await page.waitForFunction(() => document.querySelector("#trip-panel aside [data-open] [data-state]")?.textContent === "All changes saved", null, T);
  assert.equal(await rowSave(rows.nth(one)).count(), 1, "the first round still shows Save");
  assert.equal(await rowSave(rows.nth(two)).count(), 0, "the second round has nothing to save yet");
  await toggleStart();
  await rowSave(rows.nth(two)).waitFor(T);
  assert.equal(await allSaves().count(), 2, "both rounds need their own Save");
  await shot("two-unsaved");
  // Leaving the tab asks; staying keeps both drafts.
  await page.getByRole("tab", { name: /Players/ }).click(T);
  await question.waitFor(T);
  assert.equal(param("tab"), "schedule");
  await shot("leave-question");
  await aside.getByRole("button", { name: "Keep editing" }).click(T);
  await question.waitFor({ state: "detached", ...T });
  // Add round with unsaved rounds: no question; the new round gets its own row; the others keep their Save.
  await page.getByRole("link", { name: "+ Add round" }).click(T);
  await page.waitForURL((u) => u.searchParams.get("round") === "new", T);
  assert.equal(await question.count(), 0, "Add round asks nothing");
  assert.equal(await allSaves().count(), 2);
  // Save the first round from its own row while the new round is open: only that round is saved.
  await rowSave(rows.nth(one)).click(T);
  await rowSave(rows.nth(one)).waitFor({ state: "detached", ...T });
  assert.equal(await rowSave(rows.nth(two)).count(), 1, "the second round is still unsaved");
  assert.equal(param("round"), "new", "saving another round doesn't move the view");
  // Back to the first round: it reads as saved (starts on 10). The second still holds its draft; throw it away.
  await clickRow(one);
  await page.waitForURL((u) => u.searchParams.get("round") === first, T);
  await page.waitForFunction(() => document.querySelector("#trip-panel aside [data-open] [data-state]")?.textContent === "All changes saved", null, T);
  assert.equal(await panel.getByRole("group", { name: "Starts on hole" }).getByRole("button", { name: "10" }).getAttribute("aria-pressed"), "true", "the first round saved its change");
  await clickRow(two);
  await page.waitForURL((u) => u.searchParams.get("round") === second, T);
  assert.equal(await saved.textContent(), "Unsaved changes", "the second round kept its draft while other rounds were open");
  await panel.getByRole("button", { name: "Throw away changes" }).click(T);
  await page.waitForFunction(() => document.querySelector("#trip-panel aside [data-open] [data-state]")?.textContent === "All changes saved", null, T);
  assert.equal(await allSaves().count(), 0, "nothing left unsaved");
  // Put the first round back the way the sample had it, so the rest of the run reads the same rows.
  await clickRow(one);
  await page.waitForURL((u) => u.searchParams.get("round") === first, T);
  await panel.getByRole("group", { name: "Starts on hole" }).getByRole("button", { name: "1", exact: true }).click(T);
  await rowSave(rows.nth(one)).click(T);
  await rowSave(rows.nth(one)).waitFor({ state: "detached", ...T });

  // 7. A played round is locked: Unlock to edit (asks first, as the app does), Lock again, and never Remove round.
  // (Changed on another device can't be shown here honestly: the sample keeps its edits in memory with no second
  // device writing, so that rule is covered by lib/website/tripRoundDraft.test.ts.)
  await page.goto(`${BASE}?sample=1&tab=schedule&round=0-0`, { waitUntil: "networkidle", ...T });
  const unlock = panel.getByRole("button", { name: "Unlock to edit" });
  await unlock.waitFor({ state: "visible", ...T });
  await hydrated(unlock);
  assert.equal(await panel.getByRole("button", { name: "Remove round" }).count(), 0);
  assert.equal(await day.isDisabled(), true);
  await shot("round-locked");
  await unlock.click(T);
  const ask = panel.getByRole("alertdialog", { name: /^Unlock Round \d+\?$/ });
  await ask.waitFor(T);
  const askText = await ask.locator("p").innerText();
  console.log("unlock question:", askText);
  assert.match(askText, /^Unlock Round \d+\? A group has already started \(or it's been played\)\. Changing the course, format or skins now can change scores and results that are already in\. The round stays unlocked until you tap Lock again\.$/);
  await shot("unlock-confirm");
  // Keep it locked: nothing changes.
  await ask.getByRole("button", { name: "Keep it locked" }).click(T);
  await ask.waitFor({ state: "detached", ...T });
  assert.equal(await day.isDisabled(), true, "kept locked");
  await unlock.click(T);
  await ask.getByRole("button", { name: "Unlock", exact: true }).click(T);
  await panel.getByRole("button", { name: "Lock again" }).waitFor(T);
  assert.equal(await day.isDisabled(), false, "unlocked: editable");
  assert.equal(await panel.getByRole("button", { name: "Remove round" }).count(), 0, "no Remove round on a started or played round");
  await panel.getByRole("button", { name: "Lock again" }).click(T);
  await unlock.waitFor({ state: "visible", ...T });
  assert.equal(await panel.getByRole("button", { name: "Remove round" }).count(), 0, "locked again: no Remove round");
  assert.equal(await day.isDisabled(), true, "locked again");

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
