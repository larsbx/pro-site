import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parse} from "node-html-parser";
import vm from "node:vm";

const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const registry=JSON.parse(read("../data/glossary.json"));
const source=read("../assets/glossary.js");
const doc=parse(read("../glossary.html"));

// Execute the real controller against the generated records and their actual
// data attributes. This verifies DOM wiring, not browser layout or native AT.
function harness({query="",hash=""}={}){
  const nodes=new Map(),windowEvents={},docEvents={};
  class E {
    constructor(id,dataset={}){this.id=id;this.dataset=dataset;this.value="";this.hidden=false;this.open=false;this.events={};}
    addEventListener(type,cb){this.events[type]=cb;}
    fire(type){this.events[type]?.();}
    scrollIntoView(){this.scrolled=true;}
    querySelector(){return {focus(){}};}
  }
  function add(id,dataset){const e=new E(id,dataset);nodes.set(id,e);return e;}
  for(const k of ["glossary","glossary-filters","glossary-search","glossary-origin","glossary-project","glossary-attested","glossary-count","glossary-empty","glossary-reset","glossary-more"])add(k);
  for(const k of ["origin","project","attested"]){
    const id="glossary-"+k,e=nodes.get(id);
    e.value="all";e.options=doc.querySelector("#"+id).querySelectorAll("option").map(o=>({value:o.getAttribute("value")}));
  }
  const terms=doc.querySelectorAll(".glossary-term").map(n=>add(n.getAttribute("id"),{
    origin:n.getAttribute("data-origin"),projects:n.getAttribute("data-projects"),observed:n.getAttribute("data-observed"),search:n.getAttribute("data-search")
  }));
  nodes.get("glossary").querySelectorAll=()=>terms;
  const loc={search:query,hash};
  vm.runInNewContext(source,{
    document:{getElementById:id=>nodes.get(id)||null,addEventListener:(n,cb)=>{docEvents[n]=cb;}},
    window:{addEventListener:(n,cb)=>{windowEvents[n]=cb;}},
    URLSearchParams,location:loc
  });
  const get=k=>nodes.get(k.startsWith("term-")?k:"glossary-"+k);
  return {get,terms,visible:()=>terms.filter(t=>!t.hidden),loc,
    linkContext(project){docEvents.click({target:{closest:s=>s==="a[data-glossary-context]"?{dataset:{glossaryContext:project}}:null}});},
    navigate(h){loc.hash=h;windowEvents.hashchange();}};
}
test("glossary renders every canonical entry and complete static definitions",()=>{
  assert.equal(doc.querySelectorAll(".glossary-term").length,registry.entries.length);
  for(const e of registry.entries){
    const row=doc.querySelector("#term-"+e.id);
    assert.ok(row,e.id);assert.equal(row.getAttribute("data-origin"),e.origin);
    assert.ok(row.text.includes(e.definition),e.id);
    assert.ok(row.text.includes(e.portfolio_use),e.id);
    assert.ok(row.querySelector("summary"),e.id);
    assert.equal(row.hasAttribute("hidden"),false);
  }
});
test("origin, context and observation filters compose; reset and empty result work",()=>{
  const h=harness({query:"?project=pisot&origin=project&matched=true"});
  assert.ok(h.visible().length>0);
  assert.ok(h.visible().every(n=>n.dataset.origin==="project"&&n.dataset.observed==="true"&&n.dataset.projects.split(" ").some(p=>p==="*"||p==="pisot")));
  h.get("search").value="C1";h.get("search").fire("input");
  // PSC.C1 is a sourced background entry, not a literal match in this snapshot.
  assert.equal(h.get("term-psc-c1").hidden,true);
  h.get("attested").value="all";h.get("attested").fire("change");
  assert.equal(h.get("term-psc-c1").hidden,false);
  assert.equal(h.get("term-mandelbrot-c1").hidden,true);
  h.get("search").value="no-such-definition-xyz";h.get("search").fire("input");
  assert.equal(h.visible().length,0);assert.equal(h.get("empty").hidden,false);
  h.get("reset").fire("click");
  assert.equal(h.visible().length,24);assert.equal(h.get("empty").hidden,true);
  h.get("more").fire("click");assert.equal(h.visible().length,48);
});
test("aliases are case insensitive, term fragments reveal hidden targets, project links set context",()=>{
  const h=harness({query:"?project=traffic&term=C1",hash:"#term-mandelbrot-c1"});
  assert.equal(h.get("term-mandelbrot-c1").hidden,false);assert.equal(h.get("term-mandelbrot-c1").open,true);
  assert.equal(h.get("term-mandelbrot-c1").scrolled,true);
  h.get("search").value="rayaddressset";h.get("search").fire("input");
  assert.equal(h.get("term-ray-set").hidden,false);
  h.linkContext("fujimoto");
  assert.equal(h.get("project").value,"fujimoto");
  assert.equal(h.get("term-psc-c1").hidden,true);
  h.navigate("#term-psc-c1");
  assert.equal(h.get("term-psc-c1").hidden,false);assert.equal(h.get("term-psc-c1").open,true);
});
test("invalid filter requests or malformed fragments are harmless",()=>{
  const h=harness({query:"?origin=invalid&project=invalid&matched=invalid",hash:"#%AA"});
  assert.equal(h.visible().length,24);
});
