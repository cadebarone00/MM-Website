import type { CourseCard } from "../build-course-sql.ts";

/**
 * Westin Mission Hills Resort, Gary Player Signature Course (Mission Hills North), Rancho Mirage, CA: from the published
 * scorecard, screenshots sent by the owner 2026-12-01. Par 72. One rating per tee (saved as men's).
 */
export const course: CourseCard = {
  slug: "westin-mission-hills-gary-player-rancho-mirage-ca",
  name: "Westin Mission Hills - Gary Player",
  city: "Rancho Mirage", state: "CA", timezone: "America/Los_Angeles", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Owner sent the card 2026-12-01. One handicap row; one rating per tee, saved as men's.",
  par: [4, 4, 5, 4, 3, 4, 5, 3, 4, 4, 5, 3, 4, 4, 3, 4, 5, 4],
  strokeIndex: [7, 5, 13, 1, 17, 9, 15, 11, 3, 12, 6, 16, 14, 2, 18, 4, 10, 8],
  tees: [
    { name: "Black", color: "black", men: [73.4, 134], yards: [442, 418, 528, 445, 200, 381, 540, 179, 447, 374, 558, 158, 379, 401, 163, 449, 591, 409], total: 7062 },
    { name: "Gold", color: "gold", men: [71.3, 126], yards: [423, 403, 513, 428, 160, 371, 510, 156, 429, 337, 548, 130, 341, 382, 145, 419, 566, 382], total: 6643 },
    { name: "Gold/Silver", color: "combo", men: [70.2, 123], yards: [386, 403, 513, 385, 160, 371, 510, 156, 398, 337, 471, 130, 341, 382, 145, 384, 539, 382], total: 6393 },
    { name: "Silver", color: "silver", men: [68.7, 119], yards: [386, 380, 482, 385, 126, 345, 487, 127, 398, 292, 471, 111, 298, 357, 130, 384, 539, 346], total: 6044 },
    { name: "Silver/Jade", color: "combo", men: [66.5, 113], yards: [281, 380, 372, 290, 126, 345, 487, 127, 351, 292, 428, 111, 298, 357, 130, 327, 477, 346], total: 5525 },
    { name: "Jade", color: "jade", men: [63.6, 105], yards: [281, 306, 372, 290, 101, 278, 428, 80, 351, 254, 428, 74, 238, 280, 86, 327, 477, 256], total: 4907 },
  ],
};
