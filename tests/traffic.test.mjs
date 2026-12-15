import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {tick,run,counts,stuck,undelayed,same,blockerPath,leastStuck,audit,cars,loadSpecimens,validateSpecimens,next,at,rbStep,rbSig,rbFreeWith,rbFeasible,rbRun,rbPeriod} from '../scripts/traffic-model.mjs';
import {trafficScenes} from '../scripts/traffic-scenes.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const data=loadSpecimens(root);
const S=data.specimens;
// Deterministic pseudo-random states (linear congruential), so failures reproduce.
function* states(seed,count){
  let x=seed;
  const rand=()=>(x=(x*1103515245+12345)%2147483648)/2147483648;
  for(let i=0;i<count;i++){
    const W=2+Math.floor(rand()*4),H=2+Math.floor(rand()*4);
    yield Array.from({length:H},()=>Array.from({length:W},()=>'..EN'[Math.floor(rand()*4)]).join(''));
  }
}

test('the tick rule is the BML half-step: hand-computed example',()=>{
  const s=['....','N...','.EN.','E...'];
  // Tick 0, east gate: (0,0) moves to (1,0); (1,1) faces the north car at (2,1).
  assert.deepEqual(audit(s,0),{active:'E',moves:[[0,0]],blocked:[[1,1]]});
  assert.deepEqual(tick(s,0),['....','N...','.EN.','.E..']);
  // Tick 1, north gate: both north cars have empty cells ahead.
  assert.deepEqual(tick(tick(s,0),1),['N...','..N.','.E..','.E..']);
  // Wrapping: an east car in the last column re-enters column 0.
  assert.deepEqual(tick(['...E'],0),['E...']);
  assert.deepEqual(tick(['N','.'],1),['.','N']);
});

test('per-class conservation and immutability over random runs',()=>{
  for(const s of states(7,400)){
    const frozen=JSON.stringify(s), n=counts(s);
    for(const [t,x] of run(s,12).entries()){assert.deepEqual(counts(x),n);assert.ok(cars(x).length<=x.length*x[0].length,t);}
    assert.equal(JSON.stringify(s),frozen);
  }
});

test('stuck ⇔ two consecutive ticks leave the state unchanged ⇔ it never changes',()=>{
  for(const s of states(11,800)){
    for(const t0 of [0,1]){
      const two=same(tick(s,t0),s)&&same(tick(tick(s,t0),t0+1),s);
      assert.equal(stuck(s),two);
      if(stuck(s))assert.ok(run(s,10,t0).every(x=>same(x,s)));
    }
  }
});

test('blocker walks repeat within the number of occupied cells',()=>{
  let seen=0;
  for(const s of states(13,20000)){
    if(!stuck(s)||!cars(s).length)continue;
    seen++;
    for(const [,p] of cars(s)){
      const {path,i,j}=blockerPath(s,p);
      assert.ok(i<j&&j<=cars(s).length);
      assert.deepEqual(path[i],path[j]);
      path.forEach(q=>assert.notEqual(at(s,q),'.'));
    }
  }
  assert.ok(seen>20,'enough random stuck states exercised');
  assert.throws(()=>blockerPath(['E.'],[0,0]),/stuck/);
});

test('least jam is min(W, H) by exhaustive search on small tori',()=>{
  for(const [W,H] of [[2,2],[3,2],[2,3],[3,3],[4,2],[4,3]])assert.equal(leastStuck(W,H),Math.min(W,H),`${W}×${H}`);
});

test('specimens show exactly what their captions and scenes claim',()=>{
  const tickRun=run(S['traffic-tick'].rows,S['traffic-tick'].ticks);
  const blocked=tickRun.slice(0,-1).map((s,t)=>audit(s,t).blocked.length);
  assert.deepEqual(blocked,[1,0,0,0,0,0]);
  assert.ok(stuck(S['traffic-stuck'].rows)&&!stuck(S['traffic-stuck'].contrast));
  const b=S['traffic-blocker'], walk=blockerPath(b.rows,b.start);
  assert.deepEqual([walk.i,walk.j,cars(b.rows).length],[1,9,9]);
  assert.deepEqual(b.start,[3,0]);
  const l=S['traffic-least'];
  assert.ok(stuck(l.rows)&&stuck(l.row)&&!stuck(l.short));
  assert.equal(cars(l.rows).length,l.minimum);
  assert.equal(leastStuck(l.rows[0].length,l.rows.length),l.minimum);
  const f=S['traffic-free'], T=f.period*f.multiple, free=run(f.rows,T);
  assert.ok(same(free[T],f.rows));
  assert.ok(free.slice(0,T).every((s,t)=>undelayed(s,t)));
  assert.equal(cars(f.rows).length,8);
  // The certificate is not vacuous: every tick moves every car of its class.
  assert.ok(free.slice(0,T).every((s,t)=>audit(s,t).moves.length===4));
});

