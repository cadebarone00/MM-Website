import type { CourseCard } from "../build-course-sql.ts";

/**
 * Painted Dunes Desert Golf Course (27 holes: East, West, North), El Paso, TX: East/West = the East nine then the West nine,
 * from GolfPass's East/West card (each nine's yardages match across the three combo cards). Men's ratings from the same card;
 * every rated tee adds up to its rated length.
 * No Silver tee on this combination (the West nine has no Silver yardages on file).
 */
export const course: CourseCard = {
  slug: "painted-dunes-desert-east-west-el-paso-tx",
  name: "Painted Dunes Desert - East/West",
  city: "El Paso", state: "TX", timezone: "America/Denver", added: "2026-12-03",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-12-03)",
  note: "Looked up 2026-12-03 (GolfPass East/West card). Men's handicaps and ratings.",
  par: [4, 3, 5, 4, 4, 4, 5, 3, 4, 5, 3, 4, 4, 4, 4, 3, 4, 5],
  strokeIndex: [13, 11, 7, 17, 1, 15, 3, 9, 5, 4, 16, 10, 14, 8, 2, 6, 18, 12],
  tees: [
    { name: "Black", color: "black", men: [72.7, 134], yards: [383, 192, 542, 359, 446, 365, 577, 149, 431, 564, 173, 414, 401, 351, 455, 208, 363, 552], total: 6925 },
    { name: "Blue", color: "blue", men: [70.9, 129], yards: [361, 177, 513, 342, 417, 344, 547, 130, 408, 523, 148, 391, 373, 331, 431, 176, 349, 518], total: 6479 },
    { name: "White", color: "white", men: [69.4, 124], yards: [348, 153, 492, 317, 397, 325, 527, 109, 383, 505, 138, 371, 357, 317, 416, 158, 333, 502], total: 6148 },
    { name: "Gold", color: "gold", men: [67.6, 122], yards: [329, 134, 421, 300, 382, 307, 487, 100, 367, 479, 100, 351, 335, 298, 379, 133, 314, 485], total: 5701 },
  ],
};
