// Exact real numbers for checking the folding workbook without trusting its
// floating-point kernel: rationals, extended by a tower of real square roots.
// An element is a rational {n, d} or a + b·√D at level l, with a, b, D lower down.
// Equality and sign are decided exactly; `num` is only for display and matching.
const gcd=(a,b)=>{while(b)[a,b]=[b,a%b];return a<0n?-a:a;};
export const Q=(n,d=1)=>{let a=BigInt(n),b=BigInt(d);if(b<0n){a=-a;b=-b;}const g=gcd(a,b)||1n;return {n:a/g,d:b/g};};
const lv=x=>x.l||0,ROOT=[null];
const make=(l,a,b)=>isZero(b)?a:{l,a,b};
const split=(x,l)=>lv(x)===l?[x.a,x.b]:[x,Q(0)];
export const isZero=x=>!lv(x)&&x.n===0n;
export function add(x,y){const l=Math.max(lv(x),lv(y));if(!l)return Q(x.n*y.d+y.n*x.d,x.d*y.d);const [a,b]=split(x,l),[c,d]=split(y,l);return make(l,add(a,c),add(b,d));}
export const neg=x=>lv(x)?{l:x.l,a:neg(x.a),b:neg(x.b)}:{n:-x.n,d:x.d};
export const sub=(x,y)=>add(x,neg(y));
export function mul(x,y){if(isZero(x)||isZero(y))return Q(0);const l=Math.max(lv(x),lv(y));if(!l)return Q(x.n*y.n,x.d*y.d);
  const [a,b]=split(x,l),[c,d]=split(y,l);return make(l,add(mul(a,c),mul(mul(b,d),ROOT[l])),add(mul(a,d),mul(b,c)));}
export function inv(x){if(isZero(x))throw Error('division by zero');if(!lv(x))return Q(x.d,x.n);const k=inv(sub(mul(x.a,x.a),mul(mul(x.b,x.b),ROOT[x.l])));return make(x.l,mul(x.a,k),neg(mul(x.b,k)));}
export const div=(x,y)=>mul(x,inv(y));
export function sign(x){if(!lv(x))return x.n>0n?1:x.n<0n?-1:0;const s=sign(x.a),t=sign(x.b);if(!s||s===t)return t;if(!t)return s;
  return s*sign(sub(mul(x.a,x.a),mul(mul(x.b,x.b),ROOT[x.l])));}
export const num=x=>lv(x)?num(x.a)+num(x.b)*Math.sqrt(num(ROOT[x.l])):Number(x.n)/Number(x.d);
const adjoin=D=>{ROOT.push(D);return {l:ROOT.length-1,a:Q(0),b:Q(1)};};
// None of these is a square in the field below it, so the representation is unique.
export const r2=adjoin(Q(2)),r3=adjoin(Q(3)),r5=adjoin(Q(5)),s5=adjoin(add(Q(10),mul(Q(2),r5))),s8=adjoin(add(Q(2),r2));
const half=x=>mul(Q(1,2),x),quarter=x=>mul(Q(1,4),x);
/** cos and sin of 180°/n for n = 3, 4, 5, 6, 8. */
export const HALF_TURN={3:[Q(1,2),half(r3)],4:[half(r2),half(r2)],6:[half(r3),Q(1,2)],
  // sin 36° = sin 72° / (2 cos 36°), and sin 72° = √(10 + 2√5) / 4; likewise sin 22.5° from cos 22.5° = √(2 + √2) / 2.
  5:[quarter(add(Q(1),r5)),div(quarter(s5),half(add(Q(1),r5)))],8:[half(s8),div(half(r2),s8)]};

/** Two interchangeable number systems, so one checker serves both. `floating(tol)` treats anything smaller than tol as zero. */
export const EXACT={name:'exact',of:x=>typeof x==='number'?Q(x):x,add,sub,mul,div,sign,num};
export const floating=tol=>({name:'float',of:x=>x,add:(a,b)=>a+b,sub:(a,b)=>a-b,mul:(a,b)=>a*b,div:(a,b)=>a/b,sign:x=>Math.abs(x)<tol?0:Math.sign(x),num:x=>x});
export const FLOAT=floating(1e-7);

/** The number (a + b√k)/D nearest a float, with small D: a guess that the exact checks then confirm or refuse. */
const TERMS={1:[null,1],2:[r2,Math.SQRT2],3:[r3,Math.sqrt(3)],6:[mul(r2,r3),Math.sqrt(6)]};
export function snap(v,k=1){
  const [root,f]=TERMS[k];
  // The kernel rounds sheet outlines to 1e-7, so a second, coarser pass is needed for those corners.
  for(const tol of [2e-9,6e-8])for(const D of [1,2,4,8,16,3,6,12,24,48,32,64,96,20,25,50,100,144]){const B=root?Math.ceil(6*D):0;
    for(let i=0;i<=2*B;i++){const b=i%2?(i+1)/2:-i/2,a=Math.round(v*D-b*f);if(Math.abs(a)<=12*D&&Math.abs(v*D-b*f-a)<tol*D)return root?add(Q(a,D),mul(Q(b,D),root)):Q(a,D);}}
  throw Error('not a small element of Q(√'+k+'): '+v);
}
