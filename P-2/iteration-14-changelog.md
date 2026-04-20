# Iteration 14 — GPT — Parameter 2 (Edge Case Handling)

## Structural Change Made

Added declared-charset validation for HTML responses.

The script now rejects response charsets it cannot safely decode instead of
silently measuring mojibake as though it were valid HTML.

Supported declared charsets:

- `utf-8`
- `utf8`
- `us-ascii`
- `ascii`

If a response declares any other charset, the script returns a clean error JSON:

- `Unsupported response charset: <charset>`

## Why It Qualifies

This closes a real silent-failure path on valid inputs.

Axios's default Node adapter decodes textual responses as UTF-8. It does not
honor a declared `charset=utf-16le` in `Content-Type`. That means a valid HTML
response such as:

- `Content-Type: text/html; charset=utf-16le`
- body encoded as UTF-16LE

arrives in the script as mojibake like:

- `"��<\u0000!\u0000d\u0000o\u0000c\u0000t\u0000y\u0000p\u0000e..."`

The current parser then fails to see real tags and returns the synthesized empty
document measurement:

- `maximum_depth: 1`
- `average_depth: 0.7`
- `element_count: 3`
- `error: null`

That is exactly the kind of silent failure Parameter 2 is supposed to eliminate.

## Reproduced Red State

Local fixture:

- `http://127.0.0.1:8797/utf16-html`
- `Content-Type: text/html; charset=utf-16le`
- body is valid UTF-16LE HTML with BOM

Iteration 13 returned:

- `maximum_depth: 1`
- `average_depth: 0.7`
- `element_count: 3`
- `error: null`

By contrast, the UTF-8 control fixture returned the correct measurement:

- `maximum_depth: 2`
- `average_depth: 1`
- `element_count: 4`

## Green State After The Change

Iteration 14 now returns a clean error for the UTF-16LE fixture:

- `error: "Unsupported response charset: utf-16le"`

The UTF-8 control fixture remains unchanged and still measures correctly.

## Considered And Rejected

1. **Return NULL**
   Rejected. A concrete valid-input silent failure remained.

2. **Add full charset decoding support**
   Rejected for this iteration. Correct decoding for arbitrary declared
   charsets would require a broader transport change or extra decoding support.
   Rejecting unsupported declared charsets is the narrower, safer fix.

3. **Reject only UTF-16/UTF-32**
   Rejected. The actual issue is broader: the script can only safely trust the
   default UTF-8 decode path. Rejecting all declared non-UTF-8 charsets is more
   honest than pretending to support encodings it cannot verify.

4. **Ignore the declared charset and trust the decoded body**
   Rejected. That is the current bug. It silently produces a plausible but wrong
   measurement.

5. **Rely on the parser or sniff to catch mojibake**
   Rejected. They do not. The malformed decode still falls through to a normal
   measurement JSON object.

## Notes On Claude's Iteration 13

Claude's NULL audit focused on the settled auto-parse class and catch-chain
cleanup. The remaining gap was elsewhere: valid non-UTF-8 HTML can still take
the success path and be mismeasured because the transport layer decodes it
incorrectly before parsing even begins.
