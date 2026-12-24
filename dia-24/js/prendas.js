/* ============================================================================
   PÁGINA "PRENDAS" — CALENDÁRIO DE ADVENTO
   Lê as prendas de dados/prendas.js. É iniciado por script.js, que lhe passa a
   neve da página, e mostra-se quando o endereço termina em #prendas.
   ============================================================================ */
window.initPrendas = (snowEngine) => {
  const PRENDAS = (Array.isArray(window.FAINA_PRENDAS) ? [...window.FAINA_PRENDAS] : []).sort((a, b) => a.dia - b.dia);
  const DIAS = PRENDAS.map((p) => p.dia);
  const CHAVE = 'faina_cf_portinhas_v1';
  const semMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (id) => document.getElementById(id);

  /* Ícones de linha, em viewBox 32x32 */
  const ICONES = {
    musica: '<path d="M12 23V7l14-3v16"/><circle cx="8.5" cy="23" r="3.5"/><circle cx="22.5" cy="20" r="3.5"/>',
    alvo: '<path d="M16 29V17M16 17 8 5M16 17l8-12"/><path d="M8 6q8 9 16 0"/><circle cx="16" cy="10.5" r="2.4"/>',
    terminal: '<rect x="3" y="6" width="26" height="20" rx="3"/><path d="m8 12 5 4-5 4M16 21h7"/>',
    letras: '<rect x="3" y="11" width="8" height="10" rx="1.5"/><rect x="12" y="11" width="8" height="10" rx="1.5"/><rect x="21" y="11" width="8" height="10" rx="1.5"/><path d="m5 18.5 2-5 2 5M14 16h4M23.5 13.5v5h3"/>',
    lupa: '<circle cx="14" cy="14" r="9"/><path d="m21 21 8 8M10 13a4 4 0 0 1 4-4"/>',
    video: '<rect x="3" y="7" width="26" height="18" rx="4"/><path d="m13 12 7 4-7 4z"/>',
    arvore: '<path d="m16 3 6 8h-3l6 8h-3l5 7H5l5-7H7l6-8h-3zM16 26v4"/>',
    livro: '<path d="M16 9q-5-4-13-3v19q8-1 13 3 5-4 13-3V6q-8-1-13 3zM16 9v19"/>',
    bandeira: '<path d="M7 30V3M7 5q6-3 11 0t9 0v13q-4 3-9 0t-11 0"/>',
    olho: '<path d="M2 16q14-18 28 0-14 18-28 0z"/><circle cx="16" cy="16" r="4.5"/>',
    haltere: '<path d="M10 16h12M6 9v14M10 7v18M22 7v18M26 9v14M2.5 13v6M29.5 13v6"/>',
    mapa: '<path d="m3 8 9-4 8 4 9-4v20l-9 4-8-4-9 4zM12 4v20M20 8v20"/>',
    convite: '<circle cx="16" cy="17" r="12"/><path d="M16 10v7l5 3M5 6l4-3M27 6l-4-3"/>',
    prenda: '<rect x="5" y="14" width="22" height="15" rx="1.5"/><path d="M3 9h26v5H3zM16 9v20M16 9q-9-1-7-5t7 5q5-9 7-5t-7 5"/>',
    garra: '<path d="M16 2v8M10 10h12M11 10Q4 17 10 24l3-2M21 10q7 7 1 14l-3-2"/><circle cx="16" cy="25" r="3.5"/>',
    martelo: '<path d="M7 6h14v9H7zM21 8l5 2.5L21 13M14 15v14"/>',
    pong: '<path d="M5 6v10M27 16v10M16 4v3M16 11v3M16 18v3M16 25v3"/><circle cx="21" cy="11" r="2.5"/>',
    moliceiro: '<path d="M2 17q3 3 4 6h20q1-5 4-7-1 11-7 11H9q-6 0-7-10zM15 23V4M15 5q10 4 9 14h-9"/>',
    guitarra: '<circle cx="11" cy="21" r="8"/><circle cx="11" cy="21" r="2.5"/><path d="m16.5 15.5 9-9M23 4l5 5"/>',
    envelope: '<rect x="3" y="7" width="26" height="19" rx="2.5"/><path d="m4 9 12 9 12-9"/><circle cx="16" cy="18" r="3"/>',
  };

  const svgIcone = (nome) =>
    `<svg class="porta-icone" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[nome] || ICONES.prenda}</svg>`;

  function criar(tag, classe, texto) {
    const el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto !== undefined) el.textContent = texto;
    return el;
  }

  /* ---- Portinhas ---- */
  const grelha = $('advento-grid');
  const modal = $('prenda-modal');
  const botaoTodas = $('toggle-all-btn');
  const portas = new Map();
  let abertas = new Set();
  let diaAtual = 0;
  let temporizador = null;
  let naPagina = false;

  // As portinhas abertas ficam guardadas neste browser, quando ele o permite
  try {
    const guardadas = JSON.parse(localStorage.getItem(CHAVE) || '[]');
    if (Array.isArray(guardadas)) abertas = new Set(guardadas.filter((d) => DIAS.includes(d)));
  } catch { /* sem armazenamento, começam todas fechadas */ }

  const prendaDoDia = (dia) => PRENDAS.find((p) => p.dia === dia);
  const nomesDosAutores = (p) => p.autores.map((a) => a.nome).join(' e ');

  function atualizar(dia) {
    const porta = portas.get(dia);
    const prenda = prendaDoDia(dia);
    const aberta = abertas.has(dia);
    porta.classList.toggle('is-aberta', aberta);
    const conteudo = `${prenda.nome}, por ${nomesDosAutores(prenda)}`;
    porta.setAttribute('aria-label', aberta ? `Dia ${dia}: ${conteudo}. Ver detalhes` : `Abrir a portinha do dia ${dia}`);
    botaoTodas.textContent = abertas.size === DIAS.length ? 'Fechar todas as portinhas' : 'Abrir todas as portinhas';
  }

  function guardar() {
    try { localStorage.setItem(CHAVE, JSON.stringify([...abertas])); } catch { /* ignorar */ }
  }

  const FOLHAS = ['red', 'cream', 'pine', 'gold'];
  PRENDAS.forEach((prenda, i) => {
    const { dia } = prenda;
    const porta = criar('button', 'porta');
    porta.type = 'button';

    const dentro = criar('span', 'porta-dentro');
    dentro.innerHTML = svgIcone(prenda.icone);
    dentro.appendChild(criar('span', 'porta-dia', dia));
    dentro.appendChild(criar('span', 'porta-nome', prenda.nome));
    dentro.appendChild(criar('span', 'porta-autores', nomesDosAutores(prenda)));

    const folha = criar('span', `porta-folha folha-${FOLHAS[i % 4]}`);
    folha.appendChild(criar('span', 'porta-num', dia));

    porta.append(dentro, folha);
    porta.addEventListener('click', () => {
      const jaAberta = abertas.has(dia);
      if (!jaAberta) {
        abertas.add(dia);
        guardar();
        atualizar(dia);
        const r = porta.getBoundingClientRect();
        snowEngine.burst(r.left + r.width / 2, r.top + r.height / 2, 22, 'sparkle');
      }
      clearTimeout(temporizador);
      temporizador = setTimeout(() => { if (naPagina) mostrar(dia); }, jaAberta || semMovimento ? 0 : 620);
    });
    portas.set(dia, porta);
    grelha.appendChild(porta);
  });
  portas.forEach((_, dia) => atualizar(dia));

  botaoTodas.addEventListener('click', () => {
    const abrir = abertas.size < DIAS.length;
    abertas = new Set(abrir ? portas.keys() : []);
    guardar();
    portas.forEach((porta, dia) => {
      porta.querySelector('.porta-folha').style.transitionDelay = `${dia * 35}ms`;
      atualizar(dia);
    });
    setTimeout(() => portas.forEach((p) => { p.querySelector('.porta-folha').style.transitionDelay = ''; }), 1700);
  });

  /* ---- Cartão com os detalhes ---- */
  function mostrar(dia) {
    const prenda = prendaDoDia(dia);
    diaAtual = dia;
    if (!abertas.has(dia)) { abertas.add(dia); guardar(); atualizar(dia); }

    $('prenda-selo-num').textContent = dia;
    $('prenda-data').textContent = `${dia} de dezembro`;
    $('prenda-nome').textContent = prenda.nome;
    $('prenda-descricao').textContent = prenda.descricao;
    $('prenda-autores').replaceChildren(...prenda.autores.map((autor) => {
      const li = criar('li');
      li.appendChild(criar('span', 'prenda-autor-nome', autor.nome));
      if (autor.github) {
        const link = criar('a', '', `@${autor.github}`);
        link.href = `https://github.com/${encodeURIComponent(autor.github)}`;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        li.appendChild(link);
      }
      return li;
    }));
    $('prenda-github').href = prenda.github;

    $('prenda-anterior').disabled = dia === DIAS[0];
    $('prenda-seguinte').disabled = dia === DIAS[DIAS.length - 1];
    if (modal.hidden) {
      modal.hidden = false;
      document.body.classList.add('modal-open');
      $('prenda-fechar').focus();
    }
  }

  function fechar() {
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    portas.get(diaAtual).focus({ preventScroll: true });
  }

  function mudar(passo) {
    const dia = DIAS[DIAS.indexOf(diaAtual) + passo];
    if (dia) mostrar(dia);
  }

  modal.querySelectorAll('[data-fechar]').forEach((el) => el.addEventListener('click', fechar));
  $('prenda-anterior').addEventListener('click', () => mudar(-1));
  $('prenda-seguinte').addEventListener('click', () => mudar(1));

  document.addEventListener('keydown', (e) => {
    if (modal.hidden) return;
    if (e.key === 'Escape') fechar();
    if (e.key === 'ArrowLeft') mudar(-1);
    if (e.key === 'ArrowRight') mudar(1);
    if (e.key === 'Tab') {
      // Manter o foco dentro do cartão enquanto está aberto
      const focaveis = [...modal.querySelectorAll('a[href], button:not(:disabled)')].filter((el) => el.offsetParent);
      const primeiro = focaveis[0];
      const ultimo = focaveis[focaveis.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
    }
  });

  /* ---- Passar da página inicial para as prendas e voltar ----
     Usa o endereço (#prendas), por isso o botão "voltar" do browser funciona. */
  const inicio = $('main-content');
  const pagina = $('prendas-page');
  const tituloInicial = document.title;
  let scrollInicial = 0;
  let troca = null;

  function trocarPara(entra, sai, scroll) {
    clearTimeout(troca);
    sai.classList.add('a-sair');
    sai.classList.remove('is-visible');
    troca = setTimeout(() => {
      sai.hidden = true;
      sai.classList.remove('a-sair');
      entra.hidden = false;
      window.scrollTo({ top: scroll, behavior: 'instant' });
      void entra.offsetWidth; // força o browser a animar a entrada
      entra.classList.remove('a-sair');
      entra.classList.add('is-visible');
    }, semMovimento ? 0 : 260);
  }

  function seguirEndereco() {
    const querPrendas = window.location.hash === '#prendas';
    if (querPrendas === naPagina) return;
    naPagina = querPrendas;
    if (querPrendas) {
      document.title = 'Prendas — Calendário de Advento | Aluviões de EI';
      trocarPara(pagina, inicio, 0);
    } else {
      document.title = tituloInicial;
      clearTimeout(temporizador);
      if (!modal.hidden) fechar();
      trocarPara(inicio, pagina, scrollInicial);
    }
  }

  // Guardar o sítio onde estavam, para voltar exatamente lá
  document.querySelector('a[href="#prendas"]').addEventListener('click', () => { scrollInicial = window.scrollY; });
  document.querySelectorAll('[data-voltar]').forEach((el) => el.addEventListener('click', () => window.history.back()));
  window.addEventListener('hashchange', seguirEndereco);

  // Quem recarrega a página volta a começar pelo envelope
  if (window.location.hash === '#prendas') {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }
};
