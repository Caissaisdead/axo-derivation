# P-3 Iteration 10 — GPT/Codex — text_container_profile signal

**Model:** GPT/Codex (Model B, even iterations)
**Parameter:** 3 — Coverage Completeness (AXO-specific signals)
**Result:** NON-NULL — added new signal `text_container_profile`
**Starting script:** `P-3/iteration-9.js`
**Output script:** `P-3/iteration-10.js`

## Signal name and output fields

Added one new nested field group:

```json
"text_container_profile": {
  "paragraph_text_node_count": <integer>,
  "list_text_node_count": <integer>,
  "tabular_text_node_count": <integer>,
  "presentational_text_node_count": <integer>,
  "heading_text_node_count": <integer>,
  "other_text_node_count": <integer>,
  "dominant_block_type": <string>
}
```

- `paragraph_text_node_count` — non-empty text nodes whose direct parent is `<p>`
- `list_text_node_count` — non-empty text nodes whose direct parent is `<li>`
- `tabular_text_node_count` — non-empty text nodes whose direct parent is `<td>` or `<th>`
- `presentational_text_node_count` — non-empty text nodes whose direct parent is `<div>` or `<span>`
- `heading_text_node_count` — non-empty text nodes whose direct parent is `<h1>` through `<h6>`
- `other_text_node_count` — all remaining non-empty text nodes
- `dominant_block_type` — the largest carrier family among `{paragraph, list, tabular, presentational}`; `none` when they are all zero; `mixed` on a non-zero tie

Added on the success path and set to `null` on the existing error paths for schema consistency.

## Concrete agent task

**Task:** choose the right extraction primitive before chunking content.

This signal is independently meaningful for agents that need to decide whether to:

1. run a paragraph summarizer (`dominant_block_type = paragraph`)
2. run a spec/table extractor (`dominant_block_type = tabular`)
3. run a div-bucket or selector-assisted fallback (`dominant_block_type = presentational`)
4. bail early or route to JS/hostile-page handling (`dominant_block_type = none`)

Existing signals tell the agent whether content exists, how deep it is, and whether the page is semantically rich. They do **not** tell it which HTML carrier family actually holds the text it should chunk.

## Measurement approach

Measured from raw HTML only via one iterative walk over the parsed body subtree:

1. Traverse all descendants of `<body>` (or `root` fallback).
2. For each non-empty text node, inspect its direct parent tag.
3. Bucket the text node into one of:
   - `paragraph`
   - `list`
   - `tabular`
   - `presentational`
   - `heading`
   - `other`
4. Derive `dominant_block_type` from the largest count among `{paragraph, list, tabular, presentational}`.

`SCRIPT` and `STYLE` subtrees are skipped, matching the prior text-oriented helpers.

No browser, no external service, no LLM.

## Falsifiability table (visible fixtures)

| Fixture | paragraph | list | tabular | presentational | heading | other | dominant_block_type |
|---------|-----------|------|---------|----------------|---------|-------|---------------------|
| V1 — v1-product | 6 | 4 | 7 | 2 | 4 | 4 | `tabular` |
| V2 — v2-news | 9 | 3 | 0 | 1 | 7 | 4 | `paragraph` |
| V3 — v3-spa | 0 | 0 | 0 | 0 | 0 | 1 | `none` |
| V4 — v4-blog | 7 | 0 | 0 | 0 | 4 | 6 | `paragraph` |
| V5 — v5-divsoup | 0 | 0 | 0 | 12 | 0 | 5 | `presentational` |

**Distinct values across visibles:**

- `dominant_block_type`: 4 values (`tabular`, `paragraph`, `none`, `presentational`)
- `paragraph_text_node_count`: 4 values (0, 6, 7, 9)
- `list_text_node_count`: 3 values (0, 3, 4)
- `tabular_text_node_count`: 2 values (0, 7)
- `presentational_text_node_count`: 4 values (0, 1, 2, 12)

The fixture-diversity rule is satisfied decisively.

## Why it qualifies under all five criteria

1. **Measurable from raw HTML only:** yes — direct parent tags of text nodes only.
2. **Independently meaningful for agent task execution:** yes — determines whether the agent should chunk by paragraphs, list items, table cells, or div/spans.
3. **Falsifiable across the visible fixtures:** yes — multiple distinct count values and 4 distinct `dominant_block_type` values.
4. **Non-redundant:** yes — no existing field measures which element family actually carries text. `content_depth` measures where text sits; `semantic_html` measures whether semantic containers exist; `machine_readable_blocks` measures presence of tables/time/address/figure elements; none of them expose text-carrier modality. The clean proof is the visible split:
   - V1 is semantic-rich and contentful but text is **tabular-dominant**
   - V2/V4 are semantic-rich and contentful but text is **paragraph-dominant**
   - V5 is non-semantic yet **presentational-dominant**
   - V3 has **none**
   Those are extraction-strategy distinctions, not renames of existing fields.
5. **Additive to the schema:** yes — one new nested field group; no renames, removals, or restructuring.

## Holdout predictions

Not recorded. Holdouts are hidden and this move does not need speculative rescue fixtures to qualify on the visible set.

## Considered and rejected

1. **Text-parent semantics boolean** (`semantic_carried = semantic_text_parents > presentational_text_parents`)
   - Rejected: weak criterion 4 case.
   - Reason: on visibles it collapses back to the familiar `V1/V2/V4` true vs `V3/V5` false pattern. The sub-counts were useful, but the boolean added nothing. That is exactly the wrong shape at this stage of P3.

2. **List-structure signal**
   - Rejected: weak criterion 4 case.
   - Reason: list counts varied, but the meaningful derived split again mirrored already-saturated structure booleans. Lists alone are too thin; text-carrier modality is the broader and cleaner version.

3. **Image / alt coverage**
   - Rejected: fails criterion 3.
   - Reason: only V5 contains any image at all. Too one-fixture-thin.

4. **Meta-tag presence** (`description`, canonical, OpenGraph, Twitter)
   - Rejected: fails criterion 3.
   - Reason: flat or near-flat across the visible fixture set.

5. **Interactive-control counts** (`form`, `input`, `button`)
   - Rejected: fails criterion 3.
   - Reason: essentially absent on the visible fixtures.

## Output schema change summary

Added exactly one nested field group: `text_container_profile`. No existing field was removed, renamed, or restructured.
