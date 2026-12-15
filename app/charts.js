/*
 * charts.js - a small SVG chart helper (log or linear axes, lines, markers, bands,
 * reference lines, an HTML legend and a hover tooltip). No dependencies.
 *
 * Charts.plot(el, {
 *   xLabel, yLabel, xLog, yLog, xDomain, yDomain, xInt (integer ticks on a linear x),
 *   series: [{ name, color, pts: [[x, y, extra]], dash, marker, band: [[x, lo, hi]],
 *              width, noLegend, tip: function(pt) -> string }],
 *   hlines: [{ y, label, color, dash }],
 *   onClick: function(x, y)
 * })
 */
(function (root) {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var W = 960, H = 500, M = { l: 108, r: 26, t: 20, b: 80 };

  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function extent(vals, log) {
    var lo = Infinity, hi = -Infinity;
    vals.forEach(function (v) {
      if (!isFinite(v) || (log && v <= 0)) return;
      if (v < lo) lo = v; if (v > hi) hi = v;
    });
    if (lo === Infinity) return log ? [1e-3, 1] : [0, 1];
    if (lo === hi) { if (log) { lo /= 10; hi *= 10; } else { lo -= 1; hi += 1; } }
    return [lo, hi];
  }

  function scale(dom, range, log) {
    var a = log ? Math.log10(dom[0]) : dom[0], b = log ? Math.log10(dom[1]) : dom[1];
    var f = function (v) {
      var t = ((log ? Math.log10(v) : v) - a) / (b - a);
      return range[0] + t * (range[1] - range[0]);
    };
    f.inv = function (p) {
      var t = (p - range[0]) / (range[1] - range[0]);
      var v = a + t * (b - a);
      return log ? Math.pow(10, v) : v;
    };
    return f;
  }

  function logTicks(dom) {
    var a = Math.floor(Math.log10(dom[0]) + 1e-9), b = Math.ceil(Math.log10(dom[1]) - 1e-9);
    var span = b - a, step = span > 24 ? 4 : span > 12 ? 2 : 1;
    var t = [];
    for (var e = a; e <= b; e++) if (e % step === 0) t.push(e);
    return t;
  }
  function linTicks(dom, intOnly) {
    var span = dom[1] - dom[0];
    var raw = span / 8, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    var step = [1, 2, 5, 10].map(function (m) { return m * mag; }).filter(function (s) { return s >= raw; })[0];
    if (intOnly) step = Math.max(1, Math.round(step));
    var t = [];
    for (var v = Math.ceil(dom[0] / step) * step; v <= dom[1] + 1e-9; v += step) t.push(+v.toFixed(10));
    return t;
  }

  function powLabel(parent, x, y, e, anchor) {
    var t = el("text", { x: x, y: y, "text-anchor": anchor, "class": "tick" }, parent);
    if (e === 0) { t.textContent = "1"; return; }
    if (e === 1) { t.textContent = "10"; return; }
    t.appendChild(document.createTextNode("10"));
    var s = el("tspan", { dy: -9, "font-size": 15 }, t);
    s.textContent = String(e).replace("-", "−");
  }

  function markerPath(kind, x, y, r) {
    switch (kind) {
      case "square": return "M" + (x - r) + "," + (y - r) + "h" + 2 * r + "v" + 2 * r + "h" + -2 * r + "Z";
      case "triangle": return "M" + x + "," + (y - r * 1.2) + "L" + (x + r * 1.1) + "," + (y + r * 0.8) + "L" + (x - r * 1.1) + "," + (y + r * 0.8) + "Z";
      case "diamond": return "M" + x + "," + (y - r * 1.25) + "L" + (x + r * 1.1) + "," + y + "L" + x + "," + (y + r * 1.25) + "L" + (x - r * 1.1) + "," + y + "Z";
      default: return "M" + (x - r) + "," + y + "a" + r + "," + r + " 0 1,0 " + 2 * r + ",0a" + r + "," + r + " 0 1,0 " + -2 * r + ",0";
    }
  }

  function legendSwatch(s) {
    var svg = '<svg width="44" height="22" viewBox="0 0 44 22" aria-hidden="true">';
    if (s.band) svg += '<rect x="2" y="4" width="40" height="14" fill="' + s.color + '" opacity="0.18"/>';
    if (s.line !== false) svg += '<line x1="2" y1="11" x2="42" y2="11" stroke="' + s.color + '" stroke-width="' + (s.width || 3) + '"' +
      (s.dash ? ' stroke-dasharray="' + s.dash + '"' : "") + "/>";
    if (s.marker && s.marker !== "none") svg += '<path d="' + markerPath(s.marker, 22, 11, 6) + '" fill="' + (s.hollow ? "#FFFDF8" : s.color) + '" stroke="' + s.color + '" stroke-width="2"/>';
    return svg + "</svg>";
  }

  var tipEl = null;
  function tooltip() { return tipEl || (tipEl = document.getElementById("tooltip")); }

  function plot(container, o) {
    container.innerHTML = "";
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": (o.yLabel || "") + " against " + (o.xLabel || "") }, container);
    var style = el("style", {}, svg);
    style.textContent = ".tick{font-size:19px;fill:#14213D}.axl{font-size:21px;font-weight:600;fill:#14213D}.hl{font-size:17px;font-weight:600}";

    var xs = [], ys = [];
    (o.series || []).forEach(function (s) {
      (s.pts || []).forEach(function (p) { xs.push(p[0]); ys.push(p[1]); });
      (s.band || []).forEach(function (p) { xs.push(p[0]); ys.push(p[1], p[2]); });
    });
    (o.hlines || []).forEach(function (h) { if (!h.noFit) ys.push(h.y); });
    var xd = o.xDomain || extent(xs, o.xLog);
    var yd = o.yDomain || extent(ys, o.yLog);
    if (!o.xDomain && o.xLog) xd = [Math.pow(10, Math.floor(Math.log10(xd[0]))), Math.pow(10, Math.ceil(Math.log10(xd[1])))];
    if (!o.yDomain && o.yLog) yd = [Math.pow(10, Math.floor(Math.log10(yd[0]) - 0.05)), Math.pow(10, Math.ceil(Math.log10(yd[1]) + 0.05))];
    if (!o.yDomain && !o.yLog) { var pad = (yd[1] - yd[0]) * 0.06; yd = [yd[0] - pad, yd[1] + pad]; }
    var sx = scale(xd, [M.l, W - M.r], o.xLog), sy = scale(yd, [H - M.b, M.t], o.yLog);

    // grid + ticks
    var g = el("g", {}, svg);
    var xt = o.xLog ? logTicks(xd).map(function (e) { return { v: Math.pow(10, e), e: e }; })
                    : linTicks(xd, o.xInt).map(function (v) { return { v: v }; });
    xt.forEach(function (t) {
      var X = sx(t.v);
      el("line", { x1: X, x2: X, y1: M.t, y2: H - M.b, stroke: "#DDD7CA", "stroke-width": 1 }, g);
      if (o.xLog) powLabel(g, X, H - M.b + 32, t.e, "middle");
      else el("text", { x: X, y: H - M.b + 28, "text-anchor": "middle", "class": "tick" }, g).textContent = t.v;
    });
    var yt = o.yLog ? logTicks(yd).map(function (e) { return { v: Math.pow(10, e), e: e }; })
                    : linTicks(yd).map(function (v) { return { v: v }; });
    yt.forEach(function (t) {
      var Y = sy(t.v);
      if (Y < M.t - 1 || Y > H - M.b + 1) return;
      el("line", { x1: M.l, x2: W - M.r, y1: Y, y2: Y, stroke: "#DDD7CA", "stroke-width": 1 }, g);
      if (o.yLog) powLabel(g, M.l - 10, Y + 7, t.e, "end");
      else el("text", { x: M.l - 10, y: Y + 7, "text-anchor": "end", "class": "tick" }, g).textContent = t.v;
    });
    el("rect", { x: M.l, y: M.t, width: W - M.l - M.r, height: H - M.t - M.b, fill: "none", stroke: "#8A8676", "stroke-width": 1.5 }, g);
    el("text", { x: (M.l + W - M.r) / 2, y: H - 14, "text-anchor": "middle", "class": "axl" }, g).textContent = o.xLabel || "";
    el("text", { x: 0, y: 0, transform: "translate(24," + (M.t + H - M.b) / 2 + ") rotate(-90)", "text-anchor": "middle", "class": "axl" }, g).textContent = o.yLabel || "";

    var clipId = "clip" + Math.random().toString(36).slice(2);
    var cp = el("clipPath", { id: clipId }, svg);
    el("rect", { x: M.l, y: M.t, width: W - M.l - M.r, height: H - M.t - M.b }, cp);
    var plotG = el("g", { "clip-path": "url(#" + clipId + ")" }, svg);

    (o.hlines || []).forEach(function (h) {
      var Y = sy(h.y);
      el("line", { x1: M.l, x2: W - M.r, y1: Y, y2: Y, stroke: h.color || "#A3262A", "stroke-width": 2.5, "stroke-dasharray": h.dash || "10 6" }, plotG);
      if (h.label) {
        var lt = el("text", { x: M.l + 10, y: Y - 8, "class": "hl", fill: h.color || "#A3262A" }, plotG);
        lt.textContent = h.label;
      }
    });

    var hits = [];
    (o.series || []).forEach(function (s) {
      var ok = function (p) { return isFinite(p[0]) && isFinite(p[1]) && (!o.xLog || p[0] > 0) && (!o.yLog || p[1] > 0); };
      if (s.band && s.band.length) {
        var bp = s.band.filter(function (p) { return p[0] > 0 && p[1] > 0 && p[2] > 0; });
        var d = bp.map(function (p, i) { return (i ? "L" : "M") + sx(p[0]) + "," + sy(p[2]); }).join("") +
          bp.slice().reverse().map(function (p) { return "L" + sx(p[0]) + "," + sy(p[1]); }).join("") + "Z";
        if (bp.length) el("path", { d: d, fill: s.color, opacity: 0.16 }, plotG);
      }
      var pts = (s.pts || []).filter(ok);
      if (s.line !== false && pts.length > 1) {
        el("path", { d: pts.map(function (p, i) { return (i ? "L" : "M") + sx(p[0]).toFixed(1) + "," + sy(p[1]).toFixed(1); }).join(""),
          fill: "none", stroke: s.color, "stroke-width": s.width || 3, "stroke-dasharray": s.dash || null,
          "stroke-linejoin": "round", "stroke-linecap": "round" }, plotG);
      }
      pts.forEach(function (p) {
        var X = sx(p[0]), Y = sy(p[1]);
        if (s.marker && s.marker !== "none") {
          el("path", { d: markerPath(s.marker, X, Y, s.r || 6), fill: s.hollow ? "#FFFDF8" : s.color, stroke: s.hollow ? s.color : "#FFFDF8", "stroke-width": 2 }, plotG);
        }
        if (!s.noTip) hits.push({ X: X, Y: Y, s: s, p: p });
      });
      if (s.label && pts.length) {
        var last = pts[pts.length - 1];
        var lt = el("text", { x: Math.min(sx(last[0]) + 10, W - M.r - 4), y: sy(last[1]) - 10, "class": "hl", fill: "#14213D",
          "text-anchor": sx(last[0]) > W - 160 ? "end" : "start" }, plotG);
        lt.textContent = s.label;
      }
    });

    // hover tooltip: nearest point within 40px
    var hoverDot = el("circle", { r: 10, fill: "none", stroke: "#14213D", "stroke-width": 2.5, visibility: "hidden" }, svg);
    function svgPoint(evt) {
      var r = svg.getBoundingClientRect();
      return { x: (evt.clientX - r.left) / r.width * W, y: (evt.clientY - r.top) / r.height * H };
    }
    svg.addEventListener("mousemove", function (evt) {
      var q = svgPoint(evt), best = null, bd = 40 * 40;
      hits.forEach(function (h) { var dd = (h.X - q.x) * (h.X - q.x) + (h.Y - q.y) * (h.Y - q.y); if (dd < bd) { bd = dd; best = h; } });
      var t = tooltip();
      if (!best) { t.style.display = "none"; hoverDot.setAttribute("visibility", "hidden"); return; }
      hoverDot.setAttribute("cx", best.X); hoverDot.setAttribute("cy", best.Y); hoverDot.setAttribute("visibility", "visible");
      var txt = best.s.tip ? best.s.tip(best.p) : (o.xLabel + ": " + Core.sci(best.p[0], 3) + "<br>" + o.yLabel + ": " + Core.sci(best.p[1], 3));
      t.innerHTML = "<b>" + best.s.name + "</b><br>" + txt;
      t.style.display = "block";
      t.style.left = Math.min(evt.clientX + 16, window.innerWidth - 300) + "px";
      t.style.top = (evt.clientY + 16) + "px";
    });
    svg.addEventListener("mouseleave", function () { tooltip().style.display = "none"; hoverDot.setAttribute("visibility", "hidden"); });
    if (o.onClick) svg.addEventListener("click", function (evt) { var q = svgPoint(evt); o.onClick(sx.inv(q.x), sy.inv(q.y)); });

    // legend
    var leg = document.createElement("div");
    leg.className = "legend";
    (o.series || []).concat(o.hlines || []).forEach(function (s) {
      if (s.noLegend || !s.name) return;
      var it = document.createElement("span");
      it.className = "item";
      it.innerHTML = legendSwatch(s.y != null ? { color: s.color || "#A3262A", dash: s.dash || "10 6", width: 2.5 } : s) + "<span>" + s.name + "</span>";
      leg.appendChild(it);
    });
    container.appendChild(leg);
    return { sx: sx, sy: sy, svg: svg };
  }

  root.Charts = { plot: plot, swatch: legendSwatch };
})(window);
