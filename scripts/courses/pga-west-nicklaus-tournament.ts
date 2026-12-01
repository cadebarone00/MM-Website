import type { CourseCard } from "../build-course-sql.ts";

/**
 * PGA West, Jack Nicklaus Tournament Course, La Quinta, CA: GolfPass scorecard. Par 72. Every rated tee matches;
 * Black/Blue, White/Gold and Red/Silver have no rating.
 */
export const course: CourseCard = {
  slug: "pga-west-nicklaus-tournament-la-quinta-ca",
  name: "PGA West - Nicklaus Tournament",
  city: "La Quinta", state: "CA", timezone: "America/Los_Angeles", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's and women's ratings; three combo tees unrated.",
  par: [4, 4, 3, 5, 4, 4, 5, 3, 4, 4, 5, 3, 4, 4, 5, 4, 3, 4],
  strokeIndex: [5, 11, 15, 13, 1, 7, 17, 9, 3, 14, 18, 10, 8, 16, 2, 6, 12, 4],
  tees: [
    { name: "Black", color: "black", men: [75.3, 143], women: [81.9, 151], yards: [412, 444, 192, 549, 364, 462, 527, 172, 461, 370, 528, 188, 419, 442, 572, 440, 209, 453], total: 7204 },
    { name: "Black/Blue", color: "combo", yards: [412, 398, 163, 549, 364, 420, 527, 143, 431, 370, 528, 164, 378, 442, 516, 423, 209, 431], total: 6868 },
    { name: "Blue", color: "blue", men: [72.2, 134], women: [78.2, 142], yards: [378, 398, 163, 505, 320, 420, 471, 143, 431, 330, 490, 164, 378, 381, 516, 423, 180, 431], total: 6522 },
    { name: "Blue/White", color: "combo", men: [70.8, 130], women: [76.4, 138], yards: [349, 398, 163, 505, 320, 386, 471, 132, 383, 330, 490, 155, 338, 381, 472, 368, 180, 403], total: 6224 },
    { name: "White", color: "white", men: [70.0, 128], women: [75.4, 136], yards: [349, 387, 155, 482, 299, 386, 450, 132, 383, 318, 480, 155, 338, 339, 472, 368, 165, 403], total: 6061 },
    { name: "White/Gold", color: "combo", yards: [349, 387, 155, 482, 288, 373, 450, 125, 340, 318, 480, 116, 323, 339, 462, 348, 165, 388], total: 5888 },
    { name: "Gold", color: "gold", men: [68.1, 122], women: [73.1, 131], yards: [311, 354, 133, 447, 288, 373, 426, 125, 340, 283, 449, 116, 323, 330, 462, 348, 131, 388], total: 5627 },
    { name: "Gold/Red", color: "combo", men: [66.5, 117], women: [71.5, 123], yards: [311, 322, 133, 414, 288, 342, 426, 125, 335, 283, 400, 116, 323, 330, 417, 304, 97, 359], total: 5325 },
    { name: "Red", color: "red", men: [64.9, 113], women: [70.1, 120], yards: [273, 322, 120, 414, 225, 342, 391, 92, 335, 232, 400, 104, 295, 301, 417, 304, 97, 359], total: 5023 },
    { name: "Red/Silver", color: "combo", yards: [218, 249, 119, 414, 225, 281, 391, 92, 268, 232, 400, 104, 241, 237, 417, 234, 97, 267], total: 4486 },
    { name: "Silver", color: "silver", men: [60.5, 101], women: [63.8, 111], yards: [218, 249, 119, 322, 173, 281, 328, 74, 268, 195, 318, 102, 241, 237, 303, 234, 85, 267], total: 4014 },
  ],
};
