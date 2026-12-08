import {bmlAdvance,CLASSIC,TRAIN} from "./bml.mjs";
// A presentation transition between two exact source half-steps. Car identity
// is stable in the vendored state; no new movement decision is made here.
export function bmlMotion(from,to=from){
  const {W,H}=from.net,a=from.sim,b=to.sim;
  if(from.net!==to.net||a.pos.length!==b.pos.length)throw Error("BML transition mismatch");
  const n=a.pos.length,coords=new Int16Array(n*4);
  for(let k=0;k<n;k++){
    const cell=a.pos[k],next=b.pos[k],species=a.species[k];
    if(cell<0||next<0||species!==b.species[k]||!(species===1||species===2))throw Error("Non-torus BML state");
    const x=cell%W,y=H-1-Math.floor(cell/W);let dx=0,dy=0;
    if(next!==cell){
      if(species===1&&next===Math.floor(cell/W)*W+(x+1)%W)dx=1;
      else if(species===2&&next===((Math.floor(cell/W)+1)%H)*W+x)dy=-1;
      else throw Error("Unexpected BML display move");
    }
    const i=4*k;coords[i]=x;coords[i+1]=y;coords[i+2]=dx;coords[i+3]=dy;
  }
  return {from,to,W,H,n,coords,species:a.species};
}
const mod=(x,m)=>((x%m)+m)%m;
// Emit the primary cell and, at a wrapped edge, its clipped continuation.
// At t=0 and t=1 the primary cells are exactly the source grid's cells.
export function interpolatedCells(motion,t,emit){
  const {W,H,n,coords,species}=motion,f=Math.max(0,Math.min(1,t));
  for(let k=0;k<n;k++){
    const i=4*k,x=mod(coords[i]+coords[i+2]*f,W),y=mod(coords[i+1]+coords[i+3]*f,H),s=species[k];
    emit(x,y,s,k,false);
    if(x+1>W)emit(x-W,y,s,k,true);
    if(y+1>H)emit(x,y-H,s,k,true);
  }
}
export function bmlCanvasLayout(width,height,dpr,W,H){
  const ratio=Math.max(1,Math.min(dpr||1,2)),pw=Math.round(width*ratio),ph=Math.round(height*ratio);
  const cell=Math.floor(Math.min(pw/W,ph/H));
  if(!pw||!ph||cell<1)return null;
  return {pw,ph,cell,x:Math.floor((pw-W*cell)/2),y:Math.floor((ph-H*cell)/2),W,H,pad:Math.min(Math.floor((cell-1)/2),Math.max(1,Math.floor(cell*.08)))};
}
export function nextMotion(state,rule){
  if(rule!==CLASSIC&&rule!==TRAIN)throw RangeError("BML rule");
  return bmlMotion(state,bmlAdvance(state,rule));
}
