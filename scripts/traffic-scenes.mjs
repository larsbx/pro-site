// Scenes for the traffic exposition. Every state, move, count and blocker in a
// frame is computed by the exact kernel in traffic-model.mjs from the shared
// specimens in data/traffic-specimens.json; nothing is drawn by hand.
import {audit,tick,run,counts,stuck,undelayed,same,blockerPath,next,at,size,cars,rbFreeWith,rbRun,rbSig,rbPeriod,rbFeasible,gcd} from './traffic-model.mjs';

const paint={E:'#246b56',N:'#97541b'};
const name={E:'east',N:'north'};
const cell=32, gx=34, gy=30;
const text=(x,y,v,{size=16,anchor='start',weight=500,opacity=1}={})=>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" font-weight="${weight}" fill="currentColor"${opacity<1?` opacity="${opacity}"`:''}>${v}</text>`;
const point=([x,y])=>`(${x}, ${y})`;
const plural=(n,one,many=one+'s')=>n+' '+(n===1?one:many);

/** Screen origin of cell (x, y): y = 0 is the bottom row. */
const origin=(s,[x,y])=>[gx+x*cell,gy+(size(s).H-1-y)*cell];

function grid(s){
  const {W,H}=size(s);
  let svg='';
  for(let r=0;r<H;r++)for(let x=0;x<W;x++)
    svg+=`<rect x="${gx+x*cell}" y="${gy+r*cell}" width="${cell}" height="${cell}" fill="none" stroke="currentColor" stroke-opacity=".28"/>`;
  for(let x=0;x<W;x++)svg+=text(gx+x*cell+cell/2,gy+H*cell+16,x,{size:12,anchor:'middle',opacity:.7});
  for(let y=0;y<H;y++)svg+=text(gx-8,gy+(H-1-y)*cell+cell/2+4,y,{size:12,anchor:'end',opacity:.7});
  return svg;
}
function car(s,p,c,motion,{ring=false,faded=false}={}){
  const [x,y]=origin(s,p), m=motion?` data-motion="${motion}"`:'';
  const glyph=c==='E'?'→':'↑';
  return `<g${m} opacity="${faded?.35:1}"><rect x="${x+4}" y="${y+4}" width="${cell-8}" height="${cell-8}" rx="5" fill="${paint[c]}"/>`+
    `<text x="${x+cell/2}" y="${y+cell/2+6}" font-size="17" text-anchor="middle" font-weight="700" fill="white">${glyph}</text></g>`+
    (ring?`<rect x="${x+1}" y="${y+1}" width="${cell-2}" height="${cell-2}" rx="6" fill="none" stroke="currentColor" stroke-width="2.4"/>`:'');
}
/** Draw a state; ids maps cell keys to stable car identities for tweening. */
function board(s,{ids=new Map(),ring=[],faded=[]}={}){
  const k=p=>p.join(',');
  const rings=new Set(ring.map(k)), fades=new Set(faded.map(k));
  return grid(s)+cars(s).map(([c,p])=>car(s,p,c,ids.get(k(p)),{ring:rings.has(k(p)),faded:fades.has(k(p))})).join('');
}
/** Stable identities along a run; a wrap changes the key so the car is not tweened backwards. */
function identities(states){
  const first=new Map(cars(states[0]).map(([,p],i)=>[p.join(','),'car'+i]));
  const out=[first];
  states.slice(1).forEach((s,t)=>{
    const prev=out.at(-1), before=states[t], {moves,active}=audit(before,t), ids=new Map(prev);
    for(const p of moves){
      const q=next(before,p,active), id=prev.get(p.join(','));
      ids.delete(p.join(','));
      const wrapped=q[0]<p[0]||q[1]<p[1];
      ids.set(q.join(','),wrapped?id+'w'+t:id);
    }
    out.push(ids);
  });
  return out;
}
const panel=(x,lines)=>lines.map((l,i)=>text(x,gy+14+i*24,l,{size:i===0?17:15,weight:i===0?650:500})).join('');

