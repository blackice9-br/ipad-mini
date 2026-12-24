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
      var antes = retrato(), pbase = !!r.base;
      if (r.base) { S.base = r.base; S.vb = r.vb; }
      if (r.prod) S.prod = r.prod; if (r.ipad && r.ipad.b) S.ipad = r.ipad;
      rede = 'ok'; ultima = Date.now(); guarda();
      if (tela.p === 'espera') tela = { p: 'home' };
      if (pbase || retrato() !== antes) { if (!digitando()) pinta(); } else status();
      fim();
    });
  }
  function digitando() { var a = document.activeElement; return a && a.tagName === 'INPUT'; }
  function retrato() { return JSON.stringify(lista()); }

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
  var WCOL = ['#9CCFE2', '#E8B07A', '#B9D99B', '#E59A9A', '#C6B3E6', '#F2D57E', '#8FC1B5', '#D9A6C8'];
  var P = { home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', book: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM9 9h6M9 13h4', back: 'M15 6l-6 6 6 6', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', arrow: 'M5 12h14M13 6l6 6-6 6', check: 'M5 12l5 5 9-10', undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4', sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4', moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z', timer: 'M12 8v5l3 2M12 4a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM10 2h4', trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3' };
  function ic(n, s, w) { return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" stroke-width="' + (w || 2) + '"><path d="' + P[n] + '"/></svg>'; }
  function claro(v) { try { if (v != null) localStorage.setItem(KEY + '-claro', v ? '1' : ''); else v = !!localStorage.getItem(KEY + '-claro'); } catch (e) {} document.documentElement.className = v ? 'claro' : ''; return v; }
  function vai(t) { tela = t; ui.cur = null; ui.et = null; ui.pz = ''; ui.apaga = 0; pinta(); window.scrollTo(0, 0); app.className = ''; void app.offsetWidth; app.className = 'entra'; }
  function txtStatus() {
    if (!chave) return 'Só neste iPad';
    var n = Object.keys(S.fila).length;
    if (rede === 'erro') return n ? 'Sem conexão. ' + pl(n, 'mudança guardada', 'mudanças guardadas') + ' aqui' : 'Sem conexão. Tentando de novo';
    if (rede === 'indo' && !ultima) return 'Conectando…';
    return n ? 'Enviando…' : 'Em dia às ' + hora(ultima);
  }
  function status() { var e = document.getElementById('st'); if (e) e.textContent = txtStatus(); }
  /* sempre <div>: o Safari 9 não aceita flex em <button> */
  function bt(cls, a, v, h, css) { return '<div role="button" class="' + cls + '" data-a="' + a + '" data-v="' + esc(v) + '"' + (css ? ' style="' + css + '"' : '') + '>' + h + '</div>'; }
  function cor(r) { return r && /^#[0-9A-Fa-f]{6}$/.test(r.cor) ? r.cor : '#F2ECE4'; }
  function foto(r, grande) { return r && /^[\w-]+$/.test(r.ft || '') ? '<img alt="" src="atelie/fotos/' + (grande ? '' : 'p/') + r.ft + '.jpg">' : '<div class="cor" style="background:' + cor(r) + '"></div>'; }
  function reais(r, n) { if (!r.cu) return ''; return (r.ce && !r.cf ? '≈ ' : '') + 'R$ ' + (r.cu * (n || 1)).toFixed(2).replace('.', ',') + (r.cf ? '+' : ''); }
  function voltar(a) { return bt('volta', a || 'home', '', ic('back', 24, 2.4) + 'Voltar'); }
  function topo(a, tit, sub, dir) { return '<div class="topo">' + voltar(a) + '<div class="meio"><div class="t">' + esc(tit) + '</div><div class="sub">' + sub + '</div></div><div class="lado">' + (dir || '') + '</div></div>'; }
  function cta(a, t, icone, antes) { return '<div class="dock"><div>' + (antes || '') + bt('cta', a, '', t + '<span class="ic">' + ic(icone || 'arrow', 24, 2.3) + '</span>') + '</div></div>'; }
  function nav(on) { return '<div class="nav">' + bt(on === 'home' ? 'on' : '', 'home', '', ic('home', 26, 1.8) + 'Hoje') + bt(on === 'lista' ? 'on' : '', 'receitas', '', ic('book', 26, 1.8) + 'Receitas') + '</div>'; }
  function campo(ph) { return '<div class="campo">' + ic('search', 22, 2) + '<input id="busca" placeholder="' + ph + '" autocorrect="off" autocapitalize="off" autocomplete="off" value="' + esc(ui.q) + '"></div>'; }
  function sec(t, a, l) { return '<div class="sec"><h2>' + t + '</h2>' + (a ? bt('lk', a, '', l) : '') + '</div>'; }
  function cartao(cls, a, v, r, sobre, nome, sub) { return bt('card cartao ' + cls, a, v, '<div class="foto">' + foto(r) + '</div><div class="cresce">' + (sobre ? '<div class="sub b" style="color:var(--text)">' + sobre + '</div>' : '') + '<div class="nm">' + esc(nome) + '</div><div class="sub">' + sub + '</div></div><div class="circ pri">' + ic('arrow', 22, 2.2) + '</div>'); }

  var DIAS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'], MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  function tHome() {
    var ws = lista(), rs = (S.base && S.base.rec) || [], d = new Date(), h, u = rec(S.ult) || rs.filter(function (r) { return r.fv; })[0] || rs[0], fav = rs.filter(function (r) { return r.fv; });
    h = '<div class="topo">' + bt('circ', 'tema', '', ic(document.documentElement.className ? 'moon' : 'sun', 23, 1.8)) + '<div class="logo" style="padding-left:16px"><b>ateliê</b><small>blackice gelato</small></div><div class="rel0" id="rel">' + hora(d) + '</div></div>';
    if (!S.base) return h + '<p class="vazio">Buscando suas receitas. A primeira vez pode levar um minuto.<br><span id="st">' + txtStatus() + '</span></p>';
    h += '<div class="row" style="justify-content:space-between;margin-bottom:10px"><span class="sub">' + DIAS[d.getDay()] + ', ' + d.getDate() + ' de ' + MESES[d.getMonth()] + '</span><span class="ponto" id="st">' + txtStatus() + '</span></div><h1 style="font-size:42px">O que vamos bater hoje?</h1>' + campo('Buscar receita') + '<div id="lista"></div><div id="resto">';
    if (ws.length) {
      var w = ws[0], f = fase(w), r = rec(w.rid);
      h += bt('hero wip', 'abre', w.id, '<div class="cresce"><span class="etiq">' + f[0] + '</span><div class="tt">' + esc(w.rname) + '</div><div class="sub">' + f[1] + ' · ' + pl(w.n, 'batida', 'batidas') + '</div><span class="btc">Continuar</span></div><div class="foto">' + foto(r, 1) + '</div>');
      h += ws.slice(1).map(function (b) { var q = fase(b); return cartao('wip', 'abre', b.id, rec(b.rid), q[0], b.rname, q[1] + ' · ' + pl(b.n, 'batida', 'batidas')); }).join('');
    } else h += bt('hero', 'receitas', '', '<div class="cresce"><span class="etiq">Nada em andamento</span><div class="tt">Escolha uma receita e comece a pesar</div><span class="btc">Ver receitas</span></div><div class="foto">' + foto(u, 1) + '</div>');
    if (u) h += sec('Continuar', 'receitas', 'Ver receitas') + cartao('', 'rec', u.id, u, '', u.n, esc(u.or || u.c) + (u.vg ? '' : ' · 550 ml · EOS 4') + (reais(u) ? '<br><span class="b" style="color:var(--text)">Custo: ' + reais(u) + '</span>' : ''));
    if (fav.length) h += sec('Favoritas', 'favs', 'Ver todas') + '<div class="rola" data-h="fav">' + fav.map(function (x) { return bt('card mini', 'rec', x.id, '<div class="foto">' + foto(x) + '</div><div class="nm">' + esc(x.n) + '</div><div class="sub">' + esc(x.c) + '</div>'); }).join('') + '</div>';
    var ft = chave ? [] : Object.keys(S.fila).map(function (k) { return S.fila[k]; }).filter(function (b) { return !b.wip && !b.del; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    if (ft.length) h += sec('Terminadas neste iPad') + '<div class="rola" data-h="fim">' + ft.slice(0, 8).map(function (b) { var e = new Date(b.date); return '<div class="card mini"><div class="foto">' + foto(rec(b.rid)) + '</div><div class="nm">' + esc(b.rname) + '</div><div class="sub">' + dois(e.getDate()) + '/' + dois(e.getMonth() + 1) + ' · ' + pl(b.n, 'batida', 'batidas') + '</div></div>'; }).join('') + '</div>';
    return h + '</div>' + nav('home');
  }
  function tReceitas() {
    if (!S.base) return tHome();
    var rs = S.base.rec, cats = [], sab = {}, sl;
    rs.forEach(function (r) { if (!tem(cats, r.c)) cats.push(r.c); if (r.fl && r.ft) { if (!sab[r.fl]) sab[r.fl] = { k: r.fl, n: r.fn, r: r, q: 0 }; sab[r.fl].q++; } });
    sl = Object.keys(sab).map(function (k) { return sab[k]; }).sort(function (a, b) { return b.q - a.q; });
    return '<div style="margin-bottom:4px"><div class="sub">' + pl(rs.length, 'receita', 'receitas') + ' · 550 ml por batida</div><h1 style="font-size:40px">Receitas</h1></div>' + campo('Buscar receita') +
      '<div class="rola" data-h="cat">' + bt('pil' + (ui.cat === '' ? ' on' : ''), 'cat', '', 'Todas') + (rs.some(function (r) { return r.fv; }) ? bt('pil' + (ui.cat === '*' ? ' on' : ''), 'cat', '*', '★ Favoritas') : '') + cats.map(function (c) { return bt('pil' + (ui.cat === c ? ' on' : ''), 'cat', c, esc(c)); }).join('') + '</div>' +
      '<div class="rola" data-h="sab" style="padding-top:12px">' + sl.map(function (s) { var on = ui.cat === 'fl:' + s.k; return bt('sabor' + (on ? ' on' : ''), 'cat', on ? '' : 'fl:' + s.k, '<div class="foto">' + foto(s.r) + '</div><div class="n1">' + esc(s.n) + '</div>'); }).join('') + '</div><div id="lista">' + tLista(lim(ui.q)) + '</div>' + nav('lista');
  }
  function tLista(q) {
    var rs = S.base.rec.filter(function (r) { var c = tela.p === 'lista' ? ui.cat : ''; return (!c || (c === '*' ? r.fv : c.slice(0, 3) === 'fl:' ? r.fl === c.slice(3) : r.c === c)) && (!q || lim(r.n).indexOf(q) >= 0); }).sort(function (a, b) { var x = lim(a.n), y = lim(b.n); return x < y ? -1 : x > y ? 1 : 0; });
    if (!rs.length) return '<p class="vazio">Nenhuma receita encontrada.</p>';
    return '<div class="sub" style="margin:14px 4px 10px">' + pl(rs.length, 'receita', 'receitas') + '</div><div class="card lst">' + rs.map(function (r) { return bt('linha', 'rec', r.id, '<div class="foto">' + foto(r) + '</div><div class="cresce"><div class="nm">' + (r.fv ? '★ ' : '') + esc(r.n) + '</div><div class="sub">' + esc(r.tp || r.c) + ' · ' + esc(r.or || '') + (r.ver > 1 ? ' · V' + r.ver : '') + '</div></div><div class="g" style="font-size:18px">' + reais(r) + '</div>'); }).join('') + '</div>';
  }
  function trilho(ks, S1, feito, extra) { return ks.map(function (k, j) { var s = S1[k], d = feito && tem(feito, k); if (!s) return '';
    var corpo = '<div class="trilho"><div class="num">' + (d ? ic('check', 17, 3) : j + 1) + '</div>' + (j < ks.length - 1 ? '<div class="fio"></div>' : '') + '</div><div class="cp"><div class="nome">' + esc(s[0]) + '</div>' + (d || !s[1] ? '' : '<div class="d">' + esc(s[1]) + '</div>') + '</div>';
    return '<div class="row" style="align-items:stretch">' + (feito ? bt('passo cresce' + (d ? ' ok' : ''), 'passo', k, corpo) : '<div class="passo cresce">' + corpo + '</div>') + (extra && !d && s[2] ? '<div>' + chip(k, +s[2]) + '</div>' : '') + '</div>'; }).join(''); }
  function tRec() {
    var r = rec(tela.id); if (!r) return tHome(); var n = ui.n || 1, tot = 0, tb = ui.aba === 'modo' ? 'modo' : 'ing', tr = [];
    r.it.forEach(function (x) { tot += x[1] * n; });
    if (r.cu) tr.push([reais(r, n), n === 1 ? (r.vg ? 'por receita' : 'por batida') : 'em ' + n]); if (!r.vg) tr.push(['≈ ' + 690 * n + ' ml', virg(690 * n / 500, 1) + (n > 1 ? ' potes' : ' pote')]); tr.push([g(tot) + ' g', 'na balança']);
    var a = lista().filter(function (b) { return b.rid === r.id; }).map(function (b) { var q = fase(b); return cartao('wip', 'abre', b.id, r, q[0], 'Em andamento', q[1] + ' · ' + pl(b.n, 'batida', 'batidas')); }).join('');
    return '<div class="topo">' + voltar('sai') + '</div><div class="cab">' + bt('foto', r.ft ? 'foto' : '', r.id, foto(r, 1)) + '<div class="cresce"><div><span class="tag f">' + esc(r.tp || r.c) + '</span>' + (r.or ? '<span class="tag">' + esc(r.or) + '</span>' : '') + '<span class="tag">V' + r.ver + '</span></div><h1>' + esc(r.n) + '</h1></div></div>' + a +
      '<div class="card tres">' + tr.map(function (x) { return '<div><b>' + x[0] + '</b><span class="sub">' + x[1] + '</span></div>'; }).join('') + '</div><div class="seg">' + bt(tb === 'ing' ? 'on' : '', 'aba', 'ing', 'Ingredientes') + bt(tb === 'modo' ? 'on' : '', 'aba', 'modo', 'Preparo') + '</div>' +
      (tb === 'ing' ? '<div class="card lst">' + r.it.map(function (x) { return '<div class="linha"><div class="cresce">' + esc(x[0]) + (depois(x[2]) || x[2] === 'q' ? '<div class="sub">' + QUANDO[x[2]] + '</div>' : '') + '</div><div class="pct">' + virg(x[1] * n / (tot || 1) * 100, 1) + '%</div><div class="g" style="width:96px">' + g(x[1] * n) + ' g</div></div>'; }).join('') + '</div>'
        : r.e.S.length ? '<div style="padding-top:6px">' + trilho(r.e.S.map(function (s, k) { return k; }), r.e.S) + '</div>' : '<p class="vazio">Sem preparo escrito.</p>') +
      cta('comeca', 'Pesar', 'arrow', '<div class="qtd">' + bt('circ', 'menos', '', ic('minus', 22, 2.2)) + '<span>' + n + '<small>' + (r.vg ? (n === 1 ? 'receita' : 'receitas') : n === 1 ? 'batida' : 'batidas') + '</small></span>' + bt('circ pri', 'mais', '', ic('plus', 22, 2.2)) + '</div>');
  }
  var QUANDO = { q: 'na calda quente', f: 'depois que a calda esfriar', b: 'na hora de bater', e: 'no fim da batida' };
  function ordem(v) { var a = [], b = [], c = []; v.it.forEach(function (x, k) { if (x[2] === 'q') c.push(k); else if (x[2] === 'p') (x[3] ? b : a).push(k); }); return { a: a, b: b, c: c, t: a.concat(b, c) }; }
  function marca(a, k, d, atual) { var c = WCOL[k % 8]; return bt('marca', a, k, d ? ic('check', 19, 3.2) : '', 'border-color:' + c + (d ? ';background:' + c : atual ? ';box-shadow:0 0 0 5px var(--track)' : '')); }
  function tPesar() {
    var b = prodDe(tela.id), v = b && vista(b); if (!v) { tela = { p: 'home' }; return tHome(); }
    var K = b.k || 1, got = b.got || {}, o = ordem(v), falta = o.t.filter(function (k) { return !tem(b.ord, k); }), cur = ui.cur != null && tem(falta, ui.cur) ? ui.cur : falta[0], tot = 0, ja = 0, pz = 0, h, varios, dp;
    function need(k) { return v.it[k][1] * b.n * K; }
    function resto(k) { return Math.max(0, need(k) - (got[k] || 0)); }
    v.it.forEach(function (x, k) { tot += need(k); }); o.t.forEach(function (k) { pz += need(k); ja += got[k] != null ? got[k] : tem(b.ord, k) ? need(k) : 0; });
    dp = v.it.map(function (x, k) { return k; }).filter(function (k) { return depois(v.it[k][2]); });
    varios = (o.a.length ? 1 : 0) + (o.b.length ? 1 : 0) + (o.c.length ? 1 : 0) > 1 || dp.length;
    function grupo(t, ks) { return ks.length ? (varios ? '<div class="grupo">' + t + '</div>' : '') + ks.map(function (k) { var d = tem(b.ord, k);
      return '<div class="linha pesa' + (d ? ' ok' : k === cur ? ' atual' : '') + '">' + marca('pesa', k, d, k === cur) + bt('cresce nome', 'cur', k, esc(v.it[k][0])) + (d ? '<div class="pct" style="color:' + WCOL[k % 8] + '">' + virg(need(k) / tot * 100, 1) + '%</div>' : '') + '<div class="g">' + (d ? g(got[k] != null ? got[k] : need(k)) : (got[k] ? '+' : '') + g(resto(k))) + ' g</div></div>'; }).join('') : ''; }
    var seg = falta.filter(function (k) { return k !== cur; })[0];
    h = topo('home', b.rname, pl(b.n, 'batida', 'batidas') + ' · ' + g(tot) + ' g', (b.ord || []).length ? bt('circ', 'desfaz', '', ic('undo', 23, 1.8)) : '') + '<div class="col2"><div class="b1"><div class="card big"><div class="barrinha">' + o.t.map(function (k) { var c = WCOL[k % 8]; return '<i style="flex:' + Math.max(0.03, need(k) / (pz || 1)).toFixed(3) + (tem(b.ord, k) ? ';background:' + c : k === cur ? ';box-shadow:inset 0 0 0 3px ' + c : '') + '"></i>'; }).join('') + '</div>';
    h += falta.length ? '<div class="row sub" style="justify-content:space-between;font-size:18px"><span>' + (o.t.length - falta.length + 1) + ' de ' + o.t.length + '</span><span>Já pesado <span class="b" style="color:var(--text)">' + g(ja) + ' g</span></span></div><div class="q">' + esc(v.it[cur][0]) + (got[cur] ? ' · completar' : '') + '</div><div class="n">' + (got[cur] ? '+' : '') + g(resto(cur)) + '<small> g</small></div><div class="pe">' + (seg != null ? 'A seguir: <b>' + esc(v.it[seg][0]) + ', ' + g(resto(seg)) + ' g</b>' : 'Último ingrediente') + '</div>' : '<div class="q">Tudo pesado</div><div class="sub" style="font-size:18px;margin-top:6px">Fica salvo em Hoje.</div>';
    h += '</div></div><div class="b2"><div class="card lst">' + grupo('Líquidos e úmidos', o.a) + grupo('Secos · misture todos juntos', o.b) + grupo('Em um pote à parte · entra na calda quente', o.c) + '</div>';
    if (dp.length) h += '<div class="dep"><div class="row" style="font-size:20px;font-weight:600">' + ic('timer', 22, 2) + '<span style="margin-left:10px">Pese depois</span></div>' + dp.map(function (k) { return '<div class="linha"><div class="cresce sub" style="font-size:19px">' + esc(v.it[k][0]) + '<div class="sub">' + QUANDO[v.it[k][2]] + '</div></div><div class="g" style="color:var(--muted)">' + g(need(k)) + ' g</div></div>'; }).join('') + '</div>';
    return h + '</div></div>' + (falta.length ? cta('pesei', 'Pesei', 'check') : cta('prepara', 'Preparar e maturar'));
  }
  function auto(b, e) { if (e.so) return 'prep'; if (b.et === 'bate' || (b.tm && b.tm.run)) return 'bate'; return b.mat1 || b.semMat ? 'junta' : b.mat0 ? 'mat' : 'prep'; }
  function relogio(b) { var t = b.tm || {}, min = t.min || 40; return { min: min, run: !!t.run && t.end > agora(), fim: !!t.fim || (!!t.run && t.end <= agora()), left: t.run ? Math.max(0, t.end - agora()) : (t.left || (t.fim ? 0 : min * 60000)) }; }
  function tBater() {
    var b = prodDe(tela.id), v = b && vista(b); if (!v) { tela = { p: 'home' }; return tHome(); }
    var e = v.e, K = b.k || 1, au = auto(b, e), et = e.so ? 'prep' : ui.et || au, O = ['prep', 'mat', 'junta', 'bate'], c = '', b1 = null, ex = '';
    function onde(f) { return f === 'e' ? 'bate' : f === 'f' && e.expl ? 'prep' : 'junta'; }
    function dia(q) { var o = []; v.it.forEach(function (x, k) { if (depois(x[2]) && onde(x[2]) === q) o.push(k); }); return o; }
    var N = { prep: 'Preparar', mat: 'Maturar', junta: dia('junta').length ? 'Juntar' : 'Conferir', bate: 'Bater' };
    function passos(ks) { return ks.length ? '<div style="margin-bottom:8px">' + trilho(ks, e.S, b.done || [], 1) + '</div>' : ''; }
    function pesos(ks, t) { return ks.length ? '<div class="card" style="padding:18px 20px 6px;margin-bottom:18px"><div style="font-size:20px;font-weight:600">' + t + '</div>' + ks.map(function (k) { var d = tem(b.late, k); return '<div class="linha pesa' + (d ? ' ok' : '') + '">' + marca('tarde', k, d) + '<div class="cresce nome">' + esc(v.it[k][0]) + '</div><div class="g">' + g(v.it[k][1] * b.n * K) + ' g</div></div>'; }).join('') + '</div>' : ''; }
    if (et === 'prep') {
      c = (e.pre.length ? passos(e.pre) : '<p class="vazio">Esta receita não tem preparo escrito.</p>') + pesos(dia('prep'), 'Com a calda já fria, pese e junte') + (e.so ? '' : '<div class="row" style="padding:6px 2px"><span class="cresce" style="color:var(--muted)">Timer do mixer</span>' + chip('m1', 1) + chip('m2', 2) + '</div>');
      b1 = e.so ? ['fim', 'Terminei o preparo'] : ['mat0', 'Pôr na geladeira']; if (!e.so) ex = bt('lk', 'pula', '', 'Pular a maturação');
    } else if (et === 'mat') {
      if (b.mat1) c = '<div class="card big"><div class="sub" style="font-size:18px">Maturou</div><div class="etg">' + dur(new Date(b.mat1) - new Date(b.mat0)) + '</div><div class="sub" style="font-size:18px">das ' + hora(b.mat0) + ' às ' + hora(b.mat1) + '</div>' + bt('lk', 'rematura', '', 'Voltar a maturar') + '</div>';
      else if (b.mat0) { var alvo = b.alvo || 240, i0 = new Date(b.mat0).getTime(), pr = i0 + alvo * 60000, ja = agora() >= pr, dd = new Date(pr);
        c = '<div class="card big"><div class="sub" style="font-size:18px">Na geladeira há</div><div class="etg" id="mat">' + dur(agora() - i0) + '</div><div class="barra"><i style="width:' + Math.min(100, (agora() - i0) / (alvo * 600)).toFixed(1) + '%"></i></div><div style="font-size:23px;font-weight:500;margin-bottom:20px">' + (ja ? '<span class="bom">Já pode bater</span>' : 'Pronta às ' + hora(pr) + (dd.toDateString() !== new Date().toDateString() ? ' de ' + dois(dd.getDate()) + '/' + dois(dd.getMonth() + 1) : '')) + '</div>' + [60, 120, 240, 720, 1440].map(function (m) { return bt('pil' + (alvo === m ? ' on' : ''), 'alvo', m, m / 60 + ' h'); }).join('') + '</div><p class="sub centro">Pode sair do app: a contagem continua e a receita fica em Hoje.</p>';
        b1 = ['mat1', ja ? 'Tirar da geladeira' : 'Tirar antes da hora'];
      } else if (b.semMat) c = '<p class="vazio">Você pulou a maturação nesta batida.</p>';
      else { c = '<div class="card big"><div style="font-size:22px;font-weight:600">A calda descansa na geladeira</div><div class="sub" style="font-size:18px;margin-top:6px">' + (b.alvo || 240) / 60 + ' h de meta. Dá para mudar depois de começar.</div></div>'; b1 = ['mat0', 'Pôr na geladeira']; }
      if (e.mat >= 0 && e.S[e.mat]) c += '<p style="color:var(--muted);margin:14px 4px">' + esc(e.S[e.mat][1] || e.S[e.mat][0]) + '</p>';
    } else if (et === 'junta') {
      var peso = 0; v.it.forEach(function (x) { if (!depois(x[2]) || onde(x[2]) === 'prep') peso += x[1] * b.n * K; });
      c = '<div class="card" style="padding:20px;margin-bottom:18px"><div class="row"><div class="cresce"><div style="font-size:20px;font-weight:600">Pese a calda fria</div><div style="font-size:19px;margin-top:4px">Deve dar <span style="font-weight:600">' + g(peso) + ' g</span></div></div><input class="peso" id="pz" type="text" pattern="[0-9]*" placeholder="g" data-p="' + peso + '" value="' + esc(ui.pz) + '"></div><div id="agua">' + agua(peso) + '</div></div>' + pesos(dia('junta'), 'Agora pese e junte à calda') + passos(e.junta);
      b1 = ['bate', 'Ir para a batida'];
    } else {
      var t = relogio(b), nv = !t.run && !t.fim && t.left >= t.min * 60000;
      c = '<div class="timer"><div class="sub">' + (t.fim ? 'O tempo acabou' : t.run ? 'Batendo, faltam' : nv ? 'Tempo na EOS 4' : 'Pausado, faltam') + '</div><div class="rel" id="tm">' + mmss(t.left) + '</div>' + (nv ? [30, 40, 50].map(function (m) { return bt('pil' + (t.min === m ? ' on' : ''), 'tmin', m, m + ' min'); }).join('') : t.fim ? '' : bt('pil', 'tgo', '', t.run ? 'Pausar' : 'Continuar')) + (t.fim ? '' : '<div class="sub" style="font-size:15px;margin-top:18px">Aviso quando faltarem 5 minutos</div>') + '</div>' + passos(e.bate) + pesos(dia('bate'), 'No fim da batida, junte');
      b1 = nv ? ['tgo', 'Começar a bater'] : ['fim', 'Terminou de bater']; if (nv) ex = bt('lk', 'fim', '', 'Já bati, sem usar o timer');
    }
    if (!e.so && et !== au && !(et === 'mat' && au === 'prep')) { b1 = ['auto', 'Voltar para ' + N[au].toLowerCase()]; ex = ''; }
    var ai = O.indexOf(au);
    return topo('home', b.rname, pl(b.n, 'batida', 'batidas'), bt('circ' + (ui.apaga ? ' pri' : ''), 'apaga', '', ic('trash', 22, 1.8))) + (e.so ? '' : '<div class="etapas">' + O.map(function (k, i) { return bt((k === et ? 'on' : '') + (i < ai ? ' feito' : '') + (k === au ? ' agora' : ''), 'et', k, N[k]); }).join('') + '</div>') + c + '<div class="centro">' + ex + bt('lk', 'repesa', '', 'Ver a pesagem') + '</div>' + (b1 ? cta(b1[0], b1[1]) : '');
  }
  function agua(p) { var z = parseFloat(String(ui.pz).replace(',', '.')) || 0, f = p - z; if (!z) return ''; return '<div class="agua">' + (f > 2 ? '<b style="font-weight:600">Coloque ' + g(f) + ' g de água fria e mixe</b>' + (f / p > 0.12 ? '<div class="sub" style="margin-top:4px">Faltou ' + virg(f / p * 100, 0) + '%. Se ficou calda grudada na panela, raspe antes: a água só repõe o que evaporou.</div>' : '') : f < -2 ? 'Passou ' + g(-f) + ' g do previsto. Pode seguir assim.' : '<span class="bom">Está no peso.</span>') + '</div>'; }
  function chip(k, m) { var on = curto && curto.k === tela.id + k; return '<div role="button" class="tm' + (on ? ' on' : '') + '" data-a="curto" data-v="' + k + '" data-m="' + m + '">' + ic('timer', 18, 2) + '<span' + (on ? ' id="curto"' : '') + '>' + (on ? mmss(curto.end - Date.now()) : m < 1 ? Math.round(m * 60) + ' s' : virg(m, 1) + ' min') + '</span></div>'; }
  function tEspera() { return '<div class="topo" style="justify-content:center;margin:60px 0 30px"><div class="logo"><b style="font-size:44px">ateliê</b><small style="font-size:13px">blackice gelato</small></div></div>' + (senha && !erroSenha ? '<p class="vazio">Abrindo suas receitas. Pode levar alguns segundos.</p>' : '<div class="centro" style="font-size:20px">Digite o código das receitas. Só precisa uma vez.</div><div class="campo"><input id="cod" placeholder="Código" autocorrect="off" autocapitalize="off" autocomplete="off" style="font-size:26px;text-align:center;padding:0" value="' + esc(ui.cod || '') + '"></div><p id="codm" class="centro" style="margin:0;color:#F2A68B">' + esc(erroSenha) + '</p>' + cta('entra', 'Abrir receitas')); }
  function pinta() {
    var y = window.pageYOffset, h = {}, l = document.querySelectorAll('[data-h]'), i; ui.pintou = Date.now();
    for (i = 0; i < l.length; i++) h[l[i].getAttribute('data-h')] = l[i].scrollLeft;
    app.innerHTML = !chave && !S.base ? tEspera() : tela.p === 'rec' ? tRec() : tela.p === 'pesar' ? tPesar() : tela.p === 'bater' ? tBater() : tela.p === 'lista' ? tReceitas() : tHome();
    l = document.querySelectorAll('[data-h]'); for (i = 0; i < l.length; i++) l[i].scrollLeft = h[l[i].getAttribute('data-h')] || 0;
    if (tela.p === 'home') achados();
    window.scrollTo(0, y);
  }
  function achados() { var l = document.getElementById('lista'), r = document.getElementById('resto'); if (!l) return; if (tela.p === 'home') { l.innerHTML = ui.q ? tLista(lim(ui.q)) : ''; if (r) r.style.display = ui.q ? 'none' : ''; } else l.innerHTML = tLista(lim(ui.q)); }

  /* ---------- ações ---------- */
  var A = {
    entra: function () { var c = lim((document.getElementById('cod') || {}).value || '').replace(/[^a-z0-9]/g, ''); ui.cod = c;
      if (c.length !== 12) { document.getElementById('codm').textContent = 'O código tem 12 letras e números.'; return; }
      senha = c; erroSenha = ''; document.activeElement.blur(); pinta(); if (trancado) setTimeout(destranca, 60); else buscaTranca(); },
    home: function () { ui.q = ''; vai({ p: 'home' }); }, receitas: function () { ui.q = ''; ui.cat = ''; vai({ p: 'lista' }); }, favs: function () { ui.q = ''; ui.cat = '*'; vai({ p: 'lista' }); }, sai: function () { var y = ui.y || 0; vai({ p: tela.de || 'home' }); window.scrollTo(0, y); },
    tema: function () { claro(!document.documentElement.className); pinta(); }, aba: function (v) { ui.aba = v; pinta(); },
    foto: function (v) { var r = rec(v), d = document.createElement('div'); d.id = 'visor'; d.innerHTML = '<div class="foto">' + foto(r, 1) + '</div>' + esc(r.n); d.setAttribute('data-a', 'fecha'); document.body.appendChild(d); }, fecha: function () { var d = document.getElementById('visor'); if (d) d.parentNode.removeChild(d); }, abre: function (v) { abre(v); }, rec: function (v) { ui.n = 1; ui.aba = 'ing'; ui.y = window.pageYOffset; S.ult = v; guarda(); vai({ p: 'rec', id: v, de: tela.p === 'lista' ? 'lista' : 'home' }); },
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
    apaga: function () { if (!ui.apaga) { ui.apaga = 1; pinta(); aviso('Toque de novo para descartar'); setTimeout(function () { if (ui.apaga) { ui.apaga = 0; pinta(); } }, 4000); return; } muda(tela.id, function (b) { b.del = true; }); vai({ p: 'home' }); aviso('Produção descartada'); },
    curto: function (v, el) { var k = tela.id + v; curto = curto && curto.k === k ? null : { k: k, end: Date.now() + +el.getAttribute('data-m') * 60000 }; pinta(); }
  };
  document.addEventListener('click', function (ev) { var el = ev.target; while (el && el !== document && !(el.getAttribute && el.getAttribute('data-a'))) el = el.parentNode; if (!el || el === document) return; var f = A[el.getAttribute('data-a')]; if (f) f(el.getAttribute('data-v'), el); }, false);
  document.addEventListener('input', function (ev) { var el = ev.target;
    if (el.id === 'busca') { ui.q = el.value; achados(); }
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
  claro(); pinta(); if (chave) ciclo(); else buscaTranca();
}());
