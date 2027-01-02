// Booklet pages 31 and 34–45: chains, the convergent method, solids with sunken faces.
import {program} from './program.mjs';
import {rect,sheet,flat,flat3,polar,prism,skeleton,BCA,flowers,lathe,mid,add,sub,sqrt,tan,cos,sin,rad,facesOf} from './lib.mjs';
import {bisector,meet} from './kernel.mjs';

const R3=sqrt(3),{abs,hypot}=Math;
const TET=(a,b,c,d)=>[[a,b,c],[a,d,b],[a,c,d],[b,d,c]].map(t=>flat3(t));
export const tumbling=program({id:'tumbling-triangles',title:'Tumbling triangles',jp:'グルグル三角',pages:[31],group:'surfaces',paper:'An ordinary sheet cut in half lengthwise',
  intro:'A strip rolled into a flat tube and folded in triangles springs up by itself into a chain of tetrahedra. Two chains make a ring that can be turned inside out for ever.',
  check:'The straight chain is drawn with regular tetrahedra of equal size. The closed ring is a sketch after the figure.'},s=>{
  const h=.62,L=4;
  s.start(rect(L,2*h*1.33),'Cut an ordinary sheet of paper in half lengthwise and use one half.')
   .folds([1,2].map(k=>[[[0,k*h*.44],[L,k*h*.44]],[1,k*h*.44-.05]]),'Roll the strip from one long edge: fold it over and over, about four times.');
  const w=.8,a=2*w/R3,strip=n=>rect(n,w);
  s.fresh(sheet(strip(5.5)),'You have a flat tube, drawn here as one layer. Tuck the last edge in. (Figure 1.)');
  const zig=k=>[5.5-a/2*k,k%2?w:0];
  s.crease([[[0,w/2],[5.5,w/2]],[1,w]],'Mark the middle of the end. It is the guide for a 60° angle.')
   .fold([zig(0),zig(1)],[5.5,w],'Hold the lower corner and lay the upper corner on the middle line. (Figure 2.)')
   .fold([zig(1),zig(2)],[5.3,.1],'Fold the end over along its own edge: an equilateral triangle. (Figure 3.)',{mountain:true})
   .folds([2,3,4,5].map(k=>[[zig(k),zig(k+1)],[(zig(k-1)[0]+zig(k)[0]+zig(k+1)[0])/3+a*.12,w/2],{mountain:k%2===1}]),'Go on folding over and over to the end of the tube. (Figure 4.)');
  const e=1,d=e/sqrt(2),hinge=k=>k%2?[[k*d,0,-e/2],[k*d,0,e/2]]:[[k*d,-e/2,0],[k*d,e/2,0]],chain=n=>[...Array(n)].flatMap((_,k)=>TET(...hinge(k),...hinge(k+1)));
  s.draw(chain(6),'Open everything and let go. The strip twists by itself. Shift the creases so that inside the tube mountain lies on mountain, bring the innermost edge to the outside, and lay it into a valley: a chain of regular tetrahedra. (Figure 5.)',{eye:[-.4,-1,.55]});
  const ring=(n,t)=>{const r=n*d/2/Math.PI*1.02,H=k=>{const u=polar(1,360*k/n),q=rad((k%2?90:0)+t),v=[u[0]*cos(q),u[1]*cos(q),sin(q)].map(x=>x*e/2),c=[u[0]*r,u[1]*r,0];return [add(c,v),sub(c,v)];};return [...Array(n)].flatMap((_,k)=>TET(...H(k),...H(k+1)));};
  s.draw(ring(12,0),'Join two chains end to end: slide one end into the other. The ring has twelve tetrahedra. (Figure 6.)',{eye:[-.35,-1,.8]})
   .draw(ring(12,45),'Use 1. Turn the ring inwards, over and over. Four different sets of faces come to the front in turn.',{eye:[-.35,-1,.8]})
   .draw([...ring(12,90),...prism(8,.1,1.6)],'Use 2. It makes a ring for quoits. Use 3. A longer chain makes a necklace.',{eye:[-.35,-1,.8]});
  const oct=[[1,1,1],[1,1,-1],[1,-1,1],[1,-1,-1],[-1,1,1],[-1,1,-1],[-1,-1,1],[-1,-1,-1]].flatMap(([x,y,z])=>{const A=[x,0,0],B=[0,y,0],C=[0,0,z],P=[x,y,z];return [[A,B,P],[B,C,P],[C,A,P]].map(t=>flat3(t));});
  s.draw(oct,'Use 4. Cut the chain into pairs of tetrahedra and tape them together: star-shaped solids and other forms appear.',{eye:[-.45,-1,.6]});
});

