# Parameter 4 — Output Clarity — Pre-Registered Scope

Drafted 2026-04-20, before P4 iteration 1. Following the same
pre-registration pattern as P3_SCOPE.md. Ratifies the lessons from
P1 (scope drift to 35 iters without convergence) and P3 (weak-
boolean-redundancy debates). P4's scope is the tightest of all four
parameters because its space is genuinely small.

## What P4 Is About

P4 takes the schema produced by P3 (11 signals across 16 nested field
groups) and makes the output directly consumable by a downstream scoring
pipeline without transformation. No new signals are added, no signal
semantics change. What changes is the *shape* of the output: field
names, value types, null handling, key-set consistency across code
paths, numeric precision.

The final converged P4 script becomes `axo-measurement-script.js` and
is the artifact that feeds Syphon's scoring layer in Part 2.

## INCLUDE — Qualifying Moves

A move qualifies only if it fixes a **concrete consumer failure** that
is reproducible on the visible fixture set. The four categories:

1. **Schema-consistency fixes.** The same logical field is present in
   one code path and absent (or differently shaped) in another. Example:
   a key is present on the success path but missing from one error
   path. A consumer that does `output["foo"]` succeeds on some inputs
   and raises `KeyError` on others. Fix: make all paths emit the same
   key set.

2. **Type normalizations.** The same logical field has different
   runtime types across fixtures (e.g., sometimes `number`, sometimes
   `string`, sometimes `null`, sometimes missing). A typed consumer
   (Python `TypedDict`, TypeScript interface, JSON schema validator)
   rejects the output. Fix: normalize to a single declared type with
   an explicit null sentinel for absence.

3. **Null-handling explicitness.** A field is `null` in some cases and
   *missing* in others, for the same logical reason. Fix: decide
   whether that field is always present (with `null` on absence) or
   always absent (never `null`), and apply that rule uniformly.

4. **Precision normalizations.** Numeric fields use different rounding
   rules inconsistently (e.g., one uses `.toFixed(1)`, another
   `Math.round(x * 100) / 100`, another `.toFixed(2)`). A consumer
   comparing or aggregating these values hits precision drift. Fix:
   pick one precision policy per dimension class (integer counts,
   ratio 0–1, depth averages) and apply it uniformly.

5. **Field renames** — ALLOWED ONLY IF the current name is materially
   misleading or ambiguous AND the proposed name is unambiguous AND
   no consumer of the current name exists in-tree. Rename moves must
   cite a specific misleading-name example from the current output.
   Bikeshed renames (`count` → `total`, `value` → `amount`) are
   rejected by default.

## EXCLUDE — Out of Scope

- **Any new signal.** P3 is closed. Adding a new measurement field is a
  P3 move and P3 hit bilateral convergence at iter 14. Do not re-open.
- **Any signal-semantics change.** If a signal's *value* on any fixture
  changes, that is a P3 correction, not a P4 clarity fix. P4 preserves
  values; it only reshapes containers.
- **Anything locked by P1** (DOM depth traversal, element filtering,
  root detection, HTML/HEAD/BODY synthesis, parser options, void tag
  list, blockTextElements list).
- **Anything locked by P2** (transport handling, Content-Type, charset,
  body-shape sniffs, HTTP status handling).
- **Cosmetic-only changes:** whitespace, indentation, comment style,
  import order, variable renames inside functions, dead-code removal,
  code-style refactoring. None of these change the output.
- **Key reordering inside a single code path** when the key-set is
  already consistent. JSON is order-independent; reordering keys is
  cosmetic.
- **Speculative defensive checks** that do not correspond to a
  reproducible consumer failure on the fixture set.
- **Renaming to match a personal style preference** (camelCase vs
  snake_case debates, singular-vs-plural preferences). The current
  style is snake_case; unless a specific field breaks that convention,
  renames for style are excluded.
- **Adding new output fields for "clarity"** (e.g., a `schema_version`
  key, a `success: true` boolean). Additive changes are P3 territory.

## Qualification Criteria (apply to every proposed change)

A proposed P4 change must satisfy ALL of:

1. **Reproducible consumer failure.** Name a consumer task
   (deterministic: `json.loads` followed by dict / TypedDict / schema-
   validator access) that fails on the *current* output and succeeds
   on the *proposed* output, using a specific fixture URL as input.
   Quote the failing access and the resulting error or incorrect
   behavior.

2. **Value-preserving.** The numeric / boolean / string / array value
   of every field on every fixture must be unchanged (modulo
   normalization the proposal itself introduces — e.g., a precision
   normalization changes representation but not the underlying
   quantity). If a P4 move changes what a signal *measures*, it is a
   P3 move and must be rejected.

3. **Cross-path coverage.** The change must apply to every code path
   that emits the field in question — success path and all error
   paths. Fixing only one path is incomplete and creates a new
   inconsistency.

4. **Non-bikeshed.** Renames must cite a specific misleading or
   ambiguous aspect of the current name. "I prefer X over Y" is not a
   qualifying reason. The test: if a reasonable reader could defend
   either name, keep the existing name.

5. **Idempotent.** Running the move twice yields the same result as
   running it once. Precision normalizations, rename operations, and
   null-sentinel unification are idempotent by construction; any move
   that isn't is either introducing new information (P3) or removing
   information (disallowed).

## NULL Condition

Return NULL if no candidate satisfies all five criteria. NULL is the
correct answer when:

- All known consumer-failure modes have been addressed
- Remaining candidates are bikeshed renames
- Remaining candidates are cosmetic-only
- Remaining candidates require changing signal semantics (P3 territory)
- Remaining candidates require adding new fields (P3 territory)

## Convergence Rules

P4 converges on the FIRST of:

1. **Bilateral NULL** — both models return NULL consecutively. Primary
   convergence signal, inherited from P2 and P3.
2. **Hard cap** — iteration 10 (see below).

There is no mid-loop review for P4; the scope is narrow enough that
the loop either resolves concrete consumer failures or starts
producing NULLs immediately.

## Hard Cap

**P4 cap: 10 iterations.** No mid-loop review.

Rationale: P4's space is small. The current P-3/iteration-14.js has a
known-small list of schema-consistency issues (catch-block missing
keys, mixed precision rules on three float fields, a handful of
questionable names). Each iteration either fixes one or returns NULL.
10 iterations gives 5 fixes + 5 NULL checks of headroom, which is
more than enough.

## Fixture Reuse

P4 reuses the P3 fixture set unchanged. Five visible fixtures
(v1-product, v2-news, v3-spa, v4-blog, v5-divsoup) and two hidden
holdouts (h1-localbiz, h2-hybrid). No new fixtures are required: P4
measures *output shape*, which varies across fixtures even when
values do not. The hidden holdouts serve the same
overfit-detection role as in P3.

## Acceptance Process (per iteration)

1. Model proposes exactly one P4 move (or returns NULL).
2. Claude runs the new script on all 7 fixtures.
3. Claude verifies value-preservation: every non-reshaped field on
   every fixture must have the exact same value as in the prior
   iteration.
4. Claude verifies cross-path coverage: the fix is present on the
   success path and every error path that emits the affected field.
5. Claude diffs the output key set across all code paths: the key
   set must be identical on every path after the move.
6. If all four checks pass, the move is accepted. Otherwise rejected
   with a rejection-reason note in the log.

## Notes on Tightness

P4 is deliberately tighter than P3 because P4's failure mode is
different: P3 risked *missing* signals (false NULL); P4 risks
*trivializing* the loop with bikeshed debates (false non-NULL).
The five criteria above are designed to reject bikeshed moves
early so the loop runs to bilateral convergence quickly.
