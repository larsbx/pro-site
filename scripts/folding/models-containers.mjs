// Booklet pages 20–25: boxes, cups, apple and grapes.
import {program} from './program.mjs';
import {tube,rect,sheet,flat,flat3,around,place,polar,lathe,icosahedron,triGrid,facesOf,ngon,sqrt} from './lib.mjs';
import {bisector,angleBisector} from './kernel.mjs';

const R3=sqrt(3);
/** Roll a strip into a ring, turn it and let the band close: three computed steps shared by every twisted tube. */
export function rollAndTwist(s,t,{roll,twist,shut,eye=[-.5,-1,.62],closed,white}){
  const root=[.5,t.H-.05],o={root,eye,white,open:true};
  s.collapse(t.lines.map(l=>l.k==='V'?{...l,k:'F'}:l),roll,{...o,to:t.rolled});
  s.draw(s.state.faces.map(f=>({poly:f.poly,up:true,at:f.poly.map(t.turned(360*t.skip/t.n*.5))})),twist,{eye,white,outline:s.state.outline});
  if(shut)s.collapse(t.lines,shut,{...o,open:false,to:closed||t.shut});
  return s;
}
const ringTube=o=>({...tube(o),n:o.n,skip:o.skip});

export const box=program({id:'box',title:'Box',jp:'Box',pages:[20],group:'containers',paper:'One sheet of A4',
  credit:'The booklet reprints English notes signed © S. Fujimoto.',
  intro:'A square box with no glue and no cuts. The paper is rolled into a square tube, and a twist of 90° closes the bottom.',
  check:'A band closes across a square tube exactly when it is as high as one side is wide; here both are 1.'},s=>{
  const W=5.25,H=W/sqrt(2),y=[.43,.86,1.86,2.72,3.2];
  s.start(rect(W,H),'Start with A4 paper, plain side up, long side across.',{white:true})
   .crease([bisector([0,0],[W,H]),[0,0]],'Bring one corner to the opposite corner. Pinch only at the edge: the pinch marks where the first fold goes.')
   .crease([[[W-1.25,0],[W-1.25,H]],[W,1]],'Fold the end of the sheet over at the mark and open. The end strip will become the overlap.')
   .crease([[[2,0],[2,H]],[0,1]],'Fold the rest in half and open.')
   .crease([[[[1,0],[1,H]],[0,1]],[[[3,0],[3,H]],[W,1]],[[[4,0],[4,H]],[W,1]],[[[5,0],[5,H]],[W,1]]],'Halve again. The sheet now has equal columns and a narrow overlap at the end.',{show:2})
   .crease([y[1],y[2]].map((v,i)=>[[[0,v],[W,v]],i?[1,H]:[1,0]]),'Crease two lines across, one column width apart. This is the band that will twist.',{show:2})
   .lines([0,1,2,3,4].map(k=>({a:[k,y[1]],b:[k+1,y[2]],k:'V'})),'In the band, crease the diagonal of every square, all in the same direction.')
   .folds([[[[0,y[0]],[W,y[0]]],[1,0]],[[[0,y[1]],[W,y[1]]],[1,.6]]],'Roll up one long edge: fold it over twice, up to the band.')
   .folds([[[[0,y[4]],[W,y[4]]],[1,H]],[[[0,y[3]],[W,y[3]]],[1,2.9]]],'Roll the other long edge over twice in the same way.');
  const t=ringTube({n:4,columns:5,below:.45,band:1,above:.86,skip:1});
  s.fresh(sheet(rect(t.W,t.H)),'The rolled strip, drawn as a single layer: wall, twisting band and wall. The narrow overlap is left out.',{lines:t.lines});
  rollAndTwist(s,t,{roll:'Bend it into a square ring and slide the end column inside the first. The overlap holds it closed.',
    twist:'Hold the two rims and turn them against each other. The diagonals fold in and the rims move together.',
    shut:'Twist through a full 90° until the band lies flat across the tube. Four triangles meet in the middle.'});
  s.collapse(t.lines,'Tuck the lower walls up inside the upper ones. This doubles the walls and locks the bottom.',{root:[.5,t.H-.05],eye:[-.5,-1,.9],to:t.up})
   .say('The finished box. Seen from below, the bottom shows the four folded triangles as an X.');
});

