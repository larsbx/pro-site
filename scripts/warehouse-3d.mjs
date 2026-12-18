// Progressive 3D layer for the warehouse exposition. The SVG player stays the source of every
// frame, description and control; for frames carrying a `model`, this draws the same state in
// three.js and hides the SVG. Without WebGL, or on any error, the SVG simply stays.
import {AmbientLight,BoxGeometry,Color,DirectionalLight,Group,HemisphereLight,InstancedMesh,
  MeshStandardMaterial,Object3D,PerspectiveCamera,Scene,Vector3,WebGLRenderer} from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {build,frame,replayTick,COLOURS} from './warehouse-3d-model.mjs';

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const finePointer=matchMedia('(pointer: fine)');
const TICKS_PER_SECOND=6, TWEEN_MS=900, ROBOT=[.92,.75,.92];
const box=new BoxGeometry(1,1,1); box.translate(0,.5,0);           // unit box standing on y = 0
const surface=new MeshStandardMaterial({roughness:.78,metalness:.04});  // colour comes per instance
const glass=new MeshStandardMaterial({roughness:.6,metalness:.02,transparent:true,opacity:.5,depthWrite:false});
const dummy=new Object3D(), tint=new Color();

/** One instanced mesh; place(item) returns [x, y, z, sx, sy, sz, colour key]. */
function instanced(items,place,material=surface){
  const mesh=new InstancedMesh(box,material,Math.max(1,items.length));
  mesh.count=items.length;
  items.forEach((it,i)=>{const [x,y,z,sx,sy,sz,c]=place(it);dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);
    dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,tint.set(COLOURS[c]));});
  return mesh;
}

let replays=null;                                                   // fetched once, shared by figures
const loadReplays=src=>replays??=fetch(src).then(r=>r.ok?r.json():null).catch(()=>null);

