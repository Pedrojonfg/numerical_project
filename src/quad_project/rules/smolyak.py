"""Smolyak / sparse-grid quadrature on [-1, 1]^d. Owner: Pedro."""

from __future__ import annotations

from functools import lru_cache, reduce
from itertools import combinations_with_replacement
import math
from pathlib import Path
import time
from typing import Iterable

import numpy as np

from quad_project.integrands import get_integrand
from quad_project.results_io import append_results
from quad_project.rules.gauss1d import gauss_legendre_nodes_weights
from quad_project.types import FloatArray, IntegrandFn, Result

# Recorded Smolyak parameters from decision records (source of truth)
SMOLYAK_MIN_LEVEL: int = 1  # per D-20261130-pj-0f6a
SMOLYAK_DEFAULT_1D_RULE: str = "clenshaw_curtis"  # per D-20261130-pj-a6fe
SMOLYAK_SUPPORTED_1D_RULES: tuple[str, str] = (
    "clenshaw_curtis",
    "gauss",
)  # per D-20261130-pj-a6fe
SMOLYAK_NODE_ROUND_DECIMALS: int = 12  # per D-20261130-pj-e4e3
SMOLYAK_COORD_ZERO_SNAP: float = 1e-15  # per D-20261130-pj-e4e3
SMOLYAK_WEIGHT_PRUNE_TOL: float = 1e-14  # per D-20261130-pj-e4e3
SMOLYAK_BENCHMARK_DIMENSIONS: tuple[int, ...] = (
    2,
    3,
    4,
    5,
    6,
    8,
    10,
    15,
    20,
)  # per D-20261201-pj-4218
SMOLYAK_BENCHMARK_LEVELS: dict[int, tuple[int, ...]] = {
    2: tuple(range(1, 11)),
    3: tuple(range(1, 13)),
    4: tuple(range(1, 11)),
    5: tuple(range(1, 10)),
    6: tuple(range(1, 7)),
    8: tuple(range(1, 7)),
    10: tuple(range(1, 7)),
    15: tuple(range(1, 7)),
    20: tuple(range(1, 7)),
}  # per D-20261201-pj-4218
SMOLYAK_CORE_INTEGRANDS: tuple[str, ...] = (
    "constant_one",
    "smooth_product",
    "genz_peak",
)  # per D-20261201-pj-4218
SMOLYAK_PRIMARY_CSV: Path = Path("results/smolyak.csv")  # per D-20261201-pj-4218
SMOLYAK_SECONDARY_CSV: Path = Path("results/smolyak_gauss.csv")  # per D-20261201-pj-4218
SMOLYAK_TIMING_INCLUDES_BLOCKS: bool = True  # per D-20261130-pj-4305

_DEDUP_CHUNK_POINTS = 500_000


def _validate_d_and_level(d: int, level: int) -> tuple[int, int]:
    """Validate 1-indexed dimension and Smolyak accuracy level."""
    if isinstance(d, bool) or not isinstance(d, (int, np.integer)) or d < SMOLYAK_MIN_LEVEL:
        raise ValueError(
            f"d must be an integer >= {SMOLYAK_MIN_LEVEL}, got {d!r}"
        )  # per D-20261130-pj-0f6a
    if (
        isinstance(level, bool)
        or not isinstance(level, (int, np.integer))
        or level < SMOLYAK_MIN_LEVEL
    ):
        raise ValueError(
            f"level must be an integer >= {SMOLYAK_MIN_LEVEL}, got {level!r}"
        )  # per D-20261130-pj-0f6a
    return int(d), int(level)


def _validate_rule(rule: str) -> str:
    """Validate 1D quadrature rule name against the recorded allowlist."""
    if rule not in SMOLYAK_SUPPORTED_1D_RULES:
        supported = ", ".join(SMOLYAK_SUPPORTED_1D_RULES)
        raise ValueError(
            f"Unsupported 1D rule {rule!r}. Supported: {supported}"
        )  # per D-20261130-pj-a6fe
    return rule


