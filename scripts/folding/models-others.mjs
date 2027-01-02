// Booklet pages 46–52: polygonal wraps, the Pinocchio set, the vase and the star.
import {program} from './program.mjs';
import {tube,rect,sheet,flat,flat3,around,place,polar,lathe,prism,ngon,add,sub,mid,scale,sqrt,cos,sin,rad} from './lib.mjs';
import {bisector,meet} from './kernel.mjs';
import {rollAndTwist} from './models-containers.mjs';

const R3=sqrt(3);
/* ---------- wraps ---------- */
const SQ=rect(2,2),C=[1,1],M=[.5,1.5],T=[2,0],D=[Math.SQRT1_2,-Math.SQRT1_2],E=[Math.SQRT1_2,Math.SQRT1_2];
/** A point given by its depth along the diagonal from M and its distance to the side of it. */
const on=(d,e)=>add(M,add(scale(d,D),scale(e,E)));
const DEPTH=1.5/sqrt(2),out=(k,a,b)=>{const m=mid(a,b);return add(m,scale(.05/Math.hypot(...sub(m,k)),sub(m,k)));};
const side=(c,P,i)=>{const a=P[i],b=P[(i+1)%P.length];return [[a,b],out(c,a,b)];};
const corners=on=>[{p:M,t:'M',off:[-9,-3]},...on];
const opening=s=>s.start(SQ,'Take a square.').fold([[0,1],[1,2]],[0,2],'Fold one corner to the centre. Mark the middle of the new edge, M. Every wrap in this family begins like this.',{labels:[{p:C,t:'',dot:true}]});
const HALF=[bisector(T,M),T];
const wrap=(o,run)=>program({group:'puzzles',pages:[46,47],paper:'One square',credit:o.id==='wrap-5'?'The booklet states that the author of the pentagon is unknown.':'Designed by Shuzo Fujimoto.',...o},run);

const box4=[.125,1.125],P4=[[.125,1.125],[.875,.375],[1.625,1.125],[.875,1.875]];
export const wrap4=wrap({id:'wrap-4',title:'Polygonal wrap: square',jp:'正多角形ラップ 4',intro:'A square packet that locks itself. All the marks come from one fold of a corner to a point.',
  check:'With a sheet of side 2 the packet has side 1.5/√2 = 1.061. Both pairs of sides are found by the same distance, so the result is an exact square.'},s=>{
  opening(s).fold(...HALF,'Bring the opposite corner to M.',{labels:corners([])})
   .crease([[bisector([.5,0],on(DEPTH,0)),[.5,0]],[bisector([2,1.5],on(DEPTH,0)),[2,1.5]]],'Bring both ends of the long folded edge to its middle, crease and open.',{show:2})
   .unfold('Open everything. The creases outline a square standing on its corner.')
   .folds([[[[box4[0],0],[box4[0],2]],[0,1]],[[[0,1.875],[2,1.875]],[1,2]]],'Fold in the narrow strips on two sides. They reach just to the corners of the outline.')
   .fold([[0,1],[1,2]],[.2,1.8],'Fold the first corner in again.')
   .folds([[[[0,1.25],[1.25,0]],[.2,.2]],[[[.75,2],[2,.75]],[1.8,1.8]]],'Fold in the two corners beside it.')
   .fold([[.5,0],[2,1.5]],[1.9,.1],'Fold in the last corner and tuck its tip under the first flap. The square wrap is closed.',{labels:[{p:P4[1],t:'',off:[0,0]}]});
});

const K=[[0,1],T],K2=[[1,2],T];
export const wrap5=wrap({id:'wrap-5',title:'Polygonal wrap: pentagon',jp:'正多角形ラップ 5',intro:'The long corner of a kite wraps round the front and locks a regular pentagon.',
  check:'The two long creases meet the diagonal at arctan(1/3) = 18.43°. A regular pentagon needs 18°, so the construction is very close but not exact.'},s=>{
  opening(s).crease([[K,[0,0]],[K2,[2,2]]],'Crease from each end of the folded edge to the opposite corner.',{show:2,labels:corners([])})
   .crease([HALF],'Bring the opposite corner to M and crease the middle part only.');
  const a=54,dir=t=>add(scale(cos(rad(t)),D),scale(sin(rad(t)),E)),L1=[M,add(M,dir(-a))],L2=[M,add(M,dir(a))];
  s.folds([[L1,add(M,[-.3,-.35])],[L2,add(M,[.35,.3])]],'Fold in the left and upper edges on slanting lines through M. The two lines pass through the ends of the pentagon’s widest part, where the creases cross.',{labels:corners([])})
   .folds([[K,[.2,.3]],[K2,[1.7,1.8]]],'Fold both sides in on the long creases. The paper becomes a long kite. Turn any loose corner under.')
   .fold(...HALF,'Bring the long tip up to M and tuck it into the pocket behind the slanting edges. The pentagon is complete.');
});

