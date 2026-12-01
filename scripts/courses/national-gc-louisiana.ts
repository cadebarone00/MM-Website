import type { CourseCard } from "../build-course-sql.ts";

/**
 * The National Golf Club of Louisiana, Westlake, LA: GolfPass scorecard. Par 72. Black (7088) isn't rated: the tee list's
 * longest rated tee is Gold at 6946, which has no hole row.
 */
export const course: CourseCard = {
  slug: "national-golf-club-of-louisiana-westlake-la",
  name: "The National Golf Club of Louisiana",
  city: "Westlake", state: "LA", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; Black unrated; Yellow = the 5663 Gold tee in the ratings list.",
  par: [4, 5, 3, 4, 4, 3, 4, 5, 4, 5, 3, 4, 4, 3, 4, 4, 5, 4],
  strokeIndex: [5, 11, 17, 15, 3, 9, 1, 13, 7, 12, 18, 8, 6, 14, 10, 2, 16, 4],
  tees: [
    { name: "Black", color: "black", yards: [442, 528, 184, 366, 450, 208, 458, 510, 418, 552, 170, 435, 397, 198, 408, 424, 510, 430], total: 7088 },
    { name: "Blue", color: "blue", men: [71.9, 128], yards: [411, 495, 158, 337, 415, 180, 439, 475, 394, 518, 151, 414, 377, 187, 371, 398, 486, 398], total: 6604 },
    { name: "White", color: "white", men: [69.8, 124], yards: [386, 472, 133, 310, 388, 167, 412, 441, 368, 494, 144, 392, 354, 169, 351, 371, 460, 365], total: 6177 },
    { name: "Yellow", color: "yellow", men: [67.3, 116], women: [72.8, 129], yards: [363, 445, 114, 288, 340, 142, 363, 415, 345, 467, 132, 344, 324, 131, 344, 343, 424, 339], total: 5663 },
    { name: "Red", color: "red", women: [70.7, 122], yards: [325, 417, 98, 273, 317, 134, 340, 396, 320, 440, 123, 326, 302, 119, 319, 314, 389, 315], total: 5267 },
  ],
};
