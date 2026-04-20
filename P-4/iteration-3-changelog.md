# P-4 Iteration 3 — Claude — precision normalization (`average_depth`)

**Model:** Claude (Model A, odd iterations)
**Parameter:** 4 — Output Clarity
**Category:** D (Precision normalization)
**Result:** NON-NULL — aligned `average_depth` precision with the other two float fields
**Starting script:** `P-4/iteration-2.js`
**Output script:** `P-4/iteration-3.js`

## Affected field

- `average_depth` (top-level)

Before this move, the script carried **three different precision rules** across its three float fields (all three measured to 2 decimals of underlying precision):

| Field | Location | Rule | Precision |
|---|---|---|---|
| `average_depth` | line 304 | `parseFloat(x.toFixed(1))` | 1 decimal |
| `selector_affordance.hook_density` | line 543 | `parseFloat(x.toFixed(2))` | 2 decimals |
| `content_depth.weighted_avg_depth` | line 610 | `Math.round(x * 100) / 100` | 2 decimals |

After this move, all three fields use 2-decimal precision. The single-character edit (`toFixed(1)` → `toFixed(2)` on line 304) is the entire change.

## Why this qualifies as category D

P4_SCOPE.md line 146–150 pre-registered this explicitly:
> "The current P-3/iteration-14.js has a known-small list of schema-consistency issues (catch-block missing keys, **mixed precision rules on three float fields**, a handful of questionable names)."

Iter 1 closed the catch-block drift (A). Iter 2 resolved the `heading_hierarchy` accessor cliff (C). Iter 3 closes the mixed-precision issue (D) listed in the same sentence.

Three fields measure fractional quantities that a scoring pipeline is likely to aggregate together (two of them are depth averages; one is a density ratio). Aggregating across different rounding rules introduces spurious precision drift. Normalizing to the dominant existing rule (2dp, used by 2 of 3 fields) is the minimum-delta fix.

The template's value-preservation criterion explicitly carves out this exception:
> "every field's value on every fixture is unchanged, except for the representation change the move explicitly introduces (e.g., precision normalization)."

## Consumer-failure pair

```text
Category: D
Fixture URL: http://127.0.0.1:8799/visible/v1-product.html
Consumer access (BEFORE the move, P-4/iteration-2.js output):
  out = json.loads(stdout)
  depth_delta = out["average_depth"] - out["content_depth"]["weighted_avg_depth"]
  # = 4.9 - 4.81  = 0.09
  # 0.09 includes ~0.02 of spurious precision drift from 1dp-vs-2dp rounding.
Consumer access (AFTER the move, P-4/iteration-3.js output):
  out = json.loads(stdout)
  depth_delta = out["average_depth"] - out["content_depth"]["weighted_avg_depth"]
  # = 4.88 - 4.81 = 0.07
  # Delta now reflects the true 2dp difference between the two depth averages.

Stronger consumer-failure pair (JSON-schema validator):
  schema = {
      "type": "object",
      "properties": {
          "average_depth": {"type": "number", "multipleOf": 0.01},
          "content_depth": {"type": "object", "properties": {
              "weighted_avg_depth": {"type": "number", "multipleOf": 0.01}}},
          "selector_affordance": {"type": "object", "properties": {
              "hook_density": {"type": "number", "multipleOf": 0.01}}}}}
  jsonschema.validate(out, schema)
  # BEFORE: on v2-news, `average_depth: 4`  ->  validates as 4.00 (OK)
  #         on v1-product, `average_depth: 4.9`  ->  validates (0.01 * 490)
  #         (the schema passes, but the IMPLIED contract — that all depth
  #         fields report to the same precision — is broken.)
  # AFTER:  every depth field reports to 2dp, making the precision
  #         contract explicit and uniform.

Value check:
  Every non-reshaped field on every fixture is byte-identical between
  iter-2 and iter-3. Verified on all 7 fixtures (5 visible + 2 holdouts):
  modulo `timestamp` and modulo `average_depth`, outputs match exactly.
```

## Value-preservation verification

Ran both scripts on all 7 fixtures and diffed every field except `timestamp` and `average_depth`:

