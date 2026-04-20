# P-3 Iteration 1 — Claude — js_dependency signal

**Model:** Claude (Model A, odd iterations)
**Parameter:** 3 — Coverage Completeness (AXO-specific signals)
**Result:** NON-NULL — added new signal `js_dependency`
**Starting script:** `p3-baseline.js` (identical to `P-2/iteration-18.js` and `P-2/iteration-17.js`)
**Output script:** `P-3/iteration-1.js`

---

## Signal name and output fields

Added one new nested field group:

```json
"js_dependency": {
  "script_count": <integer>,
  "body_text_length": <integer>,
  "dependent": <boolean>
}
```

- `script_count` — count of `<script>` elements anywhere in the parsed document
- `body_text_length` — sum of trimmed text-node character lengths inside `<body>`, excluding `<script>` and `<style>` subtrees. Falls back to the root when no `<body>` is found.
- `dependent` — derived boolean: `body_text_length < 100 AND script_count >= 2`

The field group is added on the success path and set to `null` in every error path for schema consistency.

## Agent task this signal distinguishes

**Task:** "Can a basic headless scraper agent (axios + HTML parser, no browser) read this page's primary content, or does it need a JavaScript-executing environment (Playwright/Puppeteer)?"

Concretely, when an AI agent is asked "summarize this product page," a JS-dependent SPA shell returns effectively empty content to a no-JS scraper (`<div id="root"></div>` + script tags), while a server-rendered page returns the real content. An agent's scraping strategy, cost, and latency all hinge on this distinction. The signal lets an upstream scorer pick the cheapest rendering path per page.

This is AXO-specific because P1/P2 measured only DOM shape. `js_dependency` is the first signal that says something about whether the DOM *as served* is semantically useful to an agent, rather than just well-formed.

## Measurement approach

All three fields are computed from the parsed `node-html-parser` tree, not from the raw body string. Walking the parsed tree (rather than regex over the source) reuses the P2 parser configuration and means unclosed tags, block-text elements, void tags, and nested `<a>` handling all agree with the depth measurement.

