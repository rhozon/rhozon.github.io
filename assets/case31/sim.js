/* Interactive part of the marketing measurement case. Plain JavaScript + Chart.js, from data.json
   (r/export_app.R). The planner's response, its optimizer and geo power run live in core.js. */
(function () {
  'use strict';
  var root = document.getElementById('mmb-app');
  if (!root || !window.MMB) return;
  var K = window.MMB;
  var SRC = root.getAttribute('data-src') || 'data.json';
  var PT = (document.documentElement.lang || '').toLowerCase().indexOf('pt') === 0 || /[?&]lang=pt/.test(location.search);
  var NA = PT ? 'n/d' : 'n/a';
  var LOC = PT ? 'pt-BR' : 'en-US';
  var COL = { truth: '#111827', M1: '#b45309', M5: '#7c3aed', M6: '#1d5fb0', A1: '#c2410c', A6: '#00785a', A7: '#7c3aed',
    cur: '#94a3b8', plan: '#1d5fb0', ok: '#00785a', bad: '#c2410c',
    region: { N: '#0f766e', NE: '#b45309', CO: '#7c3aed', SE: '#1d5fb0', S: '#be123c' } };

  // mcScen, the notes by scenario, states facts of the committed Monte Carlo run (time limit, replication
  // counts): review it after a new run; tests/js/page.test.js checks it against results/mc.
  var T = PT ? {
    loading: 'Carregando...', failed: 'Não foi possível carregar os dados. Recarregue a página para tentar de novo.',
    tabs: ['Planejador', 'Canais', 'Teste geográfico', 'Atribuição', 'Qualidade', 'Métodos', 'Baixar dados'],
    ch: { tv: 'TV', video: 'Vídeo online', social: 'Redes sociais', retarget: 'Retargeting', search_generic: 'Busca genérica',
      search_brand: 'Busca de marca', affiliate: 'Afiliados', base: 'Base' },
    reg: { N: 'Norte', NE: 'Nordeste', CO: 'Centro-Oeste', SE: 'Sudeste', S: 'Sul' },
    model: 'Modelo', models: { M1: 'Ingênuo: regressão log-log nacional (M1)', M5: 'Causal: MMM bayesiano hierárquico por UF (M5)',
      M6: 'Calibrado: M5 com os testes geográficos de 2024 (M6)' },
    objective: 'Objetivo', objectives: { mean: 'Média a posteriori', p20: 'Percentil 20 (cauteloso)' },
    totalMode: 'Total', totals: { fixed: 'Total fixo', free: 'Total livre' },
    optimize: 'Otimizar', optimizing: 'Otimizando no navegador...', reset: 'Voltar ao plano atual',
    marked: 'Planos marcados', mk: { current: 'Atual', O1: 'O1 regra do último clique', O2: 'O2 média do M5', O3: 'O3 média do M6',
      O4: 'O4 percentil 20 do M6', O5: 'O5 oráculo' },
    cards: ['Vendas incrementais (média)', 'Intervalo de 80%', 'Intervalo de 95%', 'Mudança contra o plano atual (média)',
      'Mudança, intervalo de 80%', 'Total do plano'],
    p20: 'Percentil 20', to: 'a',
    showTruth: 'Mostrar o gabarito',
    truthNone: 'O gabarito existe só para os planos marcados (atual e O1 a O5), cada um rodado no mundo simulado. Este plano não é nenhum deles, e a página não interpola gabarito.',
    truthHas: '{p}: vendas incrementais verdadeiras em 2025 de {v} (EP de Monte Carlo {se}); arrependimento contra O5, o plano oráculo, de {r} ({rp}).',
    optDone: 'Plano otimizado para {o} com total de {t}, em {n} passos de gradiente no navegador.',
    sayPlan: 'Cada controle é o orçamento de 2025 de um canal, nas unidades de plano do time, limitado a 30% para mais ou para menos do plano de 2025 do time para ele (o orçamento de 2024 crescido até 2025), que a página chama de plano atual; busca de marca para em 1,25 vez o plano nominal. Com o total fixo, mexer num canal move os outros na proporção dos planos atuais. O modelo lê cada plano como multiplicadores do ano de referência (2024) e devolve vendas incrementais por sorteio da posterior ({n} sorteios); os intervalos são desses sorteios. Otimizar roda no navegador uma subida de gradiente projetada, com os mesmos sorteios e limites, a partir de um só ponto: o plano atual ajustado ao total. O otimizador em R parte também de planos inclinados para cada canal, então no percentil 20 o plano do navegador pode ficar um pouco abaixo do dele (0,25% no caso testado).',
    sayM1: 'O M1 é uma regressão log-log: só chega a gasto zero extrapolando a própria forma, então a página mostra a mudança contra o plano atual e não o nível. Os sorteios do M1 vêm da distribuição amostral dos coeficientes.',
    hReg: ['Região', 'Gasto do plano', 'Parcela do gasto', 'Vendas incrementais (média)', 'Intervalo de 80%'],
    sayReg: 'O gasto por região segue a divisão de 2024 de cada canal. M5 e M6 somam as suas UFs; o M1 é nacional e é dividido pela parcela de cada região nas vendas de 2024; afiliados (só priori) seguem o custo de 2024 por região.',
    axSpend: 'Gasto (R$ milhões)', cur: 'Plano atual', plan: 'Este plano',
    horizon: 'Horizonte', horizons: { total: 'Efeito inteiro', short13: 'Primeiras 13 semanas' },
    sayIroas: 'iROAS de cada canal em 2024 (E1): vendas incrementais por real gasto, por método de MMM, contra o gabarito de desligar o canal no mundo simulado. Verde: o intervalo cobre o gabarito; laranja: não cobre.',
    hIroas0: 'Canal', truth: 'Gabarito',
    rankH: 'Crédito contra causa',
    hRank: ['Canal', 'Gabarito: parcela das vendas causadas', 'M1', 'M6', 'Último clique (A1): parcela do crédito', 'Markov (A6): parcela do crédito'],
    sayRank: 'Crédito contra causa: a parcela das vendas incrementais que cada canal de fato causou em 2024, como M1 e M6 a estimam (iROAS vezes gasto), e a parcela das conversões que o último clique (A1) e o modelo de Markov (A6) dão a cada canal nas jornadas observadas. Posição entre parênteses.',
    channel: 'Canal', sayCurve: 'Resposta das vendas de 2024 ao gasto de um canal, com os outros como foram comprados em 2024: o gabarito (E3, o mundo rodado de 0 a 2 vezes o gasto de 2024 do canal) contra M5 e M6 (média e intervalo).',
    axIncr: 'Vendas incrementais (R$ milhões)', series: 'Série',
    sayDecomp: 'Decomposição semanal das vendas pelo M6, 2022 a 2024: a contribuição de cada canal e a base, com intervalos de 90%. Afiliados entram só pela priori, porque os dados não separam o efeito deles da demanda; por isso as vendas médias deles ficam na base.',
    axWeek: 'Semana', axWeekly: 'Vendas por semana (R$ milhões)',
    weeks: 'Semanas', test: 'Teste', tests: { off: 'Desligar o canal', up: 'Aumentar o gasto' }, upBy: 'Aumento (%)',
    expected: 'iROAS esperado', clear: 'Limpar UFs', load: 'Carregar {t}',
    gCards: ['UFs tratadas', 'DP nulo do iROAS', 'Poder no iROAS esperado', 'MDE (iROAS, poder de 80%)', 'Efeito esperado nas vendas'],
    sayGeo: 'Clique nas UFs da grade para tratá-las. Poder e menor efeito detectável vêm de {n} testes placebo por célula, rodados em 2023 com controle sintético, por número de UFs tratadas (3 a 10) e semanas (4 a 10): só a contagem de UFs entra, a grade faz a média sobre quais UFs (regra base: estratos, teto do grupo, sem buffer). Teste bilateral com alfa de {a}. O iROAS esperado começa na estimativa do M6 para o canal em 2024.',
    sayUnits: 'A grade está em unidades de gasto retirado. Um teste que aumenta o gasto em X% muda só X% dele, então a página divide o DP nulo por |1 - escala| (por 0,5 num aumento de 50%). Cada canal tem o seu DP porque o mesmo erro nas vendas vira iROAS pelo gasto que o canal retiraria.',
    tvNote: 'As células de TV são otimistas: o desenho de TV de 2024 (T3) teve DP nulo {r1} vezes o da célula correspondente nas vendas ({r2} no iROAS). A diferença vem do buffer e do conjunto de UFs, não do estimador: o T3 tem buffer em volta das UFs tratadas e um conjunto delas, e a grade não tem buffer e faz a média sobre conjuntos de UFs. O T3 usa {d} e a grade usa {g}, mas nos sorteios placebo do próprio T3 os dois dão o mesmo DP nulo.',
    est: { asc: 'o controle sintético aumentado', scm: 'o controle sintético' },
    outside: 'A grade cobre de 3 a 10 UFs tratadas; escolha nesse intervalo.',
    scNote: 'O caminho do controle sintético de cada teste de 2024 não está nos resultados exportados; a página mostra só as estimativas.',
    hTests: ['Teste', 'Canal', 'Mudança', 'Semanas', 'UFs tratadas', 'DP nulo (iROAS)', 'MDE (iROAS)', 'Poder no esperado'],
    off: 'desligar', up: 'aumentar {x}',
    hEst: ['Método', 'Teste', 'Efeito (R$)', 'Intervalo', 'iROAS', 'Efeito verdadeiro', 'iROAS verdadeiro', 'Cobre'],
    sayEst: 'Estimativas dos testes de 2024 no ajuste principal (T1 sem máscara, T2 com máscara, T3 com máscara e buffer) contra o gabarito.',
    yes: 'sim', no: 'não',
    arm: 'Perda de sinal', arms: { none: 'Nenhuma (todo toque visto)', observed: 'A observada', heavy: 'Pesada ({h}% das compras sem rastreio)' },
    privacy: 'Privacidade', priv: { raw: 'Contagens brutas', 'eps=Inf': 'k = 50, sem ruído', 'eps=1': 'k = 50, ε = 1', 'eps=0.1': 'k = 50, ε = 0,1' },
    axShare: 'Parcela (%)', truthShare: 'Gabarito (E5)',
    hAttr: ['Método', 'Erro absoluto médio das parcelas', 'Spearman com o gabarito', 'Crédito total'],
    sayAttr: 'Parcela das conversões que cada método dá a cada canal contra a parcela das compras incrementais que cada canal de fato causou (E5). A perda de sinal esconde toques; a privacidade suprime jornadas mais raras que k = 50 e soma ruído com ε. O limite k = 50 foi aplicado a jornadas e a pessoas-semana, e não a pessoas, como pedia o desenho do estudo.',
    ghost: 'Holdout de anúncios fantasma (A9), só retargeting: {v} compras incrementais (intervalo de {lo} a {hi}) contra o gabarito de {t}.',
    clean: 'Limpeza dos dados', cleans: { careful: 'Com limpeza (marts cuidadosos)', careless: 'Sem limpeza (marts descuidados)' },
    hQual: ['Canal', 'iROAS (M5)', 'Intervalo', 'Gabarito', 'Cobre', 'Efeito da limpeza'],
    sayQual: 'O mesmo M5 ajustado nos marts com as checagens dos dados brutos (exportação duplicada, erro de centavos, tráfego de robôs, fuso horário deslocado, conferência contra a fatura) e sem elas. A última coluna é o quanto a limpeza move o iROAS de cada canal em 2024.',
    hClass: ['Canal', 'Regras nos nomes', 'Embeddings', 'Só a priori da plataforma', 'Embeddings, revisor simulado', 'Rótulos verdadeiros', 'Gabarito'],
    sayClass: 'iROAS do M5 quando o canal de cada campanha vem de regras nos nomes, de embeddings de texto, só da priori da plataforma, de embeddings conferidos por um revisor simulado, que dá o rótulo certo a toda campanha da fila, ou dos rótulos verdadeiros. Ajustado de novo com o mesmo dado e a mesma semente, cada braço repete os sorteios, a menos que se troque uma cadeia da primeira etapa, o que os diagnósticos sinalizam. O modelo de cada braço empilha duas formas de curva que preveem igualmente bem as semanas fora da amostra; nos braços de embeddings e de priori, as duas formas dão iROAS que diferem em até um quarto (embeddings) e dois quintos (priori), então pesa qual forma o empilhamento favorece. Escolher entre formas igualmente boas é frágil: leia as diferenças entre esses braços com isso em mente.',
    scen: 'Cenário', estimand: 'Estimando', all: 'Todos', flagged: 'Tabela sinalizada (todo ajuste bayesiano conta)',
    hMc: ['Método', 'Estimando', 'Canal', 'Viés', 'EP de MC do viés', 'Cobertura', 'EP de MC da cobertura', 'REQM', 'Réplicas com nota', 'Réplicas que falharam'],
    sayMc: 'Viés, REQM e cobertura sobre as réplicas de cada cenário, como em Morris, White and Crowther (2019). EP de MC é o erro de Monte Carlo da própria medida. Réplicas que falharam quebraram a regra de convergência ou não deram estimativa e ficam fora do viés e da cobertura. Cobertura em verde fica a até duas vezes o erro padrão de uma cobertura verdadeira de 95% nas réplicas avaliadas; com poucas réplicas a faixa é larga.',
    notesH: 'Como o Monte Carlo foi rodado', mcNone: 'Este cenário não tem tabela sinalizada.',
    scenarios: { a: 'a: base', b: 'b: verba planejada pela previsão de venda', c: 'c: colinearidade alta, tudo ligado junto',
      d: 'd: perda de sinal forte e ruído de privacidade', e: 'e: resposta fora da forma dos modelos (limiar de alcance, sinergia forte entre TV e busca)',
      f: 'f: anunciante pequeno (5 UFs, 2 anos)' },
    estimands: { E1_short13: 'iROAS 2024, primeiras 13 semanas', E1_total: 'iROAS 2024, efeito inteiro', E2: 'ROAS marginal (10% a mais de verba)',
      E4_iroas: 'iROAS do teste geográfico', E4_lift: 'Efeito do teste geográfico nas vendas', E5_share: 'Parcela das compras incrementais nas jornadas',
      E5_level: 'Compras incrementais nas jornadas (retargeting)' },
    flaggedNote: 'Esta tabela dá nota a todo ajuste bayesiano, inclusive os que quebraram a regra de convergência (R-hat acima de 1,01, tamanho efetivo de amostra abaixo de 400 ou mais de 1% de transições divergentes); a tabela principal mantém a regra.',
    indicative: '{m} tem só as réplicas de uma primeira rodada curta: leia as linhas dele como indicativas, não como estimativa de Monte Carlo.',
    mcNotes: [
      'Cada réplica é um novo mundo simulado, com nota contra o próprio gabarito, calculado por intervenção com os mesmos números aleatórios, e com os testes geográficos sorteados de novo.',
      '{n} réplicas com nota para os métodos rápidos (atribuição, regressões, controle sintético); os MMMs bayesianos (M4, M5, M6) têm bem menos ou nenhuma, nas colunas de réplicas.',
      'As parcelas da atribuição não têm cobertura: um intervalo de bootstrap do crédito não é um intervalo da parcela verdadeira.',
      'As réplicas de atribuição simulam 200 mil pessoas cada, só com a perda de sinal observada.'
    ],
    mcGeo: 'O iROAS dos métodos geográficos divide o efeito estimado pelo gasto mudado como foi observado; o gabarito divide o efeito verdadeiro pelo gasto mudado verdadeiro, então no teste de desligar a TV (T3) os dois diferem de 18% a 22% mesmo com o efeito estimado sem erro.',
    mcScen: {
      a: [], b: ['Nenhuma réplica do MMM bayesiano rodou neste cenário: o limite de 12 horas acabou antes.'],
      c: ['Sem MMM bayesiano neste cenário: a regra de tempo do estudo o roda só nos cenários a, b, e e f.'],
      d: ['Sem MMM bayesiano neste cenário: a regra de tempo do estudo o roda só nos cenários a, b, e e f.',
        'Os métodos rápidos rodaram 100 réplicas nos cenários a a c e, de d a f, quantas couberam no limite de 12 horas.'],
      e: ['Nenhuma réplica do MMM bayesiano rodou neste cenário: o limite de 12 horas acabou antes.',
        'Os métodos rápidos rodaram 100 réplicas nos cenários a a c e, de d a f, quantas couberam no limite de 12 horas.'],
      f: ['Sem linhas de teste geográfico: um anunciante com 5 UFs não cumpre o desenho dos testes (só o teste de busca de marca pede 6 UFs tratadas e 8 de controle), então o cenário f não roda testes geográficos, e o M6, calibrado neles, não aparece.',
        'Os métodos rápidos rodaram 100 réplicas nos cenários a a c e, de d a f, quantas couberam no limite de 12 horas.']
    },
    attrLabels: { A1: 'último clique', A6: 'cadeia de Markov, efeito de remoção', A7: 'valores de Shapley nos caminhos', A9: 'holdout de anúncios fantasma' },
    optFail: 'O otimizador não achou um plano dentro dos limites com este total.',
    stH: 'Para ler os números',
    st: [
      'A empresa, os canais, o gasto e os clientes são simulados; as âncoras do IBGE (população, demanda do varejo) são reais.',
      '15 UFs (AC, AL, AM, AP, MA, MS, MT, PA, PB, PI, RN, RO, RR, SE, TO) usam a demanda do varejo total como aproximação: a tabela 2759 da PMC existe para só 12 UFs.',
      'Um novo ajuste com a mesma semente reproduz os sorteios bit a bit sempre que nenhuma cadeia da primeira etapa precisa ser substituída; nenhum dos ajustes por trás destes números teve cadeia substituída.',
      'M5 e M6 empilham duas formas de curva que preveem igualmente bem as semanas fora da amostra. O empilhamento põe quase todo o peso numa delas, então o intervalo da TV é só o dessa forma e cobre o gabarito menos vezes. Escolher entre duas formas igualmente boas é frágil; a página mostra o resultado como ele é, em vez de mudar a regra de empilhamento depois de ver o gabarito.',
      'O M6 erra a busca de marca: com afiliados só na priori, a busca de marca absorve demanda, e o teste de busca de marca de 2024 (T1) é ruidoso demais para puxá-la de volta.',
      'Afiliados entram no M5 e no M6 só pela priori: os dados não separam o efeito deles da demanda.'
    ],
    stMc: [
      'Os ajustes bayesianos do Monte Carlo foram rodados com uma versão anterior do código de ajuste, em que um ajuste com semente nem sempre se repetia bit a bit; rodá-los de novo dá sorteios diferentes. A parte bayesiana é rala ({b} réplicas no cenário a).',
      'Toda réplica usa o mapeamento verdadeiro de campanhas para canais, então o Monte Carlo mede o erro dos estimadores, não o erro de classificar as campanhas, que é medido no mundo principal.',
      'O limite k = 50 da atribuição foi aplicado a jornadas e a pessoas-semana, e não a pessoas, como pedia o desenho do estudo.'
    ],
    gaps: 'Lacunas: o caminho do controle sintético dos testes de 2024 não está nos resultados exportados.',
    dlSay: 'Painel observado de 27 UFs por 52 semanas de 2024 ({n} linhas): vendas, pedidos, visitas, buscas pela marca, índice de demanda do varejo, profundidade de promoção, gasto por canal e GRP de TV. O estado escondido do mundo simulado (demanda de base, promoções do concorrente, memória de marca, rótulos verdadeiros das campanhas, jornadas não rastreadas) não está nele.',
    dl: 'Baixar a amostra de 52 semanas (CSV)'
  } : {
    loading: 'Loading...', failed: 'Could not load the data. Reload the page to try again.',
    tabs: ['Planner', 'Channels', 'Geo test', 'Attribution', 'Quality', 'Methods', 'Download'],
    ch: { tv: 'TV', video: 'Online video', social: 'Social', retarget: 'Retargeting', search_generic: 'Generic search',
      search_brand: 'Brand search', affiliate: 'Affiliates', base: 'Base' },
    reg: { N: 'North', NE: 'Northeast', CO: 'Center-West', SE: 'Southeast', S: 'South' },
    model: 'Model', models: { M1: 'Naive: national log-log regression (M1)', M5: 'Causal: hierarchical Bayesian MMM by UF (M5)',
      M6: 'Calibrated: M5 with the 2024 geo tests (M6)' },
    objective: 'Objective', objectives: { mean: 'Posterior mean', p20: '20th percentile (cautious)' },
    totalMode: 'Total', totals: { fixed: 'Total fixed', free: 'Total free' },
    optimize: 'Optimize', optimizing: 'Optimizing in the browser...', reset: 'Back to the current plan',
    marked: 'Marked plans', mk: { current: 'Current', O1: 'O1 last-click rule', O2: 'O2 M5 mean', O3: 'O3 M6 mean',
      O4: 'O4 M6 20th percentile', O5: 'O5 oracle' },
    cards: ['Incremental sales (mean)', '80% interval', '95% interval', 'Change against the current plan (mean)',
      'Change, 80% interval', 'Plan total'],
    p20: '20th percentile', to: 'to',
    showTruth: 'Show the truth',
    truthNone: 'The truth exists only for the marked plans (current and O1 to O5), each run in the simulated world. This plan is none of them, and the page interpolates no truth.',
    truthHas: '{p}: true incremental sales in 2025 of {v} (Monte Carlo SE {se}); regret against O5, the oracle plan, of {r} ({rp}).',
    optDone: 'Plan optimized for the {o} at a total of {t}, in {n} gradient steps in the browser.',
    sayPlan: 'Each slider is one channel\'s 2025 budget in the team\'s plan units, held within 30% either way of the team\'s 2025 plan for it (its 2024 budget grown to 2025), which the page calls the current plan; brand search stops at 1.25 times its nominal plan. With the total fixed, moving one channel moves the others in proportion to their current plans. The model reads each plan as multipliers of its reference year (2024) and returns incremental sales by posterior draw ({n} draws); the intervals are of those draws. Optimize runs projected gradient ascent in the browser, on the same draws and limits, from one start: the current plan scaled to the total. The R optimizer also starts from plans tilted towards each channel, so on the 20th percentile the browser\'s plan can land slightly short of R\'s (0.25% in the tested case).',
    sayM1: 'M1 is a log-log regression: it reaches zero spend only by extrapolating its own form, so the page shows its change against the current plan and no level. M1\'s draws come from the sampling distribution of its coefficients.',
    hReg: ['Region', 'Plan spend', 'Share of spend', 'Incremental sales (mean)', '80% interval'],
    sayReg: 'Spend by region follows each channel\'s 2024 split by region. M5 and M6 add up their UFs; M1 is national and is split by each region\'s share of 2024 sales; affiliates (prior only) follow their 2024 cost by region.',
    axSpend: 'Spend (R$ millions)', cur: 'Current plan', plan: 'This plan',
    horizon: 'Horizon', horizons: { total: 'Whole effect', short13: 'First 13 weeks' },
    sayIroas: 'iROAS of each channel over 2024 (E1): incremental sales per real of spend, by MMM method, against the truth from switching the channel off in the simulated world. Green: the interval covers the truth; orange: it misses.',
    hIroas0: 'Channel', truth: 'Truth',
    rankH: 'Credit against cause',
    hRank: ['Channel', 'Truth: share of sales caused', 'M1', 'M6', 'Last click (A1): share of credit', 'Markov (A6): share of credit'],
    sayRank: 'Credit against cause: the share of incremental sales each channel truly caused in 2024, as M1 and M6 estimate it (iROAS times spend), and the share of conversions last click (A1) and the Markov model (A6) credit to each channel in observed journeys. Rank in parentheses.',
    channel: 'Channel', sayCurve: 'Response of 2024 sales to one channel\'s spend, the others as bought in 2024: the truth (E3, the world run at 0 to 2 times the channel\'s 2024 spend) against M5 and M6 (mean and interval).',
    axIncr: 'Incremental sales (R$ millions)', series: 'Series',
    sayDecomp: 'M6\'s weekly sales decomposition, 2022 to 2024: each channel\'s contribution and the base, with 90% intervals. Affiliates enter through a prior only, because the data cannot separate their effect from demand, so their average sales sit in the base.',
    axWeek: 'Week', axWeekly: 'Sales per week (R$ millions)',
    weeks: 'Weeks', test: 'Test', tests: { off: 'Switch the channel off', up: 'Raise spend' }, upBy: 'Raise (%)',
    expected: 'Expected iROAS', clear: 'Clear UFs', load: 'Load {t}',
    gCards: ['Treated UFs', 'Null SD of the iROAS', 'Power at the expected iROAS', 'MDE (iROAS, 80% power)', 'Expected lift in sales'],
    sayGeo: 'Click UFs on the grid to treat them. Power and the smallest detectable effect come from {n} placebo tests per cell, run on 2023 with synthetic controls, by number of treated UFs (3 to 10) and weeks (4 to 10): only the count of UFs enters, the grid averages over which UFs (base rule: strata, pool cap, no buffer). Two-sided test at alpha {a}. The expected iROAS starts at M6\'s estimate for the channel over 2024.',
    sayUnits: 'The grid is in units of spend removed. A test that raises spend by X% changes only X% of it, so the page divides the null SD by |1 - scale| (by 0.5 for a 50% raise). Each channel has its own SD because the same error in sales becomes iROAS through the spend the channel would remove.',
    tvNote: 'TV cells are optimistic: TV\'s own 2024 design (T3) had a null SD {r1} times the matching cell\'s in sales ({r2} in iROAS). The gap comes from the buffer and the set of UFs, not the estimator: T3 has a buffer around its treated UFs and one set of them, while the grid has no buffer and averages over sets of UFs. T3 uses {d} and the grid {g}, but on T3\'s own placebo draws the two give the same null SD.',
    est: { asc: 'the augmented synthetic control', scm: 'the synthetic control' },
    outside: 'The grid covers 3 to 10 treated UFs; pick within that range.',
    scNote: 'The synthetic-control path of each 2024 test is not in the exported results; the page shows the estimates only.',
    hTests: ['Test', 'Channel', 'Change', 'Weeks', 'Treated UFs', 'Null SD (iROAS)', 'MDE (iROAS)', 'Power at expected'],
    off: 'switch off', up: 'raise {x}',
    hEst: ['Method', 'Test', 'Lift (R$)', 'Interval', 'iROAS', 'True lift', 'True iROAS', 'Covers'],
    sayEst: 'Estimates of the 2024 tests in the main setting (T1 unmasked, T2 masked, T3 masked with a buffer) against the truth.',
    yes: 'yes', no: 'no',
    arm: 'Signal loss', arms: { none: 'None (every touch seen)', observed: 'As observed', heavy: 'Heavy ({h}% of purchases untracked)' },
    privacy: 'Privacy', priv: { raw: 'Raw counts', 'eps=Inf': 'k = 50, no noise', 'eps=1': 'k = 50, ε = 1', 'eps=0.1': 'k = 50, ε = 0.1' },
    axShare: 'Share (%)', truthShare: 'Truth (E5)',
    hAttr: ['Method', 'Mean absolute error of shares', 'Spearman with the truth', 'Total credit'],
    sayAttr: 'Share of conversions each method credits to each channel against the share of incremental purchases each channel truly caused (E5). Signal loss hides touches; privacy suppresses journeys rarer than k = 50 and adds noise at ε. The k = 50 threshold was applied to journeys and to person-weeks, not to people as the study design asked.',
    ghost: 'Ghost-ads holdout (A9), retargeting only: {v} incremental purchases (interval {lo} to {hi}) against the truth of {t}.',
    clean: 'Data cleaning', cleans: { careful: 'Cleaned (careful marts)', careless: 'Not cleaned (careless marts)' },
    hQual: ['Channel', 'iROAS (M5)', 'Interval', 'Truth', 'Covers', 'Effect of cleaning'],
    sayQual: 'The same M5 fitted on marts with the raw-data checks (a duplicated export, a cents error, bot traffic, a shifted time zone, reconciliation against the invoice) and without them. The last column is how far cleaning moves each channel\'s 2024 iROAS.',
    hClass: ['Channel', 'Rules on names', 'Embeddings', 'Platform prior only', 'Embeddings, simulated reviewer', 'True labels', 'Truth'],
    sayClass: 'M5\'s iROAS when each campaign\'s channel comes from rules on its name, text embeddings, the platform prior only, embeddings checked by a simulated reviewer that gives the true label to every queued campaign, or the true labels. Fitted again with the same data and seed, each arm repeats its draws unless a first-stage chain is replaced, which the diagnostics flag. Each arm\'s model stacks two curve shapes that predict held-out weeks equally well; for the embedding and prior arms the two shapes give iROAS up to a quarter (embeddings) and two fifths (prior) apart, so which shape the stacking favours matters. Choosing between equally good shapes is fragile: read differences between those arms with that in mind.',
    scen: 'Scenario', estimand: 'Estimand', all: 'All', flagged: 'Flagged table (every Bayesian fit counts)',
    hMc: ['Method', 'Estimand', 'Channel', 'Bias', 'MC SE of bias', 'Coverage', 'MC SE of coverage', 'RMSE', 'Reps scored', 'Reps failed'],
    sayMc: 'Bias, RMSE and coverage over the reps of each scenario, after Morris, White and Crowther (2019). MC SE is the Monte Carlo error of the measure itself. Failed reps broke the convergence rule or gave no estimate and stay out of bias and coverage. Coverage in green is within twice the standard error of a true 95% coverage over the reps scored; with few reps that range is wide.',
    notesH: 'How the Monte Carlo was run', mcNone: 'This scenario has no flagged table.',
    scenarios: { a: 'a: base', b: 'b: spend planned from the sales forecast', c: 'c: high collinearity, everything moving together',
      d: 'd: heavy signal loss and privacy noise', e: 'e: response outside the models\' shape (reach threshold, strong TV and search synergy)',
      f: 'f: small advertiser (5 UFs, 2 years)' },
    estimands: { E1_short13: 'iROAS 2024, first 13 weeks', E1_total: 'iROAS 2024, whole effect', E2: 'Marginal ROAS (10% more budget)',
      E4_iroas: 'Geo test iROAS', E4_lift: 'Geo test lift in sales', E5_share: 'Share of incremental purchases in the journeys',
      E5_level: 'Incremental purchases in the journeys (retargeting)' },
    flaggedNote: 'This table scores every Bayesian fit, including those that broke the convergence rule (R-hat above 1.01, bulk effective sample size below 400, or more than 1% divergent transitions); the main table keeps the rule.',
    indicative: '{m} has only the replications of a short first run: read its rows as indicative, not as a Monte Carlo estimate.',
    mcNotes: [
      'Each replication is a new simulated world, scored against its own truth, computed by intervention with the same random numbers, and with its geo tests drawn again.',
      '{n} replications scored for the fast methods (attribution, regressions, synthetic controls); the Bayesian MMMs (M4, M5, M6) have far fewer or none, in the replication columns.',
      'Attribution shares have no coverage: a bootstrap interval of credit is not an interval of the true share.',
      'Attribution replications simulate 200,000 people each, with the observed signal loss only.'
    ],
    mcGeo: 'The geo methods\' iROAS divides the estimated lift by the spend changed as observed; the truth divides the true lift by the true spend changed, so on the TV switch-off test (T3) the two differ by 18% to 22% even with a perfect lift estimate.',
    mcScen: {
      a: [], b: ['No Bayesian MMM replication ran on this scenario: the 12-hour time limit ran out first.'],
      c: ['No Bayesian MMM on this scenario: the study\'s time rule runs it on scenarios a, b, e and f only.'],
      d: ['No Bayesian MMM on this scenario: the study\'s time rule runs it on scenarios a, b, e and f only.',
        'The fast methods ran 100 replications on scenarios a to c and, on d to f, as many as fit within the 12-hour limit.'],
      e: ['No Bayesian MMM replication ran on this scenario: the 12-hour time limit ran out first.',
        'The fast methods ran 100 replications on scenarios a to c and, on d to f, as many as fit within the 12-hour limit.'],
      f: ['No geo test rows: a 5-UF advertiser cannot meet the test design (the brand-search test alone needs 6 treated UFs and 8 controls), so scenario f runs no geo tests, and M6, calibrated on them, is absent.',
        'The fast methods ran 100 replications on scenarios a to c and, on d to f, as many as fit within the 12-hour limit.']
    },
    attrLabels: { A1: 'last click', A6: 'Markov chain, removal effect', A7: 'Shapley values on paths', A9: 'ghost-ads holdout' },
    optFail: 'The optimizer found no plan within the limits at this total.',
    stH: 'Reading the numbers',
    st: [
      'The company, its channels, spend and customers are simulated; the IBGE anchors (population, retail demand) are real.',
      '15 UFs (AC, AL, AM, AP, MA, MS, MT, PA, PB, PI, RN, RO, RR, SE, TO) use total retail demand as a proxy: PMC table 2759 exists for only 12 UFs.',
      'A fit run again with the same seed reproduces its draws bit for bit whenever no first-stage chain has to be replaced; none of the fits behind these numbers had a chain replaced.',
      'M5 and M6 stack two curve shapes that predict held-out weeks equally well. The stacking puts nearly all weight on one of them, so the TV interval is that shape\'s alone and covers the truth less often. Choosing between two equally good shapes is fragile; the page shows the result as it is instead of changing the stacking rule after seeing the truth.',
      'M6 misses brand search: with affiliates on a prior only, brand search absorbs demand, and the 2024 brand-search test (T1) is too noisy to pull it back.',
      'Affiliates enter M5 and M6 through a prior only: the data cannot separate their effect from demand.'
    ],
    stMc: [
      'The Bayesian Monte Carlo fits were run with an earlier version of the fitting code, in which a seeded fit did not always repeat bit for bit; running them again gives different draws. The Bayesian part is thin ({b} replications in scenario a).',
      'Every replication uses the true campaign-to-channel mapping, so the Monte Carlo measures estimator error, not the error of classifying campaigns, which is measured on the main world.',
      'The attribution\'s k = 50 threshold was applied to journeys and to person-weeks, not to people as the study design asked.'
    ],
    gaps: 'Gaps: the synthetic-control path of the 2024 tests is not in the exported results.',
    dlSay: 'Observed panel of 27 UFs by 52 weeks of 2024 ({n} rows): sales, orders, visits, brand queries, retail demand index, promotion depth, spend by channel and TV GRP. The hidden state of the simulated world (base demand, competitor promotions, brand memory, true campaign labels, untracked journeys) is not in it.',
    dl: 'Download the 52-week sample (CSV)'
  };

  // ---------------------------------------------------------------- helpers
  function nf(x, d) { if (x === null || x === undefined || !isFinite(x)) return NA; var r = Number(Number(x).toFixed(d || 0)) || 0; return r.toLocaleString(LOC, { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function pct(x, d) { return (x === null || x === undefined || !isFinite(x)) ? NA : nf(100 * x, d) + '%'; }
  function money(x, d) { if (x === null || x === undefined || !isFinite(x)) return NA; var v = nf(x / 1e6, d === undefined ? 1 : d); return PT ? 'R$ ' + v + ' mi' : 'R$' + v + 'M'; }
  function signed(s, x) { return (x > 0 ? '+' : '') + s; }
  function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (_, k) { return o[k]; }); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined && html !== null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function cards(list) {
    var box = el('div', 'mmb-cards');
    list.forEach(function (c) { var d = el('div', 'mmb-card'); d.appendChild(el('div', 'mmb-card-l', esc(c[0]))); d.appendChild(el('div', 'mmb-card-v', c[1])); box.appendChild(d); });
    return box;
  }
  function table(head, rows) {
    var t = el('table', 'mmb-table'), tr = el('tr');
    head.forEach(function (h) { tr.appendChild(el('th', null, esc(h))); }); t.appendChild(tr);
    rows.forEach(function (r) { var x = el('tr'); r.forEach(function (v) { x.appendChild(el('td', null, v)); }); t.appendChild(x); });
    var w = el('div', 'mmb-scroll'); w.appendChild(t); return w;
  }
  function ctl(label, input) { var w = el('label', 'mmb-ctl'); w.appendChild(el('span', null, esc(label))); w.appendChild(input); return w; }
  function select(opts, val) {
    var s = el('select'); opts.forEach(function (o) { var x = el('option', null, esc(o[1])); x.value = o[0]; if (String(o[0]) === String(val)) x.selected = true; s.appendChild(x); });
    return s;
  }
  function check(label, on) { var w = el('label', 'mmb-check'), c = el('input'); c.type = 'checkbox'; c.checked = !!on; w.appendChild(c); w.appendChild(el('span', null, esc(label))); return { box: w, input: c }; }
  function say(pane, text) { pane.appendChild(el('p', 'mmb-say', esc(text))); }
  function note(pane, text) { pane.appendChild(el('p', 'mmb-note', esc(text))); }
  function rows(cols) {   // a data frame by column to records
    var keys = Object.keys(cols), n = keys.length ? [].concat(cols[keys[0]]).length : 0, out = [];
    for (var i = 0; i < n; i++) { var r = {}; keys.forEach(function (k) { r[k] = [].concat(cols[k])[i]; }); out.push(r); }
    return out;
  }
  function covered(c, s) { return c === null || c === undefined ? s : '<span style="color:' + (c ? COL.ok : COL.bad) + '">' + s + '</span>'; }
  function rank(vals) {   // 1 = largest; null stays null
    var idx = vals.map(function (v, i) { return i; }).filter(function (i) { return vals[i] !== null && isFinite(vals[i]); });
    idx.sort(function (a, b) { return vals[b] - vals[a]; });
    var r = vals.map(function () { return null; }); idx.forEach(function (i, k) { r[i] = k + 1; }); return r;
  }
  function shareOf(vals) { var s = 0; vals.forEach(function (v) { if (v !== null && isFinite(v)) s += v; }); return vals.map(function (v) { return v === null || !isFinite(v) || !s ? null : v / s; }); }
  var charts = [];
  function chart(box, cfg) { if (!window.Chart) return null; var c = el('canvas'); box.appendChild(c); cfg.options = cfg.options || {}; cfg.options.locale = LOC; var ch = new window.Chart(c, cfg); charts.push(ch); return ch; }
  function band(label, xs, lo, hi, color) {   // two datasets drawing an interval band
    return [{ label: label + ' lo', data: xs.map(function (x, i) { return { x: x, y: lo[i] }; }), borderWidth: 0, pointRadius: 0, fill: false, borderColor: 'transparent' },
      { label: label + ' hi', data: xs.map(function (x, i) { return { x: x, y: hi[i] }; }), borderWidth: 0, pointRadius: 0, fill: '-1', borderColor: 'transparent', backgroundColor: color + '22' }];
  }
  var hideBand = { labels: { filter: function (it) { return !/ (lo|hi)$/.test(it.text); } } };

  // ---------------------------------------------------------------- Planner
  function plannerTab(D, pane) {
    var P = D.plan, chans = D.channels, current = P.current;
    var box = K.box(current, P.max_change, P.tv_min, P.cap);
    var st = { model: 'M6', objective: 'mean', mode: 'fixed', plan: Object.assign({}, current), truth: false, msg: '' };
    var baseCache = {};
    function baseOf(m) { if (!baseCache[m]) baseCache[m] = K.response(D.models[m], K.planMult(current, current, D.models[m].k)).draws; return baseCache[m]; }
    function total() { var s = 0; chans.forEach(function (c) { s += st.plan[c]; }); return s; }

    var ctls = el('div', 'mmb-ctls');
    var mS = select(['M1', 'M5', 'M6'].map(function (m) { return [m, T.models[m]]; }), st.model);
    var oS = select([['mean', T.objectives.mean], ['p20', T.objectives.p20]], st.objective);
    var tS = select([['fixed', T.totals.fixed], ['free', T.totals.free]], st.mode);
    ctls.appendChild(ctl(T.model, mS)); ctls.appendChild(ctl(T.objective, oS)); ctls.appendChild(ctl(T.totalMode, tS));
    pane.appendChild(ctls);
    var btns = el('div', 'mmb-btns');
    var opt = el('button', 'mmb-main', esc(T.optimize)); btns.appendChild(opt);
    var rst = el('button', null, esc(T.reset)); btns.appendChild(rst);
    pane.appendChild(btns);
    var mk = el('div', 'mmb-btns'); mk.appendChild(el('span', 'mmb-lab', esc(T.marked)));
    D.marked.forEach(function (m) {
      var b = el('button', null, esc(T.mk[m.name] || m.name));
      b.onclick = function () { st.plan = K.clampPlan(m.spend, box); st.msg = ''; sync(); };
      mk.appendChild(b);
    });
    pane.appendChild(mk);
    var sl = el('div', 'mmb-sliders'), inputs = {}, labels = {};
    chans.forEach(function (c) {
      var w = el('label', 'mmb-ctl'), head = el('span', null, esc(T.ch[c]) + ' ');
      labels[c] = el('em', 'mmb-val'); head.appendChild(labels[c]); w.appendChild(head);
      var r = el('input'); r.type = 'range'; r.min = box.lower[c]; r.max = box.upper[c]; r.step = (box.upper[c] - box.lower[c]) / 400;
      r.value = st.plan[c]; inputs[c] = r; w.appendChild(r); sl.appendChild(w);
      r.oninput = function () {
        var p = Object.assign({}, st.plan); p[c] = +r.value;
        st.plan = st.mode === 'fixed' ? K.project(p, box, P.total, [c]) : K.clampPlan(p, box);
        st.msg = ''; sync();
      };
    });
    pane.appendChild(sl);
    var msg = el('p', 'mmb-note'); pane.appendChild(msg);
    var out = el('div'); pane.appendChild(out);
    var tr = check(T.showTruth, st.truth); pane.appendChild(tr.box);
    var truthOut = el('p', 'mmb-truth'); pane.appendChild(truthOut);
    var cbox = el('div', 'mmb-chart'); pane.appendChild(cbox);
    var regOut = el('div'); pane.appendChild(regOut);
    say(pane, fill(T.sayPlan, { n: D.meta.n_draws }));
    var m1note = el('p', 'mmb-note', esc(T.sayM1)); pane.appendChild(m1note);
    say(pane, T.sayReg);
    var ch = chart(cbox, { type: 'bar', data: { labels: chans.map(function (c) { return T.ch[c]; }), datasets: [
      { label: T.cur, data: chans.map(function (c) { return current[c] / 1e6; }), backgroundColor: COL.cur },
      { label: T.plan, data: [], backgroundColor: COL.plan }] },
      options: { animation: false, maintainAspectRatio: false, scales: { y: { beginAtZero: true, title: { display: true, text: T.axSpend } } } } });

    var pending = false;
    function sync() {
      chans.forEach(function (c) { inputs[c].value = st.plan[c]; labels[c].textContent = money(st.plan[c]); });
      if (!pending) { pending = true; (window.requestAnimationFrame || setTimeout)(function () { pending = false; draw(); }); }
    }
    function draw() {
      var model = D.models[st.model], r = K.response(model, K.planMult(st.plan, current, model.k)), v = r.draws, b = baseOf(st.model);
      var diff = Array.prototype.map.call(v, function (x, i) { return x - b[i]; });
      var q = function (a, p) { return K.quantile(a, p); };
      var lvl = st.model !== 'M1';
      out.innerHTML = '';
      out.appendChild(cards([
        [T.cards[0], lvl ? money(K.mean(v)) : NA],
        [T.cards[1], lvl ? money(q(v, 0.1)) + ' ' + T.to + ' ' + money(q(v, 0.9)) : NA],
        [T.cards[2], lvl ? money(q(v, 0.025)) + ' ' + T.to + ' ' + money(q(v, 0.975)) : NA],
        [T.p20, lvl ? money(q(v, 0.2)) : NA],
        [T.cards[3], signed(money(K.mean(diff)), K.mean(diff))],
        [T.cards[4], money(q(diff, 0.1)) + ' ' + T.to + ' ' + money(q(diff, 0.9))],
        [T.cards[5], money(total())]]));
      m1note.style.display = st.model === 'M1' ? '' : 'none';
      msg.textContent = st.msg;
      if (ch) { ch.data.datasets[1].data = chans.map(function (c) { return st.plan[c] / 1e6; }); ch.update(); }
      truthOut.style.display = st.truth ? '' : 'none';
      if (st.truth) {
        var t = K.truthFor(st.plan, D.marked), o5 = D.marked.filter(function (m) { return m.name === 'O5'; })[0];
        truthOut.textContent = t === null ? T.truthNone : fill(T.truthHas, { p: T.mk[t.name] || t.name, v: money(t.incr_true), se: money(t.mcse, 2),
          r: money(o5.incr_true - t.incr_true), rp: pct((o5.incr_true - t.incr_true) / o5.incr_true, 1) });
      }
      var spend = D.regions.map(function (g, j) { var s = 0; chans.forEach(function (c) { s += st.plan[c] * D.spend_share[c][j]; }); return s; });
      var tot = spend.reduce(function (a, x) { return a + x; }, 0);
      regOut.innerHTML = '';
      regOut.appendChild(table(T.hReg, D.regions.map(function (g, j) {
        var rv = r.regions[j];
        return [esc(T.reg[g]), money(spend[j]), pct(spend[j] / tot, 1), lvl ? money(K.mean(rv)) : NA,
          lvl ? money(q(rv, 0.1)) + ' ' + T.to + ' ' + money(q(rv, 0.9)) : NA];
      })));
    }
    mS.onchange = function () { st.model = mS.value; st.msg = ''; sync(); };
    oS.onchange = function () { st.objective = oS.value; };
    tS.onchange = function () { st.mode = tS.value; if (st.mode === 'fixed') st.plan = K.project(st.plan, box, P.total, []); sync(); };
    tr.input.onchange = function () { st.truth = tr.input.checked; sync(); };
    rst.onclick = function () { st.plan = Object.assign({}, current); st.msg = ''; sync(); };
    opt.onclick = function () {
      opt.disabled = true; msg.textContent = T.optimizing;
      setTimeout(function () {
        try {
          var t0 = total(), res = K.optimize(D.models[st.model], { current: current, total: t0, lower: box.lower, upper: box.upper, objective: st.objective });
          st.plan = K.clampPlan(res.plan, box);
          st.msg = fill(T.optDone, { o: T.objectives[st.objective].toLowerCase(), t: money(t0), n: res.iterations });
        } catch (e) { st.msg = T.optFail; }
        opt.disabled = false; sync();
      }, 30);
    };
    sync();
  }

  // ---------------------------------------------------------------- Channels
  function channelsTab(D, pane) {
    var V = D.channel_view, chans = D.channels, ir = rows(V.iroas), methods = [].concat(V.methods);
    var st = { horizon: 'total', ch: 'tv', series: 'tv' };
    var c1 = el('div', 'mmb-ctls'), hS = select([['total', T.horizons.total], ['short13', T.horizons.short13]], st.horizon);
    c1.appendChild(ctl(T.horizon, hS)); pane.appendChild(c1);
    var t1 = el('div'); pane.appendChild(t1);
    say(pane, T.sayIroas);
    function find(m, h, c) { return ir.filter(function (r) { return r.method === m && r.horizon === h && r.channel === c; })[0]; }
    function drawIroas() {
      t1.innerHTML = '';
      t1.appendChild(table([T.hIroas0, T.truth].concat(methods), chans.map(function (c) {
        var tr = find('M6', st.horizon, c) || find('M5', st.horizon, c);
        return [esc(T.ch[c]), tr ? nf(tr.truth, 2) : NA].concat(methods.map(function (m) {
          var r = find(m, st.horizon, c); if (!r) return NA;
          return covered(r.covered, nf(r.value, 2) + (r.lo !== null ? ' <small>[' + nf(r.lo, 2) + ', ' + nf(r.hi, 2) + ']</small>' : ''));
        }));
      })));
    }
    hS.onchange = function () { st.horizon = hS.value; drawIroas(); };
    drawIroas();

    // credit against cause
    var sp = chans.map(function (c) { return V.spend_2024[c]; });
    function caused(m) { return chans.map(function (c, i) { var r = find(m, 'total', c); return r ? (m === 'truth' ? r.truth : r.value) * sp[i] : null; }); }
    var truthInc = chans.map(function (c, i) { var r = find('M6', 'total', c); return r ? r.truth * sp[i] : null; });
    var cr = rows(V.credit);
    function credit(m) { return chans.map(function (c) { var r = cr.filter(function (x) { return x.method === m && x.channel === c; })[0]; return r ? r.share : null; }); }
    var cols = [shareOf(truthInc), shareOf(caused('M1')), shareOf(caused('M6')), credit('A1'), credit('A6')];
    var ranks = cols.map(rank);
    pane.appendChild(el('h4', null, esc(T.rankH)));
    pane.appendChild(table(T.hRank, chans.map(function (c, i) {
      return [esc(T.ch[c])].concat(cols.map(function (col, j) { return pct(col[i], 1) + ' (' + (ranks[j][i] === null ? NA : ranks[j][i]) + ')'; }));
    })));
    say(pane, T.sayRank);

    // response curves
    var cv = rows(V.curves), c2 = el('div', 'mmb-ctls'), cS = select(chans.map(function (c) { return [c, T.ch[c]]; }), st.ch);
    c2.appendChild(ctl(T.channel, cS)); pane.appendChild(c2);
    var box2 = el('div', 'mmb-chart'); pane.appendChild(box2);
    say(pane, T.sayCurve);
    var ch2 = chart(box2, { type: 'line', data: { datasets: [] }, options: { animation: false, maintainAspectRatio: false, parsing: false,
      plugins: { legend: hideBand }, scales: { x: { type: 'linear', title: { display: true, text: T.axSpend } }, y: { title: { display: true, text: T.axIncr } } } } });
    function drawCurve() {
      if (!ch2) return;
      var tc = D.truth_curves[st.ch], ds = [];
      [].concat(V.curve_methods).forEach(function (m) {
        var r = cv.filter(function (x) { return x.method === m && x.channel === st.ch; });
        if (!r.length) return;
        var xs = r.map(function (x) { return x.spend / 1e6; });
        ds = ds.concat(band(m, xs, r.map(function (x) { return x.lo / 1e6; }), r.map(function (x) { return x.hi / 1e6; }), COL[m]));
        ds.push({ label: m, data: r.map(function (x, i) { return { x: xs[i], y: x.mean / 1e6 }; }), borderColor: COL[m], pointRadius: 2, fill: false });
      });
      ds.push({ label: T.truth, data: tc.mult.map(function (x, i) { return { x: tc.spend[i] / 1e6, y: tc.incr[i] / 1e6 }; }), borderColor: COL.truth, borderDash: [5, 4], pointRadius: 3, fill: false });
      ch2.data.datasets = ds; ch2.update();
    }
    cS.onchange = function () { st.ch = cS.value; drawCurve(); };
    drawCurve();

    // M6 decomposition
    var DC = D.decomp, c3 = el('div', 'mmb-ctls'), sS = select(DC.series.map(function (s) { return [s, T.ch[s] || s]; }), st.series);
    c3.appendChild(ctl(T.series, sS)); pane.appendChild(c3);
    var box3 = el('div', 'mmb-chart'); pane.appendChild(box3);
    say(pane, T.sayDecomp);
    var ch3 = chart(box3, { type: 'line', data: { labels: DC.weeks, datasets: [] }, options: { animation: false, maintainAspectRatio: false,
      plugins: { legend: hideBand }, scales: { x: { ticks: { maxTicksLimit: 8 }, title: { display: true, text: T.axWeek } }, y: { title: { display: true, text: T.axWeekly } } } } });
    function drawDecomp() {
      if (!ch3) return;
      var v = DC.values[st.series], m = function (a) { return a.map(function (x) { return x === null ? null : x / 1e6; }); };
      ch3.data.datasets = [{ label: (T.ch[st.series] || st.series) + ' lo', data: m(v.lo), borderWidth: 0, pointRadius: 0, fill: false, borderColor: 'transparent' },
        { label: (T.ch[st.series] || st.series) + ' hi', data: m(v.hi), borderWidth: 0, pointRadius: 0, fill: '-1', borderColor: 'transparent', backgroundColor: COL.M6 + '22' },
        { label: T.ch[st.series] || st.series, data: m(v.mean), borderColor: COL.M6, pointRadius: 0, borderWidth: 1.5, fill: false }];
      ch3.update();
    }
    sS.onchange = function () { st.series = sS.value; drawDecomp(); };
    drawDecomp();
  }

  // ---------------------------------------------------------------- Geo test
  function geoTab(D, pane) {
    var G = D.geo, chans = D.channels, tiles = rows(D.tiles), grid = G.grid;
    var ir = rows(D.channel_view.iroas);
    function m6(c) { var r = ir.filter(function (x) { return x.method === 'M6' && x.horizon === 'total' && x.channel === c; })[0]; return r ? r.value : null; }
    function expText(v) { return v === null ? '' : Number(v.toFixed(2)); }   // blank when M6 has no estimate
    var st = { ch: 'tv', weeks: 6, kind: 'off', up: 50, exp: m6('tv'), sel: {} };
    var ctls = el('div', 'mmb-ctls');
    var cS = select(chans.map(function (c) { return [c, T.ch[c]]; }), st.ch);
    var wS = select([4, 6, 8, 10].map(function (w) { return [w, String(w)]; }), st.weeks);
    var kS = select([['off', T.tests.off], ['up', T.tests.up]], st.kind);
    var uI = el('input'); uI.type = 'number'; uI.min = 10; uI.max = 200; uI.step = 10; uI.value = st.up;
    var eI = el('input'); eI.type = 'number'; eI.step = 0.1; eI.value = expText(st.exp);
    [[T.channel, cS], [T.weeks, wS], [T.test, kS], [T.upBy, uI], [T.expected, eI]].forEach(function (c) { ctls.appendChild(ctl(c[0], c[1])); });
    pane.appendChild(ctls);
    var btns = el('div', 'mmb-btns');
    G.tests.forEach(function (t) {
      var b = el('button', null, esc(fill(T.load, { t: t.test_id })));
      b.onclick = function () {
        st.ch = t.channel; st.weeks = t.weeks; st.kind = t.scale === 0 ? 'off' : 'up'; st.up = Math.round(Math.abs(t.scale - 1) * 100);
        st.exp = m6(t.channel); st.sel = {}; [].concat(t.treat).forEach(function (u) { st.sel[u] = true; });
        cS.value = st.ch; wS.value = st.weeks; kS.value = st.kind; uI.value = st.up; eI.value = expText(st.exp); draw();
      };
      btns.appendChild(b);
    });
    var clr = el('button', null, esc(T.clear)); clr.onclick = function () { st.sel = {}; draw(); }; btns.appendChild(clr);
    pane.appendChild(btns);
    var split = el('div', 'mmb-split'), tl = el('div', 'mmb-tiles'), right = el('div');
    split.appendChild(tl); split.appendChild(right); pane.appendChild(split);
    var nCol = Math.max.apply(null, tiles.map(function (t) { return t.col; })) + 1;
    tl.style.gridTemplateColumns = 'repeat(' + nCol + ', minmax(0, 1fr))';
    var tbtn = {};
    tiles.forEach(function (t) {
      var b = el('button', 'mmb-tile', esc(t.uf)); b.style.gridColumn = String(t.col + 1); b.style.gridRow = String(t.row + 1);
      b.style.borderColor = COL.region[t.region]; b.title = t.uf + ' (' + T.reg[t.region] + ')';
      b.onclick = function () { if (st.sel[t.uf]) delete st.sel[t.uf]; else st.sel[t.uf] = true; draw(); };
      tbtn[t.uf] = b; tl.appendChild(b);
    });
    var tvn = G.tv_optimistic, tvText = fill(T.tvNote, { r1: nf(tvn.ratio_rel, 2), r2: nf(tvn.ratio, 2),
      d: T.est[tvn.design_method] || tvn.design_method, g: T.est[tvn.grid_method] || tvn.grid_method });
    say(pane, fill(T.sayGeo, { n: nf(G.n_sim), a: nf(G.alpha, 2) }));
    say(pane, T.sayUnits);
    pane.appendChild(el('h4', null, esc(T.tabs[2] + ' 2024')));
    pane.appendChild(table(T.hTests, G.tests.map(function (t) {
      return [esc(t.test_id), esc(T.ch[t.channel]), esc(t.scale === 0 ? T.off : fill(T.up, { x: pct(t.scale - 1) })), nf(t.weeks), nf(t.n_treat),
        nf(t.null_sd_iroas, 2), nf(t.mde_iroas, 2), pct(t.power_at_expected)];
    })));
    var tru = rows(G.truth);
    pane.appendChild(table(T.hEst, rows(G.estimates).map(function (r) {
      var t = tru.filter(function (x) { return x.test_id === r.test_id; })[0] || {};
      return [esc(r.method), esc(r.test_id), money(r.value, 2), money(r.lo, 2) + ' ' + T.to + ' ' + money(r.hi, 2), nf(r.iroas, 2),
        money(t.lift_sales, 2), nf(t.iroas, 2), covered(r.covers, r.covers ? T.yes : T.no)];
    })));
    say(pane, T.sayEst);
    note(pane, T.scNote);
    function draw() {
      var n = Object.keys(st.sel).length;
      tiles.forEach(function (t) { tbtn[t.uf].classList.toggle('mmb-on', !!st.sel[t.uf]); tbtn[t.uf].style.background = st.sel[t.uf] ? COL.region[t.region] : ''; });
      uI.disabled = st.kind !== 'up';
      right.innerHTML = '';
      var i = -1;
      for (var k = 0; k < grid.n_treat.length; k++) if (grid.n_treat[k] === n && grid.weeks[k] === +st.weeks) i = k;
      if (i < 0) { right.appendChild(cards([[T.gCards[0], nf(n)]])); right.appendChild(el('p', 'mmb-note', esc(T.outside))); return; }
      var scale = st.kind === 'off' ? 0 : 1 + st.up / 100, f = Math.abs(1 - scale);
      var sd = grid.null_sd_iroas[st.ch][i] / f, removed = grid.spend_removed[st.ch][i] * f;
      right.appendChild(cards([[T.gCards[0], nf(n)], [T.gCards[1], nf(sd, 2)], [T.gCards[2], pct(st.exp === null ? null : K.power(st.exp, sd, G.alpha))],
        [T.gCards[3], nf(K.mde(sd, G.target_power, G.alpha), 2)], [T.gCards[4], money(st.exp === null ? null : st.exp * removed, 2)]]));
      if (st.ch === 'tv') right.appendChild(el('p', 'mmb-note', esc(tvText)));
    }
    cS.onchange = function () { st.ch = cS.value; st.exp = m6(st.ch); eI.value = expText(st.exp); draw(); };
    wS.onchange = function () { st.weeks = +wS.value; draw(); };
    kS.onchange = function () { st.kind = kS.value; draw(); };
    uI.oninput = function () { var v = +uI.value; if (isFinite(v) && v > 0) { st.up = v; draw(); } };
    eI.oninput = function () { var v = +eI.value; if (isFinite(v)) { st.exp = v; draw(); } };
    // opens on TV's 2024 design (T3), the test the case talks about most
    var t3 = btns.children[G.tests.length - 1];
    if (t3 && G.tests.length) t3.onclick(); else draw();
  }

  // ---------------------------------------------------------------- Attribution
  function attributionTab(D, pane) {
    var A = D.attribution, chans = D.channels, cr = rows(A.channels), su = rows(A.summary), gh = rows(A.ghost || {});
    var st = { arm: 'observed', privacy: 'raw' };
    var ctls = el('div', 'mmb-ctls');
    var aS = select(A.arms.map(function (a) { return [a, fill(T.arms[a] || a, { h: nf(100 * A.heavy_loss) })]; }), st.arm);
    var pS = select([].concat(A.privacy).map(function (p) { return [p, T.priv[p] || p]; }), st.privacy);
    ctls.appendChild(ctl(T.arm, aS)); ctls.appendChild(ctl(T.privacy, pS)); pane.appendChild(ctls);
    var box = el('div', 'mmb-chart'); pane.appendChild(box);
    var tab = el('div'); pane.appendChild(tab);
    var gOut = el('p', 'mmb-note'); pane.appendChild(gOut);
    say(pane, T.sayAttr);
    var ch = chart(box, { type: 'bar', data: { labels: chans.map(function (c) { return T.ch[c]; }), datasets: [] },
      options: { animation: false, maintainAspectRatio: false, scales: { y: { beginAtZero: true, title: { display: true, text: T.axShare } } } } });
    function draw() {
      var sel = cr.filter(function (r) { return r.arm === st.arm && r.privacy === st.privacy; });
      var truth = chans.map(function (c) { var r = sel.filter(function (x) { return x.channel === c; })[0]; return r ? 100 * r.truth_share : null; });
      var ds = [{ label: T.truthShare, data: truth, backgroundColor: COL.truth }];
      A.methods.forEach(function (m) {
        ds.push({ label: m + ' ' + (T.attrLabels[m] || ''), backgroundColor: COL[m] || '#64748b',
          data: chans.map(function (c) { var r = sel.filter(function (x) { return x.method === m && x.channel === c; })[0]; return r ? 100 * r.share : null; }) });
      });
      if (ch) { ch.data.datasets = ds; ch.update(); }
      tab.innerHTML = '';
      tab.appendChild(table(T.hAttr, A.methods.map(function (m) {
        var r = su.filter(function (x) { return x.method === m && x.arm === st.arm && x.privacy === st.privacy; })[0] || {};
        return [esc(m + ' ' + (T.attrLabels[m] || '')), pct(r.mae_share, 1), nf(r.spearman, 2), nf(r.total_credit)];
      })));
      var g = gh.filter(function (x) { return x.arm === st.arm && x.privacy === st.privacy; })[0];
      gOut.textContent = g ? fill(T.ghost, { v: nf(g.value), lo: nf(g.lo), hi: nf(g.hi), t: nf(g.truth) }) : '';
    }
    aS.onchange = function () { st.arm = aS.value; draw(); };
    pS.onchange = function () { st.privacy = pS.value; draw(); };
    draw();
  }

  // ---------------------------------------------------------------- Quality
  function statements(pane, extra) {
    pane.appendChild(el('h4', null, esc(T.stH)));
    var ul = el('ul', 'mmb-list');
    T.st.concat(extra || []).forEach(function (s) { ul.appendChild(el('li', null, esc(s))); });
    pane.appendChild(ul);
  }
  function qualityTab(D, pane) {
    var Q = rows(D.quality), chans = D.channels, st = { arm: 'careful' };
    var ctls = el('div', 'mmb-ctls'), s = select([['careful', T.cleans.careful], ['careless', T.cleans.careless]], st.arm);
    ctls.appendChild(ctl(T.clean, s)); pane.appendChild(ctls);
    var out = el('div'); pane.appendChild(out);
    say(pane, T.sayQual);
    function get(arm, c) { return Q.filter(function (r) { return r.arm === arm && r.channel === c; })[0]; }
    function draw() {
      out.innerHTML = '';
      out.appendChild(table(T.hQual, chans.map(function (c) {
        var r = get(st.arm, c) || {}, a = get('careful', c), b = get('careless', c);
        var d = a && b ? a.value - b.value : null;
        return [esc(T.ch[c]), covered(r.covered, nf(r.value, 2)), nf(r.lo, 2) + ' ' + T.to + ' ' + nf(r.hi, 2), nf(r.truth, 2),
          r.covered === null || r.covered === undefined ? NA : (r.covered ? T.yes : T.no), d === null ? NA : signed(nf(d, 2), d)];
      })));
    }
    s.onchange = function () { st.arm = s.value; draw(); };
    draw();
    var arms = ['rules', 'embed', 'prior_only', 'embed_reviewed', 'oracle'];
    pane.appendChild(table(T.hClass, chans.map(function (c) {
      var t = get('oracle', c) || get('careful', c) || {};
      return [esc(T.ch[c])].concat(arms.map(function (a) { var r = get(a, c); return r ? covered(r.covered, nf(r.value, 2)) : NA; })).concat([nf(t.truth, 2)]);
    })));
    say(pane, T.sayClass);
    statements(pane);
  }

  // ---------------------------------------------------------------- Methods
  function methodsTab(D, pane) {
    var M = D.mc, scen = Object.keys(M), st = { sc: scen[0], est: 'all', flagged: false };
    var ctls = el('div', 'mmb-ctls');
    var sS = select(scen.map(function (s) { return [s, T.scenarios[s] || s]; }), st.sc);
    var est = {}; scen.forEach(function (s) { [].concat(M[s].perf.estimand).forEach(function (e) { est[e] = true; }); });
    var eS = select([['all', T.all]].concat(Object.keys(est).sort().map(function (e) { return [e, T.estimands[e] || e]; })), st.est);
    ctls.appendChild(ctl(T.scen, sS)); ctls.appendChild(ctl(T.estimand, eS)); pane.appendChild(ctls);
    var fl = check(T.flagged, false); pane.appendChild(fl.box);
    var out = el('div'); pane.appendChild(out);
    say(pane, T.sayMc);
    var notes = el('div'); pane.appendChild(notes);
    function draw() {
      var S = M[st.sc], src = st.flagged ? (S.flagged ? S.flagged.perf : null) : S.perf;
      out.innerHTML = '';
      if (!src) { out.appendChild(el('p', 'mmb-note', esc(T.mcNone))); }
      else {
        if (st.flagged) out.appendChild(el('p', 'mmb-note', esc(T.flaggedNote)));
        out.appendChild(table(T.hMc, rows(src).filter(function (r) { return st.est === 'all' || r.estimand === st.est; }).map(function (r) {
          var ok = K.coverageOk(r.coverage, r.n_ok);
          var cov = r.coverage === null ? NA : '<span style="color:' + (ok ? COL.ok : COL.bad) + '">' + pct(r.coverage) + '</span>';
          return [esc(r.method), esc(T.estimands[r.estimand] || r.estimand), esc(T.ch[r.channel] || r.channel || ''), nf(r.bias, 2), nf(r.mcse_bias, 2), cov,
            r.coverage === null ? NA : pct(r.mcse_coverage), nf(r.rmse, 2), nf(r.n_ok), nf(r.n_failed)];
        })));
      }
      notes.innerHTML = '';
      notes.appendChild(el('h4', null, esc(T.notesH)));
      var ul = el('ul', 'mmb-list');
      var hasGeo = [].concat(S.perf.method).some(function (m) { return /^G/.test(m); });
      T.mcNotes.map(function (n) { return fill(n, { n: nf(S.n) }); }).concat(hasGeo ? [T.mcGeo] : []).concat(T.mcScen[st.sc] || [])
        .concat([].concat(S.indicative || []).map(function (m) { return fill(T.indicative, { m: m }); }))
        .forEach(function (n) { ul.appendChild(el('li', null, esc(n))); });
      notes.appendChild(ul);
    }
    sS.onchange = function () { st.sc = sS.value; draw(); };
    eS.onchange = function () { st.est = eS.value; draw(); };
    fl.input.onchange = function () { st.flagged = fl.input.checked; draw(); };
    draw();
    statements(pane, T.stMc.map(function (s) { return fill(s, { b: nf(M.a ? M.a.bayes_reps : null) }); }));
    note(pane, T.gaps);
  }

  // ---------------------------------------------------------------- Download
  function downloadTab(D, pane) {
    say(pane, fill(T.dlSay, { n: nf(D.sample.rows) }));
    var a = el('a', 'mmb-dl', esc(T.dl)); a.href = new URL(D.sample.file, new URL(SRC, location.href)).href; a.setAttribute('download', '');
    pane.appendChild(a);
    note(pane, T.st[0]);
  }

  function start(D) {
    root.innerHTML = '';
    var tabs = el('div', 'mmb-tabs'), panes = [], bodies = [plannerTab, channelsTab, geoTab, attributionTab, qualityTab, methodsTab, downloadTab];
    root.appendChild(tabs);
    T.tabs.forEach(function (name, i) {
      var b = el('button', i === 0 ? 'mmb-on' : null, esc(name)); tabs.appendChild(b);
      var p = el('div', 'mmb-pane'); p.style.display = i === 0 ? '' : 'none'; root.appendChild(p); panes.push(p);
      var built = false;
      function show() {
        Array.prototype.forEach.call(tabs.children, function (x) { x.classList.remove('mmb-on'); }); b.classList.add('mmb-on');
        panes.forEach(function (x) { x.style.display = 'none'; }); p.style.display = '';
        if (!built) { bodies[i](D, p); built = true; }
      }
      b.onclick = show;
      if (i === 0) { bodies[0](D, p); built = true; }
    });
  }

  root.innerHTML = '<p class="mmb-note">' + esc(T.loading) + '</p>';
  fetch(SRC).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(start).catch(function () { root.innerHTML = '<p class="mmb-note">' + esc(T.failed) + '</p>'; });
})();
