import assert from "node:assert/strict";
import {readFile,readdir} from "node:fs/promises";
import {join} from "node:path";
import worker from "../dist/server/index.js";
const cfg=JSON.parse(await readFile("dist/server/wrangler.json","utf8"));
assert.equal(cfg.assets.binding,"ASSETS");
assert.equal(cfg.d1_databases[0].binding,"BLOG_DB");
assert.equal(cfg.assets.run_worker_first,true);
const env={ASSETS:{async fetch(r){
  const url=new URL(r.url),path=join("dist/client",url.pathname);
  const content=await readFile(path);
  return new Response(content);
}}};
assert.match(await (await worker.fetch(new Request("https://workspace.test/"),env)).text(),/Open Workspace/);
assert.match(await (await worker.fetch(new Request("https://workspace.test/assets/journal.js"),env)).text(),/Publish changes/);
assert.equal((await worker.fetch(new Request("https://workspace.test/api/blog"),env)).status,503);
assert.equal((await worker.fetch(new Request("https://workspace.test/api/elements/index.html"),env)).status,503);
assert.equal((await worker.fetch(new Request("https://workspace.test/api/blog",{method:"POST"}),env)).status,403);
assert.equal((await readdir("dist/client/records")).length,49);
console.log("Worker routing, assets and fail-closed blog API verified.");
const manifests=await readdir("dist/client/assets/editor-manifests");
assert.equal(manifests.length,56);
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
assert.ok(elements>1000);
console.log("Hosted editor manifest, identities, evidence locks and verbatim upstream demos:",elements,"elements.");
