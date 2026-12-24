// Named checks on the folding workbook. Each states one claim, how it was
// decided, and whether it held. `exact` means exact arithmetic from crease to
// conclusion; `numerical` means floating point with the stated tolerance.
// None of them says anything about real paper.
import {models} from '../models.mjs';
import {collapse,sheet,outlineOf,audit,foldLines} from '../kernel.mjs';
import {twist,rect} from '../lib.mjs';
import {stem} from '../models-basics.mjs';
import {EXACT,FLOAT,floating,HALF_TURN,Q,r2,r3,r5,add,sub,mul,div,neg,sign,isZero,num,snap} from './exact.mjs';
import {geometry} from './geometry.mjs';

const X=geometry(EXACT),R=geometry(FLOAT),{PI}=Math,q=Q;
export const model=id=>models.find(m=>m.id===id);
export const after=(id,step)=>model(id).steps[step-1].after;
const need=(ok,what)=>{if(!ok)throw Error(what);};
const added=(id,step)=>after(id,step).marks.slice(after(id,step-1).marks.length);
const near=(p,e,tol=1e-6)=>Math.hypot(...p.map((v,i)=>v-num(e[i])))<tol;
const none=(bad,what)=>need(!bad.length,`${what}: ${bad.slice(0,3).join('; ')}`);
const snapper=(kx,ky=kx)=>p=>[snap(p[0],kx),snap(p[1],ky)];

/* ---------- exact copies of kernel states ---------- */
/**
 * Rebuild a flat state exactly: sheet corners are recognised as exact numbers,
 * then every face is placed by reflecting across the creases between it and
 * the root. Checks closure, agreement with the kernel, and its layer order.
 */
export function exactFlat(st,exactOf){
  const poly=st.faces.map(f=>f.poly.map(exactOf)),n=poly.length,at=Array(n).fill(null),up=st.faces.map(f=>f.up);
  const start=st.faces.findIndex(f=>f.up),flip=p=>p.slice(0,2);
  // The root's own placement: exact when it has not moved, else the whole state is compared up to that motion.
  const moved=!st.faces[start].poly.every((p,i)=>Math.hypot(p[0]-st.faces[start].at[i][0],p[1]-st.faces[start].at[i][1])<1e-6);
  const maps=Array(n).fill(null);maps[start]=p=>p;at[start]=poly[start];const queue=[start];
  while(queue.length){const f=queue.shift();poly[f].forEach((a,i)=>{const b=poly[f][(i+1)%poly[f].length];
    for(let h=0;h<n;h++){if(maps[h]||!poly[h].some(p=>X.same(p,a))||!poly[h].some(p=>X.same(p,b)))continue;const m=maps[f];
      maps[h]=up[h]===up[f]?m:p=>m(X.reflect(a,b,p));at[h]=poly[h].map(maps[h]);queue.push(h);}});}
  need(at.every(Boolean),'a face is not joined to the rest');
  const faces=poly.map((p,i)=>({poly:p,at:at[i],up:up[i]}));
  if(!moved)faces.forEach((f,i)=>f.at.forEach((p,j)=>need(near(flip(st.faces[i].at[j]),p),`kernel and exact position differ at face ${i}`)));
  return {faces,moved,over:st.over};
}
/** Isometry, continuity and stacking of an exact flat state. */
function certify(state,outline){
  none(X.isometry(state.faces,outline),'isometry');const r=X.stacking(state.faces,state.over);none(r.bad,'layers');
  return `${r.faces} faces, ${r.pairs} overlapping pairs, ${r.creases} folded creases`;
}
/** A folded solid, with sheet and space coordinates recognised or given. */
export function exactSolid(st,sheetOf,spaceOf){
  const faces=st.faces.map(f=>{const poly=f.poly.map(sheetOf);return {poly,at:f.at.map((p,i)=>spaceOf(p,poly[i],f.poly[i]))};});
  faces.forEach((f,i)=>f.at.forEach((p,j)=>need(near(st.faces[i].at[j],p),`kernel and exact position differ at face ${i}`)));
  none(X.isometry(faces,outlineOf(st).map(sheetOf)),'isometry');return faces;
}

