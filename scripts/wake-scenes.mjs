// Scenes for the wake exposition. Orbits, rotations and characteristic pairs are
// computed exactly here from src/generated/wake-data.json (the vendored
// rational_dynamics_py) and checked against it; pictures, ray paths and bulb
// placements come from data/wake-context.json and are numerical display aids.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';

const AMBER='#b88237', GREEN='#214d3e';
const text=(x,y,v,{size=15,anchor='start',weight=500,fill='currentColor',opacity=1}={})=>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" font-weight="${weight}" fill="${fill}"${opacity<1?` opacity="${opacity}"`:''}>${v}</text>`;

export function loadWake(root){
  const rows=JSON.parse(readFileSync(resolve(root,'src/generated/wake-data.json'),'utf8')).rows;
  const context=JSON.parse(readFileSync(resolve(root,'data/wake-context.json'),'utf8'));
  return {rows,context};
}

/** The doubling orbit of the smaller characteristic angle, in numerators over 2^q − 1. */
export function orbit({lo,q,den}){
  const out=[lo];
  for(let k=1;k<q;k++)out.push(2*out.at(-1)%den);
  if(2*out.at(-1)%den!==lo)throw Error('orbit does not close');
  return out;
}
/** Positions in circular order, and the number of places doubling advances each one. */
export function rotation(row){
  const cycle=orbit(row), sorted=[...cycle].sort((a,b)=>a-b), place=new Map(sorted.map((v,i)=>[v,i]));
  const steps=new Set(sorted.map(v=>(place.get(2*v%row.den)-place.get(v)+row.q)%row.q));
  if(steps.size!==1)throw Error('doubling is not a rotation of the cycle');
  return {sorted,step:[...steps][0]};
}
/** The closest neighbours in circular order: the characteristic pair. */
export function closest(row){
  const {sorted}=rotation(row);
  const gaps=sorted.map((v,i)=>[(sorted[(i+1)%sorted.length]-v+row.den)%row.den,v,sorted[(i+1)%sorted.length]]);
  const least=Math.min(...gaps.map(g=>g[0]));
  const pairs=gaps.filter(g=>g[0]===least);
  if(pairs.length!==1)throw Error('closest pair is not unique');
  return pairs[0].slice(1);
}
const row=(rows,p,q)=>{
  const r=rows.find(x=>x.p===p&&x.q===q);
  if(!r)throw Error(`no wake row ${p}/${q}`);
  const [lo,hi]=closest(r);
  if(lo!==r.lo||hi!==r.hi||rotation(r).step!==p)throw Error(`wake row ${p}/${q} disagrees with its exact orbit`);
  return r;
};

// Picture coordinates: a 480 × 300 frame showing one manifest view.
function view(context,id){
  const v=context.images.find(i=>i.id===id);
  const [cx,cy]=v.center, hw=v.half_width, hh=hw*300/480;
  const at=([re,im])=>[(re-cx+hw)/(2*hw)*480,(cy+hh-im)/(2*hh)*300];
  return {href:'../'+v.image,at,image:`<image href="../${v.image}" x="0" y="0" width="480" height="300"/>`};
}
const path=(pts,at,colour,width=2.2)=>`<path d="${pts.map((p,i)=>(i?'L':'M')+at(p).map(x=>x.toFixed(1)).join(' ')).join('')}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linejoin="round"/>`;
const ring=([x,y],r,colour,width=2.4)=>`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="none" stroke="${colour}" stroke-width="${width}"/>`;
const label=([x,y],v,o={})=>`<rect x="${(x-4).toFixed(1)}" y="${(y-15).toFixed(1)}" width="${8+8.6*String(v).length}" height="20" rx="3" fill="#f8f8f4" opacity=".88"/>`+text(x,y,v,{size:15,weight:650,...o});
/** Root of the p/q bulb on the main cardioid, and the outward normal there (display placement). */
function bulb(t){
  const a=2*Math.PI*t, e=[Math.cos(a),Math.sin(a)], e2=[Math.cos(2*a),Math.sin(2*a)];
  const root=[e[0]/2-e2[0]/4,e[1]/2-e2[1]/4];
  const tangent=[-(e[1])+e2[1],e[0]-e2[0]];            // derivative direction of the cardioid
  const n=Math.hypot(...tangent);
  return {root,out:[tangent[1]/n,-tangent[0]/n]};
}

