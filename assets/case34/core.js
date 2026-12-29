/* The fitted model in plain JavaScript. Same inputs, rule and price grid as the Python package. */
(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make();
  else root.TenderCore = make();
})(this, function () {
  "use strict";
  var FEATURES = ["log_price", "log_quantity", "ref_ratio", "spread", "log_wins", "usual_bidders", "drift",
    "usual_cut", "small_only", "framework", "auction", "federal", "municipal", "region"];
  var REGIONS = ["N", "NE", "CO", "SE", "S"];
  var STEPS = 81, LOW = Math.log(0.25), HIGH = Math.log(4);

  /* A tree is {f: feature, t: threshold, d: where missing goes (1 left, 0 right, -1 read as zero),
     l, r: next node, or -(leaf + 1), v: leaf values}. */
  function treeValue(tree, x) {
    if (!tree.f.length) return tree.v[0];
    var i = 0;
    while (i >= 0) {
      var value = x[tree.f[i]], left;
      if (value === null || value !== value) left = tree.d[i] < 0 ? 0 <= tree.t[i] : tree.d[i] === 1;
      else left = value <= tree.t[i];
      i = left ? tree.l[i] : tree.r[i];
    }
    return tree.v[-i - 1];
  }

  function raw(trees, x) {
    for (var s = 0, k = 0; k < trees.length; k++) s += treeValue(trees[k], x);
    return 1 / (1 + Math.exp(-s));
  }

  /* c: market, quantity, reference (null when sealed), region, sphere, and the product's history. */
  function inputs(c, price) {
    return [Math.log(price / c.market), Math.log10(c.quantity),
      c.reference > 0 ? Math.log(c.reference / c.market) : null,
      c.spread, Math.log10(c.past_wins), c.usual_bidders, c.drift, c.usual_cut,
      c.small_only ? 1 : 0, c.framework ? 1 : 0, c.auction ? 1 : 0,
      c.sphere === "F" ? 1 : 0, c.sphere === "M" ? 1 : 0, REGIONS.indexOf(c.region)];
  }

  function chance(trees, c, price) {
    if (c.reference > 0 && price > c.reference) return 0;
    return raw(trees, inputs(c, price));
  }

  function curve(trees, c) {
    var out = [];
    for (var i = 0; i < STEPS; i++) out.push(c.market * Math.exp(LOW + (HIGH - LOW) * i / (STEPS - 1)));
    if (c.reference > out[0] && c.reference < out[STEPS - 1]) out.push(c.reference);
    out.sort(function (a, b) { return a - b; });
    return out.map(function (p) { return { price: p, chance: chance(trees, c, p) }; });
  }

  /* The quote with the highest expected margin; null when no quote beats the cost. */
  function best(points, cost) {
    var top = null;
    points.forEach(function (q) {
      var gain = (q.price - cost) * q.chance;
      if (gain > 0 && (!top || gain > top.gain)) top = { price: q.price, chance: q.chance, gain: gain };
    });
    return top;
  }

  /* Reads "1.234,56", "1,234.56", "0,028" and "0.028". One separator is always the decimal mark. */
  function number(text) {
    var s = String(text).replace(/[^\d.,-]/g, "");
    if (!s || s.indexOf("-") >= 0) return NaN;
    var dot = s.lastIndexOf("."), comma = s.lastIndexOf(",");
    if (dot >= 0 && comma >= 0) {
      var mark = dot > comma ? "." : ",";
      s = s.split(mark === "." ? "," : ".").join("").replace(mark, ".");
    } else s = s.replace(",", ".");
    return /^\d*\.?\d+$|^\d+\.$/.test(s) ? parseFloat(s) : NaN;
  }

  /* A whole number, with or without separators for thousands: "40000", "40.000", "1,000,000". */
  function whole(text) {
    var s = String(text).trim();
    return /^(\d+|\d{1,3}([.,\s]\d{3})+)$/.test(s) ? parseInt(s.replace(/\D/g, ""), 10) : NaN;
  }

  return { FEATURES: FEATURES, REGIONS: REGIONS, raw: raw, inputs: inputs, chance: chance, curve: curve,
    best: best, number: number, whole: whole };
});
