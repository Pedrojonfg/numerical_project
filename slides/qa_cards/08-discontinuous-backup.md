# 08 · Discontinuous integrands — ball and torus backup  — owner: **Kai** (math) / **Bhuvi** (figure)

**Our group experiment (Pedro's `unit_ball_indicator`, d = 2 and 5):** Monte Carlo keeps its N^(−1/2) behaviour (error about 5e-3 at d=2 and 4e-2 at d=5 with 100,000 samples). Deterministic rules stall; at d=5 Smolyak's error blows up (about 22 for Clenshaw–Curtis and 3,800 for the Gauss version) because of the jump plus negative weights. Tensor Gauss at d=2 is competitive with MC at first, then plateaus.

**The extra backup figure** (`notebooks/backup_geometry.ipynb`): the volume of the unit ball (exact V_d = π^{d/2}/Γ(d/2+1)) and of a solid torus (exact 2π²·R·r²), both computed as integrals of an **indicator** function over the cube [−1,1]^d — a function with a jump.

**Two takeaways.**
1. The ball occupies a shrinking share of the cube: 78.5% (d=2), 52% (d=3), 0.25% (d=10). A random dart rarely lands inside in high d.
2. Gauss's "exact for polynomials" argument fails for a function with a jump, so the error falls slowly and irregularly; MC's rate is unaffected by smoothness. In the backup notebook, tensor Gauss and MC are comparable in low d; Gauss is not dramatically better.

**Don't say:** "Gauss fails on discontinuities." Say it **loses its advantage**.
