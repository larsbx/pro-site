import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRafQueue} from "../src/lib/raf-queue.mjs";
import {namedModels,makeTracePlan,traceFrame,position,torus,cube,makeSamplePlan,letterCount,sampleCount,TRACE_RATE,MAX_TIME,splitPieces} from "../src/lib/torus-math.mjs";
import {bmlStart,bmlAdvance,settings} from "../src/lib/bml.mjs";
import {bmlMotion,interpolatedCells,bmlCanvasLayout} from "../src/lib/bml-motion.mjs";
import {createBmlStepper} from "../src/lib/bml-player.mjs";
import {torus as trafficTorus} from "../vendor/traffic/src/raster.js";
import {fromGrid,toGrid,halfStep} from "../vendor/traffic/src/sim.js";
const json=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const evidence=json("../src/generated/torus-evidence.json");
const close=(a,b,tol=2e-6)=>{assert.equal(a.length,b.length);for(let i=0;i<a.length;i++)assert.ok(Math.abs(a[i]-b[i])<tol,`${a[i]} != ${b[i]}`);};
function clock(){
 let seq=0;const jobs=new Map();
 return {request:cb=>{const id=seq++;jobs.set(id,cb);return id;},cancel:id=>jobs.delete(id),
  tick(now){const batch=[...jobs.values()];jobs.clear();for(const cb of batch)cb(now);},get pending(){return jobs.size;}};
}
test("RAF coalesces pointer/input bursts and cancels cleanly, including handle zero",()=>{
 const c=clock(),frames=[];const q=createRafQueue(c.request,c.cancel,t=>frames.push(t));
 for(let i=0;i<100;i++)q.schedule();
 assert.equal(c.pending,1);c.tick(16);assert.deepEqual(frames,[16]);assert.equal(c.pending,0);
 q.schedule();q.clear();assert.equal(c.pending,0);q.schedule();q.dispose();q.schedule();assert.equal(c.pending,0);
});
test("persistent torus trace buffer retains exact endpoint and stays immutable while scrubbing",()=>{
 const models=namedModels(evidence);
 for(const model of Object.values(models)){
   const plan=makeTracePlan(model.d,false),copy=plan.vertices.slice(),tail=new Float32Array(6);
   for(const t of [0,.001,.125,1.137,20,31.333,192,4.71,0]){
     const f=traceFrame(plan,t,tail);
     assert.equal(f.count,Math.floor(t*TRACE_RATE)+1);
     close(f.head,torus(position(t,model.d),.032));
     if(f.visible){close(f.tail.subarray(3),torus(model.d.map(v=>v*t),.018));}
     else close(plan.vertices.subarray((f.count-1)*3,f.count*3),torus(model.d.map(v=>v*t),.018));
   }
   assert.deepEqual(plan.vertices,copy);
 }
});
test("persistent cube segments never bridge quotient faces and partial endpoints match original split",()=>{
 const models=namedModels(evidence);
 for(const k of ["tri","flip","smith"]){
   const d=models[k].d,p=makeTracePlan(d,true),copy=p.vertices.slice();
   for(const t of [0,.001,.5,1,3.123,20,78.91,192,5.5]){
     const f=traceFrame(p,t),expected=splitPieces(d,t);
     const actual=[];
     for(let i=0;i<f.count;i+=2)actual.push(p.vertices.slice(3*i,3*i+6));
     if(f.visible)actual.push(f.tail);
     assert.equal(actual.length,expected.length);
     expected.forEach((s,i)=>close(actual[i],[...cube(s.p),...cube(s.q)]));
     close(f.head,cube(position(t,d)));
   }
   assert.deepEqual(p.vertices,copy);
 }
});
test("preallocated return-point buffers reveal precisely the initial integer samples by letter",()=>{
 const models=namedModels(evidence);
 for(const k of ["tri","flip","smith"]){
  const d=models[k].d,word=models[k].word;
  for(const mode of [false,true]){
   const p=makeSamplePlan(models[k],mode);assert.equal(p.n,8192);
   for(const n of [0,1,21,193,8192]){
    const counts=[0,0,0];
    for(let i=0;i<n;i++)counts[word[i]]++;
    assert.deepEqual([0,1,2].map(l=>letterCount(p,n,l)),counts);
   }
   const cursors=[0,0,0];
   for(let i=0;i<8192;i++){
    const l=word[i],a=cursors[l]++*3,point=position(i,d);
    close(p.xy.subarray(i*2,i*2+2),point.slice(0,2));
    close(p.groups[l].subarray(a,a+3),mode?cube(point):torus(point,.026));
   }
   assert.equal(sampleCount(models[k],MAX_TIME,false),193);assert.equal(sampleCount(models[k],MAX_TIME,true),8192);
  }
 }
});
function gridAt(m,t){
 const a=Array.from({length:m.H},()=>Array(m.W).fill(0));
 interpolatedCells(m,t,(x,y,s,k,wrapped)=>{assert.equal(wrapped,false);assert.ok(Number.isInteger(x)&&Number.isInteger(y));assert.equal(a[m.H-1-y][x],0);a[m.H-1-y][x]=s;});
 return a;
}
test("every interpolated traffic endpoint matches the upstream fixture half-step, including periodic edges",()=>{
 const fixture=json("../vendor/traffic/test/fixtures/bml-python.json");
 let steps=0,wraps=0;
 for(const {W,H,rule,orbit} of fixture.cases){
   const net=trafficTorus(W,H);let sim=fromGrid(net,orbit[0]);
   for(let h=0;h<2*(orbit.length-1);h++){
     const next=halfStep(net,sim,{rule}),m=bmlMotion({net,sim},{net,sim:next});
     assert.deepEqual(gridAt(m,0),toGrid(net,sim));assert.deepEqual(gridAt(m,1),toGrid(net,next));
     let moved=0;for(let i=0;i<m.n;i++)if(m.coords[4*i+2]||m.coords[4*i+3])moved++;
     // A degenerate width/height-one TRAIN torus may count a granted
     // self-loop as movement without changing the cell. UI grids are >=8.
     let loops=0;
     for(let i=0;i<m.n;i++)if(sim.pos[i]===next.pos[i]&&next.last[i]===sim.t){
       assert.ok((sim.species[i]===1&&W===1)||(sim.species[i]===2&&H===1));loops++;
     }
     assert.equal(moved+loops,next.moved);
     interpolatedCells(m,.5,(x,y,s,k,wrapped)=>{if(wrapped)wraps++;assert.ok(x>-1&&x<W&&y>-1&&y<H);});
     sim=next;steps++;
   }
 }
 assert.ok(steps>100&&wraps>0);
});
test("east and north wrap animate through the edge, not across the board",()=>{
 const W=8,H=8,net=trafficTorus(W,H),g=Array.from({length:H},()=>Array(W).fill(0));
 g[0][W-1]=1;g[H-1][2]=2;
 let state={net,sim:fromGrid(net,g)};
 const east=bmlAdvance(state,"classic"),m=bmlMotion(state,east),seen=[];
 interpolatedCells(m,.5,(x,y,s,k,wrapped)=>{if(s===1)seen.push([x,y,wrapped]);});
 assert.deepEqual(seen,[[7.5,7,false],[-.5,7,true]]);
 const north=bmlAdvance(east,"classic"),n=bmlMotion(east,north),seenN=[];
 interpolatedCells(n,.5,(x,y,s,k,wrapped)=>{if(s===2)seenN.push([x,y,wrapped]);});
 assert.deepEqual(seenN,[[2,7.5,false],[2,-.5,true]]);
});
test("single BML RAF clock preserves committed transition sequence, pause, step and reset",()=>{
 const c=clock(),initial=bmlStart(settings),commits=[],frames=[];
 const p=createBmlStepper(initial,"classic",{request:c.request,cancel:c.cancel,onCommit:s=>commits.push(s.sim.t),draw:(m,t)=>frames.push([m.from.sim.t,t])});
 p.play();assert.equal(c.pending,1);c.tick(0);
 for(let t=16;t<=512;t+=16)c.tick(t);
 assert.equal(p.state.sim.t,5);assert.equal(c.pending,1);assert.ok(frames.some(([,t])=>t>0&&t<1));
 p.pause();assert.equal(c.pending,0);assert.equal(p.state.sim.t,6);
 p.step();assert.equal(p.state.sim.t,7);
 let expected=initial;for(let i=0;i<7;i++)expected=bmlAdvance(expected,"classic");
 assert.deepEqual(toGrid(p.state.net,p.state.sim),toGrid(expected.net,expected.sim));
 assert.deepEqual(commits,[1,2,3,4,5,6,7]);
 p.reset(initial,"train");assert.equal(p.state.sim.t,0);p.play();c.tick(1000);c.tick(1050);p.dispose();assert.equal(c.pending,0);
});
test("reduced motion shows exact frames, and device-pixel grid is stable",()=>{
 const c=clock();const seen=[];const p=createBmlStepper(bmlStart(settings),"classic",{request:c.request,cancel:c.cancel,reducedMotion:true,draw:(m,t)=>seen.push(t)});
 p.play();c.tick(0);c.tick(50);c.tick(100);assert.equal(p.state.sim.t,1);assert.ok(seen.every(t=>t===0));p.dispose();
 for(const [w,h,dpr,W,H] of [[375,240,2,48,32],[731,300,1.5,64,64],[320,240,1,24,24]]){
  const l=bmlCanvasLayout(w,h,dpr,W,H);
  assert.deepEqual(l,bmlCanvasLayout(w,h,dpr,W,H));assert.ok(Number.isInteger(l.cell));
  assert.ok(l.x>=0&&l.y>=0&&l.x+l.W*l.cell<=l.pw&&l.y+l.H*l.cell<=l.ph);
 }
});
