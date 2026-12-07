import numpy as np

def monte_carlo(f, d, n_samples, *, seed=None):
    rng = np.random.default_rng(seed)
    u = rng.random((n_samples, d))      # U ~ Unif[0,1]^d
    x = 2.0 * u - 1.0                   # X in [-1,1]^d
    return float((2.0 ** d) * np.mean(f(x)))

