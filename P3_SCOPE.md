# Parameter 3 — Coverage Completeness — Pre-Registered Scope

Drafted 2026-04-19, before P3 iteration 1. Addresses the "P1 scope
bled into fetch/encoding territory" lesson from the post-P1 review.
Pre-registering the include/exclude list here means later iterations
cannot relitigate scope — they must produce a qualifying move within
it or return NULL.

## What P3 Is About

P3 expands the script from measuring DOM depth only to measuring every
structural signal that is (a) relevant to AI-agent task execution, (b)
extractable from raw HTML without browser rendering. This is where
AXO-specific dimensions are empirically derived via cross-model
iteration.

Seed candidate signals (from `EXPERIMENT_PLAN.md` Step 7 — models may
add, reject, or replace any of these):

1. JavaScript rendering dependency
2. Semantic HTML presence (article/main/section/nav/header/footer/aside)
3. Structured data availability (JSON-LD, microdata, RDFa)
4. Heading hierarchy integrity
5. Entity clarity (business name, offering, contact, location)
6. Answer-first content formatting
7. Machine-readable data blocks (time[datetime], data-*, currency
   patterns, tables)

## INCLUDE — Qualifying Moves

- Adding a new measurable signal to the output JSON schema
- Adding a new output field that varies across the fixture set (shows
  at least two distinct values among visible fixtures)
- Adding a supporting helper whose sole purpose is to produce that new
  field
- Adding a normalization step for a new signal (e.g., converting a
  count to a 0-1 score) as part of its introduction
- Replacing an earlier P3 iteration's signal with a materially better
  version IF the earlier version was clearly wrong on fixtures
  (requires red/green-style fixture evidence, same rigor as P2)

## EXCLUDE — Out of Scope (locked from prior parameters or deferred)

- Anything that changes DOM depth measurement logic (locked by P1):
  traversal, element filtering, root detection, HTML/HEAD/BODY
  synthesis, parser configuration, void/blockText tag lists
- Anything that changes fetch/transport behavior (locked by P2):
  Content-Type handling, charset validation, body-shape sniffs,
  zero-element guards, HTTP status handling, error messages, timeouts,
  size limits
- Any change that only renames or reorders existing output fields
  (belongs to P4 — Output Clarity)
- Any change that only restructures the JSON shape of existing data
  (also P4)
- Any signal that requires browser rendering (explicitly disqualified
  by the plan — headless-browser reasoning, layout, visual prominence,
  computed styles, scroll behavior, click behavior, animations)
- Any signal that requires external API calls (translation, geocoding,
  WHOIS lookups, DNS queries beyond the fetch)
- Any signal that requires running arbitrary JavaScript in a sandbox
- Any "signal" whose value is constant across the visible fixture set
  (no information — fails the falsifiability rule)
- Any "signal" that is a pure rescaling of an existing output field
  (no new information)
- Purely defensive or cosmetic changes (comments, formatting, dead-code
  cleanup, re-ordering logic for style reasons)

## Signal Qualification Criteria (apply to every proposed signal)

A proposed signal must satisfy ALL of:

1. **Measurable from raw HTML.** No browser, no external service, no
   LLM call. Only the parsed HTML tree plus the original body string.
2. **Independently meaningful for agent task execution.** The proposer
   must name at least one concrete agent task where this signal
   distinguishes a usable from a hostile page. Generic "structure
   matters" does not qualify.
3. **Falsifiable across the fixture set.** The signal must produce at
   least two distinct values among the visible fixtures. If it is
   constant (always true, always 0, always "ok"), it has no
   information.
4. **Non-redundant.** The signal must not duplicate an existing
   output field within a simple rescaling or rename.
5. **Additive to the schema.** A non-NULL move adds a new field (or
   nested field group). It does not remove or restructure an existing
   field — that is P4 territory.

## NULL Condition

Return NULL if no proposed signal satisfies all five qualification
criteria. NULL is the correct answer when:

- The remaining candidate signals from the seed list have all been
  added or disqualified
- Any new signal idea violates one of the exclusion rules
- Any new signal idea fails falsifiability on the fixture set
- The only remaining moves are field renames, output reshaping, or
  cosmetic changes (all P4 territory)

## Convergence Rules (inherits v2 framework, adapted for P3)

P3 converges on the FIRST of these events:

1. **Bilateral NULL** — both models return NULL consecutively under
   this scope document. This is the primary convergence signal.
2. **Fixture stability** — three consecutive iterations where every
   hidden holdout fixture's output is byte-identical to the prior
   iteration's output for the same fixture. This catches the case
   where models keep proposing signals that overfit the visible
   fixtures.
3. **Hard cap** — iteration 20 (see below).

## Hard Cap

**P3 cap: 20 iterations.** Mid-loop review at iteration 12.

Rationale: P1 ran to 35 without convergence because its scope was
diffuse. P2 converged naturally at 18 because one dominant failure
class dominated the search space. P3 has seven seeded signals plus any
models propose, so the natural termination is roughly 2 × 7 = 14
iterations if each signal is added once and then nothing remains.
A cap of 20 gives room for rejected signals, replacements, and a few
NULL cycles before forced termination. At iteration 12, the researcher
reviews whether convergence is trending (signals running out) or the
loop is generating noise (weak signals being proposed and disputed);
if the latter, tighten the fixture set or raise the bar on signal
qualification before continuing.

## Fixture Requirements (for next setup step)

Visible fixture set (4-6 pages) must collectively produce variation on
every seeded signal. Proposed distribution:

- A product detail page with JSON-LD Product schema (structured data,
  machine-readable, entity clarity)
- A news article with clean H1→H2→H3 hierarchy (heading, answer-first)
- A JS-dependent SPA shell with minimal server-rendered HTML (JS
  dependency — must be near-empty in raw HTML)
- A semantic-rich blog post using article/section/nav (semantic HTML)
- A div-soup marketing landing page (negative control — low on most
  signals)
- A local business homepage with Organization/LocalBusiness schema
  (entity clarity)

Hidden holdout set (2-3 pages, never shown to models) drawn from the
same categories. Used per v2 framework: if a non-NULL move changes
output on visible but not holdout fixtures, reject as overfit.

Ground-truth values for every signal on every visible fixture must be
computed by the researcher before iteration 1. Without ground truth,
models cannot be held to the falsifiability rule.
