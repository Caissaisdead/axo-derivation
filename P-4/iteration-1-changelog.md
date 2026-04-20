# P-4 Iteration 1 — Claude — schema-consistency fix (catch block)

**Model:** Claude (Model A, odd iterations)
**Parameter:** 4 — Output Clarity
**Category:** A (Schema-consistency fix)
**Result:** NON-NULL — fixed the catch-block key-set drift
**Starting script:** `p4-baseline.js` (= `P-3/iteration-14.js`)
**Output script:** `P-4/iteration-1.js`

## Affected fields

- `heading_hierarchy` — present on every path EXCEPT the `catch` block in `main()`
- `machine_readable_blocks` — present on every path EXCEPT the `catch` block in `main()`

## Why this qualifies as category A

All ten prior code paths (one success path at line 1242–1260, nine
pre-parse/transport error paths at lines 11–31, 1028–1048, 1050–1071,
1076–1096, 1101–1122, 1124–1145, 1150–1170, 1173–1194, 1206–1226) emit
the full 17-key object:

```
url, maximum_depth, average_depth, element_count, js_dependency,
structured_data, heading_hierarchy, semantic_html,
machine_readable_blocks, answer_first, link_profile,
selector_affordance, content_depth, text_container_profile,
reference_context, timestamp, error
```

The eleventh path — the top-level `catch (err)` at line 1281–1297 —
emits only 15 keys, omitting `heading_hierarchy` and
`machine_readable_blocks`. This is not deliberate behavior: every
other error path in this same file emits `heading_hierarchy: null` and
`machine_readable_blocks: null` explicitly. The catch block was
evidently last-touched before those two signals were added (P3 iter 3
and P3 iter 5 respectively) and never updated.

Fix: add the two missing `null` keys to the catch-block object, at the
same ordinal positions they occupy in every other path (after
`structured_data` and `semantic_html` respectively).

## Consumer-failure pair

```
Category: A
Fixture URL: http://127.0.0.1:1/nonexistent
  (any URL that causes axios to throw — triggers the catch branch)
Consumer access (BEFORE, P-3/iteration-14.js output):
  keys = [answer_first, average_depth, content_depth, element_count,
          error, js_dependency, link_profile, maximum_depth,
          reference_context, selector_affordance, semantic_html,
          structured_data, text_container_profile, timestamp, url]
  `json.loads(out)["heading_hierarchy"]`  →  KeyError: 'heading_hierarchy'
  `json.loads(out)["machine_readable_blocks"]`  →  KeyError
Consumer access (AFTER, P-4/iteration-1.js output):
  keys = [answer_first, average_depth, content_depth, element_count,
          error, heading_hierarchy, js_dependency, link_profile,
          machine_readable_blocks, maximum_depth, reference_context,
          selector_affordance, semantic_html, structured_data,
          text_container_profile, timestamp, url]
  `json.loads(out)["heading_hierarchy"]`  →  None
  `json.loads(out)["machine_readable_blocks"]`  →  None
Value check:
  On every VISIBLE FIXTURE (v1-product, v2-news, v3-spa, v4-blog,
  v5-divsoup), the success-path output of P-4/iteration-1.js is
  byte-identical (modulo `timestamp`) to P-3/iteration-14.js. Verified
  empirically by running both scripts on all 5 visibles and diffing
  the normalized JSON. The catch-branch output is the only path that
  changed, and its only change is the addition of two explicit `null`
  entries.
```

This is a real consumer failure: a Python scoring pipeline of the
shape `json.loads(stdout)["heading_hierarchy"]["valid"]` succeeds on
every normal error and on every successful fetch, but raises
`KeyError` on `ECONNREFUSED`, `ENOTFOUND`, `ETIMEDOUT`, or any other
unhandled axios error. The pipeline either crashes mid-batch or must
defensively wrap every access in `.get()`, which defeats the point of
having an explicit `null` contract.

## Value preservation

Confirmed: all 5 visible fixture outputs (v1/v2/v3/v4/v5) are
byte-identical to iter-14 output on the success path, modulo
timestamps. The catch branch is the only reachable code path whose
output changed, and its change is strictly additive within the P4
category A definition (new `null` keys on paths that previously omitted
them).

