import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import {parse} from "node-html-parser"; // already pinned in the Astro lockfile

const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const source=read("../assets/pedagogy.js");
const topics=JSON.parse(read("../assets/pedagogy.json"));

// Test the actual controller against a deliberately small DOM contract.
// This is NOT a browser's native dialog, keyboard or layout implementation.
function harness({w=1280,h=800,x=1050,y=30,support=true,visual=null}={}){
  const elements=new Map(),listeners={},windows={},classes=new Set();
  let document,observer;
  const event=(target,extra={})=>({target,prevented:false,stopped:false,preventDefault(){this.prevented=true;},stopPropagation(){this.stopped=true;},stopImmediatePropagation(){this.stopped=true;},...extra});
  class E{
    constructor(id,attrs={}){this.id=id;this.attrs={...attrs};this.dataset={};this.events={};this.style={};this.isConnected=true;this.textContent="";this.children=[];this.open=false;}
    setAttribute(key,value){this.attrs[key]=String(value);}
    getAttribute(key){return this.attrs[key]??null;}
    addEventListener(name,fn){(this.events[name]??=[]).push(fn);}
    fire(name,e){for(const fn of this.events[name]??[])fn(e);}
    focus(){document.activeElement=this;}
    getClientRects(){return this.isConnected?[this.getBoundingClientRect()]:[];}
    getBoundingClientRect(){return this===dialog?{left:+this.style.left?.replace("px",""),right:+this.style.left?.replace("px","")+this.offsetWidth,top:+this.style.top?.replace("px",""),bottom:+this.style.top?.replace("px","")+this.offsetHeight}:this.rect??{left:x,right:x+44,top:y,bottom:y+44};}
    closest(selector){return selector==="button[data-ped-help]"?(this.dataset.pedHelp?this:this.parent?.closest(selector)):null;}
    append(el){this.children.push(el);el.parent=this;}
    replaceChildren(...els){this.children=els;els.forEach(el=>{el.parent=this;});}
    cloneNode(){const e=new E(this.id,this.attrs);e.dataset={...this.dataset};e.textContent=this.textContent;return e;}
    querySelector(sel){return this.lookup?.[sel]??null;}
    insertAdjacentElement(_,node){this.adjacent=node;}
    showModal(){assert.equal(this.open,false);this.open=true;}
    close(){this.open=false;this.fire("close",event(this));}
    classList={add:()=>{}};
  }
  const add=(id,attrs={})=>{const e=new E(id,attrs);elements.set(id,e);return e};
  const dialog=add("ped-help-dialog"),close=add("close"),title=add("ped-help-title"),what=add("ped-help-what"),why=add("ped-help-why");
  const termsPanel=add("ped-help-terms"),termsList=add("ped-help-term-list");
  const atlasPlaneTerms=add("ped-terms-atlas-plane");
  const def=new E("plane-definition");def.textContent="Parameter plane";
  atlasPlaneTerms.append(def);
  dialog.offsetWidth=Math.min(340,w-24);dialog.offsetHeight=Math.min(235,h-24);
  if(!support)dialog.showModal=undefined;
  dialog.lookup={".ped-help-close":close};
  for(const [key,t] of Object.entries(topics)){
    const e=add("ped-desc-"+key);e.dataset.pedTitle=t.title;
    e.lookup={"[data-ped-what]":{textContent:t.what},"[data-ped-why]":{textContent:t.why}};
  }
  const first=add("first",{"aria-expanded":"false"});first.dataset.pedHelp="atlas-plane";
  const second=add("second",{"aria-expanded":"false"});second.dataset.pedHelp="atlas-width";
  const glyph=new E("glyph");first.append(glyph);
  const anchor=add("anchor"),node=add("node",{"aria-describedby":"existing"});
  let matches=[node];
  document={
    documentElement:{clientWidth:w,classList:{contains:k=>classes.has(k),add:k=>classes.add(k)}},
    getElementById:key=>elements.get(key)??null,
    addEventListener:(n,fn,capture)=>{listeners[n]={fn,capture};},
    createElement:tag=>new E(tag),
    querySelectorAll:sel=>sel==="#anchor"?[anchor]:sel===".dynamic"?matches:visual&&sel.includes('[data-ped-topic="atlas-plane"]')?[{getBoundingClientRect:()=>visual,closest:()=>null}]:[],
    querySelector:sel=>sel==="#anchor"?anchor:null,
    activeElement:null
  };
  const window={innerHeight:h,addEventListener:(n,fn)=>{windows[n]=fn}};
  vm.runInNewContext(source,{document,window,MutationObserver:class{constructor(fn){observer=fn;}observe(){}}});
  const dispatch=(name,target,fields={})=>{const e=event(target,fields);listeners[name]?.fn(e);return e;};
  return {document,window,dialog,close,title,what,why,termsPanel,termsList,atlasPlaneTerms,first,second,glyph,classes,dispatch,event,anchor,node,
    setNodes(nodes){matches=nodes;observer();},resize:()=>windows.resize?.()};
}

