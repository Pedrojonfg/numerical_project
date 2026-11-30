# 00 · The 60-second shared story (everyone knows this)

1. In class we integrate by evaluating the function at a few smart points (Gauss–Legendre) — brilliant in **one** variable.
2. In **d** variables the obvious move is a grid of all combinations: with n points per direction that is **n^d** evaluations. It explodes.
3. So we race three ideas on the **same test problems**, on the same cube [−1,1]^d: the **full grid** (Kai), **random darts / Monte Carlo** (Mario, the honest baseline), and a **thinner clever grid / Smolyak** (Pedro).
4. Finally a small **two-joint robot arm**: a smooth "how close is the hand to the target?" score, integrated over all joint angles.
5. Recommendation: smooth + low dimension → grid; smooth + moderate dimension → sparse grid; rough or very high dimension → Monte Carlo.

**Don't say:** "Monte Carlo is the best." / "Smolyak always beats the grid."
