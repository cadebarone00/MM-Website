import * as T from "three";
import { seeded, type KitModel, type Polygon } from "@/lib/courseKit/model";

function texture(base: string, stripes = false) {
  const canvas=document.createElement("canvas");canvas.width=canvas.height=512;const c=canvas.getContext("2d")!,r=seeded(55);
  c.fillStyle=base;c.fillRect(0,0,512,512);
  if(stripes){c.fillStyle="#d7e7a917";c.fillRect(0,0,512,256);}
  for(let i=0;i<38000;i++){c.fillStyle=i%3?"#fff4d00e":"#10231516";c.fillRect(r()*512,r()*512,.7+r()*1.5,.6+r()*1.8);}
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;return map;
}
function shapeOf(rings:Polygon) {
  const shape=new T.Shape(rings[0].map(p=>new T.Vector2(p.x,-p.z)));
  for(const ring of rings.slice(1))shape.holes.push(new T.Path(ring.map(p=>new T.Vector2(p.x,-p.z))));
  return shape;
}
export function mappedGround(model:KitModel){
  const group=new T.Group(),textures=[texture("#7c8955"),texture("#618447",true),texture("#8aa65b",true),texture("#dbccab"),texture("#766346")];
  const material=(map:T.Texture)=>new T.MeshStandardMaterial({map,roughness:1});
  const rough=material(textures[0]),fairway=material(textures[1]),green=material(textures[2]),sand=material(textures[3]),mulch=material(textures[4]);
  const fringe=new T.MeshStandardMaterial({color:"#58743c",roughness:1});
  const water=new T.MeshStandardMaterial({color:"#336e70",roughness:.27,metalness:.15});
  const desert=new T.MeshStandardMaterial({color:"#b0a07d",roughness:1});
  const b=model.bounds,w=Math.max(200,b.maxX-b.minX)+900,d=Math.max(200,b.maxZ-b.minZ)+900;
  // Rough is the neutral unmapped-ground fallback. A partial course boundary must
  // not turn otherwise mapped holes into a giant tan cutout.
  const baseGeometry=new T.PlaneGeometry(w,d),baseUv=baseGeometry.attributes.uv;
  for(let i=0;i<baseUv.count;i++)baseUv.setXY(i,baseUv.getX(i)*w/32,baseUv.getY(i)*d/32);
  const base=new T.Mesh(baseGeometry,rough);base.rotation.x=-Math.PI/2;base.position.set((b.minX+b.maxX)/2,-.02,(b.minZ+b.maxZ)/2);base.receiveShadow=true;group.add(base);
  function add(rings:Polygon,mat:T.Material,y:number,expand=1){
    if(!rings[0]||rings[0].length<3)return;
    const geometry=new T.ShapeGeometry(shapeOf(rings));geometry.rotateX(-Math.PI/2);
    const pos=geometry.attributes.position,uv=geometry.attributes.uv;
    let cx=0,cz=0;if(expand!==1){const outer=rings[0];cx=outer.reduce((n,p)=>n+p.x,0)/outer.length;cz=outer.reduce((n,p)=>n+p.z,0)/outer.length;}
    for(let i=0;i<pos.count;i++){const x=cx+(pos.getX(i)-cx)*expand,z=cz+(pos.getZ(i)-cz)*expand;pos.setXYZ(i,x,y,z);uv.setXY(i,x/32,z/32);}
    const mesh=new T.Mesh(geometry,mat);mesh.receiveShadow=true;group.add(mesh);
  }
  const boundaries=model.polygons.filter(p=>p.feature.kind==="course_boundary");
  if(boundaries.length)boundaries.forEach(p=>add(p.rings,rough,0));
  else{const mesh=new T.Mesh(new T.PlaneGeometry(w-600,d-600),rough);mesh.rotation.x=-Math.PI/2;mesh.position.set(base.position.x,0,base.position.z);mesh.receiveShadow=true;group.add(mesh);}
  const layers=[{kind:"water",mat:water,y:.015},{kind:"trees",mat:mulch,y:.025},{kind:"bushes",mat:mulch,y:.026},{kind:"fairway",mat:fairway,y:.04},{kind:"tee",mat:fairway,y:.055},{kind:"green",mat:green,y:.075},{kind:"bunker",mat:sand,y:.085}];
  for(const layer of layers)for(const p of model.polygons.filter(p=>p.feature.kind===layer.kind)){
    if(layer.kind==="green")add(p.rings,fringe,.06,1.10);
    add(p.rings,layer.mat,layer.y);
  }
  return {group,textures,materials:[rough,fairway,green,sand,mulch,fringe,water,desert]};
}