function bulbsScene(context){
  const v=view(context,'set'), zoom=context.images.find(i=>i.id==='zoom');
  const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
  const mark=(p,q,d)=>{const t=p/q,{root,out}=bulb(t),at=v.at(root),raw=v.at([root[0]+d*out[0],root[1]+d*out[1]]);
    const tip=[clamp(raw[0],24,440),clamp(raw[1],22,290)], w=8.6*String(p+'/'+q).length;
    return `<line x1="${at[0].toFixed(1)}" y1="${at[1].toFixed(1)}" x2="${tip[0].toFixed(1)}" y2="${tip[1].toFixed(1)}" stroke="${AMBER}" stroke-width="1.4"/><circle cx="${at[0].toFixed(1)}" cy="${at[1].toFixed(1)}" r="2.8" fill="${AMBER}"/>`+
      label([tip[0]-w/2,tip[1]+(out[1]>0.3?-6:out[1]<-0.3?16:5)],`${p}/${q}`);};
  const main=label(v.at([-0.12,-0.02]),'main cardioid',{anchor:'middle'});
  const first=mark(1,2,0.25)+mark(1,3,0.3)+mark(2,3,0.3);
  const second=mark(2,5,0.42)+mark(3,7,0.55);
  const [x0,y0]=v.at([zoom.center[0]-zoom.half_width,zoom.center[1]+zoom.half_width*300/480]);
  const [x1,y1]=v.at([zoom.center[0]+zoom.half_width,zoom.center[1]-zoom.half_width*300/480]);
  const box=`<rect x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${(x1-x0).toFixed(1)}" height="${(y1-y0).toFixed(1)}" fill="none" stroke="${AMBER}" stroke-width="2"/>`;
  return {title:'Where the 3/7 bulb sits on the Mandelbrot set',viewBox:'0 0 480 300',
    help:'The picture is an escape-time computation; bulb labels are placed at the roots given by the cardioid formula c = e^{2πit}/2 − e^{4πit}/4 at t = p/q. Both are display aids. What the figure teaches is the order: bulbs sit around the cardioid in the order of their fractions.',
    frames:[
      {svg:v.image,description:'The Mandelbrot set, computed numerically: the complex numbers c whose orbit 0, c, c² + c, … under z ↦ z² + c stays bounded.'},
      {svg:v.image+main,description:'In the heart-shaped main cardioid the orbit settles onto a single attracting point.'},
      {svg:v.image+main+first,description:'Bulbs hang on the cardioid, one for each fraction p/q. In the p/q bulb the orbit settles onto a cycle of q points, turning p/q of a revolution at each step.'},
      {svg:v.image+main+first+second,description:'The bulbs follow the order of their fractions: 1/3 < 2/5 < 3/7 < 1/2, and so do their places on the cardioid.'},
      {svg:v.image+first+second+box,description:'The box surrounds the 3/7 bulb. The next figure enlarges it.'},
    ]};
}

const clip=(id,svg)=>`<defs><clipPath id="${id}"><rect x="0" y="0" width="480" height="300"/></clipPath></defs><g clip-path="url(#${id})">${svg}</g>`;
function raysScene(context){
  const z=view(context,'zoom'), s=view(context,'set'), [a,b]=context.rays;
  if(a.angle!=='41/127'||b.angle!=='42/127')throw Error('unexpected ray manifest');
  const root=z.at(bulb(3/7).root);
  const rayA=path(a.views.zoom,z.at,AMBER), rayB=path(b.views.zoom,z.at,AMBER);
  const tag=(r,dx,dy)=>{const p=z.at(r.views.zoom[Math.floor(r.views.zoom.length*0.35)]);return label([p[0]+dx,p[1]+dy],r.angle,{fill:AMBER});};
  const pin=ring(root,8,GREEN);
  return {title:'Two rays fence off the 3/7 wake',viewBox:'0 0 480 300',
    help:'The ray paths are traced by Newton’s method in binary64 and stop just short of the root; the picture is an escape-time computation. That the rays at 41/127 and 42/127 land together at the root is the Douady–Hubbard theorem, imported here, not shown by the picture.',
    frames:[
      {svg:clip('wake-rays-clip',z.image+pin),description:'Inside the box: the 3/7 bulb in the middle, its antenna at the upper left, the cardioid at the lower right. The ring marks the root, where the bulb touches the cardioid.'},
      {svg:clip('wake-rays-clip',z.image+rayA+pin+tag(a,8,0)),description:'The external ray at angle 41/127 comes in from far outside the set and ends at the root.'},
      {svg:clip('wake-rays-clip',z.image+rayA+rayB+pin+tag(a,8,0)+tag(b,-8,-10)),description:'The ray at angle 42/127 ends at the same point, coming round the other side of the bulb.'},
      {svg:clip('wake-rays-clip',z.image+rayA+rayB+pin+label(z.at([-0.632,0.433]),'3/7 wake',{anchor:'middle',fill:GREEN})),description:'Together with the root, the two rays cut the plane in two. The side that holds the bulb and everything growing from it is the 3/7 wake.'},
      {svg:clip('wake-rays-clip',s.image+path(a.views.set,s.at,AMBER,1.6)+path(b.views.set,s.at,AMBER,1.6)),description:'Seen from afar, the two rays run side by side and part only to pass either side of the bulb.'},
    ]};
}

