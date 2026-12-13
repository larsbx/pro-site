import StructureCertificates from "./StructureCertificates.jsx";
import {useMemo, useState} from "preact/hooks";
import data from "../../generated/atlas-data.json";
import numericRaster from "../../generated/atlas-raster.png?inline";
import {
  atlasModel, fractionText as f, fractionKey, graphForAddress, choicesForVertex,
  firstGraphEntry, selectedVertices, incidenceBound, matchingKneading,
  planePoint, planeView, circlePoint
} from "../../lib/atlas-model.mjs";
import "../../styles/atlas.css";
import {Help, HelpField, HelpAction, describe} from "../Help.jsx";

const model = atlasModel(data);
const initialGraph = model.firstGraph;
const initialEntry = firstGraphEntry(model, initialGraph) ?? model.tip;
const groups = [
  ["address", "Catalogue rays", data.display.addresses.length],
  ["component", "Components", data.display.components.length],
  ["tuning", "Tunings", data.exact.tunings.length],
  ["box", "Exclusion boxes", data.exclusion.length]
];
const colorClass = {address: "ray", component: "component", tuning: "tuning", box: "box"};
const typeText = (l, k) => "(" + l + "," + k + ")";
const approx = ([x, y]) => x.toFixed(6) + (y < 0 ? " − " : " + ") + Math.abs(y).toFixed(6) + "i";
const yesNo = b => b === true ? "Yes" : b === false ? "No" : "Unavailable";

function Flag({value, yes = "Yes", no = "No"}) {
  return <span class={"atlas-flag " + (value === true ? "pass" : value === false ? "refused" : "absent")}>
    {value === true ? yes : value === false ? no : "Unavailable"}
  </span>;
}

function PlaneMark({entry, active, muted, scale, onPick}) {
  const plane = data.plane;
  const [x,y] = planePoint(plane, entry.position);
  const s = scale;
  let shape;
  if (entry.kind === "box") {
    const b = entry.box;
    const [x1,y1] = planePoint(plane, [b.re_f[0], b.im_f[1]]);
    const [x2,y2] = planePoint(plane, [b.re_f[1], b.im_f[0]]);
    const w = x2-x1, h = y2-y1;
    // A subpixel box is denoted by a point glyph, not drawn as a larger box.
    shape = w < 6*s || h < 6*s
      ? <path d={"M"+x+" "+(y-5*s)+"L"+(x+5*s)+" "+y+" "+x+" "+(y+5*s)+" "+(x-5*s)+" "+y+"Z"} class="atlas-box-glyph"/>
      : <rect x={x1} y={y1} width={w} height={h} class="atlas-box-outline"/>;
  } else if (entry.kind === "tuning") {
    shape = <path d={"M"+x+" "+(y-5*s)+"L"+(x+5*s)+" "+y+" "+x+" "+(y+5*s)+" "+(x-5*s)+" "+y+"Z"} class="atlas-tuning-dot"/>;
  } else {
    shape = <circle cx={x} cy={y} r={(entry.kind === "component" ? 5.2 : muted ? 2.45 : 3.5)*s}
                    class={entry.kind === "component" ? "atlas-component-dot" : "atlas-ray-dot"}/>;
  }
  return <g {...describe("atlas-source-row")} data-entry={entry.id} data-kind={entry.kind} data-selected={active ? "true" : "false"}
            class={"atlas-plane-mark " + (muted && !active ? "muted-mark" : "")} onClick={() => onPick(entry.id)}>
    <title>{entry.label}</title>
    <circle cx={x} cy={y} r={8*s} fill="transparent"/>
    {active && <circle cx={x} cy={y} r={10*s} class="atlas-halo"/>}
    {shape}
  </g>;
}

