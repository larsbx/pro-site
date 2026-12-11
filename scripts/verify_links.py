#!/usr/bin/env python3
"""Resolve every authored navigation target, including hosted canonical URLs and fragment state."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin,urlsplit,unquote,parse_qs
import argparse,json
class Page(HTMLParser):
    def __init__(self):super().__init__(convert_charrefs=True);self.ids=set();self.links=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a:self.ids.add(a['id'])
        if tag=='a' and a.get('href'):self.links.append(a['href'])
def audit(root,hosted=False):
    pages={}
    for p in sorted(root.rglob('*.html')):
        x=Page();x.feed(p.read_text());pages['/'+p.relative_to(root).as_posix()]=x
    errors=[];counts=Counter()
    for path,p in pages.items():
        for href in p.links:
            u=urlsplit(urljoin('https://workspace.invalid'+path,href))
            if u.netloc!='workspace.invalid' or u.scheme not in ('http','https'):
                counts['external']+=1;continue
            counts['local']+=1
            dest=unquote(u.path);fragment,_,state=u.fragment.partition('?');anchor=unquote(fragment)
            if dest=='/':dest='/index.html'
            if dest not in pages and dest+'.html' in pages:dest+='.html'
            if not (root/dest.lstrip('/')).is_file():errors.append((path,href,'missing file'));continue
            if anchor and dest in pages and anchor not in pages[dest].ids:errors.append((path,href,'missing anchor'))
            if u.query:errors.append((path,href,'network query on site navigation'))
            if state and 'project' in parse_qs(state):counts['project-filter']+=1
            if hosted and path not in ('/demos/fold-lab.html','/demos/gridlock-city.html','/demos/mechanical-metamaterials.html','/demos/isnad-atlas.html','/demos/isnad-chronicle.html') and not href.startswith('#') and u.path.endswith('.html') and dest in pages:errors.append((path,href,'redirect-prone page link'))
    assert not errors,f'{len(errors)} link errors: {errors[:15]}'
    reading='contents-main' in (root/'index.html').read_text()
    assert counts['project-filter']==(0 if reading else 98),counts
    print(f'Link audit ({len(pages)} pages): {counts["local"]} local links, {counts["external"]} external references, {counts["project-filter"]} project-context links; no missing local destinations.')
    return counts
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('directory',type=Path);p.add_argument('--hosted',action='store_true');args=p.parse_args();audit(args.directory,args.hosted)
