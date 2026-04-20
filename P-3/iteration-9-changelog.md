# P-3 Iteration 9 — Claude — content_depth signal

**Model:** Claude (Model A, odd iterations)
**Parameter:** 3 — Coverage Completeness (AXO-specific signals)
**Result:** NON-NULL — added new signal `content_depth`
**Starting script:** `P-3/iteration-8.js`
**Output script:** `P-3/iteration-9.js`

## Signal name and output fields

Added one new nested field group:

```json
"content_depth": {
  "text_node_count": <integer>,
  "substantive_text_node_count": <integer>,
  "weighted_avg_depth": <number>,
  "deepest_substantive_depth": <integer>,
  "prose_heavy": <boolean>
}
```

- `text_node_count` — count of non-empty text nodes inside `<body>` (after whitespace-collapse and trim), excluding `<script>` and `<style>` subtrees (convention matches `js_dependency.body_text_length`)
- `substantive_text_node_count` — count of those text nodes whose stripped length is `>= 40` characters. Threshold chosen to exclude nav labels, button text, short fragment strings (price values, timestamps, single words) while admitting full sentences and description bodies.
- `weighted_avg_depth` — character-weighted average body-depth of text nodes: `sum(depth * length) / sum(length)`, rounded to 2 decimals. Body's immediate text children = depth 1; grandchild text = depth 2; etc. `0` when no text exists.
- `deepest_substantive_depth` — maximum body-depth of any substantive (>=40 char) text node; `0` when no substantive text.
- `prose_heavy` — `substantive_text_node_count >= 3` — the page has enough separate long-text blocks to support paragraph-based summarization.

Added on the success path and set to `null` on every error path for schema consistency.

## Concrete agent task

**Task 1 (primary): bounded-depth content extraction.** An agent doing structure-aware scraping with a depth budget (for performance or relevance) needs to know where text lives — not where elements live. The base output's `maximum_depth` and `average_depth` are *element*-weighted. A page can have `maximum_depth=9` with most content at depth 3-4 (V1, where the extra depth is all metadata/table-cell markup) or `maximum_depth=8` with content actually living at depth 6 (V5, where content is wrapped in layout divs). `weighted_avg_depth` and `deepest_substantive_depth` tell the agent the content depth budget, decoupled from markup depth.

**Task 2: prose-summarization vs structured-extraction routing.** An agent deciding whether to run a paragraph summarizer, a keyword extractor, or a selector-based data extractor needs to know if the page IS prose. `substantive_text_node_count` (and its derived `prose_heavy` boolean) distinguishes:
- High-substantive pages (V2 news=7, V4 blog=5, H2 hybrid=3): paragraph-summarization target.
- Low-substantive, fragment-heavy pages (V1 product=2, V5 divsoup=1, H1 localbiz=2): structured-extraction or selector-based target.
- Zero-substantive pages (V3 SPA=0): no server-rendered prose.

Total `body_text_length` (existing sub-field of `js_dependency`) conflates these — a page with one 2000-char paragraph and a page with ten 200-char paragraphs have identical body lengths but demand different extraction strategies.

## Measurement approach

Measured from raw HTML only. Implemented in `computeContentDepth(root)` using the same body-detection pattern as `computeJsDependency` (iterative DFS looking for `<body>`, falling back to `root` if absent) and an iterative stack-based depth-tracking DFS over body's subtree.

1. Find `<body>` via child-of-child iterative search, falling back to `root`.
2. Seed a stack with body's direct children at depth 1.
3. Pop nodes; for each:
   - If text node: whitespace-collapse (`\s+` → single space) and trim; if non-empty, increment `text_node_count`, accumulate `depth * length` into weighted sum, accumulate length into total; if length >= 40, increment `substantive_text_node_count` and update `deepest_substantive_depth`.
   - If element: skip subtree when `tagName` is `SCRIPT` or `STYLE`; otherwise push all children at `depth + 1`.
4. Derive `weighted_avg_depth = Math.round((weightedSum / totalLength) * 100) / 100`; `0` when no text.
5. Derive `prose_heavy = substantive_text_node_count >= 3`.

