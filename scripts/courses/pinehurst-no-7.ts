import type { CourseCard } from "../build-course-sql.ts";

/**
 * Pinehurst Resort, Pinehurst, NC: No. 7 from GolfPass. Par 72. Every rated tee matches; Jones and Fairlady have no rating.
 * Red's two listed ratings (71.2 / 127 and 66.9 / 115) saved as women's and men's.
 */
export const course: CourseCard = {
  slug: "pinehurst-no-7-nc",
  name: "Pinehurst No. 7",
  city: "Pinehurst", state: "NC", timezone: "America/New_York", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's and women's ratings; Jones / Fairlady unrated.",
  par: [5, 4, 4, 4, 3, 4, 4, 5, 3, 4, 4, 5, 3, 4, 4, 3, 4, 5],
  strokeIndex: [5, 1, 13, 11, 17, 3, 9, 7, 15, 6, 10, 4, 16, 8, 14, 18, 2, 12],
  tees: [
    { name: "Gold", color: "gold", men: [75.5, 143], yards: [520, 462, 406, 418, 205, 479, 394, 543, 191, 399, 421, 525, 207, 408, 435, 197, 406, 600], total: 7216 },
    { name: "Blue", color: "blue", men: [73.5, 138], yards: [493, 440, 387, 405, 179, 463, 365, 517, 174, 370, 395, 503, 189, 388, 413, 177, 392, 574], total: 6824 },
    { name: "Jones", color: "silver", yards: [493, 411, 387, 405, 145, 438, 365, 517, 153, 370, 380, 503, 165, 388, 387, 177, 373, 528], total: 6585 },
    { name: "White", color: "white", men: [71.6, 130], yards: [476, 411, 367, 386, 145, 438, 329, 495, 153, 337, 380, 464, 165, 364, 387, 149, 373, 528], total: 6347 },
    { name: "Fairwoods", color: "combo", men: [70.5, 126], yards: [476, 391, 367, 340, 145, 411, 329, 495, 153, 316, 380, 464, 98, 364, 366, 128, 352, 528], total: 6103 },
    { name: "Green", color: "green", men: [68.7, 121], women: [74.1, 136], yards: [460, 391, 295, 340, 111, 411, 291, 445, 124, 316, 323, 431, 98, 337, 366, 128, 352, 490], total: 5709 },
    { name: "Red", color: "red", men: [66.9, 115], women: [71.2, 127], yards: [420, 323, 285, 322, 103, 353, 261, 402, 113, 294, 286, 405, 91, 314, 326, 117, 308, 460], total: 5183 },
    { name: "Fairlady", color: "pink", yards: [420, 213, 285, 217, 103, 228, 261, 402, 113, 294, 286, 305, 91, 314, 233, 117, 217, 354], total: 4453 },
    { name: "Yellow", color: "yellow", men: [60.6, 101], women: [63.1, 108], yards: [318, 213, 184, 217, 103, 228, 215, 305, 113, 188, 229, 305, 91, 203, 233, 117, 217, 354], total: 3833 },
  ],
};
