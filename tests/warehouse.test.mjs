import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {accessible,connected,unserved,share,charge,lattices,combFacts,combTorus,tileGraph,loadSpecimens,validateSpecimens} from '../scripts/warehouse-model.mjs';
import {warehouseScenes} from '../scripts/warehouse-scenes.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const data=loadSpecimens(root);
const S=data.specimens;

// Deterministic pseudo-random floors (linear congruential), so failures reproduce.
function* floors(seed,count){
  let x=seed;
  const rand=()=>(x=(x*1103515245+12345)%2147483648)/2147483648;
  for(let i=0;i<count;i++){
    const W=2+Math.floor(rand()*5),H=2+Math.floor(rand()*5);
    yield Array.from({length:H},()=>Array.from({length:W},()=>rand()<.4?'A':'S').join(''));
  }
}

test('accessibility on hand-built floors',()=>{
  assert.equal(accessible(['SSS','AAA','SSS']),true);
  assert.equal(accessible(['SAS','SAS','SAS']),true);
  assert.equal(connected(['ASA']),false);
  assert.deepEqual(unserved(['SSS','SSS','AAA']),[[0,2],[1,2],[2,2]]);
  assert.equal(accessible(['SSS']),false);
});

test('Theorem W1 on every floor up to 3 × 3, exhaustively: storage ≤ 2(|A| − 1) + 4',()=>{
  // The square-lattice form of W1 on a finite patch: |S| ≤ k(|A| − 1) + Δ with k = 2, Δ = 4.
  for(const [W,H] of [[2,2],[3,2],[2,3],[3,3],[4,2]]){
    let best=0;
    for(let code=1;code<2**(W*H);code++){
      const bits=Array.from({length:W*H},(_,i)=>(code>>i)&1?'A':'S');
      const s=Array.from({length:H},(_,r)=>bits.slice(r*W,(r+1)*W).join(''));
      if(!accessible(s))continue;
      const {storage}=share(s), aisle=W*H-storage;
      assert.ok(storage<=2*(aisle-1)+4,s.join('/'));
      best=Math.max(best,storage);
    }
    assert.ok(best>0);
  }
});

test('random floors: accessible implies every storage cell has an aisle neighbour',()=>{
  for(const s of floors(11,500)){
    const frozen=JSON.stringify(s);
    if(accessible(s))assert.equal(unserved(s).length,0);
    assert.equal(JSON.stringify(s),frozen);
  }
});

test('W1 charge per lattice: k = Δ − 2 − t',()=>{
  assert.deepEqual(lattices.map(n=>{const c=charge(n);return [n,c.delta,c.t,c.k,c.fresh.length];}),
    [['square',4,0,2,3],['hexagon',6,2,2,3],['triangle',3,0,1,2]]);
});

test('the comb: every brick touches a bar, κ = 2k + 1, share exactly 2k/(2k + 1)',()=>{
  for(const k of [1,2,3,4,5,6]){
    const f=combFacts(k);
    assert.equal(f.served,true,k);
    assert.equal(f.kappa,2*k+1,k);
    assert.ok(Math.abs(f.storage-2*k/(2*k+1))<1e-12,k);
  }
  // The tiles of a torus cover every unit cell exactly once.
  const k=3, tiles=combTorus(k,4,3), seen=new Set();
  for(const t of tiles)for(const c of t.cells){assert.ok(!seen.has(c.join()));seen.add(c.join());}
  assert.equal(seen.size,4*k*3*(2*k+1));
  assert.equal(tileGraph(tiles,4*k,3*(2*k+1)).every(n=>n.size>0),true);
});

test('specimens show their points and the simulation snapshot is consistent',()=>{
  assert.equal(accessible(S['wh-access'].connected),true);
  assert.equal(accessible(S['wh-access'].rows),false);
  assert.ok(unserved(S['wh-access'].sparse).length>0);
  const d=S['wh-depth'].rows;
  for(let i=1;i<d.length;i++){assert.ok(d[i].bins>d[i-1].bins);assert.ok(d[i].picks<d[i-1].picks);}
  for(const r of S['wh-stack'].rows){assert.equal(r.static.bins,1592*r.height);assert.equal(r.racks.bins,988*r.height);
    if(r.dynamic)assert.ok(r.dynamic.bins<r.static.bins);}
  const T=S['wh-time'], share=t=>t.bin/(t.drive+t.bin+t.wait+t.port);
  assert.deepEqual(T.rows.map(r=>r.height),S['wh-stack'].rows.map(r=>r.height).filter(h=>h>1));
  for(const r of T.rows)for(const d of ['racks','grid']){
    assert.equal(r[d].robots.length,64);
    for(const [x,y,st] of r[d].robots){assert.ok(T.floors[d][39-y][x]!=='S'||d==='grid',`${d} robot on rack storage`);assert.match(st,/^[rbwp]$/);}
  }
  for(let i=1;i<T.rows.length;i++)assert.ok(share(T.rows[i].grid.time)>share(T.rows[i-1].grid.time),'grid digs more as stacks grow');
  assert.ok(share(T.rows.at(-1).grid.time)>share(T.rows.at(-1).racks.time),'at 16 high the grid spends more time at the bin');
  assert.throws(()=>validateSpecimens({...data,source:{...data.source,revision:'main'}}));
});

