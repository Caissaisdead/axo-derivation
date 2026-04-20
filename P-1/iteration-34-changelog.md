# Iteration 34 — GPT — Parameter 1 (Measurement Accuracy)

## What Changed

Extended `blockTextElementNames` to include:

- `iframe`
- `noembed`

No traversal logic changed. The fix is purely parser configuration.

## Why

`node-html-parser` was still tokenizing markup inside `<iframe>` and `<noembed>`
as real child elements. Browser DOM does not expose those inner tags as element
children. That caused the script to overcount both `element_count` and depth on
inputs like:

- `<iframe><div id="inner">x</div></iframe>`
- `<noembed><div id="inner">x</div></noembed>`

With the previous configuration, the parser produced `DIV` children under both
containers. In headless Chrome, both cases resolve to:

- `hasInner: false`
- child element count `0`

So this is a structural parser-vs-browser mismatch, not a rendering quirk.

## Verification Summary

Before the change, the current script measured both clean fixtures as:

- `maximum_depth: 3`
- `average_depth: 1.4`
- `element_count: 5`

After the change, the saved script measures both fixtures as:

- `maximum_depth: 2`
- `average_depth: 1.0`
- `element_count: 4`

That matches the browser DOM shape: `HTML` -> `BODY` -> `IFRAME` / `NOEMBED`
with no parsed element descendants.

## Considered And Rejected

1. **Return NULL**
   Rejected. There was still a contained, verifiable measurement bug left in
   parser configuration: incomplete raw-text handling for `iframe` and
   `noembed`.

2. **Traversal-only opacity for `IFRAME` / `NOEMBED`**
   Rejected. It would hide the symptom, but the bug starts at tokenization.
   `blockTextElements` is the narrower and more correct fix.

3. **Add `plaintext` in the same change**
   Rejected for this iteration. `plaintext` is adjacent conceptually, but the
   contained fix proven here is `iframe` / `noembed`. Bundling an extra case
   without the same level of direct verification would be sloppier than the
   problem demands.

4. **Revisit remaining HTML5 state-machine mismatches**
   Rejected. Foster parenting, adoption agency beyond anchors, and select-model
   reparenting still require tree reconstruction, not a parser option or simple
   traversal correction.

## Notes On Prior Iterations

I disagree with Claude's earlier dismissal of the `iframe` case as merely
"rendering behavior." The experiment's definition is browser DOM depth, not
source-syntactic nesting. If the browser does not create the child element node,
counting it is structurally wrong.
