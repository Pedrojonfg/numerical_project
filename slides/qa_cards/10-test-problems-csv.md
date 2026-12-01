# 10 · Where do the test problems and tables come from?  — owner: **Anita**

**20-second answer.** One shared registry of test integrands in `src/quad_project/integrands/`: `constant_one` (exact 2^d), `smooth_product` = ∏(1+x_i) (exact 2^d), and `genz_peak` = exp(−Σ a²(x_i−u)²) with a closed-form exact integral. Every method writes rows to `results/*.csv` with the same eight columns (method, integrand, d, n_nodes_or_samples, value, error, seconds, seed), so plots and report tables are generated from files rather than hand-copied.

**Why that matters.** Same box, same functions, same schema ⇒ fair comparison, and the demo works even if one method is late.
