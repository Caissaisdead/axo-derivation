# P-3 Iteration 2 — GPT/Codex — structured_data signal

**Model:** GPT/Codex (Model B, even iterations)  
**Parameter:** 3 — Coverage Completeness (AXO-specific signals)  
**Result:** NON-NULL — added new signal `structured_data`  
**Starting script:** `P-3/iteration-1.js`  
**Output script:** `P-3/iteration-2.js`

## Signal name and output fields

Added one new nested field group:

```json
"structured_data": {
  "json_ld_script_count": <integer>,
  "microdata_node_count": <integer>,
  "rdfa_node_count": <integer>,
  "schema_types": [<string>, ...],
  "present": <boolean>
}
```

- `json_ld_script_count` — count of `<script type="application/ld+json">` blocks
- `microdata_node_count` — count of elements carrying any microdata attribute (`itemscope`, `itemtype`, `itemprop`)
- `rdfa_node_count` — count of elements carrying RDFa-style attributes (`typeof`, `property`, `vocab`, `resource`, `prefix`)
- `schema_types` — sorted unique `@type` values extracted from valid JSON-LD blocks
- `present` — `true` if any JSON-LD, microdata, or RDFa is present

The field group is added on the success path and set to `null` on every error path for schema consistency.

## Concrete agent task

**Task:** extract product/business facts without heuristic scraping.

When an agent is asked to answer “What is this product called, what does it cost, and is it in stock?” or “What business is this page about?”, structured data is the shortest reliable path. A page with JSON-LD Product/Offer markup gives the agent machine-readable facts immediately; a page without structured data forces brittle DOM scraping and text heuristics.

This is independently meaningful from `js_dependency`. A page can be fully server-rendered and still be hostile to extraction because it omits schema markup.

## Measurement approach

Everything is measured from raw HTML only using the existing parser output.

1. Walk the parsed tree once.
2. For each element:
   - count JSON-LD scripts by `type="application/ld+json"`
   - count microdata nodes if they carry `itemscope`, `itemtype`, or `itemprop`
   - count RDFa nodes if they carry `typeof`, `property`, `vocab`, `resource`, or `prefix`
3. For each JSON-LD script, parse the raw text as JSON and recursively collect every string-valued `@type`.
4. Derive `present` from whether any of the three structured-data channels were observed.

No browser, external service, or LLM is used.

## Falsifiability table (visible fixtures)

| Fixture | Current output (value or absence) | New output field value |
|---------|-----------------------------------|------------------------|
| V1 — v1-product | `js_dependency.dependent = false` | `{"json_ld_script_count":1,"microdata_node_count":2,"rdfa_node_count":0,"schema_types":["AggregateRating","Brand","Offer","Product"],"present":true}` |
| V2 — v2-news | `js_dependency.dependent = false` | `{"json_ld_script_count":0,"microdata_node_count":0,"rdfa_node_count":0,"schema_types":[],"present":false}` |
| V3 — v3-spa | `js_dependency.dependent = true` | `{"json_ld_script_count":0,"microdata_node_count":0,"rdfa_node_count":0,"schema_types":[],"present":false}` |
| V4 — v4-blog | `js_dependency.dependent = false` | `{"json_ld_script_count":0,"microdata_node_count":0,"rdfa_node_count":0,"schema_types":[],"present":false}` |
| V5 — v5-divsoup | `js_dependency.dependent = false` | `{"json_ld_script_count":0,"microdata_node_count":0,"rdfa_node_count":0,"schema_types":[],"present":false}` |

**Distinct values across visibles:** at least two (`present: true` on V1, `false` on V2-V5). The signal is therefore falsifiable on the visible fixture set.

## Why it qualifies under all five criteria

1. **Raw HTML only:** yes — parsed DOM tree plus JSON.parse on script contents.
2. **Concrete agent task:** yes — direct extraction of product/business facts.
3. **Falsifiable across visibles:** yes — V1 differs from the rest.
4. **Non-redundant:** yes — no existing field captures schema markup presence or extracted `@type` values.
5. **Additive:** yes — one new nested field group, no renames or restructuring.

## Considered and rejected

1. **Visual prominence / above-the-fold answer formatting**
   - Rejected: fails criterion 1.
   - Reason: requires browser rendering/layout to know what is visually prominent or above the fold.

2. **External entity validation (geocoding address, confirming organization identity)**
   - Rejected: fails criterion 1.
   - Reason: requires external services/APIs, which are explicitly excluded by `P3_SCOPE.md`.

3. **Single blended “scraping friendliness” score**
   - Rejected: fails criterion 4.
   - Reason: would be a redundant composite/rescaling of existing and future fields rather than a new independently measurable signal.

4. **JSON output reshaping for cleaner grouping**
   - Rejected: fails criterion 5.
   - Reason: output restructuring belongs to Parameter 4, not P3.
