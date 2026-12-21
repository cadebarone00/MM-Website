import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { CourseView } from "@/lib/platform/golfGps/courseMap/courseView";
import { buildKitModel, holeFrame } from "@/lib/courseKit/model";
import { mappedGround } from "./ground";
import { vegetation } from "./vegetation";
import { desertSurroundings } from "./surroundings";
import type {Structure,TournamentOptions} from "@/lib/courseKit/tournament";
import type {Position} from "@/lib/platform/golfGps/courseMap/features";
import {createHeightAt,flatGround,holeFocus,type Area,type HeightAt,type TerrainTile} from "@/lib/courseKit/terrain";
import {courseLook} from "@/lib/courseKit/surfaces";
import {greenPins} from "@/lib/courseKit/pins";
import {createPins} from "./pins";
import {createMaroonKit} from "./maroonKit";
import {photoRequest,type PhotoRequest} from "@/lib/courseKit/photo";
import {createStageTools,type StageWorld} from "./stageTools";

export type CameraMode="tee"|"green"|"overhead"|"orbit"|"trees";
/** What the Tournament Builder hears back from the 3D view while it is building. */
export type TournamentEditHandlers={
  /** A placed piece was clicked. */
  onPick:(id:string)=>void;
  /** Bare ground was clicked: where, and which way a piece dropped there would turn to face the hole's green. */
  onGround:(position:Position,facingDeg:number)=>void;
  /** The picked piece was dragged to a new spot and let go. */
  onMove:(id:string,position:Position)=>void;
};
export type TournamentEdit={
  /** Handlers on = building: a click picks a piece or reports the ground, and dragging the picked piece moves it. Null = off. */
  enable:(handlers:TournamentEditHandlers|null)=>void;
  /** Which piece wears the gold ring and can be dragged. */
  select:(id:string|null)=>void;
  /** Cheap, for while a slider moves: slides, turns and lifts the piece without re-levelling it. */
  preview:(structure:Structure)=>void;
  /** Adds the piece, or rebuilds it properly on the ground. False = there is no tournament in the scene to add it to (it failed to load): set the whole tournament again. */
  commit:(structure:Structure)=>Promise<boolean>;
  remove:(id:string)=>void;
  /** Turns the crowd down or up (0 to 1) to see a quiet moment or a big one. Kept when the tournament is rebuilt. */
  crowdLevel:(share:number)=>void;
  /** Only the people near this hole are drawn (null = everyone). Kept when the tournament is rebuilt. */
  focusHole:(hole:number|null)=>void;
  /** The holes where shots are being hit right now: people wait at those holes' crossings. Kept when the tournament is rebuilt. */
  inPlay:(holes:number[])=>void;
  /**
   * The camera is watching this spot (a tee, [lng, lat]) from close by: any piece the camera is standing in, or that
   * sits between the camera and the spot, is not drawn, so a grandstand behind a tee never blocks the player's view.
   * Null = every piece is drawn again. Kept when the tournament is rebuilt.
   */
  seeThrough:(spot:Position|null)=>void;
  /** What every electronic leaderboard shows: a page (a player's moment), or null for their made-up leaders. Kept when the tournament is rebuilt. */
  boardShows:(page:import("@/lib/courseKit/videoBoard").BoardPage|null)=>void;
  /** Enhanced 3D only: the grid on the green being watched that bends with its slopes (the TV putting-grid look). */
  greenSlopes:(on:boolean)=>void;
};
export type CourseRenderer={setHole:(hole:number)=>void;camera:(mode:CameraMode)=>void;setTournament:(options?:TournamentOptions)=>Promise<void>;tournamentEdit:TournamentEdit;
  /** Putt test: while on, a click on a green rolls a ball from there into the cup. */
  setPuttTest:(on:boolean)=>void;replayPutt:()=>void;dispose:()=>void};

