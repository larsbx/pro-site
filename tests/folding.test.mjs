// The folding workbook: the paper kernel, the constructions it is used for, and every program.
import test from 'node:test';
import assert from 'node:assert/strict';
import {sheet,fold,turnOver,unfold,collapse,audit,area,rect,at,dist,outlineOf} from '../scripts/folding/kernel.mjs';
import {twist,tube,skeleton,BCA} from '../scripts/folding/lib.mjs';
import {models} from '../scripts/folding/models.mjs';
import {round,parts} from '../scripts/folding/models-skeletons.mjs';
import {weave} from '../scripts/folding/models-surfaces.mjs';
import {diagram} from '../scripts/folding/draw.mjs';
import {scene} from '../scripts/folding/scene.mjs';
import {pose} from '../scripts/folding/motion.mjs';

const {abs,sqrt}=Math,close=(a,b,e=1e-6,m='')=>assert.ok(abs(a-b)<e,`${m} ${a} ≠ ${b}`);
const paperArea=st=>st.faces.reduce((s,f)=>s+abs(area(f.poly)),0);

test('a straight fold keeps the paper, reflects the flap and records its crease',()=>{
  const s=sheet(rect(2,1)),v=fold(s,[[1,0],[1,1]],[2,.5]),m=fold(s,[[1,0],[1,1]],[2,.5],{mountain:true});
  close(paperArea(v),2);assert.deepEqual(at(v,[2,1]).slice(0,2).map(x=>Math.round(x*1e9)/1e9),[0,1]);
  assert.equal(v.faces.at(-1).up,false);assert.equal(m.faces[0].up,false);
  assert.equal(v.creased[0].k,'V');assert.equal(m.creased[0].k,'M');
  assert.throws(()=>fold(s,[[3,0],[3,1]],[4,0]),/moving side/);
});
test('unfolding returns the original outline even when corners carry rounding noise',()=>{
  const s=sheet(rect(.2,sqrt(2)));let f=fold(s,[[0,.2],[.2,0]],[0,0]);f=fold(f,[[0,.4],[.2,.2]],[0,1]);
  close(paperArea(unfold(f)),.2*sqrt(2));close(area([[0,0],[.2,0],[.2,1],[0,1]]),.2);
  close(abs(area(outlineOf({faces:[{poly:[[0,0],[1,0],[1+1e-12,1],[1e-12,1]]},{poly:[[1e-13,.3],[1,0],[1,1]]}]}))),1);
});
test('turning over twice is the identity',()=>{
  const f=fold(sheet(rect(2,1)),[[.7,0],[1.2,1]],[2,.5]),g=turnOver(turnOver(f));
  f.faces.forEach((x,i)=>x.at.forEach((p,j)=>close(dist(p,g.faces[i].at[j]),0)));
});
test('regular twists fold flat without stretch, the basic ones as a cyclic stack',()=>{
  for(const n of [3,4,5,6,8])for(const shift of [false,true]){
    const t=twist(n,.3,{shift}),st=collapse(sheet(t.outer),t.lines,{root:[0,0]}),a=audit(st);
    assert.ok(st.flat&&(shift||st.cyclic),`${n} ${shift}`);assert.ok(a.stretch<1e-6&&a.tear<1e-6);close(paperArea(st),area(t.outer),1e-6);
  }
});
test('a pattern that cannot fold flat is refused',()=>{
  assert.throws(()=>collapse(sheet(rect(2,2)),[{a:[1,1],b:[2,1],k:'M'},{a:[1,1],b:[1,2],k:'V'},{a:[1,1],b:[0,.6],k:'V'},{a:[1,1],b:[1,0],k:'V'}],{root:[1.5,1.5]}));
});
test('the plain weave closes over a whole sheet',()=>{
  const w=weave(1,8,8.4),st=collapse(sheet(w.box),w.lines,{root:[0,0],open:true}),a=audit(st);
  assert.ok(st.flat&&a.stretch<1e-6&&a.tear<1e-6);close(paperArea(st),8*8.4,1e-4);
});
test('a twisted tube closes flat only with the right band: height a chord, diagonal a diameter',()=>{
  for(const [n,skip,band] of [[4,1,1],[6,2,sqrt(3)]]){const o={n,columns:n+2,below:.4,above:1,skip};
    const t=tube({...o,band});assert.ok(t.closes,`${n}/${skip}`);assert.ok(audit(collapse(sheet(rect(t.W,t.H)),t.lines,{root:[.5,t.H-.1],to:t.shut})).stretch<1e-6);
    assert.ok(!tube({...o,band:band*1.1}).closes);}
  const no=tube({n:6,columns:8,below:.4,above:1,skip:1,band:1});assert.ok(!no.closes);
  assert.throws(()=>collapse(sheet(rect(no.W,no.H)),no.lines,{root:[.5,no.H-.1],to:no.shut}),/stretches/);
});
test('skeleton heights follow the booklet’s table and every skeleton is an isometry',()=>{
  const book={3:[.5773502,1.7320508,2.886751],4:[1,1,3],5:[1.376382,.726543,3.479306],6:[1.732051,.57735,4.041452],7:[2.076521,.481575,4.634618],8:[2.414214,.414214,5.24264]};
  for(const [n,[B,C,A]] of Object.entries(book)){const v=BCA(+n);close(v.B,B,2e-6,'B'+n);close(v.C,C,2e-6,'C'+n);close(v.A,A,n==='7'?1e-5:4e-6,'A'+n);}
  for(const n of [3,4,5,6,7]){const k=skeleton(n,{levels:1}),st=collapse(sheet(k.sheet),k.lines,{root:[1,.2],to:k.to,open:true}),a=audit(st);assert.ok(a.stretch<1e-6&&a.tear<1e-6,'skeleton '+n);}
});
test('the convergent method: denominator, limit and contraction',()=>{
  for(const [n,M,l,D] of [[1,1,1,3],[2,3,2,5],[2,1,1,5],[2,3,1,7],[3,7,3,9],[3,3,2,9],[3,1,1,9],[3,3,1,11],[3,5,1,13],[2,1,2,13],[3,7,1,15],[4,15,4,17],[4,1,1,17],[4,3,1,19]]){
    assert.equal(parts(n,M,l),D);const r=1/2**(n+l),limit=1-M/(2**(n+l)-(2**n-M));
    let b=limit+.05;const next=round(n,M,l,b).at(-1);close((next-limit)/(b-limit),(2**n-M)*r,1e-9,`${n}A${M},${l}B`);
    for(let i=0;i<60;i++)b=round(n,M,l,b).at(-1);close(b,limit,1e-12);close(b*D,Math.round(b*D),1e-9);
    round(n,M,l,limit).forEach(x=>close(x*D,Math.round(x*D),1e-9));}
});
test('the vase’s construction of fifths is exact',()=>{const h=Math.tan(Math.acos(1/4)/2);close(h*h,.6,1e-12);close((1+h*h)/2,.8,1e-12);});

