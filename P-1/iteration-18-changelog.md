# Iteration 18 — GPT — Parameter 1 (Measurement Accuracy)

## Structural Change Made

**Removed `pre` from `blockTextElements`.**

That inherited configuration was simply wrong for browser DOM. `<pre>` is not a
raw-text element. Browsers still parse element tags inside it:

`<pre><b id="x">x</b></pre>`

Browser DOM:
- `PRE > B`

Current parser configuration before this change:
- `PRE` only, because `pre: true` forces the parser to keep the contents as text

That undercounts real elements inside `<pre>`, shortens the deepest path under
`PRE`, and skews the average downward by collapsing descendant depth.

## Why This Improves Measurement Accuracy

Claude's iteration-17 audit was exhaustive about **option names**, but it was
not exhaustive about whether the **current option values** actually match
browser structure. `blockTextElements` was treated as already-settled, but one
of its enabled values was incorrect.

This is a contained parser-configuration fix:
- no traversal rewrite
- no new output fields
- no new heuristics
- just removing a browser-divergent parser setting

I verified both sides:
- `node-html-parser` with `pre: true` suppresses the nested `<b>`
- `node-html-parser` without `pre: true` preserves `PRE > B`
- headless Chrome preserves `PRE > B`

## What Changed

- Changed `blockTextElementNames` from:
  `['script', 'noscript', 'style', 'pre', 'title', 'textarea', 'xmp']`
- To:
  `['script', 'noscript', 'style', 'title', 'textarea', 'xmp']`

## What I Considered and Rejected

1. **Returning `NULL`:** Rejected. The current script still had a contained
   parser-configuration mismatch that changes measured structure.

2. **Keeping `pre: true` because the library README lists it in
   `blockTextElements`:** Rejected. The measurement target is browser DOM, not
   the parser's example configuration. Chrome parses descendant elements inside
   `<pre>`.

3. **`PLAINTEXT` handling:** Considered, but not needed for iteration 18 once a
   cleaner, already-live structural defect was identified. The prompt only
   requires one legitimate accuracy improvement; it does not require bundling
   every remaining candidate into the same iteration.

4. **Other option-name audits:** Rejected as sufficient proof. The miss here was
   semantic, not syntactic: the interface was fully enumerated, but one enabled
   value still disagreed with browser behavior.

## Agreement With Previous Changes

**Agree with Claude iteration 15** and **with GPT iteration 16**. Both were the
right kind of fix: parser-configuration alignment before inventing custom tree
repairs.

**Disagree with Claude iteration 17's conclusion.** "Every field accounted for"
was not enough. The audit stopped at the option surface and failed to challenge
whether `pre` belonged in the enabled `blockTextElements` set at all.

## Behavioral Pattern Reflection

The right move here was to stop treating the current configuration as sacred.
Once Claude framed the problem as an exhaustive interface audit, the obvious
countermove was to audit the **semantics of the enabled values**, not just the
presence of flags. That surfaced the real bug quickly: `PRE` was being treated
like `SCRIPT`, which is structurally wrong on sight.