function ParameterPlane({entry, graph, layers, focus, setFocus, onPick, setLayers}) {
  const v = planeView(data.plane, entry?.position, focus);
  const marks = useMemo(() => model.entries.filter(e => e.position &&
    (layers[e.kind] || e.id === entry?.id)), [layers, entry?.id]);
  const visible = marks.filter(e => e.id !== entry?.id);
  const active = marks.find(e => e.id === entry?.id);
  return <section class="atlas-panel atlas-parameter" aria-label="Parameter plane">
    <div class="atlas-panel-head">
      <h3>Parameter plane</h3><span class="ped-inline"><span class="atlas-kicker">Numerical · {data.plane.iterations} iters</span><Help topic="atlas-plane"/></span>
    </div>
    <div class="atlas-plot">
      <svg viewBox={[v.x,v.y,v.w,v.h].join(" ")} role="img" {...describe("atlas-plane")}
           aria-label="Numerical Mandelbrot backdrop with traced catalogue addresses, component centres, tuning centres and exclusion box markers. Use the address selector for exact inspection.">
        <image href={numericRaster} x="0" y="0" width={data.plane.width} height={data.plane.height}/>
        {!focus && <g class="atlas-plane-axes" aria-hidden="true">
          <path d={"M0 "+data.plane.height/2+"H"+data.plane.width}/>
          <path d={"M"+planePoint(data.plane,[0,0])[0]+" 0V"+data.plane.height}/>
        </g>}
        {visible.map(e => <PlaneMark key={e.id} entry={e} scale={v.scale}
          active={false}
          muted={e.kind === "address" && graph && !(
            e.row.l === graph.l && e.row.k === graph.k && e.row.den === graph.den)}
          onPick={onPick}/>)}
        {active && <PlaneMark key={active.id} entry={active} active scale={v.scale} onPick={onPick}/>}
      </svg>
      <span class="atlas-plot-note">{focus ? "Raster crop · no new resolution" : "Re −2.25 to 0.95 · Im ±1.24"}</span>
    </div>
    <div class="atlas-layer-row" role="group" aria-label="Visible layers" {...describe("atlas-layers")}>
      {groups.map(([kind, label]) => <button type="button" key={kind}
          class="atlas-layer" {...describe("atlas-layers")} aria-pressed={!!layers[kind]} onClick={() => setLayers(old => ({...old,[kind]: !old[kind]}))}>
        <i class={"atlas-swatch " + colorClass[kind]}/>{label}
      </button>)}
      <Help topic="atlas-layers"/><HelpAction topic="atlas-focus"><button type="button" {...describe("atlas-focus")} class="atlas-control atlas-focus" disabled={!entry?.position} aria-pressed={focus}
              onClick={() => setFocus(x => !x)}>{focus ? "Full view" : "Focus"}</button></HelpAction>
    </div>
    <p class="atlas-micro">Tiny box diamonds are markers, not scaled enclosures.</p>
  </section>;
}

function Chord({pair, den, klass, highlight}) {
  const [x1,y1] = circlePoint([pair[0],den]), [x2,y2] = circlePoint([pair[1],den]);
  return <line class={klass+(highlight ? " linked" : "")} x1={x1} y1={y1} x2={x2} y2={y2}/>;
}

