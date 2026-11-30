"""Unit tests for Smolyak sparse-grid quadrature on [-1, 1]^d."""

from __future__ import annotations

import numpy as np
import pytest

from quad_project.integrands import get_integrand
from quad_project.rules.gauss1d import gauss_legendre_nodes_weights
from quad_project.rules.smolyak import smolyak

# Recorded Smolyak parameters from decision records (source of truth)
MIN_LEVEL = 1  # per D-20261130-pj-0f6a
DEFAULT_1D_RULE = "clenshaw_curtis"  # per D-20261130-pj-a6fe
SUPPORTED_1D_RULES = ("clenshaw_curtis", "gauss")  # per D-20261130-pj-a6fe
NODE_ROUND_DECIMALS = 12  # per D-20261130-pj-e4e3
COORD_ZERO_SNAP = 1e-15  # per D-20261130-pj-e4e3
WEIGHT_PRUNE_TOL = 1e-14  # per D-20261130-pj-e4e3


def _import_smolyak_blocks():
    from quad_project.rules.smolyak import smolyak_blocks  # per D-20261130-pj-4305

    return smolyak_blocks


def _import_smolyak_nodes_weights():
    from quad_project.rules.smolyak import smolyak_nodes_weights  # per D-20261130-pj-4305

    return smolyak_nodes_weights


# Value: protects=1-indexed dimension and level domain boundaries across all three public pipeline functions; fails_when=d < 1 or level < 1 is accepted or raises a non-ValueError exception; why_new=no existing test exercises smolyak_blocks, smolyak_nodes_weights, or smolyak input validation; seam=none
@pytest.mark.parametrize("d,level", [(0, 1), (-2, 1), (1, 0), (2, -1), (0, 0)])
def test_invalid_dimension_or_level_raises_value_error(d: int, level: int) -> None:
    """Reject d < 1 or level < 1 (1-indexed level >= 1, per D-20261130-pj-0f6a)."""
    smolyak_blocks = _import_smolyak_blocks()
    smolyak_nodes_weights = _import_smolyak_nodes_weights()
    constant_one = get_integrand("constant_one")  # per D-20261130-pj-1c39

    assert d < MIN_LEVEL or level < MIN_LEVEL  # per D-20261130-pj-0f6a
    with pytest.raises(ValueError):
        smolyak_blocks(d, level)
    with pytest.raises(ValueError):
        smolyak_nodes_weights(d, level, rule=DEFAULT_1D_RULE)  # per D-20261130-pj-a6fe
    with pytest.raises(ValueError):
        smolyak(constant_one, d, level, rule=DEFAULT_1D_RULE)  # per D-20261130-pj-a6fe


# Value: protects=1D basis rule allowlist enforcement; fails_when=an unknown rule string falls back silently or raises KeyError instead of ValueError; why_new=no existing test covers unknown rule handling in smolyak_nodes_weights or smolyak; seam=none
def test_unknown_rule_raises_value_error() -> None:
    """Reject unsupported 1D rule names (per D-20261130-pj-a6fe)."""
    smolyak_nodes_weights = _import_smolyak_nodes_weights()
    constant_one = get_integrand("constant_one")  # per D-20261130-pj-1c39

    with pytest.raises(ValueError):
        smolyak_nodes_weights(2, 2, rule="unknown")  # per D-20261130-pj-a6fe
    with pytest.raises(ValueError):
        smolyak(constant_one, 2, 2, rule="unknown")  # per D-20261130-pj-a6fe


# Value: protects=exact Smolyak combinatorial multi-index bounds and binomial coefficients; fails_when=0-indexed level bounds are used, (1,1) is erroneously retained at d=2 level=3, or coefficients have wrong sign/multiplicity; why_new=no existing test verifies combinatorial Smolyak block generation; seam=none
def test_smolyak_blocks_exact_multi_indices_and_coefficients() -> None:
    """Verify exact (multi_index, coeff) blocks for reference (d, level) pairs."""
    smolyak_blocks = _import_smolyak_blocks()

    blocks_2_2 = smolyak_blocks(2, 2)
    assert len(blocks_2_2) == 3
    assert dict(blocks_2_2) == {
        (1, 1): -1,
        (1, 2): 1,
        (2, 1): 1,
    }  # per D-20261130-pj-0f6a

    blocks_2_3 = smolyak_blocks(2, 3)
    assert len(blocks_2_3) == 5
    # (1, 1) has sum 2 < max(2, 3) = 3 and must be excluded per D-20261130-pj-0f6a
    assert (1, 1) not in dict(blocks_2_3)
    assert dict(blocks_2_3) == {
        (1, 2): -1,
        (2, 1): -1,
        (1, 3): 1,
        (2, 2): 1,
        (3, 1): 1,
    }  # per D-20261130-pj-0f6a

    blocks_3_2 = smolyak_blocks(3, 2)
    assert len(blocks_3_2) == 4
    assert dict(blocks_3_2) == {
        (1, 1, 1): -2,
        (2, 1, 1): 1,
        (1, 2, 1): 1,
        (1, 1, 2): 1,
    }  # per D-20261130-pj-0f6a


