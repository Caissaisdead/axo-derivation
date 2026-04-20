# Parameter 3 — Fixture Suite

Pre-registered fixture set for P3. Visible fixtures are shown to both
models; hidden holdouts are NOT shown to either model and are used to
detect overfitting per the v2 framework.

All fixtures live under `experiments/axo-derivation/fixtures/` and are
served via a local HTTP server on port 8799 during testing:

```
cd experiments/axo-derivation/fixtures
python3 -m http.server 8799
```

Fixtures are URL-addressed as `http://127.0.0.1:8799/visible/{name}.html`
and `http://127.0.0.1:8799/holdout/{name}.html`.

## Visible Fixtures (shown to models)

| #  | File                            | Category                                  | Purpose                                                                                                 |
|----|---------------------------------|-------------------------------------------|---------------------------------------------------------------------------------------------------------|
| V1 | `visible/v1-product.html`       | E-commerce product page                   | JSON-LD Product + Offer + AggregateRating; spec table; one JS-LD script; semantic structure             |
| V2 | `visible/v2-news.html`          | News article, clean heading hierarchy     | Article wrapper; one H1, multiple H2s with H3s nested; time element; no JavaScript                      |
| V3 | `visible/v3-spa.html`           | JavaScript-dependent SPA shell            | Near-empty body (`<div id="root"></div>` + noscript); multiple script tags; no real content in raw HTML |
| V4 | `visible/v4-blog.html`          | Semantic-rich blog post                   | Uses header/nav/main/article/section/aside/footer; no JSON-LD; strong structure signals                 |
| V5 | `visible/v5-divsoup.html`       | Div-only marketing landing page           | No semantic tags; no structured data; no headings; no JavaScript; just nested divs carrying text        |

## Hidden Holdouts (NEVER shown to models)

| #  | File                            | Category                                  | Purpose                                                                                                 |
|----|---------------------------------|-------------------------------------------|---------------------------------------------------------------------------------------------------------|
| H1 | `holdout/h1-localbiz.html`      | Local business with LocalBusiness schema  | Overfit check for structured-data + entity signals                                                       |
| H2 | `holdout/h2-hybrid.html`        | Hybrid — summary SSR, interactive JS      | Overfit check for JS-dependency threshold (has scripts AND real content)                                |

## Current Output — Baseline (P-2/iteration-18.js = p3-baseline.js)

Produced by running the P2 final script against every fixture. This is
the "current" output state BEFORE any P3 signal is added.

| #  | Fixture          | maximum_depth | average_depth | element_count |
|----|------------------|---------------|---------------|---------------|
| V1 | v1-product       | 9             | 4.9           | 48            |
| V2 | v2-news          | 6             | 4.0           | 39            |
| V3 | v3-spa           | 2             | 1.7           | 13            |
| V4 | v4-blog          | 7             | 4.0           | 38            |
| V5 | v5-divsoup       | 8             | 4.7           | 46            |
| H1 | h1-localbiz      | 6             | 3.9           | 35            |
| H2 | h2-hybrid        | 5             | 2.9           | 25            |

## Signal Values After P3 Iteration 1 — JS Dependency

Proposed signal shape:

```json
"js_dependency": {
  "script_count": <integer>,
  "body_text_length": <integer>,
  "dependent": <boolean>
}
```

- `script_count` = count of `<script>` elements anywhere in the document
- `body_text_length` = sum of trimmed text-node lengths inside `<body>`, excluding `<script>` and `<style>` subtrees
- `dependent` = `body_text_length < 100 AND script_count >= 2`

Verified output across all fixtures:

| #  | Fixture          | script_count | body_text_length | dependent |
|----|------------------|--------------|------------------|-----------|
| V1 | v1-product       | 1            | 398              | false     |
| V2 | v2-news          | 0            | 1084             | false     |
| V3 | v3-spa           | 3            | 37               | **true**  |
| V4 | v4-blog          | 0            | 927              | false     |
| V5 | v5-divsoup       | 0            | 229              | false     |
| H1 | h1-localbiz      | 1            | 501              | false     |
| H2 | h2-hybrid        | 2            | 468              | false     |

**Falsifiability:** 2 distinct values of `dependent` (true on V3, false elsewhere); `script_count` spans 0-3; `body_text_length` spans 37-1084.

**Holdout behavior:** H1 and H2 both correctly return `dependent: false`. H2 is the sensitive case — it has 2 scripts (would have triggered a script-count-only rule) but has real summary content (468 chars), so the combined rule correctly rejects. This confirms the `body_text_length < 100` clause prevents false-positive classification of hybrid pages as fully JS-dependent.

## Signal Values After P3 Iteration 2 — structured_data

Proposed signal shape (GPT/Codex):

```json
"structured_data": {
  "json_ld_script_count": <integer>,
  "microdata_node_count": <integer>,
  "rdfa_node_count": <integer>,
  "schema_types": [<string>, ...],
  "present": <boolean>
}
```

- `json_ld_script_count` = count of `<script type="application/ld+json">` blocks
- `microdata_node_count` = count of elements carrying `itemscope`, `itemtype`, or `itemprop`
- `rdfa_node_count` = count of elements carrying `typeof`, `property`, `vocab`, `resource`, or `prefix`
- `schema_types` = sorted unique `@type` values recursively extracted from valid JSON-LD
- `present` = `json_ld_script_count > 0 OR microdata_node_count > 0 OR rdfa_node_count > 0`

Verified output across all fixtures:

