import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {loadSpecimens,evaluate,squares,points,traces,powerSums,check,stepanovScenes,PANEL_X,PANEL_CHARS} from '../scripts/stepanov-scenes.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const data=loadSpecimens(root);
const tamper=(id,key,value)=>({...data,[id]:{...data[id],[key]:value}});

test('nine points modulo 5, hand-checked',()=>{
  const f=[1,1,0,1];
  assert.deepEqual([0,1,2,3,4].map(x=>evaluate(f,x,5)),[1,3,1,1,4]);
  assert.deepEqual(squares(5),[1,4]);
  assert.equal(points(f,5),9);
});

test('the trace recurrence agrees with brute-force counts and with Hasse’s bound',()=>{
  const f=[1,1,0,1];
  for(const p of [5,7,11,13,17,19,23]){
    const a=p+1-points(f,p);
    assert.ok(a*a<4*p,`Hasse at ${p}`);
    assert.equal(traces(a,p,1)[0],a);
  }
  assert.deepEqual(traces(5,5,3),[5,15,50]);
  assert.deepEqual(traces(-3,5,3),[-3,-1,18]);
});

test('genus-two power sums for (±1, −3) and (±3, 4) at p = 3',()=>{
  assert.deepEqual(powerSums([1,-3],3,8),[-1,7,-19,7,-76,91,-169,607]);
  assert.equal(Math.abs(powerSums([-1,-3],3,8)[7]),607);
  assert.equal(Math.abs(powerSums([3,4],3,7)[6]),339);
});

test('every specimen value is recomputed, and a wrong one is refused',()=>{
  assert.equal(check(data),data);
  assert.throws(()=>stepanovScenes(tamper('stepanov-count','points',10)),/count points/);
  assert.throws(()=>stepanovScenes(tamper('stepanov-amplify','s_candidate',[5,15,49])),/amplify candidate/);
  assert.throws(()=>stepanovScenes(tamper('stepanov-genus2','s',[-1,7,-19,7,-76,91,-169,606])),/genus-two/);
  assert.throws(()=>stepanovScenes(tamper('stepanov-circle','candidates',[5,-5,4])),/circle candidates/);
});

test('a cited bound that would change the verdict is refused',()=>{
  assert.throws(()=>stepanovScenes(tamper('stepanov-amplify','bounds',[5,20,60])),/exclusion pattern/);
  assert.throws(()=>stepanovScenes(tamper('stepanov-genus2','bounds',{7:262,8:700})),/exclusion pattern/);
});

test('stepanov scenes are bounded, local and describe every frame distinctly',()=>{
  const scenes=stepanovScenes(data);
  assert.deepEqual(Object.keys(scenes),['stepanov-count','stepanov-circle','stepanov-amplify','stepanov-genus2']);
  for(const [id,s] of Object.entries(scenes)){
    assert.ok(s.frames.length>=3&&s.frames.length<=12,id);
    assert.equal(new Set(s.frames.map(f=>f.description)).size,s.frames.length,id);
    for(const f of s.frames){
      assert.ok(f.description&&f.svg,id);
      assert.doesNotMatch(f.svg,/<\/?(?:script|foreignObject|svg)\b|\bon[a-z]+\s*=|(?:https?:|javascript:)/i);
    }
  }
  assert.match(scenes['stepanov-count'].frames.at(-1).description,/a₅ = 6 − 9 = −3/);
  assert.match(scenes['stepanov-amplify'].frames[2].description,/50 = 5 × 15 − 5 × 5/);
  assert.match(scenes['stepanov-genus2'].frames.at(-1).description,/607 > U₈ = 444/);
});

test('side-panel lines fit the panel whatever the fallback font',()=>{
  const at=new RegExp(`<text x="${PANEL_X}"[^>]*>([^<]*)</text>`,'g');
  const lines=Object.values(stepanovScenes(data)).flatMap(s=>s.frames.flatMap(f=>[...f.svg.matchAll(at)].map(m=>m[1])));
  assert.ok(lines.length>40);
  for(const l of lines) assert.ok([...l].length<=PANEL_CHARS,l);
});
