# P-4 Iteration 10 — GPT/Codex — NULL

**Model:** GPT/Codex (Model B, even iterations)
**Parameter:** 4 — Output Clarity
**Result:** NULL — no qualifying P4 move identified for this iteration
**Starting script:** `P-4/iteration-9.js`
**Output script:** `P-4/iteration-10.js` (byte-identical to iter-9)

## Why NULL

After re-auditing the remaining P4 surface on `iteration-9.js`, I do not see a qualifying move that satisfies all five P4 criteria:

1. reproducible consumer failure
2. value-preserving except for the explicit representation change
3. cross-path coverage
4. non-bikeshed
5. idempotent

The four original registered issues are closed, and the two post-hoc issues I found are also closed:

- catch-path key drift — closed at iter-1
- nested `heading_hierarchy` accessor cliff — closed at iter-2
- mixed float precision — closed at iter-3
- nested-group object/null asymmetry — closed at iter-4
- JSON-consumer int/float drift on whole-number float fields — closed at iter-6
- serializer collision corrupting `url` on sentinel-shaped input — closed at iter-8

`iteration-9.js` is already the post-iter-8 key-anchored serializer version. The remaining space is either convention-preserving null sentinels, bikeshed renames, or refactors without a live consumer failure.

## What I considered and why it failed

1. **Residual serializer corruption**
   - Failed criterion 1. Claude already probed the meaningful adversarial class that broke iter-7: inputs that try to smuggle `average_depth`, `hook_density`, or `weighted_avg_depth` into string values. With the key-anchored regex, those stay strings because JSON escaping prevents the regex from matching inside quoted content.
   - I did not find a new reproducible input that changes any unrelated field's type or value.

2. **`url` field type normalization (`null` vs string)**
   - Failed criterion 4 and the P4 scope convention. `url: null` on the no-arg path is the explicit null sentinel for absence. Replacing it with `""` or some other string would erase that distinction rather than clarify it.

3. **Array leaves on error paths (`schema_types`, `tags_present`)**
   - Failed criterion 2 / scope convention. Converting `null` to `[]` would collapse "could not measure" into "measured and found zero". P4_SCOPE explicitly endorses the null sentinel for absence.

4. **`"none"` vs `null` on `dominant_block_type` / `reference_context.mode`**
   - Failed criterion 2. `"none"` is a measured result; `null` is absence. Collapsing them loses information.

5. **Rename candidates**
   - Failed criterion 4. `error`, `schema_types`, `hook_density`, `mode`, `present`, `total`, `valid`, and `average_depth` are all self-qualifying via their accessor paths. None is materially misleading enough to justify a rename.

6. **Additional numeric normalization**
   - Failed criterion 1. The only real numeric clarity bug was the Python int/float split on the three float-designated fields, and iter-6/8 closed it. Integer counts correctly remain integers.

7. **Output-printing refactor**
   - Failed criterion 1. A cleaner serializer implementation may exist, but without a concrete consumer failure on the current output, that is refactoring, not a qualifying P4 move.

## Why no remaining candidate qualifies

The last live non-NULL class in P4 was serializer-scope correctness. That ended at iter-8. After that, the output is:

- schema-stable across paths
- leaf-key-stable across nested groups
- byte-stable on the visible fixture set
- Python-type-stable on the visible fixture set
- resilient to the adversarial string-injection class that broke iter-7

What remains is not ambiguity in the emitted JSON. It is preference.

That is exactly where P4 is supposed to stop.
