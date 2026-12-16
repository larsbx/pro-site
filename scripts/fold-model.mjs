// Exact, immutable kernel for the Fujimoto folding exposition.
// A mark is a reduced fraction [p, q] of a unit edge. Every function is pure;
// only the angle atlas uses floating point, and only to report degrees.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';

export const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);
export const Q=(p,q=1)=>{if(!q)throw RangeError('zero denominator');const g=gcd(p,q)*Math.sign(q);return Object.freeze([p/g,q/g]);};
export const parse=s=>{const [p,q='1']=String(s).split('/');return Q(+p,+q);};
export const show=([p,q])=>q===1?String(p):p+'/'+q;
export const val=([p,q])=>p/q;
export const eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];
export const add=([a,b],[c,d])=>Q(a*d+b*c,b*d);
export const sub=([a,b],[c,d])=>Q(a*d-b*c,b*d);
export const mul=([a,b],[c,d])=>Q(a*c,b*d);
export const abs=([p,q])=>Q(Math.abs(p),q);
export const ONE=Q(1);

/** The division fold: one crossing yields the far point 1/(1+a) and the near point a/(1+a). */
export const far=([p,q])=>Q(q,p+q);
export const near=([p,q])=>Q(p,p+q);
export const half=([p,q])=>Q(p,2*q);
export const MOVES=Object.freeze({far,near,half});

/** Inner point of the rectangle [0,w]×[0,h]: EB ∩ FC with E=(0,h), B=(w,0), F=(w,h), C=((1-a)w,0). */
export const innerPoint=(a,w=ONE,h=ONE)=>[mul(w,far(a)),mul(h,near(a))];

/** Partial quotients of q/p (Euclid). */
export function cf(q,p){const r=[];while(p){r.push(Math.floor(q/p));[q,p]=[p,q%p];}return r;}

/** Cheapest division construction of p/q from the edge 1: the walk up the tree is subtractive Euclid. */
export function chain(target){
  let [p,q]=target;const back=[target];
  if(!(0<p&&p<=q))throw RangeError('target outside (0,1]');
  while(!(p===q)){[p,q]=2*p>=q?[q-p,p]:[p,q-p];back.push(Q(p,q));}
  return back.reverse();
}
/** Which division move takes a to b. At a = 1 both moves give 1/2; far is reported. */
export const moveOf=(a,b)=>eq(far(a),b)?'far':eq(near(a),b)?'near':eq(half(a),b)?'half':null;
export const cost=target=>chain(target).length-1;

/** Levels of the division tree; level 1 is the single mark 1/2 (both moves agree there). */
export function tree(depth){
  const levels=[[ONE],[Q(1,2)]];
  for(let d=2;d<=depth;d++)levels.push(levels[d-1].flatMap(a=>[far(a),near(a)]));
  return levels.slice(0,depth+1);
}

/** Binary addition chain for 1/q: halve for a 0 bit, halve then near-fold for a 1 bit. */
export function mixedChain(q){
  const out=[ONE],moves=[];
  for(const bit of q.toString(2).slice(1)){
    out.push(half(out.at(-1)));moves.push('half');
    if(bit==='1'){out.push(near(out.at(-1)));moves.push('near');}
  }
  return {chain:out,moves};
}
export const chainCost=q=>Math.floor(Math.log2(q))+q.toString(2).split('').filter(b=>b==='1').length-1;

/** Least mixed cost of every 1/q, q ≤ qmax, by breadth-first search; a mark and its complement are one state. */
export function mixedOptimum(qmax,depth){
  const key=([p,q])=>Math.min(p,q-p)+'/'+q;
  const best=new Map();let frontier=[ONE];const seen=new Set([key(ONE)]);
  for(let n=0;n<=depth&&frontier.length;n++){
    for(const x of frontier){for(const y of [x,sub(ONE,x)])if(y[0]===1&&y[1]<=qmax&&!best.has(y[1]))best.set(y[1],n);}
    const next=[];
    for(const x of frontier)for(const y of [x,sub(ONE,x)])if(y[0]>0)for(const f of [far,near,half]){
      const z=f(y);if(z[1]>2**depth)continue;const k=key(z);if(!seen.has(k)){seen.add(k);next.push(z);}
    }
    frontier=next;
  }
  return best;
}

