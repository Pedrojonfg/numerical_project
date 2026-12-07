---
id: D-20261130-pj-e4e3
title: "Floating-point node deduplication, zero-weight pruning, and unique-node cost accounting"
date: 2026-11-30T16:27:26Z
author: pj
decided-by: pj
status: accepted
mode: own
domain: method & mathematical formulation
task: T-20261130-pj-ae80
concepts: [floating-point-node-deduplication, negative-weights-conditioning, fair-tournament-accounting]
supersedes: []
relates: [D-20261130-pj-0f6a, D-20261130-pj-a6fe]
ai: options+critique
---
# Floating-point node deduplication, zero-weight pruning, and unique-node cost accounting

## Context

In Smolyak's combinatorial formula (`per D-20261130-pj-0f6a`), distinct tensor-product blocks $V_{i_1} \otimes \dots \otimes V_{i_d}$ share geometric points (especially under nested Clenshaw–Curtis rules `per D-20261130-pj-a6fe`, or at $x=0$ in odd Gauss–Legendre rules). In `float64`, identical theoretical coordinates computed at different levels (e.g. $0.0$ vs. $\cos(\pi/2) = 6.123 \times 10^{-17}$) can differ at $\sim 10^{-16}$, and net accumulated node weights can cancel to zero. Furthermore, Contract C2 (`docs/contracts.md`) requires reporting `n_nodes_or_samples` in result CSVs.

## Framing

Establish how combinatorial coefficients and node weights are accumulated across blocks, how floating-point coordinates are keyed for deduplication without losing precision, when near-zero net weights are pruned, and what exact quantity is reported in `n_nodes_or_samples`.

## Options considered

1. **Block-by-block evaluation without deduplication**: assumes evaluating `f` separately on each tensor block in the combinatorial sum; consequence: re-evaluates shared coordinates multiple times and inflates `n_nodes_or_samples`.
2. **Pre-merge unique nodes (`decimals=12`, zero-snap `1e-15`) and prune zero net weights (`eps_w=1e-14`)**: assumes exact integer combinatorial coefficients $c(\mathbf{i})$, dictionary deduplication keyed by coordinates rounded to 12 decimals (retaining unrounded `float64` coordinates with $|x_r| < 10^{-15}$ snapped to `0.0`), pruning merged nodes with $|W(\mathbf{x})| \le 10^{-14}$, and one vectorized call `f(unique_nodes)`; consequence: `n_nodes_or_samples = len(unique_nodes)` counts actual unique function evaluations.

## Decision

**Option B — Pre-merge unique nodes (`decimals=12`, zero-snap `1e-15`) and prune zero net weights (`eps_w=1e-14`) before evaluating `f`, reporting unique non-zero-weight nodes in `n_nodes_or_samples`**

## Rationale

First we compute exact integer combinatorial coefficients and accumulate the final weight of each unique node without evaluating f, and only then evaluate f at the surviving nodes (which makes the most sense). Using decimals=12 is safe based on the node-spacing check, and reporting unique non-zero-weight nodes in n_nodes_or_samples is methodologically best because we are comparing computational evaluation cost, which is Smolyak's core advantage.

## Checks raised

- AI empirical spacing check across Clenshaw–Curtis ($m \le 129$, $i \le 8$) and Gauss–Legendre ($i \le 8$) showed minimum distance between distinct 1D nodes is $\ge 3.01 \times 10^{-4}$ while floating-point representations of identical nodes (e.g. $0.0$ vs. $\cos(\pi/2) = 6.12 \times 10^{-17}$) differ by $\le 10^{-16}$, placing `decimals=12` ($10^{-12}$) inside an 8-order-of-magnitude safety window → adopted by pj.

## Values

| Name | Value | Notes |
|------|-------|-------|
| smolyak_node_round_decimals | 12 | Decimal places used for coordinate tuple deduplication key |
| smolyak_coord_zero_snap | 1e-15 | Snap coordinate values with abs(x) < 1e-15 to 0.0 |
| smolyak_weight_prune_tol | 1e-14 | Drop merged nodes with abs(W) <= 1e-14 before calling f |
| smolyak_csv_node_count_metric | unique_nonzero_weight_nodes | n_nodes_or_samples equals len(unique_nodes) evaluated by f |

## Expected behavior and validation

The genuinely falsifiable choice here is reporting unique non-zero-weight nodes: methodologically it is the right metric for computational cost, though it would be invalidated if teammates (Kai and Mario) used a different convention for `n_nodes_or_samples` in their CSVs.

## Consequences

- `f` is called exactly once per quadrature run on a single `(N, d)` batch array of unique nodes with $|W(\mathbf{x})| > 10^{-14}$.
- `n_nodes_or_samples` in CSV outputs equals `N = len(unique_nodes)`.