function AddressCircle({graph, entry, picked, chooseGraph, pickVertex, mode}) {
  const selected = graph ? selectedVertices(graph, entry, picked) : new Set();
  const numbers = graph?.vertices ?? [];
  const rays = entry?.rays ?? [];
  const partners = graph && picked !== null
    ? graph.nonproductive_pairs.filter(p => p.includes(picked))
      .map(([a,b]) => f([a === picked ? b : a, graph.den])) : [];
  return <section class="atlas-panel atlas-circle-panel" aria-label="Address circle">
    <div class="atlas-panel-head">
      <h3>Address circle</h3><span class="ped-inline"><span class="atlas-kicker">{graph ? "Z/" + graph.den : "Selected fractions"}</span><Help topic="atlas-circle"/></span>
    </div>
    <HelpField topic="atlas-scope"><label class="atlas-label">Circle scope
      <select {...describe("atlas-scope")} aria-label="Circle scope" value={mode} onChange={e => chooseGraph(e.currentTarget.value)}>
        <option value="selection">Selected addresses</option>
        <optgroup label="Emitted separator graphs">
          {model.graphs.map(g => <option key={g.id} value={g.id}>
            {typeText(g.l,g.k)} · Z/{g.den} · prefix {g.prefix_period}
          </option>)}
        </optgroup>
      </select>
    </label></HelpField>
    <svg viewBox="0 0 320 320" class="atlas-circle" role="img" {...describe("atlas-circle")}
         aria-label={graph ? "Finite separator graph on residues modulo "+graph.den+". Blue separators, orange nonproductive pairs and heavy cycles. Select a vertex below to inspect it."
           : "Selected exact fractions on the address circle. Screen positions are display only."}>
      <circle class="atlas-ring" cx="160" cy="160" r="123"/>
      {graph ? <>
        {graph.nonproductive_pairs.filter(p => !graph.cycleSet.has(p.join(","))).map((p,i) =>
          <Chord key={"n"+i} pair={p} den={graph.den} klass="atlas-chord bad" highlight={p.some(n => selected.has(n))}/>)}
        {graph.cycle_pairs.map((p,i) => <Chord key={"y"+i} pair={p} den={graph.den} klass="atlas-chord cycle" highlight={p.some(n => selected.has(n))}/>)}
        {graph.separators.map((p,i) => <Chord key={"s"+i} pair={p} den={graph.den} klass="atlas-chord separator"/>)}
        {[...new Set(graph.separators.flat())].map(n => {
          const [x,y]=circlePoint([n,graph.den]);
          return <rect key={"s"+n} x={x-4} y={y-4} width="8" height="8" rx="1" class="atlas-separator-end"/>;
        })}
        {numbers.map(n => {
          const [x,y] = circlePoint([n,graph.den]), [tx,ty] = circlePoint([n,graph.den],140);
          return <g key={n} {...describe("atlas-vertex")} data-vertex={n} data-selected={selected.has(n) ? "true" : "false"}
                    class="atlas-vtx" onClick={() => pickVertex(n)}>
            <title>{f([n,graph.den])} · {graph.catalogueSet.has(n) ? "catalogue" : "forward closure"}</title>
            <circle cx={x} cy={y} r="9.5" fill="transparent"/>
            {selected.has(n) && <circle cx={x} cy={y} r="8.4" class="atlas-circle-halo"/>}
            <circle cx={x} cy={y} r={graph.catalogueSet.has(n) ? 4.4 : 3.4}
              class={graph.catalogueSet.has(n) ? "atlas-catalogue-dot" : "atlas-closure-dot"}/>
            {(numbers.length <= 24 || selected.has(n)) && <text x={tx} y={ty+3.5} text-anchor="middle">{n}</text>}
          </g>;
        })}
        <text x="160" y="154" class="atlas-circle-centre" text-anchor="middle">Z/{graph.den}</text>
        <text x="160" y="173" class="atlas-circle-sub" text-anchor="middle">{typeText(graph.l,graph.k)}</text>
      </> : <>
        {rays.map((r,i) => {
          const [x,y]=circlePoint(r);
          return <g key={i}><title>{f(r)}</title>
            <circle cx={x} cy={y} r="8.4" class="atlas-circle-halo"/>
            <circle cx={x} cy={y} r="5.2" class="atlas-catalogue-dot"/>
          </g>;
        })}
        <text x="160" y="154" class="atlas-circle-centre" text-anchor="middle">{rays.length || "—"}</text>
        <text x="160" y="173" class="atlas-circle-sub" text-anchor="middle">{rays.length === 1 ? "address" : "addresses"}</text>
      </>}
    </svg>
    {graph ? <>
      <div class="atlas-pair-legend" {...describe("atlas-circle")}>
        <span><i class="atlas-line separator"/>Separator</span>
        <span><i class="atlas-line bad"/>Nonproductive</span>
        <span><i class="atlas-line cycle"/>Cycle</span>
        <span><i class="atlas-legend-dot catalogue"/>Catalogue</span>
        <span><i class="atlas-legend-dot closure"/>Closure</span>
      </div>
      <div class="atlas-graph-stats" {...describe("atlas-circle")}>
        <span><b>{graph.n_vertices}</b> vertices</span><span><b>{graph.undecided}</b> undecided</span>
        <span><b>{graph.nonproductive}</b> nonproductive</span><span><b>{graph.merging}</b> merging</span>
        <span><b>{graph.boundary}/{graph.interior}</b> boundary/interior</span>
        <span><Flag value={graph.obstruction_free} yes="Obstruction free" no="Not obstruction free"/></span>
      </div>
      <HelpField topic="atlas-vertex"><label class="atlas-label atlas-vertex-control">Vertex
        <select {...describe("atlas-vertex")} aria-label="Graph vertex" value={picked === null ? (selected.size === 1 ? String([...selected][0]) : "") : String(picked)}
          onChange={e => {if(e.currentTarget.value !== "") pickVertex(Number(e.currentTarget.value));}}>
          <option value="" disabled>Choose a residue</option>
          {numbers.map(n => <option key={n} value={n}>{f([n,graph.den])} · {graph.catalogueSet.has(n) ? "catalogue" : "closure"}</option>)}
        </select>
      </label></HelpField>
      {picked !== null && <p class="atlas-micro">Nonproductive partners: {partners.length ? partners.join(" · ") : "none in this graph"}</p>}
    </> : <p class="atlas-fractions" {...describe("atlas-circle")}>{rays.length ? rays.map(f).join(" · ") : "No source address selected"}<small>{graphForAddress(model,entry) ? "Separator graph available in the scope selector." : "No emitted separator graph for this row."}</small></p>}
    <p class="atlas-micro">Exact residues and pair lists; screen geometry only.</p>
  </section>;
}

