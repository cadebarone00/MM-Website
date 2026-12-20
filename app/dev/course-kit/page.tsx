import type { Metadata } from "next";
import fixture from "@/lib/dev/peteDyeCourseView.json";
import type { CourseView } from "@/lib/platform/golfGps/courseMap/courseView";
import { CourseKitDemo, TournamentBuilderDemo } from "@/components/courseKit/CourseKitDemo";
import { benchmarkView } from "@/lib/courseKit/benchmark";
import { GraphicsDemo } from "@/components/admin/hq/courses/GraphicsTab";
import { VideoBoardLab } from "@/components/courseKit/VideoBoardLab";

export const metadata:Metadata={title:"Mission Hills · Course Kit",robots:{index:false,follow:false}};

export default async function Page({searchParams}:{searchParams:Promise<{benchmark?:string;build?:string;model?:string;graphics?:string;board?:string}>}){
  const params=await searchParams,view=fixture as unknown as CourseView;
  // ?build=1: the Tournament Builder on this course's official model, saving in the browser only. &model=kit forces the course kit (this dev page only).
  // ?graphics=1: the HQ Graphics showroom (Tee Ball Graph) on this course, with made-up players.
  // ?board=1: look test for the electronic leaderboard behind the 18th green.
  if(params.board==="1")return <VideoBoardLab view={view}/>;
  if(params.graphics==="1")return <GraphicsDemo view={view}/>;
  if(params.build==="1")return <TournamentBuilderDemo view={view} forceKit={params.model==="kit"}/>;
  return <CourseKitDemo view={params.benchmark==="350"?benchmarkView(view,350):view} realGround={params.benchmark!=="350"}/>;
}
