// Booklet pages 13–17 and 19: the rose medallion, stem and leaves, pudding, bowl.
import {program} from './program.mjs';
import {twist,ngon,rect,sheet,flat,flat3,flowers,handled,place,polar,around,kite,blunt,sqrt,cos} from './lib.mjs';
import {angleBisector} from './kernel.mjs';

const T=1/sqrt(3),h=sqrt(3)/2,HEX=ngon(6,1,30);
const tilt=n=>polar(1,n);
/** Parallel creases at height `y` from the centre, for each of n edges with outward normals at turn+k·360/n. */
const rows=(n,ys,turn)=>[...Array(n)].flatMap((_,k)=>ys.map(y=>{const u=tilt(turn+k*360/n),t=[-u[1],u[0]];return [[[u[0]*y-t[0],u[1]*y-t[1]],[u[0]*y+t[0],u[1]*y+t[1]]],u.map(v=>v*.92)];}));
const spokes=(n,turn=0)=>[...Array(n)].map((_,k)=>{const a=turn+k*180/n;return [[polar(1,a),polar(1,a+180)],polar(.8,a-90)];});
const fan=(n,r,up=true,turn=0)=>around(n,[[0,0],polar(r,-180/n),polar(r,180/n)],{up},turn);

export const rose=program({id:'rose-medallion',title:'Rose Medallion',jp:'ROSE MEDALLION',pages:[13,14,15],group:'flowers',paper:'A 2 × 1 rectangle',
  credit:'Model © Shuzo Fujimoto 1982. The booklet reprints drawings © Paul Jackson 1983 from British Origami No. 100 (June 1983); the figures here are new.',
  intro:'The most elaborate flower in the booklet: a medallion with twelve double points, a crumpled rose at its centre and a ribbon to hang it by.'},s=>{
  s.start([[0,0],[2,0],[2,1],[0,1]],'Begin with a 2 × 1 rectangle, plain side up.',{white:true})
   .fold([[0,.5],[2,.5]],[1,1],'Fold in half lengthwise. (Figure 1.)')
   .crease([[[0,.25],[2,.25]],[1,.5]],'Crease the packet in half again. (Figure 2.)')
   .fold([[0,.5],[T/2,0]],[0,0],'Bring the lower left corner onto the crease, with the fold starting at the upper corner. This sets a 60° angle. (Figure 3.)')
   .crease([[[T/2,0],[T,.5]],[2,.25]],'Fold the long end so that it follows the slanting edge, and open. (Figure 4.)')
   .crease([[[[T,.5],[1.5*T,0]],[0,.2]],[[[1.5*T,0],[2*T,.5]],[2,.25]]],'Continue the zigzag: every new crease leaves the edge where the last one ended. (Figure 5.)',{show:2})
   .unfold('Pull out the folded corner and open the rectangle for a moment. A hexagon of 60° creases is marked at one end. (Figure 6.)');
  // Stem: drawn from the packet.
  const body=[flat([[0,0],[1.02,0],[1.31,.5],[0,.5]])],ribbon=(w,t,o)=>place([flat([[0,-w],[1.2,-w],[1.2,w],[0,w]],o)],{x:1.16,y:.25,turn:t});
  s.draw([...body,...ribbon(.25,62)],'Fold in half again and reverse the free end round the outside, so that it stands up from the packet. (Figure 7.)',{white:true})
   .draw([...body,...ribbon(.16,62)],'Sink the outer corner: push the edge in between the layers to narrow the ribbon. (Figure 8.)',{white:true})
   .draw([...body,...ribbon(.11,62)],'Tuck the remaining edge inside. (Figure 9.)',{white:true})
   .draw([...body,...ribbon(.09,-58)],'Crimp inside at the base of the ribbon, so that it swings down. (Figure 10.)',{white:true})
   .draw([flat([[0,-.5],[1.02,-.5],[1.31,0],[1.02,.5],[0,.5]]),...ribbon(.09,-58)],'Open the packet. The hexagon lies flat and the ribbon stays folded. (Figure 11.)',{white:true})
   .draw([flat([[0,-.5],[1.02,-.5],[1.31,0],[1.02,.5],[0,.5]]),...place([flat([[0,-.09],[1.1,-.09],[1.1,.09],[0,.09]])],{x:1.2})],'Reverse the ribbon once more so that it points straight out from the corner. (Figure 12.)',{white:true})
   .draw([flat([[.15,0],[.44,-.5],[1.02,-.5],[1.31,0],[1.02,.5],[.44,.5]]),flat([[.15,0],[.44,-.5],[.44,-.13]],{up:false}),flat([[.15,0],[.44,.5],[.44,.13]],{up:false}),...place([flat([[0,-.09],[1.1,-.09],[1.1,.09],[0,.09]])],{x:1.2})],'Fold the two corners A and B in, to complete the hexagon. (Figure 13.)',{white:true});
  s.fresh(sheet(HEX),'Turn over. This is the medallion base. From here the drawings leave out the ribbon and the flaps A and B. (Figures 14–15.)')
   .crease(spokes(6),'Crease all six lines through the centre: corner to corner, and middle to middle. (Figure 16.)')
   .crease(rows(6,[h/2],0),'Fold every edge to the centre and open. Repeat on all six sides, then turn over. (Figure 17.)')
   .crease(rows(6,[h/4],0),'Fold every edge to the far line and open. Turn over. (Figure 18.)')
   .crease(rows(6,[h*3/4],0),'Fold every edge to its nearest line. (Figure 19.)')
   .crease([...rows(6,[.25,.5],30)],'Fold each corner to the centre and to the half-way points. (Figure 20.)')
   .say('The pre-creasing is complete: a grid of small triangles with all their heights. (Figure 21.)');
  const w=twist(6,1/4,{turn:30});
  s.lines(w.lines,'Strengthen the marked creases: a small hexagon at the centre and six broad pleats that run out to the edges. (Figure 22.)')
   .collapse(w.lines,'Lift the centre into a small tower, let the pleats lean over, and flatten the tower by twisting it anticlockwise. The rest collapses and twists after it. (Figures 23–24.)',{root:[0,0],sym:6})
   .over('Turn over. (Figure 25.)');
  const R=.6,cap=r=>flat(ngon(6,r,30));
  s.draw([flat(ngon(6,R,30)),...fan(6,R*.98,true,0)],'Fold the top flaps over to the other side, one after another round the centre. Move only the upper layer. (Figure 26.)')
   .over('Turn over. (Figure 27.)')
   .draw([flat(ngon(6,R,30)),...around(6,[[R*.86,-.02],[R*.86,-.28],[R*.5,-.3]],{up:false}),cap(R*.62)],'Lift each corner pocket and squash it. (Figure 28.)')
   .draw([...around(6,blunt(R*.5,R*.82,R*1.12,.17),{up:false},30),flat(ngon(6,R,0)),cap(R*.62)],'Six squashed corners stand between the six sides. Turn over. (Figure 29.)')
   .draw([...fan(12,R*1.02,false,15)],'The back is a wheel of twelve wedges. (Figure 30.)')
   .draw([...fan(12,R*1.02,false,15),...around(12,[[R*.72,0],[R*1.06,-.07],[R*1.14,0],[R*1.06,.07]])].slice(0,13),'Narrow one wedge from both sides and squash its tip flat. (Figure 31.)')
   .draw([...fan(12,R*1.02,false,15),...around(12,kite(R*.62,R*.95,R*1.2,.1)).slice(0,1)],'Fold the small flap back to form a point. (Figure 32.)')
   .draw([...fan(12,R*1.02,false,15),...around(12,kite(R*.62,R*.95,R*1.2,.1)).slice(0,6)],'Repeat round the wheel. (Figure 33.)')
   .draw([...fan(12,R*1.02,false,15),...around(12,kite(R*.55,R*.92,R*1.24,.12))],'Squash and petal-fold the flaps between the points in the same way. (Figure 34.)')
   .draw([...around(24,kite(0,R*.9,R*1.2,.055),{up:false}),...around(12,kite(R*.5,R*.92,R*1.28,.11))],'Twelve double points are complete. Turn over. (Figure 35.)');
  const points=[...around(12,kite(.1,R*.86,R*1.28,.13)),...around(12,kite(.1,R*.7,R*1.02,.1),{up:false},15)];
  s.draw([...points,cap(R*.62)],'Twist the central hexagon a little further, so that the flaps round it loosen. (Figure 36.)')
   .draw([...points,...around(6,[[.1,-.1],[R*.8,-.16],[R*.62,.12],[.1,.1]]),flat(ngon(6,R*.45,0))],'Swing the upper flaps across, each over its neighbour. (Figure 37.)')
   .draw([...points,...around(6,[[.05,-.05],[R*.6,-.16],[R*.52,.13],[.05,.12]],{},12),...around(5,[[0,0],[.24,-.09],[.2,.12]],{up:false},8)],'Crumple the central layers unevenly with your fingertips to form the head of the rose. (Figure 38.)')
   .draw(handled([...points,...around(6,[[.05,-.05],[R*.6,-.16],[R*.52,.13],[.05,.12]],{},12),...around(5,[[0,0],[.26,-.1],[.21,.13]],{up:false},8),...around(3,[[0,0],[.13,-.06],[.1,.07]],{},40)],{w:.17,len:2.1,turn:14}),'Complete. The ribbon folded in steps 7–12 is ready to hang the medallion. (Figure 39.)');
});

