// Kernel for Fujimoto's concentric twists (Twist Origami I, pp. 6–14), the
// layer-order model of TwistFolding.lean and the gluing and edge-matching
// conditions of TwistGluing.lean and TwistTessellation.lean.
//
// Plane geometry is floating point; tests check the identities the theorems
// assert (pleat parallelograms, Kawasaki's reflection identity, pleat widths,
// closure of the folded maps) to 1e-9. Angles in the layer-order model are in
// degrees, so the boundary cases β = 2θ and β = 180° − 2θ compare exactly for
// the polygons used here. The layer-order classification and the gluing rule are
// re-enumerated combinatorially, independently of the Lean proofs.
import {clip,side} from './fold3d-geometry.mjs';

const {PI,cos,sin,hypot,atan2}=Math;
const rad=d=>d*PI/180;
export const cx={
  add:([a,b],[c,d])=>[a+c,b+d], sub:([a,b],[c,d])=>[a-c,b-d],
  mul:([a,b],[c,d])=>[a*c-b*d,a*d+b*c], conj:([a,b])=>[a,-b],
  scale:(k,[a,b])=>[k*a,k*b], exp:t=>[cos(t),sin(t)], abs:([a,b])=>hypot(a,b), arg:([a,b])=>atan2(b,a),
};
const {add,sub,mul,conj,scale,exp,abs,arg}=cx;
const unit=z=>scale(1/abs(z),z);

/* ---------- plane isometries z ↦ a·z + g or z ↦ a·z̄ + g ---------- */
export const ident={a:[1,0],g:[0,0],flip:false};
export const apply=(M,z)=>add(mul(M.a,M.flip?conj(z):z),M.g);
/** M ∘ N. */
export const compose=(M,N)=>{const s=z=>M.flip?conj(z):z;return {a:mul(M.a,s(N.a)),g:add(mul(M.a,s(N.g)),M.g),flip:M.flip!==N.flip};};
/** Reflection in the line through p with direction u: z ↦ (u/ū)·conj(z − p) + p (Twist.lean `refl`, moved to p). */
export const refl=(p,u)=>{const a=mul(unit(u),unit(u));return {a,g:sub(p,mul(a,conj(p))),flip:true};};

/**
 * The twist crease pattern. Outer polygon A_k = ωᵏ (ω = e^{2πi/n}); inner
 * polygon B_k = r·u·ωᵏ, turned by u = e^{iφ}; at B_k the pleat crease of pleat k
 * leaves in direction d_k, at sector angle β from the inner edge B_kB_{k+1}.
 * The basic pattern is φ = 0, β = 90° + 180°/n (d_k radial); pleats square to
 * the outer edges are β = 90° + φ (TwistFolding.lean `perpendicular_pleat`).
 */
export function pattern({n,r,phi=0,beta}){
  const theta=180/n,b=beta??90+theta,w=exp(rad(2*theta));
  const A=[...Array(n)].map((_,k)=>exp(rad(2*theta*k)));
  const B=A.map(a=>mul(scale(r,exp(rad(phi))),a));
  // arg(ω − 1) = 90° + θ, so d_k has angle φ + 2θk + 90° + θ − β.
  const d=A.map((_,k)=>exp(rad(phi+2*theta*k+90+theta-b)));
  return {n,r,phi,beta:b,theta,omega:w,A,B,d};
}
const ray=(p,u)=>[p,add(p,u)];

