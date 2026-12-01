import type { CourseCard } from "../build-course-sql.ts";

/**
 * Mystic Creek Golf Club, El Dorado, AR: GolfPass scorecard. Par 72. Every tee matches its rating.
 */
export const course: CourseCard = {
  slug: "mystic-creek-golf-club-el-dorado-ar",
  name: "Mystic Creek Golf Club",
  city: "El Dorado", state: "AR", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's and women's ratings.",
  par: [5, 4, 4, 3, 5, 4, 3, 4, 4, 4, 4, 3, 4, 5, 4, 3, 4, 5],
  strokeIndex: [7, 15, 1, 5, 11, 17, 13, 9, 3, 4, 18, 16, 10, 2, 6, 8, 14, 12],
  tees: [
    { name: "Black", color: "black", men: [77.6, 145], yards: [598, 387, 475, 237, 550, 415, 202, 444, 474, 479, 338, 172, 449, 599, 490, 242, 416, 562], total: 7529 },
    { name: "Blue", color: "blue", men: [75.6, 143], yards: [573, 370, 453, 216, 528, 399, 182, 417, 448, 454, 316, 155, 426, 575, 469, 227, 398, 541], total: 7147 },
    { name: "Green", color: "green", men: [73.5, 137], women: [76.8, 137], yards: [546, 352, 428, 190, 512, 360, 162, 393, 422, 429, 296, 138, 401, 547, 447, 206, 377, 517], total: 6723 },
    { name: "White", color: "white", men: [71.4, 131], women: [73.9, 136], yards: [518, 326, 402, 172, 489, 338, 143, 366, 396, 407, 277, 109, 373, 493, 410, 181, 357, 489], total: 6246 },
    { name: "Yellow", color: "yellow", men: [68.2, 125], women: [73.6, 128], yards: [462, 299, 363, 155, 438, 296, 112, 325, 349, 352, 245, 91, 337, 457, 367, 134, 345, 450], total: 5577 },
    { name: "Red", color: "red", men: [65.6, 119], women: [70.8, 119], yards: [438, 272, 330, 137, 413, 264, 91, 286, 325, 316, 224, 70, 313, 435, 341, 107, 320, 424], total: 5106 },
  ],
};
