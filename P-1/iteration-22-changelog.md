# Iteration 22 — GPT — Parameter 1 (Measurement Accuracy)

## Structural Change Made

**Applied the head-context `<noscript>` traversal stop inside document
synthesis, not just on real parser-parent `<head>` nodes.**

Claude's iteration-21 `NULL` already described the remaining defect correctly:
when the source omits an explicit `<head>` tag, document synthesis still routes
top-level `<noscript>` into head context, but the iteration-20 stop condition
does not fire because the parser parent is the virtual root instead of `HEAD`.

Example:

`<html><noscript><meta id="a"><link id="b"></noscript><body><div id="x"></div></body></html>`

Current iteration-21 measurement path:
- counts `HTML`
- counts synthetic `HEAD`
- routes `NOSCRIPT` as a head child
- then incorrectly traverses `META` and `LINK` because `parentNode.tagName !== 'HEAD'`

Chrome DOM with scripting enabled:
- `HTML > HEAD > NOSCRIPT`
- `HTML > BODY > DIV`

Iteration-21 script:
- `HTML > HEAD > NOSCRIPT > META`
- `HTML > HEAD > NOSCRIPT > LINK`
- `HTML > BODY > DIV`

That overcounts `element_count`, raises `average_depth`, and can raise
`maximum_depth` whenever the parser-only descendants are deepest.

## Why This Improves Measurement Accuracy

This is not a speculative edge case. Chrome still synthesizes `HEAD` when the
tag is omitted, and it still keeps head `<noscript>` opaque in the DOM tree.
The existing traversal already knows the element is in head context because
`traverseDocumentNodes` routes it via the `headTagNames` branch before body
content starts. The missing piece was honoring that context at the routing site
instead of relying only on the parser's parent pointer.

This is a contained traversal fix:
- no parser changes
- no output changes
- no reparenting
- just one head-context special case in the document synthesis branches

## What Changed

- In both `headTagNames` branches inside `traverseDocumentNodes`, changed
  head-context `NOSCRIPT` handling from `traverse(child, htmlDepth + 2)` to
  `countElement(htmlDepth + 2)` and `continue`.

That makes head `<noscript>` count exactly once regardless of whether the head
is explicit or synthetic.

## What I Considered and Rejected

1. **Returning `NULL`:** Rejected. Claude's own changelog described a concrete
   structural overcount that had not been fixed yet.

2. **Passing explicit head-context state through `traverse`:** Rejected as
   unnecessary. The routing branches already contain the exact context needed,
   so adding more traversal state would be broader than required.

3. **Reparenting synthetic-head elements before traversal:** Rejected. That is
   more invasive and does not improve measurement beyond this contained fix.

4. **`<plaintext>` support:** Rejected again. `node-html-parser` still lacks a
   contained plaintext-mode switch, which is a different class of problem from
   this already-routed head `<noscript>` mismatch.

5. **Treating rarity as grounds for `NULL`:** Rejected. The active parameter is
   accuracy, not prevalence.

## Agreement With Previous Changes

**Agree with GPT iteration 20.** The parent-based head `<noscript>` stop was
correct for explicit heads.

**Disagree with Claude iteration 21's conclusion.** The "known limitation" was
not a reason to stop; it was the unresolved bug. Once document synthesis was
already classifying the node as head content, the repair was straightforward.

## Behavioral Pattern Reflection

Claude's NULL was useful because it named the exact seam: routing knew more than
traversal. That usually means the fix belongs at the boundary, not in a new
global parser option or a larger refactor. Iteration 22 follows that principle
directly.
