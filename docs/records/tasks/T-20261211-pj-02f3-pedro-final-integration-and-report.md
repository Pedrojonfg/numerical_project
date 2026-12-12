---
id: T-20261211-pj-02f3
title: "Pedro's final integration, robot_2r_soft evaluation, comparison update, and report completion"
kind: task
owner: pj
branch: scope/final-integration
created: 2026-12-11T15:38:11Z
stage: done
relates: [T-20261130-pj-ae80, D-20261130-pj-d386, D-20261201-pj-8790]
---
# Pedro's final integration, robot_2r_soft evaluation, comparison update, and report completion

## Goal

Complete Pedro's remaining deliverables now that teammates' PRs (#2, #5–#9) have landed on `main`:
1. Regenerate all team CSVs locally (`tensor`, `monte_carlo`, `smolyak`, `smolyak_gauss`, and `robot_2r_soft`) and re-run `notebooks/compare_methods.ipynb` with the full tournament dataset.
2. Decide whether and how to evaluate Smolyak (and Tensor) on Mario's `robot_2r_soft` integrand (`exact_integral(2) -> None`).
3. Un-defer and complete Pedro's remaining sections in `report/main.tex`: Abstract, Section 1 (Motivation and Problem Statement), and Section 7 (Conclusions and Method Recommendations), plus align with `report/tables.tex`.
4. Decide explicitly on optional `~` overflow items (`plan.md` §5) before the 2026-12-16 delivery deadline.

## Triage

- Own/advise parts:
  - `evaluation & experiments` (`own`): whether/how to run Smolyak on `robot_2r_soft`, reference value strategy when `exact_integral` is `None`, and any updates to `notebooks/compare_methods.ipynb` figures/metrics.
  - `report & oral claims` (`own`): framing and claims in Abstract, Section 1, and Section 7 (`report_sections_1_and_7_content` currently deferred in `D-20261130-pj-d386`), plus optional `~` cut decisions (`plan.md` §5).
  - `architecture & plotting` (`own` per `people/pj.md`): figure inclusion / export from `compare_methods.ipynb` into `report/main.tex`.
- Plumbing:
  - Running existing team CSV generation scripts (`tensor_experiments.py`, `scripts/run_mc.py`, `scripts/run_robot_mc.py`, `smolyak.py`).
  - Fixing the LaTeX underscore typo on line 194 of `report/main.tex` (`scripts/make_tables.py` -> `scripts/make\_tables.py`) if approved.

## Pending checkpoint

None.

## Orientation

- Concepts:
  - `csv-reproducibility-and-schema-alignment` (`prerequisite`) — `docs/contracts.md` C2, `src/quad_project/results_io.py`
  - `robot-2r-soft-reachability-integral` (`core`) — `src/quad_project/robot/soft_reach.py`, `docs/contracts.md` C3
  - `reference-error-without-closed-form` (`hazard`) — `src/quad_project/robot/soft_reach.py`
  - `regime-based-method-recommendations` (`core`) — `report/main.tex`, `D-20261130-pj-d386`, `D-20261201-pj-8790`
  - `cross-method-metric-consistency` (`hazard`) — `notebooks/compare_methods.ipynb`, `scripts/make_tables.py`, `report/main.tex`
  - `scope-cut-and-overflow-tradeoffs` (`core`) — `plan.md` §5, `docs/owners/pedro.md`
- Decisions surfaced:
  1. Smolyak on `robot_2r_soft` and reference value (`own`)
  2. Optional `~` overflow items (`plan.md` §5) (`own`)
  3. Comparison figures and integration into `report/main.tex` (`own`)
  4. Abstract, Section 1, and Section 7 content (`own`, supersedes deferred value in `D-20261130-pj-d386`)

## Decisions

- D-20261211-pj-4afa — Evaluate Smolyak on robot_2r_soft using verified 2D tensor Gauss reference
- D-20261211-pj-4800 — Cut non-core optional extras and add unit-ball discontinuous failure-case experiment
- D-20261211-pj-0372 — Dedicated notebook figures for robot and discontinuous experiments, PNG export to report/figures/, and M1 error metric convention
- D-20261211-pj-cd69 — Draft Abstract, Section 1, and Section 7 with a dimension-by-regularity decision matrix and embed all 6 comparison figures

## Auto decisions

| Choice | Reason |
|--------|--------|
| Run existing team CSV generators (`tensor_experiments.py`, `scripts/run_mc.py`, `scripts/run_robot_mc.py`) | Plumbing: already merged on `main` and required to populate `results/*.csv` |
| Fix unescaped underscore on `report/main.tex` line 194 (`make_tables.py` -> `make\_tables.py`) | Engineering hygiene: unblocks `/usr/bin/pdflatex` compilation |
| Run `pytest` and two-pass `/usr/bin/pdflatex` verification | Engineering hygiene: standard repo verification |

## Fog

- Currently on `main` branch after `git pull`; decide whether to cut a feature branch (e.g. `scope/final-integration`) before committing changes.
- `report/main.tex` line 194 (from PR #9) has an unescaped underscore in `\texttt{scripts/make_tables.py}` that stops `/usr/bin/pdflatex`.

## Out of scope

- Authoring Mario's report Sections 3 & 5 or Mario's slide deck (unless Pedro explicitly absorbs overflow under `plan.md` L13).

## Build

- Step 1 approved and completed (2026-12-11):
  - Generated teammates' CSVs locally: `results/tensor_gauss.csv` (387 rows), `results/monte_carlo.csv` (600 rows), `results/robot_monte_carlo.csv` (120 rows).
  - `scripts/run_robot_smolyak.py`: implemented `D-20261211-pj-4afa` (`smolyak` + `smolyak_gauss`, `level=1..10`, `tensor_gauss(f, 2, 400)` ref) → generated `results/robot_smolyak.csv` (20 rows).
  - `scripts/run_discontinuous.py`: implemented `D-20261211-pj-4800` (`UnitBallIndicator`, $d \in \{2, 5\}$, all 4 methods) → generated `results/discontinuous.csv` (133 rows).
  - `notebooks/compare_methods.ipynb`: implemented `D-20261211-pj-0372` (core filter on Figs 1–4, dedicated Fig 5 `robot_2r_comparison` & Fig 6 `discontinuous_unit_ball`, M1 convention, exported all 6 PNGs to `report/figures/`) and executed all cells cleanly (1,686 raw rows).
  - `report/main.tex` line 194: fixed unescaped underscore (`scripts/make\_tables.py`), verified two-pass `/usr/bin/pdflatex` OK.
  - `tests/test_final_experiments.py`: added 3 unit tests for `UnitBallIndicator`, `run_robot_smolyak`, and `run_discontinuous_experiment`; full suite `146 passed in 2.45s`.
- Step 2 approved and completed (2026-12-11):
  - `report/main.tex`: drafted Abstract, Section 1 (Motivation and Problem Statement), Section 6.1 (Cross-Method Visual Comparison with M1 metric note), and Section 7 (Conclusions and Method Recommendations with 2-axis dimension × regularity decision matrix), and embedded all 6 figures from `report/figures/` (`per D-20261211-pj-0372`, `D-20261211-pj-cd69`).
  - Updated superseded citation on `report/main.tex` line 148 (`D-20261130-pj-d386` -> `D-20261211-pj-cd69`).
  - Verified two-pass `/usr/bin/pdflatex` (11 pages, 0 errors, 0 undefined references on pass 2) and `pytest -q` (`146 passed in 3.91s`).

## Audit

clean (2026-12-11) — zero unrecorded `own` choices, zero `--unbuilt` decisions for `T-20261211-pj-02f3`, zero superseded citations, `flow.py check` reports `ok — 17 records, no problems`, canonical glossary method names (`smolyak`, `smolyak_gauss`) used everywhere in CSVs/code (`smolyak_cc_vs_gauss` is the recorded figure ID from `D-20261201-pj-8790`, not a method alias), and teammates' tracked files (`report/tables.tex`, `results/figures/tensor_*.png`) left unmodified.

## Detours
