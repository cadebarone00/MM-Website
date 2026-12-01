import type { CourseCard } from "../build-course-sql.ts";

/**
 * Memorial Park Golf Course, Houston, TX: GolfPass scorecard hole yardages. Par 72. The listed ratings are for different
 * lengths (Blue 7292 vs the card's 7464, White 6553 vs 6584, Gold 5905 vs 5930, Green 5399 vs 5595, Red 4826 vs 4851),
 * so no tee is rated (the card looks older than the 2019 redesign's ratings).
 */
export const course: CourseCard = {
  slug: "memorial-park-golf-course-houston-tx",
  name: "Memorial Park Golf Course (Houston)",
  city: "Houston", state: "TX", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; no ratings (listed ratings don't match the card's yardages).",
  par: [5, 3, 5, 4, 4, 4, 3, 5, 3, 4, 3, 4, 4, 5, 3, 5, 4, 4],
  strokeIndex: [15, 13, 5, 1, 11, 9, 7, 3, 17, 8, 10, 2, 14, 18, 16, 4, 12, 6],
  tees: [
    { name: "Blue", color: "blue", yards: [522, 167, 587, 490, 440, 443, 216, 625, 202, 456, 237, 496, 406, 529, 155, 576, 414, 503], total: 7464 },
    { name: "White", color: "white", yards: [512, 147, 566, 457, 376, 380, 182, 554, 143, 437, 223, 422, 298, 480, 130, 501, 366, 410], total: 6584 },
    { name: "Gold", color: "gold", yards: [491, 136, 469, 400, 355, 313, 151, 495, 130, 374, 196, 397, 288, 446, 115, 489, 339, 346], total: 5930 },
    { name: "Green", color: "green", yards: [424, 136, 469, 364, 321, 313, 151, 450, 130, 374, 123, 317, 288, 446, 115, 489, 339, 346], total: 5595 },
    { name: "Red", color: "red", yards: [424, 120, 428, 364, 260, 240, 122, 450, 107, 287, 123, 317, 224, 378, 87, 374, 288, 258], total: 4851 },
  ],
};