const reg=(n,r,turn)=>[...Array(n)].map((_,i)=>on(r-r*cos(rad(turn+360*i/n)),r*sin(rad(turn+360*i/n))));
const c6=on(DEPTH/2,0),P6=reg(6,DEPTH/2,0);
export const wrap6=wrap({id:'wrap-6',title:'Polygonal wrap: hexagon',jp:'正多角形ラップ 6',intro:'The hexagon is measured across its longest diagonal, from M to the fold opposite.',
  check:'The outline is a computed regular hexagon with a corner at M. The animation folds one flap after another; in the paper neighbouring flaps close together as pleats.'},s=>{
  opening(s).folds([side(c6,P6,5),side(c6,P6,0)],'Fold in the left and the upper edge on slanting lines through M. Each makes 60° with the diagonal.',{labels:corners([])})
   .crease([HALF],'Fold the opposite corner to M and open. The end of the hexagon lies on this crease.')
   .crease([side(c6,P6,4),side(c6,P6,1)],'Fold the two long sides across so that they meet the marks, and open.',{show:2})
   .crease([side(c6,P6,3),side(c6,P6,2)],'Crease the last two sides as well. Now all six sides are visible.',{show:2})
   .say('Open the first corner a little and turn the edges in, so that the short creases beside the strips can close as pleats.')
   .folds([side(c6,P6,4),side(c6,P6,1)],'Collapse both sides together.')
   .fold(...side(c6,P6,3),'Fold in one of the two edges that remain.')
   .fold(...side(c6,P6,2),'Fold in the last flap.')
   .fold(...side(c6,P6,1),'Turn the tip that is left over the edge, and tuck it into the pocket. The hexagon is closed.');
});
const r7=DEPTH/(1+cos(rad(180/7))),c7=on(r7,0),P7=reg(7,r7,0);
export const wrap7=wrap({id:'wrap-7',title:'Polygonal wrap: heptagon',jp:'正多角形ラップ 7',intro:'Seven sides from a square, with nothing but corners laid on marks.',
  check:'The first two creases meet at M at 180° − 2·arctan(1/2) = 126.87°. A regular heptagon needs 128.57°. The animation uses the regular outline and folds one flap after another.'},s=>{
  opening(s).folds([side(c7,P7,6),side(c7,P7,0)],'Fold in the two edges beside M: each crease runs from M to a corner of the sheet. The paper becomes a kite.',{labels:corners([])})
   .crease([HALF],'Fold the opposite corner to M and open.')
   .crease([side(c7,P7,5),side(c7,P7,1)],'Bring the two side corners to the marks on the diagonal, crease and open.',{show:2})
   .crease([side(c7,P7,4),side(c7,P7,2)],'Crease the next pair of sides.',{show:2})
   .folds([side(c7,P7,5),side(c7,P7,1)],'Collapse the two sides on these creases.')
   .folds([side(c7,P7,4),side(c7,P7,2)],'Turn in the edges beside them.')
   .fold(...side(c7,P7,3),'Fold the last corner over.')
   .fold(...side(c7,P7,4),'Turn the small tip that is left over the edge, and tuck everything into the pocket. The heptagon is closed.');
});
const r8=DEPTH/2/cos(rad(22.5)),c8=c6,P8=[...Array(8)].map((_,i)=>add(c8,polar(r8,22.5+45*i)));
export const wrap8=wrap({id:'wrap-8',title:'Polygonal wrap: octagon',jp:'正多角形ラップ 8',intro:'The octagon uses the same width as the square, on both the diagonals and the edges.',
  check:'All four widths equal 1.5/√2 for a sheet of side 2, so the octagon is exactly regular. The animation folds one flap after another.'},s=>{
  const ln=(i)=>side(c8,P8,i),by=t=>{let best=0,v=-2;P8.forEach((_,i)=>{const m=sub(mid(P8[i],P8[(i+1)%8]),c8),q=(m[0]*cos(rad(t))+m[1]*sin(rad(t)))/Math.hypot(...m);if(q>v){v=q;best=i;}});return ln(best);};
  opening(s).crease([HALF],'Bring the opposite corner to M and crease.',{labels:corners([])})
   .crease([by(45),by(225)],'Bring the other two corners to the marks beside the centre and crease.',{show:2})
   .crease([by(180),by(90),by(270),by(0)],'Crease the four sides parallel to the edges of the sheet.',{show:2})
   .folds([by(180),by(90)],'Fold in the narrow strips on the left and at the top. The first corner stays under them.')
   .folds([by(225),by(45)],'Fold in the two neighbouring corners. The short creases close inside.')
   .folds([by(270),by(0)],'Fold in the lower and the right side.')
   .fold(...by(315),'Fold the last corner over and tuck it in. The octagon is closed.');
});

