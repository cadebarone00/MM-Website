import * as T from "three";
import {golfScore,structureDimensions,TOURNAMENT_THEMES,type Structure,type TournamentTheme} from "@/lib/courseKit/tournament";
import {spotPaint,type SponsorArt} from "@/lib/courseKit/sponsors";
import {paintSpot,withSponsorImage} from "./sponsorArt";

let fontPromise:Promise<void>|undefined;
/** Load the repository's licensed Spectral face only when tournament mode starts. */
export function loadTournamentFont(){
  return fontPromise??=new FontFace("CourseKitSpectral","url(/fonts/spectral/Spectral-Regular.ttf)").load().then(face=>{document.fonts.add(face);}).catch(error=>{fontPromise=undefined;throw error;});
}
/**
 * `look`: called before each drawn frame with the camera and the view's height in pixels, for a piece that changes with
 * how big it is on screen (an electronic leaderboard's big type). It returns true when it repainted itself.
 * `tick` may return false to say "nothing changed this time" (walking people move about 20 times a second, not every frame);
 * anything else, nothing included, means it moved.
 */
export type TournamentPart={group:T.Group;tick?:(seconds:number)=>void|boolean;look?:(camera:T.Camera,viewHeightPx:number)=>boolean;shows?:BoardShows;dispose:()=>void};
/** An electronic leaderboard can be handed the page to show (null = its made-up leaders). */
export type BoardShows=(page:import("@/lib/courseKit/videoBoard").BoardPage|null)=>void;

/** How tall a sponsored leaderboard's header is, on its 1024-wide board picture. The rows of names start below it. */
const BOARD_HEADER=150;

/** Local +Z is the public/front side. All parts use meter-scale footprints shared
 * with the layout validator. External board textures stay caller-owned.
 * `sponsors` is the list a piece's sponsor id is looked up in (lib/courseKit/sponsors.ts). */
