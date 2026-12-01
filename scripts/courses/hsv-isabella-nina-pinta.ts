import type { CourseCard } from "../build-course-sql.ts";

/**
 * Isabella Golf Course (27 holes: Nina, Pinta, Santa Maria), Hot Springs Village, AR: Nina/Pinta = the Nina nine then the
 * Pinta nine, from GolfPass's nine-hole cards (their 18-hole totals match). No ratings or 18-hole handicaps listed.
 */
export const course: CourseCard = {
  slug: "hot-springs-village-isabella-nina-pinta-ar",
  name: "Hot Springs Village - Isabella Nina/Pinta",
  city: "Hot Springs Village", state: "AR", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass nine-hole cards). No ratings or handicap row listed.",
  par: [5, 4, 4, 3, 5, 4, 4, 3, 4, 5, 4, 3, 4, 4, 4, 5, 3, 4],
  tees: [
    { name: "Black", color: "black", yards: [551, 323, 446, 171, 507, 411, 423, 183, 451, 534, 452, 200, 411, 424, 327, 580, 162, 463], total: 7019 },
    { name: "Blue", color: "blue", yards: [526, 306, 386, 152, 490, 377, 402, 162, 415, 510, 417, 178, 379, 396, 310, 559, 135, 438], total: 6538 },
    { name: "Blue/White", color: "combo", yards: [526, 284, 344, 152, 490, 335, 366, 162, 380, 510, 380, 178, 341, 362, 302, 559, 135, 408], total: 6214 },
    { name: "White", color: "white", yards: [494, 284, 344, 136, 474, 335, 366, 139, 380, 489, 380, 154, 341, 362, 302, 541, 118, 408], total: 6047 },
    { name: "White/Silver", color: "combo", yards: [494, 284, 334, 136, 474, 325, 354, 139, 369, 489, 368, 154, 329, 345, 275, 541, 118, 350], total: 5878 },
    { name: "Silver", color: "silver", yards: [483, 284, 334, 130, 426, 325, 354, 134, 369, 480, 368, 142, 329, 345, 275, 513, 101, 350], total: 5742 },
    { name: "Gold", color: "gold", yards: [417, 249, 292, 107, 419, 285, 310, 110, 315, 425, 329, 110, 273, 307, 234, 453, 88, 314], total: 5037 },
  ],
};
