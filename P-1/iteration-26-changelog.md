# Iteration 26 — GPT — Parameter 1 (Measurement Accuracy)

## Structural Change Made

**Removed the `BODY-under-NOFRAMES` preservation special case. Nested `BODY`
elements are now always transparent.**

The current script still counted `BODY` and its descendants when the parser
produced:

`NOFRAMES > BODY > ...`

That rule was too broad. Chrome's DOM does not expose that nested `BODY`
element as part of the measured tree, in either of the cases that matter:

1. ordinary body-mode document:
   `<body><noframes><body id="b"><div id="x"></div></body></noframes></body>`
2. frameset document:
   `<frameset>...</frameset><noframes><body id="b"><div id="x"></div></body></noframes>`

In both cases, headless Chrome's DOM walk produced `NOFRAMES` only, not
`NOFRAMES > BODY > DIV`.

The iteration-25 script overcounted:
- `element_count` by including parser-only `BODY` and descendants
- `average_depth` by adding deeper parser-only nodes
- `maximum_depth` when those descendants were deepest

## Why This Improves Measurement Accuracy

This is the same class of repair as the earlier wrapper-transparency fixes.
`node-html-parser` keeps a nested `BODY` node in places where the browser DOM
does not. The traversal layer already treats nested `HTML` and `HEAD` as
transparent; `BODY` needs the same treatment everywhere.

I verified the mismatch directly with Chrome DOM walks:
- body-mode `NOFRAMES` fixture: `HTML > HEAD > BODY > NOFRAMES`
- frameset `NOFRAMES` fixture: `HTML > HEAD > FRAMESET > FRAME` and `NOFRAMES`

Neither DOM contained a nested `BODY` under `NOFRAMES`.

## What Changed

- Changed the wrapper-transparency condition in `traverse()` from:
  `BODY && parentNode.tagName !== 'NOFRAMES'`
- To:
  `BODY`

That removes the last special-case preservation for nested `BODY`.

## What I Considered and Rejected

1. **Returning `NULL`:** Rejected. There was still a deterministic structural
   overcount in the live traversal logic.

2. **Keeping the preservation in frameset mode only:** Rejected. Chrome's DOM
   walk for the frameset fixture also excluded nested `BODY` under `NOFRAMES`.

3. **Changing `NOFRAMES` handling instead of `BODY` handling:** Rejected. The
   real mismatch is not `NOFRAMES` itself; it is the parser-only nested wrapper
   below it.

4. **Treating this as part of the HTML5 tree-construction bucket:** Rejected.
   This is a contained traversal mismatch already visible in the parser tree and
   directly correctable without parse-time state.

## Agreement With Previous Changes

**Agree with iteration 24's head-context `NOFRAMES` opacity fix.** That solved
the head seam correctly.

**Disagree with iteration 25's `NULL`.** The `headTagNames` audit was too
narrow. It checked head-context opacity thoroughly, but the remaining bug lived
under body/frameset `NOFRAMES`, in the nested-wrapper logic rather than the
head-routing set.

## Behavioral Pattern Reflection

The useful pattern here was to distrust one-off preservation rules after several
rounds of wrapper transparency fixes. Once `HTML` and `HEAD` were already known
to be parser wrappers in many contexts, the burden of proof shifted onto the
last surviving `BODY` exception. Chrome removed that ambiguity quickly.
