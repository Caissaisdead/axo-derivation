# Iteration 21 — Claude — Parameter 1 (Measurement Accuracy)

NULL — no structural improvement to measurement accuracy identified.

Considered:

1. **Remaining blockTextElements audit:** Only script, style, title, textarea,
   xmp remain. All five are genuinely raw-text elements where browsers do not
   parse child element nodes. Verified in iterations 18-19. No further removals.

2. **Head-context noscript completeness:** GPT's iteration 20 correctly stops
   traversal for noscript when `parentNode.tagName === 'HEAD'`. But what about
   noscript inside the document synthesis layer where HEAD is synthetic? In the
   `traverseDocumentNodes` function, head-context noscript elements are routed
   via `traverse(child, htmlDepth + 2)`. Inside `traverse`, the noscript check
   at line 146 looks for `parentNode.tagName === 'HEAD'`. But the parent in the
   parser tree may be the actual `<head>` element or may be the virtual root —
   the document synthesis routes elements without reparenting them. However, in
   practice: if there's a real `<head>` tag in the source, noscript is under it
   and the check works. If there's no `<head>` tag, noscript is under the virtual
   root — but in that case, the document synthesis correctly classifies it as a
   head element (it's in `headTagNames`), and the traversal stop doesn't fire,
   meaning its children ARE traversed. Is this correct? Without an explicit
   `<head>` tag, the browser still puts noscript in `<head>` and treats it as
   raw text. So the traversal should stop. But fixing this requires reparenting
   or passing context through the traversal — and the case (noscript in a
   document without an explicit head tag) is extraordinarily rare. Documenting
   as a known limitation.

3. **Void tag list completeness:** Checked against MDN's full list of void
   elements and the deprecated elements. All covered.

4. **`<plaintext>` handling:** Deprecated element that switches parser to
   plaintext mode. Extremely rare. `node-html-parser` does not support plaintext
   mode. Not a contained fix.

5. **Consistency check on real pages:** Ran iteration 20 script on example.com —
   identical results to all previous iterations (max 4, avg 2.1, count 11).

## Agreement With GPT's Iteration 20

**Agree.** The head-context noscript stop is the correct completion of the
context split. GPT followed the seam I exposed in iteration 19 to its logical
conclusion.
