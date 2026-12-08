// D3 scales and axes are shared with the native SVG fallback. Fixed line
// segments and integer return nodes are constructed only when the model changes.
import {MAX_TIME} from "./torus-math.mjs";
import {colors} from "./torus-scene.mjs";
const NS="http://www.w3.org/2000/svg";
function node(tag,attrs={}){
  const el=document.createElementNS(NS,tag);
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
  return el;
}
function visible(el,on){el.setAttribute("visibility",on?"visible":"hidden");}
// The delta in a visible prefix; no work when time advances within a piece.
export function updatePrefix(nodes,before,after){
  for(let i=Math.min(before,after);i<Math.max(before,after);i++)visible(nodes[i],i<after);
  return after;
}
export function createFlatView(root){
  const $=id=>root.querySelector("#psc-"+id),segments=$("segments"),prefix=$("prefix-dots"),cloud=$("cloud-dots"),tip=$("tip"),tail=$("flat-tail");
  const ssr=$("flat-trace"),ssrDots=$("ssr-dots");
  let d3=null,sx=x=>38+268*x,sy=y=>282-268*y,current=null,lines=[],dots=[],lineCount=0,dotCount=0,cloudState=null,lastTime=NaN,lastX=NaN,lastY=NaN;
  const pathCache=new WeakMap();
  function axes(){
    const g=$("grid"),a=$("axes");g.replaceChildren();a.replaceChildren();
    if(d3){sx=d3.scaleLinear([0,1],[38,306]);sy=d3.scaleLinear([0,1],[282,14]);}
    for(const v of [.25,.5,.75])g.append(node("line",{x1:sx(v),y1:14,x2:sx(v),y2:282}),node("line",{x1:38,y1:sy(v),x2:306,y2:sy(v)}));
    if(d3){
      d3.select(a).append("g").attr("transform","translate(0,282)").call(d3.axisBottom(sx).tickValues([0,.25,.5,.75,1]).tickFormat(d3.format(".2~f")));
      d3.select(a).append("g").attr("transform","translate(38,0)").call(d3.axisLeft(sy).tickValues([0,.25,.5,.75,1]).tickFormat(d3.format(".2~f")));
    }else for(const v of [0,.25,.5,.75,1]){
      const tx=node("text",{x:sx(v),y:297,"text-anchor":"middle"}),ty=node("text",{x:32,y:sy(v)+3,"text-anchor":"end"});
      tx.textContent=ty.textContent=v;a.append(tx,ty);
    }
  }
  function applyLine(el,p,q){
    el.setAttribute("x1",sx(p[0]));el.setAttribute("y1",sy(p[1]));el.setAttribute("x2",sx(q[0]));el.setAttribute("y2",sy(q[1]));
  }
  function prepare(plan){
    current=plan;lineCount=dotCount=0;cloudState=null;lastTime=lastX=lastY=NaN;
    segments.replaceChildren();prefix.replaceChildren();
    if(d3){
      lines=d3.select(segments).selectAll("line").data(plan.flatPieces).join("line").attr("visibility","hidden")
        .attr("x1",s=>sx(s.p[0])).attr("y1",s=>sy(s.p[1])).attr("x2",s=>sx(s.q[0])).attr("y2",s=>sy(s.q[1])).nodes();
    }else{
      lines=plan.flatPieces.map(s=>{const el=node("line",{visibility:"hidden"});applyLine(el,s.p,s.q);return el;});
      segments.append(...lines);
    }
    const n=Math.min(MAX_TIME+1,plan.samples.n),pts=Array.from({length:n},(_,i)=>i);
    if(d3){
      dots=d3.select(prefix).selectAll("circle").data(pts).join("circle").attr("r",1.8).attr("visibility","hidden")
        .attr("cx",i=>sx(plan.samples.xy[2*i])).attr("cy",i=>sy(plan.samples.xy[2*i+1])).attr("fill",i=>colors[plan.samples.word[i]]).nodes();
    }else{
      dots=pts.map(i=>node("circle",{cx:sx(plan.samples.xy[2*i]),cy:sy(plan.samples.xy[2*i+1]),r:1.8,fill:colors[plan.samples.word[i]],visibility:"hidden"}));
      prefix.append(...dots);
    }
    visible(ssr,false);visible(ssrDots,false);visible(tail,false);visible(cloud,false);
  }
  function pathsFor(plan){
    if(pathCache.has(plan))return pathCache.get(plan);
    const out=["","",""],{word,xy,n}=plan.samples;
    for(let i=0;i<n;i++)out[word[i]]+="M"+sx(xy[2*i]).toFixed(2)+","+sy(xy[2*i+1]).toFixed(2)+"h.04 ";
    pathCache.set(plan,out);return out;
  }
  function draw(plan,frame){
    if(current!==plan)prepare(plan);
    if(lastTime!==frame.time){
      lineCount=updatePrefix(lines,lineCount,frame.flatCompleted);
      if(frame.flatTail){applyLine(tail,...frame.flatTail);visible(tail,true);}else visible(tail,false);
      const [x,y]=frame.flatCursor;
      if(x!==lastX||y!==lastY){tip.setAttribute("cx",sx(x));tip.setAttribute("cy",sy(y));lastX=x;lastY=y;}
      lastTime=frame.time;
    }
    if(cloudState!==frame.cloud){
      if(frame.cloud){const paths=pathsFor(plan);for(let l=0;l<3;l++)$("dot"+l).setAttribute("d",paths[l]);}
      visible(cloud,frame.cloud);prefix.setAttribute("display",frame.cloud?"none":"inline");cloudState=frame.cloud;
    }
    if(!frame.cloud)dotCount=updatePrefix(dots,dotCount,frame.sampleCount);
  }
  axes();
  return {draw,useD3(lib){d3=lib;axes();}};
}
