/* Local interaction only. No network, storage, telemetry, or upstream execution. */
(function () {
  "use strict";
  const M = globalThis.PortfolioModels;
  const byId = id => document.getElementById(id);
  const nodes = (sel, parent = document) => Array.from(parent.querySelectorAll(sel));
  const set = (id, value) => { const el = byId(id); if (el) el.textContent = value; };
  const make = (tag, className, value) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (value !== undefined) el.textContent = value;
    return el;
  };
  // The OW mark is a playful, gesture-triggered sound. Serve the tiny local
  // clip on normal pages; the embedded copy keeps the one-file review offline.
  const brand=typeof Audio==="function"?document.querySelector(".site-header .brand"):null;
  if(brand){
    const inlineOW="data:audio/mpeg;base64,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zGakpsyqrWidqHae/LZFP3p6/h3/+6uu1FHHiEOQw1icZxIM3EksXv/zoMT1T2wWqd+cwSA1WjVPEpdHZVXjO5TelMtoP/////////////8Ybn3/l/XfrWJ+ITkYjF53L1uKTcvdmccKliUPRJyom+0WdGNUL+1XZlj6vzBVEXUtd8tuuAYCAhVWBgISGAhR+GAgEDR4sHAaBoqCo87EobEp2Co8FToiPSpYGlHpY8Ij3yp1GCo8Nfp5Y8WwaUDX4KrO1nf9/ESg7nv5U6VVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80DE4xQQSnG/wwAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==";
    const src=document.currentScript?.src;
    const sound=new Audio(src?new URL("ow.mp3",src).href:inlineOW);
    sound.preload="auto";
    let pending=null;
    function playOW(event){
      if(event.type==="auxclick"&&event.button!==1)return;
      if(event.defaultPrevented)return;
      if(pending){pending.cancel();pending=null;}
      const destination=new URL(brand.href,location.href);
      const samePage=destination.origin===location.origin&&destination.pathname===location.pathname&&destination.search===location.search;
      const ordinary=event.type==="click"&&event.button===0&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey&&!brand.target&&!brand.hasAttribute("download");
      let go=()=>{};
      if(ordinary&&!samePage){
        event.preventDefault();
        let timer;
        const cancel=()=>{clearTimeout(timer);sound.removeEventListener("ended",go);sound.removeEventListener("error",go);};
        go=()=>{if(pending?.cancel!==cancel)return;cancel();pending=null;location.assign(destination.href);};
        pending={cancel};
        sound.addEventListener("ended",go,{once:true});
        sound.addEventListener("error",go,{once:true});
        // Never trap a user on the page if audio is blocked or unavailable.
        timer=setTimeout(go,900);
      }
      try{
        sound.pause();sound.currentTime=0;
        const playback=sound.play();
        if(playback?.catch)playback.catch(go);
      }catch(_){go();}
    }
    brand.addEventListener("click",playOW);
    brand.addEventListener("auxclick",playOW);
  }
  if (!M) return;
  nodes("[data-enhance]").forEach(el => { el.hidden = false; });

  // The directory is static HTML; search, filtering and keyboard access enhance it.
  const cards = nodes(".project-card"), search = byId("project-search"), maturity = byId("maturity-filter");
  const filters = nodes("[data-category-filter]");
  const groups = nodes("[data-index-category]"), areas = nodes("[data-index-area]");
  const other = nodes("[data-index-lookup]");
  const headerSearch = byId("workspace-search") || search || byId("record-search");
  let category = "all";
  // Snapshot user-chosen disclosures only when entering filter mode. A reset
  // must not close a category that was open before the query.
  let priorGroups = null;
  const collapsible = groups.filter(group => group.dataset.collapsible === "true");
  const normalized = text => String(text || "").normalize("NFKD").toLowerCase().replace(/\s+/g," ").trim();
  cards.forEach(el => { el.searchText = normalized((el.dataset.searchText || el.textContent)+" "+el.dataset.category+" "+el.dataset.maturity+" "+el.dataset.decimalId); });
  function matches(query, exact, text, id) {
    return !query || (exact ? id === query : query.split(" ").every(token => text.includes(token)));
  }
  function applyFilter() {
    const query = normalized(search.value), exact = /^\d{2}\.\d{2}$/.test(query);
    const filtering = Boolean(query) || category!=="all" || maturity.value!=="all";
    if (filtering && !priorGroups) priorGroups = new Map(collapsible.map(group => [group, group.open]));
    let count=0, otherCount=0;
    cards.forEach(el => {
      const visible = (category==="all" || category===el.dataset.category) &&
        (maturity.value==="all" || maturity.value===el.dataset.maturity) &&
        matches(query,exact,el.searchText,el.dataset.decimalId);
      el.hidden=!visible;
      if (visible) count++;
    });
    groups.forEach(group => {
      group.hidden=!cards.some(el=>!el.hidden && el.dataset.decimalId?.startsWith(group.dataset.indexCategory+"."));
      if (group.dataset.collapsible==="true") {
        if (filtering && !group.hidden) group.open=true;
        else if (!filtering && priorGroups) group.open=priorGroups.get(group);
      }
    });
    if (!filtering) priorGroups=null;
    areas.forEach(area => { area.hidden=!cards.some(el=>!el.hidden && el.dataset.decimalId?.[0]===area.dataset.indexArea?.[0]); });
    other.forEach(el => {
      const visible=Boolean(query) && matches(query,exact,normalized(el.dataset.searchText),el.dataset.decimalId);
      el.hidden=!visible;
      if(visible) otherCount++;
    });
    if(byId("other-record-results")) byId("other-record-results").hidden=otherCount===0;
    filters.forEach(btn=>btn.setAttribute("aria-pressed",String(btn.dataset.categoryFilter===category)));
    set("result-count",count+" of "+cards.length+" projects");
    byId("no-projects").hidden=count!==0||otherCount!==0;
  }
  function resetFilters() {
    category="all"; search.value=""; maturity.value="all"; applyFilter();
  }
  if(cards.length && search && maturity) {
    filters.forEach(btn=>btn.addEventListener("click",()=>{category=btn.dataset.categoryFilter;applyFilter();}));
    search.addEventListener("input",applyFilter);
    maturity.addEventListener("change",applyFilter);
    byId("clear-filters").addEventListener("click",resetFilters);
    const initialQuery=new URLSearchParams(location.search || "").get("projectQuery");
    if(initialQuery) search.value=initialQuery.slice(0,200);
    if(!byId("workspace-search") && byId("site-search-form")) byId("site-search-form").addEventListener("submit",event=>{
      event.preventDefault(); applyFilter(); byId("projects")?.scrollIntoView({block:"start"});
    });
    applyFilter();
    function revealLinkedProject(hash) {
      let id;
      try { id=decodeURIComponent(hash.replace(/^#/,"").split("?")[0]); } catch { return; }
      const target=cards.find(el=>el.id===id || el.dataset.decimalId===id);
      if(target) {
        if(target.hidden) resetFilters();
        const owner = groups.find(g => target.dataset.decimalId?.startsWith(g.dataset.indexCategory+"."));
        if (owner?.dataset.collapsible==="true") owner.open=true;
        const detail=target.querySelector("details");
        if(detail) detail.open=true;
      } else {
        const group=groups.concat(areas).find(el=>el.id===id);
        if(group?.hidden) resetFilters();
        if(group?.dataset.collapsible==="true") group.open=true;
      }
    }
    nodes('a[href^="#"]').forEach(a=>a.addEventListener("click",()=>revealLinkedProject(a.getAttribute("href"))));
    addEventListener("hashchange",()=>revealLinkedProject(location.hash));
    revealLinkedProject(location.hash);
  }
  // Auxiliary record links open their native disclosure, including direct URLs.
  function revealDisclosure(hash) {
    let id;
    try { id=decodeURIComponent(hash.replace(/^#/,"").split("?")[0]); } catch { return; }
    const target=byId(id);
    let detail=target?.closest?.("details");
    while(detail) {
      detail.open=true;
      detail=detail.parentElement?.closest?.("details");
    }
  }
  nodes('a[href^="#"]').forEach(a=>a.addEventListener("click",()=>revealDisclosure(a.getAttribute("href"))));
  addEventListener("hashchange",()=>revealDisclosure(location.hash));
  revealDisclosure(location.hash);
  if(headerSearch) document.addEventListener("keydown",event=>{
    if(event.key!=="/" || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.repeat) return;
    if(event.target?.closest?.("input, textarea, select, [contenteditable=true]")) return;
    event.preventDefault(); headerSearch.focus();
  });

  // Exact substitution words; graphical preview is bounded but counts are not sampled.
  function drawSubstitution() {
    const k = Number(byId("sigma-k").value), t = Number(byId("sigma-steps").value), seed = byId("sigma-seed").value;
    const a = M.substitution(k, t, seed), preview = a.word.slice(0, 144);
    set("sigma-k-value", k);
    set("sigma-steps-value", t);
    set("sigma-rule", "0 ↦ 1  ·  1 ↦ " + a.rules[1] + "  ·  2 ↦ 001");
    set("sigma-length", a.word.length.toLocaleString("en-US"));
    set("sigma-count-0", a.counts[0].toLocaleString("en-US"));
    set("sigma-count-1", a.counts[1].toLocaleString("en-US"));
    set("sigma-count-2", a.counts[2].toLocaleString("en-US"));
    set("sigma-matrix-k", k);
    set("sigma-preview-label", a.word.length > preview.length ? "First " + preview.length + " symbols of " + a.word.length.toLocaleString("en-US") : "Complete word (" + preview.length + " symbols)");
    set("sigma-word-readout", preview + (preview.length < a.word.length ? "…" : ""));
    const frag = document.createDocumentFragment();
    for (const ch of preview) frag.append(make("span", "tile tile-" + ch, ch));
    byId("sigma-word").replaceChildren(frag);
  }
  if (byId("sigma-k")) {
    ["sigma-k", "sigma-steps", "sigma-seed"].forEach(id => byId(id).addEventListener("input", drawSubstitution));
    drawSubstitution();
  }

  // Prime-field orbit: finite state, exact integers, no continuous-plane interpolation.
  function drawOrbit() {
    const p = Number(byId("orbit-p").value), cControl = byId("orbit-c"), xControl = byId("orbit-seed");
    cControl.max = String(p - 1); xControl.max = String(p - 1);
    cControl.value = String(Math.min(p - 1, Number(cControl.value)));
    xControl.value = String(Math.min(p - 1, Number(xControl.value)));
    const c = Number(cControl.value), seed = Number(xControl.value), o = M.finiteOrbit(p, c, seed);
    set("orbit-c-value", c);
    set("orbit-seed-value", seed);
    set("orbit-rule", "x ↦ x² + " + c + " (mod " + p + ")");
    set("orbit-tail", o.tail);
    set("orbit-period", o.period);
    set("orbit-visited", o.states.length + "/" + p);
    const grid = document.createDocumentFragment();
    for (let i = 0; i < p; i++) {
      const index = o.states.indexOf(i);
      grid.append(make("span", "residue " + (index < 0 ? "unvisited" : index < o.tail ? "tail" : "cycle"), i));
    }
    byId("orbit-grid").replaceChildren(grid);
    const seq = document.createDocumentFragment();
    o.states.forEach((x, i) => {
      if (i) seq.append(make("span", "orbit-arrow", "→"));
      seq.append(make("span", "orbit-node " + (i < o.tail ? "tail" : "cycle"), x));
    });
    seq.append(make("span", "orbit-arrow", "→"));
    seq.append(make("span", "orbit-node repeat", o.repeat + " ↻"));
    byId("orbit-sequence").replaceChildren(seq);
    set("orbit-readable", o.states.join(" → ") + " → " + o.repeat + " (first repeated value)");
  }
  if (byId("orbit-p")) {
    ["orbit-p", "orbit-c", "orbit-seed"].forEach(id => byId(id).addEventListener("input", drawOrbit));
    drawOrbit();
  }

  // Evidence lifecycle: a toy instance of the stated abstract lifecycle.
  let gate = M.initialEvidence();
  function drawEvidence() {
    set("gate-source", "S" + gate.sourceRevision);
    set("gate-policy", "P" + gate.policyRevision);
    for (const lane of ["lean", "quint"]) {
      const r = gate[lane], current = r && r.sourceRevision === gate.sourceRevision && r.policyRevision === gate.policyRevision;
      const state = !r ? "missing" : !current ? "stale" : r.result === "passed" ? "ok" : "fail";
      const chip = byId("gate-" + lane);
      chip.dataset.state = state;
      chip.textContent = !r ? "Missing" : !current ? "Stale · " + r.result : r.result === "passed" ? "Current pass" : "Current failure";
      set("gate-" + lane + "-identity", r ? "S" + r.sourceRevision + " / P" + r.policyRevision : "No receipt");
    }
    const flag = byId("gate-verified");
    flag.dataset.state = gate.verified ? "ok" : "missing";
    flag.textContent = gate.verified ? "Verified" : "Not verified";
    set("gate-eligible", M.evidenceReady(gate) ? "Eligible to verify" : "Not eligible");
    set("gate-message", gate.last);
    set("gate-authority", gate.authority ? "Unchanged · present" : "Unchanged · none");
  }
  if (byId("gate-source")) {
    nodes("[data-gate-event]").forEach(btn => btn.addEventListener("click", () => {
      gate = M.evidenceStep(gate, { type: btn.dataset.gateEvent, lane: btn.dataset.lane, result: btn.dataset.result });
      drawEvidence();
    }));
    drawEvidence();
  }
})();
