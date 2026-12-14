# 05 · Why this robot integral?  — owner: **Mario**

**20-second answer.** A planar two-joint arm has joint angles (θ1, θ2); forward kinematics gives the hand position p(θ). Instead of a hard yes/no "can it reach the target?" we use a **smooth soft score** φ(‖p(θ) − target‖), e.g. exp(−r²/σ²): large when the hand is near the target, small when far. Integrating that over all joint settings tells us how much of the arm's configuration space "serves" the target — a number engineers actually use.

**Our setting.** Both links have length 1, both joints range over [−π, π], the target is the point (1, 0.5), and the score is exp(−r²/σ²) with σ = 0.25. The integral is about 0.0439.

**Why smooth, not a yes/no map?** A hard reachability indicator has a jump, which breaks Gauss's smoothness assumption and makes every method harder (card 08). A soft score keeps the problem fair and still meaningful.

**How it plugs in.** Joint ranges are mapped into [−1,1]^2 *inside* the integrand, so every method calls it exactly like a test function (contract C3).

**Don't say:** "This shows the curse of dimensionality." It's 2-D — see card 06.
