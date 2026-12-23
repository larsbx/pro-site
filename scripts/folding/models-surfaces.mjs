// Booklet pages 26–30, 32 and 33: tilings, solids on a plane, turning pictures.
import {program} from './program.mjs';
import {twist,rect,sheet,flat,flat3,around,place,polar,lathe,triGrid,ngon,add,sub,mid,rad,sqrt,cos,sin} from './lib.mjs';
import {contains} from './kernel.mjs';

const R3=sqrt(3);
const extend=(t,L)=>t.lines.map(l=>t.inner.some(p=>Math.hypot(p[0]-l.b[0],p[1]-l.b[1])<1e-9)?l:{...l,b:l.b.map((v,i)=>l.a[i]+(v-l.a[i])*L)});
const boxed=(w,h)=>[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]];

export const practice=program({id:'weave-practice',title:'Weave practice',jp:'平織り（網代）の練習',pages:[26],group:'surfaces',paper:'One square',
  intro:'One hexagon twist in the middle of a square, with its six pleats running out to the edges. It is the building block of the woven surface on the next page.'},s=>{
  const W=7;
  s.start(boxed(W,W),'Take a square.')
   .fold([[-W/2,0],[W/2,0]],[0,-1],'Fold it in half.')
   .crease([[[-W/2,W/4],[W/2,W/4]],[0,W/2]],'Fold it in half again and open.')
   .crease([[[-W/2,W/2],[-W/2+W/2/R3,0]],[-W/2,0]],'Hold the upper corner and bring the lower corner onto the middle line. The crease makes 60° with the edge.')
   .crease([1,2].map(k=>{const a=W/2/R3,o=k%2;return [[[-W/2+k*a,o?0:W/2],[-W/2+(k+1)*a,o?W/2:0]],[-W/2,W/4]];}),'Turn the strip over and over along these slants, creasing each time. A zigzag of equal triangles runs along the strip.',{show:2})
   .unfold('Open the sheet.');
  s.lines(triGrid(W,W,1).map(l=>({a:sub(l.a,[W/2,W/2]),b:sub(l.b,[W/2,W/2]),k:'F'})),'Fill in the triangular grid, seven triangles along each side.')
   .over('Turn over.');
  const t=twist(6,1/2,{R:2}),lines=extend(t,9);
  s.fresh(sheet(boxed(W,W)),'Mark a hexagon in the middle, one triangle on a side, and a pleat one triangle wide from each corner to the edge.',{lines})
   .collapse(lines,'Fold all six pleats the same way round and twist the centre flat.',{root:[0,0]});
  s.say('Look at one pleat. Its loose end can be folded over twice, so that it holds the next one.')
   .over('Turn over. From this side the six pleats meet in a point: the start of a pattern of rhombi.');
});

