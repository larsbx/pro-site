// Maintained, rendering-only adapter of the digest-pinned PSC viewer.
// The original named evidence, frequency floors, return points and quotient
// cuts are retained. GPU objects persist across animation and camera input.
import evidence from "../generated/torus-evidence.json";
import {TAU,R,r,MAX_TIME,clamp,position,torus,cube,namedModels,splitPieces,completedPieces,partialPiece,makeTracePlan,traceFrame,sampleCount,makeSamplePlan,letterCount} from "./torus-math.mjs";
import {createRafQueue} from "./raf-queue.mjs";
const colors=["#0D9488","#DB8130","#8B68D8"],orbitColor="#1486CA";
const range=n=>Array.from({length:n},(_,i)=>i);
function torusGrid(){
  const g=[];
  for(const i of range(18))g.push(range(65).map(j=>torus([i/18,j/64])));
  for(const i of range(10))g.push(range(97).map(j=>torus([j/96,i/10])));
  return g;
}
function cubeGrid(){
  const g=[];
  for(let axis=0;axis<3;axis++)for(const a of [0,1])for(const b of [0,1]){
    let p=[0,0,0],q=[0,0,0];p[(axis+1)%3]=q[(axis+1)%3]=a;p[(axis+2)%3]=q[(axis+2)%3]=b;q[axis]=1;
    g.push([cube(p),cube(q)]);
  }
  return g;
}
const gridT=torusGrid(),gridC=cubeGrid();
// Static display tessellation. In the Canvas fallback the projected surface
// is depth-sorted only when the camera/opacity/viewport actually changes.
const facesT=[];
for(let i=0;i<32;i++)for(let j=0;j<16;j++){
  facesT.push({p:[[i/32,j/16],[(i+1)/32,j/16],[(i+1)/32,(j+1)/16],[i/32,(j+1)/16]].map(v=>torus(v)),light:.66+.22*Math.sin(TAU*(j+.5)/16)});
}
function disposeGroup(g){
  for(const o of [...g.children]){g.remove(o);o.geometry?.dispose();if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}
}
function layer(){
  const canvas=document.createElement("canvas");
  return {canvas,ctx:canvas.getContext("2d"),key:"",count:0};
}
function fitCanvas(canvas,pw,ph){
  if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;return true;}
  return false;
}
function projectFor(w,h,yaw,pitch){
  const sc=Math.min(w,h)/5.25,cp=Math.cos(pitch),sp=Math.sin(pitch),cy=Math.cos(yaw),sy=Math.sin(yaw);
  return {
    x:(x,y,z)=>w/2+sc*(x*sy-z*cy),
    y:(x,y,z)=>h/2-sc*(-x*sp*cy+y*cp-z*sp*sy),
    p:([x,y,z])=>[w/2+sc*(x*sy-z*cy),h/2-sc*(-x*sp*cy+y*cp-z*sp*sy),x*cp*cy+y*sp+z*cp*sy]
  };
}
export function mountTorus(host){
  const root=host?.querySelector("#psc-leaf-viewer");
  if(!root||root.dataset.ready)return ()=>{};
  root.dataset.ready="1";
  const $=id=>root.querySelector("#psc-"+id),models=namedModels(evidence);
  const stage=$("stage"),preview=$("preview"),webgl=$("webgl"),poster=root.querySelector(".psc-ssr");
  let ctx=null;try{ctx=preview.getContext("2d");}catch{}
  const abort=new AbortController(),on=(el,event,fn,opts={})=>el.addEventListener(event,fn,{...opts,signal:abort.signal});
  let disposed=false,key="tri",form="torus",time=20,opacity=.29,yaw=42*Math.PI/180,pitch=.54;
  let playing=false,last=null,drag=null,d3=null,T=null,threeState="loading",d3State="loading";
  let viewport={w:0,h:0,dpr:1};
  const isCube=()=>form==="cube"&&key!=="fib";
  const direction=()=>models[key].d;
  const count=()=>sampleCount(models[key],time,$("cloud").checked);
  let planKey="",plan=null,samples=null;
  const tail=new Float32Array(6);
  function plans(){
    const k=key+":"+isCube();
    if(k!==planKey){planKey=k;plan=makeTracePlan(direction(),isCube());samples=makeSamplePlan(models[key],isCube());}
    return {plan,samples};
  }
  const NS="http://www.w3.org/2000/svg";
  function node(tag,attrs){
    const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el;
  }
  let sx=x=>38+268*x,sy=y=>282-268*y,flatCache=null,flatTime=-1,flatCount=-1;
  const lineNative=pair=>"M"+sx(pair[0][0]).toFixed(3)+","+sy(pair[0][1]).toFixed(3)+"L"+sx(pair[1][0]).toFixed(3)+","+sy(pair[1][1]).toFixed(3);
  function axes(){
    const g=$("grid"),a=$("axes");g.replaceChildren();a.replaceChildren();
    if(d3){sx=d3.scaleLinear([0,1],[38,306]);sy=d3.scaleLinear([0,1],[282,14]);}
    for(const v of [.25,.5,.75])g.append(node("line",{x1:sx(v),y1:14,x2:sx(v),y2:282}),node("line",{x1:38,y1:sy(v),x2:306,y2:sy(v)}));
    if(d3){
      d3.select(a).append("g").attr("transform","translate(0,282)").call(d3.axisBottom(sx).tickValues([0,.25,.5,.75,1]).tickFormat(d3.format(".2~f")));
      d3.select(a).append("g").attr("transform","translate(38,0)").call(d3.axisLeft(sy).tickValues([0,.25,.5,.75,1]).tickFormat(d3.format(".2~f")));
    }else for(const v of [0,.25,.5,.75,1]){
      const tx=node("text",{x:sx(v),y:297,"text-anchor":"middle"}),ty=node("text",{x:32,y:sy(v)+3,"text-anchor":"end"});
      tx.textContent=ty.textContent=v;a.append(tx,ty);
    }
    flatCache=null;
  }
  function prepareFlat(){
    if(flatCache?.key===planKey)return flatCache;
    const pieces=isCube()?[]:splitPieces(direction().slice(0,2)),drawLine=d3?d3.line().x(p=>sx(p[0])).y(p=>sy(p[1])):lineNative;
    const prefix=[""];
    for(const s of pieces)prefix.push(prefix.at(-1)+drawLine([s.p,s.q])+" ");
    flatCache={key:planKey,pieces,prefix,drawLine,fullPaths:null};flatTime=-1;flatCount=-1;return flatCache;
  }
  function pointPaths(n){
    const out=["","",""];
    for(let i=0;i<n;i++)out[samples.word[i]]+="M"+sx(samples.xy[2*i]).toFixed(2)+","+sy(samples.xy[2*i+1]).toFixed(2)+"h.04 ";
    return out;
  }
  function drawFlat(n){
    const f=prepareFlat();
    if(flatTime!==time){
      flatTime=time;
      const k=completedPieces(f.pieces,time),s=f.pieces[k];
      $("flat-trace").setAttribute("d",f.prefix[k]+(s&&time>s.a?f.drawLine([s.p,partialPiece(s,time)]):""));
      const q=position(isCube()?Math.floor(time):time,direction().slice(0,2));
      $("tip").setAttribute("cx",sx(q[0]));$("tip").setAttribute("cy",sy(q[1]));
    }
    if(flatCount!==n){
      flatCount=n;
      const paths=n===samples.n?(f.fullPaths??=pointPaths(n)):pointPaths(n);
      for(let i=0;i<3;i++){$("dot"+i).setAttribute("d",paths[i]);$("dot"+i).setAttribute("stroke-width",n>1000?"1.75":"3.6");}
    }
  }
  function engine(){
    $("engine").textContent="Rendering: "+(threeState==="ready"?"Three.js r170":threeState==="loading"?"Three.js loading":"Canvas 3D fallback")+" · "+(d3State==="ready"?"D3.js 7.9":d3State==="loading"?"D3.js loading":"native SVG fallback");
  }
  function releaseThree(){
    if(!T)return;const old=T;T=null;
    old.renderer.domElement.removeEventListener("webglcontextlost",old.contextLost);
    for(const g of [old.base,old.curves,old.dots,old.marker])disposeGroup(g);
    old.renderer.dispose();
  }
  function useFallback(){
    releaseThree();webgl.hidden=true;
    if(ctx)preview.hidden=false;
    threeState="fallback";engine();queue.schedule();
  }
  function initThree(H){
    const renderer=new H.WebGLRenderer({alpha:true,antialias:true});
    renderer.setClearColor(0x000000,0);
    const scene=new H.Scene(),camera=new H.OrthographicCamera(-3,3,3,-3,.1,100);
    const base=new H.Group(),curves=new H.Group(),dots=new H.Group(),marker=new H.Group();
    scene.add(base,curves,dots,marker);scene.add(new H.HemisphereLight(0xffffff,0x7d879b,2.0));
    const light=new H.DirectionalLight(0xffffff,2.1);light.position.set(3,6,4);scene.add(light);
    const head=new H.Mesh(new H.SphereGeometry(.046,12,8),new H.MeshBasicMaterial({color:0xf6c84b,depthTest:false}));
    head.frustumCulled=false;marker.add(head);
    const contextLost=e=>{e.preventDefault();useFallback();};
    renderer.domElement.addEventListener("webglcontextlost",contextLost);
    webgl.replaceChildren(renderer.domElement);
    T={H,renderer,scene,camera,base,curves,dots,marker,head,contextLost,baseKey:"",modelKey:"",viewKey:"",dpr:0,lastTime:-1,lastCount:-1,mesh:null};
  }
  function drawThree(frame,n){
    const t=T,{H,renderer,scene,camera,base,curves,dots}=t,{w,h,dpr}=viewport;
    const viewKey=w+":"+h+":"+dpr;
    // setSize reallocates the render target. Only call it on a real resize.
    if(t.viewKey!==viewKey){
      if(t.dpr!==dpr){renderer.setPixelRatio(dpr);t.dpr=dpr;}
      renderer.setSize(w,h,false);t.viewKey=viewKey;
      const a=w/h,v=2.64*Math.max(1,1/a);
      camera.left=-v*a;camera.right=v*a;camera.top=v;camera.bottom=-v;camera.updateProjectionMatrix();
    }
    camera.position.set(8*Math.cos(pitch)*Math.cos(yaw),8*Math.sin(pitch),8*Math.cos(pitch)*Math.sin(yaw));camera.lookAt(0,0,0);
    function line(group,p,col,alpha=1){
      const geo=new H.BufferGeometry().setFromPoints(p.map(v=>new H.Vector3(...v)));
      group.add(new H.Line(geo,new H.LineBasicMaterial({color:col,transparent:alpha<1,opacity:alpha,depthWrite:false})));
    }
    if(t.baseKey!==String(isCube())){
      disposeGroup(base);t.mesh=null;t.baseKey=String(isCube());
      if(!isCube()){
        const geo=new H.TorusGeometry(R,r,32,96);geo.rotateX(Math.PI/2);
        t.mesh=new H.Mesh(geo,new H.MeshPhongMaterial({color:0x8093ab,transparent:true,opacity,side:H.DoubleSide,depthWrite:false}));base.add(t.mesh);
      }
      for(const p of isCube()?gridC:gridT)line(base,p,0x748397,.23);
    }
    if(t.mesh)t.mesh.material.opacity=opacity;
    if(t.modelKey!==planKey){
      disposeGroup(curves);disposeGroup(dots);t.modelKey=planKey;t.lastTime=-1;t.lastCount=-1;
      const geo=new H.BufferGeometry();geo.setAttribute("position",new H.BufferAttribute(plan.vertices,3));
      const C=plan.cubeMode?H.LineSegments:H.Line;
      t.trace=new C(geo,new H.LineBasicMaterial({color:orbitColor,depthWrite:false}));t.trace.frustumCulled=false;curves.add(t.trace);
      const tailGeo=new H.BufferGeometry(),attr=new H.BufferAttribute(new Float32Array(6),3);
      attr.setUsage(H.DynamicDrawUsage);tailGeo.setAttribute("position",attr);
      t.tail=new H.Line(tailGeo,new H.LineBasicMaterial({color:orbitColor,depthWrite:false}));
      t.tail.frustumCulled=false;curves.add(t.tail);
      t.points=samples.groups.map((p,i)=>{
        const g=new H.BufferGeometry();g.setAttribute("position",new H.BufferAttribute(p,3));
        const obj=new H.Points(g,new H.PointsMaterial({color:colors[i],size:4.4,sizeAttenuation:false,transparent:true,opacity:.87,depthWrite:false}));
        obj.frustumCulled=false;dots.add(obj);return obj;
      });
    }
    // Time and count change only draw ranges, a six-float tail and marker.
    if(t.lastTime!==time){
      t.lastTime=time;t.trace.geometry.setDrawRange(0,frame.count);
      t.tail.visible=frame.visible;
      if(frame.visible){const a=t.tail.geometry.attributes.position;a.array.set(frame.tail);a.needsUpdate=true;}
      t.head.position.set(...frame.head);
    }
    if(t.lastCount!==n){
      t.lastCount=n;
      for(let i=0;i<3;i++){t.points[i].geometry.setDrawRange(0,letterCount(samples,n,i));t.points[i].material.size=n>1000?2.1:4.4;}
    }
    renderer.render(scene,camera);
    webgl.hidden=false;preview.hidden=true;if(poster)poster.hidden=true;
  }
  let layers=null;
  function fallback(frame,n){
    if(!ctx)return;
    const {w,h,dpr}=viewport,pw=Math.round(w*dpr),ph=Math.round(h*dpr);
    if(!layers)layers={base:layer(),trace:layer(),dots:layer()};
    if(Object.values(layers).some(l=>!l.ctx))return;
    fitCanvas(preview,pw,ph);
    for(const l of Object.values(layers))if(fitCanvas(l.canvas,pw,ph)){l.key="";l.count=0;}
    const project=projectFor(w,h,yaw,pitch),cameraKey=[w,h,dpr,yaw,pitch,isCube()].join(":");
    const setup=c=>{c.setTransform(dpr,0,0,dpr,0,0);c.lineCap="round";c.lineJoin="round";};
    const clear=c=>{setup(c);c.clearRect(0,0,w,h);};
    const xyz=(c,v,i,move)=>{const x=project.x(v[i],v[i+1],v[i+2]),y=project.y(v[i],v[i+1],v[i+2]);move?c.moveTo(x,y):c.lineTo(x,y);};
    const base=layers.base,bk=cameraKey+":"+opacity;
    if(base.key!==bk){
      base.key=bk;const c=base.ctx;clear(c);
      if(!isCube()&&opacity>0){
        const polys=facesT.map(f=>{const p=f.p.map(project.p);return {p,z:p.reduce((a,b)=>a+b[2],0)/4,light:f.light};}).sort((a,b)=>a.z-b.z);
        for(const {p,light} of polys){
          c.fillStyle="rgba("+Math.round(102*light)+","+Math.round(138*light)+","+Math.round(176*light)+","+opacity*.8+")";
          c.beginPath();p.forEach((v,i)=>i?c.lineTo(v[0],v[1]):c.moveTo(v[0],v[1]));c.closePath();c.fill();
        }
      }
      c.strokeStyle="rgba(113,135,157,.26)";c.lineWidth=.65;c.beginPath();
      for(const p of isCube()?gridC:gridT)p.forEach((v,i)=>{const a=project.p(v);i?c.lineTo(a[0],a[1]):c.moveTo(a[0],a[1]);});
      c.stroke();
    }
    const tr=layers.trace,tk=cameraKey+":"+planKey;
    if(tr.key!==tk||frame.count<tr.count){tr.key=tk;tr.count=0;clear(tr.ctx);}
    if(frame.count>tr.count){
      const c=tr.ctx,v=plan.vertices;setup(c);c.strokeStyle=orbitColor;c.lineWidth=1.45;c.beginPath();
      if(plan.cubeMode){for(let i=tr.count;i<frame.count;i+=2){xyz(c,v,3*i,true);xyz(c,v,3*i+3,false);}}
      else{const start=Math.max(0,tr.count-1);for(let i=start;i<frame.count;i++)xyz(c,v,3*i,i===start);}
      c.stroke();tr.count=frame.count;
    }
    const dp=layers.dots,dk=tk+":"+n;
    if(dp.key!==dk){
      dp.key=dk;const c=dp.ctx;clear(c);
      for(let l=0;l<3;l++){
        const v=samples.groups[l],end=letterCount(samples,n,l)*3,rad=n>1000?1.05:2.1;c.fillStyle=colors[l];
        if(n>1000){for(let i=0;i<end;i+=3)c.fillRect(project.x(v[i],v[i+1],v[i+2])-rad,project.y(v[i],v[i+1],v[i+2])-rad,2*rad,2*rad);}
        else{c.beginPath();for(let i=0;i<end;i+=3){const x=project.x(v[i],v[i+1],v[i+2]),y=project.y(v[i],v[i+1],v[i+2]);c.moveTo(x+rad,y);c.arc(x,y,rad,0,TAU);}c.fill();}
      }
    }
    clear(ctx);ctx.drawImage(base.canvas,0,0,w,h);ctx.drawImage(tr.canvas,0,0,w,h);
    if(frame.visible){ctx.strokeStyle=orbitColor;ctx.lineWidth=1.45;ctx.beginPath();xyz(ctx,frame.tail,0,true);xyz(ctx,frame.tail,3,false);ctx.stroke();}
    ctx.drawImage(dp.canvas,0,0,w,h);
    const a=project.p(frame.head);ctx.fillStyle="#F6C84B";ctx.strokeStyle="#634C12";ctx.lineWidth=1;
    ctx.beginPath();ctx.arc(a[0],a[1],4.2,0,TAU);ctx.fill();ctx.stroke();
    preview.hidden=false;webgl.hidden=true;if(poster)poster.hidden=true;
  }
  let readoutKey="";
  function render(){
    if(!viewport.w||!viewport.h)return;
    plans();const n=count(),f=traceFrame(plan,time,tail);
    drawFlat(n);
    if(T){try{drawThree(f,n);}catch{useFallback();fallback(f,n);}}
    else fallback(f,n);
    const k=key+":"+form+":"+time.toFixed(3);
    if(k!==readoutKey){readoutKey=k;const v=time.toFixed(1);
      if($("time-value").textContent!==v)$("time-value").textContent=v;
      const q=position(time,direction());$("coord").textContent="t = "+v+"  |  ("+q.map(v=>v.toFixed(5)).slice(0,isCube()?3:2).join(", ")+")";
    }
  }
  function stop(){
    playing=false;last=null;$("play").textContent="▶ Play";$("play").setAttribute("aria-pressed","false");
  }
  const queue=createRafQueue(fn=>requestAnimationFrame(fn),id=>cancelAnimationFrame(id),now=>{
    if(playing){
      if(last!==null)time=Math.min(MAX_TIME,time+5*Math.min(Math.max(0,(now-last)/1000),.1));
      last=now;
      const v=time.toFixed(1);if($("time").value!==v)$("time").value=v;
      if(time>=MAX_TIME)stop();
    }
    render();if(playing)queue.schedule();
  });
  function measure(){
    const w=stage.clientWidth,h=stage.clientHeight,dpr=Math.min(window.devicePixelRatio||1,1.5);
    if(w!==viewport.w||h!==viewport.h||dpr!==viewport.dpr){viewport={w,h,dpr};queue.schedule();}
  }
  function configure(){
    key=$("model").value;form=$("form").value;
    if(key==="fib"){form="torus";$("form").value=form;}
    $("form").disabled=key==="fib";$("cloud-label").hidden=key==="fib";$("legend").hidden=key==="fib";
    $("geometry-title").textContent=isCube()?"3-torus fundamental cube":"Embedded two-torus";
    $("flat-title").textContent=isCube()?"Rauzy return section":"Identified unit square";
    $("opacity").disabled=isCube();
    $("frequencies").textContent=(key==="fib"?"u ≈ (":"f ≈ (")+direction().map(v=>Math.abs(v).toFixed(8)).join(", ")+")";
    if(key==="fib"){$("equation").textContent="γ(t) = t(φ,1)/(φ²+1) mod ℤ²";$("detail").textContent="Actual continuous translation leaf; φ = (1+√5)/2.";}
    else if(isCube()){$("equation").textContent="γ(s) = −s f mod ℤ³";$("detail").textContent="Cube faces are identified; return section records integer s. Orientation reversed from the positive flow.";}
    else{$("equation").textContent="q(s) = −s(f₀,f₁) mod ℤ²";$("detail").textContent="Curve = display interpolation; colored integer-time points = actual Rauzy return map. Not the full ternary flow.";}
    queue.schedule();
  }
  on($("play"),"click",()=>{
    if(playing){stop();queue.clear();queue.schedule();return;}
    if(time>=MAX_TIME){time=0;$("time").value=0;}
    playing=true;last=null;$("play").textContent="❚❚ Pause";$("play").setAttribute("aria-pressed","true");queue.schedule();
  });
  on($("zero"),"click",()=>{stop();time=0;$("time").value=0;queue.schedule();});
  on($("time"),"input",e=>{time=clamp(+e.target.value,0,MAX_TIME);last=null;queue.schedule();});
  on($("opacity"),"input",e=>{opacity=+e.target.value/100;queue.schedule();});
  on($("model"),"change",configure);on($("form"),"change",configure);on($("cloud"),"change",()=>queue.schedule());
  function rotate(v){yaw=((yaw+v+Math.PI)%TAU+TAU)%TAU-Math.PI;$("angle").value=Math.round(yaw*180/Math.PI);queue.schedule();}
  on($("angle"),"input",e=>{yaw=+e.target.value*Math.PI/180;queue.schedule();});
  on($("tilt"),"input",e=>{pitch=+e.target.value*Math.PI/180;queue.schedule();});
  on($("left"),"click",()=>rotate(-Math.PI/12));on($("right"),"click",()=>rotate(Math.PI/12));
  on($("reset-view"),"click",()=>{pitch=.54;yaw=42*Math.PI/180;$("angle").value=42;$("tilt").value=31;queue.schedule();});
  // Touch: keep vertical scrolling native. Start rotation only after a
  // deliberate horizontal gesture, not every tiny pointer movement.
  on(stage,"pointerdown",e=>{
    if(e.button!==0)return;
    drag={x:e.clientX,y:e.clientY,id:e.pointerId,touch:e.pointerType==="touch",axis:e.pointerType==="touch"?null:"both"};
    if(!drag.touch)stage.setPointerCapture?.(e.pointerId);
  });
  on(stage,"pointermove",e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(drag.touch&&!drag.axis){
      if(Math.max(Math.abs(dx),Math.abs(dy))<7)return;
      if(Math.abs(dy)>Math.abs(dx)){drag=null;return;}
      drag.axis="horizontal";stage.setPointerCapture?.(e.pointerId);
    }
    drag.x=e.clientX;drag.y=e.clientY;
    if(!drag.touch){pitch=clamp(pitch-dy*.006,-1.22,1.22);$("tilt").value=Math.round(pitch*180/Math.PI);}
    rotate(dx*.008);
  });
  for(const event of ["pointerup","pointercancel","pointerleave"])on(stage,event,()=>{drag=null;});
  const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(measure):null;observer?.observe(stage);
  const visible=typeof IntersectionObserver!=="undefined"?new IntersectionObserver(entries=>{
    if(entries.some(e=>!e.isIntersecting)&&playing){stop();queue.clear();queue.schedule();}
  },{threshold:0}):null;visible?.observe(stage);
  on(window,"resize",measure);
  on(document,"visibilitychange",()=>{if(document.hidden){stop();queue.clear();}else queue.schedule();});
  function dispose(){
    if(disposed)return;disposed=true;stop();queue.dispose();abort.abort();observer?.disconnect();visible?.disconnect();releaseThree();delete root.dataset.ready;
  }
  on(window,"pagehide",dispose,{once:true});
  axes();measure();configure();
  async function loadThree(){
    try{const H=await import("three");if(disposed)return;initThree(H);threeState="ready";}catch{threeState="fallback";}
    if(!disposed){engine();queue.schedule();}
  }
  async function loadD3(){
    try{d3=await import("d3");if(disposed)return;axes();d3State="ready";}catch{d3=null;d3State="fallback";}
    if(!disposed){engine();queue.schedule();}
  }
  loadThree();loadD3();
  return dispose;
}