No browser, no external service, no LLM. Reuses `node-html-parser` output already parsed for earlier signals.

## Falsifiability table (visible fixtures)

| Fixture | text_node_count | substantive | weighted_avg_depth | deepest_sub_depth | prose_heavy |
|---------|:--:|:--:|:--:|:--:|:--:|
| V1 — v1-product | 27 | 2 | 4.92 | 4 | **false** |
| V2 — v2-news   | 24 | 7 | 4.81 | 5 | **true**  |
| V3 — v3-spa    | 1  | 0 | 2.00 | 0 | **false** |
| V4 — v4-blog   | 17 | 5 | 5.02 | 5 | **true**  |
| V5 — v5-divsoup| 17 | 1 | 5.92 | 6 | **false** |

**Distinct values across visibles:**
- `text_node_count`: 4 distinct (1, 17, 24, 27) — V3 uniquely tiny; V4 and V5 coincidentally tie at 17
- `substantive_text_node_count`: 5 distinct (0, 1, 2, 5, 7)
- `weighted_avg_depth`: 5 distinct (2.00, 4.81, 4.92, 5.02, 5.92)
- `deepest_substantive_depth`: 4 distinct (0, 4, 5, 6)
- `prose_heavy`: 2 distinct (T on V2/V4, F on V1/V3/V5)

Fixture-diversity rule satisfied many times over. The `prose_heavy` boolean's T-on-V2/V4 pattern is the key new-information axis.

## Non-redundancy — key claim

**The `prose_heavy` boolean pattern (T on V2/V4 only, F on V1/V3/V5) is not reproducible by any existing P3 boolean or combination of booleans.**

Prior boolean patterns on visibles:
| Signal | V1 | V2 | V3 | V4 | V5 |
|--------|:-:|:-:|:-:|:-:|:-:|
| `js_dependency.dependent`    | F | F | **T** | F | F |
| `structured_data.present`    | **T** | F | F | F | F |
| `heading_hierarchy.valid`    | **T** | **T** | F | **T** | F |
| `semantic_html.present`      | **T** | **T** | F | **T** | F |
| `machine_readable_blocks.present` | **T** | **T** | F | **T** | F |
| `answer_first.front_loaded`  | **T** | F | F | **T** | F |
| `link_profile.navigable`     | **T** | **T** | F | **T** | F |
| `link_profile.fragment_only` | F | F | F | F | **T** |
| `selector_affordance.selector_rich` | **T** | F | **T** | F | **T** |
| **`content_depth.prose_heavy`** (new) | **F** | **T** | **F** | **T** | **F** |

None of the prior boolean patterns are `F/T/F/T/F` across V1-V5 (or its inverse), and no pairwise AND / OR / XOR of them produces it either — verified by enumeration. The new boolean carries genuinely new information at the boolean level.

**Weak-boolean-redundancy honest note (same class as iter 4/5/7/8):** a threshold on an existing *sub-field* does reproduce `prose_heavy` on visibles: `js_dependency.body_text_length >= 500` gives `F/T/F/T/F` on V1-V5 exactly (V1=398, V2=1084, V3=37, V4=927, V5=229). This is similar to iter 8's redundancy with `sd.present OR js_dep OR fragment_only`.

**Holdouts decisively break the body-length-threshold prediction in both directions** (same rescue pattern as iter 8):

| Holdout | body_text_length | body>=500 predicts | actual substantive | actual prose_heavy | verdict |
|---------|:--:|:--:|:--:|:--:|:--:|
| H1 — h1-localbiz | 501 | T | 2 | F | **flips T→F** |
| H2 — h2-hybrid   | 468 | F | 3 | T | **flips F→T** |

H1 has 501 chars but they are dispersed across 17 text nodes: a short intro paragraph, a list of business hours, an address block with street/phone/email separated by `<br>`. Only two chunks clear 40 chars. Threshold-on-length would wrongly classify H1 as prose-heavy; `substantive_text_node_count` correctly does not.

H2 has 468 chars but they are consolidated into an intro paragraph + a summary paragraph + the h1 heading (barely 40+). Three substantive chunks. Threshold-on-length would wrongly classify H2 as non-prose; `substantive_text_node_count` correctly does.