# Value: protects=combinatorial partition-of-unity invariant and simplex sum bounds across regimes d<level, d==level, d>level; fails_when=multi-index bounds [max(d, level), d+level-1] are violated, duplicate/zero-coeff blocks are emitted, or coefficients do not sum to 1; why_new=spot checks alone miss d<level vs d>level boundary bugs; seam=none
@pytest.mark.parametrize(
    "d,level",
    [(1, 1), (1, 4), (2, 1), (2, 4), (3, 2), (4, 3), (5, 3), (6, 4)],
)
def test_smolyak_blocks_bounds_and_coefficient_sum(d: int, level: int) -> None:
    """Verify simplex bounds [max(d, level), d + level - 1] and coefficient sum == 1."""
    smolyak_blocks = _import_smolyak_blocks()
    blocks = smolyak_blocks(d, level)  # per D-20261130-pj-4305

    lower = max(d, level)  # per D-20261130-pj-0f6a
    upper = d + level - 1  # per D-20261130-pj-0f6a
    indices = [idx for idx, _ in blocks]
    assert len(indices) == len(set(indices))

    for idx, coeff in blocks:
        assert len(idx) == d
        assert all(i >= 1 for i in idx)
        assert lower <= sum(idx) <= upper  # per D-20261130-pj-0f6a
        assert isinstance(coeff, int) and coeff != 0  # per D-20261130-pj-4305

    assert sum(coeff for _, coeff in blocks) == 1  # per D-20261130-pj-0f6a


# Value: protects=node/weight shapes, domain [-1,1]^d, coordinate zero-snapping, deduplication, zero-weight pruning, and volume conservation; fails_when=nodes lie outside [-1,1], near-zero weights <=1e-14 survive, unmerged duplicate nodes remain, or weights fail to sum to 2^d; why_new=no existing test verifies merged Smolyak node arrays; seam=none
@pytest.mark.parametrize("rule", SUPPORTED_1D_RULES)
@pytest.mark.parametrize("d", [1, 2, 3, 5])
@pytest.mark.parametrize("level", [1, 2, 3, 4])
def test_nodes_weights_shapes_domain_pruning_and_volume(
    rule: str, d: int, level: int
) -> None:
    """Check shapes, [-1, 1]^d bounds, deduplication, pruning, and weight sum 2^d."""
    smolyak_nodes_weights = _import_smolyak_nodes_weights()
    nodes, weights = smolyak_nodes_weights(d, level, rule=rule)  # per D-20261130-pj-a6fe

    assert nodes.ndim == 2
    assert nodes.shape[1] == d
    n_nodes = nodes.shape[0]
    assert n_nodes >= 1
    assert weights.shape == (n_nodes,)

    assert np.all(nodes >= -1.0)
    assert np.all(nodes <= 1.0)
    # Near-zero coordinates must snap to 0.0 (per D-20261130-pj-e4e3)
    assert not np.any((np.abs(nodes) > 0.0) & (np.abs(nodes) < COORD_ZERO_SNAP))
    # Zero-weight nodes must be pruned (per D-20261130-pj-e4e3)
    assert np.all(np.abs(weights) > WEIGHT_PRUNE_TOL)

    # Deduplication key uniqueness at 12 decimal places (per D-20261130-pj-e4e3)
    keys = {tuple(np.round(pt, NODE_ROUND_DECIMALS)) for pt in nodes}
    assert len(keys) == n_nodes

    assert float(np.sum(weights)) == pytest.approx(2.0**d, rel=1e-12)


