// Standalone private/local review copy of the same Preact island, not a
// second implementation and not a publishing command.
import {build} from "vite";
import preact from "@preact/preset-vite";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {dirname,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const target=resolve(process.argv[2] || root+"/review/mandelbrot-ray-atlas-preview.html");
const output=await build({
  root,configFile:false,publicDir:false,plugins:[preact()],
  build:{
    write:false,lib:{entry:root+"/scripts/atlas-preview-entry.jsx",name:"RayAtlasPreview",formats:["iife"]},
    cssCodeSplit:false,assetsInlineLimit:Infinity,sourcemap:false,minify:true
  }
});
const assets=(Array.isArray(output)?output:[output]).flatMap(o=>o.output);
const scripts=assets.filter(a=>a.type==="chunk");
const styles=assets.filter(a=>a.type==="asset" && a.fileName.endsWith(".css"));
if(scripts.length!==1||styles.length!==1||assets.length!==2||scripts[0].imports.length)
  throw Error("Preview must be one local bundle and one embedded stylesheet");
const js=scripts[0].code.replace(/<\/script/gi,"<\\/script");
const css=String(styles[0].source).replace(/<\/style/gi,"<\\/style");
const helpShell=execFileSync("python3",[root+"/scripts/pedagogy.py","atlas-"],{encoding:"utf8"});
const themeCss=readFileSync(root+"/assets/fold-theme.css","utf8");
const helpCss=readFileSync(root+"/assets/pedagogy.css","utf8");
const helpJs=readFileSync(root+"/assets/pedagogy.js","utf8").replace(/<\/script/gi,"<\\/script");
const poster=readFileSync(root+"/src/generated/atlas-poster.svg","utf8");
const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Ray address atlas | Lars Bendixen</title><style>'+
'*{box-sizing:border-box}:root{color-scheme:light dark}body{margin:0;background:var(--ow-paper);color:var(--ow-ink);font:1rem/1.55 var(--ow-body)}'+
'a{color:var(--ow-link)}main{max-width:920px;margin:0 auto;padding:20px clamp(10px,3vw,25px) 30px;min-width:0}svg{display:block;max-width:100%;height:auto}button,input,select{font:inherit}p,h2,h3{margin:0}h2,h3{font-family:var(--ow-display)}'+themeCss+css+helpCss+
'</style></head><body><main id="atlas-preview-root"><h2>Ray address atlas</h2>'+poster+'<p>Archived numerical placement and exact separator graph. Enable JavaScript to inspect the source rows.</p></main>'+helpShell+'<script>'+helpJs+'</script><script>'+js+'</script></body></html>';
mkdirSync(dirname(target),{recursive:true});
writeFileSync(target,html);
console.log("Standalone atlas review:",target, Buffer.byteLength(html),"bytes");
