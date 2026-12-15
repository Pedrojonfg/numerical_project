/*
 * core.js - numerical kernels for the quadrature demo app.
 * Works as a classic browser script (defines window.Core) and in Node (module.exports).
 * Everything integrates over the box [-1, 1]^d.
 */
(function (root) {
  "use strict";

  // ---------- 1D Gauss-Legendre (Newton iteration on P_n) ----------
  var glCache = {};
  function gaussLegendre(n) {
    if (n < 1) throw new Error("n must be >= 1");
    if (glCache[n]) return glCache[n];
    var x = new Float64Array(n), w = new Float64Array(n);
    var m = Math.floor((n + 1) / 2);
    for (var i = 0; i < m; i++) {
      // Initial guess (Tricomi), then Newton
      var z = Math.cos(Math.PI * (i + 0.75) / (n + 0.5));
      var pp = 0;
      for (var it = 0; it < 100; it++) {
        var p1 = 1, p2 = 0;
        for (var j = 1; j <= n; j++) {
          var p3 = p2; p2 = p1;
          p1 = ((2 * j - 1) * z * p2 - (j - 1) * p3) / j;
        }
        pp = n * (z * p1 - p2) / (z * z - 1);
        var z1 = z;
        z = z1 - p1 / pp;
        if (Math.abs(z - z1) < 1e-15) break;
      }
      // recompute derivative at converged z
      var q1 = 1, q2 = 0;
      for (var k = 1; k <= n; k++) {
        var q3 = q2; q2 = q1;
        q1 = ((2 * k - 1) * z * q2 - (k - 1) * q3) / k;
      }
      pp = n * (z * q1 - q2) / (z * z - 1);
      x[i] = -z; x[n - 1 - i] = z;
      w[i] = w[n - 1 - i] = 2 / ((1 - z * z) * pp * pp);
    }
    if (n % 2 === 1) x[(n - 1) / 2] = 0;
    glCache[n] = { x: x, w: w };
    return glCache[n];
  }

  // ---------- special functions ----------
  // erf via the all-positive series  erf(x) = 2/sqrt(pi) e^{-x^2} sum 2^k x^{2k+1} / (1*3*...*(2k+1))
  function erf(x) {
    var s = x < 0 ? -1 : 1;
    x = Math.abs(x);
    if (x > 6) return s; // erfc(6) ~ 2e-17
    var term = x, sum = x, k = 0;
    while (term > 1e-17 * sum) {
      k++;
      term *= 2 * x * x / (2 * k + 1);
      sum += term;
      if (k > 2000) break;
    }
    return s * 2 / Math.sqrt(Math.PI) * Math.exp(-x * x) * sum;
  }

  // Volume of the unit ball in R^d: V_d = 2*pi/d * V_{d-2}, V_0 = 1, V_1 = 2
  function unitBallVolume(d) {
    var v = d % 2 === 0 ? 1 : 2;
    for (var k = d % 2 === 0 ? 2 : 3; k <= d; k += 2) v *= 2 * Math.PI / k;
    return v;
  }

  // ---------- integrands ----------
  var ROBOT_EXACT = 0.04386380664093;
  var ROBOT_TARGET = [1.0, 0.5], ROBOT_SIGMA = 0.25;

  function robotHand(t1, t2) {
    return [Math.cos(t1) + Math.cos(t1 + t2), Math.sin(t1) + Math.sin(t1 + t2)];
  }
  function robotScoreAngles(t1, t2) {
    var h = robotHand(t1, t2);
    var dx = h[0] - ROBOT_TARGET[0], dy = h[1] - ROBOT_TARGET[1];
    return Math.exp(-(dx * dx + dy * dy) / (ROBOT_SIGMA * ROBOT_SIGMA));
  }

  // makeIntegrand(name, a) -> function(x: array of length d) -> number
  function makeIntegrand(name, a) {
    a = a == null ? 5 : a;
    switch (name) {
      case "constant_one": return function () { return 1; };
      case "smooth_product": return function (x) {
        var p = 1; for (var i = 0; i < x.length; i++) p *= 1 + x[i]; return p;
      };
      case "genz_peak": return function (x) {
        var s = 0; for (var i = 0; i < x.length; i++) s += x[i] * x[i]; return Math.exp(-a * a * s);
      };
      case "unit_ball_indicator": return function (x) {
        var s = 0; for (var i = 0; i < x.length; i++) s += x[i] * x[i]; return s <= 1 ? 1 : 0;
      };
      case "robot_2r_soft": return function (x) {
        return robotScoreAngles(Math.PI * x[0], Math.PI * x[1]);
      };
      default: throw new Error("unknown integrand " + name);
    }
  }

  function exactIntegral(name, d, a) {
    a = a == null ? 5 : a;
    switch (name) {
      case "constant_one": return Math.pow(2, d);
      case "smooth_product": return Math.pow(2, d);
      case "genz_peak": return Math.pow(Math.sqrt(Math.PI) / a * erf(a), d);
      case "unit_ball_indicator": return unitBallVolume(d);
      case "robot_2r_soft": return ROBOT_EXACT;
      default: return null;
    }
  }

  // ---------- seeded random numbers (mulberry32) ----------
  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- Monte Carlo (incremental, so the UI can run it in chunks) ----------
  // state = mcStart(f, d, seed); mcStep(state, k) adds k samples; mcEstimate(state)
  function mcStart(f, d, seed) {
    return { f: f, d: d, rand: rng(seed), n: 0, sum: 0, sumsq: 0, x: new Array(d) };
  }
  function mcStep(st, k) {
    var f = st.f, d = st.d, x = st.x, r = st.rand, s = 0, s2 = 0;
    for (var i = 0; i < k; i++) {
      for (var j = 0; j < d; j++) x[j] = 2 * r() - 1;
      var v = f(x);
      s += v; s2 += v * v;
    }
    st.sum += s; st.sumsq += s2; st.n += k;
    return st;
  }
  function mcEstimate(st) {
    var vol = Math.pow(2, st.d);
    var mean = st.sum / st.n;
    var varf = Math.max(st.sumsq / st.n - mean * mean, 0);
    return { value: vol * mean, stderr: vol * Math.sqrt(varf / st.n), n: st.n };
  }
  function monteCarlo(f, d, N, seed) {
    var st = mcStart(f, d, seed == null ? 0 : seed);
    mcStep(st, N);
    return mcEstimate(st);
  }

  // ---------- tensor Gauss-Legendre (incremental odometer over n^d nodes) ----------
  function tensorStart(f, d, n) {
    var gl = gaussLegendre(n);
    return { f: f, d: d, n: n, gl: gl, idx: new Int32Array(d), x: new Array(d),
             total: Math.pow(n, d), done: 0, sum: 0, finished: false };
  }
  function tensorStep(st, k) {
    var d = st.d, n = st.n, idx = st.idx, x = st.x, gx = st.gl.x, gw = st.gl.w, f = st.f;
    var s = 0, c = 0;
    while (c < k && !st.finished) {
      var w = 1;
      for (var j = 0; j < d; j++) { x[j] = gx[idx[j]]; w *= gw[idx[j]]; }
      s += w * f(x);
      c++;
      // advance odometer
      var p = 0;
      while (p < d) {
        idx[p]++;
        if (idx[p] < n) break;
        idx[p] = 0; p++;
      }
      if (p === d) st.finished = true;
    }
    st.sum += s; st.done += c;
    return st;
  }
  function tensorGauss(f, d, n) {
    var st = tensorStart(f, d, n);
    tensorStep(st, Infinity);
    return st.sum;
  }

  // ---------- number formatting ----------
  var WORDS = [[1e15, "quadrillion"], [1e12, "trillion"], [1e9, "billion"], [1e6, "million"], [1e3, "thousand"]];
  function inWords(v) {
    if (!isFinite(v)) return "infinitely many";
    if (v < 1000) return String(Math.round(v));
    if (v >= 1e18) {
      var e = Math.floor(Math.log10(v));
      var m = v / Math.pow(10, e);
      return "about " + (m >= 9.95 ? "10" : m.toFixed(1)) + " × 10^" + e;
    }
    for (var i = 0; i < WORDS.length; i++) {
      if (v >= WORDS[i][0]) {
        var q = v / WORDS[i][0];
        var txt = q >= 100 ? Math.round(q).toString() : q >= 10 ? q.toFixed(0) : q.toFixed(1).replace(/\.0$/, "");
        return (Number.isInteger(v) && Number(txt) * WORDS[i][0] === v ? "" : "about ") + txt + " " + WORDS[i][1];
      }
    }
    return String(v);
  }
  function sci(v, digits) {
    if (v === 0) return "0";
    if (!isFinite(v)) return String(v);
    digits = digits == null ? 2 : digits;
    var a = Math.abs(v);
    if (a >= 1e-3 && a < 1e5) return v.toPrecision(digits + 1).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
    var e = Math.floor(Math.log10(a));
    var m = v / Math.pow(10, e);
    if (Math.abs(m) >= 9.995) { m /= 10; e++; }
    return m.toFixed(digits - 1 < 0 ? 0 : digits - 1) + "e" + e;
  }

  var Core = {
    gaussLegendre: gaussLegendre, erf: erf, unitBallVolume: unitBallVolume,
    makeIntegrand: makeIntegrand, exactIntegral: exactIntegral, rng: rng,
    mcStart: mcStart, mcStep: mcStep, mcEstimate: mcEstimate, monteCarlo: monteCarlo,
    tensorStart: tensorStart, tensorStep: tensorStep, tensorGauss: tensorGauss,
    robotHand: robotHand, robotScoreAngles: robotScoreAngles,
    ROBOT_EXACT: ROBOT_EXACT, ROBOT_TARGET: ROBOT_TARGET, ROBOT_SIGMA: ROBOT_SIGMA,
    NODE_LIMIT: 2000000, inWords: inWords, sci: sci
  };
  if (typeof module !== "undefined" && module.exports) module.exports = Core;
  else root.Core = Core;
})(typeof window !== "undefined" ? window : this);