test("opens named help with exact What/Why and restores focus on Escape",()=>{
  const h=harness();
  assert.ok(h.classes.has("ped-help-ready"));
  h.first.focus();
  const click=h.dispatch("click",h.glyph);
  assert.ok(click.prevented&&click.stopped);
  assert.ok(h.dialog.open);
  assert.equal(h.title.textContent,topics["atlas-plane"].title);
  assert.equal(h.what.textContent,topics["atlas-plane"].what);
  assert.equal(h.why.textContent,topics["atlas-plane"].why);
  assert.equal(h.first.getAttribute("aria-expanded"),"true");
  assert.equal(h.document.activeElement,h.close);
  const esc=h.dispatch("keydown",h.close,{key:"Escape"});
  assert.ok(esc.prevented&&esc.stopped);
  assert.equal(h.dialog.open,false);
  assert.equal(h.first.getAttribute("aria-expanded"),"false");
  assert.equal(h.document.activeElement,h.first);
});
test("button and backdrop dismissal, switching and noninterference",()=>{
  const h=harness();
  h.dispatch("click",h.first);
  h.close.fire("click",h.event(h.close));
  assert.equal(h.dialog.open,false);
  h.dispatch("click",h.second);
  assert.equal(h.what.textContent,topics["atlas-width"].what);
  const r=h.dialog.getBoundingClientRect();
  const inside=h.event(h.dialog,{clientX:r.left+4,clientY:r.top+4});
  h.dialog.fire("pointerdown",inside);h.dialog.fire("click",inside);
  assert.ok(h.dialog.open);
  const outside=h.event(h.dialog,{clientX:1,clientY:1});
  h.dialog.fire("pointerdown",outside);h.dialog.fire("click",outside);
  assert.equal(h.dialog.open,false);assert.equal(h.document.activeElement,h.second);
  const other={closest:()=>null};
  assert.equal(h.dispatch("click",other).stopped,false);
  assert.equal(h.dispatch("keydown",other,{key:" "}).stopped,false);
  const key=h.dispatch("keydown",h.first,{key:" "});
  assert.equal(key.stopped,true);assert.equal(key.prevented,false);
  assert.equal(h.dispatch("keyup",h.first,{key:" "}).stopped,true);
  assert.equal(h.dispatch("keyup",other,{key:" "}).stopped,false);
});
test("when space permits, the explanation leaves its diagram visible",()=>{
  const left=harness({w:1440,x:1090,y:220,visual:{left:450,right:1130,top:265,bottom:650,width:680,height:385}});
  left.dispatch("click",left.first);
  assert.ok(left.dialog.getBoundingClientRect().right<=442);
  const right=harness({w:1440,x:480,y:220,visual:{left:48,right:500,top:265,bottom:650,width:452,height:385}});
  right.dispatch("click",right.first);
  assert.ok(right.dialog.getBoundingClientRect().left>=508);
});
test("help anchoring stays inside 320/390/desktop viewport at four corners",()=>{
  for(const [w,h] of [[320,480],[390,844],[1440,900]])for(const x of [0,w-44])for(const y of [0,h-44]){
    const a=harness({w,h,x,y});a.dispatch("click",a.first);a.resize();
    const r=a.dialog.getBoundingClientRect();
    assert.ok(r.left>=12&&r.top>=12&&r.right<=w-12&&r.bottom<=h-12,JSON.stringify({w,h,x,y,r}));
  }
});
test("native dialog unavailable: no dead visible help buttons",()=>{
  const h=harness({support:false});
  assert.ok(!h.classes.has("ped-help-ready"));
  assert.equal(h.window.PortfolioPedagogy,undefined);
  assert.match(read("../assets/pedagogy.css"),/button\.ped-help-trigger\{display:none!important\}/);
});
test("guided decoration preserves existing descriptions and annotates replacement rows",()=>{
  const h=harness();
  h.window.PortfolioPedagogy.decorate([{
    topic:"atlas-plane",targets:".dynamic",anchor:"#anchor",placement:"overlay",dynamic:"#anchor"
  }]);
  assert.equal(h.node.getAttribute("aria-describedby"),"existing ped-desc-atlas-plane");
  h.setNodes([h.node,h.second]);
  assert.equal(h.node.getAttribute("aria-describedby"),"existing ped-desc-atlas-plane");
  assert.equal(h.second.getAttribute("aria-describedby"),"ped-desc-atlas-plane");
  assert.equal(h.anchor.children[0].dataset.pedHelp,"atlas-plane");
});
test("every static imported visual and control is covered by a unique recipe anchor",()=>{
  const all=new Set();
  for(const name of ["fold-lab","mechanical-metamaterials","gridlock-city"]){
    const guided=read("../demos/guided/"+name+".html");
    const match=guided.match(/window\.PortfolioPedagogy\?\.decorate\((.+)\);<\/script>/);
    assert.ok(match,name);
    const rules=JSON.parse(match[1]),doc=parse(guided),covered=new Set();
    for(const r of rules){
      assert.ok(topics[r.topic],r.topic);all.add(r.topic);
      const anchors=doc.querySelectorAll(r.anchor),nodes=doc.querySelectorAll(r.targets);
      assert.equal(anchors.length,1,[name,r.topic,r.anchor].join(" "));
      assert.ok(nodes.length,[name,r.topic,r.targets].join(" "));
      if(r.dynamic)assert.equal(doc.querySelectorAll(r.dynamic).length,1);
      for(const n of nodes)covered.add(n);
      // No appended help button can be swallowed by an existing control.
      if(["append","corner","overlay"].includes(r.placement)){
        assert.ok(!anchors[0].closest("button,label,summary,a"),r.topic);
      }
    }
    const controls=doc.querySelectorAll("button,input,select,canvas,svg[role=img],table").filter(e=>!e.closest("#ped-help-dialog"));
    assert.ok(controls.length);
    for(const e of controls)assert.ok(covered.has(e)||covered.has(e.parentNode),[name,e.rawTagName,e.id].join(" "));
  }
  assert.equal(all.size,37);
});

test("related terminology is cloned for the active explanation, never stale or moved",()=>{
  const h=harness();
  h.dispatch("click",h.first);
  assert.equal(h.termsPanel.hidden,false);
  assert.equal(h.termsPanel.open,false);
  assert.equal(h.termsList.children.length,1);
  assert.equal(h.termsList.children[0].textContent,"Parameter plane");
  assert.notEqual(h.termsList.children[0],h.atlasPlaneTerms.children[0]);
  h.termsPanel.open=true;
  h.dispatch("click",h.first);
  assert.equal(h.termsPanel.open,false);
  h.dispatch("click",h.second);
  assert.equal(h.termsPanel.hidden,true);
  assert.equal(h.termsList.children.length,0);
  assert.equal(h.atlasPlaneTerms.children.length,1);
});
