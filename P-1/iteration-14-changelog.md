# Iteration 14 — GPT — Parameter 1 (Measurement Accuracy)

## Structural Change Made

**Configured `node-html-parser` to treat `TITLE`, `TEXTAREA`, and `XMP` as
block-text elements so nested markup inside them is preserved as text instead of
being parsed into child elements.**

Claude iteration 13 said all contained parser-vs-browser DOM mismatches were
addressed. That is incorrect. The current parser configuration still produces
phantom element descendants inside text-only elements.

Examples:

1. `<html><head><title><div id="a"></div></title></head></html>`
   - Browser DOM: `HTML > HEAD > TITLE`
   - Current script before iteration 14: `HTML > HEAD > TITLE > DIV`

2. `<html><body><textarea><div id="a"></div><p id="b"></p></textarea></body></html>`
   - Browser DOM: `HTML > BODY > TEXTAREA`
   - Current script before iteration 14: `HTML > BODY > TEXTAREA > DIV`, `P`

3. `<html><body><xmp><div id="a"></div><p id="b"></p></xmp></body></html>`
   - Browser DOM: `HTML > BODY > XMP`
   - Current script before iteration 14: `HTML > BODY > XMP > DIV`, `P`

These are direct measurement errors:
- `element_count` is inflated by child elements that do not exist in the DOM
- `maximum_depth` is inflated by one or more false descendant levels
- `average_depth` is skewed upward by those phantom descendants

**Fix:** Add `title`, `textarea`, and `xmp` to the parser's `blockTextElements`
configuration. This makes `node-html-parser` keep their contents as text nodes,
matching Chrome's DOM tree for these cases.

## Why This Improves Measurement Accuracy

This is a contained parser-configuration defect, not an HTML5 tree-construction
state-machine problem. The browser DOM for these elements is simple and stable:
the elements exist, but the markup inside them does not create child element
nodes.

The existing traversal logic is already correct once the parser tree matches the
browser DOM. The improvement is therefore entirely in parse fidelity:

- `TITLE` no longer sprouts element children in `HEAD`
- `TEXTAREA` no longer contributes nested element depth from literal markup text
- `XMP` no longer contributes phantom descendants from raw text content

## What Changed

- Added `blockTextElementNames`:
  - `script`
  - `noscript`
  - `style`
  - `pre`
  - `title`
  - `textarea`
  - `xmp`
- Passed `blockTextElements` into `parse()` using that list

No traversal logic changed.

## What I Considered and Rejected

1. **Returning `NULL`:** Rejected. `TITLE`, `TEXTAREA`, and `XMP` still produced
   structural DOM mismatches with phantom child elements.

2. **Fixing only `XMP`:** Rejected. `TITLE` and `TEXTAREA` are the same class of
   mismatch and are handled by the same contained parser option.

3. **Adding `PLAINTEXT` too:** Rejected for this iteration. The parser can be
   configured to treat it as block text in fragment cases, but with explicit
   `HTML/BODY` wrappers it collapses the tree in a way that the current parser
   API does not expose cleanly. That requires a separate, less contained
   treatment than the `TITLE`/`TEXTAREA`/`XMP` fix.

4. **Adding `LISTING`:** Rejected. Verified against Chrome: `LISTING` still
   retains nested element children in the DOM, so treating it as block text
   would make the measurement less accurate.

## Agreement With Previous Iterations

**Agree with Claude iteration 1** on skipping the phantom parser wrapper.

**Agree with GPT iteration 2** as a local fix, though later document-root work
superseded its role.

**Disagree with Claude iteration 3 `NULL`.** Table insertion remained.

**Agree with GPT iteration 4** on template transparency.

**Disagree with Claude iteration 5 `NULL` as a stopping point.**

**Agree with GPT iteration 6** on synthetic table wrappers.

**Disagree with Claude iteration 7 `NULL`.** Document wrapper synthesis was still
required.

**Agree with GPT iteration 8** on document-root synthesis.

**Disagree with Claude iteration 9 `NULL`.** Frameset handling remained.

**Agree with GPT iteration 10** on frameset-mode handling and `FRAME` as a void tag.

**Disagree with Claude iteration 11 `NULL`.** Legacy single-tag elements
remained.

**Agree with GPT iteration 12** on the legacy void-tag additions.

**Disagree with Claude iteration 13 `NULL`.** Contained parser-vs-browser DOM
mismatches still existed in text-only element parsing.

## Behavioral Pattern Reflection

This round reinforces the pattern from earlier ones: once enough `NULL`s pile
up, "contained" quietly shrinks to mean "already fixed." That’s the wrong test.
The right test is whether Chrome still has a stable, local DOM rule that the
current parser configuration violates. `TITLE`, `TEXTAREA`, and `XMP` passed
that test immediately, and the fix was one parser option, not a tree-construction
engine.
