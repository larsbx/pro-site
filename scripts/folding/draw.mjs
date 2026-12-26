// Diagrams for the workbook: a state of the paper, seen from the reader's
// side, with the folds to make next. Flat states show exactly the parts no
// layer covers; solid states are ordered by a binary space partition.
import {add,sub,scale,lerp,dist,dot,mid,area,minus,segMinus,marksOn,pose,boxOf} from './kernel.mjs';
import {part} from './nest.mjs';
import {r2} from '../svg-kit.mjs';
const {hypot,abs,min,max}=Math;

export const INK={front:'#f4cf34',back:'#fffaf0',edge:'#5b4a08',M:'#26307a',V:'#b32d14',mark:'#8b7a3a',arrow:'#0b5f45'};
const pts=ps=>ps.map(p=>r2(p[0])+','+r2(p[1])).join(' ');
const DASH={V:'7 4',M:'11 3 2 3',F:'',C:''};
export const shown=(st,f)=>f.up!==!!st.white?'front':'back';

/** Orthographic camera looking from direction `eye` (z up). */
export function camera(eye=[-.45,-1,.75]){
  const n=scale(1/hypot(...eye),eye),x0=[-n[1],n[0],0],x=scale(1/hypot(...x0),x0),y=[n[1]*x[2]-n[2]*x[1],n[2]*x[0]-n[0]*x[2],n[0]*x[1]-n[1]*x[0]];
  return {n,to:p=>[dot(p,x),dot(p,y)]};
}
const TOP={n:[0,0,1],to:p=>[p[0],p[1]]};

/* Binary space partition of 3-D polygons, painted back to front. */
function bsp(polys,n){
  if(!polys.length)return [];
  const pick=polys.reduce((b,p,i)=>abs(dot(p.nrm,n))>abs(dot(polys[b].nrm,n))?i:b,0),o=polys[pick],front=[],back=[],on=[];
  polys.forEach(p=>{const d=p.at.map(q=>dot(o.nrm,sub(q,o.at[0]))),e=1e-5;
    if(d.every(v=>abs(v)<=e))on.push(p);else if(d.every(v=>v>=-e))front.push(p);else if(d.every(v=>v<=e))back.push(p);
    else{const A=[],B=[];p.at.forEach((q,i)=>{const j=(i+1)%p.at.length,r=p.at[j],u=d[i],v=d[j];if(u>=-e)A.push(q);if(u<=e)B.push(q);
      if((u>e&&v<-e)||(u<-e&&v>e)){const m=lerp(q,r,u/(u-v));A.push(m);B.push(m);}});
      if(A.length>2)front.push({...p,at:A,cut:true});if(B.length>2)back.push({...p,at:B,cut:true});}});
  const toward=dot(o.nrm,n)>=0;on.sort((a,b)=>toward?a.z-b.z:b.z-a.z);
  return toward?[...bsp(back,n),...on,...bsp(front,n)]:[...bsp(front,n),...on,...bsp(back,n)];
}
const normal=ps=>{let s=[0,0,0];ps.forEach((p,i)=>{const a=sub(p,ps[0]),b=sub(ps[(i+1)%ps.length],ps[0]);s=add(s,[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]);});const l=hypot(...s)||1;return scale(1/l,s);};

/** Fit a box of plane points into a frame; y turns downwards. */
function fit(ps,[x,y,w,h],keep){
  const lo=[0,1].map(i=>min(...ps.map(p=>p[i]))),hi=[0,1].map(i=>max(...ps.map(p=>p[i]))),k=min(w/max(1e-6,hi[0]-lo[0]),h/max(1e-6,hi[1]-lo[1]),keep||Infinity);
  const c=[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2];return Object.assign(p=>[x+w/2+(p[0]-c[0])*k,y+h/2-(p[1]-c[1])*k],{k});
}
const shade=(hex,k)=>{const v=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));return '#'+v.map(c=>Math.round(max(0,min(255,c*k))).toString(16).padStart(2,'0')).join('');};

