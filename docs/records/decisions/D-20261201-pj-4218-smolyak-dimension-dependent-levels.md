---
id: D-20261201-pj-4218
title: "Dimension-dependent Smolyak level schedule instead of adding extra integrands"
date: 2026-12-01T13:56:02Z
author: pj
decided-by: pj
status: accepted
mode: own
domain: evaluation & experiments
task: T-20261130-pj-ae80
concepts: [mixed-derivative-smoothness-regimes, fair-tournament-accounting]
supersedes: [D-20261130-pj-1c39]
relates: [D-20261130-pj-0f6a, D-20261130-pj-a6fe, D-20261130-pj-e4e3, D-20261130-pj-4305]
ai: options+critique
---
# Dimension-dependent Smolyak level schedule instead of adding extra integrands

## Context

Inspecting `results/smolyak.csv` and `results/smolyak_gauss.csv` from `D-20261130-pj-1c39` ($k \in \{1..6\}$ for all $d$) showed that `constant_one` and `smooth_product` are exact to machine precision from $k = 1$ (for $d \le 10$), while `genz_peak` ($a = 5, u = 0$) is sharply peaked and had not yet entered its asymptotic convergence regime by $k = 6$ in low dimensions ($d = 2, 3$). An empirical probe showed that extending `level` to $k = 10$ in $d = 2$ ($3\,329$ nodes, $0.01\,\text{s}$) drops `genz_peak` error to $6.02 \times 10^{-9}$, and extending to $k = 12$ in $d = 3$ ($72\,705$ nodes, $0.52\,\text{s}$) drops error to $2.03 \times 10^{-4}$.

## Framing

Decide whether to add an extra smooth non-polynomial integrand or to keep the 3 core shared integrands (`constant_one`, `smooth_product`, `genz_peak`) and extend the per-dimension `level` sweep `k(d)` so `genz_peak` convergence is captured where it is computationally inexpensive.

## Options considered

1. **Add an extra smooth non-polynomial integrand (per `plan.md` L4) while keeping $k = 1..6$**: assumes expanding the shared integrand set via PR; consequence: adds another benchmark function rather than resolving `genz_peak` at higher `level`.
2. **Keep the 3 core integrands and extend `level` per dimension `d` (`d=2: 1..10`, `d=3: 1..12`, `d=4: 1..10`, `d=5: 1..9`, `d in {6,8,10,15,20}: 1..6`)**: assumes investing higher `level` values in low dimensions where Smolyak runs in $< 1\,\text{s}$ while keeping $k = 1..6$ in $d \ge 6$; consequence: captures full exponential convergence on `genz_peak` in $d = 2, 3$ without adding new integrands.

## Decision

**Option B — Keep the 3 core shared integrands (`constant_one`, `smooth_product`, `genz_peak`) and use a dimension-dependent `level` schedule (`d=2: 1..10`, `d=3: 1..12`, `d=4: 1..10`, `d=5: 1..9`, `d in {6,8,10,15,20}: 1..6`)**

## Rationale

The optimal measure is not to add more integrands, but to change the `k` (`level`) values evaluated (potentially even `d`, but mainly `k`). The decision to adjust `k` rather than add another integrand is mine; the exact per-dimension ranges proposed from the empirical probe look right.

## Checks raised

- Empirical probe in $d = 2, 3, 4, 5$ verified that `d=2` up to `k=10` ($0.01\,\text{s}$, err $6.02 \times 10^{-9}$) and `d=3` up to `k=12` ($0.52\,\text{s}$, err $2.03 \times 10^{-4}$) run in under a second while exposing `genz_peak` convergence → approved by pj.

## Values

| Name | Value | Notes |
|------|-------|-------|
| smolyak_benchmark_dimensions | [2, 3, 4, 5, 6, 8, 10, 15, 20] | Retained from D-20261130-pj-1c39 |
| smolyak_benchmark_levels | {2: 1..10, 3: 1..12, 4: 1..10, 5: 1..9, 6: 1..6, 8: 1..6, 10: 1..6, 15: 1..6, 20: 1..6} | Supersedes uniform [1..6] in D-20261130-pj-1c39 |
| smolyak_core_integrands | [constant_one, smooth_product, genz_peak] | Retained from D-20261130-pj-1c39; no extra integrands added |
| smolyak_primary_csv | results/smolyak.csv | Retained from D-20261130-pj-1c39 (method="smolyak") |
| smolyak_secondary_csv | results/smolyak_gauss.csv | Retained from D-20261130-pj-1c39 (method="smolyak_gauss") |

## Expected behavior and validation

Extending `k` in $d = 2..5$ should reveal the convergence curve on `genz_peak` without needing extra integrands; if teammates' dimensions or regimes require additional levels later, the schedule is trivial to adjust and re-run.

## Consequences

- Update `SMOLYAK_BENCHMARK_LEVELS` in `src/quad_project/rules/smolyak.py` (citing `# per D-20261201-pj-4218`), regenerate `results/smolyak.csv` and `results/smolyak_gauss.csv`, and update Table 1 in `report/main.tex` with the new high-`k` rows for $d = 2, 3$.