/* ---------- twists ---------- */
const turn=(p,[c,s])=>[sub(mul(p[0],c),mul(p[1],s)),add(mul(p[0],s),mul(p[1],c))];
/** Corners of the twist pattern, exactly: outer polygon of radius 1, inner corners, and where each pleat meets the edge. */
function twistPoints(n,ratio,shift){
  const h=HALF_TURN[n],spin=k=>p=>{let v=p;for(let i=0;i<k;i++)v=turn(turn(v,h),h);return v;};
  const rho=shift?div(ratio,h[0]):ratio,B0=shift?turn([rho,q(0)],h):[rho,q(0)],u0=shift?h:[q(1),q(0)];
  const A=[...Array(n)].map((_,k)=>spin(k)([q(1),q(0)])),B=[...Array(n)].map((_,k)=>spin(k)(B0)),U=[...Array(n)].map((_,k)=>spin(k)(u0));
  const hit=(p,u)=>{for(let i=0;i<n;i++){const a=A[i],e=X.minus(A[(i+1)%n],a),d=X.cross(u,e);if(isZero(d))continue;const w=X.minus(a,p),t=div(X.cross(w,e),d),s=div(X.cross(w,u),d);
    if(sign(t)>0&&sign(s)>=0&&sign(sub(q(1),s))>0)return [X.plus(p,X.times(t,u))];}return [];}; // none when the corner itself lies on the edge
  return {A,all:[...A,...B,...B.flatMap((b,k)=>[...hit(b,U[k]),...hit(b,U[(k+n-1)%n])])]};
}
export const TWISTS=[[3,1,4,1],[4,1,4,1],[5,1,4,0],[5,1,4,1],[5,1,3,0],[5,1,2,0],[6,1,2,0],[6,1,2,1],[6,1,3,0],[6,1,3,1],[6,3,8,1],[6,1,4,0],[6,1,4,1],[6,1,6,0],[8,1,2,0]];
export const twistId=(n,a,b,shift)=>`twist-${n}-${a}-${b}${shift?'-shifted':''}`;
function checkTwist(n,a,b,shift){
  const t=twist(n,a/b,{shift:!!shift}),st=collapse(sheet(t.outer),t.lines,{root:[0,0],sym:n}),{A,all}=twistPoints(n,q(a,b),shift);
  const pick=p=>{const e=all.find(e=>near(p,e,2e-5));need(e,'corner '+p+' is not in the pattern');return e;};
  return certify(exactFlat(st,pick),A);
}

/* ---------- twisted tubes ---------- */
/** Stretch of the band's diagonal with the rims turned by θ, in units where a column is 1 wide. */
export const tubeStrain=(n,theta)=>{const R=.5/Math.sin(PI/n),f=2*PI/n,band2=2*R*R*(1+Math.cos(f));return Math.sqrt((band2+2*R*R*(Math.cos(theta)-Math.cos(theta+f)))/(1+band2))-1;};
function checkTube(n){
  // Diagonal² − (its length²) = 2R²(cos θ − cos(θ+φ) − 1 + cos φ), φ = 360°/n. At θ half-way, θ = 90° − φ/2, cos θ − cos(θ+φ) = 2 sin(φ/2).
  const [c,s]=HALF_TURN[n],cosf=sub(mul(q(2),mul(c,c)),q(1)),R2=div(q(1,4),mul(s,s));
  const gap=C=>mul(mul(q(2),R2),add(sub(C,q(1)),cosf));
  need(isZero(gap(sub(q(1),cosf))),'not closed at 0');                       // θ = 0
  need(isZero(gap(add(neg(cosf),q(1)))),'not closed at the end');             // θ = 180° − φ
  const mid=gap(mul(q(2),s));need(sign(mid)>0,'no obstruction');
  return `at half the turn the diagonal² is ${num(mid).toFixed(3)} too long: ${(100*tubeStrain(n,PI/2-PI/n)).toFixed(1)} % stretch`;
}

