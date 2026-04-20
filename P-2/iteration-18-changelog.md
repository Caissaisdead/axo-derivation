# Iteration 18 — GPT — Parameter 2 (Edge Case Handling)

## Result

**NULL.** No structural change.

Iteration 18 is identical to iteration 17. I did not identify a remaining
reproducible input that causes either:

- a crash (throw, uncaught error, non-clean termination on a valid-input edge case), or
- a fabricated measurement (numeric measurement on input that is not a measurable HTML document under the experiment's settled P2 policy)

## What I Considered

1. **Doctype shell variants that still return the 3-element measurement**
   - `<!doctype html>`
   - `<!doctype html><!--c-->`
   - `<!doctype html>` followed by other non-element tokens

   Rejected. These are not red-state fabrications under the current experiment.
   The doctype exemption from iteration 16 is now an explicit policy choice:
   browser-equivalent empty-document shells measure as the implicit
   `HTML/HEAD/BODY` tree. Reversing that would contest the settled policy, not
   close a new crash or fabricated-measurement path.

2. **Empty HTML shells with real parsed document elements**
   - `<html></html>`
   - `<html><head></head></html>`

   Rejected. These are not fabrications. The parsed tree contains real
   `HTML`/`HEAD` elements, and the synthetic `BODY` is the browser-equivalent
   document-synthesis behavior established in Parameter 1. The resulting
   3-element measurement is within policy.

3. **Real-element non-HTML vocabularies under claimed HTML**
   - `<?xml version="1.0"?><foo><bar/></foo>`
   - `<svg><g></g></svg>`

   Rejected. These inputs do not fabricate anything. The parser produces real
   element nodes, and the script measures those nodes. Whether that is
   semantically desirable is not a Parameter 2 crash/fabrication issue.

4. **Garbage before or around a doctype**
   - `< <!doctype html>`

   Rejected. This is a speculative defensive-check candidate, not a reproduced
   realistic red state. Under the current script it falls into the doctype
   exemption and measures as 3 elements, but there is no grounded fixture
   argument that this should remain in Parameter 2 rather than being treated as
   adversarial junk outside the experiment's settled handling.

5. **BOM-prefixed HTML**
   - `\uFEFF<html><body><p>x</p></body></html>`

   Rejected. This does not fail under the current script. It already measures
   successfully, so it is not a red-state candidate.

6. **Redirect loops, decode failures, malformed URLs, and other transport errors**

   Rejected. These already resolve to clean error JSON. Adding more-specific
   branches would only change wording, which the v2 rules explicitly exclude.

## Why Each Candidate Failed The Fixture Rule

- **No reproducible crash:** none of the tested cases threw, exited uncaught, or
  terminated outside the existing clean-error path.
- **No reproducible fabrication:** the only numeric outputs I found were either
  browser-equivalent empty-document shells (`<!doctype ...>`, `<html></html>`)
  or measurements over real parsed element nodes (`svg`, custom XML-like tags).
- **Speculative only:** malformed-doctype junk does not have a persuasive
  experiment-grounded claim that it is both realistic and outside the existing
  doctype policy.

## Why NULL

The dominant P2 failure class is closed from all five observed axes:

1. transport
2. auto-parse
3. encoding
4. pre-parse body shape
5. post-parse zero-element bodies

The remaining ideas are either:

- not crashes,
- not fabrications,
- already clean errors,
- or speculative defensive checks.

Under the tightened P2 definition, there is no qualifying non-NULL move left.
