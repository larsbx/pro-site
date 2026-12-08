# Portfolio prototype — evidence and verification

**Review date:** 7 December 2026
**Target repository:** [larsbx/pro-site](https://github.com/larsbx/pro-site)
**Observed base:** `d6288f52aa1033f2b19a388872a7d2dae7a1e892`
**Disposition:** proposed local files only. No remote branch, pull request,
publication, deployment or live service has been created.

## 1. Source inspection and reuse

The target's public main branch was inspected and cloned at the exact base.
Its only tracked file was the initial README. Accessible searches for a prior
professional portfolio did not identify a reusable separate portfolio. The
prototype instead reuses public browser work from related projects. It includes:

- The Fujimoto paper-motif laboratory, byte-identical to upstream source.
- The Fujimoto fold laboratory, retaining its mathematics, styles and event
  handlers with a minimal offline adaptation: document/viewport metadata and
  removal of remote font links.
- Pinned links to the original Pisot diagnostic orbit viewer and the public
  Workflo frontend source. The orbit viewer is not embedded, since it may
  load libraries from the network. No authenticated Workflo board or host is used.

The exact upstream commits, Git blobs, original and included SHA-256 digests,
and changes are recorded in [data/demo-provenance.json](../data/demo-provenance.json).

## 2. Public source evidence

The selected catalogue contains 13 **public** repositories in three fields:

| Field | Projects |
|---|---:|
| Mathematical research | 5 |
| Practical software | 4 |
| Cooperative infrastructure | 4 |
| **Total** | **13** |

The five maturity classifications describe the selected contribution, not
an ordinal quality score or the readiness of an entire project.

| Audit | Observed result |
|---|---:|
| Included repositories with confirmed public visibility | 13/13 |
| Claim-to-source mappings | 37 |
| Source records altogether | 58 |
| Commit-pinned file identities with verified Git blob IDs | 30/30 |
| Pull requests matched to recorded head and status | 6/6 (4 merged, 2 draft) |
| Workflow runs matched to recorded revision and outcome | 22/22 (19 success, 3 failure) |

These 22 runs are the **selected cited evidence**, not a census of every
project's workflows. Some current checks were pending or failed; the catalogue
retains those limits, including evidence for individual failed gates. It does
not promote the reported theorem, test, or prototype statuses beyond their
public source scope. No upstream research theorem or end-to-end business
system was reverified during the portfolio build.

The canonical catalogue ([projects.json](../data/projects.json)) records
full inspected revisions, source kinds and IDs, Git blob identities for file
references, run/PR statuses, exact claim references, short scope notes,
longer boundaries, and next work. The catalogue schema and deterministic
CSV/HTML generation are included.

## 3. Local checks

Environment: Python 3.12.16 and Node 24.22.3.

| Check | Result |
|---|---|
| Deterministic HTML and CSV generation / drift | Passed |
| JSON Schema draft 2020-12 validation | Passed |
| Python catalogue, markup, link and provenance tests | 6 passed |
| Node pure-model and browserless UI-wiring tests | 7 passed |
| JavaScript / Python syntax checks | Passed |
| Substitution grid of k, iteration count, and seed | 108 cases checked against incidence-count recurrence |
| Prime-field orbit differential replay | 15,837 cases against independent Floyd cycle detection |
| Evidence lifecycle | Positive, failed, stale, replacement and bounded-history controls passed |
| Source identity and URL checks | All selected records matched |
| Public-only link allowlist and excluded-repository identifier scan | Passed; no private repository identifiers found |
| Local lab content digests | Matched the provenance manifest |

The browserless wiring tests exercise the generated element IDs,
filtering, deep-link recovery, changing demonstration parameters, and
verification-lifecycle controls in an explicit DOM contract harness. They
are **not** a browser rendering/layout/a11y result.

## 4. Browser verification boundary

The authored `tests/browser_check.py` covers actual HTTP and local-file
rendering, 1440/768/390/320 px layouts, filtering, keyboard links, live
demonstrations, the original lab controls, no-JavaScript fallback, and
absence of automatic remote requests. **The suite was not completed in this
environment:** the Chromium launcher points to a missing executable, and
the available browser surface denied local-file navigation. No preview was
published or hosted to work around that restriction.

Accordingly, responsiveness is implemented with responsive CSS and
progressively enhanced semantic HTML; actual visual layout and live browser
compatibility have not been certified. On a machine with Playwright and
Chromium installed, run the included suite as documented in README.

## 5. Privacy and deployment

The site includes only reviewed public repository summaries and project
sources. It contains no personal contact details beyond the public
professional name/profile, private repositories, confidential cooperative
operations, student records or answer keys. The inline demonstrations are
synthetic or exact finite calculations, not live authority or transaction
interfaces. All site assets are local; the two reused lab copies contain no
automatic remote resource imports. External source URLs are opt-in user links.

The generated site's indexing metadata remains draft/noindex. There is no
deployment workflow, credential, live connection, external tracking, or remote
write in this proposal. Publication and any further review or deployment
remain separate decisions.