/* ---------- crease-derived versions of drawn states ---------- */
const RT3=Math.sqrt(3);
const hexCorner=(i,z)=>{const k=((i%6)+6)%6,x=[1,.5,-.5,-1,-.5,.5][k],y=[0,1,1,0,-1,-1][k]*RT3/2;return [x,y,z];};
/** Fang of shark, step 7 or 9: the doubled triangle round a six-sided ring, open or with the band twisted shut. */
export function fang(shut){
  const h=4,b=RT3,mixed=(P,w)=>P[0].map((_,k)=>P.reduce((s,p,i)=>s+w[i]*p[k],0)),low=j=>shut?hexCorner(j+2,0):hexCorner(j,-b);
  const to=([x,yy])=>{const y=Math.abs(yy),i=Math.min(3,Math.floor(x+1e-9)),u=x-i,v=y/b;
    if(y>=b-1e-9)return mixed([hexCorner(i,y-b),hexCorner(i+1,y-b)],[1-u,u]);
    return u+v<=1+1e-9?mixed([low(i),low(i+1),hexCorner(i,0)],[1-u-v,u,v]):mixed([low(i+1),hexCorner(i,0),hexCorner(i+1,0)],[1-v,1-u,u+v-1]);};
  const lines=[-1,1].flatMap(s=>[...[-3,-2,-1,0,1,2,3].map(x=>({a:[x,0],b:[x,s*h],k:'M'})),{a:[-h,s*b],b:[h,s*b],k:'V'},...[...Array(8)].map((_,i)=>({a:[i-4,s*b],b:[i-3,0],k:'V'}))]).concat({a:[-h,0],b:[h,0],k:'V'});
  return collapse(sheet([[-h,0],[0,-h],[h,0],[0,h]]),lines,{root:[.4,2.2],to,open:true});
}
const LONG=Math.SQRT1_2,EDGE=3*Math.SQRT2/16; // half the long side, and where the creases meet the middle line, for a short side of 1
/** Concave tetrahedron, step 14: the whole 1 : √2 sheet on the six edge-to-centre triangles, using only creases of steps 2–7. */
export function funnelTetrahedron(){
  const T=[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]].map(p=>p.map(v=>v*EDGE)),is=(p,a,b)=>Math.hypot(Math.abs(p[0])-a,Math.abs(p[1])-b)<1e-6,m=(a,b)=>a.map((v,i)=>(v+b[i])/2);
  // The middle of a narrow triangle, laid in the plane of a corner's spoke and the edge V W.
  const flap=(V,W)=>V.map((v,i)=>{const w=W[i]/EDGE+v/EDGE/3;return Math.SQRT2*(25*v/EDGE+7.5*w)/144;});
  const to=p=>{const [x,y]=p;
    if(is(p,EDGE,0)||is(p,LONG-EDGE,.5))return [0,0,0];if(is(p,0,.375))return T[y>0?0:1];if(is(p,LONG,.125))return T[x>0?2:3];
    if(is(p,0,0))return m(T[0],T[1]);if(is(p,LONG,.5))return m(T[2],T[3]);if(is(p,LONG,0))return flap(...x>0?[T[2],T[3]]:[T[3],T[2]]);if(is(p,0,.5))return flap(...y>0?[T[0],T[1]]:[T[1],T[0]]);
    throw Error('unexpected corner '+p);};
  const lines=[[1,1],[1,-1],[-1,1],[-1,-1]].flatMap(([sx,sy])=>{const G=[0,sy*.375],F=[sx*LONG,sy*.125],E=[sx*EDGE,0],H=[sx*(LONG-EDGE),sy*.5];return [[G,F],[G,E],[E,F],[G,H],[H,F]].map(([a,b])=>({a,b,k:'M'}));})
    .concat({a:[0,-.5],b:[0,.5],k:'M'},{a:[-LONG,0],b:[-EDGE,0],k:'V'},{a:[EDGE,0],b:[LONG,0],k:'V'});
  return collapse(sheet([[-LONG,-.5],[LONG,-.5],[LONG,.5],[-LONG,.5]]),lines,{root:[.05,.05],to,open:true});
}
/** One berry, step 19 of Grapes, on a net of 5 × 3 rows of triangles with side 1: which corner or edge middle each net point becomes. */
const berrySpot=(row,i2)=>{ // i2 = 2x
  const odd=i2%2!==0,ring=(name,k)=>[name,((k%5)+5)%5];
  if(row===0)return odd?[['S'],ring('B',(i2+1)/2)]:[['S']];
  if(row===1)return odd?[ring('B',(i2-1)/2)]:[ring('B',i2/2-1),ring('B',i2/2)];
  if(row===2)return odd?[ring('A',(i2-1)/2),ring('A',(i2+1)/2)]:[ring('A',i2/2)];
  return odd?[['N']]:[['N'],ring('A',i2/2+1)];};
