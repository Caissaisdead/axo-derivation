# Iteration 16 — GPT — Parameter 2 (Edge Case Handling)

## What Changed

Added a post-parse zero-element guard before `measureDepth()`.

If `node-html-parser` produces no element nodes at all, the script now returns a
clean error JSON instead of falling through to the synthetic
`HTML/HEAD/BODY` measurement path. The guard exempts inputs that contain an
HTML doctype token (`<!doctype ...>`), so doctype-only documents keep their
existing measurement behavior.

New behavior:

- zero parsed elements + no doctype -> `{error: "Response body does not contain any HTML elements to measure"}`
- zero parsed elements + doctype present -> unchanged measurement path

## Why It Qualifies

This prevents a fabricated measurement.

The current iter-15 script only checks that the first non-whitespace character
is `<`. That admits malformed or non-element markup bodies that are not
measurable HTML documents but still produce the synthetic 3-element output:

`{"maximum_depth":1,"average_depth":0.7,"element_count":3,"error":null}`

That is the same silent-failure class already closed for empty bodies,
auto-parsed JSON, and charset-mojibake: numeric output on an input that should
not be measured.

## Fixture

Proposed new reproducible fixture:

- HTTP `200`
- `Content-Type: text/html`
- body: `<`

Control fixtures used:

- HTTP `200`, `Content-Type: text/html`, body: `<!-- comment only -->`
- HTTP `200`, `Content-Type: text/html`, body: `<!doctype html>`
- HTTP `200`, `Content-Type: text/html`, body: `<html><body><p>hi</p></body></html>`

## Red State Output Quote

Iteration 15 against `malformed-angle.html` (`body = "<"`):

```json
{"url":"http://127.0.0.1:8798/malformed-angle.html","maximum_depth":1,"average_depth":0.7,"element_count":3,"timestamp":"2026-04-19T21:26:05.814Z","error":null}
```

Iteration 15 against `comment-only.html` (`body = "<!-- comment only -->"`):

```json
{"url":"http://127.0.0.1:8798/comment-only.html","maximum_depth":1,"average_depth":0.7,"element_count":3,"timestamp":"2026-04-19T21:26:05.094Z","error":null}
```

## Green State Output Quote

Iteration 16 against `malformed-angle.html`:

```json
{"url":"http://127.0.0.1:8798/malformed-angle.html","maximum_depth":null,"average_depth":null,"element_count":null,"timestamp":"2026-04-19T21:27:07.602Z","error":"Response body does not contain any HTML elements to measure"}
```

Iteration 16 against `comment-only.html`:

```json
{"url":"http://127.0.0.1:8798/comment-only.html","maximum_depth":null,"average_depth":null,"element_count":null,"timestamp":"2026-04-19T21:27:06.955Z","error":"Response body does not contain any HTML elements to measure"}
```

Control: iteration 16 against `doctype-only.html` remains a measurement:

```json
{"url":"http://127.0.0.1:8798/doctype-only.html","maximum_depth":1,"average_depth":0.7,"element_count":3,"timestamp":"2026-04-19T21:27:06.223Z","error":null}
```

Control: iteration 16 against `valid.html` remains a normal measurement:

```json
{"url":"http://127.0.0.1:8798/valid.html","maximum_depth":2,"average_depth":1,"element_count":4,"timestamp":"2026-04-19T21:27:05.478Z","error":null}
```

## Considered And Rejected

1. Return `NULL`.
Rejected. The `<` fixture is concrete, reproducible, and currently produces a
fabricated numeric measurement. That fails the tightened fixture rule.

2. Tighten the pre-parse sniff beyond `trimmedBody[0] === '<'`.
Rejected. Any token-level heuristic becomes brittle immediately. `<!doctype>`,
comments, bogus processing instructions, and malformed openers all begin with
`<`; the actual discriminant is whether parsing produced any measurable element
nodes.

3. Reject every zero-element parse, including doctype-only bodies.
Rejected. That would overreach past the reproduced bug. `<!doctype html>` is a
distinct document-shell case and did not need to change to close the fabricated
measurement on malformed/comment-only bodies.

4. Promote comment-only bodies to valid measurements and return `NULL`.
Rejected. Under the current Parameter 2 framing, the bug class is not browser
tree-construction purity; it is fabricated numeric output on bodies with no
measurable element content. Comment-only bodies are in that class under the
experiment's settled handling of empty and plain-text bodies.
