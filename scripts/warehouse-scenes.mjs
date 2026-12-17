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
        description:'On a floor W cells wide the joining column costs about one cell in 3 of its rows, so the share approaches 2/3 as W grows. Theorem W1 proves that no layout of single square or hexagonal cells beats 2/3.'},
    ]};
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

const paintOf={racks:paint.A,hexagonal:paint.S,square:'#3d5f9a',puzzle:'#7a4f9a'};
const nameOf={racks:'racks',hexagonal:'hex stack grid',square:'square stack grid',puzzle:'puzzle storage'};

function stackScene({setting,rows}){
  const kinds=['racks','hexagonal','square'];
  for(const r of rows)if(!(r.hexagonal.bins>r.racks.bins&&r.square.bins>r.racks.bins))throw Error('wh-stack: stack grids no longer store more');
  const maxB=Math.max(...rows.flatMap(r=>kinds.map(k=>r[k].bins))), maxP=Math.max(...rows.flatMap(r=>kinds.map(k=>r[k].picks)));
  const pair=r=>bars(kinds.map(k=>({value:r[k].bins,label:k==='hexagonal'?'hex':k,color:paintOf[k]})),{x0:20,width:40,gap:14,max:maxB,height:110})+
    bars(kinds.map(k=>({value:Math.round(r[k].picks),label:k==='hexagonal'?'hex':k,color:paintOf[k]})),{x0:250,width:40,gap:14,max:maxP,height:110})+
    text(20,26,'bins stored',{size:13,weight:650})+text(250,26,'picks per 1000 ticks',{size:13,weight:650});
  const frames=[{svg:panel(30,40,['Same footprint, same height','racks: aisles, every bin at a face','stack grid: no aisles, digging','same 64 robots, same lift speed','which stores more, and picks faster?']),
    description:'Single-depth racks and stack grids on the same 40 × 40 footprint and the same height. Racks give up floor to aisles but never dig; stack grids use every cell but dig for buried bins.'}];
  for(const r of rows)frames.push({svg:pair(r)+text(20,46,`${SIM}; ${r.height} level${r.height>1?'s':''} high`,{size:11,opacity:.75}),
    description:`${SIM}. ${r.height} level${r.height>1?'s':''} high: racks hold ${r.racks.bins} bins and pick ${Math.round(r.racks.picks)} per 1000 ticks; the hexagonal stack grid holds ${r.hexagonal.bins} and picks ${Math.round(r.hexagonal.picks)}; the square one holds ${r.square.bins} and picks ${Math.round(r.square.picks)}.`});
  const lo=rows[0], hi=rows.at(-1);
  frames.push({svg:panel(30,40,['The trade in this model',`stack grids store ${(lo.hexagonal.bins/lo.racks.bins).toFixed(2)}× the bins at every height`,`their pick lead: +${pct(lo.hexagonal.picks-lo.racks.picks,lo.racks.picks)} at height ${lo.height}`,`and +${pct(hi.hexagonal.picks-hi.racks.picks,hi.racks.picks)} at height ${hi.height}, inside the seed spread`,'digging eats the lead as stacks grow'])+text(30,176,SIM+'.',{size:12,opacity:.75}),
    description:`${SIM}. The hexagonal stack grid stores ${(lo.hexagonal.bins/lo.racks.bins).toFixed(2)} times the bins of racks of the same height. Its pick lead shrinks from ${pct(lo.hexagonal.picks-lo.racks.picks,lo.racks.picks)} at height ${lo.height} to ${pct(hi.hexagonal.picks-hi.racks.picks,hi.racks.picks)} at height ${hi.height}, because buried bins must be dug out.`});
  return {title:'Racks against stack grids of the same height',viewBox:'0 0 480 200',help:'Snapshot of a simulation: '+setting+'. The numbers are measurements of that model, not theorems.',frames};
}