export const hexbox=program({id:'hexagonal-box',title:'Hexagonal box',jp:'Hexagonal Box',pages:[21],group:'containers',paper:'One sheet of A4',
  credit:'The booklet reprints English notes signed © S. Fujimoto.',
  intro:'The same procedure with six columns instead of four, and 60° creases. Fujimoto notes that it is easier than the square box.',
  check:'For six sides the band must be √3 times as high as a column is wide, so its creases stand at 60°. The band then closes after 120°.'},s=>{
  const W=6.55,H=W/sqrt(2),y0=1.35,y1=y0+R3;
  s.start(rect(W,H),'Start with A4 paper, plain side up, long side across.',{white:true})
   .crease([bisector([0,0],[W,H]),[0,0]],'Bring one corner to the opposite corner and pinch the edge, as for the square box.')
   .crease([[[6,0],[6,H]],[W,1]],'Fold the narrow end strip over at the mark and open it.')
   .crease([[[3,0],[3,H]],[0,1]],'Fold the remaining part in half and open.')
   .crease([[angleBisector([3,0],[0,0],[3,H]),[.2,.1]]],'To divide each half into three, lay the lower corner on the middle crease so that the fold ends at a 60° mark A.')
   .crease([1,2,4,5].map(k=>[[[k,0],[k,H]],k<3?[0,1]:[W,1]]),'Bring the end to A and fold; divide the other half in the same way. The sheet has six equal columns and the overlap.',{show:2})
   .crease([[[[0,y0/2],[W,y0/2]],[1,0]],[[[0,y0],[W,y0]],[1,0]]],'Fold up the lower edge and crease again along its top.',{show:2})
   .crease([[[0,y1],[W,y1]],[1,H]],'Take the 60° line from the foot of a column. Where it meets the next column, crease across.')
   .lines([0,1,2,3,4,5].map(k=>({a:[k,y0],b:[k+1,y1],k:'V'})),'In the band between the two lines, crease the slanting line in every column.')
   .folds([[[[0,y0/2],[W,y0/2]],[1,0]],[[[0,H-.8],[W,H-.8]],[1,H]]],'Roll in both long edges.');
  const t=ringTube({n:6,columns:7,below:.68,band:R3,above:.95,skip:2});
  s.fresh(sheet(rect(t.W,t.H)),'The rolled strip, drawn as a single layer. The last column will lie under the first.',{lines:t.lines});
  rollAndTwist(s,t,{roll:'Bend the strip into a hexagonal ring and slide the ends together.',
    twist:'Turn the lower rim against the upper one. All the slanting creases fold inwards.',
    shut:'Continue to 120°. The band closes and six triangles meet at the centre.'});
  s.collapse(t.lines,'Tuck the lower walls up inside. The hexagonal box is finished.',{root:[.5,t.H-.05],eye:[-.5,-1,.9],to:t.up});
});

