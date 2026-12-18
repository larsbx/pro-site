import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {place,pieces,clip,rect,spin,transition,duration,covered} from '../scripts/fold3d-geometry.mjs';
import {loadSpecimens,parse,val,rounds} from '../scripts/fold-model.mjs';
import {foldScenes} from '../scripts/fold-scenes.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const data=loadSpecimens(root),scenes=foldScenes(data);
const paperScenes=Object.entries(scenes).filter(([,s])=>s.three);
// Sheet scenes fold a rectangle; twist scenes (tests/twist.test.mjs) collapse a polygon.
const sheetScenes=paperScenes.filter(([,s])=>s.three.states.every(st=>st.kind!=='twist'));
const close=(p,q,eps=1e-9)=>p.every((x,i)=>Math.abs(x-q[i])<=eps);
const area=poly=>Math.abs(poly.reduce((a,p,i)=>{const q=poly[(i+1)%poly.length];return a+p[0]*q[1]-p[1]*q[0];},0))/2;
const dist=(p,q)=>Math.hypot(...p.map((x,i)=>x-q[i]));

test('the scenes that show paper are the three that fold a sheet and the two twist collapses',()=>{
  assert.deepEqual(sheetScenes.map(([id])=>id).sort(),['fold-converge','fold-crease','fold-divide']);
  assert.deepEqual(paperScenes.map(([id])=>id).sort(),['fold-converge','fold-crease','fold-divide','twist-collapse','twist-zure']);
  for(const [id,s] of paperScenes)assert.equal(s.three.states.length,s.frames.length,id);
});

test('at 180° every flap point lands on the exact landing of the drawn frames',()=>{
  const spec=data.specimens['fold-crease'],st=scenes['fold-crease'].three.states;
  const exact=xs=>xs.map(x=>val(parse(x)));
  const landing=(fold,p)=>place(p,{...fold,angle:180});
  assert.ok(close(landing(st[3].fold,[1.5,1]).slice(0,2),exact(spec.landings.F)));
  assert.ok(close(landing(st[7].fold,[1.5,0]).slice(0,2),exact(spec.landings.B)));
  assert.ok(close(landing(st[10].fold,[1.5,0]).slice(0,2),[.5,0]));          // B onto the base
});

test('each thirds fold lands its end exactly on the previous mark',()=>{
  const st=scenes['fold-converge'].three.states,xs=rounds('thirds',parse(data.specimens['fold-converge'].guess),data.specimens['fold-converge'].rounds).map(val);
  for(let i=1;i<xs.length;i++){
    const end=i%2?[0,.08]:[1,.08],landed=place(end,{...st[i].via,angle:180});
    assert.ok(Math.abs(landed[0]-xs[i-1])<1e-12&&Math.abs(st[i].via.a[0]-xs[i])<1e-15,`step ${i}`);
    assert.equal(st[i].creases.length,i);assert.equal(st[i].creases.at(-1)[4],1);   // the new crease is the highlighted one
  }
});

test('a fold is a rigid turn about its crease, rising off the table',()=>{
  for(const [id,s] of sheetScenes)for(const st of s.three.states){
    const fold=st.fold||st.via;if(!fold)continue;
    const [fixed,flap]=pieces(st.w,st.h,{...fold,angle:1});
    assert.ok(Math.abs(area(fixed.poly)+area(flap.poly)-st.w*st.h)<1e-12,id);   // the two parts tile the sheet
    for(const angle of [0,30,60,90,120,150,180]){
      const f={...fold,angle},pts=flap.poly.map(p=>place(p,f));
      for(const p of fixed.poly)assert.deepEqual(place(p,f),[p[0],p[1],0],id);
      for(let i=0;i<pts.length;i++)for(let j=0;j<i;j++)                         // distances on the flap are kept
        assert.ok(Math.abs(dist(pts[i],pts[j])-dist([...flap.poly[i],0],[...flap.poly[j],0]))<1e-9,id);
      assert.ok(pts.every(p=>p[2]>=-1e-12),id);
    }
  }
  assert.ok(close(spin([0,0,0],1,1,180),[1,1,0]));
  assert.ok(covered([[0,0],[1,0],[0,1]],[.2,.2])&&!covered([[0,0],[1,0],[0,1]],[.6,.6]));
  assert.deepEqual(clip(rect(2,1),[1,0],[1,1],1).length,4);
});

test('every step’s motion ends on its state and finishes before Play moves on',()=>{
  for(const [id,s] of sheetScenes){
    const st=s.three.states;
    for(let i=1;i<st.length;i++)for(const [a,b] of [[st[i-1],st[i]],[st[i],{...st[i-1],via:null}]]){
      const segs=transition(a,b);
      assert.deepEqual(segs.at(-1).at(1),b,id+' '+i);
      assert.ok(duration(segs)<s.step,`${id} step ${i}: ${duration(segs)} ms ≥ ${s.step} ms`);
      for(const seg of segs)for(const u of [0,.5,1]){const x=seg.at(u);assert.ok(!x.fold||(x.fold.angle>=-1e-9&&x.fold.angle<=180+1e-9),id);}
    }
  }
  // Each crease of the divide scene is made by an actual fold, over and back.
  const d=scenes['fold-divide'].three.states,made=transition(d[0],d[1]).map(s=>s.at(1).fold?.angle??0);
  assert.ok(made.includes(180)&&made.at(-1)===0);
});
