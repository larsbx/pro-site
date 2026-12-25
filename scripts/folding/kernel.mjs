// Exact paper for the Twist Origami 2 workbook: a sheet, the folds made in it,
// and where every face lies afterwards. No DOM, no drawing.
//
// A state is a list of faces {poly, at, up}: `poly` in sheet coordinates, `at`
// its image in space, `up` whether the side that faced the reader at the start
// still does. Flat states also carry `over(i, j)`: is face i above face j?
// Folds are isometries by construction; `audit` measures it independently.

export const EPS=1e-7;
const {PI,cos,sin,hypot,abs,min,max,sign,sqrt}=Math;
export const add=(p,q)=>p.map((v,i)=>v+q[i]), sub=(p,q)=>p.map((v,i)=>v-q[i]), scale=(k,p)=>p.map(v=>k*v);
export const lerp=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
export const dist=(p,q)=>hypot(...sub(p,q));
export const dot=(p,q)=>p.reduce((s,v,i)=>s+v*q[i],0);
export const cross2=(u,v)=>u[0]*v[1]-u[1]*v[0];
const cross3=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
const unit=v=>scale(1/(hypot(...v)||1),v);
export const polar=(r,deg)=>[r*cos(deg*PI/180),r*sin(deg*PI/180)];
export const mid=(p,q)=>lerp(p,q,.5);
export const centroid=ps=>scale(1/ps.length,ps.reduce(add));
export const area=P=>P.reduce((s,p,i)=>s+cross2(p,P[(i+1)%P.length]),0)/2;
export const ngon=(n,r=1,turn=0,c=[0,0])=>[...Array(n)].map((_,k)=>add(c,polar(r,turn+360*k/n)));
export const rect=(w,h)=>[[0,0],[w,0],[w,h],[0,h]];
/** Signed distance of p from the line a→b; positive on its left. */
export const sideOf=(a,b,p)=>{const u=sub(b,a);return cross2(u,sub(p,a))/hypot(...u);};
/** The crease that carries p onto q: their perpendicular bisector. */
export const bisector=(p,q)=>{const m=mid(p,q),d=sub(q,p);return [m,[m[0]-d[1],m[1]+d[0]]];};
/** The crease through `o` that carries direction o→p onto o→q. */
export const angleBisector=(o,p,q)=>[o,add(o,add(unit(sub(p,o)),unit(sub(q,o))))];
export const meet=(a,b,c,d)=>{const u=sub(b,a),v=sub(d,c),k=cross2(u,v);return abs(k)<1e-12?null:add(a,scale(cross2(sub(c,a),v)/k,u));};
export const mirror=(a,b,p)=>{const u=unit(sub(b,a)),v=sub(p,a),k=2*dot(u,v);return add(a,sub(scale(k,u),v));};

/** The part of a convex polygon on the left (s=1) or right (s=−1) of a→b. */
export function clip(poly,a,b,s=1){
  const out=[];
  poly.forEach((p,i)=>{const q=poly[(i+1)%poly.length],x=s*sideOf(a,b,p),y=s*sideOf(a,b,q);
    if(x>=-EPS)out.push(p);
    if((x>EPS&&y<-EPS)||(x<-EPS&&y>EPS))out.push(lerp(p,q,x/(x-y)));});
  return out.length>=3&&abs(area(out))>1e-9?out:[];
}
const ccw=P=>area(P)<0?[...P].reverse():P;
export const intersect=(P,Q)=>{const q=ccw(Q);return q.reduce((r,a,i)=>r.length?clip(r,a,q[(i+1)%q.length]):r,P);};
/** P minus a convex Q, as convex pieces. */
export function minus(P,Q){
  const q=ccw(Q),out=[];let rest=P;
  for(let i=0;i<q.length&&rest.length;i++){const a=q[i],b=q[(i+1)%q.length],o=clip(rest,a,b,-1);if(o.length)out.push(o);rest=clip(rest,a,b);}
  return rest.length?out:[P];
}
/** The parameter ranges of segment pq outside a convex Q. */
export function segMinus([t0,t1],p,q,Q){
  const c=ccw(Q);let lo=t0,hi=t1;
  for(let i=0;i<c.length;i++){const a=c[i],b=c[(i+1)%c.length],x=sideOf(a,b,p),y=sideOf(a,b,q),d=y-x;
    if(abs(d)<1e-9){if(x<1e-6)return [[t0,t1]];continue;}
    const t=(1e-6-x)/d;d>0?lo=max(lo,t):hi=min(hi,t);}
  return hi-lo<1e-6?[[t0,t1]]:[[t0,lo],[hi,t1]].filter(([a,b])=>b-a>1e-6);
}

