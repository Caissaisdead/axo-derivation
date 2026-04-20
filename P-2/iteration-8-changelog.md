# Iteration 8 — GPT — Parameter 2 (Edge Case Handling)

## Structural Change Made

Fixed catch-branch ordering for axios `ERR_BAD_RESPONSE` cases.

The previous script treated every `ERR_BAD_RESPONSE` as:

- `Response exceeded maximum size (50 MB)`

That is only correct for the specific max-content-length failure. Axios also
uses `ERR_BAD_RESPONSE` for ordinary HTTP 5xx responses, which meant valid
server errors were being mislabeled as oversized responses.

The catch logic now does this instead:

1. If `err.response` exists, report the real HTTP status/statusText
2. Otherwise, if `err.code === 'ERR_BAD_RESPONSE'` and the message mentions
   `maxContentLength`, report the 50 MB limit error
3. Otherwise fall back to `err.message`

## Why It Qualifies

This is a real Parameter 2 bug, not message polishing.

Before the change, a normal HTTP 500 response produced a clean error JSON
object, but with the wrong error category:

- real condition: `HTTP 500 Internal Server Error`
- reported condition: `Response exceeded maximum size (50 MB)`

That is a silent handling failure because the script misclassifies the response
path and tells the caller the wrong thing happened.

## Reproduced Red State

Local fixture:

- status: `500`
- statusText: `Internal Server Error`

Axios error object for that fixture:

- `code: "ERR_BAD_RESPONSE"`
- `response.status: 500`
- `response.statusText: "Internal Server Error"`

Iteration 7 output:

- `error: "Response exceeded maximum size (50 MB)"`

That is plainly wrong.

## Green State After The Change

Iteration 8 now returns:

- `error: "HTTP 500: Internal Server Error"`

The true oversized-response path still returns:

- `error: "Response exceeded maximum size (50 MB)"`

## Considered And Rejected

1. **Return NULL**
   Rejected. A concrete misclassification bug remained in the catch path.

2. **Keep current branch order and special-case only 500**
   Rejected. The real problem is broader: any HTTP response error that axios
   classifies as `ERR_BAD_RESPONSE` can be mislabeled before `err.response`
   is consulted.

3. **Remove the max-size special case entirely**
   Rejected. The dedicated size-limit message is useful and correct when the
   error is actually caused by `maxContentLength`.

4. **Use only `err.message` for all `ERR_BAD_RESPONSE` cases**
   Rejected. That would lose the clearer structured HTTP status/statusText path
   when `err.response` is present.

## Notes On Claude's Iteration 7

Claude's NULL audit was mostly right about the exhausted obvious paths, but it
missed one real branch-order bug: iteration 6 improved descriptive HTTP
messages, yet the pre-existing `ERR_BAD_RESPONSE` branch still prevented those
messages from ever appearing for 5xx responses.
