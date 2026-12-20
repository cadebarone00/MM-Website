import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { CourseView } from "@/lib/platform/golfGps/courseMap/courseView";
import { buildKitModel, holeFrame } from "@/lib/courseKit/model";
import { mappedGround } from "./ground";
import { vegetation } from "./vegetation";
import { desertSurroundings } from "./surroundings";
import type {Structure,TournamentOptions} from "@/lib/courseKit/tournament";
import type {Position} from "@/lib/platform/golfGps/courseMap/features";
import type {createTournament} from "./tournamentRenderer";
import {createHeightAt,flatGround,holeFocus,type Area,type HeightAt,type TerrainTile} from "@/lib/courseKit/terrain";
import {courseLook} from "@/lib/courseKit/surfaces";
import {greenPins} from "@/lib/courseKit/pins";
import {createPins} from "./pins";
import {createMaroonKit} from "./maroonKit";
import {photoRequest,type PhotoRequest} from "@/lib/courseKit/photo";
import {solvePutt} from "@/lib/courseKit/putt";
import {createPuttView} from "./puttView";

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
  let frame=0,disposed=false,observer:ResizeObserver|null=null,removePuttListeners=()=>{};
  let tournament:Awaited<ReturnType<typeof createTournament>>|null=null,tournamentRequest=0;
  /** Settles when the tournament asked for last is in the scene (or failed), so a piece placed meanwhile waits for it. */
  let tournamentLoading:Promise<void>=Promise.resolve(),afterTournament=()=>{};
  function setTournament(options?:TournamentOptions){const run=loadTournament(options);tournamentLoading=run.then(afterTournament,()=>{});return run;}
  async function loadTournament(options?:TournamentOptions){
    const request=++tournamentRequest;
    if(tournament){scene.remove(tournament.group);tournament.dispose();tournament=null;renderer.shadowMap.needsUpdate=true;}
    host.dataset.tournament="0";
    if(!options||disposed)return;
    const {createTournament}=await import("./tournamentRenderer");
    if(disposed||request!==tournamentRequest)return;
    const built=await createTournament(view,options,model.project,heightAt);
    if(disposed||request!==tournamentRequest){built.dispose();return;}
    tournament=built;scene.add(built.group);renderer.shadowMap.needsUpdate=true;host.dataset.tournament=String(built.count);
  }
  function dispose(){
    if(disposed)return;disposed=true;cancelAnimationFrame(frame);observer?.disconnect();controls.dispose();
    tournamentRequest++;if(tournament){scene.remove(tournament.group);tournament.dispose();tournament=null;}
    renderer.domElement.removeEventListener("webglcontextlost",lost);removePuttListeners();host.style.cursor="";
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
    controls.addEventListener("start",()=>{transition=null;controls.autoRotate=false;following=false;});
    function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);}
    observer=new ResizeObserver(resize);observer.observe(host);resize();cameraTo("orbit",true);
    let measureStart=performance.now(),frames=0;
    // ---- Putt test: click a green, and a ball rolls from there into the cup on the real slopes.
    const puttView=createPuttView();scene.add(puttView.group);
    let puttOn=false,following=false,puttCup:{x:number;z:number}|null=null,pressed:{x:number;y:number}|null=null;
    const ray=new T.Raycaster(),pointer=new T.Vector2(),behind=new T.Vector3(),wanted=new T.Vector3();
    /** Behind the ball, low, looking at the cup: where a player would crouch to read it. */
    function puttCamera(ball:{x:number;z:number},cup:{x:number;z:number},out:T.Vector3){
      behind.set(ball.x-cup.x,0,ball.z-cup.z);const far=behind.length()||1;behind.multiplyScalar(1/far);
      const back=Math.min(4.2,Math.max(2.4,far*.35));
      return out.set(ball.x+behind.x*back,greenSurface(ball.x,ball.z)+1.05+back*.12,ball.z+behind.z*back);
    }
    function startPutt(from:{x:number;z:number},cupIndex:number,now:number){
      const cup=pinSpots[cupIndex];puttCup=cup;pins.pull(cupIndex);
      puttView.begin(solvePutt(greenSurface,from,cup),greenSurface,now);
      settleBehind(from,cup,now);
    }
    function settleBehind(from:{x:number;z:number},cup:{x:number;z:number},now:number){
      controls.autoRotate=false;following=true;
      const target=new T.Vector3(cup.x,greenSurface(cup.x,cup.z),cup.z),to=puttCamera(from,cup,new T.Vector3());
      if(reduced){camera.position.copy(to);controls.target.copy(target);controls.update();transition=null;}
      else transition={from:camera.position.clone(),to,targetFrom:controls.target.clone(),target,time:now};
    }
    function endPutt(){puttView.clear();pins.pull(-1);puttCup=null;following=false;}
    // ---- Tournament Builder: click a placed piece to pick it, drag the picked one over the ground, click bare ground to place.
    let edit:TournamentEditHandlers|null=null,picked:string|null=null,drag:{id:string;dx:number;dz:number;moved:boolean;structure:Structure}|null=null;
    const ringMaterial=new T.MeshBasicMaterial({color:"#e8c66a",transparent:true,opacity:.95,depthTest:false,side:T.DoubleSide});ownedMaterials.push(ringMaterial);
    const ring=new T.Mesh(new T.RingGeometry(.975,1,96).rotateX(-Math.PI/2),ringMaterial);ring.name="picked-ring";ring.renderOrder=20;ring.visible=false;scene.add(ring);
    /** The gold ring on the ground around the picked piece. Also keeps the page's piece count current. */
    function showRing(){
      const spot=edit&&picked?tournament?.spot(picked):null;ring.visible=!!spot;
      if(spot){const r=spot.radius+1.5;ring.scale.set(r,1,r);ring.position.set(spot.x,heightAt(spot.x,spot.z)+.25,spot.z);}
      host.dataset.tournament=String(tournament?.count??0);host.dataset.picked=spot&&picked?picked:"";
    }
    afterTournament=showRing;
    function aim(e:PointerEvent){const box=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-box.left)/box.width*2-1,-((e.clientY-box.top)/box.height)*2+1);ray.setFromCamera(pointer,camera);}
    const level=new T.Plane(new T.Vector3(0,1,0),0),levelHit=new T.Vector3();
    /** Where the pointer meets the ground, found on level planes at the ground's own height: cheap enough for every mouse move. */
    function groundUnder(startY:number){
      let y=startY;
      for(let i=0;i<4;i++){level.constant=-y;if(!ray.ray.intersectPlane(level,levelHit))return null;y=heightAt(levelHit.x,levelHit.z);}
      return {x:levelHit.x,z:levelHit.z};
    }
    function pieceUnder(){const hit=tournament?ray.intersectObject(tournament.group,true)[0]:undefined;return hit&&tournament?tournament.idOf(hit.object):null;}
    function endDrag(e:PointerEvent){
      const done=drag;drag=null;controls.enabled=true;
      if(done&&renderer.domElement.hasPointerCapture(e.pointerId))renderer.domElement.releasePointerCapture(e.pointerId);
      return done;
    }
    function down(e:PointerEvent){
      pressed={x:e.clientX,y:e.clientY};
      if(!edit||!tournament||!picked)return;
      aim(e);if(pieceUnder()!==picked)return;
      const spot=tournament.spot(picked),structure=tournament.structureOf(picked);if(!spot||!structure)return;
      const at=groundUnder(heightAt(spot.x,spot.z));if(!at)return;
      // Holding the picked piece: the view stays still and the piece follows the pointer.
      drag={id:picked,dx:spot.x-at.x,dz:spot.z-at.z,moved:false,structure};controls.enabled=false;renderer.domElement.setPointerCapture(e.pointerId);
    }
    function move(e:PointerEvent){
      if(!drag||!pressed||!tournament)return;
      if(!drag.moved&&Math.hypot(e.clientX-pressed.x,e.clientY-pressed.y)<=5)return;
      const spot=tournament.spot(drag.id);aim(e);const at=groundUnder(spot?heightAt(spot.x,spot.z):0);if(!at)return;
      drag.moved=true;drag.structure={...drag.structure,position:model.unproject({x:at.x+drag.dx,z:at.z+drag.dz})};
      tournament.preview(drag.structure);showRing();
    }
    function cancel(e:PointerEvent){
      const done=endDrag(e);pressed=null;
      if(done?.moved){const built=tournament?.structureOf(done.id);if(built)tournament?.preview(built);showRing();}
    }
    function up(e:PointerEvent){
      const was=pressed,done=endDrag(e);pressed=null;
      if(done?.moved){edit?.onMove(done.id,done.structure.position);return;}
      if(!was||Math.hypot(e.clientX-was.x,e.clientY-was.y)>5)return;   // a drag is looking around, not a click
      if(edit){
        aim(e);const id=pieceUnder();if(id){edit.onPick(id);return;}
        const struck=ray.intersectObject(ground.group,true)[0],at=struck?{x:struck.point.x,z:struck.point.z}:groundUnder(0);if(!at)return;
        const green=holeFrame(model,view,selected).end;
        edit.onGround(model.unproject(at),Math.atan2(green.x-at.x,green.z-at.z)*180/Math.PI);return;
      }
      if(!puttOn)return;
      aim(e);const hit=ray.intersectObject(ground.group,true)[0];if(!hit)return;
      // The nearest cup, if the click is anywhere around its green.
      let nearest=-1,gap=45;pinSpots.forEach((p,i)=>{const d=Math.hypot(p.x-hit.point.x,p.z-hit.point.z);if(d<gap){gap=d;nearest=i;}});
      if(nearest<0)return;
      startPutt({x:hit.point.x,z:hit.point.z},nearest,performance.now());
    }
    renderer.domElement.addEventListener("pointerdown",down);renderer.domElement.addEventListener("pointerup",up);
    renderer.domElement.addEventListener("pointermove",move);renderer.domElement.addEventListener("pointercancel",cancel);
    removePuttListeners=()=>{renderer.domElement.removeEventListener("pointerdown",down);renderer.domElement.removeEventListener("pointerup",up);renderer.domElement.removeEventListener("pointermove",move);renderer.domElement.removeEventListener("pointercancel",cancel);puttView.dispose();};
    function tick(now:number){
      if(disposed)return;frame=requestAnimationFrame(tick);if(document.hidden){measureStart=now;frames=0;return;}
      if(transition){const t=reduced?1:Math.min(1,(now-transition.time)/1100),s=t*t*(3-2*t);camera.position.lerpVectors(transition.from,transition.to,s);controls.target.lerpVectors(transition.targetFrom,transition.target,s);if(t===1)transition=null;}
      if(tournament&&!reduced)tournament.tick(now/1000);
      if(!reduced)pins.tick(now/1000);
      const ball=puttView.tick(now);
      // Once the camera has settled, it trails the ball toward the hole (until you grab the view yourself).
      if(ball&&puttCup&&following&&!transition&&ball.rolling)camera.position.lerp(puttCamera(ball.at,puttCup,wanted),.045);
      controls.update();renderer.render(scene,camera);frames++;
      if(now-measureStart>=2000){host.dataset.fps=(frames*1000/(now-measureStart)).toFixed(1);host.dataset.drawCalls=String(renderer.info.render.calls);host.dataset.triangles=String(renderer.info.render.triangles);frames=0;measureStart=now;}
    }
    renderer.render(scene,camera);host.dataset.ready="true";frame=requestAnimationFrame(tick);
    /** Moves the real ground to another hole: a new patch, and every tree and pin re-stood on it. */
    function groundTo(n:number){
      if(!terrainTile)return;
      focus=focusOf(n);heightAt=focus?createHeightAt(terrainTile,model.origin,focus):flatGround;
      const made=ground.setTerrain(focus?{heightAt,bounds:focus}:undefined);ownedTextures.push(...made.textures);ownedMaterials.push(...made.materials);
      endPutt();plants.setGround(heightAt);pins.setGround(greenSurface);maroonKit?.setGround(teeSurface);
      if(focus)loadPhoto("sharp",photoRequest(focus,model.origin,2048,"sharp"));
      renderer.shadowMap.needsUpdate=true;showRing();
    }
    const tournamentEdit:TournamentEdit={
      enable(handlers){edit=handlers;if(!handlers){picked=null;drag=null;controls.enabled=true;}host.style.cursor=puttOn&&!handlers?"crosshair":"";showRing();},
      select(id){picked=id;showRing();},
      preview(structure){tournament?.preview(structure);showRing();},
      async commit(structure){
        await tournamentLoading;if(disposed)return true;if(!tournament)return false;
        tournament.set(structure);renderer.shadowMap.needsUpdate=true;showRing();return true;
      },
      remove(id){tournament?.remove(id);if(picked===id)picked=null;renderer.shadowMap.needsUpdate=true;showRing();},
    };
    return {tournamentEdit,setHole(n){if(n!==selected)groundTo(n);selected=n;cameraTo(mode);},camera(next){following=false;cameraTo(next);},setTournament,dispose,
      setPuttTest(on){puttOn=on;host.style.cursor=on&&!edit?"crosshair":"";if(!on)endPutt();},
      replayPutt(){if(!puttView.active||!puttCup)return;const now=performance.now();puttView.restart(now);const first=puttView.tick(now);if(first)settleBehind(first.at,puttCup,now);}};
  }catch(error){dispose();throw error;}
}
