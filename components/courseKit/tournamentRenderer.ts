import * as T from "three";
import type {CourseView} from "@/lib/platform/golfGps/courseMap/courseView";
import {groundHeightAt,isTournamentStructureClear,structureDimensions,TOURNAMENT_THEMES,type TournamentOptions} from "@/lib/courseKit/tournament";
import {createRopeLine,createTournamentPart,loadTournamentFont,type TournamentPart} from "./tournamentParts";
import {placeGrandstand} from "./grandstands";

export async function createTournament(view:CourseView,options:TournamentOptions,project:(p:[number,number])=>{x:number;z:number},heightAt=groundHeightAt){
  await loadTournamentFont();
  const group=new T.Group();group.name="tournament";const parts:TournamentPart[]=[];
  const theme=typeof options.theme==="string"?TOURNAMENT_THEMES[options.theme]:options.theme;
  try{
    for(const s of options.structures){
      if(!isTournamentStructureClear(view,s))continue;
      if(s.type==="rope_line"){
        const path=(s.path??[]).map(p=>{const q=project(p);return new T.Vector3(q.x,heightAt(q.x,q.z),q.z);});
        const part=createRopeLine(path,theme,heightAt);parts.push(part);group.add(part.group);
      }else if(s.type==="grandstand"){
        // Grandstands come from the grandstand kit: levelled on the real ground, in the theme's color, with its logos.
        const dim=structureDimensions(s),p=project(s.position),big=s.size==="large"&&!!s.roof;
        const part=placeGrandstand({type:big?"pavilion":"bleacher",widthM:dim.width-1,rows:big?6:dim.rows,roof:s.roof,stairs:false,flags:s.size==="large",skirt:theme.primary,brand:theme.wordmark==="Balata"?"balata":"both"},p,s.rotationDeg*Math.PI/180,heightAt);
        parts.push(part);group.add(part.group);
      }else{
        const part=createTournamentPart(s,theme),p=project(s.position);part.group.position.set(p.x,heightAt(p.x,p.z),p.z);part.group.rotation.y=s.rotationDeg*Math.PI/180;parts.push(part);group.add(part.group);
      }
    }
  }catch(error){parts.forEach(p=>p.dispose());throw error;}
  return {group,count:parts.length,tick(seconds:number){parts.forEach(p=>p.tick?.(seconds));},dispose(){parts.forEach(p=>p.dispose());group.clear();}};
}
