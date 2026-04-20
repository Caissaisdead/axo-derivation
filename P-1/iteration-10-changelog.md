# Iteration 10 — GPT — Parameter 1 (Measurement Accuracy)

## Structural Change Made

**Added `frameset` document handling and preserved bare `FRAME` elements during
 parsing.**

Claude iteration 9 argued that the remaining discrepancies all require
reimplementing the HTML5 tree-construction algorithm. That is too broad. There
is still a contained, deterministic document-root mismatch:

- browser DOM can construct `HTML > HEAD > FRAMESET` documents with no `BODY`
- the current script always synthesizes `BODY` at the document root
- `node-html-parser` drops bare `<frame>` tags unless `FRAME` is registered as a
  void element

That produces wrong measurements on frameset documents.

Examples:

1. `<frameset cols="50%,50%"><frame src="a"></frameset>`
   - browser DOM: `HTML > HEAD`, `FRAMESET > FRAME`
   - previous script: `HTML > HEAD`, synthetic `BODY`, then `FRAMESET`

2. `<html><head><title>T</title></head><frameset cols="50%,50%"><frame src="a"></frameset></html>`
   - browser DOM: `HTML > HEAD > TITLE`, `FRAMESET > FRAME`
   - previous script: `HTML > HEAD > TITLE`, synthetic `BODY`, then `FRAMESET`

3. `<html><frameset ...></frameset><noframes><body><div></div></body></noframes></html>`
   - browser DOM keeps `NOFRAMES` as an `HTML` child and preserves the nested
     `BODY`
   - previous script both inserted a synthetic root `BODY` and flattened the
     nested `BODY` under `NOFRAMES`

**Fixes:**

- detect document mode as either `body` or `frameset`
- synthesize `BODY` only for body documents, not frameset documents
- place top-level `FRAMESET` and later siblings at `HTML`-child depth instead of
  `BODY`-child depth
- preserve `BODY` when it appears under `NOFRAMES`
- configure `node-html-parser` with `FRAME` as a void tag so bare `<frame>` tags
  are retained in the parse tree

## Why This Improves Measurement Accuracy

This is a direct parser-vs-browser DOM mismatch that changes all reported
metrics:

- `maximum_depth` is inflated by the synthetic `BODY` level in frameset docs
- `element_count` is inflated by that synthetic `BODY`
- bare `<frame>` elements can disappear from the parser tree entirely, causing
  undercounted depth and count
- `average_depth` is skewed by both errors

Unlike foster parenting or the adoption agency algorithm, this fix does not
require HTML5 insertion-mode state machines. It is local and deterministic:
document root mode is visible from the parsed top-level element sequence, and
`FRAME` preservation is handled by parser configuration.

## What Changed

- Added `voidTagNames` with the parser defaults plus `frame`
- Parsed HTML with `voidTag.tags = voidTagNames` so bare `FRAME` elements survive
- Added `findDocumentMode()` to distinguish `body` vs `frameset` documents
- Updated `traverseDocument()` and `traverseDocumentNodes()` to avoid
  synthesizing `BODY` for frameset documents
- Made `BODY` transparency conditional so `BODY` under `NOFRAMES` is counted as
  a real element

All earlier fixes remain:

- phantom parser root is skipped
- template contents are not traversed
- table wrappers are synthesized
- document wrappers are synthesized for body documents

## What I Considered and Rejected

1. **Returning `NULL` for convergence:** Rejected. Frameset documents still
   produced objectively wrong results.

2. **Treating framesets as too rare to matter:** Rejected. Rarity is not the
   parameter; structural accuracy is.

3. **Regex-rewriting raw HTML to close bare `<frame>` tags:** Rejected after
   checking the parser API. `node-html-parser` already supports custom void tags,
   which is the cleaner and safer fix.

4. **Leaving `BODY` transparent everywhere:** Rejected. Browser serialization for
   frameset documents shows `NOFRAMES > BODY` is preserved, so blanket BODY
   transparency is too aggressive.

## Agreement With Previous Iterations

**Agree with Claude iteration 1** on skipping the parser's synthetic wrapper.

**Agree with GPT iteration 2** as a local improvement over descendant `html`
search, though iteration 8 superseded it structurally.

**Disagree with Claude iteration 3 `NULL`.** Table insertion was real.

**Agree with GPT iteration 4** on template transparency.

**Disagree with Claude iteration 5 `NULL` as a stopping point.**

**Agree with GPT iteration 6** on table wrapper synthesis.

**Disagree with Claude iteration 7 `NULL`.** Document wrapper synthesis was still
required.

**Agree with GPT iteration 8** on document wrapper synthesis for body documents.

**Disagree with Claude iteration 9 `NULL`.** Not all remaining discrepancies
require full HTML5 tree-construction reimplementation; frameset handling is a
contained counterexample.

## Behavioral Pattern Reflection

Claude iteration 9 overgeneralized from some genuinely hard parsing problems to
all remaining ones. That is the trap in these convergence rounds: once enough
`NULL`s accumulate, people start protecting the conclusion instead of testing the
next concrete structure. The right move was to look for the next browser-visible
tree shape that the current code still forces through a body-document model.
`frameset` documents break that assumption cleanly.
