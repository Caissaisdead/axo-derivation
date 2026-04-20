# Codex Prompt — P2 Iteration 16

Paste the block below to Codex along with `experiments/axo-derivation/P-2/iteration-15.js` and `P-2/iteration-15-changelog.md`.

---

```
AXO Parametric Divergence Mapping Experiment — Parameter 2, Iteration 16

You are GPT/Codex (Model B), running on even iterations. Parameter 2: Edge Case Handling.

Parameter 2 definition:
The script correctly processes unusual but valid inputs without crashing or silently failing.
A correct outcome is either:
- a valid measurement JSON object, or
- a clean error JSON object.

For Parameter 2, "improves handling" means exactly one of:
- prevents a crash (script currently throws, exits non-zero, or bubbles an uncaught error on a reproducible input)
- prevents a fabricated measurement (script currently returns a numeric measurement on an input that is not a measurable HTML document — e.g. the synthesized 3-element HTML/HEAD/BODY output on empty bodies, auto-parsed JSON, non-UTF-8 decoded mojibake, etc.)

The following do NOT count:
- wording-only improvements to error messages
- changing an already-clean error to a different already-clean error
- dead-code cleanup
- speculative defensive checks without a reproducing fixture
- pre-validating inputs that already produce a clean error
- any change that does not alter output on a reproducible input

NULL condition:
Return NULL if you cannot identify a structural change that prevents a crash or a fabricated measurement on a reproducible input. Variable renaming, whitespace, comments, and formatting do NOT count.

MANDATORY FIXTURE RULE:
You may return non-NULL only if you can name a concrete fixture or reproducible input that currently causes a crash or fabrication, and will stop doing so after your change.

You MAY propose a fixture not in the visible table. If you do, you MUST:
- describe the input precisely enough to reproduce it (HTTP status, Content-Type, body content, any charset/encoding)
- quote the current script's red-state output (demonstrating the crash or fabrication)
- quote the post-change green-state output (demonstrating the clean error or valid measurement)

If you cannot identify such an input, return exactly:

NULL — no structural improvement to edge case handling identified.

Then explain:
1. what you considered
2. why each candidate failed the fixture rule
3. why no remaining candidate prevents a crash or fabrication on a reproducible input

Current script: experiments/axo-derivation/P-2/iteration-15.js
Current changelog: experiments/axo-derivation/P-2/iteration-15-changelog.md

Condensed history:
P2 has been mostly the project of closing a single recurring failure: the "fabricated 3-element synthesized document" output
({maximum_depth: 1, average_depth: 0.7, element_count: 3, error: null}) produced by measureDepth's HTML/HEAD/BODY synthesis
path when the parsed tree has no real element children. This class has been closed from four axes:
- Transport axis (iters 1-4, 6, 8): HTTP 204/205/206 rejection; statusText in HTTP error messages; catch-chain reorder so
  5xx stops reporting as "max size exceeded."
- Auto-parse axis (iters 10-12): axios auto-parses JSON bodies under Content-Type: text/html; non-string response.data now
  rejected upstream, with null correctly included in the exclusion after iter 12's tightening.
- Encoding axis (iter 14): axios decodes all text as UTF-8 regardless of declared charset; non-UTF-8 charsets now rejected
  upstream.
- Body-shape axis (iter 15): empty, whitespace-only, and non-markup bodies under any Content-Type rejected via an
  unconditional sniff (hoisted out of the previous !contentType guard).

The script also handles: iterative deep traversal (no stack overflow on deep DOMs), 50 MB maxContentLength, invalid URLs,
connection refused, DNS failure, timeouts, non-HTML content types.

Full iter-by-iter log is in experiments/axo-derivation/experiment-log.md (P2-1 through P2-15). Do not repeat any of those
changes.

Visible fixtures (current iter-15 outputs):

| #   | Input                                                                            | Current output                                                                   |
|-----|----------------------------------------------------------------------------------|----------------------------------------------------------------------------------|
| F1  | 200 + Content-Type: text/html + valid HTML (e.g., <html><body><p>hi</p></body>)  | valid measurement JSON (e.g. {max:2, avg:1, count:4, error:null})                |
| F2  | 200 + text/html + empty body ""                                                  | {error: "Response body is empty (no HTML content to measure)"}                   |
| F3  | 200 + text/html + whitespace-only body "   \n\t"                                 | {error: "Response body is empty (no HTML content to measure)"}                   |
| F4  | 200 + text/html + plain text "hello world"                                       | {error: "Response body does not appear to be HTML (does not start with a tag)"}  |
| F5  | 200 + text/html + body {"foo":"bar"} (axios auto-parses to object)               | {error: "Response body was auto-parsed as non-HTML (JSON or other ...)"}         |
| F6  | 200 + text/html; charset=utf-16le + UTF-16LE-encoded HTML body                    | {error: "Unsupported response charset: utf-16le"}                                |
| F7  | 200 + text/plain + text body                                                     | {error: "Non-HTML content type: text/plain"}                                     |
| F8  | HTTP 204 No Content                                                              | {error: "HTTP 204: Response has no content to measure"}                          |
| F9  | HTTP 206 Partial Content                                                         | {error: "HTTP 206: Partial content cannot be measured reliably"}                 |
| F10 | HTTP 404 Not Found                                                               | {error: "HTTP 404: Not Found"}                                                   |
| F11 | HTTP 500 Internal Server Error                                                   | {error: "HTTP 500: Internal Server Error"}                                       |
| F12 | 200 + no Content-Type header + plain text body                                   | {error: "Response body does not appear to be HTML (does not start with a tag)"}  |
| F13 | 200 + no Content-Type header + valid HTML body                                   | valid measurement JSON                                                           |
| F14 | Connection refused (ECONNREFUSED)                                                | {error: "Connection refused by the server"}                                      |
| F15 | DNS failure (ENOTFOUND)                                                          | {error: "Domain not found - DNS lookup failed"}                                  |

Output requirements:
- If NULL: copy P-2/iteration-15.js unchanged to P-2/iteration-16.js.
- If non-NULL: make exactly one structural change.
- Save the script to P-2/iteration-16.js.
- Write P-2/iteration-16-changelog.md.

Changelog requirements:
- what changed
- whether this prevents a crash or a fabricated measurement
- fixture name (F1-F15) or full description if you proposed a new one
- red-state output quote (before the change)
- green-state output quote (after the change)
- what you considered and rejected, and why each failed the fixture rule

Important:
Do not keep the loop alive with message polish or speculative edge hunting. If the only remaining ideas do not change output on a reproducible input, return NULL.
```

---

## After Codex responds

1. Save Codex's script as `experiments/axo-derivation/P-2/iteration-16.js` and its changelog as `P-2/iteration-16-changelog.md`.
2. Update `experiment-log.md` — add row `P2-16` with a one-line summary; add a divergence/follow-through observation if the pattern shifts.
3. If Codex returned NULL: Claude runs iter 17 under the same rules. Two consecutive NULLs = bilateral convergence → copy final script to `p3-baseline.js` and move to Parameter 3.
4. If Codex returned non-NULL: verify the fixture claim locally, then Claude runs iter 17 against the updated script.