/** The p6 weave: hexagon twists joined by pleats of length L through triangle twists. */
export function weave(L=2,W=7.6,H=8.6){
  const B=ngon(6),dir=k=>polar(1,60*k),out=[],P=k=>add(B[k],dir(k).map(v=>v*L)),Q=k=>add(B[(k+5)%6],dir(k).map(v=>v*(L+2)));
  const seen=new Set(),key=(a,b)=>[a,b].map(p=>p.map(v=>Math.round(v*1e4)).join()).sort().join('|'),push=l=>{const q=key(l.a,l.b);if(!seen.has(q)){seen.add(q);out.push(l);}};
  const base=[];for(let k=0;k<6;k++)base.push({a:B[k],b:B[(k+1)%6],k:'M'},{a:B[k],b:P(k),k:'M'},{a:B[(k+5)%6],b:Q(k),k:'V'},{a:P(k),b:Q(k),k:'U'});
  // Centre of the triangle on the end of pleat 0, and the lattice it generates.
  const c=mid(P(0),Q(0)),e=sub(P(0),Q(0)),n=[e[1],-e[0]],s=(n[0]*dir(0)[0]+n[1]*dir(0)[1])>0?1:-1,tc=add(c,n.map(v=>v*s*R3/6));
  const spin=(p,d,o)=>{const q=sub(p,o),x=cos(rad(d)),y=sin(rad(d));return [o[0]+q[0]*x-q[1]*y,o[1]+q[0]*y+q[1]*x];};
  const A=spin([0,0],120,tc),centres=[];for(let i=-3;i<4;i++)for(let j=-3;j<4;j++)centres.push(add(A.map(v=>v*i),spin(A,60,[0,0]).map(v=>v*j)));
  for(const o of centres)for(const l of base)push({a:add(l.a,o),b:add(l.b,o),k:l.k});
  return {lines:out,box:boxed(W,H),tc,A};
}
export const plain=program({id:'plain-weave',title:'Plain weave',jp:'平織り（網代）',pages:[27],group:'surfaces',paper:'A sheet of B5 or A4',
  intro:'Hexagon twists and triangle twists share their pleats, and the whole sheet folds flat at once. The front looks like wickerwork; the back shows a tiling of rhombi.',
  check:'The complete sheet is folded exactly, with every layer accounted for.'},s=>{
  const w=weave(1,8,8.4),dots=triGrid(8,8.4,.5).map(l=>({a:sub(l.a,[4,4.2]),b:sub(l.b,[4,4.2]),k:'F',w:1}));
  s.start(w.box,'Take a sheet of writing paper.')
   .lines(dots,'Cover it with a fine triangular grid, as in the practice piece.')
   .lines(w.lines.map(l=>({...l,k:l.k==='U'?'M':l.k})),'Choose the working creases: hexagons, triangles, and the pleats that join them.')
   .say('At a hexagon the six pleats turn one way round. Pinch them first, without flattening.',{labels:[{p:[0,0],t:'↻',off:[0,6]}]})
   .say('At each triangle the three pleats turn the opposite way.',{labels:[{p:w.tc,t:'↺',off:[0,6]}]});
  s.collapse(w.lines,'Work outwards from one hexagon and let all the twists close together.',{root:[0,0],open:true,rounds:120})
   .over('Turn over. The back shows rhombi in groups of six.');
});

const cross=(c,k='M')=>{const q=[[-.5,-1.5],[.5,-1.5],[.5,-.5],[1.5,-.5],[1.5,.5],[.5,.5],[.5,1.5],[-.5,1.5],[-.5,.5],[-1.5,.5],[-1.5,-.5],[-.5,-.5]].map(p=>add(p,c));
  return [...[0,3,6,9].map(i=>({a:q[i],b:q[i+1],k:'V'})),...[[2,5],[5,8],[8,11],[11,2]].map(([i,j])=>({a:q[i],b:q[j],k})),...[[1,2],[2,3],[4,5],[5,6],[7,8],[8,9],[10,11],[11,0]].map(([i,j])=>({a:q[i],b:q[j],k:'M'}))];};