function tickScene({rows,ticks}){
  const states=run(rows,ticks), ids=identities(states), px=gx+size(rows).W*cell+34;
  const n=counts(rows);
  const frames=states.map((s,t)=>{
    const c=counts(s);
    if(t===0)return {svg:board(s,{ids:ids[0]})+panel(px,['Start, before tick 0',`East cars: ${c.E}`,`North cars: ${c.N}`,'Even ticks open the east gate,','odd ticks the north gate.']),
      description:`Start: ${plural(c.E,'east car')} and ${plural(c.N,'north car')} on a 4 × 4 torus. Even ticks let east cars move, odd ticks north cars.`};
    const {active,moves,blocked}=audit(states[t-1],t-1);
    const wait=blocked.length?`; the ${name[active]} car at ${blocked.map(point).join(', ')} stays because its next cell was occupied`:'';
    return {svg:board(s,{ids:ids[t],ring:moves.map(p=>next(states[t-1],p,active))})+
      panel(px,[`After tick ${t-1}: ${name[active]} gate`,`Moved: ${moves.length} of ${moves.length+blocked.length}`,`East cars: ${c.E}`,`North cars: ${c.N}`,`Same counts as at the start: ${c.E===n.E&&c.N===n.N?'yes':'no'}`]),
      description:`Tick ${t-1} opens the ${name[active]} gate: ${plural(moves.length,name[active]+' car')} moved${wait}. Outlined cars have just moved. Still ${n.E} east and ${n.N} north.`};
  });
  return {title:'One tick at a time on a 4 × 4 torus',viewBox:'0 0 480 200',
    help:'Each frame is computed exactly from the previous one by the BML tick rule. A car moves only when its gate is open and the cell ahead was empty at the start of the tick. Cars move or wait; none appears or disappears, which is the per-class conservation result for this net.',
    frames};
}

function stuckScene({rows,contrast}){
  const px=gx+size(rows).W*cell+34;
  const show=(s,t,head)=>{
    const after=tick(s,t), {active,moves}=audit(s,t);
    return {svg:board(after)+panel(px,[head,`Tick ${t}: ${name[active]} gate open`,`Cars that moved: ${moves.length}`,`State unchanged: ${same(s,after)?'yes':'no'}`]),moves:moves.length,after};
  };
  const a0=show(rows,0,'A full east row'), a1=show(a0.after,1,'A full east row');
  const b0=show(contrast,0,'One more north car'), b1=show(b0.after,1,'One more north car');
  const extra=cars(contrast).find(([c])=>c==='N'), ahead=extra&&next(contrast,extra[1],'N');
  const streetY=cars(rows)[0][1][1];
  if(!stuck(rows)||stuck(contrast)||!extra||a0.moves||a1.moves||b0.moves||!b1.moves)throw Error('traffic-stuck specimen no longer shows its point');
  return {title:'Stuck, or only waiting?',viewBox:'0 0 480 200',
    help:'A state is stuck when every car has an occupied next cell. In this net each gate opens within any two consecutive ticks, so a state is stuck exactly when two consecutive ticks leave it unchanged. A car at a closed gate is waiting, not stuck.',
    frames:[
      {svg:board(rows)+panel(px,['A full east row','Every east car faces','an occupied cell.']),description:`${cars(rows).length} east cars fill row ${streetY}. Each car’s next cell holds another car of the row.`},
      {svg:a0.svg,description:'Tick 0 opens the east gate. No car moves: every next cell was occupied.'},
      {svg:a1.svg,description:'Tick 1 opens the north gate. There are no north cars, so again nothing changes. Two unchanged ticks: the row is stuck and stays so for ever.'},
      {svg:board(contrast)+panel(px,['One more north car',`Next cell of ${point(extra[1])}:`,'empty']),description:`Add one north car at ${point(extra[1])}. Its next cell, ${point(ahead)}, is empty.`},
      {svg:b0.svg,description:'Tick 0 opens only the east gate. Nothing moves, but the north car is waiting at a closed gate, not blocked.'},
      {svg:b1.svg,description:'Tick 1 opens the north gate and the north car moves. One unchanged tick did not prove the state stuck.'},
    ]};
}

