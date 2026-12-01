import type { CourseCard } from "../build-course-sql.ts";

/**
 * Mission Hills Country Club, Rancho Mirage, CA (Palm Springs area), Dinah Shore Tournament course: GolfPass scorecard. Par 72.
 * The hole card's tees don't match the ratings list (Gold 7250 vs 7240, Blue 6578 vs 6906 …), so no tee was rated at first; newest ratings added by name or length on 2026-11-30 (see note).
 */
export const course: CourseCard = {
  slug: "mission-hills-dinah-shore-rancho-mirage-ca",
  name: "Mission Hills CC - Dinah Shore Tournament",
  city: "Rancho Mirage", state: "CA", timezone: "America/Los_Angeles", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; ratings by length/name match. Ratings 2026-11-30 (owner: use the newest data): newest published rating put on the matching tee (same name, or closest length) where the card's yardage is within about 1.5% of the rated length; the rest stay unrated.",
  par: [4, 5, 4, 4, 3, 4, 4, 3, 5, 4, 5, 4, 4, 3, 4, 4, 3, 5],
  strokeIndex: [11, 17, 3, 5, 15, 1, 9, 13, 7, 12, 14, 8, 4, 18, 10, 2, 16, 6],
  tees: [
    { name: "Gold", color: "gold", men: [75.1, 139], yards: [450, 520, 475, 418, 185, 393, 393, 185, 538, 382, 554, 438, 448, 191, 405, 437, 192, 646], total: 7250 },
    { name: "Champions", color: "black", yards: [420, 522, 437, 421, 187, 393, 393, 185, 538, 399, 563, 463, 451, 195, 409, 462, 196, 531], total: 7165 },
    { name: "Tournament", color: "silver", yards: [377, 517, 435, 380, 182, 393, 393, 169, 538, 388, 536, 388, 424, 148, 386, 418, 180, 531], total: 6783 },
    { name: "Blue", color: "blue", yards: [375, 485, 420, 378, 173, 381, 363, 170, 527, 375, 512, 380, 408, 162, 380, 388, 175, 526], total: 6578 },
    { name: "White", color: "white", men: [70.6, 127], women: [75.1, 139], yards: [344, 482, 420, 375, 153, 346, 334, 166, 501, 354, 510, 359, 387, 160, 351, 384, 170, 525], total: 6321 },
    { name: "White/Silver", color: "combo", yards: [344, 482, 373, 356, 153, 329, 334, 155, 476, 354, 493, 359, 354, 160, 351, 355, 145, 525], total: 6098 },
    { name: "Silver", color: "silver", yards: [312, 450, 373, 356, 140, 329, 288, 155, 476, 330, 493, 334, 354, 150, 345, 355, 145, 496], total: 5881 },
    { name: "Silver/Red", color: "combo", yards: [305, 450, 323, 356, 139, 329, 284, 155, 454, 330, 493, 334, 345, 132, 326, 355, 145, 485], total: 5740 },
    { name: "Red", color: "red", women: [73.5, 134], yards: [305, 446, 323, 350, 139, 327, 284, 148, 454, 323, 488, 324, 345, 132, 326, 350, 137, 485], total: 5686 },
    { name: "Red/Legends", color: "combo", yards: [259, 446, 327, 350, 92, 327, 264, 148, 354, 323, 488, 324, 240, 132, 259, 350, 137, 445], total: 5265 },
    { name: "Legends", color: "green", yards: [259, 370, 327, 245, 92, 229, 264, 111, 354, 239, 362, 275, 240, 132, 259, 263, 112, 445], total: 4578 },
  ],
};