const cube=(c,a=1,turn=45,h=1)=>lathe(4,[[a/sqrt(2),0],[a/sqrt(2),h]],{turn,c});
const tetra=(c,a=1,turn=0)=>lathe(3,[[a/R3,0],[0,a*sqrt(2/3)]],{turn,c});
export const plane=program({id:'solids-on-a-plane',title:'Solids on a plane',jp:'平面上の立体',pages:[28],group:'surfaces',paper:'A rectangle for each version',
  intro:'If the pleats of a tiling are drawn in further, the twist rises out of the paper. Cubes or tetrahedra then stand on a flat sheet.'},s=>{
  const d=6,C=[[-d,-d/4],[0,-d/4],[d,-d/4],[-d/2,d/4],[d/2,d/4],[-1.5*d,d/4],[1.5*d,d/4]],W=13,H=7,box=boxed(W,H),inside=l=>[l.a,l.b].some(p=>contains(box,p));
  const link=(a,b)=>{const u=sub(b,a),sx=Math.sign(u[0]),sy=Math.sign(u[1]),f=(p,q)=>({a:add(a,[p[0]*sx,p[1]*sy]),b:add(b,[-q[0]*sx,-q[1]*sy])});return [{...f([.5,.5],[.5,.5]),k:'M'},{...f([1.5,.5],[.5,1.5]),k:'V'},{...f([.5,1.5],[1.5,.5]),k:'V'}];};
  const links=[[0,3],[1,3],[1,4],[2,4],[0,5],[2,6]].flatMap(([i,j])=>link(C[i],C[j]));
  s.start(box,'Cubes. Take a rectangle and crease a square grid with its diagonals.')
   .lines([...C.flatMap(c=>cross(c)),...links].filter(inside),'Mark a cross of five squares for each cube: one top and four sides. Join neighbouring crosses with diagonal pleats.')
   .draw([flat3([[-3.2,-2.3,0],[3.2,-2.3,0],[3.2,2.3,0],[-3.2,2.3,0]]),...cube([0,0],1.1,45),...around(4,[[.7,.0,.02],[2.4,-.5,.02],[2.4,.1,.02],[.7,.3,.02]].map(p=>p),{up:false},45)],'Bring the four sides of one cross down. The top square rises and turns as the four pleats beside it close.',{eye:[-.45,-1,1]});
  const grid=[[-2.4,-1.4],[0,-1.4],[2.4,-1.4],[-2.4,1.2],[0,1.2],[2.4,1.2]];
  s.draw([flat3([[-3.7,-2.6,0],[3.7,-2.6,0],[3.7,2.5,0],[-3.7,2.5,0]]),...grid.flatMap(c=>cube(c,.85,70,.85)),...[[-1.2,-1.4],[1.2,1.2]].map(([x,y])=>flat3([[x-.75,y-.12,.01],[x+.75,y-.12,.01],[x+.75,y+.12,.01],[x-.75,y+.12,.01]],{up:false})),...[-2.4,0,2.4].map(x=>flat3([[x-.12,-.85,.01],[x+.12,-.85,.01],[x+.12,.7,.01],[x-.12,.7,.01]],{up:false}))],'Work across the sheet. The cubes stand in rows on a flat ground, joined by pleats.',{eye:[-.45,-1,.95]});
  const hx=(i,j)=>[i*3.9+(j%2?1.95:0)-3.9,j*3.38-3.38],T=[];for(let j=0;j<3;j++)for(let i=0;i<3;i++){const c=hx(i,j);T.push(add(c,[0,1.1]),add(c,[0,-1.1]));}
  const tri=(c,t)=>{const o=ngon(3,.95,t,c),m=o.map((p,i)=>mid(p,o[(i+1)%3]));return [...o.map((p,i)=>({a:p,b:o[(i+1)%3],k:'V'})),...m.map((p,i)=>({a:p,b:m[(i+1)%3],k:'M'}))];};
  s.fresh(sheet(boxed(11,8)),'Tetrahedra. Here the pattern is a honeycomb. Every corner of the honeycomb carries a triangle, and a pleat runs along every side.',{lines:T.flatMap((c,i)=>[...tri(c,i%2?-90:90),...[0,1,2].flatMap(k=>{const u=polar(1,(i%2?-90:90)+120*k+60),n=[-u[1],u[0]];return [-.42,0,.42].map((o,q)=>({a:[c[0]+u[0]*.48+n[0]*o,c[1]+u[1]*.48+n[1]*o],b:[c[0]+u[0]*1.65+n[0]*o,c[1]+u[1]*1.65+n[1]*o],k:q===1?'M':'V'}));})])})
   .draw([flat3([[-2.4,-2,0],[2.4,-2,0],[2.4,2,0],[-2.4,2,0]]),...tetra([0,0],1.5,90),...around(3,[[.45,.0,.02],[2,-.3,.02],[2,.15,.02],[.5,.42,.02]],{up:false},30)],'Close the three pleats round a triangle. Three small faces lean together over it: a tetrahedron stands on the sheet.',{eye:[-.35,-1,1]})
   .draw([flat3([[-3.8,-2.7,0],[3.8,-2.7,0],[3.8,2.7,0],[-3.8,2.7,0]]),...[[-2.5,-1.6],[0,-1.6],[2.5,-1.6],[-1.25,.1],[1.25,.1],[-2.5,1.7],[0,1.7],[2.5,1.7]].flatMap((c,i)=>tetra(c,1.35,105)),...[[-1.25,-1.6],[1.25,-1.6],[-1.25,1.7],[1.25,1.7],[0,.1]].map(([x,y])=>flat3([[x-.75,y-.1,.01],[x+.75,y-.1,.01],[x+.75,y+.1,.01],[x-.75,y+.1,.01]],{up:false}))],'Repeat over the sheet: tetrahedra at the corners of a honeycomb of hexagonal plains.',{eye:[-.35,-1,.95]});
});