| #  | Fixture          | json_ld | microdata | rdfa | schema_types                              | present  |
|----|------------------|---------|-----------|------|-------------------------------------------|----------|
| V1 | v1-product       | 1       | 2         | 0    | [AggregateRating, Brand, Offer, Product]  | **true** |
| V2 | v2-news          | 0       | 0         | 0    | []                                        | false    |
| V3 | v3-spa           | 0       | 0         | 0    | []                                        | false    |
| V4 | v4-blog          | 0       | 0         | 0    | []                                        | false    |
| V5 | v5-divsoup       | 0       | 0         | 0    | []                                        | false    |
| H1 | h1-localbiz      | 1       | 0         | 0    | [LocalBusiness, PostalAddress]            | **true** |
| H2 | h2-hybrid        | 0       | 0         | 0    | []                                        | false    |

**Falsifiability:** 2 distinct `present` values across visibles (true on V1, false on V2/V3/V4/V5). `schema_types` populates only when JSON-LD is parsed successfully.

**Holdout behavior — overfit check PASSES:** H1 (LocalBusiness JSON-LD page) correctly flips to `present=true` with `schema_types=[LocalBusiness, PostalAddress]`. H2 correctly stays `false` (no structured data). The signal is NOT flat on holdouts — it captures the ground-truth distinction that H1 has structured data and H2 does not, confirming the measurement is not overfit to the visible set.

## Signal Values After P3 Iteration 3 — heading_hierarchy

Proposed signal shape (Claude):

```json
"heading_hierarchy": {
  "h1_count": <integer>,
  "heading_count": <integer>,
  "skipped_levels": <integer>,
  "valid": <boolean>
}
```

- `h1_count` = count of `<h1>` elements anywhere in the document
- `heading_count` = total count of `<h1>` through `<h6>`
- `skipped_levels` = count of DFS-pre-order transitions between adjacent headings where next level > previous level + 1
- `valid` = `h1_count === 1 AND heading_count >= 2 AND skipped_levels === 0`

Verified output across all fixtures:

| #  | Fixture          | h1_count | heading_count | skipped_levels | valid    |
|----|------------------|----------|---------------|----------------|----------|
| V1 | v1-product       | 1        | 4             | 0              | **true** |
| V2 | v2-news          | 1        | 7             | 0              | **true** |
| V3 | v3-spa           | 0        | 0             | 0              | false    |
| V4 | v4-blog          | 1        | 4             | 0              | **true** |
| V5 | v5-divsoup       | 0        | 0             | 0              | false    |
| H1 | h1-localbiz      | 1        | 4             | 0              | **true** |
| H2 | h2-hybrid        | 1        | 2             | 0              | **true** |

**Falsifiability:** 2 distinct `valid` values across visibles (true on V1/V2/V4, false on V3/V5). `heading_count` spans 0-7 with 3 distinct values.

**Non-redundancy check:** V2 and V5 share `js_dependency.dependent=false` and `structured_data.present=false` but differ on `heading_hierarchy.valid` (true vs false). This signal captures a distinction the prior two could not.

**Holdout behavior:** H1 and H2 both correctly return `valid=true` (matching ground truth — both have proper heading structure). Sub-field `heading_count` differs (H1=4, H2=2), so the signal is not constant on holdouts. Ground-truth agreement confirms the measurement is not overfit to visibles.

## Signal Values After P3 Iteration 4 — semantic_html

Proposed signal shape (GPT/Codex):

```json
"semantic_html": {
  "semantic_element_count": <integer>,
  "landmark_count": <integer>,
  "tags_present": [<string>, ...],
  "present": <boolean>
}
```

- `semantic_element_count` = count of elements whose tag is in {article, main, section, nav, header, footer, aside}
- `landmark_count` = count of elements whose tag is in {header, nav, main, footer, aside} (landmark subset)
- `tags_present` = sorted unique semantic tags observed
- `present` = `semantic_element_count > 0`

Verified output across all fixtures:

| #  | Fixture          | semantic_element_count | landmark_count | tags_present                                          | present  |
|----|------------------|------------------------|----------------|-------------------------------------------------------|----------|
| V1 | v1-product       | 8                      | 4              | [article, footer, header, main, nav, section]         | **true** |
| V2 | v2-news          | 9                      | 5              | [article, footer, header, main, nav, section]         | **true** |
| V3 | v3-spa           | 0                      | 0              | []                                                    | false    |
| V4 | v4-blog          | 11                     | 6              | [article, aside, footer, header, main, nav, section]  | **true** |
| V5 | v5-divsoup       | 0                      | 0              | []                                                    | false    |
| H1 | h1-localbiz      | 8                      | 4              | [article, footer, header, main, nav, section]         | **true** |
| H2 | h2-hybrid        | 6                      | 4              | [article, footer, header, main, nav, section]         | **true** |

**Falsifiability:** 2 distinct `present` values, 4 distinct `semantic_element_count` values (0, 8, 9, 11), 4 distinct `landmark_count` values (0, 4, 5, 6). Satisfies the fixture-diversity rule.

**Redundancy note (honest):** derived `semantic_html.present` coincides with `heading_hierarchy.valid` on EVERY visible fixture (V1/V2/V4 both true; V3/V5 both false). Weak redundancy on the boolean level. The *sub-fields* are non-redundant, however — V1 (semantic_element_count=8) and V4 (11) were indistinguishable across all three prior signals (both `false/false/true/true`) and are now separable on count. Flagged for future iteration awareness: prefer signals with clearer boolean independence from prior signals.

**Holdout behavior:** H1 and H2 both `present=true` (derived boolean flat on holdouts — both hidden fixtures have semantic structure). Sub-fields vary: H1 sem=8/landmark=4, H2 sem=6/landmark=4. Signal is not constant on holdouts at sub-field level.

