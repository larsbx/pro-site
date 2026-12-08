// The Three scene has a bounded, lazy cache (four T² models + three cubes).
// Only draw ranges, a six-float tail, transforms and opacity change on frames.
import {R,r} from "./torus-math.mjs";
import {colors,orbitColor,gridVertices} from "./torus-scene.mjs";

function defaultRenderer(H){
  const canvas=document.createElement("canvas");
  const context=canvas.getContext("webgl2",{alpha:true,antialias:true,depth:true});
  if(!context)throw Error("WebGL2 unavailable");
  return new H.WebGLRenderer({canvas,context,alpha:true,antialias:true});
}
export function createThreeView(H,container,onLost,{makeRenderer=defaultRenderer}={}){
  const renderer=makeRenderer(H),scene=new H.Scene(),camera=new H.OrthographicCamera(-3,3,3,-3,.1,100);
  renderer.setClearColor(0x000000,0);
  scene.add(new H.HemisphereLight(0xffffff,0x7d879b,2.0));
  const light=new H.DirectionalLight(0xffffff,2.1);light.position.set(3,6,4);scene.add(light);
  const baseCache=new Map(),modelCache=new Map();
  const tailGeo=new H.BufferGeometry(),tailAttr=new H.BufferAttribute(new Float32Array(6),3);
  tailAttr.setUsage(H.DynamicDrawUsage);tailGeo.setAttribute("position",tailAttr);
  const curveMaterial=()=>new H.LineBasicMaterial({color:orbitColor,transparent:true,opacity:.95,depthWrite:false});
  const tail=new H.Line(tailGeo,curveMaterial());tail.frustumCulled=false;tail.renderOrder=2;tail.visible=false;
  const head=new H.Mesh(new H.SphereGeometry(.052,12,8),new H.MeshBasicMaterial({color:0xf6c84b,transparent:true,depthTest:false,depthWrite:false}));
  head.frustumCulled=false;head.renderOrder=4;
  scene.add(tail,head);

  function baseFor(cubeMode){
    if(baseCache.has(cubeMode))return baseCache.get(cubeMode);
    const group=new H.Group();group.visible=false;let mesh=null;
    if(!cubeMode){
      const geo=new H.TorusGeometry(R,r,32,96);geo.rotateX(Math.PI/2);
      mesh=new H.Mesh(geo,new H.MeshPhongMaterial({color:0x8093ab,transparent:true,opacity:.29,side:H.DoubleSide,depthWrite:false}));
      mesh.renderOrder=0;group.add(mesh);
    }
    const g=new H.BufferGeometry();g.setAttribute("position",new H.BufferAttribute(gridVertices(cubeMode),3));
    const wire=new H.LineSegments(g,new H.LineBasicMaterial({color:0x748397,transparent:true,opacity:.23,depthWrite:false}));
    wire.renderOrder=1;group.add(wire);scene.add(group);
    const record={group,mesh,wire};baseCache.set(cubeMode,record);return record;
  }
  function modelFor(plan){
    if(modelCache.has(plan))return modelCache.get(plan);
    const group=new H.Group();group.visible=false;
    const geo=new H.BufferGeometry();geo.setAttribute("position",new H.BufferAttribute(plan.trace.vertices,3));geo.setDrawRange(0,0);
    const Curve=plan.trace.cubeMode?H.LineSegments:H.Line;
    const trace=new Curve(geo,curveMaterial());trace.frustumCulled=false;trace.renderOrder=2;group.add(trace);
    let points=null;
    if(plan.samples.n){
      const g=new H.BufferGeometry(),rgb=new Float32Array(3*plan.samples.n),palette=colors.map(c=>new H.Color(c));
      for(let i=0;i<plan.samples.n;i++)palette[plan.samples.word[i]].toArray(rgb,i*3);
      g.setAttribute("position",new H.BufferAttribute(plan.samples.positions,3));g.setAttribute("color",new H.BufferAttribute(rgb,3));g.setDrawRange(0,0);
      points=new H.Points(g,new H.PointsMaterial({vertexColors:true,size:4.4,sizeAttenuation:false,transparent:true,opacity:.87,depthWrite:false}));
      points.frustumCulled=false;points.renderOrder=3;group.add(points);
    }
    scene.add(group);
    const record={group,trace,points,time:NaN,n:-1};modelCache.set(plan,record);return record;
  }
  let activeBase=null,activeModel=null,viewKey="",cameraKey="",lastTime=NaN,disposed=false;
  const contextLost=e=>{e.preventDefault();if(!disposed)onLost();};
  renderer.domElement.addEventListener("webglcontextlost",contextLost);
  container.replaceChildren(renderer.domElement);
  function draw(plan,frame,viewport,view,opacity){
    if(disposed)return;
    const base=baseFor(plan.trace.cubeMode),model=modelFor(plan);
    const modelChanged=activeModel!==model;
    if(activeBase!==base){if(activeBase)activeBase.group.visible=false;base.group.visible=true;activeBase=base;}
    if(modelChanged){if(activeModel)activeModel.group.visible=false;model.group.visible=true;activeModel=model;}
    const {w,h,dpr}=viewport,vk=w+":"+h+":"+dpr;
    if(vk!==viewKey){
      // Unlike setPixelRatio + setSize, this updates size and DPR in one call.
      renderer.setDrawingBufferSize(w,h,dpr);viewKey=vk;cameraKey="";
    }
    const ck=view.yaw+":"+view.pitch+":"+view.zoom;
    if(ck!==cameraKey){
      const a=w/h,v=2.64*Math.max(1,1/a)/view.zoom;
      camera.left=-v*a;camera.right=v*a;camera.top=v;camera.bottom=-v;
      camera.position.set(8*Math.cos(view.pitch)*Math.cos(view.yaw),8*Math.sin(view.pitch),8*Math.cos(view.pitch)*Math.sin(view.yaw));
      camera.lookAt(0,0,0);camera.updateProjectionMatrix();cameraKey=ck;
    }
    if(base.mesh)base.mesh.material.opacity=opacity;
    if(model.time!==frame.time){model.trace.geometry.setDrawRange(0,frame.trace.count);model.time=frame.time;}
    if(modelChanged||lastTime!==frame.time){
      tail.visible=frame.trace.visible;
      if(tail.visible){tailAttr.array.set(frame.trace.tail);tailAttr.needsUpdate=true;}
      head.position.set(...frame.trace.head);lastTime=frame.time;
    }
    if(model.points&&model.n!==frame.sampleCount){
      model.n=frame.sampleCount;model.points.geometry.setDrawRange(0,model.n);
      model.points.material.size=model.n>1000?2.1:4.4;
    }
    renderer.render(scene,camera);
    container.hidden=false;
  }
  function dispose(){
    if(disposed)return;disposed=true;
    renderer.domElement.removeEventListener("webglcontextlost",contextLost);
    scene.traverse(o=>{o.geometry?.dispose();if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();});
    renderer.dispose();renderer.forceContextLoss?.();
    baseCache.clear();modelCache.clear();container.replaceChildren();container.hidden=true;
  }
  // Inspection is for the deterministic lifecycle check, not for the UI.
  return {draw,dispose,inspect:()=>({base:activeBase,model:activeModel,tail,head,modelCount:modelCache.size,baseCount:baseCache.size})};
}
