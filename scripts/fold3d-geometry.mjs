// Pure geometry for the 3-D fold stage: no DOM, no three.js, so it is tested
// directly. Sheet coordinates are (x, y) on the table, z points up. A fold
// {a, b, sgn, angle} turns the part of the sheet on side `sgn` of the line
// a→b over that line by `angle` degrees; at 180° each point lands on its
// mirror image, which the exact SVG states and the kernel tests pin down.

const EPS=1e-9;
export const sub=(p,q)=>[p[0]-q[0],p[1]-q[1]];
export const side=(a,b,p)=>{const u=sub(b,a),v=sub(p,a),c=u[0]*v[1]-u[1]*v[0];return Math.abs(c)<EPS?0:Math.sign(c);};
const meet=(a,b,p,q)=>{const u=sub(b,a),cr=(x,y)=>x[0]*y[1]-x[1]*y[0],t=cr(u,sub(a,p))/cr(u,sub(q,p));return [p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])];};

/** The part of a convex polygon on side `sgn` (or on the line) of a→b, in the same orientation. */
export function clip(poly,a,b,sgn){
  return poly.flatMap((p,i)=>{const q=poly[(i+1)%poly.length],sp=side(a,b,p),sq=side(a,b,q),out=[];
    if(sp*sgn>=0)out.push(p);if(sp&&sq&&sp!==sq)out.push(meet(a,b,p,q));return out;});
}
export const rect=(w,h)=>[[0,0],[w,0],[w,h],[0,h]];
export const foot=(a,b,p)=>{const u=sub(b,a),t=((p[0]-a[0])*u[0]+(p[1]-a[1])*u[1])/(u[0]*u[0]+u[1]*u[1]);return [a[0]+t*u[0],a[1]+t*u[1]];};

/**
 * Where a sheet point sits in space under a fold. Points on the fixed side or
 * on the crease stay on the table; points on the flap rotate about the crease,
 * rising first. `lift` raises the flap by one paper thickness at 180° so the
 * layers do not interpenetrate.
 */
export function place(p,fold,lift=0){
  if(!fold||!fold.angle||side(fold.a,fold.b,p)*fold.sgn<=0)return [p[0],p[1],0];
  const c=foot(fold.a,fold.b,p),d=sub(p,c),r=Math.hypot(d[0],d[1]),t=fold.angle*Math.PI/180,k=Math.cos(t);
  return [c[0]+d[0]*k,c[1]+d[1]*k,r*Math.sin(t)+lift*(1-k)/2];
}

/** Flat pieces of the sheet under a fold: the fixed part, then the flap (if any). */
export function pieces(w,h,fold){
  const sheet=rect(w,h);
  if(!fold)return [{poly:sheet,flap:false}];
  return [{poly:clip(sheet,fold.a,fold.b,-fold.sgn),flap:false},{poly:clip(sheet,fold.a,fold.b,fold.sgn),flap:true}].filter(x=>x.poly.length>=3);
}

/** In-plane half-turn (or any spin) of the whole sheet about its centre. */
export function spin(p,w,h,deg){
  if(!deg)return p;
  const t=deg*Math.PI/180,c=Math.cos(t),s=Math.sin(t),x=p[0]-w/2,y=p[1]-h/2;
  return [w/2+x*c-y*s,h/2+x*s+y*c,p[2]];
}

/** Strictly inside a convex polygon (either orientation). */
export function covered(poly,p){const sg=poly.map((a,i)=>side(a,poly[(i+1)%poly.length],p));return sg.every(v=>v&&v===sg[0]);}

/** Smooth start and stop. */
export const ease=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2;

/**
 * The motion between two states, as a list of timed segments
 * [{ms, at(u) -> state}] that end exactly on `to`. Same crease: turn the flap.
 * Leaving a raised flap: lay it back down first. A `via` crease: fold it over
 * and back to make the crease. A change of turn: spin the sheet.
 */
export function transition(from,to){
  const same=(f,g)=>f&&g&&f.a.join()===g.a.join()&&f.b.join()===g.b.join()&&f.sgn===g.sgn;
  const segs=[],with_=(s,fold)=>({...s,fold});
  const swing=(state,fold,a0,a1,per=1800)=>({ms:Math.max(600,Math.abs(a1-a0)/180*per),at:u=>with_(state,{...fold,angle:a0+(a1-a0)*ease(u)})});
  let cur=from;
  if(from.fold&&!same(from.fold,to.fold)&&from.fold.angle){segs.push(swing(from,from.fold,from.fold.angle,0));cur=with_(from,null);}
  if(to.via&&!(to.fold&&same(to.fold,to.via))){
    const base={...cur,fold:null};
    segs.push(swing(base,to.via,0,180,1250),{ms:150,at:()=>with_(base,{...to.via,angle:180})},swing(base,to.via,180,0,1000));
  }
  if((cur.turn||0)!==(to.turn||0)){const a=cur.turn||0,b=to.turn||0,base={...to,fold:null};segs.push({ms:1600,at:u=>({...base,turn:a+(b-a)*ease(u)})});}
  if(to.fold&&same(cur.fold??from.fold,to.fold)){const a=(cur.fold??from.fold).angle||0;segs.push(swing(to,to.fold,a,to.fold.angle));}
  else if(to.fold&&to.fold.angle&&!same(cur.fold,to.fold))segs.push(swing(to,to.fold,0,to.fold.angle));
  segs.push({ms:0,at:()=>to});
  return segs;
}
export const duration=segs=>segs.reduce((t,s)=>t+s.ms,0);
