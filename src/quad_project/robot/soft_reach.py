"""2R arm soft reachability — primary app (L5). Owner: Mario."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Optional, Tuple

import numpy as np

from quad_project.integrands.base import NamedIntegrand, _check_batch
from quad_project.types import FloatArray


@dataclass
class Robot2RSoftReach(NamedIntegrand):
    """
    Map x in [-1,1]^2 → joint angles → forward kinematics → soft score φ(||p - p★||).

    Mario: fill in link lengths, angle limits, φ, and target. Until then this
    raises so method owners keep using test integrands.
    """

    name: str = "robot_2r_soft"
    link_lengths: Tuple[float, float] = (1.0, 1.0)
    # joint i maps from [-1,1] to [lo, hi]
    joint_limits: Tuple[Tuple[float, float], Tuple[float, float]] = (
        (-np.pi, np.pi),
        (-np.pi, np.pi),
    )
    target: Tuple[float, float] = (1.0, 0.5)
    sigma: float = 0.25

    def __call__(self, x: FloatArray) -> FloatArray:
        x = _check_batch(x)
        if x.shape[1] != 2:
            raise ValueError("robot_2r_soft expects d=2 (two joints)")
        l1, l2 = self.link_lengths
        (lo1, hi1), (lo2, hi2) = self.joint_limits

        # Step 1: map [-1, 1] to joint angles
        theta1 = lo1 + (x[:, 0] + 1.0) / 2.0 * (hi1 - lo1)
        theta2 = lo2 + (x[:, 1] + 1.0) / 2.0 * (hi2 - lo2)

        # Step 2: forward kinematics (hand position)
        px = l1 * np.cos(theta1) + l2 * np.cos(theta1 + theta2)
        py = l1 * np.sin(theta1) + l2 * np.sin(theta1 + theta2)

        # Step 3: smooth score based on distance to the target
        tx, ty = self.target
        r2 = (px - tx) ** 2 + (py - ty) ** 2
        return np.exp(-r2 / self.sigma**2)

    def exact_integral(self, d: int) -> Optional[float]:
        return None
