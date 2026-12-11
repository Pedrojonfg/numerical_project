---
id: D-20261211-pj-4afa
title: "Evaluate Smolyak on robot_2r_soft using verified 2D tensor Gauss reference"
date: 2026-12-11T16:25:44Z
author: pj
decided-by: pj
status: accepted
mode: own
domain: evaluation & experiments
task: T-20261211-pj-02f3
concepts: [robot-2r-soft-reachability-integral, reference-error-without-closed-form]
supersedes: []
relates: [D-20261130-pj-a6fe, D-20261201-pj-4218, D-20261201-pj-8790]
ai: options+critique
---
# Evaluate Smolyak on robot_2r_soft using verified 2D tensor Gauss reference

## Context

Mario merged `src/quad_project/robot/soft_reach.py` (`robot_2r_soft`, $d=2$, `exact_integral(2) -> None`) and `scripts/run_robot_mc.py`, which computes a reference value via `tensor_gauss(f, 2, 400)` and writes `results/robot_monte_carlo.csv`. Pedro's Smolyak benchmarks currently cover only the three closed-form test integrands (`constant_one`, `smooth_product`, `genz_peak`).

## Framing

Decide whether to evaluate Smolyak on `robot_2r_soft`, what reference value to use in the absence of a closed-form integral, and what rules, levels, and CSV output path to use.

## Options considered

1. **A — Leave `robot_2r_soft` out of Smolyak**: assumes keeping Smolyak CSVs strictly on the three closed-form test integrands; consequence: fewer special cases in `notebooks/compare_methods.ipynb` and `report/tables.tex`, but the applied robot integral has only Monte Carlo data.
2. **B — Evaluate Smolyak on `robot_2r_soft` using `tensor_gauss(f, 2, 400)` as reference**: assumes accepting a grid-refinement-verified numerical reference ($|v_{400} - v_{200}| = 1.60 \times 10^{-15}$) for `error`; consequence: enables a real cross-method comparison on the applied problem (including localized peaks and negative weights in $d=2$), requiring `compare_methods.ipynb` to handle `exact_integral(2) = None`.

## Decision

**Option B — Evaluate Smolyak (`clenshaw_curtis` and `gauss`, `level` $k = 1..10$) on `robot_2r_soft` using Mario's verified reference `tensor_gauss(f, 2, 400)` and write the output to `results/robot_smolyak.csv`.**

## Rationale

We can ensure reliability of the reference value, and evaluating Smolyak on `robot_2r_soft` is an insightful way to apply the project beyond textbook examples.

## Checks raised

- Interaction with `D-20261201-pj-8790` (`notebooks/compare_methods.ipynb`): `robot_2r_soft` is not in `INTEGRANDS` and returns `exact_integral(2) = None`, so the comparison notebook must handle it explicitly (addressed in the next plotting decision).
- Rules (`[clenshaw_curtis, gauss]`), $d=2$ level range (`1..10`), and dedicated CSV path (`results/robot_smolyak.csv`) inherit existing precedents (`D-20261130-pj-a6fe`, `D-20261201-pj-4218`, and Mario's `results/robot_monte_carlo.csv`).

## Values

| Name | Value | Notes |
|------|-------|-------|
| robot_smolyak_enabled | true | Run Smolyak on `Robot2RSoftReach()` ($d=2$) |
| robot_smolyak_reference | tensor_gauss(f, 2, 400) | Matches `scripts/run_robot_mc.py`; verified $|v_{400} - v_{200}| = 1.60 \times 10^{-15}$ |
| robot_smolyak_rules | [clenshaw_curtis, gauss] | Inherited from `D-20261130-pj-a6fe` (`smolyak` and `smolyak_gauss`) |
| robot_smolyak_levels | 1..10 | Inherited from `D-20261201-pj-4218` for $d=2$ |
| robot_smolyak_csv | results/robot_smolyak.csv | Separate CSV parallel to `results/robot_monte_carlo.csv` |

## Expected behavior and validation

This choice would be an error if (1) the evaluation were not insightful or (2) the reference value were not reliable; both objections were verified before confirming.

## Consequences

- Build will add/run a Smolyak benchmark pass for `robot_2r_soft` writing `results/robot_smolyak.csv`.
- Decision 3 must specify how `notebooks/compare_methods.ipynb` handles `robot_2r_soft` alongside the three closed-form integrands.
