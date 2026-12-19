import * as T from "three";

export interface DesertHouseOptions {
  variant:0|1|2;
  /** Local meter-grid position; no houses are placed automatically. */
  position?:{x:number;z:number};
  rotationDeg?:number;
  groundHeightAt?:(x:number,z:number)=>number;
}
/** Original low-desert architecture: courtyard, ranch, and offset pavilion.
 * Caller adds group to its scene and calls dispose when removed. */
export function createDesertHouse({variant,position={x:0,z:0},rotationDeg=0,groundHeightAt=()=>0}:DesertHouseOptions){
  const group=new T.Group();group.name=`desert-house-${variant}`;
  const stucco=new T.MeshStandardMaterial({color:["#d9c9aa","#e6d8bd","#cab598"][variant],roughness:.95});
  const roof=new T.MeshStandardMaterial({color:variant===1?"#ad7758":"#bba583",roughness:.95});
  const trim=new T.MeshStandardMaterial({color:"#675c48",roughness:.8});
  const glass=new T.MeshStandardMaterial({color:"#324b49",roughness:.25,metalness:.15});
  const slab=new T.MeshStandardMaterial({color:"#c4b699",roughness:1});
  function box(x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;}
  function wing(x:number,z:number,w:number,d:number,h:number){
    box(x,h/2,z,w,h,d,stucco);box(x,h+.12,z,w+.45,.24,d+.45,roof);
    box(x,h+.33,z-d/2,w+.45,.24,.2,stucco);box(x,h+.33,z+d/2,w+.45,.24,.2,stucco);
    box(x-w/2,h+.33,z,.2,.24,d,stucco);box(x+w/2,h+.33,z,.2,.24,d,stucco);
    for(let i=0;i<3;i++){const wx=x+(i-1)*w*.26;box(wx,1.7,z+d/2+.025,w*.18,1.3,.06,trim);box(wx,1.7,z+d/2+.065,w*.18-.1,1.18,.025,glass);}
  }
  box(0,.08,0,19,.16,15,slab);
  if(variant===0){wing(-4,-2,8,9,3.2);wing(4,-4,8,5,3.2);}
  else if(variant===1){wing(0,-2,16,8,3);wing(5,3,5,5,2.7);}
  else{wing(-3,-2,10,8,3.6);wing(5,1,6,8,2.8);}
  box(-3,1.15,2.55,1.15,2.3,.13,trim);
  // Shaded open patio, kept within the 19 x 15 m footprint.
  for(const x of [-7,-2])box(x,1.4,5.5,.16,2.8,.16,trim);
  box(-4.5,2.85,4.1,5.6,.17,3.2,trim);
  for(let i=0;i<12;i++)box(-7+i*.47,2.98,4.1,.12,.15,3.4,roof);
  box(0,.1,7.8,4,.2,1.1,slab);
  group.position.set(position.x,groundHeightAt(position.x,position.z),position.z);group.rotation.y=rotationDeg*Math.PI/180;
  return {group,dispose(){group.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});[stucco,roof,trim,glass,slab].forEach(m=>m.dispose());}};
}
