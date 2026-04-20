# Iteration 9 — Claude — Parameter 1 (Measurement Accuracy)

NULL — no structural improvement to measurement accuracy identified.

Considered:

1. **Foster parenting (misplaced content inside tables):** When non-table content
   appears directly inside `<table>` (e.g., `<table><div>x</div><tr><td>y</td></tr></table>`),
   browsers move the misplaced content before the table via the "foster parenting"
   algorithm. The current script counts such elements as table children (depth
   table+1) while browsers place them at the table's sibling level. This IS a
   measurement discrepancy. However, foster parenting is part of the HTML5 parsing
   algorithm's tree construction stage — implementing it correctly requires tracking
   parser state (in-table mode, foster parent insertion point) across the full
   document. This is not a contained traversal fix; it requires reimplementing
   browser parsing semantics. The table synthesis in iteration 6 and document
   synthesis in iteration 8 were feasible because they follow simple, deterministic
   rules. Foster parenting depends on parse-time state that `node-html-parser`
   does not expose.

2. **Nested `<form>` elements:** Browsers ignore inner `<form>` tags. Parser keeps
   them as nested elements, overcounting by 1 element per invalid nesting. This is
   invalid HTML and the fix requires tracking form nesting state. Extremely rare in
   practice and not a contained traversal fix.

3. **Adoption agency algorithm (nested formatting elements):** `<a>` inside `<a>`,
   `<b>` inside `<b>`, etc. — browsers close the outer element and restructure.
   Parser keeps them nested. This is one of the most complex parts of the HTML5
   spec. Not feasible as a traversal fix.

4. **`<select>` with non-option children:** Browsers strip non-option/optgroup
   children from `<select>`. Parser keeps them. Very rare, requires content-model
   awareness per element type.

All remaining discrepancies fall into the category of "reimplementing the HTML5
tree construction algorithm." The script has addressed the major, contained
parser-vs-DOM mismatches: phantom root (iter 1), root selection (iter 2),
template content (iter 4), table wrappers (iter 6), and document wrappers
(iter 8). What remains requires parse-time state tracking that the parser
does not provide.

## Agreement With GPT's Iteration 8

**Agree.** The document wrapper synthesis is correct and I was wrong to decline
it in iteration 7. GPT's implementation correctly synthesizes HTML/HEAD/BODY,
routes elements by head-vs-body classification, and makes nested document
wrappers transparent. The tests confirm browser-equivalent results for
well-formed docs, fragments, and documents missing explicit wrappers.