function puzzleScene({setting,width,height,port,ticks,frames:boards}){
  const px=26, ox=14, oy=14;
  const board=rows=>rows.map((row,r)=>[...row].map((c,x)=>{
    const X=ox+x*px, Y=oy+r*px, isPort=x===port[0]&&height-1-r===port[1];
    const fill=c==='.'?'none':c==='T'?'#c2402a':paintOf.puzzle;
    return `<rect x="${X+1}" y="${Y+1}" width="${px-2}" height="${px-2}" rx="3" fill="${fill}" opacity="${c==='B'?.55:.95}" stroke="currentColor" stroke-opacity="${c==='.'?.5:0}" stroke-dasharray="${c==='.'?'3 2':''}"/>`+
      (isPort?`<rect x="${X-2}" y="${Y-2}" width="${px+4}" height="${px+4}" rx="4" fill="none" stroke="currentColor" stroke-width="2.4"/>`:'');
  }).join('')).join('');
  const find=(rows,ch)=>rows.flatMap((row,r)=>[...row].map((c,x)=>c===ch?[x,height-1-r]:null)).filter(Boolean);
  const gap=rows=>find(rows,'.').length;
  if(boards.some(b=>gap(b)!==gap(boards[0])||find(b,'T').length!==1))throw Error('wh-puzzle frames lose a bin or an escort');
  const end=find(boards.at(-1),'T')[0];
  if(end[0]!==port[0]||end[1]!==port[1])throw Error('wh-puzzle: the target does not reach the port');
  const right=ox+width*px+20;
  const frames=boards.map((b,i)=>{
    const [x,y]=find(b,'T')[0], d=Math.abs(x-port[0])+Math.abs(y-port[1]);
    return {svg:board(b)+panel(right,30,[`Tick ${ticks[i]}`,`target at (${x}, ${y})`,`${d} cell${d===1?'':'s'} from the port`,`${gap(b)} empty cells`])+
      text(right,150,'computed by the simulator',{size:11,opacity:.75}),
      description:i===0?`A ${width} × ${height} floor of conveyor cells with ${gap(b)} empty cells and a port on the left edge (outlined). The red target bin is at (${x}, ${y}), ${d} cells from the port.`:
        d===0?`Tick ${ticks[i]}: the target reaches the port. No robot drove anywhere: bins shifted into empty cells, one step per tick, until a path opened.`:
        `Tick ${ticks[i]}: the target is at (${x}, ${y}), ${d} cells from the port. Bins between an empty cell and the target shift together so the target can step.`};
  });
  return {title:'Puzzle storage: bins move, not robots',viewBox:'0 0 480 160',help:'Every cell is a conveyor that holds at most one bin; a few are empty. '+setting+'.',frames};
}

function frontierScene({setting,points}){
  const W=480,H=200,l=52,r=16,t=20,b=34;
  const maxB=Math.max(...points.map(p=>p.bins))*1.05, maxP=Math.max(...points.map(p=>p.picks))*1.1;
  const X=v=>l+(W-l-r)*Math.log(v/500)/Math.log(maxB/500), Y=v=>H-b-(H-t-b)*v/maxP;
  const axes=`<line x1="${l}" y1="${H-b}" x2="${W-r}" y2="${H-b}" stroke="currentColor" opacity=".5"/><line x1="${l}" y1="${t}" x2="${l}" y2="${H-b}" stroke="currentColor" opacity=".5"/>`+
    [1000,2000,5000,10000].filter(v=>v<maxB).map(v=>text(X(v),H-b+15,v>=1000?v/1000+'k':v,{size:11,anchor:'middle'})).join('')+
    text((l+W-r)/2,H-4,'bins stored (log scale)',{size:12,anchor:'middle'})+text(8,t+4,'picks',{size:12})+
    [500,1000,1500].filter(v=>v<maxP).map(v=>text(l-6,Y(v)+4,v,{size:11,anchor:'end'})).join('');
  const order=['racks','hexagonal','square','puzzle'];
  const dot=(p,faded)=>`<circle cx="${X(p.bins).toFixed(1)}" cy="${Y(p.picks).toFixed(1)}" r="6" fill="${paintOf[p.design]}" opacity="${faded?.25:.9}"/>`+(faded?'':X(p.bins)>W-80?text(X(p.bins)-8,Y(p.picks)-7,p.label,{size:10,anchor:'end'}):text(X(p.bins)+8,Y(p.picks)-7,p.label,{size:10}));
  const best=points.filter(p=>!points.some(q=>q!==p&&q.bins>=p.bins&&q.picks>=p.picks&&(q.bins>p.bins||q.picks>p.picks)));
  const frames=order.map((d,i)=>({svg:axes+points.filter(p=>order.indexOf(p.design)<i).map(p=>dot(p,true)).join('')+points.filter(p=>p.design===d).map(p=>dot(p,false)).join('')+text(W-r,t+4,nameOf[d],{size:13,anchor:'end',weight:650}),
    description:`${SIM}. ${nameOf[d][0].toUpperCase()+nameOf[d].slice(1)}: `+points.filter(p=>p.design===d).map(p=>`${p.label}, ${p.bins} bins and ${Math.round(p.picks)} picks`).join('; ')+'.'}));
  frames.push({svg:axes+points.map(p=>dot(p,!best.includes(p))).join('')+text(W-r,t+4,'not beaten on both counts',{size:13,anchor:'end',weight:650}),
    description:`${SIM}. Designs that no other design beats on both bins and picks: `+best.map(p=>`${nameOf[p.design]} ${p.label}`).join(', ')+'.'});
  return {title:'Bins against picks for every design',viewBox:`0 0 ${W} ${H}`,help:'Snapshot of a simulation: '+setting+'. Up and to the right is better on both counts.',frames};
}

export function warehouseScenes(data){
  const s=data.specimens;
  return {
    'wh-access':accessScene(s['wh-access']),
    'wh-comb':combScene(s['wh-comb']),
    'wh-depth':depthScene(s['wh-depth']),
    'wh-stack':stackScene(s['wh-stack']),
    'wh-puzzle':puzzleScene(s['wh-puzzle']),
    'wh-frontier':frontierScene(s['wh-frontier']),
  };
}
