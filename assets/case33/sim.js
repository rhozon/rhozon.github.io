/* Interactive part of the perishables case. Plain JavaScript + Chart.js. Study results come
   from data.json (scripts/export_app.py); live calculations are in core.js. */
(function () {
  "use strict";
  var root = document.getElementById("shl-app"), K = window.ShelfCore;
  if (!root || !K) return;
  var PT = (document.documentElement.lang || "").toLowerCase().indexOf("pt") === 0 ||
    /[?&]lang=pt/.test(location.search);
  var LOC = PT ? "pt-BR" : "en-US";
  var COL = { sold: "#c2410c", demand: "#00785a", order: "#257de0", grey: "#8a8a8a" };

  var T = PT ? {
    loading: "Carregando...", failed: "Não foi possível carregar os dados. Recarregue a página para tentar de novo.",
    tabs: ["Quanto pedir", "O ciclo", "A venda que sumiu", "Vale a pena?", "Seus dados"],
    mean: "Procura média por dia", vary: "Quanto a procura varia", varies: ["pouco", "médio", "muito"],
    ratio: "Perder uma venda custa", times: ["{x} × uma sobra", "{x} × uma sobra"], life: "O produto dura", days: ["{x} dia", "{x} dias"],
    c1: ["Estoque ao abrir", "Chance de faltar no dia", "Venda perdida", "Vence sem vender"], perDay: "unidades por dia",
    atMost: "no máximo",
    axStock: "Estoque ao abrir", axCost: "Custo esperado (1 = uma sobra)", lost: "Venda perdida", waste: "Sobra", total: "Total",
    say1: "Mais estoque reduz a venda perdida e aumenta a sobra. A regra para onde os dois custos marginais se encontram. Se perder a venda custa mais, ou se o produto dura mais, vale ter mais estoque. Para produto de um dia, esse é o melhor pedido. Para mais de um dia é uma aproximação que pede um pouco menos que o ideal, e a sobra mostrada é um limite superior.",
    rule: "Regra de pedido", rules: { avg: "Média das 4 últimas vendas do mesmo dia da semana + 10%", raw: "Quantil sobre a venda registrada", flag: "Quantil que considera a falta" },
    again: "Sortear outra loja", axWeek: "Semana", axUnits: "Unidades por dia", axHour: "Unidades por hora", wDemand: "Procura verdadeira", wOrder: "Estoque ao abrir", wSold: "Venda registrada",
    c2: ["Venda perdida", "Vencido", "Estoque, última semana / primeira"], ofDemand: "da procura",
    say2: "Quarenta produtos simulados no seu navegador, 25 semanas, com a mesma procura do começo ao fim. A loja começa com falta frequente. A regra só vê a venda e se faltou. Experimente custo 1 e produto de 1 dia: é onde ignorar a falta mais prende o pedido embaixo.",
    product: "Produto", prod: "Produto {n} (falta em {x}% das horas)", day: "Dia", hour: "Hora", rec: "Venda registrada", est: "Procura estimada",
    c3: ["Venda registrada em 28 dias", "Procura estimada", "Venda que não aparece"], empty: "sem estoque",
    say3: "Produtos reais e anônimos do FreshRetailNet-50K (Dingdong-Inc, CC BY 4.0). A procura estimada vem do modelo censurado. É estimativa: ninguém observou quem saiu sem comprar.",
    world: "Tipo de produto", worlds: { B1: "Quase sempre abastecido", B2: "Falta com frequência" },
    pol: { T: "Conhece a procura verdadeira", P2: "Modelo que considera a falta", P1: "Mesmo modelo, sem considerar a falta", S: "Método da aba Seus dados", H: "Regra manual com a melhor margem", P4: "Média + 10%, e mais 20% após falta", P0: "Média + 10%" },
    axCost100: "Custo por 100 unidades de procura (1 = uma sobra)", h4: ["Procura por dia", "Horas em falta", "Regra manual", "Sem considerar a falta", "Seus dados", "Modelo"],
    from: "{a} a {b}", more: "{a} ou mais", say4: "Resultados da simulação do estudo. O menor custo de cada linha está em negrito. A margem da regra manual foi escolhida para favorecê-la; os modelos aparecem sem margem. Com a melhor margem para cada um, no custo 3 e 2 dias, considerar a falta economiza 6% nos quase sempre abastecidos e 54% nos que faltam muito. A tabela vale para custo 3 e duração de 2 dias.",
    paste: "Cole aqui: data; produto; vendas; faltou", open: "Abrir arquivo CSV", example: "Usar exemplo", calc: "Calcular", order: "Datas como", orders: { dmy: "dia/mês/ano", mdy: "mês/dia/ano" },
    h5: ["Produto", "Estoque ao abrir", "Faixa", "Venda média", "Procura estimada", "Dias com falta em 28", "Dias lidos"],
    problem: { short: "menos de 28 dias: sem sugestão", gaps: "dias demais sem registro: sem sugestão", mostly_short: "faltou em mais da metade dos dias: a procura real pode ser bem maior",
      unread: "mais de 5% das linhas não foram lidas: sem sugestão", ended: "sem registro na última semana do arquivo: sem sugestão", large: "mais de 100 mil unidades num dia: use uma unidade maior" },
    gap: "Dia sem linha", gapAs: { skip: "não sei, ignorar", zero: "vendeu zero" },
    missing: "Há dias sem linha em {x} produto(s). Se neles a venda foi zero, mude a opção acima: ignorar esses dias aumenta a sugestão.",
    unclear: "{x} número(s) como {a} foram lidos como {b}.", rounded: "{x} venda(s) com decimais: a venda de cada dia foi arredondada para unidades inteiras. Para produto por peso, use porções, por exemplo de 100 g.", blank: "{x} linha(s) sem nada na coluna faltou foram lidas como não.",
    bad: "Linhas não lidas: {x}.", rep: "{x} registro(s) repetido(s) no mesmo dia foram somados.", none: "Nenhuma linha pôde ser lida. São quatro colunas: data, produto, vendas e faltou (sim ou não).",
    next: "Sugestão para {d}. Desconte o que já está na prateleira e ainda pode ser vendido.",
    big: "O arquivo passa de 5 MB. Envie um período ou um grupo menor de produtos.", many: "Mostrando os 200 primeiros produtos de {x}.",
    say5: "Tudo é calculado no seu navegador: o arquivo não sai do seu computador. É uma demonstração, não um sistema de compras. Ela não conhece promoção, feriado nem prazo de entrega, e trata a venda como unidades inteiras. A faixa mostra a incerteza sobre a procura média, com cerca de 80% de confiança; não é a variação de um dia para o outro."
  } : {
    loading: "Loading...", failed: "Could not load the data. Reload the page to try again.",
    tabs: ["How much to order", "The loop", "The missing sales", "Is it worth it?", "Your data"],
    mean: "Average demand per day", vary: "How much demand varies", varies: ["little", "average", "a lot"],
    ratio: "One lost sale costs", times: ["{x} × one wasted unit", "{x} × one wasted unit"], life: "The product lasts", days: ["{x} day", "{x} days"],
    c1: ["Stock at opening", "Chance of running out today", "Lost sales", "Expires unsold"], perDay: "units per day",
    atMost: "at most",
    axStock: "Stock at opening", axCost: "Expected cost (1 = one wasted unit)", lost: "Lost sales", waste: "Waste", total: "Total",
    say1: "More stock means fewer lost sales and more waste. The rule stops where the two marginal costs meet. If a lost sale costs more, or the product lasts longer, more stock pays. For a one-day product that is the best order. For longer lives it is an approximation that orders a little less than ideal, and the waste shown is an upper bound.",
    rule: "Ordering rule", rules: { avg: "Average of the last 4 sales on that weekday + 10%", raw: "Quantile of recorded sales", flag: "Quantile that accounts for stockouts" },
    again: "Draw another store", axWeek: "Week", axUnits: "Units per day", axHour: "Units per hour", wDemand: "True demand", wOrder: "Stock at opening", wSold: "Recorded sales",
    c2: ["Lost sales", "Expired", "Stock, last week / first"], ofDemand: "of demand",
    say2: "Forty products simulated in your browser for 25 weeks, with the same demand from start to end. The store starts with frequent stockouts. The rule sees only sales and whether the shelf ran out. Try cost 1 and a one-day product: that is where ignoring stockouts holds orders down the most.",
    product: "Product", prod: "Product {n} (out of stock {x}% of hours)", day: "Day", hour: "Hour", rec: "Recorded sales", est: "Estimated demand",
    c3: ["Recorded sales in 28 days", "Estimated demand", "Sales that do not show"], empty: "no stock",
    say3: "Real, anonymous products from FreshRetailNet-50K (Dingdong-Inc, CC BY 4.0). Estimated demand comes from the censored model. It is an estimate: nobody observed who left without buying.",
    world: "Kind of product", worlds: { B1: "Almost always in stock", B2: "Often out of stock" },
    pol: { T: "Knows true demand", P2: "Model that accounts for stockouts", P1: "Same model, ignoring stockouts", S: "Method of the Your data tab", H: "Hand rule with its best margin", P4: "Average + 10%, plus 20% after a stockout", P0: "Average + 10%" },
    axCost100: "Cost per 100 units of demand (1 = one wasted unit)", h4: ["Demand per day", "Hours out of stock", "Hand rule", "Ignoring stockouts", "Your data", "Model"],
    from: "{a} to {b}", more: "{a} or more", say4: "Results of the study's simulation. The lowest cost of each row is in bold. The margin of the hand rule was chosen in its favour; the models are shown without one. With the best margin for each, at cost 3 and two days, accounting for stockouts saves 6% for products almost always in stock and 54% for those often out. The table is for cost 3 and a two-day product.",
    paste: "Paste here: date, product, units sold, ran out", open: "Open a CSV file", example: "Use an example", calc: "Calculate", order: "Dates as", orders: { dmy: "day/month/year", mdy: "month/day/year" },
    h5: ["Product", "Stock at opening", "Range", "Average sales", "Estimated demand", "Days short in 28", "Days read"],
    problem: { short: "fewer than 28 days: no suggestion", gaps: "too many missing days: no suggestion", mostly_short: "ran out on more than half of the days: true demand may be much higher",
      unread: "more than 5% of its lines could not be read: no suggestion", ended: "no record in the last week of the file: no suggestion", large: "more than 100,000 units in one day: use a larger unit" },
    gap: "A day without a line", gapAs: { skip: "unknown, ignore it", zero: "sold nothing" },
    missing: "Days are missing for {x} product(s). If nothing was sold on them, change the option above: ignoring those days raises the suggestion.",
    unclear: "{x} number(s) like {a} were read as {b}.", rounded: "{x} sale(s) with decimals: the sales of each day were rounded to whole units. For products sold by weight, use portions, for example of 100 g.", blank: "{x} line(s) with nothing in the ran out column were read as no.",
    bad: "Lines not read: {x}.", rep: "{x} repeated record(s) for the same day were added up.", none: "No line could be read. Four columns are needed: date, product, units sold and ran out (yes or no).",
    next: "Suggestion for {d}. Subtract what is already on the shelf and can still be sold.",
    big: "The file is larger than 5 MB. Use a shorter period or fewer products.", many: "Showing the first 200 of {x} products.",
    say5: "Everything is computed in your browser: the file never leaves your computer. This is a demonstration, not a purchasing system. It knows nothing about promotions, holidays or delivery times, and it treats sales as whole units. The range shows the uncertainty about average demand, with about 80% confidence; it is not the swing from one day to the next."
  };

  function nf(x, d) { return Number(x).toLocaleString(LOC, { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function pct(x, d) { return nf(100 * x, d) + "%"; }
  function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (_, k) { return o[k]; }); }
  function many(forms, x) { return fill(forms[x > 1 ? 1 : 0], { x: nf(x, x % 1 ? 1 : 0) }); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }
  function cards(list) {
    var w = el("div", "shl-cards");
    list.forEach(function (c) {
      var k = el("div", "shl-card");
      k.appendChild(el("div", "shl-card-l", c[0])); k.appendChild(el("div", "shl-card-v", c[1]));
      if (c[2]) k.appendChild(el("div", "shl-card-s", c[2]));
      w.appendChild(k);
    });
    return w;
  }
  function table(head, rows) {
    var t = el("table", "shl-table"), h = el("tr"), th = el("thead"), b = el("tbody");
    head.forEach(function (x) { h.appendChild(el("th", null, x)); }); th.appendChild(h); t.appendChild(th);
    rows.forEach(function (r) {
      var tr = el("tr");
      r.forEach(function (x) {
        var td = el("td"), strong = x && x.strong !== undefined;
        td.appendChild(strong ? el("strong", null, x.strong) : document.createTextNode(x)); tr.appendChild(td);
      });
      b.appendChild(tr);
    });
    t.appendChild(b); return t;
  }
  function control(label) { var w = el("label", "shl-ctl"); w.appendChild(el("span", null, label)); return w; }
  function select(label, options, value, on) {
    var w = control(label), s = el("select");
    options.forEach(function (o) { var e = el("option", null, o[1]); e.value = o[0]; e.selected = String(o[0]) === String(value); s.appendChild(e); });
    s.addEventListener("change", function () { on(s.value); }); w.appendChild(s); return w;
  }
  function slider(label, min, max, step, value, show, on) {
    var w = control(label + ": " + show(value)), i = el("input");
    i.type = "range"; i.min = min; i.max = max; i.step = step; i.value = value;
    i.addEventListener("input", function () { w.firstChild.textContent = label + ": " + show(+i.value); on(+i.value); });
    w.appendChild(i); return w;
  }
  function button(text, main, on) { var b = el("button", main ? "main" : null, text); b.type = "button"; b.addEventListener("click", on); return b; }

  var charts = [];
  function chart(parent, config) {
    if (!window.Chart) return;
    var box = el("div", "shl-chart"), c = el("canvas"); box.appendChild(c); parent.appendChild(box);
    config.options = Object.assign({ responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: "index", intersect: false } }, config.options);
    config.options.plugins = Object.assign({ legend: { labels: { boxWidth: 14, font: { size: 11 } } } }, config.options.plugins || {});
    charts.push(new Chart(c, config));
  }
  function wipe(node) {
    charts = charts.filter(function (c) { if (!node.contains(c.canvas)) return true; c.destroy(); return false; });
    node.textContent = "";
  }
  function axis(text, extra) { return Object.assign({ title: { display: true, text: text }, grid: { color: "rgba(127,127,127,.15)" } }, extra || {}); }
  function line(label, data, color, extra) { return Object.assign({ label: label, data: data, borderColor: color, backgroundColor: color, borderWidth: 2, pointRadius: 0 }, extra || {}); }
  function frame(p, note) { var c = el("div", "shl-ctls"), o = el("div"); p.appendChild(c); p.appendChild(o); p.appendChild(el("p", "shl-say", note)); return [c, o]; }
  function ratioSlider(s, draw) {
    return slider(T.ratio, 0.5, 12, 0.5, s.ratio, function (v) { return many(T.times, v); }, function (v) { s.ratio = v; draw(); });
  }
  function lifeSelect(s, draw) {
    return select(T.life, [1, 2, 3, 4].map(function (n) { return [n, many(T.days, n)]; }), s.life, function (v) { s.life = +v; draw(); });
  }
  function same(x, n) { var v = []; for (var i = 0; i < n; i++) v.push(x); return v; }

  /* ---------- 1. how much to order ---------- */
  function tabOrder(p) {
    var s = { m: 12, v: 0.2, ratio: 3, life: 2 }, f = frame(p, T.say1), out = f[1];
    f[0].appendChild(slider(T.mean, 1, 80, 1, s.m, nf, function (v) { s.m = v; draw(); }));
    f[0].appendChild(select(T.vary, [[0.05, T.varies[0]], [0.2, T.varies[1]], [0.6, T.varies[2]]], s.v, function (v) { s.v = +v; draw(); }));
    f[0].appendChild(ratioSlider(s, draw)); f[0].appendChild(lifeSelect(s, draw));
    function draw() {
      wipe(out);
      var means = same(s.m, s.life), vars = same(s.v, s.life), all = K.span(means, vars), y = K.stockTarget(means, vars, s.ratio);
      var today = K.expected(y, s.m, s.v), end = K.expected(y, all.mean, all.variance);
      out.appendChild(cards([[T.c1[0], nf(y)], [T.c1[1], pct(1 - K.nbCdf(y, s.m, s.v))], [T.c1[2], nf(today.short, 1), T.perDay],
        [T.c1[3], nf(end.left, 1), T.perDay + (s.life > 1 ? ", " + T.atMost : "")]]));
      var top = Math.max(10, Math.round(1.8 * y)), step = Math.max(1, Math.round(top / 50)), lost = [], waste = [], total = [];
      for (var k = 0; k <= top; k += step) {
        var a = s.ratio * K.expected(k, s.m, s.v).short, b = K.expected(k, all.mean, all.variance).left;
        lost.push({ x: k, y: a }); waste.push({ x: k, y: b }); total.push({ x: k, y: a + b });
      }
      chart(out, { type: "line", data: { datasets: [line(T.lost, lost, COL.sold, { borderDash: [6, 4] }), line(T.waste, waste, COL.grey, { borderDash: [2, 3] }), line(T.total, total, COL.order),
        line(T.c1[0], [{ x: y, y: s.ratio * today.short + end.left }], COL.demand, { pointRadius: 7, pointStyle: "triangle", showLine: false })] },
        options: { interaction: { mode: "nearest", intersect: false }, scales: { x: axis(T.axStock, { type: "linear", min: 0, max: top }), y: axis(T.axCost, { min: 0 }) } } });
    }
    draw();
  }

  /* ---------- 2. the loop ---------- */
  function generator(seed) {
    return function () { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function normal(u) { return Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()); }
  function gamma(u, a) {
    var d = a - 1 / 3, c = 1 / Math.sqrt(9 * d), x, v;
    do { do { x = normal(u); v = 1 + c * x; } while (v <= 0); v = v * v * v; } while (Math.log(1 - u()) >= 0.5 * x * x + d - d * v + d * Math.log(v));
    return d * v;
  }
  function poisson(u, m) {
    if (m > 60) return Math.max(0, Math.round(m + Math.sqrt(m) * normal(u)));
    var k = 0, p = 1, limit = Math.exp(-m); do { k++; p *= u(); } while (p > limit); return k - 1;
  }
  var SHAPE = [0.9, 0.85, 0.85, 0.95, 1.05, 1.15, 1.25], PRODUCTS = 40, START = 28, DAYS = START + 175;
  function playLoop(s) {
    var u = generator(s.seed), weeks = [], w, lost = 0, waste = 0, all = 0;
    for (w = 0; w < 25; w++) weeks.push({ demand: 0, stock: 0, sold: 0 });
    for (var n = 0; n < PRODUCTS; n++) {
      var level = 4 + 16 * u(), sold = [], short = [], shelf = same(0, s.life), forecast = null;
      for (var t = 0; t < DAYS; t++) {
        var kind = t % 7, d = poisson(u, level * SHAPE[kind] * gamma(u, 5) / 5), y;
        if (t < START) y = Math.ceil(level * SHAPE[kind] * 0.75);
        else if (s.rule === "avg") y = Math.ceil(1.1 * (sold[t - 7] + sold[t - 14] + sold[t - 21] + sold[t - 28]) / 4);
        else {
          var ahead = (t - START) % 7;
          if (ahead === 0) {
            var past = [], future = [], i;
            for (i = t - 28; i < t; i++) past.push(i % 7);
            for (i = 0; i < 7 + s.life; i++) future.push((t + i) % 7);
            forecast = K.flagForecast(sold.slice(-28), s.rule === "flag" ? short.slice(-28) : same(false, 28), past, future);
          }
          y = K.stockTarget(forecast.mean.slice(ahead, ahead + s.life), same(forecast.variance, s.life), s.ratio);
        }
        var have = shelf.reduce(function (a, b) { return a + b; }, 0);
        if (t < START) { shelf = same(0, s.life); have = 0; }
        shelf[s.life - 1] += Math.max(0, y - have);
        have = Math.max(y, have);
        var x = Math.min(d, have), left = x;
        shelf = shelf.map(function (c) { var g = Math.min(c, left); left -= g; return c - g; });
        var gone = shelf.shift(); shelf.push(0);
        sold.push(x); short.push(x === have);
        if (t >= START) {
          w = weeks[Math.floor((t - START) / 7)];
          w.demand += d; w.stock += have; w.sold += x; lost += d - x; waste += gone; all += d;
        }
      }
    }
    return { weeks: weeks, lost: lost / all, waste: waste / all };
  }
  function tabLoop(p) {
    var s = { rule: "raw", ratio: 1, life: 1, seed: 1 }, f = frame(p, T.say2), out = f[1];
    f[0].appendChild(select(T.rule, Object.keys(T.rules).map(function (k) { return [k, T.rules[k]]; }), s.rule, function (v) { s.rule = v; draw(); }));
    f[0].appendChild(select(T.ratio, [1, 3, 9].map(function (n) { return [n, many(T.times, n)]; }), s.ratio, function (v) { s.ratio = +v; draw(); }));
    f[0].appendChild(lifeSelect(s, draw));
    var b = el("div", "shl-btns"); b.appendChild(button(T.again, false, function () { s.seed++; draw(); })); p.insertBefore(b, out);
    function draw() {
      wipe(out);
      var r = playLoop(s), W = r.weeks, per = function (k) { return W.map(function (w) { return w[k] / 7 / PRODUCTS; }); };
      out.appendChild(cards([[T.c2[0], pct(r.lost, 1), T.ofDemand], [T.c2[1], pct(r.waste, 1), T.ofDemand], [T.c2[2], pct(W[24].stock / W[0].stock)]]));
      chart(out, { type: "line", data: { labels: W.map(function (_, i) { return i + 1; }), datasets: [line(T.wDemand, per("demand"), COL.demand), line(T.wOrder, per("stock"), COL.order, { borderDash: [6, 4] }), line(T.wSold, per("sold"), COL.sold, { borderDash: [2, 3] })] },
        options: { scales: { x: axis(T.axWeek), y: axis(T.axUnits, { min: 0 }) } } });
    }
    draw();
  }

  /* ---------- 3. the missing sales ---------- */
  function tabHidden(p, D) {
    var s = { i: 0, d: 0 }, f = frame(p, T.say3), out = f[1], days = el("div"), day = null;
    f[0].appendChild(select(T.product, D.products.map(function (x, i) { return [i, fill(T.prod, { n: i + 1, x: nf(100 * x.out) })]; }), 0, function (v) { s.i = +v; pick(); }));
    f[0].appendChild(days);
    function label(d) { return new Date((D.first_day + d) * 864e5).toLocaleDateString(LOC, { day: "numeric", month: "short", timeZone: "UTC" }); }
    function pick() {
      var x = D.products[s.i], gap = x.demand.map(function (v, d) { return v - sum(x.sales[d]); });
      s.d = gap.indexOf(Math.max.apply(null, gap));
      days.textContent = ""; day = select(T.day, x.sales.map(function (_, d) { return [d, label(d)]; }), s.d, function (v) { s.d = +v; draw(); });
      days.appendChild(day); draw();
    }
    function sum(v) { return v.reduce(function (a, b) { return a + b; }, 0); }
    function draw() {
      wipe(out);
      var x = D.products[s.i], sold = x.sales.map(sum), a = sum(sold), b = sum(x.demand);
      out.appendChild(cards([[T.c3[0], nf(a)], [T.c3[1], nf(b)], [T.c3[2], pct(1 - a / b)]]));
      chart(out, { type: "bar", data: { labels: sold.map(function (_, d) { return label(d); }), datasets: [{ type: "line", label: T.est, data: x.demand, borderColor: COL.demand, backgroundColor: COL.demand, borderWidth: 2, pointRadius: 2 }, { label: T.rec, data: sold, backgroundColor: COL.sold }] },
        options: { scales: { x: axis(T.day), y: axis(T.axUnits, { min: 0 }) } } });
      var hours = x.sales[s.d], out_ = x.empty[s.d];
      chart(out, { type: "bar", data: { labels: hours.map(function (_, h) { return (6 + h) + "h" + (out_[h] ? " *" : ""); }), datasets: [{ type: "line", label: T.est, data: x.hourly[s.d], borderColor: COL.demand, backgroundColor: COL.demand, borderWidth: 2, pointRadius: 2 }, { label: T.rec, data: hours, backgroundColor: COL.sold }] },
        options: { scales: { x: axis(label(s.d) + " (* " + T.empty + ")"), y: axis(T.axHour, { min: 0 }) } } });
    }
    pick();
  }

  /* ---------- 4. is it worth it ---------- */
  function tabWorth(p, D) {
    var s = { w: "B2", ratio: 3, life: 2 }, f = frame(p, T.say4), out = f[1], names = ["P0", "P4", "H", "S", "P1", "P2", "T"];
    f[0].appendChild(select(T.world, Object.keys(T.worlds).map(function (k) { return [k, T.worlds[k]]; }), s.w, function (v) { s.w = v; draw(); }));
    f[0].appendChild(select(T.ratio, [1, 3, 9].map(function (n) { return [n, many(T.times, n)]; }), s.ratio, function (v) { s.ratio = +v; draw(); }));
    f[0].appendChild(select(T.life, [1, 2, 4].map(function (n) { return [n, many(T.days, n)]; }), s.life, function (v) { s.life = +v; draw(); }));
    function draw() {
      wipe(out);
      var c = D.costs[s.w + "|" + s.ratio + "|" + s.life];
      chart(out, { type: "bar", data: { labels: names.map(function (k) { return T.pol[k]; }), datasets: [{ label: T.axCost100, data: names.map(function (k) { return c[k]; }), backgroundColor: names.map(function (k) { return k === "P2" ? COL.order : k === "T" ? COL.demand : COL.grey; }) }] },
        options: { indexAxis: "y", plugins: { legend: { display: false } }, scales: { x: axis(T.axCost100, { min: 0 }), y: { ticks: { font: { size: 11 } } } } } });
      out.appendChild(table(T.h4, D.where[s.w].map(function (r) {
        var v = ["H", "P1", "S", "P2"].map(function (k) { return r[k]; }), low = Math.min.apply(null, v);
        return [r.volume[1] === null ? fill(T.more, { a: r.volume[0] }) : fill(T.from, { a: r.volume[0], b: r.volume[1] }),
          fill(T.from, { a: pct(r.stockout[0]), b: pct(r.stockout[1]) })].concat(v.map(function (x) { return x === low ? { strong: nf(x, 1) } : nf(x, 1); }));
      })));
    }
    draw();
  }

  /* ---------- 5. your data ---------- */
  function exampleFile() {
    var u = generator(7), rows = [PT ? "data;produto;vendas;faltou" : "date;product;units;ran out"], start = Date.UTC(2026, 10, 2) / 864e5;
    [[PT ? "Pão de queijo" : "Croissant", 30, 26], [PT ? "Alface" : "Lettuce", 14, 30], [PT ? "Morango" : "Strawberries", 9, 8]].forEach(function (x) {
      for (var d = 0; d < 42; d++) {
        var want = poisson(u, x[1] * SHAPE[d % 7] * gamma(u, 6) / 6), sold = Math.min(want, x[2]), day = new Date((start + d) * 864e5).toISOString().slice(0, 10);
        rows.push([PT ? day.split("-").reverse().join("/") : day, x[0], sold, want >= x[2] ? (PT ? "sim" : "yes") : (PT ? "não" : "no")].join(";"));
      }
    });
    return rows.join("\n");
  }
  function tabData(p) {
    var s = { ratio: 3, life: 2, order: PT ? "dmy" : "mdy", gap: "skip" }, read = null, f = frame(p, T.say5), out = f[1];
    var box = el("textarea", "shl-text"), file = el("input"), pickFile = el("label", "shl-file", T.open), bar = el("div", "shl-btns");
    box.placeholder = T.paste; box.setAttribute("aria-label", T.paste); box.rows = 7; file.type = "file"; file.accept = ".csv,.txt"; pickFile.appendChild(file);
    f[0].appendChild(ratioSlider(s, function () { if (box.value) draw(); })); f[0].appendChild(lifeSelect(s, function () { if (box.value) draw(); }));
    f[0].appendChild(select(T.order, [["dmy", T.orders.dmy], ["mdy", T.orders.mdy]], s.order, function (v) { s.order = v; if (box.value) draw(); }));
    f[0].appendChild(select(T.gap, [["skip", T.gapAs.skip], ["zero", T.gapAs.zero]], s.gap, function (v) { s.gap = v; if (box.value) draw(); }));
    p.insertBefore(box, out); p.insertBefore(bar, out);
    bar.appendChild(button(T.calc, true, draw)); bar.appendChild(pickFile); bar.appendChild(button(T.example, false, function () { box.value = exampleFile(); draw(); }));
    file.addEventListener("change", function () {
      var chosen = file.files[0]; if (!chosen) return;
      if (chosen.size > 5e6) { wipe(out); out.appendChild(el("p", "shl-note", T.big)); return; }
      var reader = new FileReader(); reader.onload = function () { box.value = decode(reader.result); file.value = ""; draw(); }; reader.readAsArrayBuffer(chosen);
    });
    // Spreadsheets often save CSV in the old Windows encoding instead of UTF-8.
    function decode(bytes) {
      try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch (e) { return new TextDecoder("windows-1252").decode(bytes); }
    }
    function draw() {
      wipe(out);
      if (!read || read.text !== box.value || read.order !== s.order) read = { text: box.value, order: s.order, table: K.readTable(box.value, s.order, PT ? "," : ".") };
      var r = read.table, items = Object.keys(r.products).map(function (k) { return r.products[k]; });
      if (!items.length) { out.appendChild(el("p", "shl-note", T.none)); return; }
      var notes = [], last = null, missing = 0, starred = false, rows = items.slice(0, 200).map(function (x) {
        var g = K.suggest(x, s.ratio, s.life, r.last, s.gap === "zero");
        if (g.missing > 0) missing++;
        if (g.problem === "mostly_short") starred = true;
        if (g.target === undefined) return [g.name, "", T.problem[g.problem], "", "", "", nf(g.days)];
        last = g.next;
        return [g.name, { strong: nf(g.target) }, fill(T.from, { a: nf(g.low), b: nf(g.high) }) + (g.problem ? " *" : ""), nf(g.recorded, 1), nf(g.demand, 1), nf(g.shortDays), nf(g.days)];
      });
      if (starred) notes.push("* " + T.problem.mostly_short + ".");
      if (last) notes.push(fill(T.next, { d: new Date(last * 864e5).toLocaleDateString(LOC, { timeZone: "UTC" }) }));
      if (items.length > 200) notes.push(fill(T.many, { x: nf(items.length) }));
      if (missing) notes.push(fill(T.missing, { x: nf(missing) }));
      if (r.unclear) notes.push(fill(T.unclear, { x: nf(r.unclear), a: PT ? "1.234" : "1,234", b: K.parseNumber(PT ? "1.234" : "1,234", r.decimal) > 1000 ? "1234" : (PT ? "1 inteiro e 234 milésimos" : "1 and 234 thousandths") }));
      if (r.rounded) notes.push(fill(T.rounded, { x: nf(r.rounded) }));
      if (r.blank) notes.push(fill(T.blank, { x: nf(r.blank) }));
      if (r.repeated) notes.push(fill(T.rep, { x: nf(r.repeated) }));
      if (r.bad.length) notes.push(fill(T.bad, { x: r.bad.slice(0, 10).join(", ") + (r.bad.length > 10 ? "..." : "") }));
      out.appendChild(table(T.h5, rows)); out.appendChild(el("p", "shl-note", notes.join(" ")));
    }
  }

  if (window.Chart) Chart.defaults.locale = LOC;
  root.appendChild(el("p", "shl-note", T.loading));
  fetch(root.getAttribute("data-src")).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (D) {
    root.textContent = "";
    var bar = el("div", "shl-tabs"), body = el("div"), tabs = [tabOrder, tabLoop, tabHidden, tabWorth, tabData];
    root.appendChild(bar); root.appendChild(body);
    function open(i) {
      wipe(body);
      Array.prototype.forEach.call(bar.children, function (b, j) { b.className = i === j ? "on" : ""; b.setAttribute("aria-pressed", i === j); });
      tabs[i](body, D);
    }
    T.tabs.forEach(function (name, i) { bar.appendChild(button(name, false, function () { open(i); })); });
    open(0);
  }).catch(function () { root.textContent = ""; root.appendChild(el("p", "shl-note", T.failed)); });
})();