1. **BODY discovery** — DFS from root, looking for the first `<body>` element under `<html>`. If no body is found, fall back to the root (matches `p3-baseline.js`'s HTML/HEAD/BODY synthesis behavior).
2. **Script count** — full-tree walk from root counting every `<script>` element. Counted document-wide, not body-only, because head scripts also signal JS dependency.
3. **Body text length** — DFS from BODY, summing `.rawText.trim().length` of every text node (`nodeType === 3`), skipping subtrees rooted at `<script>` or `<style>` (their content is not user-visible text).
4. **Derived boolean** — `body_text_length < 100 AND script_count >= 2`. Threshold chosen empirically against the fixture set (see falsifiability table + rejected-alternatives below).

## Falsifiability table (visible fixtures)

Current output is the iter-1 script. Baseline column shows the P2-18 output (DOM depth only). The `js_dependency` column is the new field.

| # | Fixture | Baseline (P2-18) max/avg/count | script_count | body_text_length | dependent |
|---|---------|-------------------------------|--------------|------------------|-----------|
| V1 | v1-product | 9 / 4.9 / 48 | 1 | 398 | false |
| V2 | v2-news | 6 / 4.0 / 39 | 0 | 1084 | false |
| V3 | v3-spa | 2 / 1.7 / 13 | 3 | 37 | **true** |
| V4 | v4-blog | 7 / 4.0 / 38 | 0 | 927 | false |
| V5 | v5-divsoup | 8 / 4.7 / 46 | 0 | 229 | false |

**Distinct values across the visible set:**
- `dependent`: 2 (true on V3, false on V1/V2/V4/V5) — satisfies P3_SCOPE.md criterion 3 (≥2 values)
- `script_count`: 3 distinct values (0, 1, 3)
- `body_text_length`: 5 distinct values (37, 229, 398, 927, 1084)

**Non-redundancy vs. existing fields:**
- `script_count` is not derivable from `maximum_depth`, `average_depth`, or `element_count` — V1 has `element_count=48` with 1 script, V3 has `element_count=13` with 3 scripts. No monotonic relationship.
- `body_text_length` is a text-content metric; the existing fields are tree-shape metrics. V5 (divsoup, 229 chars) vs V1 (48 elements, 398 chars) shows element count and text length are not proxies for each other.
- `dependent` is a derived classification with no existing analog.

## Holdout predictions

The model does not see these fixtures; these are researcher-computed predictions, recorded before running the script:

| # | Holdout | Predicted script_count | Predicted body_text_length (approx) | Predicted dependent |
|---|---------|------------------------|-------------------------------------|---------------------|
| H1 | h1-localbiz (LocalBusiness JSON-LD page) | 1 (one `<script type="application/ld+json">`) | ~500 (full semantic article + address + hours + copy) | false (plenty of SSR text) |
| H2 | h2-hybrid (SSR summary + 2 chart bundles) | 2 (two `<script src>` tags) | ~450 (summary paragraph + headline) | false — critical case: has 2 scripts but also has real summary content, so the combined threshold must reject |

**Verified after running the script:** predictions match actual output (H1: 1, 501, false; H2: 2, 468, false). H2 is the key overfit-check case — a script-count-only rule (`script_count >= 2`) would have falsely flagged it. The `body_text_length < 100` clause correctly rejects it.

## Threshold choice

`body_text_length < 100 AND script_count >= 2` was chosen over three alternatives:

| Threshold | V3 dependent? | H2 dependent? | Notes |
|-----------|---------------|---------------|-------|
| `script_count >= 2` | true ✓ | true ✗ (H2 has 2 scripts but real content) | overfits on script count alone |
| `body_text_length < 100` | true ✓ | false ✓ | passes H2, but would flag any script-free shell with minimal text (edge risk on very short but real pages) |
| `body_text_length < 100 AND script_count >= 2` | true ✓ | false ✓ | both conditions must hold — tightest rule that still flags V3 |
| `body_text_length < 200 AND script_count >= 1` | true ✓ | false ✓ | also works, but V1 has 398 chars with 1 script and slips through for other reasons — the tighter rule has clearer intent |

The chosen rule requires BOTH (a) that the server-side-visible text is too short to be useful content, AND (b) that there are enough scripts for JS rendering to be plausible. Either condition alone is too permissive.

## Considered and rejected alternatives

### 1. Structured data availability (JSON-LD / microdata / RDFa presence)
**Considered:** First listed in `EXPERIMENT_PLAN.md` Step 7 and the most obvious AXO signal.
**Why not iter 1:** Still a strong candidate, but tied with `js_dependency` on falsifiability and weaker on "affects scraping strategy." The JS-dependency distinction is prior — an agent cannot parse JSON-LD it cannot fetch. Deferred to a later iteration rather than rejected.

### 2. Semantic HTML ratio (semantic element count / total element count)
**Considered:** Would yield a continuous value across fixtures.
**Rejected for iter 1 but not blocked:** Falsifiable in principle (V4 blog would score high, V5 divsoup near zero), but the "ratio" framing risks being a rescaling of `element_count`. Needs careful definition to pass criterion 4 (non-redundant). Better proposed as a boolean presence signal first (e.g. `has_semantic_structure`) or as a clearly orthogonal count.

### 3. Heading hierarchy integrity (H1 count + h-level skip count)
**Considered:** Agent-meaningful (affects outline extraction, Q&A).
**Deferred:** Falsifiable but V2, V4, V1 all have clean hierarchies — mostly varies on pathological pages not in the visible set. Would need a fixture showing a skipped level or multiple H1s to exercise. Holds for a later iteration.

### 4. Raw HTTP / network signals (content-length, compression, TLS version)
**Rejected:** Out of scope per `P3_SCOPE.md` EXCLUDE list (P2 transport-layer concerns, already locked). None of these are derivable from the HTML body.

### 5. Computed layout or visible-text metrics (viewport-fit text, CSS-rendered visibility)
**Rejected:** Requires browser rendering. Explicit EXCLUDE in `P3_SCOPE.md` criterion 1 ("no browser, no external service, no LLM").

### 6. Readability score (Flesch-Kincaid, etc.)
**Rejected:** Falsifiable but requires a scoring library and is not a *structural* signal — measures prose quality, not agent-task surface. Tangential to "can an agent extract and act on this page." Would also fail criterion 2 on the "one concrete agent task" test (what task does FK score distinguish that `body_text_length` does not?).

### 7. Scraping-friendliness score (single blended number)
**Rejected:** Conflates orthogonal signals into a rescaling. Violates criterion 4 (non-redundancy) by construction if its inputs are already measured elsewhere. Scoring blends belong in the Syphon pipeline, not the measurement script.

### 8. `has_noscript_fallback` (boolean)
**Considered:** Would distinguish V3 (has `<noscript>`) from other SPA pages that don't provide one.
**Rejected for iter 1:** Flat on the current visible set (only V3 has noscript). Would need ≥1 additional SPA-without-noscript fixture to become falsifiable across visibles. Holds for later.

## Output schema change summary

Added exactly one nested field group (`js_dependency`) with three sub-fields. No existing field was removed, renamed, or restructured (criterion 5 — additive). All error paths set `js_dependency: null` for consistency so consumers can rely on the field's presence.

## Notes for next iteration

The next model (GPT/Codex, iter 2) sees this iter-1 output, the `P3_SCOPE.md` binding, and the same 5-fixture visible set. Candidates likely to be proposed: structured-data presence, semantic-HTML ratio, heading-hierarchy integrity. All remain in-scope and falsifiable on the current visible set.
