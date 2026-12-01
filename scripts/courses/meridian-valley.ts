import type { CourseCard } from "../build-course-sql.ts";

/**
 * Meridian Valley Country Club, Kent, WA (Seattle area): GolfPass scorecard. Par 72. White/Gold adds to 6040 (rated as
 * 6028) and Red/Green / Green have no rating, so those are unrated. Gold/Red has only a women's rating.
 */
export const course: CourseCard = {
  slug: "meridian-valley-country-club-kent-wa",
  name: "Meridian Valley Country Club",
  city: "Kent", state: "WA", timezone: "America/Los_Angeles", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; combo tees and tees whose holes don't add up to the rated length are unrated.",
  par: [4, 4, 3, 5, 4, 3, 4, 4, 5, 4, 4, 3, 4, 5, 4, 4, 3, 5],
  strokeIndex: [15, 3, 17, 7, 1, 11, 5, 9, 13, 12, 8, 10, 2, 18, 4, 6, 14, 16],
  tees: [
    { name: "Blue", color: "blue", men: [72.9, 135], yards: [351, 355, 176, 554, 426, 185, 392, 395, 531, 390, 373, 214, 382, 491, 444, 351, 173, 524], total: 6707 },
    { name: "Blue/White", color: "combo", men: [71.8, 133], yards: [351, 355, 158, 554, 373, 170, 373, 395, 495, 390, 338, 180, 382, 491, 378, 351, 162, 524], total: 6420 },
    { name: "White", color: "white", men: [70.5, 133], women: [76.4, 138], yards: [333, 340, 158, 523, 373, 170, 373, 373, 495, 365, 338, 180, 372, 476, 378, 338, 162, 501], total: 6248 },
    { name: "White/Gold", color: "combo", yards: [333, 325, 158, 523, 354, 170, 351, 358, 457, 345, 338, 150, 360, 476, 354, 325, 162, 501], total: 6040 },
    { name: "Gold", color: "gold", men: [69.4, 131], women: [74.9, 134], yards: [315, 325, 137, 513, 354, 137, 351, 358, 457, 345, 310, 150, 360, 458, 354, 325, 152, 475], total: 5876 },
    { name: "Gold/Red", color: "combo", women: [74.2, 133], yards: [315, 255, 120, 513, 336, 137, 340, 358, 450, 325, 310, 119, 360, 444, 349, 325, 142, 475], total: 5673 },
    { name: "Red", color: "red", men: [67.4, 128], women: [71.7, 129], yards: [286, 255, 120, 500, 336, 120, 340, 340, 450, 325, 296, 119, 269, 444, 349, 289, 142, 460], total: 5440 },
    { name: "Red/Green", color: "combo", yards: [286, 255, 120, 330, 250, 90, 230, 340, 340, 230, 216, 87, 269, 444, 280, 200, 142, 460], total: 4569 },
    { name: "Green", color: "green", yards: [230, 215, 80, 330, 250, 90, 230, 235, 340, 230, 216, 87, 245, 325, 280, 200, 100, 320], total: 4003 },
  ],
};
