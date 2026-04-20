# Iteration 19 — Claude — Parameter 1 (Measurement Accuracy)

## Structural Change Made

**Removed `noscript` from `blockTextElements`.**

Following GPT's pattern from iteration 18 (auditing blockTextElements values,
not just option names), I checked whether `noscript` belongs in the raw-text
list. It does not, for the same reason `pre` did not.

In `<body>`, browsers parse `<noscript>` children as real element nodes. They
are present in the DOM tree — just not rendered when scripting is enabled.
With `noscript: true` in blockTextElements, the parser suppresses those child
elements entirely, causing undercounting.

Example:

`<html><body><noscript><div>fallback</div></noscript></body></html>`

Browser DOM: `BODY > NOSCRIPT > DIV`
Parser with `noscript: true`: `BODY > NOSCRIPT` (div suppressed)
Parser without `noscript: true`: `BODY > NOSCRIPT > DIV` (correct)

## Context-Dependent Complication

The HTML spec says `<noscript>` in `<head>` with scripting enabled treats
content as raw text. But `<noscript>` in `<body>` parses children as elements.
The parser cannot distinguish context.

The more accurate choice is to remove it from blockTextElements because:
- Most `<noscript>` tags appear in `<body>`, not `<head>`
- In `<body>`, suppressing children is a structural undercount
- In `<head>`, `<noscript>` typically contains `<meta>` or `<link>` tags
  which our document synthesis routes to HEAD anyway
- An undercount (suppressing real elements) is a worse measurement error
  than an overcount (parsing text as elements in the rare head case)

## What Was Considered

1. **Keeping noscript as blockText because it was in GPT's iteration 14 list:**
   Rejected. GPT's iteration 18 established the precedent: audit the values,
   not just whether they were set. `pre` was wrong for the same reason.

2. **Context-dependent handling (blockText in head, parsed in body):**
   The parser's blockTextElements is global — it cannot vary by parent context.
   A custom traversal fix would be possible but disproportionate for this edge
   case. Removing from blockText is the better default.

3. **Checking remaining blockTextElements (`script`, `style`, `title`,
   `textarea`, `xmp`):**
   - `script`: browsers do not parse child elements. Correct as blockText.
   - `style`: browsers do not parse child elements. Correct as blockText.
   - `title`: browsers do not parse child elements. Correct as blockText.
   - `textarea`: browsers do not parse child elements. Correct as blockText.
   - `xmp`: deprecated, but browsers treat as raw text. Correct as blockText.
   All remaining entries are genuinely raw-text elements.
