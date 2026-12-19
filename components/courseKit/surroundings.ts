import * as T from "three";
import {seeded,type KitModel} from "@/lib/courseKit/model";

/** Original stylized Coachella backdrop, not surveyed mountain elevations. */
export function desertSurroundings(model:KitModel){
  const group=new T.Group(),b=model.bounds,cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2;
  const radius=Math.max(2500,Math.hypot(b.maxX-b.minX,b.maxZ-b.minZ)*.8+1800);
  const canvas=document.createElement("canvas");canvas.width=canvas.height=512;const c=canvas.getContext("2d")!,r=seeded(992);
  c.fillStyle="#baa483";c.fillRect(0,0,512,512);
  for(let i=0;i<48000;i++){c.fillStyle=i%2?"#806c4620":"#f1e0b825";c.fillRect(r()*512,r()*512,.5+r()*2,.5+r()*2);}
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(150,150);map.anisotropy=4;
  const floorMat=new T.MeshStandardMaterial({map,roughness:1,stencilWrite:true,stencilRef:1,stencilFunc:T.NotEqualStencilFunc,stencilWriteMask:0});
  const floor=new T.Mesh(new T.CircleGeometry(radius*2.5,128),floorMat);floor.rotation.x=-Math.PI/2;floor.position.set(cx,-.13,cz);floor.receiveShadow=true;group.add(floor);
  const mountainMaterials:T.Material[]=[];
  for(let layer=0;layer<2;layer++){
    const pos:number[]=[],colors:number[]=[],indices:number[]=[],segments=256;
    for(let j=0;j<3;j++)for(let i=0;i<=segments;i++){
      const a=i/segments*Math.PI*2,noise=.5+.21*Math.sin(a*7+layer)+.13*Math.sin(a*19+.8)+.08*Math.sin(a*43+1.4);
      const rad=radius*(1+layer*.35)+j*420,height=j===0?-5:j===1?160+noise*620:90+noise*300;
      pos.push(cx+Math.cos(a)*rad,height,cz+Math.sin(a)*rad);
      const col=new T.Color(layer?"#acb0ac":"#948d82").multiplyScalar(.84+noise*.24);colors.push(col.r,col.g,col.b);
    }
    for(let j=0;j<2;j++)for(let i=0;i<segments;i++){const a=j*(segments+1)+i,b=a+segments+1;indices.push(a,b,a+1,a+1,b,b+1);}
    const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});mountainMaterials.push(mat);group.add(new T.Mesh(geo,mat));
  }
  const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{top:{value:new T.Color("#7eafb9")},bottom:{value:new T.Color("#ead9b9")}},vertexShader:`varying vec3 direction; void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 direction; uniform vec3 top; uniform vec3 bottom;void main(){float t=pow(max(0.,normalize(direction).y),.55);gl_FragColor=vec4(mix(bottom,top,t),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});
  const sky=new T.Mesh(new T.SphereGeometry(radius*3,48,24),skyMat);sky.position.set(cx,0,cz);sky.renderOrder=-100;group.add(sky);
  return {group,textures:[map],materials:[floorMat,...mountainMaterials,skyMat],far:radius*4};
}
