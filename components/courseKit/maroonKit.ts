import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { CourseView } from "@/lib/platform/golfGps/courseMap/courseView";
import { boundsOf, inPolygon, type KitModel, type XY } from "@/lib/courseKit/model";
import type { HeightAt } from "@/lib/courseKit/terrain";

/**
 * ROUGH LOOK TEST (2026-12-18), not the finished Maroon Masters kit: nothing here is saved, placed by hand, or
 * switchable. It only stands the two new objects on every tee so the owner can judge shape, size, color and lettering:
 *  - a silver Kyle Field tee marker, a pair on every tee box
 *  - a white yardage sign beside each hole's back tee: hole number, "Maroon Masters", yards and par
 * Original shapes, in meters.
 */

/** One size knob each, for tuning by eye. */
const MARKER_SCALE = 1, SIGN_SCALE = 1;
const MAROON = "#500001", WHITE = "#ffffff", POST_WHITE = "#fbfaf6";
/** The sign face: hole tab, round badge, yardage tab, drawn on one canvas (sharp enough to read up close). */
const FACE_W = .56, FACE_H = 1.04, FACE_PX_W = 1024, FACE_PX_H = Math.round(1024 * 1.04 / .56);
/** The round "Maroon Masters" badge: how wide it is, and how far its middle sits below the top of the face. */
const BADGE = .54, BADGE_DROP = .47, TAB_TOP = { w: .34, h: .26 }, TAB_BOTTOM = { w: .46, h: .36 };

function roundedRect(path: T.Path, hx: number, hy: number, r: number) {
  path.moveTo(-hx + r, -hy); path.lineTo(hx - r, -hy); path.absarc(hx - r, -hy + r, r, -Math.PI / 2, 0, false);
  path.lineTo(hx, hy - r); path.absarc(hx - r, hy - r, r, 0, Math.PI / 2, false);
  path.lineTo(-hx + r, hy); path.absarc(-hx + r, hy - r, r, Math.PI / 2, Math.PI, false);
  path.lineTo(-hx, -hy + r); path.absarc(-hx + r, -hy + r, r, Math.PI, Math.PI * 1.5, false);
  return path;
}

/**
 * A little Kyle Field, long side along local x, shaped from the real stadium: a fully closed bowl of three steep decks
 * around the field, taller down both sidelines, a flat canopy roof over each sideline, a columned outer wall, and a
 * tower at each corner. About 0.6 m long and 0.2 m tall.
 */
function kyleFieldGeometry() {
  const parts: T.BufferGeometry[] = [];
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, tilt = 0) => parts.push(new T.BoxGeometry(w, h, d).rotateX(tilt).translate(x, y + h / 2, z).toNonIndexed());
  const ring = (hx: number, hz: number, r: number, thick: number, from: number, to: number) => {
    const shape = roundedRect(new T.Shape(), hx + thick, hz + thick, r + thick) as T.Shape; shape.holes.push(roundedRect(new T.Path(), hx, hz, r));
    parts.push(new T.ExtrudeGeometry(shape, { depth: to - from, bevelEnabled: false, curveSegments: 8 }).rotateX(-Math.PI / 2).translate(0, from, 0).toNonIndexed());
  };
  const PLINTH = .04, FIELD_X = .15, FIELD_Z = .075, RUN = .012;
  parts.push(new T.ExtrudeGeometry(roundedRect(new T.Shape(), .305, .28, .03) as T.Shape, { depth: PLINTH, bevelEnabled: false, curveSegments: 6 }).rotateX(-Math.PI / 2).toNonIndexed());
  // Three decks of three rows, all the way around. Each deck is steeper than the one below, with a wall between decks.
  let top = PLINTH + .006, step = 0;
  for (const [rise, wall] of [[.005, 0], [.008, .005], [.011, .006]]) {
    top += wall;
    for (let row = 0; row < 3; row++, step++) { top += rise; ring(FIELD_X + step * RUN, FIELD_Z + step * RUN, .02 + step * RUN, RUN, PLINTH, top); }
  }
  const edgeX = FIELD_X + 9 * RUN, edgeZ = FIELD_Z + 9 * RUN, rim = top;
  // The outer wall, a touch above the last row.
  ring(edgeX, edgeZ, .02 + 9 * RUN, .016, PLINTH, rim + .008);
  const wallX = edgeX + .016, wallZ = edgeZ + .016;
  // Both sidelines climb higher: three more rows behind the bowl, a back wall, and the flat canopy roof reaching in over them.
  const LONG = .38, upper = rim + .012, ROW = .011;
  for (const side of [-1, 1]) {
    for (let row = 0; row < 3; row++) box(LONG, upper + (row + 1) * ROW - PLINTH, .013, 0, PLINTH, side * (wallZ + .0065 + row * .013));
    const back = wallZ + .039, peak = upper + 3 * ROW;
    box(LONG + .02, peak + .03 - PLINTH, .012, 0, PLINTH, side * (back + .006));
    // Roof posts, then the roof itself, tipped up a little toward the field.
    for (let i = -4; i <= 4; i++) box(.005, .032, .005, i * LONG / 8.4, peak, side * (back - .004));
    box(LONG + .05, .006, .1, 0, peak + .036, side * (back - .034), side * .1);
    // Tall columns down the outside wall.
    for (let i = -5; i <= 5; i++) box(.009, peak + .018 - PLINTH, .006, i * LONG / 10.6, PLINTH, side * (back + .015));
  }
  // Columns on both end walls, and a tower at each corner.
  for (const end of [-1, 1]) for (let i = -3; i <= 3; i++) box(.006, rim - PLINTH, .009, end * (wallX + .003), PLINTH, i * .034);
  for (const cx of [-1, 1]) for (const cz of [-1, 1]) { box(.05, upper + .02 - PLINTH, .05, cx * (LONG / 2 + .035), PLINTH, cz * (wallZ + .012)); box(.058, .008, .058, cx * (LONG / 2 + .035), upper + .02, cz * (wallZ + .012)); }
  // The field: yard lines and both end zones, raised a hair so they catch the light.
  for (let i = -5; i <= 5; i++) box(.003, .003, FIELD_Z * 1.7, i * .022, PLINTH + .006, 0);
  for (const end of [-1, 1]) box(.022, .004, FIELD_Z * 1.7, end * (FIELD_X - .017), PLINTH + .006, 0);
  box(FIELD_X * 2, .006, FIELD_Z * 2, 0, PLINTH, 0);
  const merged = mergeGeometries(parts.map(g => { g.deleteAttribute("uv"); return g; }))!;
  parts.forEach(g => g.dispose());
  return merged;
}

