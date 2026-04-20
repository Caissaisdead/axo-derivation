# Iteration 33 — Claude — Parameter 1 (Measurement Accuracy)

NULL — no structural improvement to measurement accuracy identified.

Considered:

1. **Does `parseNoneClosedTags` interact negatively with existing fixes?**
   Checked: document synthesis still counts HTML/HEAD/BODY correctly when
   unclosed tags are preserved. Table synthesis still inserts TBODY/TR for
   bare table children. Nested FORM transparency still triggers on ancestor
   check. TEMPLATE/NOFRAMES opacity still stops traversal. No negative
   interactions found.

2. **Should `preserveTagNesting` now be enabled?** No. This option prevents
   auto-closing of tags like `<p>`, `<li>`, `<option>` when a sibling of the
   same type appears. Browsers DO auto-close these elements (e.g.,
   `<p>a<p>b` produces two sibling `<p>` elements, not nested ones).
   Enabling `preserveTagNesting` would make the parser LESS accurate for
   browser-DOM measurement. Correctly excluded.

3. **Any remaining parser options not yet evaluated?** No. All
   `node-html-parser` options that affect tree structure are now either
   enabled (`blockTextElements`, `voidTag`, `fixNestedATags`,
   `closeAllByClosing`, `parseNoneClosedTags`) or correctly excluded
   (`preserveTagNesting`, `lowerCaseTagName`, `comment`).

4. **Do preserved unclosed tags expose new reparenting mismatches?** Checked
   `<select><div>text</div><option>ok</option></select>` — parser now keeps
   the div inside select (with `parseNoneClosedTags`), but browser moves it
   before the select. This is still reparenting, not transparency. Same
   category as foster parenting and adoption agency — unfixable at traversal
   level.