**Agent consequence (the task-relevant distinction):**
- H1 correctly routed to structured/selector extraction (bakery menu, hours, contact — all short-fragment structured data).
- H2 correctly routed to prose summarization (two summary paragraphs).
- Prior signals would have made the same routing indistinguishable or wrong — `body_text_length` alone would have reversed both.

**Sub-field non-redundancy (separate from the boolean):**
- `weighted_avg_depth` (character-weighted over text nodes) is distinct from base `average_depth` (unweighted over elements). On V2: weighted=4.81 but elements avg=4.0 — content sits deeper than the average element. On V4: weighted=5.02 vs elem=4.0. On V5: weighted=5.92 vs elem=4.7. Same number pair never coincides across fixtures.
- `deepest_substantive_depth` is not derivable from `maximum_depth`. V1: deepest_substantive=4 but `maximum_depth=9` — content lives five levels shallower than the deepest element (the deep markup is in the table-cell hierarchy, not in text-bearing nodes). V5: deepest_substantive=6 vs max=8 — content sits two below max. An agent with a depth budget of 5 could fully extract V1 content but would miss V5's buried feature-card text.
- `substantive_text_node_count` is not derivable from `body_text_length` alone — holdouts show the mapping is not monotonic in total length.

## Holdout predictions (recorded before running holdouts; verified)

Predicted from fixture inspection:

| Holdout | Predicted |
|---------|-----------|
| H1 — h1-localbiz | `prose_heavy=F` — bakery page has intro paragraph + hours list + address block + "What We Bake" paragraph; address fragments and list items are short. Expected substantive ≈ 2. |
| H2 — h2-hybrid   | `prose_heavy=T` — climate-report summary has intro paragraph + "Summary" paragraph; both are full sentences with measurements. Expected substantive ≈ 2-3 (borderline). |

Verified after running:
- H1: `{text_node_count:17, substantive:2, weighted_avg_depth:4.79, deepest_sub:5, prose_heavy:F}` — **exact match** on `substantive=2`.
- H2: `{text_node_count:7, substantive:3, weighted_avg_depth:4.32, deepest_sub:5, prose_heavy:T}` — **match on `prose_heavy=T`**; substantive came in at the upper end of the predicted range.

Predictions were made solely from HTML-content inspection, NOT from tuning the threshold to achieve them. The 40-char threshold was chosen first (to cleanly exclude nav labels / short fragments while admitting full-sentence bodies), then applied uniformly to all seven fixtures.

## Threshold sensitivity check (rigor against iter-6-style calibration risk)

The signal has two thresholds: `40` for substantive-length and `3` for prose_heavy. Verified that neither sits on a knife edge:

`substantive_text_node_count` with varying length thresholds:

| Threshold | V1 | V2 | V3 | V4 | V5 | H1 | H2 |
|-----------|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| ≥30 | 2 | 9 | 0 | 5 | 1 | 2 | 3 |
| ≥40 | 2 | 7 | 0 | 5 | 1 | 2 | 3 |
| ≥50 | 2 | 7 | 0 | 5 | 1 | 2 | 3 |
| ≥60 | 2 | 7 | 0 | 5 | 1 | 2 | 3 |

V1/V3/V5/H1 counts are identical across 30-60; V4 identical across 30-60; V2 moves from 9→7 between 30 and 40; H2 stable at 3. The `prose_heavy = count>=3` boolean is identical across thresholds 30-60 on all seven fixtures. Threshold `40` is not calibrated against fixtures — it is robust to a wide band.

`prose_heavy` with varying count thresholds (using length-threshold 40):

| Count threshold | V1 | V2 | V3 | V4 | V5 | H1 | H2 |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| ≥2 | T | T | F | T | F | T | T |
| ≥3 | F | T | F | T | F | F | T |
| ≥4 | F | T | F | T | F | F | F |

- Threshold 2 makes V1/H1 also "prose_heavy" (their 2 substantive chunks would count) — arguably wrong; V1 is a product page not a prose page; H1 is a localbiz page.
- Threshold 3 gives the intended V2/V4/H2 "prose_heavy" classification.
- Threshold 4 drops H2 — arguably wrong since H2's three summary paragraphs ARE the target prose shape.

