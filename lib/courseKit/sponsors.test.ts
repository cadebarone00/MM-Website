import assert from "node:assert/strict";
import test from "node:test";
import {
  fitArt, parseSponsorFields, pieceSponsor, sponsorArt, sponsorOptions, SponsorInputError, spotPaint, tidySponsor, validArtSize, type SponsorArt,
} from "./sponsors";

const ID = "5b1d7a52-1c7e-4b0a-9f3e-0a1b2c3d4e5f";
const LAGER: SponsorArt = { id: ID, name: "Sample Lager", artUrl: "/dev/sponsors/sample-lager.png", artWidth: 1200, artHeight: 300, panelColor: "#13233f" };
const ZED: SponsorArt = { ...LAGER, id: "6b1d7a52-1c7e-4b0a-9f3e-0a1b2c3d4e5f", name: "zed mark" };
const ALPHA: SponsorArt = { ...LAGER, id: "7b1d7a52-1c7e-4b0a-9f3e-0a1b2c3d4e5f", name: "Alpha Mark" };

test("a sponsor's name is 1 to 60 letters after trimming and its panel color is #rrggbb", () => {
  assert.deepEqual(parseSponsorFields({ name: "  Sample Lager ", panelColor: "#13233F" }), { name: "Sample Lager", panelColor: "#13233f" });
  assert.deepEqual(parseSponsorFields({ name: "x".repeat(60), panelColor: "#ffffff" }).name.length, 60);
  for (const bad of [{ name: "", panelColor: "#ffffff" }, { name: "   ", panelColor: "#ffffff" }, { name: "x".repeat(61), panelColor: "#ffffff" }, { name: 7, panelColor: "#ffffff" },
    { name: "A", panelColor: "fff" }, { name: "A", panelColor: "#fff" }, { name: "A", panelColor: "#gggggg" }, { name: "A", panelColor: "red" }, { name: "A" }]) {
    assert.throws(() => parseSponsorFields(bad), SponsorInputError, JSON.stringify(bad));
  }
});

test("artwork sizes are positive whole numbers", () => {
  assert.equal(validArtSize(1200, 300), true);
  for (const [w, h] of [[0, 300], [-4, 300], [1.5, 300], [300, Number.NaN], [300, Infinity], ["300", 300], [9000, 300]]) assert.equal(validArtSize(w, h), false, `${w} x ${h}`);
});

test("a sponsor from the server is only used when every field is usable", () => {
  assert.deepEqual(sponsorArt({ ...LAGER, id: ID.toUpperCase() }), LAGER);
  for (const bad of [null, "x", { ...LAGER, id: "nope" }, { ...LAGER, artUrl: "" }, { ...LAGER, artWidth: 0 }, { ...LAGER, panelColor: "blue" }, { ...LAGER, name: "" }]) {
    assert.equal(sponsorArt(bad), null, JSON.stringify(bad));
  }
});

test("a piece's sponsor field is tidied, and anything else is dropped", () => {
  assert.equal(tidySponsor("none", "leaderboard"), "none");
  assert.equal(tidySponsor("balata", "tv_tower"), "balata");
  assert.equal(tidySponsor("maroonMasters", "hospitality_tent"), "maroonMasters");
  assert.equal(tidySponsor("both", "grandstand"), "both");
  assert.equal(tidySponsor("both", "leaderboard"), undefined);
  assert.equal(tidySponsor(ID.toUpperCase(), "tee_backdrop"), ID);
  for (const bad of ["Balata", "pga", "", 4, null, undefined, {}, "5b1d7a52"]) assert.equal(tidySponsor(bad, "grandstand"), undefined, String(bad));
});

test("what a piece shows: its own sponsor, else what it showed before sponsor spots", () => {
  // Its own choice wins.
  assert.equal(pieceSponsor({ kind: "grandstand", sponsor: ID, stand: { brand: "both" } }, "maroonMasters"), ID);
  assert.equal(pieceSponsor({ kind: "grandstand", sponsor: "none", stand: { brand: "balata" } }, "balata"), "none");
  assert.equal(pieceSponsor({ kind: "leaderboard", sponsor: "balata" }, "maroonMasters"), "balata");
  // An old grandstand keeps its logos.
  for (const brand of ["balata", "maroonMasters", "both"] as const) assert.equal(pieceSponsor({ kind: "grandstand", stand: { brand } }, "maroonMasters"), brand);
  // An old simple piece keeps the layout's name.
  for (const kind of ["hospitality_tent", "leaderboard", "tee_backdrop"]) {
    assert.equal(pieceSponsor({ kind }, "balata"), "balata");
    assert.equal(pieceSponsor({ kind }, "maroonMasters"), "maroonMasters");
  }
  // A TV tower had no sign, and a flag row has no spot.
  assert.equal(pieceSponsor({ kind: "tv_tower" }, "balata"), "none");
  assert.equal(pieceSponsor({ kind: "flags" }, "balata"), "none");
  assert.equal(pieceSponsor({ kind: "flags", sponsor: ID }, "balata"), "none");
  // Unreadable values show plain.
  for (const sponsor of ["pga", 12, null, "both"]) assert.equal(pieceSponsor({ kind: "leaderboard", sponsor }, "balata"), "none", String(sponsor));
  assert.equal(pieceSponsor({ kind: "grandstand", stand: { brand: "pga" } }, "balata"), "none");
  assert.equal(pieceSponsor({ kind: "grandstand" }, "balata"), "none");
});

