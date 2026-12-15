/* present.js - presentation mode. Needs data.js, core.js, charts.js (same as app.js).
 * Static slides are drawn once, the first time they are shown (or just before).
 * Demo slides load index.html in an iframe the first time they are shown. */
(function () {
  "use strict";
  var D = window.DATA, C = window.Core;
  var FLOOR = 1e-16;
  var COL = { tensor: "#1F5FA8", monte_carlo: "#2F7D57", smolyak: "#B4540A", smolyak_gauss: "#6B3E26", ref: "#555B66", limit: "#A3262A",
              ink: "#14213D", muted: "#4A5468", grid: "#DDD7CA", panel: "#FFFDF8" };
  var MARK = { tensor: "circle", monte_carlo: "square", smolyak: "triangle", smolyak_gauss: "diamond" };
  var NAME = { tensor: "Tensor Gauss–Legendre", monte_carlo: "Monte Carlo", smolyak: "Smolyak (Clenshaw–Curtis)", smolyak_gauss: "Smolyak (Gauss)" };
  // App header height (title + one row of tabs), measured at 142.5px in Edge at 1280-1920px wide; hidden on demo slides.
  var APP_HEAD = 144;

  function $(id) { return document.getElementById(id); }
  function fmtInt(v) { return Math.round(v).toLocaleString("en-US"); }
  function last(a) { return a[a.length - 1]; }
  function sciHtml(v) { // 2.1e-3 -> 2.1×10<sup>−3</sup>
    var s = C.sci(v, 2);
    if (s.indexOf("e") < 0) return s;
    var p = s.split("e");
    return (p[0] === "1.0" ? "" : p[0] + "×") + "10<sup>" + p[1].replace("-", "−") + "</sup>";
  }

  // ---------------- small SVG helpers ----------------
  var NS = "http://www.w3.org/2000/svg";
  function svgEl(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function newSvg(box, w, h, label) {
    box.innerHTML = "";
    return svgEl("svg", { viewBox: "0 0 " + w + " " + h, role: "img", "aria-label": label }, box);
  }
  function text(parent, x, y, str, attrs) {
    var a = { x: x, y: y, "text-anchor": "middle", "font-size": 26, fill: COL.ink };
    for (var k in attrs || {}) a[k] = attrs[k];
    var t = svgEl("text", a, parent);
    t.textContent = str;
    return t;
  }
  function tip(parent, str) { svgEl("title", {}, parent).textContent = str; }

  // recorded series for (integrand, d), same keys as app.js
  function recorded(I, d) {
    var disc = I === "unit_ball_indicator";
    return {
      tensor: D.det[(disc ? "discontinuous" : "tensor_gauss") + "|tensor|" + I + "|" + d] || null,
      smolyak: D.det[(disc ? "discontinuous" : "smolyak") + "|smolyak|" + I + "|" + d] || null,
      smolyak_gauss: D.det[(disc ? "discontinuous" : "smolyak_gauss") + "|smolyak_gauss|" + I + "|" + d] || null,
      monte_carlo: D.mc[(disc ? "discontinuous" : "monte_carlo") + "|" + I + "|" + d] || null
    };
  }
  // first recorded budget with error (median for MC) <= tol * |exact|
  function budget(rows, exact, isMC, tol) {
    if (!rows) return null;
    for (var i = 0; i < rows.length; i++) if (rows[i][isMC ? 1 : 2] <= tol * Math.abs(exact)) return rows[i];
    return null;
  }
  // error-vs-budget series for Charts.plot; sc = 1/|exact| for relative error
  function methodSeries(R, sc, opts) {
    opts = opts || {};
    var E = function (e) { return Math.max(e * sc, FLOOR); };
    var out = [];
    ["tensor", "smolyak", "smolyak_gauss"].forEach(function (m) {
      if (!R[m] || (opts.skip && opts.skip.indexOf(m) >= 0)) return;
      out.push({ name: NAME[m], color: COL[m], marker: MARK[m], r: 7, width: 3.5, pts: R[m].map(function (r) { return [r[0], E(r[2]), r[1]]; }),
        tip: function (p) { return fmtInt(p[0]) + " nodes<br>error " + C.sci(p[1], 3) + "<br>estimate " + C.sci(p[2], 6); } });
    });
    if (R.monte_carlo) {
      var mc = R.monte_carlo;
      out.push({ name: "Monte Carlo (median of " + mc[0][4] + " seeds, band 25–75%)", color: COL.monte_carlo, marker: MARK.monte_carlo, r: 7, width: 3.5,
        pts: mc.map(function (r) { return [r[0], E(r[1])]; }), band: mc.map(function (r) { return [r[0], E(r[2]), E(r[3])]; }),
        tip: function (p) { return fmtInt(p[0]) + " samples<br>median error " + C.sci(p[1], 3); } });
    }
    return out;
  }

  // ---------------- slide renderers ----------------
  var R = {};

  // The question: 1-D Gauss-Legendre points, dot area ~ weight
  R.question = function () {
    var n = 5, gl = C.gaussLegendre(n), W = 1000, H = 150, x0 = 100, x1 = 900;
    var svg = newSvg($("q-strip"), W, H, "Five Gauss–Legendre points on [−1, 1]");
    var X = function (x) { return x0 + (x + 1) / 2 * (x1 - x0); };
    svgEl("line", { x1: x0, x2: x1, y1: 70, y2: 70, stroke: COL.ink, "stroke-width": 3 }, svg);
    [-1, 0, 1].forEach(function (v) {
      svgEl("line", { x1: X(v), x2: X(v), y1: 58, y2: 82, stroke: COL.ink, "stroke-width": 3 }, svg);
      text(svg, X(v), 125, v === -1 ? "−1" : String(v), { fill: COL.muted });
    });
    for (var i = 0; i < n; i++) {
      var c = svgEl("circle", { cx: X(gl.x[i]), cy: 70, r: 34 * Math.sqrt(gl.w[i] / 0.6), fill: COL.tensor, stroke: COL.panel, "stroke-width": 2 }, svg);
      tip(c, "x = " + gl.x[i].toFixed(4) + ", weight " + gl.w[i].toFixed(4));
    }
  };

  // Grid growth: 1-D, 2-D, 3-D tensor grids of n = 5 Gauss points
  R.gridGrowth = function () {
    var n = 5, gl = C.gaussLegendre(n), W = 1400, H = 600;
    var svg = newSvg($("g-grow"), W, H, "Tensor grids with 5 points per axis in 1, 2 and 3 dimensions");
    var dot = function (x, y, r, op) { svgEl("circle", { cx: x, cy: y, r: r, fill: COL.tensor, opacity: op || 1, stroke: COL.panel, "stroke-width": 1.5 }, svg); };
    var S = 150; // half-size of a panel
    // 1-D
    var cx = 200, cy = 280, i, j, k;
    svgEl("line", { x1: cx - S, x2: cx + S, y1: cy, y2: cy, stroke: COL.grid, "stroke-width": 3 }, svg);
    for (i = 0; i < n; i++) dot(cx + gl.x[i] * S, cy, 12);
    // 2-D
    cx = 660;
    svgEl("rect", { x: cx - S, y: cy - S, width: 2 * S, height: 2 * S, fill: "none", stroke: COL.grid, "stroke-width": 3 }, svg);
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) dot(cx + gl.x[i] * S, cy - gl.x[j] * S, 11);
    // 3-D (oblique projection, far points lighter)
    cx = 1130;
    var P = function (x, y, z) { return [cx + x * S * 0.8 + z * S * 0.42, cy - y * S * 0.8 - z * S * 0.42]; };
    var corners = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
    [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(function (e) {
      var a = P.apply(null, corners[e[0]]), b = P.apply(null, corners[e[1]]);
      svgEl("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: COL.grid, "stroke-width": 2.5 }, svg);
    });
    for (k = n - 1; k >= 0; k--) for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
      var p = P(gl.x[i], gl.x[j], gl.x[k]);
      dot(p[0], p[1], 8, 0.35 + 0.65 * (1 - (gl.x[k] + 1) / 2));
    }
    [[200, 1], [660, 2], [1130, 3]].forEach(function (q) {
      text(svg, q[0], 520, "d = " + q[1], { "font-size": 30, fill: COL.muted });
      text(svg, q[0], 572, q[1] > 1 ? "5^" + q[1] + " = " + Math.pow(5, q[1]) + " nodes" : "5 nodes", { "font-size": 36, "font-weight": 700 });
    });
    // replace "5^d" with a real superscript
    [].forEach.call(svg.querySelectorAll("text"), function (t) {
      var m = /^5\^(\d) = (.*)$/.exec(t.textContent);
      if (!m) return;
      t.textContent = "5";
      svgEl("tspan", { dy: -14, "font-size": 24 }, t).textContent = m[1];
      svgEl("tspan", { dy: 14 }, t).textContent = " = " + m[2];
    });
  };

  // n^d against d with the 2-million-node limit
  R.curseChart = function () {
    var ds = []; for (var i = 1; i <= 20; i++) ds.push(i);
    var series = [3, 5, 10].map(function (m, k) {
      return { name: "n = " + m + " points per axis", color: ["#8FB3DA", "#4F7FBE", COL.tensor][k], width: [3, 3.5, 5][k], marker: k === 2 ? "circle" : "none", r: 6,
        pts: ds.map(function (d) { return [d, Math.pow(m, d)]; }), label: "n = " + m,
        tip: function (p) { return "d = " + p[0] + ": " + m + "<sup>" + p[0] + "</sup> = " + C.inWords(p[1]) + " nodes"; } };
    });
    Charts.plot($("c-chart"), {
      xLabel: "dimension d", yLabel: "number of nodes (log scale)", yLog: true, xInt: true,
      xDomain: [1, 20.5], yDomain: [1, 1e22], series: series,
      hlines: [{ y: C.NODE_LIMIT, label: "our limit: 2 million nodes", name: "2-million-node limit", color: COL.limit }]
    });
  };

  // tensor Gauss on genz_peak, one curve per d (the report's tensor figure)
  R.tensorPeak = function () {
    var ds = [2, 3, 4, 5, 6], ramp = ["#8FB3DA", "#5F92C9", COL.tensor, "#18477E", "#0F2C52"];
    var hit = {};
    var series = ds.map(function (d, k) {
      var rows = D.det["tensor_gauss|tensor|genz_peak|" + d];
      var first = null;
      rows.forEach(function (r) { if (!first && r[2] < 1e-6) first = r; });
      hit[d] = first;
      return { name: "d = " + d, color: ramp[k], width: 3, marker: "circle", r: 4.5, label: "d = " + d, noLegend: true,
        pts: rows.map(function (r) { return [r[0], Math.max(r[2], FLOOR)]; }),
        tip: function (p) { return fmtInt(p[0]) + " nodes (" + Math.round(Math.pow(p[0], 1 / d)) + " per axis)<br>absolute error " + C.sci(p[1], 3); } };
    });
    Charts.plot($("tp-chart"), {
      xLabel: "tensor nodes (log scale)", yLabel: "absolute error (log scale)", xLog: true, yLog: true,
      xDomain: [1, 1e7], yDomain: [1e-16, 10], series: series,
      hlines: [{ y: 1e-6, label: "error 10⁻⁶", color: COL.limit }]
    });
    var reached = ds.filter(function (d) { return hit[d]; });
    var notReached = ds.filter(function (d) { return !hit[d]; });
    var lastD = reached[reached.length - 1];
    $("tp-title").innerHTML = "Error below 10<sup>−6</sup> on a sharp peak: <b>" + fmtInt(hit[2][0]) + "</b> nodes in 2-D, <b>" +
      C.inWords(hit[lastD][0]).replace("about ", "") + "</b> in " + lastD + "-D, out of reach from " + notReached[0] + "-D";
  };

  // three point sets with (almost) the same budget
  R.pointSets = function () {
    var S = 440, pad = 18;
    function frame(id, label) {
      var svg = newSvg($(id), S, S, label);
      svgEl("rect", { x: 1, y: 1, width: S - 2, height: S - 2, rx: 12, fill: COL.panel, stroke: COL.grid, "stroke-width": 2 }, svg);
      return svg;
    }
    var P = function (v) { return pad + (v + 1) / 2 * (S - 2 * pad); };
    function dots(svg, pts, color) {
      pts.forEach(function (p) { svgEl("circle", { cx: P(p[0]), cy: P(-p[1]), r: 5.5, fill: color }, svg); });
    }
    // tensor 12 x 12
    var n = 12, gl = C.gaussLegendre(n), t = [];
    for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) t.push([gl.x[i], gl.x[j]]);
    // Smolyak (Clenshaw-Curtis) d = 2, level 6: union of CC grids with i1 + i2 <= level + 1
    var level = 6, seen = {}, sm = [];
    function cc(i) {
      if (i === 1) return [0];
      var m = Math.pow(2, i - 1) + 1, out = [];
      for (var k = 0; k < m; k++) { var x = -Math.cos(Math.PI * k / (m - 1)); out.push(Math.abs(x) < 1e-15 ? 0 : x); }
      return out;
    }
    for (var i1 = 1; i1 <= level; i1++) for (var i2 = 1; i1 + i2 <= level + 1; i2++) {
      cc(i1).forEach(function (a) { cc(i2).forEach(function (b) {
        var key = a.toFixed(12) + "," + b.toFixed(12);
        if (!seen[key]) { seen[key] = true; sm.push([a, b]); }
      }); });
    }
    // Monte Carlo, same count as Smolyak, fixed seed
    var r = C.rng(7), mc = [];
    for (var q = 0; q < sm.length; q++) mc.push([2 * r() - 1, 2 * r() - 1]);
    dots(frame("ps-tensor", "Tensor grid, " + t.length + " nodes"), t, COL.tensor);
    dots(frame("ps-mc", "Random points, " + mc.length), mc, COL.monte_carlo);
    dots(frame("ps-smol", "Sparse grid, " + sm.length + " nodes"), sm, COL.smolyak);
    var rec = D.det["smolyak|smolyak|smooth_product|2"][level - 1][0];
    var cap = [["ps-tensor", n + " × " + n + " = " + t.length + " nodes"], ["ps-mc", mc.length + " samples"],
               ["ps-smol", "level " + level + ": " + sm.length + " nodes" + (rec === sm.length ? "" : " (recorded " + rec + ")")]];
    cap.forEach(function (c) {
      var p = document.createElement("p");
      p.className = "count"; p.textContent = c[1]; p.style.cssText = "font-size:24px;font-weight:700;margin:8px 0 0;color:#14213D";
      $(c[0]).appendChild(p);
    });
  };

  // Monte Carlo: median relative error vs N for smooth_product, one line per d
  R.mcRate = function () {
    var ds = [1, 2, 5, 10, 20].filter(function (d) { return D.mc["monte_carlo|smooth_product|" + d]; });
    var ramp = ["#A9D3BC", "#76B593", "#4C9870", COL.monte_carlo, "#1C5239"];
    var series = ds.map(function (d, k) {
      var rows = D.mc["monte_carlo|smooth_product|" + d], ex = D.exact["smooth_product|" + d];
      return { name: "d = " + d, color: ramp[k], width: 3.5, marker: "square", r: 6,
        pts: rows.map(function (r) { return [r[0], r[1] / ex]; }),
        tip: function (p) { return fmtInt(p[0]) + " samples<br>median relative error " + C.sci(p[1], 3); } };
    });
    // N^-1/2 reference through the d = 5 start
    var r5 = D.mc["monte_carlo|smooth_product|5"], c0 = r5[0][1] / 32 * Math.sqrt(r5[0][0]), ref = [];
    for (var x = 100; x <= 1e5 * 1.01; x *= 1.5) ref.push([x, c0 / Math.sqrt(x)]);
    series.push({ name: "slope −1/2 (error ∝ 1/√N)", color: COL.ref, dash: "6 7", width: 2.5, pts: ref, noTip: true });
    Charts.plot($("mc-chart"), {
      xLabel: "samples N (log scale)", yLabel: "median relative error (log scale)", xLog: true, yLog: true,
      xDomain: [50, 2e5], series: series
    });
    // fitted slope at d = 5 from the medians
    var pts = r5.map(function (r) { return [Math.log10(r[0]), Math.log10(r[1])]; }), n = pts.length, sx = 0, sy = 0, sxx = 0, sxy = 0;
    pts.forEach(function (p) { sx += p[0]; sy += p[1]; sxx += p[0] * p[0]; sxy += p[0] * p[1]; });
    var slope = (n * sxy - sx * sy) / (n * sxx - sx * sx);
    $("mc-cap").innerHTML = "Smooth product, median of " + r5[0][4] + " seeds. Fitted slope of the medians at d = 5: <b>" + slope.toFixed(2).replace("-", "−") +
      "</b>. The dimension only moves the constant.";
  };

  // horizontal log-scale bars
  function hbars(box, rows, o) {
    var W = 1300, rowH = o.rowH || 78, top = 10, left = o.left || 380, right = 210, H = top + rows.length * rowH + 50;
    var svg = newSvg(box, W, H, o.label);
    var lo = Math.log10(o.min), hi = Math.log10(o.max);
    var X = function (v) { return left + (Math.log10(Math.max(v, o.min)) - lo) / (hi - lo) * (W - left - right); };
    for (var e = Math.ceil(lo); e <= hi; e++) {
      svgEl("line", { x1: X(Math.pow(10, e)), x2: X(Math.pow(10, e)), y1: top, y2: top + rows.length * rowH, stroke: COL.grid, "stroke-width": 1.5 }, svg);
      var tl = text(svg, X(Math.pow(10, e)), H - 14, "", { "font-size": 22, fill: COL.muted });
      if (e === 0) tl.textContent = "1"; else if (e === 1) tl.textContent = "10";
      else { tl.textContent = "10"; svgEl("tspan", { dy: -10, "font-size": 16 }, tl).textContent = String(e).replace("-", "−"); }
    }
    rows.forEach(function (r, i) {
      var y = top + i * rowH, bh = rowH - 26;
      if (r.group) text(svg, 0, y + rowH / 2 + 9, r.group, { "text-anchor": "start", "font-size": 28, "font-weight": 700 });
      text(svg, left - 16, y + rowH / 2 + 9, r.label, { "text-anchor": "end", "font-size": 25 });
      var w = Math.max(X(r.value) - left, 6);
      var b = svgEl("rect", { x: left, y: y + 13, width: w, height: bh, rx: 4, fill: r.color }, svg);
      tip(b, r.label + ": " + r.tipText);
      text(svg, left + w + 12, y + rowH / 2 + 9, r.valueText, { "text-anchor": "start", "font-size": 27, "font-weight": 700 });
    });
    return svg;
  }

  // Smolyak vs full grid node counts (smooth_product, level 4 vs 4 points per axis)
  R.smolNodes = function () {
    var rows = [], ds = [5, 10, 20], k = 4;
    ds.forEach(function (d) {
      var sm = D.det["smolyak|smolyak|smooth_product|" + d][k - 1], full = Math.pow(k, d);
      rows.push({ group: "d = " + d, label: "full grid 4 per axis", value: full, color: COL.tensor, valueText: C.inWords(full).replace("about ", "≈ "), tipText: fmtInt(full) + " nodes" });
      rows.push({ label: "Smolyak level 4", value: sm[0], color: COL.smolyak, valueText: fmtInt(sm[0]), tipText: fmtInt(sm[0]) + " nodes, error " + C.sci(sm[2], 2) });
    });
    hbars($("sn-bars"), rows, { min: 10, max: 1e13, label: "Node counts: full tensor grid against Smolyak sparse grid", rowH: 74 });
    var s10 = D.det["smolyak|smolyak|smooth_product|10"][k - 1];
    $("sn-title").innerHTML = "Smolyak in 10-D: <b>" + fmtInt(s10[0]) + "</b> nodes instead of " + fmtInt(Math.pow(4, 10));
    $("sn-cap").innerHTML = "Both rules have per-axis exactness 2·4 − 1 = 7. The sparse grid keeps the low total degrees and drops most mixed ones. " +
      "On the smooth product it is exact to rounding (relative error " + sciHtml(Math.max(s10[2] / 1024, 1e-16)) + " at d = 10).";
  };

  // results: smooth_product, d = 10, relative error
  R.resSmooth = function () {
    var d = 10, ex = D.exact["smooth_product|" + d], Rr = recorded("smooth_product", d);
    Charts.plot($("rs-chart"), {
      xLabel: "nodes or samples N (log scale)", yLabel: "relative error (log scale)", xLog: true, yLog: true,
      series: methodSeries(Rr, 1 / ex), xDomain: [1, 1e7],
      hlines: [{ y: 0.01, label: "1% error", name: "1% target", color: COL.limit }]
    });
    var worst = 0;
    ["tensor", "smolyak", "smolyak_gauss"].forEach(function (m) { Rr[m].forEach(function (r) { worst = Math.max(worst, r[2] / ex); }); });
    var mc = last(Rr.monte_carlo);
    $("rs-title").innerHTML = "Smooth, 10-D: the grids are exact, Monte Carlo is <b>" + (100 * mc[1] / ex).toFixed(2) + "%</b> off";
    $("rs-cap").innerHTML = "f = (1 + x<sub>1</sub>)···(1 + x<sub>10</sub>) is linear in each variable, so even one midpoint node is exact. " +
      "Grid errors ≤ " + sciHtml(worst) + "; Monte Carlo after " + fmtInt(mc[0]) + " samples.";
  };

  // results: genz_peak, d = 5, relative error
  R.resPeak = function () {
    var d = 5, ex = D.exact["genz_peak|" + d], Rr = recorded("genz_peak", d);
    Charts.plot($("rp-chart"), {
      xLabel: "nodes or samples N (log scale)", yLabel: "relative error (log scale)", xLog: true, yLog: true,
      series: methodSeries(Rr, 1 / Math.abs(ex)), xDomain: [1, 1e7], yDomain: [1e-5, 1e6],
      hlines: [{ y: 0.01, label: "1% error", name: "1% target", color: COL.limit }]
    });
    var bt = budget(Rr.tensor, ex, false, 0.01), mc = last(Rr.monte_carlo);
    $("rp-title").innerHTML = "Sharp peak in 5-D: tensor Gauss reaches 1% at <b>" + fmtInt(bt[0]) + "</b> nodes; Monte Carlo is " +
      Math.round(100 * mc[1] / Math.abs(ex)) + "% off at " + fmtInt(mc[0]) + "; Smolyak oscillates";
  };

  // robot: arm drawing and heat map
  function setupCanvas(cv) { var ctx = cv.getContext("2d"); return { ctx: ctx, w: cv.width, h: cv.height }; }
  function postures() { // both joint solutions that put the hand on the target
    var tx = C.ROBOT_TARGET[0], ty = C.ROBOT_TARGET[1], c2 = (tx * tx + ty * ty - 2) / 2, out = [];
    [1, -1].forEach(function (s) {
      var t2 = s * Math.acos(c2), t1 = Math.atan2(ty, tx) - Math.atan2(Math.sin(t2), 1 + Math.cos(t2));
      out.push([t1, t2]);
    });
    return out;
  }
  R.robotPicture = function () {
    var a = setupCanvas($("rb-arm")), ctx = a.ctx, S = a.w, sc = S / 5.2, o = [S / 2, S / 2];
    var P = function (x, y) { return [o[0] + x * sc, o[1] - y * sc]; };
    ctx.fillStyle = COL.panel; ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = COL.grid; ctx.lineWidth = 2; ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.arc(o[0], o[1], 2 * sc, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]);
    var T = P(C.ROBOT_TARGET[0], C.ROBOT_TARGET[1]);
    ctx.fillStyle = "rgba(163,38,42,0.15)"; ctx.beginPath(); ctx.arc(T[0], T[1], C.ROBOT_SIGMA * sc, 0, 2 * Math.PI); ctx.fill();
    postures().forEach(function (q, k) {
      var e = P(Math.cos(q[0]), Math.sin(q[0])), h = C.robotHand(q[0], q[1]), H = P(h[0], h[1]);
      ctx.strokeStyle = k ? "#8FB3DA" : COL.tensor; ctx.lineWidth = 14; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(o[0], o[1]); ctx.lineTo(e[0], e[1]); ctx.lineTo(H[0], H[1]); ctx.stroke();
      ctx.fillStyle = COL.ink; ctx.beginPath(); ctx.arc(e[0], e[1], 9, 0, 2 * Math.PI); ctx.fill();
    });
    ctx.fillStyle = COL.ink; ctx.beginPath(); ctx.arc(o[0], o[1], 13, 0, 2 * Math.PI); ctx.fill();
    ctx.strokeStyle = COL.limit; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(T[0] - 14, T[1] - 14); ctx.lineTo(T[0] + 14, T[1] + 14); ctx.moveTo(T[0] + 14, T[1] - 14); ctx.lineTo(T[0] - 14, T[1] + 14); ctx.stroke();
    ctx.font = "bold 28px system-ui, sans-serif"; ctx.fillStyle = COL.limit; ctx.fillText("target", T[0] + 22, T[1] - 14);

    // heat map over the joint box x in [-1, 1]^2 (theta = pi x)
    var hm = setupCanvas($("rb-heat")), hc = hm.ctx, W = hm.w, m = { l: 70, r: 20, t: 20, b: 70 }, PW = W - m.l - m.r, PH = hm.h - m.t - m.b;
    hc.fillStyle = COL.panel; hc.fillRect(0, 0, W, hm.h);
    var G = 220, off = document.createElement("canvas"); off.width = G; off.height = G;
    var oc = off.getContext("2d"), img = oc.createImageData(G, G);
    for (var i = 0; i < G; i++) for (var k = 0; k < G; k++) {
      var x1 = -1 + (k + 0.5) / G * 2, x2 = 1 - (i + 0.5) / G * 2;
      var v = Math.pow(C.robotScoreAngles(Math.PI * x1, Math.PI * x2), 0.7), p = 4 * (i * G + k);
      img.data[p] = 255 + (20 - 255) * v; img.data[p + 1] = 253 + (33 - 253) * v; img.data[p + 2] = 248 + (61 - 248) * v; img.data[p + 3] = 255;
    }
    oc.putImageData(img, 0, 0);
    hc.imageSmoothingEnabled = true; hc.drawImage(off, m.l, m.t, PW, PH);
    hc.strokeStyle = "#8A8676"; hc.lineWidth = 2; hc.strokeRect(m.l, m.t, PW, PH);
    hc.fillStyle = COL.ink; hc.font = "24px system-ui, sans-serif"; hc.textAlign = "center";
    [-1, 0, 1].forEach(function (t) {
      hc.fillText(t === -1 ? "−1" : String(t), m.l + (t + 1) / 2 * PW, m.t + PH + 32);
      hc.textAlign = "right"; hc.fillText(t === -1 ? "−1" : String(t), m.l - 10, m.t + (1 - t) / 2 * PH + 8); hc.textAlign = "center";
    });
    hc.font = "bold 26px system-ui, sans-serif";
    hc.fillText("shoulder x₁ = θ₁ / π", m.l + PW / 2, hm.h - 12);
    hc.save(); hc.translate(24, m.t + PH / 2); hc.rotate(-Math.PI / 2); hc.fillText("elbow x₂ = θ₂ / π", 0, 0); hc.restore();
  };

  // robot: error vs budget, all methods
  R.robotChart = function () {
    var EX = C.ROBOT_EXACT, fn = C.makeIntegrand("robot_2r_soft"), tens = [];
    for (var n = 1; n <= 50; n++) { var v = C.tensorGauss(fn, 2, n); tens.push([n * n, Math.max(Math.abs(v - EX), FLOOR), v]); }
    var sm = D.det["robot_smolyak|smolyak|robot_2r_soft|2"], sg = D.det["robot_smolyak|smolyak_gauss|robot_2r_soft|2"], mc = D.mc["robot_monte_carlo|robot_2r_soft|2"];
    var Rr = { tensor: tens.map(function (r) { return [r[0], r[2], r[1]]; }), smolyak: sm, smolyak_gauss: sg, monte_carlo: mc };
    var series = methodSeries(Rr, 1);
    series[0].name = "Tensor Gauss–Legendre (n = 1…50, computed live)";
    Charts.plot($("rc-chart"), {
      xLabel: "nodes or samples N (log scale)", yLabel: "absolute error (log scale)", xLog: true, yLog: true,
      xDomain: [1, 1e6], yDomain: [1e-10, 1], series: series
    });
    var t50 = last(tens), s = last(sm), m = last(mc);
    $("rc-title").innerHTML = "Robot arm: tensor Gauss wins, Smolyak (CC) beats Monte Carlo";
    $("rc-cap").innerHTML = "Tensor Gauss <b>" + sciHtml(t50[1]) + "</b> with " + fmtInt(t50[0]) + " nodes · Smolyak (CC) <b>" + sciHtml(s[2]) + "</b> with " +
      fmtInt(s[0]) + " · Monte Carlo <b>" + sciHtml(m[1]) + "</b> with " + fmtInt(m[0]) + " samples: " + Math.round(m[0] / s[0]) + "× fewer points for Smolyak. Only d = 2: a realism check, not the curse.";
  };

  // jump: the unit disc with a tensor grid on top
  R.jumpPicture = function () {
    var W = 1300, H = 540, svg = newSvg($("j-pic"), W, H, "Unit disc inside the square with grid and random points");
    function panel(cx, title, pts, color) {
      var S = 220, X = function (v) { return cx + v * S; }, Y = function (v) { return 260 - v * S; };
      svgEl("rect", { x: X(-1), y: Y(1), width: 2 * S, height: 2 * S, fill: COL.panel, stroke: "#8A8676", "stroke-width": 2 }, svg);
      svgEl("circle", { cx: cx, cy: 260, r: S, fill: "#E5EEF8", stroke: COL.ink, "stroke-width": 3 }, svg);
      pts.forEach(function (p) {
        var inside = p[0] * p[0] + p[1] * p[1] <= 1;
        svgEl("circle", { cx: X(p[0]), cy: Y(p[1]), r: 6, fill: inside ? color : COL.panel, stroke: color, "stroke-width": 2 }, svg);
      });
      text(svg, cx, 525, title, { "font-size": 28, "font-weight": 700 });
    }
    var n = 10, gl = C.gaussLegendre(n), g = [];
    for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) g.push([gl.x[i], gl.x[j]]);
    var r = C.rng(11), mc = [];
    for (var k = 0; k < 100; k++) mc.push([2 * r() - 1, 2 * r() - 1]);
    panel(330, "grid: the edge falls between nodes", g, COL.tensor);
    panel(970, "darts: only need inside or outside", mc, COL.monte_carlo);
  };

  // jump: final errors in d = 5
  R.jumpBars = function () {
    var d = 5, ex = D.exact["unit_ball_indicator|" + d], Rr = recorded("unit_ball_indicator", d), rows = [];
    var mc = last(Rr.monte_carlo), te = last(Rr.tensor), sm = last(Rr.smolyak), sg = last(Rr.smolyak_gauss);
    rows.push({ label: "Monte Carlo", value: mc[1], color: COL.monte_carlo, valueText: mc[1].toFixed(3), tipText: fmtInt(mc[0]) + " samples, median error " + C.sci(mc[1], 3) });
    rows.push({ label: "Tensor Gauss–Legendre", value: te[2], color: COL.tensor, valueText: C.sci(te[2], 2), tipText: fmtInt(te[0]) + " nodes, error " + C.sci(te[2], 3) });
    rows.push({ label: "Smolyak (CC)", value: sm[2], color: COL.smolyak, valueText: sm[2].toFixed(1), tipText: fmtInt(sm[0]) + " nodes, error " + C.sci(sm[2], 3) });
    rows.push({ label: "Smolyak (Gauss)", value: sg[2], color: COL.smolyak_gauss, valueText: fmtInt(sg[2]), tipText: fmtInt(sg[0]) + " nodes, error " + C.sci(sg[2], 3) });
    hbars($("jb-bars"), rows, { min: 1e-3, max: 1e4, left: 330, rowH: 110, label: "Absolute error on the unit-ball indicator in 5 dimensions" });
    $("jb-cap").innerHTML = "Absolute error at each method's largest run. Exact value " + ex.toFixed(2) + ". Budgets: Monte Carlo " + fmtInt(mc[0]) +
      " samples, tensor " + fmtInt(te[0]) + ", Smolyak (CC) " + fmtInt(sm[0]) + ", Smolyak (Gauss) " + fmtInt(sg[0]) + " nodes.";
    $("jb-title").innerHTML = "Unit ball, 5-D: Monte Carlo <b>" + mc[1].toFixed(3) + "</b>, Smolyak " + sm[2].toFixed(1) + " and " + fmtInt(sg[2]);
  };
  R.none = function () {};

  // ---------------- slideshow ----------------
  var stage = $("stage"), slides = [].slice.call(document.querySelectorAll(".slide")), cur = -1, drawn = [];
  // demo slides leave the scaled stage and fill the window
  slides.forEach(function (s) { if (s.classList.contains("demo")) document.body.insertBefore(s, $("demobar")); });
  document.documentElement.style.setProperty("--app-head", APP_HEAD + "px");

  function fit() {
    var k = Math.min(window.innerWidth / 1600, window.innerHeight / 900);
    stage.style.transform = "translate(" + (window.innerWidth - 1600 * k) / 2 + "px," + (window.innerHeight - 900 * k) / 2 + "px) scale(" + k + ")";
  }
  window.addEventListener("resize", fit);
  fit();

  function draw(i) {
    if (i < 0 || i >= slides.length || drawn[i]) return;
    drawn[i] = true;
    var s = slides[i];
    if (s.classList.contains("demo")) return;
    try { (R[s.getAttribute("data-render")] || R.none)(); }
    catch (e) { drawn[i] = "error"; if (window.console) console.error("slide " + (i + 1) + ": " + e.message); }
  }
  function openDemo(s) {
    if (s.querySelector("iframe")) return;
    var clip = document.createElement("div"); clip.className = "clip";
    var f = document.createElement("iframe");
    f.title = s.getAttribute("data-label");
    f.src = s.getAttribute("data-src");
    clip.appendChild(f); s.appendChild(clip);
    // when the pointer leaves the demo, take the keyboard back so the arrows change slide
    s.addEventListener("mouseleave", function () { window.focus(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
  }
  function go(i, fromHash) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    if (i === cur) return;
    tooltipHide();
    if (cur >= 0) slides[cur].classList.remove("on");
    cur = i;
    var s = slides[i], demo = s.classList.contains("demo");
    draw(i);
    if (demo) openDemo(s);
    s.classList.add("on");
    document.body.classList.toggle("in-demo", demo);
    $("demobar").hidden = !demo;
    if (demo) $("demolabel").textContent = s.getAttribute("data-label");
    $("counter").textContent = (i + 1) + " / " + slides.length;
    if (!fromHash) history.replaceState(null, "", "#" + (i + 1));
    // draw the next static slide in the background so it appears instantly
    setTimeout(function () { draw(i + 1); }, 60);
  }
  function tooltipHide() { var t = $("tooltip"); if (t) t.style.display = "none"; }
  function fromHash() { var n = parseInt(location.hash.replace("#", ""), 10); return isFinite(n) ? n - 1 : 0; }

  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if (k === "ArrowRight" || k === "PageDown" || k === " " || k === "Enter") { e.preventDefault(); go(cur + 1); }
    else if (k === "ArrowLeft" || k === "PageUp" || k === "Backspace") { e.preventDefault(); go(cur - 1); }
    else if (k === "Home") go(0);
    else if (k === "End") go(slides.length - 1);
  });
  stage.addEventListener("click", function () { go(cur + 1); });
  $("prev").addEventListener("click", function () { go(cur - 1); this.blur(); });
  $("next").addEventListener("click", function () { go(cur + 1); this.blur(); });
  window.addEventListener("hashchange", function () { go(fromHash(), true); });

  window.Present = { go: go, count: slides.length, current: function () { return cur; }, drawAll: function () { slides.forEach(function (s, i) { draw(i); }); return drawn; } };
  go(fromHash(), true);
})();