/* ---------- the Pinocchio set ---------- */
const SHOW='The works on pages 48–50 belong to “The Adventure of Pinocchio”, which won third prize at the Pinocchio centenary exhibition in Florence, May–July 1983.';
const limb=(t,r0,r1,w0,w1,o={})=>place([flat([[r0,-w0],[r1,-w1],[r1,w1],[r0,w0]],o)],{turn:t});
export const pinocchio=program({id:'pinocchio',title:'Pinocchio',jp:'Pinocchio',pages:[48],group:'puzzles',paper:'One square',credit:'By Shuzo Fujimoto, 1981. '+SHOW,
  intro:'A pentagon twist with one corner of the square drawn out for the cap. Its five pleats become the head, two arms and two legs.'},s=>{
  const q=sqrt(2),P=ngon(5,.86,90),sq=ngon(4,q,45);
  s.start(sq,'Take a square.')
   .fold([[-1,1],[1,-1]],[-1,-1],'Fold it on the diagonal. Mark quarters on one short side.')
   .rotate(45,'Turn it so that the long side lies at the bottom.')
   .lines([],'Divide the half circle at the middle of the long side into five equal angles, using the convergent method. Pinch the first guess and correct it, as in the star on page 2.',{labels:[0,1,2,3,4].map(k=>({p:polar(.45,18+36*k),t:String(k+1)}))});
  s.fresh(sheet(ngon(4,q,90)),'Open the square. Ten creases run out from the centre. Mark a regular pentagon on them, with one point under a corner of the square.',{lines:[...P.map((p,i)=>({a:p,b:P[(i+1)%5],k:'V'})),...P.map(p=>({a:[0,0],b:p,k:'M'})),...P.map((p,i)=>({a:[0,0],b:mid(p,P[(i+1)%5]),k:'V'}))]});
  const cap=[flat([[-.22,.72],[.02,1.18],[.46,1.0],[.2,.7]]),flat([[-.1,.78],[.08,1.06],[.32,.94]],{up:false})];
  s.draw([flat(P),flat([[-.42,.2],[-.8,.27],[-.5,-.7]],{up:false}),flat([[.42,.2],[.8,.27],[.5,-.7]],{up:false}),flat([[-.3,-.7],[.3,-.7],[0,-.2]],{up:false}),...cap],'Fold the paper in along the five sides. At the top, draw the corner of the square out again: it will be the cap.',{arrows:[{from:[0,.9],to:[.15,1.5],k:'M'}]});
  const ringLines=[.25,.5,.75].flatMap(k=>P.map((p,i)=>({a:scale(k,p),b:scale(k,P[(i+1)%5]),k:k===.5?'M':'V'})));
  s.draw([flat(P),...cap],'Divide the distance from the centre to the sides into quarters: three smaller pentagons, one inside another.',{lines:ringLines})
   .draw([...around(5,[[.3,-.36],[.98,-.1],[.95,.24],[.36,.2]],{},90),flat(ngon(5,.42,90),{up:false}),...place(cap,{y:-.02})],'Pinch a pleat at every corner of the pentagon and lay all five the same way round.')
   .draw([...[90,18,162,-54,234].flatMap(t=>limb(t,.2,1,.13,.16)),flat(ngon(5,.46,100)),...place(cap,{y:.0})],'Twist the centre flat. Five pleats stick out like spokes.')
   .draw([...place(cap,{}).map(f=>({...f,up:!f.up,at:f.at.map(p=>[-p[0],p[1],p[2]])})),...[90,18,162,-54,234].flatMap(t=>limb(t,.05,1.05,.17,.2,{up:false})),flat(ngon(5,.4,80),{up:false}),...around(5,[[0,0],[.33,-.1],[.3,.16]],{},80)],'Turn over. Narrow the two pleats that become arms by folding their edges in.')
   .draw([...[18,162].flatMap(t=>limb(t+6,.2,1.15,.08,.09,{up:false})),...[-60,240].flatMap(t=>limb(t,.2,1.05,.1,.22,{up:false})),...limb(90,.2,.8,.13,.18,{up:false}),...cap.map(f=>({...f,up:!f.up})),flat(ngon(5,.42,80),{up:false})],'Leave the two lower pleats wide at the end: these are the legs with their shoes.')
   .draw([...[24,156].flatMap(t=>limb(t,.2,1.15,.07,.1)),...[-62,242].flatMap(t=>limb(t,.2,1.05,.09,.2)),...place([flat([[-.25,.45],[-.35,.95],[.2,1.02],[.3,.5]])]),flat(ngon(5,.45,90))],'Turn over. The pentagon is now the body. Crease the top flap for the head: two lines across and one along the side.',{lines:[{a:[-.29,.66],b:[.27,.68],k:'V'},{a:[-.32,.84],b:[.23,.86],k:'M'}]})
   .draw([...[10,48].flatMap(t=>limb(t<20?172:t,.2,1.15,.07,.1)),...[-52,235].flatMap(t=>limb(t,.2,.95,.09,.14)),...place([flat([[-.2,-.1],[.2,-.1],[.24,.1],[-.16,.1]])],{x:.63,y:-.86,turn:-20}),...place([flat([[-.24,-.1],[.16,-.1],[.2,.1],[-.2,.1]])],{x:-.6,y:-.84,turn:16}),flat(ngon(5,.45,96)),flat([[-.24,.52],[.12,.42],[.3,.72],[-.05,.86]]),flat([[-.24,.52],[-.05,.86],[-.02,1.06],[-.32,.78]],{up:false}),flat([[-.05,.86],[.3,.72],[.3,.9],[-.02,1.06]],{up:false})],'Shape the head into a small box by pleating it on these creases, bend the arms, and open the feet. Pinocchio is ready to dance.');
});

