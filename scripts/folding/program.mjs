// A model is a folding program. Each instruction runs on the kernel and
// records what the reader sees: the paper before, the folds to make, the
// paper after, and the motion between them. Text and geometry stay together.
import {onPaper} from './draw.mjs';
import {sheet,fold,turnOver,rotate,unfold,collapse,sideOf,lerp,mirror,add,sub,scale} from './kernel.mjs';
const {abs,hypot}=Math;
/** The part of the line a→b crossing the paper as it lies. */
export function across(st,[a,b],pick){
  const d=sub(b,a),l=hypot(...d);let lo=Infinity,hi=-Infinity;
  st.faces.forEach((f,i)=>{if(pick&&!pick(f,i,st.faces.length))return;const P=f.at.map(p=>[p[0],p[1]]);
    P.forEach((p,k)=>{const q=P[(k+1)%P.length],x=sideOf(a,b,p),y=sideOf(a,b,q);
      for(const [v,s] of [[p,x],[q,y]])if(abs(s)<1e-6){const t=((v[0]-a[0])*d[0]+(v[1]-a[1])*d[1])/l/l;lo=Math.min(lo,t);hi=Math.max(hi,t);}
      if(x*y<-1e-12){const m=lerp(p,q,x/(x-y)),t=((m[0]-a[0])*d[0]+(m[1]-a[1])*d[1])/l/l;lo=Math.min(lo,t);hi=Math.max(hi,t);}});});
  if(!(hi>lo))throw Error('the crease misses the paper');
  return [add(a,scale(lo,d)),add(a,scale(hi,d))];
}
function flapArrow(st,[a,b],move,k,pick){
  // From the furthest part of the flap to where it lands.
  const s=Math.sign(sideOf(a,b,move));let far=null,best=0;
  st.faces.forEach((f,i)=>{if(pick&&!pick(f,i,st.faces.length))return;for(const p of f.at){const v=s*sideOf(a,b,p);if(v>best){best=v;far=[p[0],p[1]];}}});
  if(!far)throw Error('no flap on the moving side');
  const seg=across(st,[a,b],pick),from=lerp(lerp(seg[0],seg[1],.5),far,.72);
  return {from,to:mirror(a,b,from),k};
}
export const solid=(faces,{eye,white=false,outline,nest}={})=>({outline,nest,flat:faces.every(f=>f.at.every(p=>abs(p[2])<1e-9))&&!eye,solid:!!eye,eye,white,drawn:true,marks:[],over:(i,j)=>i>j,
  faces:faces.map(f=>({...f,at:f.at.map(p=>[p[0],p[1],p[2]||0]),poly:f.poly||f.at.map(p=>[p[0],p[1]]),up:f.up??true}))});

/** Folded paper with a drawn finish laid on it: `keep` says which computed faces stay. */
export function dress(st,faces,keep=()=>true){
  const old=st.faces.map((f,i)=>i).filter(i=>keep(st.faces[i])),top=solid(faces).faces,all=[...old.map(i=>st.faces[i]),...top],n=old.length;
  return {...st,faces:all,marks:[],drawn:true,cyclic:true,rank:all.map((_,i)=>i<n?(st.rank?.[old[i]]??old[i]):st.faces.length+i),motion:null,
    over:(i,j)=>i>=n?j<n||i>j:j<n&&st.over(old[i],old[j])};
}

