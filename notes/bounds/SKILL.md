# Bound the hidden triple with seven disjoint cells

After scope alignment, let t count the intersection of A, B and C. All three pair counts include t. Define base = A+B+C−AB−AC−BC. The distinct total is base+t. Subtracting the pairs removed a triple member three times after adding that member three times. Add that member back once.

The cells for A alone, B alone and C alone are A−AB−AC+t, B−AB−BC+t and C−AC−BC+t. The three cells for exactly two sets are AB−t, AC−t and BC−t. The remaining cell is t. Nonnegative counts require

    L = max(0, AB+AC−A, AB+BC−B, AC+BC−C)
    H = min(AB, AC, BC)

Optional confirmed bounds on t raise L or lower H. A verified population ceiling P for the same scope lowers H to at most P−base. Never substitute the target or an unverified reported total for P.

If L exceeds H, no arrangement works. Otherwise every integer in [L,H] constructs seven nonnegative cells that add up to base+t. Give the attainable interval [base+L,base+H]. Its midpoint has no special probability.

