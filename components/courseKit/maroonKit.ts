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
const MAROON = "#500001", CREAM = "#fffaf0", POST_WHITE = "#f7f4ec";
/** The sign face: hole tab, oval, yardage tab, drawn on one canvas. */
const FACE_W = .62, FACE_H = 1.24, FACE_PX_W = 512, FACE_PX_H = 1024;

function roundedRect(path: T.Path, hx: number, hy: number, r: number) {
  path.moveTo(-hx + r, -hy); path.lineTo(hx - r, -hy); path.absarc(hx - r, -hy + r, r, -Math.PI / 2, 0, false);
  path.lineTo(hx, hy - r); path.absarc(hx - r, hy - r, r, 0, Math.PI / 2, false);
  path.lineTo(-hx + r, hy); path.absarc(-hx + r, hy - r, r, Math.PI / 2, Math.PI, false);
  path.lineTo(-hx, -hy + r); path.absarc(-hx + r, -hy + r, r, Math.PI, Math.PI * 1.5, false);
  return path;
}

/**
 * A little Kyle Field, long side along local x: a stepped seating bowl around the field, the towering decks down both
 * sidelines, a tall closed south end, and the lower north end with its scoreboard. About 0.64 m long and 0.3 m tall.
 */
function kyleFieldGeometry() {
  const parts: T.BufferGeometry[] = [];
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) => parts.push(new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z).toNonIndexed());
  const PLINTH = .05, STEP = .022, RISE = .022;
  // The plinth, as a rounded slab.
  const slab = new T.ExtrudeGeometry(roundedRect(new T.Shape(), .33, .265, .05) as T.Shape, { depth: PLINTH, bevelEnabled: false, curveSegments: 6 });
  parts.push(slab.rotateX(-Math.PI / 2).toNonIndexed());
  // The bowl: four rings of seats, each one further out and higher.
  for (let k = 0; k < 4; k++) {
    const shape = roundedRect(new T.Shape(), .16 + (k + 1) * STEP, .09 + (k + 1) * STEP, .03 + (k + 1) * STEP) as T.Shape;
    shape.holes.push(roundedRect(new T.Path(), .16 + k * STEP, .09 + k * STEP, .03 + k * STEP));
    parts.push(new T.ExtrudeGeometry(shape, { depth: (k + 1) * RISE, bevelEnabled: false, curveSegments: 6 }).rotateX(-Math.PI / 2).translate(0, PLINTH, 0).toNonIndexed());
  }
  const rim = PLINTH + 4 * RISE, edgeZ = .09 + 4 * STEP, edgeX = .16 + 4 * STEP;
  // Both sidelines: three more decks, stepping up and back.
  for (const side of [-1, 1]) for (let k = 0; k < 3; k++) box(.4, (k + 1) * .034, .026, 0, rim, side * (edgeZ + .013 + k * .026));
  // The south end zone: two tall decks. The north end: one low deck and the scoreboard above it.
  for (let k = 0; k < 2; k++) box(.026, (k + 1) * .03, .2, edgeX + .013 + k * .026, rim, 0);
  box(.026, .02, .2, -(edgeX + .013), rim, 0);
  box(.012, .075, .15, -(edgeX + .045), rim + .03, 0); box(.012, .03, .012, -(edgeX + .045), rim, -.05); box(.012, .03, .012, -(edgeX + .045), rim, .05);
  // Yard lines pressed into the field, so the middle reads as a football field and not a tray.
  for (let i = -4; i <= 4; i++) box(.004, .004, .15, i * .03, PLINTH, 0);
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
  tint(new T.BoxGeometry(.34, .26, .04).translate(x, y + FACE_H / 2 - .13, z), MAROON);
  tint(new T.BoxGeometry(.46, .36, .04).translate(x, y - FACE_H / 2 + .18, z), MAROON);
  tint(new T.CylinderGeometry(.5, .5, .04, 40).rotateX(Math.PI / 2).scale(FACE_W, .74, 1).translate(x, y + FACE_H / 2 - .2 - .37, z), MAROON);
  const merged = mergeGeometries(parts)!; parts.forEach(g => g.dispose());
  return merged;
}
const FACE_CENTER = { x: .38, y: 1.4, z: .055 };

