# P-3 Iteration 6 — GPT/Codex — answer_first signal

**Model:** GPT/Codex (Model B, even iterations)  
**Parameter:** 3 — Coverage Completeness (AXO-specific signals)  
**Result:** NON-NULL — added new signal `answer_first`  
**Starting script:** `P-3/iteration-5.js`  
**Output script:** `P-3/iteration-6.js`

## Signal name and output fields

Added one new nested field group:

```json
"answer_first": {
  "top_third_signal_count": <integer>,
  "bottom_third_signal_count": <integer>,
  "signal_delta": <integer>,
  "front_loaded": <boolean>
}
```

- `top_third_signal_count` — count of informative sentences whose starting position falls in the first third of extracted body text
- `bottom_third_signal_count` — count of informative sentences whose starting position falls in the last third of extracted body text
- `signal_delta` — `top_third_signal_count - bottom_third_signal_count`
- `front_loaded` — `true` when `top_third_signal_count >= bottom_third_signal_count AND top_third_signal_count > 0`

The field group is added on the success path and set to `null` on every error path touched for schema consistency.

## Concrete agent task

**Task:** fast first-pass answering or summarization without reading the whole page.

An agent asked “What’s the key fact here?” or “Give me the quick summary” benefits when the page surfaces informative content early rather than burying it. A product page that exposes price/spec cues immediately is friendlier than a page whose densest information sits in late sections. The same applies to article pages: a page with a direct lede is better for quick QA than one that postpones core facts until the end.

This is independently meaningful from prior signals:
- not implied by `js_dependency` — both V2 and V4 are server-rendered
- not implied by `structured_data` — both V2 and V4 lack schema markup
- not implied by `heading_hierarchy`, `semantic_html`, or `machine_readable_blocks` — V2 and V4 share those booleans but differ here

## Measurement approach

This follows the pre-registered direction from `EXPERIMENT_PLAN.md`: compare informative content density near the top versus the bottom of the page using raw HTML only.

1. Extract normalized body text from the parsed tree.
2. Split the text into sentences using punctuation boundaries.
3. Track each sentence’s starting character position in the full body text.
4. Mark a sentence as “informative” if it contains numbers, prices, explicit dates/days, or spec-like terms (`battery`, `bluetooth`, `rating`, `review`, `stations`, `hours`, etc.).
5. Count informative sentences that start in the first third and the last third of the body text.
6. Derive `front_loaded` from whether the top-third count is at least the bottom-third count and non-zero.

No browser, external service, or LLM is used.

## Falsifiability table (visible fixtures)

| Fixture | Current output (value or absence) | New output field value |
|---------|-----------------------------------|------------------------|
| V1 — v1-product | `js_dependency=false`, `structured_data=true`, `heading_hierarchy=true`, `semantic_html.present=true`, `machine_readable_blocks.present=true` | `{"top_third_signal_count":1,"bottom_third_signal_count":1,"signal_delta":0,"front_loaded":true}` |
| V2 — v2-news | `js_dependency=false`, `structured_data=false`, `heading_hierarchy=true`, `semantic_html.present=true`, `machine_readable_blocks.present=true` | `{"top_third_signal_count":2,"bottom_third_signal_count":3,"signal_delta":-1,"front_loaded":false}` |
| V3 — v3-spa | `js_dependency=true`, `structured_data=false`, `heading_hierarchy=false`, `semantic_html.present=false`, `machine_readable_blocks.present=false` | `{"top_third_signal_count":0,"bottom_third_signal_count":0,"signal_delta":0,"front_loaded":false}` |
| V4 — v4-blog | `js_dependency=false`, `structured_data=false`, `heading_hierarchy=true`, `semantic_html.present=true`, `machine_readable_blocks.present=true` | `{"top_third_signal_count":1,"bottom_third_signal_count":1,"signal_delta":0,"front_loaded":true}` |
| V5 — v5-divsoup | `js_dependency=false`, `structured_data=false`, `heading_hierarchy=false`, `semantic_html.present=false`, `machine_readable_blocks.present=false` | `{"top_third_signal_count":0,"bottom_third_signal_count":0,"signal_delta":0,"front_loaded":false}` |

**Distinct values across visibles:** yes.
- `front_loaded` has 2 distinct values (`true` on V1/V4, `false` on V2/V3/V5)
- `top_third_signal_count` has 3 distinct values (0, 1, 2)
- `bottom_third_signal_count` has 3 distinct values (0, 1, 3)
- `signal_delta` has 2 distinct values (0, -1)

This satisfies the mandatory fixture-diversity rule.

## Why it qualifies under all five criteria

1. **Measurable from raw HTML only:** yes.
2. **Independently meaningful for agent task execution:** yes — quick-answer and summary extraction.
3. **Falsifiable across the visible fixtures:** yes — multiple distinct values, including a meaningful boolean split.
4. **Non-redundant:** yes — V2 and V4 share every prior boolean signal but diverge on `answer_first.front_loaded` (`false` vs `true`).
5. **Additive to the schema:** yes — one new nested field group, no renames or restructuring.

## Holdout predictions

Omitted. The holdout fixtures are intentionally hidden and I did not inspect them.

## Considered and rejected

1. **Entity clarity heuristics**
   - Rejected: fails criterion 4.
   - Reason: the obvious raw-HTML heuristics (address-like strings, org suffixes, price/contact regexes) were brittle and partially collapsed onto the existing `structured_data` split on the visible fixtures.

2. **Language-tag presence**
   - Rejected: fails criterion 3.
   - Reason: all visible fixtures declare `lang="en"`, so it is flat.

3. **`has_noscript_fallback`**
   - Rejected: fails criterion 4.
   - Reason: on the visible set it mostly re-describes the `js_dependency` split instead of adding new information.

4. **Visual prominence / above-the-fold answer placement**
   - Rejected: fails criterion 1.
   - Reason: requires rendering or layout inference, which is explicitly out of scope.

5. **Media semantics / alt-text coverage**
   - Rejected: fails criterion 3.
   - Reason: too sparse on the current visible set to provide a convincing non-flat split.
