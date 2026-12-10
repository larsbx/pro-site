/* Source-reviewed posts/comments plus device-local, unpublished drafts.
   Text is rendered as text nodes; nothing is sent to a server. */
(() => {
  "use strict";
  const bundle=globalThis.OWJournal;
  if (!bundle || !Array.isArray(bundle.targets) || !Array.isArray(bundle.entries) || document.getElementById("ow-journal-dialog")) return;
  const targets=new Map(bundle.targets.map(t=>[t.key,t]));
  const storageKey="ow-journal-drafts-v1";
  const key=/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,159}$/;
  const kinds={post:"Blog post",comment:"Comment",note:"Note"};
  const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
  const btn=(text,fn,cls)=>{const n=make("button",text,cls);n.type="button";n.addEventListener("click",fn);return n;};
  const valid=d=>d&&typeof d.id==="string"&&key.test(d.id)&&typeof d.target==="string"&&key.test(d.target)&&Object.hasOwn(kinds,d.kind)&&typeof d.title==="string"&&d.title.trim()&&d.title.length<=160&&typeof d.body==="string"&&d.body.trim()&&d.body.length<=30000&&typeof d.created_at==="string"&&Number.isFinite(Date.parse(d.created_at));
  let storageOK=true,drafts=[];
  try {
    const raw=localStorage.getItem(storageKey), parsed=raw?JSON.parse(raw):[];
    if(!Array.isArray(parsed))throw Error("invalid draft store");
    drafts=parsed.filter(valid);
  } catch (_) {storageOK=false;}
  let active=null, opener=null, editing=null;
  const triggers=[];
  const dialog=make("dialog",undefined,"ow-journal-dialog");dialog.id="ow-journal-dialog";dialog.setAttribute("aria-labelledby","ow-journal-title");dialog.setAttribute("aria-modal","true");
  const header=make("header",undefined,"ow-journal-head"), heading=make("h2","Journal");heading.id="ow-journal-title";
  const close=btn("Close",closeJournal);close.setAttribute("aria-label","Close journal");
  header.append(heading,close);
  const body=make("div",undefined,"ow-journal-body"), context=make("p",undefined,"ow-journal-context"), status=make("p",undefined,"ow-journal-status");
  status.setAttribute("role","status");
  const published=make("section",undefined,"ow-journal-entries"), local=make("section",undefined,"ow-journal-entries");
  const controls=make("div",undefined,"ow-journal-controls"), newButton=btn("New draft",()=>formOpen(null)),exportButton=btn("Export drafts",exportDrafts);
  controls.append(newButton,exportButton);
  const form=make("form",undefined,"ow-journal-form");form.hidden=true;
  const field=(label,control)=>{const n=make("label",label);n.append(control);return n;};
  const kind=make("select");kind.name="kind";
  for(const [v,label] of Object.entries(kinds)){const o=make("option",label);o.value=v;kind.append(o);}
  const title=make("input");title.name="title";title.type="text";title.maxLength=160;title.required=true;title.placeholder="Title";
  const text=make("textarea");text.name="body";text.rows=6;text.maxLength=30000;text.required=true;text.placeholder="Write your own text…";
  const reply=make("select");reply.name="reply_to";
  const replyField=field("Reply to a published post (optional)",reply);replyField.hidden=true;
  kind.addEventListener("change",()=>{replyField.hidden=kind.value!=="comment";if(replyField.hidden)reply.value="";});
  const actions=make("div",undefined,"ow-journal-controls"),save=make("button","Save local draft");save.type="submit";
  actions.append(save,btn("Cancel",()=>{form.hidden=true;newButton.focus();}));
  form.append(field("Entry type",kind),field("Title",title),replyField,field("Text",text),actions);
  form.addEventListener("submit",e=>{
    e.preventDefault();if(!active||!title.value.trim()||!text.value.trim())return;
    const d={id:editing?.id||("j-"+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2))),target:active.key,kind:kind.value,title:title.value.trim(),body:text.value.trim(),created_at:editing?.created_at||new Date().toISOString()};
    if(kind.value==="comment"&&reply.value)d.reply_to=reply.value;
    if(!valid(d))return;
    drafts=drafts.filter(x=>x.id!==d.id).concat(d);persist();form.hidden=true;refresh();newButton.focus();
  });
  body.append(context,status,published,local,controls,form);dialog.append(header,body);document.body.append(dialog);
  function persist(){
    try{localStorage.setItem(storageKey,JSON.stringify(drafts));storageOK=true;}
    catch(_){storageOK=false;}
  }
  function exportDrafts(){
    const data={schema_version:1,entries:drafts};
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+"\n"],{type:"application/json"}));
    const a=make("a");a.href=url;a.download="open-workspace-journal-drafts.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  function formOpen(d){
    editing=d;kind.value=d?.kind||"note";title.value=d?.title||"";text.value=d?.body||"";
    reply.replaceChildren();const empty=make("option","No reply");empty.value="";reply.append(empty);
    for(const post of bundle.entries.filter(e=>e.target===active.key&&e.kind==="post")){const o=make("option",post.title);o.value=post.id;reply.append(o);}
    reply.value=d?.reply_to||"";replyField.hidden=kind.value!=="comment";form.hidden=false;title.focus();
  }
  function entry(d,draft){
    const article=make("article",undefined,"ow-journal-entry"),meta=make("p",kinds[d.kind]+" · "+(draft?"Device-local draft":"Published")+" · "+d.created_at.slice(0,10),"ow-journal-meta");
    article.append(meta,make("h4",d.title),make("p",d.body,"ow-journal-text"));
    if(d.reply_to){const parent=bundle.entries.find(x=>x.id===d.reply_to);if(parent)article.append(make("p","In reply to: "+parent.title,"ow-journal-meta"));}
    if(draft){
      const actions=make("div",undefined,"ow-journal-controls");
      actions.append(btn("Edit",()=>formOpen(d)),btn("Delete",()=>{if(confirm("Delete this device-local draft?")){drafts=drafts.filter(x=>x.id!==d.id);persist();form.hidden=true;refresh();}}));article.append(actions);
    }
    return article;
  }
  function refresh(){
    if(!active)return;
    const pub=bundle.entries.filter(e=>e.target===active.key),priv=drafts.filter(e=>e.target===active.key);
    heading.textContent="Journal";context.textContent=active.title+" · "+active.key;
    status.textContent=storageOK?"Drafts are stored in this browser only. They are not published or synced.":"Browser storage is unavailable; drafts may disappear on reload. Export to keep them.";
    published.replaceChildren(make("h3","Published writing"),...(pub.length?pub.map(e=>entry(e,false)):[make("p","No published posts, comments or notes yet.","ow-journal-empty")]));
    local.replaceChildren(make("h3","Your drafts on this device"),...(priv.length?priv.map(e=>entry(e,true)):[make("p","No local drafts for this section.","ow-journal-empty")]));
    exportButton.disabled=!drafts.length;updateCounts();
  }
  function updateCounts(){
    for(const {node,target} of triggers){
      const pub=bundle.entries.filter(e=>e.target===target.key).length,priv=drafts.filter(e=>e.target===target.key).length;
      node.textContent="Journal"+(pub+priv?" ("+(pub+priv)+")":"");
      node.setAttribute("aria-label","Journal for "+target.title+(pub+priv?", "+(pub+priv)+" entries":""));
    }
  }
  function open(t,b){
    if(dialog.open)return;
    active=t;opener=b;form.hidden=true;editing=null;refresh();b.setAttribute("aria-expanded","true");
    if(typeof dialog.showModal==="function")dialog.showModal();else dialog.setAttribute("open","");
    body.scrollTop=0;close.focus();
  }
  function closeJournal(){if(typeof dialog.close==="function")dialog.close();else{dialog.removeAttribute("open");restore();}}
  function restore(){form.hidden=true;editing=null;active=null;if(opener){opener.setAttribute("aria-expanded","false");opener.focus({preventScroll:true});opener=null;}}
  dialog.addEventListener("close",restore);
  dialog.addEventListener("click",e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeJournal();});
  const attached=new WeakMap();
  function mount(el,t){
    if(!el||el.closest("#ow-journal-dialog")||(!bundle.lab&&!el.closest("main")))return;
    if(attached.has(el))return;attached.set(el,t.key);
    const n=btn("Journal",()=>open(t,n),"ow-journal-trigger");
    n.dataset.journalOpen=t.key;n.setAttribute("aria-haspopup","dialog");n.setAttribute("aria-controls",dialog.id);n.setAttribute("aria-expanded","false");
    triggers.push({node:n,target:t});
    if(el.matches("details")){
      const summary=el.querySelector(":scope > summary");
      if(summary){const row=make("div",undefined,"ow-journal-row");row.append(n);summary.after(row);return;}
    }
    const h=el.matches("h1,h2,h3,h4")?el:el.querySelector(":scope > h1,:scope > h2,:scope > h3,:scope > h4,:scope > header h1,:scope > header h2,:scope > header h3,:scope > .record-entry .record-summary h3,:scope > .visual-gallery-head h2,:scope > .theorem-header h3,:scope > .contributions-heading h2,:scope > .area-heading h2,:scope > .container .area-heading h2");
    if(h&&!h.closest("summary")){
      if(h.parentElement.classList.contains("ow-journal-heading"))h.parentElement.append(n);
      else{const wrap=make("div",undefined,"ow-journal-heading");h.before(wrap);wrap.append(h,n);}
    }else{const row=make("div",undefined,"ow-journal-row");row.append(n);if(bundle.lab&&el.id==="stage"){row.classList.add("ow-journal-stage");el.prepend(row);}else if(el.matches("p")){n.classList.add("ow-journal-inline");el.append(" ",n);}else el.prepend(row);}
  }
  for(const t of bundle.targets){
    if(bundle.lab&&t.lab!==bundle.lab)continue;
    for(const id of t.ids||[]){if(id.startsWith("register-T-")&&document.getElementById(t.key))continue;mount(document.getElementById(id),t);}
    if(bundle.lab&&t.selector)mount(document.querySelector(t.selector),t);
  }
  document.querySelectorAll("[data-journal-key]").forEach(el=>{const t=targets.get(el.dataset.journalKey);if(t)mount(el,t);});
  updateCounts();
  addEventListener("storage",e=>{if(e.key===storageKey){try{const x=JSON.parse(e.newValue||"[]");drafts=Array.isArray(x)?x.filter(valid):drafts;updateCounts();if(active)refresh();}catch(_){}}});
})();
