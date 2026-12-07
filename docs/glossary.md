# Glossary

| Term | Definition | Forbidden aliases | Used in |
|------|------------|-------------------|---------|
| level | 1-indexed Smolyak accuracy level $k \ge 1$ in $A_{d,k}$, bounding multi-index sums to $\max(d, k) \le |\mathbf{i}|_1 \le d + k - 1$ (per D-20261130-pj-0f6a) | q_offset, 0-indexed level, degree | `src/quad_project/rules/smolyak.py` · `tests/test_smolyak.py` · `report/` |
| smolyak | Primary CSV `method` identifier for Smolyak sparse-grid quadrature using nested Clenshaw–Curtis 1D rules (`rule="clenshaw_curtis"`, per D-20261130-pj-a6fe, D-20261201-pj-4218) | smolyak_cc, sparse_grid | `results/smolyak.csv` · `notebooks/compare_methods.ipynb` · `report/` |
| smolyak_gauss | Secondary CSV `method` identifier for Smolyak sparse-grid quadrature using non-nested 1D Gauss–Legendre rules (`rule="gauss"`, per D-20261130-pj-a6fe, D-20261201-pj-4218) | gauss_smolyak | `results/smolyak_gauss.csv` · `notebooks/compare_methods.ipynb` · `report/` |
