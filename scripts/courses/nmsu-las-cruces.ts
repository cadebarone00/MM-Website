import type { CourseCard } from "../build-course-sql.ts";

/**
 * New Mexico State University Golf Course, Las Cruces, NM: GolfPass scorecard. Par 72. GolfPass's rated tees have other names and
 * older lengths (owner 2026-12-03: "use old ratings"), matched by nearest length: Aggie 7204 = Championship (7249),
 * Champions 6645 = Crimson/Blue (6689), Masters 6191 (+ women's) = White (6113). Roadrunner (W) 5432 is rated for par 74, so
 * Gold is left unrated; Crimson, Blue, Blue/White and White/Gold have no rating.
 */
export const course: CourseCard = {
  slug: "nmsu-golf-course-las-cruces-nm",
  name: "NMSU Golf Course",
  city: "Las Cruces", state: "NM", timezone: "America/Denver", added: "2026-12-03",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-12-03)",
  note: "Looked up 2026-12-03 (GolfPass). Men's handicaps. Ratings matched by nearest length, older lengths (owner OK'd).",
  par: [4, 3, 4, 5, 4, 3, 4, 5, 4, 4, 3, 5, 4, 4, 5, 4, 3, 4],
  strokeIndex: [3, 13, 15, 7, 11, 17, 1, 9, 5, 12, 18, 8, 10, 16, 6, 2, 14, 4],
  tees: [
    { name: "Championship", color: "black", men: [72.7, 129], yards: [468, 222, 394, 582, 372, 177, 442, 488, 438, 411, 196, 549, 438, 405, 562, 432, 221, 452], total: 7249 },
    { name: "Crimson", color: "red", yards: [448, 212, 365, 508, 366, 153, 430, 488, 413, 404, 193, 515, 432, 400, 557, 429, 215, 426], total: 6954 },
    { name: "Crimson/Blue", color: "combo", men: [71.1, 126], yards: [405, 193, 365, 487, 366, 142, 392, 488, 390, 389, 193, 487, 417, 400, 557, 421, 186, 411], total: 6689 },
    { name: "Blue", color: "blue", yards: [405, 193, 355, 487, 352, 142, 392, 481, 390, 389, 175, 487, 417, 380, 532, 421, 186, 411], total: 6595 },
    { name: "Blue/White", color: "combo", yards: [405, 182, 355, 482, 352, 142, 376, 481, 363, 344, 175, 487, 350, 380, 532, 403, 150, 394], total: 6353 },
    { name: "White", color: "white", men: [69.2, 122], women: [75.3, 135], yards: [340, 182, 345, 482, 342, 131, 376, 474, 363, 344, 160, 462, 350, 330, 485, 403, 150, 394], total: 6113 },
    { name: "White/Gold", color: "combo", yards: [340, 171, 345, 482, 334, 112, 376, 474, 363, 344, 155, 462, 311, 330, 485, 350, 150, 335], total: 5919 },
    { name: "Gold", color: "gold", yards: [294, 171, 335, 406, 334, 112, 278, 403, 315, 310, 155, 377, 311, 286, 426, 350, 115, 335], total: 5313 },
  ],
};
