import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {Q,parse,show,val,eq,add,sub,mul,far,near,half,ONE,innerPoint,cf,chain,moveOf,cost,tree,mixedChain,chainCost,mixedOptimum,rounds,ratio,golden,G,ATLAS,degrees,sideAngle,loadSpecimens} from '../scripts/fold-model.mjs';
import {foldScenes,reflect} from '../scripts/fold-scenes.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const data=loadSpecimens(root);
const reduced=function*(qmax){for(let q=1;q<=qmax;q++)for(let p=1;p<=q;p++)if(Q(p,q)[1]===q)yield Q(p,q);};

test('fractions are reduced, immutable and exact',()=>{
  assert.deepEqual(Q(6,-8),[-3,4]);
  assert.ok(Object.isFrozen(Q(1,2)));
  assert.deepEqual(add(Q(1,3),Q(1,6)),Q(1,2));
  assert.equal(show(parse('10/4')),'5/2');
  assert.throws(()=>Q(1,0),RangeError);
});

test('the inner point is 1/(1+a) of the width and a/(1+a) of the height on any sheet',()=>{
  for(const a of reduced(12))for(const [w,h] of [[ONE,ONE],[Q(3,2),ONE],[Q(5,7),Q(2,3)]]){
    const [x,y]=innerPoint(a,w,h);
    assert.deepEqual(x,mul(w,far(a)));assert.deepEqual(y,mul(h,near(a)));
    // P lies on EB (x/w + y/h = 1) and on FC.
    assert.deepEqual(add(mul(x,Q(w[1],w[0])),mul(y,Q(h[1],h[0]))),ONE);
    const c=mul(sub(ONE,a),w);
    assert.deepEqual(mul(sub(x,c),h),mul(y,sub(w,c)));
  }
  // Square + half-turn: the turned point is on the 45° line and on the line from the corner to (a, 1).
  for(const a of reduced(12)){const [x,y]=innerPoint(a),u=sub(ONE,x),v=sub(ONE,y);assert.deepEqual(add(u,v),ONE);assert.deepEqual(mul(v,a),u);}
});

test('every reduced fraction is reached once, at depth Σaᵢ − 1, and 1/q costs q − 1',()=>{
  const levels=tree(9),seen=new Map();
  levels.forEach((l,d)=>l.forEach(x=>{assert.ok(!seen.has(show(x)),show(x));seen.set(show(x),d);}));
  for(const x of reduced(40)){
    const path=chain(x),digits=cf(x[1],x[0]),n=digits.reduce((s,a)=>s+a)-1;
    assert.equal(path.length-1,n,show(x));
    assert.deepEqual(path[0],ONE);assert.deepEqual(path.at(-1),x);
    assert.ok(path.slice(1).every((y,i)=>moveOf(path[i],y)==='far'||moveOf(path[i],y)==='near'));
    if(seen.has(show(x)))assert.equal(seen.get(show(x)),n);
    if(x[0]===1)assert.equal(cost(x),x[1]-1);
  }
  // Depth ≤ 9 holds exactly the fractions of cost ≤ 9.
  assert.equal(seen.size,[...reduced(200)].filter(x=>cost(x)<=9).length);
});

test('a midpoint run is y ↦ (N + y)/2ᴸ, and binary rounds attain the 2⁻ᵈ rate',()=>{
  assert.deepEqual(['thirds','fifths','binary'].map(n=>show(ratio(n))),['1/4','3/8','1/16']);
  for(const name of ['thirds','binary'])for(const g of [Q(0),Q(9,10),Q(1,7)]){
    const marks=rounds(name,g,3),L=name==='thirds'?Q(2,3):Q(4,5),k=name==='thirds'?2:4;
    for(let r=1;r<=3;r++)assert.deepEqual(sub(marks[r*k],L),mul(sub(marks[(r-1)*k],L),ratio(name)));
    // Affine in y with slope 2⁻ᴸ and an integer numerator.
    const L3=3*k,y=marks.at(-1),N=sub(mul(y,Q(2**L3)),g);assert.equal(N[1],1);
  }
  // Each thirds fold halves the error measured from the new mark's own ideal (B → 2/3, A → 1/3),
  // not the distance to a common target: from 9/10, A1 = 9/20 is 7/60 from 1/3.
  for(const g of [Q(9,10),Q(1,2),Q(0)]){
    const m=rounds('thirds',g,3),ideal=i=>i%2?Q(1,3):Q(2,3);
    m.slice(1).forEach((x,i)=>assert.deepEqual(sub(x,ideal(i+1)),mul(Q(1,2),sub(m[i],ideal(i)))));
  }
  assert.deepEqual(sub(rounds('thirds',Q(9,10),1)[1],Q(1,3)),Q(7,60));
  // (3/8)⁴ ÷ (1/16)³ = 81 at a budget of 12 folds.
  assert.deepEqual(mul(Q(3**4,8**4),Q(16**3)),Q(81));
});

test('chaining the division gives Fibonacci ratios within gⁿ⁺¹ of the golden section',()=>{
  const xs=golden(20);let [a,b]=[0,1];
  xs.forEach((x,n)=>{assert.deepEqual(x,Q(a,b));[a,b]=[b,a+b];
    assert.ok(Math.abs(val(x)-G)<=G**(n+1)+1e-15,n);
    if(n)assert.ok((val(x)-G)*(val(xs[n-1])-G)<0,'alternates at '+n);});
});

