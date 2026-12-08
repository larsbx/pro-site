import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {atlasModel,fractionKey,graphForAddress,choicesForVertex,firstGraphEntry,
        selectedVertices,incidenceBound,matchingKneading,planeView,planePoint} from "../src/lib/atlas-model.mjs";
const read=p=>readFileSync(new URL(p,import.meta.url));
const data=JSON.parse(read("../src/generated/atlas-data.json"));
const model=atlasModel(data);

test("atlas snapshot preserves every exact row and the upstream digest prefix",()=>{
  const raw=read("../src/generated/atlas-exact.json");
  assert.deepEqual(JSON.parse(raw),data.exact);
  const hash=createHash("sha256").update(raw).digest("hex");
  assert.equal(hash,data.provenance.recovered_exact_sha256);
  assert.ok(hash.startsWith(data.provenance.emitter_stamp_prefix));
  const scan=v=>{
    if(typeof v==="number")assert.ok(Number.isSafeInteger(v));
    else if(v && typeof v==="object")Object.values(v).forEach(scan);
  };
  scan(data.exact);scan(data.exclusion);scan(data.incidence_link);
  assert.equal(model.entries.length,357+26+15+12);
});

test("normalized addresses retain exact identity without using coordinates",()=>{
  assert.equal(fractionKey([6,15]),fractionKey([2,5]));
  assert.equal(fractionKey([9,15]),fractionKey([3,5]));
  assert.equal(fractionKey([0,15]),"0/1");
  assert.notEqual(fractionKey([6,15]),fractionKey([6,16]));
  for(const bad of [[1,0],[2,2],[1.1,2],[1,2**53],[-1,2]])assert.throws(()=>fractionKey(bad));
  const satellite=model.entries.find(e=>e.row.atlas_id==="bulb-1/2.1/2");
  assert.deepEqual(satellite.rays,[[6,15],[9,15]]);
  assert.ok(satellite.row.names.includes("satellite period 4"));
  assert.ok(model.byRay.get("2/5").includes(satellite));
  const altered=structuredClone(data);
  for(const r of altered.display.addresses) {r.re=0;r.im=0;}
  const other=atlasModel(altered);
  for(const g of model.graphs)for(const v of g.vertices){
    assert.deepEqual(choicesForVertex(model,g,v).matches.map(e=>e.id),
                     choicesForVertex(other,other.graphById.get(g.id),v).matches.map(e=>e.id));
  }
});

test("all six circle graphs link catalogue vertices by exact type and address",()=>{
  for(const g of model.graphs){
    assert.equal(g.catalogueSet.size,g.catalogue.length);
    const first=firstGraphEntry(model,g);
    assert.equal(first.row.num,g.catalogue[0]);
    for(const n of g.vertices){
      const {primary,matches}=choicesForVertex(model,g,n);
      for(const m of matches)assert.ok(m.rays.some(p=>fractionKey(p)===fractionKey([n,g.den])));
      if(g.catalogueSet.has(n)){
        assert.equal(primary.kind,"address");
        assert.equal(primary.row.num,n);
        assert.equal(primary.row.den,g.den);
        assert.equal(graphForAddress(model,primary).id,g.id);
        assert.ok(selectedVertices(g,primary,null).has(n));
      }else if(matches.length!==1)assert.equal(primary,null);
    }
    assert.deepEqual(choicesForVertex(model,g,99999),{primary:null,matches:[]});
  }
  assert.equal(graphForAddress(model,model.tip),null);
  const g=model.firstGraph;
  assert.deepEqual([g.n_vertices,g.undecided,g.nonproductive,g.merging,g.boundary,g.interior],[12,37,20,2,2,0]);
  assert.equal(g.obstruction_free,false);
});

test("incidence is attached only to the declared tip catalogue ray, never nearby boxes",()=>{
  assert.equal(model.tip.label,"1/2 · (1,1)");
  assert.ok(incidenceBound(model,model.tip));
  for(const e of model.entries)if(e.id!==model.tip.id)assert.equal(incidenceBound(model,e),false);
  for(const r of data.exact.incidence){
    assert.equal(r.theorem_import,false);assert.equal(r.certificate_emitted,false);assert.equal(r.proves_c1,false);
    assert.deepEqual(r.carrier.map(m=>m.role),["RootHandle","RayAddressSet","RationalBox"]);
  }
  const wide=data.exact.incidence.find(r=>r.half_width_den_power===0);
  assert.deepEqual([wide.krawczyk,wide.ambiguous,wide.packaged,wide.excluded,wide.required],[false,true,false,1,5]);
});

test("kneading matches emitted rows; plane crops do not reclassify",()=>{
  const p=model.entries.find(e=>e.row.atlas_id==="bulb-1/2");
  assert.ok(matchingKneading(model,p).some(r=>r.nu==="1*"&&r.address.join(",")==="1,2"));
  const b=data.plane;
  assert.deepEqual(planePoint(b,[b.xmin,b.ymax]),[0,0]);
  const full=planeView(b,null,false);
  assert.deepEqual(full,{x:0,y:0,w:b.width,h:b.height,scale:1});
  for(const e of model.entries.filter(x=>x.position)){
    const v=planeView(b,e.position,true), [x,y]=planePoint(b,e.position);
    assert.ok(x>=v.x-1e-9 && x<=v.x+v.w+1e-9 && y>=v.y-1e-9 && y<=v.y+v.h+1e-9);
    assert.ok(v.x>=0&&v.y>=0&&v.x+v.w<=b.width+1e-9&&v.y+v.h<=b.height+1e-9);
  }
});
