# Answer a minimum coverage question with a boundary witness

Given an attainable all-three interval [L,H] and distinct total base+t, a target K means “at least K”. Set cut = K−base. Return MET when L is at least cut. Return MISSED when H is below cut. Equality passes. Otherwise return UNKNOWN and ask just one aggregate question: “Are at least cut cases in all three suites?” A confirmed lower or upper bound can decide this without collecting identifiers.

With 50 cases per suite and 20 in each inclusive pair, the base is 90 and the triple can be 0 through 20. For a target of 100, construct the two adjacent allocations t=9 and t=10. The first has 19 in each single-only cell, 11 in each pair-only cell and 9 in all three. The second has 20 in each single-only cell, 10 in each pair-only cell and 10 in all three.

Both reconstruct all six reports. They cover 99 and 100 distinct cases respectively. Show both when a reviewer asks why the original totals cannot settle the decision.

