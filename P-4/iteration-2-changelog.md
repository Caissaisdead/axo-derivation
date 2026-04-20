# P-4 Iteration 2 — GPT/Codex — null-handling explicitness (`heading_hierarchy`)

**Model:** GPT/Codex (Model B, even iterations)
**Parameter:** 4 — Output Clarity
**Category:** C (Null-handling explicitness)
**Result:** NON-NULL — normalized `heading_hierarchy` to an explicit null-object on every non-success path
**Starting script:** `P-4/iteration-1.js`
**Output script:** `P-4/iteration-2.js`

## Affected field

- `heading_hierarchy`

Before this move:

- success path emitted an object:
  - `h1_count`
  - `heading_count`
  - `skipped_levels`
  - `valid`
- every non-success path emitted `heading_hierarchy: null`

After this move:

- success path is unchanged
- every non-success path emits:

```json
"heading_hierarchy": {
  "h1_count": null,
  "heading_count": null,
  "skipped_levels": null,
  "valid": null
}
```

## Why this qualifies as category C

This is a direct-output-shape fix. The logical fields
`heading_hierarchy.h1_count`, `heading_hierarchy.heading_count`,
`heading_hierarchy.skipped_levels`, and `heading_hierarchy.valid` already
exist on the success path. On every error path they were not explicitly
representable because the parent object collapsed to `null`.

That forced every downstream consumer to branch on the parent object before
accessing any heading-hierarchy subfield. The move makes null-handling
explicit at the subfield level instead: the object shape is now stable, and
absence is carried by the existing null sentinel.

## Consumer-failure pair

```text
Category: C
Fixture URL: http://127.0.0.1:1/nonexistent
Consumer access (BEFORE the move, P-4/iteration-1.js output):
  json.loads(out)["heading_hierarchy"]["valid"]
  -> TypeError: 'NoneType' object is not subscriptable

Consumer access (AFTER the move, P-4/iteration-2.js output):
  json.loads(out)["heading_hierarchy"]["valid"]
  -> None

Value check:
  On every successful fixture output, all existing field values remain unchanged.
  On non-success paths, only the representation of heading_hierarchy changes:
  null -> {h1_count:null, heading_count:null, skipped_levels:null, valid:null}
```

This is a concrete failure on the current output shape. A scoring pipeline
that expects to read `heading_hierarchy.valid` directly cannot do so on error
paths in iter 1. It can in iter 2.

## Value-preservation verification

- Success-path computation is unchanged. No measurement helpers, traversal
  logic, fetch logic, or success-path output values were modified.
- The only new code is `createNullHeadingHierarchy()` plus replacement of
  `heading_hierarchy: null` with `heading_hierarchy: createNullHeadingHierarchy()`
  on non-success paths.
- Therefore every successful visible/holdout fixture preserves the exact same
  values as iter 1.
- The only representation change is the explicit null-object for
  `heading_hierarchy` on non-success paths, which is the move itself.

## Cross-path coverage verification

The change applies to every code path that emits `heading_hierarchy`:

1. no-URL guard
2. HTTP 204/205 path
3. HTTP 206 path
4. non-HTML content-type path
5. unsupported charset path
6. auto-parsed non-HTML path
7. empty-body path
8. non-tag-body path
9. zero-element post-parse path
10. top-level `catch (err)` path
11. success path

Coverage result:

- paths 1-10 now emit the explicit null-object
- path 11 remains the real measured object

This satisfies the cross-path requirement for the affected field.

## Idempotence

Idempotent. Once `heading_hierarchy` is emitted as the explicit null-object on
non-success paths, reapplying the same move produces no further change.

## Considered and rejected

1. **Category D — precision normalization for `average_depth`,
   `content_depth.weighted_avg_depth`, and `selector_affordance.hook_density`**
   - Rejected for this iteration.
   - Reason: still plausible, but it is a weaker consumer-failure story than
     nested-object access. It also bundles a policy decision about dimension
     classes and numeric representation that is more debatable than this move.

2. **Category B — runtime type normalization of fractional metrics**
   - Rejected for this iteration.
   - Reason: the JSON number/int-vs-float issue is real for strict consumers,
     but normalizing it without degrading direct numeric usability is awkward.
     The heading-hierarchy object/null mismatch is the cleaner failure.

3. **Category C — explicit null-object for `machine_readable_blocks`**
   - Rejected for this iteration.
   - Reason: same category and same rationale as `heading_hierarchy`, but
     `heading_hierarchy.valid` is the cleaner high-value consumer access pattern.
     One field group per iteration keeps the move isolated.

4. **Category E — rename `error` to `error_message`**
   - Rejected.
   - Reason: bikeshed. Iter 1 was right to reject it; no concrete ambiguity was
     demonstrated.

## Output schema change summary

One null-handling reshape only:

- `heading_hierarchy: null`
- becomes `heading_hierarchy: { h1_count:null, heading_count:null, skipped_levels:null, valid:null }`

No other field names, values, or success-path computations changed.