export const coffee=program({id:'coffee-cup',title:'Coffee cup',jp:'コーヒーカップ',pages:[22],group:'containers',paper:'A 2 × 1 rectangle',
  credit:'© Shuzo Fujimoto 1983, from the booklet of the British Origami Society convention, spring 1983.',
  intro:'A cup with a handle and a foot, all from one rectangle. The nine equal parts come from the convergent method, which needs no ruler.'},s=>{
  const W=9,H=4.5,rim=.75,band=R3;
  s.start(rect(W,H),'Take a 2 × 1 rectangle and divide the long side into ninths.');
  // The convergent sequence of the booklet: each fold halves the remaining error.
  const seq=[['L',.78],['L'],['L'],['R'],['R'],['R'],['L'],['L'],['L'],['R'],['R'],['R']];let x=.78,marks=[.78];
  for(const [side] of seq.slice(1)){x=side==='L'?x/2:(1+x)/2;marks.push(x);}
  s.crease(marks.slice(1,7).map((m,i)=>[[[m*W,0],[m*W,H]],i<3?[0,1]:[W,1]]),'Convergent method: start from any point. Fold the left end to the last mark three times, then the right end to the last mark three times.',{show:3})
   .fresh(sheet(rect(W,H)),'Repeat the same six folds. Every fold halves the error, so after twelve folds the marks are ninths to within 1/4096 of the first error.',{lines:marks.slice(6).map(m=>({a:[m*W,0],b:[m*W,H],k:'V'})),labels:marks.slice(6).map(m=>({p:[m*W,H],t:Math.round(m*9)+'/9',off:[0,-7]}))})
   .crease([1,2,3,4,5,6,7,8].map(k=>[[[k,0],[k,H]],k<5?[0,1]:[W,1]]),'Crease all the ninths.',{show:2})
   .lines([0,1,2,3,4,5,6,7,8].map(k=>({a:[k,0],b:[k+1,band],k:'V'})),'Make the 60° creases along the lower edge: bring each marked point onto the next crease. Six of them are needed for the base.')
   .crease([[[0,band],[W,band]],[1,0]],'Crease across through the upper ends of the slanting lines.')
   .fold([[0,H-rim],[W,H-rim]],[1,H],'Fold the top edge behind to make a firm rim.',{mountain:true})
   .folds([[[[0,H-rim-.6],[.5,H-rim]],[0,H-rim]],[[[0,1.9],[1.9,0]],[0,0]]],'Fold in the upper left corner a little, then the lower left corner as far as shown. This end becomes the handle.');
  const t=ringTube({n:6,columns:7,below:0,band,above:H-rim-band,skip:2});
  s.fresh(sheet(rect(t.W,t.H)),'The seven columns that make the cup, drawn as one layer. The two columns of the handle project at the side.',{lines:t.lines});
  rollAndTwist(s,t,{roll:'Bend the strip into a hexagonal tube. Slide the plain end into the pocket behind the handle.',twist:'Push the slanting creases in with a finger and twist the lower edge.',shut:'Twist until the bottom closes. Leave a little of the edge standing out: it is the foot of the cup.'});
  const cup=facesOf(s.state),Z=H-rim-band;
  s.draw([...cup,flat3([[1,0,Z*.98],[1.75,0,Z*.72],[1.75,0,Z*.5],[1,0,.12]]),...around(6,[[.98,0,0],[1.32,-.12,-.3],[.68,-1.02,-.3],[.5,-.85,0]].map(p=>p))],'Turn the handle outwards and open it. The coffee cup is complete.',{eye:[-.25,-1,.45]});
});

