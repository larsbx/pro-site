// Annotate the hosted derivative without rewriting source HTML or the offline build.
import {parse} from "node-html-parser";
import {createHash} from "node:crypto";
import {mkdir,readdir,readFile,writeFile} from "node:fs/promises";
import {join} from "node:path";
import {pageName,manifestPath} from "../worker/element-editor.mjs";
export function canonicalHostedHref(href,page,pages){
  if(!href||href.startsWith("#"))return null;
  try{
    const base="https://workspace.invalid",u=new URL(href,base+page);
    if(u.origin!==base||!pages.has(u.pathname)||u.search)return null;
    return (u.pathname==="/index.html"?"/":u.pathname.slice(0,-5))+u.hash;
  }catch{return null;}
}
const escapeAttr=s=>s.replace(/&/g,"&amp;").replace(/"/g,"&quot;");
const digest=s=>createHash("sha256").update(s).digest("hex");
const skip=new Set(["script","style","link","meta","template","noscript","head","title","source","track","path","g","defs","use","symbol","polygon","rect","line","circle","ellipse","text","tspan"]);
const semantic=new Set("header nav main footer aside section article div figure figcaption address h1 h2 h3 h4 h5 h6 p ul ol li dl dt dd a span strong em b i small mark abbr code pre blockquote button label input select textarea option table caption thead tbody tr th td details summary img picture svg canvas math progress meter output form iframe audio video hr".split(" "));
const protectedNode=e=>["ASTRO-ISLAND","MATH","SVG","CANVAS","IFRAME","PRE"].includes(e.tagName)||e.hasAttribute("data-theorem-statement")||e.hasAttribute("data-tangle-taxonomy")||e.hasAttribute("data-psc-proof-boundary")||e.hasAttribute("data-lean-dialog")||e.hasAttribute("data-pedagogical-dialog")||/\b(lean-panel|theorem-statement|theorem-math|theorem-source-list|record-evidence|proof-status|source-list|evidence-table)\b/.test(e.getAttribute("class")||"");
export async function prepareEditor(root){
  const paths=[];
  async function files(dir,relative=""){for(const f of await readdir(dir,{withFileTypes:true})){const rel=relative+"/"+f.name;if(f.isDirectory())await files(join(dir,f.name),rel);else if(pageName(rel))paths.push(rel);}}
  await files(root);const pageSet=new Set([...paths,"/demos/isnad-atlas.html","/demos/isnad-chronicle.html"]);await mkdir(join(root,"assets/editor-manifests"),{recursive:true});
  let total=0;
  for(const page of paths.sort()){
    const file=join(root,page),html=await readFile(file,"utf8"),doc=parse(html,{comment:true,blockTextElements:{script:true,style:true,pre:true,noscript:true,textarea:true}}),body=doc.querySelector("body");
    if(!body)throw Error("Missing body "+page);
    const ids=new Map();for(const e of body.querySelectorAll("[id]"))ids.set(e.id,(ids.get(e.id)||0)+1);
    const elements={},inserts=[];
    function walk(e,path,locked=false){
      const tag=e.rawTagName?.toLowerCase();if(!tag||skip.has(tag))return;
      const lock=locked||protectedNode(e);
      // Rewrite the hosted presentation, not original source href fingerprints.
      if(tag==="a"&&e.hasAttribute("href")){
        const href=e.getAttribute("href"),canonical=canonicalHostedHref(href,page,pageSet);
        if(canonical&&canonical!==href){
          const opening=html.slice(e.range[0],e.range[1]).match(/^<a\b(?:"[^"]*"|'[^']*'|[^'">])*>/i)?.[0];
          const m=opening?.match(/(\s)href\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i);
          if(!m)throw Error("Missing href in "+page);
          const start=e.range[0]+m.index;
          inserts.push([start,start+m[0].length,m[1]+'href="'+escapeAttr(canonical)+'"']);
        }
      }
      const stable=e.id&&ids.get(e.id)===1?"#"+e.id:path;
      if(semantic.has(tag)&&!e.hasAttribute("hidden")&&!(tag==="input"&&e.getAttribute("type")==="hidden")){
        const fields={annotation:""};
        if(!lock){
          const text=e.childNodes.filter(n=>n.nodeType===3);
          for(let i=0;i<text.length;i++){const t=text[i].text;if(t.trim()&&t.length<=12000)fields["text:"+i]=t;}
          for(const attr of ["title","aria-label"]){if(e.hasAttribute(attr))fields[attr]=e.getAttribute(attr)||"";}
          if(tag==="img"){fields.alt=e.getAttribute("alt")||"";fields.src=e.getAttribute("src")||"";}
          if(tag==="a"&&e.hasAttribute("href"))fields.href=e.getAttribute("href");
          if((tag==="input"||tag==="textarea")&&e.hasAttribute("placeholder"))fields.placeholder=e.getAttribute("placeholder");
        }
        const id=digest(page+"\0"+stable).slice(0,24);
        const baseline=digest(tag+"\0"+JSON.stringify(fields)+"\0"+(lock||Object.keys(fields).length===1?e.rawText.slice(0,12000):""));
        if(elements[id])throw Error("Duplicate element identity "+page+" "+stable);
        elements[id]={baseline,fields:Object.keys(fields).reduce((o,k)=>(o[k]=1,o),{}),locked:lock};
        const offset=e.range[0],opening=html.slice(offset,offset+tag.length+1);
        if(opening.toLowerCase()!=="<"+tag)throw Error("Bad parser offset "+page+" "+tag+" "+offset);
        const attr=' data-ow-element="'+id+'" data-ow-baseline="'+baseline+'" data-ow-fields="'+Object.keys(fields).join(",")+'"'+(lock?' data-ow-protected="true"':"");
        inserts.push([offset+tag.length+1,offset+tag.length+1,attr]);total++;
      }
      // SVG, MathML, and script-managed control internals are annotated at their container.
      if(["svg","math","canvas","iframe","pre","audio","video"].includes(tag))return;
      const counts={};for(const child of e.childNodes.filter(n=>n.nodeType===1)){const t=child.rawTagName?.toLowerCase();const n=counts[t]=(counts[t]||0)+1;walk(child,stable+"/"+t+":"+n,lock);}
    }
    const counts={};for(const child of body.childNodes.filter(n=>n.nodeType===1)){const t=child.rawTagName?.toLowerCase(),n=counts[t]=(counts[t]||0)+1;walk(child,"body/"+t+":"+n);}
    let cursor=0;const chunks=[];for(const [at,end,a] of inserts.sort((a,b)=>a[0]-b[0]||a[1]-b[1])){if(at<cursor)throw Error("Overlapping hosted rewrites "+page);chunks.push(html.slice(cursor,at),a);cursor=end;}chunks.push(html.slice(cursor));let out=chunks.join("");
    out=out.replace(/<html(?=\s|>)/i,'<html data-ow-hosted="true"').replace("</head>",'<link rel="stylesheet" href="/assets/element-editor.css"><script defer src="/assets/element-editor.js"></script></head>');
    await writeFile(file,out);
    await writeFile(join(root,manifestPath(page)),JSON.stringify({page,elements}));
  }
  console.log("Annotated",paths.length,"hosted pages;",total,"editor elements.");
}
