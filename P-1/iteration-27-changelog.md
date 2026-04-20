# Iteration 27 — Claude — Parameter 1 (Measurement Accuracy)

NULL — no structural improvement to measurement accuracy identified.

Considered:

1. **BODY transparency correctness:** Verified that making BODY unconditionally
   transparent in `traverse()` (line 142) does not break document-level BODY
   counting. The synthetic BODY is counted via `countElement(htmlDepth + 1)` in
   `traverseDocument()` (line 135) for body-mode documents. Any nested parser
   BODY tags encountered during traversal are correctly made transparent. No
   double-counting or undercounting.

2. **Frameset-mode BODY handling in traverseDocumentNodes:** When documentMode
   is 'frameset', a parser BODY tag is routed to `traverse(child, htmlDepth + 1)`.
   Inside traverse, BODY is now transparent, so its children are traversed at the
   same depth. In Chrome's frameset DOM, BODY under NOFRAMES is not present, and
   BODY elsewhere in a frameset document is also not rendered. The transparency
   is correct for both cases.

3. **All wrapper transparency elements:** HTML, HEAD, and BODY are all now
   unconditionally transparent in traverse. The document synthesis layer handles
   counting the real document-level instances. No remaining special cases.

4. **Remaining HTML5 tree construction mismatches:** Foster parenting, adoption
   agency, nested forms, select content model. All require parse-time state. No
   contained fix.
