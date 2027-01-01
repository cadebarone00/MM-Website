import type { CourseCard } from "../build-course-sql.ts";

/**
 * Fields Ranch East (PGA Frisco), Frisco, TX: from the published scorecard, screenshots sent by the owner 2026-12-31. Par 72 (36 / 36).
 * The card shows one rating and slope per tee without saying whose; entered as men's.
 */
export const course: CourseCard = {
  slug: "fields-ranch-east-frisco-tx",
  name: "Fields Ranch - East",
  city: "Frisco", state: "TX", timezone: "America/Chicago", added: "2026-12-31",
  attribution: "Entered by The Maroon from the published scorecard (owner screenshots 2026-12-31)",
  note: "Owner screenshots 2026-12-31. The card's one rating per tee is entered as men's. Tee colors are the dots on the card.",
  par: [5, 4, 5, 3, 4, 4, 4, 3, 4, 4, 4, 4, 3, 5, 4, 4, 3, 5],
  strokeIndex: [9, 5, 17, 11, 7, 1, 13, 15, 3, 8, 12, 4, 10, 2, 14, 6, 18, 16],
  tees: [
    { name: "PGA Championship", color: "pink", men: [78.9, 152], yards: [633, 463, 609, 235, 500, 534, 345, 179, 482, 488, 413, 488, 269, 600, 358, 544, 144, 576], total: 7860 },
    { name: "I", color: "silver", men: [77.1, 150], yards: [601, 430, 590, 215, 479, 510, 334, 166, 462, 480, 392, 470, 231, 571, 320, 520, 139, 557], total: 7467 },
    { name: "II", color: "blue", men: [75.5, 146], yards: [580, 406, 560, 190, 458, 472, 312, 157, 440, 470, 376, 436, 210, 539, 300, 497, 126, 537], total: 7066 },
    { name: "II/III", color: "combo", men: [74.1, 141], yards: [537, 406, 560, 190, 416, 435, 312, 157, 418, 440, 376, 395, 185, 539, 300, 464, 126, 537], total: 6793 },
    { name: "III", color: "sand", men: [72.6, 140], yards: [537, 368, 522, 156, 416, 435, 290, 142, 418, 440, 347, 395, 185, 525, 280, 464, 113, 510], total: 6543 },
    { name: "III/IV", color: "combo", men: [70.8, 133], yards: [537, 368, 370, 156, 395, 435, 270, 142, 400, 350, 347, 395, 157, 500, 275, 464, 113, 480], total: 6154 },
    { name: "IV", color: "blue", men: [68.7, 131], yards: [516, 317, 370, 140, 395, 327, 270, 90, 400, 350, 328, 353, 157, 500, 275, 350, 92, 480], total: 5710 },
    { name: "IV/V", color: "combo", men: [66.6, 128], yards: [354, 317, 370, 140, 315, 327, 270, 90, 400, 350, 328, 332, 157, 410, 275, 322, 78, 450], total: 5285 },
    { name: "V", color: "pink", men: [64.2, 117], yards: [354, 277, 354, 111, 315, 306, 212, 61, 273, 330, 280, 332, 83, 410, 242, 322, 78, 450], total: 4790 },
  ],
};
