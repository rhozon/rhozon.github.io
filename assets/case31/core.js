/* The live part of the case 31 app, in plain JavaScript: the planner's response from posterior draws
   (M1, M5, M6), its optimizer, the plan box, and geo power. Every number has an R twin in
   r/mixfit/R/export.R and budget.R (kernel_value, loglog_response, optimize_budget, plan_box) or geo.R
   (geo_power, geo_mde); tests/js/parity.test.js checks them on R's fixtures. */
(function (glob) {
  'use strict';
  var REGIONS = ['N', 'NE', 'CO', 'SE', 'S'];

  // ---------------------------------------------------------------- normal distribution
  // pnorm: W. J. Cody's rational approximations, as R's pnorm_both (lower tail).
  var PA = [2.2352520354606839287, 161.02823106855587881, 1067.6894854603709582, 18154.981253343561249,
    0.065682337918207449113];
  var PB = [47.20258190468824187, 976.09855173777669322, 10260.932208618978205, 45507.789335026729956];
  var PC = [0.39894151208813466764, 8.8831497943883759412, 93.506656132177855979, 597.27027639480026226,
    2494.5375852903726711, 6848.1904505362823326, 11602.651437647350124, 9842.7148383839780218,
    1.0765576773720192317e-8];
  var PD = [22.266688044328115691, 235.38790178262499861, 1519.377599407554805, 6485.558298266760755,
    18615.571640885098091, 34900.952721145977266, 38912.003286093271411, 19685.429676859990727];
  var PP = [0.21589853405795699, 0.1274011611602473639, 0.022235277870649807, 0.001421619193227893466,
    2.9112874951168792e-5, 0.02307344176494017303];
  var PQ = [1.28426009614491121, 0.468238212480865118, 0.0659881378689285515, 0.00378239633202758244,
    7.29751555083966205e-5];
  function pnorm(x) {
    if (isNaN(x)) return NaN;
    var y = Math.abs(x), xnum, xden, xsq, del, temp, cum, i;
    if (y <= 0.67448975) {
      if (y > 1.1102230246251565e-16) {
        xsq = x * x; xnum = PA[4] * xsq; xden = xsq;
        for (i = 0; i < 3; i++) { xnum = (xnum + PA[i]) * xsq; xden = (xden + PB[i]) * xsq; }
      } else { xnum = 0; xden = 0; }
      return 0.5 + x * (xnum + PA[3]) / (xden + PB[3]);
    }
    if (y <= 5.656854249492380195206754896838) {
      xnum = PC[8] * y; xden = y;
      for (i = 0; i < 7; i++) { xnum = (xnum + PC[i]) * y; xden = (xden + PD[i]) * y; }
      temp = (xnum + PC[7]) / (xden + PD[7]);
      xsq = Math.trunc(y * 16) / 16; del = (y - xsq) * (y + xsq);
      cum = Math.exp(-xsq * xsq * 0.5) * Math.exp(-del * 0.5) * temp;
      return x > 0 ? 1 - cum : cum;
    }
    if (x > -37.5193 && x < 8.2924) {
      xsq = 1 / (x * x); xnum = PP[5] * xsq; xden = xsq;
      for (i = 0; i < 4; i++) { xnum = (xnum + PP[i]) * xsq; xden = (xden + PQ[i]) * xsq; }
      temp = xsq * (xnum + PP[4]) / (xden + PQ[4]);
      temp = (0.398942280401432677939946059934 - temp) / y;
      xsq = Math.trunc(x * 16) / 16; del = (x - xsq) * (x + xsq);
      cum = Math.exp(-xsq * xsq * 0.5) * Math.exp(-del * 0.5) * temp;
      return x > 0 ? 1 - cum : cum;
    }
    return x > 0 ? 1 : 0;
  }
  // qnorm: Wichura's AS 241 (PPND16), as R's qnorm.
  function qnorm(p) {
    if (!(p > 0 && p < 1)) return p === 0 ? -Infinity : p === 1 ? Infinity : NaN;
    var q = p - 0.5, r, val;
    if (Math.abs(q) <= 0.425) {
      r = 0.180625 - q * q;
      return q * (((((((r * 2509.0809287301226727 + 33430.575583588128105) * r + 67265.770927008700853) * r +
        45921.953931549871457) * r + 13731.693765509461125) * r + 1971.5909503065514427) * r +
        133.14166789178437745) * r + 3.387132872796366608) /
        (((((((r * 5226.495278852545925 + 28729.085735721942674) * r + 39307.89580009271061) * r +
        21213.794301586595867) * r + 5394.1960214247511077) * r + 687.1870074920579083) * r +
        42.313330701600911252) * r + 1);
    }
    r = Math.sqrt(-Math.log(q > 0 ? 1 - p : p));
    if (r <= 5) {
      r -= 1.6;
      val = (((((((r * 7.7454501427834140764e-4 + 0.0227238449892691845833) * r + 0.24178072517745061177) * r +
        1.27045825245236838258) * r + 3.64784832476320460504) * r + 5.7694972214606914055) * r +
        4.6303378461565452959) * r + 1.42343711074968357734) /
        (((((((r * 1.05075007164441684324e-9 + 5.475938084995344946e-4) * r + 0.0151986665636164571966) * r +
        0.14810397642748007459) * r + 0.68976733498510000455) * r + 1.6763848301838038494) * r +
        2.05319162663775882187) * r + 1);
    } else {
      r -= 5;
      val = (((((((r * 2.01033439929228813265e-7 + 2.71155556874348757815e-5) * r + 0.0012426609473880784386) * r +
        0.026532189526576123093) * r + 0.29656057182850489123) * r + 1.7848265399172913358) * r +
        5.4637849111641143699) * r + 6.6579046435011037772) /
        (((((((r * 2.04426310338993978564e-15 + 1.4215117583164458887e-7) * r + 1.8463183175100546818e-5) * r +
        7.868691311456132591e-4) * r + 0.0148753612908506148525) * r + 0.13692988092273580531) * r +
        0.59983220655588793769) * r + 1);
    }
    return q < 0 ? -val : val;
  }

  // Power of a test whose estimate is normal around `lift` with SD `sd`, two-sided at `alpha` (geo_power).
  function power(lift, sd, alpha) {
    var z = qnorm(1 - (alpha === undefined ? 0.10 : alpha) / 2);
    return pnorm(lift / sd - z) + pnorm(-lift / sd - z);
  }
  // Minimum detectable effect at `target` power (geo_mde), in the units of `sd`.
  function mde(sd, target, alpha) {
    return (qnorm(1 - (alpha === undefined ? 0.10 : alpha) / 2) + qnorm(target === undefined ? 0.80 : target)) * sd;
  }

  // ---------------------------------------------------------------- summaries
  function mean(v) { var s = 0; for (var i = 0; i < v.length; i++) s += v[i]; return s / v.length; }
  // R's quantile type 7
  function quantile(v, p) {
    var x = Array.prototype.slice.call(v).sort(function (a, b) { return a - b; });
    var index = (x.length - 1) * p, lo = Math.floor(index), hi = Math.ceil(index), h = index - lo;
    return h > 0 && x[hi] !== x[lo] ? (1 - h) * x[lo] + h * x[hi] : x[lo];
  }

  // ---------------------------------------------------------------- model preparation
  function rows(m, nr, nc) {       // nested row-major array (or flat) to a flat Float64Array
    var out = new Float64Array(nr * nc), i, j;
    if (nr && Array.isArray(m[0])) { for (i = 0; i < nr; i++) for (j = 0; j < nc; j++) out[i * nc + j] = m[i][j]; }
    else for (i = 0; i < nr * nc; i++) out[i] = m[i];
    return out;
  }
  function list(x) { return Array.isArray(x) ? x : [x]; }
  // shares rescaled to add up to 1 (data.json rounds them), so the regions add up to the national value
  function unit(v) { var s = 0, i; for (i = 0; i < v.length; i++) s += v[i]; return v.map(function (x) { return x / s; }); }
  function plogis(z) { return 1 / (1 + Math.exp(-z)); }

  function prepare(model) {
    if (model._prep) return model._prep;
    var P = model.type === 'kernel' ? prepKernel(model) : prepLoglog(model);
    Object.defineProperty(model, '_prep', { value: P, enumerable: false });
    return P;
  }

  // M5, M6: response_kernel by shape set, the brand-queries base rebuilt from its factors once.
  function prepKernel(m) {
    var n = m.n_draws, U = m.U, nw = m.nw, UW = U * nw, ch = m.channels, C = ch.length;
    var P = { n: n, U: U, nw: nw, UW: UW, C: C, all: m.all, region: new Int32Array(U) };
    for (var u = 0; u < U; u++) P.region[u] = REGIONS.indexOf(m.uf_region[u]);
    P.F = ch.map(function (c) { return rows(m.F[c], n, U); });
    P.sets = m.sets.map(function (s) {
      return { idx: Int32Array.from(list(s.idx)), slope: ch.map(function (c) { return s.slope[c]; }),
        z0: ch.map(function (c) { return Float64Array.from(s.z0[c]); }) };
    });
    P.po = list(m.prior_only || []).map(function (c) {
      return { ch: c, ref: m.ref_total[c], iroas: Float64Array.from(m.po_iroas[c]), share: unit(m.po_region_share[c]) };
    });
    if (m.med) {
      var md = m.med, J = md.channels.length, S = md.season_x[0].length, I = md.ctrl.length;
      P.med = { J: J, at: md.channels.map(function (c) { return ch.indexOf(c); }), b: Float64Array.from(md.b),
        gamma: new Float64Array(n * J), base: new Float64Array(n * UW) };
      var g = P.med.gamma, d, j, w, i, k;
      for (j = 0; j < J; j++) for (d = 0; d < n; d++) g[d * J + j] = md.gamma[md.channels[j]][d];
      var alpha = rows(md.alpha, n, U), sx = rows(md.season_x, nw, S), sc = rows(md.season_coef, n, S);
      var cc = rows(md.ctrl_coef, n, I), ctrl = md.ctrl.map(function (v) { return Float64Array.from(v); });
      var season = new Float64Array(nw);
      P.sets.forEach(function (s) {
        var h1 = P.med.at.map(function (c) { return s.z0[c].map(plogis); });
        for (var t = 0; t < s.idx.length; t++) {
          d = s.idx[t];
          for (w = 0; w < nw; w++) { var sv = 0; for (k = 0; k < S; k++) sv += sc[d * S + k] * sx[w * S + k]; season[w] = sv; }
          for (u = 0; u < U; u++) for (w = 0; w < nw; w++) {
            var uw = u * nw + w, lb = alpha[d * U + u] + season[w], eta = 0;
            for (i = 0; i < I; i++) lb += cc[d * I + i] * ctrl[i][uw];
            for (j = 0; j < J; j++) eta += g[d * J + j] * h1[j][uw];
            P.med.base[d * UW + uw] = md.y_scale * Math.exp(lb - P.med.b[d] * eta);
          }
        }
      });
    }
    return P;
  }

  // M1: the reference year's base by draw (exp of the calendar terms) computed once.
  function prepLoglog(m) {
    var n = m.n_draws, ch = m.channels, C = ch.length, T = m.spend.length, K = m.base_x[0].length;
    var P = { n: n, C: C, T: T, all: ch, spend: rows(m.spend, T, C), beta: rows(m.beta, n, C),
      base: new Float64Array(n * T), share: unit(REGIONS.map(function (r) { return m.region_share[r]; })) };
    var X = rows(m.base_x, T, K), B = rows(m.base_coef, n, K);
    for (var d = 0; d < n; d++) for (var t = 0; t < T; t++) {
      var lb = 0; for (var k = 0; k < K; k++) lb += X[t * K + k] * B[d * K + k];
      P.base[d * T + t] = Math.exp(lb);
    }
    return P;
  }

  // ---------------------------------------------------------------- the response
  // Incremental sales by draw at multipliers `mult` of the reference year (an object by channel): with
  // `grad`, d value / d multiplier by draw (draws x channels of model.all, flat); with `byRegion`, the
  // value split by region (N, NE, CO, SE, S), the regions adding up to the value draw by draw.
  function evaluate(model, mult, grad, byRegion) {
    var P = prepare(model);
    return model.type === 'kernel' ? evalKernel(model, P, mult, grad, byRegion) : evalLoglog(P, mult, grad, byRegion);
  }

  function evalKernel(m, P, mult, wantGrad, byRegion) {
    var n = P.n, U = P.U, nw = P.nw, UW = P.UW, C = P.C, A = P.all.length, med = P.med;
    var out = new Float64Array(n), G = wantGrad ? new Float64Array(n * A) : null;
    var reg = byRegion ? REGIONS.map(function () { return new Float64Array(n); }) : null;
    var col = m.channels.map(function (c) { return P.all.indexOf(c); });
    var h = [], dh = [], Hu = [], dHu = [], c, u, w, t, d, j;
    for (c = 0; c < C; c++) { h.push(new Float64Array(UW)); dh.push(new Float64Array(UW)); Hu.push(new Float64Array(U)); dHu.push(new Float64Array(U)); }
    var J = med ? med.J : 0, HM = new Float64Array(J * UW), DHM = new Float64Array(J * UW);
    var gd = new Float64Array(J), gacc = new Float64Array(J);
    P.sets.forEach(function (s) {
      for (c = 0; c < C; c++) {
        var mc = mult[m.channels[c]], z0 = s.z0[c], sl = s.slope[c], hc = h[c], dc = dh[c];
        if (typeof mc !== 'number' || !isFinite(mc)) throw new Error('no multiplier for ' + m.channels[c]);
        if (mc <= 0) { hc.fill(0); dc.fill(0); }
        else {
          var lm = Math.log(mc);
          for (var q = 0; q < UW; q++) { var hv = plogis(z0[q] + sl * lm); hc[q] = hv; dc[q] = sl * hv * (1 - hv) / mc; }
        }
        for (u = 0; u < U; u++) {
          var sh = 0, sd = 0;
          for (w = 0; w < nw; w++) { sh += hc[u * nw + w]; sd += dc[u * nw + w]; }
          Hu[c][u] = sh; dHu[c][u] = sd;
        }
      }
      for (j = 0; j < J; j++) { HM.set(h[med.at[j]], j * UW); DHM.set(dh[med.at[j]], j * UW); }
      for (t = 0; t < s.idx.length; t++) {
        d = s.idx[t];
        var v = 0;
        for (c = 0; c < C; c++) {
          var F = P.F[c], o = d * U, gsum = 0;
          for (u = 0; u < U; u++) {
            var term = F[o + u] * Hu[c][u];
            v += term;
            if (byRegion) reg[P.region[u]][d] += term;
            if (wantGrad) gsum += F[o + u] * dHu[c][u];
          }
          if (wantGrad) G[d * A + col[c]] += gsum;
        }
        if (med) {
          // brand queries: base x (exp(b x sum_j gamma_j h_j) - 1) by UF-week, b x gamma_j held in gd
          var b = med.b[d], base = med.base, ob = d * UW;
          for (j = 0; j < J; j++) { gd[j] = b * med.gamma[d * J + j]; gacc[j] = 0; }
          for (u = 0; u < U; u++) {
            var cellSum = 0, q0 = u * nw, q1 = q0 + nw;
            for (var q = q0; q < q1; q++) {
              var eta = 0;
              for (j = 0; j < J; j++) eta += gd[j] * HM[j * UW + q];
              var e = Math.expm1(eta), bc = base[ob + q];
              cellSum += bc * e;
              if (wantGrad) { var a = bc * (e + 1); for (j = 0; j < J; j++) gacc[j] += a * gd[j] * DHM[j * UW + q]; }
            }
            v += cellSum;
            if (byRegion) reg[P.region[u]][d] += cellSum;
          }
          if (wantGrad) for (j = 0; j < J; j++) G[d * A + col[med.at[j]]] += gacc[j];
        }
        out[d] = v;
      }
    });
    P.po.forEach(function (p) {
      var mc = mult[p.ch], at = P.all.indexOf(p.ch);
      if (typeof mc !== 'number' || !isFinite(mc)) throw new Error('no multiplier for ' + p.ch);
      for (d = 0; d < n; d++) {
        var lin = (mc - 1) * p.ref * p.iroas[d];
        out[d] += lin;
        if (byRegion) for (var r = 0; r < REGIONS.length; r++) reg[r][d] += lin * p.share[r];
        if (wantGrad) G[d * A + at] = p.ref * p.iroas[d];
      }
    });
    return { value: out, grad: G, regions: reg };
  }

  function evalLoglog(P, mult, wantGrad, byRegion) {
    var n = P.n, C = P.C, T = P.T, c, t, d;
    var lg = new Float64Array(T * C), dl = new Float64Array(T * C), m = new Float64Array(C);
    for (c = 0; c < C; c++) {
      m[c] = mult[P.all[c]];
      if (typeof m[c] !== 'number' || !isFinite(m[c])) throw new Error('no multiplier for ' + P.all[c]);
    }
    for (t = 0; t < T; t++) for (c = 0; c < C; c++) {
      var s = P.spend[t * C + c];
      lg[t * C + c] = Math.log1p(m[c] * s); dl[t * C + c] = s / (1 + m[c] * s);
    }
    var out = new Float64Array(n), G = wantGrad ? new Float64Array(n * C) : null;
    for (d = 0; d < n; d++) {
      var v = 0;
      for (t = 0; t < T; t++) {
        var media = 0;
        for (c = 0; c < C; c++) media += P.beta[d * C + c] * lg[t * C + c];
        var e = Math.expm1(media), base = P.base[d * T + t];
        v += base * e;
        if (wantGrad) { var wgt = base * (e + 1); for (c = 0; c < C; c++) G[d * C + c] += wgt * P.beta[d * C + c] * dl[t * C + c]; }
      }
      out[d] = v;
    }
    var reg = byRegion ? P.share.map(function (sh) { var r = new Float64Array(n); for (d = 0; d < n; d++) r[d] = out[d] * sh; return r; }) : null;
    return { value: out, grad: G, regions: reg };
  }

  //' The response of `model` by draw at multipliers `mult` of its reference year, and by region.
  function response(model, mult) {
    var r = evaluate(model, mult, false, true);
    return { draws: r.value, regions: r.regions };
  }
  // The posterior mean or 20th percentile (`kind` 'p20') of the response.
  function objective(model, mult, kind) {
    var v = evaluate(model, mult, false, false).value;
    return kind === 'p20' ? quantile(v, 0.2) : mean(v);
  }
  // Multipliers of the reference year at a plan (plan units): plan / current x k.
  function planMult(plan, current, k) {
    var out = {};
    Object.keys(k).forEach(function (c) { out[c] = plan[c] / current[c] * k[c]; });
    return out;
  }

  // ---------------------------------------------------------------- the plan box
  // Bounds of each channel (plan_box): within maxChange of current, tv at least tvMin, at most cap.
  function box(current, maxChange, tvMin, cap) {
    var lower = {}, upper = {};
    Object.keys(current).forEach(function (c) {
      lower[c] = (1 - maxChange) * current[c];
      upper[c] = (1 + maxChange) * current[c];
      if (c === 'tv') lower[c] = Math.max(lower[c], tvMin || 0);
      if (cap && cap[c] !== undefined) upper[c] = Math.min(upper[c], cap[c]);
      if (lower[c] > upper[c] + 1e-9) throw new Error('a channel\'s lower bound is above its upper bound: ' + c);
    });
    return { lower: lower, upper: upper, current: current };
  }
  // Each channel inside its bounds; anything not finite goes to the low edge.
  function clampPlan(plan, b) {
    var out = {};
    Object.keys(b.lower).forEach(function (c) {
      var v = plan[c];
      out[c] = (typeof v !== 'number' || !isFinite(v)) ? b.lower[c] : Math.min(Math.max(v, b.lower[c]), b.upper[c]);
    });
    return out;
  }
  // z moved to sum `total` inside [lo, hi]: z_i - lambda w_i clamped, lambda by bisection.
  function shiftTo(z, w, lo, hi, total) {
    var n = z.length, i, a = Infinity, b = -Infinity;
    for (i = 0; i < n; i++) { a = Math.min(a, (z[i] - hi[i]) / w[i]); b = Math.max(b, (z[i] - lo[i]) / w[i]); }
    function at(l) { var s = 0, x = new Array(n); for (var j = 0; j < n; j++) { x[j] = Math.min(Math.max(z[j] - l * w[j], lo[j]), hi[j]); s += x[j]; } return { x: x, s: s }; }
    for (var it = 0; it < 200 && b - a > 0; it++) { var mid = 0.5 * (a + b); if (at(mid).s > total) a = mid; else b = mid; if (mid === a && mid === b) break; }
    var r = at(0.5 * (a + b)), free = [], room = 0, gap = total - r.s;
    for (i = 0; i < n; i++) if (gap > 0 ? r.x[i] < hi[i] : r.x[i] > lo[i]) { free.push(i); room += w[i]; }
    free.forEach(function (j) { r.x[j] = Math.min(Math.max(r.x[j] + gap * w[j] / room, lo[j]), hi[j]); });
    return r.x;
  }
  // A plan moved to `total` inside the box: the channels in `fixed` keep their (clamped) value and
  // the others change by the same share of their current plan.
  function project(plan, b, total, fixed) {
    fixed = fixed || [];
    var p = clampPlan(plan, b), keys = Object.keys(b.lower), rest = keys.filter(function (c) { return fixed.indexOf(c) < 0; });
    var loR = 0, hiR = 0;
    rest.forEach(function (c) { loR += b.lower[c]; hiR += b.upper[c]; });
    var fixedSum = 0;
    fixed.forEach(function (c, i) {
      if (p[c] === undefined) return;
      var others = fixedSum, after = 0;
      fixed.slice(i + 1).forEach(function (f) { if (p[f] !== undefined) after += p[f]; });
      p[c] = Math.min(Math.max(p[c], total - hiR - others - after), total - loR - others - after);
      p[c] = Math.min(Math.max(p[c], b.lower[c]), b.upper[c]);
      fixedSum += p[c];
    });
    if (!rest.length) return p;
    var x = shiftTo(rest.map(function (c) { return p[c]; }), rest.map(function (c) { return b.current[c]; }),
      rest.map(function (c) { return b.lower[c]; }), rest.map(function (c) { return b.upper[c]; }), total - fixedSum);
    rest.forEach(function (c, i) { p[c] = x[i]; });
    return p;
  }

  // ---------------------------------------------------------------- the optimizer
  // optimize_budget in the browser: projected gradient ascent on the posterior mean (or 20th percentile)
  // of the response, over spend, from the starts of split_budget (the scaled current plan and one tilt
  // towards each channel), the best plan kept. o: {current, total, lower, upper (plan units), objective,
  // starts, maxIter}. starts 'one' (the default, as the page runs it) keeps only the scaled current plan;
  // 'all' adds the tilts (8 times slower; on the budget fixtures both reach R's plan).
  // Returns {plan, mult, value, valueCurrent, iterations}.
  function optimize(model, o) {
    var chans = Object.keys(o.current), n = chans.length, k = model.k, kind = o.objective || 'mean';
    var cur = chans.map(function (c) { return o.current[c]; });
    var lo = chans.map(function (c) { return o.lower[c]; }), hi = chans.map(function (c) { return o.upper[c]; });
    var total = o.total, ones = cur.map(function () { return 1; }), sumLo = 0, sumHi = 0;
    lo.forEach(function (v) { sumLo += v; }); hi.forEach(function (v) { sumHi += v; });
    if (total < sumLo - 1e-6 || total > sumHi + 1e-6) throw new Error('total is out of reach within the bounds');
    function multOf(s) { var m = {}; chans.forEach(function (c, i) { m[c] = s[i] / cur[i] * k[c]; }); Object.keys(k).forEach(function (c) { if (m[c] === undefined) m[c] = k[c]; }); return m; }
    var A = prepare(model).all;
    var at = chans.map(function (c) { return A.indexOf(c); });
    function fg(s, wantGrad) {
      var r = evaluate(model, multOf(s), wantGrad, false), v = r.value, nd = v.length, val, gr = null;
      if (kind === 'p20') {
        var ord = Array.prototype.map.call(v, function (x, i) { return i; }).sort(function (a, b) { return v[a] - v[b]; });
        var pos = 0.2 * (nd - 1), l = Math.floor(pos), f = pos - l, i1 = ord[l], i2 = ord[Math.min(l + 1, nd - 1)];
        val = quantile(v, 0.2);
        if (wantGrad) gr = at.map(function (a, i) { return ((1 - f) * r.grad[i1 * A.length + a] + f * r.grad[i2 * A.length + a]) * k[chans[i]] / cur[i]; });
      } else {
        val = mean(v);
        if (wantGrad) gr = at.map(function (a, i) { var g = 0; for (var d = 0; d < nd; d++) g += r.grad[d * A.length + a]; return g / nd * k[chans[i]] / cur[i]; });
      }
      return { v: val, g: gr };
    }
    function feasible(s) {
      var sum = 0;
      for (var i = 0; i < n; i++) { if (s[i] < lo[i] - 1e-6 || s[i] > hi[i] + 1e-6) return false; sum += s[i]; }
      return Math.abs(sum / total - 1) < 1e-6;
    }
    function proj(z) { return shiftTo(z, ones, lo, hi, total); }
    function ascend(s0) {
      var s = proj(s0), cur0 = fg(s, true), f = cur0.v, g = cur0.g, it = 0, step = null, maxIter = o.maxIter || 200;
      for (; it < maxIter; it++) {
        var gmax = 0; g.forEach(function (x) { gmax = Math.max(gmax, Math.abs(x)); });
        if (!(gmax > 0)) break;
        if (step === null) step = 0.01 * total / n / gmax;
        var tries = 0, y, fy, dir;
        for (;;) {
          y = proj(s.map(function (x, i) { return x + step * g[i]; }));
          dir = 0; for (var i = 0; i < n; i++) dir += g[i] * (y[i] - s[i]);
          fy = fg(y, false).v;
          if (fy >= f + 1e-4 * dir || ++tries > 40) break;
          step *= 0.5;
        }
        if (!(fy > f)) break;
        var ny = fg(y, true), sy = 0, ss = 0, move = 0;
        for (i = 0; i < n; i++) {
          var di = y[i] - s[i], dg = ny.g[i] - g[i];
          sy += di * dg; ss += di * di; move = Math.max(move, Math.abs(di));
        }
        var gain = fy - f;
        s = y; f = fy; g = ny.g;
        step = sy < 0 ? ss / -sy : step * 2;
        if (move < 1e-9 * total || gain <= 1e-12 * Math.abs(f)) break;
      }
      return { s: s, v: f, it: it };
    }
    // split_budget's starts: the even split, then a tilt towards each channel
    var x0 = cur.map(function (c, i) { return Math.min(Math.max(total / (sumOf(cur)) * c, lo[i]), hi[i]); });
    var starts = [x0];
    if (o.starts === 'all') {
      for (var j = 0; j < n; j++) starts.push(tilt(x0, j));
    }
    function sumOf(v) { var s = 0; v.forEach(function (x) { s += x; }); return s; }
    function tilt(s, j) {
      var rest = sumOf(cur) - cur[j], room = Infinity;
      var d = cur.map(function (c, i) { return i === j ? cur[j] : -c / rest * cur[j]; });   // spend: +cur_j on j, balanced
      for (var i = 0; i < n; i++) {
        if (d[i] > 0) room = Math.min(room, (hi[i] - s[i]) / d[i]);
        else if (d[i] < 0) room = Math.min(room, (lo[i] - s[i]) / d[i]);
      }
      return s.map(function (x, i) { return x + 0.5 * Math.max(0, room) * d[i]; });
    }
    var best = null, iters = 0;
    starts.forEach(function (s0) {
      var r = ascend(s0);
      iters += r.it;
      if (feasible(r.s) && (best === null || r.v > best.v)) best = r;
    });
    if (best === null) throw new Error('no feasible plan: the bounds leave no room for the total');
    var plan = {};
    chans.forEach(function (c, i) { plan[c] = best.s[i]; });
    return { plan: plan, mult: multOf(best.s), value: best.v, valueCurrent: fg(cur, false).v, iterations: iters };
  }

  // ---------------------------------------------------------------- coverage of the Monte Carlo
  // True when a coverage over n scored reps is within two standard errors of the nominal 95%. The error
  // is the one of a true 95% coverage: the one estimated from the reps is 0 at 0% and 100% covered.
  function coverageOk(cov, n) {
    if (typeof cov !== 'number' || !(n > 0)) return false;
    return Math.abs(cov - 0.95) <= 2 * Math.sqrt(0.95 * 0.05 / n);
  }

  // ---------------------------------------------------------------- truth of the marked plans
  // The marked plan (current, O1 to O5) equal to `plan`, channel by channel within `tol` (relative), or
  // null: the truth exists only for the marked plans and is never interpolated.
  function truthFor(plan, marked, tol) {
    tol = tol === undefined ? 1e-4 : tol;
    for (var i = 0; i < marked.length; i++) {
      var m = marked[i], keys = Object.keys(m.spend), ok = keys.length > 0;
      for (var j = 0; ok && j < keys.length; j++) {
        var v = plan[keys[j]], t = m.spend[keys[j]];
        ok = typeof v === 'number' && Math.abs(v - t) <= tol * Math.max(Math.abs(t), 1);
      }
      if (ok) return m;
    }
    return null;
  }

  var api = { response: response, optimize: optimize, power: power, mde: mde, clampPlan: clampPlan, box: box,
    project: project, objective: objective, planMult: planMult, truthFor: truthFor, coverageOk: coverageOk, mean: mean, quantile: quantile,
    pnorm: pnorm, qnorm: qnorm, prepare: prepare, REGIONS: REGIONS };
  glob.MMB = api;
})(this);