function blockerScene({rows,start}){
  const {path,i,j}=blockerPath(rows,start), n=cars(rows).length, px=gx+size(rows).W*cell+34;
  if(!(i<j&&j<=n))throw Error('traffic-blocker repeat bound');
  const frames=[{svg:board(rows)+panel(px,['A stuck state',`${n} occupied cells`,'Every car faces','an occupied cell.']),
    description:`A stuck state with ${n} cars of both classes on a 4 × 4 torus. No tick changes it.`}];
  const shown=[1,2,3,5,7,j];
  frames.push({svg:board(rows,{ring:[path[0]],faded:cars(rows).map(([,p])=>p).filter(p=>p.join()!==path[0].join())})+panel(px,['Start at the car',point(path[0]),'step 0']),
    description:`Start at the ${name[at(rows,path[0])]} car at ${point(path[0])}.`});
  for(const k of shown){
    const seen=path.slice(0,k+1);
    const fade=cars(rows).map(([,p])=>p).filter(p=>!seen.some(q=>q.join()===p.join()));
    const repeat=k===j;
    frames.push({svg:board(rows,{ring:[path[k]],faded:fade})+panel(px,[repeat?'A cell repeats':'Follow the blocker',`step ${k}: ${point(path[k])}`,repeat?`same as step ${i}`:`blocked by the car ahead`,repeat?`${i} < ${j} ≤ ${n} cars`:'']),
      description:repeat?`Step ${j} returns to ${point(path[j])}, first reached at step ${i}. The repeat came within ${n} steps, one per occupied cell, as the blocker-cycle result requires.`:
        `Step ${k}: the car blocking the previous one is at ${point(path[k])}.`});
  }
  return {title:'Following blockers around a jam',viewBox:'0 0 480 200',
    help:'In a stuck state every car has a blocker: the car in its next cell. Following blockers from any car must revisit a cell, because there are only finitely many occupied cells. The cars after the first repeat form a closed loop that winds around the torus.',
    frames};
}

function leastScene({rows,row,short,minimum}){
  const {W,H}=size(rows), px=gx+W*cell+34;
  const check=s=>{const a=tick(s,0),b=tick(a,1);return same(s,a)&&same(a,b);};
  if(!check(rows)||!check(row)||check(short)||cars(rows).length!==minimum||minimum!==Math.min(W,H))throw Error('traffic-least specimen');
  const shortRun=run(short,2), moved=audit(shortRun[1],1).moves;
  return {title:'The smallest jam on a 4 × 3 torus',viewBox:'0 0 480 190',
    help:`On the ${W} × ${H} torus with no roundabouts and no links, the least nonempty stuck population is the length of the shortest street, min(${W}, ${H}) = ${minimum}. The exposition tests confirm this by checking all 3^${W*H} states.`,
    frames:[
      {svg:board(rows)+panel(px,['A full north column',`${H} cars, both ticks:`,'nothing moves']),description:`A column of ${H} north cars: each faces the next around the column. Stuck with ${H} cars.`},
      {svg:board(row)+panel(px,['A full east row',`${W} cars, both ticks:`,'nothing moves']),description:`A full east row is also stuck, but needs ${W} cars.`},
      {svg:board(short)+panel(px,['Remove one car',`${cars(short).length} cars remain`]),description:`With only ${cars(short).length} north cars the column has a gap.`},
      {svg:board(shortRun[2],{ring:moved.map(p=>next(shortRun[1],p,'N'))})+panel(px,['After ticks 0 and 1',`${moved.length} car moved`,'not stuck']),description:`Tick 1 opens the north gate and the front car moves into the gap: not stuck.`},
      {svg:board(rows)+panel(px,['Least jam',`min(${W}, ${H}) = ${minimum} cars`,`checked over all 3^${W*H} states`]),description:`No stuck state on this torus has between 1 and ${minimum-1} cars. The least-gridlock result, with no roundabouts or links, gives min(W, H) on every torus.`},
    ]};
}

