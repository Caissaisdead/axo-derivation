# P-3 Iteration 4 — GPT/Codex — semantic_html signal

**Model:** GPT/Codex (Model B, even iterations)  
**Parameter:** 3 — Coverage Completeness (AXO-specific signals)  
**Result:** NON-NULL — added new signal `semantic_html`  
**Starting script:** `P-3/iteration-3.js`  
**Output script:** `P-3/iteration-4.js`

## Signal name and output fields

Added one new nested field group:

```json
"semantic_html": {
  "semantic_element_count": <integer>,
  "landmark_count": <integer>,
  "tags_present": [<string>, ...],
  "present": <boolean>
}
```

- `semantic_element_count` — count of semantic structural elements in the parsed document: `article`, `main`, `section`, `nav`, `header`, `footer`, `aside`
- `landmark_count` — count of landmark-style semantic elements: `header`, `nav`, `main`, `footer`, `aside`
- `tags_present` — sorted unique semantic tags actually present on the page
- `present` — `true` if at least one semantic structural element is present

The field group is added on the success path and set to `null` on every error path touched for schema consistency.

## Concrete agent task

**Task:** isolate the main content region for extraction or summarization without brittle selector guessing.

An agent trying to summarize a page or extract its main answer needs to know whether the page exposes meaningful structural boundaries. On a page with `main`, `article`, `section`, `nav`, and `aside`, the agent can segment content and suppress chrome/navigation cleanly. On a div-soup landing page, the same task degenerates into heuristics over class names and DOM position.

This is independently meaningful from the three existing P3 signals:
- not implied by `js_dependency` — V2 and V5 are both server-rendered
- not implied by `structured_data` — V2 and V4 have no schema markup but still have strong semantic structure
- not implied by `heading_hierarchy` — V1 and V2 both have valid headings, but the semantic surface still varies in degree and tag set

## Measurement approach

Measured from raw HTML only via the parsed tree.

1. Walk the parsed tree once with DFS.
2. Count any element whose tag is in the semantic set:
   - `article`, `main`, `section`, `nav`, `header`, `footer`, `aside`
3. Count the landmark subset separately:
   - `header`, `nav`, `main`, `footer`, `aside`
4. Record the distinct semantic tags observed in `tags_present`.
5. Derive `present` from whether `semantic_element_count > 0`.

No browser, no external service, and no LLM are involved.

## Falsifiability table (visible fixtures)

| Fixture | Current output (value or absence) | New output field value |
|---------|-----------------------------------|------------------------|
| V1 — v1-product | `js_dependency.dependent=false`, `structured_data.present=true`, `heading_hierarchy.valid=true` | `{"semantic_element_count":8,"landmark_count":4,"tags_present":["article","footer","header","main","nav","section"],"present":true}` |
| V2 — v2-news | `js_dependency.dependent=false`, `structured_data.present=false`, `heading_hierarchy.valid=true` | `{"semantic_element_count":9,"landmark_count":5,"tags_present":["article","footer","header","main","nav","section"],"present":true}` |
| V3 — v3-spa | `js_dependency.dependent=true`, `structured_data.present=false`, `heading_hierarchy.valid=false` | `{"semantic_element_count":0,"landmark_count":0,"tags_present":[],"present":false}` |
| V4 — v4-blog | `js_dependency.dependent=false`, `structured_data.present=false`, `heading_hierarchy.valid=true` | `{"semantic_element_count":11,"landmark_count":6,"tags_present":["article","aside","footer","header","main","nav","section"],"present":true}` |
| V5 — v5-divsoup | `js_dependency.dependent=false`, `structured_data.present=false`, `heading_hierarchy.valid=false` | `{"semantic_element_count":0,"landmark_count":0,"tags_present":[],"present":false}` |

**Distinct values across visibles:** yes.
- `present` has 2 distinct values (`true` on V1/V2/V4, `false` on V3/V5)
- `semantic_element_count` has 5 distinct values (0, 8, 9, 11)
- `landmark_count` has 4 distinct values (0, 4, 5, 6)

This satisfies the mandatory fixture-diversity rule.

## Why it qualifies under all five criteria

1. **Measurable from raw HTML only:** yes.
2. **Independently meaningful for a concrete agent task:** yes — main-content isolation / section-aware extraction.
3. **Falsifiable across the visible fixtures:** yes — multiple distinct values, including a clean `present` split.
4. **Non-redundant:** yes — V2 and V5 share `js_dependency=false` and `structured_data=false` but differ sharply on `semantic_html`; V1/V2/V4 all have `heading_hierarchy.valid=true` but still differ on semantic counts.
5. **Additive to the schema:** yes — one new nested field group, no renames or restructuring.

## Holdout predictions

Omitted deliberately. The holdouts are hidden by design, and the protocol explicitly forbids reading them. I did not try to reverse-engineer them beyond their category labels.

## Considered and rejected

1. **Semantic ratio** (`semantic_element_count / element_count`)
   - Rejected: fails criterion 4.
   - Reason: it is largely a rescaling of counts already present or introduced here. Plain counts carry the information without inventing a ratio that drifts toward P4-style score shaping.

2. **`has_noscript_fallback`**
   - Rejected: fails criterion 4.
   - Reason: on the visible fixtures it would effectively re-describe the existing `js_dependency` split, with only V3 likely positive. That is not enough new information.

3. **Language-tag presence**
   - Rejected: fails criterion 3.
   - Reason: all visible fixtures declare `lang="en"`, so the signal is flat.

4. **Visual prominence / above-the-fold answer formatting**
   - Rejected: fails criterion 1.
   - Reason: requires rendering or layout inference, which is explicitly out of scope.

5. **External entity enrichment or address validation**
   - Rejected: fails criterion 1.
   - Reason: would require external services or non-HTML data sources.

6. **Single blended content-structure score**
   - Rejected: fails criterion 4 and criterion 5.
   - Reason: composite scoring is redundant and belongs downstream, not as a new independently measurable signal.
