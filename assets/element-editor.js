/* Owner presentation editor. Source, proof payloads and executable markup remain unchanged. */
(() => {
  "use strict";
  const path=location.pathname.replace(/\/$/,"");
  const page=!path?"/index.html":path.endsWith(".html")?path:path+".html";
  const selector="[data-ow-element]";
  if(!document.querySelector(selector))return;
  const ui="data-ow-editor-ui",make=(name,text,cls)=>{const el=document.createElement(name);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;};
  const button=(text,label,fn,cls)=>{const el=make("button",text,cls);el.type="button";el.setAttribute("aria-label",label);el.title=label;el.addEventListener("click",fn);return el;};
  const originals=new WeakMap(),edits=new Map();let owner=false,enabled=false,selected=null,saving=false;
  const fields=e=>(e.dataset.owFields||"").split(",").filter(Boolean);
  const textNodes=e=>Array.from(e.childNodes).filter(n=>n.nodeType===Node.TEXT_NODE);
  function original(e){
    if(originals.has(e))return originals.get(e);
    const values={_description:e.getAttribute("aria-description")};
    for(const k of fields(e)){
      if(k==="annotation")values[k]="";
      else if(k.startsWith("text:"))values[k]=textNodes(e)[Number(k.slice(5))]?.textContent??"";
      else values[k]=e.getAttribute(k)??"";
    }
    originals.set(e,values);return values;
  }
  function apply(e,row){
    if(!e||!row||e.dataset.owBaseline!==row.baseline)return;
    const base=original(e);
    for(const k of fields(e)){
      const v=Object.hasOwn(row.changes,k)?row.changes[k]:base[k];
      if(typeof v!=="string")continue;
      if(k==="annotation"){
        if(v){e.dataset.owAnnotation=v;e.setAttribute("aria-description","Owner note: "+v);}
        else if(e.hasAttribute("data-ow-annotation")){delete e.dataset.owAnnotation;if(base._description===null)e.removeAttribute("aria-description");else e.setAttribute("aria-description",base._description);}
      }else if(k.startsWith("text:")){
        const n=textNodes(e)[Number(k.slice(5))];if(n&&n.textContent!==v)n.textContent=v;
      }else if(["title","aria-label","alt","placeholder","src","href"].includes(k)&&e.getAttribute(k)!==v)e.setAttribute(k,v);
    }
    if(Object.keys(row.changes).length)e.dataset.owEdited="true";else delete e.dataset.owEdited;
  }
  function applyAll(){
    document.querySelectorAll(selector).forEach(e=>{const row=edits.get(e.dataset.owElement);if(row)apply(e,row);});
  }
  const toolbar=make("div",undefined,"ow-editor-toolbar");toolbar.setAttribute(ui,"");
  const toggle=button("✎","Edit site",()=>setMode(!enabled),"ow-editor-toggle");
  toggle.setAttribute("aria-pressed","false");
  const parent=button("↑","Select parent element",()=>{if(selected)choose(selected.parentElement?.closest(selector));},"ow-editor-parent");parent.hidden=true;
  const hint=make("span","Point or tap, then pencil","ow-editor-hint");hint.hidden=true;
  const next=button("›","Select next element",()=>step(1),"ow-editor-step");
  const prev=button("‹","Select previous element",()=>step(-1),"ow-editor-step");next.hidden=prev.hidden=true;
  toolbar.append(hint,prev,next,parent,toggle);toolbar.hidden=true;document.body.append(toolbar);
  const pencil=button("✎","Edit selected element",openEditor,"ow-editor-pencil");pencil.setAttribute(ui,"");pencil.hidden=true;document.body.append(pencil);
  const outline=make("div",undefined,"ow-editor-outline");outline.setAttribute(ui,"");outline.hidden=true;document.body.append(outline);
  const tooltip=make("div",undefined,"ow-editor-note");tooltip.setAttribute(ui,"");tooltip.setAttribute("role","note");tooltip.hidden=true;document.body.append(tooltip);
  const dialog=make("dialog",undefined,"ow-editor-dialog");dialog.setAttribute(ui,"");dialog.setAttribute("aria-label","Edit element");
  const heading=make("h2","Edit element"),context=make("p",undefined,"ow-editor-context"),status=make("p",undefined,"ow-editor-status");status.setAttribute("role","status");
  const form=make("form",undefined,"ow-editor-form"),inputs=make("div",undefined,"ow-editor-fields");
  const save=button("Save changes","Save changes",()=>submit(false),"ow-editor-save"),reset=button("Restore original","Restore original",()=>submit(true)),close=button("Cancel","Cancel",()=>dialog.close());
  const controls=make("div",undefined,"ow-editor-actions");controls.append(save,reset,close);form.append(inputs,controls);form.addEventListener("submit",e=>{e.preventDefault();submit(false);});
  dialog.append(heading,context,status,form);document.body.append(dialog);
  let editing=null,controlsMap=new Map();
  function visible(e){return e?.isConnected&&e.getClientRects().length>0&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0;}
  function setMode(on){enabled=owner&&on;toggle.setAttribute("aria-pressed",String(enabled));toggle.title=enabled?"Exit editing mode":"Edit site";toggle.setAttribute("aria-label",toggle.title);hint.hidden=parent.hidden=next.hidden=prev.hidden=!enabled;document.documentElement.classList.toggle("ow-edit-mode",enabled);if(!enabled)choose(null);}
  function step(direction){
    const list=Array.from(document.querySelectorAll(selector)).filter(visible);
    if(!list.length)return;
    const i=list.indexOf(selected),n=list[(i<0?(direction>0?0:list.length-1):((i+direction+list.length)%list.length))];
    choose(n);n.scrollIntoView({block:"nearest",inline:"nearest",behavior:"instant"});position();
  }
  function choose(e){
    selected=enabled&&visible(e)?e:null;
    hint.textContent=selected?"<"+selected.tagName.toLowerCase()+">":"Point or tap, then pencil";
    parent.disabled=!selected?.parentElement?.closest(selector);position();
  }
  function position(){
    if(!selected||!visible(selected)||dialog.open){pencil.hidden=outline.hidden=true;return;}
    const r=selected.getBoundingClientRect(),x=Math.max(1,Math.min(innerWidth-36,r.right-14)),y=Math.max(1,Math.min(innerHeight-36,r.top-12));
    if(r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth){pencil.hidden=outline.hidden=true;return;}
    Object.assign(outline.style,{left:Math.max(0,r.left)+"px",top:Math.max(0,r.top)+"px",width:Math.max(0,Math.min(innerWidth,r.right)-Math.max(0,r.left))+"px",height:Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top))+"px"});
    Object.assign(pencil.style,{left:x+"px",top:y+"px"});pencil.hidden=outline.hidden=false;
  }
  function target(e){return e instanceof Element&&!e.closest("["+ui+"]")?e.closest(selector):null;}
  document.addEventListener("pointerover",e=>{
    const t=target(e.target);if(enabled&&t&&e.pointerType!=="touch")choose(t);
    else if(!enabled&&t?.dataset.owAnnotation){tooltip.textContent="Owner note: "+t.dataset.owAnnotation;const r=t.getBoundingClientRect();tooltip.style.left=Math.max(8,Math.min(innerWidth-240,r.left))+"px";tooltip.style.top=Math.max(8,Math.min(innerHeight-100,r.bottom+5))+"px";tooltip.hidden=false;}
    else if(!enabled)tooltip.hidden=true;
  },true);
  document.addEventListener("focusin",e=>{const t=target(e.target);if(enabled&&t)choose(t);},true);
  let pointerType="mouse",touchAlreadySelected=false;
  document.addEventListener("pointerdown",e=>{pointerType=e.pointerType;touchAlreadySelected=selected===target(e.target);},true);
  document.addEventListener("click",e=>{
    if(!enabled||dialog.open)return;
    const t=target(e.target);if(!t)return;
    const control=e.target.closest("a[href],button,input,select,textarea,summary,[role=button]");
    // Actual links/controls remain usable. Mouse/keyboard users select via
    // hover/focus; on touch the first tap selects, the second activates.
    if(control&&(e.detail===0||pointerType!=="touch"||touchAlreadySelected)){choose(t);return;}
    e.preventDefault();e.stopImmediatePropagation();choose(t);
    if(control)hint.textContent="Tap again to follow";
  },true);
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&enabled&&!dialog.open){setMode(false);toggle.focus();}},true);
  window.addEventListener("scroll",position,true);window.addEventListener("resize",position);
  const labels={annotation:"Owner note (optional)",href:"Link destination",src:"Image URL",alt:"Image description",title:"Title / tooltip","aria-label":"Accessible label",placeholder:"Placeholder"};
  function openEditor(){
    if(!owner||!selected||!visible(selected)||saving)return;
    editing=selected;const row=edits.get(editing.dataset.owElement),base=original(editing);controlsMap=new Map();inputs.replaceChildren();
    context.textContent="<"+editing.tagName.toLowerCase()+"> · "+(editing.dataset.owProtected?"Source-backed or interactive element: add an owner note without altering its evidence or program.":"Edits change the displayed presentation; reviewed source remains unchanged.");
    status.textContent="";reset.disabled=!row||!Object.keys(row.changes).length;
    for(const k of fields(editing)){
      const wrap=make("label",undefined,"ow-editor-field"),label=make("span",labels[k]||"Text segment "+(Number(k.slice(5))+1));
      const input=make(k==="annotation"||k.startsWith("text:")?"textarea":"input");
      input.value=Object.hasOwn(row?.changes||{},k)?row.changes[k]:base[k];
      if(input.tagName==="TEXTAREA")input.rows=k==="annotation"?3:Math.min(8,Math.max(2,Math.ceil(input.value.length/55)));
      else input.type="text";
      input.maxLength=k==="annotation"?3000:k==="href"||k==="src"?2048:12000;
      wrap.append(label,input);inputs.append(wrap);controlsMap.set(k,input);
    }
    dialog.showModal();position();controlsMap.values().next().value?.focus();
  }
  async function submit(restore){
    if(!owner||!editing||saving)return;
    const element=editing,id=element.dataset.owElement,baseline=element.dataset.owBaseline,base=original(element),row=edits.get(id);
    const changes={};if(!restore)for(const [k,input] of controlsMap){if(input.value!==base[k])changes[k]=input.value;}
    saving=true;save.disabled=reset.disabled=close.disabled=true;status.textContent="Saving…";
    try{
      const response=await fetch("/api/elements",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({page,id,baseline,revision:row?.revision??0,changes})});
      const data=await response.json();if(!response.ok||!data.edit)throw Error(data.error||"Save failed");
      edits.set(id,data.edit);apply(element,data.edit);dialog.close();
    }catch(e){status.textContent=e.message||"Save failed; changes not published.";}
    finally{saving=false;save.disabled=close.disabled=false;reset.disabled=!edits.get(id)||!Object.keys(edits.get(id).changes).length;}
  }
  dialog.addEventListener("cancel",e=>{if(saving)e.preventDefault();});
  dialog.addEventListener("close",()=>{const element=editing;editing=null;choose(matchMedia("(pointer:coarse)").matches?null:element);if(!pencil.hidden)pencil.focus({preventScroll:true});else toggle.focus({preventScroll:true});});
  async function load(){
    try{
      const response=await fetch("/api/elements"+page,{credentials:"same-origin",cache:"no-store",headers:{Accept:"application/json"}});
      if(!response.ok)return;
      const data=await response.json();if(!Array.isArray(data.edits)||typeof data.owner!=="boolean")return;
      for(const row of data.edits)edits.set(row.id,row);
      applyAll();owner=data.owner;toolbar.hidden=!owner;
      // A re-rendered element can receive its matching annotation again.
      const observer=new MutationObserver(records=>{for(const r of records){for(const node of r.addedNodes){if(node.nodeType===1){const all=[...(node.matches(selector)?[node]:[]),...node.querySelectorAll(selector)];for(const e of all){const row=edits.get(e.dataset.owElement);if(row)apply(e,row);}}}}});
      observer.observe(document.body,{childList:true,subtree:true});
    }catch(_){/* Static fallback remains read-only. */}
  }
  load();
})();
