// Full single-file review: same generator, explanations, Preact components,
// local vendor labs, and poster fallbacks. No server/publish action.
import {build} from "vite";
import preact from "@preact/preset-vite";
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from "node:fs";
import {dirname,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";
import {parse} from "node-html-parser";
import {Script} from "node:vm";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const target=resolve(process.argv[2]||root+"/review/portfolio-pedagogy-preview.html");
const html=execFileSync("python3",["-c",[
  "import sys; sys.path.insert(0, 'scripts'); import build",
  "print(build.render(build.validate(build.load_catalog()), standalone=True, astro=True, live_review=True),end='')"
].join("\n")],{cwd:root,encoding:"utf8",maxBuffer:12_000_000});
const read=p=>readFileSync(root+"/"+p,"utf8");
const posters={
  torus:read("src/generated/torus-poster.svg"),bml:read("src/generated/bml-poster.svg"),
  wake:'<img alt="Numerical Mandelbrot backdrop" width="350" height="235" src="data:image/png;base64,'+
    readFileSync(root+"/src/generated/wake-background.png").toString("base64")+'">',
  atlas:read("src/generated/atlas-poster.svg")
};
let doc=html.replace(/<!--ASTRO_ISLAND:(torus|bml|wake|atlas)-->/g,(_,k)=>
  '<div class="island-lead" data-review-island="'+k+'">'+posters[k]+'</div>');
if((doc.match(/data-review-island=/g)||[]).length!==4)throw Error("Four live review mounts required");
const output=await build({root,configFile:false,publicDir:false,plugins:[preact()],
  build:{write:false,lib:{entry:root+"/scripts/help-preview-entry.jsx",name:"PortfolioPedagogyReview",formats:["iife"]},
    cssCodeSplit:false,assetsInlineLimit:Infinity,sourcemap:false,minify:true}
});
const assets=(Array.isArray(output)?output:[output]).flatMap(o=>o.output);
const scripts=assets.filter(a=>a.type==="chunk"),styles=assets.filter(a=>a.type==="asset"&&a.fileName.endsWith(".css"));
if(scripts.length!==1||styles.length!==1||assets.length!==2||scripts[0].imports.length)
  throw Error("Review must be one local bundle and one embedded stylesheet");
doc=doc.replace("</head>",()=>"<style>"+String(styles[0].source).replace(/<\/style/gi,"<\\/style")+"</style></head>")
  .replace("</body>",()=>"<script>"+scripts[0].code.replace(/<\/script/gi,"<\\/script")+"</script></body>");
const depNames=["preact","three",...readdirSync(root+"/node_modules").filter(n=>n==="d3"||n.startsWith("d3-")),"internmap","delaunator","robust-predicates"];
const notices=depNames.flatMap(n=>{try{return [n+"\n"+read("node_modules/"+n+"/LICENSE")]}catch{return []}});
const end=doc.lastIndexOf("</body>");
if(end<0)throw Error("Missing review body");
doc=doc.slice(0,end)+"\n<!-- Library license notices\n"+notices.join("\n\n").replaceAll("-->","-- >")+"\n-->\n"+doc.slice(end);
const parsed=parse(doc);
if(parsed.querySelectorAll("[data-review-island]").length!==4||parsed.querySelectorAll("script").length!==parse(html).querySelectorAll("script").length+1)
  throw Error("Malformed standalone review document");
if(parsed.querySelectorAll('script[src],link[rel=stylesheet]').length)throw Error("Review has an external asset");
for(const tag of parsed.querySelectorAll("script"))new Script(tag.rawText);
mkdirSync(dirname(target),{recursive:true});
writeFileSync(target,doc);
console.log("Standalone portfolio review (four live islands):",target,Buffer.byteLength(doc),"bytes");
