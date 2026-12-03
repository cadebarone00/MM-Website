import type { CourseCard } from "../build-course-sql.ts";

/**
 * Memorial Park Golf Course, Houston, TX: GolfPass scorecard hole yardages. Par 72. Ratings from the owner's screenshot
 * (2026-12-02), matched by length: Blue 7292, White 6554, Gold 5906, its "Red" 5399 = our Green, its "Pink" 4827 = our Red.
 * Renamed from "Memorial Park Golf Course (Houston)" (owner 2026-12-02); the slug stays.
 */
export const course: CourseCard = {
  slug: "memorial-park-golf-course-houston-tx",
  name: "Memorial Park Golf Course",
  city: "Houston", state: "TX", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps. Ratings from the owner's screenshot (2026-12-02).",
  par: [5, 3, 5, 4, 4, 4, 3, 5, 3, 4, 3, 4, 4, 5, 3, 5, 4, 4],
  strokeIndex: [15, 13, 5, 1, 11, 9, 7, 3, 17, 8, 10, 2, 14, 18, 16, 4, 12, 6],
  tees: [
    { name: "Blue", color: "blue", men: [74.2, 128], yards: [522, 167, 587, 490, 440, 443, 216, 625, 202, 456, 237, 496, 406, 529, 155, 576, 414, 503], total: 7464 },
    { name: "White", color: "white", men: [71.1, 121], women: [76.6, 127], yards: [512, 147, 566, 457, 376, 380, 182, 554, 143, 437, 223, 422, 298, 480, 130, 501, 366, 410], total: 6584 },
    { name: "Gold", color: "gold", men: [68.0, 115], women: [72.9, 120], yards: [491, 136, 469, 400, 355, 313, 151, 495, 130, 374, 196, 397, 288, 446, 115, 489, 339, 346], total: 5930 },
    { name: "Green", color: "green", men: [65.7, 102], women: [70.6, 117], yards: [424, 136, 469, 364, 321, 313, 151, 450, 130, 374, 123, 317, 288, 446, 115, 489, 339, 346], total: 5595 },
    { name: "Red", color: "red", men: [63.1, 98], women: [67.3, 111], yards: [424, 120, 428, 364, 260, 240, 122, 450, 107, 287, 123, 317, 224, 378, 87, 374, 288, 258], total: 4851 },
  ],
};
