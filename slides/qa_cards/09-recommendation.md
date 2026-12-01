# 09 · Which method should you use when?  — owner: **Pedro** (group conclusion)

| Situation | Suggested method | Why |
|---|---|---|
| Smooth f, low d (≲ 3–4) | Tensor Gauss | Spectral accuracy; n^d still affordable |
| Smooth f, moderate d | Smolyak (sparse grid) | Far fewer points than n^d if f is smooth |
| Rough / discontinuous f, or very high d | Monte Carlo | Rate N^(−1/2) regardless of d and smoothness |
| Unknown f | Start with MC, then test a structured rule | MC is the control |

**Always add:** the table is a rule of thumb backed by our experiments, not a theorem.
