// Booklet pages 2–6: two first stars, the basic forms, other polygons, roots.
import {program} from './program.mjs';
import {bisector,angleBisector,meet,add,polar} from './kernel.mjs';
import {twist,through,carry,ngon,rect,sheet,around,kite,flat,flowers,rad,place,lerp,mid,tan,cos,sin,sqrt} from './lib.mjs';

const O=[.5,.5],A=[0,1],B=[0,0],C=[1,0],D=[1,1];
/** Page 2: G on the left edge, from the crease through C that lays B on OE. */
export function starPoints(){
  const u=polar(1,67.5),w=[O[0]-C[0],O[1]-C[1]],b=w[0]*u[0]+w[1]*u[1],t=-b+sqrt(b*b-(w[0]**2+w[1]**2-1));
  const E=meet(O,add(O,u),A,D),B1=[O[0]+t*u[0],O[1]+t*u[1]],F=meet(...bisector(B,B1),B,D),G=meet(...bisector(B,F),A,B);
  return {E,B1,F,G};
}
const penta=(R,turn,c)=>twist(5,.25,{R,turn,c});

export const star=program({id:'star',title:'Star',jp:'星',pages:[2],group:'first',paper:'One square, coloured side down',
  intro:'The first model of the booklet. Folding alone finds a regular pentagon in a square; twisting that pentagon makes a five-pointed star.',
  check:'The construction places G at 0.4196 of the side; an exact 36° needs 0.4208. The angle is off by about 0.13°.'},s=>{
  const {E,B1,F,G}=starPoints(),g=360+Math.atan2(G[1]-.5,G[0]-.5)*180/Math.PI,R=Math.hypot(G[0]-.5,G[1]-.5);
  s.start(rect(1,1),'Start with a square, plain side up. Call the corners A, B, C, D and the centre O.',{white:true,labels:[{p:A,t:'A',off:[-9,0]},{p:B,t:'B',off:[-9,6]},{p:C,t:'C',off:[9,6]},{p:D,t:'D',off:[9,0]},{p:O,t:'O',dot:true}]})
   .fold([A,C],B,'Fold the square in half along the diagonal AC, bringing B up to D.')
   .fold([O,D],C,'Fold the triangle in half again.')
   .crease([angleBisector(O,D,A),A],'Halve the angle at the centre: bring the lower fold to the upright edge, crease, and open.')
   .crease([angleBisector(O,D,[.5,1]),A],'Halve the angle nearest D once more. This last crease will meet the edge AD at E.')
   .unfold('Open the sheet. The crease OE stands 22.5° from OD.')
   .crease([bisector(B,B1),B],'Keep C fixed and swing B round until it touches the crease OE. Where this fold crosses the diagonal BD is the point F.',{labels:[{p:E,t:'E',dot:true},{p:F,t:'F',dot:true},{p:C,t:'C',off:[9,6]}]})
   .fold(bisector(B,F),B,'Fold corner B to F. The fold meets the left edge at G.',{labels:[{p:F,t:'F',dot:true},{p:G,t:'G',off:[-10,4]}]})
   .fold([B,D],C,'Fold in half along the diagonal BD.');
  const half=angleBisector(O,D,G),h=g-36,ax=polar(1,h),q=add(O,ax.map(v=>v*.25*R*cos(rad(36))));
  s.fold(half,D,'Bring the folded edge OD across so that it lies on OG. The rest of the angle at O is now almost exactly 36°, half of the 72° just folded.',{labels:[{p:G,t:'G',off:[-10,4]},{p:O,t:'O',off:[8,12]}]})
   .fold([O,G],[.2,.2],'Fold the remaining strip behind along OG. All the layers now share one 72° wedge.',{mountain:true})
   .crease([[q,[q[0]-ax[1],q[1]+ax[0]]],O],'Bring the tip O to the middle of the wedge, press the crease KL through every layer, and open it.')
   .unfold('Open the sheet. Five creases meet at O and KL has become a small regular pentagon.');
  const T=penta(R,g,O),pent=T.outer;
  s.folds(pent.map((p,i)=>[[p,pent[(i+1)%5]],ngon(5,1,g+36,O)[i],{mountain:true}]).filter(([l,m])=>{const x=[0,1].flatMap(a=>[0,1].map(b=>[a,b]));return x.some(c=>Math.sign((l[1][0]-l[0][0])*(c[1]-l[0][1])-(l[1][1]-l[0][1])*(c[0]-l[0][0]))<0);}),'Fold the edges of the square behind along the five sides of the pentagon.');
  const st=s.state,cs=through(st,T.lines);
  s.collapse(cs,'Pinch the marked mountains and valleys together and turn the centre: all five pleats lie down at once.',{root:O})
   .over('Turn over.');
  const inner=.21,arm=[[inner,0],[.36*cos(rad(36)),-.36*sin(rad(36))],[1,0],[.36*cos(rad(36)),.36*sin(rad(36))]];
  s.draw([...around(5,arm,{},90),...around(5,[[0,0],[.36*cos(rad(36)),-.36*sin(rad(36))],[.62,0]],{up:false},90)],'Fold the five loose corners at the centre outwards along the creases shown, one after another.')
   .draw([...around(5,arm,{},90),flat(ngon(5,.36,126),{up:false})],'Flatten the folded corners so that they frame a small pentagon.')
   .draw([...around(5,[[.14,.1],[.3*cos(rad(36)),-.34*sin(rad(36))],[1,0],[.36*cos(rad(36)),.36*sin(rad(36))]],{},90),flat(ngon(5,.2,126),{up:false})],'Turn over. The star is complete, with its twist showing at the centre.');
});

