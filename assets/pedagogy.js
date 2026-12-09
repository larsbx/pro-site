/* Accessible, offline help. One document-owned native modal; triggers in
   Preact islands are SSR'd by Help.jsx and work before/after hydration.
   Geometry is about the help card only, never the scientific model. */
(function () {
  "use strict";
  const dialog = document.getElementById("ped-help-dialog");
  if (!dialog || typeof dialog.showModal !== "function" || document.documentElement.classList.contains("ped-help-ready")) return;
  const closeButton=dialog.querySelector(".ped-help-close");
  const title=document.getElementById("ped-help-title");
  const what=document.getElementById("ped-help-what");
  const why=document.getElementById("ped-help-why");
  const termsPanel=document.getElementById("ped-help-terms");
  const termsList=document.getElementById("ped-help-term-list");
  const description=key=>document.getElementById("ped-desc-"+key);
  let opener=null, backdropDown=false;
  const clamp=(value,min,max)=>Math.max(min,Math.min(value,max));
  // When a diagram has room beside it, keep the subject of the explanation
  // visible rather than covering the graph with the help card. For control
  // topics (and narrow viewports) the trigger itself is the anchor.
  function visualRect(button,rect,vw,vh){
    const key=button.dataset.pedHelp;
    const candidates=document.querySelectorAll(
      '[data-ped-topic="'+key+'"]:is([role="img"],svg,canvas,table,iframe,.entry-visual,.lab-thumb)'
    );
    let best=null,bestNode=null,distance=Infinity;
    for(const node of candidates){
      const r=node.getBoundingClientRect();
      if(r.width<=0||r.height<=0||r.right<=0||r.left>=vw||r.bottom<=0||r.top>=vh) continue;
      const dx=Math.max(r.left-rect.right,rect.left-r.right,0);
      const dy=Math.max(r.top-rect.bottom,rect.top-r.bottom,0);
      const d=Math.hypot(dx,dy);
      if(d<distance){best=r;bestNode=node;distance=d;}
    }
    // Do not anchor a control topic to a distant, unrelated thumbnail.
    if(distance>160) return [];
    const group=bestNode?.closest("[data-ped-visual-group]");
    return group?[group.getBoundingClientRect(),best]:[best];
  }
  function place(){
    if(!dialog.open || !opener) return;
    const rect=opener.getBoundingClientRect(), gap=8, pad=12;
    // Fixed coordinates are relative to this document/iframe viewport.
    const vw=document.documentElement.clientWidth, vh=window.innerHeight;
    const dw=dialog.offsetWidth, dh=dialog.offsetHeight;
    for(const visual of visualRect(opener,rect,vw,vh)){
      const left=visual.left-gap-dw,right=visual.right+gap;
      const leftFits=left>=pad, rightFits=right+dw<=vw-pad;
      if(leftFits||rightFits){
        const x=rightFits&&(!leftFits||vw-visual.right>=visual.left)?right:left;
        dialog.style.left=x+"px";
        dialog.style.top=clamp(rect.top,pad,vh-dh-pad)+"px";
        return;
      }
    }
    const x=clamp(rect.right-dw,pad,vw-dw-pad);
    const below=rect.bottom+gap, above=rect.top-dh-gap;
    const y=below+dh<=vh-pad ? below : above>=pad ? above : Math.max(pad, Math.min(below,vh-dh-pad));
    dialog.style.left=x+"px"; dialog.style.top=y+"px";
  }
  function release(){
    if(!opener) return;
    const previous=opener; opener=null;
    previous.setAttribute("aria-expanded","false");
    if(previous.isConnected && previous.getClientRects().length) previous.focus({preventScroll:true});
  }
  function close(){
    if(dialog.open) dialog.close();
    release();
  }
  function open(button){
    const entry=description(button.dataset.pedHelp);
    if(!entry) return;
    if(dialog.open) close();
    opener=button;
    title.textContent=entry.dataset.pedTitle;
    what.textContent=entry.querySelector("[data-ped-what]").textContent;
    why.textContent=entry.querySelector("[data-ped-why]").textContent;
    if(termsPanel && termsList){
      const terms=document.getElementById("ped-terms-"+button.dataset.pedHelp);
      // Optional terminology must not turn a short pop-out into a long
      // glossary. Each opening starts from the same concise What/Why view.
      termsPanel.open=false;
      termsList.replaceChildren(...(terms ? Array.from(terms.children, node=>node.cloneNode(true)) : []));
      termsPanel.hidden=!terms;
    }
    button.setAttribute("aria-expanded","true");
    dialog.showModal(); dialog.scrollTop=0; place(); closeButton.focus({preventScroll:true});
  }
  document.addEventListener("click",event=>{
    const button=event.target.closest?.("button[data-ped-help]");
    if(!button) return;
    // These clicks must never submit a form, choose a plot marker, open a
    // native disclosure or activate an imported lab's global click handler.
    event.preventDefault();event.stopPropagation();
    open(button);
  },true);
  // Escape is reserved for the active help. Other keystrokes on these
  // buttons must not propagate to model-level shortcuts (e.g. city Space).
  document.addEventListener("keydown",event=>{
    if(dialog.open && event.key==="Escape"){
      event.preventDefault();event.stopImmediatePropagation();close();
    } else if(dialog.open || event.target.closest?.("button[data-ped-help]")){
      event.stopPropagation();
    }
  },true);
  document.addEventListener("keyup",event=>{
    if(dialog.open || event.target.closest?.("button[data-ped-help]")) event.stopPropagation();
  },true);
  dialog.addEventListener("cancel",event=>{event.preventDefault();close();});
  dialog.addEventListener("close",()=>{if(!dialog.open) release();});
  closeButton.addEventListener("click",event=>{event.stopPropagation();close();});
  const outside=event=>{
    const r=dialog.getBoundingClientRect();
    return event.target===dialog && (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom);
  };
  dialog.addEventListener("pointerdown",event=>{backdropDown=outside(event);});
  dialog.addEventListener("click",event=>{
    event.stopPropagation();
    if(backdropDown && outside(event)) close();
    backdropDown=false;
  });
  dialog.addEventListener("toggle",place,true);
  if(typeof ResizeObserver!=="undefined") new ResizeObserver(place).observe(dialog);
  window.addEventListener("resize",place);
  window.addEventListener("scroll",place,{passive:true});

  // For the source-bound imported, imperative laboratories only. A recipe
  // uses stable local selectors and one explicit anchor per topic. It does
  // not reparent original controls or rewrite engine scripts. Dynamic
  // descendants get descriptions after their owning container redraws.
  function describe(node,key){
    node.dataset.pedTopic=key;
    const ids=(node.getAttribute("aria-describedby")||"").split(/\s+/).filter(Boolean);
    const id="ped-desc-"+key;
    if(!ids.includes(id)) node.setAttribute("aria-describedby",[...ids,id].join(" "));
  }
  function makeTrigger(key){
    const entry=description(key);
    if(!entry) throw Error("Missing help topic "+key);
    const b=document.createElement("button");
    b.type="button"; b.className="ped-help-trigger"; b.dataset.pedHelp=key;
    b.setAttribute("aria-label","About "+entry.dataset.pedTitle);
    b.setAttribute("aria-haspopup","dialog");b.setAttribute("aria-controls",dialog.id);b.setAttribute("aria-expanded","false");
    const glyph=document.createElement("span"); glyph.className="ped-help-glyph"; glyph.setAttribute("aria-hidden","true");glyph.textContent="?";
    b.append(glyph);return b;
  }
  function decorate(recipe) {
    for(const {topic,targets,anchor,placement="before",dynamic} of recipe){
      const candidates=document.querySelectorAll(anchor);
      if(candidates.length!==1) throw Error("Help anchor must be unique: "+anchor+" ("+candidates.length+")");
      const a=candidates[0], button=makeTrigger(topic);
      if(placement==="append") a.append(button);
      else if(placement==="corner") {a.classList.add("ped-corner");a.append(button);}
      else if(placement==="overlay") {a.classList.add("ped-visual");a.append(button);}
      else if(placement==="after-inline") a.insertAdjacentElement("afterend",button);
      else {
        const line=document.createElement("div");line.className="ped-help-line";line.append(button);
        a.insertAdjacentElement(placement==="after"?"afterend":"beforebegin",line);
      }
      const apply=()=>{
        const nodes=document.querySelectorAll(targets);
        if(!nodes.length) throw Error("No help targets: "+targets);
        nodes.forEach(node=>describe(node,topic));
      };
      apply();
      if(dynamic) {
        const root=document.querySelector(dynamic);
        if(!root) throw Error("Missing dynamic help root "+dynamic);
        new MutationObserver(apply).observe(root,{childList:true,subtree:true});
      }
    }
  }
  window.PortfolioPedagogy=Object.freeze({decorate});
  document.documentElement.classList.add("ped-help-ready");
})();