export function berry(){
  const h=RT3/2,rad=Math.sqrt(10+2*Math.sqrt(5))/4,z=rad/Math.sqrt(5),r=2*z,P={N:()=>[0,0,rad],S:()=>[0,0,-rad],A:i=>[r*Math.cos(2*PI*i/5),r*Math.sin(2*PI*i/5),z],B:i=>[r*Math.cos(2*PI*(i+.5)/5),r*Math.sin(2*PI*(i+.5)/5),-z]};
  const to=([x,y])=>{const c=berrySpot(Math.round(y/h),Math.round(2*x)).map(([n,i])=>P[n](i));return c[0].map((_,j)=>c.reduce((t,p)=>t+p[j],0)/c.length);};
  const lines=[h,2*h].map(y=>({a:[0,y],b:[5,y],k:'M'}));
  for(let row=0;row<3;row++)for(let i=-1;i<6;i++){const o=row%2/2;lines.push({a:[i+o,row*h],b:[i+o+.5,(row+1)*h],k:'M'},{a:[i+o+1,row*h],b:[i+o+.5,(row+1)*h],k:'M'});}
  for(let i=0;i<=5;i++)lines.push({a:[i,2*h],b:[i,3*h],k:'V'},{a:[i+.5,0],b:[i+.5,h],k:'V'});
  return collapse(sheet(rect(5,3*h)),lines,{root:[1.55,1.5*h],to,open:true});
}
const [C36,S36]=HALF_TURN[5],[C72,S72]=turn([C36,S36],[C36,S36]);
function berryExact(row,i2){
  const ring=div(q(1),mul(q(2),S36)),R=mul(ring,div(r5,q(2))),z=div(R,r5),P={N:()=>[q(0),q(0),R],S:()=>[q(0),q(0),neg(R)],A:i=>at(i,0,z),B:i=>at(i,1,neg(z))};
  const at=(i,half,h)=>{let v=[ring,q(0)];for(let k=0;k<i;k++)v=turn(v,[C72,S72]);if(half)v=turn(v,[C36,S36]);return [...v,h];};
  const c=berrySpot(row,i2).map(([n,i])=>P[n](i));return X.times(q(1,c.length),c.reduce(X.plus));
}

/* ---------- patterns as printed ---------- */
/** All stackings of four equal quarters about a 90° cross that respect the printed hands; the paper is face up in quarter 0. */
function crossOrders(hands){ // hands[i] is the crease between quarter i and i+1
  const out=[],perm=(a,b=[])=>a.length?a.forEach((x,i)=>perm([...a.slice(0,i),...a.slice(i+1)],[...b,x])):out.push(b);perm([0,1,2,3]);
  const inside=(h,x,a,b)=>(h[x]>h[a])!==(h[x]>h[b]);
  return out.map(o=>o.map((_,i)=>o.indexOf(i))).filter(h=>[0,1].every(i=>inside(h,i+2,i,i+1)===inside(h,(i+3)%4,i,i+1))
    &&hands.every((k,i)=>{const j=(i+1)%4,upper=i%2?h[i]>h[j]:h[j]>h[i];return upper===(k==='V');}));
}
const SQ2=r2,T6=div(mul(r2,r3),q(3)); // the star's rhombus: acute corners (±√2, 0), obtuse corners (0, ±√6/3)
export const starMarks=axis=>{const x=Math.SQRT2,t=Math.sqrt(6)/3,U=[0,t],V=[0,-t];
  return {outline:[[-x,0],V,[x,0],U],lines:[1,-1].flatMap(k=>[{a:[k*x/3,0],b:U,k:'M'},{a:[k*x/3,0],b:V,k:'M'},{a:[0,0],b:[k*x/2,t/2],k:'V'},{a:[0,0],b:[k*x/2,-t/2],k:'V'}]).concat({a:U,b:V,k:'M'},axis?[{a:[-x,0],b:[x,0],k:'U'}]:[])};};
/** Square twist whose pleats leave square to its sides (as printed for Gepetto) or along its diagonals (control). */
export function gepettoMarks(control=false){
  const k=control?.3:.42,rot=i=>([x,y])=>{const c=[1,0,-1,0][i],d=[0,1,0,-1][i];return [x*c-y*d,x*d+y*c];};
  return {outline:[[-2,-2],[2,-2],[2,2],[-2,2]],lines:[0,1,2,3].flatMap(i=>{const r=rot(i);return control?[{a:r([k,-k]),b:r([k,k]),k:'M'},{a:r([k,k]),b:r([2,2]),k:'M'},{a:r([k,-k]),b:r([2,2-2*k]),k:'V'}]
    :[{a:r([k,0]),b:r([0,k]),k:'M'},{a:r([k,0]),b:r([2,2-k]),k:'M'},{a:r([0,k]),b:r([2-k,2]),k:'V'}];})};
}
/** The two control states, folded: our own constructions, not the booklet's. */
export const controls={gepetto:()=>{const {outline,lines}=gepettoMarks(true);return collapse(sheet(outline),lines,{root:[.05,.02],open:true,sym:4});},
  star:()=>{const {outline,lines}=starMarks(true);return collapse(sheet(outline),lines.map(l=>({...l,k:'U'})),{root:[.85,.02],open:true});}};
/** A folded state's own creases with the hands the kernel gave them. */
export const handed=st=>foldLines(st).filter(l=>'MV'.includes(l.k)).map(({a,b,k})=>({a,b,k}));
// Only the kernel's two refusals count; any other error is a mistake in the check and must surface.
const refuses=f=>{try{f();return false;}catch(e){if(/cannot fold flat|does not close/.test(e.message))return true;throw e;}};

