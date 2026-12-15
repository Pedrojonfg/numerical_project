/* app.js - the six tabs of the presentation app. Needs data.js, core.js, charts.js. */
(function () {
  "use strict";
  var D = window.DATA, C = window.Core;
  var FLOOR = 1e-16;
  var COL = { tensor: "#1F5FA8", monte_carlo: "#2F7D57", smolyak: "#B4540A", smolyak_gauss: "#6B3E26", ref: "#555B66", limit: "#A3262A" };
  var MARK = { tensor: "circle", monte_carlo: "square", smolyak: "triangle", smolyak_gauss: "diamond" };
  var NAME = { tensor: "Tensor Gauss–Legendre", monte_carlo: "Monte Carlo", smolyak: "Smolyak (Clenshaw–Curtis)", smolyak_gauss: "Smolyak (Gauss)" };
  var INAME = { constant_one: "constant 1", smooth_product: "smooth product", genz_peak: "Genz peak (a = 5)", unit_ball_indicator: "unit-ball indicator (jump)" };

  function $(id) { return document.getElementById(id); }
  function fmtInt(v) {
    if (v >= 1e21) return C.sci(v, 3);
    return Math.round(v).toLocaleString("en-US");
  }
  function pct(v) {
    if (v >= 100) return v.toFixed(0) + "%";
    if (v >= 10) return v.toFixed(1) + "%";
    if (v >= 1) return v.toFixed(1) + "%";
    if (v >= 0.01) return v.toFixed(2) + "%";
    return C.sci(v, 2) + "%";
  }
  function seg(id, opts, cur, onChange) {
    var box = $(id);
    box.innerHTML = "";
    opts.forEach(function (o) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = o.label;
      b.disabled = !!o.disabled;
      if (o.title) b.title = o.title;
      if (String(o.v) === String(cur)) b.className = "on";
      b.setAttribute("aria-pressed", String(o.v) === String(cur));
      b.addEventListener("click", function () { onChange(o.v); });
      box.appendChild(b);
    });
  }
  function exactOf(I, d) { return D.exact[I + "|" + d]; }

  // recorded series for (integrand, d)
  function recorded(I, d) {
    var disc = I === "unit_ball_indicator";
    return {
      tensor: D.det[(disc ? "discontinuous" : "tensor_gauss") + "|tensor|" + I + "|" + d] || null,
      smolyak: D.det[(disc ? "discontinuous" : "smolyak") + "|smolyak|" + I + "|" + d] || null,
      smolyak_gauss: D.det[(disc ? "discontinuous" : "smolyak_gauss") + "|smolyak_gauss|" + I + "|" + d] || null,
      monte_carlo: D.mc[(disc ? "discontinuous" : "monte_carlo") + "|" + I + "|" + d] || null
    };
  }
  function budgetFor(rows, exact, isMC) {
    if (!rows || !rows.length) return { none: true };
    var best = null;
    for (var i = 0; i < rows.length; i++) {
      var rel = rows[i][isMC ? 1 : 2] / Math.abs(exact);
      if (!best || rel < best.rel) best = { rel: rel, n: rows[i][0] };
      if (rel <= 0.01) return { n: rows[i][0], rel: rel };
    }
    return { notReached: true, best: best };
  }
  function slope(pts) { // least-squares slope in log-log
    var n = pts.length, sx = 0, sy = 0, sxx = 0, sxy = 0;
    pts.forEach(function (p) { var x = Math.log10(p[0]), y = Math.log10(p[1]); sx += x; sy += y; sxx += x * x; sxy += x * y; });
    return (n * sxy - sx * sy) / (n * sxx - sx * sx);
  }

  // ===================== router =====================
  var TABS = ["curse", "tournament", "live", "robot", "breaks", "which"];
  var inited = {}, INIT = {};
  function show() {
    var t = location.hash.replace("#", "");
    if (TABS.indexOf(t) < 0) t = "curse";
    TABS.forEach(function (k) {
      $("tab-" + k).classList.toggle("active", k === t);
      document.querySelector('nav a[data-tab="' + k + '"]').classList.toggle("active", k === t);
    });
    if (!inited[t]) { inited[t] = true; INIT[t](); }
    if (t !== "breaks") Darts.pause();
  }
  window.addEventListener("hashchange", show);
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" && e.target.type !== "range") return;
    var k = parseInt(e.key, 10);
    if (k >= 1 && k <= 6) location.hash = "#" + TABS[k - 1];
  });

  // ===================== 1. the curse =====================
  function duration(sec) {
    if (sec < 1e-3) return "under a millisecond";
    if (sec < 1) return Math.round(sec * 1000) + " milliseconds";
    if (sec < 120) return sec.toFixed(sec < 10 ? 1 : 0) + " seconds";
    if (sec < 7200) return Math.round(sec / 60) + " minutes";
    if (sec < 172800) return Math.round(sec / 3600) + " hours";
    var y = sec / 3.156e7;
    if (sec < 3.156e7 * 2) return Math.round(sec / 86400) + " days";
    if (y < 1e6) return C.inWords(y).replace("about ", "") + " years";
    if (y < 1.38e10) return C.inWords(y) + " years";
    return (y / 1.38e10 < 10 ? (y / 1.38e10).toFixed(1) : C.inWords(y / 1.38e10)) + " × the age of the universe";
  }
  INIT.curse = function () {
    var smol = [];
    Object.keys(D.det).forEach(function (k) {
      var p = k.split("|");
      if (p[0] === "smolyak" && p[2] === "smooth_product") {
        D.det[k].forEach(function (r, i) { smol.push([+p[3], r[0], i + 1]); });
      }
    });
    function render() {
      var n = +$("c-n").value, d = +$("c-d").value;
      $("c-n-out").textContent = n; $("c-d-out").textContent = d;
      var tot = Math.pow(n, d);
      var over = tot > C.NODE_LIMIT;
      $("c-stat").innerHTML = n + "<sup>" + d + "</sup> nodes =<span class='num'>" + fmtInt(tot) + "</span>" +
        (tot >= 1000 ? "<div>(" + C.inWords(tot) + " nodes)</div>" : "") +
        "<div style='margin-top:8px'><span class='badge " + (over ? "over" : "ok") + "'>" +
        (over ? (tot / C.NODE_LIMIT >= 10 ? C.inWords(tot / C.NODE_LIMIT).replace("about ", "") : (tot / C.NODE_LIMIT).toFixed(1)) + " × our 2-million-node limit" : "within our 2-million-node limit") + "</span></div>";
      $("c-time").textContent = "At 100 million function evaluations per second this takes " + duration(tot / 1e8) + ".";
      var ds = []; for (var i = 1; i <= 20; i++) ds.push(i);
      var line = function (m) { return ds.map(function (dd) { return [dd, Math.pow(m, dd)]; }); };
      var tip = function (m) { return function (p) { return "d = " + p[0] + ": " + m + "<sup>" + p[0] + "</sup> = " + C.inWords(p[1]) + " nodes"; }; };
      var series = [3, 5, 10].filter(function (m) { return m !== n; }).map(function (m, i) {
        return { name: "n = " + m + " per axis", color: ["#8FB3DA", "#5A87BF", "#2C4870"][[3, 5, 10].indexOf(m)], pts: line(m), width: 2.5, dash: "8 6", tip: tip(m), label: "n = " + m };
      });
      series.push({ name: "your choice: n = " + n, color: COL.tensor, pts: line(n), width: 4.5, marker: "circle", r: 5, tip: tip(n), label: "n = " + n });
      series.push({ name: "Smolyak (CC), recorded node counts", color: COL.smolyak, pts: smol, line: false, marker: "triangle", r: 7, hollow: true,
        tip: function (p) { return "d = " + p[0] + ", level " + p[2] + ": " + fmtInt(p[1]) + " nodes"; } });
      series.push({ name: "you are here", color: COL.limit, pts: [[d, tot]], line: false, marker: "circle", r: 10, tip: tip(n) });
      Charts.plot($("c-chart"), {
        xLabel: "dimension d", yLabel: "number of nodes (log scale)", yLog: true, xInt: true,
        xDomain: [1, 20.5], yDomain: [1, 1e27], series: series,
        hlines: [{ y: C.NODE_LIMIT, label: "our limit: 2 million nodes", name: "2-million-node limit", color: COL.limit }]
      });
    }
    $("c-n").addEventListener("input", render);
    $("c-d").addEventListener("input", render);
    render();
  };

  // ===================== 2. tournament =====================
  INIT.tournament = function () {
    var ints = ["constant_one", "smooth_product", "genz_peak", "unit_ball_indicator"];
    var st = { I: "genz_peak", d: 5, rel: true };
    function dims(I) {
      var s = {};
      Object.keys(D.exact).forEach(function (k) {
        var p = k.split("|");
        if (p[0] !== I) return;
        var r = recorded(I, +p[1]);
        if (r.tensor || r.smolyak || r.smolyak_gauss || r.monte_carlo) s[+p[1]] = true;
      });
      return Object.keys(s).map(Number).sort(function (a, b) { return a - b; });
    }
    function render() {
      var ds = dims(st.I);
      if (ds.indexOf(st.d) < 0) st.d = ds.indexOf(5) >= 0 ? 5 : ds[0];
      seg("t-int", ints.map(function (I) { return { v: I, label: INAME[I] }; }), st.I, function (v) { st.I = v; render(); });
      seg("t-d", ds.map(function (d) { return { v: d, label: "d = " + d }; }), st.d, function (v) { st.d = +v; render(); });
      seg("t-err", [{ v: "rel", label: "relative" }, { v: "abs", label: "absolute" }], st.rel ? "rel" : "abs", function (v) { st.rel = v === "rel"; render(); });

      var ex = exactOf(st.I, st.d), R = recorded(st.I, st.d);
      var sc = st.rel ? 1 / Math.abs(ex) : 1, floored = false;
      var E = function (e) { var v = e * sc; if (v < FLOOR) { floored = true; return FLOOR; } return v; };
      var series = [], missing = [];
      ["tensor", "smolyak", "smolyak_gauss"].forEach(function (m) {
        if (!R[m]) { missing.push(NAME[m]); return; }
        series.push({ name: NAME[m], color: COL[m], marker: MARK[m], pts: R[m].map(function (r) { return [r[0], E(r[2]), r[1]]; }),
          tip: function (p) { return fmtInt(p[0]) + " nodes<br>error " + Core.sci(p[1], 3) + "<br>estimate " + Core.sci(p[2], 6); } });
      });
      var maxN = 1;
      series.forEach(function (s) { s.pts.forEach(function (p) { maxN = Math.max(maxN, p[0]); }); });
      if (R.monte_carlo) {
        var mc = R.monte_carlo;
        maxN = Math.max(maxN, mc[mc.length - 1][0]);
        series.push({ name: "Monte Carlo: median of " + mc[0][4] + " seeds (band 25–75%)", color: COL.monte_carlo, marker: MARK.monte_carlo,
          pts: mc.map(function (r) { return [r[0], E(r[1]), r[2], r[3]]; }),
          band: mc.map(function (r) { return [r[0], E(r[2]), E(r[3])]; }),
          tip: function (p) { return fmtInt(p[0]) + " samples<br>median error " + Core.sci(p[1], 3); } });
        var c0 = mc[0][1] * sc * Math.sqrt(mc[0][0]);
        if (c0 > 0) {
          var ref = [];
          for (var x = mc[0][0]; x <= maxN * 1.01; x *= 1.5) ref.push([x, c0 / Math.sqrt(x)]);
          ref.push([maxN, c0 / Math.sqrt(maxN)]);
          series.push({ name: "N<sup>−1/2</sup> reference", color: COL.ref, dash: "4 6", width: 2.5, pts: ref, noTip: true });
        }
      } else missing.push("Monte Carlo");
      Charts.plot($("t-chart"), {
        xLabel: "nodes or samples N (log scale)", yLabel: (st.rel ? "relative" : "absolute") + " error (log scale)",
        xLog: true, yLog: true, series: series,
        hlines: st.rel ? [{ y: 0.01, label: "1% relative error", name: "1% target", color: COL.limit, noFit: false }] : []
      });
      var notes = ["Exact value: " + Core.sci(ex, 8) + "."];
      if (floored) notes.push("Points at 10<sup>−16</sup> are exact to rounding.");
      if (missing.length) notes.push("No recorded runs at d = " + st.d + " for: " + missing.join(", ") + ".");
      $("t-note").innerHTML = notes.join(" ");

      var rows = "<tr><th>Method</th><th>Budget for 1%</th></tr>";
      ["tensor", "smolyak", "smolyak_gauss", "monte_carlo"].forEach(function (m) {
        var b = budgetFor(R[m], ex, m === "monte_carlo");
        var unit = m === "monte_carlo" ? " samples" : " nodes";
        var txt = b.none ? "<span class='note'>no runs at this d</span>" :
          b.notReached ? "not reached <span class='note'>(best " + (b.best.rel >= 10 ? C.sci(b.best.rel, 2) + " × the exact value" : pct(b.best.rel * 100)) + " at " + fmtInt(b.best.n) + ")</span>" :
          "<b>" + fmtInt(b.n) + "</b>" + (b.n === 1 ? unit.replace(/s$/, "") : unit);
        rows += "<tr><td><span class='swatch' style='background:" + COL[m] + "'></span>" + NAME[m] + "</td><td class='num'>" + txt + "</td></tr>";
      });
      $("t-table").innerHTML = rows;
    }
    render();
  };

  // ===================== 3. live =====================
  INIT.live = function () {
    var st = { f: "genz_peak", a: 5, d: 5, m: "race", seed: 12345 };
    var job = null, debounce = null;
    var nFromIdx = function (i) { return Math.round(Math.pow(10, 2 + i * 0.1)); };
    var FN = [{ v: "smooth_product", label: "smooth product" }, { v: "genz_peak", label: "Genz peak" }, { v: "unit_ball_indicator", label: "unit-ball indicator" }];
    var MS = [{ v: "mc", label: "Monte Carlo" }, { v: "tensor", label: "Tensor Gauss" }, { v: "race", label: "Race both" }];

    function controls() {
      seg("l-f", FN, st.f, function (v) { st.f = v; changed(); });
      seg("l-m", MS, st.m, function (v) { st.m = v; changed(); });
      $("l-a-wrap").style.display = st.f === "genz_peak" ? "" : "none";
      $("l-a-out").textContent = st.a; $("l-d-out").textContent = st.d;
      $("l-n-out").textContent = fmtInt(nFromIdx(+$("l-n").value));
      $("l-n-wrap").style.opacity = st.m === "tensor" ? 0.45 : 1;
      $("l-seedinfo").textContent = "Monte Carlo seed: " + st.seed;
    }
    function changed() {
      controls();
      clearTimeout(debounce);
      debounce = setTimeout(run, 250);
    }
    $("l-a").addEventListener("input", function () { st.a = +this.value; changed(); });
    $("l-d").addEventListener("input", function () { st.d = +this.value; changed(); });
    $("l-n").addEventListener("input", changed);
    $("l-run").addEventListener("click", run);
    $("l-stop").addEventListener("click", function () { if (job) { job.stopped = true; job.msg.push("Stopped."); draw(job); } });
    $("l-seed").addEventListener("click", function () { st.seed = (Math.random() * 4294967296) >>> 0; controls(); if (st.m !== "tensor") run(); });

    function run() {
      if (job) job.stopped = true;
      var fn = C.makeIntegrand(st.f, st.a), ex = C.exactIntegral(st.f, st.d, st.a);
      var target = nFromIdx(+$("l-n").value);
      var j = { fn: fn, exact: ex, d: st.d, stopped: false, msg: [], lastDraw: 0, t0: performance.now(),
        doMC: st.m !== "tensor", doT: st.m !== "mc", mcPts: [], tPts: [] };
      if (j.doMC) {
        j.mc = C.mcStart(fn, st.d, st.seed); j.target = target;
        j.checks = [];
        for (var k = 10; Math.pow(10, k / 10) < target; k++) j.checks.push(Math.round(Math.pow(10, k / 10)));
        j.checks.push(target); j.ci = 0;
      }
      if (j.doT) { j.tn = 0; nextTensor(j); }
      job = j;
      draw(j);
      setTimeout(function () { tick(j); }, 0);
    }
    function nextTensor(j) {
      var n = j.tn + 1, nodes = Math.pow(n, j.d);
      if (nodes > C.NODE_LIMIT) {
        j.tDone = true;
        j.msg.push("Tensor stopped: the next step, n = " + n + " points per axis, needs " + n + "<sup>" + j.d + "</sup> = " +
          (nodes >= 1e18 ? "10<sup>" + Math.round(Math.log10(nodes)) + "</sup>" : fmtInt(nodes)) + " nodes (" + C.inWords(nodes) +
          "), over our 2-million-node limit. That is the curse.");
        j.curse = true;
        return;
      }
      if (n > 60) { j.tDone = true; j.msg.push("Tensor stopped at 60 points per axis (d = " + j.d + " is small: no curse here)."); return; }
      j.tn = n; j.ts = C.tensorStart(j.fn, j.d, n);
    }
    function tick(j) {
      if (j !== job || j.stopped) return;
      var t0 = performance.now();
      while (performance.now() - t0 < 14) {
        var busy = false;
        if (j.doMC && j.mc.n < j.target) {
          busy = true;
          var goal = j.checks[j.ci];
          C.mcStep(j.mc, Math.min(goal - j.mc.n, 4000));
          if (j.mc.n >= goal) {
            var e = C.mcEstimate(j.mc);
            j.mcPts.push([j.mc.n, Math.max(Math.abs(e.value - j.exact), FLOOR), e.value]);
            j.ci++;
            if (j.mc.n >= j.target) j.msg.push("Monte Carlo finished: " + fmtInt(j.mc.n) + " samples.");
          }
        }
        if (j.doT && !j.tDone) {
          busy = true;
          C.tensorStep(j.ts, 4000);
          if (j.ts.finished) {
            var err = Math.abs(j.ts.sum - j.exact);
            j.tPts.push([j.ts.total, Math.max(err, FLOOR), j.ts.sum, j.tn]);
            j.tVal = j.ts.sum;
            if (err <= 1e-13 * Math.abs(j.exact)) {
              j.tDone = true;
              j.msg.push("Tensor is exact to rounding with n = " + j.tn + " point" + (j.tn > 1 ? "s" : "") + " per axis (" + fmtInt(j.ts.total) + " node" + (j.ts.total > 1 ? "s" : "") + ").");
            } else nextTensor(j);
          }
        }
        if (!busy) break;
      }
      var done = (!j.doMC || j.mc.n >= j.target) && (!j.doT || j.tDone);
      if (done || performance.now() - j.lastDraw > 120) { draw(j); j.lastDraw = performance.now(); }
      if (!done) setTimeout(function () { tick(j); }, 0);
      else { j.finished = true; draw(j); }
    }
    function box(lbl, val, color) {
      return "<div class='box'><div class='lbl'>" + (color ? "<span class='swatch' style='background:" + color + "'></span>" : "") + lbl + "</div><div class='val'>" + val + "</div></div>";
    }
    function draw(j) {
      var html = box("Exact value", C.sci(j.exact, 10));
      var series = [];
      if (j.doMC) {
        var e = j.mc.n ? C.mcEstimate(j.mc) : null;
        html += box("Monte Carlo (" + fmtInt(j.mc.n) + " samples)", e ? C.sci(e.value, 7) + " <span class='note'>± " + C.sci(1.96 * e.stderr, 2) + "</span>" : "…", COL.monte_carlo);
        html += box("Monte Carlo error", e ? C.sci(Math.abs(e.value - j.exact), 3) + " <span class='note'>(" + pct(100 * Math.abs(e.value - j.exact) / Math.abs(j.exact)) + ")</span>" : "…", COL.monte_carlo);
        series.push({ name: "Monte Carlo (running error)", color: COL.monte_carlo, marker: "square", r: 4, width: 2.5, pts: j.mcPts,
          tip: function (p) { return fmtInt(p[0]) + " samples<br>error " + C.sci(p[1], 3) + "<br>estimate " + C.sci(p[2], 7); } });
        if (e && e.stderr > 0) {
          var c = e.stderr * Math.sqrt(e.n), ref = [];
          for (var x = 10; x < j.target * 1.4; x *= 1.4) ref.push([x, c / Math.sqrt(x)]);
          series.push({ name: "N<sup>−1/2</sup> (expected Monte Carlo rate, σ/√N)", color: COL.ref, dash: "4 6", width: 2.5, pts: ref, noTip: true });
        }
      }
      if (j.doT) {
        var last = j.tPts[j.tPts.length - 1];
        html += box("Tensor Gauss" + (last ? " (n = " + last[3] + ", " + fmtInt(last[0]) + " nodes)" : ""), last ? C.sci(last[2], 7) : "…", COL.tensor);
        html += box("Tensor error", last ? C.sci(Math.abs(last[2] - j.exact), 3) + " <span class='note'>(" + pct(100 * Math.abs(last[2] - j.exact) / Math.abs(j.exact)) + ")</span>" : "…", COL.tensor);
        series.push({ name: "Tensor Gauss–Legendre (n = 1, 2, 3, … per axis)", color: COL.tensor, marker: "circle", r: 6, pts: j.tPts,
          tip: function (p) { return "n = " + p[3] + " per axis, " + fmtInt(p[0]) + " nodes<br>error " + C.sci(p[1], 3) + "<br>estimate " + C.sci(p[2], 7); } });
        if (!j.tDone && j.ts) html += "";
      }
      $("l-results").innerHTML = html;
      Charts.plot($("l-chart"), { xLabel: "function evaluations N (log scale)", yLabel: "absolute error (log scale)", xLog: true, yLog: true, series: series,
        xDomain: [1, Math.max(1e6, j.target || 1, (j.tPts.length ? j.tPts[j.tPts.length - 1][0] : 1))] });
      var status = j.msg.slice();
      if (!j.finished && !j.stopped) {
        var prog = [];
        if (j.doMC && j.mc.n < j.target) prog.push("Monte Carlo " + Math.round(100 * j.mc.n / j.target) + "%");
        if (j.doT && !j.tDone && j.ts) prog.push("tensor n = " + j.tn + " (" + fmtInt(j.ts.total) + (j.ts.total === 1 ? " node) " : " nodes) ") + Math.round(100 * j.ts.done / j.ts.total) + "%");
        if (prog.length) status.unshift("Running: " + prog.join(" · "));
      }
      if (j.doMC && st.f === "unit_ball_indicator" && j.mc.n > 0 && j.mc.sum === 0) status.push("No Monte Carlo sample has landed inside the ball yet: in d = " + j.d + " it fills only " + pct(100 * C.unitBallVolume(j.d) / Math.pow(2, j.d)) + " of the cube.");
      $("l-status").innerHTML = status.join("<br>");
      $("l-status").className = "status" + (j.curse ? " curse" : "");
    }
    controls();
    run();
  };

  // ===================== 4. robot =====================
  function setupCanvas(cv) {
    var w = +cv.getAttribute("width"), h = +cv.getAttribute("height"), r = window.devicePixelRatio || 1;
    cv.width = w * r; cv.height = h * r;
    var ctx = cv.getContext("2d");
    ctx.setTransform(r, 0, 0, r, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }
  function blueRamp(t) { // light (#F6F3EC) -> blue (#1F5FA8) -> navy (#14213D)
    var a = [246, 243, 236], b = [31, 95, 168], c = [20, 33, 61], u, p, q;
    if (t < 0.6) { u = t / 0.6; p = a; q = b; } else { u = (t - 0.6) / 0.4; p = b; q = c; }
    return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u];
  }
  INIT.robot = function () {
    var arm = setupCanvas($("r-arm")), heat = setupCanvas($("r-heat"));
    var HM = { l: 64, r: 28, t: 14, b: 56 }, PW = heat.w - HM.l - HM.r, PH = heat.h - HM.t - HM.b;
    var overlay = null; // {pts:[[x1,x2]], color, label}
    // offscreen heat image
    var G = 200, off = document.createElement("canvas");
    off.width = G; off.height = G;
    var octx = off.getContext("2d"), img = octx.createImageData(G, G);
    for (var i = 0; i < G; i++) for (var k = 0; k < G; k++) {
      var t1 = -Math.PI + (k + 0.5) / G * 2 * Math.PI, t2 = Math.PI - (i + 0.5) / G * 2 * Math.PI;
      var c = blueRamp(Math.pow(C.robotScoreAngles(t1, t2), 0.7)), o = 4 * (i * G + k);
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
    }
    octx.putImageData(img, 0, 0);
    var grad = []; for (var g = 0; g <= 10; g++) { var cc = blueRamp(Math.pow(g / 10, 0.7)); grad.push("rgb(" + cc.map(Math.round).join(",") + ") " + g * 10 + "%"); }
    $("r-colorbar").innerHTML = "<div style='display:flex;align-items:center;gap:10px;font-size:0.9rem'>score 0<div style='flex:1;height:18px;border-radius:5px;border:1px solid #ccc;background:linear-gradient(90deg," + grad.join(",") + ")'></div>1</div>";

    function degToX(deg) { return HM.l + (deg + 180) / 360 * PW; }
    function degToY(deg) { return HM.t + (180 - deg) / 360 * PH; }

    function drawArm(t1d, t2d) {
      var ctx = arm.ctx, W = arm.w, H = arm.h, s = W / 5, cx = W / 2, cy = H / 2;
      var P = function (x, y) { return [cx + x * s, cy - y * s]; };
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#FFFDF8"; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "#E8E2D4"; ctx.lineWidth = 1;
      for (var v = -2; v <= 2; v++) {
        var a = P(v, -2.5), b = P(v, 2.5); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        a = P(-2.5, v); b = P(2.5, v); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
      ctx.strokeStyle = "#BDB6A6"; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(cx, cy, 2 * s, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "#4A5468"; ctx.font = "15px system-ui, sans-serif"; ctx.fillText("reach: radius 2", cx + 1.25 * s, cy + 1.9 * s);
      var T = P(C.ROBOT_TARGET[0], C.ROBOT_TARGET[1]);
      ctx.fillStyle = "rgba(180,84,10,0.18)"; ctx.beginPath(); ctx.arc(T[0], T[1], C.ROBOT_SIGMA * s, 0, 2 * Math.PI); ctx.fill();
      ctx.strokeStyle = "#B4540A"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#B4540A"; ctx.beginPath(); ctx.arc(T[0], T[1], 5, 0, 2 * Math.PI); ctx.fill();
      ctx.font = "600 16px system-ui, sans-serif"; ctx.fillText("target (1, 0.5)", T[0] + 20, T[1] + 36);
      var t1 = t1d * Math.PI / 180, t2 = t2d * Math.PI / 180;
      var e = [Math.cos(t1), Math.sin(t1)], h = C.robotHand(t1, t2);
      var O = P(0, 0), E = P(e[0], e[1]), Hh = P(h[0], h[1]);
      ctx.lineCap = "round"; ctx.strokeStyle = "#14213D"; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(O[0], O[1]); ctx.lineTo(E[0], E[1]); ctx.stroke();
      ctx.strokeStyle = "#1F5FA8"; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(E[0], E[1]); ctx.lineTo(Hh[0], Hh[1]); ctx.stroke();
      [[O, 10], [E, 8]].forEach(function (q) { ctx.fillStyle = "#FFFDF8"; ctx.strokeStyle = "#14213D"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(q[0][0], q[0][1], q[1], 0, 2 * Math.PI); ctx.fill(); ctx.stroke(); });
      ctx.fillStyle = "#2F7D57"; ctx.beginPath(); ctx.arc(Hh[0], Hh[1], 9, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = "#14213D"; ctx.font = "600 16px system-ui, sans-serif"; ctx.fillText("hand", Hh[0] + 12, Hh[1] + 18);
      return h;
    }
    function drawHeat(t1d, t2d) {
      var ctx = heat.ctx;
      ctx.clearRect(0, 0, heat.w, heat.h);
      ctx.fillStyle = "#FFFDF8"; ctx.fillRect(0, 0, heat.w, heat.h);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(off, HM.l, HM.t, PW, PH);
      ctx.strokeStyle = "#8A8676"; ctx.lineWidth = 1.5; ctx.strokeRect(HM.l, HM.t, PW, PH);
      ctx.fillStyle = "#14213D"; ctx.font = "16px system-ui, sans-serif"; ctx.textAlign = "center";
      [-180, -90, 0, 90, 180].forEach(function (v) {
        ctx.fillText(v + "°", degToX(v), HM.t + PH + 22);
        ctx.textAlign = "right"; ctx.fillText(v + "°", HM.l - 8, degToY(v) + 5); ctx.textAlign = "center";
      });
      ctx.font = "600 17px system-ui, sans-serif";
      ctx.fillText("shoulder θ₁", HM.l + PW / 2, heat.h - 8);
      ctx.save(); ctx.translate(16, HM.t + PH / 2); ctx.rotate(-Math.PI / 2); ctx.fillText("elbow θ₂", 0, 0); ctx.restore();
      if (overlay) {
        ctx.fillStyle = overlay.color;
        overlay.pts.forEach(function (p) { ctx.fillRect(degToX(p[0] * 180) - 1.5, degToY(p[1] * 180) - 1.5, 3, 3); });
      }
      var X = degToX(t1d), Y = degToY(t2d);
      ctx.lineWidth = 3; ctx.strokeStyle = "#FFFDF8"; ctx.beginPath(); ctx.arc(X, Y, 10, 0, 2 * Math.PI); ctx.stroke();
      ctx.strokeStyle = "#B4540A"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(X, Y, 7, 0, 2 * Math.PI); ctx.stroke();
    }
    function render() {
      var t1 = +$("r-t1").value, t2 = +$("r-t2").value;
      $("r-t1-out").textContent = t1 + "°"; $("r-t2-out").textContent = t2 + "°";
      var h = drawArm(t1, t2);
      drawHeat(t1, t2);
      var sc = C.robotScoreAngles(t1 * Math.PI / 180, t2 * Math.PI / 180);
      var dist = Math.hypot(h[0] - C.ROBOT_TARGET[0], h[1] - C.ROBOT_TARGET[1]);
      $("r-readout").innerHTML = "Hand at (" + h[0].toFixed(2) + ", " + h[1].toFixed(2) + "), distance to target " + dist.toFixed(2) +
        "<br>Score f = <b>" + sc.toFixed(3) + "</b> &nbsp; <span class='note'>(x = " + (t1 / 180).toFixed(2) + ", " + (t2 / 180).toFixed(2) + ")</span>";
    }
    $("r-t1").addEventListener("input", render);
    $("r-t2").addEventListener("input", render);
    $("r-heat").addEventListener("click", function (evt) {
      var r = this.getBoundingClientRect();
      var px = (evt.clientX - r.left) / r.width * heat.w, py = (evt.clientY - r.top) / r.height * heat.h;
      var t1 = Math.round((px - HM.l) / PW * 360 - 180), t2 = Math.round(180 - (py - HM.t) / PH * 360);
      if (t1 < -180 || t1 > 180 || t2 < -180 || t2 > 180) return;
      $("r-t1").value = t1; $("r-t2").value = t2; render();
    });
    var fn = C.makeIntegrand("robot_2r_soft"), EX = C.ROBOT_EXACT;
    var nOf = function (i) { return Math.round(Math.pow(10, 2 + i * 0.25)); };
    $("r-n").addEventListener("input", function () { $("r-n-out").textContent = fmtInt(nOf(+this.value)); });
    $("r-n-out").textContent = fmtInt(nOf(+$("r-n").value));
    var mcRun = 0;
    $("r-mc").addEventListener("click", function () {
      var N = nOf(+$("r-n").value), seed = (Math.random() * 4294967296) >>> 0, st = C.mcStart(fn, 2, seed), id = ++mcRun;
      var pts = [], rand = C.rng(seed);
      for (var q = 0; q < Math.min(N, 3000); q++) pts.push([2 * rand() - 1, 2 * rand() - 1]);
      (function step() {
        if (id !== mcRun) return;
        C.mcStep(st, Math.min(50000, N - st.n));
        var e = C.mcEstimate(st);
        $("r-mc-out").innerHTML = "Monte Carlo, " + fmtInt(st.n) + " samples: <b>" + e.value.toFixed(6) + "</b> ± " + C.sci(1.96 * e.stderr, 2) +
          "<br>error " + C.sci(Math.abs(e.value - EX), 2) + " (" + pct(100 * Math.abs(e.value - EX) / EX) + ")";
        if (st.n < N) setTimeout(step, 0);
        else { overlay = { pts: pts, color: "rgba(47,125,87,0.75)" }; render(); }
      })();
    });
    function tensorNow() {
      var n = +$("r-g").value, v = C.tensorGauss(fn, 2, n), gl = C.gaussLegendre(n), pts = [];
      for (var a = 0; a < n; a++) for (var b = 0; b < n; b++) pts.push([gl.x[a], gl.x[b]]);
      $("r-g-out").textContent = n;
      $("r-g-out2").innerHTML = "Tensor Gauss, " + n + " × " + n + " = " + fmtInt(n * n) + " nodes: <b>" + v.toFixed(8) + "</b><br>error " + C.sci(Math.abs(v - EX), 2) + " (" + pct(100 * Math.abs(v - EX) / EX) + ")";
      overlay = { pts: pts, color: "rgba(180,84,10,0.85)" };
      render();
    }
    $("r-g").addEventListener("input", tensorNow);
    // recorded table
    var sm = D.det["robot_smolyak|smolyak|robot_2r_soft|2"], sg = D.det["robot_smolyak|smolyak_gauss|robot_2r_soft|2"], mc = D.mc["robot_monte_carlo|robot_2r_soft|2"];
    var smL = sm[sm.length - 1], sgL = sg[sg.length - 1], mcL = mc[mc.length - 1];
    var t50 = Math.abs(C.tensorGauss(fn, 2, 50) - EX);
    var row = function (m, label, n, err) { return "<tr><td><span class='swatch' style='background:" + COL[m] + "'></span>" + label + "</td><td class='num'>" + n + "</td><td class='num'>" + err + "</td></tr>"; };
    $("r-table").innerHTML = "<tr><th>Method</th><th>Budget</th><th>Error</th></tr>" +
      row("smolyak", "Smolyak (CC)", fmtInt(smL[0]) + " nodes", C.sci(smL[2], 2)) +
      row("monte_carlo", "Monte Carlo, median of " + mcL[4] + " seeds", fmtInt(mcL[0]) + " samples", C.sci(mcL[1], 2)) +
      row("tensor", "Tensor Gauss 50 × 50 <span class='note'>(computed here)</span>", "2,500 nodes", C.sci(t50, 1)) +
      row("smolyak_gauss", "Smolyak (Gauss)", fmtInt(sgL[0]) + " nodes", C.sci(sgL[2], 2)) +
      "<tr><td colspan='3' class='note'>Exact value ≈ 0.04386380664093. In d = 2 a full tensor grid is cheap and wins easily.</td></tr>";
    render();
    tensorNow();
  };

  // ===================== 5. when it breaks =====================
  var Darts = { running: false, pause: function () { Darts.running = false; var b = $("b-go"); if (b) b.textContent = "Throw darts"; } };
  INIT.breaks = function () {
    var cv = setupCanvas($("b-darts")), ctx = cv.ctx, S = cv.w, pad = 20, R = (S - 2 * pad) / 2;
    var n = 0, hits = 0, rand = C.rng(2026);
    function frame() {
      ctx.fillStyle = "#FFFDF8"; ctx.fillRect(0, 0, S, S);
      ctx.strokeStyle = "#14213D"; ctx.lineWidth = 2; ctx.strokeRect(pad, pad, 2 * R, 2 * R);
      ctx.beginPath(); ctx.arc(S / 2, S / 2, R, 0, 2 * Math.PI); ctx.stroke();
    }
    function readout() {
      var est = n ? 4 * hits / n : NaN;
      $("b-pi").innerHTML = n ? "Darts: <b>" + fmtInt(n) + "</b>, inside: " + fmtInt(hits) +
        "<br>π ≈ 4 × inside / darts = <b>" + est.toFixed(5) + "</b> (π = 3.14159)" +
        "<br>error " + Math.abs(est - Math.PI).toFixed(5) + ", typical Monte Carlo error 1.64/√N = " + (1.64 / Math.sqrt(n)).toFixed(5) : "Press “Throw darts”.";
    }
    function throwSome() {
      if (!Darts.running) return;
      var k = Math.min(2 + Math.floor(n / 25), 400);
      for (var i = 0; i < k; i++) {
        var x = 2 * rand() - 1, y = 2 * rand() - 1, inside = x * x + y * y <= 1;
        n++; if (inside) hits++;
        if (n <= 30000) {
          ctx.fillStyle = inside ? "rgba(31,95,168,0.8)" : "rgba(180,84,10,0.8)";
          ctx.beginPath(); ctx.arc(S / 2 + x * R, S / 2 - y * R, n < 300 ? 3.5 : 2, 0, 2 * Math.PI); ctx.fill();
        }
      }
      readout();
      if (n >= 200000) { Darts.pause(); return; }
      setTimeout(throwSome, 16);
    }
    $("b-go").addEventListener("click", function () {
      if (Darts.running) { Darts.pause(); return; }
      Darts.running = true; this.textContent = "Pause"; throwSome();
    });
    $("b-reset").addEventListener("click", function () { Darts.pause(); n = 0; hits = 0; rand = C.rng((Math.random() * 1e9) >>> 0); frame(); readout(); });
    frame(); readout();

    function share() {
      var d = +$("b-d").value, s = C.unitBallVolume(d) / Math.pow(2, d);
      $("b-d-out").textContent = d;
      var one = 1 / s;
      $("b-share").innerHTML = "In d = " + d + " the unit ball fills <span class='num'>" + pct(100 * s) + "</span> of the cube [−1, 1]<sup>" + d + "</sup>" +
        "<div class='sharebar' aria-hidden='true'><div style='width:" + (100 * s) + "%'></div></div>" +
        (s < 0.5 ? "Only about" : "About") + " 1 random dart in " + (one < 10 ? one.toFixed(1) : C.inWords(Math.round(one)).replace("about ", "")) + " lands inside.";
    }
    $("b-d").addEventListener("input", share);
    share();

    var cur = 5;
    function chart() {
      seg("b-dsel", [{ v: 2, label: "d = 2" }, { v: 5, label: "d = 5" }], cur, function (v) { cur = +v; chart(); });
      var R2 = recorded("unit_ball_indicator", cur), ex = exactOf("unit_ball_indicator", cur), series = [];
      ["tensor", "smolyak", "smolyak_gauss"].forEach(function (m) {
        if (R2[m]) series.push({ name: NAME[m], color: COL[m], marker: MARK[m], pts: R2[m].map(function (r) { return [r[0], Math.max(r[2], FLOOR), r[1]]; }),
          tip: function (p) { return fmtInt(p[0]) + " nodes<br>error " + C.sci(p[1], 3) + "<br>estimate " + C.sci(p[2], 5); } });
      });
      var mc = R2.monte_carlo;
      series.push({ name: "Monte Carlo: median of " + mc[0][4] + " seeds (band 25–75%)", color: COL.monte_carlo, marker: MARK.monte_carlo,
        pts: mc.map(function (r) { return [r[0], r[1]]; }), band: mc.map(function (r) { return [r[0], r[2], r[3]]; }),
        tip: function (p) { return fmtInt(p[0]) + " samples<br>median error " + C.sci(p[1], 3); } });
      var c0 = mc[0][1] * Math.sqrt(mc[0][0]), ref = [];
      for (var x = 1; x <= 2e5; x *= 1.5) ref.push([x, c0 / Math.sqrt(x)]);
      series.push({ name: "N<sup>−1/2</sup> reference", color: COL.ref, dash: "4 6", width: 2.5, pts: ref, noTip: true });
      Charts.plot($("b-chart"), { xLabel: "nodes or samples N (log scale)", yLabel: "absolute error (log scale)", xLog: true, yLog: true, series: series, xDomain: [1, 1e5] });
      var sl = slope(mc.map(function (r) { return [r[0], r[1]]; }));
      var parts = ["Exact volume " + C.sci(ex, 6) + "."];
      if (R2.smolyak) { var a = R2.smolyak[R2.smolyak.length - 1]; parts.push("Smolyak (CC) ends with error " + C.sci(a[2], 3) + " at " + fmtInt(a[0]) + " nodes."); }
      if (R2.smolyak_gauss) {
        var b = R2.smolyak_gauss, mx = b.reduce(function (m, r) { return r[2] > m[2] ? r : m; });
        var bl = b[b.length - 1];
        parts.push("Smolyak (Gauss) ends with error " + C.sci(bl[2], 3) + " at " + fmtInt(bl[0]) + " nodes (peak " + C.sci(mx[2], 3) + "): negative weights amplify the jump.");
      }
      parts.push("Monte Carlo keeps its N<sup>−1/2</sup> rate (fitted slope " + sl.toFixed(2) + "), median error " + C.sci(mc[mc.length - 1][1], 2) + " at " + fmtInt(mc[mc.length - 1][0]) + " samples.");
      $("b-note").innerHTML = parts.join(" ");
    }
    chart();
  };

  // ===================== 6. which method =====================
  INIT.which = function () {
    var st = { d: "low", f: "smooth" };
    function lastRow(k) { var r = D.det[k]; return r[r.length - 1]; }
    function maxRow(k) { return D.det[k].reduce(function (m, r) { return r[2] > m[2] ? r : m; }); }
    function mcLast(k) { var r = D.mc[k]; return r[r.length - 1]; }
    function evidence(method) {
      var mcS2 = mcLast("monte_carlo|smooth_product|2"), mcG10 = mcLast("monte_carlo|genz_peak|10"), exG10 = exactOf("genz_peak", 10);
      if (st.f === "jump") {
        var s5 = lastRow("discontinuous|smolyak|unit_ball_indicator|5"), g5 = maxRow("discontinuous|smolyak_gauss|unit_ball_indicator|5"), m5 = mcLast("discontinuous|unit_ball_indicator|5");
        return "Unit-ball indicator, d = 5 (exact 5.26): Smolyak (CC) error " + C.sci(s5[2], 3) + " at " + fmtInt(s5[0]) + " nodes, Smolyak (Gauss) up to " + C.sci(g5[2], 3) +
          "; Monte Carlo median error " + C.sci(m5[1], 2) + " at " + fmtInt(m5[0]) + " samples.";
      }
      if (st.f === "unknown") return "Monte Carlo works for any integrable function, its rate N<sup>−1/2</sup> does not depend on d, and it gives its own error bar ± 1.96 σ/√N. Once you know the function is smooth, switch.";
      if (method === "tensor") {
        if (st.f === "smooth") return "Smooth product, d = 2: tensor Gauss is exact to rounding with 1 node; Monte Carlo still has median error " + C.sci(mcS2[1], 2) + " after " + fmtInt(mcS2[0]) + " samples.";
        var b = budgetFor(D.det["tensor_gauss|tensor|genz_peak|4"], exactOf("genz_peak", 4), false);
        return "Genz peak (a = 5), d = 4: tensor Gauss reaches 1% relative error with " + fmtInt(b.n) + " nodes (" + Math.round(Math.pow(b.n, 0.25)) + " per axis), well inside our 2-million-node limit.";
      }
      if (method === "smolyak") {
        var dd = st.d === "mid" ? 10 : 20, sm = D.det["smolyak|smolyak|smooth_product|" + dd], big = sm[sm.length - 1];
        return "Smooth product, d = " + dd + ": Smolyak (CC) is " + (sm[1][2] < 1e-12 * Math.pow(2, dd) ? "exact to rounding" : "within " + C.sci(sm[1][2], 1)) + " with only " + fmtInt(sm[1][0]) + " nodes, and its finest level uses " +
          fmtInt(big[0]) + " nodes; a tensor grid with just 3 points per axis already needs " + C.inWords(Math.pow(3, dd)) + ".";
      }
      var smG = maxRow("smolyak|smolyak|genz_peak|10");
      return "Genz peak (a = 5), d = 10 (exact " + C.sci(exG10, 2) + "): Smolyak (CC) error swings up to " + C.sci(smG[2], 3) + "; Monte Carlo median error " + C.sci(mcG10[1], 2) +
        " at " + fmtInt(mcG10[0]) + " samples. Nobody is accurate here, but Monte Carlo never blows up and reports its own uncertainty.";
    }
    function recommend() {
      if (st.f === "jump") return { m: "monte_carlo", why: "A jump destroys the smoothness that Gauss and Smolyak rely on; Monte Carlo only needs the function to be integrable." };
      if (st.f === "unknown") return { m: "monte_carlo", why: "Start with Monte Carlo: it is safe for any function and tells you its own error." };
      if (st.f === "peak" && st.d !== "low") return { m: "monte_carlo", why: "A sharp peak in 5 or more dimensions defeats both grids at affordable sizes." };
      if (st.d === "low") return { m: "tensor", why: st.f === "peak" ? "In up to 4 dimensions you can afford enough points per axis to resolve the peak." : "Smooth and low-dimensional: Gauss converges very fast and n<sup>d</sup> is still affordable." };
      return { m: "smolyak", why: "Smooth but higher-dimensional: the sparse grid keeps most of Gauss’s accuracy with far fewer nodes than n<sup>d</sup>." };
    }
    function render() {
      seg("w-d", [{ v: "low", label: "up to 4" }, { v: "mid", label: "5 – 10" }, { v: "high", label: "above 10" }], st.d, function (v) { st.d = v; render(); });
      seg("w-f", [{ v: "smooth", label: "smooth" }, { v: "peak", label: "sharp peak" }, { v: "jump", label: "jump" }, { v: "unknown", label: "unknown" }], st.f, function (v) { st.f = v; render(); });
      var r = recommend();
      var card = $("w-card");
      card.style.borderColor = COL[r.m];
      card.innerHTML = "<div class='glabel'>Recommendation</div><div class='rec' style='color:" + COL[r.m] + "'>" +
        "<svg width='30' height='30' viewBox='0 0 30 30' aria-hidden='true' style='vertical-align:-3px;margin-right:8px'><path d='" +
        { circle: "M5,15a10,10 0 1,0 20,0a10,10 0 1,0 -20,0", square: "M6,6h18v18h-18Z", triangle: "M15,4L26,24H4Z" }[MARK[r.m]] + "' fill='" + COL[r.m] + "'/></svg>" +
        (r.m === "smolyak" ? "Smolyak sparse grid (Clenshaw–Curtis)" : NAME[r.m]) + "</div><div class='why'>" + r.why + "</div><div class='ev'><b>Evidence from our runs:</b> " + evidence(r.m) + "</div>";
    }
    render();
  };

  show();
})();
