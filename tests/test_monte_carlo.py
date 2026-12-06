import numpy as np

from quad_project.integrands.base import ConstantOne, SmoothProduct
from quad_project.rules.monte_carlo import monte_carlo


def test_constant_one_is_exact():
    # f = 1: la media es 1, así que el resultado es justo 2^d
    assert monte_carlo(ConstantOne(), 5, 1000, seed=0) == 2**5


def test_same_seed_same_result():
    a = monte_carlo(SmoothProduct(), 3, 500, seed=42)
    b = monte_carlo(SmoothProduct(), 3, 500, seed=42)
    assert a == b


def test_converges_to_exact():
    f = SmoothProduct()
    value = monte_carlo(f, 3, 200_000, seed=1)
    assert np.isclose(value, f.exact_integral(3), rtol=0.02)