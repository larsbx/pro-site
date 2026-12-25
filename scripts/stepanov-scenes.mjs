// Scenes for the Stepanov exposition. Point counts, traces, power sums and every
// comparison with a bound are integer arithmetic, recomputed here and checked
// against data/stepanov-specimens.json. The bounds Uₙ are cited from the pinned
// finite-math-kernels records. Coordinates of roots and log-scale heights are
// floating-point display placements only.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';

const AMBER='#b88237', GREEN='#214d3e';
const text=(x,y,v,{size=15,anchor='start',weight=500,fill='currentColor',opacity=1}={})=>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" font-weight="${weight}" fill="${fill}"${opacity<1?` opacity="${opacity}"`:''}>${v}</text>`;
const f1=x=>x.toFixed(1);
const line=(x1,y1,x2,y2,{stroke='currentColor',width=1.4,opacity=.45,dash=''}={})=>
  `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="${stroke}" stroke-width="${width}" stroke-opacity="${opacity}"${dash?` stroke-dasharray="${dash}"`:''}/>`;
const dot=(x,y,fill,r=6)=>`<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${fill}"/>`;
// The side panel starts at PANEL_X; lines stay within PANEL_CHARS so they fit under any fallback font.
export const PANEL_X=322, PANEL_CHARS=14;
const panel=lines=>lines.map((l,i)=>text(PANEL_X,40+i*26,l,{size:i===0?15:14,weight:i===0?650:500})).join('');
const minus=n=>n<0?'−'+(-n):String(n);

export const loadSpecimens=root=>JSON.parse(readFileSync(resolve(root,'data/stepanov-specimens.json'),'utf8')).specimens;

const mod=(a,p)=>((a%p)+p)%p;
export const evaluate=(f,x,p)=>mod(f.reduceRight((acc,c)=>acc*x+c,0),p);
export const squares=p=>[...new Set(Array.from({length:p-1},(_,i)=>(i+1)**2%p))].sort((a,b)=>a-b);
/** The y with y² = v modulo p. */
export const roots=(v,p)=>Array.from({length:p},(_,y)=>y).filter(y=>y*y%p===v);
/** Projective points of y² = f(x) over the prime field: affine solutions plus one point at infinity (odd degree). */
export const points=(f,p)=>1+Array.from({length:p},(_,x)=>roots(evaluate(f,x,p),p).length).reduce((a,b)=>a+b,0);
/** s₁ … sₙ for a genus-one trace: s₀ = 2, s₁ = a, sₖ = a sₖ₋₁ − p sₖ₋₂. */
export function traces(a,p,n){
  const s=[2,a];
  while(s.length<=n)s.push(a*s.at(-1)-p*s.at(-2));
  return s.slice(1,n+1);
}
/** Σαᵢⁿ, n = 1 … N, for the genus-two L(T) = 1 + c₁T + c₂T² + pc₁T³ + p²T⁴ (Newton's identities). */
export function powerSums([c1,c2],p,N){
  const e=[1,-c1,c2,-p*c1,p*p], s=[4];
  for(let k=1;k<=N;k++){
    let v=k<=4?(-1)**(k-1)*k*e[k]:0;
    for(let i=1;i<=Math.min(k-1,4);i++)v+=(-1)**(i-1)*e[i]*s[k-i];
    s.push(v);
  }
  return s.slice(1);
}
const same=(a,b,what)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(`stepanov specimen disagrees with exact arithmetic: ${what}`);};
/** Recompute every exact value in the specimen file; refuse the file if any differs. */
export function check(s){
  const c=s['stepanov-count'], p=c.p;
  same(Array.from({length:p},(_,x)=>evaluate(c.f,x,p)),c.values,'count values');
  same(squares(p),c.squares,'count squares');
  same(points(c.f,p),c.points,'count points');
  const k=s['stepanov-circle'];
  same(k.trace,k.p+1-points(c.f,k.p),'circle trace');
  same(Array.from({length:2*k.p+1},(_,i)=>k.p-i).filter(a=>a*a>4*k.p&&Math.abs(a)<=k.p),k.candidates,'circle candidates');
  const a=s['stepanov-amplify'];
  same(traces(a.candidate,a.p,a.bounds.length),a.s_candidate,'amplify candidate');
  same(traces(a.trace,a.p,a.bounds.length),a.s_trace,'amplify trace');
  const g=s['stepanov-genus2'];
  same(powerSums(g.c,g.p,g.s.length),g.s,'genus-two power sums');
  return s;
}

