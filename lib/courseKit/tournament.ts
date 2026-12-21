import type {CourseView} from "../platform/golfGps/courseMap/courseView";
import type {Position} from "../platform/golfGps/courseMap/features";
import {uniqueFeatures,polygonCoordinates,inPolygon,boundsOf,type XY,type Polygon} from "./model";
import type {GrandstandSpec} from "./grandstands";
import type {SponsorArt,SponsorChoice} from "./sponsors";

export type StructureType="grandstand"|"hospitality_tent"|"leaderboard"|"video_board"|"tee_sign"|"rope_line"|"tee_backdrop"|"tv_tower"|"flags"|"crowd_area"|"walkway"|"tee_spot"|"pin_spot";
export interface Structure {
  type:StructureType;
  position:Position;
  /** Clockwise around world up; local +Z is the front of a structure. */
  rotationDeg:number;
  size?:"small"|"medium"|"large";
  lengthM?:number;
  text?:string;
  rows?:{name:string;score:number}[];
  /** WGS84 path: a rope_line's posts, a crowd area's outline, a walkway's line. */
  path?:Position[];
  /** Walking people (lib/courseKit/crowd.ts): how far a walkway's people spread to each side, how many people, and whether to draw its gold outline (while it is drawn or picked in the builder). */
  widthM?:number;people?:number;
  /** true = picked or being drawn (bright), "dim" = shown while building. */
  outline?:boolean|"dim";
  /** A walkway's parts that cross a hole (part 0 = point 0 to point 1): closed while shots are being hit on that hole. */
  crossings?:number[];
  /** A tee spot or pin spot: the hole it is for. */
  hole?:number;
  /** A grandstand on an always-full hole (1, 16, 17, 18 by default): turning the crowd down leaves it full. */
  fullAlways?:boolean;
  roof?:boolean;
  /** Set on pieces placed by hand in the Tournament Builder: lets the renderer find, move and rebuild one piece. */
  id?:string;
  /** Meters up (or down) from where the piece settles on the ground by itself. */
  lift?:number;
  /** A hand-placed grandstand's own settings; used instead of size / lengthM / roof. */
  stand?:Partial<GrandstandSpec>;
  /** An electronic leaderboard's own settings (lib/courseKit/videoBoard.ts). */
  board?:{scale?:number;leftPanel?:boolean;rightPanel?:boolean;leftSponsor?:SponsorChoice;rightSponsor?:SponsorChoice;base?:boolean};
  /** Placed by hand: never hidden for being close to a green, fairway or tree. */
  placed?:boolean;
  /**
   * What the piece's sponsor spots show (lib/courseKit/sponsors.ts): "none", "balata", "maroonMasters", "both" or a
   * sponsor's id. Left out (suggested pieces): the spots show the theme, as they always have.
   */
  sponsor?:SponsorChoice;
}
export interface TournamentTheme {primary:string;trim:string;text:string;accent:string;wordmark:string}
export const TOURNAMENT_THEMES:Record<"balata"|"maroonMasters",TournamentTheme>={
  balata:{primary:"#163b2d",trim:"#f4efdf",text:"#fff3d7",accent:"#bda46c",wordmark:"Balata"},
  maroonMasters:{primary:"#500001",trim:"#f4ead5",text:"#fff3db",accent:"#c7a55e",wordmark:"The Maroon Masters"},
};
/** `sponsors`: the sponsor list, for pieces whose sponsor is one of them. A sponsor not on it shows as plain. */
export type TournamentOptions={theme:keyof typeof TOURNAMENT_THEMES|TournamentTheme;structures:Structure[];sponsors?:readonly SponsorArt[]};
export const groundHeightAt=(_x:number,_z:number)=>0;
export const golfScore=(score:number)=>!Number.isFinite(score)?"—":score===0?"E":score>0?`+${Math.trunc(score)}`:String(Math.trunc(score));

