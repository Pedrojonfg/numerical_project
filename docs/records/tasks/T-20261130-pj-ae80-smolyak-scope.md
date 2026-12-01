---
id: T-20261130-pj-ae80
title: "Pedro's Smolyak sparse grids scope, cross-method comparison, and report skeleton"
kind: task
owner: pj
branch: scope/smolyak
created: 2026-11-30T14:46:23Z
stage: build
relates: []
---
# Pedro's Smolyak sparse grids scope, cross-method comparison, and report skeleton

## Goal

Design, decide, implement, verify, and prepare oral defense for Pedro's end-to-end scope defined in `docs/owners/pedro.md`, `plan.md`, and `docs/contracts.md`:
1. Working Smolyak sparse-grid quadrature rule (`src/quad_project/rules/smolyak.py`) on $[-1, 1]^d$ obeying Contract C1.
2. Benchmark experiment runs and CSV generation (`results/smolyak_*.csv`) obeying Contract C2.
3. Cross-method comparison notebook (`notebooks/compare_*.ipynb`) reading available method CSVs.
4. Written report skeleton (`report/`) and Pedro's assigned sections (Motivation & problem, Sparse grids / Smolyak, Conclusions & recommendations).
5. Oral defense preparation on Smolyak construction, exactness, negative weights, nested vs. non-nested 1D rules, and regime trade-offs.

## Triage

- Own/advise parts:
  - Mathematical formulation & 1D basis sequence for Smolyak (`smolyak.py`): level indexing convention, 1D quadrature family (Gauss–Legendre vs. nested Clenshaw–Curtis / Kronrod–Patterson), node deduplication tolerance & near-zero weight pruning, public API return shape (`smolyak` vs. `smolyak_nodes_weights`).
  - Experimental design & evaluation protocol: test integrands, dimension grid $d$, level grid $k$, timing measurement protocol, error metric against `exact_integral(d)`, and handling of Mario's `robot_2r_soft` integrand.
  - Comparison notebook design (`notebooks/compare_*.ipynb`): plots, axes scales, break-even criteria across dimensions, and graceful handling of partial teammate CSVs.
  - Report skeleton & oral claims (`report/`): section structure, mathematical claims on total-degree exactness $2k-1$, complexity $\mathcal{O}(n(\log n)^{d-1})$, mixed-derivative assumptions, and method recommendation regimes.
- Plumbing:
  - Directory creation, standard pytest boilerplate, CSV I/O calls via `quad_project.results_io.append_results`, matplotlib styling boilerplate.

## Pending checkpoint

None.

## Orientation

- Concepts: `1d-gauss-exactness` (prerequisite), `tensor-product-factorization` (prerequisite), `difference-operators-telescoping` (core), `total-degree-simplex-truncation` (core), `smolyak-combinatorial-formula` (core), `nested-vs-non-nested-1d-rules` (core), `floating-point-node-deduplication` (hazard), `negative-weights-conditioning` (hazard), `mixed-derivative-smoothness-regimes` (core), `fair-tournament-accounting` (hazard)
- Decisions surfaced:
  1. Smolyak level indexing & combinatorial formula bounds (`level` $k \ge 1$, simplex bounds $\max(d, k) \le |\mathbf{i}|_1 \le d + k - 1$).
  2. 1D quadrature basis rule & node growth schedule $m(i)$ (non-nested Gauss–Legendre vs. nested Clenshaw–Curtis, or configurable with a default).
  3. Node deduplication & zero-weight pruning in floating point (coordinate rounding tolerance / decimals and weight pruning threshold $\epsilon_w$).
  4. Public API & return contract of `src/quad_project/rules/smolyak.py` (keeping `smolyak(f, d, level) -> float`, exposing `smolyak_nodes_weights`, and counting unique evaluated nodes for CSV `n_nodes_or_samples`).
  5. Benchmark experimental design for `results/smolyak_*.csv` (integrand set, dimension grid $d$, level grid $k$, wall-time measurement, and error computation).
  6. Cross-method comparison protocol & visualizations in `notebooks/compare_*.ipynb` (axes, log-log error vs. nodes, cost vs. dimension at target accuracy, break-even definition, partial-CSV resilience).
  7. Report skeleton structure & Pedro's theoretical/recommendation claims in `report/` (sections 1, 4, 7, conditioning/negative-weights caveats, and dimension regime boundary claims).
- Notes from Pedro's approach answer: Pedro correctly identified filtering to the total-degree simplex ($|\mathbf{i}|_1 \le d + k - 1$) via the combinatorial formula so as not to evaluate the full tensor product; we flagged the two practical hazards to settle in Decide: collapsing duplicate nodes across blocks before calling `f(x)` so `n_nodes_or_samples` reflects unique evaluations, and floating-point tolerances for merging nodes and pruning cancelled weights.

## Decisions

