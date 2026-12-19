import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { seeded, hash, type TreeType, type Plant } from "@/lib/courseKit/model";
import { flatGround, type HeightAt } from "@/lib/courseKit/terrain";

type Model = { wood: T.BufferGeometry; leaves: T.BufferGeometry; dry: T.BufferGeometry | null };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

/** All geometry and pixels below are original procedural work. Dimensions are meters. */
function leafSpray() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const ctx = c.getContext("2d")!, r = seeded(91);
  for (let twig = 0; twig < 5; twig++) {
    const a = twig * 2.399, ex = 64 + Math.cos(a) * 53, ey = 64 + Math.sin(a) * 53;
    ctx.lineWidth = 1.2; ctx.strokeStyle = "#a6ab8c"; ctx.beginPath(); ctx.moveTo(64,74); ctx.lineTo(ex,ey); ctx.stroke();
    for (let k = 0; k < 22; k++) {
      const t = r(), x = 64 + (ex-64)*t + (r()-.5)*20, y = 74 + (ey-74)*t + (r()-.5)*20;
      const s = 165 + Math.floor(r()*90); ctx.fillStyle = `rgb(${s},${s},${s})`;
      ctx.beginPath(); ctx.ellipse(x,y,3+r()*3,1.1+r()*1.7,a+(r()-.5)*1.5,0,Math.PI*2); ctx.fill();
    }
  }
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; return map;
}
function barkTexture() {
  const c = document.createElement("canvas"); c.width = 128; c.height = 256; const ctx = c.getContext("2d")!, r = seeded(122);
  ctx.fillStyle = "#b5a791"; ctx.fillRect(0,0,128,256);
  for(let i=0;i<500;i++){ctx.strokeStyle=i%2?"#504c3a55":"#e6d4ab55";ctx.lineWidth=.5+r()*1.5;const x=r()*128,y=r()*256;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+r()*4-2,y+6+r()*35);ctx.stroke();}
  const map = new T.CanvasTexture(c); map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(2,3);return map;
}
function combine(parts: T.BufferGeometry[]) {
  const flat = parts.map(p=>p.index?p.toNonIndexed():p);
  const geo = mergeGeometries(flat); new Set([...parts,...flat]).forEach(p=>p.dispose()); return geo;
}
function model(type: TreeType, variant: number): Model {
  const r = seeded(hash(`${type}:${variant}`)), woods: T.BufferGeometry[] = [], foliage: T.BufferGeometry[] = [], dry: T.BufferGeometry[] = [];
  function branch(points: T.Vector3[], radius: number) {
    const curve = new T.CatmullRomCurve3(points), g = new T.TubeGeometry(curve,6,radius,6,false), pos=g.attributes.position;
    for(let i=0;i<pos.count;i++){const t=Math.floor(i/7)/6, center=curve.getPointAt(t), p=V().fromBufferAttribute(pos,i).sub(center).multiplyScalar(1-t*.68).add(center);pos.setXYZ(i,p.x,p.y,p.z);}
    g.computeVertexNormals(); woods.push(g);
  }
  function colorGeometry(g:T.BufferGeometry,color:T.Color){const colors=new Float32Array(g.attributes.position.count*3);for(let i=0;i<colors.length;i+=3){colors[i]=color.r;colors[i+1]=color.g;colors[i+2]=color.b;}g.setAttribute("color",new T.BufferAttribute(colors,3));return g;}
  // A bent blade with a central ridge catches light differently on its two sides.
  function blade(start:T.Vector3,end:T.Vector3,width:number,color:T.Color,into=foliage){
    const direction=end.clone().sub(start),side=V(-direction.z,0,direction.x).normalize().multiplyScalar(width),mid=start.clone().lerp(end,.44),ridge=mid.clone().add(V(0,width*.25,0));
    const l=mid.clone().add(side),rr=mid.clone().sub(side),points=[start,l,ridge,start,ridge,rr,l,end,ridge,ridge,end,rr];
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(points.flatMap(p=>[p.x,p.y,p.z]),3));
    g.setAttribute("uv",new T.Float32BufferAttribute(new Float32Array(points.length*2),2));
    g.computeVertexNormals();into.push(colorGeometry(g,color));
  }
  const palm=type==="fan_palm"||type==="date_palm";
  if(palm){
    const fan=type==="fan_palm",h=(fan?14:8.7)+variant*1.5,lean=.35+variant*.28,radius=fan?.25:.48;
    const top=V(lean,h,.18);
    branch([V(),V(lean*.1,h*.35,-.12),V(lean*.45,h*.7,.05),top],radius);
    // Trunk collars: visible old leaf scars rather than a featureless pole.
    for(let i=0;i<h*2;i++){const y=i*.5,g=new T.CylinderGeometry(radius*(1-y/h*.65)*1.06,radius*(1-y/h*.65)*1.12,.08,7);g.translate(lean*Math.pow(y/h,2),y,.1*y/h);woods.push(g);}
    const count=fan?23:21;
    for(let j=0;j<count;j++){
      const a=j*2.399+variant*.6,level=j/count,reach=(fan?2.4:4.8)*( .7+.3*Math.sin(level*Math.PI)),rise=1.4-level*2.7;
      const direction=V(Math.cos(a),0,Math.sin(a)),end=top.clone().add(direction.clone().multiplyScalar(reach)).add(V(0,rise,0));
      const mid=top.clone().lerp(end,.5).add(V(0,1.1,0));
      const curve=new T.QuadraticBezierCurve3(top,mid,end);
      const spine=new T.TubeGeometry(curve,8,fan?.025:.035,3,false);foliage.push(colorGeometry(spine,new T.Color("#697843")));
      if(fan){
        const base=curve.getPoint(.72),spread=1.3+r()*.3;
        for(let k=0;k<19;k++){
          const theta=a+(k/18-.5)*2.35,len=(1.25+Math.sin(k/18*Math.PI)*.45)*( .85+r()*.2);
          const tip=base.clone().add(V(Math.cos(theta)*len,(rise*.15)-.20-Math.abs(k-9)*.035,Math.sin(theta)*len));
          blade(base,tip,.11*spread,new T.Color().setHSL(.22+r()*.04,.32+r()*.15,.10+r()*.055));
        }
      }else{
        for(let k=2;k<23;k++){
          const t=k/24,at=curve.getPoint(t),tangent=curve.getTangent(t),length=Math.sin(t*Math.PI)*1.3+.15;
          for(const side of [-1,1]){
            const tip=at.clone().add(V(-direction.z*side*length,-.25-t*.5,direction.x*side*length)).add(tangent.multiplyScalar(.25));
            blade(at,tip,.075,new T.Color().setHSL(.23+r()*.035,.32+r()*.13,.085+r()*.055));
          }
        }
      }
    }
    // Fan palms retain a shaggy hanging skirt. Date palms have only a short dry crown collar.
    for(let j=0;j<(fan?48:24);j++){
      const a=j*2.399,base=top.clone().add(V(Math.cos(a)*.48,-.25,Math.sin(a)*.48)),tip=base.clone().add(V(Math.cos(a)*(.35+r()*.35),-(fan?1.1+r()*1.6:.5+r()*.5),Math.sin(a)*(.35+r()*.35)));
      blade(base,tip,.12+r()*.12,new T.Color().setHSL(.095,.22,.18+r()*.12),dry);
    }
  }else{
    const config={pine:{h:9,spread:4.5,clusters:25,leaves:13},olive:{h:5.4,spread:3.6,clusters:20,leaves:12},mesquite:{h:5.8,spread:4.5,clusters:20,leaves:8},eucalyptus:{h:13.5,spread:3.4,clusters:16,leaves:9},shrub:{h:variant===0?2.1:variant===1?1.1:.65,spread:variant===0?1.2:1.0,clusters:12,leaves:10}}[type];
    const h=config.h*(.9+variant*.09),spread=config.spread,shrub=type==="shrub",euc=type==="eucalyptus";
    branch([V(),V(-.25,h*.23,.1),V(.45,h*.51,-.1),V(.2,h*.72,.2)],shrub?.07:euc?.26:.36);
    for(let j=0;j<config.clusters;j++){
      const a=j*2.399,rad=Math.sqrt(r())*spread, y=euc?h*(.45+r()*.5):h*(.65+r()*.3)-rad*.09;
      const end=V(Math.cos(a)*rad+.3,y,Math.sin(a)*rad*.85);
      branch([V(.1,h*(.25+r()*.28),0),end.clone().multiplyScalar(.65).add(V(0,h*.15,0)),end],shrub?.025:.055+r()*.07);
      for(let k=0;k<config.leaves;k++){
        const angle=r()*6.28,rr=Math.sqrt(r())*(shrub?.48:1.35),size=(shrub?.5:.8)+r()*(shrub?.3:.65);
        const g=new T.PlaneGeometry(size*2,size*1.5),mat=new T.Matrix4().compose(end.clone().add(V(Math.cos(angle)*rr,(r()-.4)*.8,Math.sin(angle)*rr)),new T.Quaternion().setFromEuler(new T.Euler(r()*Math.PI,r()*6.28,r()*Math.PI)),V(1,1,1));
        g.applyMatrix4(mat);
        const light=type==="olive"?.14:type==="mesquite"?.11:type==="pine"?.075:.10;
        foliage.push(colorGeometry(g,new T.Color().setHSL(type==="olive"?.23:.26,.25+r()*.2,light+r()*.06)));
      }
    }
  }
  return {wood:combine(woods),leaves:combine(foliage),dry:dry.length?combine(dry):null};
}