def _snap_zero_coords(x: FloatArray) -> FloatArray:
    """Snap near-zero coordinates to exact +0.0."""
    snapped = np.where(
        np.abs(x) < SMOLYAK_COORD_ZERO_SNAP, 0.0, x
    )  # per D-20261130-pj-e4e3
    return np.asarray(snapped, dtype=float)


def smolyak_blocks(d: int, level: int) -> list[tuple[tuple[int, ...], int]]:
    """Return all non-zero-coefficient Smolyak (multi_index, coeff) blocks.

    Generates multi-indices i = (i_1, ..., i_d) with i_r >= 1 satisfying
    max(d, level) <= sum(i) <= d + level - 1 directly via integer compositions,
    paired with integer combination coefficient (-1)^M * comb(d - 1, M)
    where M = d + level - 1 - sum(i).
    """
    d_int, level_int = _validate_d_and_level(d, level)
    lower = max(d_int, level_int)  # per D-20261130-pj-0f6a
    upper = d_int + level_int - 1  # per D-20261130-pj-0f6a

    blocks: list[tuple[tuple[int, ...], int]] = []
    for total in range(lower, upper + 1):
        m = upper - total
        coeff = ((-1) ** m) * math.comb(d_int - 1, m)
        if coeff == 0:
            continue
        excess = total - d_int
        for positions in combinations_with_replacement(range(d_int), excess):
            idx = [1] * d_int
            for pos in positions:
                idx[pos] += 1
            blocks.append((tuple(idx), coeff))
    return blocks  # per D-20261130-pj-4305


@lru_cache(maxsize=None)
def _cached_clenshaw_curtis(i: int) -> tuple[FloatArray, FloatArray]:
    """Compute and cache 1D nested Clenshaw-Curtis rule at 1-indexed level i."""
    if i == 1:
        x = np.array([0.0], dtype=float)
        w = np.array([2.0], dtype=float)
    else:
        n = 2 ** (i - 1)
        k = np.arange(n + 1, dtype=float)
        theta = k * (np.pi / n)
        x = _snap_zero_coords(-np.cos(theta))  # per D-20261130-pj-e4e3

        half = n // 2
        j = np.arange(1, half + 1, dtype=float)
        b = np.full(half, 2.0, dtype=float)
        b[-1] = 1.0
        c = np.full(n + 1, 2.0, dtype=float)
        c[0] = 1.0
        c[-1] = 1.0

        cos_term = np.cos(2.0 * np.outer(theta, j))
        w = (c / n) * (1.0 - cos_term @ (b / (4.0 * j * j - 1.0)))
        w = np.asarray(w, dtype=float)

    x.setflags(write=False)
    w.setflags(write=False)
    return x, w


def clenshaw_curtis_level_nodes_weights(i: int) -> tuple[FloatArray, FloatArray]:
    """Return 1D nested Clenshaw-Curtis nodes and weights on [-1, 1] for level i >= 1."""
    if isinstance(i, bool) or not isinstance(i, (int, np.integer)) or i < SMOLYAK_MIN_LEVEL:
        raise ValueError(
            f"1D level i must be an integer >= {SMOLYAK_MIN_LEVEL}, got {i!r}"
        )  # per D-20261130-pj-0f6a
    x, w = _cached_clenshaw_curtis(int(i))  # per D-20261130-pj-a6fe
    return x.copy(), w.copy()


@lru_cache(maxsize=None)
def _cached_gauss(i: int) -> tuple[FloatArray, FloatArray]:
    """Compute and cache 1D Gauss-Legendre rule with zero-snapped coordinates."""
    x, w = gauss_legendre_nodes_weights(i)  # per D-20261130-pj-a6fe
    x = _snap_zero_coords(x)  # per D-20261130-pj-e4e3
    w = np.asarray(w, dtype=float)
    x.setflags(write=False)
    w.setflags(write=False)
    return x, w


def _rule_1d_nodes_weights(i: int, rule: str) -> tuple[FloatArray, FloatArray]:
    """Dispatch 1D quadrature rule for level i >= 1."""
    if rule == "clenshaw_curtis":  # per D-20261130-pj-a6fe
        return _cached_clenshaw_curtis(i)
    if rule == "gauss":  # per D-20261130-pj-a6fe
        return _cached_gauss(i)
    raise ValueError(f"Unsupported 1D rule {rule!r}")


