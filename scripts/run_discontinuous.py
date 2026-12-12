"""Standalone discontinuous failure-case experiment (`unit_ball_indicator`).

Implements D-20261211-pj-4800: evaluates `tensor`, `monte_carlo`, `smolyak`,
and `smolyak_gauss` on the unit-ball indicator f(x) = 1_{||x||_2 <= 1} over
[-1, 1]^d for d in [2, 5] with exact closed-form integral
I(d) = pi^(d/2) / Gamma(d/2 + 1), writing Contract C2 rows to
`results/discontinuous.csv` without modifying `src/quad_project/integrands/`.
"""

from __future__ import annotations

from dataclasses import dataclass
import math
from pathlib import Path
import time
from typing import Dict, List, Sequence

import numpy as np

from quad_project.integrands.base import NamedIntegrand, _check_batch
from quad_project.results_io import append_results
from quad_project.rules.monte_carlo import monte_carlo
from quad_project.rules.smolyak import smolyak, smolyak_nodes_weights
from quad_project.rules.tensor import tensor_gauss
from quad_project.types import FloatArray, Result

ROOT = Path(__file__).resolve().parents[1]
OUTPUT_CSV = ROOT / "results" / "discontinuous.csv"  # per D-20261211-pj-4800
DISCONTINUOUS_DIMS: Sequence[int] = (2, 5)  # per D-20261211-pj-4800

# Budgets matching existing repo sweeps (approved in T-20261211-pj-02f3 Step 1 checkpoint)
TENSOR_N_PER_DIM: Dict[int, Sequence[int]] = {
    2: (2, 4, 6, 8, 10, 15, 20, 30),
    5: (2, 3, 4, 5, 6, 8, 10),
}
MC_N_SAMPLES: Sequence[int] = (100, 1000, 10000, 100000)
MC_SEEDS: Sequence[int] = tuple(range(10))
SMOLYAK_LEVELS_BY_DIM: Dict[int, Sequence[int]] = {
    2: tuple(range(1, 11)),  # per D-20261201-pj-4218
    5: tuple(range(1, 10)),  # per D-20261201-pj-4218
}


@dataclass
class UnitBallIndicator(NamedIntegrand):
    """Indicator of the Euclidean unit ball ||x||_2 <= 1 inside [-1, 1]^d."""

    name: str = "unit_ball_indicator"  # per D-20261211-pj-4800

    def __call__(self, x: FloatArray) -> FloatArray:
        x = _check_batch(x)
        r2 = np.sum(x * x, axis=1)
        return (r2 <= 1.0).astype(np.float64)

    def exact_integral(self, d: int) -> float:
        if d < 1:
            raise ValueError("dimension d must be >= 1")
        return float((math.pi ** (d / 2.0)) / math.gamma(d / 2.0 + 1.0))


def run_discontinuous_experiment(
    output_csv: Path = OUTPUT_CSV,
    dims: Sequence[int] = DISCONTINUOUS_DIMS,
) -> List[Result]:
    """Run all methods on `unit_ball_indicator` and write Contract C2 CSV."""
    integrand = UnitBallIndicator()
    rows: List[Result] = []

    for dim in dims:
        exact = integrand.exact_integral(dim)

        # Tensor-product Gauss-Legendre
        for n_per_dim in TENSOR_N_PER_DIM[dim]:
            t0 = time.perf_counter()
            value = tensor_gauss(integrand, dim, n_per_dim)
            seconds = time.perf_counter() - t0
            rows.append(
                Result(
                    method="tensor",
                    integrand=integrand.name,
                    d=dim,
                    n_nodes_or_samples=int(n_per_dim**dim),
                    value=float(value),
                    error=float(abs(value - exact)),
                    seconds=float(seconds),
                    seed=None,
                )
            )

        # Plain Monte Carlo (multi-seed)
        for n_samples in MC_N_SAMPLES:
            for seed in MC_SEEDS:
                t0 = time.perf_counter()
                value = monte_carlo(integrand, dim, n_samples, seed=seed)
                seconds = time.perf_counter() - t0
                rows.append(
                    Result(
                        method="monte_carlo",
                        integrand=integrand.name,
                        d=dim,
                        n_nodes_or_samples=int(n_samples),
                        value=float(value),
                        error=float(abs(value - exact)),
                        seconds=float(seconds),
                        seed=int(seed),
                    )
                )

        # Smolyak (Clenshaw-Curtis and Gauss-Legendre)
        for rule, method in (("clenshaw_curtis", "smolyak"), ("gauss", "smolyak_gauss")):
            for level in SMOLYAK_LEVELS_BY_DIM[dim]:
                t0 = time.perf_counter()  # per D-20261130-pj-4305
                nodes, _ = smolyak_nodes_weights(dim, level, rule=rule)
                value = smolyak(integrand, dim, level, rule=rule)
                seconds = time.perf_counter() - t0
                rows.append(
                    Result(
                        method=method,
                        integrand=integrand.name,
                        d=dim,
                        n_nodes_or_samples=int(nodes.shape[0]),  # per D-20261130-pj-e4e3
                        value=float(value),
                        error=float(abs(value - exact)),
                        seconds=float(seconds),
                        seed=None,
                    )
                )

    if output_csv.exists():
        output_csv.unlink()
    append_results(output_csv, rows)
    return rows


def main() -> None:
    rows = run_discontinuous_experiment()
    print(f"Wrote {len(rows)} rows to {OUTPUT_CSV.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
