// Shared geometry for the workbook's models: twists, stemmed flowers, twisted
// tubes, skeletons, tessellations, and shapes for drawings after the booklet.
import {add,sub,scale,dist,dot,cross2,lerp,mid,polar,ngon,rect,sheet,fold,app,clip,area,meet,mirror,sideOf,centroid,contains,EPS} from './kernel.mjs';
import {pattern,creases} from '../twist-model.mjs';
const {PI,cos,sin,tan,sqrt,abs,hypot,min,max}=Math;
export {add,sub,scale,dist,lerp,mid,polar,ngon,rect,sheet,meet,mirror};
export const rad=d=>d*PI/180;

/**
 * A twist of the regular n-gon. `at` is Fujimoto's ratio O1 : O2 along the
 * line from the centre to an outer corner. The basic form keeps the inner
 * corners on those lines; the shifted form (zure) turns the inner polygon half
 * a side, so the line meets the middle of an inner edge.
 */
export function twist(n,ratio,{shift=false,R=1,turn=0,c=[0,0]}={}){
  const h=180/n,P=pattern(shift?{n,r:ratio/cos(rad(h)),phi:h,beta:90+h}:{n,r:ratio,phi:0,beta:90+h}),t=rad(turn);
  const T=([x,y])=>[c[0]+R*(x*cos(t)-y*sin(t)),c[1]+R*(x*sin(t)+y*cos(t))];
  return {n,c,outer:P.A.map(T),inner:P.B.map(T),lines:creases(P).map(e=>({a:T(e.a),b:T(e.b),k:e.kind==='pleat-back'?'V':'M'}))};
}
/** Lines drawn on a folded packet, carried through every layer to the sheet; a face lying the other way up sees M and V exchanged. */
export function through(st,lines){
  const out=[];
  for(const f of st.faces){const m=f.m,k=m[0]*m[3]-m[1]*m[2],back=p=>{const x=p[0]-m[4],y=p[1]-m[5];return [(m[3]*x-m[1]*y)/k,(-m[2]*x+m[0]*y)/k];};
    for(const l of lines){let a=back(l.a),b=back(l.b),lo=0,hi=1;const P=area(f.poly)<0?[...f.poly].reverse():f.poly;let ok=true;
      for(let i=0;i<P.length;i++){const u=P[i],v=P[(i+1)%P.length],x=sideOf(u,v,a),y=sideOf(u,v,b),d=y-x;if(abs(d)<1e-9){if(x<1e-6)ok=false;continue;}const t=-x/d;d>0?lo=max(lo,t):hi=min(hi,t);}
      if(ok&&hi-lo>1e-6)out.push({a:lerp(a,b,lo),b:lerp(a,b,hi),k:f.up?l.k:l.k==='M'?'V':'M'});}}
  return out;
}
/** Carry a pleat crease outwards across creases already in the sheet: it reflects at each and changes hands. */
export function carry(p,dir,k,walls,outline){
  const out=[];let q=p,d=dir,skip=null;
  for(let i=0;i<30;i++){let best=null;
    for(const w of [...walls.map((w,j)=>({...w,id:'w'+j})),...outline.map((a,j)=>({a,b:outline[(j+1)%outline.length],edge:true,id:'e'+j}))]){if(w.id===skip)continue;
      const e=sub(w.b,w.a),den=cross2(d,e);if(abs(den)<1e-10)continue;const v=sub(w.a,q),t=cross2(v,e)/den,s=cross2(v,d)/den;
      if(t>1e-7&&s>-1e-7&&s<1+1e-7&&(!best||t<best.t-1e-9||(abs(t-best.t)<1e-9&&w.edge)))best={t,w};}
    if(!best)break;const z=add(q,scale(best.t,d));out.push({a:q,b:z,k});if(best.w.edge)break;
    // The line and its continuation coincide once the wall is folded: mirror the direction in the wall.
    d=sub(mirror(best.w.a,best.w.b,sub(best.w.a,d)),best.w.a);k=k==='M'?'V':'M';q=z;skip=best.w.id;}
  return out;
}
/* ---------- solids ---------- */
/** Regular n-gon of side s: corner i, radius and apothem. */
export const ring=(n,s=1)=>{const R=s/2/sin(PI/n);return {R,at:(i,r=R,z=0)=>[...polar(r,360*i/n),z]};};
/**
 * A twisted tube: vertical creases one side apart, a band of height `band`
 * crossed by one diagonal per panel, walls above and below. Rolled up it is an
 * n-sided prism; turned by `skip` corners the band closes flat across the tube.
 * The band closes flat when its height is the chord over `skip` corners and its
 * diagonal the chord over one more. A right angle needs a diameter: skip = n/2 − 1.
 */
