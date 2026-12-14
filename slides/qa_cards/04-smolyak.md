# 04 · What is Smolyak doing? When does it lose?  — owner: **PEDRO ONLY**

**If you are not Pedro:** say *"That's Pedro's part — he'll explain it in detail."* Then, only if the examiner insists, use the one-sentence backup below. Don't go deeper.

**One-sentence backup (everyone).** Instead of one big full grid, Smolyak combines many small tensor rules of different resolutions so the total number of points grows like n·(log n)^(d−1) rather than n^d, keeping most of the accuracy for smooth functions — but it works with some **negative weights**, so it can misbehave on peaked or discontinuous functions.

**What our results show (say these only as results, not as theory).** On `smooth_product` it is exact up to d=20. On the robot it matches 100,000-sample Monte Carlo with about 30× fewer evaluations (3,329 nodes). On `genz_peak` for d ≥ 5 and on the unit-ball indicator at d=5 it does badly. We ran two versions: nested Clenshaw–Curtis (`smolyak`, the main one) and Gauss–Legendre (`smolyak_gauss`, which can even return a negative integral on the robot).

**Pedro's deeper points (for his own prep):** combination formula, nested vs non-nested nodes, level k indexing, where it loses (non-smooth integrands, very high d, functions without mixed-smoothness structure).

**Don't say:** any claim about *why* it works or where it fails beyond the sentence above.
