// Where every face is at time u of a serialized motion. No drawing here, so it can be tested alone.
export const ease=t=>t*t*(3-2*t),lerp=(a,b,t)=>a+(b-a)*t;
const mix=(p,q,t)=>[lerp(p[0],q[0],t),lerp(p[1],q[1],t),lerp(p[2],q[2],t)];
/** Turn p about the horizontal line a→b by angle t, rising on the side `dir`. */
function hinge(p,a,b,dir,t){
  const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),u=[dx/l,dy/l],v=[p[0]-a[0],p[1]-a[1]],s=v[0]*u[0]+v[1]*u[1],h=u[0]*v[1]-u[1]*v[0];
  return [a[0]+s*u[0]-u[1]*h*Math.cos(t),a[1]+s*u[1]+u[0]*h*Math.cos(t),p[2]+Math.abs(h)*Math.sin(t)*dir];
}
/** Faces of one motion at time u∈[0,1]: [{at, up, z}] */
export function pose(m,u){
  const e=ease(u);
  if(m.kind==='hinge')return m.faces.map(f=>({up:f.up,z:lerp(f.z0,f.z1,e),at:f.turn?f.at.map(p=>hinge(p,m.a,m.b,m.up,Math.PI*e)):f.at}));
  if(m.kind==='over')return m.faces.map(f=>{const c=Math.cos(Math.PI*e),s=Math.sin(Math.PI*e),k=m.axis==='y'?0:1;
    return {up:f.up,z:lerp(f.z0,f.z1,e),at:f.at.map(p=>{const d=p[k]-m.c[k],q=[...p];q[k]=m.c[k]+d*c;q[2]=p[2]*c+d*s;return q;})};});
  if(m.kind==='spin'){const t=m.deg*Math.PI/180*e,c=Math.cos(t),s=Math.sin(t);
    return m.faces.map(f=>({up:f.up,z:f.z0,at:f.at.map(p=>{const x=p[0]-m.c[0],y=p[1]-m.c[1];return [m.c[0]+x*c-y*s,m.c[1]+x*s+y*c,p[2]];})}));}
  if(m.kind==='mesh'){const n=m.path.length-1,x=Math.min(n-1e-9,e*n),i=Math.floor(x),t=x-i,A=m.path[i],B=m.path[i+1];
    return m.faces.map((L,k)=>({up:m.up[k],z:lerp(m.z0[k],m.z[k],e),at:L.map(v=>mix([A[3*v],A[3*v+1],A[3*v+2]],[B[3*v],B[3*v+1],B[3*v+2]],t))}));}
  // bloom: a drawing opens out from the centre.
  return null;
}