export function tube({n,columns,below,band,above,skip,lean=1}){
  const side=1,{R}=ring(n),H=below+band+above,W=columns*side,chord=k=>2*R*sin(PI*k/n);
  const V=[];
  for(let i=1;i<columns;i++)V.push({a:[i,0],b:[i,H],k:'M'});
  if(below>0)V.push({a:[0,below],b:[W,below],k:'V'});
  V.push({a:[0,below+band],b:[W,below+band],k:'V'});
  for(let i=0;i<columns;i++)V.push({a:[lean>0?i:i+1,below],b:[lean>0?i+1:i,below+band],k:'V'});
  const pos=(theta,up=false)=>([x,y])=>{ // theta: turn of the lower ring, in degrees
    const z0=sqrt(max(0,band*band-(2*R*sin(rad(theta)/2))**2)),a=360*x/n;
    if(y>=below+band-1e-9)return [...polar(R,a),y-below-band];
    return [...polar(R,a-lean*theta),up?below-y:-z0-(below-y)];};
  return {W,H,lines:V,rolled:pos(0),turned:t=>pos(t),shut:pos(360*skip/n),up:pos(360*skip/n,true),closes:abs(band-chord(skip))<1e-9&&abs(hypot(1,band)-chord(skip+1))<1e-9,chord:chord(skip),R};
}
/** Skeleton(n), pp. 43–45: 2(n+1) unit columns, rows B, C, B with B = tan(90°(n−2)/n), C = tan(180°/n). */
export const BCA=n=>{const B=tan(rad(90*(n-2)/n)),C=tan(rad(180/n));return {B,C,A:2*B+C};};
export function skeleton(n,{columns=2*(n+1),low=0,high=null,levels=1}={}){
  const {B,C,A}=BCA(n),top=high??levels*A,L=[],W=columns,s=1/cos(PI/n),R=1/sin(PI/n);
  const lv=[];for(let k=Math.floor(low/A)-1;k*A<=top+A;k++)lv.push(k);
  for(const k of lv){const y=k*A,o=((k%2)+2)%2;
    L.push({a:[0,y],b:[W,y],k:'M'});
    for(let j=o-2;j<=W+2;j+=2){ // outer corner (j, kA); the centre points sit one column to either side
      for(const s of [-1,1]){L.push({a:[j,y],b:[j+s,y+B],k:'V'},{a:[j,y],b:[j+s,y-B],k:'V'});}
      // The strut runs from the corner to the axis point of the next level.
      L.push({a:[j,y],b:[j,y+B+C],k:'M'},{a:[j,y],b:[j,y-B-C],k:'M'});
      for(const s of [-1,1]){L.push({a:[j,y+B+C],b:[j+s,y+B],k:'F'});}
    }}
  const put=([x,y])=>{for(const k of lv){const Y=k*A,o=((k%2)+2)%2,j=Math.round(x),odd=((j-o)%2+2)%2;if(abs(x-j)>1e-6)continue;
      if(abs(y-Y)<1e-6&&!odd)return [...polar(R,180*j/n),k*s];
      if(odd&&(abs(y-Y-B)<1e-6||abs(y-Y+B)<1e-6))return [0,0,k*s];}
    return null;};
  // Points inside a triangle (cut by the sheet's edge) follow their own triangle.
  const to=p=>{const q=put(p);if(q)return q;
    for(const k of lv){const Y=k*A,o=((k%2)+2)%2;for(let j=o-2;j<=W+2;j+=2)for(const T of [
        [[j,Y],[j+2,Y],[j+1,Y+B]],[[j,Y],[j+2,Y],[j+1,Y-B]],[[j,Y],[j+1,Y+B],[j,Y+B+C]],[[j,Y],[j-1,Y+B],[j,Y+B+C]],[[j,Y],[j+1,Y-B],[j,Y-B-C]],[[j,Y],[j-1,Y-B],[j,Y-B-C]]]){
        const d=cross2(sub(T[1],T[0]),sub(T[2],T[0])),v=sub(p,T[0]),b=cross2(v,sub(T[2],T[0]))/d,c=cross2(sub(T[1],T[0]),v)/d;
        if(b>-1e-6&&c>-1e-6&&b+c<1+1e-6){const P=T.map(put);if(P.some(x=>!x))continue;return P[0].map((x,i)=>x+b*(P[1][i]-x)+c*(P[2][i]-x));}}}
    throw Error('skeleton point '+p);};
  const box=[[0,low],[W,low],[W,top],[0,top]];
  return {B,C,A,W,sheet:box,lines:L.filter(l=>max(l.a[1],l.b[1])>low+1e-9&&min(l.a[1],l.b[1])<top-1e-9),to,s,R,root:[1,(((Math.ceil(low/A)%2)+2)%2?0:0)*A]};
}