export const leaves=program({id:'stem-and-leaves',title:'Stem and leaves',jp:'茎と葉っぱ',pages:[16],group:'flowers',paper:'A 1 : 2 rectangle',
  intro:'A stem with two pairs of leaves, to go with any of the flowers. All of it comes from pleats between a few diagonal folds.'},s=>{
  const u=1/4,W=8*u,H=16*u,y=n=>H-n*u;
  s.start(rect(W,H),'Take a 1 : 2 rectangle, colour up.')
   .crease([4,2,6,1,3,5,7].map(k=>[[[k*u,0],[k*u,H]],k<4?[0,1]:[W,1]]),'Divide the width into eight equal columns: halves, quarters, then eighths.',{show:2})
   .crease([2,8,10].map(n=>[[[0,y(n)],[W,y(n)]],[1,H]]),'Crease three lines across: two units, eight units and ten units from the top.',{show:3});
  const diag=[];for(let d=-15;d<=23;d+=2){diag.push({a:[0,-d*u],b:[W,W-d*u],k:'F'},{a:[0,d*u],b:[W,d*u-W],k:'F'});}
  s.lines(diag.map(l=>({...l,a:[l.a[0],l.a[1]+u*2],b:[l.b[0],l.b[1]+u*2],w:1})),'Add the diagonal grid.')
   .over('Turn over.');
  const V=(a,b,k)=>({a:[a[0]*u,y(a[1])],b:[b[0]*u,y(b[1])],k}),both=(a,b,k)=>[V(a,b,k),V([8-a[0],a[1]],[8-b[0],b[1]],k)];
  s.lines([...both([0,0],[2,2],'V'),...both([4,0],[2,2],'M'),...both([2,2],[2,6],'M'),...both([1,3],[1,7],'V'),...both([0,2],[1,3],'M'),...both([2,6],[4,8],'M'),...both([2,6],[0,8],'V'),
    ...both([4,8],[2,10],'M'),...both([2,10],[0,12],'M'),...both([2,12],[4,10],'V'),...both([2,12],[2,16],'M'),...both([1,11],[1,16],'V'),...both([0,10],[1,11],'M'),V([0,2],[8,2],'V'),V([0,8],[8,8],'V'),V([0,10],[8,10],'V')],'Strengthen these creases. The slanting lines gather the paper at each pair of leaves; the upright lines form the stem.');
  const w=u,part=(y0,y1)=>[flat([[-2*w,y0],[2*w,y0],[2*w,y1-w*1.4],[0,y1],[-2*w,y1-w*1.4]])],ears=y1=>[[-1,1],[1,1]].map(([sx])=>flat([[sx*2.2*w,y1-.1*w],[sx*.8*w,y1-.1*w],[sx*2.2*w,y1-1.9*w]],{up:false}));
  s.draw([...ears(1.9),...part(.9,1.9),...ears(1),...part(-.4,1)],'Fold everything together. The strip is now half as wide, with two gables; loose corners stand out beside each gable.')
   .draw([flat([[-w,-.4],[w,-.4],[w,1.7],[-w,1.7]]),...ears(1.9),...ears(1),flat([[-w,.95],[0,1.05],[w,.95],[w,1.4],[-w,1.4]])],'Fold both long sides to the middle to narrow the stem.');
  const leaf=(sx,yy,shape)=>flat((shape?[[.08,.0],[.45,0],[1,.45],[1,.82],[.8,1],[.45,1],[.08,.6]]:[[.06,0],[1,0],[1,1],[.06,1]]).map(([a,b])=>[sx*a*.62,yy+b*.52]));
  const stem=[flat([[-.26,-.7],[.26,-.7],[.26,1.6],[-.26,1.6]])];
  s.draw([...stem,...[.45,1.35].flatMap(yy=>[leaf(-1,yy),leaf(1,yy)])],'Turn over. Two pairs of square leaves lie across the stem.')
   .draw([...stem,...[.45,1.35].flatMap(yy=>[leaf(-1,yy,1),leaf(1,yy,1)])],'Fold the corners of every leaf behind to round them. The stem fits any of the flowers.');
});