// —— Counting: the 5 × 5 grid of (x, y) modulo 5 ————————————————————————
function countScene({p,f,values,points:total}){
  const X=x=>64+x*52, Y=y=>250-y*48;
  const grid=Array.from({length:p},(_,x)=>Array.from({length:p},(_,y)=>dot(X(x),Y(y),'currentColor',2.6)).join('')).join('')+
    Array.from({length:p},(_,i)=>text(X(i),280,i,{size:13,anchor:'middle',opacity:.8})+text(36,Y(i)+5,i,{size:13,anchor:'middle',opacity:.8})).join('')+
    text(X(p-1)+26,284,'x',{size:13,opacity:.8})+text(30,Y(p-1)-20,'y',{size:13,opacity:.8});
  const hits=x=>roots(values[x],p).map(y=>dot(X(x),Y(y),AMBER,7)).join('');
  const column=x=>`<rect x="${X(x)-18}" y="${Y(p-1)-20}" width="36" height="${Y(0)-Y(p-1)+40}" rx="6" fill="${GREEN}" opacity=".12"/>`;
  const fx=x=>`${x}³ + ${x} + 1`;
  const frames=[{svg:grid+panel(['y² = x³+x+1','mod 5:','25 pairs']),
    description:`All 25 pairs (x, y) of integers modulo 5. A pair is a point of the curve when y² and x³ + x + 1 leave the same remainder on division by 5.`}];
  let shown='';
  for(let x=0;x<p;x++){
    const ys=roots(values[x],p);
    shown+=hits(x);
    frames.push({svg:grid+column(x)+shown+panel([`x = ${x}`,`f = ${values[x]} (mod 5)`,ys.length?`y = ${ys.join(', ')}`:'not a square',`${ys.length} point${ys.length===1?'':'s'}`]),
      description:`x = ${x}: ${fx(x)} = ${x**3+x+1}, which is ${values[x]} modulo 5. `+(ys.length?`It is a square: y = ${ys.join(' and ')} give ${ys.map(y=>`${y}² = ${y*y}`).join(' and ')}, both ${values[x]} modulo 5, so ${ys.length} points.`:`No square modulo 5 equals ${values[x]}: the squares are 0, 1 and 4. No points.`)});
  }
  frames.push({svg:grid+shown+panel([`${total-1} points`,'+ 1 at ∞',`= ${total}`,`a₅ = 6 − ${total}`,`   = ${minus(p+1-total)}`]),
    description:`${total-1} points in the grid and one point at infinity: ${total} points, against p + 1 = 6. The trace is a₅ = 6 − ${total} = ${minus(p+1-total)}.`});
  return {title:'Counting the points of y² = x³ + x + 1 modulo 5',viewBox:'0 0 480 300',
    help:'Every value is computed exactly modulo 5 and recomputed by the site’s tests. The grid shows only the 25 affine pairs; the point at infinity completes the curve and is counted separately.',frames};
}