/* ---------- page 6 (used by page 3) ---------- */
/** Zigzag points on a strip of width 1: Z₀ is the top right corner, |Z₀-side corner Zₖ| = √k measured along the edge. */
export const zig=k=>k===0?[0,1]:[-sqrt(k),k%2?0:1];
export const roots=program({id:'roots',title:'Square-root lengths',jp:'√の長さを求める方法',pages:[6],group:'forms',paper:'A long strip; its width is the unit',
  intro:'One zigzag fold, repeated along a strip, marks off √2, √3, √4 and so on. Fujimoto uses it to place a flower on a strip with a stem, as in the shooting star on page 3.',
  check:'Each point is computed from the fold before it and agrees with √n exactly.'},s=>{
  const L=5.6;
  s.start([[-L,0],[0,0],[0,1],[-L,1]],'Take a long strip of width 1.',{labels:[{p:[0,.5],t:'1',off:[12,4]}]});
  for(let k=1;k<=6;k++){
    // The crease through Z_k−1 … lands the end corner of the strip on the edge it is measured along.
    const P=zig(k),Q=zig(k+1),corner=k%2?[0,1]:[0,0];
    if(k===1)s.crease([[zig(0),P],[0,0]],'Fold the end corner up to the opposite edge. The crease is the diagonal of a unit square: its length is √2.',{labels:[{p:mid(zig(0),P),t:'√2',off:[-10,-4]}]});
    s.crease([[P,Q],corner],k===1?'Hold the lower end of that crease and bring the diagonal down onto the lower edge. The new crease meets the upper edge at √2 from the corner.'
      :`Hold the last point and bring the end corner of the ${k%2?'upper':'lower'} edge onto the same edge further along. The crease meets the ${k%2?'upper':'lower'} edge at √${k+1}${k===3?' = 2':''}.`,
      {labels:[{p:Q,t:'√'+(k+1),dot:true,off:[0,k%2?-9:16]}]});
  }
  s.say('Read the lengths along the edges: every zigzag point lies at √n from the end of the strip. Flowers with a stem use these marks.',{labels:[2,3,4,5,6,7].map(k=>({p:zig(k),t:'√'+k,off:[0,k%2?16:-9]}))});
});

