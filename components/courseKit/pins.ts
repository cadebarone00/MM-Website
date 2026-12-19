import * as T from "three";
import type { XY } from "@/lib/courseKit/model";
import { flatGround, type HeightAt } from "@/lib/courseKit/terrain";
import type { CourseLook } from "@/lib/courseKit/surfaces";

/**
 * In meters. A real flagstick is 2.13 m with a 0.5 m flag; at true size it vanishes from the fairway, so the stick and
 * flag are drawn about a quarter bigger, the way a broadcast shows them. The stick narrows to its true width where it
 * enters the cup. The cup is true size: 4.25 in across, 4 in deep.
 */
const STICK_HEIGHT = 2.6, STICK_TOP_RADIUS = .018, STICK_FOOT_RADIUS = .0095, FLAG_WIDTH = .8, FLAG_HEIGHT = .52, CUP_RADIUS = .054, CUP_DEPTH = .1;
/** The opening's mark sits this far above the green, and reads the green's slope this far to each side. */
const OPENING_LIFT = .02, REACH = .5;
/** Where the sun sits in the scene (see the renderer's light), flattened to the ground: the side of the cup it lights. */
const SUN = new T.Vector2(-170, 130).normalize();

let scriptFont: Promise<void> | undefined;
/** Spectral SemiBold Italic, the brand's own italic, for the flag lettering. */
function loadFlagFont() {
  return scriptFont ??= new FontFace("CourseKitFlagScript", "url(/fonts/spectral/Spectral-SemiBoldItalic.ttf)").load().then(face => { document.fonts.add(face); }).catch(() => { scriptFont = undefined; });
}

/**
 * The Maroon Masters flag (owner's design, 2026-12-18): maroon #500001 cloth, a white border set in from the edge so a
 * band of maroon shows outside it, and "Maroon" with "Masters" beneath it, starting under the gap between the a and the r.
 * Drawn at once with a stand-in italic, then again as soon as the brand italic has loaded.
 */
function maroonMastersFlag() {
  const canvas = document.createElement("canvas"); canvas.width = 768; canvas.height = Math.round(768 * FLAG_HEIGHT / FLAG_WIDTH);
  const ctx = canvas.getContext("2d")!, texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = 8;
  function draw(family: string) {
    const w = canvas.width, h = canvas.height, inset = h * .085;
    ctx.fillStyle = "#500001"; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#fffaf0"; ctx.lineWidth = h * .022; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.roundRect(inset, inset, w - inset * 2, h - inset * 2, h * .05); ctx.stroke();
    // Fit the two stacked words inside the border: "Masters" starts under the gap between the a and the r of "Maroon".
    const room = w - inset * 2 - h * .16; let size = h * .36, step = 0, top = 0, bottom = 0;
    for (let i = 0; i < 12; i++) {
      ctx.font = `600 italic ${size}px ${family}`;
      step = ctx.measureText("Ma").width; top = ctx.measureText("Maroon").width; bottom = step + ctx.measureText("Masters").width;
      if (Math.max(top, bottom) <= room) break; size *= room / Math.max(top, bottom);
    }
    const left = (w - Math.max(top, bottom)) / 2;
    ctx.fillStyle = "#fffaf0"; ctx.textBaseline = "alphabetic";
    ctx.fillText("Maroon", left, h * .5 - size * .06); ctx.fillText("Masters", left + step, h * .5 + size * .78);
    texture.needsUpdate = true;
  }
  draw("Georgia, 'Times New Roman', serif");
  void loadFlagFont().then(() => { if (document.fonts.check("600 italic 40px CourseKitFlagScript")) draw("CourseKitFlagScript"); });
  return { texture };
}

/**
 * A flagstick, flag and cup on each green. Original shapes; one draw call per part for the whole course.
 *
 * The cup is a real hole you can look down into, flush with the green, painted white inside. The green itself is not
 * cut: the opening is marked on screen wherever it is actually visible, and the inside of the cup is then drawn only
 * within that mark, over the grass. So it works the same on flat ground and on real ground, and anything in front of
 * the hole (a tree, a mound) still hides it.
 *
 * `surfaceAt` is the height of the top of the putting surface at a spot.
 */
