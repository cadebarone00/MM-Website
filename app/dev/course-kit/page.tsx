import type { Metadata } from "next";
import fixture from "@/lib/dev/peteDyeCourseView.json";
import type { CourseView } from "@/lib/platform/golfGps/courseMap/courseView";
import { CourseKitDemo, TournamentBuilderDemo } from "@/components/courseKit/CourseKitDemo";
import { benchmarkView } from "@/lib/courseKit/benchmark";

export const metadata:Metadata={title:"Mission Hills · Course Kit",robots:{index:false,follow:false}};

export default async function Page({searchParams}:{searchParams:Promise<{benchmark?:string;build?:string}>}){
  const params=await searchParams,view=fixture as unknown as CourseView;
  // ?build=1: the Tournament Builder on this course, saving in the browser only.
  if(params.build==="1")return <TournamentBuilderDemo view={view}/>;
  return <CourseKitDemo view={params.benchmark==="350"?benchmarkView(view,350):view} realGround={params.benchmark!=="350"}/>;
}