/* ---------- the convergent method ---------- */
/** nA_M ℓB: the fold positions of one round, from a first point b (distances from A, whole length 1). */
export function round(n,M,l,b){
  const out=[];let lo=0,hi=1,t=2**n-M;
  for(let k=0;k<n;k++){const m=(lo+hi)/2;out.push(m*b);t/2**n>m?lo=m:hi=m;}
  let y=t/2**n*b;for(let k=0;k<l;k++){y=(1+y)/2;out.push(y);}
  return out;
}
/** The odd number of parts reached by nA_M ℓB. */
export const parts=(n,M,l)=>{const g=(a,b)=>b?g(b,a%b):a,D=2**(n+l)-(2**n-M);return D/g(M,D);};
const name=(n,M,l)=>(n===1&&M===1&&l===1)?'AB':`${n>1?n:''}A${[...String(M)].map(c=>'₀₁₂₃₄₅₆₇₈₉'[c]).join('')}${l>1?l:''}B`;
const TABLE=[1,2,3,4].flatMap(n=>[...Array(2**(n-1))].map((_,i)=>2*i+1).map(M=>[`${n}`,`${M}`,...[1,2,3,4].map(l=>l<=n?`${2**(n+l)-(2**n-M)}`:'–')]));
export const convergent=program({id:'convergent-method',title:'The convergent method',jp:'漸近等分法 (CONVERGENT METHOD)',pages:[34,35,36,37],group:'solids',paper:'Any strip or sheet',
  intro:'How do you divide a length or an angle into three, five, seven or nineteen equal parts by folding alone? Start with a guess. A fixed round of folds improves it, and each round shrinks the error by the same factor. Fujimoto calls the idea algebraic rather than geometric.',
  check:'Notation: nAₘ ℓB means n halvings on the side of A, chosen so that the mark lies at (2ⁿ − M)/2ⁿ of AB₀, then ℓ halvings on the side of B. If BB₀ = α, one round gives BB₁ = r(M + (2ⁿ − M)α) with r = 1/2ⁿ⁺ˡ. The error is multiplied by (2ⁿ − M)/2ⁿ⁺ˡ < 1, so BB converges to M / (2ⁿ⁺ˡ − (2ⁿ − M)). Consequences: with ℓ = 1, all odd numbers of parts from 2ⁿ + 1 to 2ⁿ⁺¹ − 1 occur. With ℓ = p, the series runs from (2ᵖ − 1)2ⁿ + 1 to 2ⁿ⁺ᵖ − 1.',
  table:{caption:'Denominator 2ⁿ⁺ˡ − (2ⁿ − M): the number of equal parts (before cancelling common factors with M)',head:['n','M','ℓ = 1','ℓ = 2','ℓ = 3','ℓ = 4'],rows:TABLE}},s=>{
  const W=5,box=rect(W,1),ln=x=>[[x*W,0],[x*W,1]];
  const mark=(x,t)=>({p:[x*W,1],t,off:[0,-8]}),ends=[{p:[0,1],t:'A',off:[-9,4]},{p:[W,1],t:'B',off:[9,4]}];
  const act=(marks,n)=>marks.map((m,i)=>[ln(m),i<n?[0,.5]:[W,.5]]);
  const b0=.74,r1=round(1,1,1,b0),r2=round(1,1,1,r1.at(-1));
  s.start(box,'Three parts: symbol AB. Guess a point B₀ about a third of the way from B.',{labels:[...ends,mark(b0,'B₀')]})
   .crease(act([r1[0]],1),'Bring A to B₀ and crease: this is A₁.',{labels:[...ends,mark(b0,'B₀'),mark(r1[0],'A₁')]})
   .crease(act([r1[1]],0),`Bring B to A₁ and crease: this is B₁. It lies ${(1-r1[1]).toFixed(3)} from B; the guess was ${(1-b0).toFixed(3)}, a third is 0.333.`,{labels:[...ends,mark(r1[0],'A₁'),mark(r1[1],'B₁')]})
   .crease(act(r2,1),`Repeat from B₁. B₂ lies ${(1-r2[1]).toFixed(4)} from B. Every round leaves a quarter of the error. Stop when the marks no longer move.`,{show:2,labels:ends});
  for(const [n,M,l,note] of [[2,3,2,'All five parts are marked at once.'],[2,1,1,'A shorter round for fifths. Three of the five parts lie next to B.'],[2,3,1,'The parts are 1, 1, 2 and 3 sevenths.'],
    [3,7,3,'Every ninth except the middle ones is marked.'],[3,3,2,''],[3,1,1,'The shortest round for ninths.'],[3,3,1,'Parts of 4, 1, 1, 2 and 3 elevenths.'],[3,5,1,''],[2,1,2,'A second way, with two folds on the side of B.'],[3,7,1,''],
    [4,15,4,'Eight folds in a round.'],[4,1,1,'The shorter round for seventeenths.'],[4,3,1,'Nineteen parts from five folds.']]){
    const D=parts(n,M,l),lim=1-M/(2**(n+l)-(2**n-M)),near=lim+.02,ms=round(n,M,l,near),err=(2**n-M)/2**(n+l);
    s.fresh(sheet(box),`${D} parts: symbol ${name(n,M,l)}. Guess B₀ near ${Math.round(lim*D)}/${D} from A.`,{labels:[...ends,mark(near,'B₀')]})
     .crease(act(ms,n),`Fold ${n===1?'once':n+' times'} on the side of A, then ${l===1?'once':l+' times'} on the side of B, each time bringing one mark onto another. The error shrinks to ${(err*100).toFixed(err<.02?2:1)} % in one round. ${note}`,{show:Math.min(ms.length,4),labels:[...ends,mark(ms.at(-1),'B₁')]});
  }
  // The same idea with angles: a strip wound in zigzags.
  const wind=(n,k,b)=>{const out=[];let x=.55,be=b;for(let i=0;i<k;i++){const top=[x+1/tan(rad(be)),1];out.push({a:[x,0],b:top,k:'V'});let a=180-be;for(let j=0;j<n;j++){a/=2;const ex=top[0]+1/tan(rad(a));out.push({a:top,b:[ex,0],k:j<n-1?'M':'V'});if(j===n-1)x=ex;}be=(180-a)/2;}return {out,be};};
  for(const [n,D] of [[2,7],[3,15]]){const q=wind(n,D===7?4:3,D===7?70:80),b2=rect(D===7?12:16,1);
    s.fresh(sheet(b2),`Angles work too. To make 180°/${D}, take a long strip and fold any slanting crease at the left end.`)
     .lines(q.out.filter(l=>l.a[0]<b2[1][0]),`At the upper edge halve the angle ${n===2?'twice':'three times'}; at the lower edge halve what is left once. Go on along the strip. The angles settle at ${D===7?'3π/7 below and 2π/7, π/7, π/7':'7π/15 below and 4π/15, 2π/15, π/15, π/15'} above: a ${D}-sided polygon can be wound from the strip.`);}
});