/** A strip whose end carries a regular n-gon, corner to the stem, with the folds that make the stem narrow. */
export function stem(n,{len,ratio=1/2,reach}){
  const h=.5,free=l=>({...l,k:'U'}),near=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<1e-7,R=n===6?1/sqrt(3):1/(2*sin(rad(72))),c=[-R*(n===6?1:cos(rad(36))),h],V=ngon(n,R,180,c);
  const box=[[-len,0],[0,0],[0,1],[-len,1]],H=V[0],U=V[n-1],Lw=V[1],T=[H[0]-reach,h];
  const up=U[1]>Lw[1]?U:Lw,lo=U[1]>Lw[1]?Lw:U,walls=[];
  V.forEach((p,i)=>{const q=V[(i+1)%n];const onEdge=Math.abs(p[1]-q[1])<1e-9&&(Math.abs(p[1])<1e-9||Math.abs(p[1]-1)<1e-9)||Math.abs(p[0])<1e-9&&Math.abs(q[0])<1e-9;if(!onEdge)walls.push({a:p,b:q,k:'M'});});
  const stemLines=[{a:T,b:up,k:'M'},{a:T,b:lo,k:'M'},{a:T,b:[-len,h],k:'M'},{a:H,b:T,k:'V'}];
  const tw=twist(n,ratio,{R,turn:180,c});
  const pleats=tw.lines.flatMap(l=>{const inner=tw.inner.some(p=>Math.hypot(p[0]-l.b[0],p[1]-l.b[1])<1e-9);if(inner)return [l];
    const d=[l.b[0]-l.a[0],l.b[1]-l.a[1]],m=Math.hypot(...d),corner=V.some(p=>Math.hypot(p[0]-l.b[0],p[1]-l.b[1])<1e-7);
    return corner?[l]:carry(l.a,d.map(v=>v/m),l.k,[...walls,...stemLines],box);});
  const core=l=>tw.inner.some(p=>near(p,l.a));
  return {R,c,V,box,H,T,up,lo,walls,tw,lines:[...walls.map(free),...stemLines.map(free),...pleats.map(l=>core(l)?l:free(l))]};
}

export const shooting=program({id:'shooting-star',title:'Shooting star',jp:'流れ星',pages:[3],group:'first',paper:'A long strip, about 1 : 4',
  intro:'A pentagon at the end of a strip becomes the star; the rest of the strip is its trail.'},s=>{
  const q=stem(5,{len:3.4,ratio:1-2*tan(rad(36))/(tan(rad(60))+tan(rad(36))),reach:.618}),L=3.4,A=q.V[2],B=q.V[3],to=(p,o)=>{const d=Math.hypot(p[0]-o[0],p[1]-o[1]);return bisector(o,[-sqrt(d*d-(p[1]-.5)**2),.5])[0];};
  s.start(q.box,'Take a long strip.')
   .crease([[[0,.5],[-L,.5]],[-1,0]],'Fold it in half lengthwise and open. This is the centre line.')
   .crease([[[0,1],[-1,0]],[0,0]],'Fold the end corner up at 45°.')
   .crease([[zig(1),zig(2)],[0,1]],'Bring the slanting edge down onto the lower edge: the first two marks of the square-root zigzag.')
   .crease([[zig(2),zig(3)],[0,0]],'Repeat from the upper edge for the next mark.')
   .lines([{a:q.up,b:q.H},{a:q.H,b:q.lo},{a:A,b:q.lo},{a:B,b:q.up}],'With these marks as guides, lay off a regular pentagon at the end of the strip. Its corner D lies on the centre line.',{labels:[{p:q.H,t:'D',dot:true},{p:A,t:'A',off:[11,12]},{p:B,t:'B',off:[11,0]}]})
   .folds([[[A,q.lo],[0,0],{mountain:true}],[[B,q.up],[0,1],{mountain:true}]],'Fold the two corners at the end behind.')
   .unfold('Open the two corners again.')
   .crease([[A,to(A,B)],B],'Take A as the pivot and lay B on the centre line. The crease gives the point G.',{labels:[{p:A,t:'A',off:[11,12]},{p:B,t:'B',off:[11,0]}]})
   .crease([[B,to(B,A)],A],'Take B as the pivot and lay A on the centre line: the point F. F and G are two corners of the inner pentagon.',{labels:[{p:q.tw.inner[2],t:'G',dot:true,off:[-9,12]},{p:q.tw.inner[3],t:'F',dot:true,off:[-9,-4]}]})
   .collapse(q.lines,'Crease the inner pentagon, its pleats and the two long lines that narrow the strip. Fold everything together: corners behind, trail in half, pleats round the centre.',{root:q.c,open:true})
   .over('Turn over to press the pleats flat, then turn back. The star flies ahead of its trail.');
});

