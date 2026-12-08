import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as THREE from "three";
import {namedModels,makeModelPlan,frameAt,position,splitPieces,MAX_TIME,TRACE_RATE,cube,torus} from "../src/lib/torus-math.mjs";
import {createThreeView} from "../src/lib/torus-gpu.mjs";
import {DEFAULT_CAMERA,createCameraRig,wrapYaw,cameraProjection} from "../src/lib/torus-camera.mjs";
import {createFlatView,updatePrefix} from "../src/lib/torus-flat.mjs";
import {gridT,gridC,gridVertices,colors} from "../src/lib/torus-scene.mjs";
const evidence=JSON.parse(readFileSync(new URL("../src/generated/torus-evidence.json",import.meta.url)));
const models=namedModels(evidence);
const close=(a,b,eps=2e-6)=>{assert.equal(a.length,b.length);for(let i=0;i<a.length;i++)assert.ok(Math.abs(a[i]-b[i])<eps,`${a[i]} != ${b[i]}`);};

test("one snapshot preserves the continuous cursor and discrete return section at boundaries",()=>{
  for(const [k,m] of Object.entries(models))for(const mode of k==="fib"?[false]:[false,true]){
    const plan=makeModelPlan(m,mode),tail=new Float32Array(6),vertices=plan.trace.vertices.slice(),samples=plan.samples.positions.slice();
    const wraps=splitPieces(m.d.slice(0,2)).slice(0,10).map(s=>s.b);
    for(const t of [0,1e-7,.999999,1,1.000001,20,MAX_TIME,4.623,...wraps.flatMap(v=>[v-1e-7,v,v+1e-7]),0]){
      const f=frameAt(plan,t,false,tail),q=position(t,m.d);
      close(f.coordinate,q);assert.equal(f.returnIndex,Math.floor(t));
      close(f.flatCursor,mode?position(Math.floor(t),m.d.slice(0,2)):q.slice(0,2));
      close(f.trace.head,mode?cube(q):torus(q,.032));
      assert.equal(f.sampleCount,m.word?Math.floor(t)+1:0);
      if(mode){assert.equal(f.flatCompleted,0);assert.equal(f.flatTail,null);}
      else{
        const expected=splitPieces(m.d.slice(0,2),t);
        assert.equal(f.flatCompleted+(f.flatTail?1:0),expected.length);
        if(f.flatTail)close(f.flatTail[1],expected.at(-1).q);
      }
      const full=frameAt(plan,t,true,tail);
      assert.equal(full.sampleCount,m.word?.length??0);
      assert.equal(full.time,f.time);close(full.flatCursor,f.flatCursor);
    }
    assert.deepEqual(plan.trace.vertices,vertices);assert.deepEqual(plan.samples.positions,samples);
  }
});
test("merged wire grid retains all source segments",()=>{
  for(const [g,mode] of [[gridT,false],[gridC,true]]){
    const a=gridVertices(mode);assert.equal(a.length,6*g.reduce((s,p)=>s+p.length-1,0));
    let i=0;for(const p of g)for(let j=1;j<p.length;j++){close(a.subarray(i,i+6),[...p[j-1],...p[j]]);i+=6;}
  }
});

