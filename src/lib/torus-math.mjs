// Display-only sampling of the original PSC named evidence and translation leaf.
// Frequencies, diagnostic letters and wrap rules are the source viewer's.
export const TAU=2*Math.PI, R=1.67, r=.67, MAX_TIME=192, TRACE_RATE=48;
export const mod=x=>x-Math.floor(x);
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const position=(t,d)=>d.map(x=>mod(t*x));
export function torus(p,eps=0){
  const a=TAU*p[0],b=TAU*p[1],s=r+eps;
  return [(R+s*Math.cos(b))*Math.cos(a),s*Math.sin(b),(R+s*Math.cos(b))*Math.sin(a)];
}
export const cube=p=>p.map(x=>3.5*(x-.5));
export function namedModels(evidence){
  if(evidence.schema!=="psc-rauzy-torus/v1")throw Error("Invalid evidence schema");
  const PHI=(1+Math.sqrt(5))/2,S=2**40;
  const models={fib:{sigma:["01","0"],d:[PHI/(PHI*PHI+1),1/(PHI*PHI+1)]}};
  for(const [key,name] of Object.entries({tri:"tribonacci",flip:"flipped_tribonacci",smith:"smith"})){
    const row=evidence.records.find(x=>x.name===name);
    if(!row||row.status!=="diagnostic"||row.scale_bits!==40||row.points!==8192||
       row.letter.length!==row.points||!/^([012])+$/.test(row.letter))throw Error("Invalid named evidence");
    const [f0,f1]=row.freq_floor.map(x=>x/S);
    models[key]={sigma:row.sigma,d:[-f0,-f1,-(1-f0-f1)],word:Uint8Array.from(row.letter,Number)};
  }
  return models;
}
// Cut at every quotient-face crossing; no line bridges across wrapped faces.
export function splitPieces(d,end=MAX_TIME){
  if(end<=0)return [];
  const ts=[0,end],eps=1e-9;
  for(const v of d)if(v!==0){
    const e=v*end;
    for(let k=Math.floor(Math.min(0,e))+1;k<Math.max(0,e);k++){
      const t=k/v;if(t>eps&&t<end-eps)ts.push(t);
    }
  }
  ts.sort((a,b)=>a-b);
  const out=[];
  for(let i=1;i<ts.length;i++){
    const a=ts[i-1],b=ts[i];if(b-a<eps)continue;
    const lo=d.map(v=>Math.floor(v*(a+b)/2));
    out.push({a,b,p:d.map((v,j)=>clamp(v*a-lo[j],0,1)),q:d.map((v,j)=>clamp(v*b-lo[j],0,1))});
  }
  return out;
}
export function completedPieces(pieces,time){
  let lo=0,hi=pieces.length;
  while(lo<hi){const mid=(lo+hi)>>>1;if(pieces[mid].b<=time)lo=mid+1;else hi=mid;}
  return lo;
}
export function partialPiece(piece,time){
  const f=clamp((time-piece.a)/(piece.b-piece.a),0,1);
  return piece.p.map((v,i)=>v+(piece.q[i]-v)*f);
}
// One immutable full trace buffer per model/form. A tiny mutable tail ends
// precisely at the selected time; regular samples never get overwritten.
export function makeTracePlan(d,cubeMode,max=MAX_TIME){
  if(cubeMode){
    const pieces=splitPieces(d,max),vertices=new Float32Array(pieces.length*6);
    pieces.forEach((s,i)=>{vertices.set(cube(s.p),i*6);vertices.set(cube(s.q),i*6+3);});
    return {cubeMode:true,d,max,pieces,vertices};
  }
  const n=Math.ceil(max*TRACE_RATE),vertices=new Float32Array((n+1)*3);
  for(let i=0;i<=n;i++)vertices.set(torus(d.map(v=>v*i/TRACE_RATE),.018),3*i);
  return {cubeMode:false,d,max,vertices};
}
export function traceFrame(plan,time,tail=new Float32Array(6),headQ){
  time=clamp(time,0,plan.max);headQ??=position(time,plan.d);
  let count,visible=false;
  if(plan.cubeMode){
    const n=completedPieces(plan.pieces,time),s=plan.pieces[n];count=n*2;
    if(s&&time>s.a){tail.set(cube(s.p),0);tail.set(cube(partialPiece(s,time)),3);visible=true;}
  }else{
    const n=Math.min(plan.vertices.length/3-1,Math.floor(time*TRACE_RATE));
    count=n+1;
    if(time>n/TRACE_RATE){
      tail.set(plan.vertices.subarray(3*n,3*n+3),0);
      tail.set(torus(plan.d.map(v=>v*time),.018),3);visible=true;
    }
  }
  return {count,tail,visible,head:plan.cubeMode?cube(headQ):torus(headQ,.032)};
}
export const sampleCount=(model,time,cloud)=>model.word?(cloud?model.word.length:Math.min(model.word.length,Math.floor(clamp(time,0,MAX_TIME))+1)):0;
// Group full return points by letter once. Prefix counts reveal exactly the
// requested initial n integer samples without reallocating GPU geometry.
export function makeSamplePlan(model,cubeMode){
  const n=model.word?.length??0,groups=[[],[],[]],prefix=new Uint16Array((n+1)*3),xy=new Float64Array(n*2),positions=new Float32Array(n*3);
  const count=[0,0,0];
  for(let i=0;i<n;i++){
    const p=position(i,model.d),l=model.word[i],xyz=cubeMode?cube(p):torus(p,.026);
    xy.set(p.slice(0,2),2*i);positions.set(xyz,3*i);
    groups[l].push(...xyz);count[l]++;
    prefix.set(count,(i+1)*3);
  }
  return {n,word:model.word,groups:groups.map(a=>Float32Array.from(a)),prefix,xy,positions};
}
export function letterCount(plan,n,l){return plan.prefix[clamp(n,0,plan.n)*3+l]??0;}

// A bounded cache owns one immutable plan per substitution/form. Neither
// display is allowed to advance its own clock or infer a separate prefix.
export function makeModelPlan(model,cubeMode){
  return {trace:makeTracePlan(model.d,cubeMode),samples:makeSamplePlan(model,cubeMode),
    flatPieces:cubeMode?[]:splitPieces(model.d.slice(0,2))};
}
export function frameAt(plan,time,cloud,tail){
  const trace=plan.trace,d=trace.d,t=clamp(time,0,trace.max),n=Math.floor(t),q=position(t,d);
  const sampleCount=plan.samples.n?(cloud?plan.samples.n:Math.min(n+1,plan.samples.n)):0;
  const completed=completedPieces(plan.flatPieces,t),piece=plan.flatPieces[completed];
  // The cube's right-hand panel is the discrete return section, not the
  // projection of a purported continuous T² Rauzy flow.
  return {time:t,coordinate:q,returnIndex:n,sampleCount,cloud:!!cloud&&plan.samples.n>0,
    trace:traceFrame(trace,t,tail,q),flatCursor:trace.cubeMode?position(n,d.slice(0,2)):q.slice(0,2),
    flatCompleted:completed,flatTail:piece&&t>piece.a?[piece.p,partialPiece(piece,t)]:null};
}
