import type { CourseCard } from "../build-course-sql.ts";

/**
 * Forest Park Golf Course, Brazil, IN: GolfPass scorecard hole yardages. The tee list (Blue 6012, White 5850, Red
 * 5367) doesn't match the hole card (White 6032, Yellow 5670, Red 5158; no Blue row), so no tee is rated.
 */
export const course: CourseCard = {
  slug: "forest-park-golf-course-brazil-in",
  name: "Forest Park Golf Course (Brazil, IN)",
  city: "Brazil", state: "IN", timezone: "America/Indiana/Indianapolis", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; no ratings (tee list doesn't match the card).",
  par: [4, 3, 4, 4, 3, 4, 4, 4, 5, 4, 3, 4, 4, 4, 4, 4, 4, 5],
  strokeIndex: [1, 17, 11, 3, 15, 7, 5, 13, 9, 2, 8, 6, 12, 14, 4, 18, 10, 16],
  tees: [
    { name: "White", color: "white", yards: [407, 123, 273, 345, 153, 370, 380, 267, 485, 415, 180, 389, 380, 367, 390, 283, 339, 486], total: 6032 },
    { name: "Yellow", color: "yellow", yards: [400, 115, 260, 300, 145, 345, 320, 260, 440, 410, 170, 360, 370, 355, 355, 275, 320, 470], total: 5670 },
    { name: "Red", color: "red", yards: [390, 103, 253, 252, 140, 317, 295, 250, 427, 405, 165, 299, 335, 248, 351, 270, 250, 408], total: 5158 },
  ],
};
