import {createBlogHandler} from "./blog.mjs";
import {editHandler,pageName} from "./element-editor.mjs";
import source from "./blog-source.mjs";
const blog=createBlogHandler(source);
export default {async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname==="/api/blog")return blog(request,env);
  if(url.pathname==="/api/elements"||url.pathname.startsWith("/api/elements/"))return editHandler(request,env);
  if(url.pathname==="/data/journal.json"&&request.method==="GET"){
    const response=await blog(request,env);
    if(!response.ok)return response;
    const {entries}=await response.json();
    return Response.json({schema_version:1,entries:entries.map(({revision,updated_at,...e})=>e)},{headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
  }
  if(request.method!=="GET"&&request.method!=="HEAD")return new Response("Method not allowed",{status:405});
  if(!env.ASSETS)return new Response("Site assets unavailable",{status:503});
  if(url.pathname==="/"){url.pathname="/index.html";return env.ASSETS.fetch(new Request(url,request));}
  // The hosted HTML uses extensionless links; with html_handling=none the
  // asset binding does not infer the .html suffix. Reuse the same explicit
  // page allowlist as the editor and include the two verbatim isnad views.
  if (pageName(url.pathname + ".html") ||
      url.pathname === "/demos/isnad-atlas" || url.pathname === "/demos/isnad-chronicle") {
    url.pathname += ".html";
    return env.ASSETS.fetch(new Request(url,request));
  }
  return env.ASSETS.fetch(request);
}};
