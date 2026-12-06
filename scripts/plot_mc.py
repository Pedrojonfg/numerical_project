import matplotlib.pyplot as plt

from quad_project.integrands.registry import INTEGRANDS
from quad_project.results_io import load_results

df = load_results("results/monte_carlo.csv")

df = df[df["integrand"] != "constant_one"].copy()

df["exact"] = [INTEGRANDS[n].exact_integral(d) for n, d in zip(df["integrand"], df["d"])]
df["rel_error"] = df["error"] / df["exact"]

# Figure 1: error vs number of samples, one panel per integrand, d fixed
D_FIXED = 5
fig, axes = plt.subplots(1, 2, figsize=(10, 4))
for ax, (name, g) in zip(axes, df[df["d"] == D_FIXED].groupby("integrand")):
    stats = g.groupby("n_nodes_or_samples")["error"].agg(["mean", "min", "max"])
    ax.loglog(stats.index, stats["mean"], marker="o", label="mean over seeds")
    ax.fill_between(stats.index, stats["min"], stats["max"], alpha=0.3, label="min-max band")
    ax.set_title(f"{name} (d={D_FIXED})")
    ax.set_xlabel("number of samples n")
    ax.set_ylabel("absolute error")
    ax.grid(True, which="both", ls=":", alpha=0.5)
    ax.legend()
fig.tight_layout()
fig.savefig("results/mc_error_vs_n.png", dpi=150)

# Figure 2: error vs dimension, n fixed
N_FIXED = 10000
fig, ax = plt.subplots(figsize=(6, 4))
for name, g in df[df["n_nodes_or_samples"] == N_FIXED].groupby("integrand"):
    stats = g.groupby("d")["rel_error"].agg(["mean", "min", "max"])
    ax.semilogy(stats.index, stats["mean"], marker="o", label=name)
    ax.fill_between(stats.index, stats["min"], stats["max"], alpha=0.2)
ax.set_xlabel("dimension d")
ax.set_ylabel("relative error")
ax.set_title(f"Monte Carlo relative error vs dimension (n={N_FIXED})")
ax.grid(True, which="both", ls=":", alpha=0.5)
ax.legend()
fig.tight_layout()
fig.savefig("results/mc_error_vs_d.png", dpi=150)

print("Saved results/mc_error_vs_n.png and results/mc_error_vs_d.png")