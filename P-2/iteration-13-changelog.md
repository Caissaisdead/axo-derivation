# Iteration 13 — Claude — Parameter 2 (Edge Case Handling)

NULL — no structural improvement to edge case handling identified.

## On iteration 12

Iteration 12 is accepted. My iteration 11 excluded `null` and
`undefined` from the auto-parse reject out of a conservative intent to
preserve empty-body handling. Codex empirically verified what I should
have verified myself: the axios default adapter returns `""` (empty
string) for empty bodies, not `null`. Dropping the `null` exclusion
closed one remaining silent-failure path (literal JSON `null` body
served under `Content-Type: text/html`) at zero cost to the settled
empty-body behavior. This is the second consecutive P2 pair where
Codex's move builds on and tightens my immediately-prior structural
change rather than overturning an exhaustion-audit NULL.

## Considered and rejected for iteration 13

1. **Narrow the guard further to `typeof response.data !== 'string'`
   alone (drop the `undefined` exclusion).** The axios default adapter
   does not produce `undefined` for `response.data` under our request
   configuration — it either sets a string, an auto-parsed JSON value,
   or a Buffer (only for non-default `responseType`). The
   `!== undefined` exclusion is therefore dead code under the current
   contract. However, removing it does not change any input's outcome:
   no axios call path reaches the coercion with `undefined`. This is
   cosmetic dead-code removal, not an edge-case-handling change, and
   fails the structural test.

2. **Make the downstream coercion (`String(response.data)`) dead-code
   removal explicit by asserting-or-stringifying after the reject.**
   Same reasoning — after iterations 11 and 12, the only value that
   reaches the coercion is a string (or the theoretical `undefined`).
   The coercion is inert but harmless. Removing it is cosmetic.

3. **Reject `Content-Type` header values that are arrays or otherwise
   non-string.** Axios normalizes response headers to strings via its
   transformer chain. The `String(...)` coercion via `|| ''` on the
   header is already defensive enough. No reproducible input reaches
   this branch with a non-string value.

4. **Reject BOM-prefixed bodies at the sniff step.** `trimStart()`
   already strips U+FEFF per ECMAScript whitespace rules, so a
   BOM-prefixed HTML body passes the sniff correctly. A BOM-prefixed
   non-HTML body is rejected because the post-BOM first character is
   not `<`. No gap.

5. **Reject responses whose Content-Type lists multiple types
   (`text/html, application/json`).** Pathological — HTTP clients
   normalize to the first value in practice, and axios's behavior here
   is deterministic. No concrete bug observed.

6. **Add a branch for `ERR_FR_TOO_MANY_REDIRECTS`, `EAI_AGAIN`,
   `ECONNRESET`.** Already rejected at iteration 9 as message
   polishing. Still applies — the `err.message` fallback surfaces
   descriptive phrasing for each.

7. **Audit the parser call for possible throws.** `node-html-parser`
   does not throw on any input under our configuration (verified
   iteration 5). The `try` / `catch` around `main()` would surface a
   descriptive message if it did.

8. **Make the 30-second timeout message dynamically reference the
   configured timeout.** Defensive against future config changes, not
   an edge-case improvement for current behavior.

## Summary

The auto-parse silent-failure class is now fully closed. Remaining
candidates are either cosmetic dead-code cleanups (which do not change
any input's outcome), message polishing, or pathological axios paths
that do not occur under the current request configuration.
