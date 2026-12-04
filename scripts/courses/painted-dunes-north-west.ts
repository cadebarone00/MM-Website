import type { CourseCard } from "../build-course-sql.ts";

/**
 * Painted Dunes Desert Golf Course (27 holes: East, West, North), El Paso, TX: North/West = the North nine then the West nine,
 * from GolfPass's North/West card (each nine's yardages match across the three combo cards). Men's ratings from the same card;
 * every rated tee adds up to its rated length.
 * No Silver tee on this combination (the West nine has no Silver yardages on file).
 */
export const course: CourseCard = {
  slug: "painted-dunes-desert-north-west-el-paso-tx",
  name: "Painted Dunes Desert - North/West",
  city: "El Paso", state: "TX", timezone: "America/Denver", added: "2026-12-03",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-12-03)",
  note: "Looked up 2026-12-03 (GolfPass North/West card). Men's handicaps and ratings.",
  par: [5, 4, 4, 4, 3, 4, 4, 3, 5, 5, 3, 4, 4, 4, 4, 3, 4, 5],
  strokeIndex: [5, 9, 11, 1, 15, 3, 13, 17, 7, 4, 16, 10, 14, 8, 2, 6, 18, 12],
  tees: [
    { name: "Black", color: "black", men: [72.6, 131], yards: [562, 414, 392, 434, 171, 458, 345, 163, 521, 564, 173, 414, 401, 351, 455, 208, 363, 552], total: 6941 },
    { name: "Blue", color: "blue", men: [70.5, 127], yards: [514, 381, 360, 417, 156, 431, 310, 143, 490, 523, 148, 391, 373, 331, 431, 176, 349, 518], total: 6442 },
    { name: "White", color: "white", men: [68.7, 124], yards: [499, 360, 325, 397, 144, 392, 292, 117, 456, 505, 138, 371, 357, 317, 416, 158, 333, 502], total: 6079 },
    { name: "Gold", color: "gold", men: [66.8, 120], yards: [479, 292, 314, 390, 132, 378, 274, 99, 430, 479, 100, 351, 335, 298, 379, 133, 314, 485], total: 5662 },
  ],
};
