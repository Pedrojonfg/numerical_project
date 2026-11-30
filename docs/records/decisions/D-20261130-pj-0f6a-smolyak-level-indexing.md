---
id: D-20261130-pj-0f6a
title: "Smolyak 1-indexed accuracy level and combinatorial multi-index bounds"
date: 2026-11-30T15:55:10Z
author: pj
decided-by: pj
status: accepted
mode: own
domain: method & mathematical formulation
task: T-20261130-pj-ae80
concepts: [total-degree-simplex-truncation, smolyak-combinatorial-formula]
supersedes: []
relates: []
ai: options+critique
---
# Smolyak 1-indexed accuracy level and combinatorial multi-index bounds

## Context

In `src/quad_project/rules/smolyak.py`, `smolyak(f, d, level)` builds the sparse-grid operator $A_{d,k}$ on $[-1, 1]^d$. Literature uses two conventions for the level argument: a 0-indexed offset $q \ge 0$ (`|i|_1 <= d + q`, e.g. Edeling 2022) or a 1-indexed accuracy level $k \ge 1$ (`|i|_1 <= d + k - 1`, e.g. Heiss & Winschel 2006 §3.3 Eq. 12 and the existing `A_{d,k}` docstring in `smolyak.py`). Per `plan.md` (§0), Smolyak level indexing is autonomous to Pedro because the shared CSV contract (`docs/contracts.md` C2) records `n_nodes_or_samples` rather than `level`.

## Framing

Fix the minimum valid integer for `level`, the multi-index sum interval $|\mathbf{i}|_1 = \sum_{r=1}^d i_r$ (with $i_r \ge 1$), and the combinatorial coefficient $c(\mathbf{i})$ so code, unit tests, and report claims use one unambiguous indexing rule.

## Options considered

1. **0-indexed offset (`level` $= q \ge 0$)**: assumes `level` measures excess above $d$; consequence: multi-index sum bounds $\max(d, q+1) \le |\mathbf{i}|_1 \le d + q$, total-degree exactness $2q + 1$, and $A_{1,q} = V_{q+1}$.
2. **1-indexed accuracy level (`level` $= k \ge 1$)**: assumes `level` matches the 1D rule index in $d=1$ ($A_{1,k} = V_k$); consequence: multi-index sum bounds $\max(d, k) \le |\mathbf{i}|_1 \le d + k - 1$, margin $M = d + k - 1 - |\mathbf{i}|_1$, coefficient $c(\mathbf{i}) = (-1)^M \binom{d-1}{M}$, and total-degree polynomial exactness $2k - 1$ when each $V_i$ is exact to degree $2i - 1$.

## Decision

**Option B — 1-indexed accuracy level (`level` $= k \ge 1$)**

## Rationale

I see no reason to introduce another offset variable; it makes sense, but it adds more confusion than anything else. Using a 1-indexed accuracy level is straightforward and consistent with what I studied (even if studied on my own rather than in the course lectures themselves). (from the brief)

## Checks raised

- None raised

## Values

| Name | Value | Notes |
|------|-------|-------|
| smolyak_min_level | 1 | 1-indexed accuracy level k >= 1; level < 1 raises ValueError |
| smolyak_multi_index_sum_bounds | [max(d, level), d + level - 1] | Inclusive bounds for sum(i) with i_r >= 1; combinatorial margin M = d + level - 1 - sum(i) |

## Expected behavior and validation

Here we are deciding on conventions, which is somewhat arbitrary and has no simple mathematical falsification. The only falsification would be if practice always used q and our convention turned out to be confusing, which is not the case.

## Consequences

- `smolyak(f, d, level)` and helpers validate `d >= 1` and `level >= 1` (raising `ValueError` otherwise).
- For $d = 1$, $A_{1,k}$ reduces directly to $V_k$.
- Report Section 4 and oral Q&A cards state the combinatorial sum over $\max(d, k) \le |\mathbf{i}|_1 \le d + k - 1$ and total-degree exactness $2k - 1$.
