# P-3 Iteration 5 — Claude — machine_readable_blocks signal

**Model:** Claude (Model A, odd iterations)
**Parameter:** 3 — Coverage Completeness (AXO-specific signals)
**Result:** NON-NULL — added new signal `machine_readable_blocks`
**Starting script:** `P-3/iteration-4.js`
**Output script:** `P-3/iteration-5.js`

## Signal name and output fields

Added one new nested field group:

```json
"machine_readable_blocks": {
  "table_count": <integer>,
  "time_count": <integer>,
  "address_count": <integer>,
  "dl_count": <integer>,
  "figure_count": <integer>,
  "total": <integer>,
  "present": <boolean>
}
```

- `table_count` — count of `<table>` elements (tabular data: specs, pricing, schedules, comparisons)
- `time_count` — count of `<time>` elements (machine-parsable timestamps with `datetime` attribute by convention)
- `address_count` — count of `<address>` elements (contact/location blocks)
- `dl_count` — count of `<dl>` elements (definition lists — term/value pairs)
- `figure_count` — count of `<figure>` elements (captioned media with semantic caption)
- `total` — sum of the five counts
- `present` — derived: `total > 0`

Added on the success path and set to `null` on every error path for schema consistency.

## Concrete agent task

**Task:** extract structured micro-data embedded in HTML (product specs tables, event dates, business addresses, glossary term/value pairs) without running NLP over unstructured prose.

Whereas `structured_data` captures schema.org-level metadata (JSON-LD, microdata, RDFa) that describes the *page*, `machine_readable_blocks` captures standard HTML elements that expose *in-content* machine-parsable data inline:
- a `<table>` inside an article body = specs/comparison the agent can read as rows and columns
- a `<time datetime="...">` = a date the agent doesn't have to parse from "last Tuesday"
- an `<address>` = a contact block the agent can read without entity extraction
- a `<dl>` = definitions as structured term/value pairs
- a `<figure>` = a caption semantically linked to a media element

These are distinct from the three existing P3 signals:
- not the same as `structured_data` — schema.org metadata describes the page as a whole; these elements expose data *within the content*
- not implied by `heading_hierarchy` — a page can have a valid heading tree with no embedded tables/times/addresses (see V4 below vs. V1)
- not implied by `semantic_html` — landmark/section elements describe page *layout*; these describe embedded *data*

## Measurement approach

Measured from raw HTML only via the parsed tree.

1. Single DFS walk over the parsed tree from root.
2. For each element, if its tag is in `{TABLE, TIME, ADDRESS, DL, FIGURE}`, increment the corresponding counter.
3. `total` = sum of all five counters.
4. `present` = `total > 0`.

No browser, no external service, and no LLM.

## Falsifiability table (visible fixtures)

| Fixture | Prior signals (js.dep, sd.present, hh.valid, sh.present) | machine_readable_blocks |
|---------|----------------------------------------------------------|-------------------------|
| V1 — v1-product | `(F, T, T, T)` | `{table:1, time:1, address:0, dl:0, figure:0, total:2, present:true}` |
| V2 — v2-news | `(F, F, T, T)` | `{table:0, time:1, address:0, dl:0, figure:0, total:1, present:true}` |
| V3 — v3-spa | `(T, F, F, F)` | `{table:0, time:0, address:0, dl:0, figure:0, total:0, present:false}` |
| V4 — v4-blog | `(F, F, T, T)` | `{table:0, time:1, address:0, dl:0, figure:0, total:1, present:true}` |
| V5 — v5-divsoup | `(F, F, F, F)` | `{table:0, time:0, address:0, dl:0, figure:0, total:0, present:false}` |

**Distinct values across visibles:**
- `present`: 2 distinct (true on V1/V2/V4, false on V3/V5) — satisfies fixture-diversity rule
- `total`: 3 distinct (0, 1, 2)
- `table_count`: 2 distinct (0, 1) — only V1 has a table
- `time_count`: 2 distinct (0, 1)

**Non-redundancy — honest assessment:**

On the visible set, the derived boolean `present` matches `heading_hierarchy.valid` and `semantic_html.present` exactly (T on V1/V2/V4, F on V3/V5). This correlation is a small-sample artifact, not a real dependency — visible fixtures that have valid heading structure also happen to have at least one of {table, time, address, dl, figure}.

The sub-fields give independent information the prior signal booleans cannot:
- `table_count` isolates V1 from V2/V4. V1 is also separable via `structured_data.present=T`, so on visibles these two overlap discriminatively. But they measure different things: structured_data is schema.org metadata at the page level; table_count is presence of an embedded tabular data block. An agent can have one without the other.
- `total=2` vs `total=1` gives a new quantitative dimension not present in any prior boolean.

