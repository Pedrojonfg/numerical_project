---
id: D-20261130-pj-a6fe
title: "Nested Clenshaw-Curtis default 1D basis with Gauss-Legendre secondary comparison rule"
date: 2026-11-30T16:01:23Z
author: pj
decided-by: pj
status: accepted
mode: own
domain: method & mathematical formulation
task: T-20261130-pj-ae80
concepts: [1d-gauss-exactness, nested-vs-non-nested-1d-rules]
supersedes: []
relates: [D-20261130-pj-0f6a]
ai: options+critique
---
# Nested Clenshaw-Curtis default 1D basis with Gauss-Legendre secondary comparison rule

## Context

Per `docs/contracts.md` C1, the choice of nested vs. non-nested 1D quadrature basis inside `src/quad_project/rules/smolyak.py` is autonomous to Pedro, and `research/proposals/01-multidimensional-quadrature-robot-workspace.md` (§4) lists nested vs. non-nested 1D rules as an oral defense topic for Pedro. Kai provides `gauss_legendre_nodes_weights(n)` in `src/quad_project/rules/gauss1d.py`.

## Framing

Choose the 1D quadrature sequence $\{V_i\}_{i \ge 1}$ and node growth schedule $m(i)$ on $[-1, 1]$ to balance node reuse across Smolyak levels, closed-form maintainability in Python/NumPy, and direct comparability against Kai's tensor-product Gauss–Legendre rule.

## Options considered

1. **Non-nested Gauss–Legendre only ($m(i) = i$)**: assumes reuse of `gauss_legendre_nodes_weights(i)`; consequence: optimal 1D polynomial exactness $2i-1$ per node, but 1D node sets only share $x=0$ at odd levels.
2. **Nested Clenshaw–Curtis only ($m(1)=1$, $m(i)=2^{i-1}+1$ for $i \ge 2$)**: assumes Chebyshev extrema $x_j = \cos(j\pi/(m-1))$; consequence: strict nesting $X_1 \subset X_2 \subset \cdots$ so negative-coefficient blocks add zero new nodes, and closed-form weights in NumPy.
3. **Configurable `rule` supporting both Clenshaw–Curtis (default) and Gauss–Legendre**: assumes `rule="clenshaw_curtis"` as the primary default and `rule="gauss"` as an option calling `gauss_legendre_nodes_weights(i)`; consequence: primary tournament runs use nested Clenshaw–Curtis while allowing a controlled same-basis comparison against Kai's tensor Gauss rule.
4. **Pre-tabulated Kronrod–Patterson**: assumes hardcoded lookup tables of Patterson nodes and weights; consequence: fewer nodes at high levels, but restricted to tabulated levels.

## Decision

**Option C — Configurable `rule` supporting both nested Clenshaw–Curtis (`"clenshaw_curtis"`, default) and non-nested Gauss–Legendre (`"gauss"`), with Kronrod–Patterson left as a non-core stretch**

## Rationale

The main/default rule for Smolyak will be Clenshaw–Curtis because nested methods are optimal for Smolyak (they notably reduce the number of evaluations), so it should be the primary metric in any comparison. Gauss–Legendre is implemented for an 'on equal footing' comparison against Kai's tensor product. Kronrod–Patterson remains a stretch goal: not definitively discarded, but left for later as a curiosity-driven investigation that could enter peripherally rather than as the core of the project.

## Checks raised

- Empirical check across $d \in \{2, 3, 5, 10\}$ and $k \in \{1, 2, 3, 4\}$ showed that Clenshaw–Curtis ($m(1)=1, m(i)=2^{i-1}+1$) and Gauss–Legendre ($m(i)=i$) yield the exact same number of unique nodes up to $k=4$, while on `genz_peak` ($a=5, u=0$) Clenshaw–Curtis reduces error by $>25\times$ at the same node count because every nested level includes the origin peak $x=0$ → confirmed choice.

## Values

| Name | Value | Notes |
|------|-------|-------|
| smolyak_default_1d_rule | clenshaw_curtis | Nested Clenshaw-Curtis on [-1,1] with m(1)=1 (x=0, w=2) and m(i)=2^(i-1)+1 for i>=2 |
| smolyak_supported_1d_rules | [clenshaw_curtis, gauss] | "gauss" uses m(i)=i via gauss_legendre_nodes_weights(i) from rules/gauss1d.py |

## Expected behavior and validation

I believe this decision is balanced and fair; I do not see clear reopening criteria beyond exploring the Kronrod–Patterson stretch goal.

## Consequences

- `smolyak` and node/weight generators default to `rule="clenshaw_curtis"` and also accept `rule="gauss"`.
- Passing an unknown rule name raises `ValueError`.
- Kronrod–Patterson is not part of the required core build, avoiding hardcoded table dependencies unless revisited as an optional stretch.
