"""Tests for tensor-product Gauss (Kai)."""

import numpy as np
import pytest

from quad_project.integrands import get_integrand
from quad_project.rules.tensor import n_tensor_nodes, tensor_gauss, tensor_grid


@pytest.mark.parametrize("d", [1, 2, 3, 4, 5])
def test_grid_shapes_and_weight_sum(d):
    n = 3
    points, weights = tensor_grid(d, n)
    assert points.shape == (n**d, d)
    assert weights.shape == (n**d,)
    assert n_tensor_nodes(d, n) == n**d
    # weights sum to the volume of [-1,1]^d
    assert np.isclose(weights.sum(), 2.0**d)
    assert np.all(np.abs(points) <= 1.0)


@pytest.mark.parametrize("name", ["constant_one", "smooth_product"])
@pytest.mark.parametrize("d", [1, 2, 3, 4, 5])
def test_exact_on_low_degree_polynomials(name, d):
    f = get_integrand(name)
    assert np.isclose(tensor_gauss(f, d, 2), f.exact_integral(d))


def test_exact_up_to_degree_2n_minus_1():
    # n = 3 nodes per axis -> exact for degree <= 5 in each variable
    def f(x):
        return x[:, 0] ** 4 * x[:, 1] ** 2

    exact = (2 / 5) * (2 / 3)
    assert np.isclose(tensor_gauss(f, 2, 3), exact)


def test_genz_peak_converges():
    f = get_integrand("genz_peak")
    d = 2
    err_coarse = abs(tensor_gauss(f, d, 4) - f.exact_integral(d))
    err_fine = abs(tensor_gauss(f, d, 20) - f.exact_integral(d))
    assert err_fine < err_coarse
    assert err_fine < 1e-6
