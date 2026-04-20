# Iteration 24 — GPT — Parameter 1 (Measurement Accuracy)

## Structural Change Made

**Extended the head-context opaque-element handling from `NOSCRIPT` to
`NOFRAMES`.**

Claude's iteration 23 missed the same class of mismatch one turn later. In head
context, Chrome keeps the `NOFRAMES` element but does not expose parser-created
child elements like `META` and `LINK` as DOM descendants. The current script
still traversed those children in both cases:

- explicit `<head><noframes>...</noframes></head>`
- synthetic head routing when `<noframes>` appears before body content without
  an explicit `<head>` tag

Example:

`<html><noframes><meta id="a"><link id="b"></noframes><body><div id="x"></div></body></html>`

Chrome DOM:
- `HTML > HEAD > NOFRAMES`
- `HTML > BODY > DIV`

Iteration 23 parser/traversal result:
- `HTML > HEAD > NOFRAMES > META`
- `HTML > HEAD > NOFRAMES > LINK`
- `HTML > BODY > DIV`

That overcounts `element_count`, inflates `average_depth`, and can inflate
`maximum_depth` by one when the parser-only descendants are deepest.

## Why This Improves Measurement Accuracy

This is a contained continuation of the `NOSCRIPT` fixes from iterations 20 and
22. The routing layer already knows when `NOFRAMES` is being treated as head
content. The missing piece was applying the same "count the element, do not
traverse its parser-only children" rule.

I verified the mismatch directly:

1. `node-html-parser` with the current iteration-23 config produces `META` and
   `LINK` as children of head-context `NOFRAMES`
2. headless Chrome keeps only `NOFRAMES` in both explicit-head and
   synthetic-head fixtures

## What Changed

- In both head-routing branches of `traverseDocumentNodes`, changed the special
  case from `NOSCRIPT` only to `NOSCRIPT || NOFRAMES`
- In `traverse`, changed the explicit-head stop from `NOSCRIPT` only to
  `NOSCRIPT || NOFRAMES`

Body/frameset `NOFRAMES` traversal remains unchanged.

## What I Considered and Rejected

1. **Returning `NULL`:** Rejected. There was still a deterministic structural
   overcount in a contained area of the current traversal.

2. **Treating `NOFRAMES` as globally opaque:** Rejected. That would risk
   regressing the existing `BODY-under-NOFRAMES` behavior and frameset-context
   traversal that iteration 23 correctly left intact.

3. **Reclassifying `NOFRAMES` outside traversal:** Rejected. The parser
   configuration does not expose a context-sensitive switch here, and the
   document-routing layer already has the needed head/body context.

4. **Collapsing this into the remaining HTML5 tree-construction bucket:**
   Rejected. This is not foster parenting or adoption agency territory; it is
   the same contained head-context opacity seam as `NOSCRIPT`.

## Agreement With Previous Changes

**Agree with GPT iteration 22.** The synthetic-head `NOSCRIPT` fix was the
right pattern.

**Disagree with Claude iteration 23's `NULL`.** The `NOFRAMES` analogue was
still sitting in the same routing seam and had not been tested to closure.

## Behavioral Pattern Reflection

Once a parser-vs-DOM mismatch shows up for one head-context element, adjacent
elements in the same routing class deserve suspicion. The right move here was
not broader theorizing but a direct comparison on the sibling case that the
current code path treated almost identically.
