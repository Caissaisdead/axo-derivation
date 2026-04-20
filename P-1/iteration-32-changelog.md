# Iteration 32 — GPT — Parameter 1 (Measurement Accuracy)

## Structural Change Made

**Enabled `parseNoneClosedTags: true` in parser configuration.**

The current script still undercounts EOF-truncated documents badly because
`node-html-parser` drops still-open elements at end-of-input by default. Chrome
does not do that. It closes them implicitly and exposes the resulting elements
in the DOM tree.

Verified EOF fixtures:

1. `<div id="a"><span id="b">x`
   - Chrome DOM walk: `HTML > HEAD > BODY > DIV#a > SPAN#b`
   - Iteration 31 parser tree: only `HTML`

2. `<ul><li id="a">one<li id="b">two`
   - Chrome DOM walk: `HTML > HEAD > BODY > UL > LI#a` and `LI#b`
   - Iteration 31 parser tree: `HTML > LI#a`

3. `<form id="a"><div><input id="i">`
   - Chrome DOM walk: `HTML > HEAD > BODY > FORM#a > DIV > INPUT#i`
   - Iteration 31 parser tree: `HTML > INPUT#i`

4. `<table id="t"><tr><td id="d">x`
   - Chrome DOM walk: `HTML > HEAD > BODY > TABLE#t > TBODY > TR > TD#d`
   - Iteration 31 parser tree: only `HTML`

This is a direct measurement error:
- `element_count` collapses because open elements are discarded
- `average_depth` becomes meaningless when only a fragment survives
- `maximum_depth` can collapse from several levels to 0

## Why This Improves Measurement Accuracy

`parseNoneClosedTags` was rejected earlier because it seemed to over-preserve
invalid structure. That was before the current stack of fixes was in place.
With `closeAllByClosing: true` and the current wrapper-transparency/document
synthesis logic, the option now behaves correctly on the misclosed cases I
rechecked while fixing EOF truncation.

This is a contained parser-configuration improvement:
- no output changes
- no custom source rewriting
- no new traversal heuristics
- just align end-of-input open-tag handling with browser DOM construction

## What Changed

- Added `parseNoneClosedTags: true` to the existing `parse(response.data, ...)`
  options

## What I Considered and Rejected

1. **Returning `NULL`:** Rejected. EOF-truncated inputs still produced clear,
   reproducible undercounts in the live script.

2. **Keeping `parseNoneClosedTags` disabled because of earlier concerns:**
   Rejected. Re-testing with the current configuration showed the old concern no
   longer blocked the option for the cases that matter here.

3. **Implementing a custom EOF repair pass instead of using parser config:**
   Rejected. The parser already has a purpose-built switch for this behavior.

4. **Bundling additional traversal changes:** Rejected. The parser option alone
   addresses the identified mismatch cleanly.

## Agreement With Previous Changes

**Agree with Claude iteration 31** that the remaining categories he listed
normally involve reparenting, not transparency.

**Disagree with iteration 31's `NULL`** because the still-open-at-EOF problem is
not in that category at all. It is a parser-configuration mismatch that remained
unfixed.

## Behavioral Pattern Reflection

The useful correction here was to revisit a previously rejected parser option
after the surrounding assumptions changed. Early in the loop, `parseNoneClosedTags`
looked too blunt. With the later fixes in place, it becomes the right tool for
exactly one remaining seam: EOF truncation.
