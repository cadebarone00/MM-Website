/** What the HQ 3D tab shows for a course's one official model: which toolbar buttons and which hint text. Pure, so it can be tested without a browser. */
import type { OfficialModel } from "@/lib/courseKit/officialModel";

export type TabModel = { kind: OfficialModel["kind"] };

/** Every toolbar button the tab can show; the component maps each id to its label, handler and class in one place. */
export type ButtonId = "realGround" | "puttTest" | "again" | "shapes" | "wholeCourse" | "oldView" | "backToMap" | "new3d";
export interface ButtonState { puttTest: boolean; /** Kit only: whether a terrain tile exists (Real ground shows only then). */ hasTile?: boolean }
export interface HintState { puttTest: boolean; setUp: boolean; /** The kit's first sentence about the ground (kit only). */ ground?: string }

export const SCENERY_OPENER = "This course uses the enhanced 3D, the same one players see in the app. It is rebuilt by hand, not by this page.";
const PUTT = "Putt test is on: click a spot on the green and a ball rolls from there into the cup. Dragging still looks around. Press Again to replay.";
const DRAG = "Drag to look around, scroll to zoom.";
const ROAM = "Scrolling moves in on whatever the mouse is over, so point at the green and scroll to get close. Right-drag slides across the course.";
const REBUILD = "It takes a while to build. Press New 3D to rebuild it from everything saved since.";
const BUILD = "Press Build to place grandstands and other tournament pieces; the Tournament switch shows or hides them.";
const SQL = "Run supabase/course_tournament_setups.sql before a layout can be saved.";

/** The toolbar buttons, left to right. The tab renders exactly this list. */
export function tabButtons(model: TabModel, s: ButtonState): ButtonId[] {
  const putt: ButtonId[] = s.puttTest ? ["puttTest", "again"] : ["puttTest"];
  if (model.kind === "scenery") return [...putt, "shapes", "wholeCourse", "backToMap"];
  return [...(s.hasTile ? (["realGround"] as const) : []), ...putt, "oldView", "backToMap", "new3d"];
}

/** The hint line under the toolbar. */
export function tabHint(model: TabModel, s: HintState): string {
  const scenery = model.kind === "scenery";
  const parts = [
    scenery ? SCENERY_OPENER : s.ground ?? "",
    s.puttTest ? PUTT : scenery ? `${DRAG} ${ROAM}` : `${DRAG} ${REBUILD}`,
    BUILD,
    ...(s.setUp ? [] : [SQL]),
  ];
  return parts.filter(Boolean).join(" ");
}
