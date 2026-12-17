// Scenes for the warehouse exposition. Layout frames are computed by the exact kernel in
// warehouse-model.mjs from data/warehouse-specimens.json; result frames draw the simulation
// snapshot in that file, which is labelled as simulation on every frame that shows it.
import {size,cells,share,connected,unserved,accessible,charge,combPeriod,combFacts} from './warehouse-model.mjs';

const paint={A:'#97541b',S:'#246b56'};
const text=(x,y,v,{size=15,anchor='start',weight=500,opacity=1}={})=>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" font-weight="${weight}" fill="currentColor"${opacity<1?` opacity="${opacity}"`:''}>${v}</text>`;
const panel=(x,y,lines)=>lines.map((l,i)=>text(x,y+i*22,l,{size:i===0?16:14,weight:i===0?650:500})).join('');
const pct=(a,b)=>Math.round(100*a/b)+'%';
const frac=([a,b])=>a+'/'+b;

// ---- Square floors -------------------------------------------------------------
const cellPx=19, gx=12, gy=12;
function floor(s,{ring=[]}={}){
  const {H}=size(s), rings=new Set(ring.map(p=>p.join()));
  return cells(s).map(([c,[x,y]])=>{
    const X=gx+x*cellPx, Y=gy+(H-1-y)*cellPx;
    return `<rect x="${X+1}" y="${Y+1}" width="${cellPx-2}" height="${cellPx-2}" rx="2" fill="${paint[c]}" opacity="${c==='A'?.9:.75}"/>`+
      (rings.has(x+','+y)?`<rect x="${X}" y="${Y}" width="${cellPx}" height="${cellPx}" rx="3" fill="none" stroke="currentColor" stroke-width="2.4"/>`:'');
  }).join('');
}
const legend=(x,y)=>`<rect x="${x}" y="${y-11}" width="12" height="12" fill="${paint.A}"/>`+text(x+18,y,'aisle',{size:13})+
  `<rect x="${x+70}" y="${y-11}" width="12" height="12" fill="${paint.S}" opacity=".75"/>`+text(x+88,y,'storage',{size:13});

function accessScene({rows,connected:joined,sparse}){
  const px=gx+size(rows).W*cellPx+22, describe=s=>{const {storage,all}=share(s);return {storage,all,joined:connected(s),gaps:unserved(s)};};
  const a=describe(rows), b=describe(joined), c=describe(sparse);
  if(a.joined||a.gaps.length||!accessible(joined)||c.gaps.length===0||!c.joined)throw Error('wh-access specimen no longer shows its point');
  const all=rows.map(r=>r.replace(/A/g,'S'));
  return {title:'An accessible layout on a 9 × 9 floor',viewBox:'0 0 480 200',
    help:'Robots drive on aisle cells and take bins from a storage cell beside them. A layout is accessible when the aisle is one connected region and every storage cell touches it. Every check in these frames is computed from the drawn floor.',
    frames:[
      {svg:floor(all)+panel(px,24,['A 9 × 9 floor','81 cells, all storage','No robot can reach','the middle cells.'])+legend(px,176),
        description:'A 9 × 9 floor with every cell used for storage. Robots have nowhere to drive.'},
      {svg:floor(rows)+panel(px,24,['Every third row aisle',`Storage: ${a.storage} of ${a.all}`,'Every storage cell','touches an aisle: yes','Aisle connected: no'])+legend(px,176),
        description:`Rows 1, 4 and 7 become aisle. Each of the ${a.storage} storage cells touches an aisle row, but the three rows are separate, so a robot cannot get from one to another.`},
      {svg:floor(joined,{ring:[[0,8],[0,6],[0,5],[0,3],[0,2],[0,0]]})+panel(px,24,['Add one column','Aisle connected: yes',`Storage: ${b.storage} of ${b.all}`,`Share ${pct(b.storage,b.all)}: accessible`])+legend(px,176),
        description:`Column 0 joins the rows. The layout is accessible, with ${b.storage} of ${b.all} cells storing bins, ${pct(b.storage,b.all)}. The column costs six cells.`},
      {svg:floor(sparse,{ring:c.gaps})+panel(px,24,['Drop the middle row',`Storage: ${c.storage} of ${c.all}`,`${c.gaps.length} cells touch`,'no aisle: not','accessible'])+legend(px,176),
        description:`Without the middle aisle row, ${c.gaps.length} outlined storage cells have no aisle beside them. More storage on paper, but those bins cannot be reached.`},
      {svg:floor(joined)+panel(px,24,['On a wide floor','rows of storage: 2 in 3','the column\'s cost','shrinks to nothing','share → 2/3'])+legend(px,176),
        description:'On a floor W cells wide the joining column costs about one cell in 3 of its rows, so the share approaches 2/3 as W grows. The next section proves no layout of square cells beats 2/3.'},
    ]};
}

