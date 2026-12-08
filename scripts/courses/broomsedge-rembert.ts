import type { CourseCard } from "../build-course-sql.ts";

/**
 * Broomsedge Golf Club, Rembert, SC: the owner's scorecard screenshot (card titled "Green Right"), 2026-12-07. Men's par 70.
 * The card also lists a ladies' par 71 (hole 1 par 5) with women's ratings for White 76.1/142, Green 72.5/135 and
 * Red 68.4/120; added anyway (owner 2026-12-07: "add the ladies anyways"), on the men's par 70 row.
 */
export const course: CourseCard = {
  slug: "broomsedge-golf-club-rembert-sc",
  name: "Broomsedge Golf Club",
  city: "Rembert", state: "SC", timezone: "America/New_York", added: "2026-12-07",
  attribution: "Entered by The Maroon from the owner's scorecard screenshot (2026-12-07)",
  note: "Scorecard screenshot 2026-12-07 (card titled \"Green Right\"). Men's par 70 and handicaps; women's ratings are for the ladies' par 71 (hole 1 par 5).",
  par: [4, 4, 4, 4, 3, 3, 4, 3, 5, 4, 3, 4, 4, 4, 4, 4, 4, 5],
  strokeIndex: [17, 3, 7, 1, 5, 15, 11, 9, 13, 6, 14, 10, 12, 18, 8, 4, 2, 16],
  tees: [
    { name: "Black", color: "black", men: [75.0, 142], yards: [486, 502, 478, 528, 222, 170, 405, 311, 554, 399, 133, 421, 406, 355, 345, 481, 480, 629], total: 7305 },
    { name: "Blue", color: "blue", men: [72.8, 137], yards: [486, 460, 399, 452, 206, 170, 405, 265, 501, 399, 133, 421, 406, 355, 316, 481, 433, 529], total: 6817 },
    { name: "White", color: "white", men: [70.1, 128], women: [76.1, 142], yards: [486, 437, 370, 410, 184, 131, 378, 229, 501, 367, 124, 373, 368, 304, 290, 427, 433, 509], total: 6321 },
    { name: "Green", color: "green", men: [66.9, 120], women: [72.5, 135], yards: [450, 401, 338, 381, 159, 122, 346, 203, 427, 347, 100, 331, 334, 269, 240, 400, 369, 473], total: 5690 },
    { name: "Red", color: "red", men: [63.9, 106], women: [68.4, 120], yards: [390, 313, 298, 331, 139, 105, 308, 174, 408, 327, 75, 290, 266, 249, 209, 355, 335, 407], total: 4979 },
  ],
};
