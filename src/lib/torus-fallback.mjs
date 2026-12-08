import {TAU} from "./torus-math.mjs";
import {cameraProjection} from "./torus-camera.mjs";
import {colors,orbitColor,gridT,gridC,facesT} from "./torus-scene.mjs";

// Dense fallback clouds retain every sample, without thousands of Canvas
// draw calls on camera sweeps. This is a raster display, not a new sample set.
const rgb=colors.map(c=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)]);
export function paintDensePoints(image,samples,project,dpr){
  const {width,height,data}=image,{n,word,positions}=samples;
  data.fill(0);const side=Math.max(1,Math.round(2.1*dpr));
  for(let i=0;i<n;i++){
    const j=3*i,x=project.x(positions[j],positions[j+1],positions[j+2])*dpr,y=project.y(positions[j],positions[j+1],positions[j+2])*dpr;
    const x0=Math.round(x-side/2),y0=Math.round(y-side/2),color=rgb[word[i]];
    for(let py=Math.max(0,y0);py<Math.min(height,y0+side);py++)for(let px=Math.max(0,x0);px<Math.min(width,x0+side);px++){
      const k=4*(py*width+px);data[k]=color[0];data[k+1]=color[1];data[k+2]=color[2];data[k+3]=255;
    }
  }
}
export function createCanvasView(root){
  const $=id=>root.querySelector("#psc-"+id),container=$("fallback");
  const layers=["base","curve","points","preview"].map(id=>{
    const canvas=$(id),ctx=canvas.getContext("2d");
    if(!ctx)throw Error("Canvas context unavailable");
    return {canvas,ctx,key:"",count:0};
  });
  const [base,tr,dp,overlay]=layers;
  let resizeKey="",projectKey="",projection=null,lastOverlayKey="",lastPlan=null,denseImage=null;
  const fit=(canvas,w,h)=>{if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;};
  function draw(plan,frame,viewport,view,opacity){
    const {w,h,dpr}=viewport,resize=w+":"+h+":"+dpr;
    if(resizeKey!==resize){
      resizeKey=resize;denseImage=null;for(const l of layers){fit(l.canvas,Math.round(w*dpr),Math.round(h*dpr));l.key="";l.count=0;}
    }
    const cubeMode=plan.trace.cubeMode,ck=[resize,view.yaw,view.pitch,view.zoom,cubeMode].join(":");
    if(projectKey!==ck){projection=cameraProjection(w,h,view);projectKey=ck;}
    const project=projection,planChanged=plan!==lastPlan;
    if(planChanged){tr.key=dp.key="";tr.count=dp.count=0;lastOverlayKey="";lastPlan=plan;}
    const setup=c=>{c.setTransform(dpr,0,0,dpr,0,0);c.lineCap="round";c.lineJoin="round";};
    const clear=c=>{setup(c);c.clearRect(0,0,w,h);};
    const xyz=(c,v,i,move)=>{const x=project.x(v[i],v[i+1],v[i+2]),y=project.y(v[i],v[i+1],v[i+2]);move?c.moveTo(x,y):c.lineTo(x,y);};
    const bk=ck+":"+opacity;
    if(base.key!==bk){
      base.key=bk;const c=base.ctx;clear(c);
      if(!cubeMode&&opacity>0){
        const polys=facesT.map(f=>{const p=f.p.map(project.p);return {p,z:p.reduce((a,b)=>a+b[2],0)/4,light:f.light};}).sort((a,b)=>a.z-b.z);
        for(const {p,light} of polys){
          c.fillStyle="rgba("+Math.round(102*light)+","+Math.round(138*light)+","+Math.round(176*light)+","+opacity*.8+")";
          c.beginPath();p.forEach((v,i)=>i?c.lineTo(v[0],v[1]):c.moveTo(v[0],v[1]));c.closePath();c.fill();
        }
      }
      c.strokeStyle="rgba(113,135,157,.26)";c.lineWidth=.65;c.beginPath();
      for(const p of cubeMode?gridC:gridT)p.forEach((v,i)=>{const a=project.p(v);i?c.lineTo(a[0],a[1]):c.moveTo(a[0],a[1]);});
      c.stroke();
    }
    const f=frame.trace,n=frame.sampleCount;
    if(tr.key!==ck||f.count<tr.count){tr.key=ck;tr.count=0;clear(tr.ctx);}
    if(f.count>tr.count){
      const c=tr.ctx,v=plan.trace.vertices;setup(c);c.strokeStyle=orbitColor;c.lineWidth=1.45;c.beginPath();
      if(cubeMode){for(let i=tr.count;i<f.count;i+=2){xyz(c,v,3*i,true);xyz(c,v,3*i+3,false);}}
      else{const start=Math.max(0,tr.count-1);for(let i=start;i<f.count;i++)xyz(c,v,3*i,i===start);}
      c.stroke();tr.count=f.count;
    }
    const dk=ck+":"+Number(frame.cloud);
    if(dp.key!==dk||n<dp.count){dp.key=dk;dp.count=0;clear(dp.ctx);}
    if(n>dp.count){
      const c=dp.ctx;setup(c);
      if(frame.cloud&&n>1000){
        denseImage??=c.createImageData(dp.canvas.width,dp.canvas.height);
        paintDensePoints(denseImage,plan.samples,project,dpr);c.putImageData(denseImage,0,0);
      }else{
        // In chronological order, so a direct scrub and incremental reveal
        // have identical overdraw even where two small points overlap.
        const v=plan.samples.positions;
        for(let i=dp.count;i<n;i++){
          const j=3*i,x=project.x(v[j],v[j+1],v[j+2]),y=project.y(v[j],v[j+1],v[j+2]);
          c.fillStyle=colors[plan.samples.word[i]];c.beginPath();c.arc(x,y,2.1,0,TAU);c.fill();
        }
      }
      dp.count=n;
    }
    const ok=ck+":"+frame.time;
    if(lastOverlayKey!==ok){
      const c=overlay.ctx;clear(c);
      if(f.visible){c.strokeStyle=orbitColor;c.lineWidth=1.45;c.beginPath();xyz(c,f.tail,0,true);xyz(c,f.tail,3,false);c.stroke();}
      // Head is a separate position marker, never a sample or a curve segment.
      const a=project.p(f.head);c.fillStyle="#F6C84B";c.strokeStyle="#634C12";c.lineWidth=1;
      c.beginPath();c.arc(a[0],a[1],4.2,0,TAU);c.fill();c.stroke();lastOverlayKey=ok;
    }
    container.hidden=false;
  }
  return {draw,dispose(){container.hidden=true;for(const l of layers){l.canvas.width=1;l.canvas.height=1;}}};
}
