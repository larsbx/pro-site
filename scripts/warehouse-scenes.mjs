// Scenes for the warehouse exposition. Layout frames are computed by the exact kernel in
// warehouse-model.mjs from data/warehouse-specimens.json; result frames draw the simulation
// snapshot in that file, which is labelled as simulation on every frame that shows it.
import {size,cells,share,connected,unserved,accessible,combPeriod,combFacts} from './warehouse-model.mjs';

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
      (rings.has(x+','+y)?`<rect x="${X}" y="${Y}" width="${cellPx}" height="${cellPx}" rx="3" fill="none" stroke="#d9a03a" stroke-width="2.8"/>`:'');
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
      {model:{type:'floor',rows:all,ring:[]},svg:floor(all)+panel(px,24,['A 9 × 9 floor','81 cells, all storage','No robot can reach','the middle cells.'])+legend(px,176),
        description:'A 9 × 9 floor with every cell used for storage. Robots have nowhere to drive.'},
      {model:{type:'floor',rows,ring:[]},svg:floor(rows)+panel(px,24,['Every third row aisle',`Storage: ${a.storage} of ${a.all}`,'Every storage cell','touches an aisle: yes','Aisle connected: no'])+legend(px,176),
        description:`Rows 1, 4 and 7 become aisle. Each of the ${a.storage} storage cells touches an aisle row, but the three rows are separate, so a robot cannot get from one to another.`},
      {model:{type:'floor',rows:joined,ring:[[0,8],[0,6],[0,5],[0,3],[0,2],[0,0]]},svg:floor(joined,{ring:[[0,8],[0,6],[0,5],[0,3],[0,2],[0,0]]})+panel(px,24,['Add one column','Aisle connected: yes',`Storage: ${b.storage} of ${b.all}`,`Share ${pct(b.storage,b.all)}: accessible`])+legend(px,176),
        description:`Column 0 joins the rows. The layout is accessible, with ${b.storage} of ${b.all} cells storing bins, ${pct(b.storage,b.all)}. The column costs six cells.`},
      {model:{type:'floor',rows:sparse,ring:c.gaps},svg:floor(sparse,{ring:c.gaps})+panel(px,24,['Drop the middle row',`Storage: ${c.storage} of ${c.all}`,`${c.gaps.length} cells touch`,'no aisle: not','accessible'])+legend(px,176),
        description:`Without the middle aisle row, ${c.gaps.length} highlighted storage cells have no aisle beside them. More storage on paper, but those bins cannot be reached.`},
      {model:{type:'floor',rows:joined,ring:[]},svg:floor(joined)+panel(px,24,['On a wide floor','rows of storage: 2 in 3','the column\'s cost','shrinks to nothing','share → 2/3'])+legend(px,176),
        description:'On a floor W cells wide the joining column costs about one cell in 3 of its rows, so the share approaches 2/3 as W grows. Theorem W1 proves that no layout of single square cells beats 2/3.'},
    ]};
}