/* ---------- wraps ---------- */
const M=[q(1,2),q(3,2)],fromM=(x,y)=>[add(M[0],x),add(M[1],y)];
export const WRAP={
  4:[[1,9],[7,3],[13,9],[7,15]].map(p=>p.map(v=>q(v,8))),
  6:[[1,0],[1/2,1],[-1/2,1],[-1,0],[-1/2,-1],[1/2,-1]].map(([c,s])=>{const C=q(c*2,2),S=mul(q(s,2),r3),u=sub(q(1),C);return fromM(mul(q(3,8),add(u,S)),mul(q(3,8),sub(S,u)));}),
  8:(()=>{const a=mul(q(3,8),r2),b=mul(a,sub(r2,q(1))),c=[q(7,8),q(9,8)];return [[a,b],[b,a],[neg(b),a],[neg(a),b],[neg(a),neg(b)],[neg(b),neg(a)],[b,neg(a)],[a,neg(b)]].map(p=>X.plus(c,p));})(),
};
function checkWrap(n,k){
  const st=model('wrap-'+n).steps.at(-1).after,P=WRAP[n],exactOf=snapper(k),faces=st.faces.map(f=>({poly:f.poly.map(exactOf),at:f.at.map(p=>exactOf(p)),up:f.up}));
  const side=X.d2(P[0],P[1]),corner=X.dot(X.minus(P[n-1],P[0]),X.minus(P[1],P[0]));
  P.forEach((p,i)=>{need(isZero(sub(X.d2(p,P[(i+1)%n]),side)),'sides differ');need(isZero(sub(X.dot(X.minus(P[(i+n-1)%n],p),X.minus(P[(i+1)%n],p)),corner)),'angles differ');});
  // Straight folds cut faces at T-shaped corners, so continuity is read off the reflections instead.
  faces.forEach((f,i)=>f.poly.forEach((p,a)=>f.poly.forEach((r,b)=>{if(b>a)need(isZero(sub(X.d2(p,r),X.d2(f.at[a],f.at[b]))),'face '+i+' changes a length');})));
  for(const f of faces)for(const p of f.at)need(X.inside(P,p),'paper sticks out of the outline');
  let rest=[P];for(const f of faces)rest=rest.flatMap(p=>X.without(p,X.ccw(f.at)));need(!rest.length,'the outline has a hole');
  return `${faces.length} faces fill a regular ${n}-gon of side ${Math.sqrt(num(side)).toFixed(4)} (sheet side 2) with nothing outside`;
}

/* ---------- the list ---------- */
const list=[];
const check=(id,method,claim,run)=>list.push({id,method,claim,run});
for(const [n,k] of [[4,1],[6,3],[8,2]])check('wrap-'+n,'exact',`The finished ${n===4?'square':n===6?'hexagon':'octagon'} wrap of the workbook is an exactly regular ${n}-gon: no paper outside it, no hole in it.`,()=>checkWrap(n,k));
check('wrap-5','exact','The long creases of the pentagon wrap make arctan(1/3) with the diagonal, strictly more than the 18° of a regular pentagon.',()=>{
  const t2=div(sub(q(1),C36),add(q(1),C36));need(sign(sub(q(1,9),t2))>0,'not larger');return `tan² 18° = ${num(t2).toFixed(5)} < 1/9; the angle is ${(Math.atan(1/3)*180/PI-18).toFixed(2)}° too large`;});
check('wrap-7','exact','The creases from M to the sheet’s corners meet at arccos(−3/5) = 126.87°, not at the 128.57° of a regular heptagon.',()=>{
  const a=X.minus([q(0),q(0)],M),b=X.minus([q(2),q(2)],M),d=X.dot(a,b),l=X.d2(a,[q(0),q(0)]);need(isZero(add(d,mul(q(3,5),l))),'cosine');
  // 2cos(2π/7) is a root of y³ + y² − 2y − 1; the cosine asked for is −cos(2π/7).
  const y=q(6,5);need(!isZero(sub(add(mul(mul(y,y),y),mul(y,y)),add(mul(q(2),y),q(1)))),'would be regular');return 'cos = −3/5 is not −cos(360°/7)';});
