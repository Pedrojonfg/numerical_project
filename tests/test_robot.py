import numpy as np

from quad_project.robot.soft_reach import Robot2RSoftReach


def test_output_shape():
    f = Robot2RSoftReach()
    x = np.zeros((7, 2))
    assert f(x).shape == (7,)


def test_stretched_arm_matches_hand_computation():
    # x = (0, 0) -> both angles 0 -> hand at (2, 0)
    f = Robot2RSoftReach()
    expected = np.exp(-((2.0 - 1.0) ** 2 + (0.0 - 0.5) ** 2) / 0.25**2)
    assert np.isclose(f(np.array([[0.0, 0.0]]))[0], expected)


def test_score_is_one_when_hand_on_target():
    # target on the stretched-arm position -> score exactly 1
    f = Robot2RSoftReach(target=(2.0, 0.0))
    assert np.isclose(f(np.array([[0.0, 0.0]]))[0], 1.0)


def test_scores_between_zero_and_one():
    f = Robot2RSoftReach()
    x = 2 * np.random.default_rng(0).random((1000, 2)) - 1
    s = f(x)
    assert np.all(s >= 0.0) and np.all(s <= 1.0)


def test_rejects_wrong_dimension():
    f = Robot2RSoftReach()
    try:
        f(np.zeros((3, 3)))
    except ValueError:
        return
    raise AssertionError("expected ValueError for d != 2")