/* ---------- solids with sunken faces ---------- */
const hollow=(P,E,k=1)=>E.map(([i,j])=>flat3([[0,0,0],P[i],P[j]].map(p=>p.map(v=>v*k))));
export const TETRA={P:[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]],E:[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]]};
const CUBE={P:[...Array(8)].map((_,i)=>[i&1?1:-1,i&2?1:-1,i&4?1:-1]),E:[...Array(8)].flatMap((_,i)=>[1,2,4].filter(b=>!(i&b)).map(b=>[i,i|b]))};
export const stand=(p)=>{ // turn a tetrahedron corner to the top
  const u=1/sqrt(3),n=[u,u,u],x=[1/sqrt(2),-1/sqrt(2),0],y=[n[1]*x[2]-n[2]*x[1],n[2]*x[0]-n[0]*x[2],n[0]*x[1]-n[1]*x[0]],d=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);return [d(p,x),d(p,y),d(p,n)];};
const LONG=sqrt(2)/2,EDGE=3*sqrt(2)/16; // half the long side, and where the creases meet the middle line, for a short side of 1
/** Concave tetrahedron, step 14: the whole 1 : √2 sheet on the six edge-to-centre triangles, using only creases of steps 2–7. */
const funnel=(()=>{
  const T=[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]].map(p=>p.map(v=>v*EDGE)),is=(p,a,b)=>hypot(abs(p[0])-a,abs(p[1])-b)<1e-6,m=(a,b)=>a.map((v,i)=>(v+b[i])/2);
  // The middle of a narrow triangle, laid in the plane of a corner's spoke and the edge V W.
  const flap=(V,W)=>V.map((v,i)=>{const w=W[i]/EDGE+v/EDGE/3;return sqrt(2)*(25*v/EDGE+7.5*w)/144;});
  const to=p=>{const [x,y]=p;
    if(is(p,EDGE,0)||is(p,LONG-EDGE,.5))return [0,0,0];if(is(p,0,.375))return T[y>0?0:1];if(is(p,LONG,.125))return T[x>0?2:3];
    if(is(p,0,0))return m(T[0],T[1]);if(is(p,LONG,.5))return m(T[2],T[3]);if(is(p,LONG,0))return flap(...x>0?[T[2],T[3]]:[T[3],T[2]]);if(is(p,0,.5))return flap(...y>0?[T[0],T[1]]:[T[1],T[0]]);
    throw Error('unexpected corner '+p);};
  const lines=[[1,1],[1,-1],[-1,1],[-1,-1]].flatMap(([sx,sy])=>{const G=[0,sy*.375],F=[sx*LONG,sy*.125],E=[sx*EDGE,0],H=[sx*(LONG-EDGE),sy*.5];return [[G,F],[G,E],[E,F],[G,H],[H,F]].map(([a,b])=>({a,b,k:'M'}));})
    .concat({a:[0,-.5],b:[0,.5],k:'M'},{a:[-LONG,0],b:[-EDGE,0],k:'V'},{a:[EDGE,0],b:[LONG,0],k:'V'});
  return {lines,to};
})();
export const tetrahedron=program({id:'concave-tetrahedron',title:'Regular tetrahedron with concave sides',jp:'じょうご型正４面体',pages:[38,39],group:'solids',paper:'A 1 : √2 rectangle, white side up',
  intro:'A solid whose faces are funnels: every face sinks to the common centre, and only the edges remain. The paper is folded white side up because its inside becomes the outside.',
  check:'In the 1 : √2 sheet the fold gives triangles with sides 0.459, 0.459 and 0.75. That is exactly the triangle between an edge and the centre of a regular tetrahedron (√6/4 : √6/4 : 1).'},s=>{
  const r=sqrt(2)/2,q=.5,O=[r/2,q/2],A=[0,0],B=[r,0],C=[r,q],D=[0,q],k=[[-r,-q],[r,-q],[r,q],[-r,q]];
  const a=bisector(A,O),c=bisector(C,O),E=meet(...a,A,B),G=meet(...a,A,D),F=meet(...c,B,C),H=meet(...c,D,C),lab=(p,t,off)=>({p,t,off});
  s.start(k,'Take a rectangle with sides 1 : √2, white side up.',{white:true})
   .fold([[-r,0],[r,0]],[0,-q],'Fold it in half.')
   .fold([[0,0],[0,q]],[-r,q/2],'Fold it in half again. The corner A is the centre of the sheet.',{labels:[lab(A,'A',[0,14])]})
   .crease([bisector(A,C),A],'Bring A to C and pinch only near the middle.',{labels:[lab(A,'A',[-8,12]),lab(C,'C',[8,-4])]})
   .crease([bisector(B,D),B],'Bring B to D and pinch again. The pinches cross at the centre O of the packet.',{labels:[lab(B,'B',[8,12]),lab(D,'D',[-8,-4]),{p:O,t:'O',dot:true}]})
   .folds([[a,A],[c,C]],'Bring A to O, then C to O. Leave B and D alone.',{labels:[lab(A,'A',[-8,12]),lab(C,'C',[8,-4]),lab(E,'E',[0,16]),lab(F,'F',[12,4]),lab(G,'G',[-12,4]),lab(H,'H',[0,-8])]})
   .fold([G,F],E,'Fold the lower half behind along GF. E lands on H.',{mountain:true,labels:[lab(G,'G',[-10,4]),lab(F,'F',[10,4]),lab(H,'H',[0,-8])]})
   .folds([[[H,G],D]],'Fold the corner D over along HG.');
  s.unfold('Open the sheet completely. All the creases for the skeleton are there.');
  const T=TETRA.P.map(stand),eye=[-.35,-1,.5];
  s.say('Fold the sheet in half with the centre A at the upper edge. The strong creases run from G to E, E′, F, F′, H and H′. Fold EF and E′F′, then lay F′H and FH′ on the creases beside them.')
   .draw([flat([[-1.5,.45],[-.95,.85],[-.45,.62],[0,.12]]),flat([[1.5,.45],[.95,.85],[.45,.62],[0,.12]]),flat([[-.5,.62],[.5,.62],[0,.1]],{up:false})],'The packet looks like a bird with two raised wings. G is at the bottom.',{white:true})
   .draw([flat3([[-1.4,0,.35],[0,-.55,0],[-.42,0,-.3]]),flat3([[1.4,0,.35],[0,-.55,0],[.42,0,-.3]]),flat3([[-1.4,0,.35],[0,.55,0],[-.42,0,-.3]]),flat3([[1.4,0,.35],[0,.55,0],[.42,0,-.3]]),flat3([[-.42,0,-.3],[0,-.55,0],[.42,0,-.3],[0,.55,0]])],'Open G so that G and G′ move apart. The bottom takes the shape of a boat.',{eye:[-.2,-1,.8]})
   .draw(hollow(T,TETRA.E.slice(0,5)),'Bend the two ends round towards each other. The corners J and K meet.',{eye,outline:k})
   .collapse(funnel.lines.map(l=>({...l,quiet:true})),'Join J and K and hold them with adhesive tape. Four sunken faces remain between six edges. Four narrow flaps from the sides of the sheet are left over.',{eye,root:[.05,.05],nest:p=>p,bloom:true,open:true,to:p=>stand(funnel.to(p))});
});

