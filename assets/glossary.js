/* Local, progressively enhanced glossary: no fetch or remote service. */
(function(){
  "use strict";
  const root=document.getElementById("glossary");
  const filters=document.getElementById("glossary-filters");
  if(!root || !filters) return;
  const by=id=>document.getElementById(id);
  const search=by("glossary-search"),origin=by("glossary-origin"),project=by("glossary-project"),attested=by("glossary-attested");
  const terms=Array.from(root.querySelectorAll(".glossary-term"));
  const normalize=s=>String(s||"").normalize("NFKC").toLocaleLowerCase("en").replace(/\s+/gu," ").trim();
  const index=terms.map(el=>({el,search:normalize(el.dataset.search),projects:el.dataset.projects.split(" ")}));
  const known=(select,v)=>Array.from(select.options).some(x=>x.value===v);
  function apply(){
    const query=normalize(search.value).split(" ").filter(Boolean);
    let visible=0;
    for(const t of index){
      const match=query.every(q=>t.search.includes(q)) &&
        (origin.value==="all" || t.el.dataset.origin===origin.value) &&
        (project.value==="all" || t.projects.includes("*") || t.projects.includes(project.value)) &&
        (attested.value==="all" || t.el.dataset.observed===attested.value);
      t.el.hidden=!match;
      if(match)visible++;
    }
    by("glossary-count").textContent=visible+" of "+terms.length+" definitions";
    by("glossary-empty").hidden=visible!==0;
  }
  function reset(){
    search.value="";origin.value=project.value=attested.value="all";apply();
  }
  function reveal(hash){
    let id;
    try{id=decodeURIComponent(hash.replace(/^#/,""));}catch{return;}
    if(!id.startsWith("term-")) return;
    const term=terms.find(n=>n.id===id);
    if(!term)return;
    if(term.hidden)reset();
    term.open=true;
    term.scrollIntoView?.({block:"start"});
  }
  const params=new URLSearchParams(location.search);
  if(known(project,params.get("project")))project.value=params.get("project");
  if(known(origin,params.get("origin")))origin.value=params.get("origin");
  if(known(attested,params.get("matched")))attested.value=params.get("matched");
  if(params.has("term"))search.value=params.get("term").slice(0,200);
  search.addEventListener("input",apply);
  [origin,project,attested].forEach(el=>el.addEventListener("change",apply));
  by("glossary-reset").addEventListener("click",reset);
  filters.hidden=false;
  apply();
  window.addEventListener("hashchange",()=>reveal(location.hash));
  document.addEventListener("click",event=>{
    const link=event.target.closest?.("a[data-glossary-context]");
    if(link){
      reset();
      if(known(project,link.dataset.glossaryContext))project.value=link.dataset.glossaryContext;
      apply();return;
    }
    const internal=event.target.closest?.('a[href^="#term-"]');
    if(internal)reveal(internal.getAttribute("href"));
  });
  reveal(location.hash);
})();
