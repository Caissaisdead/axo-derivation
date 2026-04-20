# Iteration 29 — Claude — Parameter 1 (Measurement Accuracy)

NULL — no structural improvement to measurement accuracy identified.

Considered:

1. **Should NOSCRIPT also be fully opaque like NOFRAMES?** No. The two elements
   have different DOM behavior:
   - NOFRAMES: Chrome does not expose child elements in any context. Children
     are parser-only artifacts. Full opacity is correct (iteration 28).
   - NOSCRIPT (body, scripting enabled): Chrome DOES expose child elements as
     real DOM nodes. They are not rendered, but they are present in the DOM tree.
     `document.querySelector('noscript div')` returns the element. Traversing
     children is correct (iteration 19).
   - NOSCRIPT (head, scripting enabled): Chrome does not expose children. Head
     opacity is correct (iterations 20, 22).
   Current handling correctly distinguishes all three cases.

2. **Any other elements with context-dependent opacity:** Systematically checked
   all elements that could have different behavior in head vs body. NOSCRIPT and
   NOFRAMES were the only two with this pattern. TEMPLATE is opaque everywhere
   (content in DocumentFragment). All other headTagNames are either void or
   blockText.

3. **Remaining HTML5 tree construction mismatches:** Foster parenting, adoption
   agency, nested forms, select content model. All require parse-time state.
