import {bmlMotion,nextMotion,interpolatedCells,bmlCanvasLayout} from "./bml-motion.mjs";
import {createRafQueue} from "./raf-queue.mjs";
// One RAF clock; commit actual half-steps, interpolate only their visual
// representation, and never skip a model transition to catch up a slow frame.
export function createBmlStepper(initial,initialRule,{draw,onCommit=()=>{},onRunning=()=>{},request,cancel,reducedMotion=false,initialRate=10}){
  let state=initial,rule=initialRule,rate=initialRate,playing=false,disposed=false,last=null,motion=null,progress=0,staticMotion=bmlMotion(state);
  function commit(next){
    state=next;staticMotion=bmlMotion(state);motion=null;progress=0;onCommit(state);
  }
  function begin(){if(!motion)motion=nextMotion(state,rule);}
  function redraw(){draw(playing&&motion?motion:staticMotion,playing&&motion&&!reducedMotion?progress:0);}
  const queue=createRafQueue(request,cancel,now=>{
    if(!playing){redraw();return;}
    begin();
    if(last!==null){
      // A long background/suspended frame slows visual playback, not the
      // finite automaton's transition sequence.
      progress+=Math.min(Math.max(0,now-last),100)*rate/1000;
      while(progress>=1){
        const carry=progress-1,next=motion.to;commit(next);begin();progress=carry;
      }
    }
    last=now;redraw();if(playing)queue.schedule();
  });
  function stop(settle,report=true){
    queue.clear();
    if(settle&&motion&&progress>0)commit(motion.to);
    else {motion=null;progress=0;}
    last=null;
    if(playing){playing=false;if(report)onRunning(false);}
  }
  return {
    play(){if(disposed||playing)return;playing=true;last=null;begin();onRunning(true);queue.schedule();},
    pause(){if(disposed)return;stop(true);redraw();},
    step(){if(disposed)return;const next=motion?.to??nextMotion(state,rule).to;stop(false);commit(next);redraw();},
    reset(next,newRule){if(disposed)return;stop(false);rule=newRule;commit(next);redraw();},
    setRate(value){if(Number.isFinite(value))rate=Math.max(1,Math.min(20,value));},
    redraw,
    get playing(){return playing;},
    get state(){return state;},
    dispose(){if(disposed)return;disposed=true;stop(false,false);queue.dispose();}
  };
}
// Stable, integer-device-pixel grid. Canvas dimensions and the cached grid
// raster change only when the viewport or selected grid dimensions change.
export function createBmlCanvas(board,canvas){
  let ctx=null;try{ctx=canvas.getContext("2d");}catch{}
  if(!ctx)return null;
  const bg=document.createElement("canvas"),grid=bg.getContext("2d");
  if(!grid)return null;
  let layout=null,cssW=0,cssH=0,dpr=1;
  const colors=["","#c66e32","#267c91"];
  function measure(){cssW=board.clientWidth;cssH=board.clientHeight;dpr=window.devicePixelRatio||1;}
  function fit(W,H){
    const l=bmlCanvasLayout(cssW,cssH,dpr,W,H);if(!l)return false;
    if(layout&&["pw","ph","cell","W","H","x","y"].every(k=>layout[k]===l[k]))return true;
    layout=l;
    if(canvas.width!==l.pw||canvas.height!==l.ph){canvas.width=l.pw;canvas.height=l.ph;}
    bg.width=l.pw;bg.height=l.ph;
    grid.fillStyle="#eaf1e8";grid.fillRect(0,0,l.pw,l.ph);
    grid.fillStyle="#eff4ed";grid.fillRect(l.x,l.y,l.W*l.cell,l.H*l.cell);
    grid.fillStyle="#d7e4d6";
    for(let x=0;x<=W;x++)grid.fillRect(l.x+x*l.cell,l.y,1,H*l.cell);
    for(let y=0;y<=H;y++)grid.fillRect(l.x,l.y+y*l.cell,W*l.cell,1);
    return true;
  }
  function draw(motion,t){
    if(!fit(motion.W,motion.H))return false;
    const {x,y,cell,pad,W,H}=layout;
    ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(bg,0,0);
    ctx.save();ctx.beginPath();ctx.rect(x,y,W*cell,H*cell);ctx.clip();
    let current=-1;
    interpolatedCells(motion,t,(gx,gy,s)=>{
      if(s!==current){current=s;ctx.fillStyle=colors[s];}
      const size=cell-2*pad;
      ctx.fillRect(x+gx*cell+pad,y+gy*cell+pad,size,size);
    });
    ctx.restore();return true;
  }
  measure();return {measure,draw};
}
