#!/usr/bin/env python3
"""Fetch only allowlisted public repositories and machine-readable records.
No upstream code is run. Failed refreshes leave the existing snapshot intact.
"""
import argparse, base64, json, os, sys, urllib.request, urllib.error
from urllib.parse import quote
from pathlib import Path
import workspace_register as w

def api(path, optional=False):
    headers={"Accept":"application/vnd.github+json","User-Agent":"pro-site-register-sync","X-GitHub-Api-Version":"2022-11-28"}
    if os.getenv("GH_TOKEN"): headers["Authorization"]="Bearer "+os.environ["GH_TOKEN"]
    req=urllib.request.Request("https://api.github.com"+path,headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.loads(r.read(4_000_001))
    except urllib.error.HTTPError as e:
        if optional and e.code==404: return None
        raise

def refresh(data, previous, fetch=api):
    repos={}
    for p in data["projects"]:
        pid,repo,branch=p["id"],p["repo"],p["source_branch"]
        meta=fetch("/repos/"+repo)
        w.require(meta["full_name"].lower()==repo.lower() and meta["private"] is False and meta.get("visibility")=="public","not public: "+repo)
        head=fetch("/repos/"+repo+"/commits/"+quote(branch,safe=""))["sha"]
        w.require(w.SHA.fullmatch(head),"invalid commit")
        paths=["docs/workspace-register.json"]
        if pid=="mandelbrot": paths.append("docs/C1_claim_relationship_graph.json")
        if pid=="math-vizops": paths.append("vizops/sources.toml")
        old_paths={b["path"] for b in previous["repositories"][pid]["bundles"]}
        bundles=[]
        for path in paths:
            f=fetch("/repos/"+repo+"/contents/"+path+"?ref="+head,optional=True)
            if f is None:
                w.require(path not in old_paths and path not in ("docs/C1_claim_relationship_graph.json","vizops/sources.toml"),"previous source missing: "+repo+"/"+path)
                continue
            w.require(f["type"]=="file" and f["encoding"]=="base64" and f["size"]<=500000,"unsupported source artifact")
            raw=base64.b64decode(f["content"],validate=False)
            w.require(len(raw)==f["size"] and w.blob_sha(raw)==f["sha"],"blob identity mismatch")
            bundles.append({"path":path,"revision":head,"blob_sha":f["sha"],"raw":raw.decode("utf-8")})
        repos[pid]={"repo":repo,"branch":branch,"head":head,"bundles":bundles}
    candidate={"version":1,"repositories":repos}
    old_ids={r["id"] for r in w.build(data,previous)["records"]}
    new_ids={r["id"] for r in w.build(data,candidate)["records"]}
    w.require(old_ids<=new_ids,"upstream record removal needs explicit review")
    return candidate

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output",type=Path,default=w.SNAPSHOT)
    args=parser.parse_args()
    data=json.loads((w.ROOT/"data/projects.json").read_text())
    previous=json.loads(w.SNAPSHOT.read_text())
    candidate=refresh(data,previous)
    args.output.parent.mkdir(parents=True,exist_ok=True)
    tmp=args.output.with_suffix(".tmp")
    tmp.write_text(w.canonical(candidate))
    tmp.replace(args.output)
    print("Refreshed",len(candidate["repositories"]),"public repository heads and structured artifacts")
if __name__=="__main__":
    main()