export const footcup=program({id:'cup-with-large-base',title:'Cup with a large base',jp:'台の大きいカップ',pages:[23],group:'containers',paper:'A 1 : 2 rectangle',
  intro:'A hexagonal cup on a wide foot. In a second version the rim is pleated; pulled open, it turns into a goblet.'},s=>{
  const W=7,H=3.5,b=R3;
  s.start(rect(W,H),'Take a 1 : 2 rectangle.')
   .crease([1,2,3,4,5,6].map(k=>[[[k,0],[k,H]],k<4?[0,1]:[W,1]]),'Divide the long side into seven equal parts by the convergent method (page 35).',{show:2})
   .lines([1,2,3,4,5,6,7].map(k=>({a:[k,0],b:[k-1,b],k:'V'})),'Add a 60° line in every part, from the foot of one column to the next.')
   .crease([[[0,b],[W,b]],[1,0]],'Crease across through the upper ends of the slanting lines.')
   .crease([[[0,b-.28],[W,b-.28]],[1,0]],'Add the horizontal line A a little below it. Its exact height is up to you; it sets the size of the foot.',{labels:[{p:[W,b-.28],t:'A',off:[12,4]}]});
  const t=ringTube({n:6,columns:7,below:0,band:b,above:H-b,skip:2,lean:-1});
  s.fresh(sheet(rect(t.W,t.H)),'Fold the uprights as mountains and the slanting lines as valleys.',{lines:t.lines});
  rollAndTwist(s,t,{roll:'Close the sheet into a hexagonal tube, the last part under the first.',twist:'Twist the lower part. It gathers under the cup.'});
  const foot=(r,z)=>around(6,[[.5,-.86*1,0],[1,0,0],[r,.35,z],[r*.72,-r*.72,z]].map(p=>p)),wall=o=>lathe(6,[[1,0],[1,o]],{cap:false});
  s.draw([...foot(1.75,-.42),...wall(1.77)],'Flatten the twist and fold along the line A, so that the gathered paper spreads into a wide foot.',{eye:[-.4,-1,.42]});
  const pl=[];for(let k=0;k<7;k++)pl.push({a:[k+.2,H],b:[k+.2,b-.05],k:'M'},{a:[k+.8,H],b:[k+.8,b-.05],k:'M'},{a:[k+.0001,H],b:[k+.0001,b-.25],k:'V'},{a:[k+.2,b-.05],b:[k,b-.25],k:'M'},{a:[k+.8,b-.05],b:[k+1,b-.25],k:'M'},{a:[k+1,0],b:[k,b-.25],k:'V'});
  s.fresh(sheet(rect(W,H)),'Second version. Add a narrow pleat at every upright and a rim line near the top.',{lines:[...pl,{a:[0,H-.5],b:[W,H-.5],k:'M'}]})
   .draw([...foot(1.6,-.4),...lathe(6,[[.72,0],[.72,1.3],[.8,1.55]],{cap:false})],'Fold it the same way. The pleats narrow the cup and stiffen its rim.',{eye:[-.4,-1,.42]})
   .draw([...lathe(6,[[1.05,-.75],[.3,-.35],[.22,0]],{cap:false}),...lathe(12,[[.22,0],[.62,.28],[.82,.75],[.78,1.25]],{cap:false})],'Pull the pleats at the top open: the cup swells into a goblet.',{eye:[-.4,-1,.35]});
});

