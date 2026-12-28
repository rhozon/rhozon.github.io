/* Arithmetic behind the page: the same count model and stock rule as the Python package.
   No network, no storage. Works in the browser (window.ShelfCore) and in Node. */
(function (root) {
  "use strict";

  var LANCZOS = [676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012,
    9.9843695780195716e-6, 1.5056327351493116e-7];

  function lgamma(x) {
    if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgamma(1 - x);
    x -= 1;
    var a = 0.99999999999980993, t = x + 7.5;
    for (var i = 0; i < 8; i++) a += LANCZOS[i] / (x + i + 1);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }

  /* P(D <= k) for a negative binomial with shape R and success probability p. */
  function cdf(k, R, p) {
    if (k < 0) return 0;
    k = Math.floor(k);
    var q = 1 - p, center = R * q / p, term, sum = 0, x;
    function pmf(n) {
      return Math.exp(lgamma(R + n) - lgamma(R) - lgamma(n + 1) + R * Math.log(p) + n * Math.log(q));
    }
    if (k <= center) {
      for (x = k, term = pmf(k); x >= 0; x--) {
        sum += term;
        if (term < 1e-17 * sum) break;
        term *= x / ((R + x - 1) * q);
      }
      return Math.min(sum, 1);
    }
    for (x = k + 1, term = pmf(k + 1); term > 1e-17 * (sum || 1e-300) && x < k + 1e6; x++) {
      sum += term;
      term *= (R + x) * q / (x + 1);
    }
    return Math.max(1 - sum, 0);
  }

  function nbCdf(k, mean, variance) {
    mean = Math.max(mean, 1e-9);
    var r = 1 / Math.max(variance, 1e-6);
    return cdf(k, r, r / (r + mean));
  }

  function smallest(ok) {
    var high = 1, low = -1, mid;
    while (!ok(high)) high *= 2;
    while (high - low > 1) {
      mid = Math.floor((low + high) / 2);
      if (ok(mid)) high = mid; else low = mid;
    }
    return high;
  }

  /* Demand from today until a unit bought today expires, as one count. */
  function span(means, variances) {
    var total = 0, square = 0;
    means.forEach(function (m, i) { total += m; square += variances[i] * m * m; });
    return { mean: total, variance: square / Math.pow(Math.max(total, 1e-9), 2) };
  }

  /* Stock to have at opening. means and variances: one entry per day of shelf life. */
  function stockTarget(means, variances, ratio) {
    var all = span(means, variances);
    return smallest(function (y) {
      return nbCdf(y, all.mean, all.variance) >= ratio * (1 - nbCdf(y, means[0], variances[0]));
    });
  }

  /* Expected units short and left over for a stock y. */
  function expected(y, mean, variance) {
    var below = 0;
    for (var k = 0; k < y; k++) below += nbCdf(k, mean, variance);   // E[(y - D)+]
    return { left: below, short: mean - y + below };
  }

  /* sold: units per day. short: true when it ran out. past, ahead: 0 Monday to 6 Sunday. */
  function flagForecast(sold, short, past, ahead, iterations) {
    var t = sold.length, demand = sold.slice(), square = sold.map(function (s) { return s * s; });
    var ceiling = 3 * Math.max(1, Math.max.apply(null, sold));
    var level, effect, variance, i, w;
    for (var step = 0; step < (iterations || 30); step++) {
      var average = Math.max(mean(demand), 0.05), sums = [0, 0, 0, 0, 0, 0, 0], days = sums.slice();
      for (i = 0; i < t; i++) { sums[past[i]] += demand[i]; days[past[i]]++; }
      effect = sums.map(function (s, d) { return (s + 2 * average) / (days[d] + 2) / average; });
      level = 0;
      for (i = 0; i < t; i++) level += demand[i] / effect[past[i]] / t;
      level = Math.max(level, 0.05);
      var top = 0, bottom = 0;
      for (i = 0; i < t; i++) {
        w = level * effect[past[i]];
        top += square[i] - 2 * w * demand[i] + w * w - w;
        bottom += w * w;
      }
      variance = Math.min(Math.max(top / bottom * t / (t - 1), 0.02), 4);
      var r = 1 / variance;
      for (i = 0; i < t; i++) {
        var s = sold[i];
        demand[i] = s;
        square[i] = s * s;
        if (!short[i]) continue;
        var m = level * effect[past[i]], p = r / (r + m), above = 1 - cdf(s - 1, r, p);
        if (!(above > 1e-6)) continue;
        var first = m * (1 - cdf(s - 2, r + 1, p)) / above;
        var second = m * m * (1 + variance) * (1 - cdf(s - 3, r + 2, p)) / above;
        demand[i] = Math.min(Math.max(first, s), ceiling);
        square[i] = Math.min(Math.max(second + first, demand[i] * demand[i]), 2 * ceiling * ceiling);
      }
    }
    return { mean: ahead.map(function (d) { return level * effect[d]; }), level: level,
      variance: variance + (variance + 1 / level) / t, error: Math.sqrt((variance + 1 / level) / t) };
  }

  function mean(v) { return v.reduce(function (a, b) { return a + b; }, 0) / v.length; }

  /* ---------- the visitor's file ---------- */

  function splitLine(line, sep) {
    var out = [], cell = "", quoted = false;
    for (var i = 0; i < line.length; i++) {
      var c = line[i];
      if (c === '"') {
        if (quoted && line[i + 1] === '"') { cell += '"'; i++; } else quoted = !quoted;
      } else if (c === sep && !quoted) { out.push(cell.trim()); cell = ""; } else cell += c;
    }
    out.push(cell.trim());
    return out;
  }

  /* 1.234 or 1,234: thousands in one country, decimals in the other. */
  function unclear(s) { return /^-?[1-9]\d{0,2}[.,]\d{3}$/.test(s); }

  /* The decimal mark a number shows by itself, or "" when it shows none. */
  function decimalOf(text) {
    var s = String(text).replace(/\s/g, ""), marks = s.replace(/[^.,]/g, "");
    if (!marks || unclear(s)) return "";
    var last = marks[marks.length - 1], other = last === "." ? "," : ".";
    if (marks.length > 1 && marks.indexOf(other) < 0) return other;   // 1.234.567
    return last;
  }

  /* decimal: the mark to assume when the number alone does not tell. */
  function parseNumber(text, decimal) {
    var s = String(text).replace(/\s/g, "");
    if (!/^-?[\d.,]*\d[\d.,]*$/.test(s)) return NaN;
    var mark = decimalOf(s) || decimal || ".";
    s = s.split(mark === "," ? "." : ",").join("").replace(mark, ".");
    return Number(s);
  }

  function parseFlag(text) {
    var s = String(text).trim().toLowerCase();
    if (/^(1|sim|s|yes|y|true|x|verdadeiro)$/.test(s)) return true;
    if (/^(0|nao|não|n|no|false|falso|)$/.test(s)) return false;
    return null;
  }

  /* Days since 1970, or NaN. order is "dmy" or "mdy" for dates with slashes. */
  function parseDate(text, order) {
    var m = /^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/.exec(text), y, mo, d;
    if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; } else {
      m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4}|\d{2})$/.exec(text);
      if (!m) return NaN;
      y = +m[3] < 100 ? 2000 + +m[3] : +m[3];
      d = +(order === "mdy" ? m[2] : m[1]);
      mo = +(order === "mdy" ? m[1] : m[2]);
    }
    var date = new Date(Date.UTC(y, mo - 1, d));
    return date.getUTCMonth() === mo - 1 && date.getUTCDate() === d ? date.getTime() / 864e5 : NaN;
  }

  /* Columns: date, product, units sold, ran out. Repeated days are added up. decimal is the
     mark assumed for numbers like 1.234 when no other number in the file settles it. */
  function readTable(text, order, decimal) {
    var lines = text.replace(/^\uFEFF/, "").split(/\r\n|\n|\r/)
      .filter(function (l) { return l.replace(/[;,\t\s]/g, "") !== ""; });
    var result = { products: {}, bad: [], repeated: 0, rounded: 0, unclear: 0, blank: 0,
      last: -Infinity, order: order, decimal: decimal || "." };
    if (!lines.length) return result;
    var sep = [";", "\t", ","].filter(function (s) { return splitLine(lines[0], s).length >= 4; })[0];
    if (!sep) { result.bad.push(1); return result; }
    var rows = lines.map(function (l) { return splitLine(l, sep); });
    var start = isNaN(parseNumber(rows[0][2])) && isNaN(parseDate(rows[0][0], order)) ? 1 : 0;
    // A first number above 12 settles the order of day and month for the whole file.
    rows.slice(start).forEach(function (r) {
      var m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-]\d/.exec(r[0]);
      if (m && +m[1] > 12) result.order = "dmy";
      if (m && +m[2] > 12) result.order = "mdy";
      result.decimal = decimalOf(r[2] || "") || result.decimal;
    });
    for (var i = start; i < rows.length; i++) {
      var r = rows[i], day = parseDate(r[0], result.order), units = parseNumber(r[2], result.decimal);
      var flag = r.length > 3 ? parseFlag(r[3]) : null;
      var key = "p:" + r[1], item = result.products[key];
      if (r[1] && !item) item = result.products[key] = { name: r[1], days: {}, rows: 0, unread: 0 };
      if (item) item.rows++;
      if (isNaN(day) || !r[1] || isNaN(units) || units < 0 || flag === null) {
        result.bad.push(i + 1);
        if (item) item.unread++;
        continue;
      }
      if (unclear(r[2].replace(/\s/g, ""))) result.unclear++;
      if (units % 1) result.rounded++;
      if (r[3] === "") result.blank++;
      result.last = Math.max(result.last, day);
      if (item.days[day]) result.repeated++;
      var kept = item.days[day] || (item.days[day] = { sold: 0, short: false });
      kept.sold += units;
      kept.short = kept.short || flag;
    }
    Object.keys(result.products).forEach(function (k) {
      if (result.products[k].unread === result.products[k].rows) delete result.products[k];
    });
    return result;
  }

  var MIN_DAYS = 28, MAX_UNITS = 1e5;

  /* Stock to have at opening on the day after the last one in the file (`last`).
     With zero true, a day without a row is a day that sold nothing. */
  function suggest(item, ratio, life, last, zero) {
    var days = Object.keys(item.days).map(Number).sort(function (a, b) { return a - b; });
    var out = { name: item.name, days: days.length }, end = days[days.length - 1];
    if (last === undefined) last = end;
    if (item.unread > 0.05 * item.rows) { out.problem = "unread"; return out; }
    if (last - end > 7) { out.problem = "ended"; return out; }
    var known = item.days;
    if (zero && last - days[0] < 5000) {
      known = {};
      for (var day = days[0]; day <= last; day++) known[day] = item.days[day] || { sold: 0, short: false };
      days = Object.keys(known).map(Number).sort(function (a, b) { return a - b; });
    }
    if (days.length < MIN_DAYS) { out.problem = "short"; return out; }
    days = days.slice(-MIN_DAYS);
    var next = last + 1, ahead = [], i;
    out.missing = next - days[0] - MIN_DAYS;
    if (out.missing > MIN_DAYS) { out.problem = "gaps"; return out; }
    for (i = 0; i < life; i++) ahead.push(weekday(next + i));
    var sold = days.map(function (d) { return Math.round(known[d].sold); });
    if (Math.max.apply(null, sold) > MAX_UNITS) { out.problem = "large"; return out; }
    var short = days.map(function (d) { return known[d].short; });
    var f = flagForecast(sold, short, days.map(weekday), ahead);
    var same = f.mean.map(function () { return f.variance; });
    function target(k) {
      return stockTarget(f.mean.map(function (m) { return m * k; }), same, ratio);
    }
    out.next = next;
    out.recorded = mean(sold);
    out.demand = f.level;
    out.shortDays = short.filter(Boolean).length;
    out.target = target(1);
    out.low = target(Math.max(1 - 1.28 * f.error, 0.1));
    out.high = target(1 + 1.28 * f.error);
    out.runsOut = 1 - nbCdf(out.target, f.mean[0], f.variance);
    if (out.shortDays > MIN_DAYS / 2) out.problem = "mostly_short";
    return out;
  }

  function weekday(day) { return ((day + 3) % 7 + 7) % 7; }

  var api = { nbCdf: nbCdf, stockTarget: stockTarget, expected: expected, span: span,
    flagForecast: flagForecast, readTable: readTable, suggest: suggest, weekday: weekday,
    parseNumber: parseNumber, parseDate: parseDate, parseFlag: parseFlag, MIN_DAYS: MIN_DAYS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.ShelfCore = api;
})(typeof window !== "undefined" ? window : this);