/** The paper alone, as SVG, plus the map from state coordinates to the drawing. */
export function paper(st,frame,{keep,eye,extra=[]}={}){
  const cam=st.flat&&!st.solid?TOP:camera(eye||st.eye),all=[...st.faces.flatMap(f=>f.at.map(cam.to)),...extra.map(p=>cam.to([...p,0].slice(0,3)))],F=fit(all,frame,keep),to=p=>F(cam.to(p.length<3?[...p,0]:p));
  let out='';
  if(st.flat&&!st.solid){
    const P=st.faces.map(f=>f.at.map(p=>[p[0],p[1]])),n=P.length,vis=P.map((p,i)=>{let ps=[p];for(let j=0;j<n&&ps.length;j++)if(j!==i&&st.over(j,i))ps=ps.flatMap(q=>minus(q,P[j]));return ps.filter(q=>abs(area(q))>1e-6);});
    vis.forEach((ps,i)=>ps.forEach(q=>{const c=INK[shown(st,st.faces[i])];out+=`<polygon points="${pts(q.map(to))}" fill="${c}" stroke="${c}" stroke-width=".7"/>`;}));
    for(const m of marksOn(st)){const f=st.faces[m.face];let a=pose(f,m.a),b=pose(f,m.b),ss=[[0,1]];
      for(let j=0;j<n;j++)if(j!==m.face&&st.over(j,m.face))ss=ss.flatMap(s=>segMinus(s,a,b,P[j]));
      for(const [s,t] of ss){const [u,v]=[to(lerp(a,b,s)),to(lerp(a,b,t))];if(dist(u,v)>1.5)out+=`<line x1="${r2(u[0])}" y1="${r2(u[1])}" x2="${r2(v[0])}" y2="${r2(v[1])}" stroke="${INK.mark}" stroke-width=".9" stroke-opacity=".75"/>`;}}
    const seen=new Set();
    P.forEach((p,i)=>p.forEach((a,k)=>{const b=p[(k+1)%p.length];if(st.faces[i].soft?.includes(k))return;let ss=[[0,1]];
      for(let j=0;j<n&&ss.length;j++)if(j!==i&&st.over(j,i))ss=ss.flatMap(s=>segMinus(s,a,b,P[j]));
      for(const [s,t] of ss){const [u,v]=[to(lerp(a,b,s)),to(lerp(a,b,t))];if(dist(u,v)<.8)continue;const key=[pts([u,v]),pts([v,u])].sort()[0];if(seen.has(key))continue;seen.add(key);
        out+=`<line x1="${r2(u[0])}" y1="${r2(u[1])}" x2="${r2(v[0])}" y2="${r2(v[1])}" stroke="${INK.edge}" stroke-width="1.5" stroke-linecap="round"/>`;}}));
  }else{
    const faces=st.nest?part(st):st.faces,list=faces.flatMap((f,i)=>f.at.length<3?[]:tris(f.at).map(at=>({at,i,z:f.z??i,nrm:normal(at)}))).filter(p=>hypot(...p.nrm)>.5&&abs(dot(p.nrm,cam.n))>1e-4);
    for(const p of bsp(list,cam.n)){const f=faces[p.i],facing=dot(p.nrm,cam.n)>0;
      const c=shade(INK[facing!==!!st.white?'front':'back'],.72+.3*abs(dot(p.nrm,[-.35,-.5,.79])));
      out+=`<polygon points="${pts(p.at.map(to))}" fill="${c}" stroke="${c}" stroke-width=".6"/>`;
      f.at.forEach((a,k)=>{const b=f.at[(k+1)%f.at.length];
        p.at.forEach((q,l)=>{const r=p.at[(l+1)%p.at.length],d=sub(b,a),L=hypot(...d)||1,off=x=>{const v=sub(x,a),t=dot(v,d)/L;return hypot(...sub(v,scale(t/L,d)));};
          if(off(q)<1e-5&&off(r)<1e-5){const [u,v]=[to(q),to(r)];out+=`<line x1="${r2(u[0])}" y1="${r2(u[1])}" x2="${r2(v[0])}" y2="${r2(v[1])}" stroke="${INK.edge}" stroke-width="1.2" stroke-linecap="round"/>`;}});});}
  }
  return {svg:out,to,k:F.k};
}
// Planar faces stay whole; a face bent by rounding is split so each piece is flat.
const tris=at=>{const n=normal(at);return at.every(p=>abs(dot(n,sub(p,at[0])))<1e-5)?[at]:at.slice(2).map((_,i)=>[at[0],at[i+1],at[i+2]]);};

