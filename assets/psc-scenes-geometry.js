/* Finite, exact examples for the higher-level PSC concepts. The diagrams are
 * pedagogical models, not algorithms or certificates for a PSC hull. */
const ink = 'currentColor';
const text = (x, y, value, { size = 18, anchor = 'middle', weight = 500, opacity = 1 } = {}) =>
  `<text x="${x}" y="${y}" fill="${ink}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" opacity="${opacity}">${value}</text>`;
const line = (x1, y1, x2, y2, width = 2, opacity = 1) =>
  `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${ink}" fill="none" stroke-width="${width}" stroke-linecap="round" opacity="${opacity}"/>`;
const outline = (x,y,w,h,weight=1,opacity=1) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="none" stroke="${ink}" stroke-width="${weight}" opacity="${opacity}"/>`;
const dot = (x,y,r=4,opacity=1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${ink}" opacity="${opacity}"/>`;

// On Z/4Z, use the integer pair (real, imaginary) for each Gaussian unit.
// S(k) = k+1, so f(S(k)) = i f(k). All values are exact.
const gaussian = [[1,0],[0,1],[-1,0],[0,-1]];
export const cycleMode = k => gaussian[((k%4)+4)%4].slice();
const values = ['1','i','−1','−i'];
const pts = [[132,28],[205,101],[132,174],[59,101]];
const arrow = (a,b,active = false, pad = 23) => {
  // Geometry is only arrow placement; no numerical predicate is used.
  const dx = b[0]-a[0], dy = b[1]-a[1], d = Math.hypot(dx,dy);
  const u = dx/d, v = dy/d;
  const x1 = a[0]+pad*u, y1 = a[1]+pad*v, x2 = b[0]-pad*u, y2 = b[1]-pad*v;
  const size = 8;
  const baseX=x2-size*u, baseY=y2-size*v;
  const opacity=active?1:.30;
  return line(x1,y1,x2,y2,active?3:1.5,opacity)+
    `<path d="M${baseX+size*.5*v} ${baseY-size*.5*u}L${x2} ${y2}L${baseX-size*.5*v} ${baseY+size*.5*u}" stroke="${ink}" fill="none" stroke-width="${active?3:1.5}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"/>`;
};
function cycleFrame(n) {
  const k=n%4;
  const edges=pts.map((p,i)=>arrow(p,pts[(i+1)%4],n>0 && i===(k+3)%4)).join('');
  const nodes=pts.map(([x,y],i)=>
    `<circle cx="${x}" cy="${y}" r="22" fill="none" stroke="${ink}" stroke-width="${i===k?3:1}" opacity="${i===k?1:.55}"/>`+
    (i===k?`<circle cx="${x}" cy="${y}" r="18" fill="${ink}" opacity=".12"/>`:'')+
    text(x,y+6,values[i], {size:20,weight:i===k?700:500})).join('');
  const detail=text(350,51, 'Shift one state',{size:17,weight:600})+
    text(350,96,n===0?'f(0) = 1':`${values[(k+3)%4]} → ${values[k]}`,{size:30,weight:650})+
    text(350,131,n===0?'then multiply by i':'multiply by i',{size:18})+
    text(350,170,n===4?'Back to the start':`k = ${k}`,{size:17,opacity:.75});
  const description=n===0?'In this four-state system, start with the observable f(0) = 1.':
    n===4?'A fourth shift multiplies −i by i, returning the original value 1.':
    `The shift multiplies ${values[(k+3)%4]} by i to get ${values[k]}, independently of the starting state.`;
  return {svg:edges+nodes+detail,description};
}

