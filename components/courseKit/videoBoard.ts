/**
 * The electronic leaderboard in 3D (owner 2026-12-20; sizes, pages and words in lib/courseKit/videoBoard.ts). Local +Z
 * is the front. The screen column (title bar, screen, strip) is ONE picture, repainted only when the page changes, and
 * it is drawn unlit so it glows like a real screen. Each side panel is its own sponsor spot. Browser only.
 */
import * as T from "three";
import { golfScore, type TournamentTheme } from "@/lib/courseKit/tournament";
import { spotPaint, type SponsorArt, type SponsorChoice } from "@/lib/courseKit/sponsors";
import { initials } from "@/lib/courseKit/teeBallGraph";
import { boardLegs, FAR_LEADER_ROWS, LEADER_ROWS, leaderLine, shortName, thruText, VIDEO_BOARD as B, videoBoardSize, videoBoardSpec, type BoardPage, type VideoBoardSpec } from "@/lib/courseKit/videoBoard";
import { paintSpot, withSponsorImage } from "./sponsorArt";

export type VideoBoardPart = {
  group: T.Group;
  /**
   * Show a page. With `from` and `mix` (0 to 1) it paints `from` with `page` faded in over it: a soft change.
   * `bigType`: the far-away version of the page, a few lines of very large type that can be read from across a green.
   */
  paint(page: BoardPage, from?: BoardPage | null, mix?: number, bigType?: boolean): void;
  dispose(): void;
};

// The screen column's picture: 1280 px wide; the screen itself is exactly 1280 x 720.
const PX = 1280 / B.screenW, W = 1280, TITLE = Math.round(B.titleH * PX), SCREEN = 720, STRIP = Math.round(B.stripH * PX), H = TITLE + SCREEN + STRIP;
// SemiBold reads much better than Regular on a screen seen from far away (owner 2026-12-20: "more clarity").
const FONT = '"CourseKitSpectralBold", "CourseKitSpectral", Georgia, "Times New Roman", serif';
let boardFont: Promise<void> | undefined;
/** Load the SemiBold Spectral face for the board (the licensed file in this repository) the first time a board is made. */
export function loadBoardFont() {
  return boardFont ??= new FontFace("CourseKitSpectralBold", "url(/fonts/spectral/Spectral-SemiBold.ttf)").load().then((face) => { document.fonts.add(face); }).catch((error) => { boardFont = undefined; throw error; });
}
const BLACK = "#0c0d0e";

