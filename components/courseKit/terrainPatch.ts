import * as T from "three";
import type { KitModel, Polygon, XY } from "@/lib/courseKit/model";
import { inPolygon } from "@/lib/courseKit/model";
import type { HeightAt } from "@/lib/courseKit/terrain";
import { holeLines, stripeAngle, FIRST_CUT_M, GREEN_COLLAR_M } from "@/lib/courseKit/surfaces";

export type TerrainGround = { heightAt: HeightAt; bounds: { minX: number; maxX: number; minZ: number; maxZ: number } };
type Surfaces = { rough: T.Texture; fairway: T.Texture; green: T.Texture; sand: T.Texture; mulch: T.Texture; firstCut: string; collar: string; lip: string };

/** The kit's ground textures repeat every 32 m across 512 px. */
const KIT_PIXELS_PER_METER = 16;
/** The photo is background: darkened a touch so the animated course is what the eye goes to. The flat photo plane uses the matching tint. */
export const PHOTO_SHADE = "rgba(0,0,0,0.19)", PHOTO_TINT = "#cfcfcf";
export type TerrainPhoto = { image: HTMLImageElement; area: { minX: number; maxX: number; minZ: number; maxZ: number } };
/** Sits just above the flat course so the two never fight where the patch eases down to it. */
const LIFT = .03;
/** Ground grid spacing in meters, matched to the survey (one reading per meter). 2 was tried: barely faster, softer bunker edges. */
const CELL = 1;

/**
 * One piece of real ground: a 1 m grid shaped by measured heights, with the mapped surfaces painted onto it using the
 * kit's own textures. Painting (rather than stacking separate flat layers) is what lets fairways, greens and sand
 * follow every rise and dip without gaps. The flat course stays underneath and shows again beyond the patch.
 */
