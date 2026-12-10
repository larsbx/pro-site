// Convert verified Astro static output to a Sites Worker + static asset artifact.
// Keep the normal npm build static for offline use and existing site checks.
import {mkdir,rename,readdir,readFile,writeFile,copyFile} from "node:fs/promises";
import {join} from "node:path";
import {prepareEditor} from "./prepare_element_editor.mjs";
const dist="dist",client=join(dist,"client"),server=join(dist,"server");
const entries=await readdir(dist);
if(entries.includes("client")||entries.includes("server")||!entries.includes("index.html"))throw Error("Run npm run build to produce fresh Astro output first");
await mkdir(client);await mkdir(server);
for(const name of entries)await rename(join(dist,name),join(client,name));
await copyFile("worker/index.mjs",join(server,"index.js"));
await copyFile("worker/blog.mjs",join(server,"blog.mjs"));
await copyFile("worker/element-editor.mjs",join(server,"element-editor.mjs"));
await prepareEditor(client);
const script=await readFile("assets/journal-index.js","utf8");
const data=JSON.parse(script.slice(script.indexOf("=")+1).trim().replace(/;$/,""));
await writeFile(join(server,"blog-source.mjs"),"export default "+JSON.stringify(data)+";\n");
await writeFile(join(server,"wrangler.json"),JSON.stringify({name:"pro-site",main:"index.js",compatibility_date:"2026-12-10",assets:{directory:"../client",binding:"ASSETS",html_handling:"none",run_worker_first:true},d1_databases:[{binding:"BLOG_DB",database_name:"local",database_id:"00000000-0000-4000-8000-000000000000"}]},null,2)+"\n");
console.log("Built Worker and preserved all Astro output in dist/client");
