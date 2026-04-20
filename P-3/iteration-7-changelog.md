# P-3 Iteration 7 — Claude — link_profile signal

**Model:** Claude (Model A, odd iterations)
**Parameter:** 3 — Coverage Completeness (AXO-specific signals)
**Result:** NON-NULL — added new signal `link_profile`
**Starting script:** `P-3/iteration-6.js`
**Output script:** `P-3/iteration-7.js`

## Signal name and output fields

Added one new nested field group:

```json
"link_profile": {
  "link_count": <integer>,
  "navigational_link_count": <integer>,
  "fragment_link_count": <integer>,
  "contact_link_count": <integer>,
  "navigable": <boolean>,
  "fragment_only": <boolean>
}
```

- `link_count` — count of `<a>` elements in the document
- `navigational_link_count` — count of `<a>` with non-empty `href` that is **not** a fragment (`#`), `mailto:`, `tel:`, `javascript:`, or `data:` URI — real navigable destinations (relative paths or absolute URLs)
- `fragment_link_count` — count of `<a>` whose `href` starts with `#` (same-page anchors)
- `contact_link_count` — count of `<a>` whose `href` starts with `mailto:` or `tel:`
- `navigable` — `navigational_link_count > 0`
- `fragment_only` — `link_count > 0 AND navigational_link_count === 0` — the "fake-nav divsoup" pattern: links exist but none lead anywhere

Added on the success path and set to `null` on every error path for schema consistency.

## Concrete agent task

**Task:** decide whether a page is a crawl source, an endpoint, or a dead-end marketing landing. Separately, detect direct-contact affordances for communication-enabled agents.

Three distinct agent behaviors depend on this:
1. **Crawl-out:** if `navigable=true`, an agent doing multi-page research can follow references. If `navigable=false`, the page is an endpoint — whatever the agent needs must be on this page.
2. **Fake-structure detection:** `fragment_only=true` signals a common divsoup pattern — nav-bar links that target same-page anchors and carry no outbound graph structure. An agent that assumes "has links ⇒ can crawl" without this signal will waste cycles resolving `#features` back to the same page.
3. **Direct contact:** `contact_count > 0` means the page exposes machine-actionable contact endpoints (`mailto:`, `tel:`). An agent tasked with "email the business" or "call for a reservation" can act on these directly without text extraction.

Independently meaningful from the six existing P3 signals:
- not implied by `js_dependency` — V3 (SPA) and V5 (divsoup) both score "no-navigation-ish" on prior signals but differ sharply here: V3 has zero links while V5 has five fragment-only links. Two different structural patterns previously conflated.
- not implied by `structured_data` — schema.org markup describes the page; link profile describes the page's outbound graph.
- not implied by `heading_hierarchy`, `semantic_html`, `machine_readable_blocks`, or `answer_first` — none capture the link graph.

## Measurement approach

Measured from raw HTML only via the parsed tree.

1. Single DFS walk over the parsed tree.
2. For each `<a>` element, increment `link_count`.
3. If the element has a non-empty `href`, classify by prefix:
   - starts with `#` → `fragment_link_count`
   - starts with `mailto:` or `tel:` (case-insensitive) → `contact_link_count`
   - not `javascript:` and not `data:` URI → `navigational_link_count`
   - `javascript:` / `data:` / empty → no bucket increment (intentionally excluded)
4. Derive `navigable` = `navigational_link_count > 0`.
5. Derive `fragment_only` = `link_count > 0 AND navigational_link_count === 0`.

No browser, no external service, no LLM.

## Falsifiability table (visible fixtures)

| Fixture | Prior booleans (js.dep, sd.present, hh.valid, sh.present, mrb.present, front_loaded) | link_profile |
|---------|----|----|
| V1 — v1-product | `(F, T, T, T, T, T)` | `{link:3, nav:3, frag:0, contact:0, navigable:T, fragment_only:F}` |
| V2 — v2-news | `(F, F, T, T, T, F)` | `{link:3, nav:3, frag:0, contact:0, navigable:T, fragment_only:F}` |
| V3 — v3-spa | `(T, F, F, F, F, F)` | `{link:0, nav:0, frag:0, contact:0, navigable:F, fragment_only:F}` |
| V4 — v4-blog | `(F, F, T, T, T, T)` | `{link:5, nav:5, frag:0, contact:0, navigable:T, fragment_only:F}` |
| V5 — v5-divsoup | `(F, F, F, F, F, F)` | `{link:5, nav:0, frag:5, contact:0, navigable:F, fragment_only:T}` |

