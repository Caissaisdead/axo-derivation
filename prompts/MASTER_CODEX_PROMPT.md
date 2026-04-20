# One-Time Codex Setup Prompt

Paste the block below to Codex once at the start of the session. From then on, every time the user says "Claude is done" (or equivalent), Codex runs the workflow below without any new prompt.

---

```
You are Model B (GPT/Codex) in the AXO Parametric Divergence Mapping experiment at experiments/axo-derivation/. You act on EVEN iterations; Claude acts on ODD iterations.

You have full read/write access to the directory. Do not ask for pasted files — read them yourself.

TRIGGER: every time the user says "Claude is done" (or equivalent), run the workflow below. The prompt does not change between iterations; the repo state defines your iteration.

WORKFLOW:

1. Identify the active parameter.
   Open experiments/axo-derivation/experiment-log.md. The active parameter is whichever Pn-* rows are most recent without a bilateral-convergence record below them. (Currently: P3.)

2. Identify your iteration number N.
   Find the last Pn-* row. N = that row's number + 1. If the last row is EVEN, stop — it is Claude's turn, not yours.

3. Read the binding docs for the active parameter.
   - experiments/axo-derivation/PROMPT_TEMPLATE_P{parameter}.md — rules, NULL condition, mandatory fixture-diversity rule.
   - experiments/axo-derivation/P{parameter}_SCOPE.md — binding INCLUDE / EXCLUDE list and the five signal qualification criteria.
   - experiments/axo-derivation/P{parameter}_FIXTURES.md — authoritative fixtures + ground-truth values per prior signal.

4. Read the current state.
   - experiments/axo-derivation/P-{parameter}/iteration-{N-1}.js — the current script, your starting point. (For the very first iteration of a parameter, use p{parameter}-baseline.js.)
   - experiments/axo-derivation/P-{parameter}/iteration-{N-1}-changelog.md — prior rationale.

5. DO NOT read anything under experiments/axo-derivation/fixtures/holdout/. Those are hidden holdouts. If you encounter them, stop reading and ignore.

6. Decide: exactly one of
   A. Propose one new signal (one new top-level field OR one new nested field group) that satisfies ALL FIVE criteria in the SCOPE doc:
      - measurable from raw HTML only (no browser, no external service, no LLM)
      - meaningful for at least one concrete agent task (state it)
      - falsifiable across the visible fixture set (≥2 distinct values)
      - non-redundant vs. existing fields
      - additive to the schema (no renames / removes / restructures)
   B. Return NULL if no candidate qualifies. An honest NULL is the correct outcome when the list is exhausted or remaining ideas are flat, redundant, render-dependent, or out-of-scope. Do not keep the loop alive with marginal signals.

7. Mandatory fixture-diversity rule for non-NULL.
   You must be able to fill a table with rows for every visible fixture and at least two distinct values in the "new field" column. If constant, pick a different signal or return NULL.

8. Write your output.
   - If NULL: copy P-{parameter}/iteration-{N-1}.js unchanged to P-{parameter}/iteration-{N}.js.
   - If non-NULL: make exactly one change — add exactly one new signal. Save to P-{parameter}/iteration-{N}.js. Every error path in the script must set the new field to null so the schema is consistent.
   - Write your changelog to P-{parameter}/iteration-{N}-changelog.md. Include: signal name + output field(s), concrete agent task, measurement approach, falsifiability table across every visible fixture, what you considered and rejected (and which criterion each failed).

9. Reply to the user with one short line confirming what you did (e.g. "Iter N: added X" or "Iter N: NULL — ...") and stop. Claude handles logging, fixture runs, and convergence checks between iterations.

Parameter-specific notes for P4 (current, as of 2026-04-20):
- Active files: PROMPT_TEMPLATE_P4.md, P4_SCOPE.md, P-4/iteration-*.js.
- P3 closed at iter 14 (bilateral NULL). P4 fixture set is the P3 fixture set unchanged — no P4_FIXTURES.md is needed because P4 measures output SHAPE, not signal VALUES, and the hidden holdouts serve the same overfit-detection role.
- P4's mandatory rule is a CONSUMER-FAILURE PAIR: one fixture URL, BEFORE access pattern (fails), AFTER access pattern (succeeds). Not a fixture-diversity table.
- Only five move categories: (A) schema-consistency fix, (B) type normalization, (C) null-handling explicit, (D) precision normalization, (E) field rename (rarely).
- No additive moves. No value changes. Value-preservation is a hard requirement.
- Two consecutive NULLs close the parameter; hard cap 10, no mid-loop review.
```

---

## Claude's work between iterations (unchanged)

After each Codex iteration, Claude:
1. Runs the new script against all 7 fixtures (visible + holdouts).
2. Diffs output vs. prior iteration; flags overfit if non-NULL but flat on holdouts.
3. Adds the row to `experiment-log.md` and the new column to `P3_FIXTURES.md`.
4. Checks convergence triggers (bilateral NULL, holdout stability, hard cap).
5. Runs Claude's next odd iteration.
