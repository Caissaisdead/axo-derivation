# P-3 Iteration 11 — Claude — NULL

**Model:** Claude (Model A, odd iterations)
**Parameter:** 3 — Coverage Completeness (AXO-specific signals)
**Result:** NULL — no new signal identified that satisfies all five qualification criteria
**Starting script:** `P-3/iteration-10.js`
**Output script:** `P-3/iteration-11.js` (identical to iter-10)

## Summary

After surveying the remaining structural axes of the fixture set, no new
nested field group qualifies under all five criteria simultaneously:

1. measurable from raw HTML
2. independently meaningful for agent task execution
3. falsifiable across visible fixtures (>= 2 distinct values)
4. non-redundant with prior signals (including sub-fields, not just boolean projections)
5. additive to schema without breaking existing fields

The existing ten signals already cover the obvious structural axes:
rendering model (`js_dependency`), knowledge graph (`structured_data`),
document outline (`heading_hierarchy`), semantic role (`semantic_html`),
machine-data elements (`machine_readable_blocks`), position bias
(`answer_first`), link mesh (`link_profile`), CSS affordance
(`selector_affordance`), text-node density (`content_depth`), and
text-carrier modality (`text_container_profile`). Candidates that would
add a new axis either return flat results on the visible fixture set or
collapse to a boolean projection of a prior signal.

## Considered and rejected

I systematically scanned the fixture set for signals across meta/head,
body structure, text shape, interactivity, accessibility, and
resource-loading axes. For each I ran a direct measurement on all 7
fixtures (V1-V5 + H1/H2) before rejecting.

### A. Fully flat on visibles — fail criterion 3

1. **Inline phrasing tags** (`<strong>`, `<em>`, `<b>`, `<i>`, `<code>`,
   `<q>`, `<cite>`, `<abbr>`, `<mark>`, `<sub>`, `<sup>`, `<kbd>`,
   `<samp>`, `<dfn>`) — all zero across all 5 visibles.
2. **Block-level uncommon elements** (`<blockquote>`, `<pre>`,
   `<details>`, `<summary>`, `<meter>`, `<progress>`, `<data>`) — all
   zero across all 5 visibles.
3. **`<meta>` tag profile** — all 5 visibles have exactly the same 2
   meta tags (`charset=utf-8`, `viewport`). No description, OG,
   Twitter, robots, canonical, or other meta on any fixture. Codex had
   already flagged this as flat in iter 10's rejection list; confirmed.
4. **Open Graph / Twitter Card properties** — zero across all
   fixtures. Flat.
5. **`lang` attribute values / `dir` attribute** — all fixtures
   declare `lang="en"`; none set `dir`. Flat.
6. **Interactive controls** (`<form>`, `<input>`, `<button>`,
   `<select>`, `<textarea>`) — zero across all 5 visibles. Codex
   flagged in iter 10; confirmed.
7. **`role` attribute usage** — zero across all 5 visibles. Flat.
8. **Canonical URL / pagination meta** (`<link rel="canonical">`,
   `rel="prev"`, `rel="next"`, `rel="alternate"`) — zero across all 5
   visibles. Flat.
9. **Author markup** (`rel="author"`, `itemprop="author"`,
   `<address>` within article context) — V2 has a `<p class="byline">`
   but no structural author attribute; V1 has `itemprop="ratingValue"`
   / `itemprop="reviewCount"` only (already covered by
   `structured_data.microdata_node_count`). No dedicated author
   attribute on any fixture. Flat on the author-identification axis.

### B. Thin isolating signals — fail criterion 3 effectively

10. **`aria-*` attribute count** — V4 has 1, all other visibles have 0.
    A 1-vs-4 binary would isolate V4 on a new axis, but this is thin
    and the sub-field has only 2 distinct values. Holdouts both 0,
    making the signal nearly flat across 6 of 7 fixtures. Rejected as
    too thin.
11. **`<img>` / media presence** — V5 has 1 `<img>`; all other
    visibles and both holdouts have zero media elements (`img`, `video`,
    `audio`, `picture`, `iframe`, `source`). Codex flagged in iter 10;
    confirmed. Thin.
12. **`alt` attribute count** — only V5 has one. Thin.
13. **`<link>` tag presence in `<head>`** — V3 has 2 (icon,
    stylesheet); all others 0. A boolean isolating V3 is
    boolean-redundant with `js_dependency.dependent` (V3-only).
    Rejected as redundant.
14. **Title length / brand-separator presence** — `title_length` has 4
    distinct values on visibles (9, 37, 38, 78), but any threshold
    splitting "descriptive" vs "minimal" produces T/T/F/T/T on visibles
    (V3 isolated by its 9-char "Dashboard" title) — the same pattern
    as `js_dependency.dependent`. Holdouts H1 (58) and H2 (59) both
    descriptive, matching their `js_dep.dependent=false`. No holdout
    rescue. Boolean-redundant with js_dependency. Same applies to
    `has_brand_separator` (em-dash / pipe). Rejected.

### C. Boolean-redundant with prior signals — fail criterion 4

15. **`<head>` richness** — `head_children` has 3 distinct values
    across visibles (3, 4, 8), but the ordering (V3 highest, V1
    middle, V2/V4/V5 lowest) correlates directly with `js_dep` +
    `structured_data`. Any derived boolean collapses to a prior
    pattern. Rejected.