# Value: protects=hand-verified unique non-zero-weight node counts, Clenshaw-Curtis origin cancellation/net weight, and Gauss L1 weight norm; fails_when=node deduplication misses cos(pi/2)~6e-17, zero-weight pruning keeps cancelled origin at d=3 level=2, or 1D weights are miscomputed; why_new=general invariants cannot catch subtle 1D weight or cancellation errors; seam=none
def test_hand_verified_unique_node_counts_and_weights() -> None:
    """Verify exact unique node counts and hand-calculated weights."""
    smolyak_nodes_weights = _import_smolyak_nodes_weights()

    # d=2, level=2: N=5 for both rules; Gauss sum(|w|) == 12.0
    _, w_22_cc = smolyak_nodes_weights(2, 2, rule="clenshaw_curtis")  # per D-20261130-pj-a6fe
    _, w_22_gl = smolyak_nodes_weights(2, 2, rule="gauss")  # per D-20261130-pj-a6fe
    assert len(w_22_cc) == 5  # per D-20261130-pj-e4e3
    assert len(w_22_gl) == 5  # per D-20261130-pj-e4e3
    assert float(np.sum(np.abs(w_22_gl))) == pytest.approx(12.0, rel=1e-12)

    # d=2, level=3: N=13 for both rules; CC origin weight == -16/45
    pts_23_cc, w_23_cc = smolyak_nodes_weights(2, 3, rule="clenshaw_curtis")
    _, w_23_gl = smolyak_nodes_weights(2, 3, rule="gauss")
    assert len(w_23_cc) == 13  # per D-20261130-pj-e4e3
    assert len(w_23_gl) == 13  # per D-20261130-pj-e4e3
    origin_mask = (pts_23_cc[:, 0] == 0.0) & (pts_23_cc[:, 1] == 0.0)
    assert np.count_nonzero(origin_mask) == 1  # per D-20261130-pj-e4e3
    assert float(w_23_cc[origin_mask][0]) == pytest.approx(-16.0 / 45.0, rel=1e-12)

    # d=3, level=2: CC origin (0,0,0) has net weight -2*(2^3) + 3*(4/3 * 2^2) = 0
    # and is pruned per D-20261130-pj-e4e3, leaving N=6; Gauss keeps origin so N=7
    pts_32_cc, w_32_cc = smolyak_nodes_weights(3, 2, rule="clenshaw_curtis")
    _, w_32_gl = smolyak_nodes_weights(3, 2, rule="gauss")
    assert len(w_32_cc) == 6  # per D-20261130-pj-e4e3
    assert not np.any(np.all(pts_32_cc == 0.0, axis=1))
    assert len(w_32_gl) == 7  # per D-20261130-pj-e4e3

    # d=5, level=3: N=61 for both rules
    _, w_53_cc = smolyak_nodes_weights(5, 3, rule="clenshaw_curtis")
    _, w_53_gl = smolyak_nodes_weights(5, 3, rule="gauss")
    assert len(w_53_cc) == 61  # per D-20261130-pj-e4e3
    assert len(w_53_gl) == 61  # per D-20261130-pj-e4e3


# Value: protects=default 1D basis selection (clenshaw_curtis); fails_when=smolyak or smolyak_nodes_weights defaults to gauss or another rule; why_new=rule default regression could silently pass functional tests that pass rule explicitly; seam=none
def test_default_rule_is_clenshaw_curtis() -> None:
    """Confirm default rule matches rule='clenshaw_curtis' (per D-20261130-pj-a6fe)."""
    smolyak_nodes_weights = _import_smolyak_nodes_weights()
    genz_peak = get_integrand("genz_peak")  # per D-20261130-pj-1c39

    n_def, w_def = smolyak_nodes_weights(3, 3)
    n_cc, w_cc = smolyak_nodes_weights(3, 3, rule=DEFAULT_1D_RULE)  # per D-20261130-pj-a6fe
    assert np.array_equal(n_def, n_cc)
    assert np.allclose(w_def, w_cc, atol=1e-15, rtol=1e-15)

    val_def = smolyak(genz_peak, 3, 3)
    val_cc = smolyak(genz_peak, 3, 3, rule=DEFAULT_1D_RULE)  # per D-20261130-pj-a6fe
    assert val_def == pytest.approx(val_cc, rel=1e-15, abs=1e-15)


# Value: protects=1D reduction A_{1,k} = V_k for Gauss-Legendre; fails_when=1-indexed level k is off by one or tensor/combinatorial assembly breaks at d=1; why_new=verifies direct compatibility with gauss1d.gauss_legendre_nodes_weights; seam=none
@pytest.mark.parametrize("level", [1, 2, 3, 4, 5, 6])
def test_d1_gauss_equivalence(level: int) -> None:
    """For d=1 and rule='gauss', sorted nodes/weights match gauss_legendre_nodes_weights(level)."""
    smolyak_nodes_weights = _import_smolyak_nodes_weights()
    nodes, weights = smolyak_nodes_weights(1, level, rule="gauss")  # per D-20261130-pj-a6fe
    gx, gw = gauss_legendre_nodes_weights(level)  # per D-20261130-pj-0f6a

    order_s = np.argsort(nodes[:, 0])
    order_g = np.argsort(gx)
    assert np.allclose(nodes[order_s, 0], gx[order_g], atol=1e-14, rtol=1e-13)
    assert np.allclose(weights[order_s], gw[order_g], atol=1e-14, rtol=1e-13)