/** Faces of the sheet (the outer polygon): the centre, n pleats and n wedges, each convex. */
export function faces(P){
  const {n,A,B,d}=P,out=A,k1=k=>(k+1)%n,km=k=>(k+n-1)%n,list=[{id:'centre',kind:'centre',k:0,poly:B}];
  for(let k=0;k<n;k++){
    const [p,q]=[B[k],B[k1(k)]],[l1a,l1b]=ray(p,d[k]),[l2a,l2b]=ray(q,d[k]);
    let poly=clip(out,p,q,-1);
    poly=clip(poly,l1a,l1b,side(l1a,l1b,q));poly=clip(poly,l2a,l2b,side(l2a,l2b,p));
    list.push({id:'pleat'+k,kind:'pleat',k,poly});
  }
  for(let k=0;k<n;k++){
    const [pa,pb]=ray(B[k],d[km(k)]),[qa,qb]=ray(B[k],d[k]);
    let poly=clip(out,pa,pb,side(pa,pb,qb));poly=clip(poly,qa,qb,side(qa,qb,pb));
    list.push({id:'wedge'+k,kind:'wedge',k,poly});
  }
  return list;
}
export const area=poly=>poly.reduce((s,p,i)=>{const q=poly[(i+1)%poly.length];return s+p[0]*q[1]-p[1]*q[0];},0)/2;

/** Crease segments: inner edges, and the pleat creases from each B_k to the sheet's edge. */
export function creases(P){
  const {n,B,d,A}=P,hit=(p,u)=>{let best=Infinity;
    for(let i=0;i<n;i++){const a=A[i],b=A[(i+1)%n],e=sub(b,a),den=u[0]*e[1]-u[1]*e[0];if(Math.abs(den)<1e-12)continue;
      const w=sub(a,p),t=(w[0]*e[1]-w[1]*e[0])/den,s=(w[0]*u[1]-w[1]*u[0])/den;if(t>1e-9&&s>-1e-9&&s<1+1e-9)best=Math.min(best,t);}
    return add(p,scale(best,u));};
  const list=[];
  for(let k=0;k<n;k++){
    list.push({kind:'inner',k,a:B[k],b:B[(k+1)%n]});
    list.push({kind:'pleat',k,a:B[k],b:hit(B[k],d[k])});            // crease a at B_k
    list.push({kind:'pleat-back',k,a:B[k],b:hit(B[k],d[(k+n-1)%n])}); // crease d at B_k
  }
  return list;
}

/** Folded maps: the centre stays; pleat k turns over the inner edge; wedge k crosses crease a at B_k. */
export function maps(P){
  const {n,B,d}=P,m={centre:ident};
  for(let k=0;k<n;k++)m['pleat'+k]=refl(B[k],sub(B[(k+1)%n],B[k]));
  for(let k=0;k<n;k++)m['wedge'+k]=compose(m['pleat'+k],refl(B[k],d[k]));
  return m;
}
/** The other way round the vertex: through pleat k − 1 and crease d. Equal to maps(P).wedge_k by Kawasaki. */
export const wedgeVia=(P,k)=>{const {n,B,d}=P,km=(k+n-1)%n;return compose(refl(B[km],sub(B[k],B[km])),refl(B[k],d[km]));};

/**
 * Layer of a folded face at a point, for order A at every inner vertex
 * (TwistFolding.lean `flat_A_iff`, valid iff β ≥ 2θ), with the centre face up:
 * the order read from the centre's side is centre 4, pleat k − 1 3, wedge 2,
 * pleat k 1. A pleat touches B_k (as pleat k, layer 1) and B_{k+1} (as pleat
 * k − 1 there, layer 3); between them its layer is interpolated. Only the order
 * at each inner vertex is proved; the whole-sheet order is open upstream.
 */
export function layer(P,f,q){
  if(f.kind==='centre')return 4;
  if(f.kind==='wedge')return 2;
  const p=P.B[f.k],e=sub(P.B[(f.k+1)%P.n],p),t=((q[0]-p[0])*e[0]+(q[1]-p[1])*e[1])/(e[0]**2+e[1]**2);
  return Math.max(.4,1+2*t);
}

