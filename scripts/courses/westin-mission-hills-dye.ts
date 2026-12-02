import type { CourseCard } from "../build-course-sql.ts";

/**
 * Westin Rancho Mirage Golf Resort (Mission Hills), Pete Dye course, Rancho Mirage, CA: from the published scorecard,
 * screenshots sent by the owner 2026-12-01. Par 70. One rating per tee (saved as men's).
 */
export const course: CourseCard = {
  slug: "westin-mission-hills-pete-dye-rancho-mirage-ca",
  name: "Westin Mission Hills - Pete Dye",
  city: "Rancho Mirage", state: "CA", timezone: "America/Los_Angeles", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Owner sent the card 2026-12-01. One handicap row; one rating per tee, saved as men's.",
  par: [4, 4, 3, 4, 5, 4, 4, 3, 4, 4, 3, 5, 4, 4, 4, 3, 4, 4],
  strokeIndex: [13, 3, 17, 7, 9, 15, 1, 11, 5, 12, 14, 16, 8, 2, 10, 18, 6, 4],
  tees: [
    { name: "Black", color: "black", men: [72.2, 132], yards: [372, 457, 166, 420, 541, 330, 446, 197, 452, 407, 201, 506, 411, 417, 410, 165, 423, 385], total: 6706 },
    { name: "Black/Gold", color: "combo", men: [71.1, 129], yards: [372, 395, 166, 420, 508, 330, 428, 197, 408, 407, 201, 506, 385, 400, 410, 165, 407, 385], total: 6490 },
    { name: "Gold", color: "gold", men: [69.8, 126], yards: [340, 395, 144, 379, 508, 320, 428, 171, 408, 370, 173, 455, 385, 400, 364, 143, 407, 368], total: 6158 },
    { name: "Gold/Silver", color: "combo", men: [68.4, 122], yards: [340, 384, 144, 347, 508, 320, 386, 138, 371, 370, 150, 455, 356, 380, 364, 143, 356, 368], total: 5880 },
    { name: "Silver", color: "silver", men: [66.9, 119], yards: [303, 384, 115, 347, 461, 300, 386, 138, 371, 354, 150, 408, 356, 380, 332, 128, 356, 318], total: 5587 },
    { name: "Silver/Jade", color: "combo", men: [65.6, 116], yards: [274, 384, 86, 314, 461, 300, 386, 138, 278, 354, 131, 408, 356, 380, 332, 112, 315, 318], total: 5327 },
    { name: "Jade", color: "jade", men: [63.4, 111], yards: [274, 340, 86, 314, 418, 221, 339, 101, 278, 335, 131, 374, 328, 301, 294, 112, 315, 280], total: 4841 },
  ],
};