/** A round of folds as an affine map y ↦ slope·y + offset, applied exactly. */
export const ROUNDS=Object.freeze({
  thirds:Object.freeze({steps:[y=>half(y),y=>half(add(ONE,y))],limit:Q(2,3)}),
  fifths:Object.freeze({steps:[y=>mul(Q(3,4),y),y=>half(add(ONE,y))],folds:3,limit:Q(4,5)}),
  binary:Object.freeze({steps:[half,half,y=>half(add(ONE,y)),y=>half(add(ONE,y))],limit:Q(4,5)}),
});
/** Marks after each step of r rounds from the guess, starting with the guess. */
export function rounds(name,guess,r){
  const out=[guess];
  for(let i=0;i<r;i++)for(const step of ROUNDS[name].steps)out.push(step(out.at(-1)));
  return out;
}
/** Contraction of one round: the error ratio is exact because the round is affine. */
export function ratio(name){
  const a=rounds(name,Q(0),1).at(-1),b=rounds(name,ONE,1).at(-1);
  return abs(sub(b,a));
}

/** φⁿ(0) for n = 0…steps: the Fibonacci ratios. */
export function golden(steps){const out=[Q(0)];for(let i=0;i<steps;i++)out.push(far(out.at(-1)));return out;}
export const G=(Math.sqrt(5)-1)/2;

/** Side division (p. 46): from the centre O of the base, the mark at height f sees angle arctan(f/(1−f)). */
export const D=180/Math.PI;
export const sideAngle=f=>Math.atan2(val(f),1-val(f))*D;
const landing=n=>{const th=(n===5?-22.5:(n-6)*22.5)/D,d=[-Math.sin(th),Math.cos(th)],o=[.5,.5];
  const b=2*((o[0]-1)*d[0]+o[1]*d[1]),c=(o[0]-1)**2+o[1]**2-1,t=(-b+Math.sqrt(b*b-4*c))/2;return [o[0]+t*d[0],o[1]+t*d[1]];};
const line=n=>{const [p,q]=landing(n);return 2*Math.atan(p/q)*D;};
const R2=Math.SQRT2,R3=Math.sqrt(3);
/** Central angle produced by each construction in the booklet's tables, in degrees. */
export const ATLAS=Object.freeze([
  ['side division, p. 46',5,()=>sideAngle(Q(3,4))],['side division, p. 46',6,()=>sideAngle(Q(5,8))],
  ['side division, p. 46',7,()=>sideAngle(Q(9,16))],['side division, p. 46',8,()=>sideAngle(Q(1,2))],
  ['22.5° line 5, p. 39',5,()=>line(5)],['22.5° line 6, p. 39',6,()=>line(6)],['22.5° line 7, p. 39',7,()=>line(7)],['22.5° line 8, p. 43',8,()=>line(8)],
  ['1:√2 sheet, p. 48',5,()=>4*Math.atan(.5-R2/8)*D],['2:1 strip, p. 50',7,()=>2*Math.atan(.5)*D],['1:√2 sheet, p. 50',9,()=>4*Math.atan(R2/8)*D],
  ['square, p. 44',9,()=>2*(Math.PI-Math.atan(R2/4))/8*D],['1:√2 sheet, p. 51',10,()=>Math.atan(R2/2)*D],['2:1 strip, p. 51',11,()=>4*Math.atan(R3/12)*D],
].map(([how,n,angle])=>Object.freeze({how,n,angle:angle(),error:angle()-360/n})));
/** Signed degrees to two decimals, as the booklet tabulates them; exact constructions print 0.00. */
export const degrees=x=>Math.abs(x)<5e-3?'0.00':(x>0?'+':'−')+Math.abs(x).toFixed(2);

export function loadSpecimens(root){return JSON.parse(readFileSync(resolve(root,'data/fold-specimens.json'),'utf8'));}
