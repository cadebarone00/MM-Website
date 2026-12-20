import type { Metadata } from "next";
import fixture from "@/lib/dev/peteDyeCourseView.json";
import type { CourseView } from "@/lib/platform/golfGps/courseMap/courseView";
import { CourseKitDemo, TournamentBuilderDemo } from "@/components/courseKit/CourseKitDemo";
import { benchmarkView } from "@/lib/courseKit/benchmark";
import { GraphicsDemo } from "@/components/admin/hq/courses/GraphicsTab";

export const metadata:Metadata={title:"Mission Hills · Course Kit",robots:{index:false,follow:false}};

export default async function Page({searchParams}:{searchParams:Promise<{benchmark?:string;build?:string;model?:string;graphics?:string}>}){
  const params=await searchParams,view=fixture as unknown as CourseView;
  // ?build=1: the Tournament Builder on this course's official model, saving in the browser only. &model=kit forces the course kit (this dev page only).
  // ?graphics=1: the HQ Graphics showroom (Tee Ball Graph) on this course, with made-up players.
  if(params.graphics==="1")return <GraphicsDemo view={view}/>;
  if(params.build==="1")return <TournamentBuilderDemo view={view} forceKit={params.model==="kit"}/>;
  return <CourseKitDemo view={params.benchmark==="350"?benchmarkView(view,350):view} realGround={params.benchmark!=="350"}/>;
}