export function program(meta,run){
  const steps=[];let st=null,shelf={};
  const push=(text,after,todo,motions,extra={})=>{if(!text?.trim())throw Error(meta.id+': a step needs its instruction');steps.push({text:text.trim(),before:st,after,todo,motions,...extra});st=after;return api;};
  const api={
    get state(){return st;},
    start(poly,text,{white=false,labels=[],lines=[]}={}){return push(text,sheet(poly,{white}),{labels,lines},[],{single:true});},
    /** Fold and leave folded. */
    fold(line,move,text,{mountain=false,pick,labels,arrows}={}){
      const k=mountain?'M':'V',seg=across(st,line,pick),after=fold(st,line,move,{mountain,pick});
      return push(text,after,{lines:[{a:seg[0],b:seg[1],k}],arrows:arrows||[flapArrow(st,line,move,k,pick)],labels},[after.motion]);},
    /** Several straight folds in one instruction. */
    folds(list,text,{labels}={}){
      let s=st;const lines=[],arrows=[],motions=[];
      for(const [line,move,o={}] of list){const k=o.mountain?'M':'V',seg=across(s,line,o.pick);lines.push({a:seg[0],b:seg[1],k});arrows.push(flapArrow(s,line,move,k,o.pick));s=fold(s,line,move,o);motions.push(s.motion);}
      return push(text,s,{lines,arrows,labels},motions);},
    /** Fold and open again: only the crease stays. The first `show` folds are acted out. */
    crease(list,text,{show=1,labels}={}){
      const L=Array.isArray(list[0][0][0])?list:[list],lines=[],arrows=[],motions=[],marks=[...st.marks];
      L.forEach(([line,move,o={}],i)=>{const k=o.mountain?'M':'V',seg=across(st,line),after=fold(st,line,move,o);lines.push({a:seg[0],b:seg[1],k});
        if(i<show){arrows.push({...flapArrow(st,line,move,k),k:'X'});motions.push(after.motion,{...after.motion,reverse:true});}
        marks.push(...after.creased.slice((st.creased||[]).length));});
      return push(text,{...st,marks,motion:null},{lines,arrows,labels},motions);},
    /** Creases given directly in sheet coordinates (flat sheet only). */
    lines(cs,text,{labels,arrows}={}){return push(text,{...st,marks:[...st.marks,...cs.map(c=>({k:'F',...c}))]},{lines:onPaper(st,cs.map(c=>({w:1.5,k:'F',...c}))),labels,arrows},[]);},
    unfold(text){const after=unfold(st);return push(text,after,{},[{kind:'open'}]);},
    over(text,axis){const after=turnOver(st,axis);return push(text,after,{note:'turn over'},[after.motion]);},
    rotate(deg,text){const after=rotate(st,deg);return push(text,after,{note:'turn'},[after.motion]);},
    collapse(cs,text,o={}){const {labels,arrows,eye,white,nest,bloom,...opt}=o,after={...collapse(st,cs,opt),marks:o.keepMarks?st.marks:[]};if(eye){after.eye=eye;after.solid=true;}after.nest=nest;
      return push(text,after,{lines:onPaper(st,(cs.some(c=>c.k==='U')?after.creased:cs).filter(c=>c.k!=='F'&&!c.quiet).map(c=>({a:c.a,b:c.b,k:c.k,w:1.6}))),labels,arrows},[bloom?{kind:'bloom'}:after.motion]);},
    /** Replace the paper by a drawing made after the booklet's figure. */
    draw(faces,text,o={}){const after=o.on?dress(o.on,faces,o.keep):solid(faces,{white:st?.white,...o});return push(text,after,{labels:o.labels,arrows:o.arrows,lines:o.lines,note:o.note},[{kind:'bloom'}],{drawn:true});},
    /** Begin again from another piece of paper or an earlier stage. */
    fresh(state,text,o={}){st=null;return push(text,o.lines&&!state.solid?{...state,marks:[...state.marks,...o.lines.map(l=>({...l,k:'F'}))]}:state,{labels:o.labels,lines:o.lines&&(state.solid?o.lines:onPaper(state,o.lines)),note:o.note},[],{single:true,...(o.drawn?{drawn:true}:{})});},
    set(state){st=state;return api;},keep(name){shelf[name]=st;return api;},back(name){return shelf[name];},
    /** Words only: the paper does not change shape. */
    say(text,o={}){return push(text,st,o,[]);},
  };
  run(api);
  if(steps.length<2)throw Error(meta.id+': too few steps');
  return {...meta,steps};
}
