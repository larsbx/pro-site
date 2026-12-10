/* Local workspace navigation and lookup. All destinations originate in the generated public index. */
(() => {
  "use strict";
  const by = id => document.getElementById(id);
  const normalize = s => String(s || "").normalize("NFKD").toLowerCase().replace(/\s+/g, " ").trim();
  const rows = globalThis.WorkspaceSearchIndex || [];
  const input = by("workspace-search"), panel = by("workspace-search-results"), count = by("workspace-search-count"), list = by("workspace-search-list");
  const hosted = document.documentElement?.hasAttribute?.("data-ow-hosted") || false;
  const fragment = () => {
    const value=location.hash.slice(1),i=value.indexOf("?");
    return {anchor:i<0?value:value.slice(0,i),state:new URLSearchParams(i<0?"":value.slice(i+1))};
  };
  const params = () => {
    const result=new URLSearchParams(location.search);
    for(const [key,value] of fragment().state)result.set(key,value);
    return result;
  };
  const updateUrl = (values, removeHash = false) => {
    // file:// navigation is supported too; never require writable history.
    try {
      const url = new URL(location.href);
      const state=params(),anchor=removeHash?"":fragment().anchor;
      for (const [key, value] of Object.entries(values)) value ? state.set(key, value) : state.delete(key);
      url.search="";
      const suffix=state.toString();
      url.hash=anchor+(suffix?"?"+suffix:"");
      history.replaceState(null, "", url);
    } catch (_) {}
  };
  const make = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  const prefix = /\/records\/[^/]+$/.test(location.pathname) ? "../" : "";
  const hrefFor = href => {
    if(href.startsWith("#"))return href;
    if(!hosted)return prefix+href;
    const split=href.indexOf("#"),path=split<0?href:href.slice(0,split),hash=split<0?"":href.slice(split);
    return (path==="index.html"?"/":"/"+path.replace(/\.html$/,""))+hash;
  };
  if (input && panel && list && count) {
    const index = rows.map(r => ({...r, idText: normalize(r.id), titleText: normalize(r.title),
      searchText: normalize([r.id,r.title,r.project,r.kind,r.keywords].join(" "))}));
    let limit = 18;
    function render() {
      const query = normalize(input.value);
      panel.hidden = !query;
      list.replaceChildren();
      if (!query) { count.textContent = ""; return; }
      const tokens = query.split(" ");
      const ranked = index.filter(r => tokens.every(t => r.searchText.includes(t))).map(r => ({
        ...r, rank: r.idText === query ? 0 : r.titleText === query ? 1 : r.idText.startsWith(query) ? 2 : r.titleText.startsWith(query) ? 3 : tokens.every(t => r.titleText.includes(t)) ? 4 : 5
      })).sort((a,b) => a.rank-b.rank || a.title.localeCompare(b.title));
      count.textContent = ranked.length ? ranked.length+" matches · "+Math.min(limit,ranked.length)+" shown" : "No workspace matches";
      const displayed = ranked.slice(0,limit);
      // Preserve exact-ID ranking ahead of kind groups.
      const groups = new Map();
      for (const row of displayed) {
        const group = row.rank===0 ? "Exact identifier" : row.kind;
        if (!groups.has(group)) groups.set(group,[]);
        groups.get(group).push(row);
      }
      for (const [kind, group] of groups) {
        const section = make("section",null,"search-kind"); section.append(make("h3",kind));
        const ul = make("ul");
        for (const r of group) {
          const li=make("li"), a=make("a");
          a.href=hrefFor(r.href);
          a.append(make("strong",r.title),make("span",[r.id,r.project].filter(Boolean).join(" · "),"search-meta"));
          li.append(a); ul.append(li);
        }
        section.append(ul);list.append(section);
      }
      if (ranked.length > limit) {
        const more = make("button","Show more matches");more.type="button";
        more.addEventListener("click",()=>{limit+=18;render();list.querySelectorAll("a")[displayed.length]?.focus();});
        list.append(more);
      }
    }
    function search() {limit=18;updateUrl({q:input.value.trim()});render();}
    input.value=(params().get("q")||"").slice(0,200);
    input.addEventListener("input",search);
    input.form?.addEventListener("submit",e=>{e.preventDefault();search();list.querySelector("a")?.focus();});
    by("workspace-search-close")?.addEventListener("click",()=>{input.value="";search();input.focus();});
    panel.addEventListener("click",e=>{if(e.target.closest("a")) {panel.hidden=true;}});
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!panel.hidden&&!document.querySelector("dialog[open]")){panel.hidden=true;input.focus();}});
    render();
  }

  // Old public hashes continue resolving after the full registers move off the homepage.
  const hash = () => {try{return decodeURIComponent(fragment().anchor);}catch{return "";}};
  const registerId = id => rows.some(r=>r.id===id && r.href.startsWith("workspace.html#")) || /^(contribution|theorem|obligation|context)-register$/.test(id);
  function legacy(){const id=hash();if(id && !by(id) && registerId(id)) location.replace(hrefFor("workspace.html#"+encodeURIComponent(id)));}
  legacy();addEventListener("hashchange",legacy);

  const filters = by("register-filters");
  if (!filters) return;
  const kind=by("register-kind"),project=by("register-project"),fresh=by("register-freshness"),query=by("register-query");
  const status=by("register-count"),more=by("register-more"),registerRows=[...document.querySelectorAll("[data-register-row]")];
  const sections=[...document.querySelectorAll("[data-register-section]")];
  let limit=16;
  function apply({sync=true}={}) {
    const tokens=normalize(query.value).split(" ").filter(Boolean);
    const matching=registerRows.filter(r=>(kind.value==="all"||r.dataset.kind===kind.value)&&(project.value==="all"||r.dataset.project===project.value)&&(fresh.value==="all"||r.dataset.freshness===fresh.value)&&tokens.every(t=>normalize(r.dataset.search).includes(t)));
    const visible=new Set(matching.slice(0,limit));
    registerRows.forEach(r=>{r.hidden=!visible.has(r);});
    sections.forEach(s=>{s.hidden=!registerRows.some(r=>visible.has(r)&&s.contains(r));});
    status.textContent=matching.length ? matching.length+" matching records · "+visible.size+" shown" : "No matching records. Change or reset filters.";
    more.hidden=matching.length<=limit;
    if(sync)updateUrl({kind:kind.value==="all"?"":kind.value,project:project.value==="all"?"":project.value,freshness:fresh.value==="all"?"":fresh.value,filter:query.value.trim()},true);
  }
  function choose(select,value,fallback="all"){select.value=[...select.options].some(o=>o.value===value)?value:fallback;}
  function reveal() {
    const id=hash();
    if(!id)return false;
    const target=by(id);
    if(!target)return false;
    if(target.matches("[data-register-row]")){
      choose(kind,target.dataset.kind);choose(project,target.dataset.project);choose(fresh,"all");query.value="";
      limit=registerRows.length;apply({sync:false});target.open=true;
    } else if(target.matches("[data-register-section]")) {
      choose(kind,target.dataset.registerSection);
      const state=fragment().state;
      if(state.has("project")){choose(project,state.get("project"));choose(fresh,"all");query.value="";}
      limit=16;apply({sync:false});
    } else return false;
    requestAnimationFrame(()=>target.scrollIntoView({block:"start"}));return true;
  }
  choose(kind,params().get("kind"),"obligation");choose(project,params().get("project"));choose(fresh,params().get("freshness"));query.value=(params().get("filter")||"").slice(0,200);
  filters.hidden=false;status.hidden=false;
  const changed=()=>{limit=16;apply();};
  [kind,project,fresh].forEach(e=>e.addEventListener("change",changed));query.addEventListener("input",changed);
  by("register-reset").addEventListener("click",()=>{choose(kind,"all");choose(project,"all");choose(fresh,"all");query.value="";changed();});
  more.addEventListener("click",()=>{limit+=16;apply({sync:false});});
  addEventListener("hashchange",reveal);
  if(!reveal())apply({sync:false});
})();
