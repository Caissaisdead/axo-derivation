# Iteration 15 — Claude — Parameter 1 (Measurement Accuracy)

## Structural Change Made

**Enabled `fixNestedATags: true` in parser configuration to match browser
handling of nested anchor elements.**

Browsers close the outer `<a>` element when encountering an inner `<a>` tag
(per the HTML5 adoption agency algorithm for formatting elements). Without
this parser option, `node-html-parser` nests the inner `<a>` as a child of
the outer `<a>`.

Example:

`<div><a href="1"><span>text</span><a href="2">inner</a></a></div>`

Browser DOM:
- `DIV > A > SPAN` and `DIV > A` (two sibling anchors)

Parser without fix:
- `DIV > A > SPAN, A` (inner `A` nested under outer `A`)

This changes `average_depth` and can change `maximum_depth` when the nested
anchor or its descendants are on the deepest path. The inner `<a>` is at
the wrong depth (parent+1 instead of grandparent+1).

## Why This Improves Measurement Accuracy

This is a contained parser configuration option — `fixNestedATags` is a
built-in `node-html-parser` feature specifically designed to match browser
behavior for this case. It is not a tree construction state machine; it's
a single boolean flag that the parser already supports.

Following GPT's pattern from iterations 12 and 14: when the parser has a
configuration option that aligns its output with the browser DOM, enabling
it is a measurement accuracy improvement.

## What Was Considered

1. **Other formatting element nesting (`<b>` inside `<b>`, `<i>` inside `<i>`):**
   The parser does not offer a configuration option for these. The adoption
   agency algorithm handles many formatting elements, but `fixNestedATags`
   only covers `<a>`. The remaining formatting cases would require custom
   traversal logic that mimics the adoption agency algorithm — not a contained
   fix.

2. **`lowerCaseTagName` option:** This affects tag name case but not tree
   structure. Our comparisons use uppercase tag names throughout. Not a
   measurement accuracy issue.

3. **`comment` option:** Controls whether comment nodes are preserved. Since
   we filter by `nodeType === 1`, comments are already excluded. Not relevant.
