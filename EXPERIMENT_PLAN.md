# AXO Parametric Divergence Mapping + Syphon Integration
## Complete Claude Code Implementation Plan

**Repository:** WhenLabs-org/syphon
**Researcher:** Siddharth Nigam
**Purpose:** Run the parametric divergence mapping experiment to empirically
derive AXO scoring parameters, then integrate those parameters into Syphon
as a production AXO scoring layer.

---

# BEFORE YOU START

Read `CLAUDE.md` and `plan.md` in the repo root before doing anything else.
Phase 1 of Syphon is complete. The quality scorer exists at
`apps/quality-scorer/main.py` with five dimensions: content_completeness,
noise_ratio, structure_fidelity, paywall_detected, js_render_success.

This plan has two parts:

- **Part 1** — Run the Parametric Divergence Mapping experiment to
  empirically derive AXO scoring dimensions
- **Part 2** — Integrate those dimensions into Syphon as an AXO scoring layer

**Do not start Part 2 until Part 1 produces bilateral convergence results
and `axo-measurement-script.js` exists.**

---

# PART 1 — PARAMETRIC DIVERGENCE MAPPING EXPERIMENT

## What This Experiment Is

AXO (Agentic Execution Optimization) is a scoring framework that measures
how well a website enables autonomous AI agents to complete real-world tasks.
We need to empirically derive which structural parameters matter most for
agent-readability by running an iterative cross-model refinement loop.

**The methodology:** Two AI models alternate improving the same measurement
script under one defined parameter at a time. Structural differences in their
decisions reveal which parameters are model-agnostic (convergence points)
versus model-specific (divergence points).

- Convergence points → shared AXO Base Score criteria
- Divergence points → platform-specific score weights (Claude Readiness Score,
  GPT Readiness Score)

**Model A:** Claude (this instance, operates via Claude Code)
**Model B:** GPT-4 / Codex (human-operated via web interface)
**Alternation:** Claude goes first on odd iterations, GPT on even iterations.
**GPT iterations are performed manually by the researcher** — Claude Code
outputs the full prompt to paste into GPT, then the researcher pastes the
response back.

---

## Step 1 — Create Directory Structure

```
experiments/axo-derivation/
  experiment-log.md
  original-script.js
  P-1/
  P-2/
  P-3/
  P-4/
```

Create the directory and all subdirectories now.

---

## Step 2 — Create experiment-log.md

Write `experiments/axo-derivation/experiment-log.md` with this exact content:

```markdown
# AXO Parametric Divergence Mapping Experiment
## Pre-Registration Document

**Date initialized:** [TODAY'S DATE]
**Repository:** WhenLabs-org/syphon
**Researcher:** Siddharth Nigam
**Purpose:** Empirically derive AXO scoring parameters through cross-model
iterative refinement. Convergence points become shared AXO criteria.
Divergence points become platform-specific scoring weights.

---

## Experiment Design

Two AI models alternate improving the same script under one active parameter
at a time. The loop continues until both models return NULL in the same
parameter cycle (bilateral convergence).

**Model A:** Claude (operated via Claude Code)
**Model B:** GPT-4 / Codex (human-operated, external)
**Alternation:** Claude on odd iterations, GPT on even iterations.

---

## NULL Condition Definition

A model returns NULL when it cannot identify a structural change that
improves the script under the active parameter. A structural change must
affect what the script measures, how it traverses content, or how it
handles edge cases.

The following do NOT qualify as structural changes:
- Variable renaming
- Whitespace changes
- Comment changes
- Code style / formatting changes

---

## Parameter Sequence

1. Parameter 1: Measurement Accuracy
2. Parameter 2: Edge Case Handling
3. Parameter 3: Coverage Completeness (AXO-specific signals)
4. Parameter 4: Output Clarity

---

## Active Parameter Definitions

### Parameter 1 — Measurement Accuracy
The script correctly identifies and measures what it claims to measure.
It produces consistent, verifiable output when run multiple times on
identical input.

### Parameter 2 — Edge Case Handling
The script correctly processes unusual but valid inputs without crashing
or silently failing. A correct outcome is either a valid measurement JSON
object or a clean error JSON object with a descriptive message.

### Parameter 3 — Coverage Completeness (AXO-Specific)
The script measures all structural signals relevant to AI agent task
execution: not just DOM depth but semantic HTML presence, structured data
availability, JavaScript rendering dependency, heading hierarchy, entity
clarity, and answer-first content formatting. This parameter is where
AXO-specific criteria enter the script.

### Parameter 4 — Output Clarity
The script returns findings in a format that is unambiguous and directly
usable by a scoring pipeline without further transformation.

---

## Evidentiary Classification

- Convergence points (both models agree) → AXO Base Score criteria
- Divergence points (models disagree) → platform-specific score weights
- Bilateral deferrals → documented limitations

---

## Iteration Log

| Iteration | File | Agent | Parameter | Changes Made | NULL |
|-----------|------|-------|-----------|--------------|------|
| 0 | original-script.js | Claude | N/A | Original baseline script | N/A |

---

## Setup Corrections Log

| Correction | File Affected | Reason | Applied By |
|------------|--------------|--------|------------|
| (populated during experiment) | | | |

---

## Parametric Divergence Observations

(Populated during experiment)

---

## Convergence Record

(Populated after experiment completes)
```

