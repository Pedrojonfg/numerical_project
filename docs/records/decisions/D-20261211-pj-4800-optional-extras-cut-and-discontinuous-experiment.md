---
id: D-20261211-pj-4800
title: "Cut non-core optional extras and add unit-ball discontinuous failure-case experiment"
date: 2026-12-11T16:35:53Z
author: pj
decided-by: pj
status: accepted
mode: own
domain: report & oral claims
task: T-20261211-pj-02f3
concepts: [scope-cut-and-overflow-tradeoffs]
supersedes: []
relates: [D-20261211-pj-4afa, D-20261201-pj-8790]
ai: options+critique
---
# Cut non-core optional extras and add unit-ball discontinuous failure-case experiment

## Context

`plan.md` §1 and §5 list optional `~` overflow items (arm animation, stratified MC / Sobol' QMC, discontinuous failure-case experiment, voxel/hard indicator workspace, 3R arm) that Pedro absorbs only if kept before the 2026-12-16 delivery deadline.

## Framing

Decide which optional `~` items (if any) strengthen the numerical-methods core of the project before the deadline, and specify the exact integrand and isolation boundary for any kept experiment.

## Options considered

1. **Cut all optional `~` items**: assumes keeping the project strictly on the 3 smooth test integrands + `robot_2r_soft`; consequence: minimum scope, discontinuous failure case remains a theoretical oral talking point only.
2. **Keep only the discontinuous failure-case experiment (`unit_ball_indicator`) and cut QMC/stratified MC + visual extras**: assumes adding one standalone script (`scripts/run_discontinuous.py`) testing $f(x) = \mathbf{1}_{\|x\|_2 \le 1}$ ($I(d) = \pi^{d/2}/\Gamma(d/2+1)$) on $d \in \{2, 5\}$ without touching Anita's `src/quad_project/integrands/`; consequence: empirically verifies the smoothness assumption of deterministic rules vs. MC without introducing a 4th method.
3. **Add Quasi-Monte Carlo (Sobol') / stratified MC (with or without discontinuous case)**: assumes implementing a 4th integration method; consequence: expands theory and oral defense surface significantly.

## Decision

**Option 2 — Cut QMC/stratified MC and all visual extras (animation, voxels, 3R); keep only a standalone discontinuous failure-case experiment using the unit-ball indicator $f(x) = \mathbf{1}_{\|x\|_2 \le 1}$ on $d \in \{2, 5\}$ written to `results/discontinuous.csv` via `scripts/run_discontinuous.py`.**

## Rationale

Presentation and visual polish (like animations) can wait for later or after the course; right now what matters is numerical methods. Quasi-Monte Carlo adds too much complexity and disperses the project, whereas a discontinuous experiment is easy to understand and directly supports the original three-method comparison. The unit-ball indicator provides a simple, reliable closed-form test case that supports the thesis.

## Checks raised

- Ownership boundary (`plan.md` L4 / L10): keep the discontinuous integrand in Pedro's standalone `scripts/run_discontinuous.py` writing `results/discontinuous.csv` rather than modifying Anita's `src/quad_project/integrands/registry.py`, so teammates' scripts and tests remain unaffected.

## Values

| Name | Value | Notes |
|------|-------|-------|
| optional_extras_cut | [arm_animation, stratified_mc, sobol_qmc, voxel_workspace, 3r_arm] | Explicitly cut per `plan.md` §5 |
| discontinuous_experiment_enabled | true | Standalone failure-case experiment testing smoothness assumption |
| discontinuous_integrand | unit_ball_indicator | $f(x) = \mathbf{1}_{\|x\|_2 \le 1}$ on $[-1,1]^d$, exact $I(d) = \pi^{d/2}/\Gamma(d/2+1)$ |
| discontinuous_dimensions | [2, 5] | Low and moderate dimension comparison across `tensor`, `monte_carlo`, `smolyak`, `smolyak_gauss` |
| discontinuous_script_path | scripts/run_discontinuous.py | Isolated from Anita's `src/quad_project/integrands/` hotspot |
| discontinuous_csv_path | results/discontinuous.csv | Follows Contract C2 CSV schema |

## Expected behavior and validation

Cutting the other extras is driven by time constraints and existing project breadth; adding the discontinuous experiment would be an error if it required excessive work or dispersed the core comparison, and both concerns were ruled out.

## Consequences

- Build will implement `scripts/run_discontinuous.py` generating `results/discontinuous.csv` across `tensor`, `monte_carlo`, `smolyak`, and `smolyak_gauss` on $d \in \{2, 5\}$.
- `notebooks/compare_methods.ipynb` (Decision 3) must account for `unit_ball_indicator` cleanly alongside the 3 core integrands and `robot_2r_soft`.
