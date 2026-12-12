"""Unit tests for Pedro's final experiment scripts (D-20261211-pj-4afa, D-20261211-pj-4800)."""

from __future__ import annotations

import math
from pathlib import Path

import numpy as np
import pytest

from quad_project.results_io import CSV_COLUMNS, load_results

import sys

SCRIPTS_DIR = Path(__file__).resolve().parents[1] / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from run_discontinuous import UnitBallIndicator, run_discontinuous_experiment  # noqa: E402
from run_robot_smolyak import run_robot_smolyak  # noqa: E402


def test_unit_ball_indicator_contract_and_exact_integral() -> None:
    f = UnitBallIndicator()
    assert f.name == "unit_ball_indicator"
    assert math.isclose(f.exact_integral(2), math.pi, rel_tol=1e-12)
    assert math.isclose(f.exact_integral(5), (8.0 / 15.0) * (math.pi**2), rel_tol=1e-12)

    pts = np.array([[0.0, 0.0], [1.0, 0.0], [0.9, 0.9]], dtype=np.float64)
    vals = f(pts)
    assert vals.shape == (3,)
    assert np.allclose(vals, [1.0, 1.0, 0.0])

    with pytest.raises(ValueError):
        f.exact_integral(0)


def test_run_robot_smolyak_writes_valid_c2_csv(tmp_path: Path) -> None:
    out_csv = tmp_path / "robot_smolyak.csv"
    rows = run_robot_smolyak(
        output_csv=out_csv,
        rules=("clenshaw_curtis", "gauss"),
        levels=(1, 2, 3),
        reference_n_per_dim=50,
    )
    assert len(rows) == 6
    df = load_results(out_csv)
    assert list(df.columns) == CSV_COLUMNS
    assert set(df["method"].unique()) == {"smolyak", "smolyak_gauss"}
    assert set(df["integrand"].unique()) == {"robot_2r_soft"}
    assert set(df["d"].unique()) == {2}
    assert (df["error"] >= 0).all()


def test_run_discontinuous_writes_valid_c2_csv(tmp_path: Path) -> None:
    out_csv = tmp_path / "discontinuous.csv"
    rows = run_discontinuous_experiment(output_csv=out_csv, dims=(2,))
    assert len(rows) > 0
    df = load_results(out_csv)
    assert list(df.columns) == CSV_COLUMNS
    assert set(df["method"].unique()) == {"tensor", "monte_carlo", "smolyak", "smolyak_gauss"}
    assert set(df["integrand"].unique()) == {"unit_ball_indicator"}
    assert set(df["d"].unique()) == {2}
    assert (df["error"] >= 0).all()
