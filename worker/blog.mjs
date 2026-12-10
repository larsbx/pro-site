// Hosted identity is supplied by Sites dispatch, never by browser state.
const key=/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,159}$/;
export function isOwner(request,env){
  const expected=env.BLOG_OWNER_EMAIL;
  const email=request.headers.get("oai-authenticated-user-email");
  const id=request.headers.get("oai-authenticated-user-id");
  return Boolean(typeof expected==="string"&&expected.trim()&&id?.trim()&&email?.trim()&&email.trim().toLowerCase()===expected.trim().toLowerCase());
}
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
const fail=(error,status)=>json({error},status);
function clean(r){
  const e={id:r.id,target:r.target,kind:r.kind,title:r.title,body:r.body,created_at:r.created_at,revision:r.revision??0};
  if(r.reply_to)e.reply_to=r.reply_to;
  if(r.updated_at)e.updated_at=r.updated_at;
  return e;
}
async function liveEntries(db,source){
  const {results}=await db.prepare("SELECT id,target,kind,title,body,created_at,reply_to,revision,updated_at FROM blog_entries").all();
  const byId=new Map(source.entries.map(r=>[r.id,clean(r)]));
  for(const r of results)byId.set(r.id,clean(r));
  return byId;
}
async function readBody(req){
  const reader=req.body?.getReader();
  if(!reader)throw Error("missing body");
  const decoder=new TextDecoder("utf-8",{fatal:true});let n=0,s="";
  while(true){const {value,done}=await reader.read();if(done)break;n+=value.byteLength;if(n>140000){await reader.cancel();throw Error("body too large");}s+=decoder.decode(value,{stream:true});}
  return JSON.parse(s+decoder.decode());
}
export function createBlogHandler(source){
  const targets=new Set(source.targets.map(t=>t.key));
  return async function handle(request,env){
    const owner=isOwner(request,env);
    if(request.method!=="GET"&&request.method!=="POST")return fail("Method not allowed",405);
    if(request.method==="POST"){
      if(!owner)return fail("Owner sign-in required",403);
      if(request.headers.get("origin")!==new URL(request.url).origin||
        request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")return fail("Same-origin JSON required",403);
    }
    if(!env.BLOG_DB)return fail("Blog storage unavailable",503);
    try{
      const entries=await liveEntries(env.BLOG_DB,source);
      if(request.method==="GET")return json({owner,entries:[...entries.values()].filter(r=>targets.has(r.target)).sort((a,b)=>b.created_at.localeCompare(a.created_at)||a.id.localeCompare(b.id))});
      let d;try{d=await readBody(request);}catch{return fail("Invalid or oversized JSON",400);}
      if(!d||typeof d!=="object"||typeof d.id!=="string"||!key.test(d.id)||!targets.has(d.target)||!["post","comment","note"].includes(d.kind)||typeof d.title!=="string"||!d.title.trim()||d.title.length>160||typeof d.body!=="string"||!d.body.trim()||d.body.length>30000||!Number.isSafeInteger(d.revision)||d.revision<0||(d.reply_to!=null&&typeof d.reply_to!=="string"))return fail("Invalid blog entry",400);
      const existing=entries.get(d.id);
      if(!existing&&d.revision!==0||existing&&existing.revision!==d.revision)return fail("Entry changed; reopen before publishing",409);
      if(existing&&(existing.target!==d.target||existing.kind!==d.kind||(existing.reply_to||null)!==(d.reply_to||null)))return fail("Published entry identity cannot change",400);
      if(d.reply_to){const parent=entries.get(d.reply_to);if(d.kind!=="comment"||!parent||parent.kind!=="post"||parent.target!==d.target)return fail("Reply must reference a published post in this section",400);}
      const now=new Date().toISOString(),created=existing?.created_at||now;
      const args=[d.id,d.target,d.kind,d.title.trim(),d.body.trim(),created,d.reply_to||null,d.revision+1,now];
      // One atomic compare-and-swap. Source entries start at revision zero.
      const result=await env.BLOG_DB.prepare(`INSERT INTO blog_entries(id,target,kind,title,body,created_at,reply_to,revision,updated_at)
        VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,body=excluded.body,
        revision=excluded.revision,updated_at=excluded.updated_at WHERE blog_entries.revision=?`).bind(...args,d.revision).run();
      if(result.meta.changes!==1)return fail("Entry changed; reopen before publishing",409);
      return json({entry:clean({id:d.id,target:d.target,kind:d.kind,title:args[3],body:args[4],created_at:created,reply_to:args[6],revision:d.revision+1,updated_at:now})});
    }catch(err){console.error("blog storage operation failed",err?.name);return fail("Blog storage unavailable",503);}
  };
}