/* ---------- 3-D placement (illustrative motion between exact end states) ---------- */
const rot=(c,u,ang)=>p=>{ // Rodrigues: rotate p about the axis through c (z = 0) with unit in-plane direction u.
  const v=[p[0]-c[0],p[1]-c[1],p[2]],co=cos(ang),si=sin(ang),dot=u[0]*v[0]+u[1]*v[1];
  const cr=[u[1]*v[2],-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],k=[u[0],u[1],0];
  return [0,1,2].map(i=>(i<2?c[i]:0)+v[i]*co+cr[i]*si+k[i]*dot*(1-co));
};
/**
 * Every face in space at collapse parameter t ∈ [0, 1]. Pleats turn under
 * about their inner edge, wedges about crease a relative to their pleat (both
 * mountain folds), by 180°·t;
 * at t = 1 each face lies exactly on its folded map. Real paper bends between
 * these states, so intermediate positions are illustrative. The sheet rests on
 * its lowest point; `eps` separates layers at the end.
 */
export function place3d(P,t,{eps=.012}={}){
  const fs=faces(P),M=maps(P),ang=PI*t,out=[];
  const pleat=k=>{const c=[...P.B[k],0],u=unit(sub(P.B[(k+1)%P.n],P.B[k]));return rot(c,u,ang);};
  for(const f of fs){
    let g;
    if(f.kind==='centre')g=p=>[p[0],p[1],0];
    else if(f.kind==='pleat')g=pleat(f.k);
    else{const pr=pleat(f.k),w=rot([...P.B[f.k],0],unit(P.d[f.k]),ang);g=p=>pr(w(p));}
    const pts=f.poly.map(p=>g([p[0],p[1],0]));
    out.push({...f,pts,map:M[f.id]});
  }
  const low=Math.min(...out.flatMap(f=>f.pts.map(p=>p[2])));
  for(const f of out)f.pts=f.pts.map((p,i)=>[p[0],p[1],p[2]-Math.min(0,low)+eps*t**3*layer(P,f,[p[0],p[1]])]);
  return out;
}

/* ---------- the folded cross-section of one inner vertex (TwistFolding.lean) ---------- */
// Sectors T₁ pleat k (β), T₂ inner polygon (180 − 2θ), T₃ pleat k − 1 (180 − β), T₄ wedge (2θ),
// glued at creases b = T₁.hi, c = T₂.lo, d = T₃.hi, a = T₄.lo; degrees.
export const sectors=(theta,beta,[l1,l2,l3,l4])=>[
  {name:'pleat k',lo:0,hi:beta,up:true,layer:l1},
  {name:'polygon',lo:beta-180+2*theta,hi:beta,up:false,layer:l2},
  {name:'pleat k − 1',lo:beta-180+2*theta,hi:2*theta,up:true,layer:l3},
  {name:'wedge',lo:0,hi:2*theta,up:false,layer:l4}];