export const cube=program({id:'concave-cube',title:'Cube with concave sides',jp:'じょうご型正６面体',pages:[40],group:'solids',paper:'Exactly 1 : √2',
  intro:'Twelve edges, each joined to the centre by a triangle. The six faces are square funnels. The proportion 1 : √2 must be exact here.',
  check:'From the centre of a cube to a corner is √3/2 of the edge, so each triangle has sides √3 : √3 : 2.',
  caution:'The creases shown in step 8 cannot carry all twelve edges of the cube once each: they make three unbroken runs of four edges, and a cube needs at least four runs. Expect to add or move creases before step 11.'},s=>{
  const W=sqrt(2),r=W/2,k=[[-r,-.5],[r,-.5],[r,.5],[-r,.5]],O=[0,0],B=[r,0],C=[r,.5],A=[0,.5],Q=[r/2,.25],lab=(p,t,off)=>({p,t,off}),L=[lab(A,'A',[-8,-3]),lab(O,'O',[-8,12]),lab(B,'B',[9,12]),lab(C,'C',[9,-3])];
  s.start(k,'Take a sheet with sides exactly 1 : √2, white side up.',{white:true})
   .fold([[0,-.5],[0,.5]],[-r,0],'Fold it in half.')
   .fold([[0,0],[r,0]],[r/2,-.5],'Fold it in half again.')
   .crease([[bisector(A,B),A],[bisector(O,C),O]],'To find the centre Q of the packet, bring A to B and pinch near the middle, then O to C and pinch.',{show:2,labels:L})
   .crease([A,O,B,C].map(p=>[bisector(p,Q),p]),'Bring each corner to Q in turn and crease. These are the lines DE, FG, HJ and IK.',{show:4,labels:[...L,{p:Q,t:'Q',dot:true}]})
   .unfold('Open the sheet.')
   .crease([[[[-r,.25],[r,.25]],[0,.5]],[[[-r,-.25],[r,-.25]],[0,-.5]],[[[-r/2,-.5],[-r/2,.5]],[-r,0]],[[[r/2,-.5],[r/2,.5]],[r,0]]],'Bring all four edges to the middle lines and crease.',{show:4});
  const u=W/4,h=1/4,lines=[];
  for(let i=0;i<4;i++)for(let j=0;j<2;j++){const c=[-r+u*(i+.5),-.25+j*.5];for(const [x,y] of [[1,1],[1,-1]])lines.push({a:[c[0]-u/2*x,c[1]-h*y],b:c,k:'M'},{a:c,b:[c[0]+u/2*x,c[1]+h*y],k:'M'});}
  for(const y of [-.25,0,.25])lines.push({a:[-r,y],b:[r,y],k:'V'});
  s.lines(lines,'Renew the creases as shown: slanting mountains, level valleys. The narrow triangles between the rhombi fold behind and overlap.')
   .say('Fold the narrow triangles over one another. From the back, cut off the small double-hatched pieces that would hide the inside.')
   .draw([flat([[0,1],[-.95,.31],[0,0]]),flat([[0,1],[.95,.31],[0,0]]),flat([[-.95,.31],[-.6,-.8],[0,0]]),flat([[.95,.31],[.6,-.8],[0,0]]),flat([[-.6,-.8],[-.2,-.78],[0,0]]),flat([[.6,-.8],[.2,-.78],[0,0]])],'Fold the whole piece flat once. This makes the edges sharp before you assemble it.')
   .draw(hollow(CUBE.P,CUBE.E),'Open it into a cube and close the last edge. Every face sinks to the centre.',{eye:[-.45,-1,.55]});
});