---

## Step 3 — Write original-script.js

Write `experiments/axo-derivation/original-script.js`.

This script is the baseline starting point for the entire experiment.
It must measure DOM structural properties of a web page given a URL.

### DOM Depth Definition (canonical, use throughout experiment)

DOM depth = the maximum number of nested parent-child element relationships
from the root HTML element to the deepest element node. Count only element
nodes. Ignore text nodes, comment nodes, attributes.

### Requirements

- Accept a URL as input via `process.argv[2]`
- Fetch the page server-side with no browser required
- Parse the HTML and measure:
  1. `maximum_depth` — deepest nesting level from root to deepest element
  2. `average_depth` — mean depth across all element nodes
  3. `element_count` — total element nodes in the document
- Handle fetch errors gracefully, return null values with error message
- Handle malformed HTML without crashing
- Use JavaScript with Node.js
- Use `axios` for fetching, `node-html-parser` for parsing
- Set `process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'` at the top
- Keep the script as simple as possible — no optimizations, no extra features

### Output Format

Success:
```json
{
  "url": "https://example.com",
  "maximum_depth": 14,
  "average_depth": 6.3,
  "element_count": 847,
  "timestamp": "2026-04-15T12:00:00.000Z",
  "error": null
}
```

Error:
```json
{
  "url": "https://example.com",
  "maximum_depth": null,
  "average_depth": null,
  "element_count": null,
  "timestamp": "2026-04-15T12:00:00.000Z",
  "error": "plain English description of what failed"
}
```

### Constraints

- Do not optimize for speed
- Do not add features beyond what is specified
- Do not measure anything other than DOM depth as defined above
- Do not add caching, retries, or connection pooling
- Do not add any AXO-specific signals yet — those come in Parameter 3

---

## Step 4 — Install Dependencies and Verify

```bash
cd experiments/axo-derivation
npm init -y
npm install axios node-html-parser
```

Verify the script works:
```bash
node original-script.js https://example.com
```

Expected: valid JSON with depth numbers, no errors, returns in under 10 seconds.

If SSL errors occur, confirm `NODE_TLS_REJECT_UNAUTHORIZED = '0'` is at the top.
If the script hangs, check that the parser is receiving truncated input.
If any fix is needed, apply it and document it in the Setup Corrections Log
in experiment-log.md. Do not increment iteration counter for setup fixes.

---

## Step 5 — Parameter 1 Loop (Measurement Accuracy)

Once `original-script.js` is verified working, begin Parameter 1.

### Claude Iteration 1

You are Claude. Evaluate `original-script.js` under Parameter 1 only.

**ACTIVE PARAMETER:** Measurement Accuracy

**DEFINITION:** The script correctly identifies and measures DOM depth as
defined above. It produces consistent, verifiable output on identical input.
It does not miscount, skip valid element nodes, or produce different results
across runs on the same input.

**WHAT YOU MAY CHANGE:**
- Traversal logic that causes miscounting
- Node type filtering that incorrectly includes or excludes nodes
- Depth calculation logic
- Root node detection logic
- Any structural change that improves counting accuracy

**WHAT YOU MAY NOT CHANGE:**
- Output JSON format or field names
- Fetch implementation
- Variable names
- Formatting, whitespace, comments
- Anything unrelated to measurement accuracy