function Inspector({entry, graph, picked, related, chooseEntry}) {
  const row = entry?.row;
  const kn = matchingKneading(model, entry);
  return <div class="ped-corner atlas-inspector-wrap"><section class="atlas-inspector" {...describe("atlas-inspector")} aria-label="Selected source row" aria-live="polite" aria-atomic="true">
    {!entry ? <>
      <strong>{graph && picked !== null ? f([picked,graph.den]) : "No selection"}</strong>
      <span>{related.length ? "Exact matching source rows:" : "No source placement for this vertex."}</span>
      {!!related.length && <div class="atlas-related">{related.map(e =>
        <button type="button" class="atlas-control" {...describe("atlas-inspector")} key={e.id} onClick={() => chooseEntry(e.id,true)}>{e.label}</button>)}</div>}
    </> : <>
      <div class="atlas-inspect-title">
        <strong>{entry.kind === "address" ? "θ = " + f(entry.rays[0]) : entry.kind === "component" ? (row.name || "Unnamed component") : entry.kind === "box" ? row.name : "Tuning · " + row.component}</strong>
        <span class="atlas-kicker">{entry.kind === "address" ? "Ray type "+typeText(row.l,row.k) : entry.kind === "box" ? "Exclusion · horizon "+row.horizon : row.period === 0 ? "Period unavailable" : "Period "+row.period}</span>
      </div>
      {entry.kind === "address" && <div class="atlas-inspect-values">
        <span>Trace equation <Flag value={row.agrees} yes="agrees" no="disagrees"/></span>
        <span>Catalogue <b>{model.counts.get(row.l+":"+row.k)?.count ?? "unavailable"}</b></span>
      </div>}
      {entry.kind === "component" && <div class="atlas-inspect-values">
        <span>Root rays <b>{row.rays.map(f).join(" · ")}</b></span>
        <span>Atlas ID <code>{row.atlas_id ?? "not supplied"}</code></span>
        {row.names.length > 1 && <span>Aliases {row.names.filter(n=>n!==row.name).join(" · ")}</span>}
      </div>}
      {entry.kind === "tuning" && <div class="atlas-inspect-values">
        <span>Base <b>{f(row.lo)} · {f(row.hi)}</b></span><span>Input <b>{f(row.theta)}</b></span>
        <span>Tuned <b>{row.tuned === null ? "unavailable" : f(row.tuned)}</b></span>
      </div>}
      {entry.kind === "box" && <div class="atlas-inspect-values">
        <span>Re <code>{row.re.join(" … ")}</code></span><span>Im <code>{row.im.join(" … ")}</code></span>
        <span>Critical type <b>{typeText(row.l,row.k)}</b></span>
        <span><b>{row.excluded}/{row.forbidden}</b> excluded</span>
        <span>{row.failures.length ? row.failures.length+" undecided collisions" : "No listed exclusion failures"}</span>
        <span class="atlas-micro">Exclusion ≠ existence. {row.note}</span>
      </div>}
      {entry.kind !== "box" && <div class="atlas-location">
        {entry.position ? <>Approx. placement <code>{approx(entry.position)}</code></> : "No numerical placement in source."}
      </div>}
      {!!kn.length && <div class="atlas-kneading">
        {kn.map(r => <span key={fractionKey(r.theta)}><code>{f(r.theta)}</code> · ν <b>{r.nu}</b> · {r.address.join(" → ")} · twist {r.twist === null ? "—" : yesNo(r.twist)}</span>)}
      </div>}
    </>}
  </section><Help topic="atlas-inspector"/></div>;
}

