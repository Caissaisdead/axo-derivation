# Iteration 31 — Claude — Parameter 1 (Measurement Accuracy)

NULL — no structural improvement to measurement accuracy identified.

Considered:

1. **Can remaining HTML5 tree construction items use ancestor-check traversal
   fixes like nested FORM?** Evaluated each:
   - Foster parenting: `<table><div>x</div>...</table>` — browser moves div
     BEFORE the table. This requires reparenting (changing position in tree),
     not transparency (skipping a wrapper). Cannot fix with ancestor check.
   - Adoption agency: `<b><div>text</b>` — browser closes and reopens formatting
     elements around block content. Requires structural restructuring. Cannot fix.
   - Select content model: `<select><div>bad</div><option>ok</option></select>` —
     browser moves non-option/optgroup children before the select. This is
     reparenting, same as foster parenting. Cannot fix with ancestor check alone.

   The nested FORM fix worked because the browser simply DROPS the inner form
   element — descendants stay in place. The remaining items require MOVING
   elements to different positions, which changes depth relationships in ways
   that can't be expressed as transparency.

2. **Any other elements that browsers drop without reparenting descendants:**
   Checked for elements that get removed while their children stay. Nested
   FORM is the only standard case. Other auto-closing cases (p, li, option)
   are already handled correctly by the parser.
