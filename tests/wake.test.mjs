import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {loadWake,orbit,rotation,closest,wakeScenes,PANEL_X,PANEL_CHARS} from '../scripts/wake-scenes.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const data=loadWake(root);

test('every vendored wake row is the rotation by p/q with its stated characteristic pair',()=>{
  assert.ok(data.rows.length>=40);
  for(const r of data.rows){
    assert.equal(r.den,2**r.q-1);
    assert.deepEqual(new Set(orbit(r)),new Set(r.cycle));
    assert.equal(rotation(r).step,r.p,`${r.p}/${r.q}`);
    assert.deepEqual(closest(r),[r.lo,r.hi],`${r.p}/${r.q}`);
  }
});

test('the 3/7 orbit, hand-checked',()=>{
  const r=data.rows.find(x=>x.p===3&&x.q===7);
  assert.deepEqual(orbit(r),[41,82,37,74,21,42,84]);
  assert.deepEqual(rotation(r).sorted,[21,37,41,42,74,82,84]);
  assert.deepEqual(closest(r),[41,42]);
});

test('a row that disagrees with its exact orbit is refused',()=>{
  const rows=data.rows.map(r=>r.p===3&&r.q===7?{...r,hi:43}:r);
  assert.throws(()=>wakeScenes({...data,rows}),/disagrees/);
});

test('wake scenes are bounded, local and describe every frame',()=>{
  const scenes=wakeScenes(data);
  assert.deepEqual(Object.keys(scenes),['wake-bulbs','wake-rays','wake-doubling','wake-rotation']);
  for(const [id,s] of Object.entries(scenes)){
    assert.ok(s.frames.length>=3&&s.frames.length<=12,id);
    for(const f of s.frames){
      assert.ok(f.description&&f.svg,id);
      assert.doesNotMatch(f.svg,/<\/?(?:script|foreignObject|svg)\b|\bon[a-z]+\s*=|(?:https?:|javascript:)/i);
    }
  }
  assert.match(scenes['wake-doubling'].frames.at(-1).description,/2 × 84 = 168 = 127 \+ 41/);
});

test('side-panel lines fit the panel whatever the fallback font',()=>{
  const at=new RegExp(`<text x="${PANEL_X}"[^>]*>([^<]*)</text>`,'g');
  const lines=Object.values(wakeScenes(data)).flatMap(s=>s.frames.flatMap(f=>[...f.svg.matchAll(at)].map(m=>m[1])));
  assert.ok(lines.length>20);
  for(const l of lines) assert.ok([...l].length<=PANEL_CHARS,l);
});