export const pudding=program({id:'pudding-and-plate',title:'Pudding and plate',jp:'プリンとお皿',pages:[17],group:'flowers',paper:'One square',
  intro:'Fujimoto calls it a work with no crease lines at all: the finished surfaces are smooth. An octagon is gathered by eight pleats, and the middle is pushed up into a pudding.'},s=>{
  const k=sqrt(2)-1,a=(1-k)/2,oct=turn=>ngon(8,1,turn);
  s.start(rect(1,1),'Take a square, plain side up.',{white:true})
   .crease([[[0,0],[1,1]],[0,1]],'Crease both diagonals lightly near the corners; do not mark the middle.')
   .crease([[angleBisector([0,0],[1,0],[1,1]),[1,0]],[angleBisector([1,1],[0,1],[0,0]),[0,1]]],'Lay each side on a diagonal and pinch. The pinches show how much of each corner to fold.',{show:2})
   .folds([[[[a,0],[0,a]],[0,0]],[[[1-a,0],[1,a]],[1,0]],[[[a,1],[0,1-a]],[0,1]],[[[1-a,1],[1,1-a]],[1,1]]],'Fold the four corners in. The outline is a regular octagon.')
   .over('Turn over.');
  const O=oct(22.5),ap=cos(Math.PI/8);
  s.fresh(sheet(O),'The octagon is drawn larger from here. Work on all eight sides in turn.')
   .crease(rows(8,[ap*.62],0),'Fold each side inwards by the depth of the turned corners, and open.')
   .crease(rows(8,[ap*.2],0),'Turn over and fold each side to the crease on the far side. These creases cross to form an octagon in the middle.');
  const w=twist(8,.5,{turn:22.5});
  s.lines(w.lines,'Mark the pleats: a mountain and a valley at every corner of the middle octagon.')
   .collapse(w.lines,'Gather the edge at the eight arrows. The pleats turn round the centre and meet on the other side.',{root:[0,0],sym:8})
   .over('Turn over. Eight pleats spiral into the centre.');
  s.draw([...around(8,blunt(.2,.4,.62,.19),{},22.5),...around(8,kite(0,.22,.46,.09),{up:false},0),...around(8,[[0,0],[.3,-.05],[.3,.05]],{},22.5)],'Open every pleat at its outer end, push at the arrow and squash it. Eight round lobes appear.');
  const pud=(z,r1,r2,n=8)=>[...around(n,blunt(.42,.85,1.28,.36).map(p=>[...p,.02])),...ngon(n,r1,22.5).map((p,i,A)=>flat3([[...p,0.03],[...A[(i+1)%n],.03],[...A[(i+1)%n].map(v=>v*r2/r1),z],[...p.map(v=>v*r2/r1),z]])),flat3(ngon(n,r2,22.5).map(p=>[...p,z]))];
  s.draw(pud(.5,.55,.42),'Turn over and push the middle up from below. The pudding stands on its plate.',{eye:[-.35,-1,.95]})
   .draw(pud(.3,.62,.56),'Variation: use only the second set of creases, without the first. The pudding is wider and lower.',{eye:[-.35,-1,.95]});
});

