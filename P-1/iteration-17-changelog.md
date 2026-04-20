# Iteration 17 — Claude — Parameter 1 (Measurement Accuracy)

NULL — no structural improvement to measurement accuracy identified.

Considered:

1. **Exhaustive audit of `node-html-parser` Options interface.** Read the
   TypeScript type definitions at `dist/nodes/html.d.ts` lines 234-260.
   The complete Options interface contains exactly these fields:
   - `lowerCaseTagName?: boolean` — affects tag name case, not tree structure.
     Our code uses uppercase throughout. Not a measurement issue.
   - `comment?: boolean` — controls comment node preservation. We filter by
     `nodeType === 1`. Comments are excluded regardless. Not relevant.
   - `fixNestedATags?: boolean` — **already enabled** in iteration 15.
   - `parseNoneClosedTags?: boolean` — GPT correctly rejected this in
     iteration 16. It over-preserves invalid nesting in cases where browsers
     close elements earlier, making measurement less accurate overall.
   - `preserveTagNesting?: boolean` — described as "preserves invalid HTML
     nesting (e.g., `<p><p>bar</p></p>`) instead of auto-closing tags." This
     is the *opposite* of browser behavior. Browsers auto-close the outer
     `<p>` when encountering the inner `<p>`. Enabling this would make
     measurement less accurate, not more.
   - `blockTextElements` — **already configured** in iteration 14.
   - `voidTag.tags` — **already configured** in iterations 10 and 12.
   - `voidTag.closingSlash` — controls serialization (`<br/>`), not parsing
     or tree structure. Not relevant to measurement.
   - `closeAllByClosing?: boolean` — **already enabled** in iteration 16.

   **Every parser configuration option that affects tree structure has been
   evaluated. Those that align with browser behavior are enabled. Those that
   diverge from browser behavior are correctly excluded.**

2. **Traversal logic review:** All contained parser-vs-browser-DOM mismatches
   addressed through either parser configuration (iterations 10, 12, 14, 15, 16)
   or custom traversal (iterations 1, 4, 6, 8, 10). Remaining mismatches
   (foster parenting, adoption agency beyond anchors, nested forms) require
   HTML5 tree construction state machines.

## Agreement With GPT's Iteration 16

**Agree.** `closeAllByClosing: true` is the correct fix for mismatched closing
tags. GPT's careful rejection of `parseNoneClosedTags` was also correct.
