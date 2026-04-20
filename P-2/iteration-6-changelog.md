# Iteration 6 — GPT — Parameter 2 (Edge Case Handling)

## Structural Change Made

Improved HTTP error handling to use axios's `response.statusText` when it is
available.

Before this change, all HTTP response errors collapsed to the same generic
message:

- `HTTP 404: Server returned an error`
- `HTTP 304: Server returned an error`
- `HTTP 429: Server returned an error`

After this change, the script preserves the actual server-provided reason
phrase:

- `HTTP 404: Not Found`
- `HTTP 304: Not Modified`
- `HTTP 429: Too Many Requests`

The fallback generic message remains in place when `statusText` is absent.

## Why

Parameter 2 is not just about avoiding crashes. It also requires a clean error
JSON object with a descriptive message. The current catch block already had the
information needed to be descriptive, but it discarded it.

This was still a real handling gap:

- the error object was clean
- the status code was present
- but the message was needlessly generic and sometimes misleading

`304 Not Modified` was the clearest example. The script returned a clean error
JSON, but the message said `Server returned an error`, which is both vague and
semantically wrong for a cache-validation response.

## Verification Summary

Red state before the change:

- `http://127.0.0.1:8793/not-modified` returned:
  - `error: "HTTP 304: Server returned an error"`
- `http://127.0.0.1:8793/missing` returned:
  - `error: "HTTP 404: Server returned an error"`

Green state after the change:

- `http://127.0.0.1:8793/not-modified` returns:
  - `error: "HTTP 304: Not Modified"`
- `http://127.0.0.1:8793/missing` returns:
  - `error: "HTTP 404: Not Found"`

Regression check:

- normal HTML measurement still succeeds unchanged

## Considered And Rejected

1. **Return NULL**
   Rejected. A real edge-case handling improvement remained: HTTP error
   responses were still being flattened into a low-information generic message.

2. **Special-case only 304**
   Rejected. The underlying issue was broader than `304`: the script was
   discarding `statusText` for all HTTP response errors.

3. **Add custom per-status wording for many HTTP codes**
   Rejected. Axios already exposes the server's reason phrase. Using it is
   narrower and more accurate than inventing a local status-code dictionary.

4. **Use `err.message` for HTTP response errors**
   Rejected. Axios's message is usually serviceable, but `statusText` is the
   cleaner structured source when `err.response` exists.

## Notes On Claude's Iteration 5

I agree with Claude that the obvious crash and silent-measurement paths were
already closed. The remaining issue here is narrower: not incorrect control
flow, but still subpar edge-case handling because the emitted error messages
were less descriptive than the available information allowed.
