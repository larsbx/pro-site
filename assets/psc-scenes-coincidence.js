// Exact, finite Fibonacci examples for the PSC exposition.
// Coordinate drawing is numerical; transition and counting models are integral.
const rule = { a: "ab", b: "a" };
const subst = word => [...word].map(c => rule[c]).join("");
const counts = word => [...word].reduce(([a, b], c) => c === "a" ? [a + 1, b] : [a, b + 1], [0, 0]);
const same = (p, q) => p[0] === q[0] && p[1] === q[1];

export function balancedFactors(u, v) {
  if (!same(counts(u), counts(v))) throw new Error("unbalanced pair");
  const factors = [];
  let start = 0, delta = [0, 0];
  for (let i = 0; i < u.length; i++) {
    const p = counts(u[i]), q = counts(v[i]);
    delta = [delta[0] + p[0] - q[0], delta[1] + p[1] - q[1]];
    if (same(delta, [0, 0])) {
      factors.push([u.slice(start, i + 1), v.slice(start, i + 1)]);
      start = i + 1;
    }
  }
  return factors;
}

// [x,y] denotes xβ + y; β² = β + 1.
// Sign of 2(xβ+y) = x√5 + (x+2y), determined by integer comparisons.
export function quadraticSign([x, y]) {
  const a = BigInt(x), b = a + 2n * BigInt(y);
  const sign = x => x > 0n ? 1 : x < 0n ? -1 : 0;
  if (!a) return sign(b);
  if (!b || sign(a) === sign(b)) return sign(a);
  const comparison = sign(5n * a * a - b * b);
  return sign(a) * comparison;
}
const len = label => label === "a" ? [1, 0] : [0, 1];
const plus = (p, q) => [p[0] + q[0], p[1] + q[1]];
const neg = p => p.map(x => -x);
const minus = (p, q) => plus(p, neg(q));
const inflate = ([x, y]) => [x + y, x];

export function strictOverlap({ top, bottom, w }) {
  return quadraticSign(plus(w, len(bottom))) === 1 && quadraticSign(minus(len(top), w)) === 1;
}

export function literalChild({ top, bottom, w }, i, j) {
  const u = rule[top], v = rule[bottom];
  if (!Number.isInteger(i) || !Number.isInteger(j) || i < 0 || j < 0 || i >= u.length || j >= v.length) {
    throw new Error("no such child occurrence");
  }
  const P = u.slice(0, i), Q = v.slice(0, j);
  return { top: u[i], bottom: v[j], w: plus(inflate(w), minus(counts(Q), counts(P))) };
}

const seed = {top: "a", bottom: "b", w: [1, -1]};
const choices = [[0, 0], [1, 0], [0, 0]];
export const overlapTrace = choices.reduce((states, [i, j]) => [...states, literalChild(states.at(-1), i, j)], [seed]);

export function degreeTwo(word) {
  const order = ["aa", "ab", "ba", "bb"];
  const result = [0, 0, 0, 0];
  for (let i = 0; i < word.length; i++) {
    for (let j = i + 1; j < word.length; j++) result[order.indexOf(word[i] + word[j])]++;
  }
  return result;
}

const text = (x, y, value, attrs = "") => `<text x="${x}" y="${y}" fill="currentColor" font-size="17" ${attrs}>${value}</text>`;
const center = (x, y, value, attrs = "") => text(x, y, value, `text-anchor="middle" ${attrs}`);
const line = (x1,y1,x2,y2,attr="") => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" stroke-width="1.5" ${attr}/>`;
const rect = (x,y,w,h,attr) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" ${attr}/>`;
const TILE_A = "#246b56", TILE_B = "#97541b";
function tile(c,x,y,w=48,h=34,selected=true,motionKey="") {
  const motion = part => motionKey ? ` data-motion="${motionKey}-${part}"` : "";
  const attrs = selected ? `class="psc-${c}" fill="${c === "a" ? TILE_A : TILE_B}"` : `fill="none" stroke="currentColor" stroke-opacity=".5"`;
  return `<g>${rect(x,y,w,h,attrs+motion("rect"))}
    <text x="${x+w/2}" y="${y+h/2+6}" text-anchor="middle" font-size="19" font-weight="650" fill="${selected?"#fff":"currentColor"}"${motion("label")}>${c}</text></g>`;
}
const wordTiles = (w,x,y,size=47,gap=4,select=()=>true) =>
  [...w].map((c,i)=>tile(c,x+i*(size+gap),y,size,34,select(i))).join("");
