---
id: D-20261130-pj-dc4f
title: "Comparison notebook CSV ingestion and deferral of visual design until CSVs exist"
date: 2026-11-30T17:38:46Z
author: pj
decided-by: pj
status: accepted
mode: own
domain: evaluation & experiments
task: T-20261130-pj-ae80
concepts: [fair-tournament-accounting, mixed-derivative-smoothness-regimes]
supersedes: []
relates: [D-20261130-pj-1c39]
ai: none
---
# Comparison notebook CSV ingestion and deferral of visual design until CSVs exist

## Context

`notebooks/compare_*.ipynb` aggregates benchmark results across `results/*.csv`. Currently `results/example_fake.csv` exists in the repository as a synthetic smoke fixture for early development (`README.md`), while real method CSVs (`results/smolyak.csv`, `results/smolyak_gauss.csv`, and teammates' `tensor` and `monte_carlo` CSVs) will be populated as runs complete.

## Framing

Decide which CSV files in `results/` are ingested by the comparison notebook now, while avoiding premature visualization and multi-seed aggregation choices before the real benchmark CSVs are generated and inspected.

## Options considered

1. **Load all `results/*.csv` including `example_fake.csv`**: assumes indiscriminately concatenating every CSV in `results/`; consequence: contaminates real benchmark plots with synthetic fixture rows.
2. **Load all `results/*.csv` except `example_fake.csv` (keeping `example_fake.csv` on disk), and defer multi-seed aggregation and chart layout until real CSVs exist**: assumes keeping `example_fake.csv` intact for development reference while excluding it from real comparison runs, and deferring plot design until data can be inspected; consequence: prevents premature chart decisions before seeing the empirical curves.

## Decision

**Option B — Load all `results/*.csv` excluding `results/example_fake.csv` (without deleting `example_fake.csv`), and defer multi-seed aggregation and specific chart choices until the CSVs are generated**

## Rationale

Load all CSVs except `example_fake.csv` (which serves as a development guide and should not be deleted yet). Multi-seed representation and the exact set of comparison plots are deferred until the CSVs exist so those choices can be made on an informed basis.

## Checks raised

- Deferring `compare_multiseed_aggregation` and `compare_figure_set` blocks building `notebooks/compare_*.ipynb` until the CSVs are inspected, but does not block building `smolyak.py`, `tests/test_smolyak.py`, or generating `results/smolyak.csv` and `results/smolyak_gauss.csv` (`build-audit.md`).

## Values

| Name | Value | Notes |
|------|-------|-------|
| compare_csv_glob_exclude | results/example_fake.csv | Load all results/*.csv except example_fake.csv (do not delete example_fake.csv) |
| compare_multiseed_aggregation | deferred — decide after inspecting generated CSVs in results/ | Blocks only the comparison notebook build step |
| compare_figure_set | deferred — decide after inspecting generated CSVs in results/ | Blocks only the comparison notebook build step |

## Expected behavior and validation

Ingesting every `results/*.csv` except `example_fake.csv` would only misfire if someone dumped non-benchmark scratch CSVs into `results/`, while deferring the chart design ensures visualization choices respond to the actual numerical behavior in the generated CSVs.

## Consequences

- `results/example_fake.csv` remains untouched on disk.
- Stage 3 Build will execute in two steps: first build and verify `smolyak.py`, `tests/test_smolyak.py`, and generate `results/smolyak.csv` and `results/smolyak_gauss.csv`; then revisit and settle the deferred comparison notebook design with the real data in hand.
