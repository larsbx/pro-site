// Booklet pages 7–12 and 18: flowers from the twist, most with a stem.
import {program} from './program.mjs';
import {stem,zig} from './models-basics.mjs';
import {twist,ngon,sheet,flat,flowers,handled,place,polar,around,kite,mid,sqrt,cos,sin,dist} from './lib.mjs';
import {angleBisector,centroid} from './kernel.mjs';

const T=1/sqrt(3),HANDLE=t=>({q:stem(6,{len:2,ratio:t,reach:T})});
/** Page 7, steps 1–6: the 60° zigzag on a 1 : 2 strip folded in half. */
function zigzag(s,box=[[-2,0],[0,0],[0,1],[-2,1]]){
  const P=[[0,.5],[-T/2,1],[-T,.5],[-1.5*T,1],[-2*T,.5]],V=[-3*T,.5];
  return s.start(box,'Take a rectangle twice as long as it is wide.')
    .fold([[0,.5],[-2,.5]],[-1,0],'Fold it in half lengthwise. The next creases go through both layers.')
    .crease([[[0,.75],[-2,.75]],[-1,1]],'Fold the packet in half lengthwise once more and open: the quarter line.')
    .crease([[P[0],P[1]],[0,1]],'Hold the lower corner of the end and bring the upper corner onto the quarter line. The crease makes a 60° angle.')
    .crease([[P[1],P[2]],[0,.5]],'Copy the 60° angle: fold so that the first crease lies on the upper edge.')
    .crease([[P[2],P[3]],[0,1]],'And again from the lower edge. The marks run along the strip as equal triangles.')
    .crease([[P[3],P[4]],[0,.5]],'One more triangle completes half of a hexagon.')
    .crease([[P[3],V],[-2,1]],'Halve the 60° angle that is left. This crease will narrow the stem.')
    .unfold('Open the strip. A regular hexagon fills the end, with two long creases running to a point on the centre line.');
}
const near=q=>f=>dist(centroid(f.at).slice(0,2),q.c)>q.R*.62;
/** Put a unit flower on the head of a folded stem. */
const head=(q,faces,k=1,turn=0)=>place(faces,{x:q.c[0],y:q.c[1],k:q.R*k,turn});
const twistStem=(s,q,name,ratio)=>s
  .lines(q.tw.lines.map(l=>({...l,k:'F'})),`Crease the inner hexagon at ${ratio} of the way from the centre O to a corner, and the pleat line beside each corner.`,{labels:[{p:q.c,t:'O',off:[0,5]}]})
  .collapse(q.lines,`Fold the end corners behind, narrow the stem along the two long creases, and turn the inner hexagon: all six pleats close together. ${name}`,{root:q.c,open:true});

export const petals=program({id:'petals',title:'Petals',jp:'花ビラ',pages:[7],group:'flowers',paper:'A 1 : 2 rectangle',
  intro:'The first of the flowers with a stem. The ratio 1/2 leaves a plain hexagon, and six small folds on it open the petals.'},s=>{
  const {q}=HANDLE(1/2);zigzag(s);twistStem(s,q,'The flower head is a plain hexagon.','1/2');
  const st=s.state;
  s.draw(head(q,flowers.petals(),.62),'Bring each corner of the front layer to the centre along the star-shaped creases. Work round the hexagon; each fold tucks under the next.',{on:st,keep:near(q)});
  s.say('Even out the six petals and press the centre. Hold the strip as a stem.');
});
export const pinwheel=program({id:'pinwheel',title:'Pinwheel',jp:'風車',pages:[7],group:'flowers',paper:'A 1 : 2 rectangle',
  intro:'The same base as the petals, finished with a different set of corner folds. Fujimoto numbers it 1 among his twist folds.'},s=>{
  const {q}=HANDLE(1/2);zigzag(s);twistStem(s,q,'The flower head is a plain hexagon.','1/2');
  s.draw(head(q,flowers.pinwheel(),.66),'Now fold the corners to the centre on the slanting creases that join one corner to the next but one. Each corner turns into a narrow blade.',{on:s.state,keep:near(q)})
   .say('Sharpen the six blades, all leaning the same way round.');
});
export const narcissus=program({id:'narcissus',title:'Narcissus',jp:'水仙',pages:[8],group:'flowers',paper:'A 1 : 2 rectangle',
  intro:'With the ratio 1/3 the pleats reach beyond the inner hexagon, and the twist itself is already a six-pointed flower.'},s=>{
  const {q}=HANDLE(1/3);zigzag(s);twistStem(s,q,'Six points stand out around the hexagon.','1/3');
  s.draw(head(q,flowers.narcissus(),.6),'Fold the corners of the inner hexagon to its centre, one after another, to make the cup of the narcissus.',{on:s.state,keep:near(q)})
   .say('Lift the cup slightly and leave the six outer petals flat.');
});