// ---- Lattice charge (Theorem W1) -----------------------------------------------
const R=24;
const centre={
  square:([x,y])=>[x*2*R,-y*2*R],
  hexagon:([q,r])=>[Math.sqrt(3)*R*(q+r/2),-1.5*R*r],
  triangle:([x,y])=>[x*R*1.15,-y*R*2+((x+y)%2===0?R*.33:-R*.33)],
};
function shape(name,p,fill,{opacity=1,stroke=false}={}){
  const [cx,cy]=centre[name](p), pts=[];
  if(name==='square')for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])pts.push([cx+a*R*.94,cy+b*R*.94]);
  if(name==='hexagon')for(let i=0;i<6;i++){const t=Math.PI/180*(60*i-30);pts.push([cx+R*.97*Math.cos(t),cy+R*.97*Math.sin(t)]);}
  if(name==='triangle'){const up=(p[0]+p[1])%2===0, s=R*1.12, h=s*Math.sqrt(3)*.98;
    const base=up?cy+h/3:cy-h/3, apex=up?cy-2*h/3:cy+2*h/3;pts.push([cx-s,base],[cx+s,base],[cx,apex]);}
  return `<polygon points="${pts.map(([x,y])=>x.toFixed(1)+','+y.toFixed(1)).join(' ')}" fill="${fill}" fill-opacity="${opacity}"${stroke?' stroke="currentColor" stroke-width="2.2"':' stroke="currentColor" stroke-opacity=".35"'}/>`;
}
function chargeBoard(c,stage,ox,oy){
  const same=(a,b)=>a.join()===b.join(), on=(list,p)=>list.some(q=>same(q,p));
  const shown=[c.u,...c.neighbours.filter(p=>!same(p,c.u))];
  const g=shown.map(p=>{
    if(same(p,c.u))return shape(c.name,p,paint.A);
    if(stage===0)return shape(c.name,p,'currentColor',{opacity:.12});
    if(on(c.shared,p))return shape(c.name,p,'currentColor',{opacity:.12});
    if(same(p,c.fresh[0]))return shape(c.name,p,paint.A,{opacity:.55,stroke:true});
    return shape(c.name,p,paint.S,{opacity:.75,stroke:true});
  }).join('')+shape(c.name,c.v,paint.A);
  const label=(p,v)=>{const [x,y]=centre[c.name](p);return text(x,y+5,v,{size:13,anchor:'middle',weight:700});};
  return `<g transform="translate(${ox},${oy})">${g}${label(c.u,'u')}${label(c.v,'v')}</g>`;
}
function chargeScene({lattices}){
  const facts=lattices.map(charge), title={square:'Squares',hexagon:'Hexagons',triangle:'Triangles'};
  const bound=c=>`${c.k}/${c.k+1}`;
  const frames=facts.flatMap(c=>[
    {svg:chargeBoard(c,0,110,105)+panel(250,40,[title[c.name]+': aisle u → v',`v has Δ = ${c.delta} neighbours`,`shared with u: t = ${c.t}`,'plus u itself']),
      description:`${title[c.name]}: the aisle reaches v from u. v has ${c.delta} neighbours; u is one of them and ${c.t} more are also neighbours of u.`},
    {svg:chargeBoard(c,1,110,105)+panel(250,40,[`New cells: Δ − 1 − t = ${c.k+1}`,'one carries the aisle on',`${c.k} can be storage`,`share ≤ k/(k+1) = ${bound(c)}`]),
      description:`${title[c.name]}: only ${c.k+1} cells are new to v. If the aisle continues, one of them is aisle, so v adds at most k = ${c.k} storage cells and the share is at most ${bound(c)}.`},
  ]);
  frames.push({svg:panel(30,40,['Theorem W1 (proved)','square:  k = 2, share ≤ 2/3','hexagon:  k = 2, share ≤ 2/3','triangle:  k = 1, share ≤ 1/2','More neighbours, same bound.']),
    description:'Summary: squares and hexagons share the bound 2/3, triangles 1/2. A hexagon’s two extra neighbours are already served by the previous aisle cell.'});
  return {title:'Why six neighbours do not beat four',viewBox:'0 0 480 200',
    help:'Grow the aisle as a breadth-first tree. Aisle cell v, reached from u, can only newly serve its neighbours that are neither u nor neighbours of u, and one of those must carry the aisle further. Each figure is computed from the lattice’s neighbour rule.',
    frames};
}

