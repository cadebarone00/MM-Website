import type { CourseCard } from "../build-course-sql.ts";

/**
 * Sonoma Ranch Golf Course, Las Cruces, NM (Cal Olson, 2000): GolfPass scorecard. Par 72. Ratings from GolfPass for slightly
 * older lengths (owner 2026-12-03: "use old ratings"): Black 7028, Blue 6538, White 6088 vs hole yardages 6944 / 6431 / 5957.
 * Women's: Tan (W) 5615 = our Gold (5518), Teal (W) 5169 = our Red (5066), matched by nearest length.
 */
export const course: CourseCard = {
  slug: "sonoma-ranch-golf-course-las-cruces-nm",
  name: "Sonoma Ranch Golf Course",
  city: "Las Cruces", state: "NM", timezone: "America/Denver", added: "2026-12-03",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-12-03)",
  note: "Looked up 2026-12-03 (GolfPass). Men's handicaps. Ratings are for slightly older lengths (owner OK'd).",
  par: [4, 4, 3, 4, 4, 4, 5, 3, 4, 5, 3, 4, 4, 5, 4, 4, 3, 5],
  strokeIndex: [16, 14, 18, 12, 4, 6, 8, 10, 2, 13, 7, 11, 17, 15, 1, 3, 9, 5],
  tees: [
    { name: "Black", color: "black", men: [72.1, 120], yards: [348, 371, 148, 306, 465, 409, 597, 160, 455, 579, 237, 365, 334, 512, 472, 428, 181, 577], total: 6944 },
    { name: "Blue", color: "blue", men: [69.8, 116], yards: [328, 344, 139, 285, 387, 396, 565, 143, 434, 548, 199, 336, 308, 485, 435, 390, 157, 552], total: 6431 },
    { name: "White", color: "white", men: [67.6, 113], yards: [309, 322, 130, 277, 354, 371, 539, 128, 398, 489, 165, 313, 289, 456, 400, 361, 140, 516], total: 5957 },
    { name: "Gold", color: "gold", women: [71.1, 125], yards: [285, 308, 100, 248, 332, 343, 501, 116, 375, 489, 137, 287, 258, 424, 373, 335, 127, 480], total: 5518 },
    { name: "Red", color: "red", women: [68.3, 119], yards: [256, 273, 85, 228, 313, 318, 461, 98, 347, 465, 114, 258, 233, 397, 341, 315, 113, 451], total: 5066 },
  ],
};
