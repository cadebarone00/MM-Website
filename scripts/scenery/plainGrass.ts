/**
 * Takes out the mowing stripes Gemini paints on grass. Neighboring squares get different stripes, which would show as a
 * seam down a fairway. Wherever the original photo shows smooth grass, its own shading is used (the same in every
 * square) with Gemini's crisp edges and a little of its texture. Trees, sand, water, paths and houses stay Gemini's.
 */
import sharp from "sharp";

const N = 2048, SOFT = 5; // picture size, and how much blur separates shading from detail (pixels)
const GRASS_TINT = [-6, 6, -14]; // red, green, blue added to the photo's grass: about the livelier green Gemini gives it
const STRIPE_EDGE = 5; // fainter steps than this are stripe edges; fairway and path edges are stronger

const rgb = (input: string | Buffer) => sharp(input).resize(N, N, { fit: "fill" }).removeAlpha().raw().toBuffer();
const blur = (b: Buffer, channels: 1 | 3, amount: number) => {
  const picture = sharp(b, { raw: { width: N, height: N, channels } }).blur(amount);
  return (channels === 1 ? picture.toColourspace("b-w") : picture).raw().toBuffer();
};

export async function plainGrass(original: string | Buffer, gemini: string | Buffer): Promise<Buffer> {
  const [o, g] = await Promise.all([rgb(original), rgb(gemini)]);
  const [shade, geminiShade, crisp] = await Promise.all([blur(o, 3, SOFT), blur(g, 3, SOFT), blur(o, 3, 1.2)]);
  // Smooth grass in the original photo: green, and little texture around it.
  const count = N * N, light = Buffer.alloc(count), texture = Buffer.alloc(count), grass = Buffer.alloc(count);
  for (let i = 0; i < count; i++) light[i] = (crisp[i * 3] + 2 * crisp[i * 3 + 1] + crisp[i * 3 + 2]) / 4;
  const around = await blur(light, 1, 6);
  for (let i = 0; i < count; i++) texture[i] = Math.min(255, Math.abs(light[i] - around[i]) * 10);
  const rough = await blur(texture, 1, 8);
  for (let i = 0; i < count; i++) {
    const green = shade[i * 3 + 1] - Math.max(shade[i * 3], shade[i * 3 + 2]) > 5 && light[i] > 45;
    grass[i] = green ? Math.round(255 * Math.max(0, Math.min(1, (75 - rough[i]) / 30))) : 0;
  }
  const mask = await blur(grass, 1, 3), out = Buffer.alloc(count * 3);
  for (let i = 0; i < count; i++) for (let c = 0; c < 3; c++) {
    const k = i * 3 + c, share = mask[i] / 255, d = g[k] - geminiShade[k];
    const detail = Math.sign(d) * Math.max(0, Math.abs(d) - STRIPE_EDGE) + Math.max(-1.5, Math.min(1.5, d * 0.35));
    out[k] = Math.max(0, Math.min(255, Math.round(g[k] * (1 - share) + (shade[k] + GRASS_TINT[c] + detail) * share)));
  }
  return sharp(out, { raw: { width: N, height: N, channels: 3 } }).png().toBuffer();
}