test('scenes: 3–12 frames, distinct descriptions, simulation frames labelled',()=>{
  const scenes=warehouseScenes(data);
  assert.deepEqual(Object.keys(scenes),['wh-access','wh-comb','wh-depth','wh-stack','wh-time']);
  for(const [id,s] of Object.entries(scenes)){
    assert.ok(s.frames.length>=3&&s.frames.length<=12,id);
    assert.equal(new Set(s.frames.map(f=>f.description)).size,s.frames.length,id);
    for(const f of s.frames){
      assert.doesNotMatch(f.svg,/<\/?(?:script|foreignObject|svg)\b|\bon[a-z]+\s*=|(?:https?:|javascript:)/i,id);
      if(/\d+ picks|pick \d|picks? per/.test(f.description))assert.match(f.description,/Simulated, not proved/,id);
    }
  }
  assert.equal(JSON.stringify(warehouseScenes(data)),JSON.stringify(scenes),'scenes are pure');
  const catalogue=JSON.parse(readFileSync(new URL('../data/expositions.json',import.meta.url),'utf8'));
  const figures=catalogue.entries.find(e=>e.id==='warehouse').topics.map(t=>t.figure).filter(Boolean);
  assert.deepEqual(figures,Object.keys(scenes));
});

// ---- 3D layer: the pure geometry draws exactly the cells of each frame's model --------------
import {build,frame,replayTick,LEVEL} from '../scripts/warehouse-3d-model.mjs';
import {existsSync} from 'node:fs';

test('3D models: every layout frame has one, and its geometry accounts for every cell',()=>{
  const scenes=warehouseScenes(data);
  const withModel=Object.entries(scenes).flatMap(([id,s])=>s.frames.filter(f=>f.model).map(f=>[id,f.model]));
  assert.deepEqual([...new Set(withModel.map(([id])=>id))],['wh-access','wh-comb','wh-stack','wh-time']);
  assert.equal(scenes['wh-access'].frames.every(f=>f.model),true);
  assert.equal(scenes['wh-comb'].frames.every(f=>f.model),true);
  for(const [id,m] of withModel){
    const g=build(m), count=(rows,c)=>rows.join('').split('').filter(x=>x===c).length;
    if(m.type==='floor'){
      assert.equal(g.crates.length,count(m.rows,'S'),id);assert.equal(g.tiles.length,count(m.rows,'A'),id);
      assert.equal(g.crates.filter(c=>c[6]==='mark').length,m.ring.filter(([x,y])=>m.rows[m.rows.length-1-y][x]==='S').length,id);
    }
    if(m.type==='comb'){
      const area=m.tiles.reduce((a,t)=>a+t.w*t.h,0);
      assert.equal(g.crates.length+g.tiles.length,area,id);assert.equal(area,m.width*m.height,id);
      assert.equal(g.crates.length/area,2*m.k/(2*m.k+1),id+': drawn share is the comb share');
    }
    if(m.type==='compare'){
      const racks=count(m.floors.racks,'S'), grid=count(m.floors.grid,'S');
      assert.equal(g.crates.length,racks+grid*m.height,id);
      assert.ok(g.crates.filter(c=>c[6]==='rack').every(c=>Math.abs(c[3]-m.height*LEVEL)<1e-12),id);
      if(m.robots){assert.equal(g.robots.length,128,id);
        for(const [x,y,z,s] of g.robots)assert.equal(y,x>=g.offset.grid?m.height*LEVEL:0,id+': robots on stack tops or the rack floor');}
    }
    const f=frame(g.bounds);assert.equal(f.corners.length,8);assert.ok(f.direction[1]>0&&f.direction[2]>0);
  }
});

test('3D replay: every recorded tick is a legal state and its first tick is the drawn snapshot',()=>{
  const path=new URL('../data/warehouse-robots.json',import.meta.url);
  assert.ok(existsSync(path),'robot replay data');
  const R=JSON.parse(readFileSync(path,'utf8')), T=S['wh-time'], W=T.floors.racks[0].length;
  assert.equal(R.source.revision,data.source.revision);
  for(const r of T.rows){
    const run=R['h'+r.height];
    for(const side of ['racks','grid']){
      const ticks=run[side].state.length;
      assert.ok(ticks>=60,'at least ten seconds of replay');
      assert.equal(run[side].at.length,ticks*64);
      assert.deepEqual(replayTick(run[side],0,W),r[side].robots,side+' '+r.height);
      for(let t=0;t<ticks;t++)for(const [x,y,s] of replayTick(run[side],t,W)){
        assert.match(s,/^[rbwp]$/);
        assert.notEqual(T.floors[side][39-y][x],side==='racks'?'S':'#',`${side} robot on storage at tick ${t}`);
      }
    }
  }
});
