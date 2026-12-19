import type { Metadata } from "next";
import fixture from "@/lib/dev/peteDyeCourseView.json";
import type { CourseView } from "@/lib/platform/golfGps/courseMap/courseView";
import { CourseKitDemo } from "@/components/courseKit/CourseKitDemo";
import { benchmarkView } from "@/lib/courseKit/benchmark";

export const metadata:Metadata={title:"Mission Hills · Course Kit",robots:{index:false,follow:false}};

export default async function Page({searchParams}:{searchParams:Promise<{benchmark?:string}>}){
  const params=await searchParams,view=fixture as unknown as CourseView;
  return <CourseKitDemo view={params.benchmark==="350"?benchmarkView(view,350):view} realGround={params.benchmark!=="350"}/>;
}