function view(figure,src){
  const stage=figure.querySelector('.psc-stage'), svg=stage?.querySelector('svg');
  if(!stage||!svg)return;
  const host=document.createElement('div');
  host.className='wh3d';host.hidden=true;
  host.setAttribute('aria-hidden','true');
  const canvas=document.createElement('canvas');
  const labels=document.createElement('div');labels.className='wh3d-labels';
  const motion=document.createElement('button');
  motion.type='button';motion.className='wh3d-motion psc-control';motion.hidden=true;
  motion.removeAttribute('aria-hidden');
  host.append(canvas,labels);
  stage.append(host);
  let renderer;
  try{renderer=new WebGLRenderer({canvas,antialias:true,alpha:true});}
  catch{host.remove();return;}                       // no WebGL: the SVG stays
  renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));
  const scene=new Scene(), camera=new PerspectiveCamera(32,2.4,.1,500);
  scene.add(new HemisphereLight(0xffffff,0x445044,1.6),new AmbientLight(0xffffff,.35));
  const sun=new DirectionalLight(0xffffff,2.1);sun.position.set(-30,60,40);scene.add(sun);
  const controls=finePointer.matches?new OrbitControls(camera,canvas):null;
  if(controls){controls.enableDamping=true;controls.maxPolarAngle=Math.PI*.46;controls.minDistance=4;controls.maxDistance=220;}
  let world=null, robots=null, run=null, model=null, playing=!reduced.matches, t0=performance.now(), tween=null, visible=false, key='', framed='';

  function fit(b){
    // Back the camera off along its direction until every corner of the floor projects inside the view.
    const {target,direction,corners}=frame(b,{elevation:b.height>2?1.12:1.0});
    const t=new Vector3(...target), dir=new Vector3(...direction), p=new Vector3();
    const fits=d=>{camera.position.copy(t).addScaledVector(dir,d);camera.lookAt(t);camera.updateMatrixWorld();
      return corners.every(c=>{p.set(...c).project(camera);return Math.abs(p.x)<.94&&Math.abs(p.y)<.9;});};
    let lo=1, hi=400;
    for(let i=0;i<30;i++){const mid=(lo+hi)/2;fits(mid)?hi=mid:lo=mid;}
    fits(hi);
    if(controls){controls.target.copy(t);controls.update();}
  }
  function rebuild(m){
    const g=build(m), group=new Group(), b=g.bounds;
    const crate=([x,y,z,h,sx,sz,c])=>[x,y,z,sx,h,sz,c];
    group.add(instanced(g.crates.filter(c=>c[6]!=='rack'),crate));
    group.add(instanced(g.crates.filter(c=>c[6]==='rack'),crate,glass));
    group.add(instanced(g.tiles,([x,z,c,sx,sz,h])=>[x,0,z,sx,h,sz,c]));
    const plates=m.type==='compare'?[[b.x0,m.floors.racks[0].length],[g.offset.grid,m.floors.grid[0].length]]:[[b.x0,b.x1-b.x0]];
    group.add(instanced(plates,([x,w])=>[x+w/2-.5,-.08,-(b.y1-1)/2,w+.6,.08,b.y1-b.y0+.6,'base']));
    robots=null;
    if(g.robots){
      robots=instanced(g.robots,([x,y,z,s])=>[x,y+.02,z,...ROBOT,s]);
      group.add(robots);
    }
    return {group,g};
  }
  function placeRobots(list){
    if(!robots)return;
    list.forEach(([x,y,z,s],i)=>{dummy.position.set(x,y+.02,z);dummy.scale.set(...ROBOT);dummy.updateMatrix();
      robots.setMatrixAt(i,dummy.matrix);robots.setColorAt(i,tint.set(COLOURS[s]));});
    robots.count=list.length;robots.instanceMatrix.needsUpdate=true;if(robots.instanceColor)robots.instanceColor.needsUpdate=true;
  }
  function robotsAt(time){
    const g=world.g, frames=run, W=model.floors.racks[0].length;
    if(!frames)return g.robots;
    const ticks=frames.racks.state.length, t=Math.floor(time)%ticks, u=time-Math.floor(time), t2=(t+1)%ticks;
    return ['racks','grid'].flatMap(side=>{
      const a=replayTick(frames[side],t,W), b=replayTick(frames[side],t2,W);
      return a.map(([x,y,s],i)=>{const [x2,y2]=b[i], near=Math.abs(x2-x)+Math.abs(y2-y)<=1;
        return [(near?x+(x2-x)*u:x)+g.offset[side],g.top[side],-(near?y+(y2-y)*u:y),s];});
    });
  }
  function labelsFor(m){
    labels.replaceChildren(...(m.labels??[]).map((text,i)=>{const s=document.createElement('span');
      s.textContent=text;s.style.left=i?'60%':'6%';return s;}));
  }
  function show(frame,animate){
    const m=frame?.model;
    host.hidden=!m;svg.style.display=m?'none':'';
    if(m?.replay&&!motion.isConnected)stage.after(motion);           // only figures that replay robots
    motion.hidden=!(m?.replay);
    if(!m)return;
    const next=JSON.stringify([m.type,m.k,m.height,m.rows,m.ring,m.tiles?.length,m.replay]);
    if(next===key)return;
    const before=model;
    key=next;model=m;
    if(world){scene.remove(world.group);world.group.traverse(o=>{if(o.geometry&&o.geometry!==box)o.geometry.dispose();});}
    world=rebuild(m);scene.add(world.group);
    labelsFor(m);
    const bounds=JSON.stringify(world.g.bounds);
    if(bounds!==framed){framed=bounds;fit(world.g.bounds);}
    // Stacks grow or shrink from the previous height instead of jumping.
    tween=animate&&!reduced.matches&&before?.type==='compare'&&m.type==='compare'&&before.height!==m.height?
      {from:before.height/m.height,start:performance.now()}:null;
    run=null;
    if(m.replay)loadReplays(src).then(r=>{if(model===m&&r?.[m.replay]){run=r[m.replay];t0=performance.now();kick();}});
    placeRobots(world.g.robots??[]);
    resize();draw();
  }
  function resize(){
    const w=host.clientWidth||stage.clientWidth, h=Math.round(w/2.4);
    if(canvas.width!==Math.round(w*renderer.getPixelRatio())){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  }
  function draw(now=performance.now()){
    if(!world)return;
    let busy=false;
    if(tween){const p=Math.min(1,(now-tween.start)/TWEEN_MS), s=tween.from+(1-tween.from)*(1-(1-p)**3);
      for(const mesh of world.group.children.slice(0,2))mesh.scale.y=s;
      busy=p<1;if(!busy){tween=null;for(const mesh of world.group.children.slice(0,2))mesh.scale.y=1;}}
    if(run&&playing){placeRobots(robotsAt((now-t0)/1000*TICKS_PER_SECOND));busy=true;}
    if(controls)busy=controls.update()||busy;
    renderer.render(scene,camera);
    return busy;
  }
  let queued=false;
  const kick=()=>{if(!queued&&visible&&!host.hidden){queued=true;requestAnimationFrame(loop);}};
  function loop(now){queued=false;if(draw(now))kick();}
  controls?.addEventListener('change',kick);controls?.addEventListener('start',kick);
  motion.textContent=playing?'Pause robots':'Play robots';
  motion.setAttribute('aria-label',motion.textContent+' in the 3D view');
  motion.addEventListener('click',()=>{playing=!playing;motion.textContent=playing?'Pause robots':'Play robots';
    motion.setAttribute('aria-label',motion.textContent+' in the 3D view');if(playing){t0=performance.now();kick();}});
  reduced.addEventListener?.('change',()=>{if(reduced.matches){playing=false;motion.textContent='Play robots';}});
  // Draw only while on screen; without the observers, always draw.
  if(typeof IntersectionObserver==='function')new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible){resize();kick();}}).observe(host);
  else visible=true;
  if(typeof ResizeObserver==='function')new ResizeObserver(()=>{if(!host.hidden){resize();draw();}}).observe(stage);
  else addEventListener('resize',()=>{if(!host.hidden){resize();draw();}});
  figure.addEventListener('psc:frame',e=>{try{show(e.detail.frame,e.detail.animate);kick();}
    catch(error){console.error('Warehouse 3D view unavailable:',error);host.hidden=true;svg.style.display='';}});
  try{show(figure.pscFrame,false);}catch(error){console.error('Warehouse 3D view unavailable:',error);host.remove();svg.style.display='';}
}

const src=document.currentScript?.dataset.replays||'../data/warehouse-robots.json';
for(const figure of document.querySelectorAll('figure[data-psc-animation^="wh-"]'))view(figure,src);