export function createTournamentPart(s:Structure,theme:TournamentTheme,textureSlot?:T.Texture,sponsors:readonly SponsorArt[]=[]):TournamentPart{
  const group=new T.Group();group.name=`tournament-${s.type}`;
  let alive=true;
  // What the sponsor spot shows. A suggested piece (no sponsor) shows the theme's name, as it always has; a built-in
  // brand paints its own name the same way; "none" is a clean panel; a sponsor on the list paints its artwork.
  const picked=s.sponsor===undefined?null:spotPaint(s.sponsor==="both"?"none":s.sponsor,sponsors);
  const signTheme=picked?.kind==="brand"&&picked.brand!=="both"&&TOURNAMENT_THEMES[picked.brand].wordmark!==theme.wordmark?TOURNAMENT_THEMES[picked.brand]:theme;
  const mats={primary:new T.MeshStandardMaterial({color:theme.primary,roughness:.85}),trim:new T.MeshStandardMaterial({color:theme.trim,roughness:.7}),accent:new T.MeshStandardMaterial({color:theme.accent,roughness:.65}),canvas:new T.MeshStandardMaterial({color:"#f7f3e8",roughness:1,side:T.DoubleSide})};
  const materials:T.Material[]=Object.values(mats),textures:T.Texture[]=[],batches=new Map<string,{geometry:T.BufferGeometry;material:T.Material;matrices:T.Matrix4[]}>();
  const dim=structureDimensions(s),dummy=new T.Object3D();let tick:((seconds:number)=>void)|undefined;
  function box(x:number,y:number,z:number,w:number,h:number,d:number,mat:keyof typeof mats="primary"){
    const key=`box:${mat}`;if(!batches.has(key))batches.set(key,{geometry:new T.BoxGeometry(1,1,1),material:mats[mat],matrices:[]});
    dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(w,h,d);dummy.updateMatrix();batches.get(key)!.matrices.push(dummy.matrix.clone());
  }
  function bar(a:T.Vector3,b:T.Vector3,r=.035,mat:keyof typeof mats="trim"){
    const key=`bar:${mat}`;if(!batches.has(key))batches.set(key,{geometry:new T.CylinderGeometry(1,1,1,6),material:mats[mat],matrices:[]});
    dummy.position.copy(a).lerp(b,.5);dummy.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());dummy.scale.set(r,a.distanceTo(b),r);dummy.updateMatrix();batches.get(key)!.matrices.push(dummy.matrix.clone());
  }
  const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
  /** A leaderboard's rows of names and scores in a look's colors, the first one's baseline at `top`, on a 1024-wide board picture `h` tall. */
  function boardRows(c:CanvasRenderingContext2D,rows:NonNullable<Structure["rows"]>,top:number,h:number,look:TournamentTheme){
    const visible=rows.slice(0,12),step=Math.min(65,(h-top-5)/Math.max(1,visible.length));c.fillStyle=look.text;
    visible.forEach((row,i)=>{const yy=top+i*step;c.font=`${Math.min(42,step*.65)}px "CourseKitSpectral"`;c.textAlign="left";c.fillText(row.name,60,yy,740);c.textAlign="right";c.fillText(golfScore(row.score),960,yy,150);c.strokeStyle=look.trim+"35";c.lineWidth=1;c.beginPath();c.moveTo(55,yy+14);c.lineTo(970,yy+14);c.stroke();});
  }
  /**
   * A sign's picture: the piece's sponsor spot. `text` is the piece's own words (a tee sign's hole and yardage); left
   * out, a brand's sign shows the brand's name. A leaderboard's spot is its header; its rows of names are always drawn.
   */
  function signPicture(width:number,height:number,text:string|undefined,rows?:Structure["rows"],repeat=true):T.Texture{
    const canvas=document.createElement("canvas"),c=canvas.getContext("2d")!,map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;textures.push(map);
    if(picked?.kind==="art"){
      const sponsor=picked.sponsor;
      // Sized to the sign's own shape, so the artwork is never stretched. A board keeps its 1024-wide layout, drawn at twice the size.
      let w:number,h:number,scale:number;
      if(rows){w=1024;h=Math.round(1024*height/width);scale=2;}
      else{const aspect=width/height;h=Math.max(16,Math.round(Math.min(512,2048/aspect)));w=Math.round(h*aspect);scale=1;}
      canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);c.scale(scale,scale);
      withSponsorImage(sponsor,image=>{
        if(rows){c.fillStyle=theme.primary;c.fillRect(0,0,w,h);paintSpot(c,{x:0,y:0,w,h:BOARD_HEADER},sponsor,image,theme.primary);boardRows(c,rows,BOARD_HEADER+70,h,theme);}
        else paintSpot(c,{x:0,y:0,w,h},sponsor,image,theme.primary,{repeat});
        map.needsUpdate=true;
      },()=>alive);
      return map;
    }
    canvas.width=1024;canvas.height=Math.max(128,Math.round(1024*height/width));
    if(picked?.kind==="none"){
      // A clean panel in the piece's own color. A leaderboard still lists its players.
      c.fillStyle=theme.primary;c.fillRect(0,0,canvas.width,canvas.height);
      if(rows)boardRows(c,rows,130,canvas.height,theme);
      return map;
    }
    const brand=signTheme,words=text??brand.wordmark;
    c.fillStyle=brand.primary;c.fillRect(0,0,canvas.width,canvas.height);c.strokeStyle=brand.accent;c.lineWidth=3;c.strokeRect(14,14,canvas.width-28,canvas.height-28);c.fillStyle=brand.text;c.textAlign="center";
    if(rows){
      c.font='52px "CourseKitSpectral"';c.fillText(words,512,78,940);
      boardRows(c,rows,130,canvas.height,brand);
    }else{
      const lines=words.split("\n"),size=Math.min(110,(canvas.height-50)/(lines.length*1.35));c.font=`${size}px "CourseKitSpectral"`;
      lines.forEach((line,i)=>c.fillText(line,512,canvas.height/2+(i-(lines.length-1)/2)*size*1.3+size*.3,930));
    }
    return map;
  }
  function sign(width:number,height:number,x:number,y:number,z:number,text:string|undefined,rows?:Structure["rows"],repeat=true){
    const map=textureSlot??signPicture(width,height,text,rows,repeat);
    const mat=new T.MeshStandardMaterial({map,roughness:.85});materials.push(mat);
    box(x,y,z-.08,width+.12,height+.12,.16,"trim");
    const face=new T.Mesh(new T.PlaneGeometry(width,height),mat);face.position.set(x,y,z+.015);group.add(face);
  }
  if(s.type==="grandstand"){
    const width=dim.width-1,rows=dim.rows,depth=dim.depth,aisle=1.1;
    for(let row=0;row<rows;row++){
      const y=.42+row*.42,z=depth/2-1-row*.85;
      box(0,y/2,z,width,y,.85);
      // Individually instanced empty seats with a center stair aisle.
      for(let x=-width/2+.45;x<width/2-.25;x+=.56){if(Math.abs(x)<aisle*.6)continue;box(x,y+.29,z,.44,.1,.4);box(x,y+.48,z-.18,.44,.38,.075);}
      box(0,y+.04,z,aisle,.08,.85,"trim");
      for(const x of [-width/2,width/2]){bar(v(x,y,z),v(x,y+1.05,z));if(row<rows-1)bar(v(x,y+1.05,z),v(x,y+1.47,z-.85));}
    }
    const backZ=depth/2-1-(rows-1)*.85,height=rows*.42;
    box(0,height/2,backZ-.48,width,height,.12);
    for(let x=-width/2;x<=width/2;x+=2){bar(v(x,height,backZ-.4),v(x,height+1.1,backZ-.4));}
    bar(v(-width/2,height+1.1,backZ-.4),v(width/2,height+1.1,backZ-.4));
    sign(Math.min(8,width*.65),.65,0,.6,depth/2-.48,undefined);
    if(s.roof){const roofY=height+2.6;for(const x of [-width/2+.2,width/2-.2])for(const z of [-depth/2+.2,depth/2-.3])bar(v(x,0,z),v(x,roofY,z),.08,"primary");box(0,roofY,0,width+.5,.16,depth-.1);box(0,roofY+.1,depth/2-.08,width+.5,.12,.12,"trim");}
  }else if(s.type==="tee_sign"){
    bar(v(0,0,0),v(0,2,0),.065,"primary");sign(1.15,1.35,0,1.55,.07,s.text);
  }else if(s.type==="tee_backdrop"){
    const w=dim.width;box(0,.65,0,w,1.3,.2);for(const x of [-w*.35,w*.35]){box(x,.1,-.4,.6,.2,.9);bar(v(x,0,-.65),v(x,1,0),.04,"primary");}sign(w-.1,1.2,0,.7,.13,s.text);
  }else if(s.type==="leaderboard"){
    for(const x of [-3.5,3.5]){bar(v(x,0,0),v(x,6.4,0),.13,"primary");bar(v(x,0,-1.3),v(x,4.8,0),.08,"primary");}
    sign(9.2,5.2,0,4,.16,s.text,s.rows??[{name:"Player A",score:-3},{name:"Player B",score:0},{name:"Player C",score:2}]);
  }else if(s.type==="hospitality_tent"){
    const w=dim.width,d=dim.depth,eave=2.7,peak=s.size==="small"?4.7:5.5;
    for(const x of [-w/2,w/2])for(const z of [-d/2,d/2])bar(v(x,0,z),v(x,eave,z),.065);
    const corners=[v(-w/2,eave,-d/2),v(w/2,eave,-d/2),v(w/2,eave,d/2),v(-w/2,eave,d/2)],positions:number[]=[];
    for(let i=0;i<4;i++)positions.push(...corners[i].toArray(),0,peak,0,...corners[(i+1)%4].toArray());
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(positions,3));g.computeVertexNormals();const roof=new T.Mesh(g,mats.canvas);roof.castShadow=true;roof.receiveShadow=true;group.add(roof);
    box(0,1.2,-d/2,w,2.4,.08,"canvas");box(-w/2,1.2,0,.08,2.4,d,"canvas");box(w/2,1.2,0,.08,2.4,d,"canvas");box(0,.08,0,w,.16,d);
    sign(Math.min(w-1,6),.55,0,2.7,d/2+.02,undefined);
  }else if(s.type==="tv_tower"){
    const h=6;for(const x of [-1.6,1.6])for(const z of [-1.6,1.6])bar(v(x,0,z),v(x,h+1.1,z),.055);
    for(let level=0;level<3;level++){const y=level*2;for(const z of [-1.6,1.6]){bar(v(-1.6,y,z),v(1.6,y+2,z),.025);bar(v(1.6,y,z),v(-1.6,y+2,z),.025);}for(const x of [-1.6,1.6]){bar(v(x,y,-1.6),v(x,y+2,1.6),.025);bar(v(x,y,1.6),v(x,y+2,-1.6),.025);}}
    box(0,h,0,3.6,.18,3.6);for(const z of [-1.6,1.6])bar(v(-1.6,h+1,z),v(1.6,h+1,z));for(const x of [-1.6,1.6])bar(v(x,h+1,-1.6),v(x,h+1,1.6));
    for(let i=0;i<18;i++)bar(v(-.4,i*.34,-1.7),v(.4,i*.34,-1.7),.025);bar(v(-.4,0,-1.7),v(-.4,h,-1.7));bar(v(.4,0,-1.7),v(.4,h,-1.7));
    // The sponsor sign hangs under the front of the platform. A tower with no sponsor has no sign, as before sponsor spots.
    if(picked&&picked.kind!=="none")sign(2.9,.9,0,h-.62,1.72,undefined,undefined,false);
  }else if(s.type==="flags"){
    const count=Math.max(2,Math.floor(dim.width/3)),flags:{mesh:T.Mesh<T.PlaneGeometry>;base:Float32Array}[]=[];
    for(let i=0;i<count;i++){const x=-dim.width/2+.8+i*(dim.width-1.6)/(count-1);bar(v(x,0,0),v(x,6,0),.035);const geometry=new T.PlaneGeometry(1.05,1.5,10,8);geometry.translate(.525,0,0);const mesh=new T.Mesh(geometry,mats.canvas);mesh.position.set(x,5.1,0);mesh.castShadow=true;group.add(mesh);flags.push({mesh,base:Float32Array.from(geometry.attributes.position.array)});}
    tick=(seconds)=>{flags.forEach(({mesh,base},index)=>{const p=mesh.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(base[i*3]*5-seconds*1.8+index)*.14*base[i*3]);p.needsUpdate=true;mesh.geometry.computeVertexNormals();});};
  }
  for(const batch of batches.values()){const mesh=new T.InstancedMesh(batch.geometry,batch.material,batch.matrices.length);batch.matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);}
  return {group,tick,dispose(){alive=false;const geos=new Set<T.BufferGeometry>();group.traverse(o=>{if(o instanceof T.Mesh){geos.add(o.geometry);if(o instanceof T.InstancedMesh)o.dispose();}});geos.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}};
}

