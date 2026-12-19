import { boundsOf, type Polygon, type XY } from "./model";

/** Meter-scale distance-field profile: supports concave rings and interior islands.
 * Positive heights are the grass lip; sand settles below the flat course surface.
 */
export function bunkerProfile(rings: Polygon) {
  const bounds = boundsOf(rings[0] ?? []);
  const span = Math.max(.05, Math.min(bounds.maxX-bounds.minX,bounds.maxZ-bounds.minZ));
  const shoulder = Math.min(1.25, span*.12);
  const depth = Math.min(1.55, Math.max(.12, span*.075));
  const smooth = (x:number) => { const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t); };
  return (point:XY) => {
    let distance=Infinity;
    for(const ring of rings)for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length],dx=b.x-a.x,dz=b.z-a.z;
      const t=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.z-a.z)*dz)/(dx*dx+dz*dz||1)));
      distance=Math.min(distance,Math.hypot(point.x-a.x-t*dx,point.z-a.z-t*dz));
    }
    if(!Number.isFinite(distance))distance=0;
    const lip=Math.min(.28,span*.035)*Math.sin(Math.PI*Math.min(1,distance/shoulder));
    const bowl=smooth((distance-shoulder*.40)/Math.max(.08,shoulder*1.8));
    const sand=smooth((distance-shoulder*.33)/Math.max(.02,shoulder*.20));
    // Dark face falls off gradually into a brighter floor, without a hard painted ring.
    const shade=1-.24*Math.exp(-Math.pow((distance-shoulder*.85)/Math.max(.04,shoulder*.65),2));
    return {height:.085+lip-depth*bowl,sand,shade,distance};
  };
}