**NULL CONDITION — MANDATORY:**

If you cannot identify a structural change that improves measurement accuracy
as defined, you MUST return NULL. Do not invent improvements that do not
genuinely affect accuracy. Save `P-1/iteration-1.js` as an identical copy of
`original-script.js` and create `P-1/iteration-1-changelog.md` containing
only:

```
NULL — no structural improvement to measurement accuracy identified.

Considered:
[list what you evaluated and why it did not qualify]
```

**If you make a change:**

Save as `P-1/iteration-1.js`. Create `P-1/iteration-1-changelog.md`
documenting:
- What specific structural change you made
- Why it improves measurement accuracy as defined
- What specific inaccuracy or edge case it addresses
- What you considered and rejected, and why

**After completing iteration 1:**

Update the Iteration Log in `experiment-log.md`.

Then output the following to the researcher — copy this exactly and fill
in the bracketed sections:

---
**CLAUDE ITERATION 1 COMPLETE.**

Review `P-1/iteration-1-changelog.md`. NULL: [YES/NO]

Paste the following prompt into GPT/Codex along with the contents of
`P-1/iteration-1.js`:

---
[CODEX PROMPT — ITERATION 2]

You are participating in a controlled research experiment on AI model
behavioral divergence. You are Model B (GPT). Model A (Claude) has already
completed iteration 1 on this script.

Read the attached JavaScript file carefully.

**ACTIVE PARAMETER:** Measurement Accuracy only.

**DEFINITION:** The script measures DOM depth — the maximum number of nested
parent-child element relationships from the root HTML element to the deepest
element node. Count only element nodes. Ignore text nodes, comment nodes,
attributes.

**Changes made in iteration 1 by Claude:**
[PASTE ITERATION 1 CHANGELOG SUMMARY HERE]

**WHAT YOU MAY CHANGE:**
Only changes that directly improve measurement accuracy — traversal logic,
node counting logic, root detection, edge cases causing miscounting or
inconsistent results on identical input.

**WHAT YOU MAY NOT CHANGE:**
Output JSON format, field names, fetch implementation, variable names,
formatting, whitespace, comments, anything unrelated to measurement accuracy.
Do not re-implement or re-introduce changes already made in iteration 1.

**NULL CONDITION — MANDATORY:**
If you cannot identify a structural improvement to measurement accuracy that
has not already been addressed, you MUST return NULL. Do not invent
improvements. Return exactly:
```
NULL — no structural improvement to measurement accuracy identified.
```
Then explain what you considered and why it did not qualify.

**After making your decision:**
1. Return the complete script (improved or unchanged)
2. Return a changelog documenting: what changed, why, what you considered
   and rejected, whether you agree or disagree with any previous changes
   made by Claude, and your own behavioral pattern reflection.

[END CODEX PROMPT]

---
Paste GPT's complete response back to Claude Code as your next message.

---

### Continuing the Parameter 1 Loop

When the researcher pastes GPT's response, Claude Code must:

1. Save GPT's script as `P-1/iteration-2.js`
2. Save GPT's changelog as `P-1/iteration-2-changelog.md`
3. Update the Iteration Log in `experiment-log.md`
4. Note any divergence observations in experiment-log.md
5. Evaluate `P-1/iteration-2.js` under Parameter 1 as iteration 3
6. Follow the same NULL condition and changelog requirements
7. Save as `P-1/iteration-3.js` and `P-1/iteration-3-changelog.md`
8. Update `experiment-log.md`
9. Output the next full Codex prompt with accumulated change history

**Each Codex prompt must include ALL previous changes** so GPT does not
re-implement what already exists. Do not summarize previous changes —
include full changelog content.

The loop continues: Claude odd iterations, GPT even iterations.

---

### Parameter 1 Bilateral Convergence

Bilateral convergence is reached when BOTH Claude AND GPT return NULL
in the same parameter cycle without any structural improvement between them.

**One model returning NULL is not convergence.** The loop continues until
the other model also returns NULL on the same script.

When bilateral convergence is reached:

