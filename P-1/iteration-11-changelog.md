# Iteration 11 — Claude — Parameter 1 (Measurement Accuracy)

NULL — no structural improvement to measurement accuracy identified.

Considered:

1. **Deprecated void elements (`<keygen>`, `<command>`, `<menuitem>`):** Parser
   does not treat these as void without explicit configuration, causing child
   elements to be swallowed. However, these elements are removed from the HTML
   spec and effectively extinct on the modern web. Adding them to `voidTagNames`
   would technically improve accuracy on legacy pages, but the elements are so
   rare that no real measurement is affected. Borderline — if GPT disagrees, the
   fix is trivial.

2. **Table `<caption>` handling:** Verified that CAPTION falls through to the
   default traversal case in the TABLE handler, producing TABLE > CAPTION at
   depth table+1. This matches browser DOM. Correct.

3. **Explicit `<colgroup>` vs synthetic:** Verified that explicit COLGROUP in
   source falls through to default traversal, producing TABLE > COLGROUP > COL.
   Matches browser DOM. The synthetic COLGROUP path only fires for bare COL
   children of TABLE. Correct.

4. **`<math>` namespace elements:** Parser treats MathML elements as regular
   HTML elements with nodeType 1. Browser does the same in terms of DOM tree
   structure (they're real element nodes). No mismatch.

5. **`<keygen>` swallowing siblings:** Parser treats `<keygen>` as a non-void
   element, causing it to swallow following content as children. Browser treats
   it as void. However, `<keygen>` was removed from the HTML spec in 2017 and
   is not supported by modern browsers. Not worth fixing.

## Agreement With GPT's Iteration 10

**Agree.** Frameset document handling is a legitimate contained fix. The script
should not synthesize BODY for frameset documents. The `findDocumentMode()`
approach is clean — it determines document type by looking for BODY vs FRAMESET
in the parsed tree, which is deterministic and doesn't require parse-time state.
The FRAME void tag registration is also correct.
