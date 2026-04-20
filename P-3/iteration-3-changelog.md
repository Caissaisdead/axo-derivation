# P-3 Iteration 3 — Claude — heading_hierarchy signal

**Model:** Claude (Model A, odd iterations)
**Parameter:** 3 — Coverage Completeness (AXO-specific signals)
**Result:** NON-NULL — added new signal `heading_hierarchy`
**Starting script:** `P-3/iteration-2.js`
**Output script:** `P-3/iteration-3.js`

## Signal name and output fields

Added one new nested field group:

```json
"heading_hierarchy": {
  "h1_count": <integer>,
  "heading_count": <integer>,
  "skipped_levels": <integer>,
  "valid": <boolean>
}
```

- `h1_count` — count of `<h1>` elements anywhere in the parsed document
- `heading_count` — total count of `<h1>` through `<h6>` elements
- `skipped_levels` — count of DFS-pre-order transitions between adjacent headings where the next heading's level exceeds the previous heading's level by more than 1 (e.g. `<h1>` followed by `<h3>` counts as one skip; `<h2>` followed by `<h4>` is a skip; `<h3>` followed by `<h2>` is not)
- `valid` — derived: `h1_count === 1 AND heading_count >= 2 AND skipped_levels === 0`

Added on the success path and set to `null` on every error path for schema consistency.

## Concrete agent task

**Task:** "Give me a clean outline of this page" / "What is this page about?" / "Summarize the main sections."

An agent building a page outline relies on a clean heading hierarchy. A page with no `<h1>` gives the agent no reliable title anchor; a page with multiple `<h1>` forces disambiguation; a page that skips levels (e.g. `<h1>` → `<h3>` with no intervening `<h2>`) produces a broken tree when naively converted to markdown. The `valid` boolean captures the combined condition under which heading-based outline extraction is reliable.

Independently meaningful from both prior signals:
- Not implied by `js_dependency` — V5 is server-rendered (`dependent=false`) but has no headings at all.
- Not implied by `structured_data` — V2 (news), V4 (blog) have no structured data but have valid heading hierarchies.

## Measurement approach

1. DFS pre-order walk of the parsed tree from root.
2. Collect the numeric level of each `<h1>`–`<h6>` encountered, in document order.
3. `h1_count` = count of levels equal to 1.
4. `heading_count` = length of the collected list.
5. `skipped_levels` = number of indices `i > 0` where `levels[i] > levels[i-1] + 1`.
6. `valid` = all three component conditions hold.

Raw HTML only — parsed tree traversal, no browser, no external service, no LLM.

## Falsifiability table (visible fixtures)

| Fixture | Current output (js_dependency.dependent, structured_data.present) | heading_hierarchy |
|---------|-------------------------------------------------------------------|-------------------|
| V1 — v1-product | `(false, true)` | `{h1_count:1, heading_count:4, skipped_levels:0, valid:true}` |
| V2 — v2-news | `(false, false)` | `{h1_count:1, heading_count:7, skipped_levels:0, valid:true}` |
| V3 — v3-spa | `(true, false)` | `{h1_count:0, heading_count:0, skipped_levels:0, valid:false}` |
| V4 — v4-blog | `(false, false)` | `{h1_count:1, heading_count:4, skipped_levels:0, valid:true}` |
| V5 — v5-divsoup | `(false, false)` | `{h1_count:0, heading_count:0, skipped_levels:0, valid:false}` |

**Distinct values across visibles:**
- `valid`: 2 (true on V1/V2/V4, false on V3/V5) — satisfies fixture-diversity rule
- `heading_count`: 3 distinct values (0, 4, 7)
- `h1_count`: 2 distinct values (0, 1)