/* ---------- drawings ---------- */
export const flat=(pts,o={})=>({at:pts.map(p=>[p[0],p[1],p[2]||0]),up:true,...o});
/** n copies of a shape about the origin. */
export const around=(n,pts,o={},turn=0)=>[...Array(n)].map((_,k)=>{const t=rad(turn+360*k/n),c=cos(t),s=sin(t);
  return flat(pts.map(([x,y,z=0])=>[x*c-y*s,x*s+y*c,z]),o);});
/** A pointed petal along +x: base r0, widest w at s, tip r1; and one with a blunt, folded tip. */
export const kite=(r0,s,r1,w)=>[[r0,0],[s,-w],[r1,0],[s,w]];
export const blunt=(r0,s,r1,w,b=.5)=>[[r0,0],[s,-w],[r1-(r1-s)*.25,-w],[r1,-w*b],[r1,w*b],[r1-(r1-s)*.25,w],[s,w]];
export const place=(faces,{x=0,y=0,z=0,k=1,turn=0}={})=>faces.map(f=>{const t=rad(turn),c=cos(t),s=sin(t);return {...f,at:f.at.map(p=>[x+k*(p[0]*c-p[1]*s),y+k*(p[0]*s+p[1]*c),z+k*p[2]])};});
/** A long tail behind a flower, folded in half lengthwise. */
export const tail=(w,len,{from=0,turn=180,skew=.25}={})=>place([flat([[from,-w/2],[len,-w/2],[len,w/2],[from,w/2]]),flat([[from+.2,-w/2+.03*skew],[len-.06,-w/2-.02],[len-.06,w/2-.04],[from+.2,w/2-.03]],{up:false})].reverse(),{turn});
/** Prism walls and lid. */
export function prism(n,r,h,{lid=true,turn=0,z=0,r2=r,twist=0}={}){
  const b=[...Array(n)].map((_,i)=>[...polar(r,turn+360*i/n),z]),t=[...Array(n)].map((_,i)=>[...polar(r2,turn+twist+360*i/n),z+h]);
  const walls=b.map((p,i)=>flat3([p,b[(i+1)%n],t[(i+1)%n],t[i]]));
  return [...walls,...(lid?[flat3(t)]:[])];
}
export const flat3=(at,o={})=>({at,up:true,...o});
export {fold,app,clip,centroid,contains,tan,sqrt,cos,sin,PI,abs,EPS};
/** Finished flowers of unit radius, drawn after the booklet's figures: n-fold patches, bottom layer first. */
const wheel=(n,parts,turn=0)=>parts.flatMap(([pts,up=true,t=0])=>around(n,pts,{up},turn+t));
export const flowers={
  pinwheel:(n=6)=>wheel(n,[[[[0,0],[.52,-.3],[1,0]]],[[[0,0],[1,0],[.5,.12]],false]]),
  petals:(n=6)=>wheel(n,[[[[0,0],[.5,-.29],[.98,-.29],[.5,0]]],[[[.5,0],[.98,-.29],[.98,.05]],false]]),
  narcissus:(n=6)=>[...wheel(n,[[[[0,0],[.5,-.29],[1,0],[.5,.29]]]]),...wheel(n,[[[[0,0],[.34,-.2],[.5,.08]],false]],30/6*n/6)],
  snow:(n=6)=>[...wheel(n,[[blunt(.0,.55,1,.3,.6)]]),...wheel(n,[[kite(0,.3,.58,.17),false]],180/n),...wheel(n,[[kite(0,.2,.36,.12)]])],
  arrowhead:(n=6)=>wheel(n,[[[[0,0],[.5,-.29],[1,0]]],[[[0,0],[1,0],[.5,.29]],false]],90),
  handle:(n=6)=>[...wheel(n,[[[[.1,-.1],[.95,-.2],[1,.16],[.1,.1]]]]),...wheel(n,[[[[0,0],[.42,-.12],[.3,.17]],false]])],
  saucer:(n=6)=>wheel(n,[[kite(0,.52,1,.3)]],90),
  points:n=>wheel(n,[[[[0,0],[.5,-.5*tan(PI/n)],[1,0]]],[[[0,0],[1,0],[.5,.5*tan(PI/n)]]]],90),
  zinnia:(n=6)=>[...wheel(n,[[blunt(.3,.62,1,.27,.62)]]),...wheel(n,[[blunt(0,.34,.6,.2,.6),false]],180/n),...wheel(n,[[blunt(0,.2,.38,.13,.6)]])],
  dahlia:()=>[...wheel(12,[[kite(.2,.62,1,.19)]]),...wheel(6,[[kite(0,.35,.62,.19),false]],15),...wheel(6,[[[[0,0],[.26,-.1],[.36,.06]]]])],
  sakura:()=>[...wheel(5,[[blunt(0,.55,1,.36,.5)]],90),...wheel(5,[[kite(0,.13,.36,.07),false]],90)],
  amaranth:()=>[...wheel(6,[[kite(.1,.6,1,.2)]]),...wheel(6,[[kite(.05,.38,.66,.15),false]],30),...wheel(6,[[kite(0,.24,.42,.11)]]),...wheel(6,[[kite(0,.13,.24,.07),false]],30)],
  ribbon:()=>[...wheel(6,[[kite(.1,.62,1,.22)]],30),...wheel(6,[[kite(.1,.58,.9,.22)]]),flat(ngon(12,.34),{up:false}),...wheel(12,[[[[0,0],[.27,-.05],[.27,.05]]]])],
};
/** A twisted head with a folded strip behind it, for heads whose stem has no exact flat fold. */
export const handled=(faces,{w=.86,len=2.6,turn=0}={})=>[...place([flat([[.2,-w*.35],[.9,-w*.95],[len,-w*.95],[len,.05],[.2,.1]],{up:false}),flat([[.2,-w*.3],[.95,-w*.88],[len-.07,-w*.88],[len-.07,.09],[.2,.1]])],{turn}),...faces];
/** Faceted solid of revolution from a profile [[r, z], …]; `bump` alternates the radius to suggest folded ribs. */
export function lathe(n,profile,{turn=0,step=0,cap=true,up=true,c=[0,0]}={}){
  const P=profile.map(([r,z],k)=>[...Array(n)].map((_,i)=>{const p=polar(r,turn+step*k+360*i/n);return [c[0]+p[0],c[1]+p[1],z];})),out=[];
  for(let k=1;k<P.length;k++)for(let i=0;i<n;i++){const j=(i+1)%n,[a,b,d,e]=[P[k-1][i],P[k-1][j],P[k][j],P[k][i]];
    if(profile[k][0]<1e-6)out.push(flat3([a,b,d],{up}));else if(profile[k-1][0]<1e-6)out.push(flat3([a,d,e],{up}));
    else if(step)out.push(flat3([a,b,e],{up}),flat3([b,d,e],{up}));else out.push(flat3([a,b,d,e],{up}));}
  if(cap&&profile.at(-1)[0]>1e-6)out.push(flat3(P.at(-1),{up}));
  return out;
}
/** Regular icosahedron with unit circumradius, one vertex on top. */
export function icosahedron({c=[0,0,0],r=1,skip=()=>false}={}){
  const z=1/sqrt(5),q=2/sqrt(5),N=[0,0,1],S=[0,0,-1],A=[...Array(5)].map((_,i)=>[...polar(q,72*i),z]),B=[...Array(5)].map((_,i)=>[...polar(q,72*i+36),-z]);
  return [...Array(5)].flatMap((_,i)=>{const j=(i+1)%5;return [[N,A[i],A[j]],[A[i],B[i],A[j]],[A[j],B[i],B[j]],[S,B[j],B[i]]];}).filter((_,i)=>!skip(i)).map(t=>flat3(t.map(p=>p.map((v,k)=>c[k]+r*v))));
}
/** Lines of a triangular grid with side a, clipped later to the paper; three directions, one of them along x. */
export function triGrid(w,h,a,{along='x',k='F'}={}){
  const s=a*sqrt(3)/2,out=[],D=w+h,xy=along==='x'?p=>p:([x,y])=>[y,x],[W,H]=along==='x'?[w,h]:[h,w];
  for(let y=0;y<=H+1e-9;y+=s)out.push({a:xy([0,y]),b:xy([W,y]),k});
  for(let x=-Math.ceil(2*D/a)*a;x<=2*D;x+=a)out.push({a:xy([x,0]),b:xy([x+H/sqrt(3),H]),k},{a:xy([x,0]),b:xy([x-H/sqrt(3),H]),k});
  return out.filter(l=>[l.a,l.b].some(p=>p[0]>-D&&p[0]<2*D)&&clipSeg(l,rect(w,h)));
}
const clipSeg=({a,b},P)=>{let lo=0,hi=1;for(let i=0;i<P.length;i++){const x=sideOf(P[i],P[(i+1)%P.length],a),y=sideOf(P[i],P[(i+1)%P.length],b),d=y-x;if(abs(d)<1e-9){if(x<1e-6)return false;continue;}const t=-x/d;d>0?lo=max(lo,t):hi=min(hi,t);}return hi-lo>1e-6;};
export const facesOf=st=>st.faces.map(f=>({at:f.at,up:f.up}));
