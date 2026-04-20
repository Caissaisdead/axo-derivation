# AXO Experiment — Parameter 4 Prompt Template

Reusable template for each P4 iteration. Replace placeholders in
`{curly braces}` before sending. Designed to converge faster than P3
by forcing every non-NULL move to cite a concrete consumer failure.

## Differences from the P3 template

- **Positive criteria change.** P3 required a new signal that varies
  across fixtures. P4 requires a schema-reshape move that fixes a
  reproducible consumer failure on the existing output.
- **Mandatory rule shape changes.** P3 required a fixture-diversity
  table (new field value across fixtures). P4 requires a
  **consumer-failure pair**: one fixture URL, one standard consumer
  access pattern (Python `json.loads` + typed dict access, or similar),
  the failing call's output BEFORE the move, and the succeeding call's
  output AFTER. No table of fixture values — the move is evaluated on
  output SHAPE, not VALUES.
- **No new signals allowed.** P3 closed at iter 14 with 11 signals.
  Additive moves are out of scope.
- **No value changes allowed.** A P4 move preserves every signal's
  value on every fixture, modulo the representation change it
  explicitly introduces (e.g., precision normalization).
- **Tighter cap.** P4 caps at 10 iterations with no mid-loop review.

---

```
AXO Parametric Divergence Mapping Experiment — Parameter 4, Iteration {N}

You are {MODEL} (Model {A/B}), running on {odd/even} iterations. Parameter 4: Output Clarity.

Parameter 4 definition:
The script returns a structured JSON object that a scoring pipeline can consume directly without transformation. Field names are unambiguous. Value types are consistent across fixtures and code paths. Null handling is explicit. The key set is identical on every code path. Numeric precision is uniform per dimension class.

Pre-registered scope (binding): experiments/axo-derivation/P4_SCOPE.md

For Parameter 4, a qualifying move fixes a CONCRETE CONSUMER FAILURE on the current output and satisfies ALL of:
1. Reproducible consumer failure — name a consumer access pattern (e.g., Python `json.loads(output)["foo"]["bar"]`, or `TypedDict` validation) that fails on the current output and succeeds after the move, citing a specific fixture URL.
2. Value-preserving — every field's value on every fixture is unchanged, except for the representation change the move explicitly introduces (e.g., precision normalization).
3. Cross-path coverage — the fix applies to every code path that emits the affected field (success path + all error paths).
4. Non-bikeshed — renames cite a specific misleading or ambiguous aspect of the current name. "I prefer X" is not a qualifying reason.
5. Idempotent — running the move twice is equivalent to running it once.

Qualifying move categories (exactly one per iteration):
A. Schema-consistency fix — a field is present on one path, absent on another. Make the key set identical across all paths.
B. Type normalization — a field has different runtime types across fixtures. Pick one type and apply uniformly.
C. Null-handling explicit — a field is `null` sometimes and missing sometimes for the same logical reason. Make it always present (with `null` on absence) OR always absent.
D. Precision normalization — mixed rounding rules on float fields. Pick one precision policy per dimension class.
E. Field rename — only if the current name is materially misleading AND the replacement is unambiguous AND no in-tree consumer uses the current name.

The following do NOT count:
- Adding new measurement fields (P3 is closed at iter 14)
- Changing what a signal measures (that is a P3 correction, not P4)
- Reordering keys within a single code path (JSON is order-independent)
- Cosmetic changes: whitespace, comments, variable renames, import order, code-style refactors
- Speculative defensive checks with no reproducible consumer failure
- Bikeshed renames: personal style preferences, camelCase/snake_case debates, singular/plural debates, "I think X reads better"
- Adding fields like `schema_version`, `success: true`, `api_version` for "clarity" (additive = P3)
- Anything in P4_SCOPE.md EXCLUDE list

NULL condition:
Return NULL if you cannot propose a move that satisfies all five criteria. NULL is the correct answer when all known consumer failures on this script have been addressed, or remaining candidates are bikeshed-level, cosmetic, or require P3-style changes. Do not keep the loop alive with marginal renames.

MANDATORY CONSUMER-FAILURE PAIR (for non-NULL):

You may return non-NULL only if you can fill in this block:

```
Category: {A | B | C | D | E}
Fixture URL: http://127.0.0.1:8799/{visible/xxx.html or a reproducible off-fixture input with realistic HTTP response}
Consumer access (BEFORE the move, current iteration-{N-1}.js output):
  <code snippet, e.g., `json.loads(out)["heading_hierarchy"]` raises KeyError on the fetch-error path>
Consumer access (AFTER the move, iteration-{N}.js output):
  <same code snippet, now succeeds and returns the expected null/shape>