test("a spot is painted plain when its sponsor is gone", () => {
  assert.deepEqual(spotPaint(ID, [LAGER]), { kind: "art", sponsor: LAGER });
  assert.deepEqual(spotPaint(ID.toUpperCase(), [LAGER]), { kind: "art", sponsor: LAGER });
  assert.deepEqual(spotPaint(ID, []), { kind: "none" });
  assert.deepEqual(spotPaint("both", []), { kind: "brand", brand: "both" });
  assert.deepEqual(spotPaint("none", [LAGER]), { kind: "none" });
  assert.deepEqual(spotPaint(undefined, [LAGER]), { kind: "none" });
});

test("the Sponsor dropdown: built-in choices first, then the list A to Z; both only on grandstands; none on flags", () => {
  assert.deepEqual(sponsorOptions("leaderboard", [ZED, LAGER, ALPHA]).map((o) => o.label), ["None", "Balata", "Maroon Masters", "Alpha Mark", "Sample Lager", "zed mark"]);
  assert.deepEqual(sponsorOptions("grandstand", []).map((o) => o.value), ["none", "balata", "maroonMasters", "both"]);
  assert.deepEqual(sponsorOptions("flags", [LAGER]), []);
});

const finite = (fit: ReturnType<typeof fitArt>) => Object.values(fit).every(Number.isFinite);
const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;

test("fit: artwork keeps its shape, stays inside the spot with a margin, and is centered", () => {
  for (const art of [{ artW: 1200, artH: 300 }, { artW: 300, artH: 1200 }, { artW: 500, artH: 500 }]) {
    for (const spot of [{ spotW: 800, spotH: 100 }, { spotW: 200, spotH: 100 }, { spotW: 100, spotH: 300 }]) {
      const fit = fitArt(art, spot);
      assert.ok(close(fit.drawW / fit.drawH, art.artW / art.artH), "never stretched");
      assert.ok(fit.drawH <= spot.spotH * .64 + 1e-9 && fit.drawW <= spot.spotW, "inside, with room above and below");
      assert.equal(fit.count, 1);
      assert.ok(close(fit.firstX, spot.spotW / 2), "centered");
    }
  }
});

test("fit: a wide logo on a long low wall repeats, evenly spread", () => {
  const fit = fitArt({ artW: 1200, artH: 300 }, { spotW: 800, spotH: 100 }, { repeat: true });
  assert.ok(close(fit.drawH, 64) && close(fit.drawW, 256));
  assert.equal(fit.count, 2);
  assert.ok(close(fit.step, 400) && close(fit.firstX, 200));
  assert.ok(fit.step - fit.drawW >= fit.drawH * 2 - 1e-9, "clear space between copies");
});

test("fit: a tall logo and a square logo on a long wall repeat more, still with clear space", () => {
  const tall = fitArt({ artW: 300, artH: 1200 }, { spotW: 800, spotH: 100 }, { repeat: true });
  assert.ok(close(tall.drawH, 64) && close(tall.drawW, 16));
  assert.equal(tall.count, Math.floor(800 / (16 + 128)));
  const square = fitArt({ artW: 500, artH: 500 }, { spotW: 800, spotH: 100 }, { repeat: true });
  assert.ok(close(square.drawW, 64) && close(square.drawH, 64));
  assert.equal(square.count, 4);
  assert.ok(close(square.step * square.count, 800), "copies reach end to end");
});

test("fit: a spot narrower than one logo shrinks the logo to fit and shows it once", () => {
  const fit = fitArt({ artW: 1200, artH: 300 }, { spotW: 100, spotH: 100 }, { repeat: true });
  assert.equal(fit.count, 1);
  assert.ok(fit.drawW < 100 && fit.drawW > 80, `drawn ${fit.drawW} wide`);
  assert.ok(close(fit.drawW / fit.drawH, 4));
  assert.ok(close(fit.firstX, 50));
});

test("fit: zero, negative or missing sizes draw nothing and never give NaN or Infinity", () => {
  const cases: [number, number, number, number][] = [[0, 300, 800, 100], [1200, 0, 800, 100], [1200, 300, 0, 100], [1200, 300, 800, 0], [-5, 300, 800, 100],
    [1200, 300, -800, 100], [Number.NaN, 300, 800, 100], [1200, Infinity, 800, 100], [1200, 300, 800, Number.NaN]];
  for (const [artW, artH, spotW, spotH] of cases) {
    for (const repeat of [false, true]) {
      const fit = fitArt({ artW, artH }, { spotW, spotH }, { repeat });
      assert.ok(finite(fit), JSON.stringify(fit));
      assert.deepEqual([fit.count, fit.drawW, fit.drawH], [0, 0, 0], `${artW} ${artH} ${spotW} ${spotH}`);
    }
  }
  assert.ok(finite(fitArt({ artW: 10, artH: 10 }, { spotW: 10, spotH: 10 }, { margin: Number.NaN })));
});
