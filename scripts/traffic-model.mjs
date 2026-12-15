// Exact, immutable BML traffic-net kernel for the exposition specimens.
// A state is an array of row strings over '.', 'E', 'N', listed top to bottom
// as drawn, so row index r is the cell row y = H-1-r. Every function is pure.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';

export const gate=t=>t%2===0?'E':'N';
export const size=s=>({W:s[0].length,H:s.length});
export const at=(s,[x,y])=>s[s.length-1-y][x];
export const next=(s,[x,y],c)=>{const {W,H}=size(s);return c==='E'?[(x+1)%W,y]:[x,(y+1)%H];};
export const cars=s=>s.flatMap((row,r)=>[...row].map((c,x)=>[c,[x,s.length-1-r]])).filter(([c])=>c!=='.');
const key=([x,y])=>x+','+y;

/** Cars of the gated class at tick t, split into movers and blocked cars. */
export function audit(s,t){
  const active=cars(s).filter(([c])=>c===gate(t));
  const moves=active.filter(([c,p])=>at(s,next(s,p,c))==='.').map(([,p])=>p);
  const blocked=active.filter(([c,p])=>at(s,next(s,p,c))!=='.').map(([,p])=>p);
  return {active:gate(t),moves,blocked};
}
/** One synchronous tick: every mover's target was vacant at the start of the tick. */
export function tick(s,t){
  const {moves}=audit(s,t), c=gate(t);
  const leave=new Set(moves.map(key)), enter=new Set(moves.map(p=>key(next(s,p,c))));
  const H=s.length;
  return s.map((row,r)=>[...row].map((d,x)=>{
    const k=key([x,H-1-r]);
    return enter.has(k)?c:leave.has(k)?'.':d;
  }).join(''));
}
export const run=(s,n,t0=0)=>Array.from({length:n},(_,i)=>i).reduce((acc,i)=>[...acc,tick(acc.at(-1),t0+i)],[s]);
export const counts=s=>({E:cars(s).filter(([c])=>c==='E').length,N:cars(s).filter(([c])=>c==='N').length});
export const stuck=s=>cars(s).every(([c,p])=>at(s,next(s,p,c))!=='.');
export const undelayed=(s,t)=>audit(s,t).blocked.length===0;
export const same=(a,b)=>a.join('/')===b.join('/');

/** Follow blockers from p until a cell repeats; returns the path and the first repeat (i<j). */
export function blockerPath(s,p){
  if(!stuck(s))throw Error('blocker path needs a stuck state');
  const path=[p], seen=new Map([[key(p),0]]);
  for(;;){
    const q=next(s,path.at(-1),at(s,path.at(-1)));
    if(seen.has(key(q)))return {path:[...path,q],i:seen.get(key(q)),j:path.length};
    seen.set(key(q),path.length);path.push(q);
  }
}
/** Exhaustive least nonempty stuck population on a W×H torus (3^(WH) states). */
export function leastStuck(W,H){
  let best=Infinity;
  const total=3**(W*H);
  for(let code=1;code<total;code++){
    let n=code,cells='',k=0;
    for(let i=0;i<W*H;i++){const d=n%3;n=(n-d)/3;cells+='.EN'[d];k+=d>0;}
    if(k>=best)continue;
    const s=Array.from({length:H},(_,r)=>cells.slice(r*W,(r+1)*W));
    if(stuck(s))best=k;
  }
  return best;
}
export function validateSpecimens(data){
  if(data.schema_version!==1)throw Error('traffic specimen schema');
  for(const [id,x] of Object.entries(data.specimens))
    for(const s of [x.rows,x.contrast,x.row,x.short].filter(Boolean))
      if(!s.length||s.some(r=>r.length!==s[0].length||!/^[.EN]+$/.test(r)))throw Error('invalid traffic state '+id);
  return data;
}
export const loadSpecimens=root=>validateSpecimens(JSON.parse(readFileSync(resolve(root,'data/traffic-specimens.json'),'utf8')));

// ---- Roundabout torus (bml/roundabout.py at the pinned revision) -------------------------
// Intersection (x, y) has three cells: a = SW (east only), c = SE (shared), b = NE (north only).
// East: a(x,y) → c(x,y) → a(x+1,y); north: c(x,y) → b(x,y) → c(x,y+1). One step has no gates:
// every car whose next cell is empty at the start moves, and the merge into c(x,y) from a(x,y)
// and b(x,y−1) admits exactly one car, the one of class `priority` (yield on entry: 'E').
// A state is {W, H, cars:[{sp,k,x,y}]}.
const rbKey=({k,x,y})=>k+x+','+y;
export function rbNext({W,H},{sp,k,x,y}){
  if(sp==='E')return k==='a'?{k:'c',x,y}:{k:'a',x:(x+1)%W,y};
  return k==='c'?{k:'b',x,y}:{k:'c',x,y:(y+1)%H};
}
/** One synchronous step: returns the next state and the indices of the cars that moved. */
export function rbStep(s,priority='E'){
  const occ=new Set(s.cars.map(rbKey));
  const want=s.cars.map(c=>{const t=rbNext(s,c);return occ.has(rbKey(t))?null:t;});
  const claims=want.reduce((m,t,i)=>t?m.set(rbKey(t),[...(m.get(rbKey(t))||[]),i]):m,new Map());
  const moved=[...claims.values()].map(ids=>ids.length===1?ids[0]:ids.find(i=>s.cars[i].sp===priority)).sort((a,b)=>a-b);
  const go=new Set(moved);
  return {state:{...s,cars:s.cars.map((c,i)=>go.has(i)?{sp:c.sp,...want[i]}:c)},moved};
}
export const rbSig=s=>s.cars.map(c=>c.sp+rbKey(c)).sort().join(' ');
export const gcd=(a,b)=>b?gcd(b,a%b):a;
export const rbPeriod=({W,H})=>2*W*H/gcd(W,H);
/** RB-F feasibility: ⌈nE/m⌉ + ⌈nN/m⌉ ≤ g with g = gcd(W,H), m = WH/g. */
export function rbFeasible(W,H,nE,nN){const g=gcd(W,H),m=W*H/g;return Math.ceil(nE/m)+Math.ceil(nN/m)<=g;}
/** RB-F construction (free_with): east cars on a-cells of the diagonals (x+y) mod g < i,
 *  north cars on b-cells of the next j diagonals from i−1; the first n in row-major order. */
export function rbFreeWith(W,H,nE,nN){
  if(!rbFeasible(W,H,nE,nN))throw Error('outside the RB-F frontier');
  const g=gcd(W,H),m=W*H/g,i=Math.ceil(nE/m),j=Math.ceil(nN/m);
  const cells=Array.from({length:W*H},(_,n)=>[n%W,Math.floor(n/W)]);
  const east=cells.filter(([x,y])=>(x+y)%g<i).slice(0,nE).map(([x,y])=>({sp:'E',k:'a',x,y}));
  const north=cells.filter(([x,y])=>((x+y+1-i)%g+g)%g<j).slice(0,nN).map(([x,y])=>({sp:'N',k:'b',x,y}));
  return {W,H,cars:[...east,...north]};
}
/** Free by recurrence: every car moves at every step and the state returns after one period. */
export function rbRun(s,steps,priority='E'){
  return Array.from({length:steps}).reduce(acc=>{const r=rbStep(acc.at(-1).state,priority);return [...acc,r];},[{state:s,moved:null}]);
}
