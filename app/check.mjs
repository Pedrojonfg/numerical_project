// Numerical checks for app/core.js and app/data.js.
// Run from the repo root:   node app/check.mjs
// The block between BEGIN CHECKS / END CHECKS uses no Node APIs, so the same
// assertions can also run inside a browser page.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const Core = require(join(here, "core.js"));
const sandbox = { window: {} };
vm.runInNewContext(readFileSync(join(here, "data.js"), "utf8"), sandbox);
const DATA = sandbox.window.DATA;

// BEGIN CHECKS
function runChecks(Core, DATA, log) {
  let failed = 0, passed = 0;
  function check(name, ok, detail) {
    if (ok) passed++; else failed++;
    log((ok ? "PASS  " : "FAIL  ") + name + (detail ? "   [" + detail + "]" : ""));
  }
  const close = (a, b, rtol) => Math.abs(a - b) <= rtol * Math.max(1, Math.abs(b));

  // 1. n-point Gauss-Legendre is exact up to degree 2n-1
  let worst = 0;
  for (let n = 1; n <= 30; n++) {
    const { x, w } = Core.gaussLegendre(n);
    for (const p of [2 * n - 1, 2 * n - 2]) {
      let s = 0;
      for (let i = 0; i < n; i++) s += w[i] * Math.pow(x[i], p);
      const exact = p % 2 === 1 ? 0 : 2 / (p + 1);
      worst = Math.max(worst, Math.abs(s - exact));
    }
  }
  check("Gauss-Legendre n = 1..30 integrates x^(2n-1) and x^(2n-2) exactly", worst < 1e-13, "max error " + worst.toExponential(2));

  // 2. tensor Gauss on smooth_product, d = 3, n = 2 gives 2^3
  const tg = Core.tensorGauss(Core.makeIntegrand("smooth_product"), 3, 2);
  check("tensor Gauss smooth_product d=3 n=2 equals 8", close(tg, 8, 1e-14), "got " + tg);

  // 3. unit-ball volumes
  check("unit-ball volume d=2 is pi", close(Core.unitBallVolume(2), Math.PI, 1e-15), String(Core.unitBallVolume(2)));
  check("unit-ball volume d=3 is 4pi/3", close(Core.unitBallVolume(3), 4 * Math.PI / 3, 1e-15), String(Core.unitBallVolume(3)));

  // 4. seeded Monte Carlo, smooth_product d=5, 100,000 samples within 5% of 32
  const mc = Core.monteCarlo(Core.makeIntegrand("smooth_product"), 5, 100000, 42);
  check("seeded Monte Carlo smooth_product d=5 N=1e5 within 5% of 32", Math.abs(mc.value - 32) / 32 < 0.05, "got " + mc.value.toFixed(4));
  const mc2 = Core.monteCarlo(Core.makeIntegrand("smooth_product"), 5, 100000, 42);
  check("Monte Carlo is reproducible for a fixed seed", mc.value === mc2.value);

  // 5. robot integral with tensor Gauss n = 60 per axis
  const rob = Core.tensorGauss(Core.makeIntegrand("robot_2r_soft"), 2, 60);
  check("tensor Gauss n=60 reproduces robot value 0.04386380664093 to 6 digits", Math.abs(rob - 0.04386380664093) < 5e-7 * 0.0438638, "got " + rob.toPrecision(14));

  // 6. exact values used by the app agree with data.js (Genz uses erf)
  const g5 = Core.exactIntegral("genz_peak", 5, 5);
  check("Genz exact (erf) matches data.js for d=5", close(g5, DATA.exact["genz_peak|5"], 1e-12), g5 + " vs " + DATA.exact["genz_peak|5"]);
  check("erf(1) = 0.8427007929497149", close(Core.erf(1), 0.8427007929497149, 1e-14), String(Core.erf(1)));

  // 7. data.js loads and summarises all 1,686 rows
  check("data.js loads", !!DATA && !!DATA.meta);
  check("data.js summarises 1,686 rows", DATA.meta.rows_total === 1686, "rows_total = " + DATA.meta.rows_total);
  check("data.js has no example_fake.csv", !("example_fake.csv" in DATA.meta.rows_by_file));
  const mcSeeds = DATA.mc["monte_carlo|genz_peak|5"];
  check("Monte Carlo summary has 10 seeds per budget", !!mcSeeds && mcSeeds.every(r => r[4] === 10));
  const robMC = DATA.mc["robot_monte_carlo|robot_2r_soft|2"];
  check("robot Monte Carlo summary has 30 seeds per budget", !!robMC && robMC.every(r => r[4] === 30));
  const q = mcSeeds.every(r => r[2] <= r[1] && r[1] <= r[3]);
  check("Monte Carlo q25 <= median <= q75", q);

  log(passed + " passed, " + failed + " failed");
  return failed;
}
// END CHECKS

const failed = runChecks(Core, DATA, console.log);
process.exit(failed ? 1 : 0);
