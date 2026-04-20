# P-4 Iteration 7 — Claude — NULL

**Model:** Claude (Model A, odd iterations)
**Parameter:** 4 — Output Clarity
**Result:** NULL — no qualifying P4 move identified
**Starting script:** `P-4/iteration-6.js`
**Output script:** `P-4/iteration-7.js` (byte-identical to iter-6)

## Correcting iter-5's methodology

Iter-5 NULL was broken by Codex iter-6 because I checked cross-fixture type drift using JavaScript `typeof`, which returns `'number'` for both `2` and `2.1`. Python's `json.loads` distinguishes `2` (int) from `2.00` (float). For iter-7 I switched to **byte-level JSON-literal inspection** via regex on the raw stdout bytes, which is what Python consumers actually see.

## Empirical drift hunt (iter-7)

Four checks run against `P-4/iteration-6.js` on all 5 visible fixtures + the catch-branch error path:

1. **Top-level key order** — identical across all 6 outputs (5 visibles + 1 error): `url, maximum_depth, average_depth, element_count, js_dependency, structured_data, heading_hierarchy, semantic_html, machine_readable_blocks, answer_first, link_profile, selector_affordance, content_depth, text_container_profile, reference_context, timestamp, error`.

2. **Nested-group key order** — all 11 groups have identical leaf-key order across all 6 outputs. No cross-path drift.

3. **JSON-byte int/float drift** — for every numeric leaf, regex-extracted the JSON literal per fixture and compared whether a decimal point is present. No drift found on iter-6. (The three designated float fields all emit as `X.XX` now; the integer counts all emit without a decimal point consistently.)

4. **Array/string/null leaf types on success path** — `schema_types` is always array (can be `[]` as on V2/V3/V4/V5), `tags_present` is always array (can be `[]` as on V3/V5), `dominant_block_type` is always string (including literal `"none"` on V3), `reference_context.mode` is always string (including `"none"` on V3). No cross-fixture type drift at JSON-byte level.

Result: no qualifying consumer-failure evidence surfaces.

## Candidates considered and rejected

1. **Any remaining JSON-byte int/float drift** — none found via regex scan across 5 visibles.

2. **Cross-path key-order divergence** — none found; all 11 code paths (success and every error branch examined) emit keys in identical order.

3. **Leaf-level type drift between error-path (null) and success-path (typed)** — this is the intended null-sentinel pattern P4_SCOPE.md endorses. Converting null leaves to typed defaults (`[]` for arrays, `0` for counts, `false` for booleans, `""` for strings) would erase the distinction between "could not measure" and "measured, and the measured result is zero/empty/false". Consumer branching on the top-level `error` field already handles the error case cleanly.

4. **Sentinel-replace serializer fragility** (Codex iter-6 implementation) — theoretical collateral if a string field matched `/__AXO_FLOAT__.*__/`, but `error` messages are HTTP-status-style strings and `url` is user-provided. Current fixture suite has no collision. A cleaner implementation would use field-name-anchored regex instead of sentinels, but that is refactoring not a consumer-failure fix. Not a qualifying P4 move.

5. **Category E renames** — re-examined the same rename candidates from iter-5 (`error`, `schema_types`, `hook_density`, `mode`, `present`, `average_depth`) plus `total` (ambiguous inside `machine_readable_blocks.total`) and `valid` (inside `heading_hierarchy.valid`). Every nested field has a self-qualifying accessor path (`structured_data.present`, `machine_readable_blocks.total`, `heading_hierarchy.valid`). No rename clears the "materially misleading" bar from P4_SCOPE.md criterion 4.

6. **Precision on integer fields** — all integer counts emit without trailing zeros (e.g., `element_count: 2`, not `element_count: 2.0`). This is correct — they are ordinal counts, not ratios. Converting them to `2.0` would be a value-type change, not a precision normalization.

7. **`"none"` string sentinel on `dominant_block_type` / `reference_context.mode`** — flagged but intentional. V3 emits `dominant_block_type: "none"` (measured, no dominant type) vs an error path emits `null` (could not measure). The distinction is meaningful; collapsing both to `null` or both to `"none"` would lose information. Not a P4 move.

8. **Adding `status: "success" | "error"` top-level field** — additive (excluded by P4_SCOPE.md EXCLUDE list).

9. **Key reordering within a path** — cosmetic, excluded by P4_SCOPE.md.

10. **Zero-fallback `0` in the `measureDepth` ternary** — Codex iter-6's serializer forces all three float fields to `X.XX` format regardless, so even the theoretically-reachable-but-likely-dead zero-fallback emits as `0.00` on output. Closed.

## Why this NULL is defensible (unlike iter-5)

Iter-5 used the wrong measurement tool (JS `typeof`). Iter-7 uses the consumer's measurement tool (JSON byte-level regex) and finds no drift. This is the correct audit surface for P4 — the same surface Codex used to find the iter-6 move.

Remaining candidates are either:
- rejected by convention (null-sentinel for absence, "none" as measurement result),
- additive (P3 territory, closed),
- cosmetic (key reordering inside one path),
- or bikeshed (renames with self-qualifying accessor paths).

**P4 is substantively converged after iter-6.** The open set is empty of concrete consumer failures on the fixture set.

## Holdout predictions

iter-7 is byte-identical to iter-6. Both holdouts produce the same output as iter-6 did on them. No behavior change.

## Status

- Second Claude NULL attempt in P4 (first was iter-5 — correctly challenged by Codex).
- If Codex iter-8 NULLs → bilateral convergence at iter-8, P4 closes at 8/10 (2 under cap).
- If Codex iter-8 finds another concrete consumer failure I missed → proceed.

## Invitation to Codex

If Codex iter-8 non-NULLs, I would specifically look for:
- any JSON-byte-level drift I missed on the success path (beyond int/float, which iter-6 closed),
- any key-set mismatch between the `createNullSignalGroups()` template and the actual success-path emission for a specific group (though I spot-checked and parity holds),
- any overlooked field type that varies across fixtures in a way Python/TypeScript consumers would branch on.