test('the workbook covers booklet pages 2–52 with unique, complete models',()=>{
  assert.equal(new Set(models.map(m=>m.id)).size,models.length);
  assert.deepEqual([...new Set(models.flatMap(m=>m.pages))].sort((a,b)=>a-b),[...Array(51)].map((_,i)=>i+2));
  for(const m of models){assert.match(m.id,/^[a-z0-9-]+$/);for(const k of ['title','jp','paper','intro','group'])assert.ok(m[k]?.trim(),m.id+' '+k);
    m.steps.forEach((s,i)=>assert.match(s.text.trim(),/[.!)?]$/,`${m.id} ${i+1}`));}
});
test('computed states neither stretch nor tear the sheet, and no step loses paper',()=>{
  for(const m of models)m.steps.forEach((s,i)=>{const id=`${m.id} step ${i+1}`;
    if(s.after.drawn)return;
    const a=audit(s.after);assert.ok(a.stretch<1e-3&&a.tear<1e-3,id);
    if(!s.single&&!s.before.drawn)close(paperArea(s.after)/paperArea(s.before),1,1e-6,id);});
});
test('every diagram and every paper state is finite and safe',()=>{
  for(const m of models){const sc=scene(m);assert.equal(sc.states.length,m.steps.length);
    m.steps.forEach(s=>assert.doesNotMatch(diagram(s),/NaN|undefined|Infinity|<script|https?:/));
    assert.ok(!/null/.test(JSON.stringify(sc)),m.id);
    sc.states.forEach((s,i)=>{const w=Math.max(...s.box[1].map((v,k)=>v-s.box[0][k]));assert.ok(w>.4&&w<4.6,`${m.id} ${i+1} size ${w}`);});}
});
test('the fang folds only slanting creases its steps made, in opposite senses in its two layers',()=>{
  const S=models.find(m=>m.id==='fang-of-shark').steps,made=S[5].after.marks,line=([x,y],{a,b})=>Math.abs((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]))/Math.hypot(b[0]-a[0],b[1]-a[1]);
  const on=(p,c)=>line(p,c)<1e-6&&[0,1].every(k=>p[k]>Math.min(c.a[k],c.b[k])-1e-6&&p[k]<Math.max(c.a[k],c.b[k])+1e-6);
  const slants=S[8].after.creased.filter(({a,b})=>Math.abs(a[0]-b[0])>1e-6&&Math.abs(a[1]-b[1])>1e-6);
  assert.equal(slants.length,14);
  for(const c of slants){assert.ok(made.some(m=>on(c.a,m)&&on(c.b,m)),`no crease for ${c.a} to ${c.b}`);assert.equal(c.k,c.a[1]+c.b[1]>0?'V':'M');}
  assert.equal(S[4].todo.lines.filter(l=>l.k==='V'&&Math.hypot(l.a[0]-l.b[0],l.a[1]-l.b[1])>1e-3).length,7,'step 5 shows its seven creases on the layer the reader sees');
});
test('each computed motion starts at the state before and ends at the state after',()=>{
  const same=(A,B,id,tol=2e-3)=>{const box=F=>{const P=F.flatMap(f=>f.at);return [0,1].flatMap(k=>[Math.min(...P.map(p=>p[k])),Math.max(...P.map(p=>p[k]))]);},a=box(A),b=box(B);a.forEach((v,i)=>close(v,b[i],tol,id));};
  for(const m of models){const S=scene(m).states;
    S.forEach((s,i)=>{const ms=s.motions.filter(x=>!['bloom','open'].includes(x.kind));if(ms.length!==s.motions.length||!ms.length)return;
      const id=`${m.id} step ${i+1}`,first=ms[0],last=ms.at(-1);
      if(S[i-1])same(pose(first,0),S[i-1].faces,id+' start',first.kind==='mesh'?.03:2e-3); // a mesh starts without the hair between layers
      same(pose(last,last.reverse?0:1),s.faces,id+' end');});}
});
