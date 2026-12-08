"use strict";
// Deterministic, local presentation snapshots of the existing lab models.
// No browser, external requests or new research assertions.
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const read = name => fs.readFileSync(path.join(root,name),"utf8");
const hash = name => crypto.createHash("sha256").update(fs.readFileSync(path.join(root,name))).digest("hex");
const provenance = JSON.parse(read("data/demo-provenance.json"));
const modelPath = "assets/models.js";
const models = require(path.join(root,modelPath));
const esc = s => String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const f = n => Number(n.toFixed(4));
const box = (x,y,w,h,fill,stroke="none",r=3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
const ink="#23473e", muted="#557268", pale="#eef3ec", teal="#267461", rule="#b7ccbf";
const line = (x1,y1,x2,y2,stroke=ink,width=1.5,extra="") => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" ${extra}/>`;
const label = (x,y,message,sz=15,fill=ink,anchor="middle",weight=550) => `<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-size="${sz}" font-weight="${weight}" text-anchor="${anchor}" fill="${fill}">${esc(message)}</text>`;
const circle = (x,y,r,fill,stroke="none") => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${fill}" stroke="${stroke}"/>`;
const poly = (points,fill,stroke="none",width=1) => `<polygon points="${points.map(p=>p.map(f).join(",")).join(" ")}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"/>`;
const wrap = (alt,body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 132" class="preview-art" role="img" aria-label="${esc(alt)}"><rect width="360" height="132" rx="4" fill="#f1f5ef"/>${body}</svg>`;
function item(id, title, source, params, alt, scope, values, body) {
  return {id,title,source,sha256:hash(source),params,scope,values,alt,svg:wrap(alt,body)};
}
function arrow(x1,y1,x2,y2,color=muted) {
  // Horizontal/vertical screen connector. Node positions are not coordinates in the model.
  const dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l;
  return line(x1,y1,x2,y2,color,1.5)+poly([[x2,y2],[x2-5*ux-3*uy,y2-5*uy+3*ux],[x2-5*ux+3*uy,y2-5*uy-3*ux]],color);
}
function substitution() {
  const params={k:3,steps:3,seed:"1"}, a=models.substitution(params.k,params.steps,params.seed);
  assert.equal(a.word.length,69);
  const colors=["#9dccbc","#d4e39f","#efbd83"];
  let body="";
  [...a.word].forEach((v,i)=>{body+=box(15+(i%23)*14.5,12+Math.floor(i/23)*26,12.5,23,colors[+v],"#93ac95",2)});
  body+=label(15,117,"σ₃³(1)",16,ink,"start",650)+label(123,117,a.word.length+" letters",14,muted,"start");
  for(let i=0;i<3;i++)body+=box(250+34*i,104,14,14,colors[i],"#93ac95",2)+label(268+34*i,116,i,12,ink);
  return item("substitution","Substitution explorer",modelPath,params,
    "Exact substitution word for k=3, three iterations, seed 1. 69 symbols; 0:17, 1:41, 2:11. Rows are reading order.",
    "Finite illustration, not a spectral proof.",{word:a.word,counts:a.counts},body);
}
function finiteOrbit() {
  const params={p:17,c:2,seed:0}, a=models.finiteOrbit(params.p,params.c,params.seed);
  const xs=a.states.map((_,i)=>28+50*i), y=39, radius=14;
  let body="";
  for(let i=0;i<xs.length-1;i++)body+=arrow(xs[i]+radius+2,y,xs[i+1]-radius-2,y);
  const end=xs.at(-1),repeatX=xs[a.tail],bottom=86;
  body+=`<path d="M${end} ${y+radius+1}V${bottom}H${repeatX}V${y+radius+3}" fill="none" stroke="${teal}" stroke-width="1.7" stroke-linejoin="round"/>`;
  body+=poly([[repeatX,y+radius+1],[repeatX-4,y+radius+8],[repeatX+4,y+radius+8]],teal);
  for(let i=0;i<xs.length;i++)body+=circle(xs[i],y,radius,i<a.tail?"#dae6ef":"#cae5cd",i<a.tail?"#7895ad":teal)+label(xs[i],y+5,a.states[i],15,ink);
  body+=label(15,116,"F₁₇",17,ink,"start",650)+label(110,116,"μ = "+a.tail,15,muted)+label(283,116,"λ = "+a.period,15,muted);
  return item("field-orbit","Finite-field orbit",modelPath,params,
    "Finite orbit x squared plus 2 modulo 17: "+a.states.join(", ")+", then "+a.repeat+" repeats. Tail "+a.tail+", period "+a.period+".",
    "Exact finite orbit, not an analytic Mandelbrot result.",a,body);
}
function evidence() {
  const a=models.initialEvidence();
  assert.equal(a.lean,null);assert.equal(a.quint,null);assert.equal(a.verified,false);assert.equal(a.authority,false);
  let body="";
  body+=box(13,13,139,43,"#fff",rule,4)+label(24,30,"Lean",15,ink,"start",650)+label(24,47,"Missing",13,muted,"start");
  body+=box(13,63,139,43,"#fff",rule,4)+label(24,80,"Quint",15,ink,"start",650)+label(24,97,"Missing",13,muted,"start");
  body+=`<path d="M152 34H181V85H152M181 59H204" fill="none" stroke="${muted}" stroke-width="1.5" stroke-linejoin="round"/>`;
  body+=poly([[205,59],[198,55],[198,63]],muted);
  body+=box(206,17,141,86,"#f8ecd9","#d4b88f",4)+label(276.5,39,"Simulation",16,"#704f28","middle",700)+label(276.5,61,"Not verified",15,"#704f28")+label(276.5,83,"S1 · P1",14,"#704f28");
  return item("evidence-gate","Evidence simulation",modelPath,{initial:true},
    "Initial evidence lifecycle simulation. Lean and Quint receipts are missing. Source S1, policy P1. Not verified. No domain authority.",
    "Synthetic initial model state; not a live verification result.",a,body);
}
function checkedLab(name) {
  const record=provenance.demos.find(d=>d.path===name);
  assert.ok(record&&hash(name)===record.vendored_sha256,"Vendored lab digest mismatch");
  return read(name);
}
function paperMotifs() {
  const source="demos/mechanical-metamaterials.html", html=checkedLab(source);
  const scripts=[...html.matchAll(/<script id="motif-core">([\s\S]*?)<\/script>/g)].map(m=>m[1]);
  const pure=scripts.filter(s=>s.includes("const Motif = (() =>")&&s.includes("module.exports=Motif"));
  assert.equal(pure.length,1);
  // Evaluate the reviewed, digest-bound pure model only; the DOM script is not run.
  const sandbox={module:{exports:{}}};
  vm.runInNewContext(pure[0],sandbox,{timeout:2000,contextCodeGeneration:{strings:false,wasm:false}});
  const M=sandbox.module.exports, counts=[7,9,12,30], R=75, ratio=[1,3], direction="radial";
  const params={counts,R,ratio,direction,hand:"ccw",policy:"auto",reverse:false};
  const colors={C:"#d4e8e5",P:"#c2d9e2",W:"#f0deb3"}, creases={M:"#a84a4c",V:"#32689a"};
  const labels=["b","c","d","a"], values=[];
  let body="";
  for(let i=0;i<counts.length;i++) {
    const n=counts[i], c=M.makeCase(n,R,ratio,M.betaFor(n,direction),{hand:params.hand,policy:params.policy,reverse:params.reverse});
    assert.ok(c.geometry.ok&&c.gluing.check.ok,"Default local geometry/witness not accepted");
    const g=c.geometry, tx=p=>[45+90*i-38*p[1],51-38*p[0]];
    for(const face of g.faces)body+=poly(face.points.map(tx),colors[face.kind]);
    body+=poly(g.A.map(tx),"none",ink,.85);
    for(const edge of g.lines) {
      const state=c.gluing.cycle[edge.vertex].mv[labels.indexOf(edge.crease)];
      const a=tx(edge.a),b=tx(edge.b);
      body+=line(...a,...b,creases[state],.85,state==="M"?'stroke-dasharray="3 1 0.7 1"':'stroke-dasharray="1.5 1.5"');
    }
    body+=label(45+90*i,105,n,16,ink,"middle",650);
    values.push({n,faces:g.faces.length,lines:g.lines.length,localWitness:c.gluing.check.ok,layoutScreen:g.ok});
  }
  body+=label(180,123,"r = 1/3 · local layouts",13,muted);
  return item("paper-motifs","Paper motifs",source,params,
    "Default radial paper-motif layouts from the existing lab, with 7, 9, 12 and 30 sides at ratio one third.",
    "Local static gluing and numerical planar layout screen only. Global overlaps, continuous motion and thickness unresolved.",values,body);
}
function foldLab() {
  const source="demos/fold-lab.html",html=checkedLab(source);
  assert.ok(html.includes('const st = { m: "inner", n: 4, k: 1 };'));
  assert.ok(html.includes("const P = [1 / (1 + a), a / (1 + a)];"));
  const params={method:"inner",n:4,k:1}, a=params.k/params.n, P=[1/(1+a),a/(1+a)];
  const map=(x,y)=>[24+98*x,114-98*y];
  const draw=(x1,y1,x2,y2,c=ink,w=1.5,extra="")=>line(...map(x1,y1),...map(x2,y2),c,w,extra);
  let body=box(24,16,98,98,"#fff",ink,0);
  for(let i=1;i<4;i++)body+=draw(1-i/4,0,1-i/4,1,rule,.65);
  body+=draw(0,1,1,0)+draw(1-a,0,1,1)+draw(P[0],0,P[0],1,teal,2.6)+draw(P[0],P[1],1,P[1],teal,1,'stroke-dasharray="2 2"');
  body+=circle(...map(...P),3,"#a74d3d")+circle(...map(1-a,0),2,ink);
  body+=label(150,50,"1/4",24,muted,"start")+arrow(209,42,237,42,teal)+label(250,50,"4/5",24,ink,"start",700);
  body+=label(150,85,"P = (4/5, 1/5)",16,ink,"start");
  body+=label(150,110,"Inner-point fold",13,muted,"start");
  return item("fold-lab","Fold lab",source,params,
    "Default inner-point fold construction, from a mark of one quarter to an intersection P at four fifths, one fifth.",
    "Mathematical fold program, not a physical accuracy observation.",{intersection:[[4,5],[1,5]],division:[4,5],complement:[1,5]},body);
}
const data={schema_version:1,previews:[substitution(),finiteOrbit(),evidence(),paperMotifs(),foldLab()]};
const content=JSON.stringify(data,null,2)+"\n", target=path.join(root,"data/visual-previews.json");
if(process.argv.includes("--check"))assert.equal(fs.readFileSync(target,"utf8"),content,"Stale visual snapshots");
else fs.writeFileSync(target,content);
console.log("Verified "+data.previews.length+" source-derived visual previews.");