export const octahedron=program({id:'concave-octahedron',title:'Regular octahedron with concave sides',jp:'じょうご型正８面体',pages:[41],group:'solids',paper:'A 1 : √2 rectangle, trimmed to 2 : 1',
  intro:'The simplest of the three. A strip of 4 × 2 squares with diagonals closes into eight sunken triangles. Three square frames cross at the centre.',
  check:'The closed form is computed: every triangle of the strip keeps its size, and all eight square centres meet at one point.'},s=>{
  const W=4,H=4/sqrt(2),lab=(p,t,off)=>({p,t,off});
  s.start(rect(W,H),'Take a sheet with sides 1 : √2.')
   .crease([[[W,0],[W-H,H]],[W,H]],'Lay the short side AF on the long side AA′. The crease AB runs at 45°.',{labels:[lab([W,0],'A',[9,12]),lab([W,H],'F',[9,-2]),lab([0,0],'A′',[-9,12]),lab([W-H,H],'B',[0,-8])]})
   .fold([[2,0],[2,H]],[0,1],'Fold in half along CD.',{labels:[lab([2,0],'C',[0,15]),lab([2,H],'D',[0,-8])]})
   .crease([[[2,2],[4,2]],[3,H]],'Fold down the top along GE, so that the end of the slanting crease lies on itself.',{labels:[lab([2,2],'E',[-9,4]),lab([4,2],'G',[9,4])]})
   .unfold('Open the sheet.')
   .lines([{a:[0,2],b:[W,2],k:'V'}],'Cut off the strip above the line GG′.',{labels:[lab([W,2],'✂',[13,5])]});
  const cs=[];for(let i=0;i<=4;i++){if(i&&i<4)cs.push({a:[i,0],b:[i,2],k:'M'});if(i<4)for(const y of [0,1]){cs.push({a:[i,y],b:[i+1,y+1],k:'V'},{a:[i+1,y],b:[i,y+1],k:'V'});}}
  cs.push({a:[0,1],b:[4,1],k:'M'});for(let i=0;i<4;i++)cs.push({a:[i+.5,1.5],b:[i+.5,2],k:'V'},{a:[i+.5,0],b:[i+.5,.5],k:'V'});
  s.fresh(sheet(rect(4,2)),'The trimmed strip: 4 × 2 squares.')
   .crease([[[1,0],[1,2]],[[3,0],[3,2]],[[2,0],[2,2]]].map(l=>[l,[l[0][0]<=2?0:4,1]]),'Crease the uprights.',{show:2})
   .crease([[[[0,0],[2,2]],[0,2]],[[[2,0],[4,2]],[4,0]],[[[2,0],[0,2]],[0,0]],[[[4,0],[2,2]],[4,2]],[[[1,0],[3,2]],[4,0]],[[[3,0],[1,2]],[0,0]]],'Bring corners to E and C as before to crease all the diagonals.',{show:2})
   .crease([[[0,1],[4,1]],[1,2]],'Crease the middle line. The coloured triangles along both edges will be folded in half.');
  const R=1/sqrt(2),E=i=>[...polar(R,90*i),0],N=[0,0,R],S=[0,0,-R],to=([x,y])=>{const i=Math.round(x),half=Math.abs(x-i)>.4;if(half){const u=polar(R/2,90*x);return Math.abs(y-2)<1e-6?[...u,R/2]:Math.abs(y)<1e-6?[...u,-R/2]:Math.abs(y-1)<1e-6?mid(E(Math.floor(x)),E(Math.ceil(x))):[0,0,0];}return Math.abs(y-2)<1e-6?N:Math.abs(y)<1e-6?S:E(i);};
  s.collapse(cs,'Fold the edge triangles over one another, always in the same direction. The four upper corners meet at one point, the four lower corners at another. Fix each point with tape.',{root:[.9,1.5],to,open:true,eye:[-.4,-1,.42],keepMarks:true});
});

