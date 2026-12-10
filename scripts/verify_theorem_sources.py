#!/usr/bin/env python3
"""Re-audit reviewed theorem blobs at their exact public GitHub revisions.

This is a read-only provenance check. It does not run upstream code, resolve
mutable branch names, change theorem text, advance a source pin, or prove a
Lean result. The regular site build uses the offline snapshot instead.
"""
from __future__ import annotations
import base64
import json
from urllib.parse import quote
from pathlib import Path
import theorems as th
from sync_workspace import api

ROOT = Path(__file__).resolve().parents[1]


def verify(data, snapshot=None, fetch=api):
    bundle = th.validate(data, snapshot=snapshot)
    inspected = set()
    for source in bundle["sources"].values():
        repo, rev, path = source["repository"], source["revision"], source["path"]
        if repo not in inspected:
            meta = fetch('/repos/'+repo)
            th.require(meta["full_name"].lower()==repo.lower() and meta["private"] is False and meta.get("visibility")=="public", "source repository is not public: "+repo)
            inspected.add(repo)
        f = fetch('/repos/'+repo+'/contents/'+quote(path,safe='/')+'?ref='+rev)
        th.require(f["type"]=="file" and f["encoding"]=="base64" and f["size"]<=500000, "unsupported source file: "+path)
        raw = base64.b64decode(f["content"], validate=False)
        th.require(len(raw)==f["size"] and raw==source["raw"].encode("utf-8") and f["sha"]==source["blob_sha"]==th.blob_sha(raw), "pinned source bytes disagree: "+repo+'/'+path)
    return len(inspected), len(bundle["sources"])


if __name__=='__main__':
    n, files = verify(json.loads((ROOT/'data/projects.json').read_text()))
    print(f'Exact public source availability and byte identity checked: {files} files in {n} repositories. No Lean replay or claim promotion.')
