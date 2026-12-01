import type { CourseCard } from "../build-course-sql.ts";

/**
 * Trump Turnberry, Ailsa, Turnberry, Ayrshire, Scotland: from the published scorecard with course and slope ratings
 * per tee, screenshots sent by the owner 2026-11-30. Men's par 71 (35 / 36); the ladies' par row (74: holes 3, 8 and
 * 16 are par 5) isn't stored. The card gives one rating per tee: saved as men's.
 */
export const course: CourseCard = {
  slug: "trump-turnberry-ailsa",
  name: "Trump Turnberry - Ailsa",
  city: "Turnberry", state: "Ayrshire", country: "GB", timezone: "Europe/London", added: "2026-11-30",
  attribution: "Entered by The Maroon from the published scorecard and ratings (owner screenshots 2026-11-30)",
  note: "Owner sent the card 2026-11-30. Men's par and one handicap row; one rating per tee (saved as men's); ladies' par 74 not stored.",
  par: [4, 4, 4, 3, 5, 3, 5, 4, 3, 5, 3, 4, 4, 5, 3, 4, 4, 4],
  strokeIndex: [6, 10, 4, 16, 8, 18, 12, 2, 14, 9, 15, 3, 13, 11, 17, 1, 5, 7],
  tees: [
    { name: "Black", color: "black", men: [77.6, 149], yards: [441, 425, 496, 194, 531, 201, 591, 481, 248, 565, 215, 468, 409, 568, 234, 479, 509, 481], total: 7536 },
    { name: "White", color: "white", men: [73.1, 140], yards: [402, 375, 390, 189, 501, 152, 511, 426, 187, 496, 178, 388, 385, 511, 183, 420, 449, 417], total: 6560 },
    { name: "Blue", color: "blue", men: [72.8, 140], yards: [393, 375, 390, 189, 501, 153, 491, 429, 187, 496, 178, 388, 380, 498, 183, 420, 406, 417], total: 6474 },
    { name: "Yellow", color: "yellow", men: [70.7, 136], yards: [369, 360, 382, 179, 483, 128, 491, 386, 168, 487, 146, 383, 344, 493, 167, 381, 387, 400], total: 6134 },
    { name: "Red", color: "red", men: [68.4, 130], yards: [312, 330, 374, 143, 413, 103, 402, 323, 143, 371, 115, 356, 331, 409, 107, 375, 350, 366], total: 5323 },
  ],
};