const octa=(z,t,k=1)=>[...[0,1,2,3].flatMap(i=>{const a=[...polar(k,90*i+t),z],b=[...polar(k,90*i+90+t),z];return [flat3([[0,0,z],a,b]),flat3([[0,0,z],[0,0,z+k],a]),flat3([[0,0,z],a,[0,0,z-k]])];})];
export const complex=program({id:'skeleton-complex-4',title:'Skeleton complex (4)',jp:'貫入ジョウゴ型８面体',pages:[42],group:'solids',paper:'One square',
  intro:'Octahedra with sunken faces that grow through one another in a column, all from one square.'},s=>{
  const n=5,box=rect(n,n),row=[1,2,3,4].map(y=>[[[0,y],[n,y]],y<3?[1,0]:[1,n]]);
  s.start(box,'Take a square.')
   .crease(row,'Divide the height into five equal parts by the convergent method.',{show:2})
   .crease([[[[0,0],[n,n]],[0,n]],[[[0,n],[n,0]],[n,n]]],'Crease both diagonals.',{show:2})
   .crease([1,2,3,4].flatMap(k=>[[[[k,0],[n,n-k]],[n,0]],[[[0,k],[n-k,n]],[0,n]]]),'Bring the corners to one mark after another to add slanting lines in one direction.',{show:2})
   .crease([1,2,3,4].flatMap(k=>[[[[k,n],[n,k]],[n,n]],[[[0,n-k],[n-k,0]],[0,0]]]),'Add the slanting lines in the other direction as well.',{show:2})
   .rotate(90,'Turn the sheet a quarter turn.')
   .rotate(-90,'And back: the pattern looks the same both ways.')
   .lines([.5,1.5,2.5,3.5,4.5].map(x=>({a:[x,0],b:[x,n],k:'V'})),'Crease uprights through the crossings of the slanting lines, half-way between the corners of the grid.');
  const col=k=>[...Array(k)].flatMap((_,i)=>octa(i*1,i%2?45:0,1));
  s.draw(octa(0,0),'Hold the paper on both sides and bend it round. The mountains and valleys fall into place almost by themselves.',{eye:[-.4,-1,.45]})
   .draw(col(3),'Go on bending until the two side edges overlap. The octahedra stand inside one another, each turned against the next.',{eye:[-.4,-1,.45]})
   .draw(col(4),'Slide the edges together. The column is complete.',{eye:[-.4,-1,.45]});
});

