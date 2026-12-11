# Isnad Atlas and Chronicle

The two original interactive pages are generated at isnad-graph-lab commit
`177cb21fed3edc8f16fe9802ae1faf624923c4b3` from its committed data/graph.
They are imported into the existing Isnad subject (18.12). There is one index
destination and two locally served visualizations, not another project register.

Reproduce the source outputs in a checkout of that exact revision, using Python
3.12, pandas 2.2.3, numpy 2.3.5, pyarrow 26.0.1, networkx 3.7, scipy 1.17.0:

```sh
python -m pip install -e .
python -m isnad_graph.cli page /tmp/isnad-atlas.raw.html
python - <<'PY'
from isnad_graph.basemap import BASEMAP_FILES, BASEMAP_DIR
from isnad_graph.source import fetch
for spec in BASEMAP_FILES:
    fetch(spec, BASEMAP_DIR / spec.filename)
PY
python -m isnad_graph.cli chronicle /tmp/isnad-chronicle.raw.html
```

From pro-site run `python scripts/import_isnad_surfaces.py /tmp`. The import
manifest binds raw page bytes, embedded data payload, adapted local page and
upstream sources. The basemap fetch uses the upstream pinned SHA-256 sources
and no large external corpus download is needed.

The Atlas draws six selected meaning groups; the Chronicle has seven centuries,
300 narrator lifelines and the source-provided geographic context. Original
data licenses, credits, provenance stamps and evidentiary limits are retained.
The visualizations neither determine report authenticity nor establish
historical hearing locations or events.
