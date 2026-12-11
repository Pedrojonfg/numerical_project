---
id: D-20261211-pj-cd69
title: "Draft Abstract, Section 1, and Section 7 with a dimension-by-regularity decision matrix and embed all 6 comparison figures"
date: 2026-12-11T17:04:45Z
author: pj
decided-by: pj
status: accepted
mode: own
domain: report & oral claims
task: T-20261211-pj-02f3
concepts: [regime-based-method-recommendations, cross-method-metric-consistency]
supersedes: [D-20261130-pj-d386]
relates: [D-20261201-pj-8790, D-20261211-pj-4afa, D-20261211-pj-4800, D-20261211-pj-0372]
ai: options+critique
---
# Draft Abstract, Section 1, and Section 7 with a dimension-by-regularity decision matrix and embed all 6 comparison figures

## Context

`D-20261130-pj-d386` deferred `report_sections_1_and_7_content` (and the Abstract) until full team CSVs were available in `results/`. Step 1 of `T-20261211-pj-02f3` generated all team CSVs (1,686 rows across `tensor`, `monte_carlo`, `smolyak`, and `smolyak_gauss`, including `robot_2r_soft` and `unit_ball_indicator`) and exported all 6 figures to `report/figures/`.

## Framing

Un-defer `report_sections_1_and_7_content`, choose the presentation format for the practical method recommendations in Section 7, and decide whether to draft the Abstract now alongside Sections 1 and 7 and embed the 6 exported figures in `report/main.tex`.

## Options considered

1. **Section 7 format — A (prose by method) vs. B (2-axis dimension × regularity decision table + concise synthesis)**: A reads linearly as an essay; B directly summarizes comparative insights across regimes (smooth separable, smooth peaked / large mixed derivatives, discontinuous) × dimensions ($d \le 4$, $d=5..10$, $d \ge 15$).
2. **Drafting timing — T1 (draft Abstract + Section 1 + Section 7 now and embed all 6 figures) vs. T2 (draft Sections 1 & 7 now, defer Abstract until Mario finishes Sections 3 & 5)**: T1 completes Pedro's entire report scope immediately with real CSV data (minor Abstract edits later if needed); T2 leaves a cover-page placeholder open.

## Decision

**Option B + T1 — Draft the Abstract, Section 1 (Motivation and Problem Statement), and Section 7 (Conclusions and Method Recommendations, featuring a 2-axis dimension × regularity decision matrix grounded in the empirical CSVs) now in `report/main.tex`, and embed all 6 exported figures from `report/figures/`.**

## Rationale

For Section 7, a decision matrix fits better because the goal is to provide comparative insights and practical guidance rather than long literary prose. For timing, drafting everything now is logistically cleaner — if anything needs minor adjustment once Mario pastes Sections 3 and 5, it can be updated easily.

## Checks raised

- While the table format and drafting timing are stylistic/logistical choices, every regime claim inside the Section 7 matrix must stay strictly faithful to the empirical CSVs (e.g., `smolyak` reaches machine precision on `smooth_product` up to $d=20$, but oscillates/diverges on `genz_peak` for $d \ge 5$ and `unit_ball_indicator` at $d=5$ due to large mixed derivatives / discontinuities and negative weights).
- Notice `report/main.tex` line 48 (`Section 4`) previously cited `D-20261130-pj-d386` — update that comment to cite `D-20261211-pj-cd69` so `flow.py check` reports zero superseded citations.

## Values

| Name | Value | Notes |
|------|-------|-------|
| report_skeleton_path | report/main.tex | Retained from `D-20261130-pj-d386` |
| report_section_4_timing | after_smolyak_runs | Retained from `D-20261130-pj-d386` (already completed) |
| report_sections_1_and_7_content | drafted_with_2axis_regime_matrix_and_abstract | Resolves previously deferred value in `D-20261130-pj-d386`; includes Abstract, Section 1, and Section 7 with dimension × regularity table |
| report_figure_placement | S4:smolyak_cc_vs_gauss; S6:convergence_walltime_breakeven_robot_discontinuous | Embed all 6 PNGs from `report/figures/` in Sections 4 and 6, referenced from Section 7 |

## Expected behavior and validation

Both the decision-table format and drafting now are stylistic/logistical preferences rather than empirically falsifiable hypotheses; if any detail in Mario's upcoming Sections 3 or 5 requires adjusting a sentence in the Abstract, it can be edited cleanly.

## Consequences

- `report_sections_1_and_7_content` is no longer deferred (`flow.py check` clean).
- Step 2 of Build will populate the Abstract, Section 1, Section 7, and figure inclusions in `report/main.tex`, leaving only Mario's Sections 3 and 5 as placeholders.
