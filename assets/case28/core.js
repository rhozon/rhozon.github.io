/* Calculations the crop-failure page runs in the browser, kept apart from the drawing so that
   tests/test_app.py can check them against Python. */
(function (glob) {
  "use strict";

  /* Backtest numbers travel as one printable character each: '!' is missing, then 91 levels from 0 to
     1, skipping the backslash so that the file needs no escapes. */
  function decode(s, i) {
    var c = s.charCodeAt(i);
    if (c === 33) return null;
    return (c > 92 ? c - 36 : c - 35) / 90;
  }

  /* Same alphabet for yield anomalies, from -60% to +60%. */
  function decodeYield(s, i) {
    var v = decode(s, i);
    return v === null ? null : -0.6 + 1.2 * v;
  }

  /* Yield quantiles at any Nino 3.4 value, linear between grid points. */
  function yieldAt(grid, Q, x) {
    if (x <= grid[0]) return Q[0].slice();
    for (var i = 1; i < grid.length; i++) {
      if (x <= grid[i]) {
        var w = (x - grid[i - 1]) / (grid[i] - grid[i - 1]);
        return Q[i].map(function (b, j) { return Q[i - 1][j] + w * (b - Q[i - 1][j]); });
      }
    }
    return Q[Q.length - 1].slice();
  }

  /* Read a distribution given by quantiles at levels tau. */
  function cdfAt(tau, q, x) {
    if (x <= q[0]) return tau[0] * (x >= q[0] ? 1 : 0.5);
    for (var i = 1; i < q.length; i++) {
      if (x <= q[i]) return q[i] === q[i - 1] ? tau[i] : tau[i - 1] + (tau[i] - tau[i - 1]) * (x - q[i - 1]) / (q[i] - q[i - 1]);
    }
    return 1 - 0.5 * (1 - tau[tau.length - 1]);
  }

  function quantileAt(tau, q, p) {
    if (p <= tau[0]) return q[0];
    for (var i = 1; i < tau.length; i++) {
      if (p <= tau[i]) return q[i - 1] + (q[i] - q[i - 1]) * (p - tau[i - 1]) / (tau[i] - tau[i - 1]);
    }
    return q[q.length - 1];
  }

  var Z = [-1.834, -1.383, -1.083, -0.842, -0.637, -0.454, -0.282, -0.113, 0.113, 0.282, 0.454, 0.637, 0.842, 1.083, 1.383, 1.834];

  /* Price change after a yield change. `yq` are yield changes (fractions) at equal spacing, the price
     moves by b (standard error se) per unit of log output lost, and `noise` holds quantiles of the usual
     price movement over the same months (log), or null to leave it out. Returns sorted price changes. */
  function priceDraws(yq, b, se, noise) {
    var out = [], zs = se > 0 ? Z : [0], ns = noise || [0];
    yq.forEach(function (y) {
      var loss = -Math.log(1 + y);
      zs.forEach(function (z) {
        ns.forEach(function (n) { out.push(Math.exp((b + se * z) * loss + n) - 1); });
      });
    });
    return out.sort(function (a, c) { return a - c; });
  }

  function pick(sorted, p) {
    var i = (sorted.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo);
  }

  /* Act when the chance of failure is at least cost / loss. Returns the expected cost, in the same
     money, of following the forecast, always acting and never acting. */
  function decide(p, cost, loss) {
    var act = p >= cost / loss;
    return { act: act, follow: act ? cost : p * loss, always: cost, never: p * loss };
  }

  var api = { decode: decode, decodeYield: decodeYield, yieldAt: yieldAt, cdfAt: cdfAt, quantileAt: quantileAt,
    priceDraws: priceDraws, pick: pick, decide: decide, Z: Z };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else glob.CFX = api;
})(this);
