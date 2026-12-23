import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import * as T from '../scripts/twist-model.mjs';
import {loadSpecimens} from '../scripts/fold-model.mjs';
import {twistScenes} from '../scripts/twist-scenes.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const data=loadSpecimens(root),scenes=twistScenes(data.specimens);
const near=(a,b,eps=1e-9)=>Math.abs(a-b)<=eps;
const same=(p,q,eps=1e-9)=>p.every((x,i)=>near(x,q[i],eps));
const dist=(p,q)=>Math.hypot(...p.map((x,i)=>x-q[i]));
// Basic, shifted, square-pleat and triangle patterns: every family the scenes draw.
const FAMILIES=[{n:6,r:1/3},{n:6,r:1/2},{n:6,r:1/4},{n:6,r:1/4,phi:30,beta:120},{n:6,r:1/4,phi:10,beta:100},
  {n:6,r:1/3,beta:90},{n:3,r:.32,beta:90},{n:4,r:.36,beta:90},{n:5,r:.4},{n:8,r:.4}];

test('the pattern: pleats are parallelograms and the faces tile the sheet (Twist.lean twist_parallelogram)',()=>{
  for(const spec of FAMILIES){
    const P=T.pattern(spec),fs=T.faces(P);
    assert.equal(fs.length,2*P.n+1);
    assert.ok(near(fs.reduce((s,f)=>s+T.area(f.poly),0),T.area(P.A),1e-12),JSON.stringify(spec));
    assert.ok(fs.every(f=>T.area(f.poly)>1e-6),JSON.stringify(spec));
    if(!spec.phi&&!spec.beta)for(let k=0;k<P.n;k++){
      const D=T.cx.add(P.A[k],T.cx.scale(P.r,T.cx.sub(P.A[(k+1)%P.n],P.A[k])));
      assert.ok(same(T.cx.sub(D,P.B[(k+1)%P.n]),T.cx.sub(P.A[k],P.B[k])));
    }
  }
});

test('Kawasaki: the four reflections at an inner corner compose to the identity, for every pleat direction',()=>{
  for(const spec of FAMILIES){
    const P=T.pattern(spec),M=T.maps(P);
    for(let k=0;k<P.n;k++){
      const {B,d,n}=P,km=(k+n-1)%n;
      // ρ_d ∘ ρ_c ∘ ρ_b ∘ ρ_a about B_k (Twist.lean twist_vertex_flat_gen).
      const loop=[T.refl(B[k],d[km]),T.refl(B[k],T.cx.sub(B[km],B[k])),T.refl(B[k],T.cx.sub(B[(k+1)%n],B[k])),T.refl(B[k],d[k])].reduce(T.compose);
      for(const z of [[.3,.7],[-1,2],[0,0]])assert.ok(same(T.apply(loop,z),z,1e-12));
      const a=M['wedge'+k],b=T.wedgeVia(P,k);
      assert.ok(same(a.a,b.a,1e-12)&&same(a.g,b.g,1e-12)&&a.flip===b.flip);   // both ways round agree
    }
  }
});

test('the collapse is rigid per face, stays above the table and ends exactly on the folded maps',()=>{
  for(const spec of FAMILIES){
    const P=T.pattern(spec);
    for(const t of [0,.1,.25,.5,.75,.9,1]){
      const fs=T.place3d(P,t,{eps:0});
      for(const f of fs){
        for(let i=0;i<f.pts.length;i++)for(let j=0;j<i;j++)
          assert.ok(near(dist(f.pts[i],f.pts[j]),dist([...f.poly[i],0],[...f.poly[j],0]),1e-9),f.id);
        assert.ok(f.pts.every(p=>p[2]>=-1e-12),f.id);
        if(t===0)assert.ok(f.pts.every((p,i)=>same(p,[...f.poly[i],0])));
        if(t===1)assert.ok(f.pts.every((p,i)=>same(p,[...T.apply(f.map,f.poly[i]),0],1e-12)),f.id);
      }
    }
  }
});

test('folded layers follow order A at every inner corner, read from the centre side',()=>{
  const P=T.pattern({n:6,r:1/3}),fs=T.faces(P);
  for(let k=0;k<6;k++){
    const at=id=>T.layer(P,fs.find(f=>f.id===id),P.B[k]);
    // Lean order A (4,1,2,3) turned over: centre 4, pleat k − 1 3, wedge 2, pleat k 1.
    assert.deepEqual([at('centre'),at('pleat'+((k+5)%6)),at('wedge'+k),at('pleat'+k)],[4,3,2,1]);
  }
  assert.ok(T.flat(30,120,T.ORDERS.A)&&T.flat(30,120,T.reverse(T.ORDERS.A)));
});

