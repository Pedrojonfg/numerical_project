---
id: D-20261211-pj-0372
title: "Dedicated notebook figures for robot and discontinuous experiments, PNG export to report/figures/, and M1 error metric convention"
date: 2026-12-11T16:44:06Z
author: pj
decided-by: pj
status: accepted
mode: own
domain: architecture & plotting
task: T-20261211-pj-02f3
concepts: [cross-method-metric-consistency]
supersedes: []
relates: [D-20261201-pj-8790, D-20261211-pj-4afa, D-20261211-pj-4800]
ai: options+critique
---
# Dedicated notebook figures for robot and discontinuous experiments, PNG export to report/figures/, and M1 error metric convention

## Context

`D-20261201-pj-8790` defined four comparison figures in `notebooks/compare_methods.ipynb` for the three core integrands (`constant_one`, `smooth_product`, `genz_peak`), without exporting PNGs to `report/`. With `D-20261211-pj-4afa` (`robot_2r_soft`, $d=2$) and `D-20261211-pj-4800` (`unit_ball_indicator`, $d \in \{2, 5\}$), the notebook must display two additional experiments cleanly and supply figures for `report/main.tex` while staying consistent with teammates' error conventions.

## Framing

Decide how `robot_2r_soft` and `unit_ball_indicator` appear in `notebooks/compare_methods.ipynb`, which figures to export into `report/figures/` for `report/main.tex`, and whether to keep absolute error on convergence curves/tables with relative error reserved for break-even (`M1`) or switch convergence curves to relative error (`M2`).

## Options considered

1. **Notebook structure — A (integrated into the 4 existing figures) vs. B (dedicated Fig 5 `robot_2r_comparison` and Fig 6 `discontinuous_unit_ball`)**: A reduces figure count but mixes the $d=2..20$ core tournament with $d=2$ and $d \in \{2,5\}$ special experiments; B keeps the 4 core figures strictly on the 3 core integrands and separates the two extra stories.
2. **Report export — X (no new figures exported) vs. Y (export all 6 key figures to `report/figures/`)**: X keeps the PDF shorter without cross-method visuals; Y embeds direct visual evidence in `report/main.tex`.
3. **Metric convention — M1 (absolute error on convergence curves and tables, relative error only on break-even with explicit note) vs. M2 (relative error on all convergence curves)**: M1 preserves team conventions (`tensor_error_vs_nodes.png`, `report/tables.tex`, `D-20261201-pj-8790`); M2 normalizes $Y$-axes across $d$ but diverges from teammates' plots and tables.

## Decision

**Option B + Y + M1 — Keep the 4 core figures (`D-20261201-pj-8790`) strictly for the 3 core integrands, add 2 dedicated figures (`robot_2r_comparison` and `discontinuous_unit_ball`), export all 6 PNGs from `notebooks/compare_methods.ipynb` to `report/figures/`, and preserve the M1 error-metric convention (absolute error in convergence curves and tables; relative error only in break-even with an explicit note).**

## Rationale

Results produced with different methods or objectives should not be mixed in the same plot/table, so dedicated figures are cleaner. Because report length is not a constraint, exporting all key figures to the report is strictly better. Preserving the M1 convention maintains consistency with teammates' work and reflects trust in their existing design choices.

## Checks raised

- Checked whether M1 breaks on the two newly added integrands: `robot_2r_soft` has a single fixed dimension $d=2$ ($I_{\text{ref}} \approx 0.0439$, so absolute and relative error differ only by a constant factor; mention $I_{\text{ref}}$ in the caption), and `unit_ball_indicator` has same-order exact integrals at $d=2$ ($I(2) = \pi \approx 3.14$) and $d=5$ ($I(5) = \frac{8}{15}\pi^2 \approx 5.26$).
- Checked compatibility with Anita's `scripts/make_tables.py`: both `results/robot_smolyak.csv` and `results/discontinuous.csv` store absolute `error`, matching `make_tables.py` directly.

## Values

| Name | Value | Notes |
|------|-------|-------|
| compare_extra_figure_set | [robot_2r_comparison, discontinuous_unit_ball] | Dedicated Fig 5 (`robot_2r_soft`, $d=2$) and Fig 6 (`unit_ball_indicator`, $d \in \{2,5\}$) separate from the 4 core figures |
| compare_core_integrands_filter | [constant_one, smooth_product, genz_peak] | Core Figs 1–4 filter strictly to these 3 integrands so extra CSVs do not mix into them |
| report_exported_figures_dir | report/figures | Directory where `compare_methods.ipynb` saves PNGs for `report/main.tex` |
| report_exported_figures | [convergence_error_vs_nodes.png, wall_time_cost.png, break_even_nodes_vs_d.png, smolyak_cc_vs_gauss.png, robot_2r_comparison.png, discontinuous_unit_ball.png] | All 6 figures exported at publication DPI and included in `report/main.tex` |
| report_error_metric_convention | M1_absolute_curves_tables_relative_breakeven | Absolute error on convergence curves/tables; relative error ($\le 10^{-2}$) only on break-even with explicit explanatory note |

## Expected behavior and validation

Given that report length is not a constraint, dedicated figures and full export are low-risk; M1 would be an error only if the existing absolute-error convention failed to apply well to the newly added integrands, which was checked and ruled out for both `robot_2r_soft` and `unit_ball_indicator`.

## Consequences

- Build will update `notebooks/compare_methods.ipynb` to filter Figs 1–4 to the 3 core integrands, add Figs 5–6, and save all 6 PNGs into `report/figures/`.
- `report/main.tex` will reference the exported figures in Sections 4, 6, and 7 as appropriate.
