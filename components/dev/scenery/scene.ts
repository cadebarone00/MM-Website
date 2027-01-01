/**
 * 3D scenery demo (owner 2026-12-18): one Palm Desert hole with its real trees and buildings, from the USGS laser scan
 * (lib/dev/sceneryDemo.json, built by scripts/scenery/). Ground = USGS photo on the real ground shape.
 * Coordinates: data x east / y north (meters from the middle); three.js x east, y up, z south.
 */
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { eyeShare, keepNear, LOOK_SIDE, pointsAhead, roamLine, type Spot } from "./roam";
import { partUnder, bunkerBowls, bunkerCutter } from "./bunkers";
import { courseSquares, SQUARE_SIDE } from "./squares";
import { along, nearHoles } from "./nearHoles";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { tiltCamera, TILT_FOV, type View as TopView } from "./topDown"; // Top-down scoring view (owner 2026-12-19)
import { pictureQueue, boxesTouch } from "./wholeCourse"; // Stage (HQ whole course, owner 2026-12-20)
import type { PictureFiles, Box } from "./wholeCourse"; // Stage (HQ whole course, owner 2026-12-20)

type Building = { outline: number[][]; height: number; base: number; pitched: boolean };
type Tree = { x: number; y: number; base: number; height: number; crown: number; palm: boolean };
/** Our traced shapes from HQ (GeoJSON, lng-lat polygons) with their kind. */
export type TracedShapes = { features: { properties: { kind: string; holes?: number[] | null }; geometry: { type: string; coordinates: unknown } }[] };
/** Yardages for the hole view (yards, along the line from "you" toward the middle of the green). */
export type HoleInfo = { hole: number; front: number; middle: number; back: number; hazards: { kind: string; reach: number; carry: number }[] };
export type TapInfo = { toTarget: number; targetToGreen: number } | null;
export type SceneryData = {
  mercatorBox: number[]; widthMeters: number; depthMeters: number;
  terrain: { columns: number; rows: number; heights: number[] }; buildings: Building[]; trees: Tree[];
};

const PHOTO = "https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage";

/**
 * Phone version (one hole, scripts/scenery/courseHoles.ts): the ground picture is already joined into one file, the view
 * stays on the hole, and it redraws only when something changes (saves battery).
 */
export type PhoneOptions = { photo: string; ready: () => void; failed: () => void; holeMeters: number
  /** Top-down scoring view (owner 2026-12-19): look straight down (score.html). The page moves the view with `topDown.show`. */
  topDown?: boolean;
  /** Scout free roam (owner 2026-12-30): fingers move the view anywhere over this hole, never off it (roam.ts). */
  roam?: boolean;
  /** After every draw: where the tapped spot is on the screen (px), or null when there is none in view. */
  tapAt?: (spot: { x: number; y: number } | null) => void };

// Stage (HQ whole course, owner 2026-12-20): the whole course inside HQ on desktop. Loads from saved files, queues its
// pictures, draws only when something changes, hides the phone's GPS extras and hands out `tools` for HQ's own pieces.
export type StageOptions = {
  /** Saved base photo (site path). The USGS fetch is skipped. */
  photo: string;
  /** Enhanced pictures by key ("hole-4", "square-1"). Only these are requested. */
  pictures: Record<string, PictureFiles>;
  /** The base photo is on the ground: the course can be looked at. */
  ready: () => void;
  /** The base photo failed or the graphics context was lost. */
  failed: () => void;
};
export type StageTools = {
  scene: T.Scene; camera: T.PerspectiveCamera; controls: OrbitControls; canvas: HTMLCanvasElement; ground: T.Mesh;
  /** lng-lat to scene meters (x east, north) and back. */
  local(lngLat: number[]): [number, number];
  lngLat(at: [number, number]): [number, number];
  /** Height of the bare ground mesh at (x, north). */
  groundAt(x: number, north: number): number;
  /** Draw again on the next frame. */
  redraw(): void;
  /** Shadows changed (a piece was added, moved or removed). Also redraws. */
  shadows(): void;
  /** Called every frame before drawing; return true to ask for a draw. Returns a function that removes it. */
  onFrame(run: (now: number) => boolean): () => void;
  /** Fly back up to the whole course. */
  overview(): void;
  /** How many frames have been drawn (for "idle draws nothing"). */
  draws(): number;
};

