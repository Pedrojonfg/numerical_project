"""Run Smolyak sparse-grid quadrature on Mario's 2R soft-reachability integrand.

Implements D-20261211-pj-4afa: evaluates both `smolyak` (Clenshaw-Curtis) and
`smolyak_gauss` (Gauss-Legendre) across 1-indexed `level` k=1..10 in d=2
against the verified numerical reference `tensor_gauss(f, 2, 400)` and writes
Contract C2 rows to `results/robot_smolyak.csv`.
"""

from __future__ import annotations

from pathlib import Path
import time
from typing import List, Sequence

from quad_project.results_io import append_results
from quad_project.robot.soft_reach import Robot2RSoftReach
from quad_project.rules.smolyak import smolyak, smolyak_nodes_weights
from quad_project.rules.tensor import tensor_gauss
from quad_project.types import Result

ROOT = Path(__file__).resolve().parents[1]
OUTPUT_CSV = ROOT / "results" / "robot_smolyak.csv"  # per D-20261211-pj-4afa
REFERENCE_N_PER_DIM = 400  # per D-20261211-pj-4afa
ROBOT_SMOLYAK_RULES: Sequence[str] = ("clenshaw_curtis", "gauss")  # per D-20261211-pj-4afa
ROBOT_SMOLYAK_LEVELS: Sequence[int] = tuple(range(1, 11))  # per D-20261211-pj-4afa


def method_name_for_rule(rule: str) -> str:
    """Map 1D basis rule to canonical glossary CSV method name."""
    if rule == "clenshaw_curtis":
        return "smolyak"  # per D-20261130-pj-a6fe
    if rule == "gauss":
        return "smolyak_gauss"  # per D-20261130-pj-a6fe
    raise ValueError(f"Unsupported rule: {rule!r}")


def run_robot_smolyak(
    output_csv: Path = OUTPUT_CSV,
    rules: Sequence[str] = ROBOT_SMOLYAK_RULES,
    levels: Sequence[int] = ROBOT_SMOLYAK_LEVELS,
    reference_n_per_dim: int = REFERENCE_N_PER_DIM,
) -> List[Result]:
    """Run Smolyak rules on `robot_2r_soft` and write Contract C2 results CSV."""
    integrand = Robot2RSoftReach()
    dim = 2
    reference = tensor_gauss(integrand, dim, reference_n_per_dim)  # per D-20261211-pj-4afa

    rows: List[Result] = []
    for rule in rules:
        method = method_name_for_rule(rule)
        for level in levels:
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
                    error=float(abs(value - reference)),
                    seconds=float(seconds),
                    seed=None,
                )
            )

    if output_csv.exists():
        output_csv.unlink()
    append_results(output_csv, rows)
    return rows


def main() -> None:
    rows = run_robot_smolyak()
    print(f"Wrote {len(rows)} rows to {OUTPUT_CSV.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