test('angle atlas: signs, the proved degree bounds and the closed forms',()=>{
  const bounds={'side division, p. 46':{5:.5,6:1,7:.75,8:0},'22.5° line 5, p. 39':{5:.3},'22.5° line 6, p. 39':{6:0},'22.5° line 7, p. 39':{7:.4},'22.5° line 8, p. 43':{8:0}};
  for(const r of ATLAS){const b=bounds[r.how]?.[r.n];if(b!==undefined)assert.ok(Math.abs(r.error)<=b+1e-9,r.how);}
  assert.deepEqual(ATLAS.map(r=>Math.sign(Math.round(r.error*1e6))),[-1,-1,1,0,-1,0,1,0,-1,1,1,1,-1,1]);
  assert.ok(Math.abs(Math.sin(Math.atan(Math.SQRT2/4))-1/3)<1e-15);
  assert.equal(sideAngle(Q(1,2)),45);
  assert.equal(degrees(-.4349),'−0.43');assert.equal(degrees(1e-9),'0.00');
});

test('mixed construction: the binary chain is optimal for every 1/q, q ≤ 64',()=>{
  for(let q=1;q<=64;q++){
    const {chain:c,moves}=mixedChain(q);
    assert.deepEqual(c.at(-1),Q(1,q));assert.equal(moves.length,chainCost(q));
    assert.ok(c.slice(1).every((y,i)=>eq({half,near}[moves[i]](c[i]),y)));
    assert.ok(2**moves.length>=q&&moves.length<=2*Math.floor(Math.log2(q)),q);
  }
  const best=mixedOptimum(64,12);
  for(let q=1;q<=64;q++)assert.equal(best.get(q),chainCost(q),'q = '+q);
});

test('a fold is the exact reflection in its crease',()=>{
  const pt=(x,y)=>[parse(x),parse(y)],d2=(p,q)=>add(mul(sub(p[0],q[0]),sub(p[0],q[0])),mul(sub(p[1],q[1]),sub(p[1],q[1])));
  const E=pt('0','1'),B=pt('3/2','0'),F=pt('3/2','1'),C=pt('3/4','0');
  assert.deepEqual(reflect(E,B,F),pt('15/26','-5/13'));
  assert.deepEqual(reflect(F,C,B),pt('27/50','18/25'));
  for(const [a,b,p] of [[E,B,F],[F,C,B],[E,B,pt('1/7','2/9')],[pt('1','0'),pt('1','1'),B]]){
    const q=reflect(a,b,p);
    assert.deepEqual(reflect(a,b,q),p);                        // folding twice restores the sheet
    assert.deepEqual(d2(a,p),d2(a,q));assert.deepEqual(d2(b,p),d2(b,q)); // the crease is the bisector (Lean OnCrease)
  }
  assert.deepEqual(reflect(E,B,E),E);                          // the crease itself stays put
});

test('scenes are pure, bounded, distinct and cover the Fujimoto figure inventory',()=>{
  const scenes=foldScenes(data);
  assert.deepEqual(scenes,foldScenes(loadSpecimens(root)));
  const entry=JSON.parse(readFileSync(root+'data/expositions.json','utf8')).entries.find(e=>e.id==='fujimoto');
  assert.deepEqual(Object.keys(scenes).sort(),entry.topics.map(t=>t.figure).filter(Boolean).sort());
  for(const [id,scene] of Object.entries(scenes)){
    assert.ok(scene.title&&scene.help&&scene.frames.length>=3&&scene.frames.length<=12,id);
    assert.equal(new Set(scene.frames.map(f=>f.description)).size,scene.frames.length,id);
    for(const f of scene.frames)assert.doesNotMatch(f.svg,/<\/?(?:script|foreignObject|svg)\b|\bon[a-z]+\s*=|https?:|javascript:/i);
  }
  // The moving mark keeps its key across frames, so the player tweens it.
  for(const id of ['fold-crease','fold-divide','fold-cost','fold-converge','fold-golden']){
    const keys=scenes[id].frames.map(f=>new Set([...f.svg.matchAll(/data-motion="([^"]+)"/g)].map(m=>m[1])));
    assert.ok(keys.slice(1).some((k,i)=>[...k].some(x=>keys[i].has(x))),id);
  }
});

test('each flap keeps its vertices across a fold, so the player turns it smoothly',()=>{
  const polys=f=>new Map([...f.svg.matchAll(/<polygon data-motion="([^"]+)" points="([^"]+)"/g)].map(m=>[m[1],m[2].trim().split(/\s+/).length]));
  const fr=foldScenes(data)['fold-crease'].frames.map(polys);let moving=0;
  for(let i=1;i<fr.length;i++)for(const [k,n] of fr[i])if(fr[i-1].has(k)){assert.equal(fr[i-1].get(k),n,k);moving++;}
  for(const k of ['flap-eb','flap-fc','flap-drop'])assert.ok(fr.filter(m=>m.has(k)).length>=3,k);
  assert.ok(moving>=10);
});

test('a specimen that stops showing its point is refused',()=>{
  for(const mutate of [
    s=>{s['fold-crease'].landings.F[1]='-1/3';},
    s=>{s['fold-crease'].base_mark='3/4';},
    s=>{s['fold-divide'].points[0]='3/5';},
    s=>{s['fold-tree'].folds=5;},
    s=>{s['fold-cost'].chain[2]='1/3';},
    s=>{s['fold-converge'].ratio='1/2';},
    s=>{s['fold-rates'].advantage=80;},
    s=>{s['fold-golden'].ratios[3]='3/4';},
    s=>{s['fold-angles'].rows[0].bound='0.4';},
    s=>{s['fold-atlas'].rows[9].error='+1.71';},
    s=>{s['fold-mixed'].moves[0]='near';},
  ]){const bad=structuredClone(data);mutate(bad.specimens);assert.throws(()=>foldScenes(bad),/specimen/);}
});
