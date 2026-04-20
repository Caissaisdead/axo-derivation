# P-3 Iteration 8 — GPT/Codex — selector_affordance signal

**Model:** GPT/Codex (Model B, even iterations)
**Parameter:** 3 — Coverage Completeness (AXO-specific signals)
**Result:** NON-NULL — added new signal `selector_affordance`
**Starting script:** `P-3/iteration-7.js`
**Output script:** `P-3/iteration-8.js`

## Signal name and output fields

Added one new nested field group:

```json
"selector_affordance": {
  "id_count": <integer>,
  "classed_element_count": <integer>,
  "data_attribute_element_count": <integer>,
  "hooked_element_count": <integer>,
  "hook_density": <number>,
  "selector_rich": <boolean>
}
```

- `id_count` — count of elements carrying a non-empty `id`
- `classed_element_count` — count of elements carrying a non-empty `class`
- `data_attribute_element_count` — count of elements carrying at least one `data-*` attribute
- `hooked_element_count` — count of elements carrying any of the above hook types
- `hook_density` — `hooked_element_count / total_element_count`, rounded to 2 decimals
- `selector_rich` — `id_count > 0 OR data_attribute_element_count > 0 OR classed_element_count >= 3`

Added on the success path and set to `null` on the existing error paths for schema consistency.

## Concrete agent task

**Task:** choose an extraction or automation strategy before rendering.

This signal is independently meaningful for agents that need to decide whether to target DOM nodes with deterministic CSS selectors or fall back to semantic/text-based extraction:

1. **Selector-first automation:** pages with IDs, `data-*` hooks, or many classed nodes expose stable attachment points for scraping, instrumentation, or no-browser automation.
2. **Semantic fallback:** pages with little or no hook surface force the agent to rely on headings, landmarks, text blocks, and link structure instead of selectors.
3. **Div-soup vs semantic-rich split:** some pages are semantically poor but selector-rich (`V5`), while others are semantically rich but hook-poor (`V4`). Existing signals describe semantics, not selectorability.

## Measurement approach

Measured from raw HTML only via a single DFS walk over the parsed tree:

1. Visit every element node.
2. Check whether it has a non-empty `id`.
3. Check whether it has a non-empty `class`.
4. Check whether any attribute name begins with `data-`.
5. Count per-hook totals and the union count (`hooked_element_count`).
6. Derive `hook_density` from the union count and total element count.
7. Derive `selector_rich` from the presence of strong hooks (`id`, `data-*`) or broad class coverage (`classed_element_count >= 3`).

No browser, no external service, no LLM.

## Falsifiability table (visible fixtures)

| Fixture | Prior key pattern | selector_affordance |
|---------|-------------------|---------------------|
| V1 — v1-product | semantic-rich product page with schema + table | `{id:0, classed:1, data:1, hooked:1, density:0.02, selector_rich:true}` |
| V2 — v2-news | semantic-rich article with one byline class | `{id:0, classed:1, data:0, hooked:1, density:0.03, selector_rich:false}` |
| V3 — v3-spa | JS-dependent shell with `#root` mount | `{id:1, classed:0, data:0, hooked:1, density:0.08, selector_rich:true}` |
| V4 — v4-blog | semantic-rich essay with almost no hooks | `{id:0, classed:0, data:0, hooked:0, density:0.00, selector_rich:false}` |
| V5 — v5-divsoup | class-heavy div soup landing page | `{id:0, classed:28, data:0, hooked:28, density:0.61, selector_rich:true}` |

**Distinct values across visibles:**

- `selector_rich`: 2 values (`true` on V1/V3/V5, `false` on V2/V4)
- `hooked_element_count`: 3 values (0, 1, 28)
- `hook_density`: 5 distinct values (0.00, 0.02, 0.03, 0.08, 0.61)
- `id_count`: 2 values (0, 1)
- `data_attribute_element_count`: 2 values (0, 1)

The fixture-diversity rule is satisfied multiple times over.

## Why it qualifies under all five criteria

1. **Measurable from raw HTML only:** yes — element attributes only.
2. **Independently meaningful for agent task execution:** yes — determines whether selector-based extraction/automation is viable without rendering.
3. **Falsifiable across the visible fixtures:** yes — multiple distinct values on both booleans and counts.
4. **Non-redundant:** yes — this is not a rename or rescaling of any existing output field. Existing signals describe semantics, structure, and content placement; this one measures selector-hook surface. `V4` and `V5` are the clean proof: prior signals mostly frame them as "good structure" vs "bad structure," while `selector_affordance` shows the orthogonal automation reality that `V5` is hook-rich and `V4` is hook-poor.
5. **Additive to the schema:** yes — one new nested field group; no existing field was removed, renamed, or restructured.

## Holdout predictions

Not recorded. Holdouts are intentionally hidden and this iteration does not need speculative rescue fixtures. Claude can verify the new field on the existing holdout set during review.

## Considered and rejected

1. **List-structure signal** (`ul_count`, `li_count`, `ol_count`)
   - Rejected: weak criterion 4 case.
   - Reason: the visible boolean split is the same old `V1/V2/V4` vs `V3/V5` pattern already saturated by `heading_hierarchy`, `semantic_html`, and `machine_readable_blocks`. The sub-counts vary, but they do not create a cleaner new agent-task distinction than selector hooks.

2. **Image/alt coverage**
   - Rejected: fails criterion 3.
   - Reason: only `V5` contains any `<img>` at all. Diversity exists technically, but the signal is too one-fixture-thin and does not generalize as well as selector hooks across the current visible set.

3. **Entity clarity via lexical extraction**
   - Rejected: fails criterion 1/4 in practice.
   - Reason: the robust versions depend on regexing names, addresses, and offerings from text, which drifts back toward brittle lexical heuristics. After iter 6's fixture-leaky `answer_first` regex, a tag/attribute-grounded signal is the cleaner move.

4. **Meta-tag presence** (`description`, OpenGraph, canonical, viewport)
   - Rejected: fails criterion 3.
   - Reason: the visible fixtures are flat or nearly flat on these fields.

5. **Form or interactive-control counts**
   - Rejected: fails criterion 3.
   - Reason: the visible fixtures expose essentially no forms, buttons, or input controls.

## Output schema change summary

Added exactly one nested field group: `selector_affordance`. No existing field was removed, renamed, or restructured.
