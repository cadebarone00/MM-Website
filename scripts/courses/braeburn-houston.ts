import type { CourseCard } from "../build-course-sql.ts";

/**
 * BraeBurn Country Club, Houston, TX: GolfPass scorecard hole yardages. Par 72. The card's tees (Black 7107, Blue 6923 …)
 * don't match the ratings list (Black 6837, Green 6340 …), so no tee was rated at first; newest ratings added by name or length on 2026-11-30 (see note).
 */
export const course: CourseCard = {
  slug: "braeburn-country-club-houston-tx",
  name: "BraeBurn Country Club",
  city: "Houston", state: "TX", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; ratings by length/name match. Ratings 2026-11-30 (owner: use the newest data): newest published rating put on the matching tee (same name, or closest length) where the card's yardage is within about 1.5% of the rated length; the rest stay unrated.",
  par: [4, 3, 4, 5, 4, 4, 3, 4, 5, 4, 4, 4, 5, 3, 4, 3, 4, 5],
  strokeIndex: [3, 13, 7, 9, 1, 5, 11, 17, 15, 4, 8, 12, 16, 18, 2, 10, 6, 14],
  tees: [
    { name: "Black", color: "black", yards: [402, 204, 436, 576, 435, 349, 240, 360, 522, 408, 396, 375, 508, 189, 486, 208, 466, 547], total: 7107 },
    { name: "Blue", color: "blue", men: [72.9, 130], yards: [402, 178, 426, 549, 422, 346, 240, 360, 509, 408, 386, 375, 508, 152, 451, 208, 466, 537], total: 6923 },
    { name: "Blue/White", color: "combo", men: [71.8, 128], yards: [402, 178, 364, 549, 388, 346, 195, 360, 509, 408, 386, 375, 508, 152, 451, 193, 384, 506], total: 6654 },
    { name: "White", color: "white", men: [70.8, 126], yards: [373, 165, 364, 522, 388, 325, 195, 337, 490, 384, 354, 349, 478, 136, 410, 193, 384, 506], total: 6353 },
    { name: "White/Gold", color: "combo", men: [68.9, 121], yards: [373, 165, 345, 522, 369, 325, 153, 337, 457, 333, 354, 349, 478, 136, 374, 155, 353, 469], total: 6047 },
    { name: "Gold", color: "gold", men: [67.7, 116], women: [73.2, 134], yards: [349, 143, 345, 494, 369, 292, 153, 282, 457, 333, 319, 306, 438, 120, 374, 155, 353, 469], total: 5751 },
    { name: "Gold/Green", color: "combo", men: [66.6, 113], yards: [349, 143, 315, 494, 344, 292, 130, 282, 402, 295, 319, 306, 400, 120, 326, 155, 325, 428], total: 5425 },
    { name: "Green", color: "green", yards: [329, 112, 315, 456, 344, 266, 130, 270, 402, 295, 267, 262, 400, 104, 326, 133, 325, 428], total: 5164 },
    { name: "Green/Silver", color: "combo", yards: [307, 95, 267, 456, 305, 266, 110, 270, 384, 295, 267, 262, 367, 104, 319, 133, 319, 402], total: 4928 },
    { name: "Silver", color: "silver", yards: [307, 95, 267, 421, 305, 236, 110, 241, 384, 264, 257, 217, 367, 80, 319, 94, 319, 402], total: 4685 },
  ],
};
