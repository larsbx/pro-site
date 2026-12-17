// Every state, occurrence, cut and distance is read from a verified literal
// certificate. The SVG spacing is ordinal, not Perron tile geometry.
import {arithmetic,inflate,selectedPath,massCertificate} from './psc-renewal-model.mjs';
const text=(x,y,v,size=19,attrs='')=>`<text x="${x}" y="${y}" font-size="${size}" fill="currentColor" ${attrs}>${v}</text>`;
const center=(x,y,v,size=19)=>text(x,y,v,size,'text-anchor="middle"');
const rect=(x,y,w,h,fill,attrs='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${fill}" ${attrs}/>`;
const line=(x1,y1,x2,y2,attrs='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" stroke-width="1.5" ${attrs}/>`;
const colors=['#246b56','#97541b','#425f92'];
const vector=x=>'('+x.join(', ')+')';
function matrix(M,x,y){
  return M.map((row,i)=>row.map((n,j)=>center(x+44*j,y+33*i,n,23)).join('')).join('')+
    line(x-25,y-23,x-25,y+78)+line(x+113,y-23,x+113,y+78);
}
function tiles(word,y,x,pitch,span=[0,word.length]){
  return [...word].map((a,i)=>{
    const selected=i>=span[0]&&i<span[1];
    return rect(x+i*pitch,y,pitch-3,30,selected?colors[Number(a)]:'none',selected?'':'stroke="currentColor" stroke-opacity=".45"')+
      `<text x="${x+i*pitch+(pitch-3)/2}" y="${y+21}" font-size="19" text-anchor="middle" fill="${selected?'white':'currentColor'}">${a}</text>`;
  }).join('');
}
function pairDrawing(u,v,{title,subtitle,cuts=[],span=[0,u.length]}){
  const x=86,pitch=Math.min(41,Math.floor(372/u.length));
  let svg=text(14,26,title,18)+text(14,64,'top',16)+text(14,111,'bottom',16);
  svg+=tiles(u,43,x,pitch,span)+tiles(v,90,x,pitch,span);
  for(const j of cuts.slice(1,-1))svg+=line(x+j*pitch-1.5,39,x+j*pitch-1.5,126,'stroke-dasharray="3 3"');
  if(cuts.length){
    for(const j of cuts)svg+=center(x+j*pitch-1.5,148,j,15);
    svg+=text(14,173,'Cut indices: matching prefix counts',16);
  }
  svg+=text(14,202,subtitle,17);
  return svg;
}
function arithmeticScene(g){
  const a=arithmetic(g.sigma);
  const matrixLeft=matrix(a.M,55,78);
  return {title:'Exact nonunit Pisot arithmetic', viewBox:'0 0 480 215',
    help:'The literal rule is fixed throughout. The matrix, determinant, cubic discriminant and endpoint signs are computed with integers. This certifies the input hypotheses for this member of the family, not G1 for every Pisot substitution.',
    frames:[
      {svg:text(14,27,'The same literal rule throughout')+g.sigma.map((w,i)=>text(25,66+45*i,i+' → '+w,25)).join('')+
        matrix(a.M,285,77)+center(330,190,'column counts',17),
      description:'The exact substitution is 0→1, 1→0112, 2→001 (family parameter k=2). The displayed matrix counts each image in its column.'},
      {svg:text(14,27,'Primitivity and determinant')+matrixLeft+matrix(a.power,302,78)+center(100,187,'M',20)+center(347,187,'M³: all positive',19)+text(14,210,'det M = '+a.det,17),
      description:`The determinant is ${a.det}, so the matrix is nonunit. Every entry of M³ is positive, which certifies primitivity.`},
      {svg:text(14,29,'Characteristic polynomial',18)+text(14,65,'p(x) = x³ − 2x² − 2x − 2',25)+
        a.roots.map(([x,v],i)=>text(20+115*i,112,'p('+x+')',17)+text(20+115*i,143,String(v),23)).join('')+text(14,190,'No rational root ⇒ irreducible cubic',18),
      description:'For the monic cubic the only possible rational roots are ±1 and ±2. Their four integer evaluations are nonzero, so the cubic is irreducible over the rationals.'},
      {svg:text(14,28,'One expanding root, two contracting roots',18)+text(14,70,'p(2) = '+a.bounds[0]+'    p(3) = '+a.bounds[1],22)+
        text(14,107,'Discriminant = '+a.disc,22)+text(14,147,'2 &lt; β &lt; 3; other roots α, ᾱ',22)+text(14,188,'|α|² = 2/β &lt; 1',25),
      description:'The negative cubic discriminant gives exactly one real root β and a nonreal conjugate pair α, ᾱ. Since p(2)<0<p(3), β is between 2 and 3; the determinant gives β|α|²=2, so both other roots contract. No numerical root plot decides this.'}
    ]};
}
function pathScene(g){
  // Select a reached state attaining the maximum coincidence rank; its actual
  // discovery edge is distinct from its chosen decreasing-rank path.
  const start=g.hit.indexOf(Math.max(...g.hit)),target=g.states[start],r=target.record;
  const discovery=g.states[r.discovery_parent].row[r.discovery_ordinal];
  const steps=[discovery,...selectedPath(g,start)];
  const frames=[];
  const parent=g.states[discovery.parent];
  frames.push({svg:pairDrawing(parent.u,parent.v,{title:'An ordered swap seed',subtitle:'State '+discovery.parent+' · discovery depth 0'}),
    description:`Start with actual seed (${parent.u}, ${parent.v}). Predict which balanced factors appear when we substitute both tracks.`});
  for(const [i,e] of steps.entries()){
    const p=g.states[e.parent],u=inflate(g.sigma,p.u),v=inflate(g.sigma,p.v);
    const cuts=[0,...p.row.map(x=>x.span[1])],child=g.states[e.child];
    frames.push({svg:pairDrawing(u,v,{title:'Inflate state '+e.parent+' and cut at zero',subtitle:'Selected literal occurrence '+e.ordinal+' (zero-based)',cuts,span:e.span}),
      description:`Inflate (${p.u}, ${p.v}) to (${u}, ${v}). Exact zero-return cuts are ${cuts.join(', ')}. Occurrence ${e.ordinal} spans [${e.span.join(', ')}) and yields (${child.u}, ${child.v})${i===0?', a discovery edge.':', a selected decreasing-rank edge.'}`});
    frames.push({svg:pairDrawing(child.u,child.v,{title:g.hit[e.child]===0?'Equal-letter singleton':'First-return child',subtitle:'State '+e.child+' · coincidence rank '+g.hit[e.child]}),
      description:g.hit[e.child]===0?`State ${e.child} is (${child.u}, ${child.v}), an aligned equal-letter singleton. Exact selected distance from state ${start} was ${g.hit[start]} steps, not a claim that all continuations hit.`:
        `State ${e.child} is (${child.u}, ${child.v}); its independently reconstructed least selected distance to coincidence is ${g.hit[e.child]}. ${i===0?'It is reachable from an ordered seed.':'Rank decreased by one.'}`});
  }
  return {title:'Literal certificate: follow a coincidence witness',viewBox:'0 0 480 215',
    help:'Tracks have indexed letters, not physical tile widths. Dashed lines mark exact zero returns. Only the selected child occurrence is colored after inflation; repeated identical children at different positions remain different edges. This is a complete source-checked finite specimen, not the universal PaperLib common-descendant argument. The separate direct ternary G1 source replay is accepted in #733.',frames};
}
function saturationScene(g){
  const byDepth=g.states.map((_,i)=>i).sort((a,b)=>g.depth[a]-g.depth[b]||a-b);
  const max=Math.max(...g.depth);
  const frames=Array.from({length:max+2},(_,k)=>{
    const n=Math.min(k,max),known=g.depth.filter(d=>d<=n).length,fresh=k>max?0:g.depth.filter(d=>d===n).length;
    const checkedRows=g.depth.filter(d=>d<n || k>max).length;
    const processed=g.states.reduce((sum,s,i)=>sum+((g.depth[i]<n||k>max)?s.row.length:0),0);
    let svg=text(14,27,k>max?'Next round: no new states':'Discovery round '+n,22)+
      text(14,59,known+' / '+g.states.length+' reached   ·   '+fresh+' new',20);
    svg+=byDepth.map((id,i)=>{
      const x=15+(i%17)*26.5,y=76+Math.floor(i/17)*14;
      const d=g.depth[id];
      return rect(x,y,20,10,d>n?'none':d===n&&k<=max?'#97541b':'#246b56',d>n?'stroke="currentColor" stroke-opacity=".25"':'');
    }).join('');
    svg+=text(14,207,checkedRows+' rows expanded/checked · '+processed+' literal edges',16);
    return {svg,description:k>max?
      `All ${known} ordered states are reached; replaying every literal row (${processed} child occurrences) adds none. Closure is exact, not guessed from a depth cap.`:
      `Round ${n}: ${fresh} newly reached state(s), ${known} total. ${checkedRows} prior rows checked; ${processed} literal child occurrences inspected. Unfilled cells are states reached later in this certificate.`};
  });
  return {title:'Reachable-state certificate: exhaust the literal rows',viewBox:'0 0 480 220',
    help:'Each cell is one ordered pair in the complete 136-state certificate, arranged by least discovery depth. Amber marks the new states in that round; green marks older states; unfilled outlines are future states in this known specimen. The final round checks all rows, including empty terminal rows. Stopping at a cap is not evidence of closure. Accepted direct ternary G1 is a separate mathematical theorem; #46 still requires complete executable certification.',frames};
}
function ranks(g,heading){
  const counts=new Map();for(const h of g.hit)counts.set(h,(counts.get(h)||0)+1);
  let svg=text(14,27,heading,21);
  const bins=[...counts.entries()].sort((a,b)=>a[0]-b[0]);
  for(const [j,[rank,count]] of bins.entries()){
    const y=57+j*52;
    svg+=text(14,y,rank<0?'No path':'Rank '+rank,17)+text(466,y,count+' states',16,'text-anchor="end"');
    svg+=rect(14,y+9,452,13,'currentColor','opacity=".09"')+
      rect(14,y+9,452*count/g.states.length,13,rank<0?'#97541b':'#246b56');
  }
  svg+=text(14,219,'Complete states: '+g.states.length+' · literal edges: '+g.summary.edge_count,17);
  return svg;
}
function rankScene(c){
  const g=c.nonunit,t=c.tribonacci,i=c.identity;
  const selected=g.hit.indexOf(Math.max(...g.hit));
  const path=selectedPath(g,selected),ids=[selected,...path.map(e=>e.child)];
  let svg=text(14,30,'One selected path (not all paths)',20);
  for(const [j,id] of ids.entries()){
    const x=21+150*j, s=g.states[id];
    svg+=rect(x,48,132,117,'none','stroke="currentColor"')+center(x+66,72,'rank '+g.hit[id],17)+
      center(x+66,108,s.u,24)+center(x+66,137,s.v,24);
    if(j<ids.length-1)svg+=text(x+133,107,'→',19);
  }
  svg+=text(14,201,'Each selected edge lowers the rank by 1',18);
  const desc=h=>[...new Set(h)].sort((a,b)=>a-b).map(r=>`${r<0?'no path':'rank '+r}: ${h.filter(x=>x===r).length}`).join('; ');
  return {title:'Finiteness is not productivity',viewBox:'0 0 480 230',
    help:'Rank is least path length to a terminal equal-letter singleton, reconstructed by reverse BFS over all literal occurrences. Rank zero is a coincidence; -1 means no path. These are exact per-specimen certificates. A selected path is not a guarantee about every infinite continuation. Direct ternary G1 is accepted; #44 native dynamical correspondence and #46 constructive certification remain open.',
    frames:[
      {svg:ranks(g,'Nonunit family: 1 / 0112 / 001'),description:`All ${g.states.length} ordered states have a hit: ${desc(g.hit)}. Maximum least coincidence depth is ${g.summary.max_coincidence_depth}.`},
      {svg,description:`A maximum-rank witness is ${ids.map(id=>{const s=g.states[id];return '('+s.u+', '+s.v+')';}).join(' → ')}. Its ranks are ${ids.map(id=>g.hit[id]).join(' → ')}.`},
      {svg:ranks(t,'Tribonacci: 01 / 02 / 0'),description:`The separately replayed Tribonacci certificate has ${t.states.length} states: ${desc(t.hit)}. The same exact reconstruction checks every ordered row.`},
      {svg:ranks(i,'Identity: 0 / 1 / 2'),description:`The identity rule has ${i.states.length} states and ${i.summary.edge_count} literal edges but no path to any coincidence. It is finite and nonproductive; it is not Pisot. Finiteness alone cannot prove spectral order.`}
    ]};
}
function massScene(g){
  const c=massCertificate(g),r=c.rows.find(x=>x.id===g.hit.indexOf(Math.max(...g.hit)));
  const vectorRow=(y,label,p)=>text(14,y,label,18)+text(267,y,vector(p),21);
  const bars=rows=>rows.map(([label,p],i)=>{
    const y=45+i*53,scale=430/r.full.reduce((n,x)=>n+x,0);
    let x=14;
    return text(x,y,label+' '+vector(p),17)+p.map((n,j)=>{
      const out=rect(x,y+10,Math.max(0,n*scale),18,colors[j]);x+=n*scale;return out;
    }).join('');
  }).join('');
  const ratio=c.lossRatio.join('/'),q=c.q.join('/');
  return {title:'Exact two-step loss in the finite carrier',viewBox:'0 0 480 230',
    help:'The bars count top-track letters after two inflations, split into 0, 1 and 2; they are not physical lengths. The retained vector counts all nonterminal grandchild occurrences with multiplicity. The proof uses exact Perron length bounds to convert lost letters to a uniform rational mass-loss bound for this finite balanced-pair carrier only, not the distinct geometric-packet theorem.',
    frames:[
      {svg:text(14,29,'State '+r.id+': twice-inflated populations',18)+bars([['Full',r.full]])+text(14,130,'Follow every literal grandchild',20)+text(14,162,'Do not deduplicate repeat occurrences',17),
      description:`At state ${r.id}, two inflations give full top-track counts ${vector(r.full)}. Count all literal nonterminal grandchildren, retaining repeated occurrences.`},
      {svg:bars([['Full',r.full],['Retained',r.retained],['Lost',r.lost]])+text(14,217,'Lost = full − retained',19),
      description:`The retained counts are ${vector(r.retained)}; the removed coincident counts are ${vector(r.lost)}. All entries are nonnegative, with positive loss.`},
      {svg:text(14,27,'Every nonterminal row has positive loss',19)+vectorRow(68,'Worst ratio: state '+c.worst.id,c.worst.lost)+vectorRow(105,'Full counts',c.worst.full)+
        text(14,154,'All '+c.rows.length+' nonterminal states checked',19)+text(14,199,'Lost letters / (3 × full letters) ≥ '+ratio,18),
      description:`Compare the lost-letter count divided by three times the full-letter count for every nonterminal state. The smallest exact ratio is ${ratio}, attained at state ${c.worst.id}. This comparison uses integer cross multiplication.`},
      {svg:text(14,31,'Length-weighted bound',22)+text(14,71,'ℓ = (1, β, 1 + 2/β)',22)+text(14,105,'1 ≤ each coordinate &lt; 3',21)+
        text(14,150,'Retained mass ≤ '+q+' × full mass',22)+text(14,196,'After 2j steps: fraction ≤ ('+q+')ʲ',21),
      description:`The Perron row has each length at least 1 and below 3. Lost mass is at least the lost-letter count, full mass at most three times its length in letters. Thus each two-step retained fraction is at most ${q}; closure allows repetition of this bound. This is a scoped balanced-pair loss certificate, not the general stationary spectrum theorem or the native strict-packet coefficient proof.`}
    ]};
}
export function renewalScenes(certificates){
  return {'renewal-arithmetic':arithmeticScene(certificates.nonunit),
    'renewal-witness':pathScene(certificates.nonunit),'renewal-saturation':saturationScene(certificates.nonunit),
    'renewal-ranks':rankScene(certificates), 'renewal-mass':massScene(certificates.nonunit)};
}
