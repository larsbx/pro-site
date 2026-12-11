"use strict";
/* Browserless DOM contract test. This exercises generated IDs and authored
   handlers, not layout, rendering, accessibility, or browser compatibility. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const M = require("../assets/models.js");
const root = path.resolve(__dirname, "..");
// The production index is intentionally navigation-only. Exercise the
// interactive offline review, where these controls remain part of the UI.
const html = require("node:child_process").execFileSync("python3", ["-c",
  "import sys; sys.path.insert(0, 'scripts'); import build; print(build.render(build.load_catalog(), standalone=True))"],
  {cwd:root,encoding:"utf8",maxBuffer:20*1024*1024});
const data = JSON.parse(fs.readFileSync(path.join(root,"data/projects.json"),"utf8"));
const index=JSON.parse(fs.readFileSync(path.join(root,"data/decimal-index.json"),"utf8"));
const entries=index.areas.flatMap(a=>a.categories.flatMap(c=>c.entries));
const js = fs.readFileSync(path.join(root,"assets/site.js"),"utf8");

class Node {
  constructor(id="", opts={}) {
    Object.assign(this,{id,hidden:false,dataset:{},value:"",textContent:"",open:false,children:[],attrs:{},listeners:{}},opts);
  }
  addEventListener(event,handler) { (this.listeners[event] ||= []).push(handler); }
  fire(event,opts={}) { for(const f of this.listeners[event]||[]) f({type:event,target:this,preventDefault:()=>{},...opts}); }
  focus() { this.focused=true; }
  scrollIntoView() { this.scrolled=true; }
  setAttribute(k,v) { this.attrs[k]=v; }
  getAttribute(k) { return this.attrs[k]??null; }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children=nodes.flatMap(n=>n.fragment?n.children:[n]); }
  querySelector(selector) { assert.equal(selector,"details"); return this.detail; }
  closest(selector) { return selector==="details" ? (this.detailsParent || (this.isDetails?this:null)) : null; }
}
function rig(initialSearch="",initialHash="") {
  const ids = new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1], new Node(m[1])]));
  function get(id) { assert.ok(ids.has(id), "Missing generated element "+id); return ids.get(id); }
  const cards=data.projects.map(p=>{
    const card=get("project-"+p.id);
    const tag=html.match(new RegExp('<article[^>]*id="project-'+p.id+'"[^>]*>'))[0];
    const searchText=tag.match(/data-search-text="([^"]+)"/)[1];
    card.dataset={category:p.category,maturity:p.maturity,decimalId:entries.find(e=>e.kind==="project"&&e.target===p.id).id,searchText};
    card.textContent=p.title;
    card.detail=null;
    return card;
  });
  const buttons=["all","research","software","cooperative"].map(value=>new Node("",{dataset:{categoryFilter:value}}));
  const enhanced=[new Node("",{hidden:true}),new Node("",{hidden:true})];
  const groups=index.areas.filter(a=>["10","20","30"].includes(a.id)).flatMap(a=>a.categories.map(c=>new Node("category-"+c.id,{dataset:{indexCategory:c.id,collapsible:["14","15","16","17","18","23","24","25","33"].includes(c.id)?"true":"false"}})));
  const areas=["10","20","30"].map(a=>new Node("area-"+a,{dataset:{indexArea:a}}));
  const other=entries.filter(e=>e.kind!=="project").map(e=>new Node("",{dataset:{decimalId:e.id,searchText:e.id+" "+e.title+" "+e.description}}));
  const projectLinks=cards.flatMap(c=>[new Node("",{attrs:{href:"#"+c.id}}),new Node("",{attrs:{href:"#"+c.dataset.decimalId}})]).concat(groups.map(g=>new Node("",{attrs:{href:"#"+g.id}})));
  for(const e of entries.filter(e=>e.kind==="demo"||["metadata"].includes(e.target))) {
    const disclosure=get(e.kind==="demo"?"demo-"+e.target:e.target);
    disclosure.isDetails=true;
    get(e.id).detailsParent=disclosure;
    projectLinks.push(new Node("",{attrs:{href:"#"+disclosure.id}}));
  }
  const gateButtons=[{type:"reset"},{type:"verify"},{type:"revise-source"},{type:"revise-policy"},...["lean","quint"].flatMap(lane=>["passed","failed"].map(result=>({type:"record",lane,result})))].map(e=>new Node("",{dataset:{gateEvent:e.type,lane:e.lane,result:e.result}}));
  const selectors={".project-card":cards,"[data-enhance]":enhanced,"[data-category-filter]":buttons,"[data-index-category]":groups,"[data-index-area]":areas,"[data-index-lookup]":other,'a[href^="#"]':projectLinks,"[data-gate-event]":gateButtons};
  const document=Object.assign(new Node("document"),{
    getElementById:id=>ids.get(id)||null,
    querySelectorAll:s=>{assert.ok(s in selectors,"Unexpected selector "+s);return selectors[s];},
    createElement:()=>new Node(),
    createDocumentFragment:()=>new Node("",{fragment:true})
  });
  for(const [k,v] of Object.entries({"project-search":"","maturity-filter":"all","sigma-k":"3","sigma-steps":"3","sigma-seed":"1","orbit-p":"17","orbit-c":"2","orbit-seed":"0"})) get(k).value=v;
  const context=vm.createContext({PortfolioModels:M,document,URLSearchParams,addEventListener:()=>{},location:{hash:initialHash,search:initialSearch}});
  vm.runInContext(js,context,{filename:"assets/site.js"});
  return {get,cards,buttons,enhanced,projectLinks,gateButtons,groups,areas,other,document,change:(id,value,ev="input")=>{get(id).value=String(value);get(id).fire(ev);},
    gate:(type,lane,result)=>gateButtons.find(b=>b.dataset.gateEvent===type&&b.dataset.lane===lane&&b.dataset.result===result).fire("click")};
}
test("generated controls and catalogue event wiring",()=>{
  const r=rig();
  const total=data.projects.length;
  assert.ok(r.enhanced.every(x=>!x.hidden));
  assert.equal(r.get("result-count").textContent,total+" of "+total+" projects");
  r.buttons.find(b=>b.dataset.categoryFilter==="research").fire("click");
  assert.equal(r.cards.filter(c=>!c.hidden).length,data.projects.filter(p=>p.category==="research").length);
  r.change("maturity-filter","finite","change");
  assert.equal(r.cards.filter(c=>!c.hidden).length,data.projects.filter(p=>p.category==="research"&&p.maturity==="finite").length);
  r.get("clear-filters").fire("click");
  r.change("project-search","zzzzzz-no-match");
  assert.equal(r.get("no-projects").hidden,false);
  r.get("clear-filters").fire("click");
  r.buttons.find(b=>b.dataset.categoryFilter==="cooperative").fire("click");
  r.projectLinks.find(l=>l.attrs.href==="#project-pisot").fire("click");
  assert.equal(r.get("project-pisot").hidden,false);
  assert.equal(r.get("project-pisot").detail,null);
  assert.equal(r.cards.filter(c=>!c.hidden).length,total);
  r.change("project-search","fujimoto");
  assert.equal(r.cards.filter(c=>!c.hidden).length,1);
  assert.equal(r.get("project-fujimoto").hidden,false);
});
test("expanded subject groups follow filters and direct links without losing prior state",()=>{
  const r=rig(), group=id=>r.groups.find(g=>g.dataset.indexCategory===id);
  assert.equal(group("14").open,false);
  group("15").open=true;
  r.change("project-search","14.11");
  assert.equal(group("14").open,true);
  assert.equal(group("15").hidden,true);
  assert.equal(r.cards.filter(c=>!c.hidden).length,1);
  r.get("clear-filters").fire("click");
  assert.equal(group("14").open,false);
  assert.equal(group("15").open,true);
  r.projectLinks.find(l=>l.attrs.href==="#project-arithmetic-bicycle").fire("click");
  assert.equal(group("14").open,true);
  const direct=rig("","#17.13");
  assert.equal(direct.groups.find(g=>g.dataset.indexCategory==="17").open,true);
});
test("substitution and orbit wiring render exact local outputs",()=>{
  const r=rig();
  r.change("sigma-k",2);r.change("sigma-steps",2);r.change("sigma-seed","1");
  assert.equal(r.get("sigma-length").textContent,"12");
  assert.equal(r.get("sigma-word-readout").textContent,"101120112001");
  assert.equal(r.get("sigma-matrix-k").textContent,2);
  r.change("sigma-k",7);r.change("sigma-steps",5);
  assert.equal(r.get("sigma-word").children.length,144);
  r.change("orbit-p",5);r.change("orbit-c",1);r.change("orbit-seed",0);
  assert.equal(r.get("orbit-tail").textContent,0);
  assert.equal(r.get("orbit-period").textContent,3);
  assert.equal(r.get("orbit-readable").textContent,"0 → 1 → 2 → 0 (first repeated value)");
  assert.equal(r.get("orbit-grid").children.length,5);
  r.change("orbit-p",97);r.change("orbit-c",96);r.change("orbit-seed",96);r.change("orbit-p",5);
  assert.equal(r.get("orbit-c").value,"4");
  assert.equal(r.get("orbit-seed").value,"4");
});
test("verification gate controls retain stale and refused outcomes",()=>{
  const r=rig();
  r.gate("verify");assert.equal(r.get("gate-verified").textContent,"Not verified");
  r.gate("record","lean","passed");assert.equal(r.get("gate-eligible").textContent,"Not eligible");
  r.gate("record","quint","passed");r.gate("verify");
  assert.equal(r.get("gate-verified").textContent,"Verified");
  r.gate("revise-policy");
  assert.equal(r.get("gate-lean").textContent,"Stale · passed");
  assert.equal(r.get("gate-verified").textContent,"Not verified");
  r.gate("record","lean","passed");r.gate("record","quint","passed");r.gate("verify");
  assert.equal(r.get("gate-verified").textContent,"Verified");
  r.gate("record","lean","failed");r.gate("verify");
  assert.equal(r.get("gate-verified").textContent,"Not verified");
  assert.equal(r.get("gate-authority").textContent,"Unchanged · none");
});

test("number lookup, auxiliary records, cross-page query and slash search",()=>{
  const r=rig("?projectQuery=11.11");
  assert.equal(r.get("result-count").textContent,"1 of "+data.projects.length+" projects");
  assert.equal(r.get("project-pisot").hidden,false);
  assert.equal(r.cards.filter(c=>!c.hidden).length,1);
  assert.equal(r.groups.filter(g=>!g.hidden).length,1);
  r.change("project-search","41.11");
  assert.equal(r.cards.filter(c=>!c.hidden).length,0);
  assert.equal(r.other.filter(e=>!e.hidden).length,1);
  assert.equal(r.get("other-record-results").hidden,false);
  assert.equal(r.get("no-projects").hidden,true);
  r.projectLinks.find(l=>l.attrs.href==="#11.11").fire("click");
  assert.equal(r.get("project-pisot").hidden,false);
  assert.equal(r.get("project-pisot").detail,null);
  r.document.fire("keydown",{key:"/",target:{}});
  assert.equal(r.get("workspace-search").focused,true);
  r.change("project-search","21.11");
  assert.equal(r.get("project-lean-goose").hidden,false);
  // Global submit belongs to workspace-ux.js; browser acceptance covers it.
  assert.equal(r.get("project-lean-goose").hidden,false);
});

test("compact index retains deep keyword lookup and opens auxiliary records",()=>{
  const r=rig("", "#41.11");
  assert.equal(r.get("demo-substitution").open,true);
  r.change("project-search","nonnegative unbounded counters");
  assert.equal(r.cards.filter(c=>!c.hidden).length,1);
  assert.equal(r.get("project-biz-kit").hidden,false);
  r.projectLinks.find(l=>l.attrs.href==="#metadata").fire("click");
  assert.equal(r.get("metadata").open,true);
});