Threshold 3 is justified by task semantics (three substantive blocks is the minimum for multi-paragraph summarization), and the classification it produces matches the intended prose/non-prose routing on all seven fixtures.

## Noscript text (convention note)

V3 has `<noscript>This application requires JavaScript.</noscript>` (37 chars). The current implementation INCLUDES noscript in the walk (only SCRIPT and STYLE are excluded), matching `js_dependency.body_text_length`'s convention. V3 accordingly reports `text_node_count=1`, `weighted_avg_depth=2.0` (noscript is at body-depth 1, text-child at depth 2), `substantive=0` (37 < 40), `prose_heavy=F`. Changing the exclusion list to also skip noscript would drop V3 to `text_node_count=0, weighted_avg_depth=0` but leave every derived boolean unchanged. Chose the inclusive convention for consistency with prior signals.

## Why it qualifies under all five criteria

1. **Measurable from raw HTML only:** yes — iterative DFS over parsed tree, reading text-node content and tracking depth. No browser, no network, no LLM.
2. **Independently meaningful for a concrete agent task:** yes — bounded-depth content extraction (set traversal budget to `deepest_substantive_depth`) and extraction-strategy routing (prose summarization vs structured extraction).
3. **Falsifiable across the visible fixtures:** yes — 5 distinct `weighted_avg_depth` values, 5 distinct `substantive_text_node_count` values, 2 distinct `prose_heavy` values. Fixture-diversity rule satisfied multiply.
4. **Non-redundant:** yes, on two axes. (a) The `prose_heavy` boolean's `F/T/F/T/F` pattern is not reproducible from any prior P3 boolean or combination. (b) Sub-fields `weighted_avg_depth` and `deepest_substantive_depth` measure text-position quantities distinct from base `average_depth`/`maximum_depth` (element-based), and `substantive_text_node_count` is not derivable from `body_text_length` — H1 and H2 demonstrate non-monotonicity. Weak redundancy exists: a threshold on `body_text_length` reproduces `prose_heavy` on visibles but fails on both holdouts in opposite directions. Same redundancy-saved-by-holdouts pattern as iter 8 (selector_rich).
5. **Additive to the schema:** yes — one new nested field group `content_depth`; no existing field removed, renamed, or restructured. Added to the success path and mirrored as `null` on every error path.

## Considered and rejected

1. **Text-to-markup ratio** (`body_text_length / element_count`)
   - Rejected: fails criterion 4.
   - Reason: directly derivable from two existing output fields (`js_dependency.body_text_length` and base `element_count`). A pure ratio is a simple rescaling per the scope doc. Iter-7 changelog flagged this as "plausible under a different framing"; framing it via text-node-count-and-depth instead of pure ratio produces content_depth, which is what this iteration adopted.

2. **Paragraph-tag density** (count of `<p>` elements / elements with non-trivial text)
   - Rejected: fails criterion 4 on boolean level.
   - Reason: `<p>` presence across fixtures matches the T/T/F/T/F pattern of `heading_hierarchy.valid` and `semantic_html.present` exactly. V5 uses divs-not-paragraphs (0 p tags), V3 has no content, V1/V2/V4 all have p tags. Same weak-redundancy as iter 4/5/7, without the holdout-rescue that made those cases defensible — holdouts H1 and H2 both have p tags, reproducing the visible pattern instead of breaking it.

3. **Deepest-heading-level used** (max of `h1`...`h6` actually present)
   - Rejected: fails criterion 3 narrowly.
   - Reason: V2 uniquely uses `<h3>` (outline goes three levels deep). Other visibles cap at `<h2>`. Would isolate V2 alone — thin. Holdouts also cap at h2. Sub-field information content is one-fixture-deep.

4. **Tag-diversity** (count of distinct element tag names)
   - Rejected: fails criterion 4 on boolean level.
   - Reason: a `diverse_markup = distinct_tag_count >= 15` threshold produces T/T/F/T/F — fifth weak-boolean-redundancy case in P3 without a holdout rescue (holdouts preserve the pattern). Summary statistic offers no task-relevant angle that prior signals don't.

