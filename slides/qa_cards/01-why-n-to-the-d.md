# 01 · Why does the product Gauss rule need n^d points?  — owner: **Kai**

**20-second answer.** A product rule applies the 1-D rule in every coordinate. Every node is a choice of one of the n 1-D nodes *per coordinate*, so the number of nodes is n·n·…·n = **n^d**.

**Concrete numbers.** n = 10 points per direction: d=2 → 100, d=5 → 100,000, d=10 → 10,000,000,000. Even a frugal n = 5 at d = 10 is 5^10 = 9,765,625 evaluations.

**Our measured numbers** (`genz_peak`, error ≤ 1e-6, tensor Gauss): about 360 nodes at d=2, 6,900 at d=3, 105,000 at d=4, 1.4 million at d=5, and not reached within our 2-million-node cap from d=6.

**If pushed.** The rule is exact for polynomials up to degree 2n−1 *in each variable*, which is why you can't just use fewer points: the accuracy per direction is tied to n. The cost grows exponentially in d while accuracy per direction stays fixed — that is the *curse of dimensionality*. Plot: `nodes vs d` in the demo (Section 3).

**Don't say:** "Gauss gets worse in high dimension." The rule is still accurate for smooth f; it just becomes unaffordable.