/**
 * The doubled triangle bent round a six-sided ring, its lower rim turned by `deg`
 * (0 open, 120 closed flat). The rims come together so that upright creases keep
 * their length; in between, the slanting creases cannot. The two layers fold as
 * one, so a crease that is a valley in one half of the sheet is a mountain in the other.
 */
const FANG=(h=>{const b=R3,s=[-1,1],xs=[-3,-2,-1,0,1,2,3],slants=s.flatMap(q=>[-4,...xs].map(x=>({a:[x,q*b],b:[x+1,0],k:q>0?'V':'M'})));
  return {slants,lines:[...s.flatMap(q=>[...xs.map(x=>({a:[x,0],b:[x,q*h]})),{a:[-h,q*b],b:[h,q*b]}].map(l=>({...l,k:q>0?'M':'V'}))),...slants,{a:[-h,0],b:[h,0],k:'V'}],
  to:deg=>{const hex=(i,z,t=0)=>[...polar(1,60*(((i%6)+6)%6)+t),z],low=j=>hex(j,-sqrt(Math.max(0,3-4*sin(rad(deg/2))**2)),deg),mix=(P,w)=>P[0].map((_,k)=>P.reduce((t,p,i)=>t+w[i]*p[k],0));
    return ([x,yy])=>{const y=Math.abs(yy),i=Math.min(3,Math.floor(x+1e-9)),u=x-i,v=y/b;if(y>=b-1e-9)return mix([hex(i,y-b),hex(i+1,y-b)],[1-u,u]);
      return u+v<=1+1e-9?mix([low(i),low(i+1),hex(i,0)],[1-u-v,u,v]):mix([low(i+1),hex(i,0),hex(i+1,0)],[1-v,1-u,u+v-1]);};}};})(4);