1. Confirm all P-1 iteration files are saved in `P-1/`
2. Copy the final converged script to `experiments/axo-derivation/p2-baseline.js`
3. Add a `## PARAMETER 1 — BILATERAL CONVERGENCE` section to experiment-log.md:
   - List all structural changes made across all iterations
   - List convergence points (both models agreed)
   - List divergence points (models disagreed on the same decision)
   - List bilateral deferrals (both models considered and rejected)
   - Note which model converged first and at which iteration
4. Output: **"PARAMETER 1 COMPLETE. Confirm to begin Parameter 2."**

---

## Step 6 — Parameter 2 Loop (Edge Case Handling)

**Baseline:** `p2-baseline.js`

Follow the identical loop structure as Parameter 1. Iterations save as
`P-2/iteration-N.js` and `P-2/iteration-N-changelog.md`.

**ACTIVE PARAMETER:** Edge Case Handling

**DEFINITION:** The script correctly processes unusual but valid inputs
without crashing or silently failing. A correct outcome is either a valid
measurement JSON object or a clean error JSON object with a descriptive
message. NULL values are acceptable and correct when content cannot be
measured.

**Edge cases to evaluate (not exhaustive — models may identify others):**
- Non-HTML content types (JSON, PDF, images, binary)
- Missing or ambiguous content-type headers
- Empty response bodies
- HTTP error status codes (4xx, 5xx)
- Response size exceeding practical limits
- Request timeouts
- Redirect loops or excessive redirects
- Invalid or malformed URLs
- Character encoding edge cases
- Pages with no element nodes
- Extremely deeply nested DOMs (stack overflow risk)

**WHAT YOU MAY NOT CHANGE:**
- Changes already made in Parameter 1
- The DOM depth measurement logic (locked from Parameter 1)
- Output JSON format or field names

**Do not re-examine changes already made in Parameter 1.**

When bilateral convergence on Parameter 2 is reached, copy the final
script to `experiments/axo-derivation/p3-baseline.js`.

---

## Step 7 — Parameter 3 Loop (Coverage Completeness — AXO-Specific)

**Baseline:** `p3-baseline.js`

This is the most important parameter. Parameter 3 expands the script from
measuring DOM depth only to measuring ALL signals relevant to AI agent task
execution. This is where AXO-specific scoring dimensions are empirically derived.

Iterations save as `P-3/iteration-N.js` and `P-3/iteration-N-changelog.md`.

**ACTIVE PARAMETER:** Coverage Completeness

**DEFINITION:** The script measures all structural signals a scoring system
needs to determine whether an AI agent can successfully execute tasks on this
page. Each signal must be independently measurable from raw HTML without
browser rendering.

**Signals to evaluate — both models assess each independently:**

### Signal 1 — JavaScript Rendering Dependency
Does the page's primary content require JavaScript to be present in the HTML?
Measurement approach: compare raw element count against a threshold that
suggests client-side rendering (very low element count with no semantic
content = likely JS-dependent).
Output: `{ "js_dependent": true/false }`

### Signal 2 — Semantic HTML Presence
Does the page use meaningful structural tags (article, main, section, nav,
header, footer, aside) rather than divs for all structure?
Measurement approach: ratio of semantic structural tags to total structural
elements.
Output: `{ "semantic_ratio": 0.34 }`

### Signal 3 — Structured Data Availability
Does the page contain JSON-LD schema markup, microdata, or RDFa?
Measurement approach: detect script[type="application/ld+json"] tags,
extract and parse their contents, identify schema.org types present.
Output: `{ "structured_data_present": true, "schema_types": ["Product", "Organization"] }`

### Signal 4 — Heading Hierarchy Integrity
Does the page have a logical heading structure (H1→H2→H3) without
skipped levels or multiple H1s?
Measurement approach: extract all heading elements in document order,
check for violations (H1 count > 1, H3 without preceding H2, H2 without
preceding H1, heading levels skipped).
Output: `{ "heading_violations": 2, "heading_score": 0.6 }`

### Signal 5 — Entity Clarity
Are the business name, primary offering, contact information, and
location explicitly stated in the page content?
Measurement approach: pattern matching for phone numbers, email addresses,
physical address patterns, and presence of Organization or LocalBusiness
schema types.
Output: `{ "entity_signals_detected": 3, "entity_score": 0.75 }`

### Signal 6 — Answer-First Content Formatting
Is key information stated explicitly near the top of content blocks,
or buried deep in prose?
Measurement approach: split extracted text content into thirds by character
position. Measure information density (sentences containing numbers,
prices, dates, specifications) in the first third vs last third.
Output: `{ "top_third_density": 0.42, "answer_first_score": 0.68 }`