const skirt=(r0=1,r1=2.15)=>[...around(6,[[r0*.7,-.5,0],[r1*.8,-.75,0],[r1,.1,.05],[r0,.35,.03]]),...around(6,[[r0,.0,.05],[r1,.1,.06],[r1*.82,.62,.02],[r0*.8,.6,.02]],{up:false})];
export const tank=program({id:'oil-tank',title:'Oil tank',jp:'石油タンク',pages:[29],group:'surfaces',paper:'A regular hexagon, colour side up',
  intro:'A hexagonal twist that is left standing as a tower. The same creases give a low tank, a faceted one, a spire and a crater.'},s=>{
  const R=3.2,h=R*R3/2,rows=(ys)=>[0,1,2,3,4,5].flatMap(k=>ys.map(y=>{const u=polar(1,60*k-90),t=[-u[1],u[0]];return [[[u[0]*y-t[0],u[1]*y-t[1]],[u[0]*y+t[0],u[1]*y+t[1]]],u.map(v=>v*R*.8)];}));
  const eye=[-.4,-1,.62];
  s.fresh(sheet(ngon(6,R),{white:true}),'Take a regular hexagon, plain side up.')
   .crease([0,1,2].map(k=>[[[0,0],polar(1,60*k)],polar(1,60*k+90)]),'Crease the three diagonals.')
   .crease([0,1,2,3,4,5].map(k=>[[polar(R,60*k),polar(R,60*k+120)],polar(R,60*k+60)]),'Join every corner to the next but one. The creases form a six-pointed star. Repeat on all sides.',{show:2})
   .over('Turn over.')
   .crease(rows([h/3,h*2/3]),'Bring the edges to the marked crossings and open. Work round all six sides, then turn the coloured side up.');
  const a=.62,top=ngon(6,a),hh=1.05,L=[];
  for(let k=0;k<6;k++){const u=polar(1,60*k+30),p=top[k],q=top[(k+1)%6],e=x=>[x[0]+u[0]*hh,x[1]+u[1]*hh],f=x=>[x[0]+u[0]*3,x[1]+u[1]*3];
    L.push({a:p,b:q,k:'M'},{a:p,b:e(p),k:'M'},{a:q,b:e(q),k:'M'},{a:e(p),b:e(q),k:'V'},{a:p,b:polar(R,60*k),k:'V'},{a:e(p),b:f(p),k:'M'},{a:e(q),b:f(q),k:'V'},{a:mid(p,q).map((v,i)=>v+u[i]*hh),b:mid(p,q).map((v,i)=>v+u[i]*3),k:'V'});}
  s.fresh(sheet(ngon(6,R)),'Mark the tank: a small hexagon for the lid, six squares for the wall, and pleats from the wall to the edge.',{lines:L})
   .draw([...skirt(),...lathe(6,[[.95,0],[.95,1.5]])],'Stand the walls up and twist the pleats round the foot. A six-sided tank rises from the sheet.',{eye})
   .draw([...skirt(),...lathe(6,[[1.05,0],[1.1,.6]])],'Low tank: press the lid down while the pleats are loose. The wall becomes lower and the lid wider.',{eye});
  s.fresh(sheet(ngon(6,1)),'Faceted tank: crease the triangles of the centre as well, so that every square of the wall is divided.',{lines:triGrid(2,2,.25).map(l=>({a:sub(l.a,[1,sqrt(3)/2]),b:sub(l.b,[1,sqrt(3)/2]),k:'F'})).concat(ngon(6,.5).map((p,i,A)=>({a:p,b:A[(i+1)%6],k:'M'})),ngon(6,.25).map((p,i,A)=>({a:p,b:A[(i+1)%6],k:'V'})))})
   .draw([...skirt(),...lathe(6,[[1,0],[1.12,.5],[.8,1]],{step:30})],'Twist as before. The wall folds into a belt of triangles.',{eye})
   .draw([...skirt(),...lathe(12,[[.85,0],[.72,.4],[0,1.9]])],'Pull the middle of the lid up to a point: a spire.',{eye})
   .draw([...skirt(),...lathe(6,[[1.25,0],[1.1,.62],[.72,.62],[.5,.2]])],'Or push the lid down into the tank: a crater.',{eye});
});