// ---- The comb ------------------------------------------------------------------
/** Draw two rows of comb periods; with focus, outline bar v (period 1, row 1) and the κ tiles it newly serves. */
function combDraw(k,ox,oy,{focus=false}={}){
  const p=combPeriod(k), periods=Math.max(2,Math.floor(8/k)), rows=2;
  const unit=Math.min(16,Math.floor(176/(rows*p.height)),Math.floor(200/(periods*p.width)));
  let svg='';
  const lower=i=>i>=1&&i<=k, upper=i=>i>k;
  const ring=(a,b,i)=>focus&&((a===1&&b===1&&(i===0||lower(i)))||(a===1&&b===0&&upper(i))||(a===2&&b===1&&i===0));
  for(let a=0;a<periods;a++)for(let b=0;b<rows;b++)p.tiles.forEach((t,i)=>{
    const xs=t.cells.map(c=>c[0]), ys=t.cells.map(c=>c[1]);
    const x0=Math.min(...xs)+a*p.width, y0=Math.min(...ys)+b*p.height, w=Math.max(...xs)-Math.min(...xs)+1, h=Math.max(...ys)-Math.min(...ys)+1;
    const Y=oy-(y0+h)*unit;
    svg+=`<rect x="${ox+x0*unit+1}" y="${Y+1}" width="${w*unit-2}" height="${h*unit-2}" rx="2" fill="${t.kind==='bar'?paint.A:paint.S}" opacity="${t.kind==='bar'?.9:.75}"`+
      (ring(a,b,i)?` stroke="currentColor" stroke-width="${a===1&&b===1&&i===0?3.2:1.8}"`:'')+'/>';
  });
  return svg;
}
function combScene({depths}){
  const facts=depths.map(combFacts);
  if(facts.some(f=>!f.served||f.kappa!==2*f.k+1||Math.abs(f.storage-f.exact[0]/f.exact[1])>1e-12))throw Error('wh-comb facts');
  const frames=facts.map(f=>{
    return {svg:combDraw(f.k,12,190)+panel(230,36,[`Comb of 1 × ${f.k} bricks`,`each bar serves ${2*f.k} bricks`,`storage = ${frac(f.exact)}`,`≈ ${pct(f.exact[0],f.exact[1])} of the floor`])+legend(230,176),
      description:`Depth ${f.k}: each horizontal aisle bar touches the ends of ${f.k===1?'1 brick':f.k+' bricks'} above and ${f.k} below. Storage is exactly ${frac(f.exact)} of the floor, about ${pct(f.exact[0],f.exact[1])}.`};});
  const last=facts.at(-1);
  frames.push({svg:combDraw(last.k,12,190,{focus:true})+panel(230,36,['No better layout here',`thick outline: bar v; thin: the`,`κ = ${last.kappa} tiles new to v (W5)`,`storage ≤ 1 − 1/${last.kappa} = ${frac(last.exact)}`]),
    description:`For the 1 × ${last.k} comb, bar v (thick outline) newly touches the ${last.kappa} thinly outlined tiles: its ${2*last.k} bricks and the next bar. W5 then caps storage at 1 − 1/${last.kappa} = ${frac(last.exact)}, which the comb attains.`});
  return {title:'Deeper lanes, less aisle',viewBox:'0 0 480 200',
    help:'Rows of horizontal aisle bars alternate with two rows of vertical bricks. The storage shares and the bound κ are computed exactly from the tiling on a torus of four by three periods.',
    frames};
}

// ---- Simulation bar charts -------------------------------------------------------
function bars(items,{x0=30,y0=176,height=120,width=34,gap=18,max}){
  const top=max??Math.max(...items.map(i=>i.value));
  return items.map((it,i)=>{
    const h=Math.round(height*it.value/top), X=x0+i*(width+gap);
    return `<rect x="${X}" y="${y0-h}" width="${width}" height="${h}" fill="${it.color}" opacity="${it.faded?.3:.85}"/>`+
      text(X+width/2,y0-h-6,it.value,{size:12,anchor:'middle',opacity:it.faded?.5:1})+text(X+width/2,y0+15,it.label,{size:12,anchor:'middle'});
  }).join('');
}
const SIM='Simulated, not proved';

