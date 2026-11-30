/* Calculations of the interactive part, checked against the Python package in the tests (tests/test_js_port.py). */
(function (root, make) {
  var api = make();
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ARGSCORE = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var PDO = 20, BASE = 600, ODDS = 50, FACTOR = PDO / Math.LN2, OFFSET = BASE - FACTOR * Math.log(ODDS);
  function expit(x) { return x >= 0 ? 1 / (1 + Math.exp(-x)) : Math.exp(x) / (1 + Math.exp(x)); }
  function logit(p) { return Math.log(p / (1 - p)); }
  function bin(x, cuts) {
    if (x === null || x === undefined || !isFinite(x)) return cuts.length + 1;
    var b = 0;
    while (b < cuts.length && x > cuts[b]) b++;
    return b;
  }
  /* card: {variable: {cuts, points}}; x: {variable: value}; ab: recalibration of the log-odds */
  function score(card, x, ab) {
    var pts = 0, parts = [];
    Object.keys(card).forEach(function (v) {
      var c = card[v], b = bin(x[v], c.cuts), best = -Infinity;
      c.points.forEach(function (p, i) { if (c.n[i] > 0 && p > best) best = p; });
      pts += c.points[b];
      parts.push({v: v, bin: b, points: c.points[b], lost: best - c.points[b]});
    });
    var z = (OFFSET - pts) / FACTOR;
    var p = expit(ab[0] + ab[1] * z);
    parts.sort(function (a, b) { return b.lost - a.lost; });
    return {points: pts, z: z, pd: p, parts: parts};
  }
  function linear(m, x) { return m.w.reduce(function (s, w, i) { return s + w * (x[i] - m.mu[i]) / m.sd[i]; }, m.b); }
  function design(x) {
    var v = x.map(function (a, i) { return typeof a === 'number' && isFinite(a) ? a : (i === 5 ? 1 : 0); });
    return v.concat([Math.sqrt(Math.max(v[0], 0)), Math.sqrt(Math.max(v[5], 0))]);
  }
  function shift(z, p0, p1) { return z + logit(p1) - logit(p0); }
  function interp(xs, ys, x) {
    if (x <= xs[0]) return ys[0];
    for (var i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
    return ys[ys.length - 1];
  }
  return {FACTOR: FACTOR, OFFSET: OFFSET, expit: expit, logit: logit, bin: bin, score: score, linear: linear, design: design,
          shift: shift, interp: interp};
});
