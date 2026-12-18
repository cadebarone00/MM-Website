import type { CourseView } from "../platform/golfGps/courseMap/courseView";
import type { Position } from "../platform/golfGps/courseMap/features";
import { TREE_TYPES, type KitFeature } from "./model";

/** Synthetic, explicitly named load-test CourseView. Never alters the real Pete Dye fixture. */
export function benchmarkView(base: CourseView, count=350): CourseView {
  const origin:Position=[0,0],step=13/111195;
  const trees:KitFeature[]=Array.from({length:count},(_,i)=>({id:`benchmark:${i}`,kind:"tree",source:"balata",holes:[1],treeType:TREE_TYPES[i%TREE_TYPES.length],geometry:{type:"Point",coordinates:[origin[0]+(i%20)*step,origin[1]+Math.floor(i/20)*step]}}));
  const boundary:KitFeature={id:"benchmark-boundary",kind:"course_boundary",source:"balata",holes:[],geometry:{type:"Polygon",coordinates:[[[-step,-step],[21*step,-step],[21*step,20*step],[-step,20*step],[-step,-step]]]}};
  const line:KitFeature={id:"benchmark-line",kind:"hole_line",source:"auto",holes:[1],geometry:{type:"LineString",coordinates:[[0,0],[20*step,19*step]]}};
  return {...base,id:"vegetation-benchmark",name:`Vegetation benchmark · ${count} trees`,city:"Synthetic load test",state:undefined,location:{lat:0,lng:0},showsOsm:false,holeCount:1,holes:[{...base.holes[0],number:1,features:[boundary,line,...trees]}]};
}
