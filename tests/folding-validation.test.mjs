// The independent checks on the folding workbook, and proof that they can fail.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {models} from '../scripts/folding/models.mjs';
import {sheet,collapse,boxOf} from '../scripts/folding/kernel.mjs';
import {twist} from '../scripts/folding/lib.mjs';
import {Q,add,mul,sub,inv,sign,isZero,num,snap,r2,r3,r5,s5,s8,HALF_TURN,EXACT,FLOAT} from '../scripts/folding/validation/exact.mjs';
import {geometry} from '../scripts/folding/validation/geometry.mjs';
import {results,recheck,after,controls,exactSolid} from '../scripts/folding/validation/checks.mjs';
import {CLASSES,inventory,tally} from '../scripts/folding/validation/inventory.mjs';
import {SHEETS,SIDE,checkObservations} from '../scripts/folding/validation/protocol.mjs';
import {pattern} from '../scripts/folding/validation/sheets.mjs';
import {files,stale} from '../scripts/folding/validation/build.mjs';
import {at,fingerprint} from '../scripts/folding/validation/render.mjs';

const ZERO=x=>isZero(x),square=(k=1)=>[[0,0],[k,0],[k,k],[0,k]];
const flatTwist=()=>{const t=twist(6,.25);return {st:collapse(sheet(t.outer),t.lines,{root:[0,0],sym:6}),outline:t.outer};};

