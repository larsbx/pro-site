"""Import the original, separately built Isnad Graph Lab pages.

Run after the two documented upstream CLI commands; preserve all script,
style, and payload bytes apart from the three external font links.
"""
from pathlib import Path
import argparse, hashlib, json, re
from isnad_surfaces import ROOT, MANIFEST, verify

REVISION="177cb21fed3edc8f16fe9802ae1faf624923c4b3"
BASE="https://github.com/larsbx/isnad-graph-lab/blob/"+REVISION+"/"
ITEMS=(
    ("isnad-atlas","Isnad Atlas","atlas","Explore six meaning groups as per-companion transmission trees, with common links and transmission modes. The graph does not establish report authenticity."),
    ("isnad-chronicle","Isnad Chronicle","chronicle","Explore seven centuries of dated transmission, home-city flows, geography and 300 narrator lifelines. Homes are not attested hearing locations; feasible phases are not established events."),
)
def sha(b):return hashlib.sha256(b).hexdigest()

def import_pages(source):
    rows=[]
    for name,title,module,description in ITEMS:
        original=(source/(name+".raw.html")).read_bytes()
        payload=re.search(rb'<script type="application/json" id="data">(.*?)</script>',original,re.S).group(1)
        text=original.decode()
        text=re.sub(r'<link rel="(?:preconnect|stylesheet)" href="https://fonts\.(?:googleapis|gstatic)\.com[^"]*"[^>]*>\n','',text)
        assert "https://fonts." not in text
        text=text.replace("</style>","</style>\n</head>\n<body>\n<nav aria-label=\"Return to subject\" style=\"padding:12px 16px\"><a style=\"color:var(--accent)\" href=\"../records/18.12.html\">Isnad Graph Lab</a></nav>",1)
        content=('<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow"><meta name="referrer" content="no-referrer">\n'+text+'\n</body></html>\n').encode()
        path="demos/"+name+".html"
        (ROOT/path).write_bytes(content)
        rows.append({"id":name,"title":title,"path":path,"description":description,
                     "source_url":BASE+"src/isnad_graph/"+module+".py",
                     "template_url":BASE+"src/isnad_graph/templates/"+module+".html",
                     "original_sha256":sha(original),"embedded_sha256":sha(payload),"sha256":sha(content)})
    manifest={"schema_version":1,"repository":"larsbx/isnad-graph-lab","revision":REVISION,
              "corpus_url":BASE+"data/graph/manifest.json",
              "adaptation":"Remove remote font requests; add document metadata and return navigation. Embedded payload, rendering JavaScript, local style and credits are unchanged.",
              "surfaces":rows}
    (ROOT/MANIFEST).write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n")
    verify(ROOT)
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("raw_directory",type=Path);import_pages(p.parse_args().raw_directory)