// The circle of angles, measured in turns counterclockwise from the right, as for rays.
const C=[178,150], R=108;
/** Text anchor that keeps a label off its dot: left of the circle end-anchored, right start-anchored. */
const side=x=>x>C[0]+R*0.3?'start':x<C[0]-R*0.3?'end':'middle';
const sup=n=>String(n).replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
const onCircle=(v,den,r=R)=>[C[0]+r*Math.cos(2*Math.PI*v/den),C[1]-r*Math.sin(2*Math.PI*v/den)];
const circle=`<circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="none" stroke="currentColor" stroke-opacity=".35"/>`+text(C[0]+R+6,C[1]+5,'0',{size:12,opacity:.7});
const dot=(v,den,{hot=false,name=true,lift=0}={})=>{const [x,y]=onCircle(v,den),[lx,ly]=onCircle(v,den,R+20+lift);
  return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="${hot?AMBER:GREEN}"/>`+(name?text(lx,ly+5,v,{size:13,anchor:side(lx),weight:650}):'');};
const chord=(u,v,den,colour='currentColor')=>{const [x1,y1]=onCircle(u,den,R-8),[x2,y2]=onCircle(v,den,R-8);
  return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${colour}" stroke-opacity=".55" stroke-width="1.6"/>`;};
// The side panel is 158 units wide; lines stay within PANEL_CHARS so they fit under any fallback font.
export const PANEL_X=322, PANEL_CHARS=14;
const panel=lines=>lines.map((l,i)=>text(PANEL_X,40+i*26,l,{size:i===0?15:14,weight:i===0?650:500})).join('');
/** Push a label further out when its true angle crowds a neighbour's, so close angles stay legible. */
function lifts(values,den){
  const sorted=[...values].sort((a,b)=>a-b), out=new Map();
  sorted.forEach((v,i)=>{const prev=sorted[i-1];out.set(v,prev!==undefined&&v-prev<5&&!out.get(prev)?16:0);});
  return out;
}

function doublingScene(r){
  const cycle=orbit(r), den=r.den;
  const frames=[{svg:circle+dot(cycle[0],den)+panel([`Start: ${cycle[0]}/${den}`,'In turns,','doubling drops','whole turns.']),
    description:`Start at the angle ${cycle[0]}/${den} of a turn. Doubling sends θ to 2θ and drops any whole turn.`}];
  for(let k=1;k<=r.q;k++){
    const prev=cycle[k-1], cur=cycle[k%r.q], twice=2*prev, wrapped=twice>=den;
    const sum=wrapped?`2 × ${prev} = ${twice} = ${den} + ${cur}`:`2 × ${prev} = ${twice}`;
    const shown=[...cycle,cycle[0]].slice(0,k+1), lift=lifts(cycle,den);
    const svg=circle+shown.slice(1).map((v,i)=>chord(shown[i],v,den)).join('')+cycle.slice(0,Math.min(k+1,r.q)).map(v=>dot(v,den,{hot:v===r.lo||v===r.hi,lift:lift.get(v)})).join('')+
      panel([k<r.q?`Doubling ${k}`:`Doubling ${k}:`,`2 × ${prev} = ${twice}`,...(wrapped?[`= ${den} + ${cur}`]:[]),`→ ${cur}/${den}`,...(k<r.q?[]:['back to start'])]);
    frames.push({svg,description:k<r.q?`Doubling ${k}: ${sum}, so the angle is ${cur}/${den}.`:`Doubling ${k}: ${sum}. After ${r.q} doublings the angle is ${cur}/${den} again, so it lies on a ${r.q}-cycle; its denominator is 2${sup(r.q)} − 1 = ${den}.`});
  }
  return {title:`Doubling ${r.lo}/${r.den} seven times`,viewBox:'0 0 480 300',
    help:`Every value is computed exactly modulo ${den} and checked against the vendored rational_dynamics_py. The circle places each angle at its exact fraction of a turn; the chords only connect consecutive steps.`,frames};
}