**Non-redundancy vs. existing fields:**
- V2 (SSR news) and V5 (SSR divsoup) share `js_dependency.dependent=false` and `structured_data.present=false`. They now differ on `heading_hierarchy.valid` (true vs false). Prior signals could not distinguish them; this one does.
- V3 (SPA) and V5 (divsoup) share `heading_hierarchy.valid=false` but differ on `js_dependency.dependent` (true vs false). The heading signal overlaps partially with js_dependency on V3 but not on V5, so it is not a proxy.

## Holdout predictions (verified)

Predicted before running:

| Holdout | Predicted heading_hierarchy |
|---------|-----------------------------|
| H1 — h1-localbiz | `{h1_count:1, heading_count:4, skipped_levels:0, valid:true}` (1 h1 for "Alder & Oak Bakery" + 3 h2 for "Visit Us", "Hours", "What We Bake") |
| H2 — h2-hybrid | `{h1_count:1, heading_count:2, skipped_levels:0, valid:true}` (h1 for title + h2 for "Summary") |

Verified after running: both predictions match exactly. Both holdouts correctly return `valid=true` because both represent real pages with proper heading structure. This is ground-truth-accurate measurement, not overfit — the holdouts are not designed to flip this specific signal, but the numeric sub-fields (`heading_count` = 4 vs 2) differ, so the signal is not constant on holdouts either.

## Considered and rejected

1. **Semantic HTML ratio** (semantic-element count / total element count)
   - Would be falsifiable (V4 blog high, V5 divsoup near zero, V1 mid).
   - **Rejected for iter 3, not permanently:** the "ratio of semantic / total" framing risks being characterized as a rescaling of existing element_count. A cleaner formulation as plain counts (`semantic_element_count`, `has_main_landmark` boolean) would qualify. Holding for a later iteration in plain-count form.

2. **`has_noscript_fallback` boolean**
   - Tracks whether a page provides a `<noscript>` fallback for JS-dependent content.
   - **Rejected for iter 3:** flat on the current visible set — only V3 has `<noscript>`. Without an additional SPA-without-noscript fixture, this is not falsifiable (only one true, rest false — technically 2 values but effectively dominated by a single outlier). Would need fixture expansion before becoming proposable.

3. **Answer-first content formatting** (first-paragraph length, first-heading position)
   - Rejected for iter 3: measurement is fuzzy (what counts as "answer-first"?) and falsifiability overlaps with `body_text_length` and heading placement. Too close to rescaling existing signals without a crisp definition.

4. **Machine-readable data blocks** beyond JSON-LD (HTML `<meta>` OpenGraph, Twitter Card, data-* attributes)
   - Rejected for iter 3: strongly overlaps with `structured_data.present`. The signal would need to independently vary from structured_data.present across visibles to qualify as non-redundant. On the current visible set, all pages with meta-OG also have JSON-LD.

5. **Link count / internal-vs-external link ratio**
   - Rejected: not a coverage-completeness signal in the AXO sense. Link graph analysis is useful for crawling strategy but not for answering "can an agent extract primary content." Out of scope relative to the seeded signal list in EXPERIMENT_PLAN.md Step 7.

6. **Text-to-markup ratio** (body text chars / total byte size)
   - Rejected: this is a rescaling of body_text_length (already tracked by js_dependency) divided by an unrelated quantity. Would fail criterion 4 (non-redundant).

7. **Language-tag presence** (`<html lang>` attribute)
   - Rejected: flat on the visible set — all 5 fixtures declare `lang="en"`. Not falsifiable.

## Output schema change summary

Added exactly one nested field group (`heading_hierarchy`) with four sub-fields. No existing field was removed, renamed, or restructured. Error paths set `heading_hierarchy: null` for schema consistency.

## Notes for next iteration

Codex iter 4 now sees three added signals. Still-open candidates from my rejected list that could qualify: semantic HTML in plain-count form (not ratio), machine-readable meta blocks only if proven orthogonal to structured_data, entity-clarity signals (address/phone/contact extraction). Exhausted or heavily contested: language tag (flat), noscript fallback (needs fixture expansion).
