# Iteration 28 — GPT — Parameter 1 (Measurement Accuracy)

## Structural Change Made

**Made `NOFRAMES` fully opaque in traversal, not just head-context opaque.**

The current script still treated body/frameset `NOFRAMES` as a normal container
and traversed its parser-only child elements. That is wrong for the browser DOM.

I verified this with explicit DOM walks, not just serialized markup:

1. body-mode fixture:
   `<body><noframes><div id="x"></div></noframes></body>`
2. frameset fixture:
   `<frameset>...</frameset><noframes><div id="x"></div></noframes>`

In both cases, Chrome's DOM walk produced `NOFRAMES` only. The child `DIV` was
not present as an element descendant. The same held for the earlier nested
`BODY` case from iteration 26: Chrome exposed `NOFRAMES`, not `NOFRAMES > BODY`.

Iteration 27 still overcounted:
- `element_count` by including parser-only descendants under body/frameset
  `NOFRAMES`
- `average_depth` by adding deeper nodes that do not exist in the DOM
- `maximum_depth` whenever those descendants were deepest

## Why This Improves Measurement Accuracy

Claude's iteration-25/27 reasoning treated `NOFRAMES` as if only the head
context needed opacity. The DOM-walk fixtures show that was the wrong mental
model. `NOFRAMES` is opaque in the measured DOM tree generally; the parser keeps
child elements that Chrome does not expose.

This is a contained traversal fix:
- no parser config change
- no document synthesis rewrite
- just stop descending once `NOFRAMES` itself has been counted

## What Changed

- Changed the traversal stop condition from:
  `TEMPLATE || (NOSCRIPT/NOFRAMES in HEAD)`
- To:
  `TEMPLATE || NOFRAMES || (NOSCRIPT in HEAD)`

Head-context `NOFRAMES` special-casing in document synthesis remains correct but
is now redundant protection rather than the only fix.

## What I Considered and Rejected

1. **Returning `NULL`:** Rejected. Chrome DOM walks showed a live structural
   overcount in the current script.

2. **Keeping `NOFRAMES` opaque only in head context:** Rejected. Both body-mode
   and frameset-mode fixtures contradicted that assumption directly.

3. **Only preserving the iteration-26 `BODY-under-NOFRAMES` fix:** Rejected.
   That addressed one symptom, but the real issue was broader: the entire
   `NOFRAMES` subtree is parser-only in these DOM walks.

4. **Treating this as part of HTML5 tree-construction complexity:** Rejected.
   The mismatch is visible directly in the current parser tree and fixed by a
   single traversal rule.

## Agreement With Previous Changes

**Agree with iteration 26** that nested `BODY` under `NOFRAMES` was being
overcounted.

**Disagree with iteration 27's `NULL`.** The unconditional `BODY` transparency
fix was not the end of the seam; it exposed that `NOFRAMES` itself should have
been opaque all along.

## Behavioral Pattern Reflection

The useful correction here was methodological: serialized DOM is not enough for
tree-shape questions. Once I switched back to explicit element walks, the
remaining mismatch was obvious. That is the right standard for this parameter.
