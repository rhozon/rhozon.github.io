/* Interactive part of the health plan case. Plain JavaScript + Chart.js. The arithmetic is in core.js;
   data.json comes from scripts/export_app.py. */
(function () {
  "use strict";
  var root = document.getElementById("hpr-app"), K = window.RenewalCore;
  if (!root || !K) return;
  var PT = (document.documentElement.lang || "").toLowerCase().indexOf("pt") === 0 || /[?&]lang=pt/.test(location.search);
  var LOC = PT ? "pt-BR" : "en-US";
  var COL = { a: "#257de0", b: "#c2410c", c: "#00785a", grey: "#8a8a8a" };

  var T = PT ? {
    loading: "Carregando os dados...", failed: "Não foi possível carregar os dados. Recarregue a página para tentar de novo.",
    tabs: ["Simular a carteira", "Abril contra maio", "Ano a ano", "Os testes"],
    contracts: "Contratos na carteira", premium: "Valor anual do contrato (R$)", points: "Pontos a mais de reajuste",
    margin: "Margem hoje (% do valor)", renewal: "Contratos que renovam por ano (%)", years: "Anos na conta",
    replace: "Custo de repor um contrato (% do valor anual)", who: "Efeito medido", whos: { contracts: "Contrato médio", operators: "Operadora média" },
    bad: "Confira os números: contratos é um número inteiro, pontos entre 0,1 e 30, renovação entre 0 e 100, margem entre 0 e 100.",
    read: "Lido: {c} contratos, R$ {p} por ano cada, {x} pontos a mais.", far: " Atenção: acima de 11 pontos a mais o efeito não foi medido, e a perda pode ser bem maior.",
    cards: ["Contratos perdidos a mais", "Mudança na margem", "No pior caso de quem sai", "Perda que zera o ganho"],
    subs: ["na próxima renovação; faixa de {a} a {b}", "em {y} ano(s); faixa de {a} a {b}", "se os contratos perdidos a mais não usassem nada do plano", "contratos a cada 100, por ponto; o medido foi {m}"],
    never: "não zera", neverSub: "nem perdendo todos os contratos", line: "Mudança na margem", low: "Faixa medida", mid: "Efeito medido",
    axLost: "Contratos perdidos a cada 100, por ponto a mais", axGain: "Mudança na margem (R$ mil)",
    warn: "A conta principal supõe que quem sai custa o mesmo que quem fica; o pior caso supõe que quem sai não usava nada. Nenhuma das duas vê pessoas que saem de um contrato que continua, nem o efeito de reajustes seguidos. É apoio à decisão, não recomendação de reajuste.",
    axPaid: "Reajuste pago em maio menos o pago em abril (pontos)", axDy: "Mudança na renovação (pontos)", group: "Grupo de operadoras",
    say2: "Cada ponto junta operadoras e anos com mudança parecida no reajuste, com cerca do mesmo peso em contratos; os valores são em relação à média do ano. Os extremos mostram o padrão: onde o reajuste mais subiu, a renovação caiu, e onde mais desceu, ela melhorou. Os grupos do meio não mostram padrão claro.",
    h2: ["Mudança no reajuste", "Mudança na renovação", "Operadoras"],
    axYear: "Contratos perdidos a cada 100", ci: "Intervalo de 95%", est: "Estimativa",
    say3: "Contratos perdidos a cada 100 por ponto a mais. Um ano sozinho diz pouco: o intervalo é largo. De 2016 a 2024 a estimativa ficou sempre acima de zero, ou seja, perda. 2025 só foi aberto depois de tudo fixado: ficou perto de zero, com o intervalo mais largo de todos, e sozinho não confirma nem desmente o efeito.",
    h4: ["Teste", "O que se espera", "Perdidos a cada 100, por ponto", "Intervalo de 95%"], zero: "zero", neg: "perda",
    tests: { main: "Resultado principal, contrato médio", ops: "Resultado principal, operadora média", feb: "Fevereiro contra março, sem mudança de reajuste",
      out: "Contratos fora do agrupamento", future: "Reajuste do ciclo seguinte, ainda desconhecido", top: "Sem as cinco maiores operadoras", covid: "Sem 2019 e 2020",
      seen: "Só onde o reajuste do registro bate com o declarado", b1: "Contratos de 1 ou 2 vidas", b2: "3 a 5 vidas", b3: "6 a 29 vidas", up: "Quando o reajuste sobe", down: "Quando o reajuste cai", hold: "2025, aberto só no fim", hold0: "2025, fevereiro contra março" },
    say4: "Número negativo quer dizer contratos ganhos. De 2015 a 2024, os três testes que deveriam dar zero deram perto de zero. Em 2025 o teste de fevereiro contra março ficou longe de zero e muito impreciso: mais um motivo para não tirar conclusão desse ano. O efeito é maior para o contrato médio que para a operadora média: cinco operadoras concentram 58% do peso."
  } : {
    loading: "Loading the data...", failed: "The data could not be loaded. Reload the page to try again.",
    tabs: ["Simulate a portfolio", "April against May", "Year by year", "The tests"],
    contracts: "Contracts in the portfolio", premium: "Yearly premium per contract (R$)", points: "Extra points of increase",
    margin: "Margin today (% of premium)", renewal: "Contracts that renew each year (%)", years: "Years counted",
    replace: "Cost of replacing a contract (% of yearly premium)", who: "Measured effect", whos: { contracts: "Average contract", operators: "Average insurer" },
    bad: "Check the numbers: contracts is a whole number, points between 0.1 and 30, renewal between 0 and 100, margin between 0 and 100.",
    read: "Read as: {c} contracts, R$ {p} a year each, {x} extra points.", far: " Careful: above 11 extra points the effect was not measured, and the loss may be much larger.",
    cards: ["Extra contracts lost", "Change in margin", "Worst case for who leaves", "Loss that wipes out the gain"],
    subs: ["at the next renewal; range {a} to {b}", "over {y} year(s); range {a} to {b}", "if the extra contracts lost used nothing of the plan", "contracts per 100, per point; measured: {m}"],
    never: "never", neverSub: "not even losing every contract", line: "Change in margin", low: "Measured range", mid: "Measured effect",
    axLost: "Contracts lost per 100, for each extra point", axGain: "Change in margin (R$ thousand)",
    warn: "The main arithmetic assumes that those who leave cost the same as those who stay; the worst case assumes that those who leave used nothing. Neither sees people leaving a contract that stays, nor the effect of repeated increases. It supports a decision, it does not recommend an increase.",
    axPaid: "Increase paid in May minus increase paid in April (points)", axDy: "Change in renewal (points)", group: "Group of insurers",
    say2: "Each dot gathers insurers and years with a similar change in the increase, with about the same weight in contracts; values are relative to the year's average. The ends show the pattern: where the increase rose most, renewal fell, and where it dropped most, renewal improved. The groups in the middle show no clear pattern.",
    h2: ["Change in the increase", "Change in renewal", "Insurers"],
    axYear: "Contracts lost per 100", ci: "95% interval", est: "Estimate",
    say3: "Contracts lost per 100 for each extra point. One year alone says little: the interval is wide. From 2016 to 2024 the estimate was always above zero, that is, a loss. 2025 was opened only after everything was fixed: it came out near zero, with the widest interval of all, and on its own neither confirms nor refutes the effect.",
    h4: ["Test", "Expected", "Lost per 100, for each point", "95% interval"], zero: "zero", neg: "loss",
    tests: { main: "Main result, average contract", ops: "Main result, average insurer", feb: "February against March, no change in the increase",
      out: "Contracts outside the pool", future: "Increase of the following cycle, not yet known", top: "Without the five largest insurers", covid: "Without 2019 and 2020",
      seen: "Only where the registry matches the declared increase", b1: "Contracts with 1 or 2 lives", b2: "3 to 5 lives", b3: "6 to 29 lives", up: "When the increase goes up", down: "When the increase goes down", hold: "2025, opened only at the end", hold0: "2025, February against March" },
    say4: "A negative number means contracts gained. From 2015 to 2024, the three tests that should give zero gave close to zero. In 2025 the February against March test was far from zero and very imprecise: one more reason to draw no conclusion from that year. The effect is larger for the average contract than for the average insurer: five insurers hold 58% of the weight."
  };

  var D, charts = [];
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) p.appendChild(arguments[i]); return p; }
  function num(x, d) {
    var s = x.toLocaleString(LOC, { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
    return /^-[0.,]+$/.test(s) ? s.slice(1) : s;
  }
  function brl(x) { return (x < 0 ? "-" : "") + "R$ " + num(Math.abs(x)); }
  function fill(s, o) { return s.replace(/\{(\w)\}/g, function (_, k) { return o[k]; }); }
  function clear() { charts.forEach(function (c) { c.destroy(); }); charts = []; }
  function draw(box, config) {
    var c = el("canvas"); box.textContent = ""; box.appendChild(c);
    if (window.Chart) charts.push(new window.Chart(c, config));
  }
  function options(x, y, more) {
    var o = { locale: LOC, responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: "nearest", intersect: false },
      plugins: { legend: { position: "bottom", labels: { boxWidth: 14 } } },
      scales: { x: { title: { display: true, text: x } }, y: { title: { display: true, text: y } } } };
    if (more) more(o);
    return o;
  }
  function table(head, rows) {
    var t = el("table", "hpr-table"), h = el("tr");
    head.forEach(function (x) { h.appendChild(el("th", null, x)); });
    t.appendChild(h);
    rows.forEach(function (r) {
      var tr = el("tr");
      r.forEach(function (x) { tr.appendChild(el("td", null, x)); });
      t.appendChild(tr);
    });
    return t;
  }
  function control(label, input) { return add(el("label", "hpr-ctl"), el("span", null, label), input); }
  function select(opts, value) {
    var s = el("select");
    opts.forEach(function (o) { var e = el("option", null, o[1]); e.value = o[0]; s.appendChild(e); });
    s.value = value; return s;
  }
  function text(value) { var i = el("input"); i.type = "text"; i.inputMode = "decimal"; i.value = value; return i; }
  /* The files hold the change in renewal; the page speaks of contracts lost. */
  function lost(e) { return { b: -e.b, lo: -e.hi, hi: -e.lo }; }
  function range(e, d) { return num(e.lo, d) + (PT ? " a " : " to ") + num(e.hi, d); }

  function simulate(body) {
    var contracts = text(num(1000)), premium = text(num(12000)), points = text("3"), margin = text("10");
    var renewal = text(num(D.sample.renewal, 1)), years = select([1, 2, 3, 4, 5].map(function (y) { return [String(y), String(y)]; }), "3");
    var replace = text("30"), who = select(["contracts", "operators"].map(function (k) { return [k, T.whos[k]]; }), "contracts");
    var note = el("p", "hpr-note"), cards = el("div", "hpr-cards"), box = el("div", "hpr-chart");
    note.setAttribute("aria-live", "polite");
    add(body, add(el("div", "hpr-ctls"), control(T.contracts, contracts), control(T.premium, premium), control(T.points, points),
      control(T.margin, margin), control(T.renewal, renewal), control(T.years, years), control(T.replace, replace), control(T.who, who)),
      note, cards, box, el("p", "hpr-say", T.warn));
    function show() {
      clear(); cards.textContent = ""; box.textContent = "";
      var n = K.number(contracts.value, true), prem = K.number(/^\d{1,3}([.,]\d{3})+$/.test(premium.value.trim()) ? premium.value.replace(/[.,]/g, "") : premium.value);
      var x = K.number(points.value), m = K.number(margin.value), r = K.number(renewal.value), y = Number(years.value), rep = K.number(replace.value);
      if (!(n > 0 && prem > 0 && x >= 0.1 && x <= 30 && m >= 0 && m <= 100 && r > 0 && r <= 100 && rep >= 0 && rep <= 500)) { note.textContent = T.bad; return; }
      note.textContent = fill(T.read, { c: num(n), p: num(prem), x: num(x, x % 1 ? 1 : 0) }) + (x > 11 ? T.far : "");
      var e = D.main[who.value].paid, lost = [Math.max(-e.hi, 0), -e.b, -e.lo];
      function money(l) { return n * prem * K.gain(x, l, m / 100, r / 100, y, rep / 100); }
      function gone(l) { return n * Math.min(r / 100, x * l / 100); }
      var zero = K.breakeven(x, m / 100, r / 100, y, rep / 100);
      var values = [[num(gone(lost[1])), fill(T.subs[0], { a: num(gone(lost[0])), b: num(gone(lost[2])) })],
        [brl(money(lost[1])), fill(T.subs[1], { y: y, a: brl(money(lost[2])), b: brl(money(lost[0])) })],
        [brl(n * prem * K.worst(x, lost[1], m / 100, r / 100, y, rep / 100)), T.subs[2]],
        zero == null ? [T.never, T.neverSub] : [num(zero, 1), fill(T.subs[3], { m: num(lost[1], 2) })]];
      T.cards.forEach(function (name, i) {
        cards.appendChild(add(el("div", "hpr-card"), el("div", "hpr-card-l", name), el("div", "hpr-card-v", values[i][0]), el("div", "hpr-card-s", values[i][1])));
      });
      var cap = 100 * (r / 100) / x, top = Math.min(cap, Math.max(1, 1.25 * (zero == null ? 4 : zero))), pts = [];
      for (var i = 0; i <= 60; i++) pts.push({ x: top * i / 60, y: money(top * i / 60) / 1000 });
      function at(l) { return { x: l, y: money(l) / 1000 }; }
      draw(box, { type: "line", data: { datasets: [
        { label: T.mid, data: [at(lost[1])], borderColor: COL.b, backgroundColor: COL.b, pointRadius: 6, showLine: false },
        { label: T.low, data: [at(lost[0]), at(lost[2])], borderColor: COL.b, backgroundColor: COL.b, borderWidth: 7, pointRadius: 0 },
        { label: T.line, data: pts, borderColor: COL.a, backgroundColor: COL.a, borderWidth: 2, pointRadius: 0 }] },
        options: options(T.axLost, T.axGain, function (o) {
          o.scales.x.type = "linear"; o.scales.x.min = 0; o.scales.x.max = top;
          o.plugins.tooltip = { callbacks: { title: function () { return ""; }, label: function (c) { return num(c.parsed.x, 2) + ": R$ " + num(c.parsed.y) + (PT ? " mil" : " thousand"); } } };
        }) });
    }
    [contracts, premium, points, margin, renewal, replace].forEach(function (i) { i.addEventListener("input", show); });
    [years, who].forEach(function (i) { i.addEventListener("change", show); });
    show();
  }

  function compare(body) {
    var box = el("div", "hpr-chart");
    add(body, box, el("p", "hpr-say", T.say2), table(T.h2, D.groups.map(function (g) { return [num(g.x, 1), num(g.y, 1), String(g.operators)]; })));
    var b = D.main.contracts.paid.b, ends = [D.groups[0].x, D.groups[D.groups.length - 1].x];
    draw(box, { type: "line", data: { datasets: [
      { label: T.group, data: D.groups, borderColor: COL.a, backgroundColor: COL.a, pointRadius: 6, showLine: false },
      { label: T.mid, data: ends.map(function (x) { return { x: x, y: b * x }; }), borderColor: COL.b, backgroundColor: COL.b, borderDash: [6, 4], borderWidth: 2, pointRadius: 0 }] },
      options: options(T.axPaid, T.axDy, function (o) {
        o.scales.x.type = "linear";
        o.plugins.tooltip = { callbacks: { title: function () { return ""; }, label: function (i) { return num(i.parsed.x, 1) + " / " + num(i.parsed.y, 1); } } };
      }) });
  }

  function years(body) {
    var box = el("div", "hpr-chart"), names = Object.keys(D.by_year), rows = names.map(function (y) { return lost(D.by_year[y].paid); });
    names.push("2025"); rows.push(lost(D.holdout.contracts.paid));
    add(body, box, el("p", "hpr-say", T.say3));
    draw(box, { type: "bar", data: { labels: names, datasets: [
      { type: "line", label: T.est, data: rows.map(function (e) { return e.b; }), showLine: false, pointRadius: 5, borderColor: COL.b, backgroundColor: COL.b },
      { label: T.ci, data: rows.map(function (e) { return [e.lo, e.hi]; }), backgroundColor: names.map(function (y) { return y === "2025" ? "rgba(0,120,90,.45)" : "rgba(37,125,224,.4)"; }), barPercentage: 0.35 }] },
      options: options("", T.axYear, function (o) {
        o.interaction = { mode: "index", intersect: false };
        o.plugins.tooltip = { callbacks: { label: function (c) { var e = rows[c.dataIndex]; return c.dataset.label + ": " + (c.datasetIndex ? range(e, 2) : num(e.b, 2)); } } };
      }) });
  }

  function tests(body) {
    var c = D.controls, rows = [["main", 1, D.main.contracts.paid], ["ops", 1, D.main.operators.paid], ["feb", 0, c.february_to_march.contracts.paid],
      ["out", 0, c.contracts_outside_the_pool.contracts.paid], ["future", 0, c.future_increase.contracts.future], ["top", 1, D.without_top5.paid],
      ["covid", 1, D.without_2019_2020.paid], ["seen", 1, D.increase_seen_in_registry.paid], ["b1", 1, D.by_band["1-2"].paid], ["b2", 1, D.by_band["3-5"].paid],
      ["b3", 1, D.by_band["6-29"].paid], ["up", 1, D.up_and_down.contracts.up], ["down", 1, D.up_and_down.contracts.down], ["hold", 1, D.holdout.contracts.paid], ["hold0", 0, D.holdout_control.paid]];
    add(body, table(T.h4, rows.map(function (r) { return [T.tests[r[0]], r[1] ? T.neg : T.zero, num(-r[2].b, 2), range(lost(r[2]), 2)]; })), el("p", "hpr-say", T.say4));
  }

  function start() {
    root.textContent = "";
    var bar = el("div", "hpr-tabs"), body = el("div"), views = [simulate, compare, years, tests];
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