# Value: protects=single vectorized batch evaluation of unique nodes per Contract C1 and D-20261130-pj-e4e3; fails_when=smolyak loops over tensor blocks calling f multiple times or passes unmerged nodes; why_new=cost accounting and C1 batching would silently break even if integral value matched; seam=none
@pytest.mark.parametrize("rule", SUPPORTED_1D_RULES)
def test_smolyak_invokes_integrand_once_with_unique_node_batch(rule: str) -> None:
    """Verify f is called once per smolyak() call with a 2D array of shape (N, d)."""
    smolyak_nodes_weights = _import_smolyak_nodes_weights()
    smooth_product = get_integrand("smooth_product")  # per D-20261130-pj-1c39
    call_shapes: list[tuple[int, ...]] = []

    def spy_integrand(x: np.ndarray) -> np.ndarray:
        assert x.ndim == 2
        call_shapes.append(x.shape)
        return smooth_product(x)

    nodes, _ = smolyak_nodes_weights(3, 3, rule=rule)  # per D-20261130-pj-4305
    estimate = smolyak(spy_integrand, 3, 3, rule=rule)  # per D-20261130-pj-e4e3

    assert len(call_shapes) == 1
    assert call_shapes[0] == nodes.shape == (25, 3)
    assert isinstance(estimate, float)
    assert estimate == pytest.approx(8.0, rel=1e-12)


# Value: protects=exact integration on core constant_one and smooth_product benchmarks across dimensions and rules; fails_when=quadrature weights or 1D rules fail linear/constant exactness in d=2..5; why_new=exercises full end-to-end smolyak() on locked Contract C1 integrands; seam=none
@pytest.mark.parametrize("integrand_name", ["constant_one", "smooth_product"])
@pytest.mark.parametrize("d", [2, 3, 4, 5])
@pytest.mark.parametrize("level", [1, 2, 3])
@pytest.mark.parametrize("rule", SUPPORTED_1D_RULES)
def test_core_constant_and_smooth_product_exact(
    integrand_name: str, d: int, level: int, rule: str
) -> None:
    """Integrate constant_one and smooth_product to 2^d across d=2..5, level=1..3."""
    integrand = get_integrand(integrand_name)  # per D-20261130-pj-1c39
    estimate = smolyak(integrand, d, level, rule=rule)  # per D-20261130-pj-a6fe
    assert estimate == pytest.approx(2.0**d, rel=1e-12)


# Value: protects=total-degree polynomial exactness 2*level - 1 and boundary failure above 2*level - 1; fails_when=level indexing is shifted, cross-terms cancel incorrectly, or 1D exactness falls short of 2*i - 1; why_new=verifies the mathematical exactness claim in D-20261130-pj-0f6a; seam=none
def test_total_degree_polynomial_exactness_and_boundary() -> None:
    """Check total-degree exactness 2*level - 1 (degree 5 at level=3) and degree 4>3 at level=2."""

    def poly_degree_5(x: np.ndarray) -> np.ndarray:
        x1, x2, x3 = x[:, 0], x[:, 1], x[:, 2]
        return (
            x1**4
            + 3.0 * (x1**2) * (x2**2)
            + 2.0 * (x2**2) * (x3**2)
            + (x1**2) * x2 * x3
            + 5.0
        )

    # Integral over [-1, 1]^3: 8/5 + 8/3 + 16/9 + 0 + 40 = 2072/45
    exact_deg5 = 2072.0 / 45.0
    for rule in SUPPORTED_1D_RULES:
        est = smolyak(poly_degree_5, 3, 3, rule=rule)  # per D-20261130-pj-0f6a
        assert est == pytest.approx(exact_deg5, rel=1e-12)

    def poly_degree_4_cross(x: np.ndarray) -> np.ndarray:
        return (x[:, 0] ** 2) * (x[:, 1] ** 2)

    # At d=2, level=2 (total-degree exactness 2*2 - 1 = 3), degree-4 x1^2*x2^2 integrates to 0 under Gauss
    est_deg4 = smolyak(poly_degree_4_cross, 2, 2, rule="gauss")  # per D-20261130-pj-0f6a
    assert est_deg4 == pytest.approx(0.0, abs=1e-12)


# Value: protects=convergence of default nested Clenshaw-Curtis Smolyak on non-separable genz_peak; fails_when=higher-level CC weights lose accuracy or origin-peak nesting degrades; why_new=verifies non-polynomial convergence on the core genz_peak benchmark; seam=none
def test_genz_peak_convergence_d2_clenshaw_curtis() -> None:
    """Error on genz_peak in d=2 decreases from level=2 to level=8 (< 5e-3) under default rule."""
    genz_peak = get_integrand("genz_peak")  # per D-20261130-pj-1c39
    exact = genz_peak.exact_integral(2)
    assert exact is not None

    errors = {
        level: abs(smolyak(genz_peak, 2, level) - exact)  # per D-20261130-pj-a6fe
        for level in (2, 6, 8)
    }
    assert errors[8] < 5e-3
    assert errors[8] < errors[6] < errors[2]
