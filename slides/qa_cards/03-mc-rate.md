# 03 · Why is Monte Carlo's rate independent of dimension?  — owner: **Mario**

**20-second answer.** Monte Carlo averages N random samples. By the central-limit idea the error is about σ/√N, where σ is the standard deviation of f under the sampling distribution. The **exponent −1/2 does not contain d** — the dimension only enters through σ and the volume factor.

**Our recipe (contract C1).** Draw U uniform on [0,1]^d, set X = 2U − 1, estimate **2^d · mean f(X)**. Sanity check: f ≡ 1 gives exactly 2^d.

**If pushed.** "Dimension-free rate" does *not* mean dimension-free cost: σ (and the 2^d volume scaling) can grow with d, and the rate is slow — 100× more samples for 10× more accuracy. It wins when grids are unaffordable, not because it is accurate.

**Don't say:** "MC doesn't suffer from dimension at all."