/* ---------- plane isometries as [a,b,c,d,e,f]: (x,y) ↦ (ax+by+e, cx+dy+f) ---------- */
const I2=[1,0,0,1,0,0];
export const app=(m,[x,y])=>[m[0]*x+m[1]*y+m[4],m[2]*x+m[3]*y+m[5]];
const mul=(m,n)=>[m[0]*n[0]+m[1]*n[2],m[0]*n[1]+m[1]*n[3],m[2]*n[0]+m[3]*n[2],m[2]*n[1]+m[3]*n[3],m[0]*n[4]+m[1]*n[5]+m[4],m[2]*n[4]+m[3]*n[5]+m[5]];
const inv=m=>{const [a,b,c,d,e,f]=m,k=a*d-b*c;return [d/k,-b/k,-c/k,a/k,(b*f-d*e)/k,(c*e-a*f)/k];};
const reflM=(a,b)=>{const u=unit(sub(b,a)),c=u[0]**2-u[1]**2,s=2*u[0]*u[1];return [c,s,s,-c,a[0]-c*a[0]-s*a[1],a[1]-s*a[0]+c*a[1]];};
const flipOf=m=>m[0]*m[3]-m[1]*m[2]<0;

/* ---------- states ---------- */
const face=(poly,m)=>({poly,m,at:poly.map(p=>[...app(m,p),0]),up:!flipOf(m)});
/** A flat sheet; `white` turns its plain side to the reader. */
export const sheet=(poly,{white=false}={})=>({flat:true,white,faces:[face(poly,I2)],marks:[],over:(i,j)=>i>j});
const clipMarks=(marks,poly)=>marks.flatMap(({a,b,k})=>{
  // Keep only the part of a crease mark lying on this face.
  let lo=0,hi=1;const c=ccw(poly);
  for(let i=0;i<c.length;i++){const u=c[i],v=c[(i+1)%c.length],x=sideOf(u,v,a),y=sideOf(u,v,b),d=y-x;
    if(abs(d)<1e-9){if(x<1e-5)return [];continue;}const t=-x/d;d>0?lo=max(lo,t):hi=min(hi,t);}
  return hi-lo>1e-4?[{a:lerp(a,b,lo),b:lerp(a,b,hi),k}]:[];});
/** Crease marks as they lie on each face of a state: [{face, a, b, k}] in sheet coordinates. */
export const marksOn=st=>st.faces.flatMap((f,i)=>clipMarks(st.marks,f.poly).map(m=>({...m,face:i})));
/** Where a point of face f goes: affine in the face, exact at its corners. */
export function pose(f,p){
  const [o,a]=f.poly;let k=2;while(abs(cross2(sub(a,o),sub(f.poly[k],o)))<1e-6&&k<f.poly.length-1)k++;
  const u=sub(a,o),v=sub(f.poly[k],o),w=sub(p,o),d=cross2(u,v),s=cross2(w,v)/d,t=cross2(u,w)/d;
  return add(f.at[0],add(scale(s,sub(f.at[1],f.at[0])),scale(t,sub(f.at[k],f.at[0]))));
}
const need=(ok,what)=>{if(!ok)throw Error(what);};
export const contains=(poly,p,eps=1e-6)=>{const c=ccw(poly);return c.every((a,i)=>sideOf(a,c[(i+1)%c.length],p)>-eps);};
export const at=(st,p)=>{const f=st.faces.find(x=>contains(x.poly,p));need(f,'point off the sheet '+p);return pose(f,p);};

/**
 * Fold a flat state along the line a→b, moving the side that holds `move`.
 * Valley folds bring the flap over the top, mountain folds behind. `pick`
 * limits the fold to some layers (called with the face and its height index).
 */
