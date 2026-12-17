import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import data from "@/lib/dev/pebble18Proof.json";

// Original procedural art, using the existing OSM fixture for plan geometry.
// Elevation, coastline, vegetation dimensions and flight are art direction, not survey data.
type Hooks = { onShotEnd: () => void; onPlace: (yards: number) => void; onError: () => void };
export type StyleScene = { view: (name: string) => void; light: (name: string) => void; replay: () => void; place: (on: boolean) => void; dispose: () => void };
const W = 620, D = 850, X0 = -200, Z0 = -680;
const origin = data.line[0], last = data.line[data.line.length - 1];
const cos = Math.cos(origin[1] * Math.PI / 180);
const east = (last[0] - origin[0]) * 111320 * cos, north = (last[1] - origin[1]) * 111320;
const length = Math.hypot(east, north);
function local(p: number[]) {
  const e = (p[0] - origin[0]) * 111320 * cos, n = (p[1] - origin[1]) * 111320;
  return new T.Vector2((e * north - n * east) / length, -(e * east + n * north) / length);
}
const line = data.line.map(local);
const shapes = data.shapes.map(s => ({ kind: s.kind, points: s.ring.map(local) }));
const treePoints = data.trees.map(local);
const bunkers = shapes.filter(s => s.kind === "bunker").map(s => ({ ...s,
  minX: Math.min(...s.points.map(p => p.x)), maxX: Math.max(...s.points.map(p => p.x)),
  minZ: Math.min(...s.points.map(p => p.y)), maxZ: Math.max(...s.points.map(p => p.y)),
}));
function sandDepth(x: number, z: number) {
  for (const b of bunkers) {
    if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) continue;
    let inside = false, distance = Infinity;
    for (let i = 0, j = b.points.length - 1; i < b.points.length; j = i++) {
      const a = b.points[i], c = b.points[j];
      if ((a.y > z) !== (c.y > z) && x < (c.x - a.x) * (z - a.y) / (c.y - a.y) + a.x) inside = !inside;
      const dx = c.x - a.x, dz = c.y - a.y, t = clamp(((x - a.x) * dx + (z - a.y) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      distance = Math.min(distance, Math.hypot(x - a.x - dx * t, z - a.y - dz * t));
    }
    if (inside) return .9 * T.MathUtils.smoothstep(distance, 0, 2.5);
  }
  return 0;
}
function random(seed = 18) { let n = seed; return () => { n = (Math.imul(1664525, n) + 1013904223) | 0; return (n >>> 0) / 4294967296; }; }
const clamp = T.MathUtils.clamp;
function centerX(z: number) {
  for (let i = 1; i < line.length; i++) if (z >= line[i].y) {
    const t = clamp((z - line[i - 1].y) / (line[i].y - line[i - 1].y), 0, 1);
    return T.MathUtils.lerp(line[i - 1].x, line[i].x, t);
  }
  return 0;
}
function coast(z: number) { return centerX(z) - 43 + Math.sin(z * .033) * 4 + Math.sin(z * .12) * 1.7; }
function ground(x: number, z: number) {
  const inland = x - coast(z);
  const roll = 1.1 * Math.sin(z * .019) + .65 * Math.cos(x * .035 + z * .009);
  return -2.8 + 8 * T.MathUtils.smoothstep(inland, -9, 11) + roll * T.MathUtils.smoothstep(inland, 0, 24) + Math.max(0, x - 125) * .025 - sandDepth(x, z);
}
function foliageTexture() {
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!, r = random(724);
  // A cutout of many small cypress sprays, not an opaque canopy-shaped blob.
  for (let branch = 0; branch < 9; branch++) {
    const a = branch * 2.399, ex = 128 + Math.cos(a) * (65 + r() * 45), ey = 128 + Math.sin(a) * (65 + r() * 45);
    ctx.strokeStyle = "#848779"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(128, 140); ctx.lineTo(ex, ey); ctx.stroke();
    for (let j = 0; j < 50; j++) {
      const t = r(), spread = Math.sin(t * Math.PI) * 25 + 6;
      const x = 128 + (ex - 128) * t + (r() - .5) * spread, y = 140 + (ey - 140) * t + (r() - .5) * spread;
      const shade = Math.floor(150 + r() * 105); ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.beginPath(); ctx.ellipse(x, y, 2 + r() * 3.5, 1 + r() * 2, a + (r() - .5), 0, Math.PI * 2); ctx.fill();
    }
  }
  const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  return map;
}
function surfaceTexture() {
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = 2048;
  const ctx = canvas.getContext("2d")!;
  const rng = random(55), sx = 2048 / W, sz = 2048 / D;
  const pixel = (p: T.Vector2) => [(p.x - X0) * sx, (p.y - Z0) * sz];
  ctx.fillStyle = "#73814b"; ctx.fillRect(0, 0, 2048, 2048);
  // Broad, low-contrast variation keeps the rough from looking like a flat plastic sheet.
  for (let i = 0; i < 900; i++) {
    const x = rng() * 2048, y = rng() * 2048, r = 20 + rng() * 100;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, i % 2 ? "#a9a56b28" : "#2e51362b"); g.addColorStop(1, "#73814b00");
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function path(points: T.Vector2[]) { ctx.beginPath(); points.forEach((p, i) => { const [x, y] = pixel(p); if (!i) ctx.moveTo(x, y); else ctx.lineTo(x, y); }); ctx.closePath(); }
  for (const kind of ["fairway", "tee", "green", "bunker"]) for (const s of shapes.filter(s => s.kind === kind)) {
    path(s.points);
    ctx.lineJoin = "round";
    ctx.lineWidth = kind === "bunker" ? 9 : 17;
    ctx.strokeStyle = kind === "bunker" ? "#465f32" : "#567c43"; ctx.stroke();
    ctx.fillStyle = ({ fairway: "#63934c", green: "#8ead60", tee: "#73954e", bunker: "#dfcfaa" } as Record<string, string>)[kind]; ctx.fill();
    ctx.save(); ctx.clip();
    if (kind !== "bunker") {
      ctx.translate(1024, 1024); ctx.rotate(-.22);
      for (let y = -3000; y < 3000; y += 67) { ctx.fillStyle = "#c9dd9b12"; ctx.fillRect(-3000, y, 6000, 33); }
    } else {
      ctx.shadowColor = "#605b3c"; ctx.shadowBlur = 12; ctx.lineWidth = 8; ctx.strokeStyle = "#b5a275"; ctx.stroke();
    }
    ctx.restore();
  }
  // Fine grain is generated locally, with no downloaded textures.
  for (let i = 0; i < 240000; i++) { ctx.fillStyle = i % 3 ? "#fff6cf0b" : "#182c2010"; ctx.fillRect(rng() * 2048, rng() * 2048, .5 + rng() * 1.4, .5 + rng() * 1.7); }
  // Exposed stone and a warm scrub fringe follow the artistic coastline.
  for (let iz = 0; iz < 2048; iz++) {
    const z = Z0 + iz / sz, x = (coast(z) - X0) * sx;
    const g = ctx.createLinearGradient(x - 15, 0, x + 34, 0);
    g.addColorStop(0, "#676c60"); g.addColorStop(.45, "#a89976"); g.addColorStop(.72, "#aea373"); g.addColorStop(1, "#8b905000");
    ctx.fillStyle = g; ctx.fillRect(x - 17, iz, 52, 1);
  }
  const texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = 8;
  return texture;
}

export function createStyleScene(host: HTMLDivElement, hooks: Hooks): StyleScene {
  const rng = random(), scene = new T.Scene();
  scene.background = new T.Color("#c6d5d0"); scene.fog = new T.FogExp2("#c6d5d0", .00125);
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
  host.appendChild(renderer.domElement);
  const camera = new T.PerspectiveCamera(43, 1, .3, 2600);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = .065; controls.maxPolarAngle = Math.PI * .485;
  controls.minDistance = 12; controls.maxDistance = 750; controls.enablePan = true;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hemi = new T.HemisphereLight("#d4e7ee", "#77724a", 1.25); scene.add(hemi);
  const sun = new T.DirectionalLight("#ffe0a5", 2.7);
  sun.position.set(-110, 170, -80); sun.target.position.set(35, 0, -290);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -340, right: 340, top: 340, bottom: -340, near: 1, far: 800 });
  sun.shadow.bias = -.00015; sun.shadow.normalBias = .18; sun.shadow.radius = 2;
  scene.add(sun, sun.target);

  const texture = surfaceTexture();
  const terrainGeometry = new T.PlaneGeometry(W, D, 200, 260); terrainGeometry.rotateX(-Math.PI / 2);
  const pos = terrainGeometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + X0 + W / 2, z = pos.getZ(i) + Z0 + D / 2;
    pos.setXYZ(i, x, ground(x, z), z);
    // Plane's default UV v is reversed relative to our north-to-south canvas.
    terrainGeometry.attributes.uv.setXY(i, (x - X0) / W, 1 - (z - Z0) / D);
  }
  terrainGeometry.computeVertexNormals();
  const turf = new T.MeshStandardMaterial({ map: texture, roughness: .97 });
  const terrain = new T.Mesh(terrainGeometry, turf); terrain.receiveShadow = true; scene.add(terrain);

  // Bunker bowls are placed over the mapped sand footprints. Their raised outer rim joins the terrain.
  const sand = new T.MeshStandardMaterial({ color: "#ecdbb5", roughness: 1 });
  for (const s of shapes.filter(s => s.kind === "bunker")) {
    const shape = new T.Shape(s.points.map(p => new T.Vector2(p.x, -p.y)));
    const outline = new T.ShapeGeometry(shape); outline.rotateX(-Math.PI / 2);
    const source = outline.toNonIndexed(), vertices: number[] = [], attr = source.attributes.position;
    function subdivide(a: T.Vector3, b: T.Vector3, c: T.Vector3, level: number) {
      if (level < 5 && Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) > 2) {
        const ab = a.clone().lerp(b, .5), bc = b.clone().lerp(c, .5), ca = c.clone().lerp(a, .5);
        subdivide(a, ab, ca, level + 1); subdivide(ab, b, bc, level + 1); subdivide(ca, bc, c, level + 1); subdivide(ab, bc, ca, level + 1);
      } else for (const v of [a, b, c]) vertices.push(v.x, ground(v.x, v.z) + .09, v.z);
    }
    for (let i = 0; i < attr.count; i += 3) subdivide(new T.Vector3().fromBufferAttribute(attr, i), new T.Vector3().fromBufferAttribute(attr, i + 1), new T.Vector3().fromBufferAttribute(attr, i + 2), 0);
    outline.dispose(); source.dispose();
    const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, sand); mesh.receiveShadow = true; scene.add(mesh);
    const edge = s.points.map(p => new T.Vector3(p.x, ground(p.x, p.y) + .22, p.y));
    const lip = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(edge, true, "centripetal"), Math.min(200, edge.length * 2), .12, 5, true), new T.MeshStandardMaterial({ color: "#7d8350", roughness: 1 }));
    lip.castShadow = true; lip.receiveShadow = true; scene.add(lip);
  }

  const waterMaterial = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, warm: { value: 1 } },
    vertexShader: `varying vec3 world; void main(){world=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
    fragmentShader: `varying vec3 world; uniform float time; uniform float warm;
      void main(){ vec2 p=world.xz; float w=sin(p.x*.36+p.y*.15+time*.8)*sin(p.y*.48-p.x*.08-time*.6);
        float small=sin(p.x*1.9+p.y*.9+time)*sin(p.y*1.3-time); float glint=pow(max(0.,w*.7+small*.3),9.);
        vec3 deep=mix(vec3(.012,.065,.078),vec3(.023,.12,.13),.5+.5*sin(p.y*.007));
        vec3 col=deep+w*.008+glint*mix(vec3(.20,.30,.30),vec3(.40,.36,.23),warm)*.18;
        float farFade=smoothstep(450.,1600.,distance(cameraPosition,world)); col=mix(col,vec3(.68,.77,.76),farFade);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sea = new T.Mesh(new T.PlaneGeometry(2600, 2600), waterMaterial); sea.rotation.x = -Math.PI / 2; sea.position.set(-400, -.7, -260); scene.add(sea);
  const rockGeo = new T.IcosahedronGeometry(1, 1), rockMat = new T.MeshStandardMaterial({ color: "#8a8873", roughness: .98, flatShading: true });
  const rocks = new T.InstancedMesh(rockGeo, rockMat, 650), dummy = new T.Object3D();
  for (let i = 0; i < 650; i++) {
    const z = Z0 + rng() * D, x = coast(z) - 5 + rng() * 13;
    dummy.position.set(x, ground(x, z) - .5, z); dummy.scale.set(1.2 + rng() * 3.7, .7 + rng() * 2.7, 1 + rng() * 3);
    dummy.rotation.set(rng() * 2, rng() * 6, rng()); dummy.updateMatrix(); rocks.setMatrixAt(i, dummy.matrix);
    rocks.setColorAt(i, new T.Color().setHSL(.105, .09 + rng() * .09, .33 + rng() * .21));
  }
  rocks.castShadow = true; rocks.receiveShadow = true; scene.add(rocks);
  const foamPoints = Array.from({ length: 220 }, (_, i) => { const z = Z0 + i / 219 * D; return new T.Vector3(coast(z) - 8, -.57, z); });
  const foam = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(foamPoints), 400, .65, 4, false), new T.MeshBasicMaterial({ color: "#c4d9cd", transparent: true, opacity: .35 })); scene.add(foam);

  // Cypress architecture: crooked trunk -> spreading limbs -> irregular sprays of foliage.
  const woodParts: T.BufferGeometry[] = [], leaves: { p: T.Vector3; s: T.Vector3; r: number; color: T.Color }[] = [];
  function limb(points: T.Vector3[], radius: number) {
    const curve = new T.CatmullRomCurve3(points);
    // Tapered tubes instead of uniform cylinders.
    const geometry = new T.TubeGeometry(curve, 8, radius, 6, false);
    const a = geometry.attributes.position;
    for (let i = 0; i < a.count; i++) { const t = Math.floor(i / 7) / 8, center = curve.getPointAt(t), v = new T.Vector3().fromBufferAttribute(a, i); v.sub(center).multiplyScalar(1 - t * .76).add(center); a.setXYZ(i, v.x, v.y, v.z); }
    geometry.computeVertexNormals(); woodParts.push(geometry);
  }
  function cypress(at: T.Vector2, scale: number, seed: number) {
    const r = random(seed), base = new T.Vector3(at.x, ground(at.x, at.y), at.y);
    const transform = (x: number, y: number, z: number) => base.clone().add(new T.Vector3(x, y, z).multiplyScalar(scale));
    const fork = transform(1.3, 6.6, .2);
    limb([base, transform(-.35, 2.4, .2), transform(.6, 4.8, -.2), fork], .65 * scale);
    for (let j = 0; j < 12; j++) {
      const angle = j * 2.399 + r() * .4, reach = 3.8 + r() * 5.2;
      const x = Math.cos(angle) * reach + 1, z = Math.sin(angle) * reach * .78;
      const y = 8.8 + r() * 3.4 - reach * .12;
      const end = transform(x, y, z);
      limb([transform(.6, 4.5 + r() * 2, 0), transform(x * .4, y * .82, z * .35), end], (.17 + r() * .15) * scale);
      for (let k = 0; k < 4; k++) {
        const a = angle + (k - 1.5) * .85;
        const tip = end.clone().add(new T.Vector3(Math.cos(a) * 2.2, .5 + r(), Math.sin(a) * 2.2).multiplyScalar(scale));
        limb([end.clone().add(new T.Vector3(0, -.45 * scale, 0)), end.clone().lerp(tip, .6), tip], .085 * scale);
        for (let f = 0; f < 20; f++) {
          const theta = r() * Math.PI * 2, radius = Math.sqrt(r()) * 2.0 * scale;
          leaves.push({ p: tip.clone().add(new T.Vector3(Math.cos(theta) * radius, (r() - .4) * 1.3 * scale, Math.sin(theta) * radius * .75)),
            s: new T.Vector3(.55 + r() * .65, .30 + r() * .37, .45 + r() * .65).multiplyScalar(scale), r: r() * 6.28,
            color: new T.Color().setHSL(.235 + r() * .045, .28 + r() * .22, .045 + r() * .07) });
        }
      }
    }
  }
  treePoints.forEach((p, i) => cypress(p, i === 0 ? 1.25 : .9 + rng() * .35, 131 + i * 31));
  // Background trees are art-directed scenery, separate from mapped single-tree locations.
  for (let i = 0; i < 11; i++) cypress(new T.Vector2(150 + rng() * 75, -160 - rng() * 460), .8 + rng() * .65, 300 + i);
  const wood = new T.Mesh(mergeGeometries(woodParts), new T.MeshStandardMaterial({ color: "#82715a", roughness: 1 }));
  woodParts.forEach(g => g.dispose()); wood.castShadow = true; wood.receiveShadow = true; scene.add(wood);
  const leafTexture = foliageTexture();
  const leafMat = new T.MeshStandardMaterial({ map: leafTexture, alphaTest: .45, side: T.DoubleSide, roughness: .95 });
  const planes = [0, Math.PI / 3, Math.PI * 2 / 3].map(a => { const g = new T.PlaneGeometry(2.8, 2.8); g.rotateY(a); return g; });
  const leafGeometry = mergeGeometries(planes); planes.forEach(g => g.dispose());
  const foliage = new T.InstancedMesh(leafGeometry, leafMat, leaves.length);
  leaves.forEach((l, i) => { dummy.position.copy(l.p); dummy.scale.copy(l.s); dummy.scale.y *= 1.7; dummy.rotation.set(.7 * Math.sin(i), l.r, .6 * Math.cos(i)); dummy.updateMatrix(); foliage.setMatrixAt(i, dummy.matrix); foliage.setColorAt(i, l.color); });
  foliage.castShadow = true; foliage.receiveShadow = true; scene.add(foliage);
  // A shared shader uniform adds small wind motion without rebuilding instance transforms.
  const wind = { value: 0 };
  leafMat.onBeforeCompile = shader => { shader.uniforms.windTime = wind; shader.vertexShader = "uniform float windTime;\n" + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n transformed.x += sin(windTime + instanceMatrix[3].x * .4 + instanceMatrix[3].z * .2) * .055;"); };

  const pin = line[line.length - 1], py = ground(pin.x, pin.y);
  const pole = new T.Mesh(new T.CylinderGeometry(.06, .06, 2.5, 8), new T.MeshStandardMaterial({ color: "#f8eee0" })); pole.position.set(pin.x, py + 1.25, pin.y); pole.castShadow = true; scene.add(pole);
  const flag = new T.Mesh(new T.PlaneGeometry(1.1, .65, 8, 2), new T.MeshStandardMaterial({ color: "#8c3239", side: T.DoubleSide })); flag.position.set(pin.x + .55, py + 2.1, pin.y); scene.add(flag);
  const flagBase = Float32Array.from(flag.geometry.attributes.position.array);

  const hero = treePoints[0], focus = new T.Vector3(hero.x, ground(hero.x, hero.y) + 4, hero.y);
  let transition: { from: T.Vector3; to: T.Vector3; targetFrom: T.Vector3; target: T.Vector3; time: number } | null = null;
  const presets: Record<string, [T.Vector3, T.Vector3]> = {
    signature: [new T.Vector3(-145, 135, -52), new T.Vector3(48, 3, -295)],
    tree: [focus.clone().add(new T.Vector3(-32, 10, 38)), focus],
    green: [new T.Vector3(-47, 23, -395), new T.Vector3(pin.x, py, pin.y)],
    above: [new T.Vector3(35, 540, -210), new T.Vector3(35, 0, -240)],
  };
  const compact = host.clientWidth < 700;
  camera.position.copy(presets.signature[0]); if (compact) camera.position.set(-200, 200, 35);
  controls.target.copy(presets.signature[1]); controls.update();
  function view(name: string) {
    const p = presets[name]; if (!p) return;
    transition = { from: camera.position.clone(), to: p[0].clone(), targetFrom: controls.target.clone(), target: p[1].clone(), time: performance.now() };
    if (compact && name === "signature") transition.to.set(-200, 200, 35);
  }
  const stopTransition = () => { transition = null; };
  controls.addEventListener("start", stopTransition);
  let shotEnd = new T.Vector3(64, ground(64, -214) + .4, -214);
  const shotStart = new T.Vector3(0, ground(0, 0) + .4, 0);
  const tracerMat = new T.MeshBasicMaterial({ color: "#ffe5aa", transparent: true, opacity: .88 });
  const tracer = new T.Mesh(new T.BufferGeometry(), tracerMat); scene.add(tracer);
  const ball = new T.Mesh(new T.SphereGeometry(.7, 12, 8), new T.MeshBasicMaterial({ color: "#ffffff" })); scene.add(ball); ball.visible = false;
  const landing = new T.Mesh(new T.RingGeometry(2.5, 2.8, 64), new T.MeshBasicMaterial({ color: "#fff1cc", side: T.DoubleSide })); landing.rotation.x = -Math.PI / 2; landing.position.copy(shotEnd); scene.add(landing);
  let shotTime = -1, placing = false;
  function buildShot() {
    const mid = shotStart.clone().lerp(shotEnd, .5); mid.y += 30;
    const curve = new T.QuadraticBezierCurve3(shotStart, mid, shotEnd);
    tracer.geometry.dispose(); tracer.geometry = new T.TubeGeometry(curve, 100, .22, 5, false);
    landing.position.copy(shotEnd); return curve;
  }
  let shotCurve = buildShot();
  const ray = new T.Raycaster(), mouse = new T.Vector2(); let down = new T.Vector2();
  const pointerDown = (e: PointerEvent) => { down = new T.Vector2(e.clientX, e.clientY); };
  const pointerUp = (e: PointerEvent) => {
    if (!placing || down.distanceTo(new T.Vector2(e.clientX, e.clientY)) > 6) return;
    const rect = renderer.domElement.getBoundingClientRect(); mouse.set((e.clientX - rect.left) / rect.width * 2 - 1, -(e.clientY - rect.top) / rect.height * 2 + 1);
    ray.setFromCamera(mouse, camera); const hit = ray.intersectObject(terrain)[0];
    if (!hit || hit.point.y < .2) return;
    shotEnd = hit.point.clone(); shotEnd.y += .4; shotCurve = buildShot(); placing = false; renderer.domElement.style.cursor = "grab";
    hooks.onPlace(Math.round(Math.hypot(shotEnd.x, shotEnd.z) / .9144));
  };
  renderer.domElement.addEventListener("pointerdown", pointerDown); renderer.domElement.addEventListener("pointerup", pointerUp);
  function resize() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h); }
  const observer = new ResizeObserver(resize); observer.observe(host); resize();
  let disposed = false, frame = 0;
  const contextLost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(frame); hooks.onError(); };
  renderer.domElement.addEventListener("webglcontextlost", contextLost);
  function tick(now: number) {
    if (disposed) return;
    frame = requestAnimationFrame(tick);
    if (document.hidden) return;
    const t = reduced ? 0 : now / 1000;
    waterMaterial.uniforms.time.value = t; wind.value = t * 1.3;
    (foam.material as T.MeshBasicMaterial).opacity = .29 + .09 * Math.sin(t * .8);
    const fp = flag.geometry.attributes.position;
    for (let i = 0; i < fp.count; i++) fp.setZ(i, Math.sin(flagBase[i * 3] * 5 - t * 3) * .09 * (flagBase[i * 3] + .55)); fp.needsUpdate = true;
    if (transition) {
      const progress = reduced ? 1 : clamp((now - transition.time) / 1400, 0, 1), ease = progress * progress * (3 - 2 * progress);
      camera.position.lerpVectors(transition.from, transition.to, ease); controls.target.lerpVectors(transition.targetFrom, transition.target, ease);
      if (progress === 1) transition = null;
    }
    if (shotTime >= 0) {
      const p = clamp((now - shotTime) / (reduced ? 1 : 3000), 0, 1);
      tracer.geometry.setDrawRange(0, Math.floor(p * 100) * 30); ball.position.copy(shotCurve.getPoint(p)); ball.visible = p < 1;
      if (p === 1) { shotTime = -1; hooks.onShotEnd(); }
    }
    controls.update(); renderer.render(scene, camera);
  }
  frame = requestAnimationFrame(tick);
  return {
    view,
    light(name) { const golden = name === "golden"; sun.color.set(golden ? "#ffe0a5" : "#fff8ec"); sun.intensity = golden ? 2.7 : 2.6; sun.position.set(golden ? -110 : -60, golden ? 170 : 310, -80); waterMaterial.uniforms.warm.value = golden ? 1 : 0; renderer.toneMappingExposure = golden ? .95 : 1.0; },
    replay() { shotTime = performance.now(); },
    place(on) { placing = on; renderer.domElement.style.cursor = on ? "crosshair" : "grab"; },
    dispose() {
      disposed = true; cancelAnimationFrame(frame); observer.disconnect(); controls.dispose();
      renderer.domElement.removeEventListener("pointerdown", pointerDown); renderer.domElement.removeEventListener("pointerup", pointerUp); renderer.domElement.removeEventListener("webglcontextlost", contextLost);
      const geometries = new Set<T.BufferGeometry>(), materials = new Set<T.Material>();
      scene.traverse(o => { if (o instanceof T.Mesh) { geometries.add(o.geometry); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => materials.add(m)); if (o instanceof T.InstancedMesh) o.dispose(); } });
      geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); texture.dispose(); leafTexture.dispose(); sun.shadow.dispose(); renderer.dispose(); renderer.domElement.remove();
    },
  };
}
