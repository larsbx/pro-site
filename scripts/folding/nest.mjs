// Which of two layers in one plane of a solid lies inside. Shared by the diagrams and the paper view.
import {area,dot,add,sub,scale,intersect} from './kernel.mjs';
const {abs,sign,hypot}=Math,HAIR=.006;
const centre=P=>scale(1/P.length,P.reduce(add));
const normal=P=>{const n=P.reduce((s,p,i)=>{const a=sub(p,P[0]),b=sub(P[(i+1)%P.length],P[0]);return add(s,[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]);},[0,0,0]);return scale(1/(Math.hypot(...n)||1),n);};
/**
 * Doubled walls of a solid lie in one plane and would flicker. Move the inner
 * one by a hair: paper from lower down the sheet, or further along it, goes inside.
 * `st.nest` may map sheet points to another place to compare, as for a sheet folded
 * double; two layers that then coincide lie back to back, fronts outward.
 */
export function part(st){
  const F=st.faces.map(f=>{const n=normal(f.at),j=[0,1,2].reduce((b,i)=>abs(n[i])>abs(n[b])?i:b,0);return {n,j,d:dot(n,f.at[0]),c:centre(f.at),s:(st.nest||(p=>p))(centre(f.poly))};}),mid=centre(st.faces.flatMap(f=>f.at));
  const drop=(p,j)=>p.filter((_,i)=>i!==j),ccw=P=>area(P)<0?[...P].reverse():P;
  const inside=(a,b)=>abs(a.s[1]-b.s[1])>1e-3?a.s[1]<b.s[1]:a.s[0]>b.s[0];
  return st.faces.map((f,i)=>{const a=F[i];
    const over=F.filter((b,j)=>{if(i===j)return false;const q=dot(a.n,b.n);if(abs(q)<1-1e-6||abs(a.d-sign(q)*b.d)>1e-4||!inside(a,b))return false;
      const X=intersect(ccw(f.at.map(p=>drop(p,a.j))),ccw(st.faces[j].at.map(p=>drop(p,a.j))));return X.length>2&&abs(area(X))>1e-5;}).length;
    const back=st.nest&&F.some((b,j)=>i!==j&&dot(a.n,b.n)<-1+1e-6&&abs(a.d+b.d)<1e-4&&hypot(a.s[0]-b.s[0],a.s[1]-b.s[1])<1e-6)?HAIR/2:0;
    const to=back+(dot(a.n,sub(mid,a.c))<0?-1:1)*over*HAIR;return to?{...f,at:f.at.map(p=>add(p,scale(to,a.n)))}:f;});
}
