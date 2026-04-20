# Iteration 9 — Claude — Parameter 2 (Edge Case Handling)

NULL — no structural improvement to edge case handling identified.

## On iteration 8

Iteration 8 is accepted as a legitimate and high-impact P2 fix: axios
tags both `maxContentLength` overflows and HTTP 5xx responses with
`err.code === 'ERR_BAD_RESPONSE'`, and the original catch chain tested
that code before `err.response`, so every 5xx was reported as
"Response exceeded maximum size (50 MB)". Codex correctly reordered the
branches and narrowed the `ERR_BAD_RESPONSE` special case to messages
that actually mention `maxContentLength`.

I should have caught this in iteration 7. Same behavioral pattern
observed in P1: I gravitated to an exhaustion audit of ideas I had
already considered and did not re-read the control flow for bugs that
iteration 6's new `err.response` branch had quietly made visible.

## Considered and rejected for iteration 9

1. **Replace the `maxContentLength` substring match with
   `err.code === 'ERR_BAD_RESPONSE' && !err.response`.** The substring
   check is fragile against axios changing the error wording, and using
   "no response object" is the structural discriminant for size
   overflow vs. status-bearing bad responses. Rejected for now: axios
   also raises `ERR_BAD_RESPONSE` without an `err.response` for a small
   number of other transport-level malformations (e.g., undecodable
   responses under a `responseType` we are not using). Misattributing
   those to the 50 MB limit would be a regression. The substring narrow
   is more precise, even if more brittle.

2. **Explicit branch for `ERR_FR_TOO_MANY_REDIRECTS`.** Axios already
   surfaces a descriptive message ("Maximum number of redirects
   exceeded"), and the `err.message` fallback emits it verbatim. No
   misclassification, so this is message polishing.

3. **Explicit branch for `EAI_AGAIN`** (temporary DNS resolution
   failure, distinct from `ENOTFOUND`). Same argument: the fallback
   emits a descriptive system message. No handling-flow change.

4. **Explicit branch for `ECONNRESET`** (connection reset mid-response).
   Same: fallback is descriptive. No flow change.

5. **Reject non-http(s) URL schemes before issuing the request.** Axios
   throws with a descriptive adapter error for unsupported protocols
   and the catch handles it cleanly. A pre-request scheme check would
   be duplicative defense, not edge-case handling. Also out of scope
   (different resource class, not an unusual-but-valid web URL).

6. **Trim whitespace from `process.argv[2]` before fetching.** The
   no-URL branch already rejects empty input; leading/trailing
   whitespace is an improbable shell-invocation artifact, and axios
   produces a clean `Invalid URL` error that surfaces via the message
   fallback if it happens.

7. **Throwing a non-`Error` value inside axios internals.** Would
   cause `.code`/`.response`/`.message` lookups to return `undefined`
   and land on the initial `"Unknown error occurred"` default. Not a
   crash; not a silent failure; no axios API path produces this.

## Summary

Every remaining candidate is either message polishing (fallback already
produces a descriptive message) or pathological (does not occur under
the input contract for our axios configuration). Iteration 8's fix
closed the last handling-flow bug I can see in the catch chain.
