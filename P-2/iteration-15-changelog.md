# Iteration 15 — Claude — Parameter 2 (Edge Case Handling)

## Structural Change Made

Hoisted the body-shape sniff out of the `!contentType` branch and made it run
unconditionally, and added an explicit empty-body rejection before it.

Before iter 15, the script only sniffed the body when `Content-Type` was
absent. When a server sent `Content-Type: text/html` with an empty,
whitespace-only, or tags-free body, the sniff was skipped, the parser was
handed a body with no elements, and `measureDepth` fell through to its
synthesized-document path — returning `maximum_depth: 1`, `average_depth: 0.7`,
`element_count: 3`, `error: null`.

After iter 15, the same inputs are rejected with a clean error JSON:

- Empty or whitespace-only body → `"Response body is empty (no HTML content to measure)"`
- Body whose first non-whitespace character is not `<` → `"Response body does not appear to be HTML (does not start with a tag)"`

These two checks now run regardless of `Content-Type`, so the old
missing-Content-Type sniff branch is subsumed.

## Why It Qualifies

This closes a real silent-failure path on valid inputs under Parameter 2.

Reproduced red state (local fixtures on iteration-14.js, Content-Type: text/html):

| Fixture               | Body                       | Iter 14 output                                    |
|-----------------------|----------------------------|----------------------------------------------------|
| `/empty-html`         | `""`                       | `{maximum_depth: 1, average_depth: 0.7, count: 3, error: null}` |
| `/whitespace-html`    | `"   \n   \t\n"`           | `{maximum_depth: 1, average_depth: 0.7, count: 3, error: null}` |
| `/text-only`          | `"hello world no tags"`    | `{maximum_depth: 1, average_depth: 0.7, count: 3, error: null}` |
| `/utf8-html` (control)| `<html><body><p>hi</p>...` | `{maximum_depth: 2, average_depth: 1, count: 4, error: null}`   |

All three red-state rows are indistinguishable from a legitimate 3-element
page. That is the same silent-failure class iter 10/11/12 closed for
auto-parsed bodies and iter 14 closed for non-UTF-8 charsets: a fabricated
3-element measurement produced by the head/body synthesis path when the
parsed tree has no real element children. This time the trigger is not the
encoding or the parse, it is the body shape itself combined with a claimed
`text/html` Content-Type.

Green state (iteration-15.js, same fixtures):

| Fixture            | Iter 15 output                                                     |
|--------------------|--------------------------------------------------------------------|
| `/empty-html`      | `{error: "Response body is empty (no HTML content to measure)"}`   |
| `/whitespace-html` | `{error: "Response body is empty (no HTML content to measure)"}`   |
| `/text-only`       | `{error: "Response body does not appear to be HTML ..."}`          |
| `/utf8-html`       | `{maximum_depth: 2, average_depth: 1, count: 4, error: null}` (unchanged) |

## Relationship To Prior Iterations

This generalizes the iter 11 pattern (upstream reject of inputs that cannot
be measured as HTML): iter 11 caught auto-parsed JSON under
`Content-Type: text/html`, iter 14 caught non-UTF-8 declared charsets, and
iter 15 now catches empty/whitespace-only/non-markup bodies. The
`!contentType`-gated sniff that iter 3 introduced was a partial version of
this check — the guard is removed so the rule applies symmetrically whether
or not a `Content-Type` was declared.

Iter 5's audit explicitly noted "empty bodies (correct behavior)." That was
wrong under the post-iter-10/11/12 understanding of silent failure. This
iteration overturns that assertion.

## Considered And Rejected

1. **Return NULL.** Rejected. A concrete valid-input silent failure
   remained after iter 14. The `text/html` + empty-body case fabricates a
   3-element measurement that is identical in shape to a legitimate minimal
   page — exactly the class of failure iter 10/11/12 and iter 14 worked to
   eliminate.

2. **Post-parse validity check (count real element nodes in tree and
   reject if zero).** Rejected in favor of the pre-parse check. Post-parse
   detection would require distinguishing synthesized elements from real
   ones inside `measureDepth`, which is bigger surgery than Parameter 2
   allows. The pre-parse check closes the same failure class with narrower
   change.

3. **Reject only empty-body, leave the first-char check only under
   `!contentType`.** Rejected. Whitespace-only and plain-text bodies under
   `Content-Type: text/html` produce the same fabricated measurement as
   empty bodies. Leaving the first-char check Content-Type-gated would close
   only one of the three red rows.

4. **Drop the now-inert `String()` coercion fallback and the `undefined`
   exclusion in the non-string check.** Rejected. Iter 13 already evaluated
   these as cosmetic dead-code cleanup, not structural edge-case handling.
   Still true.

5. **Expand the charset check to also reject `text/html` without charset
   when body does not appear to be ASCII-compatible.** Rejected as
   speculative. A missing charset is legal; only declared non-UTF-8 was the
   iter 14 bug. Adding heuristic body-encoding detection would invent an
   edge case rather than close an observed one.

## Notes On Codex's Iteration 14

Iter 14's charset validation and this iteration's empty/non-markup rejection
are adjacent members of the same class: both are upstream rejects for
transport-layer failures that reach the parser looking like valid input and
silently produce fabricated 3-element measurements. Iter 14 found the
encoding axis (bytes decoded wrong); iter 15 found the shape axis (no
elements to parse). The parser's HTML/HEAD/BODY synthesis is the common
downstream symptom for both.