export function fold(st,[a,b],move,{mountain=false,pick=null}={}){
  need(st.flat&&st.over,'only a flat state can take a straight fold');need(!st.cyclic,'layers wrap round: no straight fold');
  const s=sign(sideOf(a,b,move)),R=reflM(a,b),stay=[],go=[];let n=0;
  st.faces.forEach((f,i)=>{
    const P=f.poly.map(p=>app(f.m,p)),chosen=!pick||pick(f,i,st.faces.length);
    if(!chosen){stay.push(f);return;}
    const back=inv(f.m),keep=clip(P,a,b,-s),turn=clip(P,a,b,s);
    if(keep.length)stay.push(face(keep.map(p=>app(back,p)),f.m));
    if(turn.length){go.push(face(turn.map(p=>app(back,p)),f.m));n++;}
  });
  need(n,'nothing lies on the moving side');
  const moved=go.map(f=>face(f.poly,mul(R,f.m))).reverse();
  const faces=mountain?[...moved,...stay]:[...stay,...moved];
  const next={...st,faces,motion:null};
  // The turning flap, for the animation: hinge a→b, valley up or mountain down.
  next.motion={kind:'hinge',a,b,dir:(mountain?-1:1)*s,
    faces:[...stay.map((f,i)=>({poly:f.poly,up:f.up,p0:f.at,z0:i,z1:mountain?i+moved.length:i,turn:false})),
      ...go.map((f,i)=>({poly:f.poly,up:f.up,p0:f.at,z0:mountain?i:stay.length+i,z1:mountain?go.length-1-i:stay.length+go.length-1-i,turn:true}))]};
  next.creased=[...(st.creased||[]),...go.flatMap(f=>edgesOn(f,a,b).map(([p,q])=>({a:p,b:q,k:(f.up!==mountain)?'V':'M'})))];
  return next;
}
const edgesOn=(f,a,b)=>f.poly.flatMap((p,i)=>{const q=f.poly[(i+1)%f.poly.length],P=app(f.m,p),Q=app(f.m,q);
  return abs(sideOf(a,b,P))<1e-6&&abs(sideOf(a,b,Q))<1e-6?[[p,q]]:[];});
/** Turn the whole flat packet over, about a vertical (default) or horizontal axis. */
export function turnOver(st,axis='y'){
  const c=boxOf(st),m=axis==='y'?[-1,0,0,1,2*c.c[0],0]:[1,0,0,-1,0,2*c.c[1]],n=st.faces.length;
  const faces=st.faces.map(f=>f.m?face(f.poly,mul(m,f.m)):{...f,up:!f.up,at:f.at.map(p=>[...app(m,p),-p[2]])}),old=st.over;
  const order=st.cyclic?faces:[...faces].reverse();
  return {...st,faces:order,over:st.cyclic?(i,j)=>old(j,i):(i,j)=>i>j,
    motion:{kind:'over',axis,c:c.c,faces:st.faces.map((f,i)=>({poly:f.poly,up:f.up,p0:f.at,z0:st.rank?st.rank[i]:i,z1:n-1-(st.rank?st.rank[i]:i)}))},
    rank:st.rank?st.rank.map(r=>n-1-r):undefined};
}
export function rotate(st,deg){
  const {c}=boxOf(st),t=deg*PI/180,k=cos(t),s=sin(t),m=[k,-s,s,k,c[0]-k*c[0]+s*c[1],c[1]-s*c[0]-k*c[1]];
  if(st.flat&&st.faces.every(f=>f.m))return {...st,faces:st.faces.map(f=>face(f.poly,mul(m,f.m))),motion:{kind:'spin',deg,c}};
  return {...st,faces:st.faces.map(f=>({...f,at:f.at.map(p=>[...app(m,p),p[2]])})),motion:{kind:'spin',deg,c}};
}
export function boxOf(st){
  const ps=st.faces.flatMap(f=>f.at),lo=[0,1,2].map(i=>min(...ps.map(p=>p[i]))),hi=[0,1,2].map(i=>max(...ps.map(p=>p[i])));
  return {lo,hi,c:lo.map((v,i)=>(v+hi[i])/2)};
}

/* ---------- crease patterns: from lines to faces ---------- */
/**
 * Planar subdivision of a convex sheet by crease segments {a, b, k}. Returns
 * shared vertices, faces as vertex loops, and edges {u, v, k, f:[left,right]}.
 */
