import {isOwner} from "./blog.mjs";
const json=(x,status=200)=>Response.json(x,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
const error=(message,status)=>json({error:message},status);
export const pageName=p=>typeof p==="string"&&/^\/(?:index|workspace|glossary|normalization|metadata|visuals|folding|lab-\d{2}\.\d{2}|records\/\d{2}\.\d{2}|(?:expositions|folding)\/[a-z0-9-]+|demos\/guided\/[a-z0-9-]+)\.html$/.test(p)?p:null;
export const manifestPath=p=>"/assets/editor-manifests/"+p.slice(1).replaceAll("/","--")+".json";
const hex=(x,n)=>typeof x==="string"&&x.length===n&&/^[0-9a-f]+$/.test(x);
const own=(obj,key)=>Object.hasOwn(obj,key);
function validURL(value){
  if(!value||value.length>2048||value!==value.trim()||/[\x00-\x20\x7f\\]/.test(value)||value.startsWith("//"))return false;
  try{const base="https://workspace.invalid/";const u=new URL(value,base);return ["https:","http:"].includes(u.protocol)&&!u.username&&!u.password&&(!/^[a-z][a-z0-9+.-]*:/i.test(value)||/^https:\/\//i.test(value));}catch{return false;}
}
function validChanges(d,m){
  if(!d||typeof d!=="object"||Array.isArray(d)||Object.keys(d).length>30)return false;
  return Object.entries(d).every(([k,v])=>own(m.fields,k)&&typeof v==="string"&&v.length<=(k==="annotation"?3000:k==="href"||k==="src"?2048:12000)&&(!["href","src"].includes(k)||validURL(v)));
}
async function readJSON(request){
  const reader=request.body?.getReader();if(!reader)throw Error("missing");
  let len=0,s="";const decoder=new TextDecoder("utf-8",{fatal:true});
  while(true){const {value,done}=await reader.read();if(done)break;len+=value.length;if(len>160000){await reader.cancel();throw Error("large");}s+=decoder.decode(value,{stream:true});}
  return JSON.parse(s+decoder.decode());
}
async function manifest(env,page,origin){
  if(!env.ASSETS)return null;
  const r=await env.ASSETS.fetch(new Request(new URL(manifestPath(page),origin)));
  if(!r.ok)return null;
  const data=await r.json();return data.page===page&&data.elements?data.elements:null;
}
export async function editHandler(request,env){
  const url=new URL(request.url),owner=isOwner(request,env);
  if(!["GET","POST"].includes(request.method))return error("Method not allowed",405);
  if(request.method==="POST"&&(!owner||request.headers.get("origin")!==url.origin||request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json"))return error("Owner sign-in and same-origin JSON required",403);
  let d;try{if(request.method==="POST")d=await readJSON(request);}catch{return error("Invalid JSON",400);}
  const page=pageName(request.method==="POST"?d?.page:url.pathname.startsWith("/api/elements/")?url.pathname.slice("/api/elements".length):null);
  if(!page)return error("Invalid page",400);
  if(!env.BLOG_DB)return error("Editor storage unavailable",503);
  try{
    if(request.method==="GET"){
      const {results}=await env.BLOG_DB.prepare("SELECT element_id,baseline,changes_json,revision FROM element_edits WHERE page=?").bind(page).all();
      if(!results.length)return json({owner,edits:[]});
      const elements=await manifest(env,page,url.origin);if(!elements)return error("Unknown page",404);
      const edits=results.filter(r=>own(elements,r.element_id)&&elements[r.element_id].baseline===r.baseline).map(r=>({id:r.element_id,baseline:r.baseline,changes:JSON.parse(r.changes_json),revision:r.revision}));
      return json({owner,edits});
    }
    const elements=await manifest(env,page,url.origin);if(!elements)return error("Unknown page",404);
    if(!hex(d.id,24)||!hex(d.baseline,64)||!own(elements,d.id)||elements[d.id].baseline!==d.baseline||!Number.isSafeInteger(d.revision)||d.revision<0||!validChanges(d.changes,elements[d.id]))return error("Stale element or invalid editable field",400);
    const row=await env.BLOG_DB.prepare("SELECT revision FROM element_edits WHERE page=? AND element_id=? AND baseline=?").bind(page,d.id,d.baseline).first();
    if((row?.revision??0)!==d.revision)return error("Element changed. Reload before editing.",409);
    const result=await env.BLOG_DB.prepare(`INSERT INTO element_edits(page,element_id,baseline,changes_json,revision,updated_at)
      VALUES(?,?,?,?,?,?) ON CONFLICT(page,element_id,baseline) DO UPDATE SET changes_json=excluded.changes_json,revision=excluded.revision,updated_at=excluded.updated_at WHERE element_edits.revision=?`).bind(page,d.id,d.baseline,JSON.stringify(d.changes),d.revision+1,new Date().toISOString(),d.revision).run();
    if(result.meta.changes!==1)return error("Element changed. Reload before editing.",409);
    return json({edit:{id:d.id,baseline:d.baseline,changes:d.changes,revision:d.revision+1}});
  }catch(err){console.error("element editor storage operation failed",err?.name);return error("Editor storage unavailable",503);}
}
