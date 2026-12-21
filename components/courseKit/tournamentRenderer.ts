import * as T from "three";
import type {CourseView} from "@/lib/platform/golfGps/courseMap/courseView";
import {groundHeightAt,isTournamentStructureClear,structureDimensions,TOURNAMENT_THEMES,type Structure,type TournamentOptions} from "@/lib/courseKit/tournament";
import {grandstandSpec,standRadius} from "@/lib/courseKit/grandstands";
import {createRopeLine,createTournamentPart,loadTournamentFont,type BoardShows,type TournamentPart} from "./tournamentParts";
import {placeGrandstand} from "./grandstands";
import {createVideoBoard,loadBoardFont} from "./videoBoard";
import {createCrowdPart,createWalkerCrowd} from "./crowd";
import {createPins} from "./pins";
import {CROWD_DEFAULTS,CROWD_LIMITS,distanceToLine,FOCUS_REACH_M,isCrowdKind,PACKED_TIMES,seedOf,tidyPeople,tidyWidth,type XZ} from "@/lib/courseKit/crowd";
import {SAMPLE_BOARD_PAGES,VIDEO_BOARD,videoBoardSpec,wantsBigType,type BoardPage} from "@/lib/courseKit/videoBoard";

type Ground=(x:number,z:number)=>number;
type Entry={part:TournamentPart&{people?:number;radius?:number;level?:(share:number)=>void;shows?:BoardShows};structure:Structure;x:number;z:number;y:number;ground:number};

/** How far a piece reaches from its middle, for the ring drawn around the picked one. */
function reach(s:Structure){
  if(s.type==="grandstand"&&s.stand)return standRadius(grandstandSpec(s.stand));
  const dim=structureDimensions(s);return Math.hypot(dim.width,dim.depth)/2;
}

/**
 * Everything tournament on a course. Pieces with an id (placed by hand in the Tournament Builder) can be moved,
 * rebuilt or removed one at a time, so an edit never rebuilds the rest.
 */
