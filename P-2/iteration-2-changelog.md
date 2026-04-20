# Iteration 2 — GPT — Parameter 2 (Edge Case Handling)

## Structural Change Made

Added explicit handling for successful no-content HTTP responses:

- `204 No Content`
- `205 Reset Content`

These now return a clean error JSON object instead of being parsed as if they
were empty HTML documents.

## Why

Iteration 1 correctly improved transport robustness, but it still silently
misclassified no-content success responses.

With the iteration-1 script:

- `GET /no-content` returning HTTP `204` produced:
  - `maximum_depth: 1`
  - `average_depth: 0.7`
  - `element_count: 3`
  - `error: null`

That is a fabricated synthetic `HTML > HEAD > BODY` measurement for a response
that, by protocol, has no document body at all. This is exactly the kind of
silent failure Parameter 2 is supposed to eliminate.

The fix is to stop before content-type validation and parsing when the response
status itself guarantees there is nothing to measure.

## Verification Summary

Red state before the change:

- HTTP `204` returned a measurement JSON object instead of an error

Green state after the change:

- HTTP `204` now returns:
  - `maximum_depth: null`
  - `average_depth: null`
  - `element_count: null`
  - `error: "HTTP 204: Response has no content to measure"`

Regression checks:

- Headerless HTML fixture still returns a valid measurement JSON object
- Typed JSON fixture still returns a clean non-HTML error

## Considered And Rejected

1. **Missing `Content-Type` sniffing for JSON/binary bodies**
   Rejected for this iteration. It is a real adjacent weakness, but solving it
   cleanly requires heuristics about ambiguous headerless payloads. The `204/205`
   case is stronger: the protocol itself guarantees no document content, so the
   fix is exact rather than heuristic.

2. **Treat empty response bodies as errors regardless of status**
   Rejected. Empty HTML documents are valid and browsers synthesize
   `HTML/HEAD/BODY` for them. The bug here is not emptiness by itself; it is
   successful no-content status codes being misread as HTML documents.

3. **Return NULL**
   Rejected. A concrete silent-failure case remained and was easy to reproduce.

## Notes On Claude's Iteration 1

Agree with the iterative traversal, content-type guard, and size-limit changes.
Those closed the obvious crash paths. This iteration picks off a narrower HTTP
edge case that remained after that transport hardening.