/** The same conservative footprint is used by rendering and suggestion safety. */
export function structureDimensions(s:Structure){
  const length=Math.max(3,Math.min(60,s.lengthM??(s.type==="grandstand"?s.size==="large"?28:20:12)));
  const rows=s.size==="small"?4:s.size==="large"?14:8;
  switch(s.type){
    case "grandstand":return {width:length+1,depth:rows*.85+2,rows};
    case "hospitality_tent":return {width:s.size==="small"?8:14,depth:s.size==="small"?8:12,rows:0};
    case "leaderboard":return {width:10,depth:3,rows:0};
    case "video_board":{const k=s.board?.scale??1,panels=(s.board?.leftPanel===false?0:1)+(s.board?.rightPanel===false?0:1);return {width:(7.2+panels*2.82)*k,depth:3*k,rows:0};}
    case "tee_sign":return {width:1.5,depth:1.2,rows:0};
    case "tee_backdrop":return {width:length,depth:1.6,rows:0};
    case "tv_tower":return {width:4.5,depth:4.5,rows:0};
    case "flags":return {width:length,depth:2.8,rows:0};
    case "rope_line":return {width:.25,depth:.25,rows:0};
    case "crowd_area":case "walkway":return {width:20,depth:20,rows:0};
    case "tee_spot":return {width:6,depth:3,rows:0};
    case "pin_spot":return {width:2.4,depth:2.4,rows:0};
  }
}
function projection(view:CourseView){
  const fs=uniqueFeatures(view),origin=view.location?[view.location.lng,view.location.lat]:fs.flatMap(f=>f.geometry.type==="Point"?[f.geometry.coordinates]:[])[0]??[0,0];
  const m=Math.PI*6371008.8/180,c=Math.cos(origin[1]*Math.PI/180);
  return {project:([x,z]:Position):XY=>({x:(x-origin[0])*m*c,z:-(z-origin[1])*m}),unproject:(p:XY):Position=>[p.x/(m*c)+origin[0],-p.z/m+origin[1]]};
}
function pointSegment(p:XY,a:XY,b:XY){const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz);}
function cross(a:XY,b:XY,c:XY){return (b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);}
function segmentDistance(a:XY,b:XY,c:XY,d:XY){
  if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)return 0;
  return Math.min(pointSegment(a,c,d),pointSegment(b,c,d),pointSegment(c,a,b),pointSegment(d,a,b));
}
type Obstacle={rings?:Polygon;line?:XY[];point?:XY;clearance:number};
function safetyContext(view:CourseView){
  const {project}=projection(view),obstacles:Obstacle[]=[];
  for(const f of uniqueFeatures(view)){
    if(!["green","fairway","tee","bunker","water","penalty_area","cart_path","hole_line","trees","tree","bushes"].includes(f.kind))continue;
    if(f.geometry.type==="Point")obstacles.push({point:project(f.geometry.coordinates),clearance:f.kind==="tree"?6:3});
    else if(f.geometry.type==="LineString")obstacles.push({line:f.geometry.coordinates.map(project),clearance:f.kind==="cart_path"?3:2});
    else for(const rings of polygonCoordinates(f.geometry))obstacles.push({rings:rings.map(r=>r.map(project)),clearance:1});
  }
  return {project,obstacles};
}
function clear(s:Structure,ctx:ReturnType<typeof safetyContext>){
  const dim=structureDimensions(s),radius=Math.hypot(dim.width,dim.depth)/2;
  const path=s.type==="rope_line"?(s.path??[]).map(ctx.project):[ctx.project(s.position)];
  if(!path.length||s.type==="rope_line"&&path.length<2||path.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.z)))return false;
  const r=s.type==="rope_line"?.3:radius;
  for(const obstacle of ctx.obstacles){
    const clearance=r+obstacle.clearance;
    if(obstacle.point){for(let i=0;i<path.length;i++)if(pointSegment(obstacle.point,path[i],path[Math.min(i+1,path.length-1)])<=clearance)return false;}
    if(obstacle.rings&&path.some(p=>inPolygon(p,obstacle.rings!)))return false;
    const lines=obstacle.rings??(obstacle.line?[obstacle.line]:[]);
    for(const line of lines){
      const count=obstacle.rings?line.length:line.length-1;
      for(let j=0;j<count;j++)for(let i=0;i<path.length;i++)if(segmentDistance(path[i],path[Math.min(i+1,path.length-1)],line[j],line[(j+1)%line.length])<=clearance)return false;
    }
  }
  return true;
}
/** Conservative full-footprint check, including every neighboring hole. */
export function isTournamentStructureClear(view:CourseView,s:Structure){return clear(s,safetyContext(view));}

