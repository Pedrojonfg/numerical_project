---
legacy: []
default-branch: main
---
# Project

Final project for Numerical Methods (BAM Y2, prof. M. Vaquero) comparing deterministic multidimensional quadrature (tensor-product Gauss–Legendre and Smolyak sparse grids) against Monte Carlo on $[-1, 1]^d$, applied to a planar 2R robot arm soft-reachability integral. Built with Python 3, NumPy, SciPy, and Matplotlib under locked team contracts (`docs/contracts.md`). Evaluation is 70% oral Q&A defense and 30% brief Turnitin report (deadline 2026-12-16).

## Language

- Chat: each person's choice (Spanish for Pedro)
- Repo (records, code comments, docs): English

## Glossary

- Path: docs/glossary.md

## Ownership

| Domain | Mode | Notes |
|--------|------|-------|
| method & mathematical formulation | own | Quadrature construction, 1D basis rules, level indexing, node/weight deduplication, exactness and complexity claims defended in oral Q&A |
| evaluation & experiments | own | Test integrands, dimension/level grids, comparison protocol, error metrics, break-even analysis, interpretation of curves |
| report & oral claims | own | Claims in report sections, comparison notebook narrative, and Q&A defense cards |
| contracts & data schema | advise | Shared C1–C5 contracts (`docs/contracts.md`), CSV schema (`results_io.py`), public function signatures |
| architecture & plotting | advise | Module boundaries under `src/quad_project/`, notebook layout, figure structure |
| engineering hygiene | auto | Formatting, internal helper naming, docstrings, test layout matching repo style |

When unsure, prefer own over advise, and advise over auto. `people/<h>.md` may tighten a mode for one person.
Everyone defends every own decision: no

## Sources

- `docs/contracts.md` — Locked technical contracts C1–C5 and L1–L13 (wins on repo APIs, domain $[-1,1]^d$, and CSV schema)
- `plan.md` — Work split, file ownership map, cut order, and oral Q&A ownership
- `docs/owners/pedro.md` — Pedro's scope definition, deliverables, and oral questions
- `GUIA_SMOLYAK_PEDRO.md` — Local study and implementation guide for Smolyak sparse grids
- `bibliografia_smolyak/heiss_winschel_2006_sparse_grids.pdf` — Heiss & Winschel (2006/2008), *Estimation with Numerical Integration on Sparse Grids* (Section 3, pp. 5–11; Appendix pp. 20–21; wins on Smolyak notation $A_{d,k}$, difference operators $\Delta_i$, and combinatorial formula)
- `bibliografia_smolyak/edeling_2022_cwi_sparse_grid_tutorial.pdf` — W. Edeling (2022), *Adaptive sparse-grid tutorial* (CWI Amsterdam; nested Clenshaw–Curtis rules and implementation pitfalls)
- `bibliografia_smolyak/tempone_wolfers_2018_smolyak_algorithm.pdf` — R. Tempone & S. Wolfers (2018), *Smolyak's algorithm: A powerful black box for the acceleration of scientific computations* (mixed derivatives and knapsack perspective)
- `Numerical_Methods_TODO.pdf` (`pdf_extract/full.txt`) — Course notes and exercises on 1D Gauss–Legendre quadrature on $[-1,1]$

## Milestones

- 2026-12-16 — Final delivery: Turnitin brief report (30%) and Oral Q&A defense (70%)
