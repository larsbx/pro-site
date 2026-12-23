// This file is wrapped with the validated, locally generated scene data.
const SVG_NS='http://www.w3.org/2000/svg';
const geometryAttrs=['x','y','width','height','cx','cy','r','x1','x2','y1','y2','rx','ry'];
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
const make=(tag,className,text)=>{
  const element=document.createElement(tag);
  if(className)element.className=className;
  if(text!=null) element.textContent=text;
  return element;
};
let active=null;
// Scenes with a fold program also get a paper view, loaded beside this script.
const scriptBase=document.currentScript&&document.currentScript.src||location.href;
const loaders={};
const FOLD={file:'fold-3d.js',name:'FoldStage'};
const loadPaper=({file,name})=>loaders[name]||(loaders[name]=new Promise((resolve,reject)=>{
  if(window[name])return resolve(window[name]);
  const tag=document.createElement('script');tag.src=new URL(file,scriptBase).href;tag.async=true;
  tag.onload=()=>window[name]?resolve(window[name]):reject(Error('paper view missing'));
  tag.onerror=()=>reject(Error('paper view did not load'));
  document.head.append(tag);
}));
function enhance(figure){
  const key=figure.dataset.pscAnimation;
  const scene=scenes[key];
  if(!scene)return;
  const base=figure.querySelector('.psc-static');
  const caption=figure.querySelector('figcaption');
  if(!base||!caption)return;
  const id='psc-animation-'+key;
  const shell=make('div','psc-player');
  shell.setAttribute('role','group');
  shell.setAttribute('aria-label',scene.title);
  const stage=make('div','psc-stage');
  const svg=document.createElementNS(SVG_NS,'svg');
  svg.setAttribute('viewBox',scene.viewBox||'0 0 480 180');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('focusable','false');
  stage.append(svg);
  const toolbar=make('div','psc-toolbar');
  const button=(label,ariaLabel,tip)=>{
    const node=make('button','psc-control',label);
    node.type='button';
    if(ariaLabel)node.setAttribute('aria-label',ariaLabel);
    node.title=tip;
    return node;
  };
  const previous=button('Previous','Previous step: '+scene.title,'Go to the preceding state');
  const play=button('Play',null,'Play the sequence from the current step; stops at the end');
  play.classList.add('psc-play');
  const next=button('Next','Next step: '+scene.title,'Go to the next state');
  const help=button('Help',null,'What changes, what to notice, and the scope of this example');
  help.classList.add('psc-help');
  help.setAttribute('aria-expanded','false');
  help.setAttribute('aria-controls',id+'-help');
  toolbar.append(previous,play,next,help);
  const progress=make('div','psc-progress');
  const slider=make('input','psc-scrub');
  slider.type='range';slider.min='0';slider.max=String(scene.frames.length-1);slider.step='1';slider.value='0';
  slider.setAttribute('aria-label','Step: '+scene.title);
  slider.setAttribute('aria-describedby',id+'-description');
  const count=make('span','psc-count');
  count.setAttribute('aria-hidden','true');
  progress.append(slider,count);
  const description=make('p','psc-description');
  description.id=id+'-description';
  description.setAttribute('aria-live','polite');
  description.setAttribute('aria-atomic','true');
  const notes=make('div','psc-notes');
  notes.id=id+'-help';notes.hidden=true;
  notes.append(make('p','',scene.help),make('p','','Use Previous, Next or the slider to examine a state. Play advances one step at a time and stops at the final state.'));
  shell.append(stage,toolbar,progress,description,notes);
  let index=0, timer=null, motion=null;
  let moving=[];
  let paper=null;
  function settle(){
    if(motion!==null)cancelAnimationFrame(motion);
    motion=null;
    for(const item of moving)item.node.setAttribute(item.attr,item.final);
    moving=[];
  }
  // Optional authored correspondences: only the same geometric object across
  // adjacent states moves. No interpolation is used to decide mathematics.
  function morph(old){
    const changes=[];
    for(const node of svg.querySelectorAll('[data-motion]')){
      const before=old.get(node.dataset.motion);
      if(!before || before.tagName!==node.tagName)continue;
      for(const attr of geometryAttrs){
        const start=before.getAttribute(attr), final=node.getAttribute(attr);
        if(start===null||final===null||start===final||!/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(start)||!/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(final))continue;
        const a=Number(start),b=Number(final);
        if(!Number.isFinite(a)||!Number.isFinite(b))continue;
        node.setAttribute(attr,start);
        changes.push({node,attr,a,b,final});
      }
      // A polygon keeps its vertex order across states, so its points move vertex by vertex.
      const start=before.getAttribute('points'),final=node.getAttribute('points');
      if(start&&final&&start!==final){
        const a=start.trim().split(/[\s,]+/).map(Number),b=final.trim().split(/[\s,]+/).map(Number);
        if(a.length===b.length&&a.length%2===0&&a.concat(b).every(Number.isFinite)){node.setAttribute('points',start);changes.push({node,attr:'points',a,b,final});}
      }
    }
    if(!changes.length)return;
    moving=changes;
    const t0=performance.now();
    function tick(now){
      const t=Math.min(1,(now-t0)/350),s=t*t*(3-2*t);
      const at=(a,b)=>a+(b-a)*s;
      for(const {node,attr,a,b,final} of changes)node.setAttribute(attr,t===1?final:Array.isArray(a)?a.map((v,i)=>at(v,b[i]).toFixed(2)).join(' '):String(at(a,b)));
      if(t<1)motion=requestAnimationFrame(tick);
      else{motion=null;moving=[];}
    }
    motion=requestAnimationFrame(tick);
  }
  function render(target,animate=false){
    settle();
    const old=animate&&!reduced.matches ?
      new Map(Array.from(svg.querySelectorAll('[data-motion]'),n=>[n.dataset.motion,n])) : new Map();
    const from=index;
    index=Math.max(0,Math.min(scene.frames.length-1,target));
    const frame=scene.frames[index];
    svg.innerHTML=frame.svg;
    if(old.size)morph(old);
    description.textContent=frame.description;
    slider.value=String(index);
    slider.setAttribute('aria-valuetext','Step '+(index+1)+' of '+scene.frames.length);
    count.textContent=(index+1)+' / '+scene.frames.length;
    previous.disabled=index===0;
    next.disabled=index===scene.frames.length-1;
    play.textContent=timer!==null?'Pause':(index===scene.frames.length-1?'Replay':'Play');
    play.title=timer!==null?'Pause on this step':'Play the sequence; stops at the end';
    figure.dataset.pscStep=String(index);
    // The paper view animates any one-step move (Play, Next, Previous, slider), unless motion is reduced.
    if(paper)paper.show(index,!reduced.matches,index>from);
  }
  function pause(){
    if(timer!==null){clearInterval(timer);timer=null;}
    settle();
    play.textContent=index===scene.frames.length-1?'Replay':'Play';
    play.title='Play the sequence; stops at the end';
    description.setAttribute('aria-live','polite');
    if(active===player)active=null;
  }
  function start(){
    if(active && active!==player)active.pause();
    active=player;
    description.setAttribute('aria-live','off');
    if(index===scene.frames.length-1)render(0);
    timer=setInterval(()=>{
      render(index+1,true);
      if(index===scene.frames.length-1){
        // Keep the final authored geometry, without another repeat.
        pause();
      }
    },scene.step||1450);
    play.textContent='Pause';
    play.title='Pause on this step';
  }
  const player={pause,figure};
  previous.addEventListener('click',()=>{pause();render(index-1);});
  next.addEventListener('click',()=>{pause();render(index+1);});
  slider.addEventListener('input',()=>{pause();render(Number(slider.value));});
  help.addEventListener('click',()=>{
    notes.hidden=!notes.hidden;
    help.setAttribute('aria-expanded',String(!notes.hidden));
  });
  play.addEventListener('click',()=>timer!==null?pause():start());
  render(0);
  figure.insertBefore(shell,caption);
  if(scene.three&&typeof window.WebGLRenderingContext==='function'){
    figure.dataset.psc3d='loading';
    loadPaper(scene.stage||FOLD).then(stage3=>{paper=stage3.mount(stage,scene.three);figure.classList.add('psc-3d');figure.dataset.psc3d='ready';paper.show(index,false);})
      .catch(error=>{paper=null;figure.dataset.psc3d='fallback';console.warn('Paper view unavailable; showing drawn frames:',error.message);});
  }
  // No hidden fallback until all controls and the first state exist.
  base.hidden=true;caption.hidden=true;figure.dataset.pscReady='true';
  return player;
}
const players=[];
for(const figure of document.querySelectorAll('figure[data-psc-animation]')){
  try{const player=enhance(figure);if(player)players.push(player);}
  catch(error){console.error('PSC animation unavailable:',figure.dataset.pscAnimation,error);}
}
if(typeof IntersectionObserver==='function'){
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting && active?.figure===entry.target)active.pause();
    }
  });
  for(const {figure} of players)observer.observe(figure);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)active?.pause();});
window.addEventListener('pagehide',()=>active?.pause());
if(typeof reduced.addEventListener==='function')reduced.addEventListener('change',()=>active?.pause());
