/**
 * The courses with 3D files. Every scenery script takes --course=<name> (Pete Dye when left out).
 * A new course: add it here, then exportShapes.ts, fetchLidar.ts, buildScenery.ts, exportSquares.ts,
 * addGeminiPictures.ts, courseHoles.ts and courseWhole.ts, in that order.
 * plainGrass: take out the mowing stripes Gemini adds (plainGrass.ts). Pete Dye was finished before that and stays as is.
 */
export type SceneryCourse = { name: string; id: string; scenery: string; shapes: string; plainGrass?: boolean };

export const COURSES: SceneryCourse[] = [
  { name: "pete-dye", id: "8d216375-78d5-4c7a-aaa2-a70a947c7834", scenery: "lib/dev/sceneryDye.json", shapes: "lib/dev/sceneryDyeShapes.json" },
  { name: "arnold-palmer", id: "7f18f8e4-62eb-4f1f-a479-e459bfb030fe", scenery: "lib/dev/sceneryPalmer.json", shapes: "lib/dev/sceneryPalmerShapes.json", plainGrass: true },
  { name: "dinah-shore", id: "19335efb-5461-4adb-b77e-eca1d67a8a67", scenery: "lib/dev/sceneryDinah.json", shapes: "lib/dev/sceneryDinahShapes.json", plainGrass: true },
];

/** Splits the command line into the course and everything else. */
export function courseFromArgs(args: string[]): { course: SceneryCourse; rest: string[] } {
  const flag = args.find((a) => a.startsWith("--course=")), name = flag ? flag.slice("--course=".length) : "pete-dye";
  const course = COURSES.find((c) => c.name === name);
  if (!course) throw new Error(`No course named "${name}". Known: ${COURSES.map((c) => c.name).join(", ")}`);
  return { course, rest: args.filter((a) => a !== flag) };
}
