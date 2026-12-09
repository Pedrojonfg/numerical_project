import matplotlib.pyplot as plt
import numpy as np

from quad_project.results_io import load_results
from quad_project.robot.soft_reach import Robot2RSoftReach

f = Robot2RSoftReach()
fig, (ax_map, ax_err) = plt.subplots(1, 2, figsize=(11, 4.5))

# Left: heat map of the soft score over the joint box [-1, 1]^2
grid = np.linspace(-1.0, 1.0, 400)
X1, X2 = np.meshgrid(grid, grid, indexing="ij")
points = np.stack([X1.ravel(), X2.ravel()], axis=1)
score = f(points).reshape(X1.shape)

im = ax_map.imshow(
    score.T,
    origin="lower",
    extent=(-1, 1, -1, 1),
    cmap="viridis",
    aspect="equal",
)
ax_map.set_xlabel("joint 1 (normalized, x1)")
ax_map.set_ylabel("joint 2 (normalized, x2)")
ax_map.set_title("Soft reachability score on the joint box")
fig.colorbar(im, ax=ax_map, label="score (1 = hand on target)")

# Right: Monte Carlo error vs number of samples
df = load_results("results/robot_monte_carlo.csv")
stats = df.groupby("n_nodes_or_samples")["error"].agg(["mean", "min", "max"])
ax_err.loglog(stats.index, stats["mean"], marker="o", label="mean over seeds")
ax_err.fill_between(stats.index, stats["min"], stats["max"], alpha=0.3, label="min-max band")

# Reference line with slope -1/2, anchored at the first mean value
n0 = stats.index[0]
ref = stats["mean"].iloc[0] * (stats.index / n0) ** -0.5
ax_err.loglog(stats.index, ref, "k--", label="slope -1/2")

ax_err.set_xlabel("number of samples n")
ax_err.set_ylabel("absolute error")
ax_err.set_title("Monte Carlo on robot_2r_soft")
ax_err.grid(True, which="both", ls=":", alpha=0.5)
ax_err.legend()

fig.tight_layout()
fig.savefig("results/robot_figure.png", dpi=150)
print("Saved results/robot_figure.png")