def _deduplicate_nodes_weights(
    pts: FloatArray, weights: FloatArray
) -> tuple[FloatArray, FloatArray]:
    """Merge duplicate coordinates rounded to 12 decimals and sum their weights."""
    snapped = _snap_zero_coords(pts)  # per D-20261130-pj-e4e3
    rounded = np.round(snapped, SMOLYAK_NODE_ROUND_DECIMALS)  # per D-20261130-pj-e4e3
    rounded[rounded == 0.0] = 0.0

    _, first_idx, inverse = np.unique(
        rounded, axis=0, return_index=True, return_inverse=True
    )
    unique_pts = snapped[first_idx]
    unique_weights = np.bincount(inverse.ravel(), weights=weights)
    return np.asarray(unique_pts, dtype=float), np.asarray(unique_weights, dtype=float)


def _tensor_block_nodes_weights(
    d: int, idx: tuple[int, ...], coeff: int, rule: str
) -> tuple[FloatArray, FloatArray]:
    """Build tensor-product nodes and scaled weights for one Smolyak block."""
    rules_1d = [_rule_1d_nodes_weights(i, rule) for i in idx]
    xs = [pair[0] for pair in rules_1d]
    ws_1d = [pair[1] for pair in rules_1d]

    active_axes = [axis for axis, x_axis in enumerate(xs) if x_axis.shape[0] > 1]
    w_scale = float(coeff)
    for axis, w_axis in enumerate(ws_1d):
        if xs[axis].shape[0] == 1:
            w_scale *= float(w_axis[0])

    if not active_axes:
        pts = np.array([[float(x_axis[0]) for x_axis in xs]], dtype=float)
        weights = np.array([w_scale], dtype=float)
        return pts, weights

    n_pts = math.prod(xs[axis].shape[0] for axis in active_axes)
    pts = np.empty((n_pts, d), dtype=float)
    for axis in range(d):
        if xs[axis].shape[0] == 1:
            pts[:, axis] = float(xs[axis][0])

    x_grids = np.meshgrid(*(xs[axis] for axis in active_axes), indexing="ij")
    for pos, axis in enumerate(active_axes):
        pts[:, axis] = x_grids[pos].ravel()

    w_grids = np.meshgrid(*(ws_1d[axis] for axis in active_axes), indexing="ij")
    block_w = w_scale * reduce(np.multiply, (wg.ravel() for wg in w_grids))
    return pts, np.asarray(block_w, dtype=float)


def _assemble_nodes_weights_from_blocks(
    d: int, blocks: Iterable[tuple[tuple[int, ...], int]], *, rule: str
) -> tuple[FloatArray, FloatArray]:
    """Assemble, deduplicate, and prune nodes/weights from Smolyak blocks."""
    pending_pts: list[FloatArray] = []
    pending_w: list[FloatArray] = []
    pending_count = 0

    merged_pts: list[FloatArray] = []
    merged_w: list[FloatArray] = []

    for idx, coeff in blocks:
        pts_b, w_b = _tensor_block_nodes_weights(d, idx, coeff, rule)
        pending_pts.append(pts_b)
        pending_w.append(w_b)
        pending_count += pts_b.shape[0]

        if pending_count >= _DEDUP_CHUNK_POINTS:
            chunk_pts, chunk_w = _deduplicate_nodes_weights(
                np.vstack(pending_pts), np.concatenate(pending_w)
            )
            merged_pts.append(chunk_pts)
            merged_w.append(chunk_w)
            pending_pts.clear()
            pending_w.clear()
            pending_count = 0

    if pending_pts:
        chunk_pts, chunk_w = _deduplicate_nodes_weights(
            np.vstack(pending_pts), np.concatenate(pending_w)
        )
        merged_pts.append(chunk_pts)
        merged_w.append(chunk_w)

    if len(merged_pts) == 1:
        nodes, weights = merged_pts[0], merged_w[0]
    else:
        nodes, weights = _deduplicate_nodes_weights(
            np.vstack(merged_pts), np.concatenate(merged_w)
        )

    keep = np.abs(weights) > SMOLYAK_WEIGHT_PRUNE_TOL  # per D-20261130-pj-e4e3
    return nodes[keep], weights[keep]