export const fang=program({id:'fang-of-shark',title:'A fang of shark',jp:'A FANG OF SHARK',pages:[49],group:'puzzles',paper:'One square',credit:'By Shuzo Fujimoto, 1981. '+SHOW,
  intro:'A triangle is rolled into a hexagonal ring and twisted shut. The spare corner stands up like a tooth.',
  check:'In columns of width 1, a band √3 high closes a six-sided ring exactly, as in the hexagonal box.'},s=>{
  const h=4,sq=[[-h,0],[0,-h],[h,0],[0,h]],b=R3;
  s.start(sq,'Take a square, corner up.')
   .fold([[-h,0],[h,0]],[0,-h],'Fold it in half to a triangle.')
   .crease([-3,-2,-1,0,1,2,3].map(x=>[[[x,0],[x,h]],x<=0?[-h+.1,.05]:[h-.1,.05]]),'Divide the base into eight equal parts with upright creases.',{show:2})
   .crease([[[-h,b],[h,b]],[0,h]],'Crease a line across the triangle. Its height above the base is √3 columns.')
   .lines(FANG.slants,'Crease the slanting line in every rectangle of the band, all in the same direction. In the left corner only the lower end of the line is on the paper: crease that too.')
   .fold([[-h,b],[h,b]],[0,h],'Fold the top corner down behind the band.',{mountain:true});
  const eye=[-1,-.35,.7],root=[.4,2.2],nest=p=>[p[0],Math.abs(p[1])];
  s.collapse(FANG.lines.map(l=>FANG.slants.includes(l)?{...l,k:'F'}:l),'Bend the strip into a ring. Slide two columns at one end between the layers of two columns at the other end. The tall corner stands up at the back.',{eye,root,nest,to:FANG.to(0)});
  s.draw(s.state.faces.map(f=>({...f,at:f.poly.map(FANG.to(60))})),'Hold the ring at both edges and twist. The slanting creases fold in.',{eye,nest,outline:s.state.outline})
   .collapse(FANG.lines,'Twist until the band closes flat. The finished fang stands on its six-sided root.',{eye:[-1,-.35,.16],root,nest,to:FANG.to(120)});
});
export const can=program({id:'empty-can',title:'An empty can',jp:'AN EMPTY CAN',pages:[49],group:'puzzles',paper:'Half a square',credit:'By Shuzo Fujimoto, 1980. '+SHOW,
  intro:'An open can with a crumpled-looking bottom, twisted from half a square.',
  check:'Eight columns and height 4: the lower band is √3 high, so the six-sided ring closes exactly after 120°. The whole model is computed.'},s=>{
  s.start(rect(8,8),'Take a square.')
   .lines([{a:[0,4],b:[8,4],k:'V'}],'Cut it in half. Use one half.',{labels:[{p:[8,4],t:'✂',off:[12,5]}]});
  const t={...tube({n:6,columns:8,below:0,band:R3,above:4-R3,skip:2}),n:6,skip:2};
  s.fresh(sheet(rect(8,4)),'The half sheet is twice as long as it is high.')
   .crease([4,2,6,1,3,5,7].map(x=>[[[x,0],[x,4]],x<=4?[0,1]:[8,1]]),'Divide the length into eighths.',{show:3})
   .crease([[[0,R3],[8,R3]],[1,0]],'Crease a line along the strip, √3 columns above the lower edge. A 60° crease through one column finds it.')
   .lines(t.lines.slice(-8),'Crease the slanting line in each rectangle of the lower band, all in one direction.');
  s.fresh(sheet(rect(8,4)),'The working creases.',{lines:t.lines});
  rollAndTwist(s,t,{roll:'Bend the strip into a six-sided ring. Two columns at one end slide over two columns at the other.',twist:'Hold the upper wall and turn the lower edge. The band folds inwards.',shut:'Turn until the bottom is flat. The can is complete.',eye:[-.45,-1,.85]});
});