test('layer orders: enumeration of all 24 stackings equals the Lean classification (flat_classification)',()=>{
  let checked=0;
  for(const n of [3,4,5,6,8,9,12])for(let b=.5;b<180;b+=.5){
    const th=180/n,found=T.PERMS.filter(o=>T.flat(th,b,o)).map(o=>o.join()).sort(),lean=T.validOrders(th,b).map(o=>o.join()).sort();
    assert.deepEqual(found,lean,`n=${n} β=${b}`);
    assert.ok(found.length>=4);                                                          // twist_flat_every_pleat
    for(const o of T.PERMS.filter(o=>T.flat(th,b,o)))assert.equal(Math.abs(T.maekawa(T.creaseMV(th,b,o))),2); // flat_maekawa
    checked++;
  }
  assert.ok(checked>2000);
  const mv=o=>T.creaseMV(30,120,o).map(m=>m?'M':'V').join('');
  assert.deepEqual(Object.fromEntries(Object.entries(T.ORDERS).map(([k,o])=>[k,mv(o)])),{A:'MMVM',B:'MMMV',C:'VMVV',D:'MVVV'});
  // The Lean docstrings name the crease that pierces each order just outside its range.
  for(const [o,b,crease,sheet] of [['A',45,'b','wedge'],['B',150,'c','pleat k'],['C',90,'a','pleat k − 1'],['D',120,'d','pleat k']])
    assert.ok(T.failures(30,b,T.ORDERS[o]).some(f=>f.crease===crease&&f.sheet===sheet),o);
});

test('gluing round the centre: brute force agrees with twist_gluable_iff',()=>{
  for(const n of [3,4,5,6,7,8])for(let b=1;b<180;b+=1){
    const th=180/n;assert.equal(T.gluable(n,th,b),T.gluableRule(n,th,b),`n=${n} β=${b}`);
  }
  for(let b=61;b<120;b++)assert.equal(T.gluable(3,60,b),false);                       // triangle_twist_obstruction
  // The rule is stated for any θ, not only 180°/n: odd cycles fail in the alternating range.
  assert.equal(T.gluable(5,50,90),false);assert.equal(T.gluable(4,50,90),true);
});

test('edge matching: reversed marks meet iff the ratios are complementary; a triangle of cells forces ½',()=>{
  const a=[.2,-1.3],b=[2.5,.4];
  for(const r of [0,.1,1/3,.5,.7,1])for(const s of [0,.3,2/3,.5,.9,1]){
    const p=T.edgeMark(a,b,r),q=T.edgeMark(b,a,s);
    assert.equal(same(p,q),near(r+s,1),`${r} ${s}`);                                    // reversed_edgeMark_iff
  }
  for(const x of [[0,0],[3,-2],[-1,5]]){
    assert.deepEqual(T.neighbor(T.neighbor(x,0),2),T.neighbor(x,1));                   // neighbor_triangle
    for(let k=0;k<6;k++)assert.deepEqual(T.neighbor(T.neighbor(x,k),(k+3)%6),x);       // neighbor_opposite
  }
});

test('twist scenes: paper states match frames, and every motion finishes before Play moves on',()=>{
  for(const id of ['twist-collapse','twist-zure']){
    const s=scenes[id],st=s.three.states;
    assert.equal(st.length,s.frames.length,id);
    for(let i=1;i<st.length;i++)for(const [a,b] of [[st[i-1],st[i]],[st[i],st[i-1]]]){
      const segs=T.twistTransition(a,b),ms=segs.reduce((t,x)=>t+x.ms,0);
      assert.deepEqual(segs.at(-1).at(1),b);assert.ok(ms>0&&ms<s.step,`${id} ${i}`);
      for(const u of [0,.5,1]){const m=segs[0].at(u);assert.ok(m.t>=0&&m.t<=1&&m.r>0);}
    }
  }
  for(const [id,s] of Object.entries(scenes)){
    assert.ok(s.frames.length>=3&&s.frames.length<=12,id);
    assert.equal(new Set(s.frames.map(f=>f.description)).size,s.frames.length,id);
  }
});

test('a twist specimen that stops showing its point is refused',()=>{
  for(const mutate of [
    s=>{s['twist-vertex'].sectors[2]=50;},
    s=>{s['twist-vertex'].path[2]=270;},
    s=>{s['twist-collapse'].mv='MMMV';},
    s=>{s['twist-collapse'].widths['1/2']=.5;},
    s=>{s['twist-layers'].cases[2].valid=true;},
    s=>{s['twist-layers'].cases[3].sheet='wedge';},
    s=>{s['twist-layers'].counts[1][1]=4;},
    s=>{s['twist-zure'].widths[3]=.25;},
    s=>{s['twist-zure'].betas[1]=95;},
    s=>{s['twist-gluing'].triangle.gluable=true;},
    s=>{s['twist-gluing'].band=[60,110];},
    s=>{s['twist-tessellation'].frames[0].match[0]=true;},
  ]){const bad=structuredClone(data.specimens);mutate(bad);assert.throws(()=>twistScenes(bad),/specimen/);}
});
