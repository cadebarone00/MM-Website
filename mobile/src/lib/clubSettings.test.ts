import assert from "node:assert/strict";
import { test } from "node:test";
import { stockApexFeet } from "@/lib/platform/golfGps/shots/flight";
import { clampSettings, clubSettingsFromSaved, lastClubFromSaved, settingsForClub, withClubSettings } from "./clubSettings.ts";

test("clubSettingsFromSaved: nothing, broken JSON or not an object is empty", () => {
  for (const text of [null, "", "{", "[]", "5", "null", '"x"']) assert.deepEqual(clubSettingsFromSaved(text), {}, String(text));
});

test("clubSettingsFromSaved keeps known clubs with good numbers, clamped", () => {
  const text = JSON.stringify({
    Driver: { apexFeet: 101, curve: -0.25 },
    "7 Iron": { apexFeet: 400, curve: 2 },
    PW: { apexFeet: "90", curve: 0 },
    "9 Iron": { apexFeet: 90, curve: NaN },
    Putter: { apexFeet: 10, curve: 0 },
    SW: "high",
  });
  assert.deepEqual(clubSettingsFromSaved(text), { Driver: { apexFeet: 101, curve: -0.25 }, "7 Iron": { apexFeet: 150, curve: 1 } });
});

test("settingsForClub: the remembered settings, else the stock height and a straight shape", () => {
  const saved = { Driver: { apexFeet: 80, curve: 0.5 } };
  assert.deepEqual(settingsForClub(saved, "Driver"), { apexFeet: 80, curve: 0.5 });
  assert.deepEqual(settingsForClub(saved, "8 Iron"), { apexFeet: stockApexFeet("8 Iron"), curve: 0 });
  assert.deepEqual(settingsForClub({}, "LW"), { apexFeet: stockApexFeet("LW"), curve: 0 });
});

test("withClubSettings remembers one club without changing the others or its input", () => {
  const saved = Object.freeze({ Driver: Object.freeze({ apexFeet: 80, curve: 0.5 }) });
  const next = withClubSettings(saved, "PW", { apexFeet: 1, curve: -7 });
  assert.deepEqual(next, { Driver: { apexFeet: 80, curve: 0.5 }, PW: { apexFeet: 5, curve: -1 } });
  assert.deepEqual(saved, { Driver: { apexFeet: 80, curve: 0.5 } });
});

test("clampSettings keeps the sliders' ranges", () => {
  assert.deepEqual(clampSettings({ apexFeet: 200, curve: -2 }), { apexFeet: 150, curve: -1 });
  assert.deepEqual(clampSettings({ apexFeet: 60, curve: 0.3 }), { apexFeet: 60, curve: 0.3 });
});

test("lastClubFromSaved: only a known club", () => {
  assert.equal(lastClubFromSaved("7 Iron"), "7 Iron");
  assert.equal(lastClubFromSaved("Putter"), null);
  assert.equal(lastClubFromSaved(null), null);
  assert.equal(lastClubFromSaved(""), null);
});
