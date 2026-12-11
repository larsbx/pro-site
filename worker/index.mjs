import {createBlogHandler} from "./blog.mjs";
import {editHandler} from "./element-editor.mjs";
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
  if (/^\/expositions\/[a-z0-9-]+$/.test(url.pathname)) {
    url.pathname += ".html";
    return env.ASSETS.fetch(new Request(url,request));
  }
  // Keep source-pinned standalone visualizations byte-identical; resolve the canonical URLs to their static HTML.
  if (url.pathname === "/demos/isnad-atlas" || url.pathname === "/demos/isnad-chronicle") {
    url.pathname += ".html";
    return env.ASSETS.fetch(new Request(url,request));
  }
  return env.ASSETS.fetch(request);
}};
