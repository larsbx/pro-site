import {useState} from "preact/hooks";
import coverage from "../../../data/atlas-structure-coverage.json";
import gallery from "../../../data/atlas-snapshots.json";
import {describe,Help} from "../Help.jsx";
const pictures=import.meta.glob("../../../assets/atlas-snapshots/*.png",{eager:true,query:"?inline",import:"default"});
const checked=e=>e.rows.some(r=>r.result==="checked-finite");
export default function StructureCertificates({chooseEntry}){
 const [id,setId]=useState("bulb-1/3");
 const [filter,setFilter]=useState("all");
 const choices=coverage.entries.filter(e=>filter==="all"||filter==="finite"&&checked(e)||filter==="pending"&&e.kind!=="class"&&!checked(e)||filter==="class"&&e.kind==="class");
 const e=choices.find(x=>x.atlas_id===id)||choices[0];
 const s=gallery.snapshots.find(s=>e.snapshots.includes(s.id));
 const witness=e.rows.find(r=>r.witness)?.witness;
 return <section class="atlas-panel structure-certs" aria-label="Structure certificate inspector" {...describe("atlas-certificates")}>
 <div class="atlas-panel-head"><h3>Structure certificates</h3><Help topic="atlas-certificates"/></div>
 <div class="cert-coverage" aria-label="12 of 30 instances with finite witnesses">{Array.from({length:30},(_,i)=><span class={i<12?"cert-covered":""} key={i}/>)}</div>
 <p><strong>12 / 30</strong> instances have a finite witness · 18 classes · no new geometric certificates.</p>
 <div class="cert-controls"><label>Coverage <select value={filter} onChange={ev=>setFilter(ev.currentTarget.value)} {...describe("atlas-certificates")}><option value="all">All 48 names</option><option value="finite">Finite witness (12)</option><option value="pending">Unwitnessed instances (18)</option><option value="class">Classes (18)</option></select></label>
 <label>Structure <select value={e.atlas_id} onChange={ev=>setId(ev.currentTarget.value)} {...describe("atlas-certificates")}>{choices.map(x=><option value={x.atlas_id} key={x.atlas_id}>{x.names[0]}</option>)}</select></label></div>
 <div class="cert-detail"><figure>{s?<><img src={pictures["../../../"+s.image]} alt={s.alt}/><figcaption>Numerical snapshot · {s.caption}</figcaption></>:<div class="cert-no-image">No source-bound snapshot</div>}<Help topic="atlas-certificates"/></figure>
 <div><h4>{e.names[0]}</h4>{e.definition&&<p>{e.definition}</p>}<ul class="cert-predicates">{e.rows.map(r=><li key={r.predicate_id}><span>{r.predicate_id.replaceAll("-"," ")}</span><b class={r.result==="checked-finite"?"cert-good":""}>{r.result}</b></li>)}</ul>
 {s?.binding.component_row!==undefined&&<button class="atlas-control" onClick={()=>chooseEntry("c:"+s.binding.component_row)} {...describe("atlas-certificates")}>Inspect archived component row</button>}
 </div></div>
 {witness&&<details><summary>Exact finite payload</summary><pre>{JSON.stringify(witness,null,2)}</pre></details>}
 <details><summary>Source, dependencies &amp; limitations</summary><p>PR #60 · merged upstream · exact-head audit passed.</p><p><a href={coverage.source_repository+"/blob/"+coverage.source_revision+"/docs/structure-certificates.md"}>Pinned certificate specification</a> · <code>{coverage.source_revision}</code></p><p>{e.catalogue.source}</p><ul>{e.rows.map(r=><li key={r.predicate_id}>{r.predicate_id}: {r.limitations}</li>)}</ul><pre>{JSON.stringify(e.candidate_edges,null,2)}</pre></details>
 <button class="atlas-control" {...describe("atlas-certificates")} onClick={()=>{const a=document.createElement("a");const url=URL.createObjectURL(new Blob([JSON.stringify(coverage,null,2)],{type:"application/json"}));a.href=url;a.download="atlas-structure-coverage.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}}>Download coverage manifest</button>
 </section>
}