export const apple=program({id:'apple',title:'Apple',jp:'りんご',pages:[24],group:'containers',paper:'One square',
  intro:'A round apple with a leaf at the stalk. The top closes with the slanting pleats of the twist and the bottom is tucked in.'},s=>{
  const w=1/R3*1.0;
  s.start(rect(1,1),'Start with a square.')
   .crease([[[0,.5],[1,.5]],[0,0]],'Fold in half and open.')
   .crease([[[1,1],[1-1/R3,0]],[1,0]],'Hold the upper right corner and lay the right edge on the middle line. The crease makes 30° with the side.')
   .fold([[1-1/R3,0],[1-1/R3,1]],[0,.5],'Fold the left part over at the foot of that crease. The rectangle that remains has sides 1 : √3.')
   .say('Use only the 1 : √3 rectangle. Turn the paper upright.');
  const r=rect(w,1);
  s.fresh(sheet(r),'The rectangle, drawn alone.')
   .crease([[[[0,1/3],[w,2/3]],[0,1]],[[[w,1/3],[0,2/3]],[w,1]]],'Crease two lines at 30° through the middle.',{show:2})
   .crease([[[[0,0],[w,1/3]],[w,0]],[[[w,0],[0,1/3]],[0,0]],[[[0,2/3],[w,1]],[0,1]],[[[w,2/3],[0,1]],[w,1]]],'Fold the ends to these creases to add parallel lines at both ends.',{show:2})
   .lines(triGrid(w,1,1/6,{along:'y'}),'Halve the spaces until six rows of triangles cover the sheet.')
   .crease([[[w*.66,0],[w*.66,1]],[w,.5]],'Fold one long side in at a third and open: this strip becomes the top of the apple.');
  const teeth=[0,1,2,3,4,5].flatMap(k=>{const y=k/6;return [{a:[w*.5,y+.02],b:[w*.95,y+.14],k:'M'},{a:[w*.95,y+.14],b:[w*.95,y+.02],k:'M'},{a:[w*.5,y+.02],b:[w*.95,y+.02],k:'V'},{a:[0,y+.14],b:[w*.22,y+.05],k:'M'},{a:[0,y+.05],b:[w*.22,y+.05],k:'V'}];});
  s.lines(teeth,'Strengthen one tooth in every row on both sides. Each tooth folds up over the next.')
   .draw([flat([[0,0],[.6,0],[.6,1.1],[0,1.1]]),...[0,1,2,3,4,5].map(k=>flat([[.58,k*.18+.02],[.98,k*.18+.2],[.6,k*.18+.24]]))],'Fold the teeth one by one: behind, up, and flat. The side curls as you go.');
  const body=(o={})=>lathe(12,[[.42,-1],[.86,-.72],[1.05,-.1],[.95,.45],[.6,.68],[.3,.52],[.12,.46]],{cap:false,...o}),leaf=[flat3([[.02,0,.45],[.42,-.1,1],[.62,.02,1.12],[.3,.12,.72]])];
  s.draw([...lathe(12,[[1.02,-1.2],[1.05,-.1],[.95,.45],[.6,.68],[.3,.52],[.12,.46]],{cap:false}).filter((_,i)=>i%12<8)],'Bend the sheet round so that the teeth meet in the middle. They overlap like the blades of a fan.',{eye:[.3,-1,.9]})
   .draw([...lathe(12,[[1.02,-1.2],[1.05,-.1],[.95,.45],[.6,.68],[.3,.52],[.12,.46]],{cap:false}).filter((_,i)=>i%12<11),...leaf],'Leave the last tooth standing: it is the leaf. Slide one long edge into the other at the arrows.',{eye:[.3,-1,.9]})
   .draw([...lathe(12,[[1.02,-1.2],[1.05,-.1],[.95,.45],[.6,.68],[.3,.52],[.12,.46]],{cap:false}),...leaf],'Close the tube and press the top into a hollow.',{eye:[.3,-1,.9]})
   .draw(lathe(12,[[.2,1],[.42,1.02],[.9,.72],[1.05,.1],[.95,-.45],[.7,-.68]].reverse(),{cap:true}),'Turn upside down. Fold the lower edge in with small slanting pleats, the same way round as the top.',{eye:[.3,-1,.7]})
   .draw([...body(),...leaf],'Turn back and round out the sides with a finger. The apple is ready.',{eye:[.3,-1,.7]});
});

