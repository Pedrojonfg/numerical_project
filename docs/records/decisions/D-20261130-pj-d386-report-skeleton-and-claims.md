---
id: D-20261130-pj-d386
title: "LaTeX report skeleton and staged drafting of Pedro's report sections"
date: 2026-11-30T17:54:26Z
author: pj
decided-by: pj
status: accepted
mode: own
domain: report & oral claims
task: T-20261130-pj-ae80
concepts: [total-degree-simplex-truncation, negative-weights-conditioning, mixed-derivative-smoothness-regimes]
supersedes: []
relates: [D-20261130-pj-0f6a, D-20261130-pj-a6fe, D-20261130-pj-1c39, D-20261130-pj-dc4f]
ai: none
---
# LaTeX report skeleton and staged drafting of Pedro's report sections

## Context

`report/README.md` assigns the Turnitin report skeleton (8 sections) to Pedro so each teammate can contribute their section via PR, with Pedro authoring Section 1 (Motivation & problem), Section 4 (Sparse grids / Smolyak), and Section 7 (Conclusions & when to use which method).

## Framing

Fix the document format for `report/` and stage the writing of Pedro's sections so that each section is written only when the empirical data it references actually exists.

## Options considered

1. **Markdown report with immediate drafting of Sections 1 and 4**: assumes writing `report/report.md` and drafting Sections 1 and 4 before running benchmarks; consequence: does not provide a LaTeX document and drafts Section 4 before Pedro's own CSV benchmarks are run.
2. **LaTeX skeleton (`report/main.tex`) now, Section 4 after Pedro's benchmark runs complete, and Sections 1 and 7 deferred until all team CSVs exist**: assumes creating the 8-section LaTeX skeleton first, writing Section 4 once `results/smolyak.csv` and `results/smolyak_gauss.csv` are generated, and deferring Sections 1 and 7 until teammates' CSVs land; consequence: unblocks teammates with the LaTeX structure immediately while grounding Section 4 in Pedro's real runs and Sections 1 & 7 in the full tournament results.

## Decision

**Option B — Create the LaTeX skeleton (`report/main.tex`) with the 8 sections from `report/README.md`, write Section 4 once Pedro's Smolyak runs are completed, and defer Sections 1 and 7 until the full team CSVs exist**

## Rationale

LaTeX skeleton (`report/main.tex`), Section 4 drafted once my own Smolyak runs are completed, and Sections 1 and 7 written once the team CSVs are available.

## Checks raised

- Deferring Sections 1 and 7 blocks only the final prose completion of `report/main.tex`, while allowing the LaTeX skeleton and Section 4 (once `results/smolyak.csv` and `results/smolyak_gauss.csv` are generated in Step 1) to be built now.

## Values

| Name | Value | Notes |
|------|-------|-------|
| report_skeleton_path | report/main.tex | LaTeX report skeleton with the 8 sections from report/README.md |
| report_section_4_timing | after_smolyak_runs | Draft Section 4 (Sparse grids / Smolyak) right after generating results/smolyak.csv and results/smolyak_gauss.csv |
| report_sections_1_and_7_content | deferred — write after full team CSVs are available in results/ | Blocks only final completion of Sections 1 and 7 |

## Expected behavior and validation

Using LaTeX (`report/main.tex`) would only require adjustment if teammates cannot edit `.tex` files for their PRs, while staging Section 4 after Smolyak runs and Sections 1 & 7 after team CSVs guarantees no claims are written before their supporting data exists.

## Consequences

- Step 1 of Build creates `report/main.tex` with all 8 sections and fills Section 4 once `results/smolyak.csv` and `results/smolyak_gauss.csv` are generated.
- Sections 1 and 7 remain clearly marked placeholders in `report/main.tex` until teammates' CSVs land.
