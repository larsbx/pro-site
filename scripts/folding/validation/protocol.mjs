// The physical fold tests: what is printed, asked and measured for eight
// models, and the form an observation must have. Predictions are computed;
// observations are entered by people and nothing here can create one.
import {models} from '../models.mjs';
import {WRAP,model,controls,handed} from './checks.mjs';
import {num} from './exact.mjs';

export const SIDE=180; // millimetres: the test square, on A4 and on Letter
const {hypot,acos,PI,SQRT1_2}=Math,gap=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
const angle=(a,p,b)=>acos(((a[0]-p[0])*(b[0]-p[0])+(a[1]-p[1])*(b[1]-p[1]))/gap(a,p)/gap(b,p))*180/PI;
/** Convex outline of a finished packet, corners only, counter-clockwise from M. */
function packet(id){
  const all=model(id).steps.at(-1).after.faces.flatMap(f=>f.at.map(p=>p.slice(0,2))),ps=all.filter((p,i)=>all.findIndex(q=>gap(p,q)<1e-5)===i).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const half=ps=>ps.reduce((h,p)=>{while(h.length>1&&(h.at(-1)[0]-h.at(-2)[0])*(p[1]-h.at(-2)[1])-(h.at(-1)[1]-h.at(-2)[1])*(p[0]-h.at(-2)[0])<1e-5)h.pop();return [...h,p];},[]);
  const h=[...half(ps).slice(0,-1),...half([...ps].reverse()).slice(0,-1)],m=h.findIndex(p=>gap(p,M)<1e-5);return m<0?h:[...h.slice(m),...h.slice(0,m)];
}
const M=[.5,1.5],wrap=n=>WRAP[n]?WRAP[n].map(p=>p.map(num)):packet('wrap-'+n),mm=(v,sheet=2)=>v*SIDE/sheet;
const side=(P,i)=>mm(gap(P[i],P[(i+1)%P.length]));
const m=(id,what,predict,basis,unit='mm')=>({id,what,predict,basis,unit});
export const BASIS={exact:'exact',numerical:'numerical',choice:'chosen by the workbook'};

const ring=P=>P.map((p,i)=>({a:p,b:P[(i+1)%P.length],k:'V'})),SQUARE=[[0,0],[2,0],[2,2],[0,2]],OPEN={a:[0,1],b:[1,2],k:'V'},DOTS=[{p:M,t:'M'},{p:[1,1],t:'centre'}];
const todo=(id,step)=>model(id).steps[step-1].todo.lines.map(({a,b,k})=>({a:a.slice(0,2),b:b.slice(0,2),k}));
const turned=([x,y])=>[(x+y)*SQRT1_2,(y-x)*SQRT1_2],turn=l=>({...l,a:turned(l.a),b:turned(l.b)}),old=l=>({...l,k:'F'});
const box=r=>[[-r,-r],[r,-r],[r,r],[-r,r]];
const wrapTemplate=(lines,caption)=>({round:'B',steps:[2],outline:SQUARE,lines:[OPEN,...lines],labels:DOTS,caption});
/** Where the rhombus sides, drawn from an acute corner through (0, ±t), leave the square: |x| + |y| = √2. */
const edgeFolds=(()=>{const r=Math.SQRT2,t=r/Math.sqrt(3),x=r*(r-t)/(r+t);return [1,-1].flatMap(sx=>[1,-1].map(sy=>({a:[-sx*r,0],b:[sx*x,sy*(r-x)],k:'M'})));})();
const w5=wrap(5),w6=wrap(6),w7=wrap(7),w8=wrap(8),w4=wrap(4),P5=todo('pinocchio',5);
const PLAIN='Printed side up. Fold in the order of the steps; carry each printed line on to the edge of the paper. Smaller creases are not printed.';

