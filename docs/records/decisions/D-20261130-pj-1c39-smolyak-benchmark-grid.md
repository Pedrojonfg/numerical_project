---
id: D-20261130-pj-1c39
title: "Full dimension and level benchmark sweep (d=2..20, k=1..6) and separate smolyak vs smolyak_gauss CSV outputs"
date: 2026-11-30T17:30:13Z
author: pj
decided-by: pj
status: accepted
mode: own
domain: evaluation & experiments
task: T-20261130-pj-ae80
concepts: [mixed-derivative-smoothness-regimes, fair-tournament-accounting]
supersedes: []
relates: [D-20261130-pj-0f6a, D-20261130-pj-a6fe, D-20261130-pj-e4e3, D-20261130-pj-4305]
ai: none
---
# Full dimension and level benchmark sweep (d=2..20, k=1..6) and separate smolyak vs smolyak_gauss CSV outputs

## Context

Under Contract C2 (`docs/contracts.md`), each method owner writes benchmark rows to `results/*.csv` with columns `method, integrand, d, n_nodes_or_samples, value, error, seconds, seed`. Kai runs tensor-product Gauss for $d \in \{2, 3, 4, 5\}$ (`plan.md` §2), and Mario runs Monte Carlo across shared test integrands and high-$d$ curves. In `D-20261130-pj-a6fe`, Pedro selected nested Clenshaw–Curtis as the primary Smolyak rule and non-nested Gauss–Legendre as a secondary same-basis comparison rule.

## Framing

Choose the dimension grid $d$, level grid $k$ (`level`), integrand set, and CSV file/method naming so the experiments demonstrate where Smolyak outperforms tensor-product grids, where it begins to degrade in high dimension relative to Monte Carlo, and how Clenshaw–Curtis compares against Gauss–Legendre without confusing teammates who load `method="smolyak"`.

## Options considered

1. **Restricted low-dimensional sweep ($d \in \{2..5\}$ or capped $k$ at high $d$)**: assumes capping $k \le 4$ for $d \ge 10$ to keep runtime under a few seconds; consequence: misses higher-level data points in $d \in \{10, 15, 20\}$.
2. **Full uncapped grid $d \in \{2, 3, 4, 5, 6, 8, 10, 15, 20\} \times k \in \{1, 2, 3, 4, 5, 6\}$ on core integrands, saved to separate `results/smolyak.csv` (`method="smolyak"`) and `results/smolyak_gauss.csv` (`method="smolyak_gauss"`)**: assumes running the full grid offline once; consequence: covers all 4 of Kai's dimensions plus medium ($6, 8, 10$) and high ($15, 20$) dimensions across all 6 levels, while isolating the secondary Gauss–Legendre Smolyak runs in their own documented CSV file.

## Decision

**Option B — Run the full uncapped grid $d \in \{2, 3, 4, 5, 6, 8, 10, 15, 20\}$ and $k \in \{1, 2, 3, 4, 5, 6\}$ on the core shared integrands (`constant_one`, `smooth_product`, `genz_peak`), writing Clenshaw–Curtis to `results/smolyak.csv` (`method="smolyak"`) and Gauss–Legendre to `results/smolyak_gauss.csv` (`method="smolyak_gauss"`), with clear documentation for teammates**

## Rationale

From the error formulas of the three methods, Smolyak's ideal regime is roughly d between 3 and 10; therefore I will run Kai's 4 dimensions (2, 3, 4, 5) plus 6, 8, 10, 15, and 20 to have clear examples of both where Smolyak excels and where it begins to falter, and suggest Mario also include d=8, 10, 15, 20 for comparison. For k, running 1 through 6 without an artificial cap shows the progression across all dimensions (including genz_peak), and since the benchmark is generated once offline, extra compute time is acceptable. Additional integrands remain a stretch goal, not core. Keeping `smolyak` (Clenshaw–Curtis) and `smolyak_gauss` (Gauss–Legendre) as separate method identifiers documented for teammates avoids confusing their scripts.

## Checks raised

- Running $k = 6$ at $d \in \{15, 20\}$ involves up to $53\,130$ simplex blocks and $>10^5$ nodes, taking significantly longer than $k \le 4$ → pj confirmed running the full uncapped $k=1..6$ sweep since the benchmark is executed once offline.

## Values

| Name | Value | Notes |
|------|-------|-------|
| smolyak_benchmark_dimensions | [2, 3, 4, 5, 6, 8, 10, 15, 20] | Covers Kai's d=2..5, Smolyak sweet spot d=6..10, and high-d breakdown d=15,20 |
| smolyak_benchmark_levels | [1, 2, 3, 4, 5, 6] | Uncapped level sweep k=1..6 across all benchmark dimensions |
| smolyak_core_integrands | [constant_one, smooth_product, genz_peak] | Core registry integrands (plus robot_2r_soft when available); extra integrands are stretch |
| smolyak_primary_csv | results/smolyak.csv | CSV path for default Clenshaw-Curtis rule with method="smolyak" |
| smolyak_secondary_csv | results/smolyak_gauss.csv | CSV path for secondary Gauss-Legendre rule with method="smolyak_gauss" |

## Expected behavior and validation

The two potential falsifications are excessive offline runtime (already accepted since the sweep is run once) and dimension mismatch with teammates' grids (mitigated by covering every regime from d=2 to d=20, and trivial to re-run if Mario requests an additional dimension).

## Consequences

- `results/smolyak.csv` contains only `method="smolyak"` rows (Clenshaw–Curtis), so Anita's tables and Bhuvi's live demo see the standard 3-method tournament without change.
- `results/smolyak_gauss.csv` contains `method="smolyak_gauss"` rows for the nested-vs-non-nested comparison in Pedro's comparison notebook and report section.
