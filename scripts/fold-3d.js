// Three-dimensional stage for fold scenes, bundled with three.js into the
// classic script assets/fold-3d.js (works from file://, no external requests).
// The player mounts it over the exact SVG frames when WebGL is available; the
// SVG stays the fallback. Geometry lives in fold3d-geometry.mjs.
import {WebGLRenderer,Scene,PerspectiveCamera,HemisphereLight,DirectionalLight,AmbientLight,Mesh,Group,PlaneGeometry,BufferGeometry,BufferAttribute,
  MeshStandardMaterial,CanvasTexture,SRGBColorSpace,RepeatWrapping,FrontSide,BackSide,PCFSoftShadowMap,Vector3,Color} from 'three';
import {pieces,place,spin,side,covered,transition} from './fold3d-geometry.mjs';
import {pattern,creases as twistCreases,place3d,twistTransition,TWIST_BOX} from './twist-model.mjs';

const PAPER={front:'#f2c935',back:'#fbf7ec',crease:'rgba(70,48,0,.5)',shine:'rgba(255,255,250,.55)',pencil:'#23306f',accent:'#c8371b'};
// Deterministic fibres: the same paper every load.
const rng=seed=>()=>((seed=Math.imul(seed^seed>>>15,1|seed)+0x6d2b79f5|0)>>>0)/2**32;

function fibres(ctx,W,H,base,ink,seed){
  const r=rng(seed);ctx.fillStyle=base;ctx.fillRect(0,0,W,H);
  for(let i=0;i<W*H/90;i++){const x=r()*W,y=r()*H,a=r()*Math.PI,l=3+r()*14;
    ctx.strokeStyle=ink(r());ctx.lineWidth=.4+r()*.8;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);ctx.stroke();}
}
function canvas(W,H){const c=document.createElement('canvas');c.width=W;c.height=H;return c;}
function grain(){
  const c=canvas(256,256),g=c.getContext('2d'),img=g.createImageData(256,256),r=rng(7);
  for(let i=0;i<img.data.length;i+=4){const v=200+r()*55;img.data[i]=img.data[i+1]=img.data[i+2]=v;img.data[i+3]=255;}
  g.putImageData(img,0,0);fibres(g,256,256,'rgba(0,0,0,0)',k=>`rgba(${k<.5?90:255},${k<.5?90:255},${k<.5?90:255},.35)`,11);
  const t=new CanvasTexture(c);t.wrapS=t.wrapT=RepeatWrapping;t.repeat.set(3,3);return t;
}
function mat(){
  const c=canvas(1024,1024),g=c.getContext('2d');g.fillStyle='#2c5a4c';g.fillRect(0,0,1024,1024);
  for(let i=0;i<=32;i++){const p=i*32,major=i%4===0;g.strokeStyle=major?'rgba(225,240,230,.32)':'rgba(225,240,230,.13)';g.lineWidth=major?2:1;
    g.beginPath();g.moveTo(p,0);g.lineTo(p,1024);g.moveTo(0,p);g.lineTo(1024,p);g.stroke();}
  const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;t.wrapS=t.wrapT=RepeatWrapping;return t;
}

