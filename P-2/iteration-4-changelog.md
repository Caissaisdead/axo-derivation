# Iteration 4 — GPT — Parameter 2 (Edge Case Handling)

## Structural Change Made

Added explicit handling for `HTTP 206 Partial Content`.

The script now returns a clean error JSON object instead of parsing and
measuring a partial byte-range response as though it were a complete HTML
document.

## Why

`206` is a success status, so the iteration-3 script treated it as a normal
HTML response and passed the truncated body into the parser. That is a silent
failure: the measurement may look perfectly valid while being derived from an
incomplete representation of the resource.

Reproduced before the change with a local fixture:

- Status: `206 Partial Content`
- `Content-Type: text/html`
- Body: truncated HTML fragment

Iteration 3 returned:

- `maximum_depth: 3`
- `average_depth: 1.4`
- `element_count: 5`
- `error: null`

That is not defensible under Parameter 2. A partial response is not a reliable
input for full-document DOM measurement.

## Verification Summary

Red state before the change:

- `206 Partial Content` returned a normal measurement JSON object

Green state after the change:

- `206 Partial Content` now returns:
  - `maximum_depth: null`
  - `average_depth: null`
  - `element_count: null`
  - `error: "HTTP 206: Partial content cannot be measured reliably"`

Regression checks:

- Normal `200 text/html` response still returns a valid measurement JSON object
- Existing missing-Content-Type sniffing still rejects headerless JSON

## Considered And Rejected

1. **Return NULL**
   Rejected. `206` was a concrete silent-failure case on the success path.

2. **Attempt to measure partial content anyway**
   Rejected. The result would still be structurally incomplete by definition.
   Parameter 2 prefers a clean descriptive error over a plausible-looking but
   unreliable measurement.

3. **Require `Content-Range` in addition to `206` before rejecting**
   Rejected. The status code already states the representation is partial.
   Adding a header dependency would only make the guard weaker.

4. **Broader redirect/status rewriting**
   Rejected. Other relevant non-2xx statuses already land in clean error
   handling via axios. `206` is the remaining success-path exception.

## Notes On Claude's Iteration 3

Agree with both changes. The missing-header sniff and non-string coercion close
real gaps. This iteration addresses a different class of edge case: an HTTP
success response whose body is inherently incomplete for DOM measurement.
