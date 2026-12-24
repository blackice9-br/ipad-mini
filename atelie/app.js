/* Ateliê no iPad antigo. ES5 puro: precisa rodar no Safari 9.
   Os dados vêm do Google Drive do dono pelo script (JSONP); nada de receita fica neste repositório. */
(function () {
  var KEY = 'atelie-ipad-1', app = document.getElementById('app'), CORES = 1;
  var S = { base: null, vb: '', prod: null, ipad: { b: {} }, fila: {}, off: 0 };
  var tela = { p: 'home' }, ui = { cat: '', q: '' }, rede = 'indo', ultima = 0, curto = null, som = null, pediu = null;

  /* ---------- utilidades ---------- */
  function guarda() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function agora() { return Date.now() + S.off; }
  function iso(t) { return new Date(t).toISOString(); }
  function dois(n) { return (n < 10 ? '0' : '') + n; }
  function hora(t) { var d = new Date(t); return dois(d.getHours()) + ':' + dois(d.getMinutes()); }
  function virg(v, d) { var f = Math.pow(10, d); return String(Math.round(v * f) / f).replace('.', ','); }
  function g(v) { return v >= 10 ? virg(v, 0) : virg(v, 1); }
  function mmss(ms) { var s = Math.ceil(Math.max(0, ms) / 1000); return dois(Math.floor(s / 60)) + ':' + dois(s % 60); }
  function dur(ms) { var m = Math.max(0, Math.floor(ms / 60000)), h = Math.floor(m / 60); return h ? h + ' h' + (m % 60 ? ' ' + dois(m % 60) : '') : m + ' min'; }
  function tem(a, x) { return !!a && a.indexOf(x) >= 0; }
  function troca(a, x) { a = (a || []).slice(); var i = a.indexOf(x); if (i >= 0) a.splice(i, 1); else a.push(x); return a; }
  function pl(n, a, b) { return n + ' ' + (n === 1 ? a : b); }
  function lim(s) { s = String(s).toLowerCase(); return s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s.replace(/[áàâã]/g, 'a').replace(/[éê]/g, 'e').replace(/í/g, 'i').replace(/[óôõ]/g, 'o').replace(/ú/g, 'u').replace(/ç/g, 'c'); }
  function copia(o) { return JSON.parse(JSON.stringify(o)); }
  var avT; function aviso(t) { var a = document.getElementById('aviso'); a.textContent = t; a.style.display = 'block'; clearTimeout(avT); avT = setTimeout(function () { a.style.display = 'none'; }, 3500); }
  function bip() {
    if (!som) return; var i, t = som.currentTime;
    for (i = 0; i < 9; i++) (function (q) { var o = som.createOscillator(), v = som.createGain(); o.frequency.value = i % 3 === 2 ? 1175 : 880; v.gain.value = 0.35; o.connect(v); v.connect(som.destination); o.start(q); o.stop(q + 0.22); }(t + i * 0.35 + Math.floor(i / 3) * 0.4));
  }
  document.addEventListener('touchend', function () {   /* o iOS só libera o som depois de um toque */
    if (som) return; var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    som = new C(); var o = som.createOscillator(), v = som.createGain(); v.gain.value = 0; o.connect(v); v.connect(som.destination); o.start(0); o.stop(som.currentTime + 0.01);
  }, false);

  /* ---------- ponte ---------- */
  var chave = (/[#&]k=([\w-]{20,200})/.exec(location.hash) || [])[1];
  try { if (chave) localStorage.setItem(KEY + '-k', chave); else chave = localStorage.getItem(KEY + '-k'); } catch (e) {}
  /* o código fica no endereço, para o ícone da Tela de Início já nascer ligado */
  if (chave && location.hash.indexOf(chave) < 0 && history.replaceState) history.replaceState(null, '', '#k=' + chave);
  try { var velho = JSON.parse(localStorage.getItem(KEY)); if (velho && velho.fila) S = velho; } catch (e) {}
  /* Sem a ponte: receitas trancadas em receitas.txt (AES), abertas com o código do dono. */
  var senha = (/[#&]s=([a-z0-9]{12})/.exec(location.hash) || [])[1], trancado = null, erroSenha = '';
  try { if (senha) localStorage.setItem(KEY + '-s', senha); else senha = localStorage.getItem(KEY + '-s'); } catch (e) {}
  function buscaTranca() {
    var x = new XMLHttpRequest(); x.open('GET', 'atelie/receitas.txt?t=' + Date.now(), true);
    x.onload = function () { if (x.status !== 200) return x.onerror(); trancado = x.responseText; if (senha) { if (!S.base || S.sel !== trancado.slice(0, 80)) setTimeout(destranca, 50); else marcaSenha(); } };
    x.onerror = function () { rede = 'erro'; if (!S.base) { erroSenha = 'Sem internet. Tente de novo em instantes.'; pinta(); } };
    x.send();
  }
  function marcaSenha() { rede = 'local'; if (location.hash.indexOf(senha) < 0 && history.replaceState) history.replaceState(null, '', '#s=' + senha); status(); }
  function destranca() {
    try { S.base = JSON.parse(sjcl.decrypt(senha, trancado)); }
    catch (e) { senha = null; try { localStorage.removeItem(KEY + '-s'); } catch (e2) {} erroSenha = 'O código não confere. Confira e tente de novo.'; pinta(); return; }
    S.vb = 'local'; S.sel = trancado.slice(0, 80); erroSenha = ''; try { localStorage.setItem(KEY + '-s', senha); } catch (e3) {}
    guarda(); marcaSenha(); if (!digitando() || !S.base) pinta(); else { document.activeElement.blur(); pinta(); }
  }
  var nCb = 0;
  function pede(q, fim) {
    var nome = 'cb' + (++nCb) + '_' + Date.now(), sc = document.createElement('script'), acabou = false, t0 = Date.now();
    function pronto(erro, r) { if (acabou) return; acabou = true; clearTimeout(to); window[nome] = function () {}; if (sc.parentNode) sc.parentNode.removeChild(sc);
      if (r && r.now) { var lat = Date.now() - t0; if (lat < 15000) S.off = Math.round(r.now + lat / 2 - Date.now()); if (Math.abs(S.off) < 20000) S.off = 0; }
      fim(erro || (r && r.erro) || null, r); }
    window[nome] = function (r) { pronto(null, r); };
    var to = setTimeout(function () { pronto('tempo'); }, 40000);
    sc.onerror = function () { pronto('rede'); };
    sc.src = 'https://script.google.com/macros/s/' + chave + '/exec?cb=' + nome + '&' + q;
    document.body.appendChild(sc);
  }
  var ocupado = false, tVez = null;
  function ciclo() {
    clearTimeout(tVez); if (!chave) return;
    if (ocupado) { pediu = true; return; }
    ocupado = true; pediu = false;
    envia(function () { le(function () { ocupado = false; tVez = setTimeout(ciclo, pediu ? 300 : document.hidden ? 120000 : 25000); }); });
  }
  function envia(fim) {
    var ids = Object.keys(S.fila); if (!ids.length) return fim();
    var id = ids[0], b = S.fila[id], mt = b.mt;
    pede('a=gravar&d=' + encodeURIComponent(JSON.stringify(b)), function (erro) {
      if (erro) { rede = 'erro'; return fim(); }
      S.ipad.b[id] = b; if (S.fila[id] && S.fila[id].mt === mt) delete S.fila[id]; guarda(); envia(fim);
    });
  }
  function le(fim) {
    pede('a=ler&vb=' + encodeURIComponent(S.base ? S.vb : ''), function (erro, r) {
      if (erro) { rede = 'erro'; status(); return fim(); }
      var antes = foto(), pbase = !!r.base;
      if (r.base) { S.base = r.base; S.vb = r.vb; }
      if (r.prod) S.prod = r.prod; if (r.ipad && r.ipad.b) S.ipad = r.ipad;
      rede = 'ok'; ultima = Date.now(); guarda();
      if (tela.p === 'espera') tela = { p: 'home' };
      if (pbase || foto() !== antes) { if (!digitando()) pinta(); } else status();
      fim();
    });
  }
  function digitando() { var a = document.activeElement; return a && a.tagName === 'INPUT'; }
  function foto() { return JSON.stringify(lista()); }

  /* ---------- produções: junta iPhone + iPad, vale a mudança mais nova ---------- */
  function todas() {
    var m = {}, lido = (S.prod && S.prod.lido) || {};
    ((S.prod && S.prod.wips) || []).forEach(function (b) { m[b.id] = b; });
    function sobre(o, fila) { Object.keys(o).forEach(function (id) { var b = o[id], a = m[id];
      if (!fila && lido[id] >= b.mt) return; if (a && (a.mt || 0) >= b.mt) return;
      if (a && a.x && !b.x) { b = copia(b); b.x = a.x; } m[id] = b; }); }
    sobre(S.ipad.b, false); sobre(S.fila, true); return m;
  }
  function lista() { var m = todas(); return Object.keys(m).map(function (k) { return m[k]; }).filter(function (b) { return b.wip && !b.del; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }); }
  function prodDe(id) { var b = todas()[id]; return b && b.wip && !b.del ? b : null; }
  function rec(id) { var l = (S.base && S.base.rec) || [], i; for (i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function vista(b) { return b.x || rec(b.rid); }
  function muda(id, f) {
    var b = prodDe(id); if (!b) return; b = copia(b); f(b); b.mt = Math.max(agora(), (b.mt || 0) + 1);
    var x = b.x; delete b.x; S.fila[id] = b; guarda(); if (x) S.fila[id].x = undefined;
    ciclo();
  }
  function depois(f) { return f === 'f' || f === 'b' || f === 'e'; }
  function hoje(v) { var o = []; v.it.forEach(function (x, k) { if (!depois(x[2])) o.push(k); }); return o; }
  function cria(r, n) {
    var id = 'b' + Math.random().toString(36).slice(2, 8), t = agora();
    S.fila[id] = { id: id, rid: r.id, rname: r.n, ver: r.ver, orig: false, n: n, date: iso(t), wip: true, ni: hoje(r).length, sub: null, troca: null, ord: [], done: [], mat0: null, mat1: null, alvo: 240, tm: null, mt: t };
    guarda(); ciclo(); return id;
  }
  function fase(b) {
    var nd = (b.ord || []).length;
    if (nd < (b.ni || 0)) return ['Pesando', nd + ' de ' + b.ni + ' pesados'];
    if (b.tm && b.tm.run && b.tm.end > agora()) return ['Batendo', 'na EOS 4'];
    if (b.semMat) return ['Pronta para bater', 'sem maturação'];
    if (b.mat1) return ['Pronta para bater', 'maturou ' + dur(new Date(b.mat1) - new Date(b.mat0))];
    if (b.mat0) return ['Maturando', 'há ' + dur(agora() - new Date(b.mat0)) + ', meta ' + (b.alvo || 240) / 60 + ' h'];
    return ['Preparando', 'pesagem feita'];
  }
  function abre(id) { var b = prodDe(id); if (b) vai({ p: (b.ord || []).length < (b.ni || 0) ? 'pesar' : 'bater', id: id }); }

  /* ---------- telas ---------- */
  function vai(t) { tela = t; ui.cur = null; ui.et = null; ui.pz = ''; ui.apaga = 0; pinta(); window.scrollTo(0, 0); }
  function txtStatus() {
    if (!chave) return 'Funcionando só neste iPad';
    var n = Object.keys(S.fila).length;
    if (rede === 'erro') return n ? 'Sem conexão. ' + pl(n, 'mudança guardada', 'mudanças guardadas') + ' aqui' : 'Sem conexão. Tentando de novo';
    if (rede === 'indo' && !ultima) return 'Conectando…';
    return n ? 'Enviando…' : 'Em dia às ' + hora(ultima);
  }
  function status() { var e = document.getElementById('st'); if (e) e.textContent = txtStatus(); }
  function bt(cls, a, v, h) { var t = /linha|wip/.test(cls) ? 'div role="button"' : 'button';   /* o Safari 9 não aceita flex em <button> */
    return '<' + t + ' class="' + cls + '" data-a="' + a + '" data-v="' + esc(v) + '">' + h + '</' + t.split(' ')[0] + '>'; }
  function topo(volta, tit, sub) { return '<div class="topo">' + (volta ? bt('volta', 'home', '', 'Voltar') : '') + '<div class="cresce"><h1 style="' + (volta ? 'font-size:27px' : '') + '">' + esc(tit) + '</h1><div class="m p">' + sub + '</div></div>'; }
  function cta(a, t) { return '<div class="cta"><div><button data-a="' + a + '">' + t + '</button></div></div>'; }

  function tHome() {
    var ws = lista(), rs = (S.base && S.base.rec) || [], cats = [], h, q = lim(ui.q);
    if (!S.base) return topo(false, 'Ateliê', '<span id="st">' + txtStatus() + '</span>') + '</div><p class="vazio">Buscando suas receitas. A primeira vez pode levar um minuto.</p>';
    rs.forEach(function (r) { if (!tem(cats, r.c)) cats.push(r.c); });
    h = topo(false, 'Ateliê', '<span id="st">' + txtStatus() + '</span>') + '<div class="m" id="rel" style="font-size:34px">' + hora(Date.now()) + '</div></div>';
    if (ws.length) h += '<h2 style="margin-top:0">Em andamento</h2>' + ws.map(function (b) { var f = fase(b), r = rec(b.rid);
      return bt('card wip', 'abre', b.id, '<span class="bola" style="background:' + cor(r) + '"></span><span class="cresce"><span style="font-size:23px;font-weight:600;display:block">' + esc(b.rname) + '</span><span class="m">' + f[0] + ', ' + f[1] + '</span></span><span class="m">' + pl(b.n, 'batida', 'batidas') + '</span>'); }).join('');
    var ft = chave ? [] : Object.keys(S.fila).map(function (k) { return S.fila[k]; }).filter(function (b) { return !b.wip && !b.del; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    if (ft.length) h += '<h2>Terminadas neste iPad</h2><div class="card" style="padding:6px 20px">' + ft.slice(0, 5).map(function (b) { var d = new Date(b.date); return '<div class="linha"><span class="cresce">' + esc(b.rname) + '</span><span class="m">' + pl(b.n, 'batida', 'batidas') + ', ' + dois(d.getDate()) + '/' + dois(d.getMonth() + 1) + '</span></div>'; }).join('') + '</div>';
    h += '<h2>Receitas</h2><input id="busca" placeholder="Buscar receita" autocorrect="off" autocapitalize="off" value="' + esc(ui.q) + '"><div>' + bt('pil' + (ui.cat === '' ? ' on' : ''), 'cat', '', 'Todas') + (rs.some(function (r) { return r.fv; }) ? bt('pil' + (ui.cat === '*' ? ' on' : ''), 'cat', '*', 'Favoritas') : '') + cats.map(function (c) { return bt('pil' + (ui.cat === c ? ' on' : ''), 'cat', c, esc(c)); }).join('') + '</div>';
    return h + '<div id="lista">' + tLista(q) + '</div>';
  }
  function cor(r) { return r && /^#[0-9A-Fa-f]{6}$/.test(r.cor) ? r.cor : '#9CCFE2'; }
  function tLista(q) {
    var rs = S.base.rec.filter(function (r) { return (!ui.cat || (ui.cat === '*' ? r.fv : r.c === ui.cat)) && (!q || lim(r.n).indexOf(q) >= 0); }).sort(function (a, b) { var x = lim(a.n), y = lim(b.n); return x < y ? -1 : x > y ? 1 : 0; });
    if (!rs.length) return '<p class="vazio">Nenhuma receita encontrada.</p>';
    return '<div class="card" style="padding:6px 20px">' + rs.map(function (r) { return bt('linha', 'rec', r.id, '<span class="bola" style="background:' + cor(r) + '"></span><span class="cresce">' + esc(r.n) + '</span><span class="m p">' + esc(r.c) + '</span>'); }).join('') + '</div>';
  }
  function tRec() {
    var r = rec(tela.id); if (!r) return tHome(); var n = ui.n || 1, tot = 0;
    r.it.forEach(function (x) { tot += x[1] * n; });
    return topo(true, r.n, esc(r.c) + ', V' + r.ver) + '</div><div class="card" style="display:flex;align-items:center">' + bt('passa', 'menos', '', '−') + '<div class="cresce centro"><b style="font-size:26px">' + pl(n, r.vg ? 'receita' : 'batida', r.vg ? 'receitas' : 'batidas') + '</b><div class="m">' + g(tot) + ' g</div></div>' + bt('passa', 'mais', '', '+') + '</div>' +
      '<div class="col2"><div class="b1"><h2>Ingredientes</h2><div class="card" style="padding:6px 20px">' + r.it.map(function (x) { return '<div class="linha"><span class="cresce">' + esc(x[0]) + '</span><span class="g">' + g(x[1] * n) + ' g</span></div>'; }).join('') + '</div></div>' +
      '<div class="b2"><h2>Preparo</h2><div class="card" style="padding:6px 20px">' + (r.e.S.length ? r.e.S.map(function (s) { return '<div class="linha passo"><div class="cresce"><b>' + esc(s[0]) + '</b><div class="d">' + esc(s[1]) + '</div></div></div>'; }).join('') : '<p class="vazio">Sem preparo escrito.</p>') + '</div></div></div>' + cta('comeca', 'Começar a pesar');
  }
  function ordem(v) { var a = [], b = [], c = []; v.it.forEach(function (x, k) { if (x[2] === 'q') c.push(k); else if (x[2] === 'p') (x[3] ? b : a).push(k); }); return { a: a, b: b, c: c, t: a.concat(b, c) }; }
  function tPesar() {
    var b = prodDe(tela.id), v = b && vista(b); if (!v) { tela = { p: 'home' }; return tHome(); }
    var K = b.k || 1, got = b.got || {}, o = ordem(v), falta = o.t.filter(function (k) { return !tem(b.ord, k); }), cur = ui.cur != null && tem(falta, ui.cur) ? ui.cur : falta[0], h;
    function need(k) { return v.it[k][1] * b.n * K; }
    function resto(k) { return Math.max(0, need(k) - (got[k] || 0)); }
    function grupo(t, ks) { return ks.length ? '<h2>' + t + '</h2><div class="card" style="padding:4px 20px">' + ks.map(function (k) { var d = tem(b.ord, k);
      return '<div class="linha' + (d ? ' ok' : k === cur ? ' atual' : '') + '">' + bt('marca', 'pesa', k, d ? '✓' : '') + bt('cresce nome', 'cur', k, esc(v.it[k][0])) + '<span class="g">' + (d ? g(got[k] != null ? got[k] : need(k)) : (got[k] ? '+' : '') + g(resto(k))) + ' g</span></div>'; }).join('') + '</div>' : ''; }
    h = topo(true, b.rname, pl(b.n, 'batida', 'batidas') + ', ' + (o.t.length - falta.length) + ' de ' + o.t.length + ' pesados') + '</div><div class="col2"><div class="b1"><div class="card pesando">' + (falta.length ? '<div class="q">' + esc(v.it[cur][0]) + '</div><div class="n">' + (got[cur] ? '+' : '') + g(resto(cur)) + '<small> g</small></div>' : '<div class="q">Tudo pesado</div><p class="m">Agora é preparar a calda.</p>') + '</div>' + ((b.ord || []).length ? '<div class="centro">' + bt('lk', 'desfaz', '', 'Desfazer o último') + '</div>' : '') + '</div><div class="b2">';
    h += grupo('Líquidos e úmidos', o.a) + grupo('Secos, misture todos juntos', o.b) + grupo('Em um pote à parte, entra na calda quente', o.c);
    var dp = v.it.filter(function (x) { return depois(x[2]); });
    if (dp.length) h += '<h2>Pese depois</h2><div class="card" style="padding:4px 20px">' + dp.map(function (x) { return '<div class="linha m"><span class="cresce">' + esc(x[0]) + '<br><span class="p">' + ({ f: 'com a calda fria', b: 'na hora de bater', e: 'no fim da batida' })[x[2]] + '</span></span><span class="g">' + g(x[1] * b.n * K) + ' g</span></div>'; }).join('') + '</div>';
    return h + '</div></div>' + (falta.length ? cta('pesei', 'Pesei') : cta('prepara', 'Preparar e maturar'));
  }
  function auto(b, e) { if (e.so) return 'prep'; if (b.et === 'bate' || (b.tm && b.tm.run)) return 'bate'; return b.mat1 || b.semMat ? 'junta' : b.mat0 ? 'mat' : 'prep'; }
  function relogio(b) { var t = b.tm || {}, min = t.min || 40; return { min: min, run: !!t.run && t.end > agora(), fim: !!t.fim || (!!t.run && t.end <= agora()), left: t.run ? Math.max(0, t.end - agora()) : (t.left || (t.fim ? 0 : min * 60000)) }; }
  function tBater() {
    var b = prodDe(tela.id), v = b && vista(b); if (!v) { tela = { p: 'home' }; return tHome(); }
    var e = v.e, K = b.k || 1, au = auto(b, e), et = e.so ? 'prep' : ui.et || au, N = { prep: 'Preparar', mat: 'Maturar', junta: 'Juntar', bate: 'Bater' }, O = ['prep', 'mat', 'junta', 'bate'], c = '', b1 = null, ex = '';
    function onde(f) { return f === 'e' ? 'bate' : f === 'f' && e.expl ? 'prep' : 'junta'; }
    function dia(q) { var o = []; v.it.forEach(function (x, k) { if (depois(x[2]) && onde(x[2]) === q) o.push(k); }); return o; }
    function passos(ks) { return ks.length ? '<div class="card" style="padding:4px 20px">' + ks.map(function (k) { var s = e.S[k], d = tem(b.done, k); if (!s) return '';
      return '<div class="linha passo' + (d ? ' ok' : '') + '">' + bt('marca', 'passo', k, d ? '✓' : '') + bt('cresce', 'passo', k, '<b class="nome">' + esc(s[0]) + '</b>' + (d || !s[1] ? '' : '<div class="d">' + esc(s[1]) + '</div>')) + (s[2] && !d ? chip(k, +s[2]) : '') + '</div>'; }).join('') + '</div>' : ''; }
    function pesos(ks, t) { return ks.length ? '<h2>' + t + '</h2><div class="card" style="padding:4px 20px">' + ks.map(function (k) { var d = tem(b.late, k); return '<div class="linha' + (d ? ' ok' : '') + '">' + bt('marca', 'tarde', k, d ? '✓' : '') + '<span class="cresce nome">' + esc(v.it[k][0]) + '</span><span class="g">' + g(v.it[k][1] * b.n * K) + ' g</span></div>'; }).join('') + '</div>' : ''; }
    if (et === 'prep') {
      c = passos(e.pre) + pesos(dia('prep'), 'Com a calda já fria, pese e junte') + (e.so ? '' : '<div class="card" style="display:flex;align-items:center"><span class="cresce">Timer do mixer</span>' + chip('m1', 1) + chip('m2', 2) + '</div>');
      if (!e.pre.length) c = '<p class="vazio">Esta receita não tem preparo escrito.</p>' + c;
      b1 = e.so ? ['fim', 'Terminei o preparo'] : ['mat0', 'Pôr na geladeira']; if (!e.so) ex = bt('lk', 'pula', '', 'Pular a maturação');
    } else if (et === 'mat') {
      if (b.mat1) c = '<div class="card centro"><div class="m">Maturou</div><div class="rel">' + dur(new Date(b.mat1) - new Date(b.mat0)) + '</div><div class="m">das ' + hora(b.mat0) + ' às ' + hora(b.mat1) + '</div>' + bt('lk', 'rematura', '', 'Voltar a maturar') + '</div>';
      else if (b.mat0) { var alvo = b.alvo || 240, i0 = new Date(b.mat0).getTime(), pr = i0 + alvo * 60000, ja = agora() >= pr, dd = new Date(pr);
        c = '<div class="card"><div class="centro m">Na geladeira há</div><div class="rel" id="mat">' + dur(agora() - i0) + '</div><div class="barra"><i style="width:' + Math.min(100, (agora() - i0) / (alvo * 600)).toFixed(1) + '%"></i></div><div class="centro" style="font-size:24px;font-weight:600;margin-bottom:18px">' + (ja ? '<span class="bom">Já pode bater</span>' : 'Pronta às ' + hora(pr) + (dd.toDateString() !== new Date().toDateString() ? ' de ' + dois(dd.getDate()) + '/' + dois(dd.getMonth() + 1) : '')) + '</div><div class="centro">' + [60, 120, 240, 720, 1440].map(function (m) { return bt('pil' + (alvo === m ? ' on' : ''), 'alvo', m, m / 60 + ' h'); }).join('') + '</div></div>';
        b1 = ['mat1', ja ? 'Tirar da geladeira' : 'Tirar antes da hora'];
      } else if (b.semMat) c = '<p class="vazio">Você pulou a maturação nesta batida.</p>';
      else { c = '<div class="card">A calda descansa na geladeira. A meta é de ' + (b.alvo || 240) / 60 + ' h e dá para mudar depois de começar.</div>'; b1 = ['mat0', 'Pôr na geladeira']; }
      if (e.mat >= 0 && e.S[e.mat]) c += '<p class="m">' + esc(e.S[e.mat][1] || e.S[e.mat][0]) + '</p>';
    } else if (et === 'junta') {
      var peso = 0; v.it.forEach(function (x) { if (!depois(x[2]) || onde(x[2]) === 'prep') peso += x[1] * b.n * K; });
      c = '<div class="card"><div style="display:flex;align-items:center"><div class="cresce"><b>Pese a calda fria</b><div class="m">Deve dar ' + g(peso) + ' g</div></div><input class="peso" id="pz" type="text" pattern="[0-9]*" placeholder="g" data-p="' + peso + '" value="' + esc(ui.pz) + '"></div><div id="agua">' + agua(peso) + '</div></div>' + pesos(dia('junta'), 'Agora pese e junte à calda') + passos(e.junta);
      b1 = ['bate', 'Ir para a batida'];
    } else {
      var t = relogio(b), nv = !t.run && !t.fim && t.left >= t.min * 60000;
      c = '<div class="card"><div class="centro m">' + (t.fim ? 'O tempo acabou' : t.run ? 'Batendo, faltam' : nv ? 'Tempo na EOS 4' : 'Pausado, faltam') + '</div><div class="rel" id="tm">' + mmss(t.left) + '</div><div class="centro">' + (nv ? [30, 40, 50].map(function (m) { return bt('pil' + (t.min === m ? ' on' : ''), 'tmin', m, m + ' min'); }).join('') : t.fim ? '' : bt('pil', 'tgo', '', t.run ? 'Pausar' : 'Continuar')) + '</div></div>' + passos(e.bate) + pesos(dia('bate'), 'No fim da batida, junte');
      b1 = nv ? ['tgo', 'Começar a bater'] : ['fim', 'Terminou de bater']; if (nv) ex = bt('lk', 'fim', '', 'Já bati, sem usar o timer');
    }
    if (!e.so && et !== au && !(et === 'mat' && au === 'prep')) { b1 = ['auto', 'Voltar para ' + N[au].toLowerCase()]; ex = ''; }
    var ai = O.indexOf(au);
    return topo(true, b.rname, pl(b.n, 'batida', 'batidas')) + '</div>' + (e.so ? '' : '<div class="etapas">' + O.map(function (k, i) { return bt((k === et ? 'on' : '') + (i < ai ? ' feito' : ''), 'et', k, N[k]); }).join('') + '</div>') + c + '<div class="centro">' + ex + bt('lk', 'repesa', '', 'Ver a pesagem') + bt('lk', 'apaga', '', ui.apaga ? 'Toque de novo para descartar' : 'Descartar esta produção') + '</div>' + (b1 ? cta(b1[0], b1[1]) : '');
  }
  function agua(p) { var z = parseFloat(String(ui.pz).replace(',', '.')) || 0, f = p - z; if (!z) return ''; return '<p style="margin:14px 0 0;font-size:21px">' + (f > 2 ? '<b>Coloque ' + g(f) + ' g de água fria e mixe.</b>' + (f / p > 0.12 ? '<br><span class="m p">Faltou ' + virg(f / p * 100, 0) + '%. Se ficou calda grudada na panela, raspe antes.</span>' : '') : f < -2 ? 'Passou ' + g(-f) + ' g do previsto. Pode seguir assim.' : '<span class="bom">Está no peso.</span>') + '</p>'; }
  function chip(k, m) { var on = curto && curto.k === tela.id + k; return '<button class="tm' + (on ? ' on' : '') + '" data-a="curto" data-v="' + k + '" data-m="' + m + '"' + (on ? ' id="curto"' : '') + '>' + (on ? mmss(curto.end - Date.now()) : m < 1 ? Math.round(m * 60) + ' s' : virg(m, 1) + ' min') + '</button>'; }
  function tEspera() { return topo(false, 'Ateliê', '') + '</div>' + (senha && !erroSenha ? '<p class="vazio">Abrindo suas receitas. Pode levar alguns segundos.</p>' : '<div class="card"><p style="margin:0 0 16px">Digite o código das receitas. Só precisa uma vez.</p><input id="cod" placeholder="Código" autocorrect="off" autocapitalize="off" autocomplete="off" style="font-size:26px;text-align:center" value="' + esc(ui.cod || '') + '"><p id="codm" style="margin:0;color:#F2A68B">' + esc(erroSenha) + '</p></div>' + cta('entra', 'Abrir receitas')); }
  function pinta() {
    var y = window.pageYOffset; ui.pintou = Date.now();
    app.innerHTML = !chave && !S.base ? tEspera() : tela.p === 'rec' ? tRec() : tela.p === 'pesar' ? tPesar() : tela.p === 'bater' ? tBater() : tHome();
    window.scrollTo(0, y);
  }

  /* ---------- ações ---------- */
  var A = {
    entra: function () { var c = lim((document.getElementById('cod') || {}).value || '').replace(/[^a-z0-9]/g, ''); ui.cod = c;
      if (c.length !== 12) { document.getElementById('codm').textContent = 'O código tem 12 letras e números.'; return; }
      senha = c; erroSenha = ''; document.activeElement.blur(); pinta(); if (trancado) setTimeout(destranca, 60); else buscaTranca(); },
    home: function () { vai({ p: 'home' }); }, abre: function (v) { abre(v); }, rec: function (v) { ui.n = 1; vai({ p: 'rec', id: v }); },
    cat: function (v) { ui.cat = v; pinta(); }, menos: function () { ui.n = Math.max(1, (ui.n || 1) - 1); pinta(); }, mais: function () { ui.n = Math.min(8, (ui.n || 1) + 1); pinta(); },
    comeca: function () { var r = rec(tela.id); if (r) vai({ p: 'pesar', id: cria(r, ui.n || 1) }); },
    cur: function (v) { ui.cur = +v; pinta(); },
    pesa: function (v) { var k = +v; muda(tela.id, function (b) { var vi = vista(prodDe(tela.id)), d = tem(b.ord, k); b.got = b.got || {}; b.prev = b.prev || {};
      if (d) { if (b.prev[k] != null) b.got[k] = b.prev[k]; else delete b.got[k]; delete b.prev[k]; }
      else { if (b.got[k] != null) b.prev[k] = b.got[k]; b.got[k] = Math.round(vi.it[k][1] * b.n * (b.k || 1) * 100) / 100; }
      b.ord = troca(b.ord, k); }); ui.cur = null; pinta(); },
    pesei: function () { var b = prodDe(tela.id), f = ordem(vista(b)).t.filter(function (k) { return !tem(b.ord, k); }); if (f.length) A.pesa(tem(f, ui.cur) ? ui.cur : f[0]); },
    desfaz: function () { var o = prodDe(tela.id).ord; if (o && o.length) A.pesa(o[o.length - 1]); },
    prepara: function () { vai({ p: 'bater', id: tela.id }); }, repesa: function () { vai({ p: 'pesar', id: tela.id }); },
    passo: function (v) { muda(tela.id, function (b) { b.done = troca(b.done, +v); }); pinta(); },
    tarde: function (v) { muda(tela.id, function (b) { b.late = troca(b.late, +v); }); pinta(); },
    et: function (v) { ui.et = v; pinta(); }, auto: function () { ui.et = null; pinta(); },
    mat0: function () { muda(tela.id, function (b) { b.mat0 = iso(agora()); b.mat1 = null; b.semMat = false; }); vai(tela); aviso('Maturação começou'); },
    mat1: function () { muda(tela.id, function (b) { b.mat1 = iso(agora()); }); vai(tela); },
    rematura: function () { muda(tela.id, function (b) { b.mat1 = null; b.et = null; }); vai(tela); },
    pula: function () { muda(tela.id, function (b) { b.semMat = true; b.mat0 = null; b.mat1 = null; }); vai(tela); },
    alvo: function (v) { muda(tela.id, function (b) { b.alvo = +v; }); pinta(); },
    bate: function () { muda(tela.id, function (b) { b.et = 'bate'; }); vai(tela); },
    tmin: function (v) { muda(tela.id, function (b) { b.tm = { min: +v, left: +v * 60000, end: 0, run: false, fim: false }; }); pinta(); },
    tgo: function () { muda(tela.id, function (b) { var t = relogio(b); b.tm = t.run ? { min: t.min, left: t.left, end: 0, run: false, fim: false } : { min: t.min, left: t.left, end: agora() + t.left, run: true, fim: false }; }); pinta(); },
    fim: function () { muda(tela.id, function (b) { var t = agora(); b.bat = relogio(b).min; b.wip = false; b.ini = b.date; b.date = iso(t); if (b.mat0) b.mat = Math.round(((b.mat1 ? new Date(b.mat1).getTime() : t) - new Date(b.mat0)) / 60000);
      b.ord = null; b.done = null; b.tm = null; b.got = null; b.prev = null; b.late = null; b.et = null; b.semMat = null; }); vai({ p: 'home' }); aviso(chave ? 'Foi para o caderno. Anote a prova no iPhone' : 'Batida terminada e guardada neste iPad'); },
    apaga: function () { if (!ui.apaga) { ui.apaga = 1; pinta(); setTimeout(function () { if (ui.apaga) { ui.apaga = 0; pinta(); } }, 4000); return; } muda(tela.id, function (b) { b.del = true; }); vai({ p: 'home' }); aviso('Produção descartada'); },
    curto: function (v, el) { var k = tela.id + v; curto = curto && curto.k === k ? null : { k: k, end: Date.now() + +el.getAttribute('data-m') * 60000 }; pinta(); }
  };
  document.addEventListener('click', function (ev) { var el = ev.target; while (el && el !== document && !(el.getAttribute && el.getAttribute('data-a'))) el = el.parentNode; if (!el || el === document) return; var f = A[el.getAttribute('data-a')]; if (f) f(el.getAttribute('data-v'), el); }, false);
  document.addEventListener('input', function (ev) { var el = ev.target;
    if (el.id === 'busca') { ui.q = el.value; document.getElementById('lista').innerHTML = tLista(lim(ui.q)); }
    if (el.id === 'pz') { ui.pz = el.value; document.getElementById('agua').innerHTML = agua(+el.getAttribute('data-p')); } }, false);

  /* ---------- relógio: timers e maturação, mesmo em outra tela ---------- */
  var avisei = {};
  setInterval(function () {
    var el, b;
    if (curto) { if (Date.now() >= curto.end) { curto = null; bip(); aviso('Tempo acabou'); pinta(); } else { el = document.getElementById('curto'); if (el) el.textContent = mmss(curto.end - Date.now()); } }
    if (!S.prod && !Object.keys(S.fila).length) return;
    lista().forEach(function (w) {
      if (w.tm && w.tm.run) { var l = w.tm.end - agora(), c5 = w.id + w.tm.end + 'c', c0 = w.id + w.tm.end + 'z';
        if (l <= 300000 && l > 0 && !avisei[c5]) { avisei[c5] = 1; aviso(w.rname + ': faltam ' + Math.ceil(l / 60000) + ' minutos'); bip(); }
        if (l <= 0 && !avisei[c0]) { avisei[c0] = 1; if (l > -60000) { bip(); setTimeout(bip, 6000); aviso(w.rname + ': tempo de bater acabou'); } if (!digitando()) pinta(); } }
      if (w.mat0 && !w.mat1) { var q = agora() - new Date(w.mat0) - (w.alvo || 240) * 60000, cm = w.id + w.mat0 + w.alvo; if (q >= 0 && !avisei[cm]) { avisei[cm] = 1; if (q < 60000) { bip(); aviso(w.rname + ': já pode bater'); } } }
    });
    if (tela.p === 'bater') { el = document.getElementById('tm'); b = el && prodDe(tela.id); if (b) el.textContent = mmss(relogio(b).left); }
    el = document.getElementById('rel'); if (el) el.textContent = hora(Date.now());
    if (Date.now() - ui.pintou > 60000 && !digitando() && (tela.p === 'home' ? lista().length : document.getElementById('mat'))) pinta();
  }, 1000);
  window.addEventListener('hashchange', function () { var m = /[#&]k=([\w-]{20,200})/.exec(location.hash); if (m && m[1] !== chave) { try { localStorage.setItem(KEY + '-k', m[1]); } catch (e) {} location.reload(); } }, false);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) ciclo(); }, false);
  window.addEventListener('online', ciclo, false);
  document.addEventListener('keydown', function (ev) { if (ev.keyCode === 13 && ev.target.id === 'cod') A.entra(); }, false);
  pinta(); if (chave) ciclo(); else buscaTranca();
}());
