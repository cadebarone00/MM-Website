import type { CourseCard } from "../build-course-sql.ts";

/**
 * Isabella Golf Course (27 holes: Nina, Pinta, Santa Maria), Hot Springs Village, AR: Santa Maria/Nina = the Santa Maria nine then the
 * Nina nine, from GolfPass's nine-hole cards (their 18-hole totals match). No ratings or 18-hole handicaps listed.
 */
export const course: CourseCard = {
  slug: "hot-springs-village-isabella-santa-maria-nina-ar",
  name: "Hot Springs Village - Isabella Santa Maria/Nina",
  city: "Hot Springs Village", state: "AR", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass nine-hole cards). No ratings or handicap row listed.",
  par: [4, 5, 4, 3, 5, 4, 3, 4, 4, 5, 4, 4, 3, 5, 4, 4, 3, 4],
  tees: [
    { name: "Black", color: "black", yards: [411, 532, 435, 158, 587, 443, 209, 372, 489, 551, 323, 446, 171, 507, 411, 423, 183, 451], total: 7102 },
    { name: "Blue", color: "blue", yards: [393, 506, 400, 134, 564, 419, 186, 338, 465, 526, 306, 386, 152, 490, 377, 402, 162, 415], total: 6621 },
    { name: "Blue/White", color: "combo", yards: [327, 506, 362, 134, 564, 362, 186, 303, 432, 526, 284, 344, 152, 490, 335, 366, 162, 380], total: 6215 },
    { name: "White", color: "white", yards: [327, 474, 362, 114, 532, 362, 156, 303, 432, 494, 284, 344, 136, 474, 335, 366, 139, 380], total: 6014 },
    { name: "White/Silver", color: "combo", yards: [316, 474, 308, 114, 532, 326, 156, 272, 421, 494, 284, 334, 136, 474, 325, 354, 139, 369], total: 5828 },
    { name: "Silver", color: "silver", yards: [316, 470, 308, 102, 468, 326, 141, 272, 421, 483, 284, 334, 130, 426, 325, 354, 134, 369], total: 5663 },
    { name: "Gold", color: "gold", yards: [258, 432, 302, 97, 463, 317, 134, 265, 384, 417, 249, 292, 107, 419, 285, 310, 110, 315], total: 5156 },
  ],
};