**Distinct values across visibles:**
- `link_count`: 3 distinct (0, 3, 5)
- `navigational_link_count`: 3 distinct (0, 3, 5)
- `fragment_link_count`: 2 distinct (0, 5) — V5 isolated
- `navigable`: 2 distinct (T on V1/V2/V4, F on V3/V5)
- `fragment_only`: 2 distinct (T on V5 only, F elsewhere)
- `contact_link_count`: flat at 0 on visibles (non-flat on holdouts — see below)

Fixture-diversity rule satisfied on multiple sub-fields.

**Non-redundancy — the key claim:**

Prior signals leave V3 and V5 distinguishable only via `js_dependency.dependent` (T vs F). On all other five signals they are identical (F everywhere). V3 is a "JS-dependent content-less shell" and V5 is a "server-rendered content-less divsoup" — semantically very different pages, but the existing signal stack only captures one axis of that difference.

`fragment_only` adds a second, orthogonal axis:
- V3: fragment_only=F (no links at all)
- V5: fragment_only=T (5 fake-nav fragment links)

Prior signals cannot predict this. A caller who sees `js_dependency.dependent=F AND semantic_html.present=F AND mrb.present=F` cannot guess whether the page is empty (V5-like with no links) or divsoup with fake nav (V5-actual with fragment-only). The new signal resolves this.

Additionally, `navigable` on visibles coincides with `heading_hierarchy.valid`, `semantic_html.present`, and `machine_readable_blocks.present` on the T/T/F/T/F pattern — the same boolean-level redundancy noted in iters 4 and 5. The sub-field `navigational_link_count` has 3 distinct values where the boolean has 2, and `fragment_only` is genuinely orthogonal as shown above. The boolean-level redundancy of `navigable` alone does not disqualify the signal — the sub-fields and `fragment_only` carry the new information.

## Holdout predictions (recorded before running holdouts; verified)

Predicted prior to running the iter-7 script against holdouts:

| Holdout | Predicted link_profile |
|---------|------------------------|
| H1 — h1-localbiz | `navigable=true, contact_count>0` — a local business page is expected to expose `mailto:` and/or `tel:` contact affordances. Predicted `contact_count=2` for one of each |
| H2 — h2-hybrid | `navigable=true, contact_count=0, fragment_only=false` — hybrid SSR summary; expected to have a couple of normal navigational links, no fake-nav and no contact endpoints |

Verified after running:
- H1: `{link:5, nav:3, frag:0, contact:2, navigable:T, fragment_only:F}` — **exact prediction match** including `contact_count=2`.
- H2: `{link:2, nav:2, frag:0, contact:0, navigable:T, fragment_only:F}` — match.

Two orthogonal holdout discriminations show up:
1. `contact_count=2` on H1 — flat at 0 across every visible. The signal measures variation the visible set does not exercise; confirmed non-overfit on a new axis.
2. H2 maintains `navigable=true` — unlike `machine_readable_blocks.present=false` and `answer_first.front_loaded=false`, this signal puts H2 in the "can-be-crawled-out-of" group. The H2 profile is now: valid headings + valid semantics + navigable links + no micro-data blocks + not front-loaded. This is a richer, more discriminating holdout profile than before.

## Why it qualifies under all five criteria

1. **Measurable from raw HTML only:** yes — single DFS walk counting `<a>` elements and classifying by `href` prefix.
2. **Independently meaningful for a concrete agent task:** yes — crawl-out decisioning, fake-nav detection, direct-contact actionability.
3. **Falsifiable across the visible fixtures:** yes — 3 distinct `link_count`/`navigational_link_count` values, 2 values for `navigable`, 2 for `fragment_only` (V5 uniquely true). Fixture-diversity satisfied multiple times over.
4. **Non-redundant:** yes — `fragment_only` distinguishes V3 and V5 on a new axis independent of `js_dependency`. `contact_link_count` is orthogonal to all prior signals and exercised on H1. The boolean-level overlap on `navigable` is offset by the sub-field information content.
5. **Additive to the schema:** yes — one new nested field group; no renames, restructuring, or removals.