/** Zinnia and dahlia begin alike: a shifted 1/4 hexagon. */
function shifted(s){
  const q=stem(6,{len:2,ratio:1/2,reach:T}),tw=twist(6,1/4,{shift:true,R:q.R,c:q.c});
  zigzag(s);
  s.lines([...tw.lines.map(l=>({...l,k:'F'}))],'Crease a small inner hexagon at 1/4 of the way out, turned by half a side (the shifted position). Its pleats meet the edges of the large hexagon squarely.',{labels:[{p:q.c,t:'O',off:[0,5]}]});
  const hex=sheet(twist(6,1/4,{shift:true}).outer),t2=twist(6,1/4,{shift:true});
  s.fresh(hex,'Fold the corners and the stem behind. From here only the flower head is drawn large; the strip stays folded behind it.',{lines:t2.lines})
   .collapse(t2.lines,'Twist the inner hexagon. The pleats lie round it like the blades of a camera shutter.',{root:[0,0],sym:6});
}
export const zinnia=program({id:'zinnia',title:'Zinnia',jp:'百日草',pages:[8],group:'flowers',paper:'A 1 : 2 rectangle',
  intro:'A shifted twist with ratio 1/4. Each pleat is opened and squashed, which makes a ring of blunt petals round a small rosette.'},s=>{
  shifted(s);const st=s.state,r=Math.max(...st.faces.flatMap(f=>f.at.map(p=>Math.hypot(p[0],p[1]))));
  const petal=k=>place(flowers.snow().slice(0,6).slice(0,k),{k:r*1.05,turn:0});
  s.draw(petal(1),'Open the first pleat and pull its corner outwards; squash it flat into a petal with a blunt end.',{on:st})
   .draw(petal(3),'Do the same with the next pleats. Each squashed petal lies over part of its neighbour.',{on:st})
   .draw([...petal(6),flat(ngon(6,r*.55,30))],'Go once round. Six petals now surround a hexagon.')
   .draw(place(flowers.zinnia(),{k:r}),'Fold the corners of the central hexagon to the middle, then open their tips outwards into a small second ring.')
   .draw(handled(place(flowers.zinnia(),{k:r}),{w:.3,len:1.6}),'Finished: the zinnia on its stem.');
});
export const dahlia=program({id:'dahlia',title:'Dahlia',jp:'ダリヤ',pages:[9],group:'flowers',paper:'A 1 : 2 rectangle',
  intro:'It starts like the zinnia, but every pleat is divided again, so that twelve petals stand round the centre.'},s=>{
  shifted(s);const st=s.state,r=Math.max(...st.faces.flatMap(f=>f.at.map(p=>Math.hypot(p[0],p[1]))));
  const pre=n=>around(6,[[r*.45,0],[r*.98,-r*.28],[r*1.02,0],[r*.98,r*.28]],{up:false}).slice(0,n);
  s.draw(pre(1),'Open the edge of one pleat and swing it to the side, so that its corner stands free.',{on:st})
   .draw(pre(6),'Repeat all round. Six pockets now open along the edge of the hexagon.',{on:st})
   .draw([...around(12,kite(.3*r,.8*r,1.08*r,.2*r)),flat(ngon(6,.6*r))],'Push in at the arrows: squash each pocket so that its corner divides into two.')
   .draw([...around(12,[[.3*r,0],[.85*r,-.2*r],[1.05*r,-.1*r],[1.05*r,.1*r],[.85*r,.2*r]]),flat(ngon(6,.62*r)),...around(6,[[0,0],[.5*r,-.28*r],[.5*r,.28*r]],{up:false})],'Fold the corners of the central hexagon to the middle.')
   .draw(around(12,[[0,0],[.95*r,-.25*r],[1*r,0],[.95*r,.25*r]],{up:false}),'Turn over. Pinch every petal along its middle so that it narrows to a point.')
   .draw(handled(place(flowers.dahlia(),{k:r*1.05}),{w:.3,len:1.6}),'Turn back. Twelve pointed petals surround the twisted centre.');
});

