// From a folding program to what the paper view plays: every state and motion
// as plain rounded numbers, in one scale for as long as the paper stays the same.
import {area,minus,segMinus,marksOn,pose,boxOf,sideOf,lerp,dist,dot,add,sub,scale,intersect} from './kernel.mjs';
const {abs,max,sign}=Math,SIZE=2,HAIR=.006;
const centre=P=>scale(1/P.length,P.reduce(add));
const normal=P=>{const n=P.reduce((s,p,i)=>{const a=sub(p,P[0]),b=sub(P[(i+1)%P.length],P[0]);return add(s,[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]);},[0,0,0]);return scale(1/(Math.hypot(...n)||1),n);};
const r4=v=>Math.round(v*1e4)/1e4+0;
const span=st=>{const {lo,hi}=boxOf(st);return max(...hi.map((h,i)=>h-lo[i]));};
const pts=(P,k)=>P.map(p=>[0,1,2].map(i=>r4((p[i]||0)*k)));
const xy=f=>f.at.map(p=>[p[0],p[1]]);
const isFlat=st=>st.flat&&!st.solid;
/** The stage colours a face by its winding: counterclockwise from above is the front. */
const wound=(f,flat)=>flat&&(area(xy(f))>0)!==f.up?[...f.at].reverse():f.at;

/** Parts of the faces and marks that nothing covers, for stacks without a first layer. */
function visible(st){
  const P=st.faces.map(xy);
  return st.faces.flatMap((f,i)=>{let ps=[P[i]];P.forEach((q,j)=>{if(j!==i&&st.over(j,i))ps=ps.flatMap(p=>minus(p,q));});
    const own=(a,b)=>P[i].some((p,k)=>{const q=P[i][(k+1)%P[i].length],n=dist(p,q)||1;return abs(sideOf(p,q,a))/n<1e-5&&abs(sideOf(p,q,b))/n<1e-5;});
    return ps.filter(p=>abs(area(p))>1e-6).map(p=>{const at=(area(p)>0)===f.up?p:[...p].reverse();
      return {at,up:f.up,z:0,soft:at.flatMap((a,k)=>own(a,at[(k+1)%at.length])?[]:[k])};});});
}
function marks(st,k){
  const P=st.faces.map(xy),flat=isFlat(st);
  return marksOn(st).flatMap(m=>{const f=st.faces[m.face],a=pose(f,m.a),b=pose(f,m.b);let ss=[[0,1]];
    if(flat)P.forEach((q,j)=>{if(j!==m.face&&st.over(j,m.face))ss=ss.flatMap(s=>segMinus(s,a,b,q));});
    return ss.map(([s,t])=>[lerp(a,b,s),lerp(a,b,t)]).filter(([u,v])=>dist(u,v)>1e-4).map(([u,v])=>[...pts([u,v],k).flat(),flat&&!st.cyclic?m.face:0]);});
}
/**
 * Doubled walls of a solid lie in one plane and would flicker. Move the inner
 * one by a hair: paper from lower down the sheet, or further along it, goes inside.
 */
function part(st){
  const F=st.faces.map(f=>{const n=normal(f.at),j=[0,1,2].reduce((b,i)=>abs(n[i])>abs(n[b])?i:b,0);return {n,j,d:dot(n,f.at[0]),c:centre(f.at),s:centre(f.poly)};}),mid=centre(st.faces.flatMap(f=>f.at));
  const drop=(p,j)=>p.filter((_,i)=>i!==j),ccw=P=>area(P)<0?[...P].reverse():P;
  const inside=(a,b)=>abs(a.s[1]-b.s[1])>1e-3?a.s[1]<b.s[1]:a.s[0]>b.s[0];
  return st.faces.map((f,i)=>{const a=F[i];
    const over=F.filter((b,j)=>{if(i===j)return false;const q=dot(a.n,b.n);if(abs(q)<1-1e-6||abs(a.d-sign(q)*b.d)>1e-4||!inside(a,b))return false;
      const X=intersect(ccw(f.at.map(p=>drop(p,a.j))),ccw(st.faces[j].at.map(p=>drop(p,a.j))));return X.length>2&&abs(area(X))>1e-5;}).length;
    const to=(dot(a.n,sub(mid,a.c))<0?-1:1)*over*HAIR;return over?{...f,at:f.at.map(p=>add(p,scale(to,a.n)))}:f;});
}
function state(st,k){
  const flat=isFlat(st),{lo,hi}=boxOf(st),faces=st.cyclic&&flat?visible(st):(flat?st.faces:part(st)).map((f,i)=>({at:wound(f,flat),up:f.up,z:flat?i:0,soft:f.soft}));
  return {faces:faces.map(f=>({at:pts(f.at,k),up:f.up,z:f.z,...(f.soft?.length?{soft:f.soft}:{})})),marks:marks(st,k),box:pts([lo,hi],k),
    eye:flat?[0,-.42,1]:st.eye||[-.45,-1,.75],solid:!flat,white:!!st.white,depth:st.cyclic?1:st.faces.length};
}
function motion(m,before,k){
  const face=f=>({at:pts(f.p0,k),up:f.up,z0:f.z0,z1:f.z1,...(f.turn?{turn:true}:{})}),two=p=>[r4(p[0]*k),r4(p[1]*k)],rev=m.reverse?{reverse:true}:{};
  if(m.kind==='hinge'){const f=m.faces.find(x=>x.turn),c=f.p0.reduce((s,p)=>s+sideOf(m.a,m.b,p),0);
    return {kind:'hinge',a:two(m.a),b:two(m.b),up:sign(c)*m.dir,faces:m.faces.map(face),...rev};}
  if(m.kind==='over')return {kind:'over',axis:m.axis,c:m.c.map(v=>r4(v*k)),faces:m.faces.map(face)};
  if(m.kind==='spin')return {kind:'spin',deg:m.deg,c:two(m.c),faces:before.faces.map((f,i)=>({at:pts(wound(f,isFlat(before)),k),up:f.up,z0:before.rank?.[i]??i}))};
  if(m.kind==='mesh')return {kind:'mesh',path:m.path.map(P=>pts(P,k).flat()),faces:m.faces,up:m.faces.map(()=>true),z0:m.z0,z:m.z};
  return {kind:m.kind};
}
export function scene(model){
  let k=1;
  const states=model.steps.map((s,i)=>{const w=span(s.after)*k,loose=(s.motions||[]).every(m=>m.kind==='bloom');
    if(i===0||s.single||(loose&&(s.motions||[]).length&&(w<SIZE*.5||w>SIZE*1.5)))k=SIZE/span(s.after);
    return {...state(s.after,k),motions:s.single?[]:(s.motions||[]).map(m=>motion(m,s.before,k))};});
  return {states};
}