function Incidence({entry, widthIndex, chooseWidth, chooseTip}) {
  const r = data.exact.incidence[widthIndex];
  const bound = incidenceBound(model, entry);
  return <section class="atlas-panel atlas-incidence" aria-label="Finite incidence package" {...describe("atlas-incidence")}>
    <div class="atlas-panel-head">
      <h3>Incidence</h3>
      <span class="ped-inline"><span class="atlas-kicker">{data.incidence_link.label} · {data.incidence_link.angles.map(f).join(" · ")}</span><Help topic="atlas-incidence"/></span>
    </div>
    <div class="atlas-incidence-tools">
      <span class={"atlas-incidence-link " + (bound ? "bound" : "")}>{bound ? "Linked to current ray" : "No package for selected row"}</span>
      {!bound && <HelpAction topic="atlas-tip"><button type="button" {...describe("atlas-tip")} class="atlas-control" onClick={chooseTip}>Inspect tip</button></HelpAction>}
      <HelpField topic="atlas-width"><label class="atlas-label">Half-width
        <select {...describe("atlas-width")} aria-label="Incidence half-width" value={widthIndex} onChange={e=>chooseWidth(Number(e.currentTarget.value))}>
          {data.exact.incidence.map((x,i) => <option key={i} value={i}>{x.half_width_den_power ? "2^−"+x.half_width_den_power : "1 · wide control"}</option>)}
        </select>
      </label></HelpField>
    </div>
    <div class="atlas-carriers" aria-label="Three carrier vertices" {...describe("atlas-incidence")}>
      {r.carrier.map(m => <div class="atlas-carrier" key={m.role}>
        <span>{m.role}</span><code>{m.id}</code>
      </div>)}
    </div>
    <svg class="atlas-carrier-links" viewBox="0 0 300 24" preserveAspectRatio="none" aria-hidden="true">
      <path d="M50 0V9H150V24M150 0V9M250 0V9H150" fill="none" stroke="currentColor" stroke-width="1.2" vector-effect="non-scaling-stroke"/>
    </svg>
    <div class="atlas-point-vertex" {...describe("atlas-incidence")}>
      <div><b>PointVertex</b> <small>· carrier {r.carrier_size} · {r.incidence_only ? "incidence only" : "not incidence-only"}</small></div>
      <code>{r.vertex}</code><div><Flag value={r.vertex_valid} yes="Valid vertex" no="Invalid vertex"/> <Flag value={r.packaged} yes="Packaged" no="Not packaged"/></div>
    </div>
    <div class="ped-corner"><div class="atlas-gates" aria-label="Recorded gates" {...describe("atlas-gates")}>
      <div><span>Krawczyk</span><Flag value={r.krawczyk} yes="Contracts" no="No contraction"/></div>
      <div><span>Exclusions</span><Flag value={!r.ambiguous && r.excluded === r.required} yes={r.excluded+"/"+r.required} no={r.excluded+"/"+r.required+" · ambiguous"}/></div>
      <div><span>Ray → critical type</span><b>{typeText(r.ray_preperiod,r.ray_period)} → {typeText(r.ell,r.period)}</b><small>offset +{r.preperiod_offset}</small></div>
      <div><span>Finite replay</span><Flag value={r.finite_replay} yes="Associated" no="Not associated"/></div>
      <div><span>Theorem import</span><Flag value={r.theorem_import} yes="Accepted" no="Not accepted"/></div>
      <div><span>Certificate</span><Flag value={r.certificate_emitted} yes="Emitted" no="Not emitted"/></div>
      <div><span>Proves C1</span><Flag value={r.proves_c1}/></div>
    </div><Help topic="atlas-gates"/></div>
    <p class="atlas-micro">Recorded tip package only. Widths are not the plane's exclusion boxes. Citation: <code>{r.citation}</code>.</p>
  </section>;
}

