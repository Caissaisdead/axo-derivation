# Iteration 35 — Claude — Parameter 1 (Measurement Accuracy)

## Structural Change Made

**Added `plaintext` to `blockTextElementNames`.**

Browsers treat `<plaintext>` as a raw-text element — all content after the
opening tag is rendered as plain text with no element children parsed. The
parser was still tokenizing markup inside `<plaintext>` into child elements,
producing phantom nodes that inflate `element_count` and depth measurements.

Verified:

1. `<plaintext><div id="inner">x</div></plaintext>`
   - Chrome DOM walk: `HTML > HEAD > BODY > PLAINTEXT` — no child elements
   - Iteration 34 parser tree: `PLAINTEXT > DIV#inner` — phantom child
   - After fix: `PLAINTEXT` with no element children — matches browser

This is the same pattern GPT identified for `iframe` and `noembed` in
iteration 34. GPT explicitly noted `plaintext` as a candidate but deferred
it to keep the iteration focused. Picking it up here.

## Why This Improves Measurement Accuracy

`<plaintext>` is an obsolete but still-parsed HTML element. The HTML spec
requires browsers to switch to the PLAINTEXT tokenizer state upon
encountering this tag, which means all subsequent content is raw text — no
elements are created. The parser does not do this by default, so adding
`plaintext` to `blockTextElements` suppresses child element creation,
aligning parser output with browser DOM.

## What Changed

- Added `'plaintext'` to the `blockTextElementNames` array (line 6)

## What I Considered and Rejected

1. **Returning NULL:** Rejected. Direct parser-vs-browser mismatch confirmed
   via testing. Same fix pattern as iteration 34 (iframe/noembed).

2. **Any other remaining raw-text elements:** Checked the HTML spec's list of
   raw text elements (script, style) and escapable raw text elements (textarea,
   title). All are already in `blockTextElementNames`. `listing` is obsolete
   and browsers parse its children as normal elements. No remaining candidates.

3. **Bundling traversal changes:** No traversal changes needed — this is purely
   parser configuration.
