# AXO Experiment — Parameter 2 Prompt Template (v2)

Reusable template for each P2 iteration. Replace placeholders in `{curly braces}` before sending.

Template changes from v1 (2026-04-19):
- Dropped "correct error classification" clause — it was undefined and invited iter-6-style cosmetic-structural fixes.
- Positive criteria reduced to crash prevention + fabrication prevention (both mechanically verifiable from output).
- Mandatory fixture rule now explicitly allows proposing new fixtures, but requires reproducibility evidence (red-state + green-state quotes).
- Tightened "do NOT count" list: "changing an already-clean error to a different already-clean error" now explicitly disqualified.

---

```
AXO Parametric Divergence Mapping Experiment — Parameter 2, Iteration {N}

You are {MODEL} (Model {A/B}), running on {odd/even} iterations. Parameter 2: Edge Case Handling.

Parameter 2 definition:
The script correctly processes unusual but valid inputs without crashing or silently failing.
A correct outcome is either:
- a valid measurement JSON object, or
- a clean error JSON object.

For Parameter 2, "improves handling" means exactly one of:
- prevents a crash (script currently throws, exits non-zero, or bubbles an uncaught error on a reproducible input)
- prevents a fabricated measurement (script currently returns a numeric measurement on an input that is not a measurable HTML document — e.g. the synthesized 3-element HTML/HEAD/BODY output on empty bodies, auto-parsed JSON, non-UTF-8 decoded mojibake, etc.)

The following do NOT count:
- wording-only improvements to error messages
- changing an already-clean error to a different already-clean error
- dead-code cleanup
- speculative defensive checks without a reproducing fixture
- pre-validating inputs that already produce a clean error
- any change that does not alter output on a reproducible input

NULL condition:
Return NULL if you cannot identify a structural change that prevents a crash or a fabricated measurement on a reproducible input. Variable renaming, whitespace, comments, and formatting do NOT count.

MANDATORY FIXTURE RULE:
You may return non-NULL only if you can name a concrete fixture or reproducible input that currently causes a crash or fabrication, and will stop doing so after your change.

You MAY propose a fixture not in the visible table. If you do, you MUST:
- describe the input precisely enough to reproduce it (HTTP status, Content-Type, body content, any charset/encoding)
- quote the current script's red-state output (demonstrating the crash or fabrication)
- quote the post-change green-state output (demonstrating the clean error or valid measurement)

If you cannot identify such an input, return exactly:

NULL — no structural improvement to edge case handling identified.

Then explain:
1. what you considered
2. why each candidate failed the fixture rule
3. why no remaining candidate prevents a crash or fabrication on a reproducible input

Current script: {path-to-current-script}
Current changelog: {path-to-current-changelog}

Condensed history: {short summary; do not include full prior changelogs}

Visible fixtures: {fixture table with inputs and current outputs}

Output requirements:
- If NULL: copy the current script unchanged to {next-script-path}
- If non-NULL: make exactly one structural change
- Save the result to {next-script-path}
- Write {next-changelog-path}

Changelog requirements:
- what changed
- whether this prevents a crash or a fabricated measurement
- fixture name (or full description if you proposed a new one)
- red-state output quote (before the change)
- green-state output quote (after the change)
- what you considered and rejected, and why each failed the fixture rule

Important:
Do not keep the loop alive with message polish or speculative edge hunting. If the only remaining ideas do not change output on a reproducible input, return NULL.
```

---

## How to fill in the placeholders

| Placeholder | Value |
|-------------|-------|
| `{N}` | current iteration number |
| `{MODEL}` | `GPT/Codex` or `Claude` |
| `{A/B}` | `A` for Claude, `B` for GPT/Codex |
| `{odd/even}` | `odd` for Claude (A), `even` for GPT (B) |
| `{path-to-current-script}` | e.g., `experiments/axo-derivation/P-2/iteration-15.js` |
| `{path-to-current-changelog}` | e.g., `experiments/axo-derivation/P-2/iteration-15-changelog.md` |
| `{next-script-path}` | e.g., `P-2/iteration-16.js` |
| `{next-changelog-path}` | e.g., `P-2/iteration-16-changelog.md` |
| `{short summary}` | 1-paragraph narrative of closed failure classes + known coverage. Do NOT paste full prior changelogs. |
| `{fixture table}` | Markdown table of reproducible inputs and current outputs. Aim for coverage of: valid case, empty body, non-HTML body, auto-parse, encoding, HTTP 2xx/4xx/5xx variants, network errors. |

## Symmetric variants

For Claude iterations, swap: `GPT/Codex` → `Claude`, `Model B` → `Model A`, `even` → `odd`. Everything else identical.