test('the exact numbers obey the field laws and decide signs that floats cannot',()=>{
  assert.ok(ZERO(sub(mul(r2,r2),Q(2)))&&ZERO(sub(mul(s5,s5),add(Q(10),mul(Q(2),r5))))&&ZERO(sub(mul(s8,s8),add(Q(2),r2))));
  for(const x of [r2,add(r2,r3),sub(s5,r5),add(s8,mul(r3,r5))])assert.ok(ZERO(sub(mul(x,inv(x)),Q(1))));
  for(const [c,s] of Object.values(HALF_TURN))assert.ok(ZERO(sub(add(mul(c,c),mul(s,s)),Q(1))));
  // A Pell pair: p/q differs from √2 by about 1e-31.
  const [p,q]=[...Array(40)].reduce(([a,b])=>[a+2n*b,a+b],[1n,1n]),gap=sub({n:p,d:q},r2);
  assert.equal(sign(gap),p*p>2n*q*q?1:-1);assert.equal(num({n:p,d:q})-Math.SQRT2,0);
  assert.ok(ZERO(sub(snap(Math.SQRT2/4,2),mul(Q(1,4),r2))));assert.throws(()=>snap(Math.PI/10,1));
});
test('the checker accepts one fold and refuses stretched, torn and incomplete paper',()=>{
  for(const F of [EXACT,FLOAT]){const G=geometry(F),of=P=>P.map(p=>p.map(v=>F.of(v))),l=of([[0,0],[1,0],[1,2],[0,2]]),r=of([[1,0],[2,0],[2,2],[1,2]]),out=of(square(2));
    const good=[{poly:l,at:l,up:true},{poly:r,at:of([[1,0],[0,0],[0,2],[1,2]]),up:false}];
    assert.deepEqual(G.isometry(good,out),[]);assert.deepEqual(G.stacking(good,(i,j)=>i>j).bad,[]);
    assert.match(G.isometry([good[0],{...good[1],at:of([[1,0],[0,0],[0,1],[1,2]])}],out).join(),/changes a length/);
    assert.match(G.isometry([good[0],{...good[1],at:of([[3,0],[2,0],[2,2],[3,2]])}],out).join(),/tears/);
    assert.match(G.isometry([good[0]],out).join(),/cover the sheet/);
    assert.match(G.stacking(good,()=>false).bad.join(),/no order/);}
});
test('the checker refuses a wrong layer order',()=>{
  const {st}=flatTwist(),G=geometry(FLOAT),good=G.stacking(st.faces,st.over);assert.deepEqual(good.bad,[]);assert.ok(good.pairs>20);
  // Swap one overlapping pair at a time. Two faces that touch no third layer may swap (that only changes a fold's hand), so not every swap is an error.
  const n=st.faces.length;let swaps=0,caught=0;
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){if(!G.meet(G.ccw(st.faces[i].at.map(p=>p.slice(0,2))),st.faces[j].at.map(p=>p.slice(0,2))).length)continue;swaps++;
    if(G.stacking(st.faces,(a,b)=>(a===i&&b===j)||(a===j&&b===i)?!st.over(a,b):st.over(a,b)).bad.length)caught++;}
  assert.equal(swaps,good.pairs);assert.ok(caught>=swaps/2,`${caught} of ${swaps}`);
  assert.ok(G.stacking(st.faces,(a,b)=>a>b).bad.length,'an order by face number');
});
test('a moved corner is refused, by the state check and by the exact solid check',()=>{
  const {st}=flatTwist(),faces=st.faces.map((f,i)=>i?f:{...f,at:f.at.map((p,j)=>j?p:[p[0]+1e-3,...p.slice(1)])});
  assert.deepEqual(recheck(st),[]);assert.ok(recheck({...st,faces}).length);
  const box=after('box',14),bent={...box,faces:box.faces.map((f,i)=>i?f:{...f,at:f.at.map((p,j)=>j?p:[p[0]+.25,...p.slice(1)])})},s=p=>p.map(v=>snap(v,2));
  assert.ok(exactSolid(box,s,s).length);assert.throws(()=>exactSolid(bent,s,s),/isometry/);
});
test('every named check holds',()=>{
  const all=results();assert.equal(new Set(all.map(r=>r.id)).size,all.length);
  for(const r of all){assert.ok(r.ok,`${r.id}: ${r.detail}`);assert.ok(['exact','numerical'].includes(r.method));}
});
test('the inventory covers each drawn state once and leaves nothing out',()=>{
  const rows=inventory(),drawn=models.flatMap(m=>m.steps.flatMap((s,i)=>s.after.drawn?[`${m.id} ${i+1}`]:[]));
  assert.deepEqual(rows.map(r=>`${r.model} ${r.step}`),drawn);assert.equal(rows.length,152);assert.equal(rows.filter(r=>r.final).length,32);
  assert.deepEqual(tally(rows),{derived:1,strained:6,conflict:3,base:65,figure:77});
  for(const r of rows){assert.ok(CLASSES[r.class]&&r.ask);if(['derived','strained','conflict'].includes(r.class))assert.ok(r.checks.length,`${r.model} ${r.step} has no evidence`);}
});
test('a state computed after a drawing does not inherit its label',()=>{
  for(const [id,...steps] of [['box',13,14,15],['hexagonal-box',14,15],['coffee-cup',12],['empty-can',10],['fang-of-shark',7,9],['concave-tetrahedron',14]])for(const s of steps)assert.ok(!after(id,s).drawn,`${id} ${s}`);
  const {st,outline}=flatTwist(),t=twist(6,.25);assert.equal(collapse({...sheet(outline),drawn:true},t.lines,{root:[0,0],sym:6}).drawn,false);assert.ok(st.flat);
});
test('the sheets cover the eight models, true to size and inside the paper',()=>{
  assert.deepEqual(SHEETS.map(s=>s.model),['wrap-4','wrap-5','wrap-6','wrap-7','wrap-8','pinocchio','gepetto','six-pointed-star']);
  for(const s of SHEETS)for(const t of s.templates){const svg=pattern(t),r=Math.max(...t.outline.flat()),l=Math.min(...t.outline.flat());
    assert.ok(svg.includes(`width="${SIDE+2}mm"`)&&svg.includes(`viewBox="0 0 ${SIDE+2} ${SIDE+2}"`));
    for(const x of t.lines)for(const v of [...x.a.slice(0,2),...x.b.slice(0,2)])assert.ok(v<r+1e-6&&v>l-1e-6,`${s.model}: a crease leaves the paper`);}
  const by=id=>Object.fromEntries(SHEETS.find(s=>s.model===id).measures.map(m=>[m.id,m.predict])),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-3,`${a} ≠ ${b}`);
  near(by('wrap-4').side,135/Math.SQRT2);near(by('wrap-6').width,135/Math.SQRT2);near(by('wrap-6').side*2,135/Math.SQRT2);near(by('wrap-5')['angle-m'],108);near(by('six-pointed-star').side,360*Math.SQRT1_2/Math.sqrt(3));
  // The control packet: its body is as wide as the levels at ±1.4 of the folded state, its tips reach ±2.
  const g=controls.gepetto(),xs=g.faces.flatMap(f=>f.at.map(p=>Math.abs(p[0])));assert.ok(xs.some(x=>Math.abs(x-by('gepetto')['body-c']/90)<1e-6));near(boxOf(g).hi[0],2);
});
test('observations are only ever what people wrote down',()=>{
  const file=JSON.parse(readFileSync(at('observations.json'),'utf8'));assert.deepEqual(checkObservations(file),[]);
  const good={model:'gepetto',round:'B',folder:'A. Tester',date:'2027-01-05',paper:'copy paper 80 g/m²',steps:[{step:10,outcome:'stuck'}],measures:[{id:'e-b',value:26.5}]},one=o=>checkObservations({observations:[{...good,...o}]});
  assert.deepEqual(one({}),[]);
  for(const [o,why] of [[{model:'x'},/unknown model/],[{folder:' '},/folder/],[{date:'2027-02-30'},/real day/],[{round:'D'},/round/],[{steps:[]},/no steps/],[{steps:[{step:13,outcome:'stuck'}]},/no step 13/],[{steps:[{step:10,outcome:'fine'}]},/outcome/],[{measures:[{id:'zz',value:1}]},/no measure/],[{measures:[{id:'e-b',value:'26'}]},/positive number/]])assert.match(one(o).join(),why);
  assert.match(checkObservations({}).join(),/list/);
  const row=(round,step)=>files({observations:[{...good,round}]})['inventory.md'].split('### Gepetto')[1].split('\n').find(l=>l.startsWith(`| ${step} |`));
  assert.match(row('B',10),/stuck \(B, 2027-01-05\) \|$/);assert.match(row('C',10),/not folded \|$/);assert.match(row('B',9),/not folded \|$/);
});
test('the committed inventory and PDFs come from the current source',()=>{
  assert.deepEqual(stale(),[],'run: node scripts/folding/validation/build.mjs');
  assert.equal(readFileSync(at('fold-tests.sha256'),'utf8'),fingerprint(),'run: node scripts/folding/validation/render.mjs');
});