export function createCourseRenderer(host:HTMLDivElement,view:CourseView,hole:number,onError:()=>void,terrainTile?:TerrainTile):CourseRenderer{
  const model=buildKitModel(view),scene=new T.Scene();scene.background=new T.Color("#c8d7cf");
  // No fake terrain: the course is flat except where measured ground (USGS lidar) is supplied. Real ground is shown
  // around the hole being looked at, on that hole's own floor, and moves with the hole picker.
  const focusOf=(n:number):Area|null=>terrainTile?holeFocus(model,view,n):null;
  let focus=focusOf(hole),heightAt:HeightAt=terrainTile&&focus?createHeightAt(terrainTile,model.origin,focus):flatGround;
  const renderer=new T.WebGLRenderer({antialias:true,stencil:true,powerPreference:"high-performance"});
  const camera=new T.PerspectiveCamera(43,1,.3,5000),controls=new OrbitControls(camera,renderer.domElement);
  const ownedTextures:T.Texture[]=[],ownedMaterials:T.Material[]=[];
  // The piece editing and the putt test (stageTools.ts): made once the scene is up, and told about every frame, hole and grab.
  let frame=0,disposed=false,observer:ResizeObserver|null=null,tools:ReturnType<typeof createStageTools>|null=null;
  function dispose(){
    if(disposed)return;disposed=true;cancelAnimationFrame(frame);observer?.disconnect();controls.dispose();
    tools?.dispose();renderer.domElement.removeEventListener("webglcontextlost",lost);host.style.cursor="";
    const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(ownedMaterials);
    scene.traverse(o=>{if(o instanceof T.Mesh){geometries.add(o.geometry);(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));if(o instanceof T.InstancedMesh)o.dispose();}if(o instanceof T.DirectionalLight)o.shadow.dispose();});
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());ownedTextures.forEach(t=>t.dispose());renderer.dispose();renderer.domElement.remove();
    for(const key of ["ready","fps","trees","drawCalls","triangles","renderer","limited","tournament","photo","maroonKit","picked"])delete host.dataset[key];
  }
  function lost(e:Event){e.preventDefault();cancelAnimationFrame(frame);onError();}
  try{
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
    // Static vegetation/ground: shadow maps only need updating when the selected hole changes.
    renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
    renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.98;
    host.appendChild(renderer.domElement);renderer.domElement.addEventListener("webglcontextlost",lost);
    const gl=renderer.getContext(),debug=gl.getExtension("WEBGL_debug_renderer_info");
    host.dataset.renderer=debug?String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)):String(gl.getParameter(gl.RENDERER));
    host.dataset.trees=String(model.plants.length);host.dataset.limited=String(model.truncated);
    controls.enableDamping=true;controls.dampingFactor=.075;controls.maxPolarAngle=Math.PI*.485;controls.minDistance=1.2;controls.maxDistance=2400;controls.autoRotateSpeed=.5;
    const ambient=new T.HemisphereLight("#dbe9e9","#aa885b",1.6);scene.add(ambient);
    const sun=new T.DirectionalLight("#ffe5b4",2.6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00015;sun.shadow.normalBias=.18;
    scene.add(sun,sun.target);
    const surroundings=desertSurroundings(model);scene.add(surroundings.group);ownedTextures.push(...surroundings.textures);ownedMaterials.push(...surroundings.materials);camera.far=surroundings.far;camera.updateProjectionMatrix();
    const ground=mappedGround(model,focus?{heightAt,bounds:focus}:undefined,courseLook(view.id));scene.add(ground.group);ownedTextures.push(...ground.textures);ownedMaterials.push(...ground.materials);
    const plants=vegetation(model.plants,heightAt);scene.add(plants.group);ownedTextures.push(...plants.textures);ownedMaterials.push(...plants.materials);
    // The real aerial photo around the course: a wide one for everything, a sharp one for the real-ground hole. Both are
    // optional: with no connection the course simply keeps its plain ground.
    const loadPhoto=(kind:"wide"|"sharp",request:PhotoRequest|null)=>{
      if(!request)return;const image=new Image();image.crossOrigin="anonymous";
      const forFocus=focus;
      image.onload=()=>{if(disposed||(kind==="sharp"&&forFocus!==focus))return;const made=ground.setPhoto(kind,{image,area:request.bounds});ownedTextures.push(...made.textures);ownedMaterials.push(...made.materials);renderer.shadowMap.needsUpdate=true;host.dataset.photo=[host.dataset.photo,kind].filter(Boolean).join(" ");};
      image.src=request.url;
    };
    const b=model.bounds,around=450;
    loadPhoto("wide",photoRequest({minX:b.minX-around,maxX:b.maxX+around,minZ:b.minZ-around,maxZ:b.maxZ+around},model.origin,4096,"wide"));
    if(focus)loadPhoto("sharp",photoRequest(focus,model.origin,2048,"sharp"));
    // The top of the putting surface: the real ground where it is shown (it sits .03 up), the flat green elsewhere (.075).
    const greenSurface=(x:number,z:number)=>Math.max(heightAt(x,z)+.03,.075);
    const pinSpots=greenPins(model),pins=createPins(pinSpots,greenSurface,courseLook(view.id).flag);ownedTextures.push(...pins.textures);scene.add(pins.group);ownedMaterials.push(...pins.materials);
    // ROUGH LOOK TEST: the Maroon Masters tee markers and yardage signs (see maroonKit.ts). The top of a tee box sits like a green's, a little lower.
    const teeSurface=(x:number,z:number)=>Math.max(heightAt(x,z)+.03,.055);
    const maroonKit=courseLook(view.id).flag==="maroonMasters"?createMaroonKit(view,model,teeSurface,renderer):null;
    if(maroonKit){scene.add(maroonKit.group);ownedTextures.push(...maroonKit.textures);ownedMaterials.push(...maroonKit.materials);host.dataset.maroonKit=`${maroonKit.counts.markers} ${maroonKit.counts.signs}`;}
    let selected=hole,mode:CameraMode="orbit",transition:{from:T.Vector3;to:T.Vector3;targetFrom:T.Vector3;target:T.Vector3;time:number}|null=null;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const vec=(p:{x:number;z:number},y=0)=>new T.Vector3(p.x,y,p.z);
    function cameraTo(next:CameraMode,immediate=false){
      mode=next;const f=holeFrame(model,view,selected),start=vec(f.start),end=vec(f.end),center=vec(f.center),dir=end.clone().sub(start).normalize(),side=new T.Vector3(-dir.z,0,dir.x);
      const compact=host.clientWidth<650,factor=compact?1.35:1,d=f.distance;
      let target=center.clone(),position=center.clone().add(side.clone().multiplyScalar(d*.7*factor)).add(dir.clone().multiplyScalar(-d*.52));position.y=d*.5*factor;
      if(next==="tee"){target=start.clone().lerp(end,.29);position=start.clone().add(side.clone().multiplyScalar(18)).addScaledVector(dir,-38);position.y=13;}
      if(next==="green"){target=end.clone();position=end.clone().addScaledVector(dir,-65).addScaledVector(side,45);position.y=33;}
      if(next==="overhead"){target=center.clone();position=center.clone().addScaledVector(dir,-.01);position.y=d*(compact?1.7:1.3);}
      if(next==="trees"){
        const near=model.plants.filter(p=>!p.mappedPoint&&view.holes.find(h=>h.number===selected)?.features.some(f=>f.id===p.featureId));
        const candidate=near.find(p=>p.type==="date_palm")??near[0]??model.plants.find(p=>p.type==="fan_palm");
        if(candidate){target=vec(candidate,7);position=target.clone().add(side.clone().multiplyScalar(compact?40:30)).addScaledVector(dir,-36);position.y=15;}
      }
      // Stand on the real ground: lift the view by the ground under what it looks at, and never sink into a hill.
      const lift=heightAt(target.x,target.z);target.y+=lift;position.y=Math.max(position.y+lift,heightAt(position.x,position.z)+3);
      controls.autoRotate=next==="orbit"&&!reduced;
      if(immediate){camera.position.copy(position);controls.target.copy(target);controls.update();transition=null;}
      else transition={from:camera.position.clone(),to:position,targetFrom:controls.target.clone(),target,time:performance.now()};
      const extent=Math.max(120,d*.85);sun.position.copy(center).add(new T.Vector3(-170,230,130));sun.target.position.copy(center);
      Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,near:1,far:1100});sun.shadow.camera.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true;
    }
    controls.addEventListener("start",()=>{transition=null;controls.autoRotate=false;tools?.released();});
    function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);}
    observer=new ResizeObserver(resize);observer.observe(host);resize();cameraTo("orbit",true);
    let measureStart=performance.now(),frames=0;
    // ---- Piece editing and the putt test (stageTools.ts), on this course. Read live: heightAt is swapped per hole.
    const world:StageWorld={host,canvas:renderer.domElement,scene,camera,controls,view,project:model.project,unproject:model.unproject,
      heightAt:(x,z)=>heightAt(x,z),greenSurface:(x,z)=>greenSurface(x,z),
      groundSpot(ray){const hit=ray.intersectObject(ground.group,true)[0];return hit?{x:hit.point.x,z:hit.point.z}:null;},
      facingDeg(at){const green=holeFrame(model,view,selected).end;return Math.atan2(green.x-at.x,green.z-at.z)*180/Math.PI;},
      pinSpots,pins,
      flyTo(position,target){
        if(reduced){camera.position.copy(position);controls.target.copy(target);controls.update();transition=null;}
        else transition={from:camera.position.clone(),to:position,targetFrom:controls.target.clone(),target,time:performance.now()};
      },
      flying:()=>!!transition,changed(){renderer.shadowMap.needsUpdate=true;},reducedMotion:reduced};
    const stage=createStageTools(world);tools=stage;
    function tick(now:number){
      if(disposed)return;frame=requestAnimationFrame(tick);if(document.hidden){measureStart=now;frames=0;return;}
      if(transition){const t=reduced?1:Math.min(1,(now-transition.time)/1100),s=t*t*(3-2*t);camera.position.lerpVectors(transition.from,transition.to,s);controls.target.lerpVectors(transition.targetFrom,transition.target,s);if(t===1)transition=null;}
      // The tournament's moving parts and the putt ball (the kit draws every frame, so whether they moved is not needed).
      stage.tick(now);
      if(!reduced)pins.tick(now/1000);
      controls.update();renderer.render(scene,camera);frames++;
      if(now-measureStart>=2000){host.dataset.fps=(frames*1000/(now-measureStart)).toFixed(1);host.dataset.drawCalls=String(renderer.info.render.calls);host.dataset.triangles=String(renderer.info.render.triangles);frames=0;measureStart=now;}
    }
    renderer.render(scene,camera);host.dataset.ready="true";frame=requestAnimationFrame(tick);
    /** Moves the real ground to another hole: a new patch, and every tree and pin re-stood on it. */
    function groundTo(n:number){
      if(!terrainTile)return;
      focus=focusOf(n);heightAt=focus?createHeightAt(terrainTile,model.origin,focus):flatGround;
      const made=ground.setTerrain(focus?{heightAt,bounds:focus}:undefined);ownedTextures.push(...made.textures);ownedMaterials.push(...made.materials);
      plants.setGround(heightAt);pins.setGround(greenSurface);maroonKit?.setGround(teeSurface);
      if(focus)loadPhoto("sharp",photoRequest(focus,model.origin,2048,"sharp"));
      // Ends a putt (its ball sat on the old ground) and puts the gold ring back on the new ground.
      renderer.shadowMap.needsUpdate=true;stage.reground();
    }
    return {tournamentEdit:stage.tournamentEdit,setHole(n){if(n!==selected)groundTo(n);selected=n;cameraTo(mode);},camera(next){stage.released();cameraTo(next);},setTournament:stage.setTournament,dispose,
      setPuttTest:stage.setPuttTest,replayPutt:stage.replayPutt};
  }catch(error){dispose();throw error;}
}
