"""Deterministic public, offline workspace lookup. No upstream execution."""
import json
import portfolio_index as idx
import workspace_register as wr
import glossary as gl

def entries(data,index,*,standalone=False):
    rows=[]
    projects={p['id']:p for p in data['projects']}
    def add(id,title,kind,href,keywords='',project=''):
        rows.append(dict(id=id,title=title,kind=kind,href=href,keywords=keywords,project=project))
    for _,_,e in idx.entries(index):
        kind=e['kind']; target=e['target']; p=projects.get(target)
        href=idx.href_for(e,standalone=standalone)
        if href.startswith('#') and not standalone: href='index.html'+href
        add(e['id'],idx.title_for(e,data),{'project':'Project','demo':'Lab','section':'Method / guide'}[kind],href,
            ' '.join([p['repo'],p['deck'],p['contribution']['title'],*p['stack']]) if p else e['description'],
            p['title'] if p else '')
    for r in wr.build(data)['records']:
        p=projects[r['project']]
        title=f"{p['title']}: {r['statement']}" if r['id'].startswith('O-') and r['title']=='Reviewed next step' else r['title']
        # Keep indexed summaries concise; exact statements stay in the canonical register.
        title=title if len(title)<=160 else title[:157]+'…'
        href=('' if standalone else 'workspace.html')+'#'+r['id']
        if r['project']=='pisot' and (r['kind']=='theorem' or (r['kind']=='contribution' and r.get('theorem_ids'))):
            tid=r['id'] if r['kind']=='theorem' else r['theorem_ids'][0]
            href=('' if standalone else idx.href_for(idx.lookup(index,'project','pisot')[2]))+'#theorem-'+tid
        add(r['id'],title,{'contribution':'Contribution','theorem':'Theorem','obligation':'Next step / obligation','context':'Source context'}[r['kind']],
            href, ' '.join([r['statement'],r['status'],r['repository']]),p['title'])
    for e in gl.load()['entries']:
        add('term-'+e['id'],e['term'],'Glossary',('' if standalone else 'glossary.html')+'#term-'+e['id'],
            ' '.join([*e['aliases'],e['domain'],e['definition']]))
    assert len({r['id'] for r in rows})==len(rows)
    return rows

def script(data,index,*,standalone=False):
    # Escape literal markup before embedding in the single-file fallback.
    return 'globalThis.WorkspaceSearchIndex='+json.dumps(entries(data,index,standalone=standalone),ensure_ascii=True,separators=(',',':')).replace('<','\\u003c')+';\n'
