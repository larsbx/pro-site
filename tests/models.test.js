"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const M = require("../assets/models.js");

test("literal family counts and incidence for every supported input", () => {
  for (let k = 2; k <= 7; k++) for (let seed = 0; seed < 3; seed++) {
    let counts = [0,0,0]; counts[seed] = 1;
    for (let t = 0; t <= 5; t++) {
      const r = M.substitution(k,t,String(seed));
      assert.deepEqual(r.counts, counts);
      assert.equal(r.word.length, counts.reduce((a,b)=>a+b,0));
      assert.equal(r.matrix[1][1], k);
      const next = [counts[1]+2*counts[2], counts[0]+k*counts[1]+counts[2], counts[1]];
      counts = next;
    }
  }
  assert.equal(M.substitution(2,2,"1").word,"101120112001");
  assert.equal(M.substitution(7,1,"1").word,"0"+"1".repeat(7)+"2");
  assert.throws(()=>M.substitution(1,2,"1"),RangeError);
  assert.throws(()=>M.substitution(2,6,"1"),RangeError);
  assert.throws(()=>M.substitution(2,0,"01"),RangeError);
});

function floyd(p,c,x) {
  const f = v => (v*v+c)%p;
  let tortoise=f(x), hare=f(f(x));
  while (tortoise!==hare) { tortoise=f(tortoise); hare=f(f(hare)); }
  let mu=0; tortoise=x;
  while (tortoise!==hare) { tortoise=f(tortoise); hare=f(hare); mu++; }
  let lambda=1; hare=f(tortoise);
  while (tortoise!==hare) { hare=f(hare); lambda++; }
  return {mu,lambda};
}

test("prime-field orbits agree with independent cycle detection", () => {
  let cases=0;
  for (const p of [2,3,5,7,11,17,29,37,61,97]) for (let c=0;c<p;c++) for (let x=0;x<p;x++) {
    const r=M.finiteOrbit(p,c,x), f=floyd(p,c,x);
    assert.equal(r.tail, f.mu); assert.equal(r.period,f.lambda);
    assert.equal(r.states[0],x);
    assert.equal(new Set(r.states).size,r.states.length);
    assert.ok(r.states.length<=p);
    for(let i=1;i<r.states.length;i++) assert.equal(r.states[i],(r.states[i-1]**2+c)%p);
    assert.equal(r.repeat,r.states[r.tail]);
    assert.equal((r.states.at(-1)**2+c)%p,r.repeat);
    cases++;
  }
  assert.ok(cases>15000);
  assert.deepEqual(M.finiteOrbit(5,1,0),{states:[0,1,2],repeat:0,tail:0,period:3});
  assert.throws(()=>M.finiteOrbit(9,1,0),RangeError);
  assert.throws(()=>M.finiteOrbit(5,5,0),RangeError);
  assert.throws(()=>M.finiteOrbit(5,0,-1),RangeError);
});

const record = (lane,result="passed") => ({type:"record",lane,result});
const step = (state,type) => M.evidenceStep(state,{type});
test("currentness, fresh verification, invalidation and refused gates", () => {
  let s=M.initialEvidence();
  assert.equal(step(s,"verify").verified,false);
  const lean=M.evidenceStep(s,record("lean"));
  assert.equal(s.lean,null);
  assert.equal(M.evidenceReady(lean),false);
  s=M.evidenceStep(lean,record("quint"));
  assert.equal(M.evidenceReady(s),true);
  assert.equal(s.verified,false);
  s=step(s,"verify"); assert.equal(s.verified,true); assert.equal(s.authority,false);
  s=step(s,"revise-source"); assert.equal(s.verified,false); assert.equal(M.evidenceReady(s),false);
  assert.equal(M.currentReceipt(s.lean,s),false);
  s=M.evidenceStep(s,record("lean")); s=M.evidenceStep(s,record("quint")); s=step(s,"verify");
  assert.equal(s.verified,true);
  s=step(s,"revise-policy"); assert.equal(s.verified,false); assert.equal(step(s,"verify").verified,false);
  s=M.evidenceStep(s,record("lean")); s=M.evidenceStep(s,record("quint")); s=step(s,"verify");
  s=M.evidenceStep(s,record("quint","failed")); assert.equal(s.verified,false); assert.equal(M.evidenceReady(s),false);
  assert.equal(step(s,"verify").verified,false);
  assert.deepEqual(step(s,"reset"),M.initialEvidence());
  assert.throws(()=>M.evidenceStep(s,record("third")),RangeError);
});
test("bounded histories preserve the declared abstract invariant", () => {
  const evs=[{type:"revise-source"},{type:"revise-policy"},{type:"verify"},record("lean"),record("quint"),record("lean","failed"),record("quint","failed")];
  let states=[M.initialEvidence()], inspected=0;
  for(let depth=0;depth<6;depth++){
    const next=new Map();
    for(const s of states) for(const ev of evs){
      const t=M.evidenceStep(s,ev);
      const lane = r => !!r && r.result==="passed" && r.sourceRevision===t.sourceRevision && r.policyRevision===t.policyRevision;
      assert.ok(!t.verified || (lane(t.lean)&&lane(t.quint)));
      assert.equal(t.authority,s.authority);
      if(ev.type!=="verify") assert.equal(t.verified,false);
      const {last,...key}=t;
      next.set(JSON.stringify(key),t); inspected++;
    }
    states=[...next.values()];
  }
  assert.ok(inspected>1000);
});
