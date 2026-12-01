"""Tensor-product Gauss–Legendre on [-1,1]^d. Owner: Kai.

The product rule reuses the 1D n-point Gauss–Legendre rule in every
direction and takes every combination of nodes. With n nodes per axis in
d dimensions that is n**d evaluation points: the curse of dimensionality.
"""

from __future__ import annotations

from typing import Tuple

import numpy as np

from quad_project.rules.gauss1d import gauss_legendre_nodes_weights
from quad_project.types import FloatArray, IntegrandFn


def tensor_grid(d: int, n_per_dim: int) -> Tuple[FloatArray, FloatArray]:
    """
    Build the full tensor-product Gauss–Legendre grid on [-1,1]^d.

    Returns
    -------
    points : array of shape (n_per_dim**d, d)
        Every combination of the 1D nodes, one column per dimension.
    weights : array of shape (n_per_dim**d,)
        Weight of each point = product of its 1D weights.
    """
    if d < 1:
        raise ValueError("d must be >= 1")
    x, w = gauss_legendre_nodes_weights(n_per_dim)

    node_grids = np.meshgrid(*([x] * d), indexing="ij")
    points = np.stack([g.ravel() for g in node_grids], axis=1)

    weight_grids = np.meshgrid(*([w] * d), indexing="ij")
    weights = np.prod(np.stack([g.ravel() for g in weight_grids], axis=1), axis=1)

    return points, weights


def n_tensor_nodes(d: int, n_per_dim: int) -> int:
    """Total number of evaluation points used by the product rule: n**d."""
    return int(n_per_dim) ** int(d)


def tensor_gauss(f: IntegrandFn, d: int, n_per_dim: int) -> float:
    """
    Product-rule Gauss–Legendre estimate of the integral of f over [-1,1]^d.

    Contract C1: ``f`` is evaluated once on a batch of shape (n_per_dim**d, d).
    Exact for polynomials of degree <= 2*n_per_dim - 1 in each variable.
    """
    points, weights = tensor_grid(d, n_per_dim)
    return float(np.sum(weights * f(points)))