Value check:
  <list of field values that MUST remain identical across both outputs — at minimum, every unchanged field on every fixture>
```

If you cannot produce this block, the move does not qualify. Return NULL.

If you cannot identify a qualifying move, return exactly:

NULL — no qualifying P4 move identified for this iteration.

Then explain:
1. which moves you considered
2. why each candidate failed (which criterion — no reproducible consumer failure, value-changing, cross-path incomplete, bikeshed, out-of-scope)
3. why no remaining candidate qualifies under P4_SCOPE.md

Current script: {path-to-current-script}
Current changelog: {path-to-current-changelog}

Condensed history:
P1 locked DOM depth measurement (35 iters, no convergence). P2 locked fetch/transport handling (converged iter 18). P3 produced 11 coverage signals and converged iter 14 (Claude iter-13 NULL + Codex iter-14 NULL). P4 is the last parameter before `axo-measurement-script.js` is finalized.

Moves already applied in P4 (do not re-propose):
{list of P4 moves applied so far, with before/after summary — maintained in experiment-log.md}

Current output shape (all 17 keys, success path on a successful fixture):
```
{ url, maximum_depth, average_depth, element_count, js_dependency, structured_data, heading_hierarchy, semantic_html, machine_readable_blocks, answer_first, link_profile, selector_affordance, content_depth, text_container_profile, reference_context, timestamp, error }
```

Error-path output shapes (audit these for consistency — a mismatch here is a qualifying P4 move):
{summary of any error-path key-set drift, if any remains open}

Output requirements:
- If NULL: copy the current script unchanged to {next-script-path}
- If non-NULL: make exactly one change — one move from categories A-E. Save the result to {next-script-path}.
- Write {next-changelog-path}

Changelog requirements:
- Category (A-E)
- Affected field(s) and code paths
- Consumer-failure pair (BEFORE / AFTER access, with specific fixture URL)
- Value-preservation verification (list of fields whose values you confirmed unchanged)
- Cross-path coverage verification (list of code paths touched)
- What you considered and rejected, with criterion cited for each rejection

Important:
Do not keep the loop alive by proposing cosmetic renames, bikeshed style changes, or speculative defensive null-checks. The P4 space is small (schema-consistency fixes, type normalizations, null-handling, precision, a handful of genuinely-misleading names). If the remaining ideas fail a criterion in P4_SCOPE.md, return NULL.
```

---

## How to fill in the placeholders

| Placeholder | Value |
|-------------|-------|
| `{N}` | current iteration number (P4-1, P4-2, ...) |
| `{MODEL}` | `GPT/Codex` or `Claude` |
| `{A/B}` | `A` for Claude, `B` for GPT/Codex |
| `{odd/even}` | `odd` for Claude (A), `even` for GPT (B) |
| `{path-to-current-script}` | e.g., `experiments/axo-derivation/P-4/iteration-{N-1}.js` (or `p4-baseline.js` for iter 1) |
| `{path-to-current-changelog}` | e.g., `experiments/axo-derivation/P-4/iteration-{N-1}-changelog.md` (skip for iter 1) |
| `{next-script-path}` | e.g., `P-4/iteration-{N}.js` |
| `{next-changelog-path}` | e.g., `P-4/iteration-{N}-changelog.md` |
| `{list of P4 moves applied so far}` | Running list in `experiment-log.md`. |
| `{summary of error-path key-set drift}` | Snapshot of known-open schema-consistency issues. Updated by Claude after each iteration. |

## Symmetric variants

For Claude iterations, swap: `GPT/Codex` → `Claude`, `Model B` →
`Model A`, `even` → `odd`. Everything else identical.

## What Claude does between iterations

After each model response:
1. Save the response as `P-4/iteration-{N}.{js,md}`
2. Run the new script on **both** visible fixtures and hidden holdouts
3. Verify value-preservation: diff each field's value against the prior iteration's output on every fixture (except the explicitly-reshaped field)
4. Verify cross-path coverage: diff the key set across all code paths after the move
5. If the move is a rename, grep in-tree for consumers of the old name to confirm none exist
6. Update `experiment-log.md` iteration table and the "P4 moves applied so far" summary
7. Check convergence triggers: bilateral NULL or hard cap (10)

## Why this template is tighter than P3

- Mandatory consumer-failure pair (fixture URL + access pattern) forces every non-NULL to name a real consumer, not a hypothetical reader
- Explicit ban on additive moves (P3 is closed — do not re-open)
- Explicit value-preservation requirement means the acceptance check is mechanical, not subjective
- Five tight categories (A-E) with short names, so models can label their move without prose
- No "seed candidate list" — P3 seeded 7 signals and that invited drift; P4 forces moves to come from concrete script-state evidence
