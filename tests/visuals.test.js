"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const M=require("../assets/models.js");
const previews=require("../data/visual-previews.json").previews;
const find=id=>previews.find(p=>p.id===id);
test("visual snapshots preserve exact model values and source identity",()=>{
  const root=path.resolve(__dirname,"..");
  for(const p of previews){
    assert.equal(crypto.createHash("sha256").update(fs.readFileSync(path.join(root,p.source))).digest("hex"),p.sha256);
    assert.ok(p.scope&&p.alt&&p.svg.startsWith("<svg "));
    assert.ok(!/<(?:script|foreignObject|image)\b/i.test(p.svg));
  }
  const s=find("substitution");
  const a=M.substitution(s.params.k,s.params.steps,s.params.seed);
  assert.deepEqual(s.values,{word:a.word,counts:a.counts});
  const o=find("field-orbit");
  assert.deepEqual(o.values,M.finiteOrbit(o.params.p,o.params.c,o.params.seed));
  const gate=find("evidence-gate");
  assert.deepEqual(gate.values,M.initialEvidence());
  assert.equal(gate.values.verified,false);
  assert.equal(gate.values.authority,false);
});
test("fold visuals describe local mathematical layouts only",()=>{
  const p=find("paper-motifs");
  assert.deepEqual(p.params.counts,[7,9,12,30]);
  for(const v of p.values){
    assert.equal(v.faces,2*v.n+1);
    assert.equal(v.lines,3*v.n);
    assert.equal(v.localWitness,true);
    assert.equal(v.layoutScreen,true);
  }
  assert.ok(p.scope.includes("continuous motion")&&p.scope.includes("unresolved"));
  assert.deepEqual(find("fold-lab").values.intersection,[[4,5],[1,5]]);
});
