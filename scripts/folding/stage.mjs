// The paper view of the workbook: three.js playback of the kernel's states and
// motions, bundled into the classic script assets/folding-3d.js. All geometry
// arrives computed; this file only turns, lerps, lights and frames it.
import {WebGLRenderer,Scene,PerspectiveCamera,HemisphereLight,DirectionalLight,AmbientLight,Mesh,Group,PlaneGeometry,BufferGeometry,BufferAttribute,
  LineSegments,LineBasicMaterial,MeshStandardMaterial,FrontSide,BackSide,PCFSoftShadowMap,Vector3,Color} from 'three';
import {grain,mat} from '../fold3d-paper.mjs';
import {ease,lerp,pose} from './motion.mjs';

// The paper rests this far above the mat, so the two never share a depth.
const LIFT=.012;
const TONE={front:'#f2c935',back:'#fbf7ec'};

export function mount(stage,spec){
  const probe=document.createElement('canvas');
  if(!(probe.getContext('webgl2')||probe.getContext('webgl')))throw Error('WebGL unavailable');
  const root=document.createElement('div');root.className='fold3d fold3d-wide';
  const view=document.createElement('div');view.className='fold3d-view';root.append(view);stage.append(root);
  const renderer=new WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-hidden','true');view.append(renderer.domElement);
  const scene=new Scene();scene.background=new Color('#244b40');
  const camera=new PerspectiveCamera(26,1,.05,60);camera.up.set(0,0,1);
  scene.add(new HemisphereLight('#fffaf0','#5a6f63',1.05),new AmbientLight('#ffffff',.35));
  const sun=new DirectionalLight('#fff6e6',2.3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  sun.shadow.bias=-.0006;sun.shadow.normalBias=.012;sun.shadow.radius=4;scene.add(sun,sun.target);
  const sc=sun.shadow.camera;sc.left=sc.bottom=-2.4;sc.right=sc.top=2.4;sc.near=.5;sc.far=9;sc.updateProjectionMatrix();
  const table=new Mesh(new PlaneGeometry(20,20),new MeshStandardMaterial({map:mat(),roughness:.95}));
  table.receiveShadow=true;table.material.map.repeat.set(5,5);scene.add(table);
  const bump=grain(),paper=new Group();scene.add(paper);
  const sheen=(c,side)=>new MeshStandardMaterial({color:c,bumpMap:bump,bumpScale:.5,roughness:.88,side,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
  const front=sheen(TONE.front,FrontSide),back=sheen(TONE.back,BackSide),white=[sheen(TONE.back,FrontSide),sheen(TONE.front,BackSide)];
  const ink=new LineBasicMaterial({color:'#4b3c06',transparent:true,opacity:.85}),faint=new LineBasicMaterial({color:'#8a742a',transparent:true,opacity:.55});
  let current=null,index=-1,raf=0,W=1,H=1;
  function build(faces,{thick=.0015,plain=false,marks=[]}={}){
    for(const m of paper.children)m.geometry.dispose();paper.clear();
    const pos=[],uv=[],seg=[],low=Math.min(0,...faces.flatMap(f=>f.at.map(p=>p[2])));
    for(const f of faces){const h=LIFT-low+f.z*thick,P=f.at.map(p=>[p[0],p[1],p[2]+h]);
      for(let i=1;i<P.length-1;i++){pos.push(...P[0],...P[i],...P[i+1]);for(const q of [P[0],P[i],P[i+1]])uv.push(q[0]*3,q[1]*3);}
      P.forEach((p,i)=>{if(!f.soft||!f.soft.includes(i))seg.push(...p,...P[(i+1)%P.length]);});}
    const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(pos),3));g.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2));g.computeVertexNormals();
    for(const m of plain?white:[front,back]){const x=new Mesh(g,m);x.castShadow=x.receiveShadow=true;paper.add(x);}
    const lines=(xs,m)=>{if(!xs.length)return;const l=new BufferGeometry();l.setAttribute('position',new BufferAttribute(new Float32Array(xs),3));paper.add(new LineSegments(l,m));};
    lines(seg,ink);lines(marks.flatMap(m=>[m[0],m[1],m[2]+LIFT+.002-low+m[6]*thick,m[3],m[4],m[5]+LIFT+.002-low+m[6]*thick]),faint);
    root.dataset.faces=String(faces.length);
  }
  // A state is drawn standing on the mat: its lowest point is moved to height 0.
  const bounds=({box:[lo,hi]})=>{const low=Math.min(0,lo[2]);return [[lo[0],lo[1],lo[2]-low],[hi[0],hi[1],hi[2]-low]];};
  /** Frame a state: distance such that its box fills the view. */
  function aim(box,look){
    const [lo,hi]=box,c=new Vector3((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,(lo[2]+hi[2])/2),dir=new Vector3(...look).normalize();
    const right=new Vector3(0,0,1).cross(dir).normalize(),up=dir.clone().cross(right),half=[0,0];
    for(const x of [lo[0],hi[0]])for(const y of [lo[1],hi[1]])for(const z of [lo[2],hi[2]]){const d=new Vector3(x,y,z).sub(c);half[0]=Math.max(half[0],Math.abs(d.dot(right)));half[1]=Math.max(half[1],Math.abs(d.dot(up)));}
    const t=Math.tan(camera.fov*Math.PI/360),deep=Math.hypot(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])*.32;
    return {c,dir,d:Math.max(half[1]/t,half[0]/t/(W/H))*1.12+deep};
  }
  function look(a){camera.position.copy(a.c).addScaledVector(a.dir,a.d);camera.lookAt(a.c);
    sun.position.set(a.c.x-1.3,a.c.y-1,3.1+a.c.z);sun.target.position.copy(a.c);sun.target.updateMatrixWorld();}
  const thick=n=>Math.min(.0022,.05/Math.max(1,n));
  const rest=s=>{build(s.faces,{thick:s.solid?0:thick(s.depth||s.faces.length),plain:s.white,marks:s.marks});look(aim(bounds(s),s.eye));renderer.render(scene,camera);};
  function size(){W=Math.max(240,stage.clientWidth||480);H=Math.round(W*(W<540?.72:.56));renderer.setSize(W,H);camera.aspect=W/H;camera.updateProjectionMatrix();}
  function show(i,animate,forward=true){
    cancelAnimationFrame(raf);const to=spec.states[i],from=current,step=forward?to:spec.states[i+1];
    const segs=animate&&from&&Math.abs(i-index)===1?(step.motions||[]).map(m=>({m,back:!forward!==!!m.reverse})):[];
    index=i;current=to;delete root.dataset.moving;
    if(!segs.length){rest(to);return;}
    if(!forward)segs.reverse();
    const A=aim(bounds(from),from.eye),B=aim(bounds(to),to.eye),ms=segs.map(({m})=>m.kind==='mesh'?2600:m.kind==='bloom'?900:segs.length>4?620:segs.length>2?900:1250),all=ms.reduce((a,b)=>a+b,0);
    let t0=performance.now();root.dataset.moving='true';
    const tick=now=>{
      let t=now-t0,k=0;const g=ease(Math.min(1,t/all));
      while(k<segs.length&&t>=ms[k]){t-=ms[k];k++;}
      if(k>=segs.length){delete root.dataset.moving;rest(to);return;}
      const {m,back:rev}=segs[k],u=t/ms[k],f=m.kind==='bloom'||m.kind==='open'?null:pose(m,rev?1-u:u);
      if(f){const near=k===0?from:to;build(f,{thick:thick(f.length),plain:near.white});}
      else{const s=(m.kind==='bloom')===!back?to:from,c=[0,1].map(j=>(s.box[0][j]+s.box[1][j])/2),v=ease(back?1-u:u),r=(1-v)*.9;
        build(s.faces.map(x=>({...x,at:x.at.map(p=>{const X=(p[0]-c[0])*lerp(.35,1,v),Y=(p[1]-c[1])*lerp(.35,1,v);return [c[0]+X*Math.cos(r)-Y*Math.sin(r),c[1]+X*Math.sin(r)+Y*Math.cos(r),p[2]*v];})})),{thick:s.solid?0:thick(s.faces.length),plain:s.white});}
      look({c:A.c.clone().lerp(B.c,g),dir:A.dir.clone().lerp(B.dir,g).normalize(),d:lerp(A.d,B.d,g)});
      renderer.render(scene,camera);raf=requestAnimationFrame(tick);
    };
    raf=requestAnimationFrame(tick);
  }
  size();
  if(typeof ResizeObserver==='function')new ResizeObserver(()=>{const w=W;size();if(current&&w!==W&&!root.dataset.moving)rest(current);}).observe(stage);
  return {show,root};
}
if(typeof window!=='undefined')window.FoldingStage={mount};
