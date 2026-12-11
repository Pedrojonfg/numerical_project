from __future__ import annotations

from pathlib import Path
from typing import Optional, Union

import matplotlib.pyplot as plt
import pandas as pd

from quad_project.results_io import load_results


def load_and_pivot(path: Union[str, Path]) -> pd.DataFrame:
    return load_results(path)


def plot_error_vs_nodes(
    path: Union[str, Path],
    *,
    integrand: Optional[str] = None,
    d: Optional[int] = None,
    ax: Optional[plt.Axes] = None,
) -> plt.Axes:
    """
    Basic error-vs-nodes chart from a results CSV.
    Works with partial/fake CSVs so Bhuvi can build demos early.
    """
    df = load_results(path)
    if integrand is not None:
        df = df[df["integrand"] == integrand]
    if d is not None:
        df = df[df["d"] == d]
    df = df.dropna(subset=["error"])
    if ax is None:
        _, ax = plt.subplots()
    for method, g in df.groupby("method"):
        g = g.sort_values("n_nodes_or_samples")
        ax.loglog(g["n_nodes_or_samples"], g["error"], marker="o", label=method)
    ax.set_xlabel("n_nodes_or_samples")
    ax.set_ylabel("|error|")
    ax.legend()
    ax.grid(True, which="both", ls=":", alpha=0.5)
    return ax


def plot_vs_dimension(
    path: Union[str, Path],
    *,
    y: str = "error",
    integrand: Optional[str] = None,
    ax: Optional[plt.Axes] = None,
) -> plt.Axes:
    """
    One line per method, with dimension d on the x-axis.

    y="error"              -> how accurate each method is as d grows
    y="n_nodes_or_samples" -> how many points each method used ("curse of
                              dimensionality": the full grid explodes)
    y="seconds"            -> how long each run took

    If a method has several rows for the same d, the largest run is used.
    Works with partial/fake CSVs.
    """
    if y not in ("error", "n_nodes_or_samples", "seconds"):
        raise ValueError(f"y must be error, n_nodes_or_samples or seconds, got {y!r}")
    df = load_results(path)
    if integrand is not None:
        df = df[df["integrand"] == integrand]
    df = df.dropna(subset=[y])
    if ax is None:
        _, ax = plt.subplots()
    for method, g in df.groupby("method"):
        g = g.sort_values("n_nodes_or_samples").groupby("d").tail(1).sort_values("d")
        ax.semilogy(g["d"], g[y].clip(lower=1e-16), marker="o", label=method)
    ax.set_xlabel("dimension d")
    ax.set_ylabel({"error": "|error|", "n_nodes_or_samples": "number of points",
                   "seconds": "seconds"}[y])
    if integrand is not None:
        ax.set_title(integrand)
    ax.legend()
    ax.grid(True, which="both", ls=":", alpha=0.5)
    return ax