const fmt=v=>v.toFixed(6);
export const theory=program({id:'skeletons',title:'About skeletons',jp:'スケルトン(n)について',pages:[43],group:'solids',paper:'Depends on the number of sides',
  intro:'A skeleton (n) is a tower of n-sided wheels joined by struts. This page tells you how to divide the paper for any n.',
  check:'Take one of the 2(n + 1) columns as the unit. Then B = tan(90°(n − 2)/n), C = tan(180°/n) and A = 2B + C. The table is computed; it agrees with the booklet for n = 3 to 6 and 8. For n = 7 the booklet has A = 4.634618, B = 2.076521, C = 0.481575.',
  table:{caption:'Heights for n = 3 to 8, in column widths',head:['n','90°(n−2)/n','180°/n','B','C','A'],rows:[3,4,5,6,7,8].map(n=>{const {B,C,A}=BCA(n);return [n,(90*(n-2)/n).toFixed(1)+'°',(180/n).toFixed(1)+'°',fmt(B),fmt(C),fmt(A)].map(String);})}},s=>{
  const n=6,{B,C,A}=BCA(n),k=skeleton(n,{low:0,levels:1}),W=14;
  s.start(rect(W,A),'Example: n = 6. Divide the width into 2(n + 1) = 14 equal parts by the convergent method. One part is the unit.')
   .lines([...Array(13)].map((_,i)=>({a:[i+1,0],b:[i+1,A],k:'M'})),'Crease the uprights.')
   .lines([{a:[0,B],b:[W,B],k:'V'},{a:[0,B+C],b:[W,B+C],k:'V'}],'Mark the heights B, C and B on the side. Their sum A is the height of one storey.',{labels:[{p:[W,B/2],t:'B',off:[12,4]},{p:[W,B+C/2],t:'C',off:[12,4]},{p:[W,A-B/2],t:'B',off:[12,4]}]})
   .lines(k.lines.filter(l=>l.k!=='F'),'Join the marks with slanting creases. The triangles of height B make the wheels; the kites between them make the struts.');
  s.collapse(k.lines,'Bend the sheet round until the first two columns lie over the last two. The triangles close into two wheels with six struts.',{root:[1,.4],to:k.to,open:true,eye:[-.4,-1,.42],keepMarks:true});
  const base=facesOf(s.state).map(f=>({...f,at:f.at.map(p=>p.map(v=>v*.62))})),z=.62*1/cos(Math.PI/6);
  s.draw([...base,...lathe(6,[[1.24,z],[1.3,z+1.9]],{cap:false})],'Use: leave the upper part of the sheet unfolded and it becomes a cup on a skeleton foot.',{eye:[-.4,-1,.42]})
   .draw([...base,...lathe(5,[[.05,z],[.05,z+1.4]]),...flowers.sakura().map(f=>({...f,at:f.at.map(p=>[p[0]*.8,-.1-(f.up?.02:.05),z+1.75+p[1]*.8])}))],'Or use it as a stand for a flower.',{eye:[-.25,-1,.25]});
});