def smolyak_nodes_weights(
    d: int, level: int, *, rule: str = SMOLYAK_DEFAULT_1D_RULE
) -> tuple[FloatArray, FloatArray]:
    """Return deduplicated, zero-weight-pruned sparse-grid nodes and weights on [-1, 1]^d."""
    d_int, level_int = _validate_d_and_level(d, level)
    rule_name = _validate_rule(rule)  # per D-20261130-pj-a6fe
    blocks = smolyak_blocks(d_int, level_int)  # per D-20261130-pj-4305
    return _assemble_nodes_weights_from_blocks(d_int, blocks, rule=rule_name)


def smolyak(
    f: IntegrandFn,
    d: int,
    level: int,
    *,
    rule: str = SMOLYAK_DEFAULT_1D_RULE,
) -> float:
    """Evaluate sparse-grid quadrature A_{d, level} for batch integrand f on [-1, 1]^d."""
    nodes, weights = smolyak_nodes_weights(
        d, level, rule=rule
    )  # per D-20261130-pj-4305, per D-20261130-pj-a6fe
    values = np.asarray(f(nodes), dtype=float)
    return float(np.dot(weights, values))


def run_smolyak_benchmarks(
    primary_csv: Path = SMOLYAK_PRIMARY_CSV,
    secondary_csv: Path = SMOLYAK_SECONDARY_CSV,
) -> tuple[Path, Path]:
    """Run full Smolyak benchmark sweep (d=2..20, level=1..6) and write CSV outputs.

    Charges smolyak_blocks(d, level) runtime to both primary ('smolyak') and
    secondary ('smolyak_gauss') results per D-20261130-pj-4305.
    """
    primary_rows: list[Result] = []
    secondary_rows: list[Result] = []
    rule_configs = (
        ("clenshaw_curtis", "smolyak", primary_rows),  # per D-20261130-pj-a6fe, per D-20261201-pj-4218
        ("gauss", "smolyak_gauss", secondary_rows),  # per D-20261130-pj-a6fe, per D-20261201-pj-4218
    )

    for d in SMOLYAK_BENCHMARK_DIMENSIONS:  # per D-20261201-pj-4218
        for level in SMOLYAK_BENCHMARK_LEVELS[d]:  # per D-20261201-pj-4218
            t_blocks0 = time.perf_counter()
            blocks = smolyak_blocks(d, level)  # per D-20261130-pj-4305
            blocks_seconds = time.perf_counter() - t_blocks0

            for rule_name, method_name, target_rows in rule_configs:
                t_assemble0 = time.perf_counter()
                nodes, weights = _assemble_nodes_weights_from_blocks(
                    d, blocks, rule=rule_name
                )
                assemble_seconds = time.perf_counter() - t_assemble0
                n_nodes = int(nodes.shape[0])  # per D-20261130-pj-e4e3

                for integrand_name in SMOLYAK_CORE_INTEGRANDS:  # per D-20261201-pj-4218
                    integrand = get_integrand(integrand_name)
                    t_eval0 = time.perf_counter()
                    value = float(np.dot(weights, np.asarray(integrand(nodes), dtype=float)))
                    eval_seconds = time.perf_counter() - t_eval0

                    total_seconds = (
                        blocks_seconds + assemble_seconds + eval_seconds
                    )  # per D-20261130-pj-4305
                    exact = integrand.exact_integral(d)
                    error = None if exact is None else abs(value - exact)
                    target_rows.append(
                        Result(
                            method=method_name,
                            integrand=integrand_name,
                            d=d,
                            n_nodes_or_samples=n_nodes,
                            value=value,
                            error=error,
                            seconds=total_seconds,
                            seed=None,
                        )
                    )

    for path in (primary_csv, secondary_csv):
        if path.exists():
            path.unlink()

    append_results(primary_csv, primary_rows)  # per D-20261201-pj-4218
    append_results(secondary_csv, secondary_rows)  # per D-20261201-pj-4218
    return primary_csv, secondary_csv


if __name__ == "__main__":
    run_smolyak_benchmarks()