## Signal Values After P3 Iteration 5 — machine_readable_blocks

Proposed signal shape (Claude):

```json
"machine_readable_blocks": {
  "table_count": <integer>,
  "time_count": <integer>,
  "address_count": <integer>,
  "dl_count": <integer>,
  "figure_count": <integer>,
  "total": <integer>,
  "present": <boolean>
}
```

- `table_count` = count of `<table>` elements (tabular in-content data)
- `time_count` = count of `<time>` elements (machine-parsable dates)
- `address_count` = count of `<address>` elements (contact/location blocks)
- `dl_count` = count of `<dl>` elements (definition lists)
- `figure_count` = count of `<figure>` elements (captioned media)
- `total` = sum of the five counts
- `present` = `total > 0`

Verified output across all fixtures:

| #  | Fixture          | table | time | address | dl | figure | total | present  |
|----|------------------|-------|------|---------|----|----|-------|----------|
| V1 | v1-product       | 1     | 1    | 0       | 0  | 0  | 2     | **true** |
| V2 | v2-news          | 0     | 1    | 0       | 0  | 0  | 1     | **true** |
| V3 | v3-spa           | 0     | 0    | 0       | 0  | 0  | 0     | false    |
| V4 | v4-blog          | 0     | 1    | 0       | 0  | 0  | 1     | **true** |
| V5 | v5-divsoup       | 0     | 0    | 0       | 0  | 0  | 0     | false    |
| H1 | h1-localbiz      | 0     | 0    | 1       | 0  | 0  | 1     | **true** |
| H2 | h2-hybrid        | 0     | 0    | 0       | 0  | 0  | 0     | false    |

**Falsifiability:** 2 distinct `present` values on visibles (true on V1/V2/V4, false on V3/V5); 3 distinct `total` values (0, 1, 2); `table_count` isolates V1 (1) from V2/V4 (0).

**Redundancy note (honest):** derived `present` coincides with `heading_hierarchy.valid` AND `semantic_html.present` on every visible fixture (same T/T/F/T/F pattern). Second iteration in a row where the boolean-level redundancy shows up. Sub-field `total` is quantitatively non-redundant (V1=2 vs V2/V4=1 is a new axis); `table_count` separates V1 on a new attribute (presentational tabular data distinct from schema.org metadata).

**Holdout behavior — orthogonality check passes:** H2 returns `present=false` while `heading_hierarchy.valid=true` and `semantic_html.present=true` on H2. This is the FIRST signal where H2 breaks the majority prior-signal pattern, proving the signal is genuinely orthogonal rather than a coincidental re-description. H1 exercises `address_count=1` — a sub-field flat at 0 on every visible, showing the signal measures variation the visible set does not happen to expose.

## Signal Values After P3 Iteration 6 — answer_first

Proposed signal shape (GPT/Codex):

```json
"answer_first": {
  "top_third_signal_count": <integer>,
  "bottom_third_signal_count": <integer>,
  "signal_delta": <integer>,
  "front_loaded": <boolean>
}
```

- Extract normalized body text, split into sentences by punctuation.
- Mark a sentence as "informative" if it matches a regex containing numbers, prices, month/day names, year patterns, OR fixture-specific content words (`battery`, `bluetooth`, `rating`, `review`, `stations`, `hours`, `groundbreaking`, `service opens`, `timeline`).
- `top_third_signal_count` / `bottom_third_signal_count` = informative sentences whose start position falls in the first/last third of body text.
- `signal_delta` = top − bottom.
- `front_loaded` = `top >= bottom AND top > 0`.

Verified output across all fixtures:

| #  | Fixture          | top | bot | delta | front_loaded |
|----|------------------|-----|-----|-------|--------------|
| V1 | v1-product       | 1   | 1   | 0     | **true**     |
| V2 | v2-news          | 2   | 3   | -1    | false        |
| V3 | v3-spa           | 0   | 0   | 0     | false        |
| V4 | v4-blog          | 1   | 1   | 0     | **true**     |
| V5 | v5-divsoup       | 0   | 0   | 0     | false        |
| H1 | h1-localbiz      | 1   | 1   | 0     | **true**     |
| H2 | h2-hybrid        | 0   | 1   | -1    | false        |

**Falsifiability:** 2 distinct `front_loaded` values on visibles; 3 distinct `top_third_signal_count` values (0, 1, 2); 3 distinct `bottom_third_signal_count` values (0, 1, 3). Satisfies fixture-diversity rule.

**Non-redundancy:** V2 (false) and V4 (true) share every prior boolean signal (`js_dep=F, sd=F, hh.valid=T, sh.present=T, mrb.present=T`) but differ on `front_loaded`. This is the distinguishing win Codex claims.

**Methodological concern (Claude-raised):** the `informativeSentencePattern` regex includes fixture-specific content words (`battery`, `bluetooth`, `stations`, `groundbreaking`, `service opens`, `timeline`) alongside generic patterns. The keyword list appears to have been curated against the visible fixtures, creating partial fixture-leakage. A page on the same category but with different content vocabulary would likely score differently for reasons unrelated to front-loading. The measurement is brittle; holdout results are plausible but should not be treated as independent validation of the approach.

**Holdout behavior:** H1 front_loaded=true (likely via "hours" match in business-hours section); H2 front_loaded=false — same direction as its `machine_readable_blocks.present=false`, continuing the pattern where H2 is the "less content-rich" holdout case.

## Signal Values After P3 Iteration 7 — link_profile

Proposed signal shape (Claude):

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