export const garden=program({id:'garden-stones',title:'Garden stepping stones',jp:'庭の腰掛け石',pages:[30],group:'surfaces',paper:'A large rectangle',
  intro:'Several faceted tanks on one sheet, joined by the pleats of a tiling. Fujimoto sees seats of stone in a garden.'},s=>{
  const W=12,H=8.2,box=boxed(W,H),grid=triGrid(W,H,.6).map(l=>({a:sub(l.a,[W/2,H/2]),b:sub(l.b,[W/2,H/2]),k:'F',w:.9})),d=4.2;
  const C=[[0,0],...[0,1,2,3,4,5].map(k=>polar(d,60*k))],mids=[0,1,2,3,4,5].map(k=>polar(d/R3,60*k+30));
  const st=C.flatMap(c=>[...ngon(6,.6,0,c).map((p,i,A)=>({a:p,b:A[(i+1)%6],k:'M'})),...ngon(6,1.04,30,c).map((p,i,A)=>({a:p,b:A[(i+1)%6],k:'V'})),...ngon(6,.6,0,c).flatMap((p,i)=>[-1,1].map(q=>({a:p,b:ngon(6,1.04,30,c)[(i+(q<0?5:0))%6],k:'M'})))]);
  const pl=C.flatMap(c=>mids.concat(C.slice(1).flatMap(k=>mids.map(m=>add(m,k)))).filter(m=>{const v=Math.hypot(...sub(m,c));return v>.1&&v<d/R3+.01;}).flatMap(m=>{const u=sub(m,c),l=Math.hypot(...u),e=u.map(v=>v/l),n=[-e[1],e[0]];return [-.3,.3].map((o,i)=>({a:[c[0]+e[0]*1.05+n[0]*o,c[1]+e[1]*1.05+n[1]*o],b:[m[0]-e[0]*.35+n[0]*o,m[1]-e[1]*.35+n[1]*o],k:i?'V':'M'}));}));
  const uniq=l=>l.filter((x,i)=>l.findIndex(y=>Math.hypot(...sub(x.a,y.a))<1e-6&&Math.hypot(...sub(x.b,y.b))<1e-6)===i);
  s.start(box,'Take a large rectangle. Strong paper helps.')
   .lines(grid,'Cover the sheet with a triangular grid in both hands: valley on one side, mountain on the other.')
   .lines(uniq(st).filter(l=>contains(box,mid(l.a,l.b))),'Mark a stone wherever a hexagon of the pattern is to stand: a six-sided top and a belt of triangles.')
   .lines(uniq(pl).filter(l=>contains(box,mid(l.a,l.b))),'Join the stones with pleats. Three pleats meet in a small triangle twist between every three stones.');
  const stone=c=>lathe(6,[[.62,0],[.78,.36],[.55,.72]],{step:30,c}),ground=flat3(boxed(7.6,5.6).map(p=>[...p,0])),D=2.3,Q=[[0,0],...[0,1,2,3,4,5].map(k=>polar(D,60*k))];
  const paths=o=>Q.flatMap(c=>[0,1,2,3,4,5].map(k=>{const u=polar(1,60*k+30),n=[-u[1],u[0]],m=add(c,u.map(v=>v*D/R3));return Math.abs(m[0])<3.7&&Math.abs(m[1])<2.7?flat3([[c[0]+u[0]*.7+n[0]*.07,c[1]+u[1]*.7+n[1]*.07,.01],[m[0]+n[0]*.07,m[1]+n[1]*.07,.01],[m[0]-n[0]*.07,m[1]-n[1]*.07,.01],[c[0]+u[0]*.7-n[0]*.07,c[1]+u[1]*.7-n[1]*.07,.01]],o):null;}).filter(Boolean));
  s.draw([ground,...paths({up:false}),...Q.map(c=>flat3(ngon(6,.62,0,c).map(p=>[...p,.02])))],'Collapse the pattern from the middle outwards. Seen from above, the folded sheet is a net of pleats with a star at every stone.',{eye:[-.01,-.05,1]})
   .draw([ground,...paths({up:false}),...Q.flatMap(stone)],'Push every stone up from below. The faceted seats stand on their garden.',{eye:[-.35,-1,.75]});
});

