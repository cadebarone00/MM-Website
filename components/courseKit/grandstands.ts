import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  grandstandSpec, groundFit, standAisles, standBend, standDims, standOutline, standRandom,
  STAND_CREAM, STAND_MAROON, STAND_RISE, STAND_TREAD, type GrandstandSpec, type StandBrand,
} from "@/lib/courseKit/grandstands";
import { spotPaint, type SponsorArt, type SponsorChoice } from "@/lib/courseKit/sponsors";
import { lateArtPainted, sponsorWallTexture } from "./sponsorArt";

/**
 * What a stand's sponsor spots show (lib/courseKit/sponsors.ts). Left out, or with no `sponsor`, the stand shows its own
 * `brand` as it always has. `sponsors` is the list a sponsor id is looked up in.
 */
export type StandSpots = { sponsor?: SponsorChoice; sponsors?: readonly SponsorArt[] };

/**
 * Draws one tournament grandstand (see lib/courseKit/grandstands.ts for the three kinds and every measurement).
 * Original shapes, in meters, front facing local +Z. Built to be cheap: one merged mesh for the whole structure, one
 * for the branded wall, and one each for seats, bodies and heads, however long the stand is.
 */

const ALU = "#c4c8cd", STEP = "#9da2a8", WHITE = "#f6f3ea", GLASS = "#3d596b", SEAT = "#26262b", GOLD = "#c7a55e", ROOF_GREY = "#8f9296";
const SHIRTS = ["#f4f1e8", "#f4f1e8", "#e9dcc0", "#1f3a5f", "#7fb2d9", "#b3262b", "#500001", "#2f6b4a", "#e7a3b5", "#e3c24a", "#8a8d91", "#20242b"];
const SKIN = ["#e8c4a0", "#d6a57c", "#b07a52", "#7a4e33"];
/** The Maroon "M", from public/brand/maroon-m-white.svg, so no file has to load before it can be painted. */
const MAROON_M = "M 80 190 C 93 168 103 145 114 116 C 134 61 153 15 170 13 C 190 8 183 62 188 111 C 190 135 200 156 189 161 C 174 171 170 152 184 133 C 208 96 228 32 252 14 C 258 10 265 10 267 15 C 269 19 265 24 261 30 C 239 70 226 111 235 132 C 247 163 289 122 331 72 C 313 106 284 150 258 161 C 247 166 239 163 232 157 C 208 137 230 67 247 37 C 227 66 211 111 192 137 C 185 146 180 156 187 155 C 194 153 187 136 183 114 C 175 72 179 34 171 32 C 160 31 145 82 126 127 C 111 161 96 182 80 190 Z";

/** `level` shows a share of the stand's people (0 to 1): the crowd turned down for a quiet moment, up for a big one. */
export type GrandstandPart = { group: T.Group; dispose: () => void; level: (share: number) => void; info: { seats: number; people: number; triangles: number } };

const isDark = (hex: string) => { const c = new T.Color(hex); return .2126 * c.r + .7152 * c.g + .0722 * c.b < .35; };

let assets: Promise<HTMLImageElement | null> | undefined;
/** The brand's script font and the Balata wordmark. Banners are painted at once without them, then again with them. */
function loadBrandAssets() {
  return assets ??= Promise.all([
    new FontFace("StandScript", "url(/fonts/spectral/Spectral-SemiBoldItalic.ttf)").load().then(face => { document.fonts.add(face); }).catch(() => {}),
    new Promise<HTMLImageElement | null>(done => { const image = new Image(); image.onload = () => done(image); image.onerror = () => done(null); image.src = "/brand/balata.png"; }),
  ]).then(([, image]) => image);
}

/**
 * A strip of logos for a wall "heightM" tall: one logo per slot, Balata and Maroon Masters taking turns when the stand
 * carries both. The picture holds two slots and repeats along the wall.
 */
