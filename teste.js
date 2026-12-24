/* ES5 puro: precisa rodar no Safari 9 (iOS 9.3.5). */
(function () {
  function id(x) { return document.getElementById(x); }
  function linha(tab, nome, valor, classe) {
    var tr = document.createElement('tr'), a = document.createElement('td'), b = document.createElement('td');
    a.appendChild(document.createTextNode(nome));
    b.appendChild(document.createTextNode(valor));
    b.className = 'v ' + (classe || '');
    tr.appendChild(a); tr.appendChild(b); id(tab).appendChild(tr);
  }
  function tenta(f) { try { return !!f(); } catch (e) { return false; } }
  function recurso(nome, f) { var ok = tenta(f); linha('rec', nome, ok ? 'funciona' : 'não tem', ok ? 'ok' : 'no'); }
  function css(p, v) { return function () { return window.CSS && CSS.supports && CSS.supports(p, v); }; }
  function sintaxe(c) { return function () { new Function(c); return true; }; }

  var ios = /OS (\d+[_\d]*) like Mac/.exec(navigator.userAgent);
  linha('info', 'Versão do iOS', ios ? ios[1].replace(/_/g, '.') : 'não identificada');
  linha('info', 'Tela', screen.width + ' x ' + screen.height + ', densidade ' + (window.devicePixelRatio || 1));
  linha('info', 'Área útil', window.innerWidth + ' x ' + window.innerHeight);
  linha('info', 'Aberto pela Tela de Início', navigator.standalone ? 'sim' : 'não');

  recurso('Salvar dados no aparelho', function () { localStorage.setItem('t', '1'); localStorage.removeItem('t'); return true; });
  recurso('Banco local (IndexedDB)', function () { return window.indexedDB; });
  recurso('Funcionar sem internet (Service Worker)', function () { return 'serviceWorker' in navigator; });
  recurso('Som (Web Audio)', function () { return window.AudioContext || window.webkitAudioContext; });
  recurso('Gráficos 3D (WebGL)', function () { var c = document.createElement('canvas'); return c.getContext('webgl') || c.getContext('experimental-webgl'); });
  recurso('Buscar dados com fetch', function () { return window.fetch; });
  recurso('Promise', function () { return window.Promise; });
  recurso('JS: const, let e arrow function', sintaxe('"use strict"; let a = 1; const b = () => a;'));
  recurso('JS: async/await', sintaxe('async function f() { await 1; }'));
  recurso('CSS: flexbox', css('display', 'flex'));
  recurso('CSS: grid', css('display', 'grid'));
  recurso('CSS: variáveis', css('color', 'var(--x)'));

  var toque = id('toque'), max = 0;
  function dedos(e) {
    e.preventDefault();
    max = Math.max(max, e.touches.length);
    toque.innerHTML = 'Agora: ' + e.touches.length + ' | Máximo: ' + max;
  }
  toque.addEventListener('touchstart', dedos, false);
  toque.addEventListener('touchmove', dedos, false);
  toque.addEventListener('touchend', dedos, false);

  var cv = id('tela'), cx = cv.getContext('2d'), botao = id('rodar');
  var niveis = [50, 200, 600, 1500, 3000];
  var agora = function () { return window.performance && performance.now ? performance.now() : Date.now(); };

  function animacao(n, fim) {
    var p = [], i, quadros = 0, ini = agora();
    for (i = 0; i < n; i++) p.push({ x: Math.random() * 680, y: Math.random() * 240, a: Math.random() * 4 - 2, b: Math.random() * 4 - 2 });
    function passo() {
      var k, o, t = agora() - ini;
      cx.clearRect(0, 0, 680, 240);
      cx.fillStyle = '#f2c14e';
      for (k = 0; k < n; k++) {
        o = p[k]; o.x += o.a; o.y += o.b;
        if (o.x < 0 || o.x > 680) o.a = -o.a;
        if (o.y < 0 || o.y > 240) o.b = -o.b;
        cx.beginPath(); cx.arc(o.x, o.y, 4, 0, 6.2832); cx.fill();
      }
      quadros++;
      if (t < 2500) requestAnimationFrame(passo); else fim(Math.round(quadros * 1000 / t));
    }
    requestAnimationFrame(passo);
  }

  function conta() {
    var t = agora(), s = 0, i;
    for (i = 1; i < 3000000; i++) s += Math.sqrt(i) % 7;
    return { ms: Math.round(agora() - t), s: s };
  }

  botao.onclick = function () {
    var i = 0;
    botao.disabled = true; id('perf').innerHTML = '';
    function proximo() {
      if (i >= niveis.length) {
        linha('perf', 'Cálculo pesado', conta().ms + ' ms');
        botao.disabled = false; botao.innerHTML = 'Rodar de novo';
        return;
      }
      botao.innerHTML = 'Testando ' + (i + 1) + ' de ' + niveis.length;
      animacao(niveis[i], function (fps) {
        linha('perf', niveis[i] + ' bolinhas', fps + ' quadros/s', fps >= 30 ? 'ok' : 'no');
        i++; setTimeout(proximo, 150);
      });
    }
    proximo();
  };
}());