// ---- The comb ------------------------------------------------------------------
/** Two rows of comb periods as rectangles; with focus, mark bar v (period 1, row 1: ring 2) and the κ tiles it newly serves (ring 1). */
function combTiles(k,{focus=false}={}){
  const p=combPeriod(k), periods=Math.max(2,Math.floor(8/k)), rows=2, out=[];
  const lower=i=>i>=1&&i<=k, upper=i=>i>k;
  const ring=(a,b,i)=>!focus?0:a===1&&b===1&&i===0?2:((a===1&&b===1&&lower(i))||(a===1&&b===0&&upper(i))||(a===2&&b===1&&i===0))?1:0;
  for(let a=0;a<periods;a++)for(let b=0;b<rows;b++)p.tiles.forEach((t,i)=>{
    const xs=t.cells.map(c=>c[0]), ys=t.cells.map(c=>c[1]);
    out.push({kind:t.kind,x:Math.min(...xs)+a*p.width,y:Math.min(...ys)+b*p.height,w:Math.max(...xs)-Math.min(...xs)+1,h:Math.max(...ys)-Math.min(...ys)+1,ring:ring(a,b,i)});
  });
  return {width:periods*p.width,height:rows*p.height,tiles:out};
}
function combDraw(k,ox,oy,opts){
  const {width,height,tiles}=combTiles(k,opts), unit=Math.min(16,Math.floor(176/height),Math.floor(200/width));
  return tiles.map(t=>`<rect x="${ox+t.x*unit+1}" y="${oy-(t.y+t.h)*unit+1}" width="${t.w*unit-2}" height="${t.h*unit-2}" rx="2" fill="${t.kind==='bar'?paint.A:paint.S}" opacity="${t.kind==='bar'?.9:.75}"`+
    (t.ring?` stroke="${t.ring===2?'#f0c04a':'#d9a03a'}" stroke-width="${t.ring===2?3.4:2.2}"`:'')+'/>').join('');
}
const combModel=(k,opts)=>({type:'comb',k,...combTiles(k,opts)});
function combScene({depths}){
  const facts=depths.map(combFacts);
  if(facts.some(f=>!f.served||f.kappa!==2*f.k+1||Math.abs(f.storage-f.exact[0]/f.exact[1])>1e-12))throw Error('wh-comb facts');
  const frames=facts.map(f=>{
    return {model:combModel(f.k),svg:combDraw(f.k,12,190)+panel(230,36,[`Comb of 1 × ${f.k} bricks`,`each bar serves ${2*f.k} bricks`,`storage = ${frac(f.exact)}`,`≈ ${pct(f.exact[0],f.exact[1])} of the floor`])+legend(230,176),
      description:`Depth ${f.k}: each horizontal aisle bar touches the ends of ${f.k===1?'1 brick':f.k+' bricks'} above and ${f.k} below. Storage is exactly ${frac(f.exact)} of the floor, about ${pct(f.exact[0],f.exact[1])}.`};});
  const last=facts.at(-1);
  frames.push({model:combModel(last.k,{focus:true}),svg:combDraw(last.k,12,190,{focus:true})+panel(230,36,['No better layout here',`bright: bar v; amber: the`,`κ = ${last.kappa} tiles new to v (W5)`,`storage ≤ 1 − 1/${last.kappa} = ${frac(last.exact)}`]),
    description:`For the 1 × ${last.k} comb, bar v (brightest) newly touches the ${last.kappa} highlighted tiles: its ${2*last.k} bricks and the next bar. W5 then caps storage at 1 − 1/${last.kappa} = ${frac(last.exact)}, which the comb attains.`});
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

function depthScene({setting,rows}){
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
  frames.push({svg:panel(30,40,['From depth 1 to depth '+b.depth,`bins: ${a.bins} → ${b.bins} (+${pct(b.bins-a.bins,a.bins)})`,`picks: ${a.picks} → ${b.picks} (−${pct(a.picks-b.picks,a.picks)})`,'Depth buys storage','and charges throughput.'])+text(30,170,SIM+'.',{size:12,opacity:.75}),
    description:`${SIM}. From depth 1 to ${b.depth}, bins rise ${pct(b.bins-a.bins,a.bins)} and picks fall ${pct(a.picks-b.picks,a.picks)}.`});
  return {title:'What lane depth costs in picks',viewBox:'0 0 480 200',
    help:'Snapshot of a simulation: '+setting+'. The numbers are measurements of that model, not theorems.',
    frames};
}

const KINDS=[['racks','racks',paint.A],['static','grid, static','#3d5f9a'],['dynamic','grid, dynamic','#5b86c9']];

function stackScene({setting,rows},floors){
  for(const r of rows)if(!(r.static.bins>r.racks.bins))throw Error('wh-stack: the stack grid no longer stores more');
  const present=r=>KINDS.filter(([k])=>r[k]);
  const maxB=Math.max(...rows.flatMap(r=>present(r).map(([k])=>r[k].bins))), maxP=Math.max(...rows.flatMap(r=>present(r).map(([k])=>r[k].picks)));
  const chart=r=>bars(present(r).map(([k,label,color])=>({value:r[k].bins,label:k==='racks'?'racks':k,color})),{x0:20,width:44,gap:14,max:maxB,height:110})+
    bars(present(r).map(([k,label,color])=>({value:Math.round(r[k].picks),label:k==='racks'?'racks':k,color})),{x0:250,width:44,gap:14,max:maxP,height:110})+
    text(20,26,'bins stored',{size:13,weight:650})+text(250,26,'picks per 1000 ticks',{size:13,weight:650});
  const say=r=>present(r).map(([k,label])=>`${label}: ${r[k].bins} bins, ${Math.round(r[k].picks)} picks`).join('; ');
  const frames=[{model:{type:'compare',height:4,floors,labels:['racks, 4 levels','stack grid, 4 high']},svg:panel(30,40,['Same footprint, same height','racks: aisles, every bin at a face','stack grid: no aisles, digging','static or dynamic slotting','same 64 robots, same lift speed']),
    description:'Single-depth racks and a square stack grid on the same 40 × 40 footprint and the same height. Racks give up floor to aisles but never dig; the stack grid uses every cell but digs for buried bins, with static or dynamic slotting.'}];
  for(const r of rows)frames.push({svg:chart(r)+text(20,46,`${SIM}; ${r.height} level${r.height>1?'s':''} high`,{size:11,opacity:.75}),
    description:`${SIM}. ${r.height} level${r.height>1?'s':''} high, per 1000 ticks. ${say(r)}.`});
  const top=rows.at(-1), best=r=>(r.dynamic??r.static).picks, lead=r=>pct(best(r)-r.racks.picks,r.racks.picks);
  const ahead=rows.filter(r=>best(r)>r.racks.picks).at(-1), behind=rows.find(r=>best(r)<r.racks.picks);
  frames.push({svg:panel(30,40,['The trade in this model',`the grid stores ${(top.static.bins/top.racks.bins).toFixed(2)}× the bins of racks`,`pick lead at ${rows[0].height} high: ${lead(rows[0])}`,`at ${top.height} high: ${Math.round(top.dynamic.picks)} against ${Math.round(top.racks.picks)}`,`grid leads up to ${ahead.height} high, racks from ${behind.height}`])+text(30,176,SIM+'.',{size:12,opacity:.75}),
    description:`${SIM}. The stack grid stores ${(top.static.bins/top.racks.bins).toFixed(2)} times the bins of racks. Its pick lead is ${lead(rows[0])} at ${rows[0].height} high; with dynamic slotting it still leads at ${ahead.height} high, racks lead from ${behind.height} high, and at ${top.height} high the grid picks ${Math.round(top.dynamic.picks)} against ${Math.round(top.racks.picks)} for racks.`});
  return {title:'Racks against a square stack grid',viewBox:'0 0 480 200',help:'Snapshot of a simulation: '+setting+'. The numbers are measurements of that model, not theorems.',frames};
}


// ---- Where robot time goes -------------------------------------------------------
const TIME=[['drive','driving','#2f7d5b'],['bin','at the bin','#b5482a'],['wait','waiting on route','#8a8f98'],['port','at a port','#3d5f9a']];
const shares=t=>{const all=TIME.reduce((a,[k])=>a+t[k],0);return Object.fromEntries(TIME.map(([k])=>[k,t[k]/all]));};
function snapshot(rows,robots,ox,oy,px){
  const H=rows.length;
  const cellsSvg=rows.flatMap((r,y)=>[...r].map((c,x)=>c==='S'?'':
    `<rect x="${ox+x*px}" y="${oy+y*px}" width="${px}" height="${px}" fill="${c==='P'?'#3d5f9a':paint.A}" opacity="${c==='P'?.9:.35}"/>`)).join('');
  const colour=Object.fromEntries(TIME.map(([k,,c])=>[k[0]==='d'?'r':k[0],c]));
  return `<rect x="${ox}" y="${oy}" width="${rows[0].length*px}" height="${H*px}" fill="${paint.S}" opacity=".16"/>`+cellsSvg+
    robots.map(([x,y,s])=>`<circle cx="${ox+(x+.5)*px}" cy="${oy+(H-1-y+.5)*px}" r="${px*.62}" fill="${colour[s]}"/>`).join('');
}
function shareBar(t,x,y,w){
  let at=x;
  return TIME.map(([k,,c])=>{const v=t[k]*w, r=`<rect x="${at}" y="${y}" width="${v}" height="12" fill="${c}"/>`;at+=v;return r;}).join('');
}
function timeScene({setting,floors,rows}){
  for(const r of rows)for(const d of ['racks','grid'])if(Math.abs(TIME.reduce((a,[k])=>a+shares(r[d].time)[k],0)-1)>1e-9||!r[d].robots.length)throw Error('wh-time row');
  const bin=r=>({racks:shares(r.racks.time).bin,grid:shares(r.grid.time).bin});
  if(rows.some((r,i)=>i&&bin(r).grid<=bin(rows[i-1]).grid))throw Error('wh-time: the grid no longer spends more time at the bin as stacks grow');
  const px=3.6, key=TIME.map(([,l,c],i)=>`<circle cx="${330}" cy="${120+i*18}" r="5" fill="${c}"/>`+text(342,124+i*18,l,{size:12})).join('');
  const pc=v=>Math.round(100*v)+'%';
  const frames=[{svg:panel(30,40,['Predict, then step through','one input varies: the height','left racks, right the stack grid','a dot is a robot, coloured by','what it is doing at that tick'])+key,
    description:'Laboratory. Before stepping on, predict: as the height grows from 4 to 16, which share of robot time grows fastest, and in which design? Each later frame shows every robot on both floors at one tick, coloured by what it is doing, and how all robot time splits over the run.'}];
  for(const r of rows){
    const a=shares(r.racks.time), b=shares(r.grid.time);
    frames.push({model:{type:'compare',height:r.height,floors,labels:[`racks, ${r.height} levels`,`stack grid, ${r.height} high`],robots:{racks:r.racks.robots,grid:r.grid.robots},replay:`h${r.height}`,shares:{racks:a,grid:b}},svg:snapshot(floors.racks,r.racks.robots,10,30,px)+snapshot(floors.grid,r.grid.robots,168,30,px)+
      text(10,22,`racks, ${r.height} levels`,{size:12,weight:650})+text(168,22,`stack grid, ${r.height} high`,{size:12,weight:650})+
      text(330,22,'robot time',{size:12,weight:650})+text(330,44,'racks',{size:11})+shareBar(a,330,50,140)+text(330,80,'grid',{size:11})+shareBar(b,330,86,140)+key+
      text(10,192,`${SIM}; at the bin: racks ${pc(a.bin)}, grid ${pc(b.bin)}`,{size:11,opacity:.75}),
      description:`${SIM}. ${r.height} high. Racks spend ${pc(a.drive)} of robot time driving, ${pc(a.bin)} at the bin lifting, ${pc(a.wait)} waiting on a route and ${pc(a.port)} at a port. The stack grid spends ${pc(b.drive)} driving, ${pc(b.bin)} at the bin lifting and moving bins aside, ${pc(b.wait)} waiting and ${pc(b.port)} at a port.`});
  }
  const lo=rows[0], hi=rows.at(-1);
  frames.push({svg:panel(30,40,['Explain',`at the bin, ${lo.height} → ${hi.height} high:`,`racks ${pc(bin(lo).racks)} → ${pc(bin(hi).racks)}`,`grid ${pc(bin(lo).grid)} → ${pc(bin(hi).grid)}`,'buried bins: digging grows','with depth; climbs alone do not'])+text(30,176,SIM+'.',{size:12,opacity:.75}),
    description:`${SIM}. From ${lo.height} to ${hi.height} high, the share of robot time spent at the bin rises from ${pc(bin(lo).racks)} to ${pc(bin(hi).racks)} for racks and from ${pc(bin(lo).grid)} to ${pc(bin(hi).grid)} for the stack grid. A rack bin costs only its climb; a buried stack bin also costs moving every bin above it, and that cost overtakes the grid's shorter drives between 8 and 12 high.`});
  return {title:'Laboratory: where robot time goes',viewBox:'0 0 480 200',help:'Snapshot of a simulation: '+setting+'. The numbers are measurements of that model, not theorems.',frames};
}

export function warehouseScenes(data){
  const s=data.specimens;
  return {
    'wh-access':accessScene(s['wh-access']),
    'wh-comb':combScene(s['wh-comb']),
    'wh-depth':depthScene(s['wh-depth']),
    'wh-stack':stackScene(s['wh-stack'],s['wh-time'].floors),
    'wh-time':timeScene(s['wh-time']),
  };
}