/** Suggestions only: omitted when no safe room is found. No mutations or randomness. */
export function suggestTournamentLayout(view:CourseView,hole:number):Structure[]{
  const h=view.holes.find(h=>h.number===hole);if(!h)return [];
  const ctx=safetyContext(view),{project,unproject}=projection(view),out:Structure[]=[];
  const f=h.features.find(f=>f.kind==="hole_line"&&f.geometry.type==="LineString");
  const line=f?.geometry.type==="LineString"?f.geometry.coordinates.map(project):[];if(line.length<2)return [];
  const tee=line[0],pin=line[line.length-1],prev=line[line.length-2],dx=pin.x-prev.x,dz=pin.z-prev.z,l=Math.hypot(dx,dz)||1,dir={x:dx/l,z:dz/l};
  const centers: {p:XY;r:number}[]=[];
  function propose(template:Omit<Structure,"position"|"rotationDeg">,anchor:XY,facing:XY,angles:number[],start:number){
    const dim=structureDimensions({...template,position:[0,0],rotationDeg:0}),radius=Math.hypot(dim.width,dim.depth)/2;
    for(const distance of [start,start+8,start+16,start+28,start+42])for(const angle of angles){
      const p={x:anchor.x+Math.sin(angle)*distance,z:anchor.z+Math.cos(angle)*distance};
      const candidate:Structure={...template,position:unproject(p),rotationDeg:Math.atan2(facing.x-p.x,facing.z-p.z)*180/Math.PI};
      if(centers.some(c=>Math.hypot(p.x-c.p.x,p.z-c.p.z)<radius+c.r+2)||!clear(candidate,ctx))continue;
      out.push(candidate);centers.push({p,r:radius});return;
    }
  }
  const behind=Math.atan2(dir.x,dir.z);
  propose({type:"grandstand",size:hole===18?"large":"medium",lengthM:hole===18?28:20,roof:true},pin,pin,[behind,behind+.35,behind-.35],28);
  const teeFeatures=[...new Map(h.features.filter(f=>f.kind==="tee").map(f=>[f.id,f])).values()];
  const teeBearing=Math.atan2(tee.x-line[1].x,tee.z-line[1].z);
  for(const t of teeFeatures){
    const rings=polygonCoordinates(t.geometry),points=t.geometry.type==="Point"?[project(t.geometry.coordinates)]:rings.flat(2).map(project);
    if(!points.length)continue;const b=boundsOf(points),center={x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2},radius=Math.hypot(b.maxX-b.minX,b.maxZ-b.minZ)/2;
    const yards=h.tees.find(set=>t.teeSetKeys?.includes(set.teeSetKey)&&set.yardage)?.yardage??h.tees.find(set=>set.yardage)?.yardage;
    propose({type:"tee_sign",text:`${hole}\nPAR ${h.par}  ·  ${yards??"—"} YDS`},center,center,[teeBearing+Math.PI/2,teeBearing-Math.PI/2,teeBearing],radius+3);
    propose({type:"tee_backdrop",lengthM:6},center,center,[teeBearing,teeBearing+.35,teeBearing-.35],radius+5);
  }
  const side=behind+Math.PI/2;
  propose({type:"leaderboard",rows:[{name:"Player A",score:-3},{name:"Player B",score:0},{name:"Player C",score:2}]},pin,pin,[side,side+Math.PI,side+.4],30);
  propose({type:"hospitality_tent",size:"small"},pin,pin,[side,side+Math.PI,behind+.6,behind-.6],50);
  propose({type:"tv_tower"},pin,pin,[side+.5,side+Math.PI+.5],42);
  propose({type:"flags",lengthM:10},pin,pin,[behind+.8,behind-.8],48);
  for(const feature of h.features.filter(f=>f.kind==="fairway"))for(const rings of polygonCoordinates(feature.geometry)){
    const polygon=rings.map(r=>r.map(project)),ring=polygon[0];
    for(let i=0;i<ring.length-1;i++){
      const a=ring[i],b=ring[i+1],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(len<8)continue;
      const m={x:(a.x+b.x)/2,z:(a.z+b.z)/2},normal={x:-dz/len,z:dx/len};
      const sign=inPolygon({x:m.x+normal.x*.5,z:m.z+normal.z*.5},polygon)?-1:1;
      const inset=Math.min(2,len*.15),offset=4;
      const p={x:a.x+dx/len*inset+normal.x*sign*offset,z:a.z+dz/len*inset+normal.z*sign*offset};
      const q={x:b.x-dx/len*inset+normal.x*sign*offset,z:b.z-dz/len*inset+normal.z*sign*offset};
      const candidate:Structure={type:"rope_line",position:unproject(p),rotationDeg:0,path:[unproject(p),unproject(q)]};
      if(clear(candidate,ctx)&&!centers.some(c=>pointSegment(c.p,p,q)<c.r+2))out.push(candidate);
      if(out.filter(s=>s.type==="rope_line").length>=18)break;
    }
  }
  return out;
}