export async function createTournament(view:CourseView,options:TournamentOptions,project:(p:[number,number])=>{x:number;z:number},heightAt:Ground=groundHeightAt){
  await loadTournamentFont();
  // The electronic leaderboard's heavier face. A board still works without it (it falls back to the regular one).
  await loadBoardFont().catch(()=>{});
  const group=new T.Group();group.name="tournament";
  const theme=typeof options.theme==="string"?TOURNAMENT_THEMES[options.theme]:options.theme,sponsors=options.sponsors??[];
  const entries=new Map<string,Entry>();let unnamed=0;
  // Walking people. Every walker on the course is in one crowd, because walkways that touch are one network.
  const walkers=createWalkerCrowd(heightAt);group.add(walkers.group);
  let crowdShare=1,focusLine:XZ[]|null=null,playing:XZ[][]=[],booting=true;
  // The spot the camera is watching from close by (a tee): pieces in the way of it are not drawn (see seeThrough).
  let through:XZ|null=null;const eyeAt=new T.Vector3();
  // What the electronic leaderboards show: a page handed in (a player's moment), or null for their made-up leaders.
  let boardPage:BoardPage|null=null;
  function refreshWalkers(){
    if(booting)return;
    const walkways:{points:XZ[];widthM:number;people:number;crossings?:number[]}[]=[];
    entries.forEach(e=>{if(e.structure.type==="walkway")walkways.push({points:(e.structure.path??[]).map(q=>project(q)),widthM:tidyWidth(e.structure.widthM),people:tidyPeople(e.structure.people,CROWD_DEFAULTS.walkwayPeople)*PACKED_TIMES,crossings:e.structure.crossings});});
    walkers.rebuild(walkways,CROWD_LIMITS.budget);walkers.inPlay(playing);walkers.level(crowdShare);walkers.focus(focusLine);
  }
  /** One piece's share of the crowd, and whether it is near enough to the hole being looked at to be drawn (crowd areas only). */
  function dress(e:Entry){
    if(!e.structure.fullAlways)e.part.level?.(crowdShare);
    if(e.structure.type==="crowd_area")e.part.group.visible=!focusLine||distanceToLine(focusLine,{x:e.x,z:e.z})<=FOCUS_REACH_M+(e.part.radius??0);
  }
  function build(s:Structure):TournamentPart|null{
    // Suggested pieces stay clear of greens, fairways and trees. Hand-placed ones go where they were put.
    if(!s.placed&&!isTournamentStructureClear(view,s))return null;
    const lift=s.lift??0,yaw=s.rotationDeg*Math.PI/180;
    if(s.type==="rope_line"){
      const path=(s.path??[]).map(p=>{const q=project(p);return new T.Vector3(q.x,heightAt(q.x,q.z),q.z);});
      return createRopeLine(path,theme,heightAt);
    }
    if(isCrowdKind(s.type)){
      // Walking people: standers in an area, strollers on a walkway. An area far from the hole being looked at is not
      // drawn (dress), so each area simply holds its own packed crowd; the walkers share the course's budget.
      // A walkway's part is only its outline: its walkers belong to the course's one walker crowd (refreshWalkers).
      // Built for a packed moment (ten times the quiet number set on it); the Crowd level shows a share of that.
      const asked=s.type==="walkway"?0:tidyPeople(s.people,CROWD_DEFAULTS.areaPeople)*PACKED_TIMES;
      return createCrowdPart(s.type,(s.path??[]).map(q=>project(q)),{widthM:tidyWidth(s.widthM),people:asked,seed:seedOf(s.id??"crowd"),outline:s.outline,crossings:s.crossings},heightAt);
    }
    const p=project(s.position);
    if(s.type==="pin_spot"){
      // A set pin is the real thing (pins.ts): the true-size cup you can look down into, painted white inside, with the
      // flagstick and the course's flag. Built around its own middle so it can be dragged like any piece; the flag
      // moves a dozen times a second at most.
      const pins=createPins([{x:0,z:0}],()=>0,theme.wordmark.includes("Maroon")?"maroonMasters":"plain");let last=-1;
      pins.group.position.set(p.x,heightAt(p.x,p.z)+lift,p.z);
      // The cup's parts are drawn after the close-up green (closeGreens.ts, a see-through-edged surface drawn late), or that grass would paint over the hole.
      pins.group.traverse(o=>{if(o instanceof T.Mesh&&o.renderOrder>=5){o.renderOrder+=4;(o.material as T.Material).transparent=true;}});
      return {group:pins.group,tick(seconds){if(seconds-last<1/12)return false;last=seconds;pins.tick(seconds);return true;},
        dispose(){pins.group.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});pins.materials.forEach(m=>m.dispose());pins.textures.forEach(t=>t.dispose());pins.group.clear();}};
    }
    if(s.type==="tee_spot"){
      // A set tee: two markers, square to the way the hole plays.
      const mark=new T.Group(),geometries:T.BufferGeometry[]=[],materials:T.Material[]=[];
      const add=(geometry:T.BufferGeometry,color:string,x:number,y:number,z:number)=>{const material=new T.MeshStandardMaterial({color,roughness:.7,side:T.DoubleSide});geometries.push(geometry);materials.push(material);const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.castShadow=true;mark.add(mesh);return mesh;};
      for(const x of [-2.3,2.3]){add(new T.BoxGeometry(.34,.2,.34),theme.primary,x,.1,0);add(new T.BoxGeometry(.36,.05,.36),theme.accent,x,.215,0);}
      mark.position.set(p.x,heightAt(p.x,p.z)+lift,p.z);mark.rotation.y=yaw;
      return {group:mark,dispose(){geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());mark.clear();}};
    }
    if(s.type==="video_board"){
      // The electronic leaderboard. It shows the leaders (made-up names until the live pages are wired in) and switches
      // to its big type when it is small on the screen.
      const spec=videoBoardSpec(s.board),board=createVideoBoard(spec,theme,sponsors),faceM=(VIDEO_BOARD.titleH+VIDEO_BOARD.screenH+VIDEO_BOARD.stripH)*spec.scale;
      let big=false,page:BoardPage=boardPage??SAMPLE_BOARD_PAGES[0];const at=new T.Vector3(),eye=new T.Vector3();
      board.paint(page,null,1,big);
      board.group.position.set(p.x,heightAt(p.x,p.z)+lift,p.z);board.group.rotation.y=yaw;
      return {group:board.group,dispose:board.dispose,shows(next){page=next??SAMPLE_BOARD_PAGES[0];board.paint(page,null,1,big);},look(camera,viewHeightPx){
        if(!(camera instanceof T.PerspectiveCamera))return false;
        board.group.getWorldPosition(at);at.y+=4*spec.scale;camera.getWorldPosition(eye);
        const facePx=faceM/(2*Math.max(1,eye.distanceTo(at))*Math.tan(camera.fov*Math.PI/360))*viewHeightPx,next=wantsBigType(facePx,big);
        if(next===big)return false;
        big=next;board.paint(page,null,1,big);return true;
      }};
    }
    if(s.type==="grandstand"){
      // Grandstands come from the grandstand kit: levelled on the real ground. A hand-placed one carries its own settings;
      // a suggested one takes the theme's color and logos.
      if(s.stand)return placeGrandstand(s.stand,p,yaw,heightAt,lift,{sponsor:s.sponsor,sponsors});
      const dim=structureDimensions(s),big=s.size==="large"&&!!s.roof;
      return placeGrandstand({type:big?"pavilion":"bleacher",widthM:dim.width-1,rows:big?6:dim.rows,roof:s.roof,stairs:false,flags:s.size==="large",skirt:theme.primary,brand:theme.wordmark==="Balata"?"balata":"both"},p,yaw,heightAt,lift);
    }
    const part=createTournamentPart(s,theme,undefined,sponsors);part.group.position.set(p.x,heightAt(p.x,p.z)+lift,p.z);part.group.rotation.y=yaw;
    return part;
  }
  function remove(id:string){
    const entry=entries.get(id);if(!entry)return;
    group.remove(entry.part.group);entry.part.dispose();entries.delete(id);
    if(entry.structure.type==="walkway")refreshWalkers();
  }
  /** Adds a piece, or rebuilds it properly on the ground when it is already there. */
  function set(s:Structure){
    const id=s.id??`auto-${unnamed++}`;remove(id);
    const part=build(s);if(!part)return;
    part.group.userData.pieceId=id;
    const p=s.type==="rope_line"?{x:0,z:0}:project(s.position);
    // (a crowd area or walkway is built in the course's own coordinates; its `position` is the middle of its points, for the ring)
    const entry:Entry={part,structure:s,x:p.x,z:p.z,y:part.group.position.y,ground:heightAt(p.x,p.z)};
    entries.set(id,entry);group.add(part.group);dress(entry);
    if(s.type==="walkway")refreshWalkers();
  }
  /**
   * Cheap, for while a slider or the mouse is moving: slides, turns and lifts the model that is already built, without
   * re-levelling it on the ground. Call set() once the change has settled.
   */
  function preview(s:Structure){
    const entry=s.id?entries.get(s.id):undefined;if(!entry||s.type==="rope_line"||isCrowdKind(s.type))return;
    const p=project(s.position),g=entry.part.group;
    g.position.set(p.x,entry.y+(heightAt(p.x,p.z)-entry.ground)+((s.lift??0)-(entry.structure.lift??0)),p.z);g.rotation.y=s.rotationDeg*Math.PI/180;
  }
  try{for(const s of options.structures)set(s);}
  catch(error){entries.forEach(e=>e.part.dispose());throw error;}
  booting=false;refreshWalkers();
  return {
    group,get count(){return entries.size;},set,remove,preview,
    has:(id:string)=>entries.has(id),
    /** The piece as it was last built (a preview since then is not in it). */
    structureOf:(id:string)=>entries.get(id)?.structure,
    /** Which piece a clicked object belongs to. */
    idOf(object:T.Object3D|null){for(let o=object;o&&o!==group;o=o.parent)if(typeof o.userData.pieceId==="string")return o.userData.pieceId as string;return null;},
    /** Where a piece is right now (previews included) and how far it reaches. */
    spot(id:string){const e=entries.get(id);if(!e)return null;return e.part.radius!==undefined?{x:e.x,z:e.z,radius:e.part.radius}:{x:e.part.group.position.x,z:e.part.group.position.z,radius:reach(e.structure)};},
    /** Moves the pieces that move. True when one of them changed the picture, so a draw-on-demand scene must draw. */
    tick(seconds:number){let moved=false;entries.forEach(e=>{if(e.part.tick&&e.part.tick(seconds)!==false)moved=true;});if(walkers.tick(seconds))moved=true;return moved;},
    /** Turns the crowd down or up (0 to 1): people on the ground and in the stands, except stands on always-full holes. */
    crowdLevel(share:number){crowdShare=Math.max(0,Math.min(1,share));entries.forEach(dress);walkers.level(crowdShare);},
    /** Only the people near this line (the hole being looked at) are drawn; null = everyone. */
    focus(line:XZ[]|null){focusLine=line&&line.length>=2?line:null;entries.forEach(dress);walkers.focus(focusLine);},
    /** Hands every electronic leaderboard the page to show (null = back to the made-up leaders). */
    boardShows(page:BoardPage|null){boardPage=page;entries.forEach(e=>e.part.shows?.(page));},
    /** The lines of the holes where shots are being hit: people do not step onto those holes' crossings. */
    inPlay(lines:XZ[][]){playing=lines;walkers.inPlay(lines);},
    /** Lets pieces that change with their size on screen repaint. True when one did, so the view must draw. */
    look(camera:T.Camera,viewHeightPx:number){
      let changed=false;
      entries.forEach(e=>{if(e.part.look?.(camera,viewHeightPx))changed=true;});
      if(through){
        // Hide a piece the camera is standing in (or right beside), and one sitting on the line from the camera to the spot.
        camera.getWorldPosition(eyeAt);
        const sx=through.x-eyeAt.x,sz=through.z-eyeAt.z,len2=sx*sx+sz*sz;
        entries.forEach(e=>{
          // A flagstick is never in the way: on a short putt the view stands right beside it and must still show the cup.
          if(isCrowdKind(e.structure.type)||e.structure.type==="rope_line"||e.structure.type==="pin_spot")return;
          const r=e.part.radius??reach(e.structure),low=eyeAt.y<e.part.group.position.y+18;
          const t=len2>0?((e.x-eyeAt.x)*sx+(e.z-eyeAt.z)*sz)/len2:0;
          const inside=Math.hypot(e.x-eyeAt.x,e.z-eyeAt.z)<r+5,between=t>0&&t<1&&Math.hypot(eyeAt.x+sx*t-e.x,eyeAt.z+sz*t-e.z)<r*.8;
          const show=!(inside||(low&&between));   // standing in it: never drawn; in the way: only while the camera is low
          if(e.part.group.visible!==show){e.part.group.visible=show;changed=true;}
        });
      }
      return changed;
    },
    /** See TournamentEdit.seeThrough: the spot being watched, in the course's own coordinates; null puts every piece back. */
    seeThrough(spot:XZ|null){
      through=spot;
      if(!spot)entries.forEach(e=>{if(!isCrowdKind(e.structure.type))e.part.group.visible=true;});
    },
    /** True when some built piece moves by itself (a piece with a tick, like waving flags), so a draw-on-demand scene must keep drawing. */
    get moving(){for(const e of entries.values())if(e.part.tick)return true;return false;},
    dispose(){entries.forEach(e=>e.part.dispose());entries.clear();walkers.dispose();group.clear();},
  };
}
