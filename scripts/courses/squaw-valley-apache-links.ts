import type { CourseCard } from "../build-course-sql.ts";

/**
 * Squaw Valley Golf Course, Apache Links, Glen Rose, TX: from the GolfPass scorecard (owner asked Claude to look it
 * up, 2026-11-30). Par 72. Men's ratings; Red has only a women's rating.
 */
export const course: CourseCard = {
  slug: "squaw-valley-apache-links-glen-rose-tx",
  name: "Squaw Valley Golf Course - Apache Links",
  city: "Glen Rose", state: "TX", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (found by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's ratings, women's for Red.",
  par: [4, 3, 4, 4, 5, 3, 4, 5, 4, 3, 4, 5, 4, 3, 4, 4, 4, 5],
  strokeIndex: [11, 7, 5, 1, 9, 17, 13, 15, 3, 10, 6, 18, 14, 16, 2, 12, 4, 8],
  tees: [
    { name: "Gold", color: "gold", men: [73.6, 130], yards: [387, 230, 428, 441, 576, 170, 362, 510, 417, 199, 415, 533, 384, 182, 462, 368, 478, 521], total: 7063 },
    { name: "Blue", color: "blue", men: [71.9, 125], yards: [370, 214, 416, 421, 557, 154, 343, 481, 395, 180, 403, 511, 375, 165, 449, 347, 440, 510], total: 6731 },
    { name: "White", color: "white", men: [69.6, 119], yards: [343, 187, 378, 392, 531, 132, 306, 461, 359, 168, 372, 493, 356, 145, 435, 315, 418, 493], total: 6284 },
    { name: "Black", color: "black", men: [68.0, 116], yards: [291, 141, 355, 374, 466, 115, 207, 417, 279, 142, 275, 418, 303, 148, 318, 236, 337, 372], total: 5194 },
    { name: "Red", color: "red", women: [70.0, 117], yards: [281, 131, 345, 364, 456, 105, 197, 407, 269, 132, 265, 403, 293, 138, 308, 226, 327, 362], total: 5009 },
  ],
};