const TABLES = {
  counts: {label:"Catalogue counts", head:["Type","Den","Count","Enumerated"], rows:data.exact.counts.map(r=>[typeText(r.l,r.k),r.den,r.count,r.enumerated])},
  catalogues: {label:"Catalogue lists", head:["Type","Den","Numerators"], rows:data.exact.catalogues.map(r=>[typeText(r.l,r.k),r.den,r.addresses.join(", ")])},
  kneading: {label:"Kneading", head:["θ","Period","ν","Internal address","Twist","Block"], rows:data.exact.kneading.map(r=>[f(r.theta),r.period,r.nu,r.address.join(" → "),r.twist===null?"—":yesNo(r.twist),r.block])},
  tunings: {label:"Tuning", head:["Source alias","Base pair","Input","Tuned","Period"], rows:data.exact.tunings.map(r=>[r.component,f(r.lo)+" · "+f(r.hi),f(r.theta),r.tuned===null?"Unavailable":f(r.tuned),r.period])},
  density: {label:"Separated density", head:["Separators","Density","Residue","Classes","Atoms"], rows:data.exact.density.map(r=>[r.separators.map(p=>p.map(f).join("–")).join(" · "),r.density??"Rejected",r.residue??"—",r.classes??"—",r.atoms??"—"])}
};