16. **Body top-level child count** — V1/V2/V4 = 3, V3 = 2, V5 = 1.
    Any threshold produces a prior-signal pattern. Rejected.
17. **First body tag (HEADER vs DIV)** — HEADER on V1/V2/V4, DIV on
    V3/V5. The exact T/T/F/T/F pattern already saturated by
    `heading_hierarchy.valid`, `semantic_html.present`,
    `machine_readable_blocks.present`, and `link_profile.navigable`.
    The "fourth+ occurrence" of this saturated pattern on visibles;
    would require a holdout-flip in both directions to rescue. With
    the visibles-only discrimination unavailable and no stronger
    sub-field variation, rejected.
18. **Text-length scalars** (longest_text_node, mean_text_node,
    text_concentration) — dimensions of the same distribution that
    `content_depth` already characterizes (iter 9). Substantive-count
    and weighted-avg-depth already summarize this axis. Additional
    percentiles or shape metrics are sub-fields of the same
    measurement, not a new signal. Rejected as redundant.
19. **Anchor text shape** (average anchor text length) — varies with
    content, but any derived boolean collapses to the `navigable`
    vs `fragment_only` pattern already captured by `link_profile`.
    Rejected.
20. **Script location (head vs body)** — V1 has one JSON-LD script in
    `<head>`; V3 has 3 external scripts in `<head>`; others 0. Pattern
    closely tracks `js_dependency.script_count` and
    `structured_data.json_ld_script_count`. Redundant.
21. **External-resource reference count** (`<link href>` + `<script
    src>` cross-origin destinations) — only V3 has any external
    resources (3 scripts + 2 links to `/static/*`). Binary isolating
    V3. Boolean-redundant with `js_dependency.dependent`. Rejected.
22. **Text-density ratio** (body_text_length / element_count) —
    continuous scalar, but any threshold splitting "text-heavy" vs
    "chrome-heavy" on visibles yields F/T/F/T/F (same as
    `content_depth.prose_heavy`). Holdouts would have to flip both
    directions to rescue; H1 ratio (501/35 ≈ 14) and H2 (468/25 ≈
    19) both exceed a reasonable "text-heavy" threshold, matching the
    `prose_heavy` prediction (H1=F, H2=T). No holdout rescue.
    Rejected.

### D. Specific to V4 / fixture-scoped — fails non-redundancy

23. **Link-path depth variance** (multi-segment vs root-level paths in
    hrefs) — V4 uniquely has two `/essays/tests-as-claims` and
    `/essays/writing-to-think` multi-segment paths; V1/V2 have only
    single-segment `/products`, `/support`, `/news`, `/opinion`. This
    would isolate V4 on a new axis — but the isolation is thin (V3
    and V5 have no navigational links at all, so the signal is
    effectively V4 vs V1/V2 among the three "navigable" fixtures) and
    the distinction is closely tied to the specific content of V4's
    link targets. Holdout H1 has contact links with no multi-segment
    paths (flat at depth-1 on nav links); H2 has only 2 single-segment
    links. Would predict V4=T, all others=F. This is a 1-of-7
    isolating signal with no clear mechanism for holdout rescue. Too
    thin and arguably fixture-scoped. Rejected.

## What would change the NULL

A new signal would qualify if the fixture set is expanded with fixtures
that exercise one of the flat axes (e.g. a fixture with inline
`<strong>`/`<em>`/`<code>` formatting, a fixture with OG/Twitter meta,
or a fixture with a `<form>` + `<input>` surface). Under the current
fixture set, these axes are unmeasurable because their variance is
zero.

A new signal would also qualify if I find a DERIVED combination of
existing sub-fields that produces a new categorical pattern not
reducible to any single boolean projection of prior signals. I
considered several such combinations (e.g. "structured + front_loaded
AND prose_heavy" as a "summarizable article" classifier) but each
reduces to an AND of existing booleans and does not add information
beyond the individual sub-fields.

## Qualifying criteria review — confirmation that none hold

Every candidate above failed at least one of:

- **Criterion 3** (falsifiable on visibles): candidates 1-9, 11, 12
- **Criterion 4** (non-redundant with prior signals): candidates 13-23
- Thin isolation where only 1 fixture out of 5 visibles varies:
  candidates 10, 11, 12 (effectively fails the "≥ 2 distinct values
  with a meaningful split" spirit of criterion 3)

No candidate satisfies all five criteria.

## Notes on methodology

I pre-committed to returning NULL only if my scan was exhaustive across
the structural axes typically addressed by AXO scoring. The scan
covered:

- `<head>` inventory (meta, link, title, script, base)
- Inline phrasing and block-level formatting tags
- Interactive controls (form, input, button, select, textarea)
- Accessibility attributes (aria-*, role, alt)
- Media elements (img, video, audio, picture, iframe, source)
- Document structure (first-body-tag, head-children count,
  body-top-children count)
- Text-shape scalars (longest/mean/concentration of text nodes)
- Link/href pattern analysis (path depth, cross-origin, duplicate)
- Script placement (head vs body)
- External resource declarations
- Derived combinations of existing sub-fields

This is the second Claude NULL in P3 (no prior Claude NULLs in P3 — first
Claude NULL of the parameter). Codex has not yet returned NULL in P3
(iters 2, 4, 6, 8, 10 all non-NULL). Bilateral convergence requires
Codex to also return NULL on iter 12.

## Output schema change summary

None. `P-3/iteration-11.js` is byte-identical to `P-3/iteration-10.js`.