export function arrange(poly,segs){
  const V=[],id=p=>{let i=V.findIndex(q=>abs(q[0]-p[0])<2e-5&&abs(q[1]-p[1])<2e-5);if(i<0){i=V.length;V.push(p);}return i;};
  const S=[...poly.map((p,i)=>({a:p,b:poly[(i+1)%poly.length],k:'B'})),...segs.flatMap(s=>clipMarks([s],poly).map(c=>({...s,a:c.a,b:c.b})))];
  const cuts=S.map(s=>[s.a,s.b]);
  for(let i=0;i<S.length;i++)for(let j=i+1;j<S.length;j++){
    const p=S[i],q=S[j],d=[sub(p.b,p.a),sub(q.b,q.a)],k=cross2(...d);
    if(abs(k)<1e-9){for(const [x,y,n] of [[p,q,i],[q,p,j]])for(const e of [y.a,y.b])if(onSeg(x.a,x.b,e))cuts[n].push(e);continue;}
    const w=sub(q.a,p.a),t=cross2(w,d[1])/k,s=cross2(w,d[0])/k,e1=2e-5/hypot(...d[0]),e2=2e-5/hypot(...d[1]);
    if(t>-e1&&t<1+e1&&s>-e2&&s<1+e2){const x=add(p.a,scale(t,d[0]));cuts[i].push(x);cuts[j].push(x);}
  }
  const E=new Map();
  S.forEach((s,i)=>{const d=sub(s.b,s.a),ps=cuts[i].map(p=>[dot(sub(p,s.a),d),id(p)]).sort((x,y)=>x[0]-y[0]);
    for(let j=1;j<ps.length;j++){const [u,v]=[ps[j-1][1],ps[j][1]];if(u===v)continue;const key=min(u,v)+'-'+max(u,v);if(!E.has(key))E.set(key,{u:min(u,v),v:max(u,v),k:s.k,ang:s.ang,f:[]});}});
  const out=V.map(()=>[]);
  for(const e of E.values()){out[e.u].push(e.v);out[e.v].push(e.u);}
  // Drop loose ends: a crease that stops inside a face bounds nothing.
  for(let again=true;again;){again=false;out.forEach((n,u)=>{if(n.length===1){const v=n[0];out[u]=[];out[v]=out[v].filter(x=>x!==u);E.delete(min(u,v)+'-'+max(u,v));again=true;}});}
  const ang=(u,v)=>Math.atan2(V[v][1]-V[u][1],V[v][0]-V[u][0]);
  out.forEach((n,u)=>n.sort((a,b)=>ang(u,a)-ang(u,b)));
  const seen=new Set(),faces=[];
  out.forEach((n,u)=>n.forEach(v=>{
    if(seen.has(u+'>'+v))return;const loop=[];let a=u,b=v;
    do{seen.add(a+'>'+b);loop.push(a);const m=out[b],c=m[(m.indexOf(a)-1+m.length)%m.length];a=b;b=c;}while(a!==u||b!==v);
    if(area(loop.map(i=>V[i]))>1e-9){const f=faces.length;faces.push(loop);
      loop.forEach((x,i)=>E.get(min(x,loop[(i+1)%loop.length])+'-'+max(x,loop[(i+1)%loop.length])).f.push(f));}
  }));
  return {V,faces,edges:[...E.values()]};
}
const onSeg=(a,b,p)=>{const d=dist(a,b);return abs(dist(a,p)+dist(p,b)-d)<1e-7;};

/* ---------- placing faces ---------- */
const turnAbout=(p,q,t)=>{const u=unit(sub(q,p)),c=cos(t),s=sin(t);
  return x=>{const v=sub(x,p),k=dot(u,v);return add(p,add(add(scale(c,v),scale(s,cross3(u,v))),scale(k*(1-c),u)));};};
