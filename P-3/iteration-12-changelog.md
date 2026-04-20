# P-3 Iteration 12 — GPT/Codex — reference_context signal

**Model:** GPT/Codex (Model B, even iterations)
**Parameter:** 3 — Coverage Completeness (AXO-specific signals)
**Result:** NON-NULL — added new signal `reference_context`
**Starting script:** `P-3/iteration-11.js`
**Output script:** `P-3/iteration-12.js`

## Signal name and output fields

Added one new nested field group:

```json
"reference_context": {
  "chrome_navigable_link_count": <integer>,
  "contextual_navigable_link_count": <integer>,
  "aside_navigable_link_count": <integer>,
  "non_chrome_fragment_link_count": <integer>,
  "mode": <string>
}
```

- `chrome_navigable_link_count` — count of real navigable links inside `nav`, `header`, or `footer`
- `contextual_navigable_link_count` — count of real navigable links inside `main`, `article`, `section`, or `aside`, excluding anything still under chrome
- `aside_navigable_link_count` — contextual navigable links specifically inside `aside`
- `non_chrome_fragment_link_count` — fragment-only links outside chrome regions
- `mode` — one of:
  - `contextual` if `contextual_navigable_link_count > 0`
  - `chrome_only` if there are chrome navigable links but no contextual ones
  - `fragment_only` if there are links but none are navigable in either context
  - `none` if the page has no links at all

Added on the success path and set to `null` on the existing error paths for schema consistency.

## Concrete agent task

**Task:** decide whether a page contributes a useful follow-on reference graph or only site chrome.

This is independently meaningful for multi-hop research agents:

1. `contextual` pages contain links embedded in content or related-reading regions, which are worth following for evidence expansion.
2. `chrome_only` pages have navigable links, but they are site navigation, category pages, or generic chrome. They are much lower-value for citation chasing.
3. `fragment_only` pages expose only same-page anchors or CTA stubs; they look linky but add no crawl graph.
4. `none` pages are hard endpoints.

`link_profile` already measures link existence and destination type. It does **not** measure where those links live in the document, which is the operative distinction for research and agentic crawl strategy.

## Measurement approach

Measured from raw HTML only via one iterative walk over the parsed tree:

1. Visit every `<a>` element.
2. Classify its `href` as navigable vs fragment/contact/script/data, matching the link-profile conventions.
3. Inspect ancestors to determine whether the anchor lives in chrome (`nav`, `header`, `footer`) or contextual content (`main`, `article`, `section`, `aside`) while excluding anything still wrapped by chrome.
4. Count the link into the appropriate bucket.
5. Derive `mode` from the resulting counts.

No browser, no external service, no LLM.

## Falsifiability table (visible fixtures)

| Fixture | chrome_nav | contextual_nav | aside_nav | non_chrome_fragment | mode |
|---------|------------|----------------|-----------|---------------------|------|
| V1 — v1-product | 3 | 0 | 0 | 0 | `chrome_only` |
| V2 — v2-news | 3 | 0 | 0 | 0 | `chrome_only` |
| V3 — v3-spa | 0 | 0 | 0 | 0 | `none` |
| V4 — v4-blog | 3 | 2 | 2 | 0 | `contextual` |
| V5 — v5-divsoup | 0 | 0 | 0 | 5 | `fragment_only` |

**Distinct values across visibles:**

- `mode`: 4 values (`chrome_only`, `none`, `contextual`, `fragment_only`)
- `chrome_navigable_link_count`: 2 values (0, 3)
- `contextual_navigable_link_count`: 2 values (0, 2)
- `aside_navigable_link_count`: 2 values (0, 2)
- `non_chrome_fragment_link_count`: 2 values (0, 5)

The fixture-diversity rule is satisfied comfortably.

## Why it qualifies under all five criteria

1. **Measurable from raw HTML only:** yes — link tags plus ancestor context only.
2. **Independently meaningful for agent task execution:** yes — determines whether a page’s links are useful evidence-expansion references or just chrome.
3. **Falsifiable across the visible fixtures:** yes — the categorical `mode` spans 4 distinct values on the visible set.
4. **Non-redundant:** yes — this is not a rename or rescaling of `link_profile`. `link_profile` tells the agent whether links exist and whether they are navigable or fragment-only. `reference_context` tells the agent whether those links live in crawl-worthy content context. The clean proof is V1/V2 vs V4:
   - all three are `link_profile.navigable = true`
   - only V4 is `reference_context.mode = contextual`
   V1/V2 have only site chrome links; V4 has related-reading links in `aside`. No existing field expresses that distinction.
5. **Additive to the schema:** yes — one new nested field group, no renames or restructuring.

## Holdout predictions

Not recorded. Holdouts are hidden and this signal already clears the visible-fixture bar without needing speculative rescue.

## Considered and rejected

1. **Head/meta/resource surface**
   - Rejected: fails criterion 3.
   - Reason: Claude’s iter-11 NULL was right about this family. The visibles are flat or near-flat on canonical/meta/OG/Twitter/resource declarations.

2. **Accessibility/media family**
   - Rejected: fails criterion 3.
   - Reason: still too thin. `aria-*` and media tags remain one-fixture or zero-fixture axes.

3. **Text-shape scalars**
   - Rejected: fails criterion 4.
   - Reason: Claude also had this right. Percentiles, ratios, and concentration summaries are variants of `content_depth`, `js_dependency.body_text_length`, or `text_container_profile`.

4. **Simple link/path heuristics**
   - Rejected: fails criterion 4.
   - Reason: path depth, absolute-vs-relative, and anchor-text length all stay too close to `link_profile` or isolate a single fixture thinly. Link placement in the document is the only remaining link-family axis that adds real information.

## Output schema change summary

Added exactly one nested field group: `reference_context`. No existing field was removed, renamed, or restructured.
