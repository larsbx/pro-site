# Atlas structure snapshots

The Math-vizops register entry leads with three locally computed images.
Its numbered record shows six featured views and a disclosure containing
the complete 29-image gallery (9 component neighbourhoods, 6 valley views,
5 marked point/cascade views and 9 Julia views). Image buttons open the
full-sized local images; separate contextual help explains their exact
source key or relation and their display limitations.

## Reproduction and evidence

- **Identity**: replay the existing digest-pinned math-vizops artifact and
  structure crosswalk using `prepare_atlas.py`. Components match period
  and the complete normalized root-ray set. The primitive period-4 name is
  an emitter alias, not a new crosswalk ID.
- **Point windows**: bind the full address group and angle type to the
  archived traces. Use exact rational coordinates when the crosswalk
  actually supplies them. Do not infer a coordinate from a name.
- **Valley windows**: the crosswalk declares the parent/rotation
  accumulation. For a fixed-point multiplier λ, solve z = z²+c and λ = 2z:
  c = λ/2 − λ²/4. For a nonfixed two-cycle, z₁+z₂ = −1 and
  z₁z₂ = c+1, so λ = 4(c+1), giving c = λ/4−1. The listed rational
  rotations determine these attachment expressions. Camera offsets and
  spans are presentation choices around the declared attachment, not
  certified valley boundaries. Seahorse and Double Spiral share the
  −3/4 attachment; the two pictures do not resolve a geometric subdivision.
- **Julia windows**: follow the declared `julia-set-of` relation; either
  use the exact rational parameter described by a crosswalk occurrence or
  the exact source-key match to an archived **numerical** component centre.
  The named golden-mean limit has no finite key in the supplied crosswalk,
  so no numerical image is labeled as that limit or as its Siegel disk.
- **Rendering**: iterate z → z²+c in binary64 at each pixel centre
  (parameter plane: z=0 and variable c; Julia plane: fixed c and variable z).
  The checked-in PNGs are new 641×481 calculations, not enlargements of
  the original coarse backdrop. Colour reflects bounded escape time.
  Strict main-cardioid/period-2 interior shortcuts accelerate the parameter
  render. No bounded pixel, approximate coordinate, inferred topology,
  valley texture, or display crop proves a landing, localization or
  analytic membership theorem.

`data/atlas-snapshots.json` records exact source identities, source hashes,
selected framing, iteration limits, renderer hash, and PNG and decoded
pixel digests. The archived upstream bytes and the old interactive atlas
and wake data stay unchanged.

Rebuild all images and matching help offline (Python standard library):

```sh
python3 scripts/prepare_atlas_snapshots.py --render
```

Verify source joins, recipes and all image/hash receipts on normal builds:

```sh
python3 scripts/prepare_atlas_snapshots.py
```

An optional full numerical replay recalculates every pixel:

```sh
python3 scripts/prepare_atlas_snapshots.py --replay
```

The ordinary Astro build serves only the manifest-listed images, plus the
manifest itself. Existing tests remain applicable; the additional structure
suite tests binding, shared seams, Julia/parameter modes, conjugate
images, omission/substitution rejection and gallery placement before the
live island.