/** Rigid placement of every face by turning about creases outward from a root face; angles in radians per edge, valley positive. */
function tree(g,angles,root){
  const lift=g.V.map(p=>[p[0],p[1],0]),T=Array(g.faces.length).fill(null);T[root]=x=>x;const q=[root];
  const near=g.faces.map(()=>[]);g.edges.forEach((e,i)=>{if(e.f.length===2){near[e.f[0]].push([e.f[1],i]);near[e.f[1]].push([e.f[0],i]);}});
  while(q.length){const f=q.shift();for(const [h,i] of near[f]){if(T[h])continue;const e=g.edges[i],L=g.faces[f];
    // Orient the edge as it runs round f, so h lies on its right and a positive turn lifts h.
    const j=L.indexOf(e.u),fw=L[(j+1)%L.length]===e.v,[a,b]=fw?[e.u,e.v]:[e.v,e.u],r=turnAbout(lift[a],lift[b],-angles[i]),t=T[f];T[h]=x=>t(r(x));q.push(h);}}
  need(T.every(Boolean),'crease pattern falls apart');
  return T.map((t,f)=>g.faces[f].map(v=>t(lift[v])));
}
/** Vertex positions as the mean over their faces, and the largest disagreement. */
function gather(g,placed){
  const s=g.V.map(()=>[0,0,0]),n=g.V.map(()=>0);let gap=0;
  g.faces.forEach((L,f)=>L.forEach((v,i)=>{s[v]=add(s[v],placed[f][i]);n[v]++;}));
  const P=s.map((p,i)=>n[i]?scale(1/n[i],p):[...g.V[i],0]);
  g.faces.forEach((L,f)=>L.forEach((v,i)=>gap=max(gap,dist(P[v],placed[f][i]))));
  return {P,gap};
}
const normal=ps=>unit(ps.reduce((s,p,i)=>add(s,cross3(sub(p,ps[0]),sub(ps[(i+1)%ps.length],ps[0]))),[0,0,0]));
/** Signed fold angle at an edge of a placed mesh, valley positive; at ±180° the crease kind decides. */
function dihedral(g,P,e){
  if(e.f.length<2)return 0;const [f,h]=e.f,L=g.faces[f],j=L.indexOf(e.u),fw=L[(j+1)%L.length]===e.v,[a,b]=fw?[e.u,e.v]:[e.v,e.u];
  const n1=normal(L.map(v=>P[v])),n2=normal(g.faces[h].map(v=>P[v])),u=unit(sub(P[b],P[a]));
  const t=-Math.atan2(dot(cross3(n1,n2),u),dot(n1,n2));
  return abs(abs(t)-PI)<1e-3?(e.k==='M'?-PI:PI):t;
}
/** Pull vertex positions back to the sheet's own lengths (all pairs within a face). */
function relax(g,P,rounds){
  const C=[];const seen=new Set();
  g.faces.forEach(L=>{for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const k=min(L[i],L[j])*1e5+max(L[i],L[j]);if(!seen.has(k)){seen.add(k);C.push([L[i],L[j],dist(g.V[L[i]],g.V[L[j]])]);}}});
  const X=P.map(p=>[...p]);
  for(let r=0;r<rounds;r++)for(const [i,j,d] of C){const a=X[i],b=X[j],v=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=hypot(v[0],v[1],v[2])||1e-9,k=(l-d)/l/2;
    for(let c=0;c<3;c++){a[c]+=v[c]*k;b[c]-=v[c]*k;}}
  const strain=max(0,...C.map(([i,j,d])=>abs(dist(X[i],X[j])-d)/d));
  return {X,strain};
}

/**
 * Fold a crease pattern all at once. `creases` are {a, b, k, ang}: k is M, V
 * or F (creased but flat); ang the fold angle in degrees (180 unless given).
 * Folds already made in the state are carried over. Alternatively `to` gives
 * the position of every pattern vertex. The result must be an isometry of the
 * sheet: any gap or stretch is an error, not a picture.
 */
