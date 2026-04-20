# P-3 Iteration 13 — Claude — NULL

**Model:** Claude (Model A, odd iterations)
**Parameter:** 3 — Coverage Completeness (AXO-specific signals)
**Result:** NULL — no new signal identified that satisfies all five qualification criteria
**Starting script:** `P-3/iteration-12.js`
**Output script:** `P-3/iteration-13.js` (byte-identical to iter-12)

## Summary

This is the second Claude NULL in P3 (after iter 11). After iter 12's
`reference_context` addition, the schema now contains eleven signals covering
rendering model, knowledge graph, document outline, semantic role,
machine-data elements, position bias, link mesh, CSS affordance, text-node
density, text-carrier modality, and link-location context. I surveyed the
remaining structural axes — including axes newly sharpened by the iter-12
`reference_context` distinction — and could not find a twelfth signal that
passes all five criteria simultaneously.

One strong candidate (`temporal_metadata`, decomposing `<time datetime="…">`
attributes into duration vs. calendar kinds) came close on the measurability
and falsifiability axes but fails non-redundancy when its boolean
projections are checked against prior signals. The full analysis is below.

## The strongest candidate considered and why it fails

### `temporal_metadata` — rejected

**Proposed shape:**

```json
"temporal_metadata": {
  "calendar_time_count": <int>,
  "duration_time_count": <int>,
  "unparsed_time_count": <int>,
  "earliest_year": <int|null>,
  "kind": <"calendar"|"duration"|"none">
}
```

**Proposed task:** help an agent decide whether `<time>` elements on a page
describe a calendar moment (publication date, event date) or a non-calendar
duration (battery life, course length), or whether there is no temporal
metadata at all.

**Measurement per fixture (verified by direct inspection):**

| Fixture | `<time>` elements | kind | calendar | duration |
|---------|-------------------|------|----------|----------|
| V1 — v1-product | `datetime="PT40H"` | duration | 0 | 1 |
| V2 — v2-news    | `datetime="2026-04-18T09:14:00Z"` | calendar | 1 | 0 |
| V3 — v3-spa     | (none) | none | 0 | 0 |
| V4 — v4-blog    | `datetime="2026-03-22"` | calendar | 1 | 0 |
| V5 — v5-divsoup | (none) | none | 0 | 0 |
| H1 — h1-localbiz| (none) | none | 0 | 0 |
| H2 — h2-hybrid  | (none) | none | 0 | 0 |

The semantic axis is genuinely novel: `machine_readable_blocks.time_count`
only reports how many `<time>` tags exist, not what their datetime
attribute encodes. Parsing `PT…` vs. `YYYY-…` is additional information.

**Why it fails criterion 4 (non-redundant):**

Every boolean projection and every count sub-field collapses to a prior
signal on the visible fixture set:

- `duration_time_count > 0` = V1-only. Same isolation as
  `mrb.table_count > 0`, `tcp.dominant_block_type == "tabular"`, and
  `structured_data.microdata_node_count > 0`. No new pattern.
- `calendar_time_count > 0` = F/T/F/T/F. Same pattern as
  `content_depth.prose_heavy` and `tcp.dominant_block_type == "paragraph"`.
- `kind != "none"` = T/T/F/T/F. Identical to `mrb.time_count > 0`.
- `earliest_year != null` = V2/V4 only. Same pattern as
  `calendar_time_count > 0`; just re-encoded.
- `kind` (3-way categorical): its per-fixture assignment is derivable from
  `tcp.dominant_block_type` on the visibles via the mapping
  `tabular → duration, paragraph → calendar, else → none`. This mapping is
  coincidence, not necessity — H2 has `tcp=paragraph` with `kind=none`,
  which *does* break the mapping on the holdouts. But that holdout break
  is the wrong direction: it only removes a potential redundancy case that
  the visible-fixture evaluation already saturates. It does not add a
  visible-fixture pattern absent from prior signals.

Within the subset `{time_count > 0} = {V1, V2, V4}`, the duration-vs-
calendar split is V1-vs-V2/V4, which is already cleanly separable by at
least four prior signals (`mrb.table_count`, `tcp.dominant == tabular`,
`sd.microdata_node_count > 0`, `sh.tags_present contains "article"`). So
the sub-field granularity does not add visible-fixture discrimination
either.

**Holdout rescue would require** a fixture with, for example, `tcp.dominant
== tabular` but `kind == calendar` (a product page with a release-date
column), or `tcp.dominant == paragraph` but `kind == duration` (a blog
about a 40-hour endurance event). I do not have such a holdout. Per the
iter 11 methodology, I do not propose a signal whose novelty depends on
speculative holdouts when the visible-fixture patterns are fully
saturated.

This is the same decision rule that killed candidates 17 and 22 in iter
11: a pattern that rides on top of a saturated V1/V2/V4 vs V3/V5
distinction is not rescuable by the current fixture set.

## Other candidates considered and rejected

I re-scanned the structural axes not yet touched by the iter 9–12
additions. Each was measured directly on all 7 fixtures.

### Flat on visibles — fail criterion 3