for(const [n,a,b,s] of TWISTS)check(twistId(n,a,b,s),'exact',`The ${n}-sided twist at ${a}/${b}${s?', shifted,':''} folds flat: lengths kept, no tear, and a stacking in which no layer passes through another.`,()=>checkTwist(n,a,b,s));
for(const n of [4,6])check('tube-'+n,'exact',`Between the open ${n===4?'square':'hexagonal'} ring and the closed bottom there is no unstretched state: the twist in between bends or buckles the paper.`,()=>checkTube(n));
for(const [id,step,k,what] of [['box',13,2,'closed bottom'],['box',14,2,'finished box'],['hexagonal-box',14,3,'closed bottom'],['hexagonal-box',15,3,'finished box'],['coffee-cup',12,3,'closed cup'],['empty-can',10,3,'finished can']])
  check(`${id}-${step}`,'exact',`Step ${step} of “${model(id).title}” (${what}) comes from its creases without stretch or tear.`,()=>{const f=exactSolid(after(id,step),snapper(k),p=>p.map(v=>snap(v,k)));return f.length+' faces';});
check('fang-rolled','exact','Step 7 of the fang can be computed: the doubled triangle bends into a six-sided ring with the tall corner standing.',()=>exactSolid(fang(false),snapper(3),p=>p.map(v=>snap(v,3))).length+' faces');
check('fang-closed','exact','Step 9 of the fang can be computed: the band closes flat after 120° and the tooth stands on it.',()=>exactSolid(fang(true),snapper(3),p=>p.map(v=>snap(v,3))).length+' faces');
check('tetrahedron-closed','exact','The creases of steps 2–7 put the whole 1 : √2 sheet on the six edge-to-centre triangles of a regular tetrahedron.',()=>exactSolid(funnelTetrahedron(),snapper(2),p=>p.map(v=>snap(v,2))).length+' faces, every edge covered');
check('tetrahedron-flaps','exact','The four narrow triangles at the middles of the sheet’s sides cannot stay inside that tetrahedron unless they are folded once more.',()=>{
  // The flap's tip lies y from the spoke and d below the corner; the solid's cross-section there has circumradius d/√2 < y.
  const y2=q(25,1728),R=mul(q(3,16),mul(r2,r3)),x=mul(q(25,144),mul(r2,r3)),d=sub(R,x);need(isZero(sub(add(mul(x,x),y2),q(25,128))),'length to the centre');need(isZero(sub(add(mul(d,d),y2),q(1,64))),'length to the corner');
  need(sign(sub(y2,mul(q(1,2),mul(d,d))))>0,'fits');return `tip ${Math.sqrt(num(y2)).toFixed(3)} from the spoke where the solid reaches only ${(num(d)/Math.SQRT2).toFixed(3)} (short side 1)`;});
check('berry-closed','exact','A net of 5 × 3 rows of equal triangles closes into a regular icosahedron, with the ten edge triangles folded in half against the faces.',()=>{
  const h=mul(q(1,2),r3),st=berry(),of=p=>[snap(p[0],1),mul(q(Math.round(p[1]/(RT3/2))),h)];
  return exactSolid(st,of,(_,e,p)=>berryExact(Math.round(p[1]/(RT3/2)),Math.round(2*p[0]))).length+' faces';});
check('berry-net','exact','The triangle grid of Grapes has four rows with room for six triangles along the sheet, so the net of 5 × 3 rows fits. Every slanting crease of step 8 lies on that grid.',()=>{
  // Sheet 1 × 1/√3 in quarters: a row is 1/(4√3) high, so a triangle's side is 1/6.
  const w=div(q(1),r3),row=mul(q(1,4),w),side=div(mul(q(2),row),r3);need(isZero(sub(side,q(1,6))),'side');need(sign(sub(q(1),mul(q(5),side)))>0,'five do not fit');
  const grid=after('grapes',11).marks,rows=new Set(grid.filter(l=>Math.abs(l.a[1]-l.b[1])<1e-9).map(l=>Math.round(l.a[1]/num(row)))),on=(l,g)=>[l.a,l.b].every(([x,y])=>Math.abs(R.left(g.a,g.b,[y,x]))<1e-6);
  need([1,2,3].every(k=>rows.has(k)),'rows');const fan=added('grapes',8).filter(l=>Math.abs(l.a[0]-l.b[0])>1e-6);need(fan.length>0&&fan.every(l=>grid.some(g=>on(l,g))),'a crease of step 8 is off the grid');return 'side 1/6 of the sheet length; five need 5/6';});