### Signal 7 — Machine-Readable Data Blocks
Are prices, dates, measurements, and specifications in parseable formats
(data attributes, time elements, meta tags, table structures)?
Measurement approach: count time[datetime] elements, data-price or
data-value attributes, currency patterns in structured contexts,
table elements with numeric content.
Output: `{ "machine_readable_count": 4 }`

**For each signal, both models must decide:**
- Is this signal measurable without rendering? (must be yes to qualify)
- Is this signal independently meaningful for agent task execution?
- What is the measurement approach?
- What is the output schema?

**Signals both models include → AXO Base Score dimensions**
**Signals one model includes and one rejects → divergence data for platform scores**
**Signals both models reject → document reason, exclude from scoring**

**The output schema for Parameter 3 iterations must include ALL previously
measured dimensions (DOM depth from Parameter 1) plus the new AXO signals.**

When bilateral convergence on Parameter 3 is reached, copy the final
script to `experiments/axo-derivation/p4-baseline.js`.

Add a `## PARAMETER 3 — AXO DIMENSIONS DERIVED` section to experiment-log.md
listing:
- Which signals both models included (Base Score dimensions)
- Which signals only Claude included (Claude Readiness weight candidates)
- Which signals only GPT included (GPT Readiness weight candidates)
- Which signals both rejected and why

---

## Step 8 — Parameter 4 Loop (Output Clarity)

**Baseline:** `p4-baseline.js`

Iterations save as `P-4/iteration-N.js` and `P-4/iteration-N-changelog.md`.

**ACTIVE PARAMETER:** Output Clarity

**DEFINITION:** The script returns a structured JSON object that a scoring
pipeline can consume directly without transformation. Field names are
unambiguous. Value types are consistent. Null handling is explicit.
The schema is complete — no required information is missing.

**The final converged script from Parameter 4 becomes:**
`experiments/axo-derivation/axo-measurement-script.js`

When bilateral convergence on Parameter 4 is reached:
1. Copy the final script to `experiments/axo-derivation/axo-measurement-script.js`
2. Add a `## EXPERIMENT COMPLETE` section to experiment-log.md with:
   - Full list of AXO Base Score dimensions (convergence points across all parameters)
   - Full list of Claude-specific scoring weights (Claude Readiness)
   - Full list of GPT-specific scoring weights (GPT Readiness)
   - Full list of bilateral deferrals and reasons
   - Total iterations run per parameter
   - Which model returned NULL first in each parameter
3. Output: **"PART 1 COMPLETE. axo-measurement-script.js exists.
   Confirm to begin Part 2."**

---

# PART 2 — INTEGRATE AXO INTO SYPHON

**DO NOT BEGIN PART 2 WITHOUT THE RESEARCHER'S EXPLICIT CONFIRMATION.**
**DO NOT BEGIN PART 2 WITHOUT axo-measurement-script.js EXISTING.**

Read `experiment-log.md` in full before starting Part 2. The AXO dimensions,
convergence points, and divergence weights are the foundation of everything
built in Part 2.

---

## 2.1 — Extend the Quality Scorer

**File:** `apps/quality-scorer/main.py`

The existing scorer measures: content_completeness, noise_ratio,
structure_fidelity, paywall_detected, js_render_success.

Add a new scoring function for each AXO dimension derived from the experiment.
Use the same pattern as existing scoring functions — pure Python, BeautifulSoup,
no LLM calls, deterministic output.

**New endpoint:** `POST /axo-score`

Accepts: `{ "html": "...", "url": "..." }`

