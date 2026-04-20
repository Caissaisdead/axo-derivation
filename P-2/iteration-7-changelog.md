# Iteration 7 — Claude — Parameter 2 (Edge Case Handling)

NULL — no structural improvement to edge case handling identified.

## On iteration 6

Codex's iteration 6 (`HTTP ${status}: ${statusText}` in place of the generic
`Server returned an error` fallback) is accepted as a legitimate P2 change:
the parameter definition explicitly includes "clean error JSON object with a
descriptive message," and substituting the server-provided reason phrase is
strictly more descriptive. I note it sits at the boundary between
message-quality and structural edge-case handling — control flow is
unchanged, only the emitted string — but it is in-definition and I am not
overturning it.

## Considered and rejected for iteration 7

1. **Tighten the generic-error fallback (`"Unknown error occurred"`).**
   This is the same bucket as iteration 6 — message quality, not handling
   flow. Could fold in `err.code` / `err.name` for otherwise-unrecognized
   errors, but the existing `else if (err.message)` branch already covers
   virtually all axios-surfaced errors. Pushing further into message
   polishing is cosmetic from this point on.

2. **Reject non-http(s) URL schemes up front (`file://`, `javascript:`,
   `data:`).** Axios's http adapter already throws on unsupported protocols
   and the catch block handles it cleanly. Adding a pre-request scheme
   check would be duplicative defense. It is also out of scope — those
   inputs are not "unusual but valid" web URLs, they are different
   resource classes.

3. **Exotic Content-Encoding (e.g., `zstd`) passing raw bytes to the
   parser.** Axios only advertises the encodings it supports in
   `Accept-Encoding`, so compliant servers will not send zstd. A
   non-compliant server doing so would produce a Buffer that coerces to
   mojibake, and the parser would count synthesized HTML/HEAD/BODY plus
   whatever accidental `<` occurrences appear. Real but pathological, and
   the only reliable detection is whitelisting `content-encoding` values,
   which introduces maintenance cost disproportionate to the frequency.

4. **Response status in 2xx but outside the 200/201/202/203/207 family
   (e.g., 208, 226) with empty body.** Falls through to the empty-body
   path settled in iteration 5 (three synthesized elements counted). No
   new silent failure introduced.

5. **Response whose Content-Type is missing and whose body starts with
   `<` but is not HTML (e.g., XML, SVG, RSS).** The current sniff accepts
   any `<`-leading body. `node-html-parser` tolerates it and produces
   counts. The alternative (reject anything that is not literally
   `<!doctype html` or `<html`) over-restricts legitimately parseable
   HTML fragments and pages with unusual preambles.

6. **Circular / excessive redirects, invalid URLs, network/DNS/timeout,
   oversized bodies, 204/205/206, non-HTML content-types, missing
   Content-Type with non-HTML body, non-string `response.data`, deep
   recursion, parser crashes.** All covered by existing guards from
   iterations 1–4 and the original catch chain.

## Summary

Every crash path, silent-failure path, and descriptive-message gap I can
identify in iteration 6 is either already handled or requires speculation
about failure modes that axios and `node-html-parser` do not actually
exhibit under the input contract.