check('gepetto-printed','exact','With the pleats square to the small square E and handed as printed, E cannot stay flat and twist flat: each pleat would have to lie over the next, all the way round. The other creases of step 8 cannot help.',()=>{
  const {outline,lines}=gepettoMarks();
  // At a corner of E: quarter 0 is E, then a strip, the wedge, the next strip.
  const orders=crossOrders(['M','V','M','M']);need(orders.length>0,'no local order at all');const first=orders.map(h=>Math.sign(h[1]-h[3]));need(first.every(x=>x===first[0]),'strips are free at a corner');
  need(refuses(()=>collapse(sheet(outline),lines,{root:[.05,.02],open:true})),'the kernel found a stacking');
  // The diagonal and the slanting crease leave E from the middle of a side. While E is flat that corner has the side itself and one or both of them.
  // One gives three creases, an odd number. Both fold only if they mirror each other about the normal of the side, and the diagonal is that normal.
  const k=q(21,50),half=mul(k,q(1,2)),mid=[half,half],diagonal=X.minus([q(2),q(2)],mid),slant=X.minus([q(0),q(2)],mid),pleat=[q(1),q(1)];
  const drawn=model('gepetto').steps[7].todo.lines,has=(a,b)=>drawn.some(l=>near(l.a.slice(0,2),a)&&near(l.b.slice(0,2),b));need(has([q(0),q(0)],[q(2),q(2)])&&has(mid,[q(0),q(2)]),'step 8 has changed');
  need(!isZero(X.cross(diagonal,slant)),'the extra creases can fold');need(!isZero(X.dot(slant,pleat))&&!isZero(X.cross(slant,pleat)),'the slanting crease can cross a pleat');return `at each corner of E one strip must lie over the next (${orders.length} local order${orders.length>1?'s':''}); all four cover E, so the order would be a cycle. The kernel refuses it too`;});
check('gepetto-control','exact','If E is turned 45°, so that its pleats run along its own diagonals, the same twist does fold flat.',()=>{const {outline}=gepettoMarks(true);return certify(exactFlat(controls.gepetto(),snapper(1)),outline.map(p=>p.map(v=>q(v))));});
check('pinocchio-fits','exact','The pentagon of step 5 of Pinocchio points at a corner of the square, as the text says, and lies inside it.',()=>{
  const st=after('pinocchio',5),r=q(43,50),corners=outlineOf(st).map(snapper(2)),tip=st.marks[0].a;need(corners.some(c=>X.same(c,[q(0),r2])),'no corner at the top');need(near(tip.slice(0,2),[q(0),r]),'tip');
  let p=[q(0),r];for(let i=0;i<5;i++){need(X.inside(corners,p,true),'sticks out');p=turn(p,[C72,S72]);}return 'radius 0.86 for a sheet of side 2';});
check('star-incomplete','exact','The creases named in step 7 of the six-pointed star cannot fold by themselves: at both triangle centres two creases meet at 120° and stop.',()=>{
  const c=[div(SQ2,q(3)),q(0)],U=[q(0),T6],V=[q(0),neg(T6)],a=X.minus(U,c),b=X.minus(V,c);need(!isZero(X.cross(a,b)),'straight');need(isZero(add(X.dot(a,b),mul(q(1,2),X.dot(a,a)))),'120°');
  const {outline,lines}=starMarks(false);need(refuses(()=>collapse(sheet(outline),lines.map(l=>({...l,k:'U'})),{root:[.85,.02],open:true})),'closes');return 'a corner where only two creases meet folds only if they form one straight line';});
check('star-hands','exact','With the long diagonal of step 5 added the pattern does fold flat, but not with the hands of step 7, which put two mountains and two valleys at four crossings. No older crease passes through those crossings, so none can help.',()=>{
  const {outline,lines}=starMarks(true),free=controls.star(),snapStar=snapper(2,6);
  need(refuses(()=>collapse(sheet(outline),lines,{root:[.85,.02],open:true})),'folds as printed');
  const c=[div(SQ2,q(3)),q(0)],mid=[div(SQ2,q(2)),div(T6,q(2))];need(isZero(X.dot(X.minus([q(0),T6],c),mid)),'crossing');need(crossOrders(['M','V','M','V']).length===0,'2 + 2 allowed');
  const at=div(SQ2,q(4));need(isZero(sub(X.left(c,[q(0),T6],[at,div(T6,q(4))]),q(0)))&&isZero(X.left([q(0),q(0)],mid,[at,div(T6,q(4))])),'crossing point');need(![q(0),div(SQ2,q(3)),mul(q(2,3),SQ2)].some(x=>isZero(sub(x,at))),'an upright of step 6 passes through');
  return 'flat with free hands: '+certify(exactFlat(free,snapStar),outline.map(snapStar));});