## Considered and rejected

1. **Image alt-text coverage ratio** (images with alt / total images)
   - Rejected: fails criterion 3.
   - Reason: only V5 has a single image (with alt). Signal is near-flat on visibles and degenerate on pages with zero images (division by zero or 0/0 edge case). Would need fixture expansion to be falsifiable.

2. **Title informativeness** (title length, word count, derived `is_informative`)
   - Rejected: fails criterion 4.
   - Reason: V3 is the only visible with a short generic title ("Dashboard"). The derived boolean would collapse to "is V3" — which is already captured by `js_dependency.dependent`. The sub-field title-length variation is not tied to a distinct agent task that prior signals miss.

3. **OpenGraph / Twitter meta tag presence**
   - Rejected: fails criterion 3.
   - Reason: all visible fixtures have zero `og:*` and `twitter:*` meta tags. Flat on visibles.

4. **Meta description presence**
   - Rejected: fails criterion 3.
   - Reason: all visible fixtures have zero `<meta name="description">`. Flat on visibles.

5. **Canonical link** (`<link rel="canonical">`)
   - Rejected: fails criterion 3.
   - Reason: zero on all visibles. Flat.

6. **Viewport meta presence**
   - Rejected: fails criterion 3.
   - Reason: viewport=1 on every fixture (all pre-built with modern boilerplate). Flat.

7. **`<ul>` / `<ol>` list presence**
   - Rejected: fails criterion 4.
   - Reason: `<ul>` presence across fixtures matches `heading_hierarchy.valid`, `semantic_html.present`, and `machine_readable_blocks.present` exactly (T on V1/V2/V4, F on V3/V5). No new discrimination on visibles. `<ol>` is flat at 0 on all fixtures.

8. **Form / button / input counts**
   - Rejected: fails criterion 3.
   - Reason: zero on every fixture. Flat.

9. **ARIA `role` attribute density**
   - Rejected: fails criterion 3.
   - Reason: zero `[role]` attributes on every fixture. Flat.

10. **`data-*` attribute density**
    - Rejected: fails criterion 3 (mostly flat: 0, 2, 0, 0, 0, 0, 3) and fails criterion 4.
    - Reason: the two non-zero visibles (V1=2, H2=3) don't form a meaningful split tied to an agent task.

11. **External vs internal link ratio**
    - Rejected: fails criterion 3.
    - Reason: zero absolute-URL `<a>` links on every fixture. The visibles are all self-contained. Would require fixture expansion with external-link content.

## Output schema change summary

Added exactly one nested field group (`link_profile`) with six sub-fields. No existing field was removed, renamed, or restructured. Error paths set `link_profile: null` for schema consistency (all 9 error paths + the no-URL guard + the outermost catch path).

## Notes for next iteration

Codex iter 8 now sees seven added signals. Space is visibly tighter — every surveyed candidate above (alt-text, OG/Twitter, canonical, viewport, lists, forms, ARIA, data-*) was rejected for flatness or redundancy. Still-plausible directions left for Codex:
- Explicit `name`/`role` attributes on focusable elements (accessibility)
- Text-to-markup ratio — previously rejected but may qualify under a different framing
- Per-element depth skew / content center-of-mass
- Attribute-rich-elements ratio (elements with class/id vs bare elements)

If iter 8 is also non-null, mid-loop review (iter 12) becomes the natural checkpoint. The experiment is now producing signals with progressively-narrower non-redundancy margins — iter 5 needed holdout orthogonality, iter 7 leans on a single-fixture V5 discrimination plus holdout orthogonality. The next non-null will need to be similarly creative.

## Methodological note on iter 6

I flagged in my iter 7 review that iter 6's `answer_first` regex mixes generic patterns with fixture-specific content words (`battery`, `bluetooth`, `stations`, `groundbreaking`, `service opens`, `timeline`). This creates partial fixture-leakage in the signal definition. The holdout behavior on H1/H2 is still plausible, but the signal is brittle and would not generalize to out-of-corpus pages. Noted in the experiment log and in the iter 6 section of P3_FIXTURES.md. This note is not a rejection — iter 6 stands — but it is relevant context for how P3 signals should be defined going forward: prefer tag-structure and attribute-based signals (like iter 7) over lexical keyword lists.
