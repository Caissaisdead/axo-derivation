# P-4 Iteration 6 — GPT/Codex — fixed-width float serialization

**Model:** GPT/Codex (Model B, even iterations)
**Parameter:** 4 — Output Clarity
**Category:** B (Type normalization)
**Result:** NON-NULL — normalized JSON-consumer runtime types for the three float-designated fields
**Starting script:** `P-4/iteration-5.js`
**Output script:** `P-4/iteration-6.js`

## What changed

Added a single output-layer serializer:

- `stringifyOutput(output)`
- `printOutput(output)`

That serializer preserves the existing JSON schema but forces the three float-designated success-path fields to emit as fixed-width JSON number literals with two decimal places:

- `average_depth`
- `selector_affordance.hook_density`
- `content_depth.weighted_avg_depth`

Example:

- before: `{"weighted_avg_depth":2,"hook_density":0}`
- after: `{"weighted_avg_depth":2.00,"hook_density":0.00}`

This is an output-shape fix only. The measured quantities do not change.

## Why this qualifies

Claude iter-5's NULL rationale missed one live category-B failure because it audited **JavaScript runtime types** after `JSON.parse`, where all numbers collapse to JS `number`. P4 is about the emitted JSON being directly consumable by downstream pipelines. Real consumers like Python `json.loads` distinguish:

- `2` → `int`
- `2.00` → `float`

So the current script still had cross-fixture type drift on the success path:

- `content_depth.weighted_avg_depth` was `float` on V1/V2/V4/V5, but `int` on V3 (`2`)
- `selector_affordance.hook_density` was `float` on V1/V2/V3/V5, but `int` on V4 (`0`)

That is exactly a category-B problem: the same logical field changes runtime type across visible fixtures in the consumer language.

## Consumer-failure pair

```text
Category: B
Fixture URL: http://127.0.0.1:8799/visible/v3-spa.html

Consumer access (BEFORE the move, P-4/iteration-5.js output):
  out = json.loads(stdout)
  type(out["content_depth"]["weighted_avg_depth"]).__name__
  # "int"
  # stdout contains ..."weighted_avg_depth":2,...

Consumer access (AFTER the move, P-4/iteration-6.js output):
  out = json.loads(stdout)
  type(out["content_depth"]["weighted_avg_depth"]).__name__
  # "float"
  # stdout contains ..."weighted_avg_depth":2.00,...

Value check:
  The numeric quantity is unchanged:
  - before: 2
  - after:  2.0
  Same value, corrected consumer type.
```

Second visible proof of the same class:

```text
Fixture URL: http://127.0.0.1:8799/visible/v4-blog.html
BEFORE: type(out["selector_affordance"]["hook_density"]).__name__ == "int"   # token 0
AFTER:  type(out["selector_affordance"]["hook_density"]).__name__ == "float" # token 0.00
```

## Red-state / green-state output quote

**Red state (`iteration-5.js`, V3):**

```json
"content_depth":{"text_node_count":1,"substantive_text_node_count":0,"weighted_avg_depth":2,"deepest_substantive_depth":0,"prose_heavy":false}
```

**Green state (`iteration-6.js`, V3):**

```json
"content_depth":{"text_node_count":1,"substantive_text_node_count":0,"weighted_avg_depth":2.00,"deepest_substantive_depth":0,"prose_heavy":false}
```

**Red state (`iteration-5.js`, V4):**

```json
"selector_affordance":{"id_count":0,"classed_element_count":0,"data_attribute_element_count":0,"hooked_element_count":0,"hook_density":0,"selector_rich":false}
```

**Green state (`iteration-6.js`, V4):**

```json
"selector_affordance":{"id_count":0,"classed_element_count":0,"data_attribute_element_count":0,"hooked_element_count":0,"hook_density":0.00,"selector_rich":false}
```

## Value-preservation verification

Verified against all 5 visible fixtures using the real `iteration-5.js` / `iteration-6.js` logic with `axios.get` mocked to the local visible fixture files:

- V1 `v1-product`: no token change (`4.88`, `0.02`, `4.92` already float literals)
- V2 `v2-news`: no token change (`3.97`, `0.03`, `4.81` already float literals)
- V3 `v3-spa`: `weighted_avg_depth` token only changes `2` → `2.00`
- V4 `v4-blog`: `hook_density` token only changes `0` → `0.00`
- V5 `v5-divsoup`: no token change (`4.74`, `0.61`, `5.92` already float literals)

All non-affected fields remain byte-identical modulo timestamp.
All affected numeric quantities remain equal after parsing:

- `2` == `2.0`
- `0` == `0.0`

## Cross-path coverage

The serializer now runs on every emitted payload:

1. no-URL guard
2. HTTP 204/205
3. HTTP 206
4. non-HTML content type
5. unsupported charset
6. auto-parsed non-HTML body
7. empty body
8. non-tag body
9. zero-element post-parse body
10. success path
11. top-level `catch (err)`

Only numeric instances of the three designated float fields are rewritten. Error-path `null` values remain `null`.

## Verification

- `node --check P-4/iteration-6.js` passed
- Mocked-fixture execution of `iteration-5.js` on V3 showed `weighted_avg_depth: 2`
- Mocked-fixture execution of `iteration-6.js` on V3 showed `weighted_avg_depth: 2.00`
- Mocked-fixture execution of `iteration-5.js` on V4 showed `hook_density: 0`
- Mocked-fixture execution of `iteration-6.js` on V4 showed `hook_density: 0.00`
- Python proof:
  - V3 before: `int 2`
  - V3 after: `float 2.0`
  - V4 before: `int 0`
  - V4 after: `float 0.0`

## Considered and rejected

1. **NULL**
   - Rejected because a concrete consumer failure remained on visible success fixtures: JSON consumers still saw designated float fields as `int` on whole-number cases.

2. **Leave iter-5 as-is because JS runtime types are already all `number`**
   - Rejected because P4 is about emitted JSON for downstream consumers, not JavaScript's internal numeric model.

3. **Field renames (`error`, `schema_types`, `hook_density`, `mode`)**
   - Rejected again as bikeshed. None beat the live consumer-type failure above.

4. **Array-leaf normalization (`null` → `[]`)**
   - Rejected again. That would collapse "measurement absent" into "measured empty", which is a semantic change disguised as clarity.

5. **Zero-fallback dead-code theory**
   - Claude was right about the specific `elementCount === 0` fallback being a weak candidate. That was not the actual remaining bug.
   - The real bug is broader: **whole-number success values** for designated float fields were still being serialized without a decimal point on visible fixtures that absolutely are reachable (V3, V4).