check('cube-edges','exact','The creases renewed in step 8 of the concave cube cannot carry all twelve edges once: they give three runs of four edges, and a cube needs at least four runs.',()=>{
  // One triangle of the pattern: apex at a rhombus centre, base W/4 on a level crease, height 1/4.
  const base=div(r2,q(4)),leg2=add(mul(q(1,4),mul(base,base)),q(1,16));need(isZero(sub(leg2,mul(q(3,4),mul(base,base)))),'not the edge-to-centre triangle');
  const deg=Array(8).fill(0);for(let i=0;i<8;i++)for(const b of [1,2,4])if(!(i&b)){deg[i]++;deg[i|b]++;}const odd=deg.filter(d=>d%2).length;need(odd===8&&odd/2>3,'parity');return 'every corner of a cube has three edges, so at least 8 ÷ 2 = 4 separate runs are needed to draw it';});
check('cube-creases','numerical','None of the 32 slanting crease pieces renewed in step 8 of the concave cube lies on a crease made before.',()=>{
  const old=after('concave-cube',7).marks,now=after('concave-cube',8).marks.slice(old.length).filter(l=>l.k==='M'),on=l=>old.some(m=>[l.a,l.b].every(p=>Math.abs(R.left(m.a,m.b,p))<1e-6));
  need(now.length===32&&!now.some(on),'some lie on old creases');return 'tolerance 1e-6';});
check('stem-golden','numerical','The five-sided flower on a stem (Cherry blossom, Shooting star) stacks cleanly when the stem crease uses the golden ratio itself. The program’s rounded 0.618 lets a layer overrun a crease by an amount that vanishes at a tolerance of 0.0001.',()=>{
  const shut=reach=>{const s=stem(5,{len:2,ratio:1/3,reach});return collapse(sheet(s.box),s.lines,{root:s.c,open:true});},rounded=shut(.618);
  none(recheck(shut((Math.sqrt(5)-1)/2)),'golden ratio');need(recheck(rounded).length>0,'rounding no longer matters: retire this check');none(recheck(rounded,1e-4),'rounded');return 'clean at 1e-7 with the golden ratio, at 1e-4 with 0.618; harmless in paper';});
check('leaves-alone','numerical','The creases strengthened in step 6 of “Stem and leaves” do not fold flat by themselves, whatever their hands.',()=>{
  const lines=added('stem-and-leaves',6);need(refuses(()=>collapse(sheet(outlineOf(after('stem-and-leaves',6))),lines.map(l=>({...l,k:'U'})),{root:[1.01,.3],open:true})),'they fold');return `${lines.length} creases; the kernel finds no flat state`;});
check('arrowhead-pleats','numerical','In the arrowhead pattern pleats of the three small twists stop in the middle of the paper.',()=>{
  const st=after('arrowhead',5),P=outlineOf(st),edge=p=>P.some((a,i)=>Math.abs(R.left(a,P[(i+1)%P.length],p))<1e-6),on=(p,l)=>Math.abs(R.left(l.a,l.b,p))<1e-6&&R.dot(R.minus(p,l.a),R.minus(p,l.b))<1e-9;
  const pleats=added('arrowhead',5).filter(l=>'MV'.includes(l.k)),loose=pleats.flatMap(l=>[l.a,l.b]).filter(p=>!edge(p)&&pleats.filter(l=>on(p,l)).length===1);
  need(loose.length>0,'every pleat ends on something');return `${loose.length} of the ${pleats.length} strengthened creases stop there`;});
for(const [id,step,root] of [['ribbon',6,[.05,.03]],['rotation',4,[2.05,2.1]]])
  check('free-'+id,'numerical',`The creases added in step ${step} of “${model(id).title}” do not fold flat with the hands shown, but they do when every hand is free.`,()=>{
    const st=after(id,step),outline=outlineOf(st),lines=added(id,step),fold=ls=>collapse(sheet(outline),ls,{root,open:true});
    need(refuses(()=>fold(lines)),'folds as shown');const free=fold(lines.map(l=>({...l,k:'U'})));none(recheck(free),'free');return `${lines.length} creases, ${free.faces.length} faces with free hands; that state is not the one drawn next`;});

let done=null;
/** Run every check once: [{id, method, claim, ok, detail}]. */
export const results=()=>done??=list.map(({run,...c})=>{try{return {...c,ok:true,detail:run()};}catch(e){return {...c,ok:false,detail:e.message};}});
/** The kernel's own answer for one state, checked numerically by the independent checker. */
export function recheck(st,tol=1e-7){
  const g=geometry(floating(tol)),outline=outlineOf(st),faces=st.faces.map(f=>({poly:f.poly,at:f.at,up:f.up})),a=audit(st),bad=[];
  if(a.stretch>1e-6)bad.push('stretch '+a.stretch);if(a.tear>1e-6)bad.push('tear '+a.tear);if(Math.abs(a.area-Math.abs(R.area2(outline)/2))>1e-5)bad.push('area');
  if(st.flat&&st.over)bad.push(...g.stacking(faces,st.over).bad);return bad;
}
