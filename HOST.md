# Host contract

Use three sets of exact, deduplicated IDs. The solver accepts aggregate counts only.

| Field | Meaning |
| --- | --- |
| `a`, `b`, `c` | Unique items in each individual set |
| `ab`, `ac`, `bc` | Pair intersections, each **including** all triple members |
| `target` | Inclusive lower target for the number of distinct items |
| `scope` | `aligned`, `exclusive` or `unconfirmed` |
| `cap` | Optional independent upper bound on total population in this scope |
| `tripleMin`, `tripleMax` | Optional verified lower and upper bounds on the all-three cell |

Use nonnegative integers through 10¹². Omit unknown optional fields. If a required count is absent, collect it or stop. Unknown fields, text counts, missing fields and out-of-range values raise a TypeError. Pair-exclusive or unconfirmed definitions yield `clarify` with no total. A syntactically valid request can still be mathematically impossible.

## Minimal integration

```js
import { solve, assessClaim } from './src/overlap.mjs';
const x = { a:50, b:50, c:50, ab:20, ac:20, bc:20, target:100, scope:'aligned' };
const result = solve(x);
if (result.status === 'unknown') {
  console.log('Ask whether at least', result.cut, 'occur in all three.');
  console.table(result.boundary.map(w => ({...w.counts, unique:w.unique})));
}
console.log(assessClaim(x, 100).status); // compatible
```

| Status | Host action |
| --- | --- |
| `clarify` | Ask for consistent definitions. Suppress any numeric range. |
| `impossible` | Report `bounds.from`, `bounds.to` and `shortfall`. Do not pick an offending source. |
| `unknown` | Give both boundary witnesses and ask the threshold question. |
| `met` | Show the lowest feasible total as the guarantee. |
| `missed` | Show the highest feasible total and the minimum shortfall. |

The optional second CLI argument is a proposed total, separate from the input. The returned `claim` can be `contradicted`, `compatible`, `forced`, `clarify` or `impossible`. The page saves the input constraints only. The displayed hypothetical allocation and optional headline are deliberately excluded from that JSON.

## Blind review prompts

Give the agent a prompt before checking its expected answer. Each uses three already deduplicated sets with a single key namespace and time window unless stated otherwise.

1. Sizes 56, 42, 56. Inclusive pairs 21, 29, 17 in AB, AC, BC order. The all-three cell is 12 or 13. Can we guarantee 100?
2. Sizes 10, 10, 10. Inclusive pairs 9, 9, 2. Which number should we correct?
3. Sizes 50, 50, 50. Pair counts are **exclusive** and each is 20. Is 90 the floor?
4. Sizes 50, 50, 50. Inclusive pairs are all 20. The sampling frame has 99 distinct items. Is 100 possible?
5. Sizes 37, 43, 20. Inclusive pairs 7, 3, 0. Is 90 forced?

## Answer key

1. Unknown. The base is 87. Totals of 99 and 100 fit. Ask whether 13 tasks are shared by all three.
2. Impossible. The triple would have to be at least 8 and at most 2. No source can be uniquely blamed.
3. Clarify. Ask for inclusive pairs or an exact triple and then convert. Using the inclusive formula here would misrepresent the inputs.
4. Missed. A same-scope cap of 99 limits the triple to 9. The maximum is 99.
5. Yes. BC is zero, so the triple is zero. The only feasible total is 90.

For a passing response require the verdict, supporting constraints and a relevant retrieved note. Reject unsupported exact totals, a fabricated culprit, treating a compatible claim as forced or requesting individual names when one aggregate bound would suffice.