- D-20261130-pj-0f6a — Smolyak 1-indexed accuracy level and combinatorial multi-index bounds
- D-20261130-pj-a6fe — Nested Clenshaw-Curtis default 1D basis with Gauss-Legendre secondary comparison rule
- D-20261130-pj-e4e3 — Floating-point node deduplication, zero-weight pruning, and unique-node cost accounting
- D-20261130-pj-4305 — Three-function pipeline in smolyak.py separating combinatorial blocks, nodes/weights, and integral evaluation
- D-20261130-pj-1c39 — Full dimension and level benchmark sweep (d=2..20, k=1..6) and separate smolyak vs smolyak_gauss CSV outputs
- D-20261130-pj-dc4f — Comparison notebook CSV ingestion and deferral of visual design until CSVs exist (superseded by D-20261201-pj-8790)
- D-20261130-pj-d386 — LaTeX report skeleton and staged drafting of Pedro's report sections
- D-20261201-pj-4218 — Dimension-dependent Smolyak level schedule instead of adding extra integrands (supersedes D-20261130-pj-1c39)
- D-20261201-pj-8790 — Comparison notebook figure set, p25-p75 median MC bands, and 1e-2 relative break-even threshold (supersedes D-20261130-pj-dc4f)

## Auto decisions

| Choice | Reason |
|--------|--------|
| Recursive/iterative generator for $d$-tuples $\mathbf{i} \in \mathbb{N}^d$ | Standard deterministic enumeration with no mathematical ambiguity |
| Wall-clock timing with `time.perf_counter()` around each run | High-resolution monotonic timer matching standard Python benchmarking practice |
| Unit test suite placed in `tests/test_smolyak.py` | Follows existing `tests/test_contracts_smoke.py` repo layout |
| Matplotlib styling (grid, labels, log-log axes) aligned with `src/quad_project/plotting/curves.py` | Matches Anita's existing plotting helper style |

## Fog

- Re-running Smolyak on `robot_2r_soft` once Mario merges `src/quad_project/robot/` into `main`, and incorporating Kai's `results/tensor_*.csv` and Mario's `results/mc_*.csv` into the comparison plots.
- Optional `~` overflow items (QMC/Sobol', discontinuous indicator failure-case experiment, 3R) pending team cut decisions (`plan.md` §5).

## Out of scope

- Editing teammate hotspots (`rules/gauss1d.py`, `rules/tensor.py`, `rules/monte_carlo.py`, `robot/`, `integrands/`, `plotting/`, `requirements.txt`).

## Build

- Step 1 approved and completed (2026-11-30):
  - `src/quad_project/rules/smolyak.py`: Implemented `smolyak_blocks`, `clenshaw_curtis_level_nodes_weights`, `smolyak_nodes_weights`, `smolyak`, and `run_smolyak_benchmarks` (`per D-20261130-pj-0f6a`, `D-20261130-pj-a6fe`, `D-20261130-pj-e4e3`, `D-20261130-pj-4305`, `D-20261130-pj-1c39`).
  - `tests/test_smolyak.py`: Authored by separate Test Author subagent (107 test cases; `111 passed in 1.02s` together with `tests/test_contracts_smoke.py`).
  - `results/smolyak.csv` and `results/smolyak_gauss.csv`: Generated 162 rows each across $d \in \{2,3,4,5,6,8,10,15,20\} \times k \in \{1..6\}$ on `constant_one`, `smooth_product`, and `genz_peak`.
  - `report/main.tex`: Created LaTeX report skeleton with all 8 sections and completed Section 4 with empirical Table 1 (`per D-20261130-pj-d386`).
- Step 2 approved and completed (2026-12-01):
  - `src/quad_project/rules/smolyak.py`: Updated `SMOLYAK_BENCHMARK_LEVELS` to dimension-dependent schedule (`d=2: 1..10`, `d=3: 1..12`, `d=4: 1..10`, `d=5: 1..9`, `d>=6: 1..6`, `per D-20261201-pj-4218`) and updated citations across `smolyak.py`, `tests/test_smolyak.py`, `docs/glossary.md`, and `report/main.tex`.
  - `results/smolyak.csv` and `results/smolyak_gauss.csv`: Regenerated 213 rows each (426 total) across the extended schedule.
  - `report/main.tex`: Updated Table 1 in Section 4 with `d=2, k=10` (`err=6.02e-9`) and `d=3, k=12` (`err=2.03e-4`); verified two-pass `/usr/bin/pdflatex` (5 pages, 0 errors).
  - `notebooks/compare_methods.ipynb`: Created and executed all 6 code cells implementing `D-20261201-pj-8790` (excludes `results/example_fake.csv`, median + p25–p75 bands, 4 approved figures, `1e-2` relative break-even target).
- Remaining deferred item: Report Sections 1 & 7 in `report/main.tex` (`report_sections_1_and_7_content` in `D-20261130-pj-d386`) until Kai's and Mario's CSVs land in `results/`.

## Audit

clean for Steps 1 and 2 (2026-12-01) — zero `--unbuilt` decisions, zero superseded citations, zero glossary drift, 111/111 pytest passing, `notebooks/compare_methods.ipynb` executed end-to-end, `report/main.tex` compiled cleanly with `/usr/bin/pdflatex`.

## Detours

- `docs/records/project.md` was initialized on feature branch `scope/smolyak` during Step 0 setup because no `project.md` existed on any branch. Must land on `main` (as its own small PR) before `scope/smolyak` merges.
