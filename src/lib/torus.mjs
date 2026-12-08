// Rendering-only adapter of PSC #697. All math and evidence stay in the
// immutable plans; one RAF commits exactly one state for Three and D3.
import evidence from "../generated/torus-evidence.json";
import {MAX_TIME,clamp,namedModels,makeModelPlan,frameAt} from "./torus-math.mjs";
import {createCameraRig,DEFAULT_CAMERA} from "./torus-camera.mjs";
import {createThreeView} from "./torus-gpu.mjs";
import {createFlatView} from "./torus-flat.mjs";
import {createCanvasView} from "./torus-fallback.mjs";
import {createRafQueue} from "./raf-queue.mjs";
import {createSurfacePresenter} from "./torus-surface.mjs";

export function mountTorus(host){
  const root=host?.querySelector("#psc-leaf-viewer");
  if(!root||root.dataset.ready)return ()=>{};
  root.dataset.ready="1";
  const $=id=>root.querySelector("#psc-"+id),models=namedModels(evidence),cache=new Map();
  const stage=$("stage"),webgl=$("webgl"),fallbackContainer=$("fallback"),poster=stage.querySelector(".psc-ssr");
  const surface=createSurfacePresenter(stage,poster,fallbackContainer,webgl);
  const flat=createFlatView(root),rig=createCameraRig(),motion=window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const abort=new AbortController(),on=(el,event,fn,opts={})=>el.addEventListener(event,fn,{...opts,signal:abort.signal});
  const tail=new Float32Array(6);
  let key="tri",form="torus",time=20,opacity=.29,cloud=false,playing=false,last=null;
  let disposed=false,inViewport=true,gpu=null,canvas=null,canvasFailed=false,drag=null,threeState="loading",d3State="loading";
  let viewport={w:0,h:0,dpr:1},frameDirty=true,viewDirty=true,plan=null,frame=null;
  let cadence=null,perfStart=0,perfFrames=0,perfCPU=0;
  const isCube=()=>form==="cube"&&key!=="fib";
  const direction=()=>models[key].d;
  function updatePlan(){
    const k=key+":"+isCube();
    if(!cache.has(k))cache.set(k,makeModelPlan(models[key],isCube()));
    plan=cache.get(k);
  }
  function engine(){
    $("engine").textContent=(threeState==="ready"?"Three.js r170":threeState==="loading"?"Loading 3D":threeState==="static"?"Static 3D preview":"Canvas projection")+
      " · "+(d3State==="ready"?"D3.js 7.9":d3State==="loading"?"Loading axes":"Native SVG");
  }
  function activateFallback(){
    try{gpu?.dispose();}catch{}gpu=null;
    if(!ensureCanvas()||surface.mode==="webgl")surface.show("poster");
    threeState=canvas?"fallback":"static";engine();viewDirty=true;schedule();
  }
  function ensureCanvas(){
    if(!canvas&&!canvasFailed)try{canvas=createCanvasView(root);}catch{canvasFailed=true;}
    return canvas;
  }
  function schedule(){if(!disposed&&inViewport&&!document.hidden)queue.schedule();}
  function invalidateFrame(){frameDirty=true;viewDirty=true;schedule();}
  function invalidateView(){viewDirty=true;schedule();}
  function syncReadout(f){
    const value=f.time.toFixed(1);
    if($("time-value").textContent!==value)$("time-value").textContent=value;
    if(+$("time").value!==+value)$("time").value=value;
    const coords="t = "+value+" | ("+f.coordinate.slice(0,isCube()?3:2).map(v=>v.toFixed(5)).join(", ")+")"+(isCube()?" · last return "+f.returnIndex:"");
    if($("coord").textContent!==coords)$("coord").textContent=coords;
  }
  function recordPerf(now,start){
    if(cadence===null||now-cadence>500){perfStart=now;perfFrames=0;perfCPU=0;}
    cadence=now;perfFrames++;perfCPU+=performance.now()-start;
    if(now-perfStart>=1000){
      const fps=(perfFrames-1)*1000/(now-perfStart);
      $("perf").textContent=fps.toFixed(0)+" fps · "+(perfCPU/perfFrames).toFixed(1)+" ms CPU";
      perfStart=now;perfFrames=1;perfCPU=0;
    }
  }
  function render(now){
    if(!viewport.w||!viewport.h)return;
    const start=performance.now();
    if(frameDirty){
      updatePlan();frame=frameAt(plan,time,cloud,tail);
      flat.draw(plan,frame);syncReadout(frame);frameDirty=false;
    }
    if(viewDirty){
      viewDirty=false;
      if(gpu){
        try{gpu.draw(plan,frame,viewport,rig.current,opacity);surface.show("webgl");}
        catch{activateFallback();}
      }
      if(!gpu){
        if(ensureCanvas()){
          try{canvas.draw(plan,frame,viewport,rig.current,opacity);surface.show("canvas");}
          catch{
            try{canvas.dispose();}catch{}
            canvas=null;canvasFailed=true;threeState="static";engine();surface.show("poster");
          }
        }else surface.show("poster");
      }
      if(playing||rig.moving())recordPerf(now,start);
    }
  }
  function stop(){
    playing=false;last=null;cadence=null;$("play").textContent="Play";$("play").setAttribute("aria-pressed","false");
  }
  const queue=createRafQueue(fn=>requestAnimationFrame(fn),id=>cancelAnimationFrame(id),now=>{
    if(playing){
      if(last!==null){time=Math.min(MAX_TIME,time+5*Math.max(0,now-last)/1000);frameDirty=true;viewDirty=true;}
      last=now;if(time>=MAX_TIME){stop();$("time").value=String(MAX_TIME);}
    }
    if(rig.advance(now,!!motion?.matches||!!drag?.axis))viewDirty=true;
    render(now);
    if(playing||rig.moving())schedule();
  });
  function measure(){
    const w=stage.clientWidth,h=stage.clientHeight,dpr=Math.min(window.devicePixelRatio||1,1.5);
    if(w!==viewport.w||h!==viewport.h||dpr!==viewport.dpr){viewport={w,h,dpr};invalidateView();}
  }
  function configure(){
    key=$("model").value;form=$("form").value;
    if(key==="fib"){form="torus";$("form").value=form;}
    $("form").disabled=key==="fib";$("cloud-label").hidden=key==="fib";$("legend").hidden=key==="fib";
    $("geometry-title").textContent=isCube()?"3-torus · identified cube":"Embedded two-torus";
    $("flat-title").textContent=isCube()?"Rauzy return section":"Identified unit square";
    $("flat-mode").textContent=isCube()?"Integer returns":"T²";
    $("tip-label").textContent=isCube()?"Last integer return":"Current position";
    $("opacity").disabled=isCube();
    $("frequencies").textContent=(key==="fib"?"u ≈ (":"f ≈ (")+direction().map(v=>Math.abs(v).toFixed(8)).join(", ")+")";
    $("source-note").textContent=key==="fib"?"Fibonacci uses the analytic golden-ratio normalization; it is not a named ternary record.":"Ternary coordinates are floating-point displays of certified floors at scale 2⁴⁰; the third frequency is the residual.";
    if(key==="fib"){$("equation").textContent="γ(t) = t(φ,1)/(φ²+1) mod ℤ²";$("detail").textContent="Fibonacci: continuous translation leaf (φ = golden ratio).";}
    else if(isCube()){$("equation").textContent="γ(s) = −s f mod ℤ³";$("detail").textContent="T³: reverse-oriented continuous line. Square: integer return section only.";}
    else{$("equation").textContent="q(s) = −s(f₀,f₁) mod ℤ²";$("detail").textContent="T² curve: display interpolation. Colored integer samples: Rauzy return map. Not the full ternary flow.";}
    invalidateFrame();
  }
  on($("play"),"click",()=>{
    if(playing){stop();return;}
    if(time>=MAX_TIME){time=0;$("time").value="0";invalidateFrame();}
    playing=true;last=null;cadence=null;$("play").textContent="Pause";$("play").setAttribute("aria-pressed","true");schedule();
  });
  on($("zero"),"click",()=>{stop();time=0;$("time").value="0";invalidateFrame();});
  on($("time"),"input",e=>{time=clamp(+e.target.value,0,MAX_TIME);last=null;invalidateFrame();});
  on($("opacity"),"input",e=>{opacity=+e.target.value/100;invalidateView();});
  on($("model"),"change",configure);on($("form"),"change",configure);
  on($("cloud"),"change",e=>{cloud=e.target.checked;invalidateFrame();});
  function cameraInputs(){
    const {yaw,pitch,zoom}=rig.target;
    $("angle").value=String(Math.round(yaw*180/Math.PI));$("tilt").value=String(Math.round(pitch*180/Math.PI));$("zoom").value=String(Math.round(zoom*100));
  }
  function cameraSet(v,echo=false){rig.set(v);if(echo)cameraInputs();invalidateView();}
  on($("angle"),"input",e=>cameraSet({yaw:+e.target.value*Math.PI/180}));
  on($("tilt"),"input",e=>cameraSet({pitch:+e.target.value*Math.PI/180}));
  on($("zoom"),"input",e=>cameraSet({zoom:+e.target.value/100}));
  const reset=()=>cameraSet(DEFAULT_CAMERA,true);
  on($("reset-view"),"click",reset);
  on(stage,"keydown",e=>{
    const t=rig.target,v=Math.PI/18;
    const action={ArrowLeft:()=>cameraSet({yaw:t.yaw-v},true),ArrowRight:()=>cameraSet({yaw:t.yaw+v},true),
      ArrowUp:()=>cameraSet({pitch:t.pitch+v},true),ArrowDown:()=>cameraSet({pitch:t.pitch-v},true),
      "+":()=>cameraSet({zoom:t.zoom+.1},true),"=":()=>cameraSet({zoom:t.zoom+.1},true),"-":()=>cameraSet({zoom:t.zoom-.1},true),Home:reset}[e.key];
    if(action){e.preventDefault();action();}
  });
  // Touch starts yaw only after a deliberate horizontal gesture. Vertical
  // page scrolling remains native; sliders provide tilt/zoom on any device.
  function capture(id){try{stage.setPointerCapture(id);}catch{}}
  function endDrag(e){if(drag?.id!==e.pointerId)return;const id=drag.id;drag=null;try{if(stage.hasPointerCapture(id))stage.releasePointerCapture(id);}catch{}}
  on(stage,"pointerdown",e=>{
    if(e.button!==0||drag)return;
    drag={x:e.clientX,y:e.clientY,id:e.pointerId,touch:e.pointerType==="touch",axis:e.pointerType==="touch"?null:"both"};
    if(!drag.touch)capture(e.pointerId);
  });
  on(stage,"pointermove",e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(drag.touch&&!drag.axis){
      if(Math.max(Math.abs(dx),Math.abs(dy))<7)return;
      if(Math.abs(dy)>Math.abs(dx)){endDrag(e);return;}
      drag.axis="horizontal";capture(e.pointerId);
    }
    drag.x=e.clientX;drag.y=e.clientY;
    cameraSet({yaw:rig.target.yaw+dx*.008,pitch:rig.target.pitch-(drag.touch?0:dy*.006)},true);
  });
  for(const event of ["pointerup","pointercancel","lostpointercapture"])on(stage,event,endDrag);
  const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(measure):null;observer?.observe(stage);
  const visible=typeof IntersectionObserver!=="undefined"?new IntersectionObserver(entries=>{
    inViewport=entries.some(e=>e.isIntersecting);
    if(!inViewport){stop();queue.clear();}
    else{measure();schedule();}
  }):null;visible?.observe(root);
  on(window,"resize",measure);
  on(document,"visibilitychange",()=>{if(document.hidden){stop();queue.clear();}else{measure();schedule();}});
  function dispose(){
    if(disposed)return;disposed=true;stop();queue.dispose();abort.abort();observer?.disconnect();visible?.disconnect();
    gpu?.dispose();canvas?.dispose();surface.show("poster");cache.clear();delete root.dataset.ready;
  }
  on(window,"pagehide",e=>{if(e.persisted){stop();queue.clear();}else dispose();});
  on(window,"pageshow",()=>{measure();schedule();});
  configure();measure();engine();
  async function loadThree(){
    try{const H=await import("three");if(disposed)return;gpu=createThreeView(H,webgl,activateFallback);threeState="ready";}
    catch{if(disposed)return;activateFallback();}
    if(!disposed){engine();invalidateView();}
  }
  async function loadD3(){
    try{const d3=await import("d3");if(disposed)return;flat.useD3(d3);d3State="ready";}
    catch{d3State="fallback";}
    if(!disposed)engine();
  }
  loadThree();loadD3();
  return dispose;
}