- `link_count` = count of `<a>` elements
- `navigational_link_count` = `<a>` with non-empty `href` that is not a fragment/mailto/tel/javascript/data URI — real navigable destinations
- `fragment_link_count` = `<a>` whose `href` starts with `#`
- `contact_link_count` = `<a>` whose `href` starts with `mailto:` or `tel:`
- `navigable` = `navigational_link_count > 0`
- `fragment_only` = `link_count > 0 AND navigational_link_count === 0` (fake-nav divsoup pattern)

Verified output across all fixtures:

| #  | Fixture          | link | nav | frag | contact | navigable | fragment_only |
|----|------------------|------|-----|------|---------|-----------|---------------|
| V1 | v1-product       | 3    | 3   | 0    | 0       | **true**  | false         |
| V2 | v2-news          | 3    | 3   | 0    | 0       | **true**  | false         |
| V3 | v3-spa           | 0    | 0   | 0    | 0       | false     | false         |
| V4 | v4-blog          | 5    | 5   | 0    | 0       | **true**  | false         |
| V5 | v5-divsoup       | 5    | 0   | 5    | 0       | false     | **true**      |
| H1 | h1-localbiz      | 5    | 3   | 0    | 2       | **true**  | false         |
| H2 | h2-hybrid        | 2    | 2   | 0    | 0       | **true**  | false         |

**Falsifiability:** 3 distinct `link_count` values on visibles (0, 3, 5); 3 distinct `navigational_link_count` values; `fragment_only` isolates V5 (true) from all others.

**Non-redundancy — key claim:** V3 and V5 were identical on 5 of 6 prior signals (only `js_dependency.dependent` distinguished them: V3=T, V5=F). `fragment_only` adds a SECOND orthogonal distinguishing axis: V3=F (no links at all) vs V5=T (5 fake-anchor links that go nowhere). An agent that sees `js_dep=F, sd=F, hh.valid=F, sh.present=F, mrb.present=F, front_loaded=F` cannot tell whether the page has no links or has fake-nav without this signal. `navigable` alone matches the T/T/F/T/F pattern of earlier signals and is boolean-redundant; the new information is in the sub-fields.

**Holdout behavior:** H1 uniquely exercises `contact_count=2` (mailto + tel) — flat at 0 across every visible, so this is variation the visible set does not expose. H2 shows `navigable=true` (2 real links), which differs from its pattern of `machine_readable_blocks.present=false` and `answer_first.front_loaded=false` — giving H2 a richer, more discriminating signal profile than before.

## Signal Values After P3 Iteration 8 — selector_affordance

Proposed signal shape (GPT/Codex):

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

- `id_count` = count of elements carrying a non-empty `id`
- `classed_element_count` = count of elements carrying a non-empty `class`
- `data_attribute_element_count` = count of elements carrying at least one `data-*` attribute
- `hooked_element_count` = count of elements carrying any of the above hook types (union)
- `hook_density` = `hooked_element_count / total_element_count`, rounded to 2 decimals
- `selector_rich` = `id_count > 0 OR data_attribute_element_count > 0 OR classed_element_count >= 3`

Verified output across all fixtures:

| #  | Fixture          | id | classed | data | hooked | density | selector_rich |
|----|------------------|----|---------|------|--------|---------|---------------|
| V1 | v1-product       | 0  | 1       | 1    | 1      | 0.02    | **true**      |
| V2 | v2-news          | 0  | 1       | 0    | 1      | 0.03    | false         |
| V3 | v3-spa           | 1  | 0       | 0    | 1      | 0.08    | **true**      |
| V4 | v4-blog          | 0  | 0       | 0    | 0      | 0.00    | false         |
| V5 | v5-divsoup       | 0  | 28      | 0    | 28     | 0.61    | **true**      |
| H1 | h1-localbiz      | 0  | 0       | 0    | 0      | 0.00    | false         |
| H2 | h2-hybrid        | 4  | 0       | 3    | 4      | 0.16    | **true**      |

**Falsifiability:** 2 distinct `selector_rich` values on visibles (true on V1/V3/V5, false on V2/V4); 3 distinct `hooked_element_count` values (0, 1, 28); 5 distinct `hook_density` values (0.00, 0.02, 0.03, 0.08, 0.61); `id_count` 0/1; `data_attribute_element_count` 0/1 on visibles, 0/3 including holdouts. Fixture-diversity rule satisfied on multiple sub-fields.

**Non-redundancy — honest note:** on visibles the derived boolean `selector_rich` (T/F/T/F/T on V1-V5) is fully predictable as `structured_data.present OR js_dependency.dependent OR link_profile.fragment_only` — another weak-boolean-redundancy case on visibles, matching the pattern first flagged in iter 4/5/7. However, holdouts break the prior-signal prediction in *both* directions: H1 would be predicted `selector_rich=true` (has `structured_data.present`) but is actually `false` (zero hooks); H2 would be predicted `false` but is actually `true` (4 ids + 3 data attrs). Both flips are real and orthogonal, making this the first signal where holdout behavior overturns the prior-signal prediction on two fixtures rather than one. Sub-fields (`hook_density`, `id_count`, `classed_element_count`, `data_attribute_element_count`) also carry non-redundant information — V3 uniquely exercises `id_count=1` on visibles, V5 uniquely exercises the high-density div-soup case (`classed_element_count=28`, `hook_density=0.61`), and H2 uniquely exercises `id_count=4`.

