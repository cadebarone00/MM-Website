import { test } from "node:test";
import assert from "node:assert/strict";
import { commonsFileTitle, licenseFromCommons, photoInputFromJson, photoLabels, photoLiveNow } from "./locations.ts";

const NOW = new Date("2027-03-01T12:00:00Z");
const photo = (over = {}) => ({ status: "live" as const, scheduledAt: null as string | null, isCover: true, source: "balata" as const, tags: ["winter"], ...over });

test("a scheduled photo goes live by itself once its time passes", () => {
  assert.equal(photoLiveNow(photo({ status: "scheduled", scheduledAt: "2027-02-28T00:00:00Z" }), NOW), true);
  assert.equal(photoLiveNow(photo({ status: "scheduled", scheduledAt: "2027-03-05T00:00:00Z" }), NOW), false);
  assert.equal(photoLiveNow(photo({ status: "off" }), NOW), false);
  assert.equal(photoLiveNow(photo({ status: "draft" }), NOW), false);
});

test("labels say exactly where a photo shows", () => {
  assert.deepEqual(photoLabels(photo(), { active: true }, NOW), { status: "Live", usedIn: ["Join snapshot", "App Destination page"], source: "Balata", sponsored: false, tags: ["winter"] });
  assert.deepEqual(photoLabels(photo(), { active: false }, NOW).usedIn, []); // place switched off
  assert.deepEqual(photoLabels(photo({ isCover: false }), { active: true }, NOW).usedIn, ["App Destination page gallery"]);
  assert.equal(photoLabels(photo({ status: "scheduled", scheduledAt: "2027-03-05T15:00:00Z" }), { active: true }, NOW).status, "Scheduled Mar 5, 2027");
  assert.deepEqual(photoLabels(photo({ status: "off" }), { active: true }, NOW).usedIn, []);
});

test("Commons links and licenses", () => {
  assert.equal(commonsFileTitle("https://commons.wikimedia.org/wiki/File:Pinehurst_No._2.JPG"), "File:Pinehurst_No._2.JPG");
  assert.equal(commonsFileTitle("https://commons.wikimedia.org/wiki/File:Hole%2018.jpg"), "File:Hole 18.jpg");
  assert.equal(commonsFileTitle("https://example.com/File:x.jpg"), null);
  assert.equal(licenseFromCommons("CC BY-SA 4.0"), "cc-by-sa");
  assert.equal(licenseFromCommons("CC BY 2.0"), "cc-by");
  assert.equal(licenseFromCommons("Public domain"), "public-domain");
  assert.equal(licenseFromCommons("CC0"), "cc0");
  assert.equal(licenseFromCommons("CC BY-NC 2.0"), null);
  assert.equal(licenseFromCommons("CC BY-ND 4.0"), null);
});

test("photo details: credit required, license from the list, tags kept short", () => {
  assert.equal(photoInputFromJson({ license: "balata" }).ok, false);
  assert.equal(photoInputFromJson({ credit: "Photo: Balata", license: "google" }).ok, false);
  const ok = photoInputFromJson({ credit: " Photo: Balata ", license: "balata", source: "balata", status: "live", tags: [" Winter ", "", "x".repeat(40)] });
  assert.deepEqual(ok.ok && ok.value, { credit: "Photo: Balata", license: "balata", source: "balata", status: "live", scheduledAt: null, tags: ["Winter", "x".repeat(30)], courseName: null });
  const scheduled = photoInputFromJson({ credit: "Photo: Balata", license: "balata", status: "scheduled" });
  assert.equal(scheduled.ok, false); // scheduled needs a date
});