export function collapse(st,creases,{root,sym=0,to=null,open=false,over=true,rounds=260,keys=9,top=false,tol=2e-4}={}){
  const outline=outlineOf(st);
  const kept=open?[]:foldLines(st);
  const g=arrange(outline,[...kept,...creases]),rf=g.faces.findIndex(L=>contains(L.map(v=>g.V[v]),root,1e-9));need(rf>=0,'root face');
  const P0=open?g.V.map(p=>[...p,0]):g.V.map(p=>at(st,p));
  const a0=g.edges.map(e=>open?0:dihedral(g,P0,e));
  let P1,a1;
  if(to){P1=g.V.map((p,i)=>to(p,i));a1=g.edges.map(e=>dihedral(g,P1,e));}
  else{a1=g.edges.map(e=>e.f.length<2||e.k==='F'?0:(e.k==='M'?-1:1)*(e.ang??180)*PI/180);
    const r=gather(g,tree(g,a1,rf));need(r.gap<tol,`the pattern does not close (gap ${r.gap.toFixed(5)})`);P1=r.P;}
  const strain=max(0,...g.edges.map(e=>abs(dist(P1[e.u],P1[e.v])-dist(g.V[e.u],g.V[e.v]))),
    ...g.faces.flatMap(L=>L.map((v,i)=>abs(dist(P1[v],P1[L[(i+2)%L.length]])-dist(g.V[v],g.V[L[(i+2)%L.length]])))));
  need(strain<tol*2,`the target stretches the paper (${strain.toFixed(5)})`);
  // The root face keeps its place in space, or moves steadily to the place `to` gives it.
  if(!to)P1=P1.map(align(g.faces[rf].map(v=>P1[v]),g.faces[rf].map(v=>P0[v])));
  const flat=P1.every(p=>abs(p[2]-P1[0][2])<1e-4);
  const faces=g.faces.map(L=>{const poly=L.map(v=>g.V[v]),A=L.map(v=>P1[v]);return {poly,at:flat?A.map(p=>[p[0],p[1],0]):A,up:normal(A)[2]>=0};});
  if(flat)for(const f of faces)f.m=isometry(f.poly,f.at);
  const order=flat&&over&&layers(g,faces,{sym:sym&&{n:sym,c:root},top:top?rf:-1});need(!flat||!over||order,'no valid layer order: the pattern cannot fold flat');
  // Creases left open (kind U) take the hand the layer order gives them.
  if(order)g.edges.forEach((e,i)=>{if(e.k==='U'&&e.f.length===2&&faces[e.f[0]].up!==faces[e.f[1]].up){e.k=order.over(e.f[1],e.f[0])===faces[e.f[0]].up?'V':'M';if(!to)a1[i]=e.k==='M'?-PI:PI;}});
  const path=[P0];let worst=0;
  for(let i=1;i<keys;i++){const t=i/keys,r=relax(g,gather(g,tree(g,a0.map((a,j)=>a+(a1[j]-a)*t),rf)).P,rounds),q=align(g.faces[rf].map(v=>r.X[v]),g.faces[rf].map(v=>[...g.V[v],0]));
    worst=max(worst,r.strain);const fit=align(g.faces[rf].map(v=>[...g.V[v],0]),g.faces[rf].map(v=>lerp(P0[v],P1[v],t)));path.push(r.X.map(p=>fit(q(p))));}
  path.push(P1);
  // Computed from its creases, whatever picture came before it.
  const next={...st,drawn:false,flat,outline,faces,over:null,cyclic:false,rank:undefined,strain:worst,
    creased:g.edges.filter(e=>e.k==='M'||e.k==='V').map(e=>({a:g.V[e.u],b:g.V[e.v],k:e.k})),
    motion:{kind:'mesh',faces:g.faces,V:g.V,path}};
  if(order){next.over=order.over;next.rank=order.rank;next.cyclic=order.cyclic;
    if(!order.cyclic){const idx=[...faces.keys()].sort((a,b)=>order.rank[a]-order.rank[b]);next.faces=idx.map(i=>faces[i]);next.over=(i,j)=>i>j;next.rank=undefined;next.motion.faces=idx.map(i=>g.faces[i]);}}
  next.motion.z=next.rank||next.faces.map((_,i)=>flat?i:0);next.motion.z0=st.rank&&st.rank.length===next.faces.length?st.rank:next.faces.map(()=>0);
  return next;
}
const isometry=(P,A)=>{let k=2;while(abs(cross2(sub(P[1],P[0]),sub(P[k],P[0])))<1e-7)k++;
  const u=sub(P[1],P[0]),v=sub(P[k],P[0]),U=sub(A[1],A[0]),W=sub(A[k],A[0]),d=cross2(u,v);
  const a=(U[0]*v[1]-W[0]*u[1])/d,b=(W[0]*u[0]-U[0]*v[0])/d,c=(U[1]*v[1]-W[1]*u[1])/d,e=(W[1]*u[0]-U[1]*v[0])/d;
  return [a,b,c,e,A[0][0]-a*P[0][0]-b*P[0][1],A[0][1]-c*P[0][0]-e*P[0][1]];};
/** The rigid motion taking one placed face to another. */
function align(from,to){
  const frame=P=>{let k=2;while(k<P.length-1&&hypot(...cross3(sub(P[1],P[0]),sub(P[k],P[0])))<1e-6)k++;const x=unit(sub(P[1],P[0])),z=unit(cross3(x,sub(P[k],P[0])));return [x,cross3(z,x),z];};
  const A=frame(from),B=frame(to),o=from[0],w=to[0];
  return p=>{const v=sub(p,o),c=A.map(e=>dot(e,v));return add(w,add(add(scale(c[0],B[0]),scale(c[1],B[1])),scale(c[2],B[2])));};
}
/** Folds present in a state, as creases with their assignment. */
export function foldLines(st){
  const out=[];
  for(let i=0;i<st.faces.length;i++)for(let j=i+1;j<st.faces.length;j++){const f=st.faces[i],g=st.faces[j];if(!f.m||!g.m||f.up===g.up)continue;
    f.poly.forEach((p,k)=>{const q=f.poly[(k+1)%f.poly.length];
      g.poly.forEach((r,l)=>{const s=g.poly[(l+1)%g.poly.length],d=sub(q,p),n=hypot(...d);if(n<1e-6||abs(sideOf(p,q,r))>1e-5||abs(sideOf(p,q,s))>1e-5)return;
        const T=[dot(sub(r,p),d)/n/n,dot(sub(s,p),d)/n/n].sort((a,b)=>a-b),lo=max(0,T[0]),hi=min(1,T[1]);
        if(hi-lo>1e-5)out.push({a:lerp(p,q,lo),b:lerp(p,q,hi),k:(st.over(j,i)===f.up)?'V':'M'});});});}
  return out;
}
/** Lay the sheet flat again, keeping every crease as a mark. */
export function unfold(st){
  const outline=st.outline||outlineOf(st),flat=sheet(outline);
  const marks=[...st.marks,...(st.creased||[]).map(c=>({...c}))].filter((m,i,A)=>A.findIndex(x=>(dist(x.a,m.a)<1e-5&&dist(x.b,m.b)<1e-5)||(dist(x.a,m.b)<1e-5&&dist(x.b,m.a)<1e-5))===i);
  return {...flat,white:st.white,outline,marks,motion:{kind:'reset'}};
}
export const outlineOf=st=>st.outline||hull(st.faces.flatMap(f=>f.poly));
// Corners that agree to 1e-7 are one corner: rounding first keeps noise out of the sort.
function hull(ps){const s=[...new Map(ps.map(p=>[p.map(v=>Math.round(v*1e7)).join(),p.map(v=>Math.round(v*1e7)/1e7+0)])).values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),h=xs=>{const o=[];for(const p of xs){while(o.length>1&&cross2(sub(o.at(-1),o.at(-2)),sub(p,o.at(-1)))<1e-9)o.pop();o.push(p);}o.pop();return o;};return [...h(s),...h(s.reverse())];}

