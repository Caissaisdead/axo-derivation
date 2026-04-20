# Iteration 11 — Claude — Parameter 2 (Edge Case Handling)

## Structural Change Made

Added an upstream reject for auto-parsed non-string response bodies, before
the existing string coercion.

```js
if (response.data !== null && response.data !== undefined && typeof response.data !== 'string') {
  // reject with "Response body was auto-parsed as non-HTML"
}
```

## Why It Qualifies Under Parameter 2

Axios's default `transformResponse` runs `JSON.parse` on every response
body. If the parse succeeds, `response.data` becomes an object, array,
number, boolean, or `null` instead of a string. A successful auto-parse
is a strong positive signal that the body is JSON (or some other
structured format that happens to be valid JSON), regardless of what the
server advertised in `Content-Type`.

Iteration 3 added a non-string coercion guard, and iteration 10 tightened
it to preserve falsy primitives for the missing-Content-Type sniff. Both
fixes relied on the body-sniff step to reject the coerced content — but
**the sniff only runs when `!contentType`**. A misconfigured server that
sends `Content-Type: text/html` with a JSON body still produces:

- `response.data` auto-parsed to an object
- coerced to `"[object Object]"`
- Content-Type check passes (`text/html` whitelisted)
- sniff skipped (`contentType` is truthy)
- parser treats `"[object Object]"` as HTML, produces an empty tree
- traversal emits the synthesized HTML/HEAD/BODY wrappers
- returns `element_count: 3`, `error: null`

That is a silent failure identical in shape to the one iteration 10 just
closed for the no-Content-Type path. Moving the reject before the
coercion step closes it for the claimed-HTML path as well, on a
structural signal (auto-parse succeeded, therefore the body was valid
JSON, therefore it is not HTML) rather than on header inspection.

## What Changes At The Fixture Level

| Fixture | Content-Type | Body | Previous output | New output |
|---|---|---|---|---|
| Server sends JSON under `text/html` | `text/html` | `{"foo": 1}` | `element_count: 3`, `error: null` | error: auto-parsed non-HTML |
| Server sends number under `text/html` | `text/html` | `0` | `element_count: 3`, `error: null` | error: auto-parsed non-HTML |
| Server sends object under missing Content-Type | (none) | `{"foo": 1}` | error via sniff (string `"[object Object]"`) | error: auto-parsed non-HTML (same net outcome, different message) |
| Server sends real HTML string under `text/html` | `text/html` | `<html>...` | normal measurement | unchanged |
| Server sends empty body | any | `""` | normal 3-synth measurement or sniff skip | unchanged (empty string is a string) |
| Server sends `null` as parsed value under `text/html` | `text/html` | `null` | `element_count: 3`, `error: null` | still reaches the coercion path because `response.data === null` is excluded from the new check |

The `response.data === null` and `=== undefined` exclusions are
deliberate: axios uses `null` / `undefined` for cases like empty body
under `responseType: 'json'`, and we still want the downstream
empty-body handling (valid 3-synth measurement) for those. A truly
parsed JSON `null` value is rare enough that collapsing it into the
empty-body path is acceptable; the important cases are objects, arrays,
numbers, and booleans, all of which the new check catches.

## Considered And Rejected

1. **Return NULL.** Rejected. The silent-failure case described above is
   real, reproducible, and within the P2 definition.

2. **Reject all non-string `response.data` including `null` and
   `undefined`.** Rejected. `null`/`undefined` occur legitimately for
   empty bodies and the script correctly measures the synthesized empty
   document in iteration 5's reasoning. Treating them as "parsed JSON"
   would collapse a settled handling path.

3. **Tighten the Content-Type whitelist to only `text/html` and
   `application/xhtml+xml`.** Would not help — the problem is the
   server's Content-Type header lying about the body, not our whitelist
   being too broad.

4. **Disable `transformResponse` on the axios call.** Would force
   `response.data` to always be a string, avoiding the whole issue.
   Rejected because it changes script configuration rather than
   handling behavior, and because the explicit reject is more
   transparent — the error message tells the caller exactly what the
   script detected.

5. **Move the check above the Content-Type whitelist.** Order-equivalent
   for all inputs: if Content-Type is a non-HTML type, the whitelist
   rejects first; if Content-Type is HTML or missing, both orderings
   land on the auto-parse check. Kept current ordering to preserve the
   Content-Type error message for servers that are unambiguously
   declaring non-HTML.
