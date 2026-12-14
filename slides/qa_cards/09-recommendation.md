# 09 · Which method should you use when?  — owner: **Pedro** (group conclusion)

Based on the report's regime table (Section 7) and our measured results.

| Situation | Suggested method | Evidence from our runs |
|---|---|---|
| Smooth f, d ≤ 4 | **Tensor Gauss** | Machine precision cheaply, including on the 2-D robot (≈4e-9 with 2,500 points) |
| Smooth, separable f (e.g. `smooth_product`), moderate/high d | **Smolyak (Clenshaw–Curtis)** | Exact up to d = 20 with a tiny node count; at d=10, level 4 uses ~1,600 nodes versus 1,048,576 for a 4-point-per-axis full grid |
| Smooth but sharply peaked f (e.g. `genz_peak`) at d ≥ 5 | **Monte Carlo**, or a very large tensor budget at d = 5 | Smolyak oscillates at low level (large mixed derivatives, negative weights) |
| Robot (d = 2, smooth, localized) | Tensor Gauss first; Smolyak (CC) beats MC with ~30× fewer points | MC at 100,000 samples ≈ 7e-4 error; Smolyak at 3,329 nodes ≈ 5e-4 |
| Discontinuous / non-smooth | **Monte Carlo** | Only method with a reliable rate; Smolyak diverges at d = 5 |

**Always add:** "No single winner — dimension and smoothness decide." It is a rule of thumb supported by experiments, not a theorem.