function freeScene({rows,period,multiple}){
  const T=period*multiple, states=run(rows,T), ids=identities(states), px=gx+size(rows).W*cell+34;
  if(!same(states[T],rows)||states.slice(0,T).some((s,t)=>!undelayed(s,t))||period!==2)throw Error('traffic-free specimen');
  const n=cars(rows).length;
  const frames=states.map((s,t)=>{
    if(t===0)return {svg:board(s,{ids:ids[0]})+panel(px,[`${n} cars, half the cells`,'Watch for a car','left waiting']),description:`Start: ${n} cars fill half of the 4 × 4 torus.`};
    const {active,moves}=audit(states[t-1],t-1);
    const back=t===T&&same(s,rows);
    return {svg:board(s,{ids:ids[t],ring:back?[]:moves.map(p=>next(states[t-1],p,active))})+
      panel(px,[back?`Tick ${T-1}: back to the start`:`After tick ${t-1}`,`${name[active]} gate: ${moves.length} of ${moves.length} moved`,back?`${T} = ${period} × ${multiple} ticks`:'no car delayed']),
      description:back?`After ${T} ticks, a whole number of gate periods, the state is exactly the start and no car was ever delayed. By the recurrence certificate the run is free for ever.`:
        `Tick ${t-1} opens the ${name[active]} gate and all ${moves.length} ${name[active]} cars move.`};
  });
  return {title:'Free flow certified by recurrence',viewBox:'0 0 480 200',
    help:`The gates repeat every ${period} ticks. If a run returns to its starting state after a whole number of gate periods without any car ever being delayed, the same ticks repeat for ever, so the flow is free. This finite check is the recurrence certificate.`,
    frames};
}