const serialize = p => `(${p.map(x => String(x).replace("-", "−")).join(", ")})`;
const outline = (x,y,w,h,attrs="") => rect(x,y,w,h,`fill="none" stroke="currentColor" stroke-width="2" ${attrs}`);

function balancedDrawing(u, v, { mode="whole", parentCuts, from, counter } = {}) {
  const x=96,y1=44,y2=104,size=47,gap=4, pitch=size+gap;
  let svg = text(12, y1+22, "top") + text(12, y2+22, "bottom");
  svg += wordTiles(u,x,y1,size,gap,i=>mode==="whole" || mode==="expand" || (mode==="first" ? i===0 : i>0))
       + wordTiles(v,x,y2,size,gap,i=>mode==="whole" || mode==="expand" || (mode==="first" ? i===0 : i>0));
  const first = mode==="first";
  // The displayed vectors track the exact prefix being inspected.
  const prefix = first ? 1 : u.length;
  svg += text(282, y1+22, `p = ${serialize(counter?.[0] ?? counts(u.slice(0,prefix)))}`)
       + text(282, y2+22, `p = ${serialize(counter?.[1] ?? counts(v.slice(0,prefix)))}`);
  if (parentCuts) {
    for (const [i,y] of [[0,y1],[1,y2]]) {
      const at=x+parentCuts[i]*pitch-gap/2;
      svg+=line(at,y-5,at,y+39,'stroke-dasharray="3 3" stroke-width="2"');
    }
    svg+=text(x,27,`σ(${from[0]})`)
      + text(x,96,`σ(${from[1]})`);
  } else if (mode==="first" || mode==="suffix") {
    const cut = x+pitch-gap/2;
    svg+=line(cut,33,cut,148,'stroke-dasharray="4 4" stroke-width="2"');
    if(first) svg+=outline(x-3,y1-4,size+6,y2-y1+42,'stroke-width="2.5"')
       + center(x+size/2,166,"(a, a)");
    else svg += outline(x+pitch-3,y1-4,2*pitch-gap+6,y2-y1+42,'stroke-width="2.5"')
       + center(x+pitch+(2*pitch-gap)/2,166,`(${u.slice(1)}, ${v.slice(1)})`);
  } else {
    svg+=outline(x-3,y1-4,u.length*pitch-gap+6,y2-y1+42,'opacity=".5"');
    svg+=center(x+(u.length*pitch-gap)/2,166,"equal counts");
  }
  return svg;
}

const ab = ["ab","ba"], firstWords = ab.map(subst);
const residual = balancedFactors(...firstWords)[1];
const secondWords = residual.map(subst);

const balanced = {
  title: "A balanced pair sheds a coincidence",
  help: "Both rows use the same substitution. Follow matching prefix counts, not just equal word lengths. Cutting at their first equality yields an aligned (a, a), followed by a smaller balanced factor. This is a worked Fibonacci example, not a general termination or coincidence proof.",
  frames: [
    {svg:balancedDrawing(...ab), description:"The words ab and ba have the same Parikh vector (1, 1) but disagree in order."},
    {svg:balancedDrawing(...firstWords,{mode:"expand",parentCuts:ab.map(w=>rule[w[0]].length),from:ab}), description:"Substitute each letter: ab becomes aba and ba becomes aab. The dashed cuts show the original letter images."},
    {svg:balancedDrawing(...firstWords,{mode:"first"}), description:"The first prefixes are both a, so both counts are (1, 0). Cut here: this singleton is already a coincidence."},
    {svg:balancedDrawing(...firstWords,{mode:"suffix",counter:[counts(residual[0]),counts(residual[1])]}), description:"After removing the singleton the residual pair is (ba, ab), with counts (1, 1). It has no earlier nonempty balanced prefix."},
    {svg:balancedDrawing(...secondWords,{mode:"expand",parentCuts:residual.map(w=>rule[w[0]].length),from:residual}), description:"Substitute the residual pair (ba, ab). The result is (aab, aba)."},
    {svg:balancedDrawing(...secondWords,{mode:"suffix",counter:[counts(ab[0]),counts(ab[1])]}), description:"The first a coincides again. The residual pair is back to (ab, ba), so a non-singleton cycle can still shed coincidences."},
  ],
};

