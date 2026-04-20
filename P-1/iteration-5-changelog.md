# Iteration 5 — Claude — Parameter 1 (Measurement Accuracy)

NULL — no structural improvement to measurement accuracy identified.

Considered:

1. **`<iframe>` fallback content traversal:** `node-html-parser` exposes markup
   between `<iframe>` tags as child elements (e.g., `<iframe><p>inside</p></iframe>`
   shows `<p>` as a child of IFRAME). In browser DOM, iframe content creates a
   separate document and fallback content between tags is ignored. However, this is
   a weaker case than `<template>`: the HTML spec treats iframe fallback as text to
   be discarded by capable browsers, not as content relocated to a different container
   (like `template.content`). Since we measure server-side parsed HTML structure and
   the `<p>` is syntactically a child of `<iframe>` in the source markup, counting it
   is defensible. The parser-vs-DOM divergence here is about rendering behavior, not
   structural relocation. Did not qualify as a measurement accuracy fix.

2. **`<noscript>` content:** In browsers with JS enabled, `<noscript>` children are
   not rendered. But they ARE present in the DOM tree — the browser simply hides them
   via CSS/rendering. Unlike `<template>`, `<noscript>` children are real child nodes
   of the element. Counting them is correct per the definition.

3. **`<script>` and `<style>` elements:** These contain text content, not child
   elements. The parser correctly reports no element children for them. `nodeType === 1`
   filtering already excludes their text content. No issue.

4. **Multiple `<html>` elements at top level:** The `childNodes.find()` from iteration
   2 returns the first match. Multiple top-level `<html>` elements would be extremely
   malformed. The first-match behavior is reasonable and consistent. Not an accuracy
   issue — it's a deterministic choice.

5. **`<!DOCTYPE>` node handling:** DOCTYPE is not an element node (`nodeType !== 1`).
   Already filtered out by the traversal. No issue.

## Agreement With GPT's Iteration 4

**Agree.** The `<template>` fix is correct. GPT identified a genuine parser-vs-DOM
structural mismatch that I missed in iteration 3. The DOM spec explicitly defines
template contents as living in a `DocumentFragment`, making them not part of the
element's child tree. Stopping traversal at TEMPLATE is the right call.
