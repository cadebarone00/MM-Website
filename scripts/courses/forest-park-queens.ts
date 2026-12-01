import type { CourseCard } from "../build-course-sql.ts";

/**
 * Forest Park Golf Course, Woodhaven (Queens), NY: GolfPass scorecard. The tee list says Back / Middle / Front; the
 * hole card says Blue / White / Red with the same totals (6053 / 5635 / 5300): saved as Blue / White / Red.
 */
export const course: CourseCard = {
  slug: "forest-park-golf-course-woodhaven-ny",
  name: "Forest Park Golf Course (Queens)",
  city: "Woodhaven", state: "NY", timezone: "America/New_York", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's ratings for Blue and White; women's for Red.",
  par: [4, 4, 3, 5, 4, 3, 4, 4, 3, 4, 5, 4, 3, 4, 3, 4, 4, 5],
  strokeIndex: [7, 9, 15, 3, 1, 17, 11, 5, 13, 4, 6, 2, 14, 12, 16, 18, 10, 8],
  tees: [
    { name: "Blue", color: "blue", men: [69.2, 119], yards: [380, 340, 172, 475, 412, 135, 325, 395, 175, 409, 510, 435, 210, 400, 145, 310, 350, 475], total: 6053 },
    { name: "White", color: "white", men: [67.4, 116], yards: [360, 300, 125, 450, 400, 130, 290, 350, 160, 395, 475, 415, 200, 375, 135, 290, 330, 455], total: 5635 },
    { name: "Red", color: "red", women: [70.5, 120], yards: [350, 285, 115, 420, 370, 120, 275, 315, 125, 385, 465, 400, 180, 355, 125, 280, 300, 435], total: 5300 },
  ],
};