export const belt=program({id:'decoration-belt',title:'Decoration belt',jp:'デコレーション・ベルト',pages:[9],group:'flowers',paper:'A long strip',
  intro:'Several hexagon twists in a row on one strip. Between two flowers the strip folds on itself, so the belt can be as long as the paper.'},s=>{
  const q=stem(6,{len:2,ratio:1/2,reach:T}),gap=3*T,box=[[-3*gap-.6,0],[0,0],[0,1],[-3*gap-.6,1]],C=[0,1,2].map(k=>[-T-k*gap,.5]);
  const lines=C.flatMap(c=>{const w=twist(6,.5,{R:T,turn:180,c});return [...w.lines,...w.outer.map((a,i)=>({a,b:w.outer[(i+1)%6],k:'F'})).filter(l=>Math.abs(l.a[1]-l.b[1])>1e-6)];});
  const between=[0,1].flatMap(k=>{const H=[-2*T-k*gap,.5],G=[-3*T-k*gap,.5];return [{a:H,b:G},...[0,1].flatMap(y=>[{a:[H[0]+T/2,y],b:G},{a:[G[0]-T/2,y],b:H}]),{a:[(H[0]+G[0])/2,0],b:[(H[0]+G[0])/2,1]}].map(l=>({...l,k:'F'}));});
  s.start(box,'Take a long strip. For three flowers it should be about five and a half times as long as it is wide.')
   .fold([[0,.5],[-6,.5]],[-1,0],'Fold it in half lengthwise and crease the 60° zigzag through both layers, as for the pinwheel.');
  s.crease([...Array(10)].map((_,i)=>[[[-T/2*i,i%2?1:.5],[-T/2*(i+1),i%2?.5:1]],[.2-T/2*i,i%2?0.5:1]]).map(([l],i)=>[l,i%2?[0,.5]:[0,1]]),'Continue the zigzag along the whole strip.',{show:2})
   .unfold('Open the strip: a row of hexagons with a gap of one triangle between them.')
   .lines([...lines,...between].map(l=>({...l,k:l.k==='F'?'F':l.k})),'In each hexagon crease the 1/2 twist. Between two hexagons crease the crossing lines that fold the strip narrow.');
  const piece=(k,a)=>place([...[flat([[-.5,-.35],[1.7,-.35],[1.7,.25],[-.5,.25]],{up:false}),flat([[-.5,-.3],[1.65,-.3],[1.65,.2],[-.5,.2]])],...place(flowers.petals(),{turn:a})],{x:k*1.75,y:k*.55,turn:k*0+17});
  s.draw(place([...Array(3)].flatMap((_,k)=>place([flat([[-.4,-.35],[1.75,-.35],[1.75,.35],[-.4,.35]]),flat(ngon(6,.62))],{x:k*1.75,y:0})),{turn:15}),'Twist the hexagons one at a time, starting from one end. The strip between them folds in half and turns a little at each flower.')
   .draw([0,1,2].flatMap(k=>piece(k,k*20)),'Fold the corners of every head as for the petals or the pinwheel. The belt is a chain of flowers.');
});

