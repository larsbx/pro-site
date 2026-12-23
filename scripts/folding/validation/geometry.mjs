// Plane and space geometry over either number system, and an independent
// checker for folded states: isometry, continuity and layer order. It shares
// no code with ../kernel.mjs and only reads the kernel's answer.
export function geometry(F){
  const zero=F.of(0),s=F.sign,sum=xs=>xs.reduce(F.add,zero);
  const minus=(p,q)=>p.map((v,i)=>F.sub(v,q[i])),plus=(p,q)=>p.map((v,i)=>F.add(v,q[i])),times=(k,p)=>p.map(v=>F.mul(k,v));
  const dot=(p,q)=>sum(p.map((v,i)=>F.mul(v,q[i]))),cross=(p,q)=>F.sub(F.mul(p[0],q[1]),F.mul(p[1],q[0]));
  const d2=(p,q)=>{const v=minus(p,q);return dot(v,v);},left=(a,b,p)=>cross(minus(b,a),minus(p,a));
  const same=(p,q)=>p.every((v,i)=>s(F.sub(v,q[i]))===0),mix=(p,q,t)=>plus(p,times(t,minus(q,p)));
  const area2=P=>sum(P.map((p,i)=>cross(p,P[(i+1)%P.length]))),ccw=P=>s(area2(P))<0?[...P].reverse():P;
  const reflect=(a,b,p)=>{const u=minus(b,a),v=minus(p,a);return plus(a,minus(times(F.div(F.mul(F.of(2),dot(u,v)),dot(u,u)),u),v));};
  /** Part of a convex polygon on side k (±1) of a→b; empty when it has no area. */
  const clip=(P,a,b,k=1)=>{const out=[],h=P.map(p=>left(a,b,p)),g=h.map(x=>k*s(x));
    P.forEach((p,i)=>{const j=(i+1)%P.length;if(g[i]>=0)out.push(p);if(g[i]*g[j]<0)out.push(mix(p,P[j],F.div(h[i],F.sub(h[i],h[j]))));});
    return out.length>2&&s(area2(out))?out:[];};
  const meet=(P,R)=>ccw(R).reduce((r,a,i,c)=>r.length?clip(r,a,c[(i+1)%c.length]):r,P);
  /** P without convex R, in convex pieces. */
  const without=(P,R)=>{const c=ccw(R),out=[];let rest=P;c.forEach((a,i)=>{if(!rest.length)return;const b=c[(i+1)%c.length],o=clip(rest,a,b,-1);if(o.length)out.push(o);rest=clip(rest,a,b);});return rest.length?out:[P];};
  const inside=(P,p,strict=false)=>{const c=ccw(P);return c.every((a,i)=>s(left(a,c[(i+1)%c.length],p))>=(strict?1:0));};
  /** Does a stretch of segment ab run through the interior of convex P? */
  const enters=(a,b,P)=>{const c=ccw(P);let lo=zero,hi=F.of(1);for(let i=0;i<c.length;i++){const x=left(c[i],c[(i+1)%c.length],a),y=left(c[i],c[(i+1)%c.length],b),d=F.sub(y,x),k=s(d);
      if(!k){if(s(x)<=0)return false;continue;}const t=F.div(F.sub(zero,x),d);if(k>0){if(s(F.sub(t,lo))>0)lo=t;}else if(s(F.sub(hi,t))>0)hi=t;}return s(F.sub(hi,lo))>0;};

  /** Every distance within each face is kept, and shared corners share an image. `faces`: {poly, at}. */
  function isometry(faces,outline){
    const bad=[],seen=[];
    faces.forEach(({poly,at},f)=>poly.forEach((p,i)=>{
      for(let j=i+1;j<poly.length;j++)if(s(F.sub(d2(p,poly[j]),d2(at[i],at[j]))))bad.push(`face ${f} changes a length`);
      const hit=seen.find(x=>same(x.p,p));if(!hit)seen.push({p,q:at[i]});else if(!same(hit.q,at[i]))bad.push(`face ${f} tears at a corner`);}));
    const abs2=P=>{const a=area2(P);return s(a)<0?F.sub(zero,a):a;};
    if(s(F.sub(sum(faces.map(f=>abs2(f.poly))),abs2(outline))))bad.push('the faces do not cover the sheet once');
    return bad;
  }
  /**
   * Is `over(i, j)` a possible stacking of the flat faces {poly, at, up}? Checks
   * every overlapping pair and triple, every layer crossing a crease, and every
   * pair of creases on one line. Returns the violations.
   */
  function stacking(faces,over){
    const n=faces.length,P=faces.map(f=>ccw(f.at.map(p=>p.slice(0,2)))),bad=[],lap=new Map(),key=(i,j)=>i<j?i*n+j:j*n+i,has=(i,j)=>lap.has(key(i,j));
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const r=meet(P[i],P[j]);if(!r.length)continue;lap.set(key(i,j),r);if(!!over(i,j)===!!over(j,i))bad.push(`faces ${i}, ${j}: no order`);}
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(has(i,j))for(let k=j+1;k<n;k++)if(has(i,k)&&has(j,k)&&over(i,j)===over(j,k)&&over(j,k)===over(k,i)&&meet(lap.get(key(i,j)),P[k]).length)bad.push(`faces ${i}, ${j}, ${k}: cyclic`);
    const creases=[];
    for(let f=0;f<n;f++)faces[f].poly.forEach((p,i,A)=>{const q=A[(i+1)%A.length];for(let h=f+1;h<n;h++){const B=faces[h].poly,a=B.findIndex(x=>same(x,p)),b=B.findIndex(x=>same(x,q));
      if(a>=0&&b>=0)creases.push({f,h,s:[faces[f].at[i].slice(0,2),faces[f].at[(i+1)%A.length].slice(0,2)],folded:faces[f].up!==faces[h].up});}});
    const between=(x,a,b)=>over(x,a)!==over(x,b);
    for(const {f,h,s:e} of creases)for(let o=0;o<n;o++)if(o!==f&&o!==h&&has(o,f)&&has(o,h)&&enters(...e,P[o])&&between(o,f,h))bad.push(`face ${o} pierces crease ${f}|${h}`);
    const G=creases.filter(c=>c.folded),side=c=>s(sum(P[c.f].map(p=>left(...c.s,p))));
    G.forEach((c,i)=>G.slice(i+1).forEach(d=>{if(new Set([c.f,c.h,d.f,d.h]).size<4||s(left(...c.s,d.s[0]))||s(left(...c.s,d.s[1])))return;
      const u=minus(c.s[1],c.s[0]),l=dot(u,u),T=d.s.map(p=>dot(minus(p,c.s[0]),u)),[t0,t1]=s(F.sub(T[1],T[0]))>0?T:[T[1],T[0]];if(s(t1)<=0||s(F.sub(t0,l))>=0)return;
      const k=s(sum(P[d.f].map(p=>left(...c.s,p))));if(k!==side(c))return;
      if(between(d.f,c.f,c.h)!==between(d.h,c.f,c.h))bad.push(`creases ${c.f}|${c.h} and ${d.f}|${d.h} cross`);}));
    return {bad,faces:n,pairs:lap.size,creases:G.length};
  }
  return {F,minus,plus,times,dot,cross,d2,left,same,mix,area2,ccw,reflect,clip,meet,without,inside,isometry,stacking};
}
