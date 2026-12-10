import matplotlib

matplotlib.use("Agg")

import pytest

from quad_project.plotting import plot_error_vs_nodes, plot_vs_dimension

FAKE = "results/example_fake.csv"


def test_error_vs_nodes_runs():
    assert plot_error_vs_nodes(FAKE) is not None


@pytest.mark.parametrize("y", ["error", "n_nodes_or_samples", "seconds"])
def test_vs_dimension_runs(y):
    ax = plot_vs_dimension(FAKE, y=y)
    assert len(ax.get_lines()) >= 1


def test_vs_dimension_rejects_bad_column():
    with pytest.raises(ValueError):
        plot_vs_dimension(FAKE, y="value")


def test_make_tables_runs():
    import subprocess, sys
    r = subprocess.run([sys.executable, "scripts/make_tables.py", "--fake"],
                       capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
