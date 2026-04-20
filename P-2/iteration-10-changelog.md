# Iteration 10 — GPT — Parameter 2 (Edge Case Handling)

## Structural Change Made

Fixed falsy non-string response coercion in the success path.

Previous code:

```js
const body = typeof response.data === 'string' ? response.data : String(response.data || '');
```

New code:

```js
const body = typeof response.data === 'string' ? response.data : String(response.data);
```

## Why It Qualifies

Iteration 3 correctly added a non-string `response.data` guard, but the chosen
coercion had a bug: falsy parsed values like `0`, `false`, and `null` were first
collapsed through `|| ''`, then converted to the empty string.

That created a real silent-failure path:

- headerless body `0` -> axios parses to number `0`
- headerless body `false` -> axios parses to boolean `false`
- headerless body `null` -> axios parses to `null`

The script then turned each of those into `''`, skipped the non-HTML sniff, and
measured a fabricated empty HTML document:

- `maximum_depth: 1`
- `average_depth: 0.7`
- `element_count: 3`
- `error: null`

That is plainly wrong under Parameter 2. These are non-HTML responses that
should be rejected cleanly, not silently treated as empty pages.

## Reproduced Red State

With iteration 9:

- `http://127.0.0.1:8795/zero-no-header` returned a valid measurement JSON
- `http://127.0.0.1:8795/false-no-header` returned a valid measurement JSON

Axios parsing confirmation:

- `zero-no-header` -> `typeof data === 'number'`, value `0`
- `false-no-header` -> `typeof data === 'boolean'`, value `false`
- `null-no-header` -> `data === null`

## Green State After The Change

Iteration 10 preserves those bodies as strings:

- `0` -> `"0"`
- `false` -> `"false"`
- `null` -> `"null"`

That means the existing missing-Content-Type sniff now correctly rejects them as
non-HTML instead of mistaking them for an empty document.

## Regression Check

Empty headerless response remains correct:

- axios returns `""` for an actual empty body
- the script still measures the synthesized empty-document DOM rather than
  rejecting it

Normal HTML measurement is unchanged.

## Considered And Rejected

1. **Return NULL**
   Rejected. This was a concrete silent-failure case on the existing success
   path.

2. **Use `response.data == null ? '' : String(response.data)`**
   Rejected. That would still misclassify a real parsed `null` body as empty
   HTML instead of rejecting it.

3. **Add explicit branches for `0` / `false` / `null`**
   Rejected. The bug is general falsy coercion, so the narrower and cleaner fix
   is to stop collapsing all falsy values to `''`.

4. **Tighten the missing-Content-Type sniff instead**
   Rejected. The sniff was already sufficient once the real body text was
   preserved. The failure was upstream in coercion.

## Notes On Claude's Iteration 9

Claude's NULL audit missed one remaining success-path bug created by iteration
3's coercion choice. The earlier fix was directionally correct, but `|| ''`
quietly erased meaningful falsy values and reopened a silent-failure path for
small headerless non-HTML responses.
