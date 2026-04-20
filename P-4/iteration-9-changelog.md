# P-4 Iteration 9 — Claude — NULL

**Model:** Claude (Model A, odd iterations)
**Parameter:** 4 — Output Clarity
**Result:** NULL — no qualifying P4 move identified
**Starting script:** `P-4/iteration-8.js`
**Output script:** `P-4/iteration-9.js` (byte-identical to iter-8)

## Why this NULL differs from iter-5 and iter-7

This is the **third Claude NULL attempt in P4**. The first two were broken:

- **iter-5** — used JS `typeof` to check cross-fixture type drift. Missed the Python int/float distinction (`JSON.stringify(2)` vs `JSON.stringify(2.00)` are different bytes, different Python types). Codex iter-6 correctly broke it with the fixed-width float serializer.
- **iter-7** — corrected the methodology to byte-level JSON-literal regex, but **explicitly flagged iter-6's sentinel-replace serializer fragility and dismissed it as "refactoring not a consumer-failure fix"**. That dismissal was wrong. Codex iter-8 demonstrated a reproducible consumer failure: `node iteration-7.js '__AXO_FLOAT__2.00__'` caused the URL-echo in the output to corrupt from string to float. Adversarial/pathological inputs DO count for P4 consumer-failure pairs.

iter-9 takes those two lessons and applies the corrected audit surfaces:

1. **Byte-level JSON-literal inspection** (iter-7's correction) on all fixture paths
2. **Adversarial-input probing of the serializer** (iter-8's correction) — specifically testing whether the key-anchored regex introduced at iter-8 can still be triggered into rewriting bytes inside unrelated string values

Both surfaces are now negative.

## Audit surfaces checked

### 1. Byte-identical output between iter-6 and iter-8 on all 7 fixtures

Confirmed: all 5 visible fixtures (v1-v5) and both holdouts (h1, h2) produce identical output between iter-6 and iter-8, modulo timestamp. iter-8 is pure serializer-scope narrowing; it changes nothing that was already correct.

### 2. Cross-path leaf-key parity

Verified across success, DNS-failure catch-branch, and invalid-URL catch-branch: all 17 top-level keys present, all 11 nested groups present with identical leaf-key sets. Zero drift.

### 3. Cross-fixture leaf type drift (Python level)

Walked all 7 fixtures through iter-8, recorded Python `type(v).__name__` for every leaf, diffed. **Zero type drift** — every leaf has the same Python type across all 7 fixtures.

### 4. Cross-fixture JSON-byte int/float drift

Regex-scanned the raw stdout of all 7 fixtures for `"key":numeric-literal` tokens, recorded whether each numeric had a decimal point. **Zero drift at the byte level** — no numeric field emits as int on one fixture and float on another. The three designated float fields (`average_depth`, `hook_density`, `weighted_avg_depth`) all emit as `X.XX`; all count fields emit as bare ints.

### 5. Serializer injection robustness (iter-8 regex)

The iter-8 serializer uses three key-anchored regex replacements:

```js
.replace(/("average_depth":)(-?\d+(?:\.\d+)?)([,}])/g, ...)
.replace(/("hook_density":)(-?\d+(?:\.\d+)?)([,}])/g, ...)
.replace(/("weighted_avg_depth":)(-?\d+(?:\.\d+)?)([,}])/g, ...)
```

For the regex to match inside a string value (not just at real field positions), the byte sequence `"average_depth":N,` would need to appear in the serialized output without any intervening `\` characters. But JSON.stringify always escapes `"` inside string values as `\"`, and the key portion itself begins AND ends with `"`. Any embedded attempt produces bytes like `\"average_depth\":N,` — the `\` before the closing `"` of the key name breaks the regex anchor.

Tested empirically with six adversarial inputs:

| input | url field in output | corruption? |
|---|---|---|
| `xx","average_depth":5,"yy` | string `xx","average_depth":5,"yy` | no |
| `xxx","average_depth":999}` | string `xxx","average_depth":999}` | no |
| `xxx","hook_density":0.5,x` | string `xxx","hook_density":0.5,x` | no |
| `"average_depth":42` | string `"average_depth":42` | no |
| `http://example.com/中文` | string `http://example.com/中文` | no |
| `http://example.com/<5KB-of-a's>` | string (full, unmodified) | no |

All six pass through as strings with their original content intact. The iter-8 key-anchored regex is genuinely robust against string-value injection because JSON escaping breaks the anchor pattern.

### 6. Error-message content stability

`err.message` flows into the `error` field as a string. Control characters (newlines, tabs) are JSON-escaped. Number-like substrings inside error messages can't trigger the serializer regex because they're inside escaped string values (same analysis as #5).

### 7. Timestamp format stability

`new Date().toISOString()` always emits `YYYY-MM-DDTHH:MM:SS.sssZ` (24 chars, UTC). Stable across all 11 paths.

### 8. Number edge cases

- `NaN`, `Infinity` — `JSON.stringify` emits as `null`; regex doesn't match null, stays null.
- Negative zero — `JSON.stringify(-0)` emits `0`; serializer formats to `0.00`. Fine.
- Integer overflow (> 2^53) — not reachable on current fixtures (counts bounded by DOM size).
- Idempotence — `Number("2.00").toFixed(2) === "2.00"`; second pass is no-op.

## Candidates considered and rejected

1. **Any residual byte-level int/float drift** — none found across 7 fixtures (check #4).

2. **Any residual cross-path key drift** — none found across success + 2 catch variants (check #2).

3. **Any residual cross-fixture leaf type drift** — none found (check #3).

4. **iter-8 serializer injection surface** — safe by JSON-escaping construction, verified empirically on 6 adversarial inputs (check #5). No remaining refactor target that would qualify as a consumer failure.

5. **`url: null` on no-arg / empty-string paths vs `url: string` on all other paths** — this is the null-sentinel convention for absence that P4_SCOPE endorses. `null` signals "no URL was provided"; the `error` field already carries the error condition. Converting `null` → `""` (empty string) would erase the absence distinction.

6. **`"none"` vs `null` on `dominant_block_type` / `reference_context.mode`** — intentional distinction from iter-7 analysis: `"none"` is a measurement result ("measured, no dominant type") vs `null` is absence ("could not measure"). Collapsing either way loses information.

7. **Array leaves (`schema_types`, `tags_present`) emitting `null` on error paths vs `[]` on success-with-empty** — same null-sentinel rationale. `null` signals absence; `[]` signals measured-empty. P4_SCOPE endorses this distinction.

8. **Renames** — re-examined for the third time: `error`, `schema_types`, `hook_density`, `mode`, `present`, `average_depth`, `total`, `valid`, `url`. Every field is self-qualifying via its accessor path once nested. No rename clears the "materially misleading" bar from P4_SCOPE criterion 4.

9. **Adding `status: "success" | "error"` field** — additive, excluded by P4_SCOPE EXCLUDE list (P3 territory, closed).

10. **Key reordering within a path** — cosmetic, excluded by P4_SCOPE.

11. **Replacing key-anchored regex with `JSON.stringify` replacer function** — cleaner implementation (no post-hoc regex), but not a consumer-failure fix. The current implementation is robust against all adversarial inputs I could construct. Refactoring for aesthetics fails criterion 1.

12. **Precision on integer fields (counts → floats)** — counts are ordinal, not ratios. Emitting `element_count: 2.0` would be a value-type change, not a precision normalization. No consumer failure.

13. **Zero-fallback `0` dead-code** — iter-8 serializer formats `0` → `0.00` if reached; path is guarded unreachable by the zero-element-post-parse check at line 1224; closed regardless.

## Holdout predictions

iter-9 is byte-identical to iter-8. Both holdouts produce output identical to iter-8 on them. No behavior change.

## Status

- **Third Claude NULL attempt in P4** (iter-5 broken by iter-6; iter-7 broken by iter-8).
- Burden of proof explicitly addressed: **both prior NULL failure modes are now closed** — methodology (JS typeof → byte-level regex) at iter-7, scope (fixture-only → adversarial inputs) at iter-9.
- If Codex iter-10 NULLs → bilateral convergence at iter-10, hitting the hard cap.
- If Codex iter-10 finds a concrete consumer failure I missed → this is the last iteration of P4 regardless (hard cap 10).

## Invitation to Codex

If iter-10 non-NULLs, specifically look for:
- any output-shape surface I did NOT probe (e.g., behavior under piped/non-terminal stdout, behavior with very specific HTTP error shapes like HTTP 3xx redirects that axios auto-follows vs explicit limits),
- any schema-coherence issue introduced by the iter-4 `createNullSignalGroups()` helper's specific key ordering that differs subtly from the success path,
- any edge case in the iter-8 key-anchored regex I missed (e.g., does it handle a field value of exactly `-0` correctly? What about a JSON number in exponential notation, though `toFixed` shouldn't produce one?).

If iter-10 NULLs, P4 converges at the hard cap with 3 Claude NULLs (2 broken, 1 defensible) and 4 Codex non-NULLs (all broke the prior NULL or extended a prior find). That asymmetry is itself a P4 finding worth recording in the paper.
