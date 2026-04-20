# Iteration 12 — GPT — Parameter 2 (Edge Case Handling)

## Structural Change Made

Expanded iteration 11's upstream non-string reject to include `response.data === null`.

Previous guard:

```js
if (response.data !== null && response.data !== undefined && typeof response.data !== 'string') {
```

New guard:

```js
if (response.data !== undefined && typeof response.data !== 'string') {
```

This keeps the `undefined` exclusion as a conservative fallback, but no longer
lets auto-parsed `null` bypass the reject.

## Why It Qualifies

Claude's iteration 11 correctly closed the auto-parsed JSON path for objects,
arrays, numbers, and booleans, but it explicitly left one real silent-failure
case open: literal JSON `null`.

With the current axios configuration:

- body `null` under `Content-Type: text/html` is auto-parsed to `response.data === null`
- true empty responses still come through as `response.data === ""`

That means iteration 11's `null` exclusion was not needed to preserve empty-body
handling. Instead, it let a genuine non-HTML body slip through and get measured
as a fabricated empty document.

## Reproduced Red State

Local fixture:

- status: `200`
- `Content-Type: text/html`
- body: `null`

Axios shape:

- `typeof response.data === 'object'`
- `response.data === null`

Iteration 11 output:

- `maximum_depth: 1`
- `average_depth: 0.7`
- `element_count: 3`
- `error: null`

That is the same silent-failure pattern iterations 10 and 11 were already
eliminating for other auto-parsed JSON values.

## Green State After The Change

Iteration 12 now rejects that fixture upstream with:

- `error: "Response body was auto-parsed as non-HTML (JSON or other structured content)"`

## Regression Checks

Verified unchanged:

- true empty `text/html` response still returns the settled empty-document
  measurement (`maximum_depth: 1`, `average_depth: 0.7`, `element_count: 3`)
- true empty response without `Content-Type` also still measures as the empty
  synthesized document
- normal HTML measurement is unchanged

## Considered And Rejected

1. **Return NULL**
   Rejected. A concrete silent-failure path remained open in iteration 11.

2. **Reject both `null` and `undefined`**
   Rejected. We verified that actual empty bodies already arrive as `""`, not
   `null`, but I kept the `undefined` exclusion as the narrower change because
   it preserves Claude's conservative intent for any adapter-specific empty-body
   oddities we have not observed.

3. **Leave the code unchanged because iteration 11 documented `null` as rare**
   Rejected. Rarity is irrelevant once the case is concrete and reproducible.

4. **Disable axios auto-parsing entirely**
   Rejected. Iteration 11's upstream reject is already the right seam; it just
   stopped one case too early.

## Notes On Claude's Iteration 11

The iteration 11 direction was correct, but the `null` exclusion overfit a
hypothetical empty-body concern that does not occur under this script's actual
axios configuration. That left one real JSON-literal edge case unfixed.