test("GPU scene reuses Three geometry, attributes, head and tail across playback, scrub, cloud and switching back",()=>{
  const calls={resize:0,render:0,dispose:0,loss:0};let resizeArgs;
  const renderer={domElement:new EventTarget(),setClearColor(){},setDrawingBufferSize(...args){calls.resize++;resizeArgs=args;},
    render(){calls.render++;},dispose(){calls.dispose++;},forceContextLoss(){calls.loss++;}};
  const container={hidden:true,replaceChildren(){}};
  let lost=0;const view=createThreeView(THREE,container,()=>lost++,{makeRenderer:()=>renderer});
  const a=makeModelPlan(models.tri,false),b=makeModelPlan(models.tri,true),c=makeModelPlan(models.fib,false);
  const size={w:420,h:340,dpr:1.5},cam=DEFAULT_CAMERA,tail=new Float32Array(6);
  const draw=(p,t,cloud=false,v=size,camera=cam)=>view.draw(p,frameAt(p,t,cloud,tail),v,camera,.29);
  draw(a,0);
  const first=view.inspect(),trace=first.model.trace.geometry,points=first.model.points.geometry,head=first.head,tailGeo=first.tail.geometry;
  assert.deepEqual(resizeArgs,[420,340,1.5]);
  for(let i=0;i<360;i++){
    const t=(i*1.137)%MAX_TIME,cloud=i%2===0;
    draw(a,t,cloud,size,{...cam,yaw:cam.yaw+i*.001});
    const x=view.inspect();assert.equal(x.model.trace.geometry,trace);assert.equal(x.model.points.geometry,points);
    assert.equal(x.head,head);assert.equal(x.tail.geometry,tailGeo);
    assert.equal(trace.drawRange.count,Math.floor(t*TRACE_RATE)+1);
    assert.equal(points.drawRange.count,cloud?8192:Math.floor(t)+1);
    assert.equal(trace.attributes.position.version,0);assert.equal(points.attributes.position.version,0);
    assert.equal(points.attributes.color.version,0);
  }
  assert.equal(calls.resize,1);
  const palette=colors.map(c=>new THREE.Color(c));
  for(let i=0;i<a.samples.n;i++){
    close(points.attributes.position.array.subarray(3*i,3*i+3),a.samples.positions.subarray(3*i,3*i+3));
    close(points.attributes.color.array.subarray(3*i,3*i+3),palette[a.samples.word[i]].toArray());
  }
  draw(b,7.25);assert.ok(view.inspect().model.trace.isLineSegments);
  draw(c,7.25);assert.equal(view.inspect().model.points,null);
  draw(a,1.5);assert.equal(view.inspect().model.trace.geometry,trace);
  assert.equal(view.inspect().model.points.geometry,points);assert.equal(view.inspect().base,first.base);
  assert.equal(view.inspect().modelCount,3);assert.equal(view.inspect().baseCount,2);assert.equal(calls.resize,1);
  draw(a,1.5,false,{w:400,h:340,dpr:1});assert.equal(calls.resize,2);
  draw(a,1.5);assert.equal(calls.resize,3);
  let disposed=0;trace.addEventListener("dispose",()=>disposed++);points.addEventListener("dispose",()=>disposed++);tailGeo.addEventListener("dispose",()=>disposed++);
  renderer.domElement.dispatchEvent(new Event("webglcontextlost",{cancelable:true}));assert.equal(lost,1);
  view.dispose();view.dispose();assert.equal(disposed,3);assert.equal(calls.dispose,1);assert.equal(calls.loss,1);assert.equal(container.hidden,true);
});
test("camera takes shortest route across ±π, zoom clamps, reset settles; direct drag and reduced motion snap",()=>{
  const rig=createCameraRig({yaw:179*Math.PI/180,pitch:0,zoom:1});
  rig.set({yaw:-179*Math.PI/180,zoom:10,pitch:10});
  rig.advance(0);assert.ok(Math.abs(wrapYaw(rig.current.yaw-179*Math.PI/180))<.04);
  for(let t=16;t<=1500;t+=16)rig.advance(t);
  assert.equal(rig.moving(),false);assert.equal(rig.current.zoom,1.6);
  assert.ok(Math.abs(rig.current.pitch-70*Math.PI/180)<1e-10);
  rig.set(DEFAULT_CAMERA);rig.advance(1600,true);
  close([rig.current.yaw,rig.current.pitch,rig.current.zoom],[DEFAULT_CAMERA.yaw,DEFAULT_CAMERA.pitch,1]);
  assert.equal(rig.moving(),false);assert.equal(rig.advance(1700),false);
  const p=cameraProjection(420,340,rig.current);close(p.p([0,0,0]),[210,170,0]);
});

