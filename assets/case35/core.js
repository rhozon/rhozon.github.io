/* The business arithmetic of the case, the same as renewalprice/economics.py. */
(function (scope) {
  "use strict";
  function laterYears(renewal, years) {
    var s = 0;
    for (var k = 0; k < years - 1; k++) s += Math.pow(renewal, k);
    return s;
  }
  function gain(points, lost, margin, renewal, years, replacement) {
    var up = points / 100, tail = laterYears(renewal, years);
    var kept = Math.min(Math.max(renewal - points * lost / 100, 0), 1);
    var after = (margin + up) * (1 + kept * tail), before = margin * (1 + renewal * tail);
    return after - before - (years > 1 ? (renewal - kept) * replacement : 0);
  }
  /* Worst case for who leaves: the extra contracts lost had no claims at all. */
  function worst(points, lost, margin, renewal, years, replacement) {
    var kept = Math.min(Math.max(renewal - points * lost / 100, 0), 1);
    return gain(points, lost, margin, renewal, years, replacement) - (renewal - kept) * (1 - margin) * laterYears(renewal, years);
  }
  function breakeven(points, margin, renewal, years, replacement) {
    var cap = points > 0 ? 100 * renewal / points : 0;
    if (points <= 0 || gain(points, cap, margin, renewal, years, replacement) >= 0) return null;
    var lo = 0, hi = cap;
    for (var i = 0; i < 80; i++) {
      var mid = (lo + hi) / 2;
      if (gain(points, mid, margin, renewal, years, replacement) > 0) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }
  /* "1.234,5" and "1,234.5" both read as 1234.5; a lone separator is a decimal mark unless `whole`. */
  function number(text, whole) {
    var s = String(text).trim().replace(/\s|%/g, "");
    if (!/^-?[\d.,]+$/.test(s)) return NaN;
    if (whole) return /^\d{1,3}([.,]\d{3})+$|^\d+$/.test(s) ? Number(s.replace(/[.,]/g, "")) : NaN;
    var last = Math.max(s.lastIndexOf(","), s.lastIndexOf("."));
    if (last < 0) return Number(s);
    return Number(s.slice(0, last).replace(/[.,]/g, "") + "." + s.slice(last + 1));
  }
  var api = { laterYears: laterYears, gain: gain, worst: worst, breakeven: breakeven, number: number };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else scope.RenewalCore = api;
})(typeof window !== "undefined" ? window : this);
