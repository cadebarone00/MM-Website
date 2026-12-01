import type { CourseCard } from "../build-course-sql.ts";

/**
 * Forest Park Golf Club, Old Foss course, Stockton-on-the-Forest, York, England: GolfPass scorecard. Par 71. Red's
 * listed rating is for a women's par 73, so Red isn't rated. (The club's 9-hole West course isn't added: 18 holes only.)
 */
export const course: CourseCard = {
  slug: "forest-park-golf-club-old-foss-york",
  name: "Forest Park Golf Club - Old Foss (York)",
  city: "York", state: "North Yorkshire", country: "GB", timezone: "Europe/London", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's par and handicaps; men's ratings for White and Yellow; Red unrated (women's par 73).",
  par: [4, 4, 4, 3, 4, 4, 3, 5, 4, 5, 4, 4, 4, 3, 4, 3, 4, 5],
  strokeIndex: [6, 2, 13, 16, 5, 3, 17, 11, 9, 4, 1, 10, 15, 18, 12, 7, 14, 8],
  tees: [
    { name: "White", color: "white", men: [72.7, 136], yards: [435, 413, 350, 181, 417, 405, 144, 522, 431, 602, 470, 366, 322, 145, 357, 200, 326, 587], total: 6673 },
    { name: "Yellow", color: "yellow", men: [71.0, 130], yards: [423, 398, 338, 170, 399, 394, 130, 480, 420, 551, 456, 352, 313, 119, 346, 172, 314, 566], total: 6341 },
    { name: "Red", color: "red", yards: [407, 350, 330, 158, 342, 375, 126, 450, 356, 493, 380, 288, 294, 115, 326, 158, 300, 478], total: 5726 },
  ],
};
