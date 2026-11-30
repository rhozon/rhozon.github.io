/* Interactive part of the Argentine behaviour score case. Plain JavaScript + Chart.js, from data.json
   (python -m argscore.cli all; results/site.json). Calculations in core.js, checked against Python in the tests. */
(function () {
  'use strict';
  var root = document.getElementById('abs-app');
  if (!root || !window.ARGSCORE) return;
  var C = window.ARGSCORE;
  var PT = (document.documentElement.lang || '').toLowerCase().indexOf('pt') === 0;
  var LOC = PT ? 'pt-BR' : 'en-US';
  var COL = {pesos: '#be123c', cpi: '#b45309', ratios: '#0f766e', median: '#0369a1', rank: '#6d28d9', grey: '#64748b', obs: '#334155'};
  var T = PT ? {
    tabs: ['Pontuar um cliente', 'O escore envelhece', 'Quem some', 'Importar um escore', 'A Argentina hoje'], loading: 'Carregando...', error: 'Não foi possível carregar os dados.',
    preset: 'Cliente exemplo (inventado)', presets: {good: 'Paga tudo', mid: 'Rola parte da fatura', late: 'Atrasado há 20 dias'}, missing: 'sem informação',
    pts: 'Pontos', pd: 'Chance de passar de 31 dias em 6 meses', times: 'vezes a média da carteira', why: 'Onde o cliente perde mais pontos', lost: 'pontos a menos que a melhor faixa',
    bandT: 'Taxa de maus por faixa de pontos (jul/2020 a fev/2021)', bandPred: 'PD prevista', bandObs: 'Observada', band: 'Faixa de pontos', share: 'da carteira nesta faixa',
    cardNote: 'Scorecard da versão em razões, com a tabela de pontos de verdade. Os clientes exemplo são inventados: nenhuma linha do banco está nesta página. A PD usa a calibração de julho a setembro de 2019, por isso as faixas mostram o que aconteceu depois.',
    model: 'Modelo', kinds: {scorecard: 'Scorecard WoE', boosted: 'LightGBM monotônico'}, metric: 'Medida', versions: {pesos: 'Pesos nominais', cpi: 'Pesos do IPC', ratios: 'Razões sem unidade', median: 'Mediana do mês', rank: 'Posição no mês'},
    metrics: {auc: 'AUC', auc_current: 'AUC entre clientes em dia', oe: 'Observado / previsto', psi: 'PSI do escore', mean_pd: 'PD média'}, obsRate: 'Taxa observada',
    ageT: 'Mês a mês, com os modelos treinados de março a junho de 2019', ageNote: 'O desfecho de cada mês só é conhecido seis meses depois. O escore poderia entrar em uso em março de 2020. Os refinanciamentos automáticos de cartão (abril e setembro de 2020) e as 60 dias a mais de tolerância (até março de 2021) estão neste período. Em junho de 2020 o extrato do banco veio com colunas zeradas.',
    stressT: 'Só os preços sobem: setembro de 2019 pontuado de novo', factor: 'Preços multiplicados por', mode: 'O que sobe', modes: {all: 'Todos os valores em pesos', 'frozen limits': 'Tudo, menos o limite do cartão'},
    stressNote: 'Aqui nada muda além dos preços, então o efeito é só da inflação. Com os limites congelados, que foi o que o banco fez de meados de 2019 em diante, as razões sobre o limite também se movem.',
    updT: 'O que fazer com um escore que envelhece (observado / previsto)', upd: {none: 'Não fazer nada', intercept: 'Recalibrar o intercepto', 'intercept and slope': 'Recalibrar intercepto e inclinação', 'rebuilt every quarter': 'Reconstruir a cada trimestre'}, updErr: 'Erro médio de calibração', updVersion: 'Versão',
    updNote: 'Cada política usa só os desfechos já conhecidos no mês (seis meses atrás). Erro médio: média de |log(observado / previsto)| de março de 2020 a fevereiro de 2021.',
    driftT: 'Variáveis em pesos com PSI acima de 0,10 contra o treino', driftNote: 'A estabilidade das entradas depende muito da versão; a do escore e a da ordenação, quase nada.',
    impT: 'Escore de Taiwan (2005) aplicado na Argentina (jul/2020 a fev/2021)', impH: ['Versão', 'AUC', 'Intervalo de 95%', 'AUC em dia', 'PD média', 'Observado / previsto'],
    impN: {free: 'Taiwan, sinais livres', signs: 'Taiwan, sinais impostos', boost: 'Taiwan, boosting monotônico', local: 'Argentina, mesmas variáveis', arrears: 'Só o pior atraso em 3 meses'},
    updates: {'as it came': 'Como veio', 'prevalence by EM (no labels)': 'Prevalência por EM, sem desfechos', intercept: 'Intercepto', 'intercept and slope': 'Intercepto e inclinação', 'refit on Argentina': 'Reajustado na Argentina'},
    calT: 'Calibração por décimo de risco previsto', upd1: 'Atualização', pred: 'Previsto', obs: 'Observado', ideal: 'Perfeito',
    curveT: 'Quantos maus argentinos bastam para um escore local', bads: 'Maus na amostra de desenvolvimento', curveLocal: 'AUC do escore local (faixa de 5% a 95%)', curveImp: 'AUC do importado',
    curveCard: 'Escore local com', curveCards: ['AUC média', 'Amostras em que passa o importado (AUC)', 'Amostras em que prevê melhor que o importado recalibrado', 'O teste fechado escolhe'], choice: {'as it came': 'como veio', intercept: 'intercepto', 'intercept and slope': 'intercepto e inclinação', refit: 'reajustar'},
    meansT: 'Os dois mercados nas mesmas variáveis', meansH: ['Variável', 'Taiwan', 'Argentina'], inputs: {use: 'Uso do limite', use3: 'Uso médio em 3 meses', max_late3: 'Pior atraso em 3 meses (meses)', late_n3: 'Meses com atraso em 3', late_now: 'Atrasado agora', pay_ratio3: 'Pago / saldo anterior', balance_change: 'Variação do saldo / limite'},
    impNote: 'As sete variáveis não têm moeda e existem nos dois lados. Os desfechos diferem: em Taiwan, inadimplência no mês seguinte; na Argentina, mais de 31 dias em seis meses. Por isso a ordenação vem primeiro e a probabilidade só depois de atualizar.',
    macT: ['Inflação em 12 meses e taxa do empréstimo pessoal (% ao ano)', 'Irregularidade da carteira privada por linha (%)', 'Saldo real de empréstimos (trilhões de pesos de {m})'], infl: 'Inflação em 12 meses', rate: 'Taxa do empréstimo pessoal',
    irr: {total: 'Total', personal: 'Pessoais', card: 'Cartões'}, realP: 'Pessoais', realC: 'Cartões',
    macNote: 'Fonte: Banco Central de la República Argentina (Estadísticas monetarias; anexo do Informe sobre Bancos, calidad de cartera por líneas) e INDEC (IPC nacional). Irregularidade: parcela da carteira em situação 3 ou pior. Uso educativo, com a fonte citada e os dados sem alteração.',
    van: {delta: 'Quem some é pior do que quem fica parecido', seg: 'Clientes', segs: {auc: 'Todos', auc_current: 'Só em dia'}, zero: 'todos bons (como no alvo)', one: 'igual a quem ficou', odds: 'a chance de quem ficou', all: 'todos maus',
      cAuc: 'AUC', cUnk: 'Maus entre os de desfecho desconhecido', cRate: 'Taxa de maus da carteira', cOe: 'Observado / previsto', of: 'clientes-mês', pub: 'publicado',
      chT: 'AUC conforme a suposição sobre quem some', chX: 'Multiplicador da chance de quem some', stT: 'Como estavam no último mês em que foram vistos (jul/2020 a fev/2021)',
      stH: ['Situação', 'Clientes-mês', 'Clientes', 'Meses que faltavam', 'Maus, pelos parecidos que ficaram'],
      st: {'owes, on time': 'Deve e está em dia', 'late, or closing after arrears': 'Atrasado até 31 dias, ou fechando depois de atraso', 'owes nothing, card open': 'Não deve nada, cartão aberto', 'settled and closed': 'Quitado e fechado (desfecho conhecido)'},
      scT: 'O que cada tratamento dá para o modelo escolhido', scH: ['Tratamento de quem some', 'AUC', 'Intervalo de 95%', 'Taxa de maus'],
      sc: {'counted as good (published)': 'Contado como bom (o alvo)', 'dropped': 'Descartado', 'reweighted (inverse probability)': 'Descartado, com peso para quem ficou (IPCW)', 'imputed, scorecard bands': 'Imputado, faixas do scorecard', 'imputed, boosting bands': 'Imputado, faixas do LightGBM', 'imputed, state only': 'Imputado, só pela situação', 'odds x 10': 'Dez vezes a chance dos parecidos', 'odds x infinity': 'Todos os desconhecidos maus', 'every leaver bad, even the settled': 'Todos os que saem maus, até os quitados'},
      bounds: 'Limites exatos (pior e melhor rotulagem possível)', models: {'scorecard|ratios': 'Scorecard, razões', 'scorecard|pesos': 'Scorecard, pesos', 'boosted|ratios': 'LightGBM, razões', 'boosted|pesos': 'LightGBM, pesos', 'days late only': 'Só os dias de atraso'},
      note: 'Quem some com mais de 31 dias de atraso já é mau no alvo. Os outros são imputados por clientes da mesma situação, faixa de escore e mês que ficaram, sem usar nada depois do mês em que o desfecho seria conhecido. O controle multiplica a chance desses clientes.'},
    cards: {infl: 'Inflação em 12 meses', rate: 'Taxa do empréstimo pessoal', irrP: 'Irregularidade dos pessoais', irrC: 'Irregularidade dos cartões', since: 'Preços desde fev/2021'}, x: 'vezes', month: 'Mês',
    vars: {dpd_now: 'Dias de atraso agora', dpd_max3: 'Pior atraso em 3 meses (dias)', late_n3: 'Meses com atraso, dos últimos 3', n_cards: 'Cartões abertos', card_age: 'Idade do cartão mais antigo (dias)', tenure: 'Tempo de banco (meses)', cash_n3: 'Saques no cartão em 3 meses', bounced_n3: 'Cheques devolvidos em 3 meses', debit_n3: 'Compras no débito por mês', loans_n: 'Empréstimos pessoais abertos', payroll_n3: 'Meses com salário, dos últimos 3', use: 'Uso do limite', use3: 'Uso médio do limite em 3 meses', min_share: 'Pagamento mínimo / saldo', pay_ratio: 'Pago no mês / saldo do mês anterior', pay_ratio3: 'Pago / saldo anterior, 3 meses', spend_limit: 'Compras / limite', spend_payroll: 'Compras / salário', balance_payroll: 'Saldo do cartão / salário', loans_payroll: 'Empréstimos / salário mensal', deposits_balance: 'Saldo em contas / saldo do cartão', checking_limit: 'Conta corrente / limite (negativo = cheque especial)', dollar_share: 'Parcela dos depósitos em dólar'}
  } : {
    tabs: ['Score a client', 'The score ages', 'Who vanishes', 'Import a score', 'Argentina today'], loading: 'Loading...', error: 'The data could not be loaded.',
    preset: 'Example client (made up)', presets: {good: 'Pays in full', mid: 'Revolves part of the bill', late: '20 days late'}, missing: 'no information',
    pts: 'Points', pd: 'Chance of going over 31 days late within 6 months', times: 'times the average of the book', why: 'Where the client loses most points', lost: 'points below the best bin',
    bandT: 'Bad rate by band of points (Jul 2020 to Feb 2021)', bandPred: 'Predicted PD', bandObs: 'Observed', band: 'Band of points', share: 'of the book in this band',
    cardNote: 'Scorecard of the ratios version, with its real points table. The example clients are made up: no row of the bank is on this page. The PD uses the calibration of July to September 2019, so the bands show what happened afterwards.',
    model: 'Model', kinds: {scorecard: 'WoE scorecard', boosted: 'Monotonic LightGBM'}, metric: 'Measure', versions: {pesos: 'Nominal pesos', cpi: 'CPI pesos', ratios: 'Ratios without a unit', median: 'Median of the month', rank: 'Rank in the month'},
    metrics: {auc: 'AUC', auc_current: 'AUC among current clients', oe: 'Observed / predicted', psi: 'PSI of the score', mean_pd: 'Mean PD'}, obsRate: 'Observed rate',
    ageT: 'Month by month, with models trained on March to June 2019', ageNote: 'The outcome of each month is known only six months later. The score could have gone live in March 2020. The automatic refinancing of card balances (April and September 2020) and the 60 extra days of tolerance (to March 2021) fall in this period. In June 2020 the bank’s extract came with columns at zero.',
    stressT: 'Only prices rise: September 2019 scored again', factor: 'Prices multiplied by', mode: 'What rises', modes: {all: 'Every amount in pesos', 'frozen limits': 'Everything but the card limit'},
    stressNote: 'Nothing changes here but prices, so the effect is inflation alone. With limits frozen, which is what the bank did from mid-2019 on, the ratios over the limit move as well.',
    updT: 'What to do with a score that ages (observed / predicted)', upd: {none: 'Do nothing', intercept: 'Recalibrate the intercept', 'intercept and slope': 'Recalibrate intercept and slope', 'rebuilt every quarter': 'Rebuild every quarter'}, updErr: 'Mean calibration error', updVersion: 'Version',
    updNote: 'Each policy uses only the outcomes already known that month (six months back). Mean error: average of |log(observed / predicted)| from March 2020 to February 2021.',
    driftT: 'Peso inputs with a PSI above 0.10 against training', driftNote: 'The stability of the inputs depends a lot on the version; the stability of the score and of the ranking hardly does.',
    impT: 'Taiwanese score (2005) applied in Argentina (Jul 2020 to Feb 2021)', impH: ['Version', 'AUC', '95% interval', 'AUC, current', 'Mean PD', 'Observed / predicted'],
    impN: {free: 'Taiwan, free signs', signs: 'Taiwan, signs imposed', boost: 'Taiwan, monotonic boosting', local: 'Argentina, same inputs', arrears: 'Worst arrears of 3 months only'},
    updates: {'as it came': 'As it came', 'prevalence by EM (no labels)': 'Prevalence by EM, no outcomes', intercept: 'Intercept', 'intercept and slope': 'Intercept and slope', 'refit on Argentina': 'Refitted on Argentina'},
    calT: 'Calibration by tenth of predicted risk', upd1: 'Update', pred: 'Predicted', obs: 'Observed', ideal: 'Perfect',
    curveT: 'How many Argentine bads a local score needs', bads: 'Bads in the development sample', curveLocal: 'AUC of the local score (5% to 95% band)', curveImp: 'AUC of the imported one',
    curveCard: 'Local score with', curveCards: ['Mean AUC', 'Samples in which it beats the import (AUC)', 'Samples in which it predicts better than the recalibrated import', 'The closed test picks'], choice: {'as it came': 'as it came', intercept: 'intercept', 'intercept and slope': 'intercept and slope', refit: 'refit'},
    meansT: 'The two markets on the same inputs', meansH: ['Input', 'Taiwan', 'Argentina'], inputs: {use: 'Use of the limit', use3: 'Mean use over 3 months', max_late3: 'Worst arrears of 3 months (months)', late_n3: 'Months late out of 3', late_now: 'Late now', pay_ratio3: 'Paid / previous balance', balance_change: 'Change of balance / limit'},
    impNote: 'The seven inputs have no currency and exist on both sides. The outcomes differ: in Taiwan, default the next month; in Argentina, more than 31 days late within six months. That is why ranking comes first and probability only after updating.',
    macT: ['12-month inflation and personal loan rate (% a year)', 'Irregular share of the private portfolio by line (%)', 'Real loan balances (trillions of pesos of {m})'], infl: '12-month inflation', rate: 'Personal loan rate',
    irr: {total: 'Total', personal: 'Personal loans', card: 'Cards'}, realP: 'Personal loans', realC: 'Cards',
    macNote: 'Source: Banco Central de la República Argentina (Estadísticas monetarias; annex of the Informe sobre Bancos, calidad de cartera por líneas) and INDEC (national CPI). Irregular: share of the portfolio in situation 3 or worse. Educational use, with the source cited and the data unaltered.',
    van: {delta: 'Those who vanish are worse than similar stayers', seg: 'Clients', segs: {auc: 'All', auc_current: 'Current only'}, zero: 'all good (as in the target)', one: 'the same as those who stayed', odds: 'times the odds of those who stayed', all: 'all bad',
      cAuc: 'AUC', cUnk: 'Bads among the unknown outcomes', cRate: 'Bad rate of the book', cOe: 'Observed / predicted', of: 'client-months', pub: 'published',
      chT: 'AUC by the assumption about those who vanish', chX: 'Multiplier of the odds of those who vanish', stT: 'How they were in the last month seen (Jul 2020 to Feb 2021)',
      stH: ['State', 'Client-months', 'Clients', 'Months missing', 'Bads, by similar clients who stayed'],
      st: {'owes, on time': 'Owes and is on time', 'late, or closing after arrears': 'Up to 31 days late, or closing after arrears', 'owes nothing, card open': 'Owes nothing, card open', 'settled and closed': 'Settled and closed (outcome known)'},
      scT: 'What each treatment gives for the chosen model', scH: ['Treatment of those who vanish', 'AUC', '95% interval', 'Bad rate'],
      sc: {'counted as good (published)': 'Counted as good (the target)', 'dropped': 'Dropped', 'reweighted (inverse probability)': 'Dropped, with weights for those who stayed (IPCW)', 'imputed, scorecard bands': 'Imputed, scorecard bands', 'imputed, boosting bands': 'Imputed, LightGBM bands', 'imputed, state only': 'Imputed, by state only', 'odds x 10': 'Ten times the odds of similar clients', 'odds x infinity': 'Every unknown bad', 'every leaver bad, even the settled': 'Every leaver bad, even the settled'},
      bounds: 'Exact bounds (worst and best possible labelling)', models: {'scorecard|ratios': 'Scorecard, ratios', 'scorecard|pesos': 'Scorecard, pesos', 'boosted|ratios': 'LightGBM, ratios', 'boosted|pesos': 'LightGBM, pesos', 'days late only': 'Days late only'},
      note: 'Whoever vanishes more than 31 days late is already bad in the target. The others are imputed from clients in the same state, score band and month who stayed, using nothing after the month in which the outcome would be known. The control multiplies the odds of those clients.'},
    cards: {infl: '12-month inflation', rate: 'Personal loan rate', irrP: 'Irregular personal loans', irrC: 'Irregular cards', since: 'Prices since Feb 2021'}, x: 'times', month: 'Month',
    vars: {dpd_now: 'Days late now', dpd_max3: 'Worst arrears of 3 months (days)', late_n3: 'Months late, of the last 3', n_cards: 'Open cards', card_age: 'Age of the oldest card (days)', tenure: 'Time with the bank (months)', cash_n3: 'Card cash advances in 3 months', bounced_n3: 'Bounced cheques in 3 months', debit_n3: 'Debit purchases a month', loans_n: 'Open personal loans', payroll_n3: 'Months with salary, of the last 3', use: 'Use of the limit', use3: 'Mean use of the limit, 3 months', min_share: 'Minimum payment / balance', pay_ratio: 'Paid this month / last month’s balance', pay_ratio3: 'Paid / previous balance, 3 months', spend_limit: 'Purchases / limit', spend_payroll: 'Purchases / salary', balance_payroll: 'Card balance / salary', loans_payroll: 'Loans / monthly salary', deposits_balance: 'Account balances / card balance', checking_limit: 'Checking account / limit (negative = overdraft)', dollar_share: 'Share of deposits in dollars'}
  };
  // range of each control and the three made-up clients: good, mid, late (null = no information)
  var V = {
    dpd_now: [0, 31, 1, 0, [0, 0, 20]], dpd_max3: [0, 62, 1, 0, [0, 0, 20]], late_n3: [0, 3, 1, 0, [0, 0, 1]], n_cards: [1, 2, 1, 0, [2, 1, 1]],
    card_age: [0, 9000, 100, 0, [6000, 4000, 3500]], tenure: [0, 300, 5, 0, [160, 70, 30]], cash_n3: [0, 6, 1, 0, [0, 0, 1]], bounced_n3: [0, 5, 1, 0, [0, 0, 0]],
    debit_n3: [0, 40, 1, 0, [12, 6, 2]], loans_n: [0, 5, 1, 0, [0, 1, 1]], payroll_n3: [0, 3, 1, 0, [3, 3, 1]], use: [0, 1.5, 0.01, 2, [0.06, 0.2, 0.3]],
    use3: [0, 1.5, 0.01, 2, [0.06, 0.42, 0.8]], min_share: [0, 1, 0.01, 2, [0.06, 0.09, 0.11]], pay_ratio: [0, 3, 0.02, 2, [1.16, 0.7, 0.3]],
    pay_ratio3: [0, 3, 0.02, 2, [1.15, 0.55, 0.2]], spend_limit: [0, 1.5, 0.01, 2, [0.05, 0.15, 0.1]], spend_payroll: [0, 3, 0.02, 2, [0.25, 0.4, 0.3]],
    balance_payroll: [0, 5, 0.05, 2, [0.25, 0.5, 0.8]], loans_payroll: [0, 20, 0.2, 1, [0, 1, 1]], deposits_balance: [-5, 20, 0.1, 1, [3, 0.4, 0.4]],
    checking_limit: [-2, 2, 0.01, 2, [0, 0, -0.01]], dollar_share: [0, 1, 0.01, 2, [0.4, 0.2, 0.1]]};
  var NF = {};
  function fmt(x, d) { d = d || 0; if (x === null || x === undefined || !isFinite(x)) return '–'; var f = NF[d] || (NF[d] = new Intl.NumberFormat(LOC, {minimumFractionDigits: d, maximumFractionDigits: d})); return f.format(x); }
  function pct(x, d) { return x === null || x === undefined ? '–' : fmt(100 * x, d === undefined ? 1 : d) + '%'; }
  function el(tag, attrs, html) { var e = document.createElement(tag); for (var k in (attrs || {})) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; }
  function add(p, tag, cls, html) { var e = el(tag, cls ? {class: cls} : {}, html); p.appendChild(e); return e; }
  function control(p, label, input) { var w = add(p, 'div', 'abs-ctl'); add(w, 'span', null, label); input.setAttribute('aria-label', label); w.appendChild(input); var o = add(w, 'output'); return {input: input, out: o}; }
  function select(opts, val) { var s = el('select'); opts.forEach(function (o) { var op = el('option', {value: o[0]}, o[1]); if (String(o[0]) === String(val)) op.selected = true; s.appendChild(op); }); return s; }
  function range(min, max, step, val) { return el('input', {type: 'range', min: min, max: max, step: step, value: val}); }
  function card(p, label) { var c = add(p, 'div', 'abs-card'); add(c, 'div', 'abs-card-l', label); return {v: add(c, 'div', 'abs-card-v'), s: add(c, 'div', 'abs-card-s')}; }
  var ink = getComputedStyle(root).color;
  function chart(p, title, h) { if (title) add(p, 'h4', null, title); var b = add(p, 'div', 'abs-chart'); if (h) b.style.height = h + 'px'; return b.appendChild(el('canvas')); }
  function opts(yf, xt, yt) {
    return {responsive: true, maintainAspectRatio: false, animation: false, interaction: {mode: 'index', intersect: false},
      plugins: {legend: {labels: {color: ink, boxWidth: 14, filter: function (i) { return !!i.text; }}}, tooltip: {callbacks: {label: function (c) { return c.dataset.label ? c.dataset.label + ': ' + yf(c.parsed.y) : null; }}}},
      scales: {x: {title: {display: !!xt, text: xt, color: ink}, ticks: {color: ink, maxRotation: 0, autoSkip: true, maxTicksLimit: 9}, grid: {display: false}},
        y: {title: {display: !!yt, text: yt, color: ink}, ticks: {color: ink, callback: function (v) { return yf(v); }}, grid: {color: 'rgba(127,127,127,.15)'}}}};
  }
  function line(cv, o) { return new Chart(cv, {type: 'line', data: {labels: [], datasets: []}, options: o}); }
  function ds(label, data, color, extra) { var d = {label: label, data: data, borderColor: color, backgroundColor: color, borderWidth: 2, pointRadius: 2}; for (var k in (extra || {})) d[k] = extra[k]; return d; }
  function mon(m) { var a = m.split('-'); return new Date(+a[0], +a[1] - 1, 15).toLocaleDateString(LOC, {month: 'short', year: '2-digit'}); }
  function table(p, head, rows) { var t = add(p, 'table', 'abs-table'); t.innerHTML = '<thead><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody>'; return t; }

  add(root, 'p', null, T.loading);
  fetch(root.getAttribute('data-src')).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(build).catch(function (e) { root.innerHTML = '<p>' + T.error + '</p>'; if (window.console) console.error(e); });

  function build(D) {
    root.innerHTML = '';
    var nav = add(root, 'div', 'abs-tabs'); nav.setAttribute('role', 'tablist');
    var made = {}, makers = [scoreTab, ageTab, vanishTab, importTab, macroTab];
    var panes = T.tabs.map(function (t, i) { var b = el('button', {type: 'button', role: 'tab'}, t); nav.appendChild(b); var p = add(root, 'div', 'abs-pane'); b.addEventListener('click', function () { show(i); }); return {b: b, p: p}; });
    function show(i) { panes.forEach(function (x, j) { x.p.style.display = i === j ? 'block' : 'none'; x.b.classList.toggle('on', i === j); x.b.setAttribute('aria-selected', i === j); }); if (!made[i]) { made[i] = 1; makers[i](panes[i].p, D); } }
    show(0);
  }

  function scoreTab(p, D) {
    var K = D.card, names = Object.keys(K.vars);
    var top = add(p, 'div', 'abs-ctls');
    var sP = control(top, T.preset, select([['good', T.presets.good], ['mid', T.presets.mid], ['late', T.presets.late]], 'mid'));
    var ctl = add(p, 'div', 'abs-ctls'), inputs = {};
    names.forEach(function (v) { var r = V[v] || [0, 1, 0.01, 2, [0, 0.5, 1]]; inputs[v] = control(ctl, T.vars[v] || v, range(r[0], r[1], r[2], r[4][1]));
      var K1 = K.vars[v];
      if (K1.n[K1.n.length - 1] > 0) { var w = el('label', {class: 'abs-miss'}); var cb = el('input', {type: 'checkbox'}); w.appendChild(cb); w.appendChild(document.createTextNode(' ' + T.missing)); inputs[v].input.parentNode.appendChild(w); inputs[v].miss = cb; } });
    var cards = add(p, 'div', 'abs-cards'), cP = card(cards, T.pts), cD = card(cards, T.pd), cB = card(cards, T.band);
    add(p, 'h4', null, T.why); var ol = add(p, 'ol', 'abs-why');
    var ch = new Chart(chart(p, T.bandT, 260), {type: 'bar', data: {labels: [], datasets: []}, options: opts(function (v) { return pct(v, 2); }, T.band)});
    add(p, 'p', 'abs-note', T.cardNote);
    var labels = K.bands.map(function (_, i) { return i === 0 ? '< ' + fmt(K.edges[0]) : i === K.edges.length ? '≥ ' + fmt(K.edges[i - 1]) : fmt(K.edges[i - 1]) + '–' + fmt(K.edges[i]); });
    var total = K.bands.reduce(function (s, b) { return s + b.n; }, 0);
    function upd() {
      var x = {};
      names.forEach(function (v) { var m = inputs[v].miss && inputs[v].miss.checked; x[v] = m ? null : +inputs[v].input.value; inputs[v].input.disabled = !!m; inputs[v].out.textContent = m ? T.missing : fmt(x[v], (V[v] || [0, 0, 0, 2])[3]); });
      var r = C.score(K.vars, x, K.ab), k = 0;
      while (k < K.edges.length && r.points >= K.edges[k]) k++;
      cP.v.textContent = fmt(r.points); cP.s.textContent = '';
      cD.v.textContent = pct(r.pd, 2); cD.s.textContent = fmt(r.pd / K.base_rate, r.pd < K.base_rate ? 2 : 1) + ' ' + T.times;
      cB.v.textContent = labels[k]; cB.s.textContent = pct(K.bands[k].n / total, 1) + ' ' + T.share;
      ol.innerHTML = r.parts.slice(0, 3).map(function (q) { return '<li>' + (T.vars[q.v] || q.v) + ': ' + fmt(q.lost, 0) + ' ' + T.lost + '</li>'; }).join('');
      ch.data.labels = labels;
      ch.data.datasets = [ds(T.bandPred, K.bands.map(function (b) { return b.pd; }), '#94a3b8', {borderWidth: 0, borderRadius: 3}),
        {label: T.bandObs, data: K.bands.map(function (b) { return b.rate; }), backgroundColor: K.bands.map(function (_, i) { return i === k ? '#be123c' : '#0f766e'; }), borderRadius: 3}];
      ch.update();
    }
    function preset() { var i = {good: 0, mid: 1, late: 2}[sP.input.value]; names.forEach(function (v) { if (inputs[v].miss) inputs[v].miss.checked = false; inputs[v].input.value = (V[v] || [0, 0, 0, 0, [0, 0, 0]])[4][i]; }); upd(); }
    sP.input.addEventListener('change', preset); names.forEach(function (v) { inputs[v].input.addEventListener('input', upd); if (inputs[v].miss) inputs[v].miss.addEventListener('change', upd); });
    preset();
  }

  function ageTab(p, D) {
    var vs = Object.keys(T.versions);
    var ctl = add(p, 'div', 'abs-ctls');
    var sK = control(ctl, T.model, select([['scorecard', T.kinds.scorecard], ['boosted', T.kinds.boosted]], 'scorecard'));
    var sM = control(ctl, T.metric, select(Object.keys(T.metrics).map(function (k) { return [k, T.metrics[k]]; }), 'auc'));
    var metricF = function (v) { return sM.input.value === 'mean_pd' ? pct(v, 2) : fmt(v, 3); };
    var ch = line(chart(p, T.ageT), opts(function (v) { return metricF(v); }));
    add(p, 'p', 'abs-note', T.ageNote);
    add(p, 'h4', null, T.stressT);
    var ctl2 = add(p, 'div', 'abs-ctls');
    var sF = control(ctl2, T.factor, range(1, 4, 0.05, 2)), sO = control(ctl2, T.mode, select([['all', T.modes.all], ['frozen limits', T.modes['frozen limits']]], 'frozen limits'));
    var cards = add(p, 'div', 'abs-cards'), cs = vs.map(function (v) { return card(cards, T.versions[v]); });
    add(p, 'p', 'abs-note', T.stressNote);
    add(p, 'h4', null, T.updT);
    var ctl3 = add(p, 'div', 'abs-ctls'), sV = control(ctl3, T.updVersion, select([['ratios', T.versions.ratios], ['pesos', T.versions.pesos]], 'ratios'));
    var cards3 = add(p, 'div', 'abs-cards'), us = Object.keys(T.upd), c3 = us.map(function (u) { return card(cards3, T.upd[u]); });
    var ch3 = line(chart(p, null, 280), opts(function (v) { return fmt(v, 2); }));
    add(p, 'p', 'abs-note', T.updNote);
    var ch4 = line(chart(p, T.driftT, 240), opts(function (v) { return pct(v, 0); }));
    add(p, 'p', 'abs-note', T.driftNote);
    ch4.data.labels = D.ageing.months.map(mon); ch4.data.datasets = vs.map(function (v) { return ds(T.versions[v], D.drift[v].above_010, COL[v]); }); ch4.update();
    function u1() {
      var k = sK.input.value, m = sM.input.value;
      ch.data.labels = D.ageing.months.map(mon);
      ch.data.datasets = vs.map(function (v) { return ds(T.versions[v], D.ageing.models[k + '|' + v][m], COL[v]); });
      if (m === 'mean_pd') ch.data.datasets.push(ds(T.obsRate, D.ageing.models[k + '|pesos'].rate, COL.obs, {borderDash: [5, 4]}));
      if (m === 'oe') ch.data.datasets.push(ds('', D.ageing.months.map(function () { return 1; }), COL.grey, {borderDash: [3, 4], pointRadius: 0, borderWidth: 1}));
      ch.update();
      var f = +sF.input.value, S = D.stress[k]; sF.out.textContent = fmt(f, 2);
      vs.forEach(function (v, i) { var q = S[v][sO.input.value]; cs[i].v.textContent = 'AUC ' + fmt(C.interp(q.factor, q.auc, f), 3); cs[i].s.textContent = T.metrics.oe + ' ' + fmt(C.interp(q.factor, q.oe, f), 2) + ' · PSI ' + fmt(C.interp(q.factor, q.psi, f), 3); });
      var U = D.update[k + '|' + sV.input.value], cols = ['#334155', '#b45309', '#6d28d9', '#0f766e'];
      ch3.data.labels = D.update_months.map(mon);
      ch3.data.datasets = us.map(function (u, i) { return ds(T.upd[u], U[u].oe, cols[i]); }).concat([ds('', D.update_months.map(function () { return 1; }), COL.grey, {borderDash: [3, 4], pointRadius: 0, borderWidth: 1})]);
      ch3.update();
      us.forEach(function (u, i) { var o = U[u].oe, e = o.reduce(function (s, v) { return s + Math.abs(Math.log(v)); }, 0) / o.length, a = U[u].auc.reduce(function (s, v) { return s + v; }, 0) / o.length; c3[i].v.textContent = fmt(e, 3); c3[i].s.textContent = T.updErr + ' · AUC ' + fmt(a, 3); });
    }
    [sK, sM, sF, sO, sV].forEach(function (s) { s.input.addEventListener('input', u1); s.input.addEventListener('change', u1); }); u1();
  }

  function vanishTab(p, D) {
    var W = D.vanish, X = T.van, ks = Object.keys(X.models), n = W.delta.length;
    var ctl = add(p, 'div', 'abs-ctls');
    var sM = control(ctl, T.model, select(ks.map(function (k) { return [k, X.models[k]]; }), 'scorecard|ratios'));
    var sS = control(ctl, X.seg, select([['auc', X.segs.auc], ['auc_current', X.segs.auc_current]], 'auc'));
    var sD = control(ctl, X.delta, range(0, n - 1, 1, 1));
    function name(i) { var d = W.delta[i]; return d === null ? X.all : d === 0 ? X.zero : d === 1 ? X.one : fmt(d) + ' ' + (PT ? 'vezes ' : '') + X.odds; }
    var cards = add(p, 'div', 'abs-cards'), c1 = card(cards, X.cAuc), c2 = card(cards, X.cUnk), c3 = card(cards, X.cRate), c4 = card(cards, X.cOe);
    var ch = line(chart(p, X.chT, 290), opts(function (v) { return fmt(v, 3); }, X.chX));
    add(p, 'h4', null, X.stT);
    table(add(p, 'div', 'abs-scroll'), X.stH, W.states.map(function (s) { return [X.st[s.state], fmt(s.rows), fmt(s.clients), fmt(s.months_left, 1), s.state === 'settled and closed' ? '0%' : pct(s.rate, 2)]; }));
    add(p, 'h4', null, X.scT);
    var box = add(p, 'div', 'abs-scroll');
    add(p, 'p', 'abs-note', X.note);
    var cols = {'scorecard|ratios': '#0f766e', 'scorecard|pesos': '#be123c', 'boosted|ratios': '#0369a1', 'boosted|pesos': '#b45309', 'days late only': COL.grey};
    function upd() {
      var m = sM.input.value, i = +sD.input.value, q = W[sS.input.value];
      sD.out.textContent = name(i);
      c1.v.textContent = fmt(q[m][i], 3); c1.s.textContent = X.pub + ' ' + fmt(q[m][0], 3);
      c2.v.textContent = pct(W.rate_unknown[i], 1); c2.s.textContent = fmt(W.unknown.rows) + ' ' + X.of;
      c3.v.textContent = pct(W.rate[i], 2); c3.s.textContent = X.pub + ' ' + pct(W.rate[0], 2);
      c4.v.textContent = W.oe[m] ? fmt(W.oe[m][i], 2) : '–'; c4.s.textContent = W.oe[m] ? X.pub + ' ' + fmt(W.oe[m][0], 2) : '';
      ch.data.labels = W.delta.map(function (d) { return d === null ? '∞' : fmt(d); });
      ch.data.datasets = ks.map(function (k) { return ds(X.models[k], q[k], cols[k], {borderWidth: k === m ? 3 : 1.5, pointRadius: W.delta.map(function (_, j) { return j === i ? 6 : 2; })}); });
      ch.update();
      box.innerHTML = '';
      var rows = Object.keys(X.sc).map(function (s) { var r = W.scenarios[s], v = r[m]; return [X.sc[s], fmt(v.auc, 3), v.lo === undefined ? '–' : fmt(v.lo, 3) + (PT ? ' a ' : ' to ') + fmt(v.hi, 3), pct(r.rate, 2)]; });
      rows.push([X.bounds, fmt(W.bounds[m].lo, 3) + (PT ? ' a ' : ' to ') + fmt(W.bounds[m].hi, 3), '–', '–']);
      table(box, X.scH, rows);
    }
    [sM, sS, sD].forEach(function (s) { s.input.addEventListener('input', upd); s.input.addEventListener('change', upd); }); upd();
  }

  function importTab(p, D) {
    var X = D.transfer, B = X.bootstrap, BC = X.bootstrap_current;
    add(p, 'h4', null, T.impT);
    function row(n, k, t) { var b = B[k], c = BC[k], q = t ? X.test[t] : null; return [n, fmt(b.auc, 3), fmt(b.lo, 3) + (PT ? ' a ' : ' to ') + fmt(b.hi, 3), c ? fmt(c.auc, 3) : '–', q ? pct(q.mean_pd, 2) : '–', q ? fmt(q.oe, 2) : '–']; }
    table(p, T.impH, [row(T.impN.free, 'imported, free signs'), row(T.impN.signs, 'imported', 'as it came'), row(T.impN.boost, 'imported, boosting'), row(T.impN.local, 'refit on Argentina', 'refit on Argentina'), row(T.impN.arrears, 'arrears only')]);
    var ctl = add(p, 'div', 'abs-ctls'), us = Object.keys(T.updates).filter(function (u) { return X.test[u] && X.test[u].deciles; });
    var sU = control(ctl, T.upd1, select(us.map(function (u) { return [u, T.updates[u]]; }), 'intercept'));
    var cal = new Chart(chart(p, T.calT, 300), {type: 'scatter', data: {datasets: []}, options: opts(function (v) { return pct(v, 1); }, T.pred, T.obs)});
    cal.options.scales.x.type = 'linear'; cal.options.scales.x.ticks.callback = function (v) { return pct(v, 1); };
    add(p, 'h4', null, T.curveT);
    var pts = X.curve.points, ctl2 = add(p, 'div', 'abs-ctls'), sB = control(ctl2, T.bads, range(0, pts.length - 1, 1, 2));
    var cards = add(p, 'div', 'abs-cards'), cs = T.curveCards.map(function (l) { return card(cards, l); });
    var cu = line(chart(p, null, 300), opts(function (v) { return fmt(v, 3); }, T.bads));
    add(p, 'h4', null, T.meansT);
    table(p, T.meansH, Object.keys(T.inputs).map(function (k) { return [T.inputs[k], fmt(X.means[k].taiwan, 3), fmt(X.means[k].argentina, 3)]; }));
    add(p, 'p', 'abs-note', T.impNote);
    function upd() {
      var d = X.test[sU.input.value].deciles, hi = Math.max.apply(null, d.map(function (q) { return Math.max(q.pred, q.obs); })) * 1.05;
      cal.data.datasets = [{label: T.updates[sU.input.value], data: d.map(function (q) { return {x: q.pred, y: q.obs}; }), backgroundColor: '#0f766e', pointRadius: 5},
        {type: 'line', label: T.ideal, data: [{x: 0, y: 0}, {x: hi, y: hi}], borderColor: COL.grey, borderDash: [5, 4], borderWidth: 1, pointRadius: 0}];
      cal.options.scales.x.max = hi; cal.options.scales.x.min = 0; cal.options.scales.y.min = 0; cal.options.scales.y.max = hi; cal.update();
      var i = +sB.input.value, q = pts[i]; sB.out.textContent = fmt(q.bads);
      cs[0].v.textContent = fmt(q.auc_local, 3); cs[0].s.textContent = T.curveCard + ' ' + fmt(q.bads) + (PT ? ' maus em ' : ' bads out of ') + fmt(q.clients) + (PT ? ' clientes' : ' clients');
      cs[1].v.textContent = pct(q.beats_imported_auc, 0); cs[1].s.textContent = T.curveImp + ' ' + fmt(X.curve.imported_auc, 3);
      cs[2].v.textContent = pct(q.beats_updated_ll, 0); cs[2].s.textContent = '';
      var best = Object.keys(q.choice).sort(function (a, b) { return q.choice[b] - q.choice[a]; })[0];
      cs[3].v.textContent = T.choice[best]; cs[3].s.textContent = pct(q.choice[best], 0);
      cu.data.labels = pts.map(function (z) { return fmt(z.bads); });
      cu.data.datasets = [ds('', pts.map(function (z) { return z.auc_lo; }), 'rgba(15,118,110,.25)', {pointRadius: 0, borderWidth: 0}),
        ds(T.curveLocal, pts.map(function (z) { return z.auc_hi; }), 'rgba(15,118,110,.25)', {pointRadius: 0, borderWidth: 0, fill: '-1'}),
        ds('', pts.map(function (z) { return z.auc_local; }), '#0f766e', {pointRadius: pts.map(function (_, j) { return j === i ? 7 : 3; })}),
        ds(T.curveImp, pts.map(function () { return X.curve.imported_auc; }), '#be123c', {borderDash: [5, 4], pointRadius: 0})];
      cu.update();
    }
    sU.input.addEventListener('change', upd); sB.input.addEventListener('input', upd); upd();
  }

  function macroTab(p, D) {
    var M = D.macro, I = M.irregularity, n = M.months.length - 1;
    function last(a) { for (var i = a.length - 1; i >= 0; i--) if (a[i] !== null) return i; return 0; }
    var cards = add(p, 'div', 'abs-cards'), c1 = card(cards, T.cards.infl), c2 = card(cards, T.cards.rate), c3 = card(cards, T.cards.irrP), c4 = card(cards, T.cards.irrC), c5 = card(cards, T.cards.since);
    var ir = last(M.loan_rate), ip = last(I.personal), ik = last(I.card);
    c1.v.textContent = fmt(M.inflation_yoy[n], 1) + '%'; c1.s.textContent = mon(M.months[n]);
    c2.v.textContent = fmt(M.loan_rate[ir], 1) + '%'; c2.s.textContent = mon(M.months[ir]);
    c3.v.textContent = fmt(I.personal[ip], 1) + '%'; c3.s.textContent = mon(I.months[ip]);
    c4.v.textContent = fmt(I.card[ik], 1) + '%'; c4.s.textContent = mon(I.months[ik]);
    c5.v.textContent = fmt(1 + M.cpi_since_2021, 1) + ' ' + T.x; c5.s.textContent = mon(M.months[n]);
    var a = line(chart(p, T.macT[0], 280), opts(function (v) { return fmt(v, 1); }));
    a.data.labels = M.months.map(mon); a.data.datasets = [ds(T.infl, M.inflation_yoy, '#be123c', {pointRadius: 0}), ds(T.rate, M.loan_rate, '#0369a1', {pointRadius: 0})]; a.update();
    var b = line(chart(p, T.macT[1], 280), opts(function (v) { return fmt(v, 1); }));
    b.data.labels = I.months.map(mon); b.data.datasets = [ds(T.irr.total, I.total, COL.obs, {pointRadius: 0}), ds(T.irr.personal, I.personal, '#be123c', {pointRadius: 0}), ds(T.irr.card, I.card, '#0f766e', {pointRadius: 0})]; b.update();
    var c = line(chart(p, T.macT[2].replace('{m}', mon(M.last_cpi)), 280), opts(function (v) { return fmt(v, 1); }));
    c.data.labels = M.months.map(mon); c.data.datasets = [ds(T.realP, M.real_personal, '#be123c', {pointRadius: 0}), ds(T.realC, M.real_card, '#0f766e', {pointRadius: 0})]; c.update();
    add(p, 'p', 'abs-note', T.macNote);
  }
})();