function download(value, filename) {
  const href = URL.createObjectURL(new Blob([JSON.stringify(value)+"\n"], {type:"application/json"}));
  const a = document.createElement("a"); a.href=href; a.download=filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

function Tables() {
  const [open,setOpen] = useState(false), [kind,setKind] = useState("counts");
  const table = TABLES[kind];
  return <div class="ped-disclosure"><details class="atlas-details" onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary {...describe("atlas-tables")}>Exact tables &amp; data <span>{Object.keys(data.exact).length} emitter sections</span></summary>
    {open && <div class="atlas-detail-body">
      <div class="atlas-table-tools">
        <select {...describe("atlas-tables")} aria-label="Exact table" value={kind} onChange={e=>setKind(e.currentTarget.value)}>
          {Object.entries(TABLES).map(([k,t])=><option key={k} value={k}>{t.label}</option>)}
        </select>
        <button type="button" class="atlas-control" {...describe("atlas-download")} onClick={()=>download(data.exact,"atlas-exact.json")}>Exact JSON</button>
        <button type="button" class="atlas-control" {...describe("atlas-download")} onClick={()=>download(data,"atlas-snapshot.json")}>Full snapshot</button><Help topic="atlas-download"/>
      </div>
      <div class="atlas-table-scroll" {...describe("atlas-tables")} tabIndex="0" role="region" aria-label={table.label}>
        <table><thead><tr>{table.head.map(h=><th scope="col" key={h}>{h}</th>)}</tr></thead>
          <tbody>{table.rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </div>}
  </details><Help topic="atlas-tables"/></div>;
}

function Provenance() {
  const p=data.provenance;
  return <div class="ped-disclosure"><details class="atlas-details atlas-provenance">
    <summary {...describe("atlas-provenance")}>Source provenance <span>Archived build · {p.revision.slice(0,8)}</span></summary>
    <div class="atlas-detail-body">
      <p><a href={p.run_url} target="_blank" rel="noopener noreferrer">Successful vizops run {p.run_id}</a> · artifact {p.artifact_id}.</p>
      <p>Vizops <code>{p.revision}</code><br/>Finite Mandelbrot <code>{p.finite_revision}</code></p>
      <p>HTML SHA-256 <code>{p.html_sha256}</code><br/>Manifest SHA-256 <code>{p.manifest_sha256}</code><br/>Recovered exact JSON SHA-256 <code>{p.recovered_exact_sha256}</code></p>
      <p>Recovered serialization matches emitter stamp prefix <code>{p.emitter_stamp_prefix}</code>; no fresh Mojo run. The full hash above is computed from the recovered bytes.</p>
      <ul>{p.sources.map(s=><li key={s.path}><a href={s.source_url} target="_blank" rel="noopener noreferrer">{s.path.split("/").pop()}</a> <code>{s.sha256.slice(0,12)}</code></li>)}</ul>
      <p>Component names match the declared period and complete reduced root-ray set, never centre proximity. Unmatched names remain absent unless the emitter supplies an alias.</p>
      <p>{p.stamp}</p>
    </div>
  </details><Help topic="atlas-provenance"/></div>;
}

export default function AtlasIsland() {
  const [selection,setSelection]=useState(initialEntry.id);
  const [mode,setMode]=useState(initialGraph.id);
  const [picked,setPicked]=useState(null);
  const [focus,setFocus]=useState(false);
  const [layers,setLayers]=useState({address:true,component:true,tuning:false,box:true});
  const [widthIndex,setWidthIndex]=useState(data.exact.incidence.findIndex(r=>r.half_width_den_power===8));
  const entry=model.byId.get(selection) ?? null;
  const graph=model.graphById.get(mode) ?? null;
  const related=graph && picked!==null ? choicesForVertex(model,graph,picked).matches : [];

  function chooseEntry(id, keepGraph=false) {
    const e=model.byId.get(id);
    if (!e) return;
    setSelection(id); setPicked(null);
    if (!e.position) setFocus(false);
    if (!keepGraph) setMode(graphForAddress(model,e)?.id ?? "selection");
  }
  function chooseGraph(id) {
    setMode(id); setPicked(null);
    const g=model.graphById.get(id);
    if (g) {
      const next=firstGraphEntry(model,g);
      setSelection(next?.id ?? null); setFocus(false);
    }
  }
  function pickVertex(n) {
    if (!graph) return;
    const {primary}=choicesForVertex(model,graph,n);
    setPicked(n); setSelection(primary?.id ?? null);
    if (!primary?.position) setFocus(false);
  }
  function chooseTip() { chooseEntry(model.tip.id); setFocus(false); }
  function chooseWidth(i) { setWidthIndex(i); chooseTip(); }

  return <div class="live-island atlas-island" data-atlas="ray-atlas" aria-label="Ray address atlas">
    <header class="atlas-heading">
      <div><span class="atlas-kicker">44.13 · Finite regime</span><h2>Ray address atlas</h2></div>
      <div class="atlas-counts" {...describe("atlas-header")}><span><b>{data.display.addresses.length}</b> rays</span>
        <span><b>{data.display.components.length}</b> components</span>
        <span><b>{data.exact.graphs.length}</b> graphs</span><Help topic="atlas-header"/></div>
    </header>
    <StructureCertificates chooseEntry={chooseEntry}/>
    <div class="atlas-top-select">
      <HelpField topic="atlas-source-row"><label class="atlas-label">Inspect source row
        <select {...describe("atlas-source-row")} aria-label="Inspect source row" value={selection ?? ""} onChange={e=>chooseEntry(e.currentTarget.value)}>
          <option value="" disabled>Select an exact row</option>
          {groups.map(([kind,label,count]) => <optgroup key={kind} label={label+" ("+count+")"}>
            {model.entries.filter(e=>e.kind===kind).map(e=><option key={e.id} value={e.id}>{e.label}</option>)}
          </optgroup>)}
        </select>
      </label></HelpField>
      <HelpAction topic="atlas-tip"><button type="button" {...describe("atlas-tip")} class="atlas-control" onClick={chooseTip}>Tip 1/2</button></HelpAction>
    </div>
    <div class="atlas-panels" data-ped-visual-group>
      <ParameterPlane entry={entry} graph={graph} layers={layers} focus={focus} setFocus={setFocus} onPick={chooseEntry} setLayers={setLayers}/>
      <AddressCircle graph={graph} entry={entry} picked={picked} mode={mode} chooseGraph={chooseGraph} pickVertex={pickVertex}/>
    </div>
    <Inspector entry={entry} graph={graph} picked={picked} related={related} chooseEntry={chooseEntry}/>
    <Incidence entry={entry} widthIndex={widthIndex} chooseWidth={chooseWidth} chooseTip={chooseTip}/>
    <p class="atlas-boundary"><strong>Exact:</strong> addresses, emitted pairs, crosswalk names and source flags. <strong>Display:</strong> raster, traces, centre grouping, box and circle placement. No new landing, existence or C1 proof.</p>
    <Tables/><Provenance/>
  </div>;
}