// —— The circle: Frobenius roots against the circle of radius √p ——————————
function circleScene({p,trace,candidates}){
  const C=[170,150], k=36, at=([re,im])=>[C[0]+re*k,C[1]-im*k], R=Math.sqrt(p)*k;
  const axes=line(C[0]-150,C[1],C[0]+150,C[1])+line(C[0],C[1]-130,C[0],C[1]+130)+
    `<circle cx="${C[0]}" cy="${C[1]}" r="${f1(R)}" fill="none" stroke="${GREEN}" stroke-width="2"/>`+
    text(...at([Math.sqrt(p)*.72,Math.sqrt(p)*.72]).map((v,i)=>i?v-6:v+4),'|z| = √5',{size:13,fill:GREEN,weight:650});
  /** Roots of x² − a x + p: exact discriminant sign, floating-point placement. */
  const rootsOf=a=>{const d=a*a-4*p;return d<0?[[a/2,Math.sqrt(-d)/2],[a/2,-Math.sqrt(-d)/2]]:[[(a+Math.sqrt(d))/2,0],[(a-Math.sqrt(d))/2,0]];};
  const mark=(a,colour)=>rootsOf(a).map(z=>dot(...at(z),colour,6.5)).join('');
  const disc=a=>a*a-4*p;
  if(!(disc(trace)<0)||candidates.some(a=>!(disc(a)>0)))throw Error('circle specimen: discriminant signs');
  const [hi,lo]=candidates;
  return {title:'Where the roots of x² − aₚx + p lie',viewBox:'0 0 480 300',
    help:`Which side of the circle a root lies on is decided exactly by the sign of a² − ${4*p}; the dot positions are floating-point placements. The circle has radius √${p}, so α/√${p} lies on the unit circle exactly when α lies on it.`,
    frames:[
      {svg:axes+panel(['Radius √5','|α| = √5 is','Hasse’s bound','for p = 5.']),description:`The circle of radius √${p} in the complex plane. The roots α, ᾱ of x² − aₚx + ${p} lie on it exactly when Hasse’s bound holds.`},
      {svg:axes+mark(trace,GREEN)+panel([`a = ${minus(trace)}:`,`a² − 20 = ${minus(disc(trace))}`,'conjugate pair','on the circle']),description:`The true trace a = ${minus(trace)}: a² − ${4*p} = ${minus(disc(trace))} < 0, so the roots (${minus(trace)} ± i√${-disc(trace)})/2 are conjugate, and |α|² = (${trace*trace} + ${-disc(trace)})/4 = ${p}. Both lie on the circle.`},
      {svg:axes+mark(trace,GREEN)+mark(hi,AMBER)+panel([`a = ${hi}:`,`a² − 20 = ${disc(hi)}`,'real roots,','one outside']),description:`A candidate a = ${hi}: a² − ${4*p} = ${disc(hi)} > 0, so the roots (${hi} ± √${disc(hi)})/2 are real. Their product is ${p}, so one lies outside the circle and one inside.`},
      {svg:axes+mark(trace,GREEN)+mark(hi,AMBER)+mark(lo,AMBER)+panel([`a = ${minus(lo)} too:`,'only ±5 have','a² > 20 and','|a| ≤ 5']),description:`The candidate a = ${minus(lo)} mirrors it. These two are the only integers with a² > ${4*p} that the bound over 𝔽₅ allows; ruling them out puts the true pair on the circle.`},
    ]};
}

// —— Amplification: |sₙ| against the certified bounds Uₙ, n = 1, 2, 3 ————
function amplifyScene({p,candidate,trace,bounds,s_candidate,s_trace}){
  const n=bounds.length, top=Math.max(...bounds,...s_candidate.map(Math.abs)), base=244, H=200, h=v=>Math.abs(v)/top*H, X=i=>56+i*84;
  const axis=line(40,base,X(n-1)+70,base,{opacity:.6})+bounds.map((_,i)=>text(X(i)+24,base+22,`n = ${i+1}`,{size:13,anchor:'middle',opacity:.85})+text(X(i)+24,base+42,`U${'₁₂₃'[i]} = ${bounds[i]}`,{size:12,anchor:'middle',opacity:.85})).join('');
  const bound=i=>`<rect x="${X(i)}" y="${f1(base-h(bounds[i]))}" width="48" height="${f1(h(bounds[i]))}" fill="none" stroke="currentColor" stroke-opacity=".6" stroke-width="1.6" stroke-dasharray="4 3"/>`;
  const bar=(v,i,colour,dx)=>`<rect x="${X(i)+dx}" y="${f1(base-h(v))}" width="18" height="${f1(h(v))}" fill="${colour}"/>`;
  const out=s_candidate.map((v,i)=>Math.abs(v)>bounds[i]);
  const first=out.indexOf(true);
  if(first<0||s_trace.some((v,i)=>Math.abs(v)>bounds[i]))throw Error('amplify specimen: exclusion pattern');
  const upTo=(k,trueToo=false)=>axis+Array.from({length:k},(_,i)=>bound(i)+bar(s_candidate[i],i,AMBER,4)+(trueToo?bar(s_trace[i],i,GREEN,26):'')).join('');
  const verdict=i=>`${Math.abs(s_candidate[i])} ${out[i]?'exceeds':'does not exceed'} it, so a = ${candidate} is ${out[i]?'ruled out':'still allowed'}`;
  const frames=bounds.map((_,i)=>({svg:upTo(i+1)+panel([`n = ${i+1}, q = ${p**(i+1)}`,`a = ${candidate}:`,`s${'₁₂₃'[i]} = ${s_candidate[i]}`,`U${'₁₂₃'[i]} = ${bounds[i]}`,out[i]?'ruled out':'still allowed']),
    description:`Over the field with ${p**(i+1)} elements: if a were ${candidate}, the trace there would be s${'₁₂₃'[i]} = ${s_candidate[i]}${i?` = ${candidate} × ${s_candidate[i-1]} − ${p} × ${i>1?s_candidate[i-2]:2}`:''}. The certified bound is U${'₁₂₃'[i]} = ${bounds[i]}; ${verdict(i)}.`}));
  frames.push({svg:upTo(n,true)+panel([`true a = ${minus(trace)}:`,`s = ${s_trace.map(minus).join(', ')}`,'all within','the bounds']),
    description:`The true trace a = ${minus(trace)} gives ${s_trace.map(minus).join(', ')}: all within the bounds, as the true traces over these fields must be. The same is true at every n.`});
  return {title:'Raising to powers rules out a = 5',viewBox:'0 0 480 300',
    help:`The power sums and every comparison are exact integers. The bounds U₁, U₂, U₃ are certified Stepanov bounds over the fields with ${p}, ${p*p} and ${p**3} elements, cited from the pinned finite-math-kernels results, not recomputed here. Bar heights are to scale.`,frames};
}