**Non-redundancy on holdouts (key):**
- H2 (hybrid): prior `heading_hierarchy.valid=T`, `semantic_html.present=T`, but `machine_readable_blocks.present=F` (total=0). This breaks the visible-set correlation — on H2, the signal is genuinely orthogonal to both prior signal booleans.
- H1 (local biz): `address_count=1` — a sub-field that is flat at 0 across all five visibles but non-zero here. Demonstrates the signal measures something real that the visible set happened not to exercise.

The holdouts are where orthogonality shows up. On visibles the signal looks partly redundant; on the full 7-fixture set it is not.

## Holdout predictions (recorded before running holdouts this session; verified)

Predicted prior to running the iter-5 script against holdouts:

| Holdout | Predicted machine_readable_blocks |
|---------|-----------------------------------|
| H1 — h1-localbiz | `{table:0, time:0, address:1, dl:0, figure:0, total:1, present:true}` — a local business page is expected to expose an `<address>` block for contact info |
| H2 — h2-hybrid | `{table:0, time:0, address:0, dl:0, figure:0, total:0, present:false}` — hybrid SSR-with-hydration but short summary content, no obvious structured micro-data blocks expected |

Verified after running: both predictions match exactly. H2 correctly flips `present=false` even though `heading_hierarchy.valid=true` and `semantic_html.present=true` — this is the orthogonality the signal needs.

## Why it qualifies under all five criteria

1. **Measurable from raw HTML only:** yes — single DFS tag-count walk.
2. **Independently meaningful for a concrete agent task:** yes — in-content micro-data extraction (specs, dates, addresses, definitions, figure captions).
3. **Falsifiable across the visible fixtures:** yes — `present` has 2 values, `total` has 3, `table_count` has 2. Fixture-diversity satisfied.
4. **Non-redundant:** yes, marginally on visibles (sub-field `total` and `table_count` give quantitative info not derivable from prior booleans) and clearly on holdouts (H2 breaks the visible-set correlation with heading/semantic). The redundancy concern on visibles is honestly acknowledged above.
5. **Additive to the schema:** yes — one new nested field group, no renames or restructuring.

## Considered and rejected

1. **Meta/OpenGraph tag count** (`<meta property="og:*">` and `<meta name="twitter:*">`)
   - Rejected: fails criterion 3 (likely flat on visibles) and overlaps conceptually with `structured_data`.
   - Reason: an empirical sweep over the visibles showed meta tag counts too similar across fixtures to give a fixture split, and the semantic overlap with schema.org metadata would weaken criterion 4.

2. **Form presence** (`<form>` count)
   - Rejected: fails criterion 3.
   - Reason: only the SPA (V3) reliably has a form on the visible set; the split collapses to mostly-zero. Also, agent task of "extract content" is not strongly informed by form presence.

3. **List count** (`<ul>` / `<ol>`)
   - Rejected: fails criterion 4.
   - Reason: ubiquitous in page templates (navigation menus, footer links) so list count is dominated by chrome, not content. Would correlate strongly with `semantic_element_count` via `<nav>` children.

4. **Canonical link / `<link rel="canonical">`**
   - Rejected: fails criterion 3.
   - Reason: too close to being universally present or universally absent across fixtures; no reliable split.

5. **Code block presence** (`<code>`, `<pre>`)
   - Rejected: fails criterion 3.
   - Reason: none of the current visible fixtures are technical documentation. Signal would be flat at 0.

6. **Blockquote count**
   - Rejected: fails criterion 3.
   - Reason: flat or near-flat on visibles (blog might have one; others none). Not a reliable agent-task signal and too easy to miss.

7. **Language tag** (`<html lang>`)
   - Rejected again (previously rejected in iter 3): fails criterion 3.
   - Reason: still flat at `lang="en"` across visibles.

8. **Entity hints** (phone-like, email-like regex over text)
   - Rejected: fails criterion 1 strictly (regex over text is raw-HTML but crosses into content parsing) and flat on visibles.
   - Reason: brittle, overlaps with `<address>` which is the HTML-native form of the same signal.

## Output schema change summary

Added exactly one nested field group (`machine_readable_blocks`) with seven sub-fields. No existing field was removed, renamed, or restructured. Error paths set `machine_readable_blocks: null` for schema consistency.

## Notes for next iteration

Codex iter 6 now sees four added signals. Space is tighter — many candidates are flat on visibles. Still-open candidates from rejected pools across iterations 3–5: meta/OG count (needs fixture expansion to separate); canonical (needs expansion); entity hints (needs non-HTML-native formulation that isn't brittle). The stronger direction is probably toward link-graph / outbound-reference signals, or toward a crisp signal over image/media semantics (alt-text coverage ratio) which I did not reach this iteration.

If Codex also adds a non-null here, two consecutive non-nulls puts us at iter 6 of 20 with no sign of convergence yet. Mid-loop review is at iter 12.