export const gepetto=program({id:'gepetto',title:'Gepetto',jp:'Gepetto',pages:[50],group:'puzzles',paper:'One square',credit:'By Shuzo Fujimoto. '+SHOW,
  intro:'Pinocchio’s maker, from a square twist in the middle of a prepared sheet. One flap becomes the head, two become the arms, and the rest is the long coat.',
  caution:'With the mountains and valleys shown in step 8, the small square E cannot be twisted flat in step 10: each of its four pleats would have to lie over the next, all the way round. At least one crease has to change.'},s=>{
  const h=2,sq=[[-h,0],[0,-h],[h,0],[0,h]];
  s.start(sq,'Take a square, corner up.')
   .folds([[[[-1,-2],[-1,2]],[-h,0]],[[[1,-2],[1,2]],[h,0]]],'Fold the left and right corners to the centre.')
   .fold([[-2,-1],[2,-1]],[0,-h],'Fold the lower corner to the centre as well. The upper corner stays.')
   .over('Turn over.')
   .folds([[[[-1,1],[.45,-1.05]],[-.95,-.9]],[[[1,1],[-.45,-1.05]],[.95,-.9]]],'Bring the two lower sides in on slanting lines that start at the shoulders.')
   .over('Turn over again.')
   .fold([[-2,-.05],[2,-.05]],[0,-1],'Fold the lower part up behind, to mark the waist.',{mountain:true});
  const W=2,k=.42,L=[];for(let i=0;i<4;i++){const r=([x,y])=>{const c=cos(rad(90*i)),d=sin(rad(90*i));return [x*c-y*d,x*d+y*c];};
    L.push({a:r([k,0]),b:r([0,k]),k:'M'},{a:r([k,0]),b:r([W,W-k]),k:'M'},{a:r([0,k]),b:r([W-k,W]),k:'V'},{a:r([0,0]),b:r([W,W]),k:'V'},{a:r([k*.5,k*.5]),b:r([0,W]),k:'V'});}
  s.fresh(sheet(ngon(4,W*sqrt(2),45)),'Open the sheet. Renew the creases as shown: a small square E in the middle, with a pleat to every corner.',{lines:L,labels:[{p:[0,0],t:'E',off:[0,4]}]});
  const eye=[-.35,-1,.6];
  s.draw([...lathe(4,[[1.25,0],[.62,1.3]],{turn:45})],'Lift the centre square. The four sides hang down like a tent.',{eye})
   .draw([...limb(0,-1.35,1.35,.2,.2),...[-50,230].flatMap(t=>limb(t,.2,1.45,.2,.32)),...limb(-90,.1,1.4,.16,.16),...place([flat([[-.17,.2],[-.2,.75],[0,1],[.2,.75],[.17,.2]])]),flat([[-.2,-.2],[.2,-.2],[.2,.2],[-.2,.2]],{up:false})],'Twist the square E a quarter turn. The pleats spread to the sides as arms, and downwards as the coat.',{arrows:[{from:[.35,.95],to:[.55,.4],k:'M'}]})
   .draw([...[[-1,1],[1,1]].map(([q])=>flat([[0,.1],[q*.55,.42],[q*1.2,.3],[q*1.05,.08],[q*.5,.12]].map(p=>p))),flat([[0,.15],[-.72,-1.15],[-.3,-1.35],[.3,-1.35],[.72,-1.15]]),flat([[0,.15],[-.12,-1.3],[.12,-1.3]],{up:false}),flat([[0,.1],[-.33,.45],[0,.85],[.33,.45]])],'Turn over. Fold the upper flap down in front for the head and spread the coat.')
   .draw([...[-1,1].map(q=>flat([[0,.12],[q*.5,.42],[q*.95,-.05],[q*.78,-.25],[q*.42,.1]])),flat([[0,.15],[-.62,-.85],[-.45,-1.2],[.45,-1.2],[.62,-.85]]),flat([[-.62,-.85],[-.4,-1.0],[-.45,-1.2]],{up:false}),flat([[.62,-.85],[.4,-1.0],[.45,-1.2]],{up:false}),flat([[0,.1],[-.12,-1.2],[.12,-1.2]],{up:false}),flat([[0,.1],[-.33,.45],[0,.85],[.33,.45]]),flat([[-.17,.27],[.17,.27],[0,.02]],{up:false})],'Bend the arms down, give the chin a beard, and round the hem of the coat. Gepetto is complete.');
});