export function startScenery(host: HTMLElement, data: SceneryData, shapes?: TracedShapes, phoneOption?: PhoneOptions, stage?: StageOptions) {
  const phone = stage ? undefined : phoneOption; // Stage (HQ whole course, owner 2026-12-20): never both
  const width = data.widthMeters, depth = data.depthMeters;
  const renderer = new T.WebGLRenderer({ antialias: true, stencil: !!stage }); // Stage (HQ whole course, owner 2026-12-20): the putt cup needs a stencil
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(host.clientWidth, host.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.outputColorSpace = T.SRGBColorSpace;
  host.appendChild(renderer.domElement);

  const scene = new T.Scene();
  const sky = new T.Color("#bcd6ea");
  scene.background = sky;
  const camera = new T.PerspectiveCamera(phone ? 52 : 42, host.clientWidth / host.clientHeight, 1, 4000);
  const reach = Math.max(width, depth);
  // Starts high enough to see the whole course with no haze; picking a hole flies down and brings the haze back.
  const haze = phone ? new T.Fog(sky, phone.holeMeters + 70, phone.holeMeters + 330) : new T.Fog(sky, reach * 0.45, reach * 1.3);
  camera.position.set(0, reach * 0.72, reach * 0.55);
  scene.fog = null;
  let dirty = true; // something moved or loaded: draw again
  const controls = new OrbitControls(camera, renderer.domElement);
  // Stage (HQ whole course, owner 2026-12-20), "moving mode": while the camera moves, frames are drawn with fewer
  // pixels so it stays smooth; about a sixth of a second after it stops, one full-sharpness frame is drawn.
  const sharpRatio = Math.min(window.devicePixelRatio, 2), movingRatio = Math.min(sharpRatio, 0.7);
  let cameraMoved = false, soft = false, lastMoveAt = 0;
  controls.addEventListener("change", () => { dirty = true; cameraMoved = true; });
  if (phone) { controls.enablePan = false; controls.rotateSpeed = 0.5; }
  // Scout free roam (owner 2026-12-30): one finger slides over the ground; two pinch, tilt and twist (the twist is below).
  const roam = !!phone?.roam;
  if (roam) {
    controls.enablePan = true; controls.screenSpacePanning = false;
    controls.touches = { ONE: T.TOUCH.PAN, TWO: T.TOUCH.DOLLY_ROTATE };
    controls.mouseButtons = { LEFT: T.MOUSE.PAN, MIDDLE: T.MOUSE.DOLLY, RIGHT: T.MOUSE.ROTATE };
  }
  let roamOn: Spot[] | null = null; // the open hole's line, carried on behind the tee and past the green
  controls.target.set(0, 0, 0);
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.enableDamping = true;
  // Stage (HQ whole course, owner 2026-12-20), free roam: scrolling moves in on whatever the mouse is over (the green,
  // a grandstand), and a right-drag slides across the ground instead of lifting the view. See the ground guard in tick().
  if (stage) { controls.zoomToCursor = true; controls.screenSpacePanning = false; controls.minDistance = 10; } // 10 m: close enough to place a piece, never nose-down in the grass
  // Top-down scoring view (owner 2026-12-19): its own camera, straight down. The page pans and zooms it (topDown.ts),
  // so the orbit controls stay switched off.
  const topCam = phone?.topDown ? new T.OrthographicCamera(-1, 1, 1, -1, 1, 3000) : null;
  if (topCam) controls.enabled = false;
  let topView: TopView | null = null;
  // Stage (HQ whole course, owner 2026-12-20): where the view starts (overview flies back here), a count of real draws,
  // the page's per-frame callbacks, and a flag every late callback checks so nothing is added after dispose().
  const home = { eye: camera.position.clone(), look: controls.target.clone() };
  let disposed = false, drawCount = 0;
  const frameRuns = new Set<(now: number) => boolean>();
  const countDraw = () => { drawCount += 1; host.dataset.draws = String(drawCount); };

  scene.add(new T.HemisphereLight("#dfeefc", "#6b6a4f", 0.9));
  const sun = new T.DirectionalLight("#fff1d6", 2.6);
  sun.position.set(-300, 420, 220);
  sun.castShadow = true;
  sun.shadow.mapSize.set(phone ? 2048 : 4096, phone ? 2048 : 4096);
  const shadowX = phone ? reach / 2 + 40 : width / 2 + 40, shadowY = phone ? reach / 2 + 40 : depth / 2 + 40;
  Object.assign(sun.shadow.camera, { left: -shadowX, right: shadowX, top: shadowY, bottom: -shadowY, near: 10, far: 1500 });
  // Nothing that casts a shadow moves, so a phone draws the shadows once instead of every frame.
  if (phone) { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; }
  // Stage (HQ whole course, owner 2026-12-20): drawn on the first frame (sampling a shadow map that was never drawn is a
  // graphics error), again when the photo is ready and on tools.shadows().
  if (stage) { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; }
  sun.shadow.bias = -0.0004;
  scene.add(sun);

  // Ground: the photo draped on the real ground heights.
  const { columns, rows, heights } = data.terrain;
  const groundAt = (x: number, y: number) => {
    const gx = Math.min(columns - 1, Math.max(0, ((x + width / 2) / width) * (columns - 1)));
    const gy = Math.min(rows - 1, Math.max(0, ((y + depth / 2) / depth) * (rows - 1)));
    const x0 = Math.floor(gx), y0 = Math.floor(gy), x1 = Math.min(columns - 1, x0 + 1), y1 = Math.min(rows - 1, y0 + 1);
    const fx = gx - x0, fy = gy - y0, h = (cx: number, cy: number) => heights[cy * columns + cx];
    return (h(x0, y0) * (1 - fx) + h(x1, y0) * fx) * (1 - fy) + (h(x0, y1) * (1 - fx) + h(x1, y1) * fx) * fy;
  };
  const plane = new T.PlaneGeometry(width, depth, columns - 1, rows - 1);
  plane.rotateX(-Math.PI / 2);
  const pos = plane.getAttribute("position");
  for (let i = 0; i < pos.count; i++) pos.setY(i, groundAt(pos.getX(i), -pos.getZ(i)));
  plane.computeVertexNormals();
  const [x0, y0, x1, y1] = data.mercatorBox;
  // A sharper photo when we enhance it (the course areas get smoothed anyway, the rest benefits).
  const photoWide = shapes ? 3600 : 2048;
  const photoUrl = `${PHOTO}?bbox=${x0},${y0},${x1},${y1}&bboxSR=3857&imageSR=3857&size=${photoWide},${Math.round((photoWide * depth) / width)}&format=jpg&f=image`;
  // Stage (HQ whole course, owner 2026-12-20): the base photo saved with the course, no USGS requests.
  const stageReady = () => {
    if (disposed || !stage) return;
    dirty = true; renderer.shadowMap.needsUpdate = true;
    host.dataset.ready = "true";
    stage.ready();
    startPictures();
  };
  const photo: T.Texture = stage ? new T.TextureLoader().load(stage.photo, stageReady, undefined, () => { if (!disposed) stage.failed(); }) : phone ? new T.TextureLoader().load(phone.photo, () => { dirty = true; phone.ready(); }, undefined, phone.failed) : (() => {
    // Full-detail photo (owner 2026-12-19): the USGS photo is 0.3 m per pixel, so fetch it at that size in
    // up to 4 pieces (the service gives at most 4000 px each) and join them into one picture.
    const fullW = Math.min(renderer.capabilities.maxTextureSize, 8192, Math.ceil(width / 0.3));
    const fullH = Math.min(renderer.capabilities.maxTextureSize, 8192, Math.round((fullW * depth) / width));
    const sheet = document.createElement("canvas");
    sheet.width = fullW; sheet.height = fullH;
    const sheetCtx = sheet.getContext("2d")!;
    sheetCtx.fillStyle = "#6f7a55"; sheetCtx.fillRect(0, 0, fullW, fullH);
    const photo = new T.CanvasTexture(sheet);
    photo.generateMipmaps = true; photo.minFilter = T.LinearMipmapLinearFilter; photo.magFilter = T.LinearFilter;
    const cols = Math.ceil(fullW / 4000), rowsN = Math.ceil(fullH / 4000);
    for (let cy = 0; cy < rowsN; cy++) for (let cx = 0; cx < cols; cx++) {
      const px0 = Math.round((cx * fullW) / cols), px1 = Math.round(((cx + 1) * fullW) / cols);
      const py0 = Math.round((cy * fullH) / rowsN), py1 = Math.round(((cy + 1) * fullH) / rowsN);
      const bx0 = x0 + ((x1 - x0) * px0) / fullW, bx1 = x0 + ((x1 - x0) * px1) / fullW;
      const by1 = y1 - ((y1 - y0) * py0) / fullH, by0 = y1 - ((y1 - y0) * py1) / fullH; // image rows run north to south
      const piece = new Image();
      piece.crossOrigin = "anonymous";
      piece.onload = () => {
        // A light touch-up (owner 2026-12-19): a tiny blur hides the photo's square pixels and JPEG blocks,
        // then a bit more color and contrast keeps it from looking washed out.
        sheetCtx.filter = "blur(0.7px) saturate(1.12) contrast(1.06)";
        sheetCtx.drawImage(piece, px0, py0, px1 - px0, py1 - py0);
        sheetCtx.filter = "none";
        photo.needsUpdate = true;
      };
      piece.src = `${PHOTO}?bbox=${bx0},${by0},${bx1},${by1}&bboxSR=3857&imageSR=3857&size=${px1 - px0},${py1 - py0}&format=jpg&f=image`;
    }
    return photo;
  })();
  // Default: real photo with 3D trees and houses; "Video Game Look" switch shows our drawn course instead.
  let enhancedOn = false;
  photo.colorSpace = T.SRGBColorSpace;
  photo.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const ground = new T.Mesh(plane, new T.MeshStandardMaterial({ map: photo, roughness: 0.95 }));
  ground.receiveShadow = true;
  scene.add(ground);

  // Our traced shapes, used as invisible guides to make the photo look like a pristine course (owner 2026-12-19):
  // inside fairways / greens / tees the photo is smoothed, richer and a touch brighter; bunkers get clean sand; edges are
  // feathered so nothing looks drawn on. Water is a real water surface (below). "Enhanced" switch compares with the photo.
  let shapeLayer: T.Mesh | null = null;
  const courseSurfaces = new T.Group();
  let water: T.Mesh | null = null;
  const waterTime = { value: 0 };
  if (shapes && !phone) {
    const k = width / (x1 - x0), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    const toLocal = ([lng, lat]: number[]): [number, number] => [
      (((lng * Math.PI) / 180) * 6378137 - mx) * k, (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 6378137 - my) * k];
    const polys = (kinds: string[]) => shapes.features.filter((f) => f.geometry.type === "Polygon" && kinds.includes(f.properties.kind))
      .map((f) => (f.geometry.coordinates as number[][][])[0].map(toLocal));
    const photoImage = new Image();
    photoImage.crossOrigin = "anonymous";
    photoImage.onload = () => {
      const W = photoImage.width, H = photoImage.height, sxp = W / width, syp = H / depth;
      const px = ([x, y]: number[]): [number, number] => [(x + width / 2) * sxp, (depth / 2 - y) * syp];
      const make = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return [c, c.getContext("2d")!] as const; };
      const trace = (g: CanvasRenderingContext2D, ring: number[][]) => { g.beginPath(); ring.forEach((p, i) => { const [cx, cy] = px(p); if (i) g.lineTo(cx, cy); else g.moveTo(cx, cy); }); g.closePath(); };
      const [out, o] = make();
      // Video-game look (owner 2026-12-19, TOURCAST reference): everything off the course is soft,
      // dark rough built from the photo's light and shade; our traced shapes are drawn in clean colors on top.
      o.filter = `blur(${1.5 * sxp}px) grayscale(1) contrast(0.7) brightness(1.1)`; o.drawImage(photoImage, 0, 0); o.filter = "none";
      o.globalCompositeOperation = "multiply"; o.fillStyle = "#4f7a34"; o.fillRect(0, 0, W, H);
      o.globalCompositeOperation = "source-over";
      // Fine grass grain so flat colors don't look like plastic.
      const grain = (g: CanvasRenderingContext2D, alpha: number) => {
        g.save(); g.globalAlpha = alpha;
        for (let i = 0; i < (W * H) / 60; i++) {
          g.fillStyle = Math.random() < 0.5 ? "#ffffff" : "#000000";
          g.fillRect(Math.random() * W, Math.random() * H, 1.2, 1.2);
        }
        g.restore();
      };
      const paint = (kinds: string[], fill: string, feather: number, opts: { grow?: number; lip?: string } = {}) => {
        const rings = polys(kinds);
        if (!rings.length) return;
        const [layer, l] = make();
        l.fillStyle = fill; l.fillRect(0, 0, W, H);
        grain(l, 0.05);
        const [mask, m] = make();
        m.fillStyle = "#fff"; m.strokeStyle = "#fff"; m.lineJoin = "round"; m.lineWidth = (opts.grow ?? 0) * 2 * sxp;
        for (const ring of rings) { trace(m, ring); m.fill(); if (opts.grow) m.stroke(); }
        l.globalCompositeOperation = "destination-in";
        l.filter = `blur(${Math.max(0.6, feather * sxp)}px)`; l.drawImage(mask, 0, 0); l.filter = "none";
        o.drawImage(layer, 0, 0);
        if (opts.lip) { // a thin shaded rim, like a bunker face
          o.save(); o.filter = `blur(${0.6 * sxp}px)`; o.strokeStyle = opts.lip; o.lineWidth = 0.9 * sxp;
          for (const ring of rings) { trace(o, ring); o.stroke(); }
          o.restore();
        }
      };
      // Fairways, greens, tees and bunkers are real 3D surfaces now (below), so they stay sharp up close.
      paint(["water", "penalty_area"], "#2c5d6a", 0.6);
      const texture = new T.CanvasTexture(out);
      texture.colorSpace = T.SRGBColorSpace;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      shapeLayer = new T.Mesh(plane, new T.MeshStandardMaterial({ map: texture, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      shapeLayer.receiveShadow = true;
      shapeLayer.visible = enhancedOn;
      scene.add(shapeLayer);
    };
    if (!stage) photoImage.src = photoUrl; // Stage (HQ whole course, owner 2026-12-20): no USGS request, HQ has no Video Game Look

    // Crisp course surfaces (owner 2026-12-19): each traced shape becomes its own mesh laid on the ground, with
    // edges that stay sharp at any zoom (a painted photo blurs when you get close).
    const grainTex = (() => {
      const c = document.createElement("canvas"); c.width = c.height = 256;
      const g2 = c.getContext("2d")!; g2.fillStyle = "#fff"; g2.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 9000; i++) { const v = 215 + Math.random() * 40; g2.fillStyle = `rgb(${v},${v},${v})`; g2.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5); }
      const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return t;
    })();
    const openRing = (ring: number[][]) => {
      const last = ring[ring.length - 1];
      return ring[0][0] === last[0] && ring[0][1] === last[1] ? ring.slice(0, -1) : ring;
    };
    /** Push a ring out (d > 0) or in by d meters. */
    const grow = (ring: number[][], d: number) => {
      const pts = openRing(ring), n = pts.length;
      let area = 0;
      pts.forEach((p, i) => { const q = pts[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; });
      const side = area > 0 ? 1 : -1;
      return pts.map((p, i) => {
        const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
        const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
        return [p[0] + ((side * dy) / L) * d, p[1] - ((side * dx) / L) * d];
      });
    };
    /** Fill the rings, cut into small triangles so the surface follows the ground's bumps. */
    const drape = (rings: number[][][], lift: number) => {
      const out: number[] = [], uvs: number[] = [];
      const add = (a: number[], b: number[], c: number[]) => {
        const stack = [[a, b, c]];
        while (stack.length) {
          const [p, q, r] = stack.pop()!;
          const e = [Math.hypot(q[0] - p[0], q[1] - p[1]), Math.hypot(r[0] - q[0], r[1] - q[1]), Math.hypot(p[0] - r[0], p[1] - r[1])];
          const m = Math.max(...e);
          if (m > 4) {
            const [u, v, w] = e[0] === m ? [p, q, r] : e[1] === m ? [q, r, p] : [r, p, q];
            const mid = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2];
            stack.push([u, mid, w], [mid, v, w]);
            continue;
          }
          for (const [x, y] of [p, q, r]) { out.push(x, groundAt(x, y) + lift, -y); uvs.push(x / 6, y / 6); }
        }
      };
      for (const ring of rings) {
        const pts = openRing(ring);
        if (pts.length < 3) continue;
        const geo = new T.ShapeGeometry(new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y))));
        const ps = geo.getAttribute("position"), idx = geo.getIndex();
        const at = (i: number) => [ps.getX(i), ps.getY(i)];
        if (idx) for (let i = 0; i < idx.count; i += 3) add(at(idx.getX(i)), at(idx.getX(i + 1)), at(idx.getX(i + 2)));
        geo.dispose();
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(out, 3));
      geo.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
      geo.computeVertexNormals();
      return geo;
    };
    let order = 0;
    const surface = (rings: number[][][], color: string) => {
      order += 1;
      const mesh = new T.Mesh(drape(rings, 0.12 + order * 0.04), new T.MeshStandardMaterial({
        color, map: grainTex, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 - order * 2, polygonOffsetUnits: -2 - order * 2,
      }));
      mesh.receiveShadow = true;
      mesh.renderOrder = order;
      courseSurfaces.add(mesh);
    };
    const played = polys(["fairway", "green", "tee"]);
    surface(played.map((r) => grow(r, 2.2)), "#527a30");           // first cut
    surface(polys(["fairway"]), "#6e9a3c");
    surface(polys(["tee"]), "#7aa543");
    surface(polys(["green"]).map((r) => grow(r, 1.4)), "#7aa844");  // fringe
    surface(polys(["green"]), "#8fbd52");
    surface(polys(["bunker"]).map((r) => grow(r, 0.5)), "#a89a7c"); // shaded lip
    surface(polys(["bunker"]), "#efe9d8");
    courseSurfaces.visible = enhancedOn;
    scene.add(courseSurfaces);

    // Water: sink the ground under each pond, then a moving, reflective surface just below the bank.
    const ponds = polys(["water"]);
    if (ponds.length) {
      const inside = (x: number, y: number, ring: number[][]) => {
        let c = false;
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
          const [ax, ay] = ring[i], [bx, by] = ring[j];
          if ((ay > y) !== (by > y) && x < ax + ((y - ay) * (bx - ax)) / (by - ay)) c = !c;
        }
        return c;
      };
      const surfaces: T.BufferGeometry[] = [];
      for (const ring of ponds) {
        let level = Infinity;
        for (const [x, y] of ring) level = Math.min(level, groundAt(x, y));
        level -= 0.35;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i), y = -pos.getZ(i);
          if (inside(x, y, ring)) pos.setY(i, Math.min(pos.getY(i), level - 1.2));
        }
        const geo = new T.ShapeGeometry(new T.Shape(ring.map(([x, y]) => new T.Vector2(x, y))));
        geo.rotateX(-Math.PI / 2);
        geo.translate(0, level, 0);
        surfaces.push(geo.toNonIndexed());
      }
      pos.needsUpdate = true;
      plane.computeVertexNormals();
      water = new T.Mesh(mergeGeometries(surfaces), new T.ShaderMaterial({
        uniforms: { time: waterTime, sun: { value: sun.position.clone().normalize() }, deep: { value: new T.Color("#0d2a33") }, shallow: { value: new T.Color("#285e63") }, sky: { value: new T.Color("#bcd6ea") } },
        vertexShader: `varying vec3 vWorld; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: `
          uniform float time; uniform vec3 sun; uniform vec3 deep; uniform vec3 shallow; uniform vec3 sky; varying vec3 vWorld;
          // Small wind ripples: a few crossing waves (slope only, the surface itself stays flat).
          vec2 slope(vec2 p) {
            // Many short, crossing ripples (1-4 m) with tiny slopes: reads as a calm pond, no visible bands.
            vec2 s = vec2(0.0);
            vec2 d1 = vec2(1.7, 0.9), d2 = vec2(-1.1, 2.3), d3 = vec2(2.9, -1.9), d4 = vec2(-3.7, -2.6), d5 = vec2(0.6, 4.4);
            s += 0.010 * cos(dot(p, d1) + time * 1.1) * d1;
            s += 0.008 * cos(dot(p, d2) + time * 1.4) * d2;
            s += 0.005 * cos(dot(p, d3) + time * 1.9) * d3;
            s += 0.004 * cos(dot(p, d4) + time * 2.3) * d4;
            s += 0.003 * cos(dot(p, d5) + time * 2.7) * d5;
            return s;
          }
          void main() {
            vec2 sl = slope(vWorld.xz);
            vec3 n = normalize(vec3(-sl.x, 1.0, -sl.y));
            vec3 view = normalize(cameraPosition - vWorld);
            float fresnel = 0.02 + 0.98 * pow(1.0 - max(dot(n, view), 0.0), 5.0);
            vec3 color = mix(deep, sky * 0.9, clamp(fresnel, 0.0, 0.75));
            color = mix(color, shallow, 0.12 + 0.6 * sl.x);
            float glint = pow(max(dot(reflect(-sun, n), view), 0.0), 400.0);
            color += vec3(1.0, 0.96, 0.88) * glint * 2.0;
            gl_FragColor = vec4(color, 0.96);
            #include <colorspace_fragment>
          }`,
        transparent: true,
      }));
      water.renderOrder = 2;
      water.visible = enhancedOn; // the photo shows the real water in the default look
      scene.add(water);
    }
  }
  // A wide plain apron so the edge of the data fades into haze instead of ending in a cliff.
  const apron = new T.Mesh(new T.PlaneGeometry(6000, 6000), new T.MeshStandardMaterial({ color: phone ? "#6f7a4c" : "#9aa47a", roughness: 1 }));
  apron.rotateX(-Math.PI / 2);
  // The phone's hole is a cut-out, so the plain land around it sits just under its lowest spot (deep bunkers included).
  apron.position.y = phone ? heights.reduce((low, h) => Math.min(low, h), Infinity) - 3 : -0.4;
  apron.receiveShadow = true;
  scene.add(apron);
  // Around a phone hole (owner 2026-12-31): the real land, blurred and hazy, instead of plain green. Every hole's picture
  // already ends in the same haze (courseHoles.ts surroundings). If it doesn't load, the plain land stays.
  if (phone) void (async () => {
    const folder = phone.photo.slice(0, phone.photo.lastIndexOf("/") + 1);
    const { mercatorBox: a, color } = (await (await fetch(`${folder}around.json`)).json()) as { mercatorBox: number[]; color: string };
    const perUnit = width / (x1 - x0);
    const picture = await new T.TextureLoader().loadAsync(`${folder}around.jpg`);
    picture.colorSpace = T.SRGBColorSpace;
    const land = new T.Mesh(new T.PlaneGeometry((a[2] - a[0]) * perUnit, (a[3] - a[1]) * perUnit), new T.MeshStandardMaterial({ map: picture, roughness: 0.95 }));
    land.rotateX(-Math.PI / 2);
    land.position.set(((a[0] + a[2] - x0 - x1) / 2) * perUnit, apron.position.y + 0.5, -((a[1] + a[3] - y0 - y1) / 2) * perUnit);
    land.receiveShadow = true;
    (apron.material as T.MeshStandardMaterial).color.set(color);
    scene.add(land); dirty = true;
  })().catch(() => {});

  // Buildings: walls (stucco with window rows) and roofs (photo on top, so tile and solar panels show).
  const windows = (() => {
    const c = document.createElement("canvas"); c.width = 64; c.height = 64;
    const g = c.getContext("2d")!;
    g.fillStyle = "#efe4d0"; g.fillRect(0, 0, 64, 64);
    g.fillStyle = "#5f6f78"; g.fillRect(14, 22, 16, 20); g.fillRect(40, 22, 12, 20);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace;
    return t;
  })();
  const wallMat = new T.MeshStandardMaterial({ map: windows, roughness: 0.9 });
  const roofMat = new T.MeshStandardMaterial({ map: photo, roughness: 0.8 });
  const photoUv = (geo: T.BufferGeometry) => {
    const p = geo.getAttribute("position"), uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + width / 2) / width; uv[i * 2 + 1] = (-p.getZ(i) + depth / 2) / depth; }
    geo.setAttribute("uv", new T.BufferAttribute(uv, 2));
  };
  const walls: T.BufferGeometry[] = [], roofs: T.BufferGeometry[] = [];
  let roofGeo: T.BufferGeometry | null = null;
  for (const b of data.buildings as Building[]) {
    const ring = b.outline.slice(0, -1);
    if (ring.length < 3) continue;
    let base = Infinity;
    for (const [x, y] of ring) base = Math.min(base, groundAt(x, y));
    const eave = b.pitched ? Math.max(2.6, b.height - 1.8) : b.height;
    // Walls: one quad per edge, windows repeat every ~4 m along and ~3 m up.
    const wp: number[] = [], wu: number[] = [];
    for (let i = 0; i < ring.length; i++) {
      const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % ring.length], len = Math.hypot(bx - ax, by - ay), u = len / 4, v = eave / 3;
      const A = [ax, base - 0.5, -ay], B = [bx, base - 0.5, -by], C = [bx, base + eave, -by], D = [ax, base + eave, -ay];
      wp.push(...A, ...B, ...C, ...A, ...C, ...D);
      wu.push(0, 0, u, 0, u, v, 0, 0, u, v, 0, v);
    }
    const wall = new T.BufferGeometry();
    wall.setAttribute("position", new T.Float32BufferAttribute(wp, 3));
    wall.setAttribute("uv", new T.Float32BufferAttribute(wu, 2));
    wall.computeVertexNormals();
    walls.push(wall);
    // Roof: flat cap, or a hip roof rising to a smaller copy of the outline.
    const shape = new T.Shape(ring.map(([x, y]) => new T.Vector2(x, y)));
    const cap = new T.ShapeGeometry(shape);
    cap.rotateX(-Math.PI / 2);
    cap.translate(0, base + eave + 0.02, 0);
    if (!b.pitched) { photoUv(cap); roofs.push(cap); continue; }
    const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cy = ring.reduce((s, p) => s + p[1], 0) / ring.length;
    const rp: number[] = [], top = base + b.height, k = 0.3;
    for (let i = 0; i < ring.length; i++) {
      const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % ring.length];
      const A = [ax, base + eave, -ay], B = [bx, base + eave, -by];
      const C = [cx + (bx - cx) * k, top, -(cy + (by - cy) * k)], D = [cx + (ax - cx) * k, top, -(cy + (ay - cy) * k)];
      rp.push(...A, ...B, ...C, ...A, ...C, ...D);
    }
    const inner = new T.ShapeGeometry(new T.Shape(ring.map(([x, y]) => new T.Vector2(cx + (x - cx) * k, cy + (y - cy) * k))));
    inner.rotateX(-Math.PI / 2);
    inner.translate(0, top, 0);
    const hip = new T.BufferGeometry();
    hip.setAttribute("position", new T.Float32BufferAttribute(rp, 3));
    hip.computeVertexNormals();
    const flatTop = inner.toNonIndexed();
    flatTop.deleteAttribute("uv");
    const roof = mergeGeometries([hip, flatTop]);
    photoUv(roof);
    roof.computeVertexNormals();
    roofs.push(roof);
  }
  for (const [list, mat] of [[walls, wallMat], [roofs, roofMat]] as const) {
    if (!list.length) continue;
    const mesh = new T.Mesh(mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g))), mat);
    mat.side = T.DoubleSide;
    if (mat === roofMat) roofGeo = mesh.geometry;
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }

  // Trees: instanced trunks and crowns, real height and crown width, a little color variety.
  const trees = data.trees as Tree[];
  // The scan often merges neighbors into one very wide "tree" (flat umbrella look). Anything wider than it should be for
  // its height becomes a small group of natural-looking trees covering the same ground.
  const round = trees.filter((t) => !t.palm).flatMap((t, i): Tree[] => {
    if (t.crown <= t.height * 0.5) return [t];
    const crown = t.crown * 0.6, ring = t.crown * 0.5, turn = i * 2.399;
    return [{ ...t, crown }, ...[0, 1, 2].map((j) => {
      const a = turn + (j * Math.PI * 2) / 3;
      return { ...t, x: t.x + Math.cos(a) * ring, y: t.y + Math.sin(a) * ring, height: t.height * (0.78 + ((i * 31 + j * 17) % 20) / 100), crown: crown * 0.9 };
    })];
  }), palms = trees.filter((t) => t.palm);
  const m = new T.Matrix4(), q = new T.Quaternion(), color = new T.Color();
  const instanced = (geo: T.BufferGeometry, mat: T.Material, list: Tree[], place: (t: Tree, i: number) => [number, number, number, number, number, number], tint = false, parent: T.Object3D = scene) => {
    const mesh = new T.InstancedMesh(geo, mat, list.length);
    list.forEach((t, i) => {
      const [x, y, z, sx, sy, sz] = place(t, i);
      q.setFromEuler(new T.Euler(0, (i * 2.399) % (Math.PI * 2), 0));
      m.compose(new T.Vector3(x, y, z), q, new T.Vector3(sx, sy, sz));
      mesh.setMatrixAt(i, m);
      const shade = 0.82 + ((i * 7919) % 100) / 400;
      // Leaves vary a little in hue too (yellower to bluer greens), like a real mix of trees.
      if (tint) { const h = ((i * 104729) % 100) / 100; color.setRGB(shade * (0.95 + h * 0.12), shade, shade * (1.05 - h * 0.12)); }
      else color.setRGB(shade, shade, shade);
      mesh.setColorAt(i, color);
    });
    mesh.castShadow = true; mesh.receiveShadow = true;
    parent.add(mesh);
  };
  // Realistic trees (owner 2026-12-19): crowns are clumps of leafy cards (a drawn leaf texture with see-through
  // gaps) around a dark core, so they read as foliage instead of solid balls. Palms get leaflet fronds.
  const rand = (() => { let seed = 7; return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); })();
  const leafTexture = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const x = c.getContext("2d")!;
    for (let i = 0; i < 900; i++) {
      const ang = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 112 * (0.75 + 0.25 * Math.sin(ang * 5));
      const cx = 128 + Math.cos(ang) * r, cy = 128 + Math.sin(ang) * r;
      const light = 0.55 + rand() * 0.6 - (r / 112) * 0.1;
      x.fillStyle = `rgb(${Math.round(70 * light)},${Math.round(118 * light)},${Math.round(48 * light)})`;
      x.beginPath(); x.ellipse(cx, cy, 6 + rand() * 5, 3 + rand() * 2.5, rand() * Math.PI, 0, Math.PI * 2); x.fill();
    }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    return t;
  })();
  const frondTexture = (() => {
    const c = document.createElement("canvas"); c.width = 512; c.height = 128;
    const x = c.getContext("2d")!;
    x.strokeStyle = "#6f7f3a"; x.lineWidth = 4; x.beginPath(); x.moveTo(0, 64); x.lineTo(512, 64); x.stroke();
    for (let i = 4; i < 500; i += 7) {
      const len = 60 * Math.sin((i / 512) * Math.PI) + 6, shade = 0.75 + rand() * 0.4;
      x.strokeStyle = `rgb(${Math.round(98 * shade)},${Math.round(130 * shade)},${Math.round(56 * shade)})`; x.lineWidth = 3;
      for (const side of [-1, 1]) { x.beginPath(); x.moveTo(i, 64); x.quadraticCurveTo(i + 10, 64 + side * len * 0.5, i + 22, 64 + side * len); x.stroke(); }
    }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    return t;
  })();
  const bark = new T.MeshStandardMaterial({ color: "#5e4b38", roughness: 1 });
  const core = new T.MeshStandardMaterial({ color: "#3a5628", roughness: 1 });
  const leaves = new T.MeshStandardMaterial({ map: leafTexture, alphaTest: 0.4, side: T.DoubleSide, roughness: 0.85 });
  const fronds = new T.MeshStandardMaterial({ map: frondTexture, alphaTest: 0.35, side: T.DoubleSide, roughness: 0.8 });
  const g = (t: Tree) => groundAt(t.x, t.y);
  // A crown of radius 1 (centered at 0): a few clumps, each covered with leaf cards facing outward.
  const crownVariant = () => {
    const cards: T.BufferGeometry[] = [], cores: T.BufferGeometry[] = [];
    const clumps = 4 + Math.floor(rand() * 3);
    for (let c = 0; c < clumps; c++) {
      const dir = new T.Vector3(rand() - 0.5, (rand() - 0.3) * 0.8, rand() - 0.5).normalize();
      const at = dir.multiplyScalar(c === 0 ? 0 : 0.45 + rand() * 0.15), size = c === 0 ? 0.62 : 0.4 + rand() * 0.15;
      cores.push(new T.IcosahedronGeometry(size * 0.85, 1).translate(at.x, at.y, at.z));
      for (let k = 0; k < 18; k++) {
        const n = new T.Vector3(rand() - 0.5, rand() - 0.35, rand() - 0.5).normalize();
        const card = new T.PlaneGeometry(size * 1.3, size * 1.3);
        card.lookAt(n);
        const spot = n.clone().multiplyScalar(size * 0.75).add(at);
        card.translate(spot.x, spot.y, spot.z);
        cards.push(card);
      }
    }
    const leafGeo = mergeGeometries(cards), coreGeo = mergeGeometries(cores);
    // Normals pointing out from the middle light the crown like one soft, round mass.
    for (const geo of [leafGeo, coreGeo]) {
      const p = geo.getAttribute("position"), nrm = geo.getAttribute("normal"), v = new T.Vector3();
      for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i) + 0.2, p.getZ(i)).normalize(); nrm.setXYZ(i, v.x, v.y, v.z); }
    }
    return { leafGeo, coreGeo };
  };
  const variants = [crownVariant(), crownVariant(), crownVariant()];
  const trunkGeo = new T.CylinderGeometry(0.16, 0.3, 1, 7).translate(0, 0.5, 0);
  type Placed = [number, number, number, number, number, number];
  const trunkPlace = (t: Tree): Placed => [t.x, g(t), -t.y, 1 + t.height / 25, t.height * 0.5, 1 + t.height / 25];
  // Rounder crowns that hang lower (less "umbrella on a stick"): tall enough to look like a real canopy.
  const crownPlace = (t: Tree): Placed => {
    const tall = Math.min(t.height * 0.46, Math.max(t.height * 0.38, t.crown));
    return [t.x, g(t) + t.height - tall, -t.y, t.crown, tall, t.crown];
  };
  const leafyTrees = (list: Tree[], parent: T.Object3D) => {
    instanced(trunkGeo, bark, list, trunkPlace, false, parent);
    variants.forEach((v, vi) => {
      const group = list.filter((_, i) => i % 3 === vi);
      if (!group.length) return;
      instanced(v.coreGeo, core, group, crownPlace, false, parent);
      instanced(v.leafGeo, leaves, group, crownPlace, true, parent);
    });
  };
  // Stage (HQ whole course, owner 2026-12-20): a whole course is about 13,000 trees, and drawing every one in full leaf
  // (about 600 triangles each) made the view crawl. So here the trees are kept in ground squares. A square the camera
  // cannot see is skipped by three.js; a square far from the camera shows simple crowns (about 50 triangles a tree),
  // and only the squares near the camera show the leafy trees. Both kinds are built once, while the course loads.
  const treeSquares: { at: T.Vector3; leafy: T.Group; simple: T.Group; near: boolean }[] = [];
  if (stage) {
    const SQUARE_M = 120;
    const simpleCrown = (() => {
      const lumps = [new T.IcosahedronGeometry(0.72, 0), new T.IcosahedronGeometry(0.5, 0).translate(0.42, 0.18, 0.1), new T.IcosahedronGeometry(0.46, 0).translate(-0.36, 0.12, -0.3)];
      const geo = mergeGeometries(lumps);
      const p = geo.getAttribute("position"), nrm = geo.getAttribute("normal"), v = new T.Vector3();
      for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i) + 0.2, p.getZ(i)).normalize(); nrm.setXYZ(i, v.x, v.y, v.z); }
      return geo;
    })();
    const simpleTrunk = new T.CylinderGeometry(0.16, 0.3, 1, 4, 1, true).translate(0, 0.5, 0);
    const simpleLeaves = new T.MeshStandardMaterial({ color: "#476b2e", roughness: 0.9 });
    const bySquare = new Map<string, Tree[]>();
    for (const t of round) {
      const key = `${Math.floor(t.x / SQUARE_M)},${Math.floor(t.y / SQUARE_M)}`;
      const list = bySquare.get(key);
      if (list) list.push(t); else bySquare.set(key, [t]);
    }
    for (const list of bySquare.values()) {
      const leafy = new T.Group(), simple = new T.Group();
      leafyTrees(list, leafy);
      instanced(simpleTrunk, bark, list, trunkPlace, false, simple);
      instanced(simpleCrown, simpleLeaves, list, crownPlace, true, simple);
      const mid = list.reduce((sum, t) => [sum[0] + t.x / list.length, sum[1] + t.y / list.length], [0, 0]);
      scene.add(leafy, simple);
      // Both kinds are shown for the very first drawn frame, so the graphics chip has everything before anyone moves.
      treeSquares.push({ at: new T.Vector3(mid[0], groundAt(mid[0], mid[1]), -mid[1]), leafy, simple, near: true });
    }
  } else leafyTrees(round, scene);
  /** Stage only: the ground pictures, each with a fine and a coarse sheet (see layPicture). */
  const drapedPictures: { mesh: T.Mesh; fine: T.BufferGeometry; coarse: T.BufferGeometry; at: T.Vector3; reach: number; near: boolean; drawn: boolean }[] = [];
  /**
   * Stage only, before every drawn frame: each tree square shows its leafy trees near the camera and its simple ones
   * far away, and each ground picture its fine or coarse sheet (a gap between the two distances stops flicker).
   * Returns true when something was drawn in full detail only to warm it up, so one more frame is needed.
   */
  let treesWarmed = false;
  const pickDetail = () => {
    let again = false;
    for (const sq of treeSquares) {
      const d = camera.position.distanceTo(sq.at) - 60, near = treesWarmed ? (sq.near ? d < 210 : d < 170) : true;
      sq.near = near; sq.leafy.visible = near; sq.simple.visible = !near || !treesWarmed;
    }
    if (!treesWarmed && treeSquares.length) { treesWarmed = true; again = true; }
    for (const p of drapedPictures) {
      if (!p.drawn) { p.drawn = true; again = true; continue; } // its first frame uses the fine sheet
      const d = camera.position.distanceTo(p.at) - p.reach, near = p.near ? d < 450 : d < 380;
      if (near !== p.near || p.mesh.geometry !== (near ? p.fine : p.coarse)) { p.near = near; p.mesh.geometry = near ? p.fine : p.coarse; }
    }
    return again;
  };
  // Palms: tall ringed trunk, arching leaflet fronds.
  const frond = (() => {
    const parts: T.BufferGeometry[] = [];
    for (let i = 0; i < 14; i++) {
      const leaf = new T.PlaneGeometry(1, 0.42, 8, 1);
      const p = leaf.getAttribute("position");
      for (let j = 0; j < p.count; j++) { const x = p.getX(j) + 0.5; p.setXYZ(j, x, p.getY(j) * (1 - x * 0.35), 0.25 * x - x * x * 0.75); }
      leaf.rotateX(-Math.PI / 2);
      leaf.rotateZ((rand() - 0.5) * 0.3);
      leaf.rotateY((i / 14) * Math.PI * 2 + rand() * 0.2);
      parts.push(leaf);
    }
    return mergeGeometries(parts);
  })();
  const palmTrunk = new T.CylinderGeometry(0.2, 0.3, 1, 8).translate(0, 0.5, 0), palmBark = new T.MeshStandardMaterial({ color: "#8a7759", roughness: 1 });
  const plantPalms = (list: Tree[]) => {
    instanced(palmTrunk, palmBark, list, (t) => [t.x, g(t), -t.y, 1, t.height - 0.4, 1]);
    instanced(frond, fronds, list, (t) => [t.x, g(t) + t.height - 0.5, -t.y, Math.max(3.8, t.crown * 1.5), Math.max(3.8, t.crown * 1.5), Math.max(3.8, t.crown * 1.5)], true);
  };
  if (stage) { // Stage (HQ whole course, owner 2026-12-20): palms in ground squares too, so the ones off screen are skipped
    const bySquare = new Map<string, Tree[]>();
    for (const t of palms) {
      const key = `${Math.floor(t.x / 240)},${Math.floor(t.y / 240)}`, list = bySquare.get(key);
      if (list) list.push(t); else bySquare.set(key, [t]);
    }
    for (const list of bySquare.values()) plantPalms(list);
  } else plantPalms(palms);

  // ---- Hole-by-hole GPS view (owner 2026-12-18) ----
  // lng-lat -> local meters (x east, y north) and -> three.js position on the ground.
  const kk = width / (x1 - x0), cmx = (x0 + x1) / 2, cmy = (y0 + y1) / 2;
  const local = ([lng, lat]: number[]): [number, number] => [
    (((lng * Math.PI) / 180) * 6378137 - cmx) * kk, (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 6378137 - cmy) * kk];
  const onGround = ([x, y]: number[], lift = 0) => new T.Vector3(x, groundAt(x, y) + lift, -y);
  const YARD = 0.9144;
  // HQ labels many bunkers with the wrong hole, so bunkers go by which hole line they sit beside.
  const bunkerHoles = nearHoles(shapes, local);
  const byHole = (kind: string, n: number) => (shapes?.features ?? []).filter((f) => f.properties.kind === kind && (bunkerHoles.get(f) ?? f.properties.holes)?.includes(n));
  const holeNumbers = [...new Set((shapes?.features ?? []).filter((f) => f.properties.kind === "hole_line").flatMap((f) => f.properties.holes ?? []))].sort((a, b) => a - b);

  // Markers: you (blue dot), your line to the green, a tapped target (gold) with its two lines.
  const marker = (color: string, size: number) => {
    const m = new T.Mesh(new T.SphereGeometry(size, 20, 14), new T.MeshBasicMaterial({ color, depthTest: false, transparent: true }));
    m.renderOrder = 10; m.visible = false; scene.add(m); return m;
  };
  const you = marker("#2f80ff", 4), target = marker("#ffcc33", 3.5), flag = marker("#ffffff", 3);
  // The shot line: a thin white tube (plain lines are 1 pixel wide in WebGL).
  const routeLine = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: "#ffffff", depthTest: false, transparent: true, opacity: 0.85 }));
  routeLine.renderOrder = 9; scene.add(routeLine);
  const setRoute = (pts: T.Vector3[]) => { routeLine.geometry.dispose(); routeLine.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(pts), pts.length * 2, phone ? 0.4 : 0.7, 6, false); };
  // Bends the line up a little so it reads as a shot arc, and stays above trees near the middle.
  const arc = (a: T.Vector3, b: T.Vector3) => {
    const pts: T.Vector3[] = [], lift = a.distanceTo(b) * 0.05;
    for (let i = 0; i <= 32; i++) { const t = i / 32, p = a.clone().lerp(b, t); p.y += Math.sin(Math.PI * t) * lift + 0.5; pts.push(p); }
    return pts;
  };
  let current: { you: [number, number]; green: [number, number]; ring: [number, number][] } | null = null;

  // Front / back of the green along the line from `from` through the green's middle (where that line crosses the edge).
  const frontBack = (from: [number, number], mid: [number, number], ring: [number, number][]) => {
    const dx = mid[0] - from[0], dy = mid[1] - from[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
    const hitsAlong: number[] = [];
    for (let i = 0; i < ring.length - 1; i++) {
      const [ax, ay] = ring[i], [bx, by] = ring[i + 1], ex = bx - ax, ey = by - ay;
      const den = ux * ey - uy * ex;
      if (Math.abs(den) < 1e-9) continue;
      const t = ((ax - from[0]) * ey - (ay - from[1]) * ex) / den, u = ((ax - from[0]) * uy - (ay - from[1]) * ux) / den;
      if (u >= 0 && u <= 1 && t > 0) hitsAlong.push(t);
    }
    if (!hitsAlong.length) return { front: len, back: len };
    return { front: Math.min(...hitsAlong), back: Math.max(...hitsAlong) };
  };
  const yards = (m: number) => Math.round(m / YARD);

  const holeInfo = (n: number): HoleInfo | null => {
    if (!current) return null;
    const { you: from, green: mid, ring } = current;
    const { front, back } = frontBack(from, mid, ring);
    const dx = mid[0] - from[0], dy = mid[1] - from[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
    const hole = along((byHole("hole_line", n)[0].geometry.coordinates as number[][]).map(local));
    const toLine = ([x, y]: number[]) => Math.min(...hole.map((p) => Math.hypot(p[0] - x, p[1] - y)));
    const hazards = [...byHole("bunker", n), ...byHole("water", n), ...byHole("penalty_area", n)].map((f) => {
      const edge = along((f.geometry.coordinates as number[][][])[0].map(local));
      // Only the part beside this hole: a long lake can run on past it.
      const near = edge.filter((p) => toLine(p) <= 50);
      const far = (near.length ? near : edge).map(([x, y]) => (x - from[0]) * ux + (y - from[1]) * uy);
      return { kind: f.properties.kind === "bunker" ? "Bunker" : "Water", reach: yards(Math.max(0, Math.min(...far))), carry: yards(Math.max(...far)) };
    }).filter((h) => h.carry > 0).sort((a, b) => a.reach - b.reach);
    return { hole: n, front: yards(front), middle: yards(len), back: yards(back), hazards };
  };

  let fly: { from: T.Vector3; to: T.Vector3; lookFrom: T.Vector3; lookTo: T.Vector3; start: number } | null = null;
  const selectHole = (n: number): HoleInfo | null => {
    const line = byHole("hole_line", n)[0], green = byHole("green", n)[0];
    if (!line || !green) return null;
    const pts = (line.geometry.coordinates as number[][]).map(local);
    const ring = (green.geometry.coordinates as number[][][])[0].map(local);
    const mid = pts[pts.length - 1], tee = pts[0];
    current = { you: tee, green: mid, ring };
    you.position.copy(onGround(tee, 1.5)); you.visible = true;
    flag.position.copy(onGround(mid, 1.2)); flag.visible = true;
    target.visible = false;
    setRoute(arc(onGround(tee), onGround(mid)));
    scene.fog = haze;
    // Camera: behind and above the tee, looking down the hole.
    const dx = mid[0] - tee[0], dy = mid[1] - tee[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
    const eye: [number, number] = [tee[0] - ux * 45, tee[1] - uy * 45];
    const look: [number, number] = [tee[0] + ux * len * 0.42, tee[1] + uy * len * 0.42];
    fly = { from: camera.position.clone(), to: onGround(eye, 30 + len * 0.06), lookFrom: controls.target.clone(), lookTo: onGround(look), start: performance.now() };
    // ?close=1 starts 90 m short of the green, low down (to look at bunkers and green edges); ?close=40 starts 40 m short.
    const close = Number(new URLSearchParams(window.location.search).get("close"));
    if (close) {
      const back = close > 1 ? close : 90;
      fly.to = onGround([mid[0] - ux * back, mid[1] - uy * back], back / 4);
      fly.lookTo = onGround(mid);
      routeLine.visible = false;
    }
    if (stage) sharpen(n); // Stage (HQ whole course, owner 2026-12-20): full pictures for this hole, small for the last one
    return holeInfo(n);
  };

  /** Stand at a spot: moves the dot, the line and the yardages, and (unless told not to) the camera. */
  const standAt = (n: number, at: [number, number], moveCamera = true): HoleInfo | null => {
    if (!current) return null;
    current.you = at;
    you.position.copy(onGround(at, 1.5)); target.visible = false;
    const [gx, gy] = current.green, togo = Math.max(1, Math.hypot(gx - at[0], gy - at[1]));
    // Free roam: the line and the view go to the next mapped bend, then on to the green.
    const stops: Spot[] = roam ? pointsAhead(lineOf(n) as Spot[], at) : [current.green];
    const aim = Math.max(1, Math.hypot(stops[0][0] - at[0], stops[0][1] - at[1])), ux = (stops[0][0] - at[0]) / aim, uy = (stops[0][1] - at[1]) / aim;
    setRoute(stops.flatMap((stop, i) => arc(onGround(i ? stops[i - 1] : at), onGround(stop)).slice(i ? 1 : 0)));
    dirty = true;
    if (moveCamera) {
      fly = null;
      const ahead = togo * (phone ? 0.3 : 0.42); // a tall phone screen looks lower, so the hole fills it instead of sky
      Object.assign(controls, { minAzimuthAngle: -Infinity, maxAzimuthAngle: Infinity, minDistance: 0, maxDistance: Infinity });
      camera.position.copy(onGround([at[0] - ux * 45, at[1] - uy * 45], 18 + togo * 0.09));
      controls.target.copy(onGround([at[0] + ux * ahead, at[1] + uy * ahead]));
      if (roam && phone) {
        roamOn = roamLine(lineOf(n) as Spot[]);
        Object.assign(controls, { minDistance: 25, maxDistance: Math.max(150, phone.holeMeters + 70) }); // far enough to see the whole hole, before the haze starts
      } else if (phone) { // tee to green only: turn and zoom a little, never off the hole
        const turn = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z), away = camera.position.distanceTo(controls.target);
        Object.assign(controls, { minAzimuthAngle: turn - 0.6, maxAzimuthAngle: turn + 0.6, minDistance: away * 0.45, maxDistance: away * 1.15 });
      }
    }
    return holeInfo(n);
  };
  const lineOf = (n: number) => (byHole("hole_line", n)[0].geometry.coordinates as number[][]).map(local);
  /** Part way down the hole (0 = tee, 1 = green). */
  const walkTo = (n: number, part: number): HoleInfo | null => {
    const pts = lineOf(n);
    let left = part * pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0), at = pts[pts.length - 1];
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (left <= len) { at = [a[0] + ((b[0] - a[0]) * left) / len, a[1] + ((b[1] - a[1]) * left) / len]; break; }
      left -= len;
    }
    return standAt(n, at);
  };
  /** Back to where the hole opened (or to you, at the course). */
  const resetView = (n: number) => {
    controls.enableDamping = false; controls.update(); controls.enableDamping = true; // drop what is left of the last swipe
    if (current) standAt(n, current.you);
  };
  /** The phone's real location. Null when it isn't on this hole. */
  let cameraAt: [number, number] | null = null;
  const standHere = (n: number, lngLat: number[]): HoleInfo | null => {
    const at = local(lngLat);
    if (Math.min(...along(lineOf(n)).map((p) => Math.hypot(p[0] - at[0], p[1] - at[1]))) > 70) { cameraAt = null; return null; }
    // Small steps move only the dot, so the view doesn't jump while you look around.
    const move = !cameraAt || !roam && Math.hypot(at[0] - cameraAt[0], at[1] - cameraAt[1]) > 25;
    if (move) cameraAt = at;
    return standAt(n, at, move);
  };

  // Tap the ground: distance from you to that spot, and from there to the middle of the green.
  const ray = new T.Raycaster(), pointer = new T.Vector2();
  let down: [number, number] | null = null, tapListener: ((info: TapInfo) => void) | null = null;
  // Free roam: the fingers on the glass. Two fingers are never a tap, and twisting them turns the view.
  const fingers = new Map<number, [number, number]>();
  const TWIST_START = 0.14; // radians (8 degrees) before a pinch counts as a twist
  let twisted = 0;
  const twist = () => { const [a, b] = [...fingers.values()]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  const onFinger = (e: PointerEvent) => {
    if (!roam || !fingers.has(e.pointerId)) return;
    const was = fingers.size === 2 ? twist() : 0;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size !== 2) return;
    const turned = Math.atan2(Math.sin(twist() - was), Math.cos(twist() - was));
    twisted += turned;
    if (Math.abs(twisted) < TWIST_START) return;
    camera.position.sub(controls.target).applyAxisAngle(new T.Vector3(0, 1, 0), turned).add(controls.target);
    dirty = true;
  };
  const onFingerGone = (e: PointerEvent) => { fingers.delete(e.pointerId); };
  const onDown = (e: PointerEvent) => { fingers.set(e.pointerId, [e.clientX, e.clientY]); twisted = 0; down = roam && fingers.size > 1 ? null : [e.clientX, e.clientY]; };
  const onUp = (e: PointerEvent) => {
    if (stage) return; // Stage (HQ whole course, owner 2026-12-20): HQ's click places pieces, so no gold target
    if (!down || !current || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObject(ground)[0];
    if (!hit) return;
    const spot: [number, number] = [hit.point.x, -hit.point.z];
    target.position.copy(onGround(spot, 1.2)); target.visible = true; dirty = true;
    const from = onGround(current.you), to = onGround(current.green), at = onGround(spot);
    setRoute([...arc(from, at), ...arc(at, to).slice(1)]);
    tapListener?.({ toTarget: yards(Math.hypot(spot[0] - current.you[0], spot[1] - current.you[1])), targetToGreen: yards(Math.hypot(current.green[0] - spot[0], current.green[1] - spot[1])) });
  };
  renderer.domElement.addEventListener("pointerdown", onDown);
  renderer.domElement.addEventListener("pointerup", onUp);
  renderer.domElement.addEventListener("pointermove", onFinger);
  for (const gone of ["pointerup", "pointercancel"] as const) renderer.domElement.addEventListener(gone, onFingerGone);

  // Top-down scoring view (owner 2026-12-19): the page draws its own markers over the picture, so the 3D ones go;
  // no haze (looking down from high up, it would hide the ground). Nothing is drawn until the page sets a view.
  if (topCam) scene.remove(you, target, flag, routeLine);
  if (stage) scene.remove(you, target, flag, routeLine); // Stage (HQ whole course, owner 2026-12-20): no GPS extras in HQ
  const topHeight = topCam ? heights.reduce((high, h) => Math.max(high, h), -Infinity) + 400 : 0;
  const drawTop = (cam: T.OrthographicCamera) => {
    scene.fog = null;
    if (!topView) return;
    if (topView.ground) { // the 3D view (free roam, owner 2026-12-31): same page, same touch maths (topDown.ts tiltCamera)
      scene.fog = haze; // low down the far ground fades into the sky, as in Scout
      const { eye, look } = tiltCamera(topView);
      camera.clearViewOffset(); camera.fov = TILT_FOV; camera.aspect = topView.w / topView.h; camera.near = 1; camera.far = 4000;
      camera.position.set(eye[0], eye[2], -eye[1]); camera.up.set(0, 1, 0); camera.lookAt(look[0], look[2], -look[1]);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      return;
    }
    const v = topView, halfW = (v.w / 2) * v.mpp, halfH = (v.h / 2) * v.mpp;
    cam.position.set(v.cx, topHeight, -v.cy);
    cam.up.set(Math.cos(v.rot), 0, -Math.sin(v.rot)); // screen up = this ground direction
    cam.lookAt(v.cx, 0, -v.cy);
    Object.assign(cam, { left: -halfW, right: halfW, top: halfH, bottom: -halfH });
    cam.updateProjectionMatrix();
    renderer.render(scene, cam);
  };

  /** Free roam's bounds, after every move: the spot looked at, then the eye, then the ground and trees under the eye. */
  const keepOnHole = (line: Spot[]) => {
    const look = controls.target, eye = camera.position;
    const [x, y] = keepNear(line, [look.x, -look.z], LOOK_SIDE), dx = x - look.x, dz = -y - look.z;
    if (Math.abs(dx) + Math.abs(dz) > 1e-4) { look.x += dx; look.z += dz; eye.x += dx; eye.z += dz; dirty = true; }
    const high = groundAt(look.x, -look.z) - look.y; // the spot looked at follows the ground
    if (Math.abs(high) > 0.02) { look.y += high * 0.2; eye.y += high * 0.2; dirty = true; }
    const share = eyeShare(line, [look.x, -look.z], [eye.x, -eye.z]);
    if (share < 0.9999) { // too far out: keep the distance but come over the hole, so zooming out ends in a bird's-eye view
      const off = eye.clone().sub(look), far = off.length();
      off.x *= share; off.z *= share; off.y = Math.sqrt(Math.max(0, far * far - off.x * off.x - off.z * off.z));
      eye.copy(look).add(off); dirty = true;
    }
    let floor = groundAt(eye.x, -eye.z) + 3;
    for (const t of data.trees) if (eye.y < 45 + floor && Math.hypot(t.x - eye.x, t.y + eye.z) < t.crown + 1.5) floor = Math.max(floor, t.base + t.height + 1.5);
    if (eye.y < floor - 0.02) { eye.y += Math.max(0.02, (floor - eye.y) * 0.25); dirty = true; } // rises over a tree instead of jumping
  };

  let frame = 0;
  const tick = () => {
    if (stage) { // Stage (HQ whole course, owner 2026-12-20): draw on demand, a fly or a page callback asks for a draw
      if (fly) dirty = true;
      const now = performance.now();
      for (const run of frameRuns) if (run(now)) dirty = true;
    }
    if (fly) {
      const t = Math.min(1, (performance.now() - fly.start) / 1400), e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      camera.position.lerpVectors(fly.from, fly.to, e); controls.target.lerpVectors(fly.lookFrom, fly.lookTo, e);
      if (t >= 1) fly = null;
    }
    waterTime.value = performance.now() / 1000;
    controls.update();
    if (roamOn) keepOnHole(roamOn);
    if (stage) { // free roam never sinks under the ground it is flying over
      const floor = groundAt(camera.position.x, -camera.position.z) + 1.6;
      if (camera.position.y < floor) { camera.position.y = floor; dirty = true; }
    }
    frame = requestAnimationFrame(tick);
    if (phone && !dirty) return;
    if (stage) { // moving mode (see sharpRatio above)
      const now = performance.now();
      if (cameraMoved) { cameraMoved = false; lastMoveAt = now; if (!soft) { soft = true; renderer.setPixelRatio(movingRatio); } }
      else if (soft && now - lastMoveAt > 160) { soft = false; renderer.setPixelRatio(sharpRatio); dirty = true; }
    }
    if (stage && !dirty) return; // Stage (HQ whole course, owner 2026-12-20): an idle view does no graphics work
    dirty = false;
    if (topCam) { drawTop(topCam); return; } // Top-down scoring view (owner 2026-12-19)
    // On a phone the dots keep the same size on screen, near or far.
    if (phone) for (const [dot, px, size] of [[you, 9, 4], [target, 8, 3.5], [flag, 6, 3]] as const) {
      dot.scale.setScalar((px * 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.distanceTo(dot.position)) / host.clientHeight / size);
    }
    const warmUp = stage ? pickDetail() : false;
    renderer.render(scene, camera);
    if (phone?.tapAt) {
      const at = target.visible ? target.position.clone().project(camera) : null;
      phone.tapAt(at && at.z < 1 && Math.abs(at.x) < 1.1 && Math.abs(at.y) < 1.1 ? { x: ((at.x + 1) / 2) * host.clientWidth, y: ((1 - at.y) / 2) * host.clientHeight } : null);
    }
    if (stage) countDraw(); // Stage (HQ whole course, owner 2026-12-20)
    if (warmUp) dirty = true; // that frame drew something in full detail just to warm it up: draw once more, the right way
  };
  tick();
  // ---- Gemini pictures (owner 2026-12-19) ----
  // Straight-down pictures Gemini re-drew from the USGS photo, laid back over exactly the same ground.
  // public/dev/gemini/pete-dye-square-N.jpg = one 400 m square (squares.ts; photos come from scripts/scenery/exportSquares.ts).
  // public/dev/gemini/pete-dye-hole-N.jpg = the first test, a wide square around one hole; finished squares cover it.
  const holeBox = (n: number) => {
    const pts: [number, number][] = [];
    for (const f of (shapes?.features ?? []).filter((x) => x.properties.holes?.includes(n))) {
      const c = f.geometry.coordinates as number[][][] & number[][] & number[];
      const flat: number[][] = f.geometry.type === "Polygon" ? c[0] : f.geometry.type === "LineString" ? c : f.geometry.type === "Point" ? [c as unknown as number[]] : [];
      for (const q of flat) pts.push(local(q));
    }
    if (!pts.length) return null;
    const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    return { cx, cy, side: Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) + 80 };
  };
  // Bunkers dug into the ground: the satellite photo's version here, each Gemini picture adds its own on top.
  const bunkerRings = (shapes?.features ?? []).filter((f) => f.properties.kind === "bunker" && f.geometry.type === "Polygon")
    .map((f) => (f.geometry.coordinates as number[][][])[0].map(local));
  const bowls = bunkerRings.length ? bunkerBowls(bunkerRings, groundAt, sun.position) : null;
  const cutBunkers = bunkerRings.length ? bunkerCutter(bunkerRings, width, depth, phone ? 2048 : 4096) : null;
  let photoBowls: T.Mesh | null = null;
  if (bowls && cutBunkers) {
    cutBunkers(ground.material);
    photoBowls = new T.Mesh(partUnder(bowls, 0, 0, width, depth), new T.MeshStandardMaterial({ map: photo, vertexColors: true, roughness: 0.95 }));
    photoBowls.receiveShadow = true;
    photoBowls.visible = !enhancedOn;
    scene.add(photoBowls);
  }
  // Pictures that came back from Gemini, laid on the ground with soft edges so neighbors blend.
  const geminiGroup = new T.Group();
  scene.add(geminiGroup);
  let geminiListener: (count: number) => void = () => {};
  const edgeFade = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const x = c.getContext("2d")!; x.fillStyle = "#000"; x.fillRect(0, 0, 256, 256);
    x.filter = "blur(4px)"; x.fillStyle = "#fff"; x.fillRect(8, 8, 240, 240);
    return new T.CanvasTexture(c);
  })();
  // Stage (HQ whole course, owner 2026-12-20): `url` and `done` are only passed by the stage, which says where the
  // picture is and hears when it is laid (or null when it failed).
  const layPicture = (file: string, b: { cx: number; cy: number; side: number }, order: number, url?: string, done?: (picture: T.Group | null) => void) => {
    new T.TextureLoader().load(url ?? `/dev/gemini/${file}.jpg`, (tex) => {
      if (done && disposed) { tex.dispose(); return; } // Stage (HQ whole course, owner 2026-12-20)
      tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const draped = (stepM: number) => {
        const segs = Math.ceil(b.side / stepM), sheet = new T.PlaneGeometry(b.side, b.side, segs, segs);
        sheet.rotateX(-Math.PI / 2); sheet.translate(b.cx, 0, -b.cy);
        const gp = sheet.getAttribute("position");
        for (let i = 0; i < gp.count; i++) gp.setY(i, groundAt(gp.getX(i), -gp.getZ(i)) + 0.2);
        sheet.computeVertexNormals();
        return sheet;
      };
      // Stage (HQ whole course, owner 2026-12-20): the near sheet sits exactly on the ground's own grid (same corners,
      // same triangles, 0.2 m up), so it hugs the ground with a quarter of the triangles of the 2 m sheet. The picture
      // still covers its own box: the sheet is a little bigger and the soft edge hides the extra.
      const onGroundGrid = () => {
        const sx = width / (columns - 1), sz = depth / (rows - 1), west = b.cx - b.side / 2, south = b.cy - b.side / 2;
        const i0 = Math.max(0, Math.floor((west + width / 2) / sx)), i1 = Math.min(columns - 1, Math.ceil((west + b.side + width / 2) / sx));
        const j0 = Math.max(0, Math.floor((south + depth / 2) / sz)), j1 = Math.min(rows - 1, Math.ceil((south + b.side + depth / 2) / sz));
        if (i1 <= i0 || j1 <= j0) return draped(2);
        const xa = i0 * sx - width / 2, xb = i1 * sx - width / 2, ya = j0 * sz - depth / 2, yb = j1 * sz - depth / 2;
        const sheet = new T.PlaneGeometry(xb - xa, yb - ya, i1 - i0, j1 - j0);
        sheet.rotateX(-Math.PI / 2); sheet.translate((xa + xb) / 2, 0, -(ya + yb) / 2);
        const gp = sheet.getAttribute("position"), uv = sheet.getAttribute("uv");
        for (let i = 0; i < gp.count; i++) {
          const x = gp.getX(i), north = -gp.getZ(i);
          gp.setY(i, groundAt(x, north) + 0.2);
          uv.setXY(i, (x - west) / b.side, (north - south) / b.side);
        }
        sheet.computeVertexNormals();
        return sheet;
      };
      const geo = done ? onGroundGrid() : draped(2);
      // No depth writing: overlapping pictures blend in order instead of flickering against each other.
      const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ map: tex, alphaMap: edgeFade, transparent: true, depthWrite: false, roughness: 0.95,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }));
      mesh.receiveShadow = true; mesh.renderOrder = order;
      // Stage (HQ whole course, owner 2026-12-20): a picture is 80,000 triangles and a course has about 18 of them. Far
      // from the camera a much coarser sheet looks the same, so each picture keeps both and pickDetail() swaps them.
      // It starts on the fine one so the graphics chip has it before anyone flies close.
      if (done) drapedPictures.push({ mesh, fine: geo, coarse: draped(16), at: new T.Vector3(b.cx, groundAt(b.cx, b.cy), -b.cy), reach: b.side * 0.75, near: true, drawn: false });
      const picture = new T.Group();
      picture.add(mesh);
      if (bowls && cutBunkers) {
        cutBunkers(mesh.material);
        const dug = new T.Mesh(partUnder(bowls, b.cx, b.cy, b.side, b.side), new T.MeshStandardMaterial({ map: tex, alphaMap: edgeFade, vertexColors: true,
          transparent: true, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 })); // a bigger offset lets the far side show through the front lip
        dug.receiveShadow = true; dug.renderOrder = order;
        picture.add(dug);
      }
      if (roofGeo) { // the same picture on the roofs under it
        const tiles = new T.Mesh(partUnder(roofGeo, b.cx, b.cy, b.side, b.side), new T.MeshStandardMaterial({ map: tex, alphaMap: edgeFade, side: T.DoubleSide,
          transparent: true, depthWrite: false, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 }));
        tiles.receiveShadow = true; tiles.renderOrder = order;
        picture.add(tiles);
      }
      geminiGroup.add(picture);
      geminiListener(geminiGroup.children.length);
      done?.(picture); // Stage (HQ whole course, owner 2026-12-20)
    }, undefined, () => { /* no picture here yet */ done?.(null); });
  };
  if (shapes && !phone && !stage) { // Stage (HQ whole course, owner 2026-12-20): the stage asks for its own pictures below
    for (const n of holeNumbers) { const b = holeBox(n); if (b) layPicture(`pete-dye-hole-${n}`, b, 1); }
    for (const q of courseSquares(width, depth)) layPicture(`pete-dye-square-${q.n}`, { ...q, side: SQUARE_SIDE }, 2);
  }
  // Stage (HQ whole course, owner 2026-12-20): only the pictures the course file lists. After the photo is ready every
  // small copy loads, nearest to the view first, three at a time; picking a hole swaps in the full pictures that touch
  // it and puts the last hole's back to small. Swapping only changes the texture (the meshes stay), and the texture
  // that is no longer shown is freed from the graphics chip.
  type StagePicture = { key: string; box: Box; order: number; files: PictureFiles; picture: T.Group | null; small: T.Texture | null; full: T.Texture | null; fullLoading: boolean };
  const squareAt = new Map(courseSquares(width, depth).map((q) => [q.n, q]));
  const stagePictures: StagePicture[] = !stage ? [] : Object.entries(stage.pictures).flatMap(([key, files]): StagePicture[] => {
    const [kind, num] = key.split("-"), n = Number(num), q = kind === "square" ? squareAt.get(n) : undefined;
    const box = kind === "hole" ? holeBox(n) : q ? { cx: q.cx, cy: q.cy, side: SQUARE_SIDE } : null;
    return box ? [{ key, box, order: kind === "hole" ? 1 : 2, files, picture: null, small: null, full: null, fullLoading: false }] : [];
  });
  let smallWaiting: StagePicture[] = [], fullWaiting: StagePicture[] = [], loading = 0, sharpKeys = new Set<string>(), sharpAt: [number, number] | null = null;
  const mapOf = (picture: T.Group) => (picture.children[0] as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>).material.map;
  /** Put `tex` on every part of the picture (ground, dug bunkers, roofs share one texture) and hand back the old one. */
  const swapMap = (picture: T.Group, tex: T.Texture) => {
    const old = mapOf(picture);
    for (const part of picture.children) (part as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>).material.map = tex;
    dirty = true;
    return old;
  };
  const pump = () => {
    while (!disposed && loading < 3) {
      const small = smallWaiting.shift(), p = small ?? fullWaiting.shift();
      if (!p) return;
      if (small) {
        loading += 1;
        layPicture(p.key, p.box, p.order, p.files.small, (picture) => {
          loading -= 1;
          if (disposed) return;
          if (picture) { p.picture = picture; p.small = mapOf(picture); if (sharpKeys.has(p.key)) fullWaiting.push(p); }
          dirty = true; pump();
        });
        continue;
      }
      if (!sharpKeys.has(p.key) || !p.picture || p.full || p.fullLoading) continue;
      loading += 1; p.fullLoading = true;
      new T.TextureLoader().load(p.files.full, (tex) => {
        loading -= 1; p.fullLoading = false;
        if (disposed) { tex.dispose(); return; }
        tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        if (sharpKeys.has(p.key) && p.picture && !p.full) { swapMap(p.picture, tex)?.dispose(); p.full = tex; } else tex.dispose();
        dirty = true; pump();
      }, undefined, () => { loading -= 1; p.fullLoading = false; pump(); }); // a picture that fails stays small
    }
  };
  function startPictures() {
    smallWaiting = pictureQueue(stagePictures, sharpAt ?? [controls.target.x, -controls.target.z]); // a hole picked while the photo loaded goes first
    pump();
  }
  const sharpen = (n: number) => {
    const b = holeBox(n);
    sharpKeys = new Set(b ? stagePictures.filter((p) => boxesTouch(p.box, b)).map((p) => p.key) : []);
    for (const p of stagePictures) if (p.full && !sharpKeys.has(p.key) && p.picture && p.small) { swapMap(p.picture, p.small); p.full.dispose(); p.full = null; }
    if (b) { // the picked hole's pictures come first
      sharpAt = [b.cx, b.cy];
      smallWaiting = pictureQueue(smallWaiting, [b.cx, b.cy]);
      fullWaiting = pictureQueue(stagePictures.filter((p) => sharpKeys.has(p.key) && p.picture && !p.full), [b.cx, b.cy]);
    }
    pump();
  };
  const onLost = () => { if (!disposed && stage) stage.failed(); };
  if (stage) renderer.domElement.addEventListener("webglcontextlost", onLost);
  const stageTools: StageTools | null = !stage ? null : {
    scene, camera, controls, canvas: renderer.domElement, ground, local, groundAt,
    lngLat: ([x, north]) => [((x / kk + cmx) / 6378137) * (180 / Math.PI), (2 * Math.atan(Math.exp((north / kk + cmy) / 6378137)) - Math.PI / 2) * (180 / Math.PI)],
    redraw() { dirty = true; },
    shadows() { renderer.shadowMap.needsUpdate = true; dirty = true; },
    onFrame(run) { frameRuns.add(run); dirty = true; return () => { frameRuns.delete(run); }; },
    overview() { fly = { from: camera.position.clone(), to: home.eye.clone(), lookFrom: controls.target.clone(), lookTo: home.look.clone(), start: performance.now() }; scene.fog = null; dirty = true; },
    draws: () => drawCount,
  };
  const stageOff = () => {
    disposed = true; smallWaiting = []; fullWaiting = []; frameRuns.clear(); hostSize?.disconnect();
    renderer.domElement.removeEventListener("webglcontextlost", onLost); // before forceContextLoss, which fires it
    for (const p of stagePictures) { p.small?.dispose(); p.full?.dispose(); }
    for (const p of drapedPictures) { p.fine.dispose(); p.coarse.dispose(); }
    photo.dispose();
    delete host.dataset.draws; delete host.dataset.ready;
  };

  // The phone's yardage panel covers the bottom, so slide the view up to keep "you" above it.
  const lift = () => { if (phone) camera.setViewOffset(host.clientWidth, host.clientHeight, 0, 110, host.clientWidth, host.clientHeight); };
  lift();
  const resize = () => { renderer.setSize(host.clientWidth, host.clientHeight); camera.aspect = host.clientWidth / host.clientHeight; lift(); camera.updateProjectionMatrix(); dirty = true; };
  window.addEventListener("resize", resize);
  // Stage (HQ whole course, owner 2026-12-20): HQ's host changes size without the window (the Build panel opens beside
  // it), so follow the host itself. Skipped while the host has no size (hidden or not laid out yet).
  const hostSize = stage ? new ResizeObserver(() => { if (host.clientWidth > 0 && host.clientHeight > 0) resize(); }) : null;
  hostSize?.observe(host);
  return {
    counts: { buildings: data.buildings.length, trees: trees.length, palms: palms.length, shapes: shapes?.features.length ?? 0 },
    holes: holeNumbers,
    selectHole,
    walkTo,
    standHere, resetView,
    renderer,
    /** Top-down scoring view (owner 2026-12-19): null unless `phone.topDown`. show(view) draws the hole from straight above (topDown.ts View). */
    topDown: topCam ? { show(view: TopView) { topView = { ...view, inset: { ...view.inset } }; dirty = true; } } : null,
    onGemini(listener: (count: number) => void) { geminiListener = listener; listener(geminiGroup.children.length); },
    showGemini(on: boolean) { geminiGroup.visible = on; },
    onTap(listener: (info: TapInfo) => void) { tapListener = listener; },
    /** Show or hide our traced shapes (compare with the photo underneath). */
    showShapes(on: boolean) { enhancedOn = on; courseSurfaces.visible = on; if (shapeLayer) shapeLayer.visible = on; if (water) water.visible = on; if (photoBowls) photoBowls.visible = !on; },
    // Replay tools (owner 2026-12-20): for outside code (the website replay, components/website/replay/) to add its own
    // objects, read the ground, move the camera and ask for a redraw. Nothing here runs unless someone calls it.
    tools: {
      scene, camera, controls,
      /** lng-lat -> three.js x (east) and z (south), on the same ground as everything above. */
      toScene(lngLat: number[]) { const [x, y] = local(lngLat); return { x, z: -y }; },
      /** Ground height under three.js (x, z). */
      heightAt(x: number, z: number) { return groundAt(x, -z); },
      /** Draw again on the next frame (a phone scene only draws when something changed). */
      requestDraw() { dirty = true; },
    },
    // Stage (HQ whole course, owner 2026-12-20): null unless `stage` was passed. Named stageTools because `tools` above is the replay's.
    stageTools,
    dispose() { if (stage) stageOff(); renderer.domElement.removeEventListener("pointerdown", onDown); renderer.domElement.removeEventListener("pointerup", onUp); cancelAnimationFrame(frame); window.removeEventListener("resize", resize); controls.dispose(); renderer.dispose(); renderer.forceContextLoss(); host.removeChild(renderer.domElement); },
  };
}
