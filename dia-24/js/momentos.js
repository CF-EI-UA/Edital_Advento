/* Momentos: tudo depende só da posição do scroll, por isso também anda para trás */
(function () {
  const fotos = window.FAINA_MOMENTOS || [], sec = document.getElementById('momentos-section');
  if (!sec || !fotos.length) return;
  // Unidade de tudo o que se segue: uma altura de ecrã de scroll
  const $ = (s) => sec.querySelector(s), N = fotos.length, INI = 1.55, PASSO = 0.6;
  const FIM = INI + N * PASSO, TOTAL = FIM + 1.15;
  const c01 = (x) => Math.min(1, Math.max(0, x)), t = (s, a, b) => c01((s - a) / (b - a));
  const sai = (x) => 1 - Math.pow(1 - x, 3), suave = (x) => x * x * (3 - 2 * x), mix = (a, b, x) => a + (b - a) * x;
  sec.style.height = (TOTAL + 1) * 100 + 'vh';
  const ondas = ['.o1', '.o2', '.o3'].map($), linhas = [...sec.querySelectorAll('.momentos-titulo i')];
  const barras = fotos.map(() => $('.momentos-barras').appendChild(document.createElement('b')));
  const cartas = fotos.map((f) => {
    const e = document.createElement('figure'); e.className = 'momento';
    const i = document.createElement('img'); i.alt = `Foto com ${f.legenda}`; i.decoding = 'async'; i.width = f.largura; i.height = f.altura; i.style.height = 'auto';
    const l = document.createElement('figcaption'); l.textContent = f.legenda; e.append(i, l); $('.momentos-fotos').append(e); return e;
  });
  let atual = null;
  function desenha(s) {
    const W = sec.clientWidth, H = $('.momentos-palco').clientHeight, R = Math.hypot(W / 2, H * .66) * 1.04, movel = W <= 640;
    // três ondas de cor a abrir e, no fim, a fechar pela ordem contrária
    [[-.85, -.1], [-.6, .12], [-.36, .34]].forEach(([a, b], k) => {
      const abre = suave(t(s, a, b)), fecha = suave(t(s, TOTAL + (2 - k) * .13, TOTAL + .62 + (2 - k) * .13)), meio = s > TOTAL - .5 ? 48 : 64;
      // já aberta por completo, a onda não precisa de recorte e tapa as de trás
      const cheia = abre === 1 && fecha === 0;
      if (k < 2) ondas[k].style.visibility = s >= .34 && s <= TOTAL ? 'hidden' : 'visible';
      ondas[k].style.clipPath = cheia ? 'none' : `circle(${(R * abre * (1 - fecha)).toFixed(1)}px at 50% ${meio}%)`;
    });
    linhas.forEach((l, k) => { l.style.transform = `translateY(${mix(118, 0, sai(t(s, .2 + k * .17, .55 + k * .17)))}%)`; l.style.opacity = t(s, .2 + k * .17, .3 + k * .17); });
    const vai = suave(t(s, 1.4, 1.85)); $('.momentos-titulo').style.transform = `translateY(${-vai * 70}vh) scale(${1 - vai * .25})`; $('.momentos-titulo').style.opacity = 1 - vai;
    $('.momentos-barras').style.opacity = t(s, 1.45, 1.7) * (1 - t(s, FIM, FIM + .3));
    const borda = movel ? 18 : 24, pe = movel ? 53 : 66;
    const cols = movel ? 3 : Math.min(N, Math.ceil(N / 2)), filas = Math.ceil(N / cols), larg = W * (movel ? .97 : .94), util = H * .72;
    const pF = suave(t(s, FIM, FIM + .55));
    cartas.forEach((e, i) => {
      // cada foto mantém o seu formato e cabe sempre no ecrã
      const f = fotos[i], L = Math.min(W * .84, 640, (H * .74 - pe) * f.largura / f.altura + borda), A = (L - borda) * f.altura / f.largura + pe;
      const eF = Math.min(larg / cols * .9 / L, util / filas * .9 / A);
      const q = (s - INI) / PASSO - i, entra = sai(c01(q / .62)), recua = suave(c01((q - .98) / .5)), g = (i % 2 ? 3 : -3);
      const col = i % cols, fila = Math.floor(i / cols), naFila = Math.min(cols, N - fila * cols);
      const fx = (col - (naFila - 1) / 2) * larg / cols, fy = (fila - (filas - 1) / 2) * util / filas - H * .075;
      // enquanto chegam as seguintes, as anteriores ficam espreitadas atrás
      const lado = i % 2 ? 1 : -1, bx = lado * W * (movel ? .2 : .3), by = (i % 4 < 2 ? -1 : 1) * H * .13;
      let x = mix(lado * W * .12, 0, entra), y = mix(H * .5 + A, H * .015, entra), r = mix(lado * 16, g, entra), z = 1;
      x = mix(x, bx, recua); y = mix(y, by, recua); z = mix(z, .62, recua); r = mix(r, g * 2.6, recua);
      x = mix(x, fx, pF); y = mix(y, fy, pF); z = mix(z, eF, pF); r = mix(r, g, pF);
      e.style.width = L + 'px'; e.style.transform = `translate(-50%,-50%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${r.toFixed(2)}deg) scale(${z.toFixed(4)})`;
      e.style.setProperty('--sombra', (.55 * recua * (1 - pF)).toFixed(3));
      // as que já estão tapadas por outras quatro só voltam a aparecer no fim
      e.style.visibility = q <= 0 || (q > 5.6 && pF === 0) ? 'hidden' : 'visible';
      barras[i].style.setProperty('--cheia', c01(q));
    });
    const f = suave(t(s, FIM + .4, FIM + .75)); $('.momentos-fim').style.opacity = f; $('.momentos-fim').style.transform = `translateY(${(1 - f) * 24}px)`;
    // o moliceiro e o leitor saem de cena enquanto a transição ocupa o ecrã
    document.body.classList.toggle('em-momentos', s > .05 && s < TOTAL + .1);
  }
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches; let aCorrer = false;
  let pedidas = false, fora = false;
  function passo() {
    const alvo = -sec.getBoundingClientRect().top / $('.momentos-palco').clientHeight;
    if (!sec.clientWidth) { aCorrer = false; return; } // a página das prendas está aberta
    // as fotos só se descarregam quando a secção se aproxima
    if (!pedidas && alvo > -4 && !document.body.classList.contains('is-locked')) { pedidas = true; cartas.forEach((e, i) => { e.firstChild.src = fotos[i].src; }); }
    if (atual === null || parado) atual = alvo; else atual += (alvo - atual) * .2;
    // fora de cena não vale a pena desenhar
    const longe = alvo < -1.2 || alvo > TOTAL + 1.3;
    if (longe) { atual = alvo; if (fora) { aCorrer = false; return; } }
    fora = longe; desenha(atual); aCorrer = Math.abs(alvo - atual) > .0008; if (aCorrer) requestAnimationFrame(passo);
  }
  const pede = () => { if (!aCorrer) { aCorrer = true; requestAnimationFrame(passo); } };
  addEventListener('scroll', pede, { passive: true }); addEventListener('resize', () => { fora = false; pede(); }); addEventListener('hashchange', () => { fora = false; pede(); }); passo();
})();