let fonts: Promise<void> | undefined;
/** Spectral, the brand's font: the italic for "Maroon Masters", the bold for the numbers. */
function loadSignFonts() {
  return fonts ??= Promise.all([
    new FontFace("MaroonKitScript", "url(/fonts/spectral/Spectral-SemiBoldItalic.ttf)").load(),
    new FontFace("MaroonKitBold", "url(/fonts/spectral/Spectral-Bold.ttf)").load(),
  ]).then(faces => { faces.forEach(face => document.fonts.add(face)); }).catch(() => { fonts = undefined; });
}

/** One hole's sign face. Drawn at once with stand-in fonts, then again when the brand fonts have loaded. */
function signFace(hole: number, yards: number | undefined, par: number) {
  const canvas = document.createElement("canvas"); canvas.width = FACE_PX_W; canvas.height = FACE_PX_H;
  const ctx = canvas.getContext("2d")!, texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = 8;
  const perM = FACE_PX_H / FACE_H, w = FACE_PX_W, mid = w / 2;
  function draw(script: string, bold: string) {
    ctx.clearRect(0, 0, w, FACE_PX_H);
    const tabTop = { w: .34 * perM, h: .26 * perM }, tabBottom = { w: .46 * perM, h: .36 * perM }, ovalY = (.2 + .37) * perM, rx = w / 2 - 2, ry = .37 * perM;
    ctx.fillStyle = MAROON;
    ctx.beginPath(); ctx.roundRect(mid - tabTop.w / 2, 0, tabTop.w, tabTop.h, 14); ctx.fill();
    ctx.beginPath(); ctx.roundRect(mid - tabBottom.w / 2, FACE_PX_H - tabBottom.h, tabBottom.w, tabBottom.h, 14); ctx.fill();
    ctx.beginPath(); ctx.ellipse(mid, ovalY, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = CREAM; ctx.beginPath(); ctx.ellipse(mid, ovalY, rx - 18, ry - 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = MAROON; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(mid, ovalY, rx - 34, ry - 34, 0, 0, Math.PI * 2); ctx.stroke();
    // The hole number, in the tab above the oval.
    ctx.fillStyle = CREAM; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.font = `700 132px ${bold}`; ctx.fillText(String(hole), mid, 126);
    // "Maroon" over "Masters", stepped the same way as on the flag.
    ctx.fillStyle = MAROON; ctx.textAlign = "left";
    let size = 118, step = 0, top = 0, bottom = 0; const room = (rx - 60) * 2;
    for (let i = 0; i < 12; i++) {
      ctx.font = `600 italic ${size}px ${script}`;
      step = ctx.measureText("Ma").width; top = ctx.measureText("Maroon").width; bottom = step + ctx.measureText("Masters").width;
      if (Math.max(top, bottom) <= room) break; size *= room / Math.max(top, bottom);
    }
    const left = mid - Math.max(top, bottom) / 2;
    ctx.fillText("Maroon", left, ovalY - size * .08); ctx.fillText("Masters", left + step, ovalY + size * .8);
    // Yards and par, in the tab below.
    ctx.fillStyle = CREAM; ctx.textAlign = "center";
    ctx.font = `700 84px ${bold}`; ctx.fillText(yards ? `${yards} YDS` : "— YDS", mid, FACE_PX_H - tabBottom.h + 150, tabBottom.w - 30);
    ctx.fillText(`PAR ${par}`, mid, FACE_PX_H - tabBottom.h + 248, tabBottom.w - 30);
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
  const bodyMaterial = new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, emissive: "#ffffff", emissiveIntensity: .06 });
  const stadiums = new T.InstancedMesh(kyleFieldGeometry(), silver, Math.max(1, markers.length)); stadiums.count = markers.length;
  const bodies = new T.InstancedMesh(signBodyGeometry(), bodyMaterial, Math.max(1, signs.length)); bodies.count = signs.length;
  stadiums.castShadow = bodies.castShadow = true; stadiums.receiveShadow = true;
  const faceGeometry = new T.PlaneGeometry(FACE_W, FACE_H), textures: T.Texture[] = [reflection], materials: T.Material[] = [silver, bodyMaterial];
  const faces = signs.map(sign => {
    const texture = signFace(sign.hole, sign.yards, sign.par), holder = new T.Group();
    const material = new T.MeshStandardMaterial({ map: texture, emissive: "#ffffff", emissiveMap: texture, emissiveIntensity: .28, roughness: .8, alphaTest: .5 });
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