export const grapes=program({id:'grapes',title:'Grapes',jp:'ぶどう',pages:[25],group:'containers',paper:'Rectangles for the berries and strips for the stalk',
  intro:'Each berry is an icosahedron: twenty equal triangles closed without glue. The berries plug into a knotted strip.',
  check:'The berry is drawn as an exact regular icosahedron.'},s=>{
  const H=1,W=1.42;
  s.start(rect(W,H),'Lay out the sheet. Hold a corner and lay the edge on the middle line to find 60°.')
   .crease([[[0,0],[1/R3,1]],[0,1]],'Crease the 60° line from the lower corner. It meets the upper edge at the width of one berry sheet.')
   .lines([{a:[1/R3,0],b:[1/R3,1],k:'V'},{a:[W-.17,0],b:[W-.17,1],k:'V'}],'Cut here, and cut a narrow strip from the other end for the stalk.',{labels:[{p:[1/R3,0],t:'✂',off:[0,17]},{p:[W-.17,0],t:'✂',off:[0,17]}]});
  const w=1/R3;
  s.fresh(sheet(rect(w,1)),'Take the berry sheet.')
   .fold([[w/2,0],[w/2,1]],[0,.5],'Fold it in half lengthwise.')
   .crease([[[w*.75,0],[w*.75,1]],[w,.5]],'Crease in half again and open.')
   .crease([[[w/2,0],[w,w/2/R3]],[w,0]],'Turn up the lower corner to make a 30° crease.')
   .crease([1,2,3,4,5].map(k=>{const y=k*w/2/R3,o=k%2;return [[[w/2,o?y+w/2/R3:y],[w,o?y:y+w/2/R3]],[w*.75,0]];}),'Fold the strip over and over along alternating slants, like a paper fan of triangles.',{show:2})
   .unfold('Open the sheet.')
   .lines(triGrid(w,1,1/6,{along:'y'}),'Complete the net: four rows of equal triangles, six along each row.');
  s.fresh(sheet(rect(1,w)),'Turn the sheet sideways. The berry needs three of the four rows, and five of the six triangles along.',{lines:triGrid(1,w,1/6)})
   .fold([[0,w*.75],[1,w*.75]],[.5,w],'Fold the top row behind.',{mountain:true})
   .lines([0,1,2,3,4,5].flatMap(k=>[{a:[k/6,w/2],b:[(k+.5)/6,w*.75],k:'M'},{a:[(k+.5)/6,w*.75],b:[(k+1)/6,w/2],k:'M'}]),'Strengthen the zigzag below the edge.')
   .crease([[[[1,0],[.75,w*.75]],[1,w*.7]]],'Crease the slanting line at the end. The end triangle will slide into the other end.');
  const eye=[.25,-1,.55];
  s.draw(icosahedron({skip:i=>i%4===3||i===16||i===17||i===18}),'Close five triangles round one point. The sheet rises into a cap; the triangle X is left over between two of them.',{eye})
   .draw([flat([[0,0],[.5,.06],[.3,1]]),flat([[.5,.06],[.75,.2],[.3,1]],{up:false})],'Fold the flap X in half and flatten it. For berries with a stalk, leave X standing outside; for plain berries fold it inside.')
   .draw(icosahedron({skip:i=>i%4===3}),'Go round the middle row. The corner Y slides into the pocket Z.',{eye})
   .draw(icosahedron({skip:i=>i===3||i===7}),'Fold in the last triangles along the other edge.',{eye})
   .draw([...icosahedron(),flat3([[0,0,.98],[-.55,-.1,1.35],[-.3,.05,.95]])],'The berry is closed, with a small point X to plug in.',{eye});
  s.fresh(sheet(rect(.34,1.4)),'Now the stalk. Take a long strip.')
   .fold([[.17,0],[.17,1.4]],[0,.7],'Fold it in half lengthwise.')
   .fold([[.255,0],[.255,1.4]],[.34,.7],'Fold it in half again.')
   .draw([flat([[-.09,-1.2],[.09,-1.2],[.09,0],[-.09,0]]),...place([flat(ngon(5,.34,90)),flat([[-.32,.1],[.32,.1],[.2,-.27]],{up:false}),flat([[-.32,.1],[.2,-.27],[.0,-.05]])],{y:.2}),flat([[-.05,.42],[.1,.42],[.32,1.1],[.17,1.16]])],'Tie a loose knot in the strip and pull it flat. The knot is a small pentagon.')
   .draw([flat([[-.14,-1.2],[.1,-1.2],[.16,-.2],[-.1,-.2]]),flat(ngon(5,.36,90)),flat([[-.12,.25],[.12,.25],[-.2,1.1],[-.42,1]]),flat([[-.2,.3],[.05,.3],[-.05,.05]],{up:false})],'The layers beside the knot form pockets. Push the point X of a berry into each pocket.');
  const C=[[0,0,0],[1.5,.1,.1],[-1.45,.2,.2],[.75,.2,-1.2],[-.8,.1,-1.15],[0,.2,-2.3],[.05,1.1,-.6],[1.3,1,.6]];
  s.draw([...C.flatMap((c,i)=>icosahedron({c,r:.82}).map(f=>({...f,at:f.at}))),flat3([[-.1,0,.8],[.12,0,.8],[.45,0,2],[.2,0,2]])],'Add berries at every knot until the bunch is full.',{eye:[.25,-1,.3]});
});
export default [box,hexbox,coffee,footcup,apple,grapes];