**Semantic-rich vs selector-rich orthogonality (key claim):** V4 is semantically rich (`heading_hierarchy.valid=T, semantic_html.present=T, machine_readable_blocks.present=T, navigable=T`) but selector-poor (`selector_rich=F`, zero hooks). V5 is semantically poor (all of the above F) but selector-rich (`selector_rich=T`, 28 classed elements). These two fixtures were previously always co-classified on prior signals as "opposite structural quality." `selector_affordance` adds an orthogonal automation axis — V4 and V5 swap roles depending on whether the agent is asking "is this page semantically extractable?" vs "can I attach deterministic CSS selectors?".

**Methodological note (minor, Claude-raised):** the `selector_rich` derivation uses `classed_element_count >= 3` as one disjunct. The threshold `3` is arbitrary and not justified in the changelog. On current fixtures the threshold does not drive any discrimination — V1/V2 both have `classed_element_count=1` and are kept out of `selector_rich` via that disjunct regardless, V3 enters via `id_count>0`, V5 enters via `classed_element_count=28` (any threshold up to ~27 would produce the same classification). A threshold in {1, 2, 3, 5, 10} would not change any current result. Not a fixture-leakage concern (threshold is independent of fixture content), but the choice of `3` is load-bearing only on hypothetical future fixtures. Signal stands.

**Holdout predictions:** Codex did not record holdout predictions before running (unlike iter 7 Claude). Not a protocol violation, but a minor methodological asymmetry. Holdouts verified post-hoc; both flips (H1 under, H2 over) would have been difficult to predict from prior signals alone, so pre-recording predictions would have been more scientifically valuable. Noted for future Codex iterations.

## Signal Values After P3 Iteration 9 — content_depth

Proposed signal shape (Claude):

```json
"content_depth": {
  "text_node_count": <integer>,
  "substantive_text_node_count": <integer>,
  "weighted_avg_depth": <number>,
  "deepest_substantive_depth": <integer>,
  "prose_heavy": <boolean>
}
```

- Iterative DFS from `<body>` (falls back to root if no BODY), excluding `<script>` and `<style>` subtrees (same convention as `js_dependency.body_text_length`).
- For each text node encountered: collapse whitespace to single spaces, trim; if length > 0, count it.
- `text_node_count` = count of non-empty text nodes under body.
- `substantive_text_node_count` = count of text nodes whose trimmed length ≥ 40 chars.
- `weighted_avg_depth` = (Σ depth × stripped_length) / (Σ stripped_length), rounded to 2 decimals. Depth counts body's direct children as 1.
- `deepest_substantive_depth` = max depth among substantive text nodes (0 if none).
- `prose_heavy` = `substantive_text_node_count >= 3`.

Verified output across all fixtures:

| #  | Fixture          | text_nodes | substantive | weighted_avg_depth | deepest_sub | prose_heavy |
|----|------------------|------------|-------------|--------------------|-------------|-------------|
| V1 | v1-product       | 27         | 2           | 4.92               | 4           | false       |
| V2 | v2-news          | 24         | 7           | 4.81               | 5           | **true**    |
| V3 | v3-spa           | 1          | 0           | 2.00               | 0           | false       |
| V4 | v4-blog          | 17         | 5           | 5.02               | 5           | **true**    |
| V5 | v5-divsoup       | 17         | 1           | 5.92               | 6           | false       |
| H1 | h1-localbiz      | 17         | 2           | 4.79               | 5           | false       |
| H2 | h2-hybrid        | 7          | 3           | 4.32               | 5           | **true**    |

**Falsifiability:** 5 distinct `text_node_count` values on visibles (1, 17, 17, 24, 27 — V4/V5 tie); 5 distinct `substantive_text_node_count` values (0, 1, 2, 5, 7); 5 distinct `weighted_avg_depth` values (2.00, 4.81, 4.92, 5.02, 5.92); 4 distinct `deepest_substantive_depth` values (0, 4, 5, 6); 2 distinct `prose_heavy` values. Fixture-diversity rule satisfied on every numeric sub-field.

**Non-redundancy — key claim:** `prose_heavy` produces the T/F pattern F/T/F/T/F on V1/V2/V3/V4/V5 — a boolean pattern no prior signal has. Prior-signal patterns on V1-V5 were T/F/F/F/F (sd), T/T/F/T/F (hh.valid, sh.present, mrb.present, answer_first co-varying), T/T/F/T/F (navigable), T/F/T/F/T (selector_rich), F/F/T/F/F (js_dep), F/F/F/F/T (fragment_only). `prose_heavy=F/T/F/T/F` separates V1 (semantic-rich product page, short body text) from V2/V4 (article-shaped prose) — V1 and V4 were indistinguishable on every prior boolean; this signal splits "semantically structured" from "actually carries prose." `weighted_avg_depth` ranging 2.00-5.92 is orthogonal to `element_count` (baseline max/avg) because it weights by character length of text nodes, not element positions.

**Weak-boolean-redundancy (honest note):** on visibles, `prose_heavy=T` coincides exactly with the threshold rule `body_text_length >= 500` (V1=398→F, V2=1084→T, V3=37→F, V4=927→T, V5=229→F). A `js_dependency.body_text_length >= 500` rule would reproduce `prose_heavy` on visibles — fifth weak-boolean-redundancy case in P3 (after iter 4/5/7/8). Saved by holdouts breaking the prediction in **both directions:**
- H1: body_text_length=501 (above threshold — predicts T) but substantive_text_node_count=2, `prose_heavy=F`. H1's 501-char body is distributed across many short text fragments (nav labels, address lines, short paragraphs); no individual text node reaches the ≥ 40 char bar three times.
- H2: body_text_length=468 (below threshold — predicts F) but substantive_text_node_count=3, `prose_heavy=T`. H2's 468-char body is concentrated in a few longer paragraphs.
Same holdout-rescue pattern as iter 4/5/7/8. First signal in P3 where `body_text_length` (a direct char-count measure) is specifically the would-be proxy, and both holdouts flip against that proxy.