export function createPins(spots: XY[], surfaceAt: HeightAt = flatGround, flag: CourseLook["flag"] = "plain") {
  const group = new T.Group(); group.name = "pins";
  const stickMaterial = new T.MeshStandardMaterial({ color: "#f4efe2", roughness: .6, emissive: "#f4efe2", emissiveIntensity: .32 });   // a white stick, even on its shaded side
  // The flag is two faces, so its lettering reads the right way round from both sides. A little self-glow keeps it bright against a sunlit green.
  const art = flag === "maroonMasters" ? maroonMastersFlag() : null;
  const cloth = art ? { map: art.texture, emissive: "#ffffff", emissiveMap: art.texture, emissiveIntensity: .3 } : { color: "#f6f1e3", emissive: "#f6f1e3", emissiveIntensity: .18 };
  const flagMaterial = new T.MeshStandardMaterial({ ...cloth, roughness: .85 }), flagBackMaterial = new T.MeshStandardMaterial({ ...cloth, roughness: .85, side: T.BackSide });
  // Marks the opening (stencil bit 2) without drawing anything. Depth-tested, so it only marks where the hole can be seen.
  const openingMaterial = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: 2, stencilWriteMask: 2, stencilFunc: T.AlwaysStencilFunc, stencilZPass: T.ReplaceStencilOp, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  // Drawn only inside the mark, ignoring the grass that is physically in front of it.
  const inside = { vertexColors: true, depthTest: false, depthWrite: false, stencilWrite: true, stencilRef: 2, stencilFuncMask: 2, stencilWriteMask: 0, stencilFunc: T.EqualStencilFunc } as const;
  const floorMaterial = new T.MeshBasicMaterial({ ...inside }), wallMaterial = new T.MeshBasicMaterial({ ...inside, side: T.BackSide }), footMaterial = new T.MeshBasicMaterial({ ...inside });
  const count = Math.max(1, spots.length);

  const stickGeometry = new T.CylinderGeometry(STICK_TOP_RADIUS, STICK_FOOT_RADIUS, STICK_HEIGHT, 8); stickGeometry.translate(0, STICK_HEIGHT / 2, 0);
  // The flag hangs from the stick: its hoist edge sits on the stick so it can swing around it.
  const flagGeometry = new T.PlaneGeometry(FLAG_WIDTH, FLAG_HEIGHT, 6, 1); flagGeometry.translate(FLAG_WIDTH / 2 + STICK_TOP_RADIUS, STICK_HEIGHT - FLAG_HEIGHT / 2 - .03, 0);
  const flagBackGeometry = flagGeometry.clone(), backUv = flagBackGeometry.attributes.uv; for (let i = 0; i < backUv.count; i++) backUv.setX(i, 1 - backUv.getX(i));
  const openingGeometry = new T.CircleGeometry(CUP_RADIUS, 32); openingGeometry.rotateX(-Math.PI / 2);
  const paint = (geometry: T.BufferGeometry, color: (x: number, y: number, z: number) => T.Color) => {
    const p = geometry.attributes.position, colors = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const c = color(p.getX(i), p.getY(i), p.getZ(i)); colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b; }
    geometry.setAttribute("color", new T.BufferAttribute(colors, 3)); return geometry;
  };
  const white = new T.Color("#ffffff"), shade = new T.Color("#a9b5b6"), deep = new T.Color("#c3cccc"), dark = new T.Color("#8e999a");
  // Painted white wall: bright on the side the sun reaches, cooler in its own shadow, a little dimmer toward the bottom.
  const wallGeometry = paint(new T.CylinderGeometry(CUP_RADIUS, CUP_RADIUS, CUP_DEPTH, 32, 1, true).translate(0, -CUP_DEPTH / 2, 0), (x, y, z) => {
    const lit = Math.max(0, -(x * SUN.x + z * SUN.y) / CUP_RADIUS), down = -y / CUP_DEPTH;
    return shade.clone().lerp(white, .25 + lit * .75).multiplyScalar(1 - down * .22);
  });
  // The bottom sits in shadow, darkest under the stick.
  const floorGeometry = paint(new T.CircleGeometry(CUP_RADIUS, 32).rotateX(-Math.PI / 2).translate(0, -CUP_DEPTH, 0), (x, _y, z) => dark.clone().lerp(deep, Math.min(1, Math.hypot(x, z) / CUP_RADIUS)));
  const footGeometry = paint(new T.CylinderGeometry(STICK_FOOT_RADIUS, STICK_FOOT_RADIUS, CUP_DEPTH, 8).translate(0, -CUP_DEPTH / 2, 0), (_x, y) => white.clone().multiplyScalar(.86 + y / CUP_DEPTH * .22));

  const make = (geometry: T.BufferGeometry, material: T.Material, order: number) => { const mesh = new T.InstancedMesh(geometry, material, count); mesh.count = spots.length; mesh.renderOrder = order; return mesh; };
  const sticks = make(stickGeometry, stickMaterial, 0), flags = make(flagGeometry, flagMaterial, 0), flagBacks = make(flagBackGeometry, flagBackMaterial, 0);
  // After everything else: first the mark, then the bottom, the wall, and the foot of the stick standing in the cup.
  const openings = make(openingGeometry, openingMaterial, 5), floors = make(floorGeometry, floorMaterial, 6), walls = make(wallGeometry, wallMaterial, 7), feet = make(footGeometry, footMaterial, 8);
  sticks.castShadow = flags.castShadow = true;
  const dummy = new T.Object3D(), up = new T.Vector3(0, 1, 0), lean = new T.Vector3();
  let surface = surfaceAt, surfaces = spots.map(p => surface(p.x, p.z));
  /** The one flagstick taken out of its cup (for a putt), or -1. The cup itself stays. */
  let pulled = -1;
  // The same breeze for every flag (out of the west), each a beat out of step so they never move as one.
  function place(seconds: number) {
    spots.forEach((p, i) => {
      dummy.position.set(p.x, surfaces[i], p.z); dummy.scale.setScalar(i === pulled ? 0 : 1);
      dummy.rotation.set(0, .35 + Math.sin(seconds * 1.3 + i * 1.7) * .22 + Math.sin(seconds * 3.1 + i) * .06, 0); dummy.updateMatrix(); flags.setMatrixAt(i, dummy.matrix); flagBacks.setMatrixAt(i, dummy.matrix);
    });
    flags.instanceMatrix.needsUpdate = flagBacks.instanceMatrix.needsUpdate = true;
  }
  const still = [sticks, openings, floors, walls, feet];
  const settle = () => {
    spots.forEach((p, i) => {
      dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.position.set(p.x, surfaces[i], p.z); dummy.updateMatrix(); for (const mesh of still) mesh.setMatrixAt(i, dummy.matrix);
      // The mark alone lies along the slope of the green and a hair above it, so no part of it dips under the grass.
      lean.set(surface(p.x - REACH, p.z) - surface(p.x + REACH, p.z), 2 * REACH, surface(p.x, p.z - REACH) - surface(p.x, p.z + REACH)).normalize();
      dummy.quaternion.setFromUnitVectors(up, lean); dummy.position.y += OPENING_LIFT; dummy.updateMatrix(); openings.setMatrixAt(i, dummy.matrix);
      if (i === pulled) { dummy.scale.setScalar(0); dummy.updateMatrix(); sticks.setMatrixAt(i, dummy.matrix); feet.setMatrixAt(i, dummy.matrix); }
    });
    place(0);
    for (const mesh of [...still, flags, flagBacks]) { mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); }
  };
  settle();
  group.add(...still, flags, flagBacks);
  return {
    group, materials: [stickMaterial, flagMaterial, flagBackMaterial, openingMaterial, floorMaterial, wallMaterial, footMaterial] as T.Material[], textures: (art ? [art.texture] : []) as T.Texture[], tick: place,
    setGround(next: HeightAt) { surface = next; surfaces = spots.map(p => surface(p.x, p.z)); settle(); },
    /** Takes one flagstick out (its index in `spots`), or puts them all back with -1. */
    pull(index: number) { if (index !== pulled) { pulled = index; settle(); } },
  };
}
