"""Tensor-product Gauss sweep + curse-of-dimensionality figures. Owner: Kai.

Run from the repo root:

    python -m quad_project.rules.tensor_experiments

This writes ``results/tensor_gauss.csv`` (contract C2 columns, method="tensor")
and the figures under ``results/figures/``.
"""

from __future__ import annotations

import argparse
import statistics
import time
from pathlib import Path
from typing import Dict, Iterable, List, Optional, Sequence

import numpy as np

from quad_project.integrands import get_integrand
from quad_project.results_io import append_results, load_results
from quad_project.rules.tensor import n_tensor_nodes, tensor_gauss
from quad_project.types import Result

METHOD = "tensor"
DEFAULT_INTEGRANDS = ("constant_one", "smooth_product", "genz_peak")
# Same dimension grid as Pedro's Smolyak runs (up to d=10) so plots line up.
DEFAULT_DIMS = (2, 3, 4, 5, 6, 8, 10)
DEFAULT_N_PER_DIM = tuple(range(1, 31))
# Hard cap on n**d so the sweep stays fast and fits in memory on a laptop.
DEFAULT_MAX_NODES = 2_000_000
DEFAULT_CSV = Path("results/tensor_gauss.csv")
DEFAULT_FIG_DIR = Path("results/figures")


def _time_one(f, d: int, n: int, repeats: int) -> tuple[float, float]:
    """Return (value, median wall seconds) over ``repeats`` runs (grid build included)."""
    times: List[float] = []
    value = float("nan")
    for _ in range(repeats):
        t0 = time.perf_counter()
        value = tensor_gauss(f, d, n)
        times.append(time.perf_counter() - t0)
    return value, statistics.median(times)


def run_tensor_sweep(
    integrands: Iterable[str] = DEFAULT_INTEGRANDS,
    dims: Sequence[int] = DEFAULT_DIMS,
    n_per_dim: Sequence[int] = DEFAULT_N_PER_DIM,
    max_nodes: int = DEFAULT_MAX_NODES,
) -> List[Result]:
    """
    Run tensor Gauss for every (integrand, d, n) with n**d <= max_nodes.

    Small grids are timed as the median of 3 runs; large grids (>= 1e5 nodes)
    are run once.
    """
    results: List[Result] = []
    for name in integrands:
        f = get_integrand(name)
        for d in dims:
            exact = f.exact_integral(d)
            for n in n_per_dim:
                n_nodes = n_tensor_nodes(d, n)
                if n_nodes > max_nodes:
                    break  # n only grows from here
                repeats = 3 if n_nodes < 100_000 else 1
                value, seconds = _time_one(f, d, n, repeats)
                error: Optional[float] = None if exact is None else abs(value - exact)
                results.append(
                    Result(
                        method=METHOD,
                        integrand=name,
                        d=d,
                        n_nodes_or_samples=n_nodes,
                        value=value,
                        error=error,
                        seconds=seconds,
                        seed=None,
                    )
                )
    return results


def write_sweep_csv(results: Sequence[Result], path: Path = DEFAULT_CSV) -> Path:
    """Write a fresh CSV (overwrites, so re-running never duplicates rows)."""
    path = Path(path)
    if path.exists():
        path.unlink()
    return append_results(path, results)


def make_figures(csv_path: Path = DEFAULT_CSV, fig_dir: Path = DEFAULT_FIG_DIR) -> Dict[str, Path]:
    """Build the curse-of-dimensionality figures from the sweep CSV."""
    import matplotlib

    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    df = load_results(csv_path)
    df = df[df["method"] == METHOD]
    fig_dir = Path(fig_dir)
    fig_dir.mkdir(parents=True, exist_ok=True)
    out: Dict[str, Path] = {}

    # 1) The explosion: n**d nodes vs d for fixed n per axis, plus measured cost.
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(11, 4.2))
    d_axis = np.arange(1, 11)
    for n in (2, 3, 5, 10):
        ax1.semilogy(d_axis, float(n) ** d_axis, marker="o", label=f"n = {n} per axis")
    ax1.axhline(DEFAULT_MAX_NODES, color="grey", ls="--", lw=1)
    ax1.text(1.1, DEFAULT_MAX_NODES * 1.6, "our laptop cap (2M nodes)", color="grey", fontsize=8)
    ax1.set_xlabel("dimension d")
    ax1.set_ylabel("grid points  n^d")
    ax1.set_title("Tensor grid size explodes with dimension")
    ax1.legend()
    ax1.grid(True, which="both", ls=":", alpha=0.5)

    timing = df[df["integrand"] == "genz_peak"]
    for d, g in timing.groupby("d"):
        g = g.sort_values("n_nodes_or_samples")
        ax2.loglog(g["n_nodes_or_samples"], g["seconds"], marker=".", label=f"d = {d}")
    ax2.set_xlabel("grid points  n^d")
    ax2.set_ylabel("wall time (s)")
    ax2.set_title("Cost grows with the number of points (genz_peak)")
    ax2.legend(ncol=2, fontsize=8)
    ax2.grid(True, which="both", ls=":", alpha=0.5)
    fig.tight_layout()
    out["nodes_vs_d"] = fig_dir / "tensor_nodes_vs_d.png"
    fig.savefig(out["nodes_vs_d"], dpi=150)
    plt.close(fig)

    # 2) Error vs effort: same integrand, more dimensions -> far more points per digit.
    fig, ax = plt.subplots(figsize=(6.5, 4.5))
    floor = 1e-16  # errors at machine precision would be log(0)
    peak = df[df["integrand"] == "genz_peak"]
    for d, g in peak.groupby("d"):
        g = g.sort_values("n_nodes_or_samples")
        ax.loglog(g["n_nodes_or_samples"], np.maximum(g["error"].astype(float), floor), marker="o", ms=3, label=f"d = {d}")
    ax.set_xlabel("grid points  n^d")
    ax.set_ylabel("|error|")
    ax.set_title("Tensor Gauss on genz_peak: error vs number of points")
    ax.legend(ncol=2, fontsize=8)
    ax.grid(True, which="both", ls=":", alpha=0.5)
    fig.tight_layout()
    out["error_vs_nodes"] = fig_dir / "tensor_error_vs_nodes.png"
    fig.savefig(out["error_vs_nodes"], dpi=150)
    plt.close(fig)

    return out


def main(argv: Optional[Sequence[str]] = None) -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--csv", type=Path, default=DEFAULT_CSV)
    p.add_argument("--fig-dir", type=Path, default=DEFAULT_FIG_DIR)
    p.add_argument("--max-nodes", type=int, default=DEFAULT_MAX_NODES)
    p.add_argument("--figures-only", action="store_true", help="skip the sweep, redraw from existing CSV")
    args = p.parse_args(argv)

    if not args.figures_only:
        results = run_tensor_sweep(max_nodes=args.max_nodes)
        write_sweep_csv(results, args.csv)
        print(f"wrote {len(results)} rows -> {args.csv}")
    for name, path in make_figures(args.csv, args.fig_dir).items():
        print(f"figure {name} -> {path}")


if __name__ == "__main__":
    main()
