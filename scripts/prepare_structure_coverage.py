"""Generate the portfolio coverage projection; never infer geometric identity."""
import json, tomllib, hashlib, collections, pathlib, re
ROOT=pathlib.Path(__file__).resolve().parents[1]
V=ROOT/'vendor/atlas-structure-certificates'
REV='4e9bcc815a924b3b9d303b676f75604840e675ed'
REPO='https://github.com/larsbx/finite-mandelbrot-research'
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def source(file, locator):
    return dict(repository=REPO,revision=REV,file=file,locator=locator,input_digest=sha(V/pathlib.Path(file).name),schema_identifier='structure-names/1')
POLICY={
 'hyperbolic-component':['root-address-orbits','center-factor-period','rotation-or-tuning','center-localization','parabolic-root-cycle-multiplier','landing-correspondence'],
 'misiurewicz-parameter':['critical-value-orbit','ray-orbit','type-compatibility','root-localization','lower-collision-exclusion','landing-correspondence','fiber-triviality'],
 'cascade':['finite-tuning-prefix','landing-correspondence','limit-parameter'],
 'boundary-parameter':['farey-convergents','limb-prefix','center-root-witness','irrational-limit','siegel-correspondence'],
 'region':['farey-prefix','root-addresses','monotone-order','tuning-identities','geometric-extent'],
 'julia-set':['parameter-root-binding','critical-orbit','trapping-escape','preperiodic-witness','geometric-correspondence'],
}
def generate():
    names=tomllib.loads((V/'structure_names.toml').read_text())['entry']
    cross=json.loads((V/'structure_crosswalk.json').read_text())
    native=json.loads((V/'witnesses.json').read_text())
    assert len(names)==len({n['id'] for n in names})==48
    assert sum(n['kind']=='class' for n in names)==18
    assert native['schema_version']==1
    witnesses={}
    for section in ['component_witnesses','rational_misiurewicz_witnesses','cascade_witnesses']:
        for w in native[section]:
            id=w.get('structure_id',w.get('id'))
            assert id not in witnesses
            witnesses[id]=(section,w)
    assert len(witnesses)==12
    assert sha(V/'witnesses.json')=='a933801b798276a4a59df92d63afd95d560f66cbd7d8d16c0f2a577f12619584'
    snapshots=json.loads((ROOT/'data/atlas-snapshots.json').read_text())
    checker=dict(implementation='Upstream Mojo emitter and independent Python tests',revision=REV,backend='Int64DemoBackend; proof_grade=false',arithmetic_policy='Finite exact arithmetic; no float certificate arithmetic',replay_command='pixi run atlas-structure-certificates',output_digest=sha(V/'witnesses.json'),independent_payload_replay='8 component records, 3 rational records, 4 cascade levels checked by upstream Python reference functions',audit_runs=[49051775797,49051774546],acceptance='Exact-head audits passed; PR merged at 6bd0babc169786a73550581135cece063fe97fc6; relevant sources unchanged')
    definitions={m.group(1):m.group(2).strip() for m in re.finditer(r'^\| <a id="([^"]+)"></a>[^|]+\|[^|]+\|[^|]+\|([^|]+)\|', (V/'mandelbrot-structure-names-atlas.md').read_text(),re.M)}
    entries=[]
    for n in sorted(names,key=lambda x:x['id']):
        id,kind=n['id'],n['kind']
        section,w=witnesses.get(id,(None,None))
        predicates=['definition-and-reference','theorem-use-site'] if kind=='class' else POLICY[kind]
        checked=set()
        if section=='component_witnesses':
            assert w['period']==n['period'] and w['finite_verified'] and not w['landing_association_accepted']
            checked={'root-address-orbits','center-factor-period'}
            if w['rotation_verified'] is True or w['tuning_verified'] is True: checked.add('rotation-or-tuning')
            elif not n.get('rotation'): predicates=[p for p in predicates if p!='rotation-or-tuning']
        if section=='rational_misiurewicz_witnesses':
            assert w['finite_replay_accepted'] and not w['ray_landing_association_accepted']
            checked={'critical-value-orbit','ray-orbit','type-compatibility'}
        if section=='cascade_witnesses':
            assert w['finite_prefix_valid'] and not w['limit_parameter_certified']
            checked={'finite-tuning-prefix'}
        rows=[]
        for p in predicates:
            result='checked-finite' if p in checked else 'definition-only' if p=='definition-and-reference' else 'pending'
            rows.append(dict(atlas_id=id,kind=kind,predicate_id=p,scope={'atlas_id':id,'predicate':p,'finite_domain':n if result=='checked-finite' else None},result=result,inputs=n,witness=w if p in checked else None,source=source('schemas/structure_names.toml',id),checker=checker if p in checked else None,dependencies=[] if result!='pending' else [{'atlas_id':id,'predicate_id':p,'expected_premise':p,'use_site':id+':'+p,'scope':id,'required_outcome':'independently checked witness or applicable theorem correspondence'}],limitations='Only the recorded finite predicate; no geometric identification or C1.' if p in checked else 'Catalogue definition and bibliographic reference; no theorem import.' if result=='definition-only' else 'No accepted witness attached in this manifest.'))
        entries.append(dict(atlas_id=id,kind=kind,names=n['names'],catalogue=n,definition=definitions.get(id) if kind=='class' else None,rows=rows,candidate_edges=[e for e in cross['edges'] if e['source']==id or e['target']==id],snapshots=[s['id'] for s in snapshots['snapshots'] if s['binding'].get('atlas_node')==id]))
    summary={}
    for key in ('kind','predicate_id'):
        counts=collections.defaultdict(collections.Counter)
        for e in entries:
            for r in e['rows']: counts[r[key]][r['result']]+=1
        summary[key]={k:{status:v[status] for status in ('checked-finite','checked-import','pending','refused','rejected','definition-only')} for k,v in counts.items()}
    return dict(schema_version=1,source_revision=REV,source_repository=REPO,acceptance=checker,source_digests={p.name:sha(p) for p in sorted(V.iterdir()) if p.is_file()},instance_count=30,class_count=18,instances_with_finite_witness=12,entries=entries,summary=summary)
if __name__=='__main__':
    out=ROOT/'data/atlas-structure-coverage.json'
    data=json.dumps(generate(),sort_keys=True,ensure_ascii=False,separators=(',',':'))+'\n'
    if '--check' in __import__('sys').argv: assert out.read_text()==data,'coverage drift'
    else: out.write_text(data)
