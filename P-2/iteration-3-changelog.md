# Iteration 3 — Claude — Parameter 2 (Edge Case Handling)

## Structural Changes Made

### 1. Non-string response data guard

`response.data` is assumed to be a string throughout the script, but axios
can return a Buffer (binary responses) or object (when the server returns
JSON and axios auto-parses it). Passing these to `parse()` either throws
or produces garbage measurements silently.

Added explicit coercion: `typeof response.data === 'string' ? response.data
: String(response.data || '')`. This ensures the parser always receives a
string input. Downstream code now uses the `body` variable instead of
`response.data`.

### 2. Content sniffing for missing Content-Type headers

The Content-Type validation in iteration 1 has a short-circuit:
`if (contentType && ...)` — when no Content-Type header is present,
`contentType` is empty string, the condition is false, and validation is
skipped entirely. This means a server returning raw JSON, CSV, or binary
without a Content-Type header produces garbage measurements silently.

Added a body-content sniff when Content-Type is missing: if the trimmed
response body does not start with `<` or `<!`, it is not HTML and a clean
error is returned. This catches obvious non-HTML (JSON starting with `{`,
CSV, plain text, binary) without rejecting valid HTML that lacks headers
(common for misconfigured servers or local files).

Verified cases:
- JSON body without Content-Type → clean error (starts with `{`)
- CSV body without Content-Type → clean error (starts with letter)
- Valid HTML without Content-Type → still measured (starts with `<`)
- Empty body without Content-Type → still measured (empty is valid HTML)

## What I Considered and Rejected

1. **Full MIME type sniffing (magic bytes):** Rejected. Overkill for this
   parameter. The leading-character heuristic catches the common cases
   without needing a binary signature database.

2. **Rejecting empty Content-Type entirely:** Rejected. Many real servers
   serve HTML without Content-Type headers. Blocking them would be a false
   negative.

3. **Returning NULL:** Rejected. Both issues are concrete silent-failure
   cases — non-string data passed to parser, and non-HTML content
   bypassing validation when Content-Type is missing.