function logoStrip(widthM: number, heightM: number, background: string, brand: StandBrand, live: () => boolean) {
  const logoM = .45 * Math.min(heightM, 1.7), slots = Math.max(1, Math.round(widthM / (logoM * 10))), slotM = widthM / slots;
  const H = 256, slotPx = Math.min(1024, Math.round(H * slotM / heightM)), canvas = document.createElement("canvas"); canvas.width = slotPx * 2; canvas.height = H;
  const ctx = canvas.getContext("2d")!, texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = 8; texture.wrapS = T.RepeatWrapping; texture.repeat.set(slots / 2, 1);
  const ink = isDark(background) ? STAND_CREAM : STAND_MAROON, logoPx = H * logoM / heightM, room = slotPx * .84, mark = new Path2D(MAROON_M);
  function balata(cx: number, image: HTMLImageElement | null) {
    if (!image) { ctx.font = `700 ${logoPx * 1.15}px "Arial Rounded MT Bold", Arial, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("Balata", cx, H / 2, room); return; }
    // The wordmark fills about 56% of the picture's height: size the picture so the letters come out logo-high.
    let h = logoPx / .56, w = h * image.width / image.height; if (w * .8 > room) { h *= room / (w * .8); w = h * image.width / image.height; }
    const tinted = document.createElement("canvas"); tinted.width = Math.ceil(w); tinted.height = Math.ceil(h);
    const t = tinted.getContext("2d")!; t.drawImage(image, 0, 0, tinted.width, tinted.height); t.globalCompositeOperation = "source-in"; t.fillStyle = ink; t.fillRect(0, 0, tinted.width, tinted.height);
    ctx.drawImage(tinted, cx - w / 2, H / 2 - h / 2);
  }
  function maroonMasters(cx: number, script: string) {
    let size = logoPx * .78, s = logoPx * 1.15 / 182, gap = logoPx * .3, text = 0;
    for (let i = 0; i < 2; i++) { ctx.font = `600 italic ${size}px ${script}`; text = ctx.measureText("Maroon Masters").width; const total = 251 * s + gap + text; if (total <= room) break; const k = room / total; size *= k; s *= k; gap *= k; }
    const left = cx - (251 * s + gap + text) / 2;
    ctx.save(); ctx.translate(left - 80 * s, H / 2 - 99 * s); ctx.scale(s, s); ctx.fill(mark); ctx.restore();
    ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText("Maroon Masters", left + 251 * s + gap, H / 2 + size * .06);
  }
  function draw(image: HTMLImageElement | null, script: string) {
    ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = background; ctx.fillRect(0, 0, canvas.width, H);
    ctx.fillStyle = GOLD; ctx.fillRect(0, 10, canvas.width, 3); ctx.fillRect(0, H - 13, canvas.width, 3);
    ctx.fillStyle = ink;
    [brand === "maroonMasters" ? "m" : "b", brand === "balata" ? "b" : "m"].forEach((which, i) => { const cx = slotPx * (i + .5); if (which === "b") balata(cx, image); else maroonMasters(cx, script); });
    texture.needsUpdate = true;
  }
  draw(null, "Georgia, 'Times New Roman', serif");
  void loadBrandAssets().then(image => { if (live()) { draw(image, document.fonts.check("600 italic 40px StandScript") ? "StandScript" : "Georgia, 'Times New Roman', serif"); lateArtPainted(); } });
  return texture;
}

export function createGrandstand(input: Partial<GrandstandSpec> = {}, groundAt?: (x: number, z: number) => number, lift = 0, spots: StandSpots = {}): GrandstandPart {
  const spec = grandstandSpec(input), d = standDims(spec), bend = standBend(spec), W = d.width, half = W / 2;
  const fit = groundFit(groundAt ? [...standOutline(spec), { x: 0, z: 0 }].map(p => groundAt(p.x, p.z)) : [], lift);
  /** Heights below are counted from the stand's level floor; "base" is where the skirt stops, under the lowest ground. */
  const floor = fit.floor, base = fit.bottom - fit.floor;
  const group = new T.Group(); group.name = `grandstand-${spec.type}`;
  const solid: T.BufferGeometry[] = [], faces: { geometry: T.BufferGeometry; texture: T.Texture }[] = [], paint = new T.Color();
  let alive = true;
  const segments = (w: number) => bend.curved ? Math.max(1, Math.ceil(w / 1.2)) : 1;
  function shape(g: T.BufferGeometry) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const b = bend.at(p.getX(i), p.getZ(i)); p.setXYZ(i, b.x, p.getY(i) + floor, b.z); }
    return g;
  }
  function add(g: T.BufferGeometry, hex: string) {
    const n = g.toNonIndexed(); g.dispose(); n.deleteAttribute("uv"); n.deleteAttribute("normal"); shape(n);
    paint.set(hex); const colors = new Float32Array(n.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) { colors[i] = paint.r; colors[i + 1] = paint.g; colors[i + 2] = paint.b; }
    n.setAttribute("color", new T.BufferAttribute(colors, 3)); solid.push(n);
  }
  /** A box given by its two opposite corners. Long ones are cut into short lengths so they follow a bend. */
  function slab(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, hex: string) {
    if (x1 - x0 < 1e-4 || y1 - y0 < 1e-4 || z1 - z0 < 1e-4) return;
    add(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, segments(x1 - x0), 1, 1).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), hex);
  }
  const up = new T.Vector3(0, 1, 0), turn = new T.Quaternion();
  /** A thin bar from one point to another: rails, posts, flag poles. */
  function bar(a: [number, number, number], b: [number, number, number], hex = ALU, t = .05) {
    const from = new T.Vector3(...a), to = new T.Vector3(...b), length = from.distanceTo(to); if (length < 1e-4) return;
    turn.setFromUnitVectors(up, to.clone().sub(from).normalize());
    const along = Math.abs(to.x - from.x) > Math.abs(to.y - from.y) ? segments(length) : 1;
    add(new T.BoxGeometry(t, length, t, 1, along, 1).applyQuaternion(turn).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), hex);
  }
  /** A post-and-rail fence along the stand at height y: one post about every 1.6 m, a top rail and a middle rail. */
  function fence(x0: number, x1: number, y: number, z: number, hex = ALU) {
    const n = Math.max(1, Math.round((x1 - x0) / 1.6));
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; bar([x, y, z], [x, y + 1.05, z], hex); }
    bar([x0, y + 1.05, z], [x1, y + 1.05, z], hex); bar([x0, y + .55, z], [x1, y + .55, z], hex, .035);
  }
  /** What the sponsor spots show: the stand's own brand unless a sponsor choice was handed in. */
  const shows = spots.sponsor === undefined ? { kind: "brand" as const, brand: spec.brand } : spotPaint(spots.sponsor, spots.sponsors ?? []);
  /** A sponsor spot on a wall, looking out the front. A plain spot is just the wall itself. */
  function face(x0: number, x1: number, y0: number, y1: number, z: number, background: string) {
    if (shows.kind === "none") return;
    const geometry = shape(new T.PlaneGeometry(x1 - x0, y1 - y0, segments(x1 - x0), 1).translate((x0 + x1) / 2, (y0 + y1) / 2, z)); geometry.computeVertexNormals();
    const live = () => alive;
    faces.push({ geometry, texture: shows.kind === "brand" ? logoStrip(x1 - x0, y1 - y0, background, shows.brand, live) : sponsorWallTexture(x1 - x0, y1 - y0, shows.sponsor, background, live) });
  }
  function flagRow(y: number, z: number) {
    const n = Math.max(3, Math.round(W / 3.6)), colors = [STAND_CREAM, STAND_MAROON, GOLD];
    for (let i = 0; i < n; i++) {
      const x = -half + .6 + (W - 2.4) * i / (n - 1);
      bar([x, y, z], [x, y + 3.4, z], WHITE, .06); slab(x + .03, x + 1.08, y + 2.05, y + 3.3, z - .015, z + .015, colors[i % 3]);
    }
  }

  // ---- Seats and the people in them. Each entry is one seat: where it is, and whether the person there is standing.
  const seats: { x: number; y: number; z: number }[] = [], standing: { x: number; y: number; z: number }[] = [], random = standRandom(spec.seed);
  const aisles = standAisles(W);
  function seatRow(y: number, z: number) {
    for (let x = -half + .5; x <= half - .5 + 1e-6; x += .55) if (!aisles.some(a => Math.abs(x - a) < .62)) seats.push({ x, y, z });
  }

  const skirt = spec.skirt, front = d.frontZ, back = d.backZ, wall = d.wallH;
  // The front wall and walkway (the terrace, on a suite), carrying the logos.
  slab(-half, half, base, wall, front - d.walk, front, skirt); slab(-half, half, wall, wall + .03, front - d.walk, front, ALU);
  face(-half, half, 0, wall, front + .012, skirt);
  fence(-half, half, wall, front - .06);
  bar([-half + .04, wall + 1.05, front], [-half + .04, wall + 1.05, front - d.walk]);
  if (!spec.stairs) bar([half - .04, wall + 1.05, front], [half - .04, wall + 1.05, front - d.walk]);
  // The steps up, off the right-hand end.
  if (d.steps) {
    const z0 = front - Math.min(d.walk, 1.3), end = half + d.stairRun, low = wall / (d.steps + 1);
    for (let k = 0; k < d.steps; k++) slab(half + k * .3, half + (k + 1) * .3, base, wall * (d.steps - k) / (d.steps + 1), z0, front, STEP);
    for (const z of [z0 + .04, front - .04]) { bar([half, wall + 1.05, z], [end, low + 1.05, z]); bar([end, low, z], [end, low + 1.05, z]); bar([half + d.stairRun / 2, (wall + low) / 2, z], [half + d.stairRun / 2, (wall + low) / 2 + 1.05, z]); }
  }
  // The seat rows, each a step higher than the one in front.
  const rowsBack = front - d.walk - d.rows * STAND_TREAD;
  for (let i = 0; i < d.rows; i++) {
    const z1 = front - d.walk - i * STAND_TREAD, z0 = z1 - STAND_TREAD, top = wall + (i + 1) * STAND_RISE;
    slab(-half, half, base, top, z0, z1, skirt); slab(-half, half, top, top + .03, z0, z1, ALU);
    for (const a of aisles) slab(a - .5, a + .5, top + .03, top + STAND_RISE / 2, z0, z0 + STAND_TREAD / 2, STEP);
    seatRow(top + .03, z0 + STAND_TREAD / 2 - .08);
    // Side rails that climb with the rows.
    const previous = i ? top - STAND_RISE : wall;
    for (const x of [-half + .04, half - .04]) { bar([x, top, z0 + .4], [x, top + 1.05, z0 + .4]); bar([x, previous + 1.05, i ? z1 + .4 : z1], [x, top + 1.05, z0 + .4]); }
  }

  if (spec.type === "bleacher") {
    const top = d.seatsTop + 1.1;
    slab(-half, half, base, top, back, back + .2, skirt);
    if (d.hasRoof) {
      // A flat white canopy over the back rows, on posts off the back wall.
      const reach = Math.min(d.depth - 1, Math.max(3, d.depth * .6)), n = Math.max(1, Math.round(W / 6));
      slab(-half - .3, half + .3, d.roofY, d.roofY + .16, back - .2, back + reach, WHITE); slab(-half - .3, half + .3, d.roofY - .35, d.roofY, back + reach - .08, back + reach, WHITE);
      for (let i = 0; i <= n; i++) { const x = -half + .1 + (W - .2) * i / n; bar([x, top, back + .1], [x, d.roofY, back + .1], WHITE, .1); }
      for (const x of [-half + .1, half - .1]) { const row = Math.max(0, Math.min(d.rows - 1, Math.floor((front - d.walk - (back + reach - .3)) / STAND_TREAD))); bar([x, wall + (row + 1) * STAND_RISE, back + reach - .3], [x, d.roofY, back + reach - .3], WHITE, .1); }
    }
    if (spec.flags) flagRow(d.hasRoof ? d.roofY + .16 : top, back + .1);
  } else if (spec.type === "pavilion") {
    // The covered deck behind and above the front rows.
    const deck = d.deckY, roof = d.roofY, n = Math.max(1, Math.round(W / 4));
    slab(-half, half, base, deck, back, rowsBack, skirt); slab(-half, half, deck, deck + .03, back, rowsBack, ALU);
    fence(-half, half, deck, rowsBack - .06, WHITE);
    seatRow(deck + .03, rowsBack - 1.05);
    slab(-half, half, deck + .03, deck + STAND_RISE, rowsBack - 2.7, rowsBack - 1.75, STEP); seatRow(deck + STAND_RISE, rowsBack - 2.3);
    slab(-half, half, deck, roof, back, back + .12, WHITE);
    for (const x of [-half, half - .12]) slab(x, x + .12, deck, roof, back, back + 2.3, WHITE);
    for (let i = 0; i <= n; i++) { const x = -half + .08 + (W - .16) * i / n; bar([x, deck, rowsBack - .06], [x, roof, rowsBack - .06], WHITE, .12); }
    slab(-half - .3, half + .3, roof, roof + .18, back - .2, rowsBack + .7, WHITE); slab(-half - .3, half + .3, roof - .45, roof, rowsBack + .62, rowsBack + .7, WHITE);
    if (spec.flags) flagRow(roof + .18, rowsBack + .3);
  } else if (spec.type === "twoDeck") {
    // The two-deck building: on each level a glass-fronted room with a balcony of chairs, a flat grey roof with a
    // sponsor band along its front edge, on a solid base that carries sponsor spots.
    const L = d.level, z = rowsBack, roof = d.roofY, n = Math.max(1, Math.round(W / 5)), band = "#ece9e1";
    slab(-half, half, base, wall, back, z, skirt);
    for (const y of [wall, wall + L]) {
      slab(-half, half, y, y + L, back, z, WHITE);                                    // the room
      slab(-half + .3, half - .3, y + .2, y + L - .7, z, z + .04, GLASS);            // its glass front
      const panes = Math.max(1, Math.round((W - .6) / 2.2));
      for (let i = 0; i <= panes; i++) { const x = -half + .3 + (W - .6) * i / panes; slab(x - .04, x + .04, y + .2, y + L - .7, z, z + .08, WHITE); }
      if (y > wall) { slab(-half, half, y - .14, y, z, front, WHITE); fence(-half, half, y, front - .06, WHITE); for (const x of [-half + .04, half - .04]) bar([x, y + 1.05, front], [x, y + 1.05, z], WHITE); }
      seatRow(y + .03, front - 1.05); seatRow(y + .03, front - 2.0);
      const guests = Math.round(spec.crowd * W * .7);
      for (let i = 0; i < guests; i++) standing.push({ x: -half + .5 + random() * (W - 1), y: y + .03, z: z + .35 + random() * .5 });
    }
    for (let i = 0; i <= n; i++) { const x = -half + .1 + (W - .2) * i / n; bar([x, wall, front - .1], [x, roof, front - .1], WHITE, .16); }
    slab(-half - .5, half + .5, roof, roof + .22, back - .3, front + .7, ROOF_GREY);
    slab(-half - .5, half + .5, roof - .95, roof, front + .58, front + .7, band); face(-half, half, roof - .95, roof, front + .712, band);
    if (d.knuckleW) {
      // The knuckle: a round tower on the left end, a little taller than the roof, that a joined building turns on.
      const r = d.depth / 2 + .5, cx = -half - d.knuckleW / 2, cz = (front + back) / 2;
      const drum = (y0: number, y1: number, radius: number, hex: string) => add(new T.CylinderGeometry(radius, radius, y1 - y0, 20).translate(cx, (y0 + y1) / 2, cz), hex);
      drum(base, wall, r, skirt); drum(wall, roof + .7, r - .15, WHITE);
      for (const y of [wall, wall + L]) drum(y + .5, y + L - .7, r - .1, GLASS);
      drum(roof + .7, roof + .95, r + .35, ROOF_GREY);
    }
    if (spec.flags) flagRow(roof + .22, back + .4);
  } else if (spec.type === "marquee") {
    // The marquee: rows and a deck on a tall skirted base, under a white tent roof on white posts.
    const deck = d.deckY, eave = d.roofY, n = Math.max(1, Math.round(W / 5));
    slab(-half, half, base, deck, back, rowsBack, skirt); slab(-half, half, deck, deck + .03, back, rowsBack, ALU);
    slab(-half, half, deck, eave, back, back + .1, WHITE);                                  // the tent's back wall
    for (const x of [-half, half - .1]) slab(x, x + .1, deck, deck + 1.1, back, rowsBack, WHITE); // low end walls by the deck
    for (let i = 0; i <= n; i++) {
      const x = -half + .1 + (W - .2) * i / n;
      bar([x, wall, front - .12], [x, eave, front - .12], WHITE, .14); bar([x, deck, back + .2], [x, eave, back + .2], WHITE, .14);
    }
    const x0 = -half - .4, x1 = half + .4, z0 = back - .3, z1 = front + .5, zm = (z0 + z1) / 2;
    slab(x0, x1, eave - .42, eave, z1 - .08, z1, WHITE); slab(x0, x1, eave - .42, eave, z0, z0 + .08, WHITE); // the valance, front and back
    if (!spec.peaks) {
      // One long ridge: a thin white sheet raised along its middle, with a white triangle closing each end.
      const sheet = new T.BoxGeometry(x1 - x0, .12, z1 - z0, segments(x1 - x0), 1, 2).translate(0, eave + .06, zm), p = sheet.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + d.ridge * (1 - Math.abs(p.getZ(i) - zm) / ((z1 - z0) / 2)));
      add(sheet, WHITE);
      for (const x of [x0, x1]) {
        const end = new T.BufferGeometry();
        end.setAttribute("position", new T.Float32BufferAttribute([x, eave, z0, x, eave, z1, x, eave + d.ridge + .06, zm], 3)); end.setIndex([0, 1, 2, 2, 1, 0]);
        add(end, WHITE);
      }
    } else {
      // A row of pointed peaks, one about every 7 m, each a four-sided tent top.
      const bays = Math.max(1, Math.round((x1 - x0) / 7)), w = (x1 - x0) / bays;
      for (let j = 0; j < bays; j++) {
        const a = x0 + j * w, b = a + w, top = new T.BufferGeometry();
        top.setAttribute("position", new T.Float32BufferAttribute([a, eave, z0, b, eave, z0, b, eave, z1, a, eave, z1, (a + b) / 2, eave + d.ridge, zm], 3));
        top.setIndex([0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0, 1, 4, 0, 2, 4, 1, 3, 4, 2, 0, 4, 3]);
        add(top, WHITE);
        bar([(a + b) / 2, eave + d.ridge - .1, zm], [(a + b) / 2, eave + d.ridge + .9, zm], WHITE, .07);
      }
    }
    if (spec.flags) flagRow(eave + d.ridge, zm);
    // People on the deck stand behind the seats.
    const count = Math.round(spec.crowd * W * 1.6);
    for (let i = 0; i < count; i++) standing.push({ x: -half + .5 + random() * (W - 1), y: deck + .03, z: back + .5 + random() * (rowsBack - back - 1) });
  } else {
    // The suite: a glass-fronted box behind the terrace, with its own name band above the glass.
    const z = rowsBack, roof = d.roofY, band = isDark(skirt) ? STAND_CREAM : STAND_MAROON;
    slab(-half, half, base, wall, back, z, skirt); slab(-half, half, wall, roof, back, z, WHITE);
    slab(-half + .3, half - .3, wall + .15, wall + 2.45, z, z + .04, GLASS);
    const n = Math.max(1, Math.round((W - .6) / 2));
    for (let i = 0; i <= n; i++) { const x = -half + .3 + (W - .6) * i / n; slab(x - .04, x + .04, wall + .15, wall + 2.45, z, z + .08, WHITE); }
    slab(-half, half, wall + 2.5, roof, z, z + .5, band); face(-half, half, wall + 2.5, roof, z + .512, band);
    slab(-half - .3, half + .3, roof, roof + .18, back - .1, z + .9, WHITE);
    if (spec.flags) flagRow(roof + .18, z + .2);
    // People on the terrace stand at the rail and behind it.
    const count = Math.round(spec.crowd * W * 2.4);
    for (let i = 0; i < count; i++) standing.push({ x: -half + .5 + random() * (W - 1), y: wall + .03, z: front - .45 - random() * (d.walk - 1.1) });
  }

  // ---- Everything solid becomes one mesh.
  const body = mergeGeometries(solid)!; solid.forEach(g => g.dispose()); body.computeVertexNormals();
  const materials: T.Material[] = [], textures: T.Texture[] = [], geometries: T.BufferGeometry[] = [body];
  const structure = new T.MeshStandardMaterial({ vertexColors: true, roughness: .85 }); materials.push(structure);
  const main = new T.Mesh(body, structure); main.castShadow = main.receiveShadow = true; group.add(main);
  for (const f of faces) {
    const material = new T.MeshStandardMaterial({ map: f.texture, roughness: .9, emissive: "#ffffff", emissiveMap: f.texture, emissiveIntensity: .16 }), mesh = new T.Mesh(f.geometry, material);
    mesh.receiveShadow = true; group.add(mesh); materials.push(material); textures.push(f.texture); geometries.push(f.geometry);
  }
  const dummy = new T.Object3D();
  function instanced(geometry: T.BufferGeometry, material: T.MeshStandardMaterial, count: number) {
    const mesh = new T.InstancedMesh(geometry, material, Math.max(1, count)); mesh.count = count; mesh.receiveShadow = true;
    geometries.push(geometry); materials.push(material); group.add(mesh); return mesh;
  }
  function place(mesh: T.InstancedMesh, i: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) {
    const b = bend.at(x, z); dummy.position.set(b.x, y + floor, b.z); dummy.rotation.set(0, -b.angle, 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
  }
  // A fold-down seat: the pan and the back.
  const seatParts = [new T.BoxGeometry(.46, .09, .4).translate(0, .4, 0), new T.BoxGeometry(.46, .5, .07).translate(0, .62, -.22)], seatGeometry = mergeGeometries(seatParts)!; seatParts.forEach(g => g.dispose());
  const seatMesh = instanced(seatGeometry, new T.MeshStandardMaterial({ color: SEAT, roughness: .8 }), seats.length);
  seats.forEach((s, i) => place(seatMesh, i, s.x, s.y, s.z));
  // The crowd: a block for the body and a block for the head, in mixed shirts. Enough to read as people from the fairway.
  const people = [...seats.filter(() => random() < spec.crowd).map(s => ({ ...s, up: false })), ...standing.map(s => ({ ...s, up: true }))];
  // Mixed up, so showing only a share of them (level) thins the whole stand evenly instead of emptying one end.
  for (let i = people.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [people[i], people[j]] = [people[j], people[i]]; }
  const unit = () => new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), plain = () => new T.MeshStandardMaterial({ roughness: .9 });
  const bodies = instanced(unit(), plain(), people.length), heads = instanced(unit(), plain(), people.length);
  people.forEach((p, i) => {
    const tall = p.up ? 1.38 : .58, from = p.up ? 0 : .45, wide = .36 + random() * .08, lean = (random() - .5) * .08;
    place(bodies, i, p.x + lean, p.y + from, p.z + (p.up ? 0 : .04), wide, tall, .26);
    place(heads, i, p.x + lean, p.y + from + tall + .02, p.z + (p.up ? 0 : .05), .2, .22, .21);
    bodies.setColorAt(i, paint.set(SHIRTS[Math.floor(random() * SHIRTS.length)])); heads.setColorAt(i, paint.set(SKIN[Math.floor(random() * SKIN.length)]));
  });
  for (const mesh of [seatMesh, bodies, heads]) { mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; mesh.computeBoundingSphere(); }

  const triangles = body.attributes.position.count / 3 + faces.reduce((n, f) => n + (f.geometry.index?.count ?? 0) / 3, 0) + seats.length * 24 + people.length * 24;
  return {
    group, info: { seats: seats.length, people: people.length, triangles },
    level(share) { const n = Math.round(people.length * Math.max(0, Math.min(1, share))); bodies.count = n; heads.count = n; },
    dispose() { alive = false; for (const mesh of [seatMesh, bodies, heads]) mesh.dispose(); geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); textures.forEach(t => t.dispose()); group.clear(); },
  };
}

/**
 * Stands a grandstand on the course: at a spot, turned to face a way, levelled on whatever ground is there.
 * "yaw" turns it clockwise seen from above, the same as every other tournament structure. "lift" raises it (or sinks
 * it, below zero) by that many meters from where it settles by itself.
 */
export function placeGrandstand(input: Partial<GrandstandSpec>, at: { x: number; z: number }, yaw: number, heightAt: (x: number, z: number) => number, lift = 0, spots: StandSpots = {}): GrandstandPart {
  const spec = grandstandSpec(input), cos = Math.cos(yaw), sin = Math.sin(yaw), here = heightAt(at.x, at.z), s = spec.scale;
  const part = createGrandstand(spec, (lx, lz) => (heightAt(at.x + (lx * cos + lz * sin) * s, at.z + (-lx * sin + lz * cos) * s) - here) / s, lift / s, spots);
  part.group.position.set(at.x, here, at.z); part.group.rotation.y = yaw; part.group.scale.setScalar(s);
  return part;
}