const HEX=(ratio,shift)=>twist(6,ratio,{shift});
const FINISH=[()=>flowers.pinwheel(),()=>flowers.narcissus(),()=>flowers.snow(),()=>flowers.arrowhead(),()=>flowers.handle(),()=>flowers.saucer()];
const FORMS=[
  [1/2,false,'1/2','Pinwheel (1)','The folded packet is a plain hexagon. Folding its corners to the centre in turn makes the pinwheel of page 7.'],
  [1/3,false,'1/3','Narcissus (17)','A six-pointed star with the inner hexagon on top: the narcissus of page 8.'],
  [1/2,true,'1/2, shifted','Snow flower (18)','The inner hexagon is turned by half a side, so the pleats meet the edges squarely. The pleats open into the double petals of the snow flower.'],
  [3/8,true,'3/8, shifted','Arrowhead (37)','A smaller centre makes longer points: the arrowhead.'],
  [1/4,false,'1/4','Handle (50)','The pleats now overlap in the middle. A second round of pleats across the first gives the six-spoked handle.'],
  [1/4,true,'1/4, shifted','Tea saucer (58)','The six points meet exactly at the centre when seen from behind.']];
export const forms=program({id:'basic-forms',title:'Basic forms',jp:'基本の形と作品例',pages:[4],group:'forms',paper:'Regular hexagons',
  intro:'Everything in the booklet grows from one move: crease a small polygon in the middle of a larger one, join them by pleats, and twist. Two choices matter: the ratio O1 : O2 from the centre to the inner and outer polygon, and whether the inner polygon is turned (shifted, ずれ).',
  check:'The number in brackets is Fujimoto’s own number for the finished work. Every collapse here is folded exactly.'},s=>{
  FORMS.forEach(([r,shift,name,work,note],i)=>{const T=HEX(r,shift);
    s.fresh(sheet(T.outer),`Ratio ${name}. Crease the inner hexagon and one pair of pleat lines at each of its corners.`,{lines:T.lines.map(l=>({...l,w:1.6})),labels:[{p:[0,0],t:'O',off:[0,5]},{p:T.outer[5],t:['2','3','2','8','4','4'][i],off:[9,12]}]})
     .collapse(T.lines,`Twist. ${note}`,{root:[0,0],sym:6}).draw(FINISH[i](),`Finished work after more folding of the pleats: ${work}.`);});
  const q=stem(6,{len:2.4,ratio:1/3,reach:1/sqrt(3)});
  s.fresh(sheet(q.box),'A flower on a stem. Place the hexagon at the end of a 1 : 2 strip and add two long mountains from its widest points to the centre line.',{lines:q.lines.map(l=>({...l,k:'F',w:1.5}))})
   .collapse(q.lines,'The corners go behind and the strip narrows as the hexagon twists: flower and stem from one sheet.',{root:q.c});
});

const NAMES={3:['Triangle','正三角形'],4:['Square','正方形'],5:['Pentagon','正五角形'],7:['Heptagon','正七角形']};
export const polygons=program({id:'other-polygons',title:'Beyond the hexagon',jp:'正六角形以外の他の多角形への拡張',pages:[5],group:'forms',paper:'A regular triangle, square, pentagon and heptagon',
  intro:'The shifted twist works for every regular polygon. Fujimoto keeps OA : OB = 4 : 1 and folds four of them.',
  check:'For the triangle, the ratio 4 : 1 makes the inner triangle join the midpoints of the sides, exactly as drawn in the booklet.'},s=>{
  for(const n of [3,4,5,7]){const T=twist(n,1/4,{shift:true,turn:90});
    s.fresh(sheet(T.outer),`${NAMES[n][0]} (${NAMES[n][1]}). Mark B at a quarter of the way from the centre O to the corner A, and crease the inner ${NAMES[n][0].toLowerCase()} with its pleats square to the edges.`,{lines:T.lines.map(l=>({...l,w:1.6})),labels:[{p:T.outer[1],t:'A',off:[-9,8]},{p:[0,0],t:'O',off:[0,5]}]})
     .collapse(T.lines,'Twist the centre until every pleat lies flat.',{root:[0,0],sym:n})
     .over(n===3?'Turn over: three pleats meet at the centre.':n===4?'Turn over: four pleats meet at the centre.':`Turn over: ${n===5?'five':'seven'} rhombic petals meet at the centre.`)
     .draw(flowers.points(n<5?2*n:n),`Fold the free edges behind to sharpen the points. The ${NAMES[n][0].toLowerCase()} gives a star with ${n<5?2*n:n} points.`);}
});
export default [star,shooting,forms,polygons,roots];