export const bowl=program({id:'sweet-bowl',title:'Sweet bowl',jp:'菓子鉢',pages:[19],group:'containers',paper:'A sheet of A4 or B5 (1 : √2)',
  intro:'Two pentagons lie side by side in one sheet of writing paper. One becomes the floor, the other the wall of a five-sided bowl.'},s=>{
  const W=sqrt(2);
  s.start(rect(W,1),'Take a sheet with sides 1 : √2.')
   .fold([[W/2,0],[W/2,1]],[0,.5],'Fold it in half.')
   .fold([[0,.5],[W,.5]],[W*.75,0],'Fold it in half again.')
   .crease([[[0,.75],[W,.75]],[W*.75,.5]],'Crease the packet in half and open.')
   .crease([[[W/2,1],[W,.5]],[W/2,.5]],'Crease a diagonal and open.')
   .crease([[angleBisector([W/2,1],[W,1],[W,.5]),[W,1]]],'Halve the small angle beside the diagonal. This gives the slope of one side of a pentagon.')
   .unfold('Open the sheet.');
  const O=[W/2,0],ray=k=>polar(2,36*k);
  s.crease([1,2,3,4].map(k=>[[O,[O[0]+ray(k)[0],O[1]+ray(k)[1]]],k<3?[W,0]:[0,0]]),'With the sheet turned sideways, divide the straight angle at the middle of the long edge into five equal parts. Use the slope just found for the first fold.',{show:4});
  const R=.5,c=[W/2,.5],outer=ngon(5,R,90,c);
  s.fresh(sheet(rect(W,1)),'Through the centre, five creases to the corners and five to the sides mark a regular pentagon.',{lines:[...[...Array(10)].map((_,k)=>({a:c,b:[c[0]+polar(R*(k%2?cos(Math.PI/5):1),90+36*k)[0],c[1]+polar(R*(k%2?cos(Math.PI/5):1),90+36*k)[1]],k:k%2?'M':'V'})),...outer.map((p,i)=>({a:p,b:outer[(i+1)%5],k:'M'}))]});
  const t=twist(5,.5,{turn:90});
  s.fresh(sheet(t.outer),'Practice piece: fold the edges behind so that only the pentagon remains, and crease the 1/2 twist.',{lines:t.lines})
   .collapse(t.lines,'Twist. The pentagon closes to half its size.',{root:[0,0],sym:5})
   .over('Turn over: five pleats meet at the centre. Fold their tips behind to tidy the edge.');
  const two=[[W*.28,.5],[W*.72,.5]],r=.3;
  s.fresh(sheet(rect(W,1)),'For the bowl use a fresh sheet with two such centres. One will be the floor; the pleats round the other gather the wall.',{lines:two.flatMap((c,i)=>[...Array(10)].map((_,k)=>{const q=polar(k%2?.42:.52,i*36+36*k);return {a:c,b:[c[0]+q[0],Math.max(0,Math.min(1,c[1]+q[1]))],k:k%2?'V':'M'};}).concat(ngon(5,r,i*36,c).map((p,j,A)=>({a:p,b:A[(j+1)%5],k:'M'}))))});
  const wall=(n,hh)=>ngon(5,.6,90).map((p,i,A)=>{const q=A[(i+1)%5],o=v=>v.map(x=>x*1.42),m=[(p[0]+q[0])/2,(p[1]+q[1])/2].map(x=>x*1.62);return [flat3([[...p,0],[...q,0],[...o(q),hh*.55],[...m,hh],[...o(p),hh*.55]])];}).slice(0,n).flat();
  s.draw([flat([[-1,-.12],[1,.12],[.1,.1],[-.1,-.06]]),flat([[-.55,.5],[.0,.02],[.55,-.5],[.12,.08]],{up:false})],'Detail. At each corner of the floor pinch the two slanting creases together so that they stand up like a fin.')
   .draw([flat([[-.4,-.7],[-.4,.1],[.4,.55]]),flat([[-.4,.1],[-.1,.7],[.4,.55]],{up:false})],'Fold the fin over and tuck its tip behind the next side.')
   .draw([flat3(ngon(5,.6,90).map(p=>[...p,0])),...wall(4,.62)],'Work round the floor. The walls rise as the fins lock into one another; tuck the last one in at the arrow.',{eye:[.3,-1,.9]})
   .draw([flat3(ngon(5,.6,90).map(p=>[...p,0])),...wall(5,.62)],'Finished: a five-sided bowl for sweets, with a pointed wall on every side.',{eye:[.3,-1,.9]});
});
export default [rose,leaves,pudding,bowl];