function depthScene({rows}){
  if(rows.some((r,i)=>i&&(r.bins<=rows[i-1].bins||r.picks>=rows[i-1].picks)))throw Error('wh-depth snapshot no longer trades bins for picks');
  const maxB=Math.max(...rows.map(r=>r.bins)), maxP=Math.max(...rows.map(r=>r.picks));
  const lane=d=>Array.from({length:d},(_,i)=>`<rect x="400" y="${150-i*22}" width="40" height="20" fill="${paint.S}" opacity="${i===d-1?.95:.45}"/>`).join('')+
    `<rect x="400" y="172" width="40" height="8" fill="${paint.A}"/>`+text(420,196,'aisle',{size:11,anchor:'middle'});
  const frames=rows.map((r,i)=>{const seen=rows.map((q,j)=>({...q,faded:j>i}));
    return {svg:bars(seen.map(q=>({value:q.bins,label:'d='+q.depth,color:paint.S,faded:q.faded})),{x0:20,width:30,gap:10,max:maxB,height:110})+
      bars(seen.map(q=>({value:q.picks,label:'d='+q.depth,color:paint.A,faded:q.faded})),{x0:200,width:30,gap:10,max:maxP,height:110})+
      text(20,26,'bins stored',{size:13,weight:650})+text(200,26,'picks per 1000 ticks',{size:13,weight:650})+text(20,46,SIM,{size:11,opacity:.75})+lane(r.depth),
      description:`${SIM}. Lane depth ${r.depth}: ${r.bins} bins and ${r.picks} picks per 1000 ticks. The back bin costs ${2*10*(r.depth-1)} extra ticks to dig out.`};});
  const a=rows[0], b=rows.at(-1);
  frames.push({svg:panel(30,40,['From depth 1 to depth '+b.depth,`bins: ${a.bins} → ${b.bins} (+${pct(b.bins-a.bins,a.bins)})`,`picks: ${a.picks} → ${b.picks} (−${pct(a.picks-b.picks,a.picks)})`,'Depth buys storage','and charges throughput.'])+text(30,170,SIM+'; robots decide locally.',{size:12,opacity:.75}),
    description:`${SIM}. From depth 1 to ${b.depth}, bins rise ${pct(b.bins-a.bins,a.bins)} and picks fall ${pct(a.picks-b.picks,a.picks)}.`});
  return {title:'What lane depth costs in picks',viewBox:'0 0 480 200',
    help:'Snapshot of a simulation on one 40 × 40 floor: 64 robots that cannot pass each other, a one-way loop round the floor, 10 ticks to move one bin. The numbers are measurements of that model, not theorems.',
    frames};
}

function onewayScene({rows}){
  const corridor=(x,y,arrows)=>Array.from({length:6},(_,i)=>`<rect x="${x+i*26}" y="${y}" width="24" height="24" fill="${paint.A}" opacity=".9"/>`).join('')+arrows;
  const bot=(x,y,dir)=>`<circle cx="${x+12}" cy="${y+12}" r="9" fill="white" stroke="currentColor" stroke-width="2"/>`+text(x+12,y+17,dir,{size:13,anchor:'middle',weight:700}).replace('fill="currentColor"','fill="#222"');
  const frames=[
    {svg:corridor(30,70,bot(30+2*26,70,'→')+bot(30+3*26,70,'←'))+panel(220,40,['Two-way aisle','each robot’s next cell','holds the other:','a loop of 2 robots','= gridlock']),
      description:'Two robots meet head-on in a one-cell two-way aisle. Each one’s next cell holds the other, a directed cycle of length 2, so neither can move until one backs out.'},
    {svg:corridor(30,70,bot(30+26,70,'→')+bot(30+3*26,70,'→'))+panel(220,40,['One-way aisle','robots follow','each other:','no cycle of length 2']),
      description:'In a one-way aisle every robot moves the same way. A gridlock now needs robots all round a whole directed loop, the shortest directed cycle of the aisle graph (Theorem W3).'},
  ];
  const max=Math.max(...rows.flatMap(r=>[r.two_way,r.loop]));
  for(const r of rows)frames.push({svg:bars([{value:r.two_way,label:'two-way',color:paint.A},{value:r.loop,label:'one-way loop',color:paint.S}],{x0:60,width:60,gap:60,max,height:110})+
      text(30,26,r.control,{size:14,weight:650})+text(30,46,SIM+'; 64 robots, single-depth rows',{size:11,opacity:.75}),
    description:`${SIM}. ${r.control[0].toUpperCase()+r.control.slice(1)}: two-way aisles pick ${r.two_way}, the one-way loop ${r.loop} per 1000 ticks.`});
  return {title:'Head-on meetings and one-way loops',viewBox:'0 0 480 200',
    help:'The first two frames illustrate Theorem W3: a gridlock’s blockers form a directed cycle of the aisle graph. The remaining frames are a simulation snapshot: whether one-way traffic pays depends on how robots are controlled.',
    frames};
}

