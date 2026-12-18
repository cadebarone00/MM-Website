import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { CourseView } from "@/lib/platform/golfGps/courseMap/courseView";
import { buildKitModel, holeFrame } from "@/lib/courseKit/model";
import { mappedGround } from "./ground";
import { vegetation } from "./vegetation";

export type CameraMode="tee"|"green"|"overhead"|"orbit"|"trees";
export type CourseRenderer={setHole:(hole:number)=>void;camera:(mode:CameraMode)=>void;dispose:()=>void};

export function createCourseRenderer(host:HTMLDivElement,view:CourseView,hole:number,onError:()=>void):CourseRenderer{
  const model=buildKitModel(view),scene=new T.Scene();scene.background=new T.Color("#c8d7cf");
  // No fake terrain or distance fade on neighbors. This phase is a flat, meter-scale map.
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
  const camera=new T.PerspectiveCamera(43,1,.3,5000),controls=new OrbitControls(camera,renderer.domElement);
  const ownedTextures:T.Texture[]=[],ownedMaterials:T.Material[]=[];
  let frame=0,disposed=false,observer:ResizeObserver|null=null;
  function dispose(){
    if(disposed)return;disposed=true;cancelAnimationFrame(frame);observer?.disconnect();controls.dispose();
    renderer.domElement.removeEventListener("webglcontextlost",lost);
    const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(ownedMaterials);
    scene.traverse(o=>{if(o instanceof T.Mesh){geometries.add(o.geometry);(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));if(o instanceof T.InstancedMesh)o.dispose();}if(o instanceof T.DirectionalLight)o.shadow.dispose();});
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());ownedTextures.forEach(t=>t.dispose());renderer.dispose();renderer.domElement.remove();
    for(const key of ["ready","fps","trees","drawCalls","triangles","renderer","limited"])delete host.dataset[key];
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
    controls.enableDamping=true;controls.dampingFactor=.075;controls.maxPolarAngle=Math.PI*.485;controls.minDistance=8;controls.maxDistance=2400;controls.autoRotateSpeed=.5;
    const ambient=new T.HemisphereLight("#dcebe6","#9b8456",1.6);scene.add(ambient);
    const sun=new T.DirectionalLight("#ffe5b4",2.6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00015;sun.shadow.normalBias=.18;
    scene.add(sun,sun.target);
    const ground=mappedGround(model);scene.add(ground.group);ownedTextures.push(...ground.textures);ownedMaterials.push(...ground.materials);
    const plants=vegetation(model.plants);scene.add(plants.group);ownedTextures.push(...plants.textures);ownedMaterials.push(...plants.materials);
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
      controls.autoRotate=next==="orbit"&&!reduced;
      if(immediate){camera.position.copy(position);controls.target.copy(target);controls.update();transition=null;}
      else transition={from:camera.position.clone(),to:position,targetFrom:controls.target.clone(),target,time:performance.now()};
      const extent=Math.max(120,d*.85);sun.position.copy(center).add(new T.Vector3(-170,230,130));sun.target.position.copy(center);
      Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,near:1,far:1100});sun.shadow.camera.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true;
    }
    controls.addEventListener("start",()=>{transition=null;controls.autoRotate=false;});
    function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);}
    observer=new ResizeObserver(resize);observer.observe(host);resize();cameraTo("orbit",true);
    let measureStart=performance.now(),frames=0;
    function tick(now:number){
      if(disposed)return;frame=requestAnimationFrame(tick);if(document.hidden){measureStart=now;frames=0;return;}
      if(transition){const t=reduced?1:Math.min(1,(now-transition.time)/1100),s=t*t*(3-2*t);camera.position.lerpVectors(transition.from,transition.to,s);controls.target.lerpVectors(transition.targetFrom,transition.target,s);if(t===1)transition=null;}
      controls.update();renderer.render(scene,camera);frames++;
      if(now-measureStart>=2000){host.dataset.fps=(frames*1000/(now-measureStart)).toFixed(1);host.dataset.drawCalls=String(renderer.info.render.calls);host.dataset.triangles=String(renderer.info.render.triangles);frames=0;measureStart=now;}
    }
    renderer.render(scene,camera);host.dataset.ready="true";frame=requestAnimationFrame(tick);
    return {setHole(n){selected=n;cameraTo(mode);},camera(next){cameraTo(next);},dispose};
  }catch(error){dispose();throw error;}
}
