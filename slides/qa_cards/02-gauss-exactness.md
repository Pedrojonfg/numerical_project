# 02 · What does "n-point Gauss is exact for degree 2n−1" mean?  — owner: **Kai** / Anita

**20-second answer.** With n well-chosen nodes and weights, the rule ∑ w_i f(x_i) gives the **exact** integral over [−1,1] for every polynomial of degree ≤ 2n−1. An ordinary interpolatory rule with n nodes only reaches degree n−1; Gauss doubles it by also choosing *where* the nodes go (roots of the degree-n Legendre polynomial).

**Quick sanity check you can say live.** n = 1: node 0, weight 2 — exact for degree ≤ 1 (e.g. f = x, ∫ = 0; f = 1, ∫ = 2). Weights always sum to 2 (the length of [−1,1]); this is the first line of our smoke test.

**If pushed.** For smooth non-polynomial f the error is controlled by how well a polynomial of degree 2n−1 approximates f, so analytic functions converge extremely fast. For functions with jumps (indicators) there is no such guarantee — see card 08.

**Don't say:** "Gauss is exact." It is exact for polynomials up to a degree, not for every function.