export const SHEETS=[
  {model:'wrap-4',ask:['Does the packet stay shut when you lift it by a corner?','Is there a gap, or paper outside the square?'],
    measures:[m('side','each side (note the longest and the shortest)',side(w4,0),'exact'),m('diagonal','from M to the opposite corner',mm(gap(w4[0],w4[2])),'exact')],
    templates:[wrapTemplate(ring(w4),PLAIN+' The square on its corner is the finished outline.')]},
  {model:'wrap-5',ask:['How did you find the two slanting lines through M in step 5? The text gives only “where the creases cross”.','Does the tip reach the pocket without a new crease?'],
    measures:[m('side-m','the two sides that meet at M',side(w5,0),'numerical'),m('side-far','the side opposite M',Math.max(...w5.map((_,i)=>side(w5,i))),'numerical'),m('side-rest','the two sides in between',Math.min(...w5.map((_,i)=>side(w5,i))),'numerical'),m('angle-m','the angle at M',angle(w5[1],w5[0],w5.at(-1)),'numerical','°')],
    templates:[wrapTemplate(ring(w5),PLAIN+' The pentagon is the outline of the computed packet; its angle at M was set to 108° by the workbook.')]},
  {model:'wrap-6',ask:['Step 3 asks for 60° at M but gives no way to find it. What did you do?','In which order do the pleats of steps 7 and 8 close?'],
    measures:[m('side','each side (note the longest and the shortest)',side(w6,0),'exact'),m('width','from M to the opposite corner',mm(gap(w6[0],w6[3])),'exact')],
    templates:[wrapTemplate(ring(w6),PLAIN)]},
  {model:'wrap-7',ask:['Which outline did you get: the one from the corner creases, or the regular one?','Do the last tips reach the pocket?'],
    measures:[m('angle-text','round A: the angle at M after step 3',2*Math.atan(2)*180/PI,'exact','°'),m('angle-regular','round B: the angle at M',900/7,'numerical','°'),m('side','round B: each side (note the longest and the shortest)',side(w7,0),'numerical')],
    templates:[wrapTemplate([...ring(w7),{a:M,b:[0,0],k:'F'},{a:M,b:[2,2],k:'F'}],PLAIN+' Red: the regular outline of the animation. Thin: the creases the text of step 3 asks for. They are not the same lines.')]},
  {model:'wrap-8',ask:['Do the short creases of step 7 close inside by themselves?','Is there a gap, or paper outside the octagon?'],
    measures:[m('side','each side (note the longest and the shortest)',side(w8,0),'exact'),m('width','between opposite sides, in all four directions',mm(1.5*SQRT1_2),'exact')],
    templates:[wrapTemplate(ring(w8),PLAIN)]},
  {model:'pinocchio',ask:['How large did you draw the pentagon, and how did you decide?','Where does each pleat of step 8 start, and how wide is it?','Can the corner be drawn out for the cap once the five sides are folded in?'],
    measures:[m('pentagon','side of the pentagon of step 5',mm(2*.86*Math.sin(PI/5)),'choice'),m('body','side of the pentagon after step 9',null,'none'),m('span','from cap to foot, finished',null,'none')],
    templates:[{round:'B',steps:[6],outline:box(1),lines:[...P5,...todo('pinocchio',7).map(old)].map(turn),labels:[{p:[.93,.93],t:'cap'}],caption:'Printed side up. The pentagon has its point under a corner, as the text of step 5 says; the picture of step 5 has it under the middle of an edge. Thin: the quarter lines of step 7. The pleats are not printed, because the workbook does not give their positions.'}]},
  {model:'gepetto',ask:['Round B: does E twist flat? Which of the four pleats lies on top?','Did a crease change from mountain to valley? Which one?','Round C: does E twist flat with every crease as printed?'],
    measures:[m('e-b','round B: side of the small square E',mm(.42*Math.SQRT2,4),'choice'),m('e-c','round C: side of E',mm(.6,4),'choice'),m('body-c','round C: side of the square packet, tips not counted',mm(4-4*.3,4),'exact')],
    templates:[{round:'B',steps:[9],outline:box(2),lines:todo('gepetto',8),labels:[{p:[0,0],t:'E'}],caption:'Every crease of step 8, as the workbook prints it. Printed side up.'},
      {round:'C',steps:[9,10],outline:box(2),lines:handed(controls.gepetto()),labels:[{p:[0,0],t:'E'}],caption:'Not from the booklet: our own square twist, with E turned 45° so that its pleats run along its diagonals. Printed side up. Lift E, lay the four pleats down the same way round, press flat.'}]},
  {model:'six-pointed-star',ask:['Which creases of steps 5 and 6 did you need for step 8?','Which creases changed from mountain to valley, or stayed flat?','Do the two halves interlock as step 9 says?'],
    measures:[m('side','side of the rhombus after step 3',mm(2*Math.SQRT2/Math.sqrt(3)),'exact'),m('short','short diagonal of the rhombus',mm(2*Math.SQRT2/Math.sqrt(3)),'exact'),m('angle','the angle at an acute corner',60,'exact','°'),m('span','across opposite points of the finished star',null,'none')],
    templates:[{round:'B',steps:[2],outline:box(1),lines:[...edgeFolds,...todo('six-pointed-star',7),...[5,6].flatMap(s=>todo('six-pointed-star',s)).map(old)].map(turn),labels:[],caption:'Printed side up: the side that faces you in step 5. First fold the four edges behind. Red and blue: step 7. Thin: the creases of steps 5 and 6.'}]},
];
export const ROUNDS={A:'Plain square. Use only the words and pictures of the steps.',B:'Printed pattern of the workbook, after round A.',C:'Our control pattern (Gepetto only).'};

/* ---------- observations ---------- */
export const OUTCOMES=['as shown','differs','stuck','not tried'];
const text=v=>typeof v==='string'&&v.trim()!=='',day=v=>{const d=new Date(v+'T00:00:00Z');return /^\d{4}-\d\d-\d\d$/.test(v||'')&&!isNaN(d)&&d.toISOString().startsWith(v);};
/** Everything wrong with the form of an observations file. It cannot tell whether anybody folded anything. */
export function checkObservations(file){
  if(!Array.isArray(file?.observations))return ['observations must be a list'];
  return file.observations.flatMap((o,i)=>{
    const M=models.find(x=>x.id===o.model),S=SHEETS.find(s=>s.model===o.model),bad=[];
    for(const k of ['folder','paper'])if(!text(o[k]))bad.push(k+' is missing');
    if(!day(o.date))bad.push('date must be a real day, YYYY-MM-DD');if(!Object.hasOwn(ROUNDS,o.round))bad.push('round must be one of '+Object.keys(ROUNDS).join(', '));
    if(!M)bad.push('unknown model '+o.model);else{
      if(!o.steps?.length)bad.push('no steps recorded');
      for(const s of o.steps||[]){if(!Number.isInteger(s.step)||s.step<1||s.step>M.steps.length)bad.push('no step '+s.step);if(!OUTCOMES.includes(s.outcome))bad.push(`step ${s.step}: outcome must be one of ${OUTCOMES.join(', ')}`);}
      for(const r of o.measures||[]){if(!S?.measures.some(x=>x.id===r.id))bad.push('no measure '+r.id);if(!(Number.isFinite(r.value)&&r.value>0))bad.push(`measure ${r.id}: value must be a positive number`);}}
    return bad.map(b=>`observation ${i+1}: ${b}`);});
}