/** The sign's solid parts in one piece: white post and crossbar, maroon backing for the face. Post stands at the origin, face looks down +z. */
function signBodyGeometry() {
  const parts: T.BufferGeometry[] = [];
  const tint = (g: T.BufferGeometry, color: string) => {
    const n = g.toNonIndexed(), c = new T.Color(color), colors = new Float32Array(n.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) { colors[i] = c.r; colors[i + 1] = c.g; colors[i + 2] = c.b; }
    n.setAttribute("color", new T.BufferAttribute(colors, 3)); n.deleteAttribute("uv"); parts.push(n);
  };
  tint(new T.BoxGeometry(.1, 2.3, .1).translate(0, 1.15, 0), POST_WHITE);
  tint(new T.BoxGeometry(.13, .03, .13).translate(0, 2.315, 0), POST_WHITE);
  tint(new T.BoxGeometry(1.1, .09, .06).translate(.3, 1.8, 0), POST_WHITE);
  const { x, y, z } = FACE_CENTER;
  tint(new T.BoxGeometry(TAB_TOP.w, TAB_TOP.h, .04).translate(x, y + FACE_H / 2 - TAB_TOP.h / 2, z), MAROON);
  tint(new T.BoxGeometry(TAB_BOTTOM.w, TAB_BOTTOM.h, .04).translate(x, y - FACE_H / 2 + TAB_BOTTOM.h / 2, z), MAROON);
  tint(new T.CylinderGeometry(BADGE / 2, BADGE / 2, .04, 64).rotateX(Math.PI / 2).translate(x, y + FACE_H / 2 - BADGE_DROP, z), MAROON);
  const merged = mergeGeometries(parts)!; parts.forEach(g => g.dispose());
  return merged;
}
const FACE_CENTER = { x: .35, y: 1.5, z: .055 };

let fonts: Promise<void> | undefined;
/** Spectral, the brand's font: the italic for "Maroon Masters", the bold for the numbers. */
function loadSignFonts() {
  return fonts ??= Promise.all([
    new FontFace("MaroonKitScript", "url(/fonts/spectral/Spectral-SemiBoldItalic.ttf)").load(),
    new FontFace("MaroonKitBold", "url(/fonts/spectral/Spectral-Bold.ttf)").load(),
  ]).then(faces => { faces.forEach(face => document.fonts.add(face)); }).catch(() => { fonts = undefined; });
}

