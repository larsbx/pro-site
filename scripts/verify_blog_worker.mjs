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
assert.equal((await worker.fetch(new Request("https://workspace.test/api/blog",{method:"POST"}),env)).status,403);
assert.equal((await readdir("dist/client/records")).length,49);
console.log("Worker routing, assets and fail-closed blog API verified.");