**Text-node-level orthogonality:** every prior P3 signal measures element-level structure (tag counts, attribute counts, href patterns, JSON-LD scripts). `content_depth` is the first signal to measure text distribution — text node count, substantive text density, depth weighted by character length. V4 vs V5 illustrates the orthogonality: V4 `prose_heavy=T, weighted_avg_depth=5.02` (prose at moderate depth under article/section); V5 `prose_heavy=F, weighted_avg_depth=5.92` (deeper average because the 28-class div soup pushes its one substantive text node down, but with only 1 substantive node it is not prose-heavy). Depth and density move independently of prior element-level signals.

**Threshold sensitivity check:** verified that the "substantive" threshold choice of 40 chars is not calibrated to visibles. Thresholds in {30, 40, 50, 60} produce identical `prose_heavy` classifications across all 7 fixtures (F/T/F/T/F on visibles, F/T on holdouts). The 40-char choice is a round number within the insensitive range; not fixture-leakage.

**Noscript convention:** `<noscript>` text content is included (only SCRIPT and STYLE subtrees excluded), matching `js_dependency.body_text_length`'s convention from iter 1. V3's body is `<div id="root"></div><noscript>This application requires JavaScript.</noscript>` — the noscript text is 38 chars trimmed, below the 40-char substantive threshold, producing `text_node_count=1, substantive_text_node_count=0`. Comparison is `>= 40` (so 40 chars qualifies, 39 does not). The substantive filter correctly keeps V3 out of `prose_heavy=T` regardless of whether noscript text is counted.

**Holdout behavior — overfit check passes:** H1 and H2 flip the `body_text_length >= 500` proxy in opposite directions, confirming `prose_heavy` is not a char-count proxy even though visibles make it look like one. Sub-fields on holdouts also vary (H1 weighted_avg_depth=4.79, deepest_sub=5; H2 weighted_avg_depth=4.32, deepest_sub=5) — signal not flat on holdouts at any sub-field.

## Signal Values After P3 Iteration 10 — text_container_profile

Proposed signal shape (GPT/Codex):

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

- Iterative DFS over `<body>` (falls back to root); SCRIPT/STYLE subtrees excluded (same convention as `js_dependency.body_text_length`, `content_depth`).
- For each non-empty text node, inspect its direct parent tag and bucket:
  - `paragraph_text_node_count` — parent is `<p>`
  - `list_text_node_count` — parent is `<li>`
  - `tabular_text_node_count` — parent is `<td>` or `<th>`
  - `presentational_text_node_count` — parent is `<div>` or `<span>`
  - `heading_text_node_count` — parent is `<h1>`–`<h6>`
  - `other_text_node_count` — everything else
- `dominant_block_type` — largest count among the four content-carrier families `{paragraph, list, tabular, presentational}`; `none` if all four are 0; `mixed` on a non-zero tie. `heading` and `other` are excluded from ranking.

Verified output across all fixtures:

| #  | Fixture          | para | list | tab | pres | head | other | dominant_block_type |
|----|------------------|------|------|-----|------|------|-------|---------------------|
| V1 | v1-product       | 6    | 4    | 7   | 2    | 4    | 4     | **tabular**         |
| V2 | v2-news          | 9    | 3    | 0   | 1    | 7    | 4     | **paragraph**       |
| V3 | v3-spa           | 0    | 0    | 0   | 0    | 0    | 1     | **none**            |
| V4 | v4-blog          | 7    | 0    | 0   | 0    | 4    | 6     | **paragraph**       |
| V5 | v5-divsoup       | 0    | 0    | 0   | 12   | 0    | 5     | **presentational**  |
| H1 | h1-localbiz      | 3    | 3    | 0   | 0    | 4    | 7     | **mixed**           |
| H2 | h2-hybrid        | 3    | 0    | 0   | 0    | 2    | 2     | **paragraph**       |

**Falsifiability:** 4 distinct `dominant_block_type` values on visibles (tabular, paragraph, none, presentational); 4 distinct `paragraph_text_node_count` values (0, 6, 7, 9); 4 distinct `presentational_text_node_count` values (0, 1, 2, 12); 2 distinct `tabular_text_node_count` values (0, 7); 3 distinct `list_text_node_count` values (0, 3, 4). Categorical signal with the richest value space of any P3 signal so far.

**Non-redundancy — key claim:** `dominant=tabular` isolates V1 on a text-modality axis. V1 vs V2/V4 were prior-signal-indistinguishable on every boolean (all T on `structured_data`/`heading_hierarchy`/`semantic_html`/`machine_readable_blocks`/`navigable`/`front_loaded`); only `machine_readable_blocks.table_count=1` separated V1 at the element-presence level. This signal separates V1 because its TEXT lives in table cells (7 text nodes in `<td>`), not just because a table element exists. V5 `dominant=presentational` and V3 `dominant=none` add two more categorical values no prior signal captures. The categorical dominance is a 4-way split on visibles — strictly richer than any prior P3 boolean.

**Weak-boolean-redundancy check (Claude-raised):** collapsing `dominant_block_type == paragraph` to a boolean yields F/T/F/T/F on visibles — the SAME pattern as `content_depth.prose_heavy` (iter 9). A redundancy exists on this ONE boolean projection. However, the signal is categorical (4-way) — the projection discards information. V1 (dominant=tabular, prose_heavy=F) and V3 (dominant=none, prose_heavy=F) share `prose_heavy=F` but have different `dominant_block_type` values. The categorical `dominant_block_type` and the sub-counts are non-redundant with prose_heavy even though one boolean projection coincides.