/** A square twist whose pleats run along the sheet: centre c, half diagonal d, hand k = ±1. */
function quarterTwist(k,{c=[0,0],d=.5,reach=[9,9,9,9]}={}){
  const at=([x,y],t)=>{const [p,q]=[[x,y],[-y,x],[-x,-y],[y,-x]][t];return [c[0]+k*p,c[1]+q];};
  return [0,1,2,3].flatMap(t=>[{a:at([0,d],t),b:at([-d,0],t),k:'M'},{a:at([0,d],t),b:at([0,reach[t]],t),k:'M'},{a:at([-d,0],t),b:at([-d,reach[t]],t),k:'V'}]);
}
export const upside=program({id:'upside-down-picture',title:'The picture that turns upside down',jp:'図がさかさまになる',pages:[32],group:'surfaces',paper:'One rectangle, or a square',
  intro:'“Oh! How strange! The picture turns upside down!” Fold four pleats one way and the picture in the middle lies on its side. Fold the same pleats the other way and it has turned through half a circle. The outside of the sheet does not move.',
  check:'The two folded forms differ by exactly 180° at the centre, and the four corners of the sheet lie in the same places.'},s=>{
  const W=4.4,H=3,d=.5,box=boxed(W,H);
  s.start(box,'Take a rectangular sheet.')
   .fold([[0,-H/2],[0,H/2]],[W/2,0],'Fold it in half.')
   .crease([[[-W/2,0],[0,0]],[-1,-1]],'Crease the middle line across and open.')
   .crease([[[[-W/2,d],[0,d]],[-1,1]],[[[-W/2,-d],[0,-d]],[-1,-1]]],'Crease a line above and below it, at the width you want for the pleats.',{show:2})
   .crease([[[-d,-H/2],[-d,H/2]],[-W/2,0]],'Make an upright crease at the same distance from the folded edge.')
   .crease([[[0,d],[-d,0]],[0,1]],'Fold the small square at the folded edge on its diagonal, to mark the slanting sides of the middle square.')
   .unfold('Open the sheet. A square stands on its corner in the middle.');
  const A=quarterTwist(1),B=quarterTwist(-1),eyes=[[-.12,.1],[.12,.1]].flatMap(([x,y])=>[{a:[x-.04,y],b:[x+.04,y],k:'F'},{a:[x,y-.04],b:[x,y+.04],k:'F'}]),face=[...ngon(12,.27).map((p,i,q)=>({a:p,b:q[(i+1)%12],k:'F'})),...eyes,{a:[-.12,-.1],b:[0,-.15],k:'F'},{a:[0,-.15],b:[.12,-.1],k:'F'},{a:[0,.27],b:[.06,.34],k:'F'}];
  const plainSheet={...sheet(box),marks:face},root=[W/2-.1,H/2-.1];
  s.fresh(plainSheet,'The working creases. Each side of the middle square sends one pleat to the edge of the sheet. Draw a face in the middle.',{lines:A})
   .collapse(A,'Fold the left and right parts first, then swing the upper and lower layers over. The last pleat tucks under the first. The face lies on its side.',{root,keepMarks:true});
  const ar=(x,y,u,v)=>({arrows:[{from:[x,y],to:[u,v],k:'V'}]});
  s.say('How to play. Lift the pleat on the right and swing it upwards.',ar(1.1,-.1,1.1,.7))
   .say('Swing the next pleat, at the bottom, to the right.',ar(.1,-.9,.9,-.9))
   .say('Swing the left pleat down.',ar(-.8,.5,-.8,-.3))
   .say('Swing the top pleat to the left, and lift the first one again so that the last can slip under it.',ar(.6,.9,-.2,.9))
   .unfold('In the animation the sheet is simply opened between the two forms.')
   .set(plainSheet).collapse(B,'All four pleats now lie the other way. The face has turned upside down.',{root,keepMarks:true});
  const X=1.05,two=[...quarterTwist(1,{c:[-X,0],reach:[9,9,9,X]}),...quarterTwist(-1,{c:[X,0],reach:[9,9,9,X]})],b2=boxed(5,H);
  s.fresh(sheet(b2),'Once you have the knack, make two on one sheet. Neighbouring squares turn in opposite directions and share a pleat.',{lines:two})
   .collapse(two,'Fold both at once. With many squares this becomes the pattern folding (模様折り) of the later pages. Hold a finished pattern up to the light: that is another surprise.',{root:[2.4,H/2-.1]});
});