function rotationScene(r,small){
  // Places, not angles: the i-th angle in circular order sits at i/q of the circle.
  const draw=(x,arrows,hot)=>{const {sorted}=rotation(x), q=sorted.length, place=new Map(sorted.map((v,i)=>[v,i]));
    const pt=(v,rad=R)=>onCircle(place.get(v),q,rad);
    const lines=arrows?sorted.map(v=>{const [x1,y1]=pt(v,R-8),[x2,y2]=pt(2*v%x.den,R-8);
      return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="currentColor" stroke-opacity=".55" stroke-width="1.6"/>`;}).join(''):'';
    const dots=sorted.map(v=>{const [cx,cy]=pt(v),[lx,ly]=pt(v,R+22),h=hot&&(v===x.lo||v===x.hi);
      return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="6" fill="${h?AMBER:GREEN}"/>`+text(lx,ly+5,`${v}/${x.den}`,{size:13,anchor:side(lx),weight:650});}).join('');
    return `<circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="none" stroke="currentColor" stroke-opacity=".35"/>`+lines+dots;};
  const {sorted,step}=rotation(r), [lo,hi]=closest(r);
  const s=rotation(small), [slo,shi]=closest(small);
  const order=sorted.join(', ');
  const arc=(x,a,b)=>{const s=rotation(x).sorted,[x1,y1]=onCircle(s.indexOf(a),s.length,R),[x2,y2]=onCircle(s.indexOf(b),s.length,R);
    return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}A${R} ${R} 0 0 0 ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${AMBER}" stroke-width="7" stroke-linecap="round"/>`;};
  return {title:`The ${r.q}-cycle turns by ${r.p}/${r.q}`,viewBox:'0 0 480 300',
    help:`The circular order, the rotation by ${step} places and the closest pair are computed exactly from the orbit and checked against the vendored data for p/q = ${r.p}/${r.q} and ${small.p}/${small.q}. Which rays land at a root is imported theory; the arithmetic only identifies the pair.`,
    frames:[
      {svg:draw(r,false,false)+panel([`Same ${r.q} angles`,'in order round','the circle,','evenly spaced.']),description:`The same ${r.q} angles in order around the circle, ${order} in ${r.den}ths, drawn evenly spaced so that only their order shows.`},
      {svg:draw(r,true,false)+panel([`Doubling moves`,`each angle ${step}`,`places along:`,`a ${step}/${r.q} turn.`]),description:`Doubling moves every angle exactly ${step} places along the circular order, wrapping round: a rotation by ${step}/${r.q}, the same turn the ${r.p}/${r.q} bulb's cycle makes.`},
      {svg:draw(r,false,true)+arc(r,lo,hi)+panel([`Closest pair:`,`${lo}/${r.den}, ${hi}/${r.den}`,`gap 1/${r.den}`]),description:`The closest neighbours are ${lo}/${r.den} and ${hi}/${r.den}, ${hi-lo}/${r.den} of a turn apart: the angles of the two rays at the root. Their gap is the wake's share of all angles.`},
      {svg:draw(small,true,true)+arc(small,slo,shi)+panel([`The ${small.p}/${small.q} bulb:`,s.sorted.map(v=>`${v}/${small.den}`).join(', '),`move ${s.step} place;`,`closest pair:`,`${slo}/${small.den}, ${shi}/${small.den}`]),
        description:`The same rule for the ${small.p}/${small.q} bulb: ${s.sorted.map(v=>`${v}/${small.den}`).join(', ')} each move ${s.step} place, a rotation by ${s.step}/${small.q}, and the closest pair ${slo}/${small.den}, ${shi}/${small.den} gives the two rays at its root.`},
    ]};
}

export function wakeScenes({rows,context}){
  const r=row(rows,3,7), small=row(rows,1,3);
  return {
    'wake-bulbs':bulbsScene(context),
    'wake-rays':raysScene(context),
    'wake-doubling':doublingScene(r),
    'wake-rotation':rotationScene(r,small),
  };
}
