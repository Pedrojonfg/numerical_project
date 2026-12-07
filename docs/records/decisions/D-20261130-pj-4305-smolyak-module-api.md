---
id: D-20261130-pj-4305
title: "Three-function pipeline in smolyak.py separating combinatorial blocks, nodes/weights, and integral evaluation"
date: 2026-11-30T16:47:31Z
author: pj
decided-by: pj
status: accepted
mode: own
domain: architecture & plotting
task: T-20261130-pj-ae80
concepts: [smolyak-combinatorial-formula, fair-tournament-accounting]
supersedes: []
relates: [D-20261130-pj-0f6a, D-20261130-pj-a6fe, D-20261130-pj-e4e3]
ai: none
---
# Three-function pipeline in smolyak.py separating combinatorial blocks, nodes/weights, and integral evaluation

## Context

`src/quad_project/rules/smolyak.py` starts with the stub `smolyak(f: IntegrandFn, d: int, level: int) -> float`. Downstream tests and CSV generation (`quad_project.results_io`) require both the estimated integral `value` and `n_nodes_or_samples = len(weights)` (`per D-20261130-pj-e4e3`), while experiments compare two 1D basis rules (`"clenshaw_curtis"` and `"gauss"`, `per D-20261130-pj-a6fe`) that share the exact same combinatorial multi-index structure for any fixed `(d, level)`.

## Framing

Structure the public functions in `src/quad_project/rules/smolyak.py` to keep backward compatibility with `smolyak(f, d, level) -> float`, avoid recomputing the combinatorial multi-index layer when comparing 1D node distributions, expose `(nodes, weights)` for unit tests and CSV node counting, and account fairly for execution time (`seconds`).

## Options considered

1. **Single monolithic `smolyak(f, d, level, *, rule=...) -> float`**: assumes hiding multi-indices, nodes, and weights inside one function; consequence: callers cannot read `n_nodes_or_samples` for CSV logging or inspect weights in tests without duplicating work.
2. **Two-function split (`smolyak_nodes_weights` + `smolyak`)**: assumes computing combinatorial coefficients inside `smolyak_nodes_weights`; consequence: exposes `(nodes, weights)` for CSVs and tests, but recomputes combinatorial multi-indices when comparing `"clenshaw_curtis"` and `"gauss"`.
3. **Three-function pipeline (`smolyak_blocks` $\to$ `smolyak_nodes_weights` $\to$ `smolyak`)**: assumes isolating `(multi_index, coeff)` generation in `smolyak_blocks(d, level)`, building and deduplicating `(nodes, weights)` in `smolyak_nodes_weights(d, level, *, rule="clenshaw_curtis")`, and evaluating `float(np.dot(weights, f(nodes)))` in `smolyak(f, d, level, *, rule="clenshaw_curtis")`; consequence: combinatorial structure is reusable and directly testable while preserving the stub signature.

## Decision

**Option C — Three-function pipeline (`smolyak_blocks(d, level)` $\to$ `smolyak_nodes_weights(d, level, *, rule="clenshaw_curtis")` $\to$ `smolyak(f, d, level, *, rule="clenshaw_curtis") -> float`), accounting for the combinatorial step time in both rules' wall-clock timing**

## Rationale

Splitting into functions is more efficient and easier for CSV generation. Specifically, having 3 functions instead of 2 makes sense because the combinatorial coefficient is the same regardless of the 1D node distribution; when comparing Gauss and Clenshaw–Curtis repeatedly, computing the combinatorial numbers separately avoids duplicate work.

## Checks raised

- Separating `smolyak_blocks(d, level)` could skew the CSV `seconds` column if cached across calls without charging its runtime to each rule → addressed by pj in Expected behavior and validation (include combinatorial computation time in the reported runtime of both rules).

## Values

| Name | Value | Notes |
|------|-------|-------|
| smolyak_public_functions | [smolyak_blocks, smolyak_nodes_weights, smolyak] | Three-stage public pipeline in src/quad_project/rules/smolyak.py |
| smolyak_timing_includes_blocks | true | Wall-clock seconds in CSV includes smolyak_blocks + smolyak_nodes_weights + f(nodes) evaluation |

## Expected behavior and validation

As such, there is no assumption that makes this decision wrong, since in our non-adaptive Smolyak method the combinatorial coefficient does not depend on the node distribution. However, we must account for execution time properly: even if we compute the combinatorial step once, its time must be added to the execution time of both rules because it is a necessary step of the process.

## Consequences

- `smolyak_blocks(d, level)` returns the list of `(multi_index, coeff)` pairs for $\max(d, k) \le |\mathbf{i}|_1 \le d + k - 1$ with non-zero $c(\mathbf{i})$.
- `smolyak_nodes_weights(d, level, *, rule="clenshaw_curtis")` builds and deduplicates `(nodes, weights)` using `smolyak_blocks`.
- `smolyak(f, d, level, *, rule="clenshaw_curtis") -> float` evaluates `float(np.dot(weights, f(nodes)))`.
- When recording `seconds` for CSV benchmarks, the timer measures the combinatorial block generation time plus node/weight assembly and integrand evaluation for every method run.
