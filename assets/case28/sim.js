/* Interactive part of the crop-failure case. Plain JavaScript + Chart.js, from data.json
   (python scripts/export_app.py). Calculations that run live are in core.js. */
(function () {
  'use strict';
  var root = document.getElementById('cfx-app');
  if (!root || !window.CFX) return;
  var K = window.CFX;
  var PT = (document.documentElement.lang || '').toLowerCase().indexOf('pt') === 0;
  var LOC = PT ? 'pt-BR' : 'en-US';
  var CROPS = ['soy', 'corn', 'wheat', 'coffee', 'cotton', 'cane'];
  var COL = { clim: '#8a8a8a', official_dressed: '#257de0', official: '#86b6ec', official_raw: '#257de0', last: '#00785a', nmme: '#f47230', weather: '#12a5b5', market: '#f2a600',
    lim: '#ee7fac', analog: '#8c5a2b', econ: '#a0187f', econ_relative: '#cf87bf', bma: '#ec4647' };
  var SHAPE = { last: 'rect', nmme: 'triangle', econ: 'rectRot' };   // colour is never the only cue
  var ORDER = ['official_dressed', 'official', 'official_raw', 'last', 'nmme', 'weather', 'market', 'lim', 'analog', 'econ', 'econ_relative', 'bma'];
  var TILES = { RR: [0, 1], AP: [0, 3], AM: [1, 1], PA: [1, 2], MA: [1, 3], PI: [1, 4], CE: [1, 5], RN: [1, 6], AC: [2, 0], RO: [2, 1], MT: [2, 2],
    TO: [2, 3], BA: [2, 4], PE: [2, 5], PB: [2, 6], MS: [3, 2], GO: [3, 3], DF: [3, 4], SE: [3, 5], AL: [3, 6], SP: [4, 3], MG: [4, 4], ES: [4, 5],
    PR: [5, 3], RJ: [5, 4], SC: [6, 3], RS: [7, 3] };

  var T = PT ? {
    loading: 'Carregando...', failed: 'Não foi possível carregar os dados. Recarregue a página para tentar de novo.',
    tabs: ['Quem sabe primeiro', 'Safra 2026/27', 'Simulador de choque', 'Volte no tempo', 'Vale a pena agir?'],
    months: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
    crop: 'Cultura', cn: { soy: 'Soja', corn: 'Milho', wheat: 'Trigo', coffee: 'Café', cotton: 'Algodão', cane: 'Cana' },
    f: { clim: 'Média histórica', last: 'Safra passada', econ: 'Econometria: choque do El Niño', analog: 'Anos análogos', lim: 'Modelo linear inverso', weather: 'Tempo observado',
      nmme: 'Tempo observado + modelos climáticos', market: 'Preço', official_raw: 'IBGE como publicado', official_dressed: 'IBGE + histórico de erros', official: 'IBGE reestimado por regressão', econ_relative: 'Econometria, índice relativo', bma: 'Combinação ponderada' },
    fc: 'Previsor', sample: 'Safras avaliadas', smp: { common: '2013 a 2025 (com IBGE)', long: '1995 a 2025 (sem IBGE)' },
    measure: 'Nota', ms: { bss: 'Chance de quebra (Brier)', crpss: 'Rendimento inteiro (CRPS)' },
    issue: 'Mês da previsão', ahead: 'Ganho sobre a média histórica', refl: 'Média histórica = 0',
    t1: 'Ganho de cada previsor conforme o mês em que fala', t1b: 'No mês escolhido', h1: ['Previsor', 'Ganho', 'Intervalo de 90%', 'Acerto ao ordenar (AUC)'],
    say1: 'Safra passada = último número oficial da safra que acabou. 1 é previsão perfeita, 0 empata com a média histórica e abaixo de 0 perde dela. Quebra = rendimento mais de 10% abaixo da tendência do estado. Intervalos sorteiam safras inteiras.',
    base: 'Frequência de quebra', ns: 'Estados x safras', yrs: 'safras', hfc: 'Mostrar',
    which: 'Previsão gravada', t2: 'Chance de quebra por estado', none: 'fora da amostra', h2: ['Estado', 'Chance de quebra', 'Rendimento contra a tendência (80%)', 'Tendência (kg/ha)', 'Peso na área'],
    cross: 'Todos os previsores para {s}', lname: { h: 'Safra {y}, emitida em {m}' },
    say2: { early: 'Nos dezembros passados o melhor guia foi a safra passada, que ganhou da média histórica na cana, no algodão e no milho; nenhum método de clima ganhou. Na combinação, a chance do milho sobe até 15 pontos (Piauí), a do algodão e a da cana caem até 18 e a da soja quase não muda. No café todos os previsores já conhecem a safra passada. A estimativa do IBGE para 2027 entra em fevereiro. A econometria do El Niño aqui é extrapolação: pelo índice tradicional, este evento é mais forte que qualquer outro desde 1975; compare com a versão do índice relativo. O previsor de preço falta porque o arquivo de preços terminava em outubro.',
      late: 'Trigo de 2026 já com a estimativa do IBGE de outubro, corrigida pelo histórico de erros. O número definitivo sai em setembro de 2027.' },
    nino: 'Niño 3.4 (°C)', hor: 'Meses depois do choque', resp: 'Resposta do preço', rs: { est: 'Estimada aqui', own: 'Escolher' },
    own: 'Preço sobe, para cada 1% a menos de produção (%)', noise: 'Somar a oscilação normal do preço',
    c3: ['Rendimento do Brasil (mediana)', 'Faixa de 80%', 'Chance de ficar mais de 10% abaixo', 'Preço só pelo choque (mediana)', 'Faixa de 80% do preço'],
    t3: 'Rendimento do Brasil contra a tendência, conforme o Niño 3.4', t3b: 'Variação do preço (faixa de 80% e mediana)', l3: ['Faixa de 80%', 'Mediana', 'Safras passadas', 'Escolhido'],
    b3: ['Só o choque', 'Choque + oscilação normal'], axY: 'Rendimento contra a tendência (%)', axP: 'Variação do preço (%)',
    say3: 'Resposta estimada: {b}% de preço para cada 1% a menos de produção nacional, {h} mês(es) depois (erro padrão {s}). A faixa inclui zero: com a estimativa do IBGE como notícia, os dados não provam que o preço mundial reage. É uma resposta média de seis produtos; cultura por cultura os sinais discordam. Hipótese do simulador: todo o choque chega como notícia de uma vez. Niño 3.4 é a média de novembro a janeiro; no trigo, de julho a setembro.',
    say3own: 'Resposta escolhida por você, sem erro estatístico. Serve para cenário, não é resultado do estudo.',
    state: 'Estado', year: 'Safra', upto: 'Informação até', reveal: 'Mostrar o que aconteceu', axPf: 'Chance de quebra (%)',
    t4: 'O que cada previsor dizia, mês a mês', c4: ['Chance de quebra, IBGE + erros', 'Chance de quebra, média histórica', 'Aconteceu'], failed4: 'quebra', ok4: 'sem quebra', hidden: 'escondido', nodata: 'ainda não divulgado',
    say4: 'Cada ponto usa só o que estava publicado no dia 20 daquele mês, com modelos treinados até duas safras antes.',
    h4: ['Previsor', 'Chance de quebra', 'Rendimento contra a tendência (80%)'],
    ratio: 'Custo de se proteger / perda evitada', t5: 'Valor econômico conforme a relação custo/perda', axV: 'Valor relativo', axA: 'Custo / perda', t5b: 'Na safra gravada',
    c5: ['Melhor regra fixa', 'Melhor previsor'], always: 'sempre se proteger', never: 'nunca se proteger', h5: ['Previsor', 'Valor relativo'],
    h5b: ['Estado', 'Chance de quebra', 'Decisão', 'Custo esperado seguindo', 'Sempre', 'Nunca'], act: 'proteger', noact: 'não proteger',
    say5: 'Valor 1 é ter previsão perfeita; 0 é a melhor regra fixa da cultura (sempre ou nunca se proteger); negativo é pior que não ter previsão. Avaliado em 2013 a 2025, poucas safras: diferenças pequenas são ruído.',
    say5b: 'Custos em % da perda que a proteção evitaria. Não é recomendação de investimento.'
  } : {
    loading: 'Loading...', failed: 'Could not load the data. Reload the page to try again.',
    tabs: ['Who knows first', 'The 2026/27 harvest', 'Shock simulator', 'Go back in time', 'Is acting worth it?'],
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    crop: 'Crop', cn: { soy: 'Soybeans', corn: 'Corn', wheat: 'Wheat', coffee: 'Coffee', cotton: 'Cotton', cane: 'Sugarcane' },
    f: { clim: 'Historical average', last: 'Last harvest', econ: 'Econometrics: El Niño shock', analog: 'Analog years', lim: 'Linear inverse model', weather: 'Observed weather',
      nmme: 'Observed weather + climate models', market: 'Price', official_raw: 'IBGE as published', official_dressed: 'IBGE + its past errors', official: 'IBGE re-estimated by regression', econ_relative: 'Econometrics, relative index', bma: 'Weighted combination' },
    fc: 'Forecaster', sample: 'Harvests scored', smp: { common: '2013 to 2025 (with IBGE)', long: '1995 to 2025 (without IBGE)' },
    measure: 'Score', ms: { bss: 'Chance of failure (Brier)', crpss: 'Whole yield (CRPS)' },
    issue: 'Month of the forecast', ahead: 'Gain over the historical average', refl: 'Historical average = 0',
    t1: 'Gain of each forecaster by the month in which it speaks', t1b: 'In the chosen month', h1: ['Forecaster', 'Gain', '90% interval', 'Ranking accuracy (AUC)'],
    say1: 'Last harvest = latest official number for the harvest just finished. 1 is a perfect forecast, 0 ties with the historical average and below 0 loses to it. Failure = yield more than 10% below the state trend. Intervals resample whole harvests.',
    base: 'How often yields fail', ns: 'States x harvests', yrs: 'harvests', hfc: 'Show',
    which: 'Recorded forecast', t2: 'Chance of failure by state', none: 'not in the sample', h2: ['State', 'Chance of failure', 'Yield against trend (80%)', 'Trend (kg/ha)', 'Share of area'],
    cross: 'All forecasters for {s}', lname: { h: '{y} harvest, issued in {m}' },
    say2: { early: 'In past Decembers the best guide was last harvest, which beat the historical average in sugarcane, cotton and corn; no climate method did. In the combination, the odds for corn rise by up to 15 points (Piauí), those for cotton and sugarcane fall by up to 18 and those for soybeans barely move. In coffee every forecaster already knows the last harvest. The IBGE estimate for 2027 joins in February. The El Niño econometrics extrapolates here: on the traditional index this event is stronger than any since 1975; compare it with the relative-index version. The price forecaster is missing because the price file ended in October.',
      late: 'Wheat 2026 already carries the October IBGE estimate, corrected by its history of errors. The final number comes out in September 2027.' },
    nino: 'Niño 3.4 (°C)', hor: 'Months after the shock', resp: 'Price response', rs: { est: 'Estimated here', own: 'Choose' },
    own: 'Price rise for each 1% of output lost (%)', noise: 'Add the usual price movement',
    c3: ['Brazil yield (median)', '80% range', 'Chance of more than 10% below trend', 'Price from the shock alone (median)', '80% range of the price'],
    t3: 'Brazil yield against trend, by Niño 3.4', t3b: 'Price change (80% range and median)', l3: ['80% range', 'Median', 'Past harvests', 'Chosen'],
    b3: ['Shock alone', 'Shock + usual movement'], axY: 'Yield against trend (%)', axP: 'Price change (%)',
    say3: 'Estimated response: {b}% of price for each 1% of national output lost, {h} month(s) later (standard error {s}). The range includes zero: with the IBGE estimate as the news, the data do not prove that world prices react. It is one average answer for six commodities; crop by crop the signs disagree. Assumption of the simulator: the whole shock arrives as news at once. Niño 3.4 is the mean of November to January; for wheat, of July to September.',
    say3own: 'Response chosen by you, with no statistical error. Useful as a scenario; it is not a result of the study.',
    state: 'State', year: 'Harvest', upto: 'Information up to', reveal: 'Show what happened', axPf: 'Chance of failure (%)',
    t4: 'What each forecaster said, month by month', c4: ['Chance of failure, IBGE + errors', 'Chance of failure, historical average', 'What happened'], failed4: 'failure', ok4: 'no failure', hidden: 'hidden', nodata: 'not published yet',
    say4: 'Each point uses only what was published on the 20th of that month, with models trained up to two harvests earlier.',
    h4: ['Forecaster', 'Chance of failure', 'Yield against trend (80%)'],
    ratio: 'Cost of protection / loss avoided', t5: 'Economic value by cost/loss ratio', axV: 'Relative value', axA: 'Cost / loss', t5b: 'In the recorded forecast',
    c5: ['Best fixed rule', 'Best forecaster'], always: 'always protect', never: 'never protect', h5: ['Forecaster', 'Relative value'],
    h5b: ['State', 'Chance of failure', 'Decision', 'Expected cost following it', 'Always', 'Never'], act: 'protect', noact: 'do not protect',
    say5: 'Value 1 is a perfect forecast; 0 is the best fixed rule for the crop (always or never protect); negative is worse than having no forecast. Scored on 2013 to 2025, few harvests: small differences are noise.',
    say5b: 'Costs in % of the loss that protection would avoid. Not investment advice.'
  };

  function nf(x, d) { if (x === null || x === undefined || !isFinite(x)) return '–'; var r = Number(Number(x).toFixed(d)) || 0; return r.toLocaleString(LOC, { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function pct(x, d) { return x === null || x === undefined ? '–' : nf(100 * x, d || 0) + '%'; }
  function sgn(x, d) { return (x > 0 ? '+' : '') + pct(x, d); }
  function rng(a, b) { return sgn(a) + (PT ? ' a ' : ' to ') + sgn(b); }
  function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (_, k) { return o[k]; }); }
  function mon(m) { return T.months[((m - 1) % 12 + 12) % 12]; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  function cards(list) {
    var w = el('div', 'cfx-cards');
    list.forEach(function (c) { w.appendChild(el('div', 'cfx-card', '<div class="cfx-card-l">' + c[0] + '</div><div class="cfx-card-v">' + c[1] + '</div>' + (c[2] ? '<div class="cfx-card-s">' + c[2] + '</div>' : ''))); });
    return w;
  }
  function table(head, rows, sel) {
    var h = '<thead><tr>' + head.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>';
    rows.forEach(function (r, i) { h += '<tr' + (sel === i ? ' class="sel"' : '') + '>' + r.map(function (x) { return '<td>' + x + '</td>'; }).join('') + '</tr>'; });
    return el('table', 'cfx-table', h + '</tbody>');
  }
  function h4(s) { return el('h4', null, s); }
  function say(s) { return el('p', 'cfx-say', s); }
  function key(f) { return '<i style="background:' + COL[f] + (f === 'official_raw' ? ';opacity:.45' : '') + '"></i>' + T.f[f]; }
  function select(label, opts, val, on) {
    var w = el('label', 'cfx-ctl', '<span>' + label + '</span>'), s = el('select');
    opts.forEach(function (o) { var op = el('option', null, o[1]); op.value = o[0]; if (String(o[0]) === String(val)) op.selected = true; s.appendChild(op); });
    s.addEventListener('change', function () { on(s.value); });
    w.appendChild(s); return w;
  }
  function slider(label, min, max, step, val, fmt, on) {
    var w = el('label', 'cfx-ctl'), sp = el('span', null, label + ': ' + fmt(val)), i = el('input');
    i.type = 'range'; i.min = min; i.max = max; i.step = step; i.value = val;
    i.addEventListener('input', function () { sp.textContent = label + ': ' + fmt(+i.value); on(+i.value); });
    w.appendChild(sp); w.appendChild(i); return w;
  }
  function check(label, val, on) {
    var w = el('label', 'cfx-check'), i = el('input');
    i.type = 'checkbox'; i.checked = val;
    i.addEventListener('change', function () { on(i.checked); });
    w.appendChild(i); w.appendChild(el('span', null, label)); return w;
  }
  var charts = [];
  function chart(parent, cfg) {
    var box = el('div', 'cfx-chart'), cv = el('canvas');
    box.appendChild(cv); parent.appendChild(box);
    var o = cfg.options || {};
    cfg.options = Object.assign({ responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: 'index', intersect: false } }, o,
      { plugins: Object.assign({ legend: { labels: { boxWidth: 14, font: { size: 11 } } } }, o.plugins || {}) });
    var c = new Chart(cv, cfg); charts.push(c); return c;
  }
  function wipe(out) {
    charts = charts.filter(function (c) { if (out.contains(c.canvas)) { c.destroy(); return false; } return true; });
    out.innerHTML = '';
  }
  function ax(text, extra) { return Object.assign({ title: { display: true, text: text }, grid: { color: 'rgba(127,127,127,.15)' } }, extra || {}); }
  function line(f, data) {
    return { label: T.f[f], data: data, borderColor: COL[f], backgroundColor: COL[f], borderWidth: f === 'official_dressed' ? 3 : 2, pointRadius: SHAPE[f] ? 4 : 3, pointHoverRadius: 6, pointStyle: SHAPE[f] || 'circle',
      borderDash: f === 'official_raw' ? [5, 4] : f === 'clim' ? [2, 3] : [], spanGaps: false };
  }
  function toggles(list, on, redraw) {
    var w = el('div', 'cfx-toggles', '<b>' + T.hfc + '</b>');
    list.forEach(function (f) { w.appendChild(check(key(f), on[f], function (v) { on[f] = v; redraw(); })); });
    return w;
  }
  var START = { official_dressed: true, official: false, official_raw: true, last: true, nmme: true, weather: false, market: false, lim: false, analog: false, econ: true, bma: false };
  function cropSelect(s, redo) { return select(T.crop, CROPS.map(function (c) { return [c, T.cn[c]]; }), s.c, function (v) { s.c = v; redo(); }); }

  if (window.Chart) Chart.defaults.locale = LOC;
  var D, body, tabBar, current = 0;

  function tabRace(p) {
    var s = { c: 'soy', smp: 'common', ms: 'bss', m: 2, on: Object.assign({}, START) }, ctl = el('div', 'cfx-ctls'), tg = el('div'), out = el('div');
    p.appendChild(ctl); p.appendChild(tg); p.appendChild(out); p.appendChild(say(T.say1));
    function ms() { return D.race[s.smp][s.c].nmme.map(function (r) { return r[0]; }); }
    function controls() {
      var M = ms();
      if (M.indexOf(s.m) < 0) s.m = M[Math.floor(M.length / 2)];
      ctl.innerHTML = '';
      ctl.appendChild(cropSelect(s, controls));
      ctl.appendChild(select(T.sample, [['common', T.smp.common], ['long', T.smp.long]], s.smp, function (v) { s.smp = v; controls(); }));
      ctl.appendChild(select(T.measure, [['bss', T.ms.bss], ['crpss', T.ms.crpss]], s.ms, function (v) { s.ms = v; draw(); }));
      ctl.appendChild(slider(T.issue, 0, M.length - 1, 1, M.indexOf(s.m), function (i) { return mon(M[i]); }, function (i) { s.m = M[i]; draw(); }));
      tg.innerHTML = '';
      tg.appendChild(toggles(ORDER.filter(function (f) { return D.race[s.smp][s.c][f]; }), s.on, draw));
      draw();
    }
    function draw() {
      wipe(out);
      var R = D.race[s.smp][s.c], M = ms(), j = s.ms === 'bss' ? 1 : 5, fs = ORDER.filter(function (f) { return R[f] && s.on[f]; });
      var any = R.nmme.filter(function (r) { return r[0] === s.m; })[0];
      out.appendChild(h4(T.t1));
      var low = 0;
      var sets = fs.map(function (f) {
        var by = {}; R[f].forEach(function (r) { by[r[0]] = r[j]; low = Math.min(low, r[j]); });
        return line(f, M.map(function (m) { return by[m] === undefined ? null : by[m]; }));
      });
      sets.push({ label: T.refl, data: M.map(function () { return 0; }), borderColor: COL.clim, backgroundColor: COL.clim, borderWidth: 2, borderDash: [2, 3], pointRadius: 0 });
      chart(out, { type: 'line', data: { labels: M.map(mon), datasets: sets }, options: { scales: { x: ax(T.issue), y: ax(T.ahead, { min: Math.max(-0.6, Math.floor(low * 10) / 10), suggestedMax: 0.7 }) } } });
      out.appendChild(h4(T.t1b + ': ' + mon(s.m)));
      var rows = ORDER.filter(function (f) { return R[f]; }).map(function (f) { return [f, R[f].filter(function (r) { return r[0] === s.m; })[0]]; }).filter(function (r) { return r[1]; });
      rows.sort(function (a, b) { return b[1][j] - a[1][j]; });
      out.appendChild(table(T.h1, rows.map(function (r) { return [key(r[0]), nf(r[1][j], 2), nf(r[1][j + 1], 2) + (PT ? ' a ' : ' to ') + nf(r[1][j + 2], 2), nf(r[1][4], 2)]; })));
      out.appendChild(el('p', 'cfx-note', T.ns + ': ' + any[8] + ' (' + any[9] + ' ' + T.yrs + ')'));
    }
    controls();
  }

  function shade(p) {           // one hue, light to dark
    var t = Math.max(0, Math.min(1, p / 0.7)), a = [255, 241, 230], b = [140, 45, 4];
    return 'rgb(' + a.map(function (x, i) { return Math.round(x + t * (b[i] - x)); }).join(',') + ')';
  }

  function tabLive(p) {
    var s = { i: 0, c: 'soy', f: 'clim', uf: null }, ctl = el('div', 'cfx-ctls'), out = el('div');
    p.appendChild(ctl); p.appendChild(out);
    function L() { return D.live[s.i]; }
    function controls() {
      var rows = L().rows, cs = CROPS.filter(function (c) { return rows.some(function (r) { return r[0] === c; }); });
      if (cs.indexOf(s.c) < 0) s.c = cs[0];
      var fs = ORDER.concat(['clim']).filter(function (f) { return f !== 'official_raw' && rows.some(function (r) { return r[0] === s.c && r[2] === f; }); });
      if (fs.indexOf(s.f) < 0 || s.fresh !== s.i) { s.f = fs[0] === 'official_dressed' ? fs[0] : 'bma'; s.fresh = s.i; }
      ctl.innerHTML = '';
      ctl.appendChild(select(T.which, D.live.map(function (l, i) { return [i, fill(T.lname.h, { y: l.year, m: mon(l.m) + (l.m > 0 ? ' ' + l.year : ' ' + (l.year - 1)) })]; }), s.i, function (v) { s.i = +v; controls(); }));
      ctl.appendChild(select(T.crop, cs.map(function (c) { return [c, T.cn[c]]; }), s.c, function (v) { s.c = v; s.uf = null; controls(); }));
      ctl.appendChild(select(T.fc, fs.map(function (f) { return [f, T.f[f]]; }), s.f, function (v) { s.f = v; draw(); }));
      draw();
    }
    function draw() {
      wipe(out);
      var rows = L().rows.filter(function (r) { return r[0] === s.c && r[2] === s.f; }).sort(function (a, b) { return b[3] - a[3]; });
      var by = {}; rows.forEach(function (r) { by[r[1]] = r; });
      if (!by[s.uf]) s.uf = rows[0][1];
      out.appendChild(h4(T.t2));
      var wrap = el('div', 'cfx-split'), map = el('div', 'cfx-map'), side = el('div');
      Object.keys(TILES).forEach(function (uf) {
        var r = by[uf], b = el('button', 'cfx-tile' + (r ? '' : ' off') + (uf === s.uf ? ' sel' : ''), '<b>' + uf + '</b>' + (r ? '<span>' + pct(r[3]) + '</span>' : ''));
        b.type = 'button'; b.style.gridRow = TILES[uf][0] + 1; b.style.gridColumn = TILES[uf][1] + 1;
        b.title = uf + ': ' + (r ? pct(r[3]) + ' (' + rng(r[4], r[6]) + ')' : T.none);
        if (r) { b.style.background = shade(r[3]); b.style.color = r[3] > 0.38 ? '#fff' : '#191919'; b.addEventListener('click', function () { s.uf = uf; draw(); }); } else b.disabled = true;
        map.appendChild(b);
      });
      wrap.appendChild(map);
      side.appendChild(h4(fill(T.cross, { s: s.uf })));
      var all = L().rows.filter(function (r) { return r[0] === s.c && r[1] === s.uf; });
      side.appendChild(table(T.h4, ORDER.concat(['clim']).map(function (f) { return all.filter(function (r) { return r[2] === f; })[0]; }).filter(Boolean).map(function (r) { return [key(r[2]), pct(r[3]), rng(r[4], r[6])]; })));
      wrap.appendChild(side); out.appendChild(wrap);
      out.appendChild(table(T.h2, rows.map(function (r) { return [r[1], pct(r[3]), rng(r[4], r[6]), nf(r[8], 0), pct(r[7])]; })));
      out.appendChild(say(L().m > 1 ? T.say2.late : T.say2.early));
    }
    controls();
  }

  function tabShock(p) {
    var S = D.shock, s = { c: 'corn', x: 2.5, h: 3, mode: 'est', own: 1, noise: true }, ctl = el('div', 'cfx-ctls'), out = el('div');
    var TAU = S.enso.q.soy[0].map(function (_, j) { return 0.01 + 0.07 * j; });
    p.appendChild(ctl); p.appendChild(out);
    function controls() {
      ctl.innerHTML = '';
      ctl.appendChild(cropSelect(s, draw));
      ctl.appendChild(slider(T.nino, -2.5, 3, 0.1, s.x, function (v) { return nf(v, 1); }, function (v) { s.x = v; draw(); }));
      ctl.appendChild(select(T.hor, [[1, '1'], [3, '3'], [6, '6']], s.h, function (v) { s.h = +v; draw(); }));
      ctl.appendChild(select(T.resp, [['est', T.rs.est], ['own', T.rs.own]], s.mode, function (v) { s.mode = v; controls(); }));
      if (s.mode === 'own') ctl.appendChild(slider(T.own, 0, 5, 0.1, s.own, function (v) { return nf(v, 1); }, function (v) { s.own = v; draw(); }));
      ctl.appendChild(check(T.noise, s.noise, function (v) { s.noise = v; draw(); }));
      draw();
    }
    function draw() {
      wipe(out);
      var g = S.enso.grid, Q = S.enso.q[s.c], y = K.yieldAt(g, Q, s.x), r = S.pooled.filter(function (d) { return d.h === s.h; })[0];
      var b = s.mode === 'est' ? r.b : s.own, se = s.mode === 'est' ? r.se : 0;
      var bare = K.priceDraws(y, b, se, null), full = K.priceDraws(y, b, se, S.spread[s.h][s.c]), show = s.noise ? full : bare;
      out.appendChild(cards([[T.c3[0], sgn(K.quantileAt(TAU, y, 0.5), 1)], [T.c3[1], rng(K.quantileAt(TAU, y, 0.1), K.quantileAt(TAU, y, 0.9))], [T.c3[2], pct(K.cdfAt(TAU, y, -0.1))],
        [T.c3[3], sgn(K.pick(bare, 0.5), 1)], [T.c3[4], rng(K.pick(show, 0.1), K.pick(show, 0.9)), s.noise ? T.b3[1] : T.b3[0]]]));
      out.appendChild(h4(T.t3 + ': ' + T.cn[s.c]));
      function q(v) { return g.map(function (x, i) { return { x: x, y: 100 * K.quantileAt(TAU, Q[i], v) }; }); }
      chart(out, { type: 'line', data: { datasets: [
        { label: T.l3[0], data: q(0.9), borderWidth: 0, pointRadius: 0, backgroundColor: 'rgba(37,125,224,.16)', fill: '+1' },
        { label: '', data: q(0.1), borderWidth: 0, pointRadius: 0, fill: false },
        { label: T.l3[1], data: q(0.5), borderColor: '#257de0', backgroundColor: '#257de0', borderWidth: 2, pointRadius: 0 },
        { label: T.l3[2], type: 'scatter', data: S.enso.points[s.c].map(function (d) { return { x: d[1], y: 100 * d[2], yr: d[0] }; }), backgroundColor: '#666', pointRadius: 4, pointHoverRadius: 6 },
        { label: T.l3[3], data: [{ x: s.x, y: 100 * K.quantileAt(TAU, y, 0.1) }, { x: s.x, y: 100 * K.quantileAt(TAU, y, 0.9) }], borderColor: '#ec4647', backgroundColor: '#ec4647', borderWidth: 2, pointRadius: 0 }] },
        options: { interaction: { mode: 'nearest', intersect: true }, scales: { x: ax(T.nino, { type: 'linear', min: -2.5, max: 3 }), y: ax(T.axY) },
          plugins: { legend: { labels: { boxWidth: 14, font: { size: 11 }, filter: function (i) { return i.text; } } },
            tooltip: { callbacks: { label: function (c) { return (c.raw.yr ? c.raw.yr + ': ' : '') + nf(c.raw.y, 1) + '%'; }, title: function (i) { return 'Niño 3.4 ' + nf(i[0].raw.x, 1); } } } } } });
      out.appendChild(h4(T.t3b));
      var two = [bare, full];
      chart(out, { type: 'bar', data: { labels: T.b3, datasets: [
        { label: T.l3[0], data: two.map(function (d) { return [100 * K.pick(d, 0.1), 100 * K.pick(d, 0.9)]; }), backgroundColor: 'rgba(37,125,224,.35)', borderRadius: 4, borderSkipped: false, maxBarThickness: 34 },
        { label: T.l3[1], type: 'scatter', data: two.map(function (d, i) { return { x: 100 * K.pick(d, 0.5), y: i }; }), backgroundColor: '#257de0', pointRadius: 6 }] },
        options: { indexAxis: 'y', interaction: { mode: 'nearest', intersect: true }, scales: { x: ax(T.axP), y: { grid: { display: false } } },
          plugins: { tooltip: { callbacks: { label: function (c) { return Array.isArray(c.raw) ? nf(c.raw[0], 0) + '% / ' + nf(c.raw[1], 0) + '%' : nf(c.raw.x, 1) + '%'; } } } } } });
      out.appendChild(say(s.mode === 'est' ? fill(T.say3, { b: nf(r.b, 2), s: nf(r.se, 2), h: s.h }) : T.say3own));
    }
    controls();
  }

  function tabPast(p) {
    var s = { c: 'corn', uf: 'MS', y: 2024, i: 3, show: false, on: Object.assign({}, START) }, ctl = el('div', 'cfx-ctls'), tg = el('div'), out = el('div');
    p.appendChild(ctl); p.appendChild(tg); p.appendChild(out); p.appendChild(say(T.say4));
    function controls() {
      var C = D.past[s.c], ufs = Object.keys(C).sort();
      if (!C[s.uf]) s.uf = ufs[0];
      var e = C[s.uf], ys = [];
      for (var k = 0; k < e.n; k++) if (e.y[k] !== null) ys.push(e.y0 + k);
      if (ys.indexOf(s.y) < 0) s.y = ys[ys.length - 1];
      s.i = Math.min(s.i, e.m.length - 1);
      ctl.innerHTML = '';
      ctl.appendChild(cropSelect(s, controls));
      ctl.appendChild(select(T.state, ufs.map(function (u) { return [u, u]; }), s.uf, function (v) { s.uf = v; controls(); }));
      ctl.appendChild(select(T.year, ys.slice().reverse().map(function (y) { return [y, y]; }), s.y, function (v) { s.y = +v; draw(); }));
      ctl.appendChild(slider(T.upto, 0, e.m.length - 1, 1, s.i, function (i) { return mon(e.m[i]); }, function (i) { s.i = i; draw(); }));
      ctl.appendChild(check(T.reveal, s.show, function (v) { s.show = v; draw(); }));
      tg.innerHTML = ''; tg.appendChild(toggles(ORDER, s.on, draw));
      draw();
    }
    function get(e, f, q, i) {
      var a = e.f[f]; if (!a) return null;
      var k = (s.y - e.y0) * e.m.length + i;
      return q ? K.decodeYield(a[q], k) : K.decode(a[0], k);
    }
    function draw() {
      wipe(out);
      var e = D.past[s.c][s.uf], y = e.y[s.y - e.y0], o = get(e, 'official_dressed', 0, s.i);
      out.appendChild(cards([[T.c4[0], o === null ? T.nodata : pct(o)], [T.c4[1], pct(get(e, 'clim', 0, s.i))],
        [T.c4[2], s.show ? sgn(y) : T.hidden, s.show ? (y < -0.1 ? T.failed4 : T.ok4) : '']]));
      out.appendChild(h4(T.t4 + ': ' + T.cn[s.c] + ', ' + s.uf + ', ' + s.y));
      var fs = ORDER.filter(function (f) { return s.on[f] && e.f[f]; }).concat(['clim']);
      chart(out, { type: 'line', data: { labels: e.m.map(mon), datasets: fs.map(function (f) {
        return line(f, e.m.map(function (_, i) { var v = i <= s.i ? get(e, f, 0, i) : null; return v === null ? null : 100 * v; })); }) },
        options: { scales: { x: ax(T.issue), y: ax(T.axPf, { min: 0, max: 100 }) } } });
      out.appendChild(table(T.h4, ORDER.concat(['clim']).filter(function (f) { return get(e, f, 0, s.i) !== null; }).map(function (f) {
        return [key(f), pct(get(e, f, 0, s.i)), f === 'official_raw' ? sgn(get(e, f, 2, s.i)) : rng(get(e, f, 1, s.i), get(e, f, 3, s.i))]; })));
    }
    controls();
  }

  function tabValue(p) {
    var V = D.value, s = { c: 'soy', m: 3, a: 0.3, on: Object.assign({}, START, { econ: false }) }, ctl = el('div', 'cfx-ctls'), tg = el('div'), out = el('div');
    p.appendChild(ctl); p.appendChild(tg); p.appendChild(out);
    function controls() {
      var M = Object.keys(V.v[s.c]).map(Number).sort(function (a, b) { return a - b; });
      if (M.indexOf(s.m) < 0) s.m = M[Math.floor(M.length / 2)];
      ctl.innerHTML = '';
      ctl.appendChild(cropSelect(s, controls));
      ctl.appendChild(slider(T.issue, 0, M.length - 1, 1, M.indexOf(s.m), function (i) { return mon(M[i]); }, function (i) { s.m = M[i]; draw(); }));
      ctl.appendChild(slider(T.ratio, 0.05, 0.95, 0.05, s.a, function (v) { return nf(v, 2); }, function (v) { s.a = v; draw(); }));
      tg.innerHTML = ''; tg.appendChild(toggles(ORDER, s.on, draw));
      draw();
    }
    function draw() {
      wipe(out);
      var R = V.v[s.c][String(s.m)], k = Math.round((s.a - 0.05) / 0.05), fs = ORDER.filter(function (f) { return R[f] && s.on[f]; });
      out.appendChild(h4(T.t5 + ': ' + T.cn[s.c] + ', ' + mon(s.m)));
      chart(out, { type: 'line', data: { labels: V.alpha.map(function (a) { return nf(a, 2); }), datasets: fs.map(function (f) { return line(f, R[f].map(function (v) { return Math.max(v, -0.5); })); }).concat([
        { label: '0', data: V.alpha.map(function () { return 0; }), borderColor: COL.clim, backgroundColor: COL.clim, borderDash: [2, 3], borderWidth: 2, pointRadius: 0 }]) },
        options: { scales: { x: ax(T.axA), y: ax(T.axV, { min: -0.5, max: 1 }) } } });
      var rows = ORDER.concat(['clim']).filter(function (f) { return R[f]; }).map(function (f) { return [f, R[f][k]]; }).sort(function (a, b) { return b[1] - a[1]; });
      out.appendChild(table(T.h5, rows.map(function (r) { return [key(r[0]), nf(r[1], 2)]; })));
      out.appendChild(say(T.say5));
      var L = D.live.filter(function (l) { return l.rows.some(function (r) { return r[0] === s.c; }); })[0];
      if (!L) return;
      var f = L.rows.some(function (r) { return r[0] === s.c && r[2] === 'official_dressed'; }) ? 'official_dressed' : 'bma';
      out.appendChild(h4(T.t5b + ': ' + T.cn[s.c] + ' ' + L.year + ', ' + T.f[f]));
      out.appendChild(table(T.h5b, L.rows.filter(function (r) { return r[0] === s.c && r[2] === f; }).sort(function (a, b) { return b[3] - a[3]; }).map(function (r) {
        var d = K.decide(r[3], s.a, 1);
        return [r[1], pct(r[3]), d.act ? T.act : T.noact, pct(d.follow), pct(d.always), pct(d.never)]; })));
      out.appendChild(say(T.say5b));
    }
    controls();
  }

  var TABS = [tabRace, tabLive, tabShock, tabPast, tabValue];
  function open(i) {
    current = i;
    charts.forEach(function (c) { c.destroy(); }); charts = [];
    [].forEach.call(tabBar.children, function (b, j) { b.className = j === i ? 'on' : ''; b.setAttribute('aria-selected', j === i); });
    body.innerHTML = '';
    TABS[i](body);
  }
  root.innerHTML = '<p class="cfx-note">' + T.loading + '</p>';
  fetch(root.getAttribute('data-src')).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
    D = d; root.innerHTML = '';
    tabBar = el('div', 'cfx-tabs'); tabBar.setAttribute('role', 'tablist');
    T.tabs.forEach(function (t, i) { var b = el('button', null, t); b.type = 'button'; b.setAttribute('role', 'tab'); b.addEventListener('click', function () { open(i); }); tabBar.appendChild(b); });
    body = el('div'); root.appendChild(tabBar); root.appendChild(body); open(0);
  }).catch(function (e) { root.innerHTML = '<p class="cfx-note">' + T.failed + '</p>'; if (window.console) console.error(e); });
})();