// A minimal SVG DOM for deterministic native fallback checks. The runtime
// uses the same immutable plan with D3 scales/joins when available.
class Element{
  constructor(tag){this.tag=tag;this.children=[];this.attrs=new Map();this.writes=0;}
  setAttribute(k,v){this.attrs.set(k,String(v));this.writes++;}
  getAttribute(k){return this.attrs.get(k);}
  replaceChildren(...nodes){this.children=nodes;}
  append(...nodes){this.children.push(...nodes);}
}
test("flat segments and prefix dots persist; a fractional step writes no long path; cloud is static",()=>{
  const saved=globalThis.document;
  globalThis.document={createElementNS:(ns,tag)=>new Element(tag)};
  try{
    const map=new Map(),root={querySelector(id){if(!map.has(id))map.set(id,new Element(id));return map.get(id);}};
    const flat=createFlatView(root),p=makeModelPlan(models.tri,false),tail=new Float32Array(6),get=id=>root.querySelector("#psc-"+id);
    flat.draw(p,frameAt(p,20.02,false,tail));
    const lines=get("segments").children,dots=get("prefix-dots").children;
    const initialLine=lines.reduce((n,x)=>n+x.writes,0),initialDot=dots.reduce((n,x)=>n+x.writes,0);
    for(const t of [20.021,20.025,20.028])flat.draw(p,frameAt(p,t,false,tail));
    assert.equal(get("segments").children,lines);assert.equal(get("prefix-dots").children,dots);
    assert.equal(lines.reduce((n,x)=>n+x.writes,0),initialLine);assert.equal(dots.reduce((n,x)=>n+x.writes,0),initialDot);
    assert.equal(get("dot0").getAttribute("d"),undefined);
    flat.draw(p,frameAt(p,21,false,tail));assert.equal(dots.filter(x=>x.getAttribute("visibility")==="visible").length,22);
    flat.draw(p,frameAt(p,0,false,tail));assert.equal(dots.filter(x=>x.getAttribute("visibility")==="visible").length,1);
    assert.equal(lines.filter(x=>x.getAttribute("visibility")==="visible").length,0);
    flat.draw(p,frameAt(p,20,true,tail));assert.equal(get("prefix-dots").getAttribute("display"),"none");
    const paths=[0,1,2].map(i=>get("dot"+i)),writes=paths.map(x=>x.writes);
    assert.equal(paths.reduce((n,x)=>n+(x.getAttribute("d").match(/M/g)||[]).length,0),8192);
    flat.draw(p,frameAt(p,40.5,true,tail));assert.deepEqual(paths.map(x=>x.writes),writes);
    flat.draw(p,frameAt(p,8,false,tail));assert.equal(get("prefix-dots").getAttribute("display"),"inline");
    assert.equal(dots.filter(x=>x.getAttribute("visibility")==="visible").length,9);
    const cubic=makeModelPlan(models.tri,true);flat.draw(cubic,frameAt(cubic,8.5,false,tail));
    assert.equal(get("segments").children.length,0);assert.equal(get("flat-tail").getAttribute("visibility"),"hidden");
    close([+get("tip").getAttribute("cx"),+get("tip").getAttribute("cy")],[38+268*position(8,models.tri.d)[0],282-268*position(8,models.tri.d)[1]]);
  }finally{if(saved===undefined)delete globalThis.document;else globalThis.document=saved;}
});

test("dense Canvas raster uses every chronological sample and clips offscreen marks",async()=>{
  const {paintDensePoints}=await import("../src/lib/torus-fallback.mjs");
  const image={width:11,height:11,data:new Uint8ClampedArray(11*11*4)};
  const samples={n:4,word:new Uint8Array([0,1,2,0]),positions:new Float32Array([3,3,0,7,7,0,3,3,0,-20,-20,0])};
  const projection={x:x=>x,y:(x,y)=>y};paintDensePoints(image,samples,projection,1);
  const pixel=(x,y)=>[...image.data.slice(4*(y*11+x),4*(y*11+x)+4)];
  assert.deepEqual(pixel(3,3),[139,104,216,255]); // later letter 2 overlays letter 0
  assert.deepEqual(pixel(7,7),[219,129,48,255]);
  assert.deepEqual(pixel(0,0),[0,0,0,0]);
  assert.equal(image.data.filter((x,i)=>i%4===3&&x===255).length,8);
});

test("only one torus surface is presented, removing the SSR SVG on both live paths and restoring it only on fallback",async()=>{
  const {createSurfacePresenter}=await import("../src/lib/torus-surface.mjs");
  const stage={dataset:{},children:[],querySelectorAll(){return this.children.filter(x=>x.isPoster);},
    prepend(node){node.remove();node.parentNode=this;this.children.unshift(node);}};
  const poster={isPoster:true,parentNode:null,hiddenAttr:true,removeAttribute(k){if(k==="hidden")this.hiddenAttr=false;},
    remove(){if(this.parentNode){this.parentNode.children=this.parentNode.children.filter(x=>x!==this);this.parentNode=null;}}};
  const trailing={...poster,parentNode:null};
  const fallback={hidden:true},webgl={hidden:true};
  stage.prepend(poster);stage.prepend(trailing);
  const view=createSurfacePresenter(stage,poster,fallback,webgl);
  const check=mode=>{
    assert.equal(view.mode,mode);assert.equal(stage.dataset.surface,mode);
    assert.equal(stage.querySelectorAll(".psc-ssr").length,mode==="poster"?1:0);
    assert.equal(fallback.hidden,mode!=="canvas");assert.equal(webgl.hidden,mode!=="webgl");
    assert.equal(Number(!fallback.hidden)+Number(!webgl.hidden)+stage.children.length,1);
  };
  check("poster");assert.equal(poster.hiddenAttr,false);assert.equal(trailing.parentNode,null);
  view.show("canvas");check("canvas");assert.equal(poster.parentNode,null);
  for(let i=0;i<120;i++)view.show("canvas");check("canvas");
  view.show("webgl");check("webgl");
  view.show("poster");check("poster");assert.equal(poster.parentNode,stage);
  view.show("webgl");check("webgl");
  view.show("canvas");check("canvas");
  view.show("poster");check("poster");
});
