import type { CourseCard } from "../build-course-sql.ts";

/**
 * Mid Pines Inn & Golf Club, Southern Pines, NC: GolfPass scorecard. Par 72. The card's tees (Medal 6730 … Forward 4905)
 * don't match the ratings list (Blue 6723, White 6163, Green 5669, Red 4913), so no tee was rated at first; newest ratings added by name or length on 2026-11-30 (see note).
 */
export const course: CourseCard = {
  slug: "mid-pines-southern-pines-nc",
  name: "Mid Pines",
  city: "Southern Pines", state: "NC", timezone: "America/New_York", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; ratings by length/name match. Ratings 2026-11-30 (owner: use the newest data): newest published rating put on the matching tee (same name, or closest length) where the card's yardage is within about 1.5% of the rated length; the rest stay unrated.",
  par: [4, 3, 4, 4, 5, 5, 4, 3, 4, 5, 3, 4, 3, 4, 5, 4, 4, 4],
  strokeIndex: [5, 15, 7, 13, 9, 1, 3, 17, 11, 2, 18, 8, 10, 16, 12, 6, 14, 4],
  tees: [
    { name: "Medal", color: "black", men: [71.0, 126], yards: [405, 190, 435, 325, 480, 525, 380, 180, 335, 515, 180, 395, 235, 360, 550, 445, 390, 405], total: 6730 },
    { name: "Ross", color: "blue", yards: [375, 185, 405, 315, 465, 495, 375, 175, 325, 495, 165, 395, 215, 355, 535, 425, 365, 405], total: 6470 },
    { name: "Regular", color: "white", men: [68.7, 122], women: [74.6, 128], yards: [370, 165, 385, 310, 460, 480, 365, 165, 325, 485, 160, 365, 195, 340, 480, 385, 365, 390], total: 6190 },
    { name: "Executive", color: "gold", men: [65.9, 116], women: [71.3, 122], yards: [350, 160, 250, 275, 440, 450, 355, 145, 310, 435, 140, 345, 150, 325, 455, 350, 350, 320], total: 5605 },
    { name: "Forward", color: "red", men: [64.6, 112], women: [68.8, 119], yards: [325, 115, 240, 255, 375, 380, 300, 130, 295, 380, 120, 270, 135, 275, 380, 300, 315, 315], total: 4905 },
  ],
};