test('scenes are pure, bounded, distinct, and cover the traffic figure inventory',()=>{
  const scenes=trafficScenes(data), again=trafficScenes(loadSpecimens(root));
  assert.deepEqual(scenes,again);
  const catalogue=JSON.parse(readFileSync(root+'data/expositions.json','utf8'));
  const figures=catalogue.entries.find(e=>e.id==='traffic').topics.map(t=>t.figure).filter(Boolean);
  assert.deepEqual(Object.keys(scenes).sort(),[...figures].sort());
  for(const [id,scene] of Object.entries(scenes)){
    assert.ok(scene.frames.length>=3&&scene.frames.length<=12,id);
    assert.equal(new Set(scene.frames.map(f=>f.description)).size,scene.frames.length,id);
    for(const f of scene.frames)assert.doesNotMatch(f.svg,/<\/?(?:script|foreignObject|svg)\b|\bon[a-z]+\s*=|https?:|javascript:/i);
  }
  // A car keeps its motion key across a non-wrapping move, so the player tweens it.
  const keys=scene=>scene.frames.map(f=>[...f.svg.matchAll(/data-motion="([^"]+)"/g)].map(m=>m[1]));
  const tickKeys=keys(scenes['traffic-tick']);
  assert.ok(tickKeys.every(k=>k.length===4&&new Set(k).size===4));
  assert.ok(tickKeys[1].filter(k=>tickKeys[0].includes(k)).length>=3);
});

test('specimens refuse malformed states',()=>{
  for(const mutate of [
    d=>{d.schema_version=2;},
    d=>{d.specimens['traffic-tick'].rows=['..','X.'];},
    d=>{d.specimens['traffic-stuck'].contrast=['...','..'];},
    d=>{d.specimens['traffic-least'].short=[];},
  ]){const bad=structuredClone(data);mutate(bad);assert.throws(()=>validateSpecimens(bad),/traffic/);}
  assert.deepEqual(next(['....'],[3,0],'E'),[0,0]);
});

// Fixture generated from the upstream Python kernel (bml/roundabout.py at the pinned revision).
const upstream=JSON.parse(readFileSync(root+'tests/fixtures/roundabout-upstream.json','utf8'));

test('roundabout step agrees with the upstream kernel under both merge priorities',()=>{
  assert.equal(upstream.source.revision,data.source.revision);
  assert.ok(new Set(upstream.steps.map(c=>c.priority)).size===2&&upstream.steps.length>=100);
  for(const c of upstream.steps){
    let s={W:c.W,H:c.H,cars:c.cars};
    const frozen=JSON.stringify(s);
    for(const [sig,moved] of c.steps){
      const r=rbStep(s,c.priority);
      assert.equal(rbSig(r.state),sig);assert.equal(r.moved.length,moved);
      assert.deepEqual([r.state.cars.filter(x=>x.sp==='E').length,r.state.cars.filter(x=>x.sp==='N').length],
        [s.cars.filter(x=>x.sp==='E').length,s.cars.filter(x=>x.sp==='N').length]);
      s=r.state;
    }
    assert.equal(JSON.stringify({W:c.W,H:c.H,cars:c.cars}),frozen);
  }
});

test('the RB-F construction matches upstream and certifies itself free by recurrence',()=>{
  for(const f of upstream.free_with){
    const s=rbFreeWith(f.W,f.H,f.nE,f.nN);
    assert.equal(rbSig(s),f.sig);
    assert.ok(f.free);
    const P=rbPeriod(s), run=rbRun(s,P);
    assert.ok(run.slice(1).every(r=>r.moved.length===s.cars.length));
    assert.equal(rbSig(run[P].state),rbSig(s));
  }
  assert.ok(!rbFeasible(3,2,1,1),'coprime torus admits no two-species free state');
  assert.throws(()=>rbFreeWith(3,2,1,1),/frontier/);
});

test('the roundabout specimen sits at capacity on the frontier boundary',()=>{
  const r=S['traffic-roundabout'], s=rbFreeWith(r.W,r.H,r.east,r.north);
  assert.equal(s.cars.length,r.W*r.H);
  const g=2,m=r.W*r.H/g;
  assert.equal(Math.ceil(r.east/m)+Math.ceil(r.north/m),g);
  assert.equal(trafficScenes(data)['traffic-roundabout'].frames.length,2+rbPeriod(s));
});