/* ---------- layer order ---------- */
/**
 * A valid stacking of a flat-folded pattern: a search over every overlapping
 * pair for an order that obeys the mountain–valley assignment, lets no layer
 * pierce a crease, lets no two creases on the same line interleave and is
 * transitive wherever three layers overlap. Returns null when none exists.
 * `sym` {n, c} asks for a stacking with n-fold symmetry about the sheet point c;
 * `top` names a face that must stay uncovered.
 */
export function layers(g,faces,{sym,top=-1}={}){
  const n=faces.length,P=faces.map(f=>f.at.map(p=>[p[0],p[1]])).map(p=>area(p)<0?[...p].reverse():p),big=1e-6;
  const v=new Map(),pairs=[],key=(i,j)=>i<j?i*n+j:j*n+i;
  const shrink=p=>{const c=centroid(p);return p.map(q=>lerp(q,c,1e-4));};
  const hit=(A,B)=>{const r=intersect(A,B);return r.length&&abs(area(r))>big?r:null;};
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(hit(P[i],P[j])){v.set(key(i,j),pairs.length);pairs.push([i,j]);}
  const val=Array(pairs.length).fill(0),on=pairs.map(()=>[]),cons=[];
  // Term (i,j): +1 when i is above j.
  const term=(i,j)=>{const k=v.get(key(i,j));return k===undefined?null:[k,i<j?1:-1];};
  const con=(terms,ok)=>{if(terms.some(t=>!t))return;const c={terms,ok};cons.push(c);for(const [k] of terms)if(!on[k].includes(c))on[k].push(c);};
  const queue=[];
  const set=(k,x)=>{if(val[k])return val[k]===x;val[k]=x;queue.push(k);trail.push(k);return true;};
  let trail=[];
  const folds=[];
  if(top>=0)for(let i=0;i<n;i++){const t=term(top,i);if(t)set(t[0],t[1]);}
  for(const e of g.edges){if(e.f.length<2)continue;const [f,h]=e.f,a=faces[f].at[g.faces[f].indexOf(e.u)],b=faces[f].at[g.faces[f].indexOf(e.v)],s=[a.slice(0,2),b.slice(0,2)];
    const isFold=faces[f].up!==faces[h].up;
    if(isFold){const t=term(h,f);if(t&&(e.k==='M'||e.k==='V')&&!set(t[0],((e.k==='V')===faces[f].up?1:-1)*t[1]))return null;}
    folds.push({f,h,s,isFold});
  }
  const shr=P.map(shrink),through=(s,p)=>{const r=segMinus([0,1],lerp(s[0],s[1],1e-3),lerp(s[0],s[1],1-1e-3),p),len=r.reduce((x,[a,b])=>x+b-a,0);return len<1-1e-3;};
  for(const {f,h,s} of folds)for(let o=0;o<n;o++){if(o===f||o===h||!through(s,shr[o]))continue;
    // A layer crossing a crease lies wholly above or wholly below both sides of it.
    con([term(o,f),term(o,h)],(x,y)=>x===y);}
  const F=folds.filter(x=>x.isFold);
  for(let i=0;i<F.length;i++)for(let j=i+1;j<F.length;j++){const x=F[i],y=F[j];if(new Set([x.f,x.h,y.f,y.h]).size<4)continue;
    if(abs(sideOf(...x.s,y.s[0]))>1e-5||abs(sideOf(...x.s,y.s[1]))>1e-5)continue;
    const d=sub(x.s[1],x.s[0]),l=dot(d,d),T=y.s.map(p=>dot(sub(p,x.s[0]),d)/l).sort((a,b)=>a-b);if(min(1,T[1])-max(0,T[0])<1e-4)continue;
    const c=k=>sign(sideOf(...x.s,centroid(P[k])));if(c(x.f)!==c(y.f))continue;
    con([term(x.f,y.f),term(x.f,y.h),term(x.h,y.f),term(x.h,y.h)],(a,b,c2,d2)=>{
      // Nested or apart, never interleaved.
      const s1=a+b,s2=c2+d2;return !((s1===0&&s2!==0)||(s1!==0&&s2===0)||(s1===0&&s2===0&&a!==c2));});}
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){if(!v.has(key(i,j)))continue;const r=hit(P[i],P[j]);
    for(let k=j+1;k<n;k++)if(v.has(key(i,k))&&v.has(key(j,k))&&hit(r,P[k]))con([term(i,j),term(j,k),term(k,i)],(a,b,c)=>!(a===b&&b===c));}
  if(sym){ // The face each face is carried to by one n-th of a turn; paired orders must agree.
    const r=p=>add(sym.c,[[cos(2*PI/sym.n),-sin(2*PI/sym.n)],[sin(2*PI/sym.n),cos(2*PI/sym.n)]].map(m=>dot(m,sub(p,sym.c)))),C=g.faces.map(L=>centroid(L.map(v=>g.V[v])));
    const to=C.map(c=>C.findIndex(q=>dist(q,r(c))<1e-5));
    for(const [i,j] of pairs)if(to[i]>=0&&to[j]>=0)con([term(i,j),term(to[i],to[j])],(x,y)=>x===y);
  }
  const propagate=()=>{while(queue.length){const k=queue.pop();for(const c of on[k]){
      const open=c.terms.filter(([i])=>!val[i]);
      if(open.length>1)continue;
      const x=c.terms.map(([i,s])=>val[i]*s);
      if(!open.length){if(!c.ok(...x))return false;continue;}
      const at=c.terms.indexOf(open[0]),can=[1,-1].filter(z=>{x[at]=z;return c.ok(...x);});
      if(!can.length)return false;if(can.length===1&&!set(open[0][0],can[0]*open[0][1]))return false;}}
    return true;};
  let budget=20000;
  const search=()=>{if(!propagate())return false;const k=val.indexOf(0);if(k<0)return true;if(!budget--)return false;
    for(const x of [1,-1]){const keep=trail;trail=[];queue.length=0;set(k,x);if(search()){trail=[...keep,...trail];return true;}for(const u of trail)val[u]=0;trail=keep;queue.length=0;}return false;};
  if(!search())return null;
  const over=(i,j)=>{const t=term(i,j);return !!t&&val[t[0]]*t[1]>0;};
  // Heights: longest chain below each face; a wrapped (cyclic) stack has none, so it is levelled.
  const below=[...Array(n)].map((_,i)=>[...Array(n).keys()].filter(j=>j!==i&&over(i,j)));
  const h=Array(n).fill(0);let cyclic=false,moved=true;
  while(moved){moved=false;for(let i=0;i<n;i++){const x=below[i].length?1+max(...below[i].map(j=>h[j])):0;if(x>h[i]&&x<=n){h[i]=x;moved=true;}}}cyclic=h.some(x=>x>=n);
  if(cyclic)for(let i=0;i<n;i++)h[i]=below[i].length;
  const rank=cyclic?h:(()=>{const idx=[...h.keys()].sort((a,b)=>h[a]-h[b]),r=Array(n);idx.forEach((f,k)=>r[f]=k);return r;})();
  return {over,rank,cyclic};
}

/** Independent check of a state: lengths, areas and continuity across the creases. */
export function audit(st){
  let stretch=0,tear=0;
  for(const f of st.faces)f.poly.forEach((p,i)=>f.poly.forEach((q,j)=>{if(j>i)stretch=max(stretch,abs(dist(p,q)-dist(f.at[i],f.at[j])));}));
  st.faces.forEach((f,i)=>f.poly.forEach((p,k)=>st.faces.forEach((g,j)=>{if(j!==i&&contains(g.poly,p,1e-7))tear=max(tear,dist(pose(g,p).slice(0,3),f.at[k]));})));
  return {stretch,tear,area:st.faces.reduce((s,f)=>s+abs(area(f.poly)),0)};
}