export function createTerrainPatch(model: KitModel, terrain: TerrainGround, surfaces: Surfaces, water: T.Material) {
  const { heightAt, bounds: b } = terrain, group = new T.Group(); group.name = "terrain-patch";
  const width = b.maxX - b.minX, depth = b.maxZ - b.minZ, nx = Math.max(2, Math.ceil(width / CELL)), nz = Math.max(2, Math.ceil(depth / CELL));
  const geometry = new T.PlaneGeometry(width, depth, nx, nz); geometry.rotateX(-Math.PI / 2); geometry.translate((b.minX + b.maxX) / 2, 0, (b.minZ + b.maxZ) / 2);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)) + LIFT);
  geometry.computeVertexNormals();

  const ppm = Math.max(2, Math.min(8, Math.floor(4096 / Math.max(width, depth))));
  const canvas = document.createElement("canvas"); canvas.width = Math.round(width * ppm); canvas.height = Math.round(depth * ppm);
  const ctx = canvas.getContext("2d")!;
  const pattern = (texture: T.Texture, turn = 0) => { const p = ctx.createPattern(texture.image as HTMLCanvasElement, "repeat")!; p.setTransform(new DOMMatrix().rotate(turn * 180 / Math.PI).scale(ppm / KIT_PIXELS_PER_METER)); return p; };
  const lines = holeLines(model);
  /** A mown band around the shape just traced: half of the stroke falls outside the outline. */
  const bandAround = (width: number, color: string) => { ctx.lineJoin = "round"; ctx.lineWidth = width * 2 * ppm; ctx.strokeStyle = color; ctx.stroke(); };
  const trace = (rings: Polygon) => {
    ctx.beginPath();
    for (const ring of rings) { ring.forEach((p, i) => { const x = (p.x - b.minX) * ppm, y = (p.z - b.minZ) * ppm; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.closePath(); }
  };
  const touches = (rings: Polygon) => rings[0]?.length >= 3 && rings[0].some(p => p.x > b.minX && p.x < b.maxX && p.z > b.minZ && p.z < b.maxZ);
  const of = (kind: string) => model.polygons.filter(p => p.feature.kind === kind && touches(p.rings));
  const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  /**
   * Paints the whole patch. With a photo: the real aerial photo is the ground, toned down to sit behind the course, and
   * rough is painted only inside the mapped course boundary. Without one: rough everywhere, as on the flat course.
   */
  function paint(photo?: TerrainPhoto) {
  ctx.fillStyle = pattern(surfaces.rough); ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (photo) {
    const a = photo.area, sx = photo.image.naturalWidth / (a.maxX - a.minX), sz = photo.image.naturalHeight / (a.maxZ - a.minZ);
    ctx.drawImage(photo.image, (b.minX - a.minX) * sx, (b.minZ - a.minZ) * sz, width * sx, depth * sz, 0, 0, canvas.width, canvas.height);
    ctx.fillStyle = PHOTO_SHADE; ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (const p of of("course_boundary")) { trace(p.rings); ctx.fillStyle = pattern(surfaces.rough); ctx.fill("evenodd"); }
  }
  // Same order as the flat course: water, tree floor, fairway, tee, green with its fringe, then sand on top.
  for (const p of of("water")) { trace(p.rings); ctx.fillStyle = "#336e70"; ctx.fill("evenodd"); }
  for (const kind of ["trees", "bushes"]) for (const p of of(kind)) { trace(p.rings); ctx.fillStyle = pattern(surfaces.mulch); ctx.fill("evenodd"); }
  for (const p of of("fairway")) { trace(p.rings); bandAround(FIRST_CUT_M, surfaces.firstCut); }
  for (const p of of("fairway")) { trace(p.rings); ctx.fillStyle = pattern(surfaces.fairway, stripeAngle(p.rings[0], lines)); ctx.fill("evenodd"); }
  for (const p of of("tee")) { trace(p.rings); ctx.fillStyle = pattern(surfaces.fairway); ctx.fill("evenodd"); }
  for (const p of of("green")) { trace(p.rings); bandAround(GREEN_COLLAR_M, surfaces.collar); }
  for (const p of of("green")) { trace(p.rings); ctx.fillStyle = pattern(surfaces.green); ctx.fill("evenodd"); }
  for (const p of of("bunker")) {
    trace(p.rings); ctx.lineJoin = "round"; ctx.lineWidth = .9 * ppm; ctx.strokeStyle = surfaces.lip; ctx.stroke();   // grass lip
    ctx.fillStyle = pattern(surfaces.sand); ctx.fill("evenodd");
    ctx.save(); ctx.clip("evenodd"); ctx.lineWidth = 1.6 * ppm; ctx.strokeStyle = "#7a6a4a38"; ctx.stroke(); ctx.restore();   // soft shade under the lip
  }
  map.needsUpdate = true;
  }
  paint();
  const material = new T.MeshStandardMaterial({ map, roughness: 1 });
  const mesh = new T.Mesh(geometry, material); mesh.receiveShadow = true; group.add(mesh);

  // Water keeps the kit's glossy surface: a flat sheet at the measured water level, only when the whole lake is on the patch.
  for (const p of of("water")) {
    const outer = p.rings[0];
    if (!outer.every(q => q.x > b.minX && q.x < b.maxX && q.z > b.minZ && q.z < b.maxZ)) continue;
    const xs = outer.map(q => q.x), zs = outer.map(q => q.z), levels: number[] = [];
    for (let x = Math.min(...xs); x <= Math.max(...xs); x += 3) for (let z = Math.min(...zs); z <= Math.max(...zs); z += 3) { const q: XY = { x, z }; if (inPolygon(q, p.rings)) levels.push(heightAt(x, z)); }
    if (!levels.length) continue;
    levels.sort((m, n) => m - n);
    const shape = new T.Shape(outer.map(q => new T.Vector2(q.x, -q.z)));
    for (const ring of p.rings.slice(1)) shape.holes.push(new T.Path(ring.map(q => new T.Vector2(q.x, -q.z))));
    const sheet = new T.ShapeGeometry(shape); sheet.rotateX(-Math.PI / 2); sheet.translate(0, levels[Math.floor(levels.length / 2)] + LIFT + .05, 0);
    const lake = new T.Mesh(sheet, water); lake.receiveShadow = true; group.add(lake);
  }
  return { group, textures: [map], materials: [material], setPhoto: paint };
}
