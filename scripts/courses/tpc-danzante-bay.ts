import type { CourseCard } from "../build-course-sql.ts";

/**
 * TPC Danzante Bay, Loreto, Baja California Sur, Mexico: GolfPass scorecard. Par 72. Every tee matches its rating
 * (Red: women's).
 */
export const course: CourseCard = {
  slug: "tpc-danzante-bay-loreto-mx",
  name: "TPC Danzante Bay",
  city: "Loreto", state: "BCS", country: "MX", timezone: "America/Mazatlan", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's ratings, women's for Red.",
  par: [4, 5, 3, 4, 5, 4, 4, 4, 3, 5, 4, 5, 3, 4, 4, 4, 3, 4],
  strokeIndex: [17, 7, 5, 15, 3, 11, 9, 1, 13, 12, 2, 6, 16, 4, 14, 18, 8, 10],
  tees: [
    { name: "Black", color: "black", men: [74.5, 153], yards: [357, 546, 207, 394, 611, 400, 483, 475, 180, 533, 437, 580, 191, 451, 349, 345, 178, 520], total: 7237 },
    { name: "Mix", color: "combo", men: [72.4, 147], yards: [357, 546, 186, 337, 539, 400, 483, 430, 180, 533, 437, 580, 191, 389, 349, 299, 178, 520], total: 6934 },
    { name: "Gold", color: "gold", men: [71.6, 142], yards: [335, 515, 186, 351, 539, 376, 432, 430, 162, 508, 407, 508, 163, 389, 334, 327, 167, 466], total: 6595 },
    { name: "Blue", color: "blue", men: [69.6, 133], yards: [308, 487, 159, 337, 498, 329, 390, 396, 158, 483, 388, 495, 134, 367, 321, 299, 149, 443], total: 6141 },
    { name: "White", color: "white", men: [67.0, 125], yards: [276, 461, 137, 307, 451, 298, 362, 361, 141, 457, 366, 475, 118, 347, 295, 270, 140, 389], total: 5651 },
    { name: "Red", color: "red", women: [68.8, 118], yards: [248, 412, 117, 271, 406, 250, 331, 301, 112, 388, 341, 420, 101, 309, 247, 226, 99, 337], total: 4916 },
  ],
};
