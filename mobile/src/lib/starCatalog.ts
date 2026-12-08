/**
 * Real stars for the Play box's earth sky (project_specs.md "Earth-sky simulator on the Play box", owner 2026-12-08):
 * the brightest stars and the constellations you'd recognize, with their fixed sky positions (right ascension and
 * declination in degrees, year-2000 positions) and brightness (magnitude: smaller = brighter). Plus a fixed sprinkle of
 * faint background stars so the sky isn't sparse. astro.ts turns these into where they are tonight.
 */
export type CatalogStar = { name: string; ra: number; dec: number; mag: number };

export const BRIGHT_STARS: CatalogStar[] = [
  // Big Dipper (Ursa Major) and the rest of the Great Bear
  { name: "Dubhe", ra: 165.93, dec: 61.75, mag: 1.79 }, { name: "Merak", ra: 165.46, dec: 56.38, mag: 2.37 },
  { name: "Phecda", ra: 178.46, dec: 53.69, mag: 2.44 }, { name: "Megrez", ra: 183.86, dec: 57.03, mag: 3.31 },
  { name: "Alioth", ra: 193.51, dec: 55.96, mag: 1.77 }, { name: "Mizar", ra: 200.98, dec: 54.93, mag: 2.27 },
  { name: "Alkaid", ra: 206.89, dec: 49.31, mag: 1.86 }, { name: "Tania Australis", ra: 155.58, dec: 41.5, mag: 3.06 },
  { name: "Tania Borealis", ra: 154.27, dec: 42.91, mag: 3.45 }, { name: "Talitha", ra: 134.8, dec: 48.04, mag: 3.14 },
  { name: "Theta UMa", ra: 143.21, dec: 51.68, mag: 3.17 }, { name: "Muscida", ra: 127.57, dec: 60.72, mag: 3.36 },
  { name: "Psi UMa", ra: 167.42, dec: 44.5, mag: 3.01 }, { name: "Alula Borealis", ra: 169.62, dec: 33.09, mag: 3.49 },
  { name: "Chi UMa", ra: 176.51, dec: 47.78, mag: 3.71 }, { name: "Alkaphrah", ra: 135.91, dec: 47.16, mag: 3.6 },
  // Little Dipper (Ursa Minor)
  { name: "Polaris", ra: 37.95, dec: 89.26, mag: 1.98 }, { name: "Kochab", ra: 222.68, dec: 74.16, mag: 2.08 },
  { name: "Pherkad", ra: 230.18, dec: 71.83, mag: 3.05 }, { name: "Yildun", ra: 263.05, dec: 86.59, mag: 4.35 },
  { name: "Epsilon UMi", ra: 251.49, dec: 82.04, mag: 4.21 }, { name: "Zeta UMi", ra: 236.01, dec: 77.79, mag: 4.29 },
  { name: "Eta UMi", ra: 244.38, dec: 75.76, mag: 4.95 },
  // Cassiopeia (the W)
  { name: "Schedar", ra: 10.13, dec: 56.54, mag: 2.24 }, { name: "Caph", ra: 2.29, dec: 59.15, mag: 2.28 },
  { name: "Gamma Cas", ra: 14.18, dec: 60.72, mag: 2.15 }, { name: "Ruchbah", ra: 21.45, dec: 60.24, mag: 2.66 },
  { name: "Segin", ra: 28.6, dec: 63.67, mag: 3.35 },
  // Cepheus
  { name: "Alderamin", ra: 319.64, dec: 62.59, mag: 2.45 }, { name: "Alfirk", ra: 322.16, dec: 70.56, mag: 3.23 },
  { name: "Errai", ra: 354.84, dec: 77.63, mag: 3.21 }, { name: "Zeta Cep", ra: 332.71, dec: 58.2, mag: 3.35 },
  { name: "Iota Cep", ra: 342.42, dec: 66.2, mag: 3.52 },
  // Draco
  { name: "Eltanin", ra: 269.15, dec: 51.49, mag: 2.24 }, { name: "Rastaban", ra: 262.61, dec: 52.3, mag: 2.79 },
  { name: "Thuban", ra: 211.1, dec: 64.38, mag: 3.65 }, { name: "Eta Dra", ra: 246.0, dec: 61.51, mag: 2.73 },
  { name: "Zeta Dra", ra: 257.2, dec: 65.71, mag: 3.17 }, { name: "Altais", ra: 288.14, dec: 67.66, mag: 3.07 },
  { name: "Edasich", ra: 231.23, dec: 58.97, mag: 3.29 }, { name: "Grumium", ra: 268.38, dec: 56.87, mag: 3.75 },
  { name: "Kappa Dra", ra: 188.37, dec: 69.79, mag: 3.87 }, { name: "Giausar", ra: 172.85, dec: 69.33, mag: 3.84 },
  // Cygnus, Lyra, Aquila (the Summer Triangle)
  { name: "Deneb", ra: 310.36, dec: 45.28, mag: 1.25 }, { name: "Sadr", ra: 305.56, dec: 40.26, mag: 2.23 },
  { name: "Aljanah", ra: 311.55, dec: 33.97, mag: 2.48 }, { name: "Delta Cyg", ra: 296.24, dec: 45.13, mag: 2.87 },
  { name: "Albireo", ra: 292.68, dec: 27.96, mag: 3.08 }, { name: "Vega", ra: 279.23, dec: 38.78, mag: 0.03 },
  { name: "Sheliak", ra: 282.52, dec: 33.36, mag: 3.52 }, { name: "Sulafat", ra: 284.74, dec: 32.69, mag: 3.25 },
  { name: "Altair", ra: 297.7, dec: 8.87, mag: 0.76 }, { name: "Tarazed", ra: 296.56, dec: 10.61, mag: 2.72 },
  // Auriga, Perseus, Andromeda, Pegasus
  { name: "Capella", ra: 79.17, dec: 46.0, mag: 0.08 }, { name: "Menkalinan", ra: 89.88, dec: 44.95, mag: 1.9 },
  { name: "Mahasim", ra: 89.93, dec: 37.21, mag: 2.62 }, { name: "Hassaleh", ra: 74.25, dec: 33.17, mag: 2.69 },
  { name: "Almaaz", ra: 75.49, dec: 43.82, mag: 2.99 }, { name: "Elnath", ra: 81.57, dec: 28.61, mag: 1.65 },
  { name: "Mirfak", ra: 51.08, dec: 49.86, mag: 1.79 }, { name: "Algol", ra: 47.04, dec: 40.96, mag: 2.12 },
  { name: "Menkib", ra: 58.53, dec: 31.88, mag: 2.85 }, { name: "Epsilon Per", ra: 59.46, dec: 40.01, mag: 2.89 },
  { name: "Gamma Per", ra: 46.2, dec: 53.51, mag: 2.93 }, { name: "Delta Per", ra: 55.73, dec: 47.79, mag: 3.01 },
  { name: "Alpheratz", ra: 2.1, dec: 29.09, mag: 2.06 }, { name: "Mirach", ra: 17.43, dec: 35.62, mag: 2.07 },
  { name: "Almach", ra: 30.97, dec: 42.33, mag: 2.1 }, { name: "Scheat", ra: 345.94, dec: 28.08, mag: 2.42 },
  { name: "Markab", ra: 346.19, dec: 15.21, mag: 2.49 }, { name: "Algenib", ra: 3.31, dec: 15.18, mag: 2.83 },
  { name: "Enif", ra: 326.05, dec: 9.88, mag: 2.38 },
  // Boötes, Corona Borealis, Hercules
  { name: "Arcturus", ra: 213.92, dec: 19.18, mag: -0.05 }, { name: "Izar", ra: 221.25, dec: 27.07, mag: 2.37 },
  { name: "Nekkar", ra: 225.49, dec: 40.39, mag: 3.5 }, { name: "Seginus", ra: 218.02, dec: 38.31, mag: 3.03 },
  { name: "Muphrid", ra: 208.67, dec: 18.4, mag: 2.68 }, { name: "Alphecca", ra: 233.67, dec: 26.71, mag: 2.23 },
  { name: "Kornephoros", ra: 247.55, dec: 21.49, mag: 2.77 }, { name: "Zeta Her", ra: 250.32, dec: 31.6, mag: 2.81 },
  { name: "Pi Her", ra: 258.76, dec: 36.81, mag: 3.16 }, { name: "Eta Her", ra: 250.72, dec: 38.92, mag: 3.48 },
  { name: "Rasalgethi", ra: 258.66, dec: 14.39, mag: 3.1 }, { name: "Rasalhague", ra: 263.73, dec: 12.56, mag: 2.08 },
  // Winter stars: Gemini, Taurus, Orion, the Dogs, Leo
  { name: "Castor", ra: 113.65, dec: 31.89, mag: 1.58 }, { name: "Pollux", ra: 116.33, dec: 28.03, mag: 1.14 },
  { name: "Alhena", ra: 99.43, dec: 16.4, mag: 1.93 }, { name: "Aldebaran", ra: 68.98, dec: 16.51, mag: 0.87 },
  { name: "Alcyone", ra: 56.87, dec: 24.11, mag: 2.87 }, { name: "Betelgeuse", ra: 88.79, dec: 7.41, mag: 0.45 },
  { name: "Rigel", ra: 78.63, dec: -8.2, mag: 0.13 }, { name: "Bellatrix", ra: 81.28, dec: 6.35, mag: 1.64 },
  { name: "Mintaka", ra: 83.0, dec: -0.3, mag: 2.25 }, { name: "Alnilam", ra: 84.05, dec: -1.2, mag: 1.69 },
  { name: "Alnitak", ra: 85.19, dec: -1.94, mag: 1.77 }, { name: "Saiph", ra: 86.94, dec: -9.67, mag: 2.07 },
  { name: "Procyon", ra: 114.83, dec: 5.22, mag: 0.34 }, { name: "Sirius", ra: 101.29, dec: -16.72, mag: -1.46 },
  { name: "Regulus", ra: 152.09, dec: 11.97, mag: 1.35 }, { name: "Denebola", ra: 177.26, dec: 14.57, mag: 2.13 },
  { name: "Algieba", ra: 154.99, dec: 19.84, mag: 2.08 }, { name: "Hamal", ra: 31.79, dec: 23.46, mag: 2.01 },
  { name: "Alpha Lyn", ra: 140.26, dec: 34.39, mag: 3.14 }, { name: "Beta Cam", ra: 75.85, dec: 60.44, mag: 4.03 },
  // Southern-sky anchors (they only peek above the far horizon behind you, but keep the sky honest)
  { name: "Spica", ra: 201.3, dec: -11.16, mag: 0.97 }, { name: "Antares", ra: 247.35, dec: -26.43, mag: 1.06 },
];

/**
 * A fixed sprinkle of faint background stars spread evenly over the whole sky (same every time, so they turn with the real
 * ones instead of jumping around). Magnitudes 3.8–5.
 */
export const FAINT_STARS: CatalogStar[] = (() => {
  let seed = 20261208;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  return Array.from({ length: 160 }, (_, i) => ({
    name: `faint-${i}`,
    ra: rand() * 360,
    // Even over the sphere: declination from the arcsine of a uniform number.
    dec: (Math.asin(rand() * 2 - 1) * 180) / Math.PI,
    mag: 3.8 + rand() * 1.2,
  }));
})();

export const ALL_STARS: CatalogStar[] = [...BRIGHT_STARS, ...FAINT_STARS];