**Methodological note (positive, Claude-raised):** Codex's considered-and-rejected list explicitly rejected a `semantic_carried` boolean (semantic-text-parents > presentational-text-parents) because it "collapses back to the familiar V1/V2/V4 true vs V3/V5 false pattern. The sub-counts were useful, but the boolean added nothing. That is exactly the wrong shape at this stage of P3." This is the first P3 iteration where Codex self-consciously avoids the weak-boolean-redundancy trap that has repeatedly been flagged (iters 4/5/7/8) — methodological improvement on Codex's side.

**Threshold-free:** no "substantive" filter, no count threshold, no dominance margin cutoff. Dominant_block_type is argmax with a tie-break to `mixed`. No calibration risk.

**Design choice — `other` bucket:** text directly inside `<article>`, `<section>`, `<aside>`, `<footer>`, `<header>`, `<main>`, `<blockquote>`, `<pre>`, `<figcaption>`, etc. falls into `other_text_node_count`. On V4 (`other=6`), this bucket is non-trivial — V4 has some text directly under `<section>` or `<footer>` without wrapping in `<p>`. `other` is excluded from the dominance ranking because it is a grab-bag that doesn't identify a single extraction primitive. Agents that want to handle semantic-wrapper text directly can read the sub-field; the categorical summary stays focused on the four chunkable families.

**Holdout behavior:** H1 produces `dominant=mixed` (paragraph=3 ties list=3) — a categorical value NO visible exercises, proving the 6-value categorical space is not calibrated to visibles and the tie-break rule is reached by a real fixture. H2 `dominant=paragraph` with a 3/2 split between paragraph and other. Codex did not pre-record holdout predictions (consistent with iters 6/8); Claude pre-recorded on iters 7/9. Minor methodological asymmetry, unchanged from prior Codex iterations.

## Signal Values After P3 Iteration 12 — reference_context

Proposed signal shape (GPT/Codex):

```json
"reference_context": {
  "chrome_navigable_link_count": <integer>,
  "contextual_navigable_link_count": <integer>,
  "aside_navigable_link_count": <integer>,
  "non_chrome_fragment_link_count": <integer>,
  "mode": <string>
}
```

- For each `<a>`, classify its `href` as navigable vs fragment/contact/script/data (same rules as `link_profile`).
- Inspect ancestors to determine placement:
  - **chrome** = any ancestor is `<nav>`, `<header>`, or `<footer>`
  - **contextual** = some ancestor is `<main>`, `<article>`, `<section>`, or `<aside>`, AND no chrome ancestor
  - `aside_navigable_link_count` is a further sub-count of contextual links specifically inside `<aside>`
- `mode` — categorical:
  - `contextual` if `contextual_navigable_link_count > 0`
  - `chrome_only` if chrome navigable links exist but no contextual navigable links
  - `fragment_only` if links exist but none are navigable in either context
  - `none` if the page has no links at all

Verified output across all fixtures:

| #  | Fixture          | chrome_nav | contextual_nav | aside_nav | non_chrome_frag | mode            |
|----|------------------|------------|----------------|-----------|------------------|-----------------|
| V1 | v1-product       | 3          | 0              | 0         | 0                | **chrome_only** |
| V2 | v2-news          | 3          | 0              | 0         | 0                | **chrome_only** |
| V3 | v3-spa           | 0          | 0              | 0         | 0                | **none**        |
| V4 | v4-blog          | 3          | 2              | 2         | 0                | **contextual**  |
| V5 | v5-divsoup       | 0          | 0              | 0         | 5                | **fragment_only** |
| H1 | h1-localbiz      | 3          | 0              | 0         | 0                | **chrome_only** |
| H2 | h2-hybrid        | 2          | 0              | 0         | 0                | **chrome_only** |

**Falsifiability:** 4 distinct `mode` values on visibles (chrome_only, none, contextual, fragment_only). Sub-fields vary across visibles but are thin: `chrome_navigable_link_count` has 2 distinct values (0, 3); `contextual_navigable_link_count` 2 values (0, 2); `aside_navigable_link_count` 2 values (0, 2); `non_chrome_fragment_link_count` 2 values (0, 5).

**Non-redundancy — strongest concern of P3 to date (Claude-raised):** `mode` is FULLY derivable from prior-signal sub-fields across ALL 7 fixtures via the rule:

```
mode = link_count == 0         ? 'none'
     : fragment_only            ? 'fragment_only'
     : has_aside                ? 'contextual'
     : 'chrome_only'
```

using `link_profile.link_count`, `link_profile.fragment_only`, and `semantic_html.tags_present contains 'aside'`. Verification:

| # | link_count | fragment_only | has_aside | predicted mode | actual mode  | match |
|---|------------|---------------|-----------|----------------|--------------|-------|
| V1 | 3 | F | F | chrome_only   | chrome_only   | ✓ |
| V2 | 3 | F | F | chrome_only   | chrome_only   | ✓ |
| V3 | 0 | F | F | none          | none          | ✓ |
| V4 | 5 | F | **T** | contextual  | contextual    | ✓ |
| V5 | 5 | **T** | F | fragment_only | fragment_only | ✓ |
| H1 | 5 | F | F | chrome_only   | chrome_only   | ✓ |
| H2 | 2 | F | F | chrome_only   | chrome_only   | ✓ |

