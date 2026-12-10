import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {torus} from "../vendor/traffic/src/raster.js";
import {fromGrid,toGrid,halfStep} from "../vendor/traffic/src/sim.js";
import {bmlStart,bmlAdvance,bmlPaths,settings} from "../src/lib/bml.mjs";
const read=p=>readFileSync(new URL(p,import.meta.url));
const json=p=>JSON.parse(read(p));
test("vendored BML transitions match every upstream Python fixture",()=>{
 const fixture=json("../vendor/traffic/test/fixtures/bml-python.json");
 let ticks=0;
 for(const {W,H,rule,orbit,moves} of fixture.cases){
   const net=torus(W,H);let s=fromGrid(net,orbit[0]);
   orbit.slice(1).forEach((want,i)=>{const a=halfStep(net,s,{rule});s=halfStep(net,a,{rule});assert.deepEqual(toGrid(net,s),want);assert.equal(a.moved+s.moved,moves[i]);ticks++;});
 }
 assert.ok(ticks>100);
});
test("BML island controls preserve seeded state, phase and car count",()=>{
 let a=bmlStart(settings),b=bmlStart(settings);const n=a.sim.pos.length;
 assert.deepEqual(toGrid(a.net,a.sim),toGrid(b.net,b.sim));
 assert.deepEqual(bmlPaths(a.net,a.sim),bmlPaths(b.net,b.sim));
 for(let t=0;t<100;t++){a=bmlAdvance(a,"classic");assert.equal(a.sim.t,t+1);assert.equal(a.sim.pos.length,n);}
 assert.throws(()=>bmlStart({...settings,W:1000}));
});
test("math-vizops wake table retains exact finite invariants",()=>{
 const {rows,pin}=json("../src/generated/wake-data.json");assert.equal(rows.length,45);assert.equal(pin,"9d27bc4508844e72ffc61acb8ba172f7346707d8");
 for(const r of rows){
   assert.equal(r.den,2**r.q-1);assert.equal(r.cycle.length,r.q);
   assert.deepEqual(new Set(r.cycle.map(x=>2*x%r.den)),new Set(r.cycle));
   assert.equal(r.hi-r.lo,1);
   assert.ok(r.cycle.includes(r.lo)&&r.cycle.includes(r.hi));
 }
});
test("torus named evidence and nonunit refusal preserved; imports local",()=>{
 const d=json("../src/generated/torus-evidence.json");
 assert.equal(d.schema,"psc-rauzy-torus/v1");
 assert.equal(d.records.filter(r=>r.status==="diagnostic").length,3);
 assert.equal(d.records.find(r=>r.name==="nonunit_control").status,"refused");
 for(const r of d.records.filter(r=>r.status==="diagnostic"))assert.equal(r.letter.length,8192);
 const code=read("../src/lib/torus.mjs").toString();
 assert.ok(code.includes('import("three")')&&code.includes('import("d3")'));
 assert.ok(!code.includes("cdn.jsdelivr"));
 assert.ok(code.includes("function dispose()"));
});
test("all public island source identities and digest pins hold",()=>{
 const m=json("../data/island-provenance.json");
 for(const r of m.inputs){
  const b=read("../"+r.local);assert.equal(createHash("sha256").update(b).digest("hex"),r.sha256);
  assert.equal(createHash("sha1").update(Buffer.from("blob "+b.length+"\0")).update(b).digest("hex"),r.git_blob);
 }
});
test("Astro routes retain the three prior islands and add the separate ray atlas",()=>{
 const h=read("../src/generated/pages/index.html").toString();
 assert.equal([...h.matchAll(/ASTRO_ISLAND:/g)].length,3);
 for(const [id,name] of [["11.11","torus"],["11.12","bml"],["11.13","wake"],["21.14","wake"]]){
   const r=read("../src/generated/pages/records/"+id+".html").toString();
   assert.ok(r.indexOf("ASTRO_ISLAND:"+name)>0&&r.indexOf("ASTRO_ISLAND:"+name)>r.indexOf("<h1>"));
 }
 for(const id of ["11.13","21.14"]){
  const r=read("../src/generated/pages/records/"+id+".html").toString();
  assert.equal((r.match(/ASTRO_ISLAND:atlas/g)||[]).length,1);
  assert.ok(r.indexOf("ASTRO_ISLAND:atlas")>r.indexOf("<h1>"));
 }
 assert.ok(h.includes('id="demo-mandelbrot-atlas"') && h.includes('data-visual-id="mandelbrot-atlas"'));
 const layout=read("../src/layouts/PortfolioPage.astro").toString();
 assert.equal([...layout.matchAll(/client:visible/g)].length,4);
});

test("Astro homepage has one live torus and no duplicate static lab thumbnail",()=>{
 const live=read("../src/generated/pages/index.html").toString();
 const lab=live.match(/<details [^>]*id="demo-upstream-orbit">([\s\S]*?)<\/details>/);
 assert.ok(lab,"numbered torus lab is retained");
 assert.ok(lab[1].includes("Open torus"));
 assert.ok(!lab[1].includes("lab-thumb")&&!lab[1].includes("<svg"));
 assert.equal((live.match(/ASTRO_ISLAND:torus/g)||[]).length,1);
 const fallback=read("../index.html").toString();
 const staticLab=fallback.match(/<details [^>]*id="demo-upstream-orbit">([\s\S]*?)<\/details>/);
 assert.ok(staticLab?.[1].includes("lab-thumb"),"no-JS static catalogue retains the thumbnail");
});

test("the BML island hosts Gridlock City on request only, from the digest-pinned local lab",()=>{
 const island=read("../src/components/islands/BmlIsland.jsx").toString();
 assert.ok(island.includes("demos/guided/gridlock-city.html"));
 // The iframe exists only in the city view, so the page makes no request for it until asked.
 assert.ok(/view==="city"\s*\?\s*<iframe/.test(island));
 const prov=json("../data/demo-provenance.json").demos.find(d=>d.path==="demos/gridlock-city.html");
 assert.ok(prov);assert.equal(createHash("sha256").update(read("../"+prov.path)).digest("hex"),prov.vendored_sha256);
});