export function mount(stage,spec){
  const probe=document.createElement('canvas');
  if(!(probe.getContext('webgl2')||probe.getContext('webgl')))throw Error('WebGL unavailable');
  const root=document.createElement('div');root.className='fold3d';
  const view=document.createElement('div');view.className='fold3d-view';
  const overlay=document.createElement('div');overlay.className='fold3d-labels';overlay.setAttribute('aria-hidden','true');
  const panel=document.createElement('div');panel.className='fold3d-panel';panel.setAttribute('aria-hidden','true');
  const renderer=new WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-hidden','true');
  view.append(renderer.domElement,overlay);root.append(view,panel);stage.append(root);

  const scene=new Scene();scene.background=new Color('#244b40');
  const camera=new PerspectiveCamera(30,1,.05,60);camera.up.set(0,0,1);
  scene.add(new HemisphereLight('#fffaf0','#30483f',.85),new AmbientLight('#ffffff',.18));
  const sun=new DirectionalLight('#fff6e6',2.9);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  sun.shadow.bias=-.0004;sun.shadow.normalBias=.012;sun.shadow.radius=4;
  scene.add(sun,sun.target);
  const table=new Mesh(new PlaneGeometry(14,14),new MeshStandardMaterial({map:mat(),roughness:.95}));
  table.receiveShadow=true;table.material.map.repeat.set(3.5,3.5);scene.add(table);

  // Paper: one canvas per face, repainted only when its creases or marks change.
  const bump=grain();
  const faces={front:canvas(1024,1024),back:canvas(1024,1024)};
  const texture=c=>{const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t;};
  const tex={front:texture(faces.front),back:texture(faces.back)};
  const front=new MeshStandardMaterial({map:tex.front,bumpMap:bump,bumpScale:.6,roughness:.88,side:FrontSide});
  const back=new MeshStandardMaterial({map:tex.back,bumpMap:bump,bumpScale:.6,roughness:.9,side:BackSide});
  const paper=new Group();scene.add(paper);
  // A soft contact shadow where the sheet rests on the mat.
  const soft=canvas(256,256),sg=soft.getContext('2d');sg.filter='blur(14px)';sg.fillStyle='rgba(0,0,0,.55)';sg.fillRect(34,34,188,188);
  const contact=new Mesh(new PlaneGeometry(1,1),new MeshStandardMaterial({map:new CanvasTexture(soft),transparent:true,depthWrite:false,roughness:1}));
  contact.position.z=.0005;scene.add(contact);
  let painted='';
  const ground={};
  // Fibres are drawn once per face and size; a repaint only copies them and adds creases.
  const fibre=(name,W,H)=>{const key=name+W+'x'+H;if(!ground[key]){const c=canvas(W,H);
    fibres(c.getContext('2d'),W,H,PAPER[name],k=>name==='front'?`rgba(${k<.5?150:255},${k<.5?110:240},${k<.5?0:170},.18)`:`rgba(${k<.5?190:255},${k<.5?180:255},${k<.5?160:250},.3)`,name==='front'?3:5);ground[key]=c;}
    return ground[key];};
  function paint(s){
    const twist=s.kind==='twist',key=JSON.stringify(twist?[s.n,s.r,s.phi,s.beta]:[s.w,s.h,s.creases,s.marks]);if(key===painted)return;painted=key;
    // A twist is painted on a square covering TWIST_BOX; its creases come from the pattern.
    const sw=twist?2*TWIST_BOX:s.w,sh=twist?2*TWIST_BOX:s.h,o=twist?TWIST_BOX:0;
    const lines=twist?twistCreases(pattern(s)).map(c=>[...c.a,...c.b,c.kind==='pleat-back'?1:0]):s.creases,marks=twist?[]:s.marks;
    for(const [name,face] of Object.entries(faces)){
      const W=1024,H=Math.round(1024*sh/sw);
      // A texture cannot change size in place: a new shape gets a new texture.
      if(face.width!==W||face.height!==H){face.width=W;face.height=H;tex[name].dispose();tex[name]=texture(face);(name==='front'?front:back).map=tex[name];}
      const g=face.getContext('2d');
      g.drawImage(fibre(name,W,H),0,0);
      const P=([x,y])=>[(x+o)/sw*W,H-(y+o)/sh*H];
      for(const c of lines){const [a,b]=[P([c[0],c[1]]),P([c[2],c[3]])],n=[b[1]-a[1],a[0]-b[0]],l=Math.hypot(...n),o=[n[0]/l*2.6,n[1]/l*2.6];
        // Twist creases carry their mountain (dark) or valley (red, dashed) assignment, as in the drawn frames.
        g.lineCap='round';g.setLineDash(twist&&c[4]?[18,12]:[]);g.strokeStyle=c[4]?'rgba(200,55,27,.85)':twist?'rgba(38,48,122,.7)':PAPER.crease;g.lineWidth=twist?6:4.2;
        g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();g.setLineDash([]);
        g.strokeStyle=PAPER.shine;g.lineWidth=2.2;g.beginPath();g.moveTo(a[0]+o[0],a[1]+o[1]);g.lineTo(b[0]+o[0],b[1]+o[1]);g.stroke();}
      if(!twist){g.strokeStyle='rgba(60,45,10,.22)';g.lineWidth=5;g.strokeRect(0,0,W,H);}
      if(name==='front')for(const m of marks){const [x,y]=P(m.p);g.fillStyle=m.accent?PAPER.accent:PAPER.pencil;g.globalAlpha=.88;
        g.beginPath();g.arc(x,y,m.accent?16:12,0,2*Math.PI);g.fill();g.globalAlpha=1;}
      tex[name].needsUpdate=true;
    }
  }
  const LIFT=.006,Z=.002;
  const where=(s,p)=>{const q=place(p,s.fold,LIFT);return spin([q[0],q[1],q[2]+Z],s.w,s.h,s.turn||0);};
  const mesh=(pts,uv)=>{const g=new BufferGeometry();
    g.setAttribute('position',new BufferAttribute(new Float32Array(pts.flat()),3));g.setAttribute('uv',new BufferAttribute(new Float32Array(uv.flat()),2));
    g.setIndex(pts.slice(2).flatMap((_,i)=>[0,i+1,i+2]));g.computeVertexNormals();
    for(const m of [front,back]){const x=new Mesh(g,m);x.castShadow=x.receiveShadow=true;paper.add(x);}};
  const twistFaces=s=>place3d(pattern(s),s.t);
  function build(s){
    for(const m of paper.children)m.geometry.dispose();paper.clear();
    if(s.kind==='twist'){
      contact.position.set(.02,-.03,.0005);contact.rotation.z=0;contact.scale.set(2.3,2.3,1);
      for(const f of twistFaces(s))mesh(f.pts.map(p=>[p[0],p[1],p[2]+Z]),f.poly.map(([x,y])=>[(x+TWIST_BOX)/(2*TWIST_BOX),(y+TWIST_BOX)/(2*TWIST_BOX)]));
      return;
    }
    const c=spin([s.w/2,s.h/2,0],s.w,s.h,s.turn||0);contact.position.x=c[0]+.025;contact.position.y=c[1]-.03;
    contact.rotation.z=(s.turn||0)*Math.PI/180;contact.scale.set(s.w*1.36,s.h*1.36,1);
    for(const {poly} of pieces(s.w,s.h,s.fold))mesh(poly.map(p=>where(s,p)),poly.map(([x,y])=>[x/s.w,y/s.h]));
  }

  // Frame the camera once on everything any state can show.
  const reach=[];
  for(const s of spec.states){
    if(s.kind==='twist'){for(const t of [0,.25,.5,.75,1])for(const f of twistFaces({...s,t}))reach.push(...f.pts);continue;}
    const fs=[s.fold,s.via].filter(Boolean);
    for(const ang of [0,45,90,135,180])for(const f of fs.length?fs:[null])for(const t of s.turn?[0,90,180]:[0])
      for(const {poly} of pieces(s.w,s.h,f&&{...f,angle:ang}))for(const p of poly)reach.push(spin(place(p,f&&{...f,angle:ang}),s.w,s.h,t));
    for(const pin of s.pins)if(!pin.paper)reach.push([pin.p[0],pin.p[1],0]);}
  const lo=[0,1,2].map(i=>Math.min(...reach.map(p=>p[i]))),hi=[0,1,2].map(i=>Math.max(...reach.map(p=>p[i])));
  const centre=new Vector3((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,hi[2]/3),look=new Vector3(...(spec.view||[-.22,-1,1.35])).normalize();
  const corners=[...new Map(reach.map(p=>[p.map(v=>v.toFixed(3)).join(),new Vector3(...p)])).values()];
  sun.position.set(centre.x-1.4,centre.y-1.1,3.2);sun.target.position.copy(centre);
  const sc=sun.shadow.camera;sc.left=sc.bottom=-3;sc.right=sc.top=3;sc.near=.5;sc.far=9;sc.updateProjectionMatrix();
  let W=1,H=1,narrow=false;
  function frameCamera(){
    camera.clearViewOffset();camera.aspect=W/H;camera.updateProjectionMatrix();
    const span=d=>{camera.position.copy(centre).addScaledVector(look,d);camera.lookAt(centre);camera.updateMatrixWorld();
      const q=corners.map(c=>c.clone().project(camera));return {q,ok:Math.max(...q.map(v=>v.x))-Math.min(...q.map(v=>v.x))<=1.8&&Math.max(...q.map(v=>v.y))-Math.min(...q.map(v=>v.y))<=1.72};};
    let a=.5,b=30;for(let i=0;i<40;i++){const m=(a+b)/2;span(m).ok?b=m:a=m;}
    const {q}=span(b),cx=(Math.max(...q.map(v=>v.x))+Math.min(...q.map(v=>v.x)))/2,cy=(Math.max(...q.map(v=>v.y))+Math.min(...q.map(v=>v.y)))/2;
    camera.setViewOffset(W,H,cx*W/2,-cy*H/2,W,H);
  }
  function size(){
    const w=stage.clientWidth||480;narrow=w<540;root.classList.toggle('fold3d-narrow',narrow);
    W=Math.max(200,Math.round(narrow?w:w*.62));H=Math.round(narrow?w*.68:w*.46);
    renderer.setSize(W,H);frameCamera();
  }
  const project=v=>{const p=new Vector3(...v).project(camera);return [(p.x+1)/2*W,(1-p.y)/2*H];};
  let current=null,index=-1,raf=0;
  function draw(s){
    paint(s);build(s);renderer.render(scene,camera);current=s;
    root.dataset.foldAngle=String(Math.round(s.kind==='twist'?s.t*180:s.fold?.angle||0));root.dataset.turn=String(Math.round(s.turn||0));
    if(s.kind==='twist'){overlay.replaceChildren();return;}
    const mid=project(where(s,[s.w/2,s.h/2]));
    // A pencil mark under a flap lying flat is out of sight; so is its label.
    const flap=s.fold&&s.fold.angle>=150?pieces(s.w,s.h,{...s.fold,angle:180}).find(x=>x.flap):null;
    const hidden=pin=>pin.kind!=='corner'&&pin.kind!=='land'&&flap&&side(s.fold.a,s.fold.b,pin.p)*s.fold.sgn<0&&covered(flap.poly.map(p=>place(p,{...s.fold,angle:180})),pin.p);
    // Labels sit outside the paper along the line from its centre; a label
    // that would overlap one already placed moves further out.
    const placed=[],nodes=[];
    for(const pin of s.pins.filter(pin=>!hidden(pin))){
      const at=project(pin.paper?where(s,pin.p):[pin.p[0],pin.p[1],Z]);
      if(pin.kind==='land'||pin.kind==='point'){const dot=document.createElement('i');dot.className='fold3d-dot fold3d-'+pin.kind;dot.style.left=at[0]+'px';dot.style.top=at[1]+'px';nodes.push(dot);}
      if(!pin.text)continue;
      const out=pin.kind==='corner'||pin.kind==='edge',d=out?[at[0]-mid[0],at[1]-mid[1]]:[.6,-.8],l=Math.hypot(...d)||1,u=[d[0]/l,d[1]/l];
      const w=pin.text.length*7.6+6,h=17;let r=out?16:14,x,y;
      for(let k=0;k<6;k++,r+=12){x=Math.max(w/2+2,Math.min(W-w/2-2,at[0]+u[0]*r));y=Math.max(h/2+1,Math.min(H-h/2-1,at[1]+u[1]*r));
        if(!placed.some(b=>Math.abs(b[0]-x)<(b[2]+w)/2&&Math.abs(b[1]-y)<(b[3]+h)/2))break;}
      placed.push([x,y,w,h]);
      const el=document.createElement('span');el.className='fold3d-pin fold3d-'+pin.kind;el.textContent=pin.text;el.style.left=x+'px';el.style.top=y+'px';nodes.push(el);
    }
    overlay.replaceChildren(...nodes);
  }
  function show(i,animate,forward=true){
    cancelAnimationFrame(raf);const to=spec.states[i];
    panel.replaceChildren(...to.panel.map((line,k)=>{const el=document.createElement(k?'span':'strong');el.textContent=line;return el;}));
    if(!animate||!current||Math.abs(i-index)!==1){index=i;draw(to);return;}
    const segs=to.kind==='twist'?twistTransition(current,to):transition(current,forward?to:{...to,via:null});index=i;
    let k=0,t0=performance.now();root.dataset.moving='true';
    const tick=now=>{
      while(k<segs.length&&now-t0>=segs[k].ms){t0+=segs[k].ms;k++;}
      if(k>=segs.length){draw(to);delete root.dataset.moving;return;}
      draw(segs[k].at(Math.min(1,(now-t0)/(segs[k].ms||1))));raf=requestAnimationFrame(tick);
    };
    raf=requestAnimationFrame(tick);
  }
  size();
  if(typeof ResizeObserver==='function'){const resize=new ResizeObserver(()=>{size();if(current)draw(current);});resize.observe(stage);}
  return {show,root};
}

window.FoldStage={mount};
