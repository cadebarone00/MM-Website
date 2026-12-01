import type { CourseCard } from "../build-course-sql.ts";

/**
 * Isabella Golf Course (27 holes: Nina, Pinta, Santa Maria), Hot Springs Village, AR: Pinta/Santa Maria = the Pinta nine then the
 * Santa Maria nine, from GolfPass's nine-hole cards (their 18-hole totals match). No ratings or 18-hole handicaps listed.
 */
export const course: CourseCard = {
  slug: "hot-springs-village-isabella-pinta-santa-maria-ar",
  name: "Hot Springs Village - Isabella Pinta/Santa Maria",
  city: "Hot Springs Village", state: "AR", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass nine-hole cards). No ratings or handicap row listed.",
  par: [5, 4, 3, 4, 4, 4, 5, 3, 4, 4, 5, 4, 3, 5, 4, 3, 4, 4],
  tees: [
    { name: "Black", color: "black", yards: [534, 452, 200, 411, 424, 327, 580, 162, 463, 411, 532, 435, 158, 587, 443, 209, 372, 489], total: 7189 },
    { name: "Blue", color: "blue", yards: [510, 417, 178, 379, 396, 310, 559, 135, 438, 393, 506, 400, 134, 564, 419, 186, 338, 465], total: 6727 },
    { name: "Blue/White", color: "combo", yards: [510, 380, 178, 341, 362, 302, 559, 135, 408, 327, 506, 362, 134, 564, 362, 186, 303, 432], total: 6351 },
    { name: "White", color: "white", yards: [489, 380, 154, 341, 362, 302, 541, 118, 408, 327, 474, 362, 114, 532, 362, 156, 303, 432], total: 6157 },
    { name: "White/Silver", color: "combo", yards: [489, 368, 154, 329, 345, 275, 541, 118, 350, 316, 474, 308, 114, 532, 326, 156, 272, 421], total: 5888 },
    { name: "Silver", color: "silver", yards: [480, 368, 142, 329, 345, 275, 513, 101, 350, 316, 470, 308, 102, 468, 326, 141, 272, 421], total: 5727 },
    { name: "Gold", color: "gold", yards: [425, 329, 110, 273, 307, 234, 453, 88, 314, 258, 432, 302, 97, 463, 317, 134, 265, 384], total: 5185 },
  ],
};