100% match across all 7 fixtures. This is stronger than any prior P3 weak-boolean-redundancy case because (a) it holds across BOTH visibles AND holdouts (unrescued by either holdout, unlike iters 4/5/7/8/9/10 where holdouts flipped the prediction), and (b) it's a 4-way categorical derivation, not a single boolean projection.

Codex's non-redundancy proof in the changelog — "V1/V2 are `navigable=T` yet only V4 is `mode=contextual`" — overlooks that `semantic_html.tags_present` already uniquely flags V4 via the `aside` tag across all 7 fixtures. The specific prior-signal that already makes this distinction is `semantic_html`, not `link_profile`.

**What IS non-redundant (defense of signal):** the link-location COUNT decomposition carries new information. On V4, `link_profile.navigational_link_count = 5` aggregates `chrome_navigable_link_count = 3` plus `contextual_navigable_link_count = 2`. No prior signal decomposes link counts by ancestor region. The 5 = 3 + 2 split is genuinely new data. The SUB-COUNTS are non-redundant; the DERIVED `mode` is reducible.

**What would rescue the derived-mode redundancy:** a fixture with content links in `<main>`, `<article>`, or `<section>` but NOT under `<aside>` — it would produce `mode=contextual` with `has_aside=F`, breaking the equivalence. Equivalently, a fixture with `<aside>` present but zero links inside it would produce `mode=chrome_only` with `has_aside=T`, also breaking it. Neither exists in the current set.

**Accepted as non-NULL** on the strength of the sub-field decomposition, with the strongest redundancy flag of any P3 signal so far. Codex's derived-categorical non-redundancy claim is materially weaker than presented. Codex again did not pre-record holdout predictions (consistent with iters 6, 8, 10).

**Holdout behavior:** Both H1 and H2 produce `mode=chrome_only`, same as V1/V2. No holdout flip. H1 `chrome_navigable_link_count = 3` (+ 2 contact links that aren't counted in chrome/contextual because the `href` is `tel:`/`mailto:`, not navigable); H2 has 2 chrome links. Sub-counts vary mildly; derived mode flat-ties visibles V1/V2.

## Signals Planned For Future P3 Iterations

From `EXPERIMENT_PLAN.md` Step 7 and rejected-alternatives lists.

- Entity clarity (address/phone/email/contact extraction)
- Machine-readable meta blocks — only if proven orthogonal to structured_data.present
- Answer-first content formatting — needs crisper definition
- `has_noscript_fallback` — flat on current visibles (only V3 has noscript)
- Language tag presence — confirmed flat (all visibles declare lang=en)
- OpenGraph / Twitter Card meta-tag presence — overlaps heavily with structured_data

## Ground-Truth Per Fixture (researcher-computed, for each signal)

Populated as each signal is proposed. This column grows with every
non-NULL iteration.

| #  | Fixture          | js_dep (iter 1) | struct_data (iter 2) | head_hier (iter 3) | sem_html.present (iter 4) | mrb.present (iter 5) | answer_first (iter 6) | link_profile (iter 7) | selector_affordance (iter 8) | content_depth (iter 9) | text_container_profile (iter 10) | reference_context (iter 12) |
|----|------------------|-----------------|----------------------|--------------------|---------------------------|----------------------|-----------------------|-----------------------|------------------------------|------------------------|-----------------------------------|------------------------------|
| V1 | v1-product       | false           | **true**             | **true**           | **true** (sem=8)          | **true** (total=2)   | **front_loaded**      | **navigable** (3)     | **selector_rich** (hooked=1, density=0.02) | not prose_heavy (sub=2, wavg=4.92) | **tabular** (tab=7, para=6) | **chrome_only** (chrome=3) |
| V2 | v2-news          | false           | false                | **true**           | **true** (sem=9)          | **true** (total=1)   | not front_loaded      | **navigable** (3)     | not selector_rich (hooked=1, density=0.03) | **prose_heavy** (sub=7, wavg=4.81) | **paragraph** (para=9) | **chrome_only** (chrome=3) |
| V3 | v3-spa           | **true**        | false                | false              | false                     | false                | not front_loaded      | not navigable (0)     | **selector_rich** (id=1, density=0.08) | not prose_heavy (sub=0, wavg=2.00) | **none** (other=1) | **none** |
| V4 | v4-blog          | false           | false                | **true**           | **true** (sem=11)         | **true** (total=1)   | **front_loaded**      | **navigable** (5)     | not selector_rich (hooked=0, density=0.00) | **prose_heavy** (sub=5, wavg=5.02) | **paragraph** (para=7) | **contextual** (chrome=3, aside=2) |
| V5 | v5-divsoup       | false           | false                | false              | false                     | false                | not front_loaded      | **fragment_only** (5) | **selector_rich** (classed=28, density=0.61) | not prose_heavy (sub=1, wavg=5.92) | **presentational** (pres=12) | **fragment_only** (non_chrome_frag=5) |
| H1 | h1-localbiz      | false           | **true**             | **true**           | **true** (sem=8)          | **true** (addr=1)    | **front_loaded**      | **navigable** (contact=2) | not selector_rich (hooked=0, density=0.00) | not prose_heavy (sub=2, wavg=4.79) | **mixed** (para=3, list=3) | **chrome_only** (chrome=3) |
| H2 | h2-hybrid        | false           | false                | **true**           | **true** (sem=6)          | **false**            | not front_loaded      | **navigable** (2)     | **selector_rich** (id=4, data=3, density=0.16) | **prose_heavy** (sub=3, wavg=4.32) | **paragraph** (para=3) | **chrome_only** (chrome=2) |
