import type { CourseCard } from "../build-course-sql.ts";

/**
 * The Links at Lighthouse Sound, Bishopville, MD (Ocean City area): GolfPass scorecard. Par 72. Every tee matches its rating.
 * Owner asked for "Lighthouse" near New Jersey (2026-11-30); no 18-hole Lighthouse course is in NJ, this is the nearest.
 */
export const course: CourseCard = {
  slug: "links-at-lighthouse-sound-bishopville-md",
  name: "The Links at Lighthouse Sound",
  city: "Bishopville", state: "MD", timezone: "America/New_York", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's and women's ratings.",
  par: [4, 5, 3, 4, 3, 4, 5, 4, 4, 4, 3, 5, 3, 4, 4, 4, 4, 5],
  strokeIndex: [13, 11, 15, 3, 5, 9, 7, 17, 1, 18, 14, 8, 12, 6, 4, 16, 2, 10],
  tees: [
    { name: "Black", color: "black", men: [75.1, 142], yards: [375, 508, 190, 430, 218, 390, 622, 395, 444, 310, 188, 558, 184, 462, 430, 360, 455, 532], total: 7051 },
    { name: "Gold", color: "gold", men: [72.9, 135], yards: [332, 496, 173, 385, 185, 385, 585, 326, 440, 296, 169, 545, 172, 432, 409, 333, 432, 505], total: 6600 },
    { name: "Green", color: "green", men: [71.7, 135], yards: [332, 496, 162, 385, 160, 385, 550, 326, 389, 296, 152, 531, 161, 392, 390, 333, 400, 505], total: 6345 },
    { name: "Blue", color: "blue", men: [70.1, 130], yards: [281, 448, 162, 360, 160, 280, 550, 317, 389, 285, 152, 531, 161, 392, 390, 305, 400, 470], total: 6033 },
    { name: "White", color: "white", men: [67.7, 121], women: [72.8, 136], yards: [273, 439, 139, 352, 112, 267, 516, 287, 365, 250, 145, 375, 146, 350, 375, 300, 325, 455], total: 5471 },
    { name: "Red", color: "red", men: [63.8, 104], women: [67.8, 115], yards: [235, 389, 82, 235, 107, 242, 405, 240, 320, 195, 105, 367, 120, 252, 295, 233, 322, 404], total: 4548 },
  ],
};
