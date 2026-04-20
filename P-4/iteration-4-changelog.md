# P-4 Iteration 4 — GPT/Codex — nested signal-group type normalization

**Model:** GPT/Codex (Model B, even iterations)
**Parameter:** 4 — Output Clarity
**Category:** B (Type normalization)
**Result:** NON-NULL — normalized all remaining nested signal groups to object-always shape on non-success paths
**Starting script:** `P-4/iteration-3.js`
**Output script:** `P-4/iteration-4.js`

## What changed

On `iteration-3.js`, `heading_hierarchy` was already emitted as an object on every path, but the other 10 nested signal groups still flipped between:

- success path: object with stable leaf keys
- non-success paths: bare `null`

`iteration-4.js` closes that asymmetry in one move. Every non-success path now emits these groups as explicit null-objects with the same leaf keys they have on the success path:

- `js_dependency`
- `structured_data`
- `semantic_html`
- `machine_readable_blocks`
- `answer_first`
- `link_profile`
- `selector_affordance`
- `content_depth`
- `text_container_profile`
- `reference_context`

`heading_hierarchy` was already object-always from iter 2 and remains unchanged.

## Why this qualifies

This is a single category-B normalization move, not ten micro-moves. The consumer failure is the same across all 10 groups: a downstream pipeline that treats nested groups as objects with stable leaf keys succeeds on success fixtures and throws on non-success outputs because the parent becomes `null`.

The move is:

- **reproducible** — same access fails before and succeeds after on a concrete input
- **value-preserving** — success-path computations are untouched; only non-success container representation changed
- **cross-path complete** — every non-success emitter now uses the same null-object policy
- **non-bikeshed** — this fixes a real `NoneType`/`null` accessor cliff
- **idempotent** — applying the same null-object helpers again is a no-op

## Consumer-failure pair

```text
Category: B
Fixture URL: http://127.0.0.1:1/nonexistent

Consumer access (BEFORE the move, P-4/iteration-3.js output):
  out = json.loads(stdout)
  out["machine_readable_blocks"]["table_count"]
  # raises TypeError: 'NoneType' object is not subscriptable

Consumer access (AFTER the move, P-4/iteration-4.js output):
  out = json.loads(stdout)
  out["machine_readable_blocks"]["table_count"]
  # returns None

Value check:
  Unchanged by construction on the success path:
  - maximum_depth
  - average_depth
  - element_count
  - timestamp
  - error
  - every computed leaf inside all 11 nested signal groups
  The only representation change is on non-success paths, where 10 parent
  groups move from `null` to explicit objects with null leaves.
```

## Red-state / green-state output quote

**Red state (`iteration-3.js`, same input):**

```json
{
  "machine_readable_blocks": null,
  "selector_affordance": null,
  "reference_context": null
}
```

**Green state (`iteration-4.js`, same input):**

```json
{
  "machine_readable_blocks": {
    "table_count": null,
    "time_count": null,
    "address_count": null,
    "dl_count": null,
    "figure_count": null,
    "total": null,
    "present": null
  },
  "selector_affordance": {
    "id_count": null,
    "classed_element_count": null,
    "data_attribute_element_count": null,
    "hooked_element_count": null,
    "hook_density": null,
    "selector_rich": null
  },
  "reference_context": {
    "chrome_navigable_link_count": null,
    "contextual_navigable_link_count": null,
    "aside_navigable_link_count": null,
    "non_chrome_fragment_link_count": null,
    "mode": null
  }
}
```

## Cross-path coverage

Touched every code path that emits non-success output:

1. no-URL guard
2. HTTP 204/205
3. HTTP 206
4. non-HTML content type
5. unsupported charset
6. auto-parsed non-HTML body
7. empty body
8. body does not start with a tag
9. post-parse zero-element body
10. top-level `catch (err)`

The success path is unchanged and already emitted all 11 nested groups as objects.

## Verification

- `node --check P-4/iteration-4.js` passed
- `node P-4/iteration-3.js http://127.0.0.1:1/nonexistent` produced bare `null` for the 10 affected groups
- `node P-4/iteration-4.js http://127.0.0.1:1/nonexistent` produced explicit null-objects for the same groups
- `rg` confirmed no remaining `js_dependency: null`, `structured_data: null`, `semantic_html: null`, `machine_readable_blocks: null`, `answer_first: null`, `link_profile: null`, `selector_affordance: null`, `content_depth: null`, `text_container_profile: null`, or `reference_context: null` emitters remain in `iteration-4.js`

## Considered and rejected

1. **NULL**
   - Rejected because a concrete consumer-failure remained: object access into 10 nested groups still threw on non-success outputs.

2. **One-field-at-a-time extension of iter 2** (for example only `machine_readable_blocks`)
   - Rejected as incomplete. Mechanically valid, but it would keep the same schema policy split alive across the remaining groups.

3. **Zero-fallback `0` vs `0.0` normalization**
   - Rejected again for now. The underlying JSON serialization still collapses both to `0`, so it does not produce a clean output-shape fix without more invasive serialization changes.

4. **Field rename candidates**
   - Rejected as bikeshed. I did not find a materially misleading current name with a stronger unambiguous replacement that also beats the live object/null consumer failure above.
