import type { CourseCard } from "../build-course-sql.ts";

/**
 * Pinehurst Resort, Pinehurst, NC: No. 2 from GolfPass (resort tees, par 72; the par-70 US Open tee has no hole card). Every
 * tee matches its rating: Blue/White = Ross (6627), White/Green = Tufts (5949).
 */
export const course: CourseCard = {
  slug: "pinehurst-no-2-nc",
  name: "Pinehurst No. 2",
  city: "Pinehurst", state: "NC", timezone: "America/New_York", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's and women's ratings; US Open tee not included.",
  par: [4, 4, 4, 4, 5, 3, 4, 5, 3, 5, 4, 4, 4, 4, 3, 5, 3, 4],
  strokeIndex: [11, 3, 9, 1, 15, 5, 7, 17, 13, 18, 8, 10, 6, 2, 12, 16, 14, 4],
  tees: [
    { name: "Blue", color: "blue", men: [73.7, 133], yards: [393, 439, 350, 474, 508, 203, 393, 469, 174, 580, 455, 419, 375, 433, 183, 513, 185, 415], total: 6961 },
    { name: "Blue/White", color: "combo", men: [71.9, 130], yards: [393, 411, 350, 434, 508, 178, 393, 469, 148, 580, 375, 360, 375, 419, 170, 513, 185, 366], total: 6627 },
    { name: "White", color: "white", men: [70.7, 126], yards: [376, 411, 330, 434, 462, 178, 385, 440, 148, 455, 375, 360, 358, 419, 170, 478, 162, 366], total: 6307 },
    { name: "White/Green", color: "combo", men: [68.9, 124], yards: [376, 411, 330, 326, 432, 170, 313, 440, 148, 455, 375, 360, 358, 347, 153, 437, 152, 366], total: 5949 },
    { name: "Green", color: "green", men: [68.0, 123], women: [73.3, 129], yards: [366, 390, 309, 326, 432, 170, 313, 419, 140, 438, 358, 336, 327, 347, 153, 437, 152, 358], total: 5771 },
    { name: "Red", color: "red", men: [65.5, 117], women: [70.3, 127], yards: [340, 342, 283, 316, 417, 116, 306, 400, 124, 421, 320, 293, 278, 337, 124, 411, 145, 329], total: 5302 },
  ],
};
