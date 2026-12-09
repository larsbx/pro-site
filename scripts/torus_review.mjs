// Produce an offline, single-file preview from the exact Astro island adapter.
// Optional review benchmarks use the pinned upstream source and a local git
// baseline, never CDN/network code. These are local artifacts, not site pages.
import {build} from "vite";
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,readdirSync,rmSync} from "node:fs";
import {resolve,dirname,join} from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const out=resolve(process.argv[2]??".torus-review");
const base=process.argv[3];
if(base&&!/^[0-9a-f]{7,40}$/.test(base))throw Error("Use an immutable baseline commit SHA");
mkdirSync(out,{recursive:true});
const tmp=mkdtempSync(join(ROOT,".torus-bundle-"));
const read=p=>readFileSync(join(ROOT,p),"utf8");
const fromGit=(commit,p)=>execFileSync("git",["show",commit+":"+p],{cwd:ROOT,encoding:"utf8",maxBuffer:4_000_000});
const baseCSS=`
:root{color-scheme:light;--viz-text:#233a32;--viz-muted:#51695d;--viz-panel:#f2f6f1;--viz-card:#fff;--viz-border:#c6d6c9;--viz-accent:#126359}
*{box-sizing:border-box}body{margin:0;background:#f6f8f5;color:#233a32;font:16px/1.45 system-ui,sans-serif}
main{width:min(900px,100%);padding:clamp(12px,3vw,24px);margin:auto}h1{font-size:1.25rem;letter-spacing:-.02em;margin:0 0 9px}header small,footer{font-size:.82rem;color:#51695d}header{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 9px}header h1{margin:0}footer{margin-top:10px}a{color:#126359}
`;
function notices(){
  const dirs=["three",...readdirSync(join(ROOT,"node_modules")).filter(x=>x==="d3"||x.startsWith("d3-")), "internmap","delaunator","robust-predicates"];
  return dirs.map(d=>{try{return d+"\n"+read("node_modules/"+d+"/LICENSE");}catch{return "";}}).filter(Boolean).join("\n\n");
}
const benchCSS=`
#bench{border:1px solid #c6d6c9;background:white;padding:12px;margin-bottom:10px;border-radius:5px}
#bench button{padding:8px 12px;border:1px solid #126359;background:#126359;color:white;border-radius:4px;font:inherit;cursor:pointer}
#bench pre{white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.45 ui-monospace,monospace}
@media(min-width:820px){#psc-leaf-viewer #psc-stage{width:384px;height:314px;min-height:314px;max-width:100%;aspect-ratio:auto}}
`;
const benchmarkScript=`
const $=id=>document.getElementById("psc-"+id);
const run=document.getElementById("bench-run"),status=document.getElementById("bench-result");
let active=false,measurements=[];
window.__recordTorusFrame=ms=>{if(active)measurements.push([performance.now(),ms]);};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function input(el,v,event="input"){el.value=String(v);el.dispatchEvent(new Event(event,{bubbles:true}));}
function play(on){if(($("play").getAttribute("aria-pressed")==="true")!==on)$("play").click();}
function cloud(on){$("cloud").checked=on;$("cloud").dispatchEvent(new Event("change",{bubbles:true}));}
const pct=(xs,p)=>{if(!xs.length)return null;const ordered=[...xs].sort((a,b)=>a-b);return +ordered[Math.min(ordered.length-1,Math.floor(p*ordered.length))].toFixed(2);};
async function measure(label,action){
  measurements=[];active=true;const start=performance.now();
  await action();
  active=false;const elapsed=performance.now()-start,a=measurements,dt=a.slice(1).map((v,i)=>v[0]-a[i][0]),cpu=a.map(v=>v[1]);
  return {label,frames:a.length,elapsed_ms:+elapsed.toFixed(1),updates_per_second:+(a.length*1000/elapsed).toFixed(1),p50_cpu_ms:pct(cpu,.50),p95_cpu_ms:pct(cpu,.95),p95_frame_gap_ms:pct(dt,.95)};
}
run.addEventListener("click",async()=>{
  run.disabled=true;delete status.dataset.done;status.textContent="Warming renderer…";
  try{
    for(let i=0;i<50&&/loading|Loading|loads when/i.test($("engine").textContent);i++)await wait(100);
    play(false);input($("model"),"tri","change");input($("form"),"torus","change");input($("angle"),42);cloud(true);input($("time"),140);
    await wait(350);play(true);await wait(650);play(false);input($("time"),140);await wait(250);
    status.textContent="Measuring full-cloud playback…";
    const playback=await measure("full cloud / playback",async()=>{play(true);await wait(3500);play(false);});
    input($("time"),150);input($("angle"),-60);await wait(350);
    status.textContent="Measuring full-cloud camera sweep…";
    const camera=await measure("full cloud / camera sweep",()=>new Promise(resolve=>{
      let first;function step(now){first??=now;const elapsed=now-first;input($("angle"),Math.round(-60+120*Math.min(elapsed/2500,1)));if(elapsed<2500)requestAnimationFrame(step);else resolve();}
      requestAnimationFrame(step);
    }));
    // The fixed-step run measures equal rendering work even if the browser
    // throttles animation callbacks. It is CPU/Canvas submission, not FPS.
    status.textContent="Measuring 120 fixed playback and camera updates…";
    play(false);window.__reviewStep(140,42);
    const fixedPlayback=await measure("120 fixed playback steps",async()=>{for(let i=1;i<=120;i++)window.__reviewStep(140+i*5/60,42);});
    await wait(150);window.__reviewStep(150,-60);
    const fixedCamera=await measure("120 fixed camera steps",async()=>{for(let i=1;i<=120;i++)window.__reviewStep(150,-60+i);});
    const result={engine:$("engine").textContent,stage:[$("stage").clientWidth,$("stage").clientHeight],dpr:devicePixelRatio,visibility:document.visibilityState,playback,camera,fixedPlayback,fixedCamera};
    status.textContent=JSON.stringify(result,null,2);status.dataset.done="true";console.log("TORUS_BENCHMARK",JSON.stringify(result));
  }catch(e){status.textContent="Benchmark failed: "+String(e);status.dataset.done="error";}
  finally{run.disabled=false;}
});
`;
function instrument(src,fn,args,source){
  const start="function "+fn+"("+args+"){";
  if(!src.includes(start))throw Error("Missing benchmark hook "+start);
  const instrumented=src.replace(start,"function "+fn+"(...args){const start=performance.now();try{return __reviewDraw(...args);}finally{window.__recordTorusFrame?.(performance.now()-start);}}\nfunction __reviewDraw("+args+"){");
  const hook=source==="upstream"?'axes();configure();':source==="before"?'axes();measure();configure();':'configure();measure();engine();';
  if(!instrumented.includes(hook))throw Error("Missing deterministic bench hook");
  const body=source==="after"
    ?'const change=time!==t;time=t;rig.set({yaw:a*Math.PI/180});rig.advance(performance.now(),true);frameDirty=change;viewDirty=true;render(performance.now());'
    :'time=t;yaw=a*Math.PI/180;'+fn+'();';
  return instrumented.replace(hook,hook+'\nwindow.__reviewStep=(t,a)=>{'+body+'};');
}
async function bundle(entry){
  const result=await build({root:ROOT,configFile:false,logLevel:"warn",build:{write:false,minify:true,target:"es2022",reportCompressedSize:false,modulePreload:false,
    rollupOptions:{input:entry,output:{format:"es",codeSplitting:false}}}});
  const results=Array.isArray(result)?result:[result],files=results.flatMap(r=>r.output);
  const chunks=files.filter(x=>x.type==="chunk");
  if(chunks.length!==1||files.some(x=>x.type!=="chunk"))throw Error("Standalone build must be one local JS bundle");
  return chunks[0].code.replaceAll("</script","<\\/script");
}
function html(title,markup,css,js,bench=false){
  const helpCss=read("assets/pedagogy.css"),helpJs=read("assets/pedagogy.js").replaceAll("</script","<\\/script");
  const helpShell=execFileSync("python3",[join(ROOT,"scripts/pedagogy.py"),"torus-"],{encoding:"utf8"});
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title><style>'+baseCSS+css+helpCss+(bench?benchCSS:"")+'</style></head><body><main><header><h1>'+title+'</h1><small>PSC #697 · local review</small></header>'+
    (bench?'<section id="bench"><button id="bench-run">Run matched workload</button><pre id="bench-result" aria-live="polite">Ready. Full-cloud playback and 120° camera sweep.</pre></section>':"")+
    '<div id="host" class="live-island torus-island">'+markup+'</div><footer>Diagnostic only · not a covering-degree or PSC proof. <a href="https://github.com/larsbx/pisot-substitution-conjecture-research/pull/697">PSC #697</a></footer></main>'+helpShell+'<script>'+helpJs+'</script><script type="module">'+js+'</script>'+
    (bench?'<script>'+benchmarkScript+'</script>':"")+'<!-- Bundled dependency notices\n'+notices().replaceAll("--","—")+'\n--></body></html>';
}
async function adapter(label,source,bench=false){
  const dir=join(tmp,label);mkdirSync(join(dir,"lib"),{recursive:true});mkdirSync(join(dir,"generated"),{recursive:true});
  const list=source===read?readdirSync(join(ROOT,"src/lib")).filter(x=>x.startsWith("torus")&&x.endsWith(".mjs")):["torus.mjs","torus-math.mjs"];
  for(const f of [...list,"raf-queue.mjs"]){
    let contents=source("src/lib/"+f);
    if(bench&&f==="torus.mjs")contents=instrument(contents,"render",source===read?"now":"",source===read?"after":"before");
    writeFileSync(join(dir,"lib",f),contents);
  }
  writeFileSync(join(dir,"generated","torus-evidence.json"),source("src/generated/torus-evidence.json"));
  const entry=join(dir,"entry.mjs");writeFileSync(entry,'import {mountTorus} from "./lib/torus.mjs";mountTorus(document.getElementById("host"));');
  const markup=JSON.parse(source("src/generated/torus-markup.json"));
  const content=html(bench?label:"Rauzy torus",markup,source("src/styles/torus.css"),await bundle(entry),bench);
  const name=bench?label+".html":"rauzy-torus-preview.html";writeFileSync(join(out,name),content);console.log(name,Buffer.byteLength(content));
}
async function upstream(){
  const source=read("vendor/psc/rauzy-torus-leaf.html");
  const markup=source.match(/<section id="psc-leaf-viewer">[\s\S]*?<\/section>/)[0]+source.match(/<script id="psc-named-evidence" type="application\/json">[\s\S]*?<\/script>/)[0];
  const css=source.match(/<\/section>\s*<style>([\s\S]*?)<\/style>/)[1];
  let js=source.match(/<script type="module">([\s\S]*?)<\/script>/)[1].replace("https://cdn.jsdelivr.net/npm/three@0.170.0/+esm","three").replace("https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm","d3");
  js=instrument(js,"draw","","upstream");
  const dir=join(tmp,"upstream");mkdirSync(dir);
  const entry=join(dir,"entry.mjs");writeFileSync(entry,js);
  const content=html("PSC #697 · upstream",markup,css,await bundle(entry),true);
  writeFileSync(join(out,"psc-upstream.html"),content);console.log("psc-upstream.html",Buffer.byteLength(content));
}
try{
  await adapter("current",read);
  if(base){
    await adapter("portfolio-before",p=>fromGit(base,p),true);
    await adapter("portfolio-after",read,true);
    await upstream();
  }
}finally{rmSync(tmp,{recursive:true,force:true});}
