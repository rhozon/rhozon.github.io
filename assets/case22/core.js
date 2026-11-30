/* Arithmetic of the page, ported from the Python package (gbx.metrics, gbx.audit, gbx.decision).
   tests/test_js_port.py runs it under Node and compares with Python. */
(function (root) {
  'use strict';

  function lgamma(x) {
    var c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155,
      0.1208650973866179e-2, -0.5395239384953e-5];
    var y = x, tmp = x + 5.5, ser = 1.000000000190015;
    tmp -= (x + 0.5) * Math.log(tmp);
    for (var j = 0; j < 6; j++) ser += c[j] / ++y;
    return -tmp + Math.log(2.5066282746310005 * ser / x);
  }

  function betacf(a, b, x) {
    var MAXIT = 300, EPS = 3e-16, FPMIN = 1e-300;
    var qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    d = 1 / d;
    var h = d;
    for (var m = 1; m <= MAXIT; m++) {
      var m2 = 2 * m, aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d;
      var del = d * c;
      h *= del;
      if (Math.abs(del - 1) < EPS) break;
    }
    return h;
  }

  function ibeta(a, b, x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    var bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }

  // P(|T| > |t|) for Student t with df degrees of freedom
  function tTwoSided(t, df) { return ibeta(df / 2, 0.5, df / (df + t * t)); }

  function mean(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s / a.length; }

  function dmTest(e1, e2, h) {
    var T = e1.length, d = [], i, k;
    for (i = 0; i < T; i++) d.push(Math.abs(e1[i]) - Math.abs(e2[i]));
    var md = T ? mean(d) : 0;
    var allZero = d.every(function (x) { return Math.abs(x) < 1e-12; });
    if (T < 3 || allZero) return {stat: 0, p: 1, mean_diff: md, n: T};
    var dc = d.map(function (x) { return x - md; }), gam = [];
    for (k = 0; k < h; k++) { var s = 0; for (i = k; i < T; i++) s += dc[i] * dc[i - k]; gam.push(s / T); }
    var v = gam[0];
    for (k = 1; k < h; k++) v += 2 * gam[k];
    v /= T;
    if (v <= 0) v = gam[0] / T;
    var dm = md / Math.sqrt(v);
    var hln = dm * Math.sqrt((T + 1 - 2 * h + h * (h - 1) / T) / T);
    return {stat: hln, p: tTwoSided(hln, T - 1), mean_diff: md, n: T};
  }

  function num(x) { return x === null || x === undefined || x === '' || isNaN(x) ? NaN : Number(x); }

  function audit(actual, forecast, h, lower, upper) {
    var e = [], en = [], idx = [], t;
    for (t = h; t < actual.length; t++) {
      var a = num(actual[t]), f = num(forecast[t]), a0 = num(actual[t - h]);
      if (isNaN(a) || isNaN(f) || isNaN(a0)) continue;
      e.push(a - f); en.push(a - a0); idx.push(t);
    }
    var n = e.length;
    var out = {n: n};
    if (!n) return out;
    out.mae = mean(e.map(Math.abs));
    out.mae_naive = mean(en.map(Math.abs));
    out.rmse = Math.sqrt(mean(e.map(function (x) { return x * x; })));
    out.bias = -mean(e);
    out.rel_mae = out.mae_naive > 0 ? out.mae / out.mae_naive : NaN;
    var dm = dmTest(e, en, h);
    out.dm_stat = dm.stat; out.dm_p = dm.p;
    if (lower && upper) {
      var c = 0, m = 0;
      idx.forEach(function (t) {
        var lo = num(lower[t]), hi = num(upper[t]);
        if (isNaN(lo) || isNaN(hi)) return;
        m++; var a = num(actual[t]); if (a >= lo && a <= hi) c++;
      });
      out.coverage = m ? c / m : NaN;
    }
    return out;
  }

  var WEEKS_PER_MONTH = 52 / 12;

  function carry(p0, weeks, storage, rate) {
    var m = weeks / WEEKS_PER_MONTH;
    return storage * m + p0 * (Math.pow(1 + rate, m) - 1);
  }

  function rules(prices, fc, storage, rate) {
    var K = prices.length, p0 = prices[0], net = [], k;
    for (k = 0; k < K; k++) net.push(prices[k] - carry(p0, 4 * k, storage, rate));
    var sell = K - 1;
    for (k = 0; k < K - 1; k++) {
      var f = (fc && (fc[k] || fc[String(k)])) || {}, best = -Infinity, any = false;
      Object.keys(f).map(Number).sort(function (a, b) { return a - b; }).forEach(function (h) {
        var v = f[h];
        if (v === null || v === undefined || isNaN(v) || 4 * k + h > 4 * (K - 1)) return;
        any = true;
        best = Math.max(best, v - carry(p0, 4 * k + h, storage, rate));
      });
      if (!any || best <= net[k]) { sell = k; break; }
    }
    return {harvest: 0, parts: mean(net) - p0, forecast: net[sell] - p0, hindsight: Math.max.apply(null, net) - p0,
      sell_week: 4 * sell};
  }

  var C = {tTwoSided: tTwoSided, dmTest: dmTest, audit: audit, carry: carry, rules: rules, mean: mean};
  if (typeof module !== 'undefined' && module.exports) module.exports = C;
  else root.GBX = C;
})(this);
