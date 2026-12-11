"""
Shared test integrands (practice problems) for the method contest.

Every function here:
  * is integrated over the box [-1, 1]^d (every coordinate between -1 and 1);
  * takes x with shape (n, d) -- n points, each with d coordinates --
    and returns shape (n,) -- one value per point;
  * knows its exact integral, so each method can report its error
    (error = |estimated value - exact value|).

The registry name (e.g. "constant_one") is the value written in the
`integrand` column of the results CSV files.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Optional

import numpy as np

from quad_project.types import FloatArray


def _check_batch(x: FloatArray) -> FloatArray:
    x = np.asarray(x, dtype=float)
    if x.ndim != 2:
        raise ValueError(f"Expected x with shape (n, d), got {x.shape}")
    return x


@dataclass
class NamedIntegrand:
    name: str

    def __call__(self, x: FloatArray) -> FloatArray:  # pragma: no cover - abstract
        raise NotImplementedError

    def exact_integral(self, d: int) -> Optional[float]:
        return None


@dataclass
class ConstantOne(NamedIntegrand):
    """
    Sanity check: f(x) = 1 everywhere.

    The integral is just the volume of the box [-1, 1]^d, which is 2^d
    (d=1 -> 2, d=2 -> 4, d=3 -> 8, ...). Any correct method should get
    this (almost) exactly; if not, there is a bug in the method.
    """

    name: str = "constant_one"

    def __call__(self, x: FloatArray) -> FloatArray:
        x = _check_batch(x)
        return np.ones(x.shape[0], dtype=float)

    def exact_integral(self, d: int) -> Optional[float]:
        return float(2**d)


@dataclass
class SmoothProduct(NamedIntegrand):
    """
    Easy smooth problem: f(x) = (1 + x_1)(1 + x_2)...(1 + x_d).

    "Separable": it is a product of the same 1D function in each direction,
    so the d-dimensional integral is the 1D integral raised to the power d.
    In 1D, the integral of (1 + x) from -1 to 1 is 2, so the exact answer
    is 2^d. It is a degree-1 polynomial in each variable, so Gauss rules
    integrate it exactly even with very few points.
    """

    name: str = "smooth_product"

    def __call__(self, x: FloatArray) -> FloatArray:
        x = _check_batch(x)
        return np.prod(1.0 + x, axis=1)

    def exact_integral(self, d: int) -> Optional[float]:
        # int_{-1}^1 (1+x) dx = 2, so product rule → 2^d
        return float(2**d)


@dataclass
class GenzPeak(NamedIntegrand):
    """
    Harder problem: a narrow bell-shaped "hill" (Genz-style peak test).

        f(x) = exp( -sum_i a^2 (x_i - u)^2 )

    u = centre of the hill (default 0, the middle of the box).
    a = sharpness (default 5): larger a -> narrower, harder-to-catch peak.

    Not a polynomial, so no rule integrates it exactly; it shows how fast
    each method's error shrinks as we add more points.

    Exact value: it is still separable, so it equals (1D integral)^d, and the
    1D integral has a closed form using the error function erf (from scipy).
    """

    name: str = "genz_peak"
    a: float = 5.0
    u: float = 0.0

    def __call__(self, x: FloatArray) -> FloatArray:
        x = _check_batch(x)
        a = self.a
        u = self.u
        return np.exp(-np.sum((a * (x - u)) ** 2, axis=1))

    def exact_integral(self, d: int) -> Optional[float]:
        # Product of identical 1D integrals int_{-1}^1 exp(-a^2 (x-u)^2) dx
        from scipy.special import erf

        a = float(self.a)
        u = float(self.u)
        if a == 0.0:
            return float(2**d)
        # int exp(-a^2 (x-u)^2) dx = (sqrt(pi)/(2a)) * [erf(a(b-u)) - erf(a(c-u))]
        sqrt_pi = np.sqrt(np.pi)
        one_d = (sqrt_pi / (2.0 * a)) * (
            erf(a * (1.0 - u)) - erf(a * (-1.0 - u))
        )
        return float(one_d**d)
