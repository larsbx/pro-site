import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {loadCertificates,verifyRecords,arithmetic,selectedPath,inflate,split,massCertificate} from '../scripts/psc-renewal-model.mjs';
import {renewalScenes} from '../scripts/psc-renewal-scenes.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const fixtures=loadCertificates(root,root+'.astro-public/data');
const g=fixtures.nonunit;
const clone=()=>structuredClone(g.records);
const literal=g.sigma.map(w=>[...w].map(Number));

test('pinned finite graphs reproduce reported exact controls, not a bounded prefix',()=>{
  for(const [name,n,e,max,hit] of [['nonunit',136,978,10,2],['tribonacci',11,24,2,1],['identity',6,6,0,-1]]){
    const c=fixtures[name];assert.equal(c.states.length,n);assert.equal(c.summary.edge_count,e);
    assert.equal(Math.max(...c.depth),max);assert.equal(Math.max(...c.hit),hit);
    assert.equal(c.hit.filter(x=>x===-1).length,name==='identity'?6:0);
    const reached=new Set(c.roots);
    for(let i=0;i<max;i++) for(const j of [...reached]) for(const e of c.states[j].row)reached.add(e.child);
    assert.equal(reached.size,n);
    for(const s of c.states)for(const e of s.row)assert.ok(reached.has(e.child));
    if(max>0)assert.ok(c.depth.some(d=>d>max-1),'short cap cannot certify complete graph');
  }
  assert.throws(()=>selectedPath(fixtures.identity,0),/no coincidence witness/);
});
test('strictly exact arithmetic proves this nonunit example is PIP',()=>{
  const a=arithmetic(g.sigma);
  assert.deepEqual(a.M,[[0,1,2],[1,2,1],[0,1,0]]);
  assert.deepEqual(a.power,[[4,10,6],[6,18,10],[2,6,4]]);
  assert.deepEqual(a.coeff,[1,-2,-2,-2]);
  assert.equal(a.det,2);assert.equal(a.disc,-268);
  assert.deepEqual(a.roots,[[-2,-14],[-1,-3],[1,-5],[2,-6]]);
  assert.deepEqual(a.bounds,[-6,1]);
});
test('the authored frames replay the real selected path and all discovery levels',()=>{
  const start=g.hit.indexOf(2), state=g.states[start];
  assert.deepEqual([state.u,state.v],['001','100']);
  const path=selectedPath(g,start);
  assert.deepEqual(path.map(x=>[x.parent,x.ordinal,x.child,x.span]),[[7,0,13,[0,3]],[13,1,6,[2,3]]]);
  for(const e of path){
    const s=g.states[e.parent],t=g.states[e.child];
    const part=split(inflate(g.sigma,s.u),inflate(g.sigma,s.v)).parts[e.ordinal];
    assert.deepEqual(part,{u:t.u,v:t.v,span:e.span});
    assert.equal(g.hit[e.child],g.hit[e.parent]-1);
  }
  const scene=renewalScenes(fixtures);
  assert.equal(scene['renewal-witness'].frames.length,7);
  assert.match(scene['renewal-witness'].frames.at(-1).description,/\(1, 1\)/);
  const frames=scene['renewal-saturation'].frames;
  assert.equal(frames.length,12);
  for(let i=0;i<11;i++){
    const n=g.depth.filter(d=>d<=i).length;
    assert.match(frames[i].description,new RegExp('\\b'+n+' total'));
    assert.equal((frames[i].svg.match(/<rect /g)||[]).length,136);
  }
  assert.match(frames.at(-1).description,/978.*adds none/);
  assert.match(scene['renewal-ranks'].frames.at(-1).description,/no path.*not Pisot/);
});
test('the independent graph verifier refuses forged, omitted, repeated, misaligned data',()=>{
  const mutations=[
    r=>r.splice(r.findIndex(x=>x.record==='state'&&x.id===7),1),
    r=>r.splice(r.findIndex(x=>x.record==='edge'&&x.parent===13&&x.ordinal===1),1),
    r=>{const i=r.findIndex(x=>x.record==='edge');r.splice(i,0,structuredClone(r[i]));},
    r=>{const e=r.find(x=>x.record==='edge'&&x.parent===13&&x.ordinal===1);e.span=[6,7];},
    r=>{const e=r.find(x=>x.record==='edge'&&x.parent===13&&x.ordinal===1);e.child=9;},
    r=>{r.find(x=>x.record==='state'&&x.id===7).coincidence_depth=1;},
    r=>{r.find(x=>x.record==='state'&&x.id===7).discovery_depth=0;},
    r=>{r.find(x=>x.record==='state'&&x.id===7).prefix_defect[3]=0;},
    r=>r[0].roots.pop(),
    r=>r[0].sigma[1].pop(),
  ];
  for(const mutate of mutations){const r=clone();mutate(r);assert.throws(()=>verifyRecords(r,literal),/PSC certificate/);}
});
test('static exposition preserves proof scopes, pinned fixture link and accessible trace',()=>{
  const src=readFileSync(root+'scripts/reading_expositions.py','utf8');
  assert.match(src,/native Lean enumeration candidate/);assert.match(src,/fresh hosted acceptance remains separate/);
  assert.match(src,/\(001, 100\).*\(110, 011\).*\(1, 1\)/);
});

test('two-step rational mass loss checks every actual row against twice-inflated words',()=>{
  const cert=massCertificate(g);
  assert.equal(cert.rows.length,134);assert.deepEqual(cert.lossRatio,[1,75]);assert.deepEqual(cert.q,[74,75]);
  const counts=w=>[0,1,2].map(a=>[...w].filter(c=>c===String(a)).length);
  for(const r of cert.rows){
    const s=g.states[r.id];
    const u=inflate(g.sigma,inflate(g.sigma,s.u)),v=inflate(g.sigma,inflate(g.sigma,s.v));
    const parts=split(u,v).parts,strict=parts.filter(p=>p.u!==p.v).map(p=>p.u).join('');
    assert.deepEqual(r.full,counts(u));
    assert.deepEqual(r.retained,counts(strict));
    assert.deepEqual(r.lost,r.full.map((n,j)=>n-r.retained[j]));
    assert.ok(r.numerator*75>=r.denominator);
  }
  // Check the exact algebraic length dictionary in Q[β]: β³=2β²+2β+2,
  // and 1+2/β=β²−2β−1.
  const lens=[[1,0,0],[0,1,0],[-1,-2,1]];
  const beta=([x,y,z])=>[2*z,x+2*z,y+2*z];
  for(let j=0;j<3;j++){
    const sum=[...g.sigma[j]].reduce((p,c)=>p.map((v,i)=>v+lens[Number(c)][i]),[0,0,0]);
    assert.deepEqual(sum,beta(lens[j]));
  }
  assert.match(renewalScenes(fixtures)['renewal-mass'].frames.at(-1).description,/74\/75/);
});


test('accepted G1 is separate from exact finite animation evidence',()=>{
  const scenes=renewalScenes(fixtures);
  assert.match(scenes['renewal-witness'].help, /G1 source replay is accepted in #733/);
  assert.match(scenes['renewal-saturation'].help, /#46 still requires/);
  assert.match(scenes['renewal-ranks'].help, /#44.*#46.*remain open/);
  const src=readFileSync(root+'scripts/reading_expositions.py','utf8');
  assert.match(src,/49431355890/); assert.match(src,/37 named standard-only receipts/);
  assert.match(src,/Open .*#44 \/ P0\.2/); assert.match(src,/Open .*#46/);
  assert.doesNotMatch(src,/general native endpoint is merged but not yet accepted/);
});
