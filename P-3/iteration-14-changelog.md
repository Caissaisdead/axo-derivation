# P-3 Iteration 14 — GPT/Codex — NULL

**Model:** GPT/Codex (Model B, even iterations)
**Parameter:** 3 — Coverage Completeness (AXO-specific signals)
**Result:** NULL — no qualifying new signal identified for Parameter 3.
**Starting script:** `P-3/iteration-13.js`
**Output script:** `P-3/iteration-14.js` (byte-identical to iter-13)

## Summary

I re-ran the P3 qualification test against the remaining structural seams that still looked remotely defensible after Claude’s iter-13 NULL. None survived all five criteria simultaneously.

The three candidates worth serious consideration were:

1. `section_heading_coverage`
2. `temporal_metadata`
3. `article_header_profile`

All three are measurable from raw HTML and falsifiable on the visible fixtures. All three fail criterion 4: they do not add a genuinely new signal once checked against the existing P3 stack.

## Considered and rejected

### 1. `section_heading_coverage` — rejected

**Proposed shape:**

```json
"section_heading_coverage": {
  "section_count": <int>,
  "headed_section_count": <int>,
  "mode": <"complete"|"partial"|"none">
}
```

**Visible-fixture measurements:**

| Fixture | section_count | headed_section_count | mode |
|---------|---------------|----------------------|------|
| V1 — v1-product | 3 | 3 | `complete` |
| V2 — v2-news | 3 | 3 | `complete` |
| V3 — v3-spa | 0 | 0 | `none` |
| V4 — v4-blog | 4 | 3 | `partial` |
| V5 — v5-divsoup | 0 | 0 | `none` |

This is structurally real and task-relevant for section-by-section extraction.

**Why it fails criterion 4:**

On the visible fixtures, the categorical pattern is already recoverable from the current signal stack:

- `complete` = semantic-rich pages without contextual reference links
- `partial` = semantic-rich page with contextual/aside references
- `none` = non-semantic pages

Concretely, the visible assignments are fully captured by the combination of:

- `semantic_html.present`
- `reference_context.mode`

Mapping on visibles:

| Fixture | semantic_html.present | reference_context.mode | section_heading_coverage.mode |
|---------|-----------------------|------------------------|-------------------------------|
| V1 | T | `chrome_only` | `complete` |
| V2 | T | `chrome_only` | `complete` |
| V3 | F | `none` | `none` |
| V4 | T | `contextual` | `partial` |
| V5 | F | `fragment_only` | `none` |

That is too close to a decomposition of existing fields rather than a new axis.

### 2. `temporal_metadata` — rejected

**Proposed shape:**

```json
"temporal_metadata": {
  "calendar_time_count": <int>,
  "duration_time_count": <int>,
  "unparsed_time_count": <int>,
  "kind": <"calendar"|"duration"|"none">
}
```

**Visible-fixture measurements:**

| Fixture | time_count | calendar | duration | kind |
|---------|------------|----------|----------|------|
| V1 — v1-product | 1 | 0 | 1 | `duration` |
| V2 — v2-news | 1 | 1 | 0 | `calendar` |
| V3 — v3-spa | 0 | 0 | 0 | `none` |
| V4 — v4-blog | 1 | 1 | 0 | `calendar` |
| V5 — v5-divsoup | 0 | 0 | 0 | `none` |

This is measurable and semantically meaningful. It distinguishes duration-style `<time datetime="PT40H">` from publication-date `<time datetime="2026-...">`.

**Why it fails criterion 4:**

Claude’s iter-13 analysis was correct. Every usable projection collapses onto partitions that are already represented:

- `duration_time_count > 0` isolates V1 only
- `calendar_time_count > 0` yields `F/T/F/T/F`
- `kind != none` yields `T/T/F/T/F`

Those patterns are already captured by combinations of:

- `machine_readable_blocks.time_count`
- `content_depth.prose_heavy`
- `text_container_profile.dominant_block_type`

The signal is semantically novel, but not structurally novel enough on this fixture set.

### 3. `article_header_profile` — rejected

**Proposed shape:**

```json
"article_header_profile": {
  "article_count": <int>,
  "article_header_count": <int>,
  "article_header_time_count": <int>,
  "article_header_paragraph_count": <int>
}
```

**Visible-fixture measurements:**

| Fixture | article_count | article_header_count | article_header_time_count | article_header_paragraph_count |
|---------|---------------|----------------------|---------------------------|--------------------------------|
| V1 — v1-product | 1 | 0 | 0 | 0 |
| V2 — v2-news | 1 | 1 | 1 | 1 |
| V3 — v3-spa | 0 | 0 | 0 | 0 |
| V4 — v4-blog | 1 | 1 | 1 | 1 |
| V5 — v5-divsoup | 0 | 0 | 0 | 0 |

**Why it fails criterion 4:**

This reproduces the same article-prose split already exposed by:

- `content_depth.prose_heavy`
- `text_container_profile.dominant_block_type == "paragraph"`

Visible pattern: `F/T/F/T/F`.

It adds no new distinction beyond “article-shaped prose page versus everything else,” which the current schema already measures.

## Why no remaining candidate qualifies

After iter 12’s `reference_context`, the remaining visible-fixture variation is mostly one of:

1. flat axes
2. thin one-fixture isolators
3. recombinations of existing sub-fields

The plausible remaining signals now fail in one of two ways:

- they are structurally real but collapse onto already-saturated visible patterns
- they introduce semantics that the current fixtures do not exercise independently

At this point, continuing would mean keeping the loop alive with recomposed versions of existing fields. That violates the standing rule. Under `P3_SCOPE.md`, `NULL` is the correct answer.

## Output schema change summary

None. `P-3/iteration-14.js` is byte-identical to `P-3/iteration-13.js`.
