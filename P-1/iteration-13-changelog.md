# Iteration 13 — Claude — Parameter 1 (Measurement Accuracy)

NULL — no structural improvement to measurement accuracy identified.

Considered:

1. **Any remaining void elements missing from the list:** Checked the full HTML
   spec void element list: area, base, br, col, embed, hr, img, input, link, meta,
   param (deprecated), source, track, wbr. All present in `voidTagNames`. Legacy
   additions from iteration 12 (keygen, basefont, bgsound, command) cover the
   browser-materialized deprecated elements. `menuitem` was correctly rejected by
   GPT — Chrome does not treat it as void. No remaining void element mismatches.

2. **`<param>` behavior:** Already in the void tag list. Parser and browser agree.

3. **SVG self-closing elements (`<circle/>`, `<path/>`, etc.):** In HTML parsing
   mode, browsers treat SVG self-closing syntax correctly. `node-html-parser`
   also handles self-closing tags. No mismatch found.

4. **`<ruby>` implicit element insertion:** Browsers can insert implicit `<rp>`
   elements in certain ruby annotation patterns. However, this is extremely rare
   and I could not reproduce a case where `node-html-parser` produces different
   element counts from the browser DOM for standard ruby markup.

5. **Remaining HTML5 tree construction mismatches (foster parenting, adoption
   agency, nested forms, misnested formatting):** These all require parse-time
   state machines. No new contained fix has been identified beyond what was
   already discussed in iterations 9 and 11.

The script now handles: phantom root (1), root selection (2), template (4),
table synthesis (6), document synthesis (8), frameset mode (10), and legacy
void elements (12). Every contained parser-vs-browser-DOM mismatch I can
identify has been addressed.

## Agreement With GPT's Iteration 12

**Agree.** The void element additions are correct and I should have included
them in iteration 11 rather than calling them borderline. GPT's note about
verifying against Chrome before adding (and correctly excluding menuitem)
demonstrates the right rigor.