/* ---------- vase and star ---------- */
export const vase=program({id:'vase',title:'Vase',jp:'花びん',pages:[51],group:'containers',paper:'An ordinary sheet, 1 : √2',
  intro:'An accordion of narrow pleats, closed to a ring. The belly opens by itself because the slanting creases leave more paper there. Fujimoto adds that varying the neck adds to the fun: this is the simplest form.',
  check:'The construction of the fifths is exact. If the half sheet is 1 wide, folding a corner onto the quarter line puts A at height √(3/5); folding the other corner to A then gives B at (1 + 3/5)/2 = 4/5. The finished vase is drawn after the figure.'},s=>{
  const w=1,h=sqrt(2),A=[1,sqrt(.6)],q=.25,X=[q,sqrt(1-q*q)];
  s.start([[-1,0],[1,0],[1,h],[-1,h]],'Take an ordinary sheet.')
   .fold([[0,0],[0,h]],[-1,1],'Fold it in half. (Figure 1.)')
   .crease([[[[w/2,0],[w/2,h]],[0,1]],[[[q,0],[q,h]],[0,1]]],'Crease the middle and the left quarter. (Figure 2.)',{show:2})
   .crease([bisector([1,0],X),[1,0]],'Keep the lower left corner fixed. Bring the lower right corner onto the quarter line. The crease meets the right edge at A. (Figure 3.)',{labels:[{p:A,t:'A',off:[10,4]}]})
   .crease([bisector([0,0],A),[0,0]],'Bring the lower left corner to A. The crease meets the lower edge at B: exactly four fifths of the width. (Figure 4.)',{labels:[{p:A,t:'A',off:[10,4]},{p:[.8,0],t:'B',off:[0,13]}]})
   .fold([[.4,0],[.4,h]],[0,1],'Fold the left edge to B. (Figure 5.)',{labels:[{p:[.8,0],t:'B',off:[0,13]}]})
   .crease([[[.6,0],[.6,h]],[.4,1]],'Halve the parts that are left. The width is now in fifths. (Figure 6.)');
  const u=.2;
  s.fresh(sheet(rect(u,h)),'Fold on all these creases, to and fro, to a narrow packet. It is drawn here as one layer. Halve its width once more.',{lines:[{a:[u/2,0],b:[u/2,h],k:'V'}]})
   .fold([[0,u],[u,0]],[0,0],'Fold the lower corner up at 45°. (Figure 7.)')
   .fold([[0,2*u],[u,u]],[0,h],'Fold the strip over at 45°. (Figure 8.)')
   .fold([[-u,2*u],[0,u]],[-.9,u+.02],'Fold the end up at 45° again. (Figure 9.)')
   .unfold('Open the strip. (Figure 10.)')
   .fold([[0,0],[u,u]],[u,0],'Now the same in the other direction: lower corner first. (Figure 10.)')
   .fold([[0,u],[u,2*u]],[u/2,h],'Fold the strip over to the other side. (Figure 11.)')
   .fold([[u,u],[2*u,2*u]],[1.1,u+.02],'Fold the end up. (Figure 12.) Add slanting creases half-way between these as well.');
  const N=20,a=2/N,V=[...Array(N-1)].map((_,i)=>({a:[(i+1)*a,0],b:[(i+1)*a,h],k:i%2?'M':'V'})),diag=[...Array(N)].flatMap((_,i)=>[-1,1].flatMap(k=>{const x0=k>0?i*a:(i+1)*a,x1=k>0?(i+1)*a:i*a,o=(i+(k>0?0:1))%2;return [.15,.35,.55].map(y=>({a:[x0,y+(o?a:0)],b:[x1,y+(o?0:a)],k:'V'}));}));
  s.fresh(sheet(rect(2,h)),'Open the sheet: twenty columns with slanting creases in both directions. (Figure 13.)',{lines:[...V.map(l=>({...l,k:'F'})),...diag]})
   .folds([[[[0,h-.18],[2,h-.18]],[1,h]],[[[0,.1],[2,.1]],[1,0]]],'Fold the upper edge over for the rim and the lower edge over for the foot. (Figure 14.)');
  const zig=(k,o={})=>[...Array(14)].map((_,i)=>flat3([[i*.14-1,-.5,i%2?.0:k],[(i+1)*.14-1,-.5,i%2?k:0],[(i+1)*.14-1,.6,i%2?k:0],[i*.14-1,.6,i%2?0:k]],o));
  s.say('Choose the creases as shown: upright pleats, with slanting creases that turn into rhombi where the belly will be. (Figure 15.)')
   .draw(zig(.16),'Fold the sheet up like an accordion, and press the slanting creases in as you go. (Figure 16.)',{eye:[-.5,-1,.9]});
  const pro=[[.62,0],[1.02,.34],[1.0,.62],[.62,.95],[.36,1.2],[.34,2],[.42,2.25],[.72,2.55]];
  const pleated=pro.map(([r,z],k)=>[...Array(20)].map((_,i)=>[...polar(r*(i%2===(k<4?k%2:0)?1:.8),18*i),z]));
  s.draw(pleated.slice(1).flatMap((P,k)=>P.flatMap((p,i)=>{const j=(i+1)%20;return [flat3([pleated[k][i],pleated[k][j],p]),flat3([pleated[k][j],P[j],p])];})),'Flatten both ends for a moment and lay one over the other where the edges are double. Then renew the old creases there, taking care that the overlap does not slip apart. The vase stands. (Figure 17.)',{eye:[-.35,-1,.35]});
});