// Exact scalar residue comparison, using bounded representatives 0 through 7.
export const scalarResidues = n => [2,4,8].map(m=>((n%m)+m)%m);
function residueFrame(step) {
  // Increase the modulus. Tree order groups children under their parent.
  const rows = [[0,1],[0,2,1,3],[0,4,2,6,1,5,3,7]];
  const xs=[[183,373],[135,230,325,420],[111,159,206,254,302,350,397,445]];
  const ys=[46,106,166];
  const paths=scalarResidues(1).map((a,i)=>new Set([a,scalarResidues(5)[i]]));
  let svg = text(12,18,'Compare 1 and 5',{size:17,anchor:'start',weight:650});
  // On the final step, all displayed branches not carrying 1 or 5 fade.
  const depth=Math.min(step,2);
  for(let level=1;level<=depth;level++) {
    rows[level].forEach((n,i)=>{
      const parent=rows[level-1].indexOf(n%(2**level));
      const chosen=paths[level].has(n);
      svg+=step===3&&chosen?arrow([xs[level][i],ys[level]-16],[xs[level-1][parent],ys[level-1]+16],true,0):
        line(xs[level-1][parent],ys[level-1]+16,xs[level][i],ys[level]-16,chosen?2.5:1,chosen?1:.18);
    });
  }
  for(let level=0;level<=depth;level++) {
    svg+=text(12,ys[level]+6,`mod ${2**(level+1)}`,{size:17,anchor:'start',opacity:.85});
    rows[level].forEach((n,i)=>{
      const chosen=paths[level].has(n),x=xs[level][i],y=ys[level];
      svg+=outline(x-18,y-16,36,32,chosen?2.5:1,chosen?1:.30);
      if(chosen) svg+=`<rect x="${x-16}" y="${y-14}" width="32" height="28" rx="3" fill="${ink}" opacity=".12"/>`;
      svg+=text(x,y+6,n,{size:18,weight:chosen?700:500,opacity:chosen?1:.82});
    });
  }
  if(step<2)svg+=text(277,ys[step]+52,'Same residue so far',{size:18,weight:550});
  else svg+=text(277,218,step===3?'Each child reduces to its parent':'Distinct residues at mod 8',{size:17,weight:600});
  return {svg,description:[
    'The integers 1 and 5 are both congruent to 1 modulo 2.',
    'Both integers are still in the same residue class, 1 modulo 4.',
    'Modulo 8 distinguishes the integers as residues 1 and 5, which both reduce to 1 modulo 4.',
    'Their compatible residue sequences are (1, 1, 1) and (1, 1, 5); each entry reduces to the preceding one.'
  ][step]};
}

// An abstract finite map visualizes what taking a fibre means. No proximity
// relation is specified; the diagram intentionally cannot display its rank.
export const toyRealization = Object.freeze({T1:'z',T2:'z',T3:'z',T4:'z′'});
function fibreFrame(step) {
  const keys=Object.keys(toyRealization);
  const revealed=step===4?4:step+1;
  let svg=text(75,22,'Inputs',{size:18,weight:600})+text(400,22,'Images',{size:18,weight:600});
  const targets={'z':[400,97],'z′':[400,190]};
  keys.forEach((key,i)=>{
    const y=56+45*i;
    if(i<revealed) {
      const end=targets[toyRealization[key]];
      const destination=i<3?[end[0]-(i===1?22:18),end[1]+(i-1)*13]:[end[0]-22,end[1]];
      svg+=arrow([112,y],destination,true,0);
    }
  });
  if(step===4) {
    const path='M24 38 H15 V164 H24';
    svg+=`<path d="${path}" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`;
    svg+=text(75,230,'Fibre over z: 3 inputs',{size:17,anchor:'start',weight:600});
  }
  keys.forEach((key,i)=>{
    const y=56+45*i,active=i<revealed;
    svg+=outline(40,y-16,70,32,step===4&&i<3?2.5:1,active?1:.40);
    svg+=text(75,y+6,`T${['₁','₂','₃','₄'][i]}`,{size:20,weight:active?600:500,opacity:active?1:.82});
  });
  Object.entries(targets).forEach(([key,[x,y]])=>{
    svg+=`<circle cx="${x}" cy="${y}" r="22" stroke="${ink}" stroke-width="${step===4&&key==='z'?3:1.5}" fill="none" opacity="${key==='z'||revealed===4?1:.4}"/>`+text(x,y+6,key,{size:20,weight:600});
  });
  return {svg,description:[
    'An abstract input T₁ has image z under a realization map.',
    'T₂ is a different input with the same image z.',
    'T₃ also maps to z; the collection of inputs over z grows.',
    'The fourth input maps to a different image, so it is not in the fibre over z.',
    'The fibre over z contains three distinct inputs, but nothing here specifies their proximal relations or a coincidence rank.'
  ][step]};
}

