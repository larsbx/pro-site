import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// Browser assets remain ESM while the repository's existing assets/package.json
// remains CommonJS for older tooling. Load this standalone module without altering it.
const source = await readFile(new URL("../assets/psc-scenes-coincidence.js", import.meta.url),"utf8");
const {balancedFactors, quadraticSign, strictOverlap, literalChild, overlapTrace, degreeTwo, coincidence} =
  await import("data:text/javascript,"+encodeURIComponent(source));

test("literal balanced-factor cuts",()=>{
  assert.deepEqual(balancedFactors("aba","aab"),[["a","a"],["ba","ab"]]);
  assert.deepEqual(balancedFactors("aab","aba"),[["a","a"],["ab","ba"]]);
  assert.throws(()=>balancedFactors("aa","ab"),/unbalanced/);
});
test("overlap path uses literal children and exact strictness",()=>{
  const expected=[{top:"a",bottom:"b",w:[1,-1]},{top:"a",bottom:"a",w:[0,1]},
    {top:"b",bottom:"a",w:[0,0]},{top:"a",bottom:"a",w:[0,0]}];
  assert.deepEqual(overlapTrace,expected);
  assert.ok(overlapTrace.every(strictOverlap));
  assert.deepEqual(literalChild(overlapTrace[0],0,0),expected[1]);
  assert.deepEqual(literalChild(overlapTrace[1],1,0),expected[2]);
  assert.deepEqual(literalChild(overlapTrace[2],0,0),expected[3]);
  assert.throws(()=>literalChild(overlapTrace[0],0,1),/no such/);
  assert.equal(strictOverlap({top:"a",bottom:"b",w:[1,0]}),false);
  assert.equal(strictOverlap({top:"a",bottom:"b",w:[0,-1]}),false);
  assert.equal(overlapTrace[2].w.every(x=>x===0),true);
  assert.notEqual(overlapTrace[2].top,overlapTrace[2].bottom);
});
test("exact quadratic sign handles zero and irrational near-cancellations",()=>{
  assert.equal(quadraticSign([0,0]),0);
  assert.equal(quadraticSign([1,-1]),1);
  assert.equal(quadraticSign([1,-2]),-1);
  assert.equal(quadraticSign([-1,2]),1);
  assert.equal(quadraticSign([10946,-17711]),1);
  assert.equal(quadraticSign([17711,-28657]),-1);
  assert.equal(quadraticSign([1,2]),1);
  assert.equal(quadraticSign([-1,-2]),-1);
});
test("degree-two counts detect order, nonadjacent positions, and orientation",()=>{
  const sub=(u,v)=>u.map((x,i)=>x-v[i]);
  assert.deepEqual(degreeTwo("aba"),[1,1,1,0]);
  assert.deepEqual(degreeTwo("aab"),[1,2,0,0]);
  assert.deepEqual(sub(degreeTwo("ab"),degreeTwo("ba")),[0,1,-1,0]);
  assert.deepEqual(sub(degreeTwo("ba"),degreeTwo("ab")),[0,-1,1,0]);
});
test("every scene is a discrete, described pedagogical trace",()=>{
  for(const name of ["balanced","overlap","graph","defect"]){
    const scene=coincidence[name];
    assert.ok(scene.title && scene.help && scene.frames.length>=4 && scene.frames.length<=7);
    assert.ok(scene.frames.every(f=>f.description.length>20 && f.svg.includes("<") && !f.svg.includes("<script")));
  }
});