const skel=(n,o)=>program({id:'skeleton-'+n,title:`Skeleton (${n})`,jp:`スケルトン(${n})`,pages:[n<6?44:45],group:'solids',paper:n===4?'One square':'A 1 : 2 rectangle',intro:o.intro,
  check:`The closed form is computed from B = ${BCA(n).B.toFixed(3)}, C = ${BCA(n).C.toFixed(3)}, A = ${BCA(n).A.toFixed(3)} column widths (page 43); every triangle keeps its size.`},s=>{
  const W=2*(n+1),H=n===4?W:W/2,k=skeleton(n,o.cut),h=k.sheet[2][1]-k.sheet[0][1],low=k.sheet[0][1],rest=H-h,{A,B}=k;
  s.start(rect(W,H),n===4?'Take a square.':'Take a rectangle twice as long as it is wide.');
  if(n===4)s.crease([2,4,6,8].map(x=>[[[x,0],[x,H]],x<5?[0,1]:[W,1]]),'Divide the width into five by the convergent method, then halve every part: ten columns.',{show:2})
      .crease([[[[0,0],[W,H]],[0,H]],[[[W,0],[0,H]],[0,0]]],'Crease the diagonals. Bring the corner to each mark on the diagonal in turn.',{show:2})
      .lines([...Array(9)].flatMap((_,i)=>{const d=2*i-8;return [{a:[0,d],b:[W,W+d],k:'F'},{a:[0,W+d],b:[W,d],k:'F'}];}),'The result is a lattice of slanting lines.');
  else s.crease([...Array(W-1)].map((_,i)=>[[[i+1,0],[i+1,H]],i+1<=W/2?[0,1]:[W,1]]),`Divide the long side into ${W} equal parts by the convergent method.`,{show:2})
      .crease([[[0,0],[W,W/R3]],[0,H]],o.angle);
  if(rest>.05)s.lines(o.levels({A,B,H,h}).map(y=>({a:[0,y],b:[W,y],k:'M'})),o.mark).fold([[0,h],[W,h]],[1,H],'Fold the spare strip at the top behind.',{mountain:true});
  const shift=l=>({...l,a:[l.a[0],l.a[1]-low],b:[l.b[0],l.b[1]-low]});
  const to=([x,y])=>k.to([x,y+low]);
  s.fresh(sheet(rect(W,h)),'The working creases. Level mountains carry the wheels, the slanting valleys close them, and the short uprights are the struts.',{lines:k.lines.map(shift).filter(l=>l.k!=='F')})
   .collapse(k.lines.map(shift),`Bend the sheet round and let the last two columns slide over the first two. ${o.done}`,{root:[1,(Math.ceil(low/A)*A-low)+.2],to,open:true,eye:[-.4,-1,.42],keepMarks:true});
});
export const sk3=skel(3,{cut:{low:0,levels:1},intro:'The smallest skeleton: two triangles joined by three tall struts.',angle:'Fold a 30° line from the lower corner. It meets the uprights at the heights you need.',levels:({A})=>[A*.2,A*.8,A],mark:'Crease level lines where the 30° line crosses the first and fourth uprights. They set the heights B, C and B.',done:'Two triangular wheels stand one above the other.'});
export const sk4=skel(4,{cut:{low:-1.5,high:8.5},intro:'With four sides all the angles are 45°, so a plain square grid is enough. One square gives a tower of several storeys.',levels:()=>[],mark:'',angle:'',done:'Square wheels alternate in direction all the way up the tower.'});
export const sk5=skel(5,{cut:{low:-BCA(5).B,high:BCA(5).A},intro:'Five sides from twelve columns.',angle:'Fold a 30° line to transfer the heights, and halve the sheet crosswise.',levels:({A,B})=>[B,2*B,A,A+B],mark:'Mark the level lines from the crossings. The first height is B = 1.376 columns.',done:'The lower wheel has sloping triangles on both sides; the upper wheel closes the top.'});
export const sk6=skel(6,{cut:{low:-BCA(6).B,high:BCA(6).A},intro:'Six sides from fourteen columns. Here the 30° line gives every height exactly.',angle:'Fold a 30° line from the lower corner. After three columns it has risen √3 = B; after one more, C = 1/√3 has been added.',levels:({A,B})=>[B,2*B,A,A+B],mark:'Take the heights from the crossings at three, four and seven columns, and crease the level lines.',done:'The hexagonal wheels are nearly closed discs.'});
export const sk7=skel(7,{cut:{low:-BCA(7).B,high:BCA(7).A},intro:'Seven sides from sixteen columns. The booklet uses the round figure 2.1 for the height B.',angle:'Fold a 30° line from the lower corner as a guide.',levels:({A,B})=>[B,2*B,A,A+B],mark:'Set off about 2.1 columns three times and crease level lines.',done:'The wheels are flatter still; the struts are short.'});
export default [tumbling,convergent,tetrahedron,cube,octahedron,complex,theory,sk3,sk4,sk5,sk6,sk7];
