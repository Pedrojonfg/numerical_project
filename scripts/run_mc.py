import time

from quad_project.integrands.registry import INTEGRANDS
from quad_project.results_io import append_results
from quad_project.rules.monte_carlo import monte_carlo
from quad_project.types import Result

DIMS = [1, 2, 5, 10, 20]
N_SAMPLES = [100, 1000, 10000, 100000]
SEEDS = range(10)

results = []
for name, f in INTEGRANDS.items():
    for d in DIMS:
        exact = f.exact_integral(d)
        for n in N_SAMPLES:
            for seed in SEEDS:
                t0 = time.perf_counter()
                value = monte_carlo(f, d, n, seed=seed)
                seconds = time.perf_counter() - t0
                error = None if exact is None else abs(value - exact)
                results.append(Result(
                    method="monte_carlo",
                    integrand=name,
                    d=d,
                    n_nodes_or_samples=n,
                    value=value,
                    error=error,
                    seconds=seconds,
                    seed=seed,
                ))

append_results("results/monte_carlo.csv", results)
print(f"Wrote {len(results)} rows to results/monte_carlo.csv")