/** Parallel creases in the three directions of a hexagon of radius 1, at the given heights. */
const grid=hs=>[0,1,2,3,4,5].flatMap(k=>hs.map(h=>[[polar(1,60*k),polar(1,60*k)].map((_,i)=>{const n=polar(1,60*k-90),t=polar(1,60*k);return [n[0]*h+t[0]*(i?1:-1),n[1]*h+t[1]*(i?1:-1)];}),polar(.9,60*k-90)]));
const HEX=ngon(6),D=Array.from({length:3},(_,k)=>[[polar(1,60*k),polar(1,60*k+180)],polar(1,60*k-90).map(v=>v*.8)]);
export const arrowhead=program({id:'arrowhead',title:'Arrowhead',jp:'おもだか',pages:[10],group:'flowers',paper:'A 1 : 2 rectangle',
  intro:'Arrowhead is a water plant with three round petals. Three small twists sit round the centre of one hexagon, and each opens into a petal.'},s=>{
  s.fresh(sheet(HEX),'Prepare the hexagon at the end of a 1 : 2 rectangle as for the pinwheel (page 7). The hexagon is drawn alone; the stem hangs from one corner.')
   .crease(D,'Crease the three diagonals.')
   .crease(grid([sqrt(3)/6*1,sqrt(3)/3]),'Crease lines parallel to every edge at one third and two thirds of the way from the centre: a grid of small triangles.')
   .crease([0,1,2,3,4,5].map(k=>[[[0,0],polar(1,60*k+30)],polar(1,60*k)]).slice(0,3),'Add the lines through the centre that are square to the edges, and the short diagonals of the small triangles.');
  const c3=[0,1,2].map(k=>polar(T,120*k+90)),small=c3.flatMap(c=>twist(6,1/3,{R:T/1.0*.58,c,turn:30}).lines);
  s.lines(small.map(l=>({...l,w:1.3})),'Mark three small twists round the centre, one in every second sector.')
   .draw([...around(3,[[.1,-.3],[.55,-.45],[.95,-.1],[.8,.35],[.3,.35]],{},90),...around(3,[[.1,0],[.55,-.28],[.85,-.2],[.85,.2],[.55,.28]],{up:false},30),...around(3,kite(0,.28,.5,.14),{up:false},90)],'Fold all three twists together, turning them the same way. Three hexagonal flaps stand between three smaller ones.')
   .draw([...around(3,[[.25,0],[.6,-.22],[1,0],[.6,.22]],{up:false},30),...[90,210,330].map(t=>place([flat(ngon(6,.44,t+30))],{x:.55*cos(t*Math.PI/180),y:.55*sin(t*Math.PI/180)})[0])],'Fold the edges of the three small flaps behind so that they become pointed sepals.')
   .draw(handled([...around(3,[[.25,0],[.6,-.22],[1,0],[.6,.22]],{up:false},30),...[90,210,330].flatMap(t=>place([...around(6,[[0,0],polar(.44,0),polar(.44,60)])],{x:.55*cos(t*Math.PI/180),y:.55*sin(t*Math.PI/180),turn:t+30}))],{w:.6,len:2.2,turn:-90}),'Curve the three large petals along their creases. The arrowhead flower is finished.');
});
export const amaranth=program({id:'leaf-amaranth',title:'Leaf amaranth',jp:'葉ケイトウ',pages:[11],group:'flowers',paper:'A hexagon at the end of a strip',
  intro:'A rosette with several rings of leaves. One small twist is folded inside a dense grid, and the pleats are then opened ring by ring.'},s=>{
  const h=sqrt(3)/2;
  s.fresh(sheet(HEX,{white:true}),'Prepare a hexagon at the end of a strip and lay it plain side up.')
   .crease([...D,...[0,1,2].map(k=>[[polar(h,60*k+30),polar(h,60*k+210)],polar(1,60*k+120)])],'Crease the three diagonals and the three lines square to the edges.')
   .over('Turn over.')
   .crease(grid([h/2,h/4]),'Fold each edge to the marked points, a half and three quarters of the way, and open. Do this from all six edges.')
   .crease(grid([h*3/4]),'Fold the edges to the quarter lines as well. The hexagon is now covered by a fine grid.');
  const w=twist(6,1/6,{});
  s.fresh(sheet(HEX),'Turn over again. Mark a small hexagon at the centre and a wide pleat running from each of its corners.',{lines:w.lines})
   .collapse(w.lines,'Twist: the wide pleats close round the small hexagon.',{root:[0,0],sym:6});
  const r=.62,star=(k,o={},t=0)=>around(6,kite(.1*k,.55*k,k,.24*k),o,t);
  s.draw([flat(ngon(6,r)),...around(6,[[0,0],[r*.62,-r*.2],[r*.62,r*.2]],{up:false},30),flat(ngon(6,r*.3))],'Fold the raised pleats a second time so that a star stands round the central hexagon.')
   .draw([...star(r*1.1),flat(ngon(6,r*.55)),...around(6,[[0,0],[r*.55,-r*.15],[r*.5,r*.15]],{up:false},30),flat(ngon(6,r*.28))],'Fold the outer edges behind. The hexagon turns into six pointed leaves.')
   .draw([...star(r*1.1),...star(r*.7,{up:false},30),flat(ngon(6,r*.34))],'Open the pleats between the leaves and squash them: a second ring of leaves appears.')
   .draw([...star(r*1.1),...star(r*.74,{up:false},30),...star(r*.46)],'Repeat with the next layer, always from the outside inwards.')
   .draw(place(flowers.amaranth(),{k:r*1.1}),'Fold the last small corners at the centre outwards.')
   .draw(handled(place(flowers.amaranth(),{k:1}),{w:.5,len:2,turn:115}),'Raise each ring a little and curve the leaves. The strip behind is the stem.');
});
export const ribbon=program({id:'ribbon',title:'Ribbon',jp:'りぼん',pages:[12],group:'flowers',paper:'A hexagon at the end of a wide strip',
  intro:'A rosette for a parcel: twelve petals in two rings round a pleated button.'},s=>{
  const h=sqrt(3)/2;
  s.fresh(sheet(HEX,{white:true}),'Prepare a hexagon at the end of the paper, as for the pinwheel.')
   .crease(D,'Crease the three diagonals.')
   .crease(grid([h/2]),'Fold every edge to the centre and open.')
   .crease(grid([h/4]),'Fold every edge to the far half-way line and open.')
   .crease(grid([h*3/4]),'Fold every edge to the nearest crease as well. The spacing is now a quarter of the height.');
  const inner=ngon(6,.5),out=HEX;
  s.lines([...inner.map((p,i)=>({a:p,b:inner[(i+1)%6],k:'M'})),...inner.flatMap((p,i)=>[-1,1].map(d=>{const t=polar(h/2,60*i+30*d);return {a:p,b:[p[0]+t[0],p[1]+t[1]],k:'V'};})),...inner.map((p,i)=>({a:p,b:out[i],k:'M'}))],'Mark the central hexagon at one half and, at each corner, a pleat that narrows the rim.')
   .draw([flat(HEX.map(p=>p.map(v=>v*.86))),...around(6,[[.5,0],[.86,0],[.7,-.24],[.44,-.22]],{up:false}),flat(ngon(6,.5),{up:false})],'Fold the pleats so that the rim stands on the central hexagon.')
   .draw([...around(6,kite(.3,.66,.98,.2)),flat(ngon(6,.62)),...around(1,[[.1,-.3],[.6,-.35],[.6,.1],[.1,.3]],{up:false},-90)],'Lift the centre and open the first pocket. Squash it into a pointed petal.')
   .draw([...around(6,kite(.2,.66,1,.22),{},30),...around(6,kite(.2,.6,.9,.22)),flat(ngon(6,.42))],'Repeat all round. Twelve petals surround the raised centre.')
   .draw(place(flowers.ribbon(),{k:1}),'Fold the edges of the centre inwards again and again until it closes into a round button.')
   .draw([flat([[-.75,.4],[.75,.4],[.75,1.9],[-.75,1.9]]),flat([[-.04,.4],[.04,.4],[.04,1.9],[-.04,1.9]],{up:false}),...flowers.ribbon()],'Finished ribbon. Fold the rest of the paper into a wide band behind it.');
  const w=twist(6,1/3,{shift:true});
  s.fresh(sheet(w.outer,{white:true}),'Variation (ずれ): use the shifted twist instead, with pleats square to the edges.',{lines:w.lines})
   .collapse(w.lines,'Twist the small hexagon.',{root:[0,0],sym:6})
   .draw([flat([[-.35,-2],[.35,-2],[.35,0],[-.35,0]]),...around(6,[[.2,0],[.5,-.2],[.85,-.22],[1,0],[.85,.22],[.5,.2]],{},30),flat(ngon(12,.36),{up:false}),...around(6,[[0,0],[.3,-.06],[.3,.06]])],'Squash the pleats into six blunt petals. This version hangs from a narrow band.');
});
export const sakura=program({id:'sakura',title:'Cherry blossom',jp:'さくら',pages:[18],group:'flowers',paper:'A 1 : 2 rectangle',
  intro:'A five-petalled flower on a stem. The pentagon is found with folds on the doubled strip.',
  check:'The booklet marks P only in its figure, without a rule for its distance. Here the pentagon is placed exactly, with every crease at 72° or 54°.'},s=>{
  const q=stem(5,{len:2,ratio:1/3,reach:.618}),A=q.V[2],B=q.V[3];
  s.start(q.box,'Take a rectangle twice as long as it is wide.')
   .crease([[[0,.5],[-2,.5]],[-1,0]],'Crease the centre line.')
   .crease([[zig(0),zig(1)],[0,0]],'Fold a 45° line at the end. Its marks locate a reference point P on the centre line.')
   .crease([[[q.lo,A],[0,0]],[[q.up,B],[0,1]]],'Fold the strip through P so that the crease leaves the edge at 72°. This gives the slanting sides at the end of a regular pentagon.',{show:2})
   .lines([...[q.up,q.lo].flatMap(a=>[{a,b:q.H,k:'F'},{a,b:q.T,k:'F'}])],'Fold perpendiculars from the turned corners to add the two sides that meet on the centre line. The lines that halve the last angles narrow the stem.',{labels:[{p:q.H,dot:true}]});
  const c=q.c,V=q.V;
  s.lines([...V.map(p=>({a:c,b:p,k:'V'})),...V.map((p,i)=>({a:c,b:mid(p,V[(i+1)%5]),k:'M'}))],'Crease every line from the centre of the pentagon to its corners and to the middles of its sides.')
   .lines(q.tw.lines,'Crease a small pentagon and its five pleats round the centre.')
   .collapse(q.lines,'Fold the end corners behind and narrow the stem while the pentagon twists shut.',{root:c,open:true})
   .over('Turn over.');
  const back=around(5,[[0,0],[.45,-.33],[.9,-.36],[.98,.1],[.45,.33]],{},90);
  s.draw(handled(back,{w:.7,len:2.3,turn:130}),'Open the five pleats on this side. Push in every outer corner at the arrows and squash it.')
   .draw(handled(flowers.sakura(),{w:.62,len:2.4,turn:180}),'Turn over. Five round petals open around a star.')
   .draw(handled([...flowers.sakura().slice(0,5),flat(ngon(5,.3,126),{up:false})],{w:.62,len:2.4,turn:180}),'Fold the points of the star behind for the second version, with a small pentagon at the centre.');
});
export default [petals,pinwheel,narcissus,zinnia,dahlia,belt,arrowhead,amaranth,ribbon,sakura];