/** Pattern lines (sheet coordinates) where they can be seen on the paper as it lies. */
export function onPaper(st,lines){
  const P=st.faces.map(f=>f.at.map(p=>[p[0],p[1]])),flip={M:'V',V:'M'};
  return marksOn({...st,marks:lines.map((l,i)=>({...l,k:i}))}).flatMap(m=>{const f=st.faces[m.face],l=lines[m.k],a=pose(f,m.a),b=pose(f,m.b);let ss=[[0,1]];
    P.forEach((q,j)=>{if(j!==m.face&&st.over(j,m.face))ss=ss.flatMap(s=>segMinus(s,a,b,q));});
    return ss.map(([s,t])=>({...l,a:lerp(a,b,s),b:lerp(a,b,t),k:f.up?l.k:flip[l.k]||l.k}));});
}

const label=(p,v,{size=13,fill='#1d2433'}={})=>`<text x="${r2(p[0])}" y="${r2(p[1])}" font-size="${size}" text-anchor="middle" font-weight="650" fill="${fill}" stroke="#fffdf6" stroke-width="3" paint-order="stroke">${v}</text>`;
function arrow(a,b,k){
  const d=dist(a,b);if(d<8)return '';const u=scale(1/d,sub(b,a)),n=[u[1],-u[0]],bend=min(34,d*.3)*(n[1]>0?-1:1),c=add(mid(a,b),scale(bend,n)),e=scale(1/dist(c,b),sub(b,c)),w=[-e[1],e[0]],h=add(b,scale(-9,e));
  return `<path d="M${r2(a[0])} ${r2(a[1])}Q${r2(c[0])} ${r2(c[1])} ${r2(b[0])} ${r2(b[1])}" fill="none" stroke="${INK.arrow}" stroke-width="2"${k==='M'?' stroke-dasharray="3 3"':''}/>`+
    (k==='M'?`<polygon points="${pts([b,add(h,scale(5,w)),h])}" fill="${INK.arrow}"/>`:`<polygon points="${pts([b,add(h,scale(4.5,w)),add(h,scale(-4.5,w))])}" fill="${INK.arrow}"/>`)+
    (k==='X'?`<circle cx="${r2(a[0])}" cy="${r2(a[1])}" r="3" fill="${INK.arrow}"/>`:'');
}
const W=480,H=236;
export const viewBox=`0 0 ${W} ${H}`;
/** One step: the paper with its folds marked, then the result. */
export function diagram({before,after,todo={},single=false}){
  const {lines=[],arrows=[],labels=[],note=''}=todo,extra=[...labels.map(l=>l.p),];
  const one=single||!before,fa=one?[90,20,300,196]:[14,20,204,190],fb=[262,20,204,190];
  let out='';
  if(one){const r=paper(after,fa,{extra});out+=r.svg+over(r);return out;}
  const r=paper(before,fa,{extra});out+=r.svg+over(r);
  const keep=before.flat&&after.flat&&!after.solid&&!before.solid&&boxRatio(before,after)>.45?r.k:undefined;
  out+=`<path d="M226 112h22m-7 -6l8 6l-8 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`+paper(after,fb,{keep}).svg;
  return out;
  function over(r){let o='';
    for(const l of lines){const [u,v]=[r.to(l.a),r.to(l.b)];o+=`<line x1="${r2(u[0])}" y1="${r2(u[1])}" x2="${r2(v[0])}" y2="${r2(v[1])}" stroke="${INK[l.k]||INK.mark}" stroke-width="${l.w||1.9}"${DASH[l.k]?` stroke-dasharray="${DASH[l.k]}"`:''}/>`;}
    for(const a of arrows)o+=arrow(r.to(a.from),r.to(a.to),a.k);
    for(const l of labels){const p=r.to(l.p);if(l.dot)o+=`<circle cx="${r2(p[0])}" cy="${r2(p[1])}" r="3.4" fill="${INK.arrow}"/>`;if(l.t)o+=label(add(p,l.off||[0,l.dot?-8:4]),l.t);}
    if(note)o+=`<text x="${W/2}" y="${H-6}" font-size="13" text-anchor="middle" font-weight="600" fill="currentColor">${note}</text>`;
    return o;}
}
const boxRatio=(a,b)=>{const s=x=>{const {lo,hi}=boxOf(x);return max(hi[0]-lo[0],hi[1]-lo[1]);};return min(s(b)/s(a),1.0);};