/** One instanced draw per species/variation/material, not one draw call per plant. */
export function vegetation(plants: Plant[], heightAt: HeightAt = flatGround) {
  const group=new T.Group(),spray=leafSpray(),bark=barkTexture();
  const woodMaterial=new T.MeshStandardMaterial({map:bark,color:"#b4a08a",roughness:1});
  const leafMaterial=new T.MeshStandardMaterial({map:spray,alphaTest:.42,side:T.DoubleSide,roughness:.96,vertexColors:true});
  const palmMaterial=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.88,vertexColors:true});
  const dryMaterial=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:1,vertexColors:true});
  const batches=new Map<string,Plant[]>();
  for(const p of plants){const key=`${p.type}:${p.variant}`,list=batches.get(key)??[];list.push(p);batches.set(key,list);}
  const dummy=new T.Object3D(),placed:{mesh:T.InstancedMesh;batch:Plant[]}[]=[];
  const stand=(mesh:T.InstancedMesh,batch:Plant[],ground:HeightAt)=>{batch.forEach((p,i)=>{dummy.position.set(p.x,ground(p.x,p.z)+.04,p.z);dummy.rotation.set(0,p.rotation,0);dummy.scale.setScalar(p.scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();};
  for(const batch of batches.values()){
    const first=batch[0],m=model(first.type,first.variant),palm=first.type.endsWith("palm");
    for(const [geometry,material] of [[m.wood,woodMaterial],[m.leaves,palm?palmMaterial:leafMaterial],[m.dry,dryMaterial]] as const){
      if(!geometry)continue;
      const mesh=new T.InstancedMesh(geometry,material,batch.length);
      stand(mesh,batch,heightAt);placed.push({mesh,batch});
      mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
    }
  }
  return {group,textures:[spray,bark],materials:[woodMaterial,leafMaterial,palmMaterial,dryMaterial],setGround(ground:HeightAt){placed.forEach(({mesh,batch})=>stand(mesh,batch,ground));}};
}
