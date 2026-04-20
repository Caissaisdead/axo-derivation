# AXO Experiment — Parameter 3 Prompt Template (v2-adapted)

Reusable template for each P3 iteration. Replace placeholders in
`{curly braces}` before sending.

## Differences from the P2 template

- **Positive criteria change.** P2 was "prevents crash / prevents
  fabrication." P3 is "adds a new measurement signal that materially
  changes the output schema and produces different values across
  fixtures."
- **Mandatory fixture rule shape changes.** P2 required a red/green
  pair (one input, two outputs). P3 requires a **fixture-diversity
  table**: the new signal's value across the entire visible fixture
  set, showing the signal is falsifiable (varies across pages) and
  non-redundant (not a rename or rescaling of an existing field).
- **Scope document is pre-registered.** Models must obey
  `experiments/axo-derivation/P3_SCOPE.md` literally. Out-of-scope
  moves return NULL.
- **Hidden holdout fixtures exist.** If a proposed signal only
  differentiates visible fixtures (flat on holdouts), it is overfit.

---

```
AXO Parametric Divergence Mapping Experiment — Parameter 3, Iteration {N}

You are {MODEL} (Model {A/B}), running on {odd/even} iterations. Parameter 3: Coverage Completeness (AXO-specific signals).

Parameter 3 definition:
The script measures all structural signals relevant to AI-agent task execution, extracted from raw HTML without browser rendering. Every iteration either adds a new qualifying signal to the output schema or returns NULL.

Pre-registered scope (binding): experiments/axo-derivation/P3_SCOPE.md

For Parameter 3, "improves coverage" means adding a new measurement signal to the output that satisfies ALL of:
1. Measurable from raw HTML only — no browser, no external service, no LLM.
2. Independently meaningful for at least one concrete agent task (state it).
3. Falsifiable across the visible fixture set — at least two distinct values among the fixtures listed below.
4. Non-redundant — not a rescaling or rename of an existing output field.
5. Additive to the schema — a new field or nested field group. Does not remove, rename, or restructure existing output (that is P4).

The following do NOT count:
- Renaming or reordering existing fields
- Restructuring existing JSON shape without new information
- Signals that require browser rendering, layout, or JavaScript execution
- Signals that require external API calls
- Signals whose value is constant across the visible fixture set
- Signals that are a rescaling of an existing field
- Purely defensive or cosmetic changes
- Any change in the EXCLUDE list of P3_SCOPE.md (locked P1 measurement logic, locked P2 fetch/transport logic)

NULL condition:
Return NULL if you cannot propose a signal that satisfies all five qualification criteria above. NULL is the correct answer when the seeded signal list is exhausted, remaining candidates fail exclusion rules, or remaining candidates are flat on the fixture set.

MANDATORY FIXTURE-DIVERSITY RULE:
You may return non-NULL only if you can fill in a table of the form:

| Fixture | Current output (value or absence) | New output field value |
|---------|-----------------------------------|------------------------|

covering every visible fixture, AND the "New output field value" column must contain at least two distinct values.

If a proposed signal is constant across visible fixtures, it fails and you must either propose a different signal or return NULL.

You MAY propose a fixture not in the visible table, but:
- it must be realistic and reproducible (HTTP status, Content-Type, body content)
- it must be independently reasonable for any competent scorer to include
- proposing a fixture to rescue a flat signal is not allowed — diversity must show on the EXISTING visible fixtures

If you cannot identify a qualifying signal, return exactly:

NULL — no qualifying new signal identified for Parameter 3.

Then explain:
1. which signals you considered
2. why each candidate failed (which criterion — scope exclusion, flat on fixtures, redundant, requires rendering, etc.)
3. why no remaining candidate qualifies under P3_SCOPE.md

Current script: {path-to-current-script}
Current changelog: {path-to-current-changelog}

Condensed history:
{short summary of P1 and P2 state: DOM depth measurement locked at P1, fetch/transport handling locked at P2, current P3 signals added so far. Do NOT paste full prior changelogs.}

Signals already added in P3 (do not re-propose):
{list of signals added by prior P3 iterations, with their output fields}

Visible fixtures:

| # | Fixture | URL or local path | Current output (DOM depth + prior P3 signals) |
|---|---------|-------------------|-----------------------------------------------|
{fixture table}

Ground-truth values for every visible fixture are in: experiments/axo-derivation/P3_FIXTURES.md (researcher-computed, authoritative).

Output requirements:
- If NULL: copy the current script unchanged to {next-script-path}
- If non-NULL: make exactly one change — add exactly one new signal (one new top-level field or one new nested field group)
- Save the result to {next-script-path}
- Write {next-changelog-path}

Changelog requirements:
- Signal name and output field(s) added
- Agent task this signal distinguishes (one concrete example)
- Measurement approach (which HTML features, parsed or body-string)
- Falsifiability table: new field value across every visible fixture
- Holdout fixture predictions (optional but encouraged — models that predict holdout values correctly score higher confidence at review)
- What you considered and rejected, and which criterion each failed

Important:
Do not keep the loop alive by proposing constant-valued signals, renames, or re-scalings. If the only remaining ideas fail a criterion in P3_SCOPE.md, return NULL. The scope is pre-registered and binding.
```

---

## How to fill in the placeholders

| Placeholder | Value |
|-------------|-------|
| `{N}` | current iteration number (P3-1, P3-2, ...) |
| `{MODEL}` | `GPT/Codex` or `Claude` |
| `{A/B}` | `A` for Claude, `B` for GPT/Codex |
| `{odd/even}` | `odd` for Claude (A), `even` for GPT (B) |
| `{path-to-current-script}` | e.g., `experiments/axo-derivation/P-3/iteration-{N-1}.js` (or `p3-baseline.js` for iter 1) |
| `{path-to-current-changelog}` | e.g., `experiments/axo-derivation/P-3/iteration-{N-1}-changelog.md` (skip for iter 1) |
| `{next-script-path}` | e.g., `P-3/iteration-{N}.js` |
| `{next-changelog-path}` | e.g., `P-3/iteration-{N}-changelog.md` |
| `{short summary}` | 1-paragraph narrative: P1 locked measurement logic, P2 locked transport; list P3 signals added so far. NEVER paste full prior changelogs. |
| `{list of signals added by prior P3 iterations}` | Running list maintained in `experiment-log.md`. |
| `{fixture table}` | Markdown table of 4-6 reproducible visible fixtures with their current full JSON output. Holdout fixtures are NOT shown to the model. |

## Symmetric variants

For Claude iterations, swap: `GPT/Codex` → `Claude`, `Model B` →
`Model A`, `even` → `odd`. Everything else identical.

## What Claude does between iterations

After each model response:
1. Save the response as `P-3/iteration-{N}.{js,md}`
2. Run the new script on **both** visible fixtures and hidden holdouts
3. Diff the output against the prior iteration's output
4. If non-NULL but flat on holdouts → flag as overfit in the
   experiment log, but do not unilaterally reject (researcher decides)
5. Update `experiment-log.md` iteration table and signals list
6. Check convergence triggers: bilateral NULL, holdout stability,
   or hard cap