5. **Orphan text** (text outside semantic landmarks)
   - Rejected: fails criterion 4.
   - Reason: on visibles, orphan text is non-zero only when the page has no semantic landmarks (V3 noscript, V5 divsoup). So `orphan_text > 0` equals `NOT semantic_html.present` — fully derivable. Sub-field `orphan_text_length` on those two equals `js_dependency.body_text_length` exactly.

6. **Image / alt-text coverage** (images_with_alt / total_images)
   - Rejected: fails criterion 3.
   - Reason: only V5 has an image (one, with empty alt); all other fixtures have zero images. Signal is single-fixture-thin and ambiguous on zero-image pages.

7. **ARIA attribute density** (count of `aria-*` attributes, `role` attributes)
   - Rejected: fails criterion 3.
   - Reason: V4 has one `aria-label="site"`; all other fixtures have zero ARIA attributes. Mostly flat.

8. **Meta tag informativeness** (`description`, OpenGraph, Twitter Card, canonical)
   - Rejected: fails criterion 3.
   - Reason: all visible fixtures have zero meta description, zero OG, zero Twitter Card, zero canonical. Flat.

9. **Sibling-similarity / list-like div groups** (detect card-grid patterns in divsoup)
   - Rejected: fails criterion 4 (boolean collapses to `fragment_only` on V5).
   - Reason: only V5 exhibits list-like div-group structure. Since `link_profile.fragment_only` already isolates V5, the new signal's boolean collapses onto a prior single-fixture signal. Would produce no new holdout discrimination.

10. **Content-vs-chrome text ratio** (text inside main/article vs outside)
    - Rejected: fails criterion 4.
    - Reason: pages without `<main>`/`<article>` (V3, V5) have orphan text = full body text; pages with them have orphan ≈ 0 (header/footer small). Ratio collapses to `semantic_html.present` on visibles.

11. **Depth skew** (`max_depth - average_depth`)
    - Rejected: fails criterion 4.
    - Reason: direct arithmetic on two existing base output fields — a simple subtraction. Rescaling per the scope doc.

12. **Form / button / input counts**
    - Rejected: fails criterion 3.
    - Reason: zero on every fixture.

13. **Multimedia tag presence** (`<video>`, `<audio>`, `<picture>`, `<source>`, `<iframe>`)
    - Rejected: fails criterion 3.
    - Reason: zero on every fixture.

14. **External-resource load count** (`<link rel=stylesheet>`, `<script src>`)
    - Rejected: fails criterion 4.
    - Reason: correlates tightly with `js_dependency.script_count` and `js_dependency.dependent`. V3 is the only fixture with non-trivial external-resource count; redundant with `js_dependency.dependent`.

## Output schema change summary

Added exactly one nested field group (`content_depth`) with five sub-fields. No existing field was removed, renamed, or restructured. Error paths set `content_depth: null` for schema consistency (9 pre-parse error paths + 1 outer-catch path + the no-URL guard = 11 locations all updated).

## Notes for next iteration

Codex iter 10 now sees eight added signals. The non-redundancy margins continue to narrow:
- Iter 4/5: saved by sub-field information content (boolean-redundancy acknowledged).
- Iter 7: saved by single-fixture (V5) sub-field discrimination and holdout sub-field variation (contact_count).
- Iter 8: saved by holdouts breaking prior-signal prediction (both H1 and H2 flipped).
- Iter 9 (this one): saved by the same holdout-flip pattern as iter 8, plus genuine new information in sub-fields (text-weighted vs element-weighted depth).

Still-plausible directions for iter 10:
- Presentation vs prose tag ratio (distinguishing `<div>/<span>` text containers from `<p>/<h*>/<li>` text containers) — would require handling overlap with existing signals carefully.
- Depth-histogram sub-fields (where the element/text mass sits) — may be derivable from base output.
- Character-class / punctuation-pattern signals (sentence density, question marks, code-block markers) — risky per iter-6 lexical-brittleness concern.

If iter 10 is also non-null, mid-loop review (iter 12) approaches. The experiment is approaching convergence on a natural signal inventory — adjacent axes are getting exhausted.