/** One hole's sign face. Drawn at once with stand-in fonts, then again when the brand fonts have loaded. */
function signFace(hole: number, yards: number | undefined, par: number, sharpness: number) {
  const canvas = document.createElement("canvas"); canvas.width = FACE_PX_W; canvas.height = FACE_PX_H;
  const ctx = canvas.getContext("2d")!, texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = sharpness;
  /** Pixels per meter, so every size below is a real size on the sign. */
  const m = FACE_PX_W / FACE_W, w = FACE_PX_W, mid = w / 2;
  function draw(script: string, bold: string) {
    ctx.clearRect(0, 0, w, FACE_PX_H);
    const top = { w: TAB_TOP.w * m, h: TAB_TOP.h * m }, bottom = { w: TAB_BOTTOM.w * m, h: TAB_BOTTOM.h * m }, badgeY = BADGE_DROP * m, r = BADGE / 2 * m - 2;
    ctx.fillStyle = MAROON;
    ctx.beginPath(); ctx.roundRect(mid - top.w / 2, 0, top.w, top.h, .012 * m); ctx.fill();
    ctx.beginPath(); ctx.roundRect(mid - bottom.w / 2, FACE_PX_H - bottom.h, bottom.w, bottom.h, .012 * m); ctx.fill();
    ctx.beginPath(); ctx.arc(mid, badgeY, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = WHITE; ctx.beginPath(); ctx.arc(mid, badgeY, r - .02 * m, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = MAROON; ctx.lineWidth = .005 * m; ctx.beginPath(); ctx.arc(mid, badgeY, r - .036 * m, 0, Math.PI * 2); ctx.stroke();
    // The hole number, in the tab above the badge.
    ctx.fillStyle = WHITE; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.font = `700 ${.19 * m}px ${bold}`; ctx.fillText(String(hole), mid, .17 * m);
    // "Maroon" over "Masters", stepped the same way as on the flag.
    ctx.fillStyle = MAROON; ctx.textAlign = "left";
    let size = .15 * m, step = 0, upper = 0, lower = 0; const room = (r - .062 * m) * 2;
    for (let i = 0; i < 12; i++) {
      ctx.font = `600 italic ${size}px ${script}`;
      step = ctx.measureText("Ma").width; upper = ctx.measureText("Maroon").width; lower = step + ctx.measureText("Masters").width;
      if (Math.max(upper, lower) <= room) break; size *= room / Math.max(upper, lower);
    }
    const left = mid - Math.max(upper, lower) / 2;
    ctx.fillText("Maroon", left, badgeY - size * .08); ctx.fillText("Masters", left + step, badgeY + size * .8);
    // Yards and par, in the tab below.
    ctx.fillStyle = WHITE; ctx.textAlign = "center";
    ctx.font = `700 ${.115 * m}px ${bold}`; ctx.fillText(yards ? `${yards} YDS` : "— YDS", mid, FACE_PX_H - bottom.h + .2 * m, bottom.w - .04 * m);
    ctx.fillText(`PAR ${par}`, mid, FACE_PX_H - bottom.h + .32 * m, bottom.w - .04 * m);
    texture.needsUpdate = true;
  }
  draw("Georgia, 'Times New Roman', serif", "Georgia, 'Times New Roman', serif");
  void loadSignFonts().then(() => { if (document.fonts.check("600 italic 40px MaroonKitScript") && document.fonts.check("700 40px MaroonKitBold")) draw("MaroonKitScript", "MaroonKitBold"); });
  return texture;
}

type Marker = XY & { yaw: number };
type Sign = XY & { yaw: number; hole: number; yards?: number; par: number };

/** Where things stand: a pair of markers across every tee box, and one sign beside each hole's back tee. */
function layout(view: CourseView, model: KitModel) {
  const markers: Marker[] = [], signs: Sign[] = [], seen = new Set<string>();
  const solid = model.polygons.filter(p => ["tee", "green", "bunker", "water", "fairway"].includes(p.feature.kind));
  for (const h of view.holes) {
    const lineFeature = h.features.find(f => f.kind === "hole_line" && f.geometry.type === "LineString");
    const line = lineFeature?.geometry.type === "LineString" ? lineFeature.geometry.coordinates.map(model.project) : [];
    if (line.length < 2) continue;
    const pin = line[line.length - 1];
    let back: { center: XY; dir: XY; side: XY; half: number; far: number } | null = null;
    for (const f of h.features) {
      if (f.kind !== "tee" || seen.has(f.id)) continue;
      const part = model.polygons.find(p => p.feature.id === f.id); if (!part) continue;
      seen.add(f.id);
      const b = boundsOf(part.rings[0]), center = { x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2 };
      // Play runs from this tee toward the first turn of the hole (or the green on a straight hole).
      const aim = line[1], dx = aim.x - center.x, dz = aim.z - center.z, length = Math.hypot(dx, dz) || 1, dir = { x: dx / length, z: dz / length }, side = { x: -dir.z, z: dir.x };
      // Half the width of the box across the line of play, found by walking out from the middle.
      let half = 0; while (half < 12 && inPolygon({ x: center.x + side.x * (half + .25), z: center.z + side.z * (half + .25) }, part.rings) && inPolygon({ x: center.x - side.x * (half + .25), z: center.z - side.z * (half + .25) }, part.rings)) half += .25;
      const out = Math.max(1, Math.min(half - .7, 4)), yaw = Math.atan2(-dir.z, dir.x);
      for (const s of [-1, 1]) markers.push({ x: center.x + side.x * out * s, z: center.z + side.z * out * s, yaw });
      const far = Math.hypot(pin.x - center.x, pin.z - center.z);
      if (!back || far > back.far) back = { center, dir, side, half, far };
    }
    if (!back) continue;
    // Beside the back tee and a step behind its middle, on whichever side is open ground, turned to face players walking up.
    const { center, dir, side, half } = back;
    const spots = [-1, 1].map(s => ({ x: center.x + side.x * (half + 2.6) * s - dir.x * 1.5, z: center.z + side.z * (half + 2.6) * s - dir.z * 1.5 }));
    const spot = spots.find(p => !solid.some(o => inPolygon(p, o.rings))) ?? spots[0];
    const lookX = center.x - dir.x * 14 - spot.x, lookZ = center.z - dir.z * 14 - spot.z;
    signs.push({ ...spot, yaw: Math.atan2(lookX, lookZ), hole: h.number, par: h.par, yards: h.tees.reduce<number | undefined>((most, t) => t.yardage && (!most || t.yardage > most) ? t.yardage : most, undefined) });
  }
  return { markers, signs };
}

export function createMaroonKit(view: CourseView, model: KitModel, surfaceAt: HeightAt, renderer: T.WebGLRenderer) {
  const group = new T.Group(); group.name = "maroonKit";
  const { markers, signs } = layout(view, model);
  // Silver needs something to reflect: a soft studio room, used by this one material only.
  const pmrem = new T.PMREMGenerator(renderer), room = new RoomEnvironment(), reflection = pmrem.fromScene(room, .04).texture; pmrem.dispose();
  room.traverse(o => { if (o instanceof T.Mesh) { o.geometry.dispose(); (o.material as T.Material).dispose(); } });
  const silver = new T.MeshStandardMaterial({ color: "#b4bac3", metalness: 1, roughness: .2, envMap: reflection, envMapIntensity: 1.1 });
  const bodyMaterial = new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, emissive: "#ffffff", emissiveIntensity: .2 });
  const stadiums = new T.InstancedMesh(kyleFieldGeometry(), silver, Math.max(1, markers.length)); stadiums.count = markers.length;
  const bodies = new T.InstancedMesh(signBodyGeometry(), bodyMaterial, Math.max(1, signs.length)); bodies.count = signs.length;
  stadiums.castShadow = bodies.castShadow = true; stadiums.receiveShadow = true;
  const faceGeometry = new T.PlaneGeometry(FACE_W, FACE_H), textures: T.Texture[] = [reflection], materials: T.Material[] = [silver, bodyMaterial];
  const sharpness = renderer.capabilities.getMaxAnisotropy();
  const faces = signs.map(sign => {
    const texture = signFace(sign.hole, sign.yards, sign.par, sharpness), holder = new T.Group();
    const material = new T.MeshStandardMaterial({ map: texture, emissive: "#ffffff", emissiveMap: texture, emissiveIntensity: .6, roughness: .8, alphaTest: .5 });
    const front = new T.Mesh(faceGeometry, material), rear = new T.Mesh(faceGeometry, material);
    front.position.set(FACE_CENTER.x, FACE_CENTER.y, FACE_CENTER.z + .022); rear.position.set(FACE_CENTER.x, FACE_CENTER.y, FACE_CENTER.z - .022); rear.rotation.y = Math.PI;
    holder.add(front, rear); group.add(holder); textures.push(texture); materials.push(material);
    return holder;
  });
  const dummy = new T.Object3D();
  function settle(surface: HeightAt) {
    markers.forEach((m, i) => { dummy.position.set(m.x, surface(m.x, m.z), m.z); dummy.rotation.set(0, m.yaw, 0); dummy.scale.setScalar(MARKER_SCALE); dummy.updateMatrix(); stadiums.setMatrixAt(i, dummy.matrix); });
    signs.forEach((s, i) => {
      dummy.position.set(s.x, surface(s.x, s.z) - .05, s.z); dummy.rotation.set(0, s.yaw, 0); dummy.scale.setScalar(SIGN_SCALE); dummy.updateMatrix(); bodies.setMatrixAt(i, dummy.matrix);
      faces[i].position.copy(dummy.position); faces[i].rotation.copy(dummy.rotation); faces[i].scale.copy(dummy.scale);
    });
    for (const mesh of [stadiums, bodies]) { mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); }
  }
  settle(surfaceAt);
  group.add(stadiums, bodies);
  return { group, materials, textures, counts: { markers: markers.length, signs: signs.length }, spots: { markers, signs }, setGround: settle };
}
