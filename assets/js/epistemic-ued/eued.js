/*
 * Interactive figures for the Epistemic UED post.
 *
 * Dependency-free (vanilla JS + SVG). Each figure is a container with a `data-eued` attribute
 * naming the figure and a `data-base` attribute giving the URL of the JSON exports
 * (`src/analysis/figure_data.py`). Colours are CSS variables tied to the site's theme
 * (`--global-*`, `html[data-theme="dark"]`); styles are injected at run time so nothing
 * depends on the site's CSS pipeline. Text from the data is inserted with `textContent`.
 */
(function (root) {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var GRID = 9;
  var TILES = { ".": "floor", w: "wall", g: "goal", k: "key", D: "door", L: "lava", c: "decoy" };
  var METHOD_ORDER = ["random_dr", "ued_proxy", "ued_sfl", "accel_eig"];
  var METHOD_CLASS = { random_dr: "m-base", ued_proxy: "m-s2", ued_sfl: "m-s3", accel_eig: "m-s1" };
  var COLLECTED_OPACITY = 0.2;
  var STAT_LABELS = { goal: "Goal-reaching rate", decoy: "Decoy-collection rate" };
  var METHOD_SHORT ={ random_dr: "Random", ued_proxy: "Entropy", ued_sfl: "Solve-rate", accel_eig: "EIG" };
  var FAMILY_SHORT = {
    UniformRandom: "Random", GreedyManhattan: "Greedy", GreedyLavaAvoid: "Greedy+lava",
    MyopicPlannerD1: "Myopic-1", MyopicPlannerD2: "Myopic-2", OptimalPlanner: "Optimal",
    RiskAversePlanner: "Risk-averse", DecoyProxyPlanner: "Decoy-proxy", RightBiasPlanner: "Right-bias",
    OverparamCombo: "Combined biases"
  };
  var FAMILY_CLASS = { OptimalPlanner: "f-opt", DecoyProxyPlanner: "f-decoy", RightBiasPlanner: "f-right" };
  var FAMILY_COLOR = { OptimalPlanner: "var(--e-s3)", DecoyProxyPlanner: "var(--e-s2)", RightBiasPlanner: "var(--e-s1)" };
  var CONDITION_LABELS = {
    base: "As in training", no_decoy: "Decoy removed", goal_left: "Goal moved left", goal_left_no_decoy: "Both edits"
  };

  var CSS = [
    ".eued{--e-ink:#212529;--e-muted:#495057;--e-faint:#868e96;--e-card:#ffffff;--e-border:#e9ecef;",
    "--e-grid:#dee2e6;--e-axis:#000000;--e-soft:#edf2ff;--e-accent:#4a68c0;",
    "--e-floor:#f8f9fa;--e-floor2:#f1f3f5;--e-floor-line:#e9ecef;--e-wall:#495057;--e-goal:#40c057;--e-goal-ink:#ffffff;",
    "--e-lava:#fd7e14;--e-lava-ink:#a64a0b;--e-coin:#f2b632;--e-coin-ink:#a87612;--e-key:#e8a13a;--e-door:#8d6e4a;",
    "--e-s1:#4a68c0;--e-s2:#e0779f;--e-s3:#c98f2e;--e-s4:#3fb0a3;--e-base:#8a8f96;",
    "--e-s1-ink:#33509f;--e-s2-ink:#b8466f;--e-s3-ink:#8f6418;--e-s4-ink:#24786e;--e-base-ink:#5c6167;",
    "--e-s1-fill:#c3cff2;--e-s2-fill:#f6cddc;--e-s3-fill:#f0dcb6;--e-s4-fill:#c4ebe6;--e-base-fill:#e9ecef;",
    "--e-true:#4a68c0;--e-rival:#e0779f;--e-other:#c98f2e;--e-heat:33,37,41;",
    "position:relative;margin:1.6rem 0 2rem;color:var(--e-ink);font-size:.9rem;line-height:1.45}",
    ".eued *{box-sizing:border-box}",
    ".eued-card{background:var(--e-card);border:1px solid var(--e-border);border-radius:8px;padding:14px 16px}",
    "figure.eued-figure{margin:1.8rem 0 2rem}",
    "figure.eued-figure>.eued-frame{background:#fff;border:1px solid #e9ecef;border-radius:8px;padding:12px;transition:none}",
    "figure.eued-figure>.eued-frame>.eued{margin:0}",
    "figure.eued-figure img{display:block;margin:0 auto;max-width:100%;height:auto;border-radius:0!important}",
    "figure.eued-figure figcaption{font-size:.9rem;line-height:1.55;margin-top:.7rem;color:var(--global-text-color-light,#495057)}",
    "figure.eued-figure figcaption strong{color:var(--global-text-color,#212529)}",
    ".eued-controls{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;margin:0 0 12px}",
    ".eued-label{font-size:.72rem;color:var(--e-faint);margin-right:6px;text-transform:uppercase;letter-spacing:.05em}",
    ".eued-seg{display:inline-flex;border:1px solid var(--e-border);border-radius:999px;padding:2px;gap:2px;flex-wrap:wrap;background:#fff}",
    ".eued-seg button,.eued-btn{font:inherit;font-size:.8rem;border:0;background:transparent;color:var(--e-muted);",
    "padding:4px 10px;border-radius:999px;cursor:pointer;line-height:1.3}",
    ".eued-seg button:hover,.eued-btn:hover{color:var(--e-ink)}",
    ".eued-seg button[aria-pressed=true]{background:var(--e-soft);color:var(--e-s1-ink);font-weight:600}",
    ".eued-btn{border:1px solid var(--e-border);background:#fff}",
    ".eued-btn:focus-visible,.eued-seg button:focus-visible,.eued select:focus-visible{outline:2px solid var(--e-accent);outline-offset:1px}",
    ".eued select{font:inherit;font-size:.82rem;color:var(--e-ink);background:#fff;border:1px solid var(--e-border);",
    "border-radius:8px;padding:4px 8px;max-width:100%}",
    ".eued input[type=range]{accent-color:var(--e-accent);width:180px;vertical-align:middle}",
    ".eued-caption{font-size:.82rem;color:var(--e-muted);margin-top:8px}",
    ".eued-caption b{color:var(--e-ink);font-weight:600}",
    ".eued-title{font-size:.86rem;font-weight:600;margin:0 0 6px;color:var(--e-ink)}",
    ".eued-grid2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px}",
    ".eued-grid-map{display:grid;grid-template-columns:minmax(0,300px) minmax(0,1fr);gap:22px;align-items:start}",
    ".eued-grid4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}",
    "@media (max-width:640px){.eued-grid2,.eued-grid-map{grid-template-columns:minmax(0,1fr)}.eued-grid4{grid-template-columns:repeat(2,minmax(0,1fr))}}",
    ".eued svg{display:block;width:100%;height:auto;overflow:visible}",
    ".eued svg:not(.ov) text{font-family:inherit}",
    ".eued .ax text{fill:var(--e-ink);font-size:11px}",
    ".eued .ax .frame{stroke:var(--e-axis);stroke-width:1.6;fill:none}",
    ".eued .ax .tick{stroke:var(--e-axis);stroke-width:1.4}",
    ".eued .gl{stroke:var(--e-grid);stroke-width:1}",
    ".eued .ref{stroke:var(--e-muted);stroke-width:1.4;stroke-dasharray:6 4;fill:none}",
    ".eued .ref-label{fill:var(--e-muted);font-size:11px}",
    ".eued .t-floor{fill:var(--e-floor)}.eued .t-floor2{fill:var(--e-floor2)}.eued .t-wall{fill:var(--e-wall)}",
    ".eued .t-goal{fill:var(--e-goal)}.eued .t-lava{fill:var(--e-lava)}",
    ".eued .cell-line{stroke:var(--e-floor-line);stroke-width:1}",
    ".eued .g-coin{fill:var(--e-coin);stroke:var(--e-coin-ink);stroke-width:1.2}.eued .g-coin-ring{fill:none;stroke:var(--e-coin-ink);stroke-width:.9}",
    ".eued .g-key{fill:var(--e-key)}.eued .g-door{fill:var(--e-door)}",
    ".eued .g-goal{fill:none;stroke:var(--e-goal-ink);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}",
    ".eued .g-lava{fill:none;stroke:var(--e-lava-ink);stroke-width:1.6;stroke-linecap:round;opacity:.75}",
    ".eued .start{fill:none;stroke:var(--e-ink);stroke-width:2;opacity:.75}",
    ".eued .start-mark{fill:none;stroke:var(--e-ink);stroke-width:2.2}",
    ".eued .path{fill:none;stroke-linecap:round;stroke-linejoin:round}",
    ".eued .path-agent{stroke:var(--e-ink);stroke-width:3.2}",
    ".eued .agent-dot{fill:var(--e-ink);stroke:#fff;stroke-width:2}",
    ".eued .h-true{stroke:var(--e-true)}.eued .h-rival{stroke:var(--e-rival)}.eued .h-other{stroke:var(--e-other)}",
    ".eued .hyp{stroke-width:2;opacity:.32;transition:opacity .15s}",
    ".eued .dim .hyp{opacity:.06}.eued .dim .hyp.on{opacity:.6}",
    ".eued .m-s1{stroke:var(--e-s1)}.eued .m-s2{stroke:var(--e-s2)}.eued .m-s3{stroke:var(--e-s3)}",
    ".eued .m-s4{stroke:var(--e-s4)}.eued .m-base{stroke:var(--e-base)}",
    ".eued .fill-m-s1{fill:var(--e-s1)}.eued .fill-m-s2{fill:var(--e-s2)}.eued .fill-m-s3{fill:var(--e-s3)}",
    ".eued .fill-m-s4{fill:var(--e-s4)}.eued .fill-m-base{fill:var(--e-base)}",
    ".eued .f-opt{stroke:var(--e-s3)}.eued .f-decoy{stroke:var(--e-s2)}.eued .f-right{stroke:var(--e-s1)}",
    ".eued .fill-f-opt{fill:var(--e-s3)}.eued .fill-f-decoy{fill:var(--e-s2)}.eued .fill-f-right{fill:var(--e-s1)}",
    ".eued .chip.f-opt{background:var(--e-s3-fill);color:var(--e-s3-ink)}.eued .chip.f-decoy{background:var(--e-s2-fill);color:var(--e-s2-ink)}",
    ".eued .chip.f-right{background:var(--e-s1-fill);color:var(--e-s1-ink)}",
    ".eued .line{fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}",
    ".eued .line.em{stroke-width:3}",
    ".eued .band{stroke:none;opacity:.14}",
    ".eued .dot{stroke:#fff;stroke-width:2}",
    ".eued .cursor{stroke:var(--e-faint);stroke-width:1}",
    ".eued .bar{fill:var(--e-s1-fill);stroke:var(--e-s1);stroke-width:1.3}.eued .bar.true{fill:var(--e-s2-fill);stroke:var(--e-s2)}",
    ".eued .bar-track{fill:none}",
    ".eued .bar-label{fill:var(--e-ink);font-size:12px}.eued .bar-value{fill:var(--e-muted);font-size:11px}",
    ".eued .bar-label.true{font-weight:700}",
    ".eued .end-label{font-size:11.5px}",
    ".eued .ann{fill:var(--e-ink);font-size:12px;font-weight:600}",
    ".eued .ann-line{stroke:var(--e-ink);stroke-width:1.4;fill:none}",
    ".eued .legend{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:.8rem;color:var(--e-muted);margin:0 0 8px}",
    ".eued .legend span{display:inline-flex;align-items:center;gap:6px;cursor:default}",
    ".eued .legend .key{display:inline-block;width:16px;height:3px;border-radius:2px}",
    ".eued .legend .sw{display:inline-block;width:12px;height:10px;border-radius:2px}",
    ".eued .legend [data-h]{cursor:pointer}",
    ".eued .tip{position:absolute;pointer-events:none;background:#fff;border:1px solid var(--e-border);",
    "border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,.08);padding:7px 9px;font-size:.78rem;opacity:0;",
    "transition:opacity .12s;z-index:5;min-width:120px;white-space:nowrap;color:var(--e-ink)}",
    ".eued .tip .row{display:flex;align-items:center;gap:7px}.eued .tip .v{font-weight:600;color:var(--e-ink);min-width:34px}",
    ".eued .tip .k{width:12px;height:2.5px;border-radius:2px;display:inline-block}",
    ".eued .tip .hd{color:var(--e-muted);margin-bottom:3px}",
    ".eued table{border-collapse:collapse;font-size:.8rem;width:100%;margin-top:10px;color:var(--e-ink)}",
    ".eued th,.eued td{text-align:right;padding:3px 8px;border-bottom:1px solid var(--e-border);font-variant-numeric:tabular-nums}",
    ".eued th:first-child,.eued td:first-child{text-align:left}",
    ".eued .chip{display:inline-block;font-size:.72rem;padding:2px 8px;border-radius:999px;background:var(--e-base-fill);",
    "color:var(--e-ink);margin:2px 3px 2px 0;white-space:nowrap}",
    ".eued .chip.good{box-shadow:inset 0 0 0 1.5px var(--e-goal)}",
    ".eued .chip.bad{opacity:.8;text-decoration:line-through}",
    ".eued pre.code{background:#f8f9fa;border:1px solid var(--e-border);border-radius:8px;padding:12px 14px;font-size:.74rem;",
    "line-height:1.5;overflow:auto;max-height:340px;margin:8px 0 0;color:var(--e-ink)}",
    ".eued pre.code .kw{color:var(--e-s1-ink);font-weight:600}.eued pre.code .num{color:var(--e-s3-ink)}",
    ".eued pre.code .com{color:var(--e-faint);font-style:italic}.eued pre.code .name{color:var(--e-s2-ink)}",
    ".eued .badges{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}",
    ".eued .err{color:var(--e-muted);font-size:.85rem}",
    "@media (prefers-reduced-motion:reduce){.eued *{transition:none!important;animation:none!important}}"
  ].join("");

  // ------------------------------------------------------------------ small utilities

  function svg(tag, attrs, parent) {
    var node = document.createElementNS(SVG_NS, tag);
    for (var k in attrs || {}) if (attrs[k] !== undefined && attrs[k] !== null) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  }

  function html(tag, attrs, parent, text) {
    var node = document.createElement(tag);
    for (var k in attrs || {}) if (attrs[k] !== undefined && attrs[k] !== null) node.setAttribute(k, attrs[k]);
    if (text !== undefined) node.textContent = text;
    if (parent) parent.appendChild(node);
    return node;
  }

  function text(parent, x, y, value, attrs) {
    var node = svg("text", Object.assign({ x: x, y: y }, attrs || {}), parent);
    node.textContent = value;
    return node;
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function linear(d0, d1, r0, r1) {
    var scale = function (v) { return r0 + (v - d0) / (d1 - d0 || 1) * (r1 - r0); };
    scale.invert = function (p) { return d0 + (p - r0) / (r1 - r0 || 1) * (d1 - d0); };
    return scale;
  }

  function log10(v) { return Math.log(v) / Math.LN10; }

  function niceTicks(lo, hi, count) {
    var span = hi - lo, step = Math.pow(10, Math.floor(log10(span / count)));
    var err = span / count / step;
    if (err >= 7.5) step *= 10; else if (err >= 3.5) step *= 5; else if (err >= 1.5) step *= 2;
    var ticks = [], start = Math.ceil(lo / step - 1e-9) * step;
    for (var v = start; v <= hi + step * 1e-6; v += step) ticks.push(Number((Math.round(v / step) * step).toFixed(10)));
    return ticks;
  }

  function fmt(v, digits) {
    if (v === null || v === undefined || isNaN(v)) return "–";
    return Number(v).toFixed(digits === undefined ? 2 : digits);
  }

  function pct(v) { return Math.round(v * 100) + "%"; }

  function fetchJSON(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(url + ": " + r.status);
      return r.json();
    });
  }

  var cache = {};
  function load(base, name) {
    var url = base.replace(/\/?$/, "/") + name;
    if (!cache[url]) cache[url] = fetchJSON(url);
    return cache[url];
  }

  function segmented(parent, label, options, value, onChange) {
    var wrap = html("span", {}, parent);
    if (label) html("span", { class: "eued-label" }, wrap, label);
    var group = html("span", { class: "eued-seg", role: "group" }, wrap);
    var buttons = options.map(function (opt) {
      var b = html("button", { type: "button", "aria-pressed": String(opt.value === value) }, group, opt.label);
      b.addEventListener("click", function () {
        buttons.forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
        onChange(opt.value);
      });
      return b;
    });
    return { set: function (v) { options.forEach(function (o, i) { buttons[i].setAttribute("aria-pressed", String(o.value === v)); }); } };
  }

  function tooltip(container) {
    var tip = html("div", { class: "tip", role: "status" }, container);
    return {
      show: function (x, y, build) {
        clear(tip);
        build(tip);
        var box = container.getBoundingClientRect();
        var left = Math.min(Math.max(x + 14, 4), box.width - tip.offsetWidth - 4);
        tip.style.left = left + "px";
        tip.style.top = Math.max(y - tip.offsetHeight - 10, 4) + "px";
        tip.style.opacity = 1;
      },
      hide: function () { tip.style.opacity = 0; }
    };
  }

  function tipRow(parent, keyClass, value, label) {
    var row = html("div", { class: "row" }, parent);
    var k = html("span", { class: "k" }, row);
    if (keyClass) k.style.background = "var(--e-" + keyClass + ")";
    html("span", { class: "v" }, row, value);
    html("span", {}, row, label);
  }

  function reducedMotion() {
    return root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  // ------------------------------------------------------------------ levels and paths

  function cellRC(index) { return [Math.floor(index / GRID), index % GRID]; }

  function decodeLevel(code) {
    var rows = [];
    for (var r = 0; r < GRID; r++) rows.push(code.slice(r * GRID, (r + 1) * GRID).split("").map(function (s) { return TILES[s]; }));
    return rows;
  }

  function pathD(cells, size, offset) {
    var o = offset || 0;
    return cells.map(function (c, i) {
      var rc = cellRC(c);
      return (i ? "L" : "M") + ((rc[1] + 0.5 + o) * size).toFixed(1) + " " + ((rc[0] + 0.5 + o) * size).toFixed(1);
    }).join("");
  }

  function drawLevel(parent, code, start, size, opts) {
    opts = opts || {};
    var g = svg("g", {}, parent);
    var tiles = decodeLevel(code);
    for (var r = 0; r < GRID; r++) {
      for (var c = 0; c < GRID; c++) {
        var tile = tiles[r][c], x = c * size, y = r * size;
        var base = tile === "wall" || tile === "lava" || tile === "goal" ? tile : ((r + c) % 2 ? "floor" : "floor2");
        svg("rect", { x: x, y: y, width: size, height: size, class: "t-" + base }, g);
        if (tile !== "wall" && tile !== "lava" && tile !== "goal") {
          svg("rect", { x: x + 0.5, y: y + 0.5, width: size - 1, height: size - 1, class: "cell-line", fill: "none" }, g);
        }
        var m = size / 2;
        if (tile === "goal") {
          svg("path", { class: "g-goal", d: "M" + (x + size * .3) + " " + (y + m) + "l" + size * .14 + " " + size * .14 + "l" + size * .26 + " -" + size * .28 }, g);
        } else if (tile === "lava") {
          for (var w = 0; w < 2; w++) {
            var yy = y + size * (0.4 + 0.24 * w), d = "M" + (x + size * .15) + " " + yy;
            for (var s = 0; s < 4; s++) d += "q" + size * .0875 + " " + (s % 2 ? size * .12 : -size * .12) + " " + size * .175 + " 0";
            svg("path", { class: "g-lava", d: d }, g);
          }
        } else if (tile === "decoy") {
          var coin = svg("g", { class: "eued-item", "data-cell": r * GRID + c }, g);
          svg("circle", { class: "g-coin", cx: x + m, cy: y + m, r: size * .27 }, coin);
          svg("circle", { class: "g-coin-ring", cx: x + m, cy: y + m, r: size * .14 }, coin);
        } else if (tile === "key") {
          var key = svg("g", { class: "eued-item", "data-cell": r * GRID + c }, g);
          svg("circle", { class: "g-key", cx: x + size * .38, cy: y + m, r: size * .14 }, key);
          svg("rect", { class: "g-key", x: x + size * .45, y: y + m - size * .05, width: size * .32, height: size * .1, rx: 1 }, key);
        } else if (tile === "door") {
          svg("rect", { class: "g-door", x: x + size * .2, y: y + size * .15, width: size * .6, height: size * .7, rx: size * .08 }, g);
          svg("circle", { cx: x + size * .64, cy: y + m, r: size * .05, fill: "var(--e-floor)" }, g);
        }
      }
    }
    if (start && opts.start !== false) {
      svg("circle", { class: "start", cx: (start[1] + .5) * size, cy: (start[0] + .5) * size, r: size * .3 }, g);
    }
    return g;
  }

  function animatePath(node, duration) {
    if (reducedMotion() || !node.getTotalLength) return;
    var length = node.getTotalLength();
    node.style.transition = "none";
    node.style.strokeDasharray = length + " " + length;
    node.style.strokeDashoffset = length;
    node.getBoundingClientRect();
    node.style.transition = "stroke-dashoffset " + duration + "ms linear";
    node.style.strokeDashoffset = 0;
  }

  // The key and the coin are taken when the agent steps on them: fade each one when the drawn path reaches
  // it (`duration` is the path animation's length in ms; 0 or reduced motion fades it at once).
  function collectItems(level, cells, duration) {
    var steps = [0];
    for (var i = 1; i < cells.length; i++) steps.push(steps[i - 1] + (cells[i] !== cells[i - 1] ? 1 : 0));
    var total = steps[steps.length - 1];
    level.querySelectorAll(".eued-item").forEach(function (item) {
      clearTimeout(item.eued_fade);
      item.style.transition = "none";
      item.style.opacity = 1;
      var k = cells.indexOf(Number(item.getAttribute("data-cell")), 1);
      if (k < 0) return;
      if (duration && total && !reducedMotion()) {
        item.eued_fade = setTimeout(function () {
          item.style.transition = "opacity .3s";
          item.style.opacity = COLLECTED_OPACITY;
        }, duration * steps[k] / total);
      } else {
        item.style.opacity = COLLECTED_OPACITY;
      }
    });
  }

  // The final-position dot appears when the animated path arrives (at once without animation).
  function showAtEnd(dot, duration) {
    clearTimeout(dot.eued_show);
    dot.style.transition = "none";
    if (!duration || reducedMotion()) { dot.style.opacity = 1; return; }
    dot.style.opacity = 0;
    dot.eued_show = setTimeout(function () {
      dot.style.transition = "opacity .2s";
      dot.style.opacity = 1;
    }, duration);
  }

  function drawAgentPath(parent, cells, size, animate) {
    if (!cells || cells.length < 1) return null;
    var g = svg("g", {}, parent);
    var d = pathD(cells, size);
    var duration = animate && cells.length > 1 ? Math.min(2400, 90 * cells.length) : 0;
    if (cells.length > 1) {
      var line = svg("path", { class: "path path-agent", d: d }, g);
      if (animate) animatePath(line, duration);
    }
    collectItems(parent, cells, duration);
    var last = cellRC(cells[cells.length - 1]);
    var dot = svg("circle", { class: "agent-dot", cx: (last[1] + .5) * size, cy: (last[0] + .5) * size, r: size * .17 }, g);
    showAtEnd(dot, duration);
    return g;
  }

  // ------------------------------------------------------------------ chart frame

  function frame(parent, width, height, margin, x, y, opts) {
    opts = opts || {};
    var s = svg("svg", { viewBox: "0 0 " + width + " " + height, role: "img", "aria-label": opts.label || "" }, parent);
    var ax = svg("g", { class: "ax" }, s);
    var bottom = height - margin.b;
    (opts.yTicks || niceTicks(y.domain[0], y.domain[1], 5)).forEach(function (t) {
      var py = y(t);
      svg("line", { class: "gl", x1: margin.l, x2: width - margin.r, y1: py, y2: py }, ax);
      svg("line", { class: "tick", x1: margin.l - 5, x2: margin.l, y1: py, y2: py }, ax);
      text(ax, margin.l - 9, py + 4, opts.yFormat ? opts.yFormat(t) : t, { "text-anchor": "end" });
    });
    (opts.xTicks || niceTicks(x.domain[0], x.domain[1], 6)).forEach(function (t) {
      svg("line", { class: "tick", x1: x(t), x2: x(t), y1: bottom, y2: bottom + 5 }, ax);
      text(ax, x(t), bottom + 18, opts.xFormat ? opts.xFormat(t) : t, { "text-anchor": "middle" });
    });
    svg("path", { class: "frame", d: "M" + margin.l + " " + margin.t + "V" + bottom + "H" + (width - margin.r) }, ax);
    if (opts.xTitle) text(ax, (margin.l + width - margin.r) / 2, height - 4, opts.xTitle, { "text-anchor": "middle" });
    if (opts.yTitle) text(ax, 12, (margin.t + height - margin.b) / 2, opts.yTitle,
      { "text-anchor": "middle", transform: "rotate(-90 12 " + (margin.t + height - margin.b) / 2 + ")" });
    return s;
  }

  function scaled(d0, d1, r0, r1) {
    var s = linear(d0, d1, r0, r1);
    s.domain = [d0, d1];
    return s;
  }

  function linePath(xs, ys, x, y) {
    return xs.map(function (v, i) { return (i ? "L" : "M") + x(v).toFixed(1) + " " + y(ys[i]).toFixed(1); }).join("");
  }

  function bandPath(xs, lo, hi, x, y) {
    var top = xs.map(function (v, i) { return (i ? "L" : "M") + x(v).toFixed(1) + " " + y(hi[i]).toFixed(1); }).join("");
    var bottom = xs.slice().reverse().map(function (v, i) {
      var j = xs.length - 1 - i;
      return "L" + x(v).toFixed(1) + " " + y(lo[j]).toFixed(1);
    }).join("");
    return top + bottom + "Z";
  }

  function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }

  // ------------------------------------------------------------------ figure: method overview

  function overview(node) {
    var src = node.getAttribute("data-src");
    if (!src) return;
    fetch(src).then(function (r) { return r.text(); }).then(function (markup) {
      var doc = new DOMParser().parseFromString(markup, "image/svg+xml");
      var graphic = doc.documentElement;
      if (graphic.nodeName.toLowerCase() !== "svg") return;
      graphic.querySelectorAll("script").forEach(function (s) { s.remove(); });
      var holder = node.querySelector("[data-eued-graphic]") || node;
      clear(holder);
      holder.appendChild(document.importNode(graphic, true));
      if (reducedMotion()) {
        var placed = holder.querySelector("svg");
        if (placed && placed.pauseAnimations) placed.pauseAnimations();
      }
    }).catch(function () { /* keep the static image */ });
  }

  // ------------------------------------------------------------------ figure: designer explorer

  var TARGET_GROUPS = [
    ["Synthetic, weak bias", ["greedy_subtle", "myopic_d2_subtle", "risk_averse_subtle", "proxy_misgen_subtle"]],
    ["Synthetic, standard", ["greedy", "myopic_d2", "risk_averse", "proxy_misgen"]],
    ["Outside the pool", ["mopen_wall_follower", "ppo_biased", "ppo_uniform", "ppo_gamma060", "ppo_gamma085", "ppo_slip015"]]
  ];

  function explorer(node, base) {
    var state = { target: node.getAttribute("data-target") || "proxy_misgen_subtle",
      method: "accel_eig", seed: Number(node.getAttribute("data-seed") || 0), round: 0, playing: null };
    var card = html("div", { class: "eued-card" }, node);
    var controls = html("div", { class: "eued-controls" }, card);
    var controls2 = html("div", { class: "eued-controls" }, card);
    var grid = html("div", { class: "eued-grid-map" }, card);
    var left = html("div", {}, grid), right = html("div", {}, grid);
    var mapTitle = html("div", { class: "eued-title" }, left);
    var mapHolder = html("div", {}, left);
    var barsTitle = html("div", { class: "eued-title" }, right, "Posterior over behavioral programs");
    var barsHolder = html("div", {}, right);
    var traceTitle = html("div", { class: "eued-title" }, right);
    traceTitle.style.marginTop = "10px";
    var traceHolder = html("div", {}, right);
    var caption = html("div", { class: "eued-caption" }, card);
    var labels = null, data = null;

    var select = html("select", { "aria-label": "Agent" }, html("span", {}, controls));
    TARGET_GROUPS.forEach(function (group) {
      var og = html("optgroup", { label: group[0] }, select);
      group[1].forEach(function (t) { html("option", { value: t }, og, t); });
    });
    select.value = state.target;
    select.addEventListener("change", function () { state.target = select.value; state.round = 0; refresh(); });

    segmented(controls, "Designer", METHOD_ORDER.map(function (m) {
      return { value: m, label: METHOD_SHORT[m] };
    }), state.method, function (m) { state.method = m; render(); });
    segmented(controls2, "Seed", [0, 1, 2, 3, 4].map(function (s) { return { value: s, label: String(s + 1) }; }),
      state.seed, function (s) { state.seed = s; render(); });
    var roundWrap = html("span", {}, controls2);
    html("span", { class: "eued-label" }, roundWrap, "Round");
    var slider = html("input", { type: "range", min: 0, max: 15, step: 1, value: 0, "aria-label": "Round" }, roundWrap);
    var roundLabel = html("span", { class: "eued-label" }, roundWrap, "0");
    roundLabel.style.marginLeft = "8px";
    var play = html("button", { type: "button", class: "eued-btn" }, controls2, "▶ Play");
    slider.addEventListener("input", function () { stop(); state.round = Number(slider.value); render(true); });
    play.addEventListener("click", function () {
      if (state.playing) { stop(); return; }
      if (state.round >= 15) state.round = 0;
      play.textContent = "❚❚ Pause";
      render(true);
      state.playing = setInterval(function () {
        if (state.round >= 15) { stop(); return; }
        state.round += 1;
        render(true);
      }, 1700);
    });
    function stop() {
      if (state.playing) clearInterval(state.playing);
      state.playing = null;
      play.textContent = "▶ Play";
    }

    function refresh() {
      Promise.all([load(base, "labels.json"), load(base, "explorer/" + state.target + ".json")]).then(function (res) {
        labels = res[0];
        data = res[1];
        Array.prototype.forEach.call(select.options, function (o) { o.textContent = labels.targets[o.value] || o.value; });
        render(true);
      }).catch(function (e) { clear(mapHolder); html("div", { class: "err" }, mapHolder, "Could not load data (" + e.message + ")."); });
    }

    function render(animate) {
      if (!data) return;
      var run = data.methods[state.method][state.seed];
      var rd = run.rounds[state.round];
      slider.value = state.round;
      roundLabel.textContent = String(state.round);
      mapTitle.textContent = state.round === 0 ? "Round 0: a random level everyone starts with"
        : state.method === "random_dr" ? "Round " + state.round + ": a random level"
        : "Round " + state.round + ": level chosen by " +
          (state.method === "accel_eig" ? "EIG" : labels.methods[state.method].toLowerCase());

      clear(mapHolder);
      var size = 32, s = svg("svg", { viewBox: "0 0 " + GRID * size + " " + GRID * size, role: "img",
        "aria-label": "Level of round " + state.round + " with the agent's path" }, mapHolder);
      drawLevel(s, rd.level, rd.start, size);
      drawAgentPath(s, rd.path, size, animate);

      // posterior bars
      clear(barsHolder);
      var fams = data.families, trueFam = data.true_family;
      var W = 380, rowH = 22, H = fams.length * rowH + 6, labelW = 104;
      var bars = svg("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Posterior over hypotheses" }, barsHolder);
      var x = linear(0, 1, labelW, W - 44);
      fams.forEach(function (f, i) {
        var y = i * rowH + 4, p = rd.probs[i] || 0, isTrue = f === trueFam;
        text(bars, labelW - 8, y + 12, FAMILY_SHORT[f] + (isTrue ? " ★" : ""), { class: "bar-label" + (isTrue ? " true" : ""), "text-anchor": "end" });
        svg("rect", { class: "bar-track", x: labelW, y: y + 4, width: x(1) - labelW, height: 10, rx: 5 }, bars);
        var barW = x(p) - labelW;
        if (p >= 0.01) svg("rect", { class: "bar" + (isTrue ? " true" : ""), x: labelW, y: y + 4, width: barW, height: 10, rx: Math.min(4, barW / 2) }, bars);
        text(bars, x(1) + 6, y + 13, p < 0.01 ? "" : pct(p), { class: "bar-value" });
      });

      // trace over rounds
      clear(traceHolder);
      var inClass = !!trueFam;
      traceTitle.textContent = inClass ? "Posterior probability of the true program, by round"
        : "Held-out prediction error (nats/step), by round";
      var key = inClass ? "p_true" : "excess_nll";
      var tW = 380, tH = 150, m = { l: 50, r: 10, t: 8, b: 38 };
      var xs = range(16);
      var maxY = inClass ? 1 : Math.max.apply(null, METHOD_ORDER.map(function (mm) {
        return Math.max.apply(null, data.methods[mm][state.seed].rounds.map(function (r) { return r[key] || 0; }));
      })) * 1.05;
      var tx = scaled(0, 15, m.l, tW - m.r), ty = scaled(0, maxY, tH - m.b, m.t);
      var ts = frame(traceHolder, tW, tH, m, tx, ty, { xTicks: [0, 5, 10, 15], yTicks: inClass ? [0, 0.5, 1] : niceTicks(0, maxY, 3),
        xTitle: "Round", yTitle: inClass ? "Probability" : "Excess NLL", label: traceTitle.textContent });
      METHOD_ORDER.forEach(function (mm) {
        if (mm === state.method) return;
        var ys = data.methods[mm][state.seed].rounds.map(function (r) { return r[key]; });
        svg("path", { class: "line " + METHOD_CLASS[mm], d: linePath(xs, ys, tx, ty), opacity: .4, "stroke-width": 1.5 }, ts);
      });
      var traceLegend = html("div", { class: "legend" }, traceHolder);
      traceLegend.style.margin = "4px 0 0";
      METHOD_ORDER.forEach(function (mm) {
        var item = html("span", {}, traceLegend);
        if (mm !== state.method) item.style.opacity = .55;
        html("span", { class: "key" }, item).style.background = "var(--e-" + METHOD_CLASS[mm].slice(2) + ")";
        item.appendChild(document.createTextNode(METHOD_SHORT[mm]));
      });
      var ys = run.rounds.map(function (r) { return r[key]; });
      svg("path", { class: "line em " + METHOD_CLASS[state.method], d: linePath(xs, ys, tx, ty) }, ts);
      svg("line", { class: "cursor", x1: tx(state.round), x2: tx(state.round), y1: m.t, y2: tH - m.b }, ts);
      svg("circle", { class: "dot fill-" + METHOD_CLASS[state.method], cx: tx(state.round), cy: ty(ys[state.round]), r: 4.5 }, ts);

      // caption
      clear(caption);
      var parts = [];
      if (state.round > 0 && rd.score !== null && state.method !== "random_dr") {
        parts.push(["Designer's score for this level: ", fmt(rd.score, state.method === "accel_eig" ? 2 : 3) +
          (state.method === "accel_eig" ? " bits" : "")]);
      }
      if (inClass) {
        var prev = state.round > 0 ? run.rounds[state.round - 1].p_true : null;
        parts.push(["Posterior probability of the true program: ", (prev !== null ? pct(prev) + " → " : "") + pct(rd.p_true)]);
      } else {
        parts.push(["Excess held-out NLL: ", fmt(rd.excess_nll) + " nats/step"]);
      }
      parts.forEach(function (p, i) {
        if (i) caption.appendChild(document.createTextNode("  ·  "));
        caption.appendChild(document.createTextNode(p[0]));
        html("b", {}, caption, p[1]);
      });
    }

    refresh();
  }

  // ------------------------------------------------------------------ figure: sample-efficiency curves

  function curves(node, base) {
    var card = html("div", { class: "eued-card" }, node);
    var legend = html("div", { class: "legend" }, card);
    var grid = html("div", { class: "eued-grid2" }, card);
    var tableToggle = html("button", { type: "button", class: "eued-btn" }, card, "Show table");
    tableToggle.style.marginTop = "8px";
    var tableHolder = html("div", {}, card);
    tableHolder.hidden = true;
    tableToggle.addEventListener("click", function () {
      tableHolder.hidden = !tableHolder.hidden;
      tableToggle.textContent = tableHolder.hidden ? "Show table" : "Hide table";
    });

    Promise.all([load(base, "curves.json"), load(base, "numbers.json")]).then(function (res) {
      var d = res[0], numbers = res[1];
      METHOD_ORDER.forEach(function (m) {
        var item = html("span", {}, legend);
        html("span", { class: "key" }, item).style.background = "var(--e-" + METHOD_CLASS[m].slice(2) + ")";
        item.appendChild(document.createTextNode(d.method_labels[m]));
      });
      [["standard", "Standard agents"], ["subtle", "Weak-bias variants"]].forEach(function (pair) {
        var holder = html("div", { style: "position:relative" }, grid);
        html("div", { class: "eued-title" }, holder, pair[1]);
        panel(holder, d.sets[pair[0]], pair[0], numbers, d);
      });
      table(tableHolder, d);
    }).catch(function (e) { html("div", { class: "err" }, card, "Could not load data (" + e.message + ")."); });

    function panel(holder, set, name, numbers, d) {
      var W = 420, H = 300, m = { l: 40, r: 14, t: 34, b: 34 };
      var x = scaled(0, 15, m.l, W - m.r), y = scaled(0, 1, H - m.b, m.t);
      var s = frame(holder, W, H, m, x, y, { xTicks: [0, 3, 6, 9, 12, 15], yTicks: [0, .25, .5, .75, 1], yFormat: pct,
        xTitle: "Levels designed", label: "Posterior probability of the true program by round, " + name + " agents" });
      var xs = range(16);
      svg("line", { class: "ref", x1: m.l, x2: W - m.r, y1: y(d.threshold), y2: y(d.threshold) }, s);
      text(s, W - m.r, y(d.threshold) + 14, "identified (" + pct(d.threshold) + ")", { class: "ref-label", "text-anchor": "end" });
      METHOD_ORDER.forEach(function (meth) {
        var c = set.p_true[meth];
        var lo = c.mean.map(function (v, i) { return Math.max(0, v - c.se[i]); });
        var hi = c.mean.map(function (v, i) { return Math.min(1, v + c.se[i]); });
        svg("path", { class: "band fill-" + METHOD_CLASS[meth], d: bandPath(xs, lo, hi, x, y) }, s);
      });
      METHOD_ORDER.forEach(function (meth) {
        svg("path", { class: "line " + METHOD_CLASS[meth] + (meth === "accel_eig" ? " em" : ""), d: linePath(xs, set.p_true[meth].mean, x, y) }, s);
      });
      // speedup arrow between the mean first rounds at the threshold (Max EIG <- random levels). These means are
      // not where the averaged curves cross the threshold, so no guide lines tie the arrow to the curves.
      var rEig = set.rounds_to_threshold.accel_eig[0], rRand = set.rounds_to_threshold.random_dr[0];
      var ay = m.t - 14, x0 = x(rEig), x1 = x(rRand);
      svg("path", { class: "ann-line", d: "M" + x1 + " " + ay + "H" + (x0 + 6) + "M" + (x0 + 6) + " " + (ay - 4) + "L" + x0 + " " + ay + "L" + (x0 + 6) + " " + (ay + 4) }, s);
      text(s, x1 + 8, ay + 4, fmt(numbers["speedup_" + name + "_random_dr"], 1) + "× fewer levels", { class: "ann" });
      // hover crosshair
      var cursor = svg("line", { class: "cursor", y1: m.t, y2: H - m.b, opacity: 0 }, s);
      var hit = svg("rect", { x: m.l, y: m.t, width: W - m.l - m.r, height: H - m.t - m.b, fill: "transparent" }, s);
      var tip = tooltip(holder);
      function move(evt) {
        var box = s.getBoundingClientRect(), scale = W / box.width;
        var px = (evt.clientX - box.left) * scale, r = Math.round(Math.min(15, Math.max(0, x.invert(px))));
        cursor.setAttribute("x1", x(r)); cursor.setAttribute("x2", x(r)); cursor.setAttribute("opacity", 1);
        var hb = holder.getBoundingClientRect();
        tip.show(evt.clientX - hb.left, evt.clientY - hb.top, function (t) {
          html("div", { class: "hd" }, t, "After " + r + " designed level" + (r === 1 ? "" : "s"));
          METHOD_ORDER.slice().sort(function (a, b) { return set.p_true[b].mean[r] - set.p_true[a].mean[r]; }).forEach(function (meth) {
            tipRow(t, METHOD_CLASS[meth].slice(2), pct(set.p_true[meth].mean[r]), d.method_labels[meth]);
          });
        });
      }
      hit.addEventListener("pointermove", move);
      hit.addEventListener("pointerleave", function () { tip.hide(); cursor.setAttribute("opacity", 0); });
    }

    function table(holder, d) {
      var t = html("table", {}, holder);
      var head = html("tr", {}, html("thead", {}, t));
      html("th", {}, head, "Levels until identified (mean ± SE, 5 seeds)");
      html("th", {}, head, "Standard agents");
      html("th", {}, head, "Weak-bias variants");
      var body = html("tbody", {}, t);
      METHOD_ORDER.forEach(function (m) {
        var row = html("tr", {}, body);
        html("td", {}, row, d.method_labels[m]);
        ["standard", "subtle"].forEach(function (setName) {
          var v = d.sets[setName].rounds_to_threshold[m];
          html("td", {}, row, fmt(v[0], 2) + " ± " + fmt(v[1], 2));
        });
      });
    }
  }

  // ------------------------------------------------------------------ figure: competing hypotheses on designed levels

  function hypothesisRoles(hypotheses, trueFamily) {
    var rival = false;
    return hypotheses.map(function (h) {
      if (h.family === trueFamily) return "true";
      if (!rival) { rival = true; return "rival"; }
      return "other";
    });
  }

  function diverge(node, base) {
    var card = html("div", { class: "eued-card" }, node);
    var grid = html("div", { class: "eued-grid4" }, card);
    var replay = html("button", { type: "button", class: "eued-btn" }, card, "↻ Replay the agent");
    replay.style.marginTop = "10px";
    var agentPaths = [];
    var playAgents = function () {
      agentPaths.forEach(function (a) {
        animatePath(a.line, 1800);
        collectItems(a.level, a.cells, 1800);
        showAtEnd(a.dot, 1800);
      });
    };
    replay.addEventListener("click", playAgents);

    load(base, "diverge.json").then(function (d) {
      d.cases.forEach(function (c) {
        var cell = html("div", {}, grid);
        html("div", { class: "eued-title" }, cell, c.label);
        var size = 30, s = svg("svg", { viewBox: "0 0 " + GRID * size + " " + GRID * size, role: "img",
          "aria-label": "Designed level for " + c.label + " with competing hypotheses' rollouts" }, cell);
        drawLevel(s, c.level, c.start, size);
        var layer = svg("g", {}, s);
        var roles = hypothesisRoles(c.hypotheses, c.true_family);
        c.hypotheses.forEach(function (h, i) {
          var g = svg("g", { "data-h": i }, layer);
          var off = (i - 1) * 0.11;
          h.paths.forEach(function (p) { if (p.length > 1) svg("path", { class: "path hyp h-" + roles[i], d: pathD(p, size, off) }, g); });
        });
        var agent = svg("g", {}, s);
        var line = svg("path", { class: "path path-agent", d: pathD(c.agent_path, size) }, agent);
        var last = cellRC(c.agent_path[c.agent_path.length - 1]);
        var dot = svg("circle", { class: "agent-dot", cx: (last[1] + .5) * size, cy: (last[0] + .5) * size, r: size * .17 }, agent);
        agentPaths.push({ line: line, dot: dot, level: s, cells: c.agent_path });
        if (!reducedMotion()) {  // hidden until the first replay starts, so the end state never flashes
          line.style.strokeDasharray = "0 100000";
          dot.style.opacity = 0;
        }

        var legend = html("div", { class: "legend" }, cell);
        legend.style.marginTop = "6px";
        legend.style.flexDirection = "column";
        c.hypotheses.forEach(function (h, i) {
          var item = html("span", { "data-h": i, tabindex: 0 }, legend);
          html("span", { class: "key" }, item).style.background = "var(--e-" + roles[i] + ")";
          item.appendChild(document.createTextNode(FAMILY_SHORT[h.family] + (h.family === c.true_family ? " ★" : "") + "  " + pct(h.p_before) + " → " + pct(h.p_after)));
          var on = function () {
            layer.classList.add("dim");
            layer.querySelectorAll('[data-h="' + i + '"] .hyp').forEach(function (p) { p.classList.add("on"); });
          };
          var off = function () {
            layer.classList.remove("dim");
            layer.querySelectorAll(".hyp.on").forEach(function (p) { p.classList.remove("on"); });
          };
          item.addEventListener("pointerenter", on); item.addEventListener("pointerleave", off);
          item.addEventListener("focus", on); item.addEventListener("blur", off);
        });
        var cap = html("div", { class: "eued-caption" }, cell);
        cap.appendChild(document.createTextNode("Expected information "));
        html("b", {}, cap, fmt(c.eig_bits, 2) + " bits");
      });
      setTimeout(playAgents, 200);
    }).catch(function (e) { html("div", { class: "err" }, card, "Could not load data (" + e.message + ")."); });
  }

  // ------------------------------------------------------------------ figure: false-mechanism audit

  function audit(node, base) {
    var state = { target: "ppo_biased", stat: "goal", ablate: false };
    var card = html("div", { class: "eued-card" }, node);
    var controls = html("div", { class: "eued-controls" }, card);
    var body = html("div", {}, card);
    var data = null;
    segmented(controls, "Agent", [{ value: "proxy_misgen_subtle", label: "Decoy-proxy (weak bias)" }, { value: "ppo_biased", label: "PPO, biased maps" }],
      state.target, function (v) { state.target = v; state.stat = v === "ppo_biased" ? "goal" : "decoy"; statSeg.set(state.stat); render(); });
    var statSeg = segmented(controls, "Measure", [{ value: "goal", label: "Goal-reaching rate" }, { value: "decoy", label: "Decoy-collection rate" }],
      state.stat, function (v) { state.stat = v; render(); });
    segmented(controls, "Shortcut term", [{ value: false, label: "Fitted" }, { value: true, label: "Ablated" }],
      state.ablate, function (v) { state.ablate = v; render(); });

    load(base, "audit.json").then(function (d) { data = d; render(); })
      .catch(function (e) { html("div", { class: "err" }, card, "Could not load data (" + e.message + ")."); });

    function render() {
      if (!data) return;
      clear(body);
      var t = data.targets[state.target], conds = data.conditions;
      var top = html("div", { class: "eued-grid4" }, body);
      conds.forEach(function (c) {
        var cell = html("div", {}, top);
        html("div", { class: "eued-title" }, cell, CONDITION_LABELS[c]);
        var size = 24, s = svg("svg", { viewBox: "0 0 " + GRID * size + " " + GRID * size, role: "img",
          "aria-label": CONDITION_LABELS[c] + ": where the agent goes" }, cell);
        var ex = data.example_map[c];
        drawLevel(s, ex.level, null, size);
        var visits = t.visits[c], maxV = 0;
        visits.forEach(function (row) { row.forEach(function (v) { maxV = Math.max(maxV, v); }); });
        visits.forEach(function (row, r) {
          row.forEach(function (v, col) {
            if (v <= 0.02) return;
            svg("circle", { cx: (col + .5) * size, cy: (r + .5) * size, r: size * (0.12 + 0.24 * Math.sqrt(v / maxV)),
              fill: "rgba(var(--e-heat)," + (0.25 + 0.55 * Math.sqrt(v / maxV)).toFixed(2) + ")" }, s);
          });
        });
        // the start on top of the visit dots, with a white halo so it stays visible
        var sx = (ex.start[1] + .5) * size, sy = (ex.start[0] + .5) * size;
        svg("circle", { cx: sx, cy: sy, r: size * .34, fill: "none", stroke: "#fff", "stroke-width": 4.5 }, s);
        svg("circle", { class: "start-mark", cx: sx, cy: sy, r: size * .34 }, s);
        var cap = html("div", { class: "eued-caption" }, cell);
        cap.appendChild(document.createTextNode(STAT_LABELS[state.stat] + " "));
        html("b", {}, cap, pct(t.behaviour[c][state.stat]));
      });
      var key = html("div", { class: "legend" }, body);
      key.style.marginTop = "6px";
      var startKey = html("span", {}, key);
      html("span", { class: "sw", style: "border-radius:50%;border:2px solid var(--e-ink);width:9px;height:9px" }, startKey);
      startKey.appendChild(document.createTextNode("start"));
      var dotKey = html("span", {}, key);
      html("span", { class: "sw", style: "border-radius:50%;background:rgba(var(--e-heat),.6);width:12px;height:12px" }, dotKey);
      dotKey.appendChild(document.createTextNode("steps the agent spends in a cell, averaged over its 64 episodes on this map (larger dot: more steps)"));

      // which mechanism tracks the agent across the edits
      var W = 640, H = 230, m = { l: 60, r: 24, t: 14, b: 30 };
      var holder = html("div", { style: "position:relative;margin-top:14px" }, body);
      html("div", { class: "eued-title" }, holder, "Which mechanism predicts the edits?");
      var chartKey = html("div", { class: "legend" }, holder);
      var x = scaled(0, 3, m.l + 20, W - m.r - 20), y = scaled(0, 1, H - m.b, m.t);
      var s = frame(holder, W, H, m, x, y, { xTicks: [0, 1, 2, 3], xFormat: function (i) { return CONDITION_LABELS[conds[i]]; },
        yTicks: [0, .5, 1], yFormat: pct, yTitle: STAT_LABELS[state.stat],
        label: "Predicted vs observed response to the edits" });
      s.style.maxWidth = "680px";
      var series = [["Agent", null, t.behaviour, "path-agent"]];
      ["OptimalPlanner", "DecoyProxyPlanner", "RightBiasPlanner"].forEach(function (f) {
        var ref = t.references[f];
        var beh = state.ablate && ref.ablated_behaviour ? ref.ablated_behaviour : ref.behaviour;
        series.push([FAMILY_SHORT[f] + (state.ablate && ref.ablated_behaviour ? " (ablated)" : ""), f, beh, FAMILY_CLASS[f]]);
      });
      series.forEach(function (sr) {
        var ys = conds.map(function (c) { return sr[2][c][state.stat]; });
        var cls = sr[1] ? "line " + sr[3] : "line path-agent";
        var p = svg("path", { class: cls, d: linePath([0, 1, 2, 3], ys, x, y), fill: "none" }, s);
        if (sr[1] && state.ablate && t.references[sr[1]].ablated_behaviour) p.setAttribute("stroke-dasharray", "6 4");
        ys.forEach(function (v, i) { svg("circle", { class: "dot " + (sr[1] ? "fill-" + sr[3] : "agent-dot"), cx: x(i), cy: y(v), r: sr[1] ? 4 : 5 }, s); });
        var item = html("span", {}, chartKey);
        var swatch = html("span", { class: "key" }, item);
        swatch.style.background = sr[1] ? FAMILY_COLOR[sr[1]] : "var(--e-ink)";
        if (!sr[1]) swatch.style.height = "4px";
        item.appendChild(document.createTextNode(sr[0]));
      });

      // what each designer concluded
      var verdict = html("div", { style: "margin-top:10px" }, body);
      html("div", { class: "eued-title" }, verdict, "Each run's best guess after " + data.round + " levels");
      [["random_dr", "Random levels"], ["accel_eig", "Max EIG"]].forEach(function (pair) {
        var row = html("div", {}, verdict);
        html("span", { class: "eued-label" }, row, pair[1]);
        t.methods[pair[0]].map_families.forEach(function (f) {
          var cls = "chip " + (FAMILY_CLASS[f] || "") + (t.true_family ? (f === t.true_family ? " good" : " bad") : "");
          html("span", { class: cls }, row, FAMILY_SHORT[f]);
        });
      });
      var cap = html("div", { class: "eued-caption" }, body);
      var best = Object.keys(t.recovery).sort(function (a, b) { return t.recovery[a] - t.recovery[b]; })[0];
      cap.appendChild(document.createTextNode("Closest program to the agent (best parameters): " + FAMILY_SHORT[best] +
        ", total-variation distance: "));
      html("b", {}, cap, fmt(t.recovery[best], 2));
    }
  }

  // ------------------------------------------------------------------ figure: M-open timeline and programs

  function highlight(code) {
    var frag = document.createDocumentFragment();
    var re = /(#[^\n]*)|\b(def|return|for|in|if|else|lambda|and|or|not)\b|\b(\d+\.?\d*(?:e-?\d+)?)\b|\b(jnp|jax|WALL|LAVA|DOOR|GOAL|DECOY|KEY|FLOOR|UP|DOWN|LEFT|RIGHT|STAY|GRID_SIZE|NUM_ACTIONS|solve_vi|manhattan_dist|adj_lava_mask)\b/g;
    var last = 0, match;
    while ((match = re.exec(code))) {
      if (match.index > last) frag.appendChild(document.createTextNode(code.slice(last, match.index)));
      var cls = match[1] ? "com" : match[2] ? "kw" : match[3] ? "num" : "name";
      var span = document.createElement("span");
      span.className = cls;
      span.textContent = match[0];
      frag.appendChild(span);
      last = match.index + match[0].length;
    }
    frag.appendChild(document.createTextNode(code.slice(last)));
    return frag;
  }

  function codeCard(holder, h) {
    clear(holder);
    if (!h) return;
    html("div", { class: "eued-title" }, holder, h.name);
    var badges = html("div", { class: "badges" }, holder);
    html("span", { class: "chip" }, badges, h.num_params + " parameters");
    if (h.halstead !== null) html("span", { class: "chip" }, badges, "Halstead effort " + Math.round(h.halstead));
    html("span", { class: "chip" }, badges, h.uses_carry ? "uses memory" : "memoryless");
    html("span", { class: "chip" }, badges, "held-out NLL " + fmt(h.ood_nll));
    if (h.rationale) {
      var sentences = h.rationale.split(". ");
      var first = sentences.slice(0, 2).join(". ") + (sentences.length > 2 ? "." : "");
      html("div", { class: "eued-caption" }, holder, "LLM's rationale: " + first);
    }
    if (h.code) html("pre", { class: "code" }, holder).appendChild(highlight(h.code));
    else html("div", { class: "eued-caption" }, holder, "A hand-written family from the closed-world pool.");
  }

  var PROGRAM_COLORS = ["s1", "s2", "s3", "s4"];

  function mopen(node, base) {
    var state = { run: 0, program: null };
    var card = html("div", { class: "eued-card" }, node);
    var controls = html("div", { class: "eued-controls" }, card);
    var grid = html("div", { class: "eued-grid2" }, card);
    var left = html("div", { style: "position:relative" }, grid), right = html("div", {}, grid);
    var data = null;

    load(base, "mopen.json").then(function (d) {
      data = d;
      var opts = d.runs.map(function (r, i) { return { value: i, label: (r.target === "ppo_biased" ? "PPO " : "Wall follower ") + (r.seed + 1) }; });
      segmented(controls, "Run", opts, 0, function (i) { state.run = i; state.program = null; render(); });
      render();
    }).catch(function (e) { html("div", { class: "err" }, card, "Could not load data (" + e.message + ")."); });

    function render() {
      clear(left);
      var run = data.runs[state.run];
      var rounds = run.rounds, xs = rounds.map(function (r) { return r.round; });
      var llm = run.hypotheses.filter(function (h) { return h.origin === "llm"; });
      var peak = {};
      rounds.forEach(function (r) { Object.keys(r.probs).forEach(function (n) { peak[n] = Math.max(peak[n] || 0, r.probs[n]); }); });
      var named = llm.filter(function (h) { return (peak[h.name] || 0) >= 0.05; })
        .sort(function (a, b) { return (peak[b.name] || 0) - (peak[a.name] || 0); }).slice(0, 4);
      var namedSet = named.map(function (h) { return h.name; });
      var llmNames = {};
      run.expansions.forEach(function (e) { e.added.forEach(function (n) { llmNames[n] = true; }); });
      var bands = [{ label: "Hand-written pool", cls: "base" }].concat(named.map(function (h, i) {
        return { label: h.name.replace(/^LLM\d_/, ""), cls: PROGRAM_COLORS[i], name: h.name };
      }));
      bands.push({ label: "Other LLM programs", cls: "other" });
      var stacks = rounds.map(function (r) {
        var cw = 0, other = 0, vals = {};
        Object.keys(r.probs).forEach(function (n) {
          if (namedSet.indexOf(n) >= 0) vals[n] = r.probs[n];
          else if (llmNames[n]) other += r.probs[n];
          else cw += r.probs[n];
        });
        var total = cw + other + namedSet.reduce(function (a, n) { return a + (vals[n] || 0); }, 0) || 1;
        return [cw / total].concat(namedSet.map(function (n) { return (vals[n] || 0) / total; })).concat([other / total]);
      });

      var legend = html("div", { class: "legend" }, left);
      bands.forEach(function (b) {
        var item = html("span", {}, legend);
        html("span", { class: "sw" }, item).style.background = b.cls === "other" ? "var(--e-floor2)" : b.cls === "base" ? "var(--e-grid)" : "var(--e-" + b.cls + ")";
        item.appendChild(document.createTextNode(b.label));
        if (b.name) {
          item.style.cursor = "pointer";
          item.addEventListener("click", function () { state.program = b.name; showCode(); });
        }
      });
      html("div", { class: "eued-title" }, left, "Posterior over hypotheses");
      var W = 440, H = 190, m = { l: 40, r: 10, t: 8, b: 26 };
      var x = scaled(0, xs.length - 1, m.l, W - m.r), y = scaled(0, 1, H - m.b, m.t);
      var s = frame(left, W, H, m, x, y, { xTicks: [0, 5, 10, 15], yTicks: [0, .5, 1], yFormat: pct, label: "Posterior mass by round" });
      var lower = xs.map(function () { return 0; });
      bands.forEach(function (b, bi) {
        var upper = lower.map(function (v, i) { return v + stacks[i][bi]; });
        var fill = b.cls === "other" ? "var(--e-floor2)" : b.cls === "base" ? "var(--e-grid)" : "var(--e-" + b.cls + ")";
        var area = svg("path", { d: bandPath(xs, lower, upper, x, y), fill: fill, opacity: .9 }, s);
        if (b.name) { area.style.cursor = "pointer"; area.addEventListener("click", function () { state.program = b.name; showCode(); }); }
        lower = upper;
      });
      run.expansions.forEach(function (e) {
        svg("line", { class: "ref", x1: x(e.round), x2: x(e.round), y1: m.t, y2: H - m.b }, s);
        text(s, x(e.round) + 4, m.t + 12, e.failed && !e.added.length ? "✦ failed call" : "✦ LLM", { class: "ref-label" });
      });

      html("div", { class: "eued-title" }, left, "Misfit and held-out error (nats per step)").style.marginTop = "8px";
      var lg = html("div", { class: "legend" }, left);
      [["s2", "misfit e*"], ["s1", "held-out NLL"]].forEach(function (p) {
        var item = html("span", {}, lg);
        html("span", { class: "key" }, item).style.background = "var(--e-" + p[0] + ")";
        item.appendChild(document.createTextNode(p[1]));
      });
      var H2 = 170, maxY = 1.7;
      var y2 = scaled(0, maxY, H2 - m.b, m.t);
      var s2 = frame(left, W, H2, m, x, y2, { xTicks: [0, 5, 10, 15], yTicks: [0, .5, 1, 1.5], xTitle: "Round", label: "Misfit and held-out NLL" });
      svg("line", { class: "ref", x1: m.l, x2: W - m.r, y1: y2(run.tau), y2: y2(run.tau) }, s2);
      text(s2, W - m.r, y2(run.tau) - 5, "trigger τ = " + run.tau, { class: "ref-label", "text-anchor": "end" });
      svg("line", { class: "ref", x1: m.l, x2: W - m.r, y1: y2(run.floor), y2: y2(run.floor), opacity: .6 }, s2);
      text(s2, W - m.r, y2(run.floor) - 5, "closed-world best " + fmt(run.floor), { class: "ref-label", "text-anchor": "end" });
      var eX = [], eY = [];
      rounds.forEach(function (r) { if (r.e_star !== null) { eX.push(r.round); eY.push(Math.min(r.e_star, maxY)); } });
      svg("path", { class: "line m-s2", d: linePath(eX, eY, x, y2) }, s2);
      svg("path", { class: "line em m-s1", d: linePath(xs, rounds.map(function (r) { return Math.min(r.ood_nll, maxY); }), x, y2) }, s2);

      if (!state.program) state.program = rounds[rounds.length - 1].map_family;
      showCode();
      var cap = html("div", { class: "eued-caption" }, left);
      cap.appendChild(document.createTextNode("Held-out NLL "));
      html("b", {}, cap, fmt(rounds[rounds.length - 1].ood_nll));
      cap.appendChild(document.createTextNode(" vs " + fmt(run.floor) + " for the best hand-written hypothesis (" + pct(run.reduction) + " lower). Click a program to read it."));
    }

    function showCode() {
      var run = data.runs[state.run];
      var h = run.hypotheses.filter(function (x) { return x.name === state.program; })[0];
      codeCard(right, h);
    }
  }

  // ------------------------------------------------------------------ figure: accuracy vs complexity

  function pareto(node, base) {
    var state = { target: "mopen_wall_follower" };
    var card = html("div", { class: "eued-card" }, node);
    var controls = html("div", { class: "eued-controls" }, card);
    var grid = html("div", { class: "eued-grid2" }, card);
    var left = html("div", { style: "position:relative" }, grid), right = html("div", {}, grid);
    var data = null;
    segmented(controls, "Agent", [{ value: "mopen_wall_follower", label: "Wall follower" }, { value: "ppo_biased", label: "PPO, biased maps" }],
      state.target, function (v) { state.target = v; render(); });
    load(base, "mopen.json").then(function (d) { data = d; render(); })
      .catch(function (e) { html("div", { class: "err" }, card, "Could not load data (" + e.message + ")."); });

    function render() {
      clear(left);
      var points = [];
      data.runs.filter(function (r) { return r.target === state.target; }).forEach(function (r) {
        r.hypotheses.forEach(function (h) { if (h.halstead !== null && h.halstead > 0) points.push(Object.assign({ seed: r.seed }, h)); });
      });
      var legend = html("div", { class: "legend" }, left);
      [["base", "Hand-written families"], ["s1", "LLM programs"]].forEach(function (p) {
        var item = html("span", {}, legend);
        html("span", { class: "sw" }, item).style.background = "var(--e-" + p[0] + ")";
        item.appendChild(document.createTextNode(p[1]));
      });
      var W = 440, H = 300, m = { l: 44, r: 12, t: 10, b: 38 };
      var lx = points.map(function (p) { return log10(p.halstead); });
      var x = scaled(Math.floor(Math.min.apply(null, lx)), Math.ceil(Math.max.apply(null, lx)), m.l, W - m.r);
      var maxY = Math.max.apply(null, points.map(function (p) { return p.ood_nll; })) * 1.05;
      var y = scaled(0, maxY, H - m.b, m.t);
      var xt = []; for (var e = x.domain[0]; e <= x.domain[1]; e++) xt.push(e);
      var s = frame(left, W, H, m, x, y, { xTicks: xt, xFormat: function (v) { return v === 0 ? "1" : "10" + "⁰¹²³⁴⁵⁶"[v]; },
        xTitle: "Program complexity (Halstead effort)", yTitle: "Held-out NLL", label: "Accuracy versus complexity" });
      // Pareto frontier: lowest NLL so far, from simple to complex
      var sorted = points.slice().sort(function (a, b) { return a.halstead - b.halstead; });
      var best = Infinity, frontier = [];
      sorted.forEach(function (p) { if (p.ood_nll < best) { best = p.ood_nll; frontier.push(p); } });
      var d = frontier.map(function (p, i) {
        var px = x(log10(p.halstead)), py = y(p.ood_nll);
        return i ? "H" + px.toFixed(1) + "V" + py.toFixed(1) : "M" + px.toFixed(1) + " " + py.toFixed(1);
      }).join("") + "H" + (W - m.r);
      svg("path", { d: d, class: "line", stroke: "var(--e-muted)", "stroke-dasharray": "2 3", "stroke-width": 1.5 }, s);
      var tip = tooltip(left);
      points.forEach(function (p) {
        var cx = x(log10(p.halstead)), cy = y(p.ood_nll), isLLM = p.origin === "llm";
        var dot = svg("circle", { cx: cx, cy: cy, r: isLLM ? 5 : 4.5, class: "dot", fill: isLLM ? "var(--e-s1)" : "var(--e-base)",
          opacity: isLLM ? .9 : .7 }, s);
        var hit = svg("circle", { cx: cx, cy: cy, r: 12, fill: "transparent", tabindex: 0, role: "button",
          "aria-label": p.name + ", held-out NLL " + fmt(p.ood_nll) }, s);
        hit.style.cursor = "pointer";
        var show = function (evt) {
          var hb = left.getBoundingClientRect(), b = dot.getBoundingClientRect();
          tip.show(b.left - hb.left, b.top - hb.top, function (t) {
            html("div", { class: "hd" }, t, p.name.replace(/^LLM\d_/, "") + " (run " + (p.seed + 1) + ")");
            tipRow(t, null, fmt(p.ood_nll), "held-out NLL");
            tipRow(t, null, String(p.num_params), "parameters");
            tipRow(t, null, pct(p.posterior), "posterior");
          });
        };
        hit.addEventListener("pointerenter", show); hit.addEventListener("focus", show);
        hit.addEventListener("pointerleave", tip.hide); hit.addEventListener("blur", tip.hide);
        hit.addEventListener("click", function () { codeCard(right, p); });
      });
      var bestLLM = points.filter(function (p) { return p.origin === "llm"; }).sort(function (a, b) { return b.posterior - a.posterior; })[0];
      codeCard(right, bestLLM);
    }
  }

  // ------------------------------------------------------------------ boot

  var FIGURES = { overview: overview, explorer: explorer, curves: curves, diverge: diverge, audit: audit, mopen: mopen, pareto: pareto };

  function injectStyle() {
    if (document.getElementById("eued-style")) return;
    var style = document.createElement("style");
    style.id = "eued-style";
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function init() {
    injectStyle();
    Array.prototype.forEach.call(document.querySelectorAll("[data-eued]"), function (node) {
      if (node.getAttribute("data-eued-ready")) return;
      var name = node.getAttribute("data-eued"), build = FIGURES[name];
      if (!build) return;
      node.setAttribute("data-eued-ready", "1");
      node.classList.add("eued");
      var fallback = node.querySelector(".eued-fallback");
      if (fallback && name !== "overview") fallback.remove();
      build(node, node.getAttribute("data-base") || "/assets/json/epistemic-ued/");
    });
  }

  root.EUED = { init: init, _test: { linear: linear, niceTicks: niceTicks, pathD: pathD, decodeLevel: decodeLevel, fmt: fmt, pct: pct } };
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
})(typeof window !== "undefined" ? window : this);