// —— Genus two: a candidate's |sₙ| on a log scale, and where the certificate catches it
function genus2Scene({p,c,s,bounds}){
  const N=s.length, base=254, H=210, top=Math.log10(1000), y=v=>base-Math.log10(Math.max(1,Math.abs(v)))/top*H, X=n=>48+(n-1)*34;
  const ticks=[1,10,100,1000].map(v=>line(40,y(v),X(N)+14,y(v),{opacity:.18})+text(34,y(v)+4,v,{size:11,anchor:'end',opacity:.8})).join('');
  const axis=ticks+Array.from({length:N},(_,i)=>text(X(i+1),base+20,i+1,{size:12,anchor:'middle',opacity:.85})).join('')+text(X(N)+18,base+20,'n',{size:12,opacity:.85});
  const pts=k=>s.slice(0,k).map((v,i)=>dot(X(i+1),y(v),GREEN,4.5)).join('');
  const cap=n=>line(X(n)-12,y(bounds[n]),X(n)+12,y(bounds[n]),{stroke:AMBER,width:3,opacity:1})+text(X(n)-16,y(bounds[n])+4,`U${'₇₈'[n-7]}`,{size:12,anchor:'end',fill:AMBER,weight:650});
  const ok=n=>Math.abs(s[n-1])<=bounds[n];
  if(!ok(7)||ok(8))throw Error('genus-two specimen: exclusion pattern');
  const L=`1 + T − 3T² + 3T³ + 9T⁴`;
  return {title:'A genus-two candidate at p = 3 meets its certificate',viewBox:'0 0 480 300',
    help:`The power sums are exact, from Newton’s identities. The bounds U₇ = ${bounds[7]} and U₈ = ${bounds[8]} are certified bounds over the fields with ${p**7} and ${p**8} elements, cited from the pinned finite-math-kernels README. The vertical scale is logarithmic and the heights are display placements.`,
    frames:[
      {svg:axis+pts(6)+panel([`c = (${c[0]}, ${minus(c[1])})`,'L(T) = 1 + T','− 3T² + 3T³','+ 9T⁴','|sₙ|, n ≤ 6']),description:`The candidate L(T) = ${L} for y² = x⁵ + 2x⁴ + 1 at p = ${p}. Its power sums for n = 1 to 6 are ${s.slice(0,6).map(minus).join(', ')}; they obey every bound the experiment has for those n.`},
      {svg:axis+pts(7)+cap(7)+panel(['n = 7,',`q = ${p**7}:`,`|s₇| = ${Math.abs(s[6])}`,`U₇ = ${bounds[7]}`,'still allowed']),description:`n = 7, over the field with ${p**7} elements: s₇ = ${minus(s[6])}, and |s₇| = ${Math.abs(s[6])} ≤ U₇ = ${bounds[7]}. The candidate survives.`},
      {svg:axis+pts(8)+cap(7)+cap(8)+panel(['n = 8,',`q = ${p**8}:`,`|s₈| = ${s[7]}`,`U₈ = ${bounds[8]}`,'ruled out']),description:`n = 8, over the field with ${p**8} elements: s₈ = ${s[7]} > U₈ = ${bounds[8]}. The candidate cannot be the true L-polynomial. With its mirror (${-c[0]}, ${minus(c[1])}) it was the last genus-two candidate left at p = ${p}.`},
    ]};
}

export function stepanovScenes(specimens){
  const s=check(specimens);
  return {
    'stepanov-count':countScene(s['stepanov-count']),
    'stepanov-circle':circleScene(s['stepanov-circle']),
    'stepanov-amplify':amplifyScene(s['stepanov-amplify']),
    'stepanov-genus2':genus2Scene(s['stepanov-genus2']),
  };
}
