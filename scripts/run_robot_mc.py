import time

from quad_project.results_io import append_results
from quad_project.robot.soft_reach import Robot2RSoftReach
from quad_project.rules.monte_carlo import monte_carlo
from quad_project.rules.tensor import tensor_gauss
from quad_project.types import Result

N_SAMPLES = [100, 1000, 10000, 100000]
SEEDS = range(10)
REFERENCE_N_PER_DIM = 400

f = Robot2RSoftReach()
d = 2

# Reference value: a very fine tensor Gauss grid (cheap in 2D)
reference = tensor_gauss(f, d, REFERENCE_N_PER_DIM)
print(f"Reference integral: {reference}")

results = []
for n in N_SAMPLES:
    for seed in SEEDS:
        t0 = time.perf_counter()
        value = monte_carlo(f, d, n, seed=seed)
        seconds = time.perf_counter() - t0
        results.append(Result(
            method="monte_carlo",
            integrand=f.name,
            d=d,
            n_nodes_or_samples=n,
            value=value,
            error=abs(value - reference),
            seconds=seconds,
            seed=seed,
        ))

append_results("results/robot_monte_carlo.csv", results)
print(f"Wrote {len(results)} rows to results/robot_monte_carlo.csv")