function rounded(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

export function createVideoBoard(input: Partial<VideoBoardSpec>, theme: TournamentTheme, sponsors: readonly SponsorArt[] = []): VideoBoardPart {
  const spec = videoBoardSpec(input), size = videoBoardSize(spec);
  const group = new T.Group(); group.name = "tournament-video-board";
  const body = new T.Group(); body.scale.setScalar(spec.scale); group.add(body);
  let alive = true;
  const geometries: T.BufferGeometry[] = [], materials: T.Material[] = [], textures: T.Texture[] = [];
  const frame = new T.MeshStandardMaterial({ color: BLACK, roughness: 0.6, metalness: 0.2 });
  materials.push(frame);
  const unit = new T.BoxGeometry(1, 1, 1); geometries.push(unit);
  const box = (x: number, y: number, z: number, w: number, h: number, d: number) => {
    const mesh = new T.Mesh(unit, frame); mesh.position.set(x, y, z); mesh.scale.set(w, h, d); mesh.castShadow = true; mesh.receiveShadow = true; body.add(mesh);
  };
  const legs = boardLegs(spec), faceH = B.titleH + B.screenH + B.stripH, midY = legs + faceH / 2, screenX = size.screenX / spec.scale;

  // ---- The screen column: one picture.
  const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
  const c = canvas.getContext("2d")!, picture = new T.CanvasTexture(canvas);
  picture.colorSpace = T.SRGBColorSpace; picture.anisotropy = 16; textures.push(picture);
  const glow = new T.MeshBasicMaterial({ map: picture, toneMapped: false }); materials.push(glow);
  const face = new T.PlaneGeometry(B.screenW, faceH); geometries.push(face);
  const screen = new T.Mesh(face, glow); screen.position.set(screenX, midY, 0.02); body.add(screen);
  box(screenX, midY, -B.deep / 2, B.screenW + 0.24, faceH + 0.24, B.deep);

  const dark = new T.Color(theme.primary).multiplyScalar(0.3).getStyle(), darker = new T.Color(theme.primary).multiplyScalar(0.14).getStyle();
  function chrome() {
    // Title bar: the event's name. Strip: the look's own name, small.
    c.fillStyle = theme.primary; c.fillRect(0, 0, W, TITLE);
    c.fillStyle = theme.accent; c.fillRect(0, TITLE - 5, W, 5);
    c.fillStyle = theme.text; c.textAlign = "center"; c.textBaseline = "middle";
    c.font = `74px ${FONT}`; c.fillText((spec.title || theme.wordmark).toUpperCase(), W / 2, TITLE / 2 + 2, W - 100);
    c.fillStyle = theme.trim; c.fillRect(0, TITLE + SCREEN, W, STRIP);
    c.fillStyle = theme.primary; c.font = `44px ${FONT}`; c.fillText(theme.wordmark, W / 2, TITLE + SCREEN + STRIP / 2 + 2, W - 120);
  }
  function page(p: BoardPage, bigType: boolean) {
    const top = TITLE;
    const sky = c.createLinearGradient(0, top, 0, top + SCREEN); sky.addColorStop(0, dark); sky.addColorStop(1, darker);
    c.fillStyle = sky; c.fillRect(0, top, W, SCREEN);
    c.textBaseline = "middle";
    if (bigType && p.kind === "leaders") {
      // Far away: the top three, short names, score only. Each line is as tall as the screen allows.
      const rows = p.rows.slice(0, FAR_LEADER_ROWS), rowH = SCREEN / FAR_LEADER_ROWS;
      rows.forEach((row, i) => {
        const y = top + i * rowH, mid = y + rowH / 2 + 6;
        if (i) { c.fillStyle = `${theme.accent}88`; c.fillRect(40, y - 2, W - 80, 4); }
        c.fillStyle = theme.accent; c.textAlign = "left"; c.font = `120px ${FONT}`; c.fillText(row.position, 44, mid, 170);
        c.fillStyle = theme.text; c.font = `150px ${FONT}`; c.fillText(shortName(row.name), 230, mid, 700);
        c.textAlign = "right"; c.font = `170px ${FONT}`; c.fillText(golfScore(row.toPar), W - 44, mid, 280);
      });
      return;
    }
    if (bigType && p.kind === "player") {
      // Far away: who, and what just happened.
      c.textAlign = "center"; c.fillStyle = theme.text; c.font = `170px ${FONT}`; c.fillText(shortName(p.name), W / 2, top + 150, W - 80);
      c.fillStyle = `${theme.accent}88`; c.fillRect(40, top + 268, W - 80, 4);
      c.fillStyle = theme.text; c.font = `118px ${FONT}`; c.fillText(p.moment[0].toUpperCase(), W / 2, top + 400, W - 80);
      c.fillStyle = theme.accent; c.font = `170px ${FONT}`; c.fillText(p.moment[1].toUpperCase(), W / 2, top + 580, W - 80);
      return;
    }
    if (p.kind === "leaders") {
      c.fillStyle = theme.accent; c.textAlign = "left"; c.font = `58px ${FONT}`; c.fillText(leaderLine(p.rows), 48, top + 62);
      const rows = p.rows.slice(0, LEADER_ROWS), rowH = 112, first = top + 118;
      rows.forEach((row, i) => {
        const y = first + i * rowH, mid = y + (rowH - 14) / 2;
        rounded(c, 40, y, W - 80, rowH - 14, 12); c.fillStyle = "rgba(255,255,255,0.07)"; c.fill(); c.strokeStyle = `${theme.accent}66`; c.lineWidth = 2; c.stroke();
        c.fillStyle = theme.accent; c.textAlign = "left"; c.font = `50px ${FONT}`; c.fillText(row.position, 64, mid + 2, 100);
        c.fillStyle = theme.text; c.font = `56px ${FONT}`; c.fillText(row.name.toUpperCase(), 180, mid + 2, 690);
        for (const [x, w, words] of [[896, 150, golfScore(row.toPar)], [1060, 168, thruText(row)]] as const) {
          rounded(c, x, y + 12, w, rowH - 38, 8); c.fillStyle = "rgba(0,0,0,0.45)"; c.fill();
          c.fillStyle = theme.text; c.textAlign = "center"; c.font = `${words.length > 4 ? 38 : 52}px ${FONT}`; c.fillText(words, x + w / 2, mid + 2, w - 16);
        }
      });
      return;
    }
    // Player card: avatar (gold-ring initials), name, three numbers, and what just happened.
    c.beginPath(); c.arc(170, top + 190, 112, 0, Math.PI * 2); c.fillStyle = theme.primary; c.fill(); c.lineWidth = 9; c.strokeStyle = theme.accent; c.stroke();
    c.fillStyle = theme.text; c.textAlign = "center"; c.font = `92px ${FONT}`; c.fillText(initials(p.name), 170, top + 196, 190);
    c.textAlign = "left"; c.font = `88px ${FONT}`; c.fillText(p.name.toUpperCase(), 330, top + 108, 900);
    ([["TODAY", golfScore(p.today)], ["TOTAL", golfScore(p.total)], ["POS", p.position]] as const).forEach(([label, value], i) => {
      const x = 330 + i * 250;
      rounded(c, x, top + 180, 226, 170, 10); c.fillStyle = "rgba(0,0,0,0.45)"; c.fill(); c.strokeStyle = `${theme.accent}66`; c.lineWidth = 2; c.stroke();
      c.textAlign = "center"; c.fillStyle = theme.accent; c.font = `34px ${FONT}`; c.fillText(label, x + 113, top + 216);
      c.fillStyle = theme.text; c.font = `84px ${FONT}`; c.fillText(value, x + 113, top + 296, 200);
    });
    rounded(c, 40, top + 408, W - 80, 270, 14); c.fillStyle = "rgba(255,255,255,0.07)"; c.fill(); c.strokeStyle = `${theme.accent}66`; c.lineWidth = 2; c.stroke();
    c.textAlign = "center"; c.fillStyle = theme.text; c.font = `66px ${FONT}`; c.fillText(p.moment[0].toUpperCase(), W / 2, top + 492, W - 160);
    c.fillStyle = theme.accent; c.font = `92px ${FONT}`; c.fillText(p.moment[1].toUpperCase(), W / 2, top + 598, W - 160);
  }

  // ---- Side panels: each one a sponsor spot (plain when it has no sponsor).
  const panelH = faceH, panelPx = { w: 512, h: Math.round((512 * panelH) / B.panelW) };
  const panelShape = new T.PlaneGeometry(B.panelW, panelH); geometries.push(panelShape);
  function panel(side: -1 | 1, choice: SponsorChoice) {
    const x = screenX + side * (B.screenW / 2 + B.gap + B.panelW / 2);
    const cv = document.createElement("canvas"); cv.width = panelPx.w; cv.height = panelPx.h;
    const g = cv.getContext("2d")!, map = new T.CanvasTexture(cv);
    map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; textures.push(map);
    const plain = () => {
      g.fillStyle = dark; g.fillRect(0, 0, cv.width, cv.height);
      g.strokeStyle = `${theme.accent}55`; g.lineWidth = 4; g.strokeRect(14, 14, cv.width - 28, cv.height - 28);
    };
    const what = spotPaint(choice === "both" ? "none" : choice, sponsors);
    if (what.kind === "art") withSponsorImage(what.sponsor, (image) => { paintSpot(g, { x: 0, y: 0, w: cv.width, h: cv.height }, what.sponsor, image, darker, { margin: 0.12 }); map.needsUpdate = true; }, () => alive);
    else if (what.kind === "brand") {
      plain();
      g.fillStyle = theme.text; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `76px ${FONT}`;
      const words = theme.wordmark.split(" ");
      words.forEach((word, i) => g.fillText(word, cv.width / 2, cv.height / 2 + (i - (words.length - 1) / 2) * 92, cv.width - 70));
    } else plain();
    const look = new T.MeshStandardMaterial({ map, roughness: 0.8 }); materials.push(look);
    const mesh = new T.Mesh(panelShape, look); mesh.position.set(x, midY, 0.02); mesh.receiveShadow = true; body.add(mesh);
    box(x, midY, -B.deep / 2, B.panelW + 0.2, panelH + 0.2, B.deep);
    if (!spec.base) for (const lx of [-0.8, 0.8]) box(x + lx, legs / 2, -B.deep / 2, 0.22, legs, 0.22);
  }
  if (spec.leftPanel) panel(-1, spec.leftSponsor);
  if (spec.rightPanel) panel(1, spec.rightSponsor);

  // ---- Legs under the screen, with braces leaning back.
  if (spec.base) {
    // A solid skirted base in the look's own color, as wide as the whole board and reaching a little below the ground
    // (so a board at the water's edge never shows a gap), with a thin gold line along its top.
    const wide = size.width / spec.scale + 0.3, skirt = new T.MeshStandardMaterial({ color: theme.primary, roughness: 0.85 }), line = new T.MeshStandardMaterial({ color: theme.accent, roughness: 0.6 });
    materials.push(skirt, line);
    const block = new T.Mesh(unit, skirt); block.position.set(0, legs / 2 - 0.75, -0.7); block.scale.set(wide, legs + 1.5, 1.9); block.castShadow = block.receiveShadow = true; body.add(block);
    const trim = new T.Mesh(unit, line); trim.position.set(0, legs - 0.06, -0.7); trim.scale.set(wide + 0.04, 0.1, 1.94); body.add(trim);
  }
  for (const lx of spec.base ? [] : [-B.screenW / 2 + 0.5, 0, B.screenW / 2 - 0.5]) {
    box(screenX + lx, legs / 2, -B.deep / 2, 0.3, legs, 0.3);
    const brace = new T.Mesh(unit, frame); brace.scale.set(0.16, 4.6, 0.16); brace.position.set(screenX + lx, 2.0, -B.deep - 1.05); brace.rotation.x = 0.5; brace.castShadow = true; body.add(brace);
  }

  const part: VideoBoardPart = {
    group,
    paint(next, from = null, mix = 1, bigType = false) {
      if (!alive) return;
      chrome();
      if (from && mix < 1) { page(from, bigType); c.save(); c.globalAlpha = Math.max(0, mix); c.beginPath(); c.rect(0, TITLE, W, SCREEN); c.clip(); page(next, bigType); c.restore(); }
      else page(next, bigType);
      picture.needsUpdate = true;
    },
    dispose() {
      alive = false;
      geometries.forEach((x) => x.dispose()); materials.forEach((x) => x.dispose()); textures.forEach((x) => x.dispose());
    },
  };
  return part;
}
