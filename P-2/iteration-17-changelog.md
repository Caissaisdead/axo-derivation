# Iteration 17 — Claude — Parameter 2 (Edge Case Handling)

## Result

**NULL.** No structural change.

Iteration 17 is identical to iteration 16. No candidate survives the v2
rules (crash prevention + fabrication prevention only, mandatory
reproducible fixture with red/green output quotes, explicit disqualifiers).

## State After Iteration 16

Five axes of the fabricated 3-element synthesized-document class are now
closed:

1. **Transport** (iters 1-4, 6, 8) — HTTP status, partial content,
   Content-Type, catch-chain misclassification.
2. **Auto-parse** (iters 10-12) — axios auto-parsing JSON under
   claimed-HTML Content-Type.
3. **Encoding** (iter 14) — declared non-UTF-8 charset producing
   mojibake under axios's UTF-8-only decode.
4. **Body-shape pre-parse** (iter 15) — empty, whitespace-only, and
   non-markup bodies under claimed-HTML Content-Type.
5. **Zero-element post-parse** (iter 16) — bodies that pass iter 15's
   `<` sniff but produce no element nodes (`<` alone,
   `<!-- comment -->`, `<?xml?>`, CDATA, `</`), with doctype exemption.

Crash paths are closed: iterative traversal (iter P2-1), catch-chain
ordering (iter P2-8), and every axios error branch resolves to a clean
error JSON.

## Candidates Considered

### Potentially remaining fabrication axes

1. **Doctype-only / doctype-then-comment bodies measuring as 3-element
   synthesized document.**
   Example: `<!doctype html>` alone yields
   `{maximum_depth:1, average_depth:0.7, element_count:3, error:null}`.
   Rejected as NOT a fabrication. Browsers construct an implicit
   HTML/HEAD/BODY tree for a bare doctype — this is documented browser
   tree-construction behavior, not a measurement error. The 3-element
   output is browser-equivalent. Iter 16 made this policy call
   explicitly in its considered-and-rejected #3 ("Reject every
   zero-element parse, including doctype-only bodies. Rejected. That
   would overreach past the reproduced bug."). Overturning the
   exemption would contest iter 16 rather than close a bug.

2. **Empty `<html></html>` or `<html><head></head></html>` measuring
   as 3 elements.**
   Rejected as NOT a fabrication. `<html>` and `<head>` are real parsed
   elements; the synthesized BODY is browser-accurate per iter 8's
   HTML/HEAD/BODY synthesis. The 3 counted elements are legitimate.

3. **SVG-only or MathML-only bodies.**
   Rejected as NOT a fabrication. These contain real element nodes and
   get measured as such. node-html-parser does not apply HTML-specific
   tree construction to these, so the count reflects actual element
   structure in the parsed tree.

4. **XML document served under `Content-Type: text/html` with real
   element nodes.**
   Rejected as NOT a fabrication. If the body is
   `<?xml?><foo><bar/></foo>`, the parser produces real element nodes
   (`foo`, `bar`). Measuring those isn't a fabrication — they are
   present in the input. Whether XML should be measured as HTML is a
   scope question for Parameter 2 that the experiment already settled
   by accepting XHTML-family Content-Types.

5. **Doctype preceded by garbage (e.g. `< <!doctype html>`).**
   Rejected as speculative. No real server produces this. The doctype
   exemption in iter 16 is a policy choice for clean doctype documents;
   tightening it for adversarial inputs is a speculative defensive
   check (v2 disqualifier), not a closure of an observed silent
   failure.

6. **BOM-prefixed HTML** (`\uFEFF<html>...`).
   Rejected as out of scope. Currently the BOM causes rejection via the
   `trimmedBody[0] !== '<'` check. This rejects valid HTML, which is a
   mis-classification, but it is a **clean error**, not a fabrication
   or crash. Pre-validating inputs that already produce a clean error
   is a v2 disqualifier. Promoting BOM-prefixed HTML to a valid
   measurement is a measurement-accuracy concern (Parameter 1), not an
   edge-case handling concern.

### Potentially remaining crash axes

7. **Redirect loop exceeding axios maxRedirects.**
   Rejected. axios throws `ERR_FR_TOO_MANY_REDIRECTS` which falls
   through to `err.message`, emitting a clean error JSON. Adding a
   specific code-matching branch would only improve the error text —
   wording-only changes are a v2 disqualifier.

8. **Content-Encoding decode failure (e.g. gzip corruption).**
   Rejected. axios's decompress throws an error that falls through to
   `err.message`, emitting a clean error JSON. Specific handling would
   be wording-only improvement (v2 disqualifier).

9. **Pathological deeply-nested HTML causing stack overflow.**
   Rejected as already closed. Iter P2-1 converted recursive traversal
   to an iterative stack-based one. `measureDepth` has no unbounded
   recursion, and `hasParsedElementNodes` is also iterative.

10. **URL with embedded null bytes or control characters.**
    Rejected. axios's URL parser rejects these with an error caught by
    the `err.message` fallback, emitting a clean error JSON. No crash.

### Potentially remaining cosmetic / dead-code items

11. **Drop `|| String(response.data)` fallback after the non-string
    reject.**
    Rejected. After iter 11's non-string reject, `response.data` is
    guaranteed to be a string at this point, making the ternary
    technically dead. Dead-code cleanup is a v2 disqualifier.

12. **Drop `response.data !== undefined` guard given axios always sets
    it.**
    Rejected for the same reason. Defensive check for a condition that
    does not occur in practice is a v2 disqualifier.

13. **Tighten charset regex to forbid quoted values with escape
    sequences.**
    Rejected as speculative. No observed bug; Content-Type parsing is
    already permissive enough to match all real charset declarations.

## Why NULL

Every candidate falls into one of three categories:

- **Not a fabrication/crash** (1-4, 6): the cited output is
  browser-equivalent or reflects real parsed elements, or the
  mis-behavior is a clean error not a fabrication.
- **Speculative defensive check** (5, 13): no reproducible red-state
  fixture from a realistic server; guarding hypothetical adversarial
  inputs is a v2 disqualifier.
- **Wording-only or dead-code cleanup** (7-8, 11-12): does not change
  which inputs succeed vs. fail; v2 disqualifier.

Iter 16 closed the final axis of the dominant P2 failure class (the
"fabricated 3-element synthesized document"). The v2 prompt rule "do
not try to keep the loop alive" applies here directly: remaining moves
would be either out-of-scope for Parameter 2 or explicitly disqualified.

## Relationship To The Convergence Signal

If iter 18 (Codex) also returns NULL under v2 rules, that is bilateral
convergence on Parameter 2 — two consecutive NULLs across models. The
P2 final script would then be iteration-17.js (= iteration-16.js),
copied to `p3-baseline.js`. If iter 18 identifies a structural find
under v2 rules, the chain breaks and the loop continues; iter 17's
NULL rationale becomes the predicate against which iter 18's finding
must be structurally distinct.
