# 11 · How do we run the demo / read the plots?  — owner: **Bhuvi**

**Run.** From the repo root: `pip install -e ".[dev]"`, then `bash notebooks/demo_regenerate_results.sh` (about 3 minutes — `results/*.csv` is git-ignored, so it must be generated once per machine), then open `notebooks/demo_load_results.ipynb` and *Run all*. The notebook only reads `results/*.csv`; if a method's file is missing its curve is just absent.

**Read a plot.** x-axis = how many function evaluations we paid; y-axis = relative error, i.e. distance from the exact answer divided by the exact answer (log scale). Lower-left is better. A straight line = fixed convergence order; a curve that drops to the floor = (nearly) exact. Titles say **[SAMPLE DATA]** when only the placeholder file is present.

**If something breaks live.** Say "let me show the saved figure" and switch to the backup geometry notebook (`notebooks/backup_geometry.ipynb`) — it doesn't need any CSV.
