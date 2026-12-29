/* Interactive part of the tender case. Plain JavaScript + Chart.js. The model runs here, in core.js;
   data.json comes from scripts/export_app.py. */
(function () {
  "use strict";
  var root = document.getElementById("tdr-app"), K = window.TenderCore;
  if (!root || !K) return;
  var PT = (document.documentElement.lang || "").toLowerCase().indexOf("pt") === 0 || /[?&]lang=pt/.test(location.search);
  var LOC = PT ? "pt-BR" : "en-US";
  var COL = { a: "#257de0", b: "#c2410c", c: "#00785a", grey: "#8a8a8a" };

  var T = PT ? {
    loading: "Carregando o modelo...", failed: "Não foi possível carregar os dados. Recarregue a página para tentar de novo.",
    tabs: ["Que preço dar", "Vale entrar?", "Regra contra regra", "Dá para confiar?"],
    product: "Produto (digite para buscar)", quantity: "Quantidade", reference: "Valor de referência, por unidade", refHint: "vazio = sigiloso",
    cost: "Seu custo, por unidade", region: "Região do comprador", regions: ["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"],
    sphere: "Comprador", spheres: { F: "Federal", E: "Estadual", M: "Municipal", O: "Outro" },
    small: "Exclusivo para pequena empresa", framework: "Registro de preços", auction: "Pregão (desmarcado = dispensa com disputa)",
    cards: ["Preço sugerido", "Chance de ganhar", "Margem se ganhar", "Margem esperada"], per: "por unidade", total: "{x} no item todo", tight: "{x} se o rival baixar mais 5%",
    none: "sem preço que compense", unit: "Unidade: {u}. Preço vencedor típico até 31/03/2026: {m} (mediana de {n} resultados em um ano). Faixa aproximada da metade central: {a} a {b}. Custo lido: {c}.",
    axPrice: "Seu preço por unidade", axChance: "Chance de ganhar (%)", axGain: "Margem esperada (% do preço típico)",
    chance: "Chance de ganhar", gain: "Margem esperada",
    warn: "A chance vale para item que termina com vencedor e supõe que o seu preço não mexe com os rivais. Se o seu custo caiu porque o mercado todo caiu, os rivais também baixam: nos lances reais, onde o modelo dizia 95%, ganhou-se 69% das vezes. É apoio à decisão, não garantia.",
    bad: "Confira os números: a quantidade é um número inteiro, e custo e referência precisam ser maiores que zero.", notFound: "Escolha um produto da lista.",
    axRatio: "Valor de referência dividido pelo preço típico do produto", axFail: "Itens sem vencedor (%)", ends: "Terminou sem vencedor",
    say2: "Referência abaixo do preço típico: cerca de metade dos itens termina sem vencedor. Quem consegue entregar naquele preço costuma ter pouca disputa; quem não consegue perde tempo.",
    h2: ["Propostas aceitas", "Itens", "Preço vencedor / típico", "Preço vencedor / referência"],
    h2b: ["Grupo de itens, do pior ao melhor segundo o modelo", "Margem esperada", "Margem obtida", "Concorrentes (mediana)"],
    say2b: "Os itens do teste, separados em cinco grupos pela margem que o modelo esperava antes do resultado, com custo de 75% do preço típico. Valores em % do preço típico, cada item contando igual.",
    costSel: "Seu custo, em % do preço típico", measure: "Como contar", measures: { real: "Por valor licitado, com teto", item: "Cada item igual" },
    rules: { market: "Repetir o preço típico", tuned_market: "Múltiplo fixo do preço típico", tuned_reference: "Fração fixa da referência", history: "Histórico do produto", model: "Modelo", perfect_knowledge: "Saber o lance dos rivais" },
    axMargin: "Margem por 100 licitados ao preço típico", h3: ["Regra", "Margem", "Intervalo de 95%", "Ganha", "Se o rival baixar mais 5%"],
    say3: "Itens publicados de janeiro a março de 2026, que o modelo não viu. As duas regras fixas foram ajustadas nos três meses anteriores, para a mesma conta. Item perdido conta zero. Por valor, o 1% de maior valor pesa como o menor deles. Compare o modelo com a fração fixa da referência: ele só ganha com clareza com custo de 60%, por valor.",
    axSaid: "O modelo disse (%)", axDid: "Aconteceu (%)", perfect: "Acerto perfeito", tested: "Preço sorteado", real: "Lances reais",
    say4: "Com preço sorteado, o que o modelo diz é o que acontece acima de 50%; nas chances baixas ele é pessimista (diz 25%, acontece 35%). Nos lances reais ele exagera as chances altas: a explicação mais provável é que quem dá um lance baixo encontra rivais que também baixaram, porque o custo caiu para todos."
  } : {
    loading: "Loading the model...", failed: "The data could not be loaded. Reload the page to try again.",
    tabs: ["What to quote", "Worth entering?", "Rule against rule", "Can you trust it?"],
    product: "Product (type to search, in Portuguese)", quantity: "Quantity", reference: "Reference value, per unit", refHint: "blank = sealed",
    cost: "Your cost, per unit", region: "Buyer's region", regions: ["North", "Northeast", "Center-West", "Southeast", "South"],
    sphere: "Buyer", spheres: { F: "Federal", E: "State", M: "Municipal", O: "Other" },
    small: "Small businesses only", framework: "Framework agreement", auction: "Auction (unticked = small direct purchase with bidding)",
    cards: ["Suggested price", "Chance of winning", "Margin if you win", "Expected margin"], per: "per unit", total: "{x} for the whole item", tight: "{x} if the rival cuts another 5%",
    none: "no price is worth it", unit: "Unit: {u}. Typical winning price up to March 31, 2026: {m} (median of {n} results in a year). Approximate range of the middle half: {a} to {b}. Cost read as {c}.",
    axPrice: "Your price per unit", axChance: "Chance of winning (%)", axGain: "Expected margin (% of typical price)",
    chance: "Chance of winning", gain: "Expected margin",
    warn: "The chance holds for items that end with a winner and assumes your price does not move your rivals. If your cost fell because the whole market fell, they cut too: on real bids, where the model said 95%, the bidder won 69% of the time. It supports a decision, it does not guarantee one.",
    bad: "Check the numbers: quantity is a whole number, and cost and reference value must be above zero.", notFound: "Choose a product from the list.",
    axRatio: "Reference value divided by the product's typical price", axFail: "Items without a winner (%)", ends: "Ended without a winner",
    say2: "Reference value below the typical price: about half of the items end without a winner. A supplier who can deliver at that price usually meets little competition; one who cannot is wasting time.",
    h2: ["Accepted bids", "Items", "Winning / typical price", "Winning / reference"],
    h2b: ["Group of items, worst to best according to the model", "Expected margin", "Margin earned", "Bidders (median)"],
    say2b: "The test items, split into five groups by the margin the model expected before the result, with a cost of 75% of the typical price. Values in % of the typical price, every item counting the same.",
    costSel: "Your cost, as % of the typical price", measure: "How to count", measures: { real: "By value tendered, capped", item: "Every item the same" },
    rules: { market: "Repeat the typical price", tuned_market: "Fixed multiple of the typical price", tuned_reference: "Fixed share of the reference", history: "Product's own history", model: "Model", perfect_knowledge: "Knowing the rivals' bids" },
    axMargin: "Margin per 100 tendered at the typical price", h3: ["Rule", "Margin", "95% interval", "Wins", "If the rival cuts another 5%"],
    say3: "Items published from January to March 2026, which the model had not seen. The two fixed rules were tuned on the three months before, for the same measure. A lost item counts as zero. By value, the top 1% weigh as much as the smallest of them. Compare the model with the fixed share of the reference: it clearly wins only with a 60% cost, by value.",
    axSaid: "The model said (%)", axDid: "It happened (%)", perfect: "Perfect", tested: "Price drawn at random", real: "Real bids",
    say4: "With prices drawn at random, what the model says is what happens above 50%; at low chances it is pessimistic (it says 25%, 35% happens). On real bids it overstates high chances: the likeliest reason is that whoever bids low meets rivals who also cut, because costs fell for everyone."
  };

  var D, charts = [], held = { p: null };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) p.appendChild(arguments[i]); return p; }
  function num(x, d) { return x.toLocaleString(LOC, { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function pct(x, d) { return num(100 * x, d) + "%"; }
  function brl(x) { return x.toLocaleString(LOC, { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: Math.abs(x) < 1 ? 4 : 2 }); }
  function fill(s, o) { return s.replace(/\{(\w)\}/g, function (_, k) { return o[k]; }); }
  function plain(x) { return x.toLocaleString(LOC, { maximumSignificantDigits: 4, useGrouping: false }); }
  function clear() { charts.forEach(function (c) { c.destroy(); }); charts = []; }
  function draw(box, config) {
    var c = el("canvas"); box.textContent = ""; box.appendChild(c);
    if (window.Chart) charts.push(new window.Chart(c, config));
  }
  function options(x, y, more) {
    var o = { locale: LOC, responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: "nearest", intersect: false },
      plugins: { legend: { position: "bottom", labels: { boxWidth: 14 } } },
      scales: { x: { title: { display: true, text: x } }, y: { beginAtZero: true, title: { display: true, text: y } } } };
    if (more) more(o);
    return o;
  }
  function table(head, rows, bold) {
    var t = el("table", "tdr-table"), h = el("tr");
    head.forEach(function (x) { h.appendChild(el("th", null, x)); });
    t.appendChild(h);
    rows.forEach(function (r, i) {
      var tr = el("tr", i === bold ? "sel" : null);
      r.forEach(function (x) { tr.appendChild(el("td", null, x)); });
      t.appendChild(tr);
    });
    return t;
  }
  function control(label, input, hint) {
    var l = el("label", "tdr-ctl"); add(l, el("span", null, label), input);
    if (hint) input.placeholder = hint;
    return l;
  }
  function select(options, value) {
    var s = el("select");
    options.forEach(function (o) { var e = el("option", null, o[1]); e.value = o[0]; s.appendChild(e); });
    s.value = value; return s;
  }
  function text(value) { var i = el("input"); i.type = "text"; i.inputMode = "decimal"; i.value = value; return i; }
  function tick(label, on) {
    var l = el("label", "tdr-check"), i = el("input"); i.type = "checkbox"; i.checked = on;
    add(l, i, el("span", null, label)); l.box = i; return l;
  }

  function quote(body) {
    var names = D.products.map(function (p) { return p[0] + " (" + p[1] + ")"; });
    var list = el("datalist"); list.id = "tdr-products";
    names.forEach(function (n) { var o = el("option"); o.value = n; list.appendChild(o); });
    var start = held.p || names.filter(function (n) { return /^Omeprazol, 20 mg/i.test(n); })[0] || names[0];
    var product = el("input"); product.type = "search"; product.value = start; product.setAttribute("list", list.id);
    var quantity = text(""), reference = text(""), cost = text("");
    var region = select(K.REGIONS.map(function (r, i) { return [r, T.regions[i]]; }), "S");
    var sphere = select(["M", "E", "F", "O"].map(function (s) { return [s, T.spheres[s]]; }), "M");
    var small = tick(T.small, false), framework = tick(T.framework, true), auction = tick(T.auction, true);
    var form = add(el("div", "tdr-ctls"), control(T.product, product), control(T.quantity, quantity),
      control(T.reference, reference, T.refHint), control(T.cost, cost), control(T.region, region), control(T.sphere, sphere));
    var toggles = add(el("div", "tdr-toggles"), small, framework, auction);
    var note = el("p", "tdr-note"), cards = el("div", "tdr-cards"), box = el("div", "tdr-chart");
    note.setAttribute("aria-live", "polite");
    add(body, form, list, toggles, note, cards, box, el("p", "tdr-say", T.warn));

    function current() { return D.products[names.indexOf(product.value)]; }
    function preset() {
      var p = current(); if (!p) return;
      held.p = product.value;
      quantity.value = String(p[8]); reference.value = plain(p[9]); cost.value = plain(0.75 * p[2]);
    }
    function show() {
      clear(); cards.textContent = ""; box.textContent = "";
      var p = current();
      if (!p) { note.textContent = T.notFound; return; }
      var q = K.whole(quantity.value), c = K.number(cost.value), blank = !reference.value.trim();
      var r = blank ? null : K.number(reference.value);
      if (!(q > 0) || !(c > 0) || !(blank || r > 0)) { note.textContent = T.bad; return; }
      var half = Math.exp(p[3] / 2);
      note.textContent = fill(T.unit, { u: p[1], m: brl(p[2]), n: num(p[4]), a: brl(p[2] / half), b: brl(p[2] * half), c: brl(c) });
      var ctx = { market: p[2], quantity: q, reference: r, spread: p[3], past_wins: p[4], usual_bidders: p[5], drift: p[6],
        usual_cut: p[7], small_only: small.box.checked, framework: framework.box.checked, auction: auction.box.checked,
        sphere: sphere.value, region: region.value };
      var points = K.curve(D.trees, ctx), top = K.best(points, c);
      var values = top ? [[brl(top.price), T.per], [pct(top.chance), fill(T.tight, { x: pct(K.raw(D.trees, K.inputs(ctx, top.price / 0.95))) })],
        [brl(top.price - c), T.per], [brl(top.gain), fill(T.total, { x: brl(top.gain * q) })]]
        : [[T.none, ""], ["-", ""], ["-", ""], ["-", ""]];
      T.cards.forEach(function (name, i) {
        cards.appendChild(add(el("div", "tdr-card"), el("div", "tdr-card-l", name), el("div", "tdr-card-v", values[i][0]), el("div", "tdr-card-s", values[i][1])));
      });
      var sets = [{ label: T.chance, data: points.map(function (o) { return { x: o.price, y: 100 * o.chance }; }), borderColor: COL.a, backgroundColor: COL.a, pointRadius: 0, borderWidth: 2, yAxisID: "y" },
        { label: T.gain, data: points.filter(function (o) { return o.price >= c; }).map(function (o) { return { x: o.price, y: 100 * (o.price - c) * o.chance / p[2] }; }), borderColor: COL.c, backgroundColor: COL.c, borderDash: [6, 4], pointRadius: 0, borderWidth: 2, yAxisID: "y1" }];
      if (top) sets.push({ label: T.cards[0], data: [{ x: top.price, y: 100 * top.chance }], borderColor: COL.b, backgroundColor: COL.b, pointRadius: 6, showLine: false, yAxisID: "y" });
      draw(box, { type: "line", data: { datasets: sets }, options: options(T.axPrice, T.axChance, function (o) {
        o.scales.x.type = "linear"; o.scales.x.max = Math.min(points[points.length - 1].price, Math.max(2 * p[2], 1.3 * (r || 0), top ? 1.3 * top.price : 0));
        o.scales.x.ticks = { callback: function (v) { return plain(v); }, maxTicksLimit: 7 };
        o.scales.y.max = 100;
        o.scales.y1 = { position: "right", beginAtZero: true, grid: { drawOnChartArea: false }, title: { display: true, text: T.axGain } };
        o.plugins.tooltip = { callbacks: { title: function (i) { return brl(i[0].parsed.x); }, label: function (i) { return i.dataset.label + ": " + num(i.parsed.y, 1) + "%"; } } };
      }) });
    }
    product.addEventListener("change", function () { preset(); show(); });
    product.addEventListener("focus", function () { product.select(); });
    [quantity, reference, cost, region, sphere, small.box, framework.box, auction.box].forEach(function (i) {
      i.addEventListener(i.type === "text" ? "input" : "change", show);
    });
    preset(); show();
  }

  function entry(body) {
    var box = el("div", "tdr-chart"), bins = D.study.entry.bins;
    var axis = bins.map(function (b) { return PT ? b.ratio.replace(/\./g, ",") : b.ratio; });
    add(body, box, el("p", "tdr-say", T.say2),
      table(T.h2, D.by_bidders.map(function (b) { return [b.bidders, num(b.items), pct(b.to_market), pct(b.to_reference)]; })),
      table(T.h2b, D.study.fifths.map(function (f) { return [String(f.fifth), pct(f.expected, 1), pct(f.earned, 1), num(f.bidders)]; })),
      el("p", "tdr-note", T.say2b));
    draw(box, { type: "bar", data: { labels: axis, datasets: [{ label: T.ends, data: bins.map(function (b) { return 100 * b.failed[0]; }), backgroundColor: COL.a }] },
      options: options(T.axRatio, T.axFail, function (o) { o.plugins.legend.display = false; }) });
  }

  function money(body) {
    var cost = select([0.6, 0.75, 0.9].map(function (c) { return [String(c), pct(c)]; }), "0.6");
    var how = select([["real", T.measures.real], ["item", T.measures.item]], "real");
    var box = el("div", "tdr-chart"), place = el("div");
    add(body, add(el("div", "tdr-ctls"), control(T.costSel, cost), control(T.measure, how)), box, place, el("p", "tdr-say", T.say3));
    function show() {
      clear();
      var order = Object.keys(T.rules), rows = order.map(function (k) {
        return D.study.money.filter(function (m) { return m.rule === k && m.measure === how.value && String(m.cost) === cost.value; })[0];
      });
      place.textContent = "";
      place.appendChild(table(T.h3, rows.map(function (m) {
        return [T.rules[m.rule], num(100 * m.margin[0], 1), num(100 * m.margin[1], 1) + " / " + num(100 * m.margin[2], 1),
          m.win_rate == null ? "-" : pct(m.win_rate), m.rivals_cut_5 == null ? "-" : num(100 * m.rivals_cut_5, 1)];
      }), order.indexOf("model")));
      draw(box, { type: "bar", data: { labels: order.map(function (k) { return T.rules[k]; }), datasets: [{ label: T.h3[1], data: rows.map(function (m) { return 100 * m.margin[0]; }),
        backgroundColor: order.map(function (k) { return k === "model" ? COL.a : COL.grey; }) }] },
        options: options(T.axMargin, "", function (o) {
          o.indexAxis = "y"; o.plugins.legend.display = false; o.scales.x.beginAtZero = true; o.scales.y = { ticks: { autoSkip: false } };
        }) });
    }
    [cost, how].forEach(function (s) { s.addEventListener("change", show); });
    show();
  }

  function trust(body) {
    var box = el("div", "tdr-chart"); add(body, box, el("p", "tdr-say", T.say4));
    function set(rows, label, color, dash) {
      return { label: label, data: rows.map(function (r) { return { x: 100 * r.said, y: 100 * r.happened }; }), borderColor: color, backgroundColor: color, borderWidth: 2, pointRadius: 3, borderDash: dash || [] };
    }
    draw(box, { type: "line", data: { datasets: [set(D.study.reliability, T.tested, COL.a), set(D.study.reliability_real_bids, T.real, COL.b, [6, 4]),
      { label: T.perfect, data: [{ x: 0, y: 0 }, { x: 100, y: 100 }], borderColor: COL.grey, backgroundColor: COL.grey, borderWidth: 1, pointRadius: 0 }] },
      options: options(T.axSaid, T.axDid, function (o) {
        o.scales.x.type = "linear"; o.scales.x.min = 0; o.scales.x.max = 100; o.scales.y.max = 100;
        o.plugins.tooltip = { callbacks: { title: function () { return ""; }, label: function (i) { return i.dataset.label + ": " + num(i.parsed.x) + "% / " + num(i.parsed.y) + "%"; } } };
      }) });
  }

  function start() {
    root.textContent = "";
    var bar = el("div", "tdr-tabs"), body = el("div"), views = [quote, entry, money, trust];
    bar.setAttribute("role", "tablist");
    T.tabs.forEach(function (name, i) {
      var b = el("button", null, name); b.type = "button"; b.setAttribute("role", "tab");
      b.addEventListener("click", function () {
        clear(); body.textContent = "";
        Array.prototype.forEach.call(bar.children, function (o) { o.className = o === b ? "on" : ""; o.setAttribute("aria-selected", o === b); });
        views[i](body);
      });
      bar.appendChild(b);
    });
    add(root, bar, body); bar.children[0].click();
  }

  root.textContent = T.loading;
  fetch(root.getAttribute("data-src")).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) { D = d; start(); }).catch(function (e) { root.textContent = T.failed; if (window.console) console.error(e); });
})();