function stackScene({aisle,rows}){
  const stack=(x,h)=>Array.from({length:Math.min(h,16)},(_,i)=>`<rect x="${x}" y="${170-i*9}" width="26" height="8" fill="${paint.S}" opacity="${i===0?.95:.55}"/>`).join('')+
    `<circle cx="${x+13}" cy="${160-Math.min(h,16)*9}" r="7" fill="white" stroke="currentColor" stroke-width="2"/>`;
  const max=Math.max(aisle.picks,...rows.flatMap(r=>[r.picks_no_lift,r.picks_lift]));
  const frames=[
    {svg:panel(30,40,['Robots on top of the stacks','every cell holds a stack','the top is open floor','hexagons: path ≈ 1.10 × straight','squares: path ≈ 1.27 × straight']),
      description:'Fill every cell with a stack and let robots drive on top. The top is open floor, where hexagonal cells make paths about 1.10 times the straight line against 1.27 for squares (Theorem W2).'},
  ];
  for(const r of rows)frames.push({svg:stack(420,r.height)+bars([{value:aisle.picks,label:'aisle floor',color:paint.A},{value:r.picks_no_lift,label:'no lift',color:paint.S},{value:r.picks_lift,label:'lift λ = 2',color:paint.S}],{x0:40,width:56,gap:40,max,height:110})+
      text(30,26,`Stacks ${r.height} high: ${r.bins} bins (aisle floor ${aisle.bins})`,{size:14,weight:650})+text(30,46,SIM+'; 64 robots, reservation controller',{size:11,opacity:.75}),
    description:`${SIM}. Stacks ${r.height} high hold ${r.bins} bins. They pick ${r.picks_no_lift} per 1000 ticks without lift time and ${r.picks_lift} with λ = 2; the best aisle floor picks ${aisle.picks} with ${aisle.bins} bins.`});
  const mid=rows.find(r=>r.picks_lift>=aisle.picks*0.95&&r.height>1);
  frames.push({svg:panel(30,40,['In this model',mid?`${mid.height}-bin stacks: ${(mid.bins/aisle.bins).toFixed(1)}× the bins`:'no stack height matches',mid?`at ${pct(mid.picks_lift,aisle.picks)} of the aisle floor’s picks`:'','taller stacks trade','picks for storage'])+text(30,170,SIM+'; aisle floors one level high.',{size:12,opacity:.75}),
    description:`${SIM}. ${mid?`Stacks ${mid.height} high store ${(mid.bins/aisle.bins).toFixed(1)} times the bins of the best aisle floor at ${pct(mid.picks_lift,aisle.picks)} of its pick rate.`:'No stack height matches the aisle floor.'} Taller stacks store more and pick less.`});
  return {title:'Stacks with robots on top',viewBox:'0 0 480 200',
    help:'Snapshot of a simulation on the same footprint: a hexagonal grid of stacks with one-way lanes along all three axes, 64 robots booked by a reservation controller, 10 ticks to move a bin and 2λd² ticks to lift one from depth d. Aisle floors here are one level high.',
    frames};
}

export function warehouseScenes(data){
  const s=data.specimens;
  return {
    'wh-access':accessScene(s['wh-access']),
    'wh-charge':chargeScene(s['wh-charge']),
    'wh-comb':combScene(s['wh-comb']),
    'wh-depth':depthScene(s['wh-depth']),
    'wh-oneway':onewayScene(s['wh-oneway']),
    'wh-stack':stackScene(s['wh-stack']),
  };
}
