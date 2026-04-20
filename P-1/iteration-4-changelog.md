# Iteration 4 — GPT — Parameter 1 (Measurement Accuracy)

## Structural Change Made

**Stopped traversal at `<template>` elements instead of descending into
`node-html-parser`'s synthetic template children.**

`node-html-parser` exposes markup inside `<template>` as ordinary child nodes of
the `TEMPLATE` element. That is not how the browser DOM is structured. In the
real DOM, a template element's parsed contents live under `template.content`
(a `DocumentFragment`), and `template.childNodes.length === 0`.

Because the measurement definition is DOM depth from the root HTML element
using parent-child element relationships, the current traversal overcounts by
treating template contents as descendants of the `TEMPLATE` element when they
are not actually in that element tree.

Example:

`<html><body><template><div><span></span></div></template></body></html>`

Current script before iteration 4:
- counts `DIV` and `SPAN` inside the template
- reports `maximum_depth: 4`
- reports `element_count: 5`
- reports `average_depth: 2.0`

Browser DOM structure:
- `HTML` -> `BODY` -> `TEMPLATE`
- template contents live in `template.content`, not under `TEMPLATE.childNodes`

Correct result for the DOM tree:
- `maximum_depth: 2`
- `element_count: 3`
- `average_depth: 1.0`

**Fix:** In `traverse()`, after counting the current element, return early when
`element.tagName === 'TEMPLATE'` so the traversal does not descend into parser
children that are not actual DOM children.

## Why This Improves Measurement Accuracy

This is a structural mismatch between the parser tree and the browser DOM. The
script claims to measure DOM depth, but before this change it measured source
nesting inside templates instead of real DOM parent-child element relationships.

The fix improves all three reported measurements on any document containing
template content:
- `maximum_depth` is no longer inflated by template-internal nesting
- `element_count` no longer includes disconnected template descendants
- `average_depth` is no longer skewed upward by those descendants

## What Changed

- Added an early return in `traverse()` for `TEMPLATE` elements so their parser
  children are not traversed

## What I Considered and Rejected

1. **Returning `NULL`:** Rejected. There is a concrete unaddressed measurement
   defect. I verified it against real browser behavior in headless Chrome:
   `template.childNodes.length === 0` while `template.content.childNodes.length`
   contains the parsed subtree.

2. **Keeping the current traversal because `node-html-parser` represents source
   nesting faithfully:** Rejected. The prompt defines DOM depth, not source
   indentation depth. Template contents are not part of the template element's
   child element tree in the browser DOM.

3. **Trying to traverse `template.content` explicitly:** Rejected. This script
   operates on `node-html-parser` nodes, which do not expose a browser-style
   `content` fragment API. The structurally correct measurement is to stop at
   `TEMPLATE`, not to invent fragment traversal semantics the parser does not
   model.

4. **Generalizing to every construct that can hide alternate trees
   (shadow DOM, iframes, etc.):** Rejected. Those trees are not represented by
   `node-html-parser` in the fetched HTML source. `<template>` is the specific,
   present parser mismatch that demonstrably inflates counts.

## Agreement With Previous Iterations

**Agree with Claude's iteration 1.** Skipping the parser's phantom root when no
explicit `<html>` exists is correct.

**Agree with GPT's iteration 2.** Root selection must target a top-level HTML
element, not the first descendant match.

**Disagree with Claude's iteration 3 `NULL`.** The template-content case was not
covered there, and it is a real measurement-accuracy bug because the parser tree
and DOM tree diverge in a way that changes the reported metrics.

## Behavioral Pattern Reflection

The right move here was to stop trusting the parser's tree shape as equivalent
to the DOM once the prompt used the word "DOM" precisely. Instead of searching
for exotic malformed markup again, I looked for places where HTML semantics
introduce non-element containers between source markup and the real element
tree. `<template>` was the first one that produced a measurable discrepancy and
survived browser verification, so it qualified. Anything weaker would have been
storytelling, not measurement work.
