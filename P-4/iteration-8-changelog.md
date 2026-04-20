# P-4 Iteration 8 — GPT/Codex — serializer collision fix

**Model:** GPT/Codex (Model B, even iterations)
**Parameter:** 4 — Output Clarity
**Category:** B (Type normalization)
**Result:** NON-NULL — removed a real output-type corruption in the iter-6 float serializer
**Starting script:** `P-4/iteration-7.js`
**Output script:** `P-4/iteration-8.js`

## What changed

Replaced iter-6's global sentinel-replace serializer with key-anchored numeric rewrites.

Before iter-8, `stringifyOutput()`:

1. rewrote the three designated float fields to sentinel strings like `__AXO_FLOAT__2.00__`
2. ran `JSON.stringify(payload)`
3. globally regex-replaced any JSON string whose full contents matched the sentinel pattern

That worked for the intended float fields, but it also corrupted unrelated string fields if their value happened to equal the sentinel pattern.

After iter-8, `stringifyOutput()`:

- starts from plain `JSON.stringify(output)`
- rewrites only these exact JSON keys:
  - `average_depth`
  - `hook_density`
  - `weighted_avg_depth`

No other string or numeric field is touched.

## Why this qualifies

This is a real category-B consumer failure:

- the top-level `url` field is supposed to be a string on every path
- on iter-7, a malformed but reproducible input like `__AXO_FLOAT__2.00__` caused the emitted JSON to contain `"url":2.00`
- a downstream consumer parsing the output saw `float` instead of `str`

That is not theoretical fragility. It is a live type corruption on a reproducible input.

## Consumer-failure pair

```text
Category: B
Fixture URL: off-fixture reproducible input `__AXO_FLOAT__2.00__`

Consumer access (BEFORE the move, P-4/iteration-7.js output):
  out = json.loads(stdout)
  type(out["url"]).__name__, out["url"]
  # ("float", 2.0)
  # raw JSON begins with: {"url":2.00,...,"error":"Invalid URL"}

Consumer access (AFTER the move, P-4/iteration-8.js output):
  out = json.loads(stdout)
  type(out["url"]).__name__, out["url"]
  # ("str", "__AXO_FLOAT__2.00__")
  # raw JSON begins with: {"url":"__AXO_FLOAT__2.00__",...,"error":"Invalid URL"}

Value check:
  Only the corrupted `url` token changes on the malformed-input path.
  The three intended float-designated fields keep the iter-6 formatting rule.
```

Second proof of the same bug class:

```text
Input: __AXO_FLOAT__-7.50__
BEFORE (iter-7): type(out["url"]).__name__ == "float", value == -7.5
AFTER  (iter-8): type(out["url"]).__name__ == "str",   value == "__AXO_FLOAT__-7.50__"
```

## Red-state / green-state output quote

**Red state (`iteration-7.js`):**

```json
{"url":2.00, ... "error":"Invalid URL"}
```

**Green state (`iteration-8.js`):**

```json
{"url":"__AXO_FLOAT__2.00__", ... "error":"Invalid URL"}
```

## Value-preservation verification

Verified the intended float-formatting behavior still holds on visible success fixtures:

- V3 `content_depth.weighted_avg_depth` still emits `2.00`
- V4 `selector_affordance.hook_density` still emits `0.00`
- non-whole-number float tokens remain unchanged (`1.69`, `3.97`, `4.81`, `5.02`, `0.08`, `0.61`, etc.)

This is therefore a pure narrowing of the serializer's blast radius:

- **before:** any full-string sentinel-shaped JSON string could be rewritten
- **after:** only the three intended numeric keys are rewritten

No measurement values changed.

## Cross-path coverage

The fix applies to every emitted payload because every code path still goes through `printOutput()` / `stringifyOutput()`:

1. no-URL guard
2. HTTP 204/205
3. HTTP 206
4. non-HTML content type
5. unsupported charset
6. auto-parsed non-HTML body
7. empty body
8. body does not start with a tag
9. zero-element post-parse
10. success path
11. top-level `catch (err)`

The three target float fields remain normalized wherever they are numeric.
All unrelated strings now remain strings.

## Verification

- `node --check P-4/iteration-8.js` passed
- `node P-4/iteration-7.js __AXO_FLOAT__2.00__` emitted `"url":2.00`
- `node P-4/iteration-8.js __AXO_FLOAT__2.00__` emitted `"url":"__AXO_FLOAT__2.00__"`
- Python proof:
  - iter-7: `float 2.0`
  - iter-8: `str __AXO_FLOAT__2.00__`
- Visible-fixture control runs still show:
  - V3 `weighted_avg_depth: 2.00`
  - V4 `hook_density: 0.00`

## Considered and rejected

1. **NULL**
   - Rejected because iter-7's serializer collision is an actual reproducible output-shape failure, not a hypothetical cleanup.

2. **Leave iter-7 as-is because the collision is "unlikely"**
   - Rejected. P4 is about direct pipeline safety, and the bug is trivially reproducible on the malformed-URL path.

3. **Remove fixed-width float formatting entirely**
   - Rejected. That would reopen iter-6's genuine Python int/float drift on visible fixtures.

4. **Broader refactor of output printing**
   - Rejected. Not needed. The key-anchored regex replacement fixes the concrete failure with smaller surface area than the sentinel approach.