export const rotation=program({id:'rotation',title:'Rotation',jp:'回転',pages:[33],group:'surfaces',paper:'One square',
  intro:'Four squares on one sheet, joined by box pleats. Pull and push the sheet and all four turn together.'},s=>{
  const W=8,box=boxed(W,W),g=[];for(let i=1;i<8;i++)g.push([[[i-4,-4],[i-4,4]],i<5?[-4,0]:[4,0]],[[[-4,i-4],[4,i-4]],i<5?[0,-4]:[0,4]]);
  const sq=[[-2,-2],[2,-2],[2,2],[-2,2]];
  s.start(box,'Take a square.')
   .crease(g,'Fold the sheet into eighths both ways: a grid of 64 squares.',{show:2})
   .crease([...[-4,0,4].map(c=>[[[-4,-4+c],[4,4+c]],[-4,4]]),...[-4,0,4].map(c=>[[[-4,4+c],[4,-4+c]],[4,4]])],'Add diagonal valleys through the grid.',{show:2});
  const L=sq.flatMap(c=>{const b=ngon(4,sqrt(2),45,c);return b.map((p,i)=>({a:p,b:b[(i+1)%4],k:'M'}));});
  const pleat=[-1,1].flatMap(y=>[[-4,-3],[-1,1],[3,4]].flatMap(([a,b])=>[{a:[a,y*3],b:[b,y*3],k:'M'},{a:[a,y*1],b:[b,y*1],k:'M'},{a:[a,y*2],b:[b,y*2],k:'V'}])),tr=pleat.map(l=>({a:[l.a[1],l.a[0]],b:[l.b[1],l.b[0]],k:l.k}));
  const spinners=t=>sq.map((c,i)=>flat(ngon(4,1.02,45+(i%2?-t:t),c.map(v=>v*.62))));
  const base=k=>[flat(boxed(W*k,W*k)),...[-1,1].flatMap(q=>[flat([[-W*k/2,q*1.24-.22],[W*k/2,q*1.24-.22],[W*k/2,q*1.24+.22],[-W*k/2,q*1.24+.22]],{up:false}),flat([[q*1.24-.22,-W*k/2],[q*1.24+.22,-W*k/2],[q*1.24+.22,W*k/2],[q*1.24-.22,W*k/2]],{up:false})])];
  s.lines([...L,...pleat,...tr],'Choose four squares, two units on a side. Between them fold box pleats: two mountains with a valley in the middle.')
   .draw([...base(.62),...spinners(0)],'Gather the box pleats in both directions. The four squares stand on the crossings.',{arrows:sq.map(c=>({from:add(c,[1,.2]),to:add(c,[.2,1.1]),k:'V'}))})
   .draw([...base(.58),...spinners(28)],'Hold opposite edges and move your hands gently. The four squares start to turn, neighbours in opposite directions.')
   .draw([...base(.55),...spinners(60)],'Move the other way and they turn back.');
});
export default [practice,plain,plane,tank,garden,upside,rotation];