// All lengths drawn with the same pixel scale; only exact arithmetic admits a child.
const beta = (1 + Math.sqrt(5)) / 2;
const numeric = ([a,b]) => a*beta+b;
const geometric = p => numeric(p)*76;
const x0=108, topY=44, bottomY=108, h=35;
function positionTiles(word, offset, y, selectedIndex = -1, motionKey = "") {
  let start = offset;
  return [...word].map((c,i)=>{
    const end = plus(start,len(c));
    const svg = tile(c, x0+geometric(start),y,geometric(len(c)),h,selectedIndex===-1 || selectedIndex===i,(selectedIndex===-1 || selectedIndex===i) ? motionKey : "");
    start=end;
    return svg;
  }).join("");
}
function exactOverlapBand(startA, endA, startB, endB) {
  const max = (a,b) => quadraticSign(minus(a,b)) > 0 ? a:b;
  const min = (a,b) => quadraticSign(minus(a,b)) < 0 ? a:b;
  const start=max(startA,startB), end=min(endA,endB);
  const width=minus(end,start);
  if (quadraticSign(width)<=0) return "";
  const x=x0+geometric(start), right=x0+geometric(end);
  return `<rect x="${x}" y="${topY-7}" width="${right-x}" height="${bottomY-topY+h+14}" fill="currentColor" opacity=".08" rx="3"/>`+
    line(x,topY-7,x,bottomY+h+7,'stroke-dasharray="4 4" opacity=".7"')+
    line(right,topY-7,right,bottomY+h+7,'stroke-dasharray="4 4" opacity=".7"');
}
function overlapBase() {
  return text(12,topY+23,"top")+text(12,bottomY+23,"bottom")
       + line(x0,topY-11,x0,bottomY+h+12,'opacity=".35" stroke-dasharray="3 3"');
}
function stateDrawing(s,k) {
  let svg=overlapBase()+exactOverlapBand([0,0],len(s.top),s.w,plus(s.w,len(s.bottom)));
  svg+=positionTiles(s.top,[0,0],topY,-1,`overlap-${k-1}-top`)+positionTiles(s.bottom,s.w,bottomY,-1,`overlap-${k-1}-bottom`);
  svg+=text(x0,22,`(${s.top}, ${s.bottom}),   w = ${serialize(s.w)}`);
  const caption = s.w.every(v=>v===0) ? (s.top===s.bottom ? "coincidence" : "aligned; different labels") : "strict overlap";
  svg+=center(240,174,caption,'font-weight="650"');
  return svg;
}
function childDrawing(s,i,j,k) {
  const u=rule[s.top],v=rule[s.bottom], p=u.slice(0,i),q=v.slice(0,j), off=inflate(s.w);
  const a=counts(p),b=plus(off,counts(q)), result=literalChild(s,i,j);
  // Echo the selected children's interval intersection, not the parents' union.
  let svg=overlapBase()+exactOverlapBand(a,plus(a,len(result.top)),b,plus(b,len(result.bottom)));
  svg+=positionTiles(u,[0,0],topY,i,`overlap-${k}-top`)+positionTiles(v,off,bottomY,j,`overlap-${k}-bottom`);
  svg+=text(x0,22,"Inflate and select children");
  svg+=text(x0,174,`P = ${p||"ε"},  Q = ${q||"ε"},  w′ = ${serialize(result.w)}`);
  return svg;
}
const overlapDescriptions = [
  "The top a begins at zero; the bottom b begins at displacement β−1. They strictly overlap.",
  "Inflate and select the first a in the top image and the only a in the bottom image. Both preceding prefixes are empty, so w′ = Mw = (0, 1).",
  "Normalize the selected top child's start to zero. Both labels are a, but the bottom starts at displacement 1: no coincidence yet.",
  "Inflate and select the top b after prefix a and the bottom first a after the empty prefix. Subtracting p(a) gives w′ = (0, 0).",
  "The starts now align. The labels are b and a, so reaching offset zero is not the same as reaching a coincidence.",
  "Inflate b and a, and select the first a in each image. Both prefixes are empty and the offset stays zero.",
  "The selected a tiles have equal starts and labels. This path reaches a literal coincidence."
];
const overlap = {
  title:"Follow an exact overlap to coincidence",
  help:"The Fibonacci rule and tile lengths are fixed. Highlighted child occurrences determine prefixes P and Q (ε denotes the empty prefix) and the exact integer update w′ = Mw + p(Q) − p(P). Shaded strips are numerical drawings of strict interval intersections. No floating-point comparison decides admissibility here. This is one finite path, not a universal boundary-hitting proof.",
  frames: overlapTrace.flatMap((s,k) => {
    const stateFrame={svg:stateDrawing(s,k),description:overlapDescriptions[2*k]};
    return k===choices.length ? [stateFrame] : [stateFrame,{svg:childDrawing(s,...choices[k],k),description:overlapDescriptions[2*k+1]}];
  }),
};

