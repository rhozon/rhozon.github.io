/* Interactive part of the grain prices and basis case. Plain JavaScript + Chart.js, from data.json
   (python -m gbx.cli all; results/site.json). Calculations in core.js, checked against Python in CI. */
(function () {
  'use strict';
  var root = document.getElementById('gbf-app');
  if (!root || !window.GBX) return;
  var C = window.GBX;
  var PT = (document.documentElement.lang || '').toLowerCase().indexOf('pt') === 0;
  var LOC = PT ? 'pt-BR' : 'en-US';
  var COL = ['#0f766e', '#b45309', '#6d28d9', '#475569', '#be123c', '#0369a1'];
  var T = PT ? {
    tabs: ['Praças e basis', 'Previsão', 'Integração entre praças', 'Vender ou armazenar', 'Forecast audit'],
    loading: 'Carregando...',
    product: 'Produto', prods: {corn: 'Milho', soy: 'Soja'}, region: 'Praça (núcleo regional)', measure: 'Série',
    meas: {price: 'Preço (R$ por saca, nominal)', spatial: 'Basis contra Ponta Grossa (R$ por saca)', export: 'Basis contra a paridade de exportação (R$ por saca)'},
    month: 'Mês', rs: 'R$ por saca de 60 kg', hub: 'Ponta Grossa (polo)', parity: 'Paridade de exportação (Banco Mundial x PTAX)',
    profT: 'Basis por mês do ano, 2015-2025: mediana e faixa entre o 1º e o 3º quartil', profS: 'Contra Ponta Grossa', profE: 'Contra a paridade',
    qT: 'Qualidade da série semanal', qH: ['Semanas com cotação', 'Maior buraco (semanas)', 'Semanas com preço igual à anterior', 'Saltos acima de 15%'],
    model: 'Modelo', models: {naive: 'Ingênuo (último preço)', carry: 'Carregamento sazonal', ets: 'ETS', arima: 'ARIMA', lgbm: 'LightGBM global', hist: 'Média de 5 anos', hist_corr: 'Média de 5 anos corrigida', hier_corr: 'Hierárquico corrigido'},
    origin: 'Origem da previsão', actual: 'Preço observado', fc: 'Previsão', band: 'Faixa de 80% (conformal)', weeks: 'Semana',
    h: 'Horizonte (semanas)', metT: 'Backtest de preço, origens de 2015 a 2025, todas as 19 praças', metH: ['Modelo', 'Erro médio (R$/saca)', 'Erro contra o ingênuo', 'Praças em que ganha do ingênuo', 'DM (p)', 'Cobertura 80% (conformal)', 'Cobertura 80% (do modelo)', 'Cobertura 95% (conformal)'],
    basT: 'Backtest do basis', kind: 'Basis', kinds: {spatial: 'contra Ponta Grossa', export: 'contra a paridade de exportação'},
    basH: ['Modelo', 'Erro médio (R$/saca)', 'Erro contra o ingênuo', 'Praças em que ganha do ingênuo', 'DM (p)'],
    fanNote: 'Os pontos são as previsões feitas na origem para 1, 4, 8 e 12 semanas; a faixa vem dos erros já realizados nas 104 semanas anteriores, do mesmo modelo e horizonte. Cada modelo só viu dados até a origem.',
    intT: 'Faixa de não arbitragem e velocidade de ajuste contra Ponta Grossa, 2003-2025', intH: ['Praça', 'Faixa (% do preço)', 'Faixa (R$/saca, preço médio de 2025)', 'Semanas fora da faixa', 'Meia-vida fora (semanas)', 'Meia-vida dentro (semanas)', 'Meia-vida linear (semanas)', 'Linearidade (p, bootstrap)', 'Johansen (traço / crítico 5%)'],
    intAx: 'Faixa de não arbitragem (% do preço)', intNote: 'Modelo de limiar de Balke e Fomby no resíduo de Engle-Granger: dentro da faixa o desvio pode durar porque o frete não compensa; fora, ele se fecha. Valor-p pelo teste de linearidade com 199 réplicas de bootstrap. Todas as praças são cointegradas com Ponta Grossa pelo teste de Johansen.',
    allR: 'Todas as praças (média)', storage: 'Armazenagem (R$ por saca por mês)', useSelic: 'Juros: Selic do mês da colheita',
    rules: {parts: 'Vender em 7 parcelas', forecast: 'Armazenar guiado pela previsão', hindsight: 'Melhor data (olhando para trás)'},
    decT: 'Ganho sobre vender tudo na colheita, por safra (R$ por saca, líquido de armazenagem e juros)', year: 'Safra',
    decC: ['Vender em parcelas: ganho médio', 'Guiado pela previsão: ganho médio', 'Safras com ganho (previsão)', 'Semana média de venda (previsão)', 'Teto (melhor data)'],
    decNote: 'Soja: decisão a partir da primeira origem de março; milho segunda safra: a partir da primeira de julho; 24 semanas, revisadas a cada 4. A regra guiada pela previsão segura o grão se alguma previsão de 4, 8 ou 12 semanas, menos o custo extra de carregar, supera vender agora. Tudo fora da amostra: a previsão de cada data só usou dados até ela.',
    audT: 'Cole a sua série: uma linha por período, com valor observado e previsão (e, se tiver, limites inferior e superior), separados por vírgula, ponto e vírgula ou tabulação. A previsão de cada linha é a que foi feita h períodos antes.',
    audH: 'Horizonte h (períodos)', run: 'Auditar', ex: 'Carregar exemplo (LightGBM, soja em Cascavel, 4 semanas)', clear: 'Limpar',
    audC: ['Pontos avaliados', 'Erro médio absoluto', 'Erro do ingênuo', 'Erro relativo ao ingênuo', 'Viés médio', 'Diebold-Mariano (p)', 'Cobertura dos limites'],
    audNote: 'O ingênuo usa o valor observado h períodos antes. Erro relativo abaixo de 1 quer dizer que a previsão erra menos que repetir o último valor; o teste de Diebold-Mariano (com a correção de Harvey, Leybourne e Newbold) diz se a diferença é maior que o acaso. A conta roda no seu navegador; nada é enviado.',
    audErr: 'Não encontrei pares válidos de observado e previsão.', yes: 'sim', no: 'não'
  } : {
    tabs: ['Markets and basis', 'Forecasts', 'Market integration', 'Sell or store', 'Forecast audit'],
    loading: 'Loading...',
    product: 'Crop', prods: {corn: 'Corn', soy: 'Soybeans'}, region: 'Market (administrative region)', measure: 'Series',
    meas: {price: 'Price (R$ per bag, nominal)', spatial: 'Basis against Ponta Grossa (R$ per bag)', export: 'Basis against export parity (R$ per bag)'},
    month: 'Month', rs: 'R$ per 60 kg bag', hub: 'Ponta Grossa (hub)', parity: 'Export parity (World Bank x PTAX)',
    profT: 'Basis by month of the year, 2015-2025: median and interquartile range', profS: 'Against Ponta Grossa', profE: 'Against export parity',
    qT: 'Quality of the weekly series', qH: ['Weeks with a quote', 'Longest gap (weeks)', 'Weeks at the previous price', 'Jumps above 15%'],
    model: 'Model', models: {naive: 'Naive (last price)', carry: 'Seasonal carry', ets: 'ETS', arima: 'ARIMA', lgbm: 'Global LightGBM', hist: '5-year average', hist_corr: 'Corrected 5-year average', hier_corr: 'Corrected hierarchical'},
    origin: 'Forecast origin', actual: 'Observed price', fc: 'Forecast', band: '80% band (conformal)', weeks: 'Week',
    h: 'Horizon (weeks)', metT: 'Price backtest, origins 2015 to 2025, all 19 markets', metH: ['Model', 'Mean error (R$/bag)', 'Error relative to naive', 'Markets where it beats naive', 'DM (p)', '80% coverage (conformal)', '80% coverage (model)', '95% coverage (conformal)'],
    basT: 'Basis backtest', kind: 'Basis', kinds: {spatial: 'against Ponta Grossa', export: 'against export parity'},
    basH: ['Model', 'Mean error (R$/bag)', 'Error relative to naive', 'Markets where it beats naive', 'DM (p)'],
    fanNote: 'Dots are the forecasts made at the origin for 1, 4, 8 and 12 weeks; the band comes from the errors already realised in the previous 104 weeks, same model and horizon. Each model saw data up to the origin only.',
    intT: 'No-arbitrage band and speed of adjustment against Ponta Grossa, 2003-2025', intH: ['Market', 'Band (% of price)', 'Band (R$/bag, 2025 mean price)', 'Weeks outside the band', 'Half-life outside (weeks)', 'Half-life inside (weeks)', 'Linear half-life (weeks)', 'Linearity (p, bootstrap)', 'Johansen (trace / 5% critical)'],
    intAx: 'No-arbitrage band (% of price)', intNote: 'Balke and Fomby threshold model on the Engle-Granger residual: inside the band a gap can last because freight does not pay; outside it closes. p-value from the linearity test with 199 bootstrap replications. Every market is cointegrated with Ponta Grossa by the Johansen test.',
    allR: 'All markets (mean)', storage: 'Storage (R$ per bag per month)', useSelic: 'Interest: Selic of the harvest month',
    rules: {parts: 'Sell in 7 parts', forecast: 'Store guided by the forecast', hindsight: 'Best date (with hindsight)'},
    decT: 'Gain over selling everything at harvest, by crop year (R$ per bag, net of storage and interest)', year: 'Crop year',
    decC: ['Sell in parts: mean gain', 'Forecast-guided: mean gain', 'Years with a gain (forecast)', 'Mean week of sale (forecast)', 'Ceiling (best date)'],
    decNote: 'Soybeans: decision from the first origin in March; second-crop corn: from the first in July; 24 weeks, reviewed every 4. The forecast rule holds the grain if some forecast for 4, 8 or 12 weeks, less the extra cost of carrying it, beats selling now. All out of sample: each date\'s forecast used data up to that date only.',
    audT: 'Paste your series: one line per period, with the observed value and the forecast (and, if you have them, lower and upper limits), separated by commas, semicolons or tabs. Each line\'s forecast is the one made h periods earlier.',
    audH: 'Horizon h (periods)', run: 'Audit', ex: 'Load an example (LightGBM, soybeans in Cascavel, 4 weeks)', clear: 'Clear',
    audC: ['Points scored', 'Mean absolute error', 'Naive error', 'Error relative to naive', 'Mean bias', 'Diebold-Mariano (p)', 'Coverage of the limits'],
    audNote: 'The naive forecast is the value observed h periods earlier. A relative error below 1 means the forecast misses by less than repeating the last value; the Diebold-Mariano test (with the Harvey, Leybourne and Newbold correction) says whether the difference is larger than chance. The arithmetic runs in your browser; nothing is sent.',
    audErr: 'No valid pairs of observed value and forecast found.', yes: 'yes', no: 'no'
  };

  var NF = {};
  function fmt(x, d) {
    if (x == null || isNaN(x)) return 'n/a';
    d = d == null ? 0 : d;
    if (!NF[d]) NF[d] = new Intl.NumberFormat(LOC, {minimumFractionDigits: d, maximumFractionDigits: d});
    return NF[d].format(Number(x));
  }
  function pct(x, d) { return x == null || isNaN(x) ? 'n/a' : fmt(100 * x, d == null ? 0 : d) + '%'; }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }
  function sel(id, label, opts, val) {
    return '<label class="gbf-ctl"><span>' + label + '</span><select id="' + id + '">' + opts.map(function (o) {
      return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>';
  }
  function rng(id, label, min, max, step, val) {
    return '<label class="gbf-ctl"><span>' + label + ': <output id="' + id + '-o"></output></span><input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"></label>';
  }
  function card(l, v, s) { return '<div class="gbf-card"><div class="gbf-card-l">' + l + '</div><div class="gbf-card-v">' + v + '</div>' + (s ? '<div class="gbf-card-s">' + s + '</div>' : '') + '</div>'; }
  function canvas(id) { return '<div class="gbf-chart"><canvas id="' + id + '"></canvas></div>'; }
  function table(h, rows, best) {
    return '<table class="gbf-table"><thead><tr>' + h.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r, i) { return '<tr' + (best === i ? ' class="best"' : '') + '>' + r.map(function (x) { return '<td>' + x + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
  }
  var charts = {};
  function chart(id, cfg) {
    if (charts[id]) charts[id].destroy();
    var el = $(id);
    if (!el) return;
    cfg.options = cfg.options || {};
    cfg.options.responsive = true; cfg.options.maintainAspectRatio = false; cfg.options.animation = false;
    charts[id] = new window.Chart(el, cfg);
  }
  function axis(title, extra) { var a = {title: {display: !!title, text: title}}; for (var k in extra || {}) a[k] = extra[k]; return a; }

  var D, tab = 0;
  var PRODS = [['soy', T.prods.soy], ['corn', T.prods.corn]];

  function regionsOf(p) { return Object.keys(D.series[p].price).sort(function (a, b) { return a.localeCompare(b, LOC); }); }

  // ---------- tab 1: markets and basis
  function tab1() {
    var p0 = 'soy';
    root.querySelector('.gbf-body').innerHTML = '<div class="gbf-ctls">' + sel('m-p', T.product, PRODS, p0) +
      sel('m-r', T.region, regionsOf(p0).map(function (r) { return [r, r]; }), 'Cascavel') +
      sel('m-s', T.measure, [['price', T.meas.price], ['spatial', T.meas.spatial], ['export', T.meas.export]], 'export') + '</div>' +
      canvas('m-c') + '<h4>' + T.profT + '</h4>' + canvas('m-prof') + '<h4>' + T.qT + '</h4><div id="m-q"></div>';
    function draw() {
      var p = $('m-p').value, r = $('m-r').value, s = $('m-s').value, S = D.series[p];
      var ds = [];
      if (s === 'price') {
        ds.push({label: r, data: S.price[r], borderColor: COL[0], borderWidth: 2, pointRadius: 0});
        if (r !== D.meta.hub) ds.push({label: T.hub, data: S.price[D.meta.hub], borderColor: COL[3], borderWidth: 1.5, pointRadius: 0, borderDash: [5, 3]});
        ds.push({label: T.parity, data: S.parity, borderColor: COL[1], borderWidth: 1.5, pointRadius: 0});
      } else {
        var v = S[s][r];
        ds.push({label: r + ': ' + T.meas[s], data: v || [], borderColor: COL[0], borderWidth: 2, pointRadius: 0});
      }
      chart('m-c', {type: 'line', data: {labels: S.months, datasets: ds},
        options: {scales: {x: axis(T.month, {ticks: {maxTicksLimit: 10}}), y: axis(T.rs)}}});
      var pr = S.profile[r] || {}, mon = PT ? ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'] : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      var pd = [];
      [['spatial', T.profS, COL[0]], ['export', T.profE, COL[1]]].forEach(function (k) {
        var q = pr[k[0]]; if (!q) return;
        pd.push({label: k[1], data: q[1], borderColor: k[2], borderWidth: 2, pointRadius: 2});
        pd.push({label: k[1] + ' Q1', data: q[0], borderColor: k[2], borderWidth: 0, pointRadius: 0, backgroundColor: k[2] + '22', fill: '+1'});
        pd.push({label: k[1] + ' Q3', data: q[2], borderColor: k[2], borderWidth: 0, pointRadius: 0});
      });
      chart('m-prof', {type: 'line', data: {labels: mon, datasets: pd}, options: {plugins: {legend: {labels: {filter: function (it) { return !/Q[13]$/.test(it.text); }}}},
        scales: {x: axis(T.month), y: axis(T.rs)}}});
      var q = D.quality.filter(function (x) { return x.product === p && x.region === r; })[0];
      $('m-q').innerHTML = q ? table(T.qH, [[fmt(q.weeks) + ' / ' + fmt(q.span_weeks), fmt(q.longest_gap_weeks), pct(q.stale_share, 1), pct(q.jump_share, 1)]]) : '';
    }
    $('m-p').addEventListener('change', function () {
      var cur = $('m-r').value, p = $('m-p').value;
      $('m-r').innerHTML = regionsOf(p).map(function (r) { return '<option' + (r === cur ? ' selected' : '') + '>' + esc(r) + '</option>'; }).join('');
      draw();
    });
    ['m-r', 'm-s'].forEach(function (id) { $(id).addEventListener('change', draw); });
    draw();
  }

  // ---------- tab 2: forecasts and backtest tables
  function tab2() {
    var F = D.fan.soy, regs = Object.keys(F.actual);
    root.querySelector('.gbf-body').innerHTML = '<div class="gbf-ctls">' + sel('f-p', T.product, PRODS, 'soy') +
      sel('f-r', T.region, regs.map(function (r) { return [r, r]; }), 'Cascavel') +
      sel('f-m', T.model, ['naive', 'ets', 'arima', 'lgbm'].map(function (m) { return [m, T.models[m]]; }), 'lgbm') +
      rng('f-o', T.origin, 0, F.origins.length - 1, 1, F.origins.length - 4) + '</div>' + canvas('f-c') +
      '<p class="gbf-note">' + T.fanNote + '</p><h4>' + T.metT + '</h4><div class="gbf-ctls">' +
      sel('f-h', T.h, [[1, '1'], [4, '4'], [8, '8'], [12, '12']], 4) + '</div><div id="f-t"></div><h4>' + T.basT + '</h4><div class="gbf-ctls">' +
      sel('f-k', T.kind, [['spatial', T.kinds.spatial], ['export', T.kinds.export]], 'spatial') + '</div><div id="f-b"></div>';
    function drawFan() {
      var p = $('f-p').value, F = D.fan[p], r = $('f-r').value, m = $('f-m').value;
      $('f-o').max = F.origins.length - 1;
      var oi = Math.min(+$('f-o').value, F.origins.length - 1), o = F.origins[oi];
      $('f-o-o').textContent = F.weeks[o];
      var lo = Math.max(0, o - 26), hi = Math.min(F.weeks.length - 1, o + 13), labels = F.weeks.slice(lo, hi + 1);
      var act = F.actual[r].slice(lo, hi + 1), fcp = labels.map(function () { return null; }), bl = fcp.slice(), bh = fcp.slice();
      fcp[o - lo] = F.actual[r][o];
      ((F.fc[r] || {})[m] || []).forEach(function (row) {
        if (row[0] !== o) return;
        var j = o + row[1] - lo;
        if (j < 0 || j >= labels.length) return;
        fcp[j] = row[2]; bl[j] = row[3]; bh[j] = row[4];
      });
      bl[o - lo] = F.actual[r][o]; bh[o - lo] = F.actual[r][o];
      chart('f-c', {type: 'line', data: {labels: labels, datasets: [
        {label: T.actual, data: act, borderColor: COL[3], borderWidth: 2, pointRadius: 0},
        {label: T.fc, data: fcp, borderColor: COL[0], backgroundColor: COL[0], borderWidth: 2, pointRadius: 4, spanGaps: true},
        {label: T.band, data: bl, borderColor: COL[0] + '55', borderWidth: 1, pointRadius: 0, spanGaps: true, backgroundColor: COL[0] + '22', fill: '+1'},
        {label: 'hi', data: bh, borderColor: COL[0] + '55', borderWidth: 1, pointRadius: 0, spanGaps: true}]},
        options: {plugins: {legend: {labels: {filter: function (it) { return it.text !== 'hi'; }}}}, scales: {x: axis(T.weeks, {ticks: {maxTicksLimit: 8}}), y: axis(T.rs)}}});
    }
    function drawTables() {
      var p = $('f-p').value, h = +$('f-h').value;
      var rows = D.price_metrics.filter(function (x) { return x.product === p && x.h === h; });
      var nv = rows.filter(function (x) { return x.model === 'naive'; })[0];
      rows.sort(function (a, b) { return a.mae - b.mae; });
      $('f-t').innerHTML = table(T.metH, rows.map(function (x) {
        return [T.models[x.model], fmt(x.mae, 2), fmt(x.mae / nv.mae, 3), x.model === 'naive' ? '' : pct(x.beats_naive),
          x.model === 'naive' ? '' : fmt(x.dm_p, 3), pct(x.cov80), x.native_cov80 == null ? '' : pct(x.native_cov80), pct(x.cov95)];
      }), 0);
      var k = $('f-k').value;
      var br = D.basis_metrics.filter(function (x) { return x.product === p && x.h === h && x.kind === k; });
      var bn = br.filter(function (x) { return x.model === 'naive'; })[0];
      br.sort(function (a, b) { return a.mae - b.mae; });
      $('f-b').innerHTML = table(T.basH, br.map(function (x) {
        return [T.models[x.model], fmt(x.mae, 2), fmt(x.mae / bn.mae, 3), x.model === 'naive' ? '' : pct(x.beats_naive), x.model === 'naive' ? '' : fmt(x.dm_p, 3)];
      }), 0);
    }
    ['f-r', 'f-m', 'f-o'].forEach(function (id) { $(id).addEventListener('input', drawFan); });
    $('f-p').addEventListener('change', function () { drawFan(); drawTables(); });
    ['f-h', 'f-k'].forEach(function (id) { $(id).addEventListener('change', drawTables); });
    drawFan(); drawTables();
  }

  // ---------- tab 3: integration
  function tab3() {
    root.querySelector('.gbf-body').innerHTML = '<div class="gbf-ctls">' + sel('i-p', T.product, PRODS, 'corn') + '</div>' +
      canvas('i-c') + '<h4>' + T.intT + '</h4><div id="i-t"></div><p class="gbf-note">' + T.intNote + '</p>';
    function hl(x) { return x == null || !isFinite(x) || x > 520 ? '∞' : fmt(x, 1); }
    function draw() {
      var p = $('i-p').value, rows = D.integration[p].slice().sort(function (a, b) { return a.theta - b.theta; });
      var mp = D.series[p], last = mp.months.length;
      chart('i-c', {type: 'bar', data: {labels: rows.map(function (x) { return x.region; }), datasets: [
        {label: T.intAx, data: rows.map(function (x) { return 100 * x.theta; }), backgroundColor: rows.map(function (x) { return x.p_linear < 0.05 ? COL[0] : COL[3] + '88'; })}]},
        options: {indexAxis: 'y', plugins: {legend: {display: false}}, scales: {x: axis(T.intAx)}}});
      $('i-t').innerHTML = table(T.intH, rows.map(function (x) {
        var pr = mp.price[x.region].slice(last - 12).filter(function (v) { return v != null; });
        var avg = pr.length ? pr.reduce(function (a, b) { return a + b; }, 0) / pr.length : NaN;
        return [x.region, pct(x.theta, 1), fmt(avg * x.theta, 2), pct(x.share_out), hl(x.half_life_out), hl(x.half_life_in), hl(x.ecm_half_life),
          fmt(x.p_linear, 3), fmt(x.johansen_r0, 1) + ' / ' + fmt(x.johansen_cv5, 1)];
      }));
    }
    $('i-p').addEventListener('change', draw);
    draw();
  }

  // ---------- tab 4: sell or store
  function tab4() {
    root.querySelector('.gbf-body').innerHTML = '<div class="gbf-ctls">' + sel('d-p', T.product, PRODS, 'soy') +
      sel('d-r', T.region, [['_all', T.allR]].concat(regionsOf('soy').map(function (r) { return [r, r]; })), '_all') +
      sel('d-m', T.model, ['carry', 'ets', 'lgbm'].map(function (m) { return [m, T.models[m]]; }), 'carry') +
      rng('d-s', T.storage, 0, 3, 0.1, 1) +
      '<label class="gbf-ctl"><span>' + T.useSelic + '</span><select id="d-i"><option value="1">' + T.yes + '</option><option value="0">' + T.no + '</option></select></label></div>' +
      '<div class="gbf-cards" id="d-cards"></div>' + canvas('d-c') + '<p class="gbf-note">' + T.decNote + '</p>';
    function draw() {
      var p = $('d-p').value, r = $('d-r').value, m = $('d-m').value, s = +$('d-s').value, useI = $('d-i').value === '1';
      $('d-s-o').textContent = 'R$ ' + fmt(s, 2);
      var cs = D.cases.filter(function (c) { return c.product === p && (r === '_all' || c.region === r) && c.fc[m]; });
      var by = {}, all = [];
      cs.forEach(function (c) {
        var fc = {};
        c.fc[m].forEach(function (row, k) { fc[k] = {4: row[0], 8: row[1], 12: row[2]}; });
        var o = C.rules(c.prices, fc, s, useI ? c.rate : 0);
        (by[c.year] = by[c.year] || []).push(o); all.push(o);
      });
      var years = Object.keys(by).sort();
      function avg(arr, k) { return arr.length ? arr.reduce(function (a, b) { return a + b[k]; }, 0) / arr.length : NaN; }
      var yp = years.map(function (y) { return avg(by[y], 'forecast'); });
      $('d-cards').innerHTML = card(T.decC[0], 'R$ ' + fmt(avg(all, 'parts'), 2)) + card(T.decC[1], 'R$ ' + fmt(avg(all, 'forecast'), 2)) +
        card(T.decC[2], fmt(yp.filter(function (v) { return v > 0; }).length) + ' / ' + years.length) +
        card(T.decC[3], fmt(avg(all, 'sell_week'), 1)) + card(T.decC[4], 'R$ ' + fmt(avg(all, 'hindsight'), 2));
      chart('d-c', {type: 'bar', data: {labels: years, datasets: ['parts', 'forecast', 'hindsight'].map(function (k, i) {
        return {label: T.rules[k], data: years.map(function (y) { return avg(by[y], k); }), backgroundColor: [COL[3], COL[0], COL[1] + '99'][i]}; })},
        options: {scales: {x: axis(T.year), y: axis(T.rs)}}});
    }
    $('d-p').addEventListener('change', function () {
      var cur = $('d-r').value, p = $('d-p').value;
      $('d-r').innerHTML = [['_all', T.allR]].concat(regionsOf(p).map(function (r) { return [r, r]; })).map(function (o) {
        return '<option value="' + esc(o[0]) + '"' + (o[0] === cur ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('');
      draw();
    });
    ['d-r', 'd-m', 'd-i'].forEach(function (id) { $(id).addEventListener('change', draw); });
    $('d-s').addEventListener('input', draw);
    draw();
  }

  // ---------- tab 5: forecast audit
  function example() {
    var F = D.fan.soy, r = 'Cascavel', rows = (F.fc[r] || {}).lgbm || [], h = 4, lines = [];
    var byPos = {};
    rows.forEach(function (x) { if (x[1] === h) byPos[x[0] + h] = x; });
    var pos = Object.keys(byPos).map(Number).sort(function (a, b) { return a - b; });
    // one line every 4 weeks, so that one line back (h = 1) is the price 4 weeks earlier: the naive forecast
    var start = pos.length ? pos[0] - h : 0;
    for (var t = start; t < F.weeks.length; t += h) {
      var x = byPos[t], a = F.actual[r][t];
      if (a == null) continue;
      lines.push([a, x ? x[2] : '', x && x[3] != null ? x[3] : '', x && x[4] != null ? x[4] : ''].join(';'));
    }
    return lines.join('\n');
  }
  function parse(txt) {
    var a = [], f = [], lo = [], hi = [], any = false;
    txt.split(/\r?\n/).forEach(function (line) {
      line = line.trim();
      if (!line) return;
      // semicolons or tabs separate fields and allow a decimal comma (12,5;13,1); otherwise commas separate
      var semi = /[;\t]/.test(line);
      var parts = line.split(semi ? /[;\t]/ : /,/).map(function (s) { s = s.trim(); return semi ? s.replace(',', '.') : s; });
      var nums = parts.map(function (s) { return s === '' ? NaN : Number(s); });
      if (isNaN(nums[0]) && parts[0] !== '') return; // header
      a.push(nums[0]); f.push(nums.length > 1 ? nums[1] : NaN);
      lo.push(nums.length > 3 ? nums[2] : NaN); hi.push(nums.length > 3 ? nums[3] : NaN);
      if (nums.length > 3 && !isNaN(nums[2])) any = true;
    });
    return {a: a, f: f, lo: any ? lo : null, hi: any ? hi : null};
  }
  function tab5() {
    root.querySelector('.gbf-body').innerHTML = '<p class="gbf-note">' + T.audT + '</p><textarea id="a-x" spellcheck="false"></textarea>' +
      '<div class="gbf-ctls">' + '<label class="gbf-ctl"><span>' + T.audH + '</span><input type="number" id="a-h" min="1" max="52" value="1"></label></div>' +
      '<div class="gbf-btns"><button id="a-run">' + T.run + '</button><button id="a-ex" class="alt">' + T.ex + '</button><button id="a-cl" class="alt">' + T.clear + '</button></div>' +
      '<div id="a-out"></div><p class="gbf-note">' + T.audNote + '</p>';
    function run() {
      var d = parse($('a-x').value), h = Math.max(1, Math.min(52, parseInt($('a-h').value, 10) || 1));
      var o = C.audit(d.a, d.f, h, d.lo, d.hi);
      if (!o.n) { $('a-out').innerHTML = '<p class="gbf-err">' + T.audErr + '</p>'; return; }
      $('a-out').innerHTML = '<div class="gbf-cards">' + card(T.audC[0], fmt(o.n)) + card(T.audC[1], fmt(o.mae, 3)) + card(T.audC[2], fmt(o.mae_naive, 3)) +
        card(T.audC[3], fmt(o.rel_mae, 3)) + card(T.audC[4], fmt(o.bias, 3)) + card(T.audC[5], fmt(o.dm_p, 3), 'DM = ' + fmt(o.dm_stat, 2)) +
        (o.coverage == null ? '' : card(T.audC[6], pct(o.coverage, 1))) + '</div>';
    }
    $('a-run').addEventListener('click', run);
    $('a-ex').addEventListener('click', function () { $('a-x').value = example(); $('a-h').value = 1; run(); });
    $('a-cl').addEventListener('click', function () { $('a-x').value = ''; $('a-out').innerHTML = ''; });
  }

  var TABS = [tab1, tab2, tab3, tab4, tab5];
  function build() {
    root.innerHTML = '<div class="gbf-tabs">' + T.tabs.map(function (t, i) { return '<button data-i="' + i + '"' + (i === tab ? ' class="on"' : '') + '>' + t + '</button>'; }).join('') +
      '</div><div class="gbf-body"></div>';
    root.querySelectorAll('.gbf-tabs button').forEach(function (b) {
      b.addEventListener('click', function () {
        tab = +b.getAttribute('data-i');
        root.querySelectorAll('.gbf-tabs button').forEach(function (x) { x.classList.toggle('on', x === b); });
        Object.keys(charts).forEach(function (k) { charts[k].destroy(); delete charts[k]; });
        TABS[tab]();
      });
    });
    TABS[tab]();
  }
  root.innerHTML = '<p class="gbf-note">' + T.loading + '</p>';
  var started = false;
  function start() {
    if (started) return; started = true;
    fetch(root.getAttribute('data-src')).then(function (r) { return r.json(); }).then(function (d) { D = d; build(); });
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); start(); } }, {rootMargin: '800px 0px'});
    io.observe(root);
  }
  if (document.readyState === 'complete') setTimeout(start, 3000);
  else window.addEventListener('load', function () { setTimeout(start, 3000); });
})();