// ---- Roundabout torus -------------------------------------------------------------------
const B=56, Q=18, G=2;
function rbCell({H},k,x,y,ox=34,oy=22){
  const cx=ox+x*B+B/2, cy=oy+(H-1-y)*B+B/2;
  return k==='a'?[cx-Q-G,cy+G]:k==='c'?[cx+G,cy+G]:k==='b'?[cx+G,cy-Q-G]:[cx-Q-G,cy-Q-G];
}
function rbBoard(s,keys=[]){
  const {W,H}=s, ox=34, oy=22;
  let svg='';
  for(let y=0;y<H;y++)svg+=`<rect x="${ox}" y="${oy+(H-1-y)*B+B/2-Q-G-3}" width="${W*B}" height="${2*(Q+G+3)}" fill="currentColor" opacity=".07"/>`;
  for(let x=0;x<W;x++)svg+=`<rect x="${ox+x*B+B/2-Q-G-3}" y="${oy}" width="${2*(Q+G+3)}" height="${H*B}" fill="currentColor" opacity=".07"/>`;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(const k of ['n','a','c','b']){
    const [px,py]=rbCell(s,k,x,y);
    svg+=`<rect x="${px}" y="${py}" width="${Q}" height="${Q}" rx="4" fill="none" stroke="currentColor" stroke-opacity="${k==='n'?.25:.5}"${k==='n'?' stroke-dasharray="3 3"':''}/>`;
  }
  for(let x=0;x<W;x++)svg+=text(ox+x*B+B/2,oy+H*B+15,x,{size:12,anchor:'middle',opacity:.7});
  for(let y=0;y<H;y++)svg+=text(ox-8,oy+(H-1-y)*B+B/2+4,y,{size:12,anchor:'end',opacity:.7});
  return svg+s.cars.map((c,i)=>{
    const [px,py]=rbCell(s,c.k,c.x,c.y);
    return `<g data-motion="${keys[i]||'rb'+i}"><rect x="${px+2}" y="${py+2}" width="${Q-4}" height="${Q-4}" rx="3" fill="${paint[c.sp]}"/>`+
      `<text x="${px+Q/2}" y="${py+Q/2+4}" font-size="11" text-anchor="middle" font-weight="700" fill="white">${c.sp==='E'?'→':'↑'}</text></g>`;
  }).join('');
}
function anatomy(){
  const z=66, l=60, t=34, gap=6, r=l+z+gap;   // left column x, top row y, right column x
  const box=(x,y,label,sub,dash=false)=>`<rect x="${x}" y="${y}" width="${z}" height="${z}" rx="8" fill="none" stroke="currentColor" stroke-width="${dash?1.5:2.2}"${dash?' stroke-dasharray="5 4" stroke-opacity=".5"':''}/>`+
    text(x+z/2,y+30,label,{size:dash?13:20,anchor:'middle',weight:dash?500:700,opacity:dash?.6:1})+text(x+z/2,y+50,sub,{size:12,anchor:'middle',opacity:.75});
  const arrow=(x1,y1,x2,y2,c)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="3"/><path d="${x2>x1?`M${x2} ${y2}l-9 -5v10z`:`M${x2} ${y2}l-5 9h10z`}" fill="${c}"/>`;
  const lo=t+z+gap, ey=lo+z/2, nx=r+z/2;
  return box(l,t,'NW','unused',true)+box(l,lo,'a','SW, east')+box(r,lo,'c','SE, both')+box(r,t,'b','NE, north')+
    arrow(6,ey,l-4,ey,paint.E)+arrow(r+z+4,ey,r+z+40,ey,paint.E)+arrow(nx,lo+z+40,nx,lo+z+4,paint.N)+arrow(nx,t-4,nx,4,paint.N)+
    `<rect x="${r-3}" y="${lo-3}" width="${z+6}" height="${z+6}" rx="10" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2 3"/>`+
    panel(286,['One roundabout','East: a → c → next a','North: c → b → next c','c is the only merge:','one car per step']);
}
function roundaboutScene({W,H,east,north,priority}){
  if(!rbFeasible(W,H,east,north))throw Error('traffic-roundabout specimen outside the frontier');
  const s0=rbFreeWith(W,H,east,north), P=rbPeriod(s0), run=rbRun(s0,P,priority), n=s0.cars.length, px=34+W*B+30;
  if(run.slice(1).some(r=>r.moved.length!==n)||rbSig(run[P].state)!==rbSig(s0)||n!==W*H)throw Error('traffic-roundabout specimen no longer free at capacity');
  const laps=s0.cars.map(()=>0), keys=[s0.cars.map((_,i)=>'rb'+i)];
  run.slice(1).forEach((r,t)=>{const prev=run[t].state.cars;
    keys.push(r.state.cars.map((c,i)=>{if(c.x<prev[i].x||c.y<prev[i].y)laps[i]++;return 'rb'+i+'-'+laps[i];}));});
  const g=gcd(W,H), m=W*H/g;
  return {title:'Free flow on a roundabout torus',viewBox:'0 0 480 220',
    help:`Every intersection is a roundabout: east cars cross the south-west and south-east quadrants, north cars the south-east and north-east, and the north-west quadrant is unused. There are no signals; each step moves every car whose next cell is empty, and at the shared cell one car wins the merge. This run starts from the frontier construction with ${east} east and ${north} north cars: ${n} = W·H cars, the free-flow capacity.`,
    frames:[
      {svg:anatomy(),description:'One roundabout has three working cells. East cars cross a then c; north cars cross c then b; only c can be wanted by two cars at once.'},
      ...run.map((r,t)=>{
        const back=t===P;
        const lines=t===0?[`${W} × ${H} roundabouts`,`${east} east + ${north} north`,`${n} cars = W·H`,`g = ${g}, m = ${m}`,`⌈${east}/${m}⌉ + ⌈${north}/${m}⌉ = ${Math.ceil(east/m)+Math.ceil(north/m)} ≤ g`]
          :[back?`Step ${t}: the start`:`After step ${t}`,`Moved: ${r.moved.length} of ${n}`,back?`${P} = 2·lcm(${W}, ${H})`:'none held up'];
        return {svg:rbBoard(r.state,keys[t])+panel(px,lines),
          description:t===0?`Start: ${east} east and ${north} north cars on the ${W} × ${H} roundabout torus, ${n} cars for ${W*H} intersections. Mixing species is possible only because gcd(${W}, ${H}) = ${g} ≥ 2.`
            :back?`After ${P} steps every car has moved at every step and the state is exactly the start, so the run is free for ever with ${n} cars, the capacity W·H.`
            :`Step ${t}: all ${n} cars move; no car waits behind another.`};
      }),
    ]};
}

export function trafficScenes(data){
  const s=data.specimens;
  return {
    'traffic-tick':tickScene(s['traffic-tick']),
    'traffic-stuck':stuckScene(s['traffic-stuck']),
    'traffic-blocker':blockerScene(s['traffic-blocker']),
    'traffic-least':leastScene(s['traffic-least']),
    'traffic-free':freeScene(s['traffic-free']),
    'traffic-roundabout':roundaboutScene(s['traffic-roundabout']),
  };
}