const NODE = { A:[80,48,"(ab, ba)"], B:[400,48,"(ba, ab)"], C:[240,146,"(a, a)"] };
function arrow(points,{active=false,opacity=1}={}) {
  const [prev,last]=points.slice(-2),dx=last[0]-prev[0],dy=last[1]-prev[1],n=Math.hypot(dx,dy);
  const back=[last[0]-dx*10/n,last[1]-dy*10/n];
  const left=[back[0]-dy*5/n,back[1]+dx*5/n],right=[back[0]+dy*5/n,back[1]-dx*5/n];
  return `<g opacity="${opacity}"><polyline points="${points.map(p=>p.join(",")).join(" ")}" fill="none" stroke="currentColor" stroke-width="${active?3:1.7}" stroke-linejoin="round"/><polygon points="${[last,left,right].map(p=>p.join(",")).join(" ")}" fill="currentColor"/></g>`;
}
const edges = {
 AB:[[147,37],[333,37]], BA:[[333,60],[147,60]], AC:[[111,75],[211,120]], BC:[[369,75],[269,120]],
};
function graphDrawing(visible,activeNodes,activeEdges) {
  const vis = new Set(visible);
  let svg = "";
  for (const [edge,points] of Object.entries(edges)) if (vis.has(edge))
    svg+=arrow(points,{active:activeEdges.includes(edge),opacity:activeEdges.includes(edge)?1:.5});
  for (const [id,[x,y,label]] of Object.entries(NODE)) if(vis.has(id)) {
    const active=activeNodes.includes(id),green=id==="C"&&active;
    const attr = green?`class="psc-a" fill="${TILE_A}"`:`fill="currentColor" fill-opacity="${active?.09:.035}" stroke="currentColor" stroke-width="${active?2.5:1}"`;
    svg+=rect(x-64,y-23,128,46,attr);
    svg+= green ? `<text x="${x}" y="${y+6}" text-anchor="middle" font-size="19" font-weight="650" fill="#fff">${label}</text>`
       : center(x,y+6,label,`font-weight="${active?650:400}"`);
  }
  return svg;
}
const graph = {
  title:"A cycle can have an exit to coincidence",
  help:"The arrows are literal irreducible balanced factors under one substitution step: (ab, ba) yields (a, a) and (ba, ab), and the reverse pair yields (a, a) and (ab, ba). The singleton's own descendants are omitted. Reachability of coincidence in this example does not prove that every possible substitution admits a finite such graph or coincidence paths.",
  frames:[
    {svg:graphDrawing(["A"],["A"],[]),description:"Start with the irreducible pair (ab, ba)."},
    {svg:graphDrawing(["A","B","C","AB","AC"],["A","B","C"],["AB","AC"]),description:"Its substituted factorization gives two children: (ba, ab) and the singleton (a, a)."},
    {svg:graphDrawing(["A","B","C","AB","BA","AC","BC"],["B","A","C"],["BA","BC"]),description:"The reverse pair has a child returning to (ab, ba) and its own singleton child."},
    {svg:graphDrawing(["A","B","C","AB","BA","AC","BC"],["A","B"],["AB","BA"]),description:"These two non-singleton states form a directed cycle."},
    {svg:graphDrawing(["A","B","C","AB","BA","AC","BC"],["A","B","C"],["AC","BC"]),description:"Either state can take a literal edge to the singleton. The cycle does not obstruct this reachability."},
  ],
};
function defectDrawing(u,v,stage) {
  let svg=wordTiles(u,18,46,38,4)+wordTiles(v,18,100,38,4);
  const up=degreeTwo(u),down=degreeTwo(v),degree=stage===0?1:2;
  const a=degree===1?counts(u):up,b=degree===1?counts(v):down;
  const cols=degree===1?["a","b"]:["aa","ab","ba","bb"], xs=degree===1?[307,403]:[246,309,372,435];
  svg+=text(131,68,`N${degree===1?"₁":"₂"}(${u})`)+text(131,122,`N${degree===1?"₁":"₂"}(${v})`);
  cols.forEach((c,i)=>{
    svg+=center(xs[i],24,c,'font-weight="650"');
    if(stage!==0 && a[i] && stage>=1) svg+=rect(xs[i]-18,46,36,34,'stroke="currentColor" fill="currentColor" fill-opacity=".055"');
    if(stage!==0 && b[i] && stage>=2) svg+=rect(xs[i]-18,100,36,34,'stroke="currentColor" fill="currentColor" fill-opacity=".055"');
    svg+=center(xs[i],69,a[i])+center(xs[i],123,stage===1?"–":b[i]);
  });
  if (stage>=1) svg+=orderedArc(18,46);
  if (stage>=2) svg+=orderedArc(18,100);
  if(stage===0 || stage>=3) {
    svg+=line(131,145,459,145,'opacity=".45"')+text(131,175,`K${degree===1?"₁":"₂"}`,'font-weight="650"');
    xs.forEach((x,i)=>{
      const d=a[i]-b[i];
      svg+=center(x,175,d>0?`+${d}`:String(d).replace("-","−"),`font-weight="${d?650:400}"`);
    });
  }
  return svg;
}
function orderedArc(x,y) {
  return `<path d="M${x+14} ${y-3} Q${x+38} ${y-24} ${x+63} ${y-3}" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M${x+55} ${y-5} L${x+63} ${y-3} L${x+61} ${y-12}" stroke="currentColor" stroke-width="1.5" fill="none"/>`;
}
const defect = {
  title:"Signed counts recover order",
  help:"The letters stay the same, but the order matters. Degree one counts single letters; degree two counts ordered pairs of positions i < j, whether adjacent or not. The signed defect is the top count minus the bottom count coordinate by coordinate. This illustrates the defect definition on ab and ba, not the higher-degree intertwining theorem.",
  viewBox:"0 0 480 190",
  frames:[
    {svg:defectDrawing("ab","ba",0),description:"Degree-one counts agree: both words have one a and one b. Their degree-one defect is zero."},
    {svg:defectDrawing("ab","ba",1),description:"At degree two, choose two positions in increasing order. The upper word has one ab and no other ordered pair."},
    {svg:defectDrawing("ab","ba",2),description:"The lower word has one ba instead. The two words' degree-two counts differ."},
    {svg:defectDrawing("ab","ba",3),description:"Subtract bottom from top in the order aa, ab, ba, bb. The exact signed defect is (0, 1, −1, 0)."},
    {svg:defectDrawing("ba","ab",3),description:"Swap the two words. The exact defect becomes (0, −1, 1, 0). Orientation matters."},
  ],
};

export const coincidence = { balanced, overlap, graph, defect };
