import {test} from "node:test";
import assert from "node:assert/strict";
import data from "../dev/peteDyeCourseView.json";
import type {CourseView} from "../platform/golfGps/courseMap/courseView";
import {suggestTournamentLayout,isTournamentStructureClear,golfScore,type Structure} from "./tournament";

const view=data as unknown as CourseView;
test("suggestions for all mapped holes are deterministic and every complete footprint clears protected geometry",()=>{
  const before=JSON.stringify(view);
  for(const h of view.holes){const a=suggestTournamentLayout(view,h.number);assert.deepEqual(a,suggestTournamentLayout(view,h.number));assert.ok(a.every(s=>isTournamentStructureClear(view,s)));}
  for(const n of [1,18]){const layout=suggestTournamentLayout(view,n);assert.ok(layout.some(s=>s.type==="grandstand"));assert.equal(layout.find(s=>s.type==="grandstand")?.size,n===18?"large":"medium");}
  assert.equal(JSON.stringify(view),before);
});
test("safety rejects crossings, containment, narrow cart paths and hole lines even when a center is clear",()=>{
  const base=view.holes[0],square:[[number,number],[number,number],[number,number],[number,number],[number,number]]=[[0,0],[.001,0],[.001,.001],[0,.001],[0,0]];
  for(const kind of ["green","fairway","tee","bunker","water","cart_path","hole_line"] as const){
    const linear=kind==="cart_path"||kind==="hole_line";
    const v:CourseView={...view,location:{lat:0,lng:0},holes:[{...base,features:[{id:kind,kind,source:"balata",holes:[1],geometry:linear?{type:"LineString",coordinates:[[0,.0005],[.001,.0005]]}:{type:"Polygon",coordinates:[square]}}]}]};
    const s:Structure={type:"grandstand",position:[.0005,.0005],rotationDeg:37,size:"large",lengthM:30};assert.equal(isTournamentStructureClear(v,s),false);
    const rope:Structure={type:"rope_line",position:[-.001,.0005],rotationDeg:0,path:[[-.001,.0005],[.002,.0005]]};assert.equal(isTournamentStructureClear(v,rope),false);
    assert.ok(isTournamentStructureClear(v,{...s,position:[.003,.003]}));
    if(!linear)assert.equal(isTournamentStructureClear(v,{...s,position:[-.00001,.0005]}),false);
  }
});
test("golf scores render E, under and over par",()=>{assert.equal(golfScore(0),"E");assert.equal(golfScore(-3),"-3");assert.equal(golfScore(2),"+2");});
