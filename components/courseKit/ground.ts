import * as T from "three";
import { seeded, type KitModel, type Polygon } from "@/lib/courseKit/model";
import { createBunker } from "./bunkers";
import { createTerrainPatch, PHOTO_TINT, type TerrainGround, type TerrainPhoto } from "./terrainPatch";
import { bandTriangles, holeLines, stripeAngle, FIRST_CUT_M, GREEN_COLLAR_M, STRIPE_PAIR_M, type CourseLook } from "@/lib/courseKit/surfaces";

function texture(base: string, stripes = false) {
  const canvas=document.createElement("canvas");canvas.width=canvas.height=512;const c=canvas.getContext("2d")!,r=seeded(55);
  c.fillStyle=base;c.fillRect(0,0,512,512);
  // Mower passes: light and dark bands across the tile, so they run along whatever direction the tile is turned to.
  if(stripes){const pair=512*STRIPE_PAIR_M/32;c.fillStyle="#b8f09a30";for(let y=0;y<512;y+=pair)c.fillRect(0,y,512,pair/2);}
  for(let i=0;i<38000;i++){c.fillStyle=i%3?"#fff4d00e":"#10231516";c.fillRect(r()*512,r()*512,.7+r()*1.5,.6+r()*1.8);}
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;return map;
}
function shapeOf(rings:Polygon) {
  const shape=new T.Shape(rings[0].map(p=>new T.Vector2(p.x,-p.z)));
  for(const ring of rings.slice(1))shape.holes.push(new T.Path(ring.map(p=>new T.Vector2(p.x,-p.z))));
  return shape;
}
// Mown a little longer than the fairway or green they wrap, so one shade deeper, not an outline.
const FIRST_CUT="#347536",COLLAR="#3f8a40";
export function mappedGround(model:KitModel,terrain?:TerrainGround,look:Pick<CourseLook,"rough">={rough:"green"}){
  // Mown grass uses the deep, vivid greens of the first 3D view (owner 2026-12-18), a touch less bright, so the course pops off the photo.
  // Dormant rough is straw-colored: on a desert course in season only the mown grass is green.
  const group=new T.Group(),textures=[texture(look.rough==="dormant"?"#a89d6c":"#7c8955"),texture("#3f8a3c",true),texture("#79c470"),texture("#e2dac6"),texture("#766346")];
  const material=(map:T.Texture)=>new T.MeshStandardMaterial({map,roughness:1});
  const rough=material(textures[0]),fairway=material(textures[1]),green=material(textures[2]),sand=material(textures[3]),mulch=material(textures[4]);
  const fringe=new T.MeshStandardMaterial({color:COLLAR,roughness:1,side:T.DoubleSide}),firstCut=new T.MeshStandardMaterial({color:FIRST_CUT,roughness:1,side:T.DoubleSide});
  const lines=holeLines(model);
  const water=new T.MeshStandardMaterial({color:"#336e70",roughness:.27,metalness:.15});
  const desert=new T.MeshStandardMaterial({color:"#b0a07d",roughness:1});
  const b=model.bounds,w=Math.max(200,b.maxX-b.minX)+100,d=Math.max(200,b.maxZ-b.minZ)+100;
  // Rough is the neutral unmapped-ground fallback. A partial course boundary must
  // not turn otherwise mapped holes into a giant tan cutout.
  const baseGeometry=new T.PlaneGeometry(w,d),baseUv=baseGeometry.attributes.uv;
  for(let i=0;i<baseUv.count;i++)baseUv.setXY(i,baseUv.getX(i)*w/32,baseUv.getY(i)*d/32);
  const base=new T.Mesh(baseGeometry,rough);base.rotation.x=-Math.PI/2;base.position.set((b.minX+b.maxX)/2,-.02,(b.minZ+b.maxZ)/2);base.receiveShadow=true;group.add(base);
  /** A mown band around a shape's outline (first cut, green collar), lying flat. */
  function band(rings:Polygon,mat:T.Material,y:number,width:number){
    const flat=rings.flatMap(r=>bandTriangles(r,width));if(!flat.length)return;
    const positions=new Float32Array(flat.length/2*3),normals=new Float32Array(positions.length);
    for(let i=0;i<flat.length/2;i++){positions[i*3]=flat[i*2];positions[i*3+1]=y;positions[i*3+2]=flat[i*2+1];normals[i*3+1]=1;}
    const geometry=new T.BufferGeometry();geometry.setAttribute("position",new T.BufferAttribute(positions,3));geometry.setAttribute("normal",new T.BufferAttribute(normals,3));
    const mesh=new T.Mesh(geometry,mat);mesh.receiveShadow=true;group.add(mesh);
  }
  function add(rings:Polygon,mat:T.Material,y:number,expand=1,turn=0){
    if(!rings[0]||rings[0].length<3)return;
    const geometry=new T.ShapeGeometry(shapeOf(rings));geometry.rotateX(-Math.PI/2);
    const pos=geometry.attributes.position,uv=geometry.attributes.uv;
    let cx=0,cz=0;if(expand!==1){const outer=rings[0];cx=outer.reduce((n,p)=>n+p.x,0)/outer.length;cz=outer.reduce((n,p)=>n+p.z,0)/outer.length;}
    const cos=Math.cos(turn),sin=Math.sin(turn);
    for(let i=0;i<pos.count;i++){const x=cx+(pos.getX(i)-cx)*expand,z=cz+(pos.getZ(i)-cz)*expand;pos.setXYZ(i,x,y,z);uv.setXY(i,(x*cos+z*sin)/32,(z*cos-x*sin)/32);}
    const mesh=new T.Mesh(geometry,mat);mesh.receiveShadow=true;group.add(mesh);
  }
  const boundaries=model.polygons.filter(p=>p.feature.kind==="course_boundary");
  if(boundaries.length)boundaries.forEach(p=>add(p.rings,rough,0));
  let everywhere:T.Mesh|null=null;
  if(!boundaries.length){everywhere=new T.Mesh(new T.PlaneGeometry(w,d),rough);everywhere.rotation.x=-Math.PI/2;everywhere.position.set(base.position.x,0,base.position.z);everywhere.receiveShadow=true;group.add(everywhere);}
  const layers=[{kind:"water",mat:water,y:.015},{kind:"trees",mat:mulch,y:.025},{kind:"bushes",mat:mulch,y:.026},{kind:"fairway",mat:fairway,y:.04},{kind:"tee",mat:fairway,y:.055},{kind:"green",mat:green,y:.075}];
  for(const layer of layers)for(const p of model.polygons.filter(p=>p.feature.kind===layer.kind)){
    if(layer.kind==="green")band(p.rings,fringe,.06,GREEN_COLLAR_M);
    if(layer.kind==="fairway")band(p.rings,firstCut,.035,FIRST_CUT_M);
    add(p.rings,layer.mat,layer.y,1,layer.kind==="fairway"?stripeAngle(p.rings[0],lines):0);
  }
  const materials:T.Material[]=[rough,fairway,green,sand,mulch,fringe,firstCut,water,desert];
  for(const mat of materials){mat.stencilWrite=true;mat.stencilRef=1;mat.stencilFunc=T.NotEqualStencilFunc;mat.stencilWriteMask=0;}
  for(const p of model.polygons.filter(p=>p.feature.kind==="bunker")){
    if(!p.rings[0]||p.rings[0].length<3)continue;
    const bunker=createBunker(p.rings);group.add(bunker.group);textures.push(...bunker.textures);materials.push(...bunker.materials);
  }
  // Real measured ground, where we have it. Built after the stencil setup so sand cut-outs below never punch through it.
  let patch:ReturnType<typeof createTerrainPatch>|null=null,sharp=false,wide:TerrainPhoto|null=null;
  /** Shows real ground for one area (a hole), or none. The old patch is thrown away; the wide photo is painted straight onto the new one. */
  function setTerrain(next?:TerrainGround){
    if(patch){group.remove(patch.group);patch.group.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});patch.textures.forEach(x=>x.dispose());patch.materials.forEach(x=>x.dispose());patch=null;}
    sharp=false;if(!next)return {textures:[] as T.Texture[],materials:[] as T.Material[]};
    patch=createTerrainPatch(model,next,{rough:textures[0],fairway:textures[1],green:textures[2],sand:textures[3],mulch:textures[4],firstCut:FIRST_CUT,collar:COLLAR,lip:look.rough==="dormant"?"#8d8356":"#5d7340"},water);group.add(patch.group);
    if(wide)patch.setPhoto(wide);
    return {textures:patch.textures as T.Texture[],materials:patch.materials as T.Material[]};
  }
  // Built after the stencil setup above so sand cut-outs below never punch through the real ground.
  {const made=setTerrain(terrain);textures.push(...(made.textures as T.CanvasTexture[]));materials.push(...made.materials);}
  /**
   * The real aerial photo becomes the ground outside the course (owner 2026-12-18): the wide photo replaces the plain
   * rough plane, so rough is left only inside the mapped course boundary. A sharp photo, when it arrives, is used on
   * the real-ground patch alone. Returns what the caller must dispose.
   */
  function setPhoto(kind:"wide"|"sharp",photo:TerrainPhoto){
    if(kind==="sharp"){sharp=true;patch?.setPhoto(photo);return {textures:[] as T.Texture[],materials:[] as T.Material[]};}
    const a=photo.area,map=new T.Texture(photo.image);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.needsUpdate=true;
    const mat=new T.MeshStandardMaterial({map,color:PHOTO_TINT,roughness:1,stencilWrite:true,stencilRef:1,stencilFunc:T.NotEqualStencilFunc,stencilWriteMask:0});
    const plane=new T.Mesh(new T.PlaneGeometry(a.maxX-a.minX,a.maxZ-a.minZ),mat);plane.rotation.x=-Math.PI/2;plane.position.set((a.minX+a.maxX)/2,-.02,(a.minZ+a.maxZ)/2);plane.receiveShadow=true;plane.name="aerial-photo";group.add(plane);
    base.visible=false;if(everywhere)everywhere.visible=false;wide=photo;
    if(!sharp)patch?.setPhoto(photo);
    return {textures:[map] as T.Texture[],materials:[mat] as T.Material[]};
  }
  return {group,textures,materials,setPhoto,setTerrain};
}
