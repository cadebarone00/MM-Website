import * as T from "three";
import {mergeVertices} from "three/addons/utils/BufferGeometryUtils.js";
import {bunkerProfile} from "@/lib/courseKit/bunkerProfile";
import {seeded,type Polygon} from "@/lib/courseKit/model";

/** Stencil ref 1 cuts the sand footprint from every ground layer, including a
 * neighboring fairway/green. Interior rings remain uncut. Requires stencil:true. */
export function createBunker(rings:Polygon){
  const group=new T.Group();
  const shape=new T.Shape(rings[0].map(p=>new T.Vector2(p.x,-p.z)));
  for(const ring of rings.slice(1))shape.holes.push(new T.Path(ring.map(p=>new T.Vector2(p.x,-p.z))));
  const outline=new T.ShapeGeometry(shape);outline.rotateX(-Math.PI/2);
  const maskMaterial=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,depthTest:false,stencilWrite:true,stencilRef:1,stencilFunc:T.AlwaysStencilFunc,stencilZPass:T.ReplaceStencilOp,side:T.DoubleSide});
  const mask=new T.Mesh(outline,maskMaterial);mask.renderOrder=-20;mask.frustumCulled=false;group.add(mask);
  const sample=bunkerProfile(rings),source=outline.toNonIndexed(),attr=source.attributes.position,vertices:number[]=[],uvs:number[]=[],colors:number[]=[];
  let area=0;
  for(let i=0;i<attr.count;i+=3){const ax=attr.getX(i),az=attr.getZ(i),bx=attr.getX(i+1),bz=attr.getZ(i+1),cx=attr.getX(i+2),cz=attr.getZ(i+2);area+=Math.abs((bx-ax)*(cz-az)-(bz-az)*(cx-ax))/2;}
  const edge=Math.max(.25,Math.sqrt(area/12000)),grass=new T.Color("#647844"),sand=new T.Color("#e6d3ad");
  function triangle(a:T.Vector3,b:T.Vector3,c:T.Vector3,level:number){
    const ab=a.distanceToSquared(b),bc=b.distanceToSquared(c),ca=c.distanceToSquared(a);
    if(level<18&&Math.max(ab,bc,ca)>edge*edge){
      if(ab>=bc&&ab>=ca){const m=a.clone().lerp(b,.5);triangle(a,m,c,level+1);triangle(m,b,c,level+1);}
      else if(bc>=ca){const m=b.clone().lerp(c,.5);triangle(a,b,m,level+1);triangle(a,m,c,level+1);}
      else{const m=c.clone().lerp(a,.5);triangle(a,b,m,level+1);triangle(m,b,c,level+1);}
      return;
    }
    for(const p of [a,b,c]){const v=sample({x:p.x,z:p.z}),color=grass.clone().lerp(sand,v.sand).multiplyScalar(v.shade);vertices.push(p.x,v.height,p.z);uvs.push(p.x/4,p.z/4);colors.push(color.r,color.g,color.b);}
  }
  for(let i=0;i<attr.count;i+=3)triangle(new T.Vector3().fromBufferAttribute(attr,i),new T.Vector3().fromBufferAttribute(attr,i+1),new T.Vector3().fromBufferAttribute(attr,i+2),0);
  source.dispose();
  const raw=new T.BufferGeometry();raw.setAttribute("position",new T.Float32BufferAttribute(vertices,3));raw.setAttribute("uv",new T.Float32BufferAttribute(uvs,2));raw.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  const geometry=mergeVertices(raw,1e-5);raw.dispose();geometry.computeVertexNormals();
  const canvas=document.createElement("canvas");canvas.width=canvas.height=256;const ctx=canvas.getContext("2d")!,r=seeded(211);
  ctx.fillStyle="#ddd8c8";ctx.fillRect(0,0,256,256);
  for(let i=0;i<22000;i++){ctx.fillStyle=i%3?"#fffdf348":"#6a624d24";ctx.fillRect(r()*256,r()*256,.5+r(),.5+r());}
  for(let y=0;y<256;y+=5){ctx.strokeStyle="#70675010";ctx.beginPath();for(let x=0;x<=256;x+=8){const py=y+Math.sin(x*.035)*1.1;if(x===0)ctx.moveTo(x,py);else ctx.lineTo(x,py);}ctx.stroke();}
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=8;
  const material=new T.MeshStandardMaterial({map:texture,bumpMap:texture,bumpScale:.025,vertexColors:true,roughness:1});
  const mesh=new T.Mesh(geometry,material);mesh.receiveShadow=true;mesh.castShadow=true;group.add(mesh);
  return {group,textures:[texture],materials:[material,maskMaterial]};
}