// A graph loop measures the sum of edge weights with their orientation. The
// final frame subdivides one oriented edge and splits weight 2 into 1 + 1.
export const loopWeights = Object.freeze([2,3,-1,1]);
export const refinedLoopWeights = Object.freeze([1,1,3,-1,1]);
export const loopSum = weights=>weights.reduce((sum,w)=>sum+w,0);
function loopFrame(step) {
  const refined=step===5, weights=refined?refinedLoopWeights:loopWeights;
  const p=refined?[[76,46],[240,46],[404,46],[404,128],[76,128]]:[[76,46],[404,46],[404,128],[76,128]];
  const labelPos=refined?[[158,32],[322,32],[432,93],[240,153],[47,93]]:[[240,32],[432,93],[240,153],[47,93]];
  const seen=refined?5:step;
  let svg='';
  p.forEach((a,i)=>{
    const b=p[(i+1)%p.length];
    svg+=arrow(a,b,i<seen,6);
    svg+=text(...labelPos[i],weights[i]<0?'−1':weights[i],{size:20,weight:i<seen?700:500,opacity:i<seen?1:.82});
  });
  p.forEach(([x,y],i)=>{
    svg+=dot(x,y,(i===0||i===(seen%p.length))?5:3.5);
  });
  const [cursorX,cursorY]=p[seen%p.length];
  svg+=`<circle data-motion="loop-cursor" cx="${cursorX}" cy="${cursorY}" r="10" stroke="${ink}" stroke-width="2.5" fill="none"/>`;
  const a=weights.slice(0,seen), total=loopSum(a);
  const eq=a.map((w,i)=>w<0?` − ${-w}`:i===0?String(w):` + ${w}`).join('');
  svg+=text(240,195,seen<=1?`Sum so far: ${total}`:`${eq} = ${total}`,{size:21,weight:650});
  const descriptions=[
    'Start at the upper-left vertex of an oriented loop, with no edges yet traversed.',
    'The first edge contributes weight 2 to the running loop sum.',
    'The second edge contributes 3, taking the sum to 5.',
    'The third edge has weight −1, so the sum decreases to 4.',
    'On returning to the start, the total loop measurement is 5.',
    'Subdivide the first edge and assign its two pieces weights 1 and 1; the closed loop still has total 5.'
  ];
  return {svg,description:descriptions[step]};
}

export const geometry = {
  frequency: {
    title: 'An exact rhythm of the shift',
    help: 'Predict the next value. The point moves in the fixed group ℤ/4ℤ, with observable f(k) = iᵏ. Every step multiplies the value by i, so f is one eigenfunction of this toy shift. This illustrates an eigenmode, not the completeness of all modes or the Fibonacci spectrum theorem.',
    viewBox: '0 0 480 204', frames: Array.from({length:5},(_,n)=>cycleFrame(n))
  },
  residues: {
    title: 'Refine the residue information',
    help: 'Advance from modulus 2 to 4 to 8 while keeping the integers 1 and 5 fixed. A child residue reduces to its parent, so the path retains compatible information. This is an exact scalar example, not the matrix-adic calculation for any particular substitution.',
    viewBox: '0 0 480 232', frames: Array.from({length:4},(_,n)=>residueFrame(n))
  },
  fibre: {
    title: 'Collect inputs with one image',
    help: 'Reveal each input under a fixed abstract map. A fibre is the whole preimage of a chosen point. These labels are schematic, not computed tilings; no proximity relation has been supplied, so fibre size alone cannot establish coincidence rank.',
    viewBox: '0 0 480 244', frames: Array.from({length:5},(_,n)=>fibreFrame(n))
  },
  loop: {
    title: 'Track a loop measurement',
    help: 'Walk along a fixed oriented loop and add the signed edge weights. Then subdivide the first edge without changing its total weight. The sum survives this particular refinement. This is a simple graph-cochain example, not the Barge–Diamond graph, its actual bonding map or a cohomological correspondence theorem.',
    viewBox: '0 0 480 210', frames: Array.from({length:6},(_,n)=>loopFrame(n))
  }
};
