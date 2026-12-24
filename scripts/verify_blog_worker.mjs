import assert from "node:assert/strict";
import {readFile,readdir} from "node:fs/promises";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {parse} from "node-html-parser";
import worker from "../dist/server/index.js";
const cfg=JSON.parse(await readFile("dist/server/wrangler.json","utf8"));
assert.equal(cfg.assets.binding,"ASSETS");
assert.equal(cfg.d1_databases[0].binding,"BLOG_DB");
assert.equal(cfg.assets.run_worker_first,true);
const env={ASSETS:{async fetch(r){
  const url=new URL(r.url),path=join("dist/client",url.pathname);
  try{return new Response(await readFile(path));}
  catch(error){if(error.code==="ENOENT")return new Response("Not found",{status:404});throw error;}
}}};
const index=await (await worker.fetch(new Request("https://workspace.test/"),env)).text();
assert.deepEqual([...index.matchAll(/<h1\b[^>]*>([^<]*)<\/h1>/g)].map(m=>m[1]),["Expositions","Formalized Islamic Sciences","Mathematics","Pedagogy","Visuals"]);
assert.match(index, /aria-label="Index"/);
const exposition=await (await worker.fetch(new Request("https://workspace.test/expositions/psc"),env)).text();
assert.match(exposition,/Pisot substitutions: from words to spectrum/);
const pscCatalogue=JSON.parse(await readFile("data/expositions.json","utf8")).entries.find(e=>e.id==="psc");
assert.equal((exposition.match(/class="exposition-topic"/g)||[]).length,pscCatalogue.topics.length);
const pscPage=parse(exposition), boundaries=pscPage.querySelectorAll("[data-psc-proof-boundary]");
assert.equal(boundaries.length,8); // header, five certificate topics, frontier, and its status list
for(const section of boundaries){
  assert.equal(section.getAttribute("data-ow-protected"),"true");
  for(const node of section.querySelectorAll("[data-ow-element]")){
    assert.equal(node.getAttribute("data-ow-protected"),"true");
    assert.equal(node.getAttribute("data-ow-fields"),"annotation");
  }
}
const pscReceipt=JSON.parse(await readFile("data/psc-renewal-replay.json","utf8"));
for(const specimen of Object.values(pscReceipt.specimens)){
  const response=await worker.fetch(new Request("https://workspace.test/data/"+specimen.file),env);
  assert.equal(response.status,200);
  assert.equal(createHash("sha256").update(Buffer.from(await response.arrayBuffer())).digest("hex"),specimen.sha256);
}
assert.match(index,/href="\/expositions\/psc"/);
assert.match(index,/href="\/records\/17\.13"/);
const tangle=await (await worker.fetch(new Request("https://workspace.test/records/17.13"),env)).text();
const taxonomy=parse(tangle).querySelector("[data-tangle-taxonomy]");
assert.ok(taxonomy);
assert.equal(taxonomy.querySelectorAll("[data-tangle-figure]").length,5);
assert.equal(taxonomy.querySelectorAll("[data-tangle-check]").length,5);
assert.equal(parse(tangle).querySelectorAll("[data-exposition-proof]").length,18);
// Source-bound numeric examples must stay in the reviewed catalogue;
// owner annotation overlays are supported, but cannot change the counts.
assert.equal(taxonomy.getAttribute("data-ow-protected"),"true");
for(const node of taxonomy.querySelectorAll("[data-ow-element]")){
  assert.equal(node.getAttribute("data-ow-protected"),"true");
  assert.equal(node.getAttribute("data-ow-fields"),"annotation");
}
assert.match(await (await worker.fetch(new Request("https://workspace.test/assets/journal.js"),env)).text(),/Publish changes/);
assert.equal((await worker.fetch(new Request("https://workspace.test/api/blog"),env)).status,503);
assert.equal((await worker.fetch(new Request("https://workspace.test/api/elements/index.html"),env)).status,503);
assert.equal((await worker.fetch(new Request("https://workspace.test/api/blog",{method:"POST"}),env)).status,403);
assert.equal((await readdir("dist/client/records")).length,51);
console.log("Worker routing, assets and fail-closed blog API verified.");
const manifests=await readdir("dist/client/assets/editor-manifests");
// The folding workbook adds one page per model, its index and the page of checks.
const folding=JSON.parse(await readFile('src/generated/folding.json','utf8'));
assert.equal(manifests.length,85+folding.length+2);
assert.ok(manifests.includes('folding.html.json')&&manifests.includes('folding--checks.html.json')&&folding.every(m=>manifests.includes(`folding--${m.id}.html.json`)));
assert.ok(manifests.includes("expositions--stepanov.html.json"));
assert.ok(manifests.includes("expositions--psc.html.json"));
assert.ok(manifests.includes("expositions--traffic.html.json"));
assert.ok(manifests.includes("expositions--fujimoto.html.json"));
assert.ok(manifests.includes("metadata.html.json"));
assert.ok(manifests.includes("visuals.html.json"));
assert.ok(manifests.includes("expositions--wakes.html.json"));
assert.ok(manifests.includes("expositions--finite-mandelbrot.html.json"));
assert.ok(manifests.includes("lab-41.11.html.json"));
let elements=0;
for(const file of manifests){
  const m=JSON.parse(await readFile(join("dist/client/assets/editor-manifests",file),"utf8"));
  const page=await readFile(join("dist/client",m.page),"utf8");
  const ids=[...page.matchAll(/data-ow-element="([0-9a-f]{24})" data-ow-baseline="([0-9a-f]{64})" data-ow-fields="([^"]+)"/g)];
  assert.equal(ids.length,Object.keys(m.elements).length,m.page);
  assert.equal(new Set(ids.map(x=>x[1])).size,ids.length,m.page);
  assert.ok(page.includes('/assets/element-editor.js'),m.page);
  for(const [,id,baseline,fields] of ids){
    const row=m.elements[id];assert.equal(row.baseline,baseline);
    assert.deepEqual(Object.keys(row.fields),fields.split(","));
    if(row.locked)assert.deepEqual(Object.keys(row.fields),["annotation"]);
  }
  elements+=ids.length;
}
for(const file of ["fold-lab.html","gridlock-city.html","mechanical-metamaterials.html"]){
  assert.deepEqual(await readFile("dist/client/demos/"+file),await readFile("demos/"+file));
}
// Replay every canonical page route emitted in the hosted manifests, with
// no implicit asset extension handling. Reject unknown pages as well.
const routes=new Set(["/","/demos/isnad-atlas","/demos/isnad-chronicle"]);
for(const f of manifests){
  const manifest=JSON.parse(await readFile(join("dist/client/assets/editor-manifests",f),"utf8"));
  routes.add(manifest.page.slice(0,-5));
}
for(const route of routes){
  const response=await worker.fetch(new Request("https://workspace.test"+route),env);
  assert.equal(response.status,200,route);
  assert.match(await response.text(),/<!doctype html>/i,route);
}
assert.equal((await worker.fetch(new Request("https://workspace.test/records/99.99"),env)).status,404);
console.log("Verified canonical hosted HTML routes:",routes.size);
assert.ok(elements>1000);
console.log("Hosted editor manifest, identities, evidence locks and verbatim upstream demos:",elements,"elements.");