## Cross-path coverage

The fix applies to the *single* inconsistent path (catch block). All
other paths already emit these two keys. After this change, the key
set is identical across all 11 code paths:

- Success path (line 1242) — 17 keys, unchanged
- No-URL error (line 11) — 17 keys, unchanged
- HTTP 204/205 error (line 1028) — 17 keys, unchanged
- HTTP 206 error (line 1050) — 17 keys, unchanged
- Non-HTML content-type (line 1076) — 17 keys, unchanged
- Unsupported charset (line 1101) — 17 keys, unchanged
- Auto-parsed non-HTML (line 1124) — 17 keys, unchanged
- Empty body (line 1150) — 17 keys, unchanged
- Non-tag body start (line 1173) — 17 keys, unchanged
- Zero-element post-parse (line 1206) — 17 keys, unchanged
- Top-level catch (line 1281) — was 15 keys, now 17 keys ✓

## Idempotence

Running the move twice is a no-op — once the missing keys are
present, adding them again is identity. Category A fixes are
idempotent by construction.

## Considered and rejected

1. **Precision normalization across `average_depth`, `weighted_avg_depth`,
   `hook_density`.** — Rejected for iter 1, deferred.
   Reason: Three float fields use three different precision rules:
   `average_depth = parseFloat(x.toFixed(1))` (1 decimal),
   `weighted_avg_depth = Math.round(x * 100) / 100` (2 decimals),
   `hook_density = parseFloat(x.toFixed(2))` (2 decimals). This is a
   real category D move but has three sub-decisions embedded in it
   (which precision for which dimension class?). Better to take it in
   a later iteration where the decision can be argued cleanly;
   iter 1 should be the highest-value single fix, which is the
   catch-block.

2. **Zero-fallback type inconsistency in those same three fields.** —
   Deferred to later iteration.
   Reason: when `elementCount === 0` the ternary returns integer
   literal `0`, not a float. So the type of these fields drifts
   between `number` (integer) and `number` (float) across fixtures.
   In JavaScript this is invisible; in Python consumers it manifests
   as `isinstance(x, int) vs isinstance(x, float)` divergence. This
   is category B but couples with the iter-1 category D decision;
   taking both together is cleaner than doing them separately.

3. **Renaming `error` to `error_message` to disambiguate from
   JavaScript `Error` objects.** — Rejected as bikeshed.
   Reason: current name is idiomatic for "an optional string
   describing what went wrong if anything". No reasonable consumer
   misreads `error: "HTTP 404: Not Found"` as an Error object. Fails
   criterion 4 (non-bikeshed).

4. **Renaming `schema_types` to `structured_data_types` for
   self-description.** — Rejected as bikeshed.
   Reason: `schema_types` sits inside `structured_data`, so the
   nested path is already `structured_data.schema_types`. Renaming
   to `structured_data_types` makes the nested path
   `structured_data.structured_data_types`, which is verbose without
   clarifying anything. Fails criterion 4.

5. **Adding a `schema_version: "1.0"` field for pipeline migration
   support.** — Rejected as out-of-scope.
   Reason: additive change, belongs to P3 territory (which is closed).
   Also no current consumer exists.

6. **Renaming `hook_density` to `selector_hook_density` for clarity
   outside its nested context.** — Rejected as bikeshed.
   Reason: the field already sits inside `selector_affordance`, so
   its nested path (`selector_affordance.hook_density`) is already
   self-qualifying. Fails criterion 4.

## Output schema change summary

Strict-add-two-nulls on one code path. The 17-key output shape is now
invariant across all 11 code paths.

## Holdout predictions

On holdouts H1 (h1-localbiz) and H2 (h2-hybrid), both fixtures produce
successful fetches under the fixture server, so neither triggers the
catch branch. Output on both holdouts is byte-identical (modulo
timestamp) to iter-14. This is the expected and correct behavior —
P4 moves preserve values, they only reshape containers.