const between=(a,b,c)=>(a<b&&b<c)||(c<b&&b<a);
/** Crease names and the sheets they join, with folded positions. */
export const creaseList=([s1,s2,s3,s4])=>[['b',s1,s2,s1.hi],['c',s2,s3,s2.lo],['d',s3,s4,s3.hi],['a',s4,s1,s4.lo]];
/** Every violated condition of Lean `Flat` (empty when the order is valid). */
export function failures(theta,beta,order){
  const s=sectors(theta,beta,order),[s1,s2,s3,s4]=s,out=[];
  if(new Set(order).size!==4)return [{kind:'layers'}];
  for(const [name,p,q,x] of creaseList(s))for(const o of s)
    if(o!==p&&o!==q&&o.lo<x&&x<o.hi&&between(p.layer,o.layer,q.layer))out.push({kind:'pierce',crease:name,sheet:o.name,x});
  if(s1.hi===s3.hi&&between(s1.layer,s3.layer,s2.layer)!==between(s1.layer,s4.layer,s2.layer))out.push({kind:'cross',creases:'b, d'});
  if(s2.lo===s4.lo&&between(s2.layer,s4.layer,s3.layer)!==between(s2.layer,s1.layer,s3.layer))out.push({kind:'cross',creases:'c, a'});
  return out;
}
export const flat=(theta,beta,order)=>failures(theta,beta,order).length===0;
const mountain=(p,q)=>p.up?q.layer<p.layer:p.layer<q.layer;
/** Mountain (true) or valley of creases b, c, d, a. */
export const creaseMV=(theta,beta,order)=>creaseList(sectors(theta,beta,order)).map(([,p,q])=>mountain(p,q));
export const maekawa=mv=>mv.filter(Boolean).length-mv.filter(x=>!x).length;
export const ORDERS={A:[4,1,2,3],B:[2,1,4,3],C:[1,2,3,4],D:[3,2,1,4]};
export const reverse=o=>o.map(l=>5-l);
export const PERMS=(()=>{const out=[],go=(a,rest)=>rest.length?rest.forEach((x,i)=>go([...a,x],rest.filter((_,j)=>j!==i))):out.push(a);go([],[1,2,3,4]);return out;})();
/** Lean `ValidOrder`: the four orders and their reversals, on their ranges. */
export function validOrders(theta,beta){
  const ok={A:beta>=2*theta,B:beta<=180-2*theta,C:beta>=180-2*theta,D:beta<=2*theta},out=[];
  for(const [name,o] of Object.entries(ORDERS))if(ok[name])out.push(o,reverse(o));
  return out;
}
export const orderName=o=>{for(const [k,v] of Object.entries(ORDERS)){if(v.join()===o.join())return k;if(reverse(v).join()===o.join())return k+'′';}return null;};

/* ---------- gluing round the centre (TwistGluing.lean) ---------- */
export const edgeB=([l1,l2])=>l2<l1;
export const edgeC=([,l2,l3])=>l2<l3;
/** Is there a choice of valid order at each of n vertices that agrees on every shared inner edge? Brute force. */
export function gluable(n,theta,beta){
  const V=PERMS.filter(o=>flat(theta,beta,o));
  // Walk the cycle: an assignment is closed if the edge from the last vertex agrees with vertex 0.
  for(const start of V){
    let reach=new Set([start]);
    for(let k=1;k<n;k++){const next=new Set();for(const L of reach)for(const M of V)if(edgeC(M)===edgeB(L))next.add(M);reach=next;}
    for(const L of reach)if(edgeC(start)===edgeB(L))return true;
  }
  return false;
}
export const gluableRule=(n,theta,beta)=>!(180-2*theta<beta&&beta<2*theta&&n%2===1);

/* ---------- direct edge matching (TwistTessellation.lean) ---------- */
export const edgeMark=(a,b,r)=>add(a,scale(r,sub(b,a)));
/** Axial neighbour on the hexagonal carrier (HexCarrier.neighbor). */
export const neighbor=([x,y],k)=>[[x+1,y],[x,y+1],[x-1,y+1],[x-1,y],[x,y-1],[x+1,y-1]][k];

/* ---------- motion between twist states (paper view) ---------- */
/** Half-width of the square the paper texture covers: the sheet has outer radius 1. */
export const TWIST_BOX=1.05;
const ease=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2;
/** Timed segments [{ms, at(u)}] from one twist state to the next: collapse and pattern parameters move together. */
export function twistTransition(from,to){
  const keys=['t','r','phi','beta'],same=from.kind==='twist'&&from.n===to.n;
  if(!same)return [{ms:0,at:()=>to}];
  const dt=Math.abs(to.t-from.t),moved=keys.slice(1).some(k=>from[k]!==to[k]);
  const ms=Math.max(dt?700+2000*dt:0,moved?1500:0);
  return [{ms,at:u=>{const e=ease(u);return {...to,...Object.fromEntries(keys.map(k=>[k,from[k]+(to[k]-from[k])*e]))};}},{ms:0,at:()=>to}];
}