export const star=program({id:'six-pointed-star',title:'Six-pointed star',jp:'星 (Fujimoto’s 6-pointed star)',pages:[52],group:'puzzles',paper:'One square',credit:'© S. Fujimoto, 1983. The booklet reprints an English page whose drawings were copied from his sketches.',
  intro:'A square is trimmed to a rhombus of two equilateral triangles by folding. Collapsed and interlocked, it gives a solid star.',
  caution:'The creases of step 7 cannot collapse as drawn in step 8. They also need an older crease, such as the long diagonal of step 5, and some mountains and valleys have to change.'},s=>{
  const q=sqrt(2),t=q/R3,sq=[[-q,0],[0,-q],[q,0],[0,q]],P=[-q,0],Q=[q,0],U=[0,t],V=[0,-t];
  s.start(sq,'Take a square, corner up.')
   .folds([[[P,U],[-.7,.65]],[[P,V],[-.7,-.65]]],'Fold two edges towards the horizontal diagonal so that the angle at the left corner becomes 60°. (Figure 1.)')
   .folds([[[Q,U],[.7,.55]],[[Q,V],[.7,-.55]]],'Do the same from the right corner. The outline is a 60° rhombus.')
   .over('Turn over.');
  const x=[1,2].map(k=>k*q/3),y=v=>t*(1-Math.abs(v)/q),up=v=>[[[v,-1],[v,1]],[Math.sign(v)*q,0]];
  s.crease([[[U,V],[-q,0]],[[P,Q],[0,t]]],'Crease both diagonals. (Figure 2.)',{show:2})
   .crease([...x.map(v=>up(v)),...x.map(v=>up(-v))],'Crease upright lines at one third and two thirds of the way to the acute corners.',{show:2});
  const G=[q/3,0],dn=[];for(const k of [1,-1])for(const o of [G]){const c=[k*o[0],0];dn.push({a:c,b:U,k:'M'},{a:c,b:V,k:'M'},{a:[0,0],b:[k*q/2,y(q/2)],k:'V'},{a:[0,0],b:[k*q/2,-y(q/2)],k:'V'});}
  s.lines([...dn,{a:U,b:V,k:'M'}],'Join the marked points with slanting creases. The middle of each equilateral triangle is a location point.');
  const eye=[-.25,-.6,1];
  s.draw([flat3([[0,.8,0],[0,-.75,0],[-.5,0,.45]]),flat3([[0,.8,0],[-.5,0,.45],[-1.35,.35,.2]]),flat3([[0,-.75,0],[-1.25,-.55,.1],[-.5,0,.45]]),flat3([[-1.35,.35,.2],[-.5,0,.45],[-1.25,-.55,.1]]),flat3([[0,.8,0],[0,-.75,0],[.5,.1,.5]],{up:false}),flat3([[0,.8,0],[.5,.1,.5],[1.3,.6,.35]],{up:false}),flat3([[0,-.75,0],[1.2,-.35,.3],[.5,.1,.5]],{up:false}),flat3([[1.3,.6,.35],[.5,.1,.5],[1.2,-.35,.3]],{up:false})],'Collapse: push in the centre and swing both halves down, the left one forwards and the right one behind. (Figure 3.)',{eye});
  const tri=(r,t0,z,h,o={})=>{const c=ngon(3,r,t0);return c.map((p,i)=>flat3([[0,0,z+h],[...p,z],[...c[(i+1)%3],z]],o));};
  s.draw([...tri(.95,-90,0,.1,{up:false}),flat3([[-.55,-.25,.12],[.55,-.25,.12],[.12,-1.15,.12]]),...tri(1,90,.14,.3)],'Two layers with points at the top and long tails below. Pleat each tail on the two level lines and interlock the pleats. (Figure 4.)',{eye:[-.1,-.45,1]})
   .draw([...tri(1,-90,0,.16,{up:false}),...tri(1,90,.12,.42)],'The star has six points and a raised middle. (Figure 5.)',{eye:[-.1,-.45,1]});
});
export default [wrap4,wrap5,wrap6,wrap7,wrap8,pinocchio,fang,can,gepetto,vase,star];