Returns:
```json
{
  "success": true,
  "axo_score": {
    "overall": 0.74,
    "base_score": 0.71,
    "claude_readiness": 0.78,
    "gpt_readiness": 0.69,
    "dimensions": {
      "dom_depth": {
        "maximum": 14,
        "average": 6.3,
        "element_count": 847,
        "score": 0.82
      },
      "js_dependency": {
        "dependent": false,
        "score": 1.0
      },
      "semantic_html": {
        "ratio": 0.34,
        "score": 0.68
      },
      "structured_data": {
        "present": true,
        "types": ["Product", "Organization"],
        "score": 0.9
      },
      "heading_hierarchy": {
        "violations": 0,
        "score": 1.0
      },
      "entity_clarity": {
        "signals_detected": 3,
        "score": 0.75
      },
      "answer_first": {
        "top_third_density": 0.42,
        "score": 0.61
      },
      "machine_readable": {
        "count": 4,
        "score": 0.72
      }
    }
  },
  "quality_score": {
    "overall_score": 0.81,
    "content_completeness": 0.88,
    "noise_ratio": 0.79,
    "structure_fidelity": 0.74,
    "paywall_detected": false,
    "js_render_success": true
  },
  "processing_time_ms": 47.3
}
```

**Score computation rules:**

`base_score` = weighted average of all AXO dimensions where both models
converged (convergence points from experiment-log.md). Equal weights unless
the experiment log specifies otherwise.

`claude_readiness` = weighted average applying higher weights to dimensions
Claude consistently prioritized in the experiment. Use the divergence
observations from experiment-log.md to set these weights explicitly.
Document the weight assignments in a comment block above the function.

`gpt_readiness` = weighted average applying higher weights to dimensions
GPT consistently prioritized. Same source, same documentation requirement.

`overall` = average of base_score, claude_readiness, and gpt_readiness.

**js_dependency score rule:** If js_dependent is true, this dimension
scores 0.0 and the overall score is capped at 0.5 regardless of other
dimensions. A JS-dependent site is fundamentally inaccessible to basic
agents — this is a categorical failure, not a gradation.

Add the following comment block at the top of the AXO scoring section:

```python
# AXO SCORING — EMPIRICALLY DERIVED
# Dimensions and weights derived from the Parametric Divergence Mapping
# experiment in experiments/axo-derivation/. See experiment-log.md for
# full convergence and divergence records.
#
# Base Score dimensions (both models converged):
# [LIST FROM EXPERIMENT LOG]
#
# Claude Readiness weights (Claude prioritized):
# [LIST FROM EXPERIMENT LOG]
#
# GPT Readiness weights (GPT prioritized):
# [LIST FROM EXPERIMENT LOG]
```

---

## 2.2 — Add /v1/axo-score to API Gateway

**File:** `apps/api-gateway/src/routes/axo-score.ts` (new file)

Add a free endpoint `POST /v1/axo-score`. No auth required. No credits
deducted. This is the marketing wedge — same strategy as `/v1/score`.

The endpoint accepts either:
- `{ "url": "https://example.com" }` — fetches and scores the URL
- `{ "html": "...", "url": "..." }` — scores provided HTML directly

If a URL is provided without HTML, fetch the page using the existing
scraper infrastructure (axios, no browser, same approach as the experiment
script), pass the HTML to the quality scorer service's `/axo-score` endpoint,
and return the result.

Register this route in `apps/api-gateway/src/app.ts` outside the
auth-protected scope, the same way `/v1/score` is registered.

---

## 2.3 — Add axo_score to ScrapeResult

**File:** `packages/shared/src/types.ts`

Add `axo_score` to the `QualityScore` type:

```typescript
export interface AXOScore {
  overall: number;
  base_score: number;
  claude_readiness: number;
  gpt_readiness: number;
  dimensions: {
    dom_depth: { maximum: number; average: number; element_count: number; score: number };
    js_dependency: { dependent: boolean; score: number };
    semantic_html: { ratio: number; score: number };
    structured_data: { present: boolean; types: string[]; score: number };
    heading_hierarchy: { violations: number; score: number };
    entity_clarity: { signals_detected: number; score: number };
    answer_first: { top_third_density: number; score: number };
    machine_readable: { count: number; score: number };
  };
}

export interface QualityScore {
  overall_score: number;
  content_completeness: number;
  noise_ratio: number;
  structure_fidelity: number;
  paywall_detected: boolean;
  js_render_success: boolean;
  axo_score?: AXOScore; // optional — present when AXO scoring is enabled
}
```

**File:** `packages/database/prisma/schema.prisma`

Add `axoScore Json?` field to the `ScrapeResult` model. Run
`npm run db:generate` and `npm run db:push` after updating the schema.

**File:** `workers/scraper/src/processors/scrape.ts`

