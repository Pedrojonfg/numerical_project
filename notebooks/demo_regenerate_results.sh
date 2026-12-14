#!/usr/bin/env bash
# Regenerates every results/*.csv the demo reads (they are git-ignored). Run from the repo root:
#   bash notebooks/demo_regenerate_results.sh
set -euo pipefail
cd "$(dirname "$0")/.."
rm -f results/monte_carlo.csv results/robot_monte_carlo.csv
python -m quad_project.rules.tensor_experiments   # results/tensor_gauss.csv (+ figures)   ~10 s
python scripts/run_mc.py                          # results/monte_carlo.csv
python scripts/run_robot_mc.py                    # results/robot_monte_carlo.csv
python scripts/run_robot_smolyak.py               # results/robot_smolyak.csv
python scripts/run_discontinuous.py               # results/discontinuous.csv
python -m quad_project.rules.smolyak              # results/smolyak.csv, smolyak_gauss.csv   ~2 min
echo "Done. Open notebooks/demo_load_results.ipynb"