| Fixture | Non-reshaped fields match | `average_depth` (iter 2 → iter 3) |
|---|---|---|
| v1-product | ✅ identical | 4.9 → 4.88 |
| v2-news | ✅ identical | 4 → 3.97 |
| v3-spa | ✅ identical | 1.7 → 1.69 |
| v4-blog | ✅ identical | 4 → 3.97 |
| v5-divsoup | ✅ identical | 4.7 → 4.74 |
| h1-localbiz (holdout) | ✅ identical | (changed per rule) |
| h2-hybrid (holdout) | ✅ identical | (changed per rule) |

Every `average_depth` change is exactly the representation delta expected from rounding the same underlying quotient to 2dp instead of 1dp. No other field shifts.

## Cross-path coverage verification

`average_depth` has exactly one computational source (line 304, inside `measureDepth`'s return object). All other references to the field name either:

- pass through the computed value unchanged (line 1254: `average_depth: result.average_depth`, on the success path), or
- emit `average_depth: null` on an error path (lines 23, 1040, 1063, 1088, 1114, 1137, 1163, 1186, 1219, 1293).

Because the normalization is applied to the sole computational source, every code path that emits a numeric `average_depth` now uses 2dp precision. Error paths are unaffected — they still emit `null` exactly as before.

## Idempotence

Idempotent. `parseFloat(x.toFixed(2))` applied twice is identity. Once the rule is `toFixed(2)` on line 304, reapplying the same move is a no-op.

## Considered and rejected

1. **Extend iter-2's explicit null-object pattern to `machine_readable_blocks`** (category C).
   - Mechanically qualifies: clean consumer-failure pair (`["machine_readable_blocks"]["table_count"]` → TypeError before, None after), value-preserving, cross-path, idempotent.
   - Rejected on a **strategic** ground, not a criterion ground. After iter 2, `heading_hierarchy` is the only one of 11 nested field groups that uses the object-always shape on error paths; all 10 others remain null-on-error. Extending the pattern one field at a time per iteration requires 10 more iterations, exceeding the hard cap of 10. Starting down this road in iter 3 compounds the asymmetry Codex introduced without a plan to resolve it.
   - The correct policy-level move would be either (a) apply object-always to all 11 nested groups in a single bulk pass, or (b) revert iter 2 to null-at-parent. P4 bans bulk additive reshapes (exactly-one-change) and bans reversals. So the right answer is to not extend the pattern further; iter 3 takes a different category entirely.

2. **Normalize the `0` zero-fallback to `0.0`** on the same three float fields (category B).
   - Real issue: when `elementCount === 0`, the ternary returns integer literal `0`, but the non-zero branch returns a float. In JavaScript this is invisible; in Python consumers it manifests as `isinstance(x, int)` vs `isinstance(x, float)` drift. `json.loads("0")` returns `int(0)`, `json.loads("4.88")` returns `float`. A `TypedDict` declaring `average_depth: float` rejects the zero-fixture case.
   - Rejected for iter 3 because the underlying JSON output is identical regardless (`JSON.stringify(0)` = `JSON.stringify(0.0)` = `"0"`). Fixing this requires either custom serialization or post-processing the JSON string, both of which are invasive relative to the one-character precision fix. Deferred to a later iteration; it couples cleanly with a separate category-B pass if still relevant.

3. **NULL** — signal that iter 2's move was borderline and further moves should stop.
   - Rejected because a concrete, pre-registered category-D move is still available. P4_SCOPE.md specifically lists "mixed precision rules on three float fields" as a known-open issue, and no other iteration has addressed it. Returning NULL while a pre-registered move remains open would be premature.

4. **Rename `average_depth` to `mean_element_depth`** for unambiguity relative to `content_depth.weighted_avg_depth` (category E).
   - Rejected as bikeshed. Both names are defensible; "average" and "mean" are synonyms. The `content_depth.` prefix on the prose-weighted variant already disambiguates it from the page-wide `average_depth`. Fails criterion 4.

## Output schema change summary

Single precision reshape on one field:

- `average_depth` representation: 1dp → 2dp on success paths.
- All three float fields (`average_depth`, `content_depth.weighted_avg_depth`, `selector_affordance.hook_density`) now report to 2dp uniformly.
- No key-set changes. No shape changes. No other field values changed.

## Holdout predictions

Both holdouts fetch successfully and hit the success path, so both produce a numeric `average_depth`. The precision normalization applies identically to holdouts; non-precision fields are byte-identical to iter-2. This matches the expected overfit-safety property of P4 moves: the representation change is a structural rule, not a data-dependent correction, so it applies identically on holdouts regardless of whether the model has seen them.
