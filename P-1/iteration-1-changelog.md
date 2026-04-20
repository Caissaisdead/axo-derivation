# Iteration 1 — Claude — Parameter 1 (Measurement Accuracy)

## Structural Change Made

**Fixed phantom root node miscounting when `<html>` tag is absent.**

In `node-html-parser`, `parse()` returns a virtual root wrapper node with
`nodeType === 1` but `tagName === null`. When the input HTML lacks an
explicit `<html>` tag, `root.querySelector('html')` returns null and the
fallback `|| root` passes this virtual wrapper to `measureDepth()`.

The original `traverse()` function counts every node it visits as an
element. The virtual root was counted as a real element at depth 0, causing:
- `element_count` inflated by 1
- `average_depth` skewed toward 0 (phantom depth-0 entry in the average)
- `maximum_depth` inflated by 1 (all real elements shifted one level deeper
  relative to the phantom root)

**Fix:** Before calling `traverse()`, check if the starting node has a null
`tagName`. If so, iterate its children and call `traverse()` on each
child element at depth 0 — skipping the phantom wrapper entirely.

## Why This Improves Measurement Accuracy

The DOM depth definition states: "Count only element nodes." The parser's
virtual root is not a real element node present in the HTML source — it is
an implementation artifact. Counting it violates the measurement definition
and produces different results depending on whether the input happens to
include an `<html>` tag, even when the actual DOM structure is identical.

## What Was Considered and Rejected

1. **Checking `instanceof HTMLElement` instead of `tagName`:** `node-html-parser`
   uses `HTMLElement` for both real elements and the virtual root. The only
   reliable discriminator is `tagName` being null.

2. **Always starting from `root.childNodes` instead of `querySelector('html')`:**
   This would change behavior for well-formed documents too. The current
   approach correctly handles both cases — `querySelector('html')` finds the
   real element when present, and the `tagName` check handles the fallback.

3. **Ignoring the issue because most real pages have `<html>` tags:** While
   true for typical websites, measurement accuracy requires correct results
   on all valid inputs, not just common ones. HTML fragments without `<html>`
   are valid input per the script's requirements.