1. **Inline phrasing tags, block uncommon tags, `<meta>` beyond
   charset/viewport, OG/Twitter properties, `role` attributes,
   interactive controls, canonical/pagination, author microdata** — all
   re-confirmed flat. These were exhaustively covered in iter 11 §A; no
   change in fixture content between iter 11 and iter 13.

2. **`<time>` within a `<header>` vs. `<article>` region**
   (placement of temporal metadata, mirroring the chrome-vs-content idea
   from `reference_context`) — zero across all 5 visibles: the three
   `<time>` elements live in `<td>` (V1), `<p class="byline">` (V2), and
   `<p>` inside `<article>` (V4). None sit in site chrome. Flat.

3. **`<noscript>` presence** — only V3 has one (`<noscript>This
   application requires JavaScript.</noscript>`). V3-only isolation,
   boolean-redundant with `js_dependency.dependent`.

### Thin isolation — fail the spirit of criterion 3

4. **`rel="license"` / `rel="author"` / `rel="me"` on anchors** — zero
   across all 7 fixtures. Flat.

5. **Character-reference density (text-length vs. tag-count ratio)** —
   continuous scalar. Any threshold produces either F/T/F/T/F (matches
   `prose_heavy`) or V1/V2/V4-vs-V3/V5 (matches `semantic_html.present`).
   No new partition.

### Boolean-redundant with prior signals — fail criterion 4

6. **Anchor-density inside content regions** (contextual anchors per
   paragraph) — V4's two aside anchors over V4's paragraph count gives a
   new scalar, but any threshold boolean collapses to
   `reference_context.mode == contextual` (V4-only). Boolean-redundant
   with the iter-12 addition.

7. **Chrome-section text volume** (text length inside `nav` / `header` /
   `footer` vs. inside `main` / `article`) — V3 has neither; V5 has
   neither. V1/V2/V4 have both. On the three "has chrome" fixtures, the
   ratio split matches `content_depth.prose_heavy` (V1 chrome-heavy, V2
   and V4 article-heavy). Redundant.

8. **Script placement** (head vs. body) — V1: 1 script in head; V3: 3
   scripts in head; V2/V4/V5: 0 scripts. Exact same pattern as
   `js_dependency.script_count`, plus the JSON-LD-in-head case is already
   in `structured_data.json_ld_script_count`.

9. **DOCTYPE presence / quirks-mode proxy** — all 5 visibles open with
   `<!DOCTYPE html>`. Flat.

10. **Head child count / body top-level child count** — re-confirmed
    redundant per iter 11 candidates 15, 16.

11. **Block-level region diversity** (number of distinct top-level
    section types: `<main>`, `<article>`, `<aside>`, `<section>`) —
    varies V1-V5 but the discrimination V1-V2-V4 vs. V3/V5 maps to
    `semantic_html.present` and the sub-variation within V1/V2/V4 maps
    to `semantic_html.landmark_count`. No new split.

12. **Attribute-name entropy** (count of distinct attribute names across
    all elements) — scalar that correlates with
    `selector_affordance.hook_density` on visibles. No new boolean.

## Qualifying criteria review — confirmation that none hold

- **Criterion 3 (falsifiable on visibles):** candidates 1, 2, 4
- **Criterion 3 (thin isolation):** candidates 3, 9
- **Criterion 4 (non-redundant with prior signals):** candidates 5, 6, 7,
  8, 10, 11, 12, and the strongest candidate `temporal_metadata`

No candidate satisfies all five criteria.

## Notes on methodology

The iter 11 NULL was justified by an exhaustive scan of the structural
axes. Iter 12 added `reference_context`, which absorbs one axis I had
previously flagged as possibly open (anchor location in the DOM). After
iter 12, the remaining uncovered axes are mostly: temporal-datetime
semantics, chrome-content text distribution, DOCTYPE / noscript edge
cases, and anchor-rel attributes. Each is measured in this changelog.

The strongest case — `temporal_metadata` — is not a rescuable move on the
current fixture set. Unlike `reference_context`, whose sub-field counts
carved V4 off from V1/V2 inside the "has navigable links" subset with a
genuinely new axis (anchor location), `temporal_metadata`'s sub-field
counts sit on top of partitions that prior signals already express.

## What would change the NULL

A temporal-datetime fixture that inverts the current
`tcp.dominant ↔ time-kind` coincidence — e.g., a product page with a
`<time datetime="2026-04-01">` release-date column, or a paragraph-heavy
post embedding a duration `<time datetime="P3D">` — would break the
visible-fixture redundancy and make `temporal_metadata.kind` a qualifying
signal. Under the current fixture set, the axis is unreachable.

Similarly, a fixture that carries `<time>` inside site chrome (e.g., a
footer copyright year in a `<time>` tag) would open the chrome-vs-content
time-metadata axis, which is currently flat.

## Output schema change summary

None. `P-3/iteration-13.js` is byte-identical to `P-3/iteration-12.js`.

## Convergence state

P3 bilateral NULL requires both models to return NULL in consecutive
iterations. Claude iter 11 = NULL, Codex iter 12 = non-NULL
(`reference_context`), Claude iter 13 = NULL. The bilateral condition is
not met. Codex iter 14 will determine whether P3 converges or continues.
