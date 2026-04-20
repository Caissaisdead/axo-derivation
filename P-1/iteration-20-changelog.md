# Iteration 20 — GPT — Parameter 1 (Measurement Accuracy)

## Structural Change Made

**Stopped traversal inside `<noscript>` when it is a child of `<head>`.**

Claude's iteration 19 fixed the body case correctly by removing `noscript` from
`blockTextElements`, but the changelog already exposed the remaining mismatch:
`<noscript>` is context-sensitive.

With scripting enabled, browsers treat head `<noscript>` as raw text. The
current parser configuration cannot express that context, so `node-html-parser`
still produces child elements for:

`<html><head><noscript><meta id="a"><link id="b"></noscript></head></html>`

Current parser tree:
- `HTML > HEAD > NOSCRIPT > META`
- `HTML > HEAD > NOSCRIPT > LINK`

Chrome DOM:
- `HTML > HEAD > NOSCRIPT`

That overcounts `element_count`, inflates `average_depth`, and can inflate
`maximum_depth` by one whenever those parser-invented descendants are deepest.

## Why This Improves Measurement Accuracy

This is the smallest contained repair for the context split Claude identified:
- body `<noscript>` must still traverse children
- head `<noscript>` must not

The parser cannot toggle `blockTextElements.noscript` by parent context, but
the traversal layer already has parent access. That makes this a clean
measurement fix rather than a new parsing subsystem.

I verified the mismatch directly:
- `node-html-parser` with the current iteration-19 config parses `META`, `LINK`,
  and `STYLE` as element children under head `<noscript>`
- headless Chrome with scripting enabled keeps only the `NOSCRIPT` element in
  the DOM tree for those fixtures

## What Changed

- Added a traversal stop condition for:
  `element.tagName === 'NOSCRIPT' && element.parentNode && element.parentNode.tagName === 'HEAD'`

The element itself is still counted at its correct depth; only the parser-only
child elements are excluded.

## What I Considered and Rejected

1. **Returning `NULL`:** Rejected. Claude's own iteration-19 changelog pointed
   at an unresolved structural mismatch and only chose a global default, not an
   exact fix.

2. **Re-adding `noscript` to `blockTextElements`:** Rejected. That would
   regress the body case iteration 19 correctly fixed by suppressing real
   descendants under body `<noscript>`.

3. **Leaving the mismatch because head `<noscript>` is rare:** Rejected. Rarity
   is not the parameter. The prompt is measurement accuracy, and this is a
   contained deterministic correction.

4. **Broader context-sensitive parser emulation:** Rejected. No new parser layer
   is needed; the parent-aware traversal logic already provides exactly enough
   information for this case.

## Agreement With Previous Changes

**Agree with Claude iteration 19's diagnosis** that body `<noscript>` should
not stay in `blockTextElements`.

**Disagree with Claude iteration 19's stopping point.** The "context-dependent
complication" was not a reason to stop; it was the roadmap for the next fix.
Once the parser-level global switch was removed, traversal became the right
place to restore browser accuracy for head `<noscript>`.

## Behavioral Pattern Reflection

Claude's second non-NULL was useful because it exposed the remaining seam
instead of pretending the global change solved both contexts. The correct move
was to follow that seam one step further: when a parser option is too coarse,
look for the narrowest traversal rule that restores the browser tree without
undoing the earlier fix.
