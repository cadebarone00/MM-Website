import type { CourseCard } from "../build-course-sql.ts";

/**
 * Painted Dunes Desert Golf Course (27 holes: East, West, North), El Paso, TX: East/North = the East nine then the North nine,
 * from GolfPass's East/North card (each nine's yardages match across the three combo cards). Men's ratings from the same card;
 * every rated tee adds up to its rated length.
 * GolfPass's "Red" rating (5615) is the Gold row (same length); Silver has no rating.
 */
export const course: CourseCard = {
  slug: "painted-dunes-desert-east-north-el-paso-tx",
  name: "Painted Dunes Desert - East/North",
  city: "El Paso", state: "TX", timezone: "America/Denver", added: "2026-12-03",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-12-03)",
  note: "Looked up 2026-12-03 (GolfPass East/North card). Men's handicaps and ratings.",
  par: [4, 3, 5, 4, 4, 4, 5, 3, 4, 5, 4, 4, 4, 3, 4, 4, 3, 5],
  strokeIndex: [13, 11, 7, 17, 1, 15, 3, 9, 5, 6, 10, 12, 2, 16, 4, 14, 18, 8],
  tees: [
    { name: "Black", color: "black", men: [72.3, 128], yards: [383, 192, 542, 359, 446, 365, 577, 149, 431, 562, 414, 392, 434, 171, 458, 345, 163, 521], total: 6904 },
    { name: "Blue", color: "blue", men: [70.3, 124], yards: [361, 177, 513, 342, 417, 344, 547, 130, 408, 514, 381, 360, 417, 156, 431, 310, 143, 490], total: 6441 },
    { name: "White", color: "white", men: [68.5, 120], yards: [348, 153, 492, 317, 397, 325, 527, 109, 383, 499, 360, 325, 397, 144, 392, 292, 117, 456], total: 6033 },
    { name: "Gold", color: "gold", men: [66.6, 116], yards: [329, 134, 421, 300, 382, 307, 487, 100, 367, 479, 292, 314, 390, 132, 378, 274, 99, 430], total: 5615 },
    { name: "Silver", color: "silver", yards: [258, 134, 403, 227, 312, 239, 425, 100, 301, 436, 283, 292, 342, 117, 323, 226, 92, 424], total: 4934 },
  ],
};