/** World-meter rope path, with every stake and sag point sampled through terrain. */
export function createRopeLine(path:T.Vector3[],theme:TournamentTheme,heightAt:(x:number,z:number)=>number):TournamentPart{
  const group=new T.Group(),stakes:T.Vector3[]=[],ropePoints:T.Vector3[][]=[];
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],n=Math.max(1,Math.ceil(a.distanceTo(b)/3));
    for(let j=0;j<n;j++){
      const from=a.clone().lerp(b,j/n),to=a.clone().lerp(b,(j+1)/n);stakes.push(from);
      const points=Array.from({length:6},(_,k)=>{const p=from.clone().lerp(to,k/5);p.y=heightAt(p.x,p.z)+.95-Math.sin(k/5*Math.PI)*.12;return p;});ropePoints.push(points);
    }
  }
  if(path.length)stakes.push(path[path.length-1]);
  const stakeMat=new T.MeshStandardMaterial({color:theme.primary,roughness:.85}),ropeMat=new T.MeshStandardMaterial({color:theme.trim,roughness:1});
  const mesh=new T.InstancedMesh(new T.CylinderGeometry(.025,.025,1,6),stakeMat,stakes.length),dummy=new T.Object3D();
  stakes.forEach((p,i)=>{dummy.position.set(p.x,heightAt(p.x,p.z)+.5,p.z);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.castShadow=true;group.add(mesh);
  // One instanced cylinder per short sag segment, avoiding one draw per rope span.
  const count=ropePoints.reduce((n,p)=>n+p.length-1,0),rope=new T.InstancedMesh(new T.CylinderGeometry(.013,.013,1,5),ropeMat,count);let index=0;
  for(const points of ropePoints)for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];dummy.position.copy(a).lerp(b,.5);dummy.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());dummy.scale.set(1,a.distanceTo(b),1);dummy.updateMatrix();rope.setMatrixAt(index++,dummy.matrix);}rope.castShadow=true;group.add(rope);
  return {group,dispose(){mesh.dispose();rope.dispose();mesh.geometry.dispose();rope.geometry.dispose();stakeMat.dispose();ropeMat.dispose();}};
}