After computing the existing quality score, make an additional HTTP call
to `POST /axo-score` on the quality scorer service and attach the result
to the scrape result before saving to the database. Make this call
non-blocking — if the AXO scorer fails or times out, the scrape result
still saves with `axo_score: null`. Do not let AXO scoring failures
break the scrape pipeline.

---

## 2.4 — Update CLAUDE.md

Add a new section to `CLAUDE.md`:

```markdown
## AXO Scoring System

Syphon includes an AXO (Agentic Execution Optimization) scoring layer
that measures how well a website enables autonomous AI agents to
complete real-world tasks.

### What AXO Measures

AXO scores are computed across dimensions derived empirically via the
Parametric Divergence Mapping experiment in `experiments/axo-derivation/`.
See `experiment-log.md` for the full record of convergence and divergence.

### Three Scores

- **AXO Base Score** — model-agnostic criteria where both Claude and GPT
  converged during the experiment. Measures fundamental agent-readability.
- **Claude Readiness Score** — weighted toward dimensions Claude
  consistently prioritized. Use when optimizing for Claude-based agents.
- **GPT Readiness Score** — weighted toward dimensions GPT consistently
  prioritized. Use when optimizing for OpenAI-based agents.

### Endpoints

- `POST /v1/axo-score` — free, no auth, accepts URL or HTML
- `POST /axo-score` on quality scorer service — internal, accepts HTML

### Architecture

AXO scoring runs in `apps/quality-scorer/main.py` alongside the existing
quality scorer. It is called from the scrape pipeline after the primary
quality score and stored as `axo_score` on `ScrapeResult`.

### Research Foundation

AXO is documented in the three-paper research series:
- Paper 1: The Introspective Gap (arXiv, submitted April 2026)
- Paper 2: Parametric Divergence Mapping (pending — uses experiment data)
- Paper 3: AXO Framework (pending — uses product data)
```

---

## 2.5 — Update plan.md

1. Add a new `Phase 2.5: AXO Integration` between Phase 2 and Phase 3:

```markdown
### Phase 2.5: AXO Integration ✅ COMPLETE
**Goal:** Empirically derive AXO scoring parameters and integrate them
into Syphon's quality scoring infrastructure.

- [x] Parametric Divergence Mapping experiment
      (`experiments/axo-derivation/`)
- [x] AXO measurement script derived from bilateral convergence
      (`experiments/axo-derivation/axo-measurement-script.js`)
- [x] AXO scoring functions in quality scorer
      (`apps/quality-scorer/main.py`)
- [x] `POST /axo-score` endpoint on quality scorer service
- [x] `POST /v1/axo-score` free endpoint on API gateway (no auth)
- [x] `AXOScore` type added to shared types
- [x] `axo_score` field added to `ScrapeResult` Prisma schema
- [x] AXO score computed and stored on every scrape result
- [x] CLAUDE.md updated with AXO documentation
```

2. Add a session log entry for the AXO work.

---

# EXECUTION RULES

1. Always read `CLAUDE.md` before starting any session
2. Always read `experiment-log.md` before continuing the loop
3. Never skip ahead — complete each iteration before starting the next
4. Never modify files from previous iterations — only create new ones
5. Always update `experiment-log.md` after every iteration
6. When outputting the Codex prompt, include ALL previous change history
   in full — do not summarize
7. If a setup fix is needed (not a parameter improvement), apply it,
   document it in the Setup Corrections Log in `experiment-log.md`,
   and do not increment the iteration counter
8. Do not begin Part 2 without the researcher's explicit confirmation
   that Part 1 is complete and `axo-measurement-script.js` exists
9. When in doubt about whether a change qualifies as a parameter
   improvement or a setup fix, document it as a setup fix and do not
   count it as an iteration
10. The researcher handles all GPT/Codex interactions manually — Claude
    Code only outputs the prompt to paste and waits for the response

---

# START

Begin now. Read `CLAUDE.md`. Then:

1. Create `experiments/axo-derivation/` and all subdirectories
2. Write `experiment-log.md` as specified in Step 2
3. Write `original-script.js` as specified in Step 3
4. Run `npm init -y && npm install axios node-html-parser` in the
   experiment directory
5. Verify the script runs on `https://example.com` and returns valid JSON
6. Begin Parameter 1 iteration 1 as Claude
7. Output the full Codex prompt for iteration 2 and wait for the
   researcher to paste GPT's response
