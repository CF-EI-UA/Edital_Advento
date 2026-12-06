/* =====================================================================
   Mistério no DETI — MOTOR 3D
   ---------------------------------------------------------------------
   Este ficheiro trata do "mundo": o edifício em 3D, a luz, o movimento,
   as colisões, os Trajados, as pistas, os diálogos, o caderno, o apagão,
   o quadro elétrico, a dedução, o teclado da porta e a surpresa final.

   O CONTEÚDO (quem diz o quê, que pistas existem, como acaba) vive em
   js/historia.js, no objeto window.HISTORIA.
   ===================================================================== */
(() => {
  'use strict';

  const H = window.HISTORIA;
  const FOTOS = window.FOTOS || {};
  const $ = (id) => document.getElementById(id);

  if (!window.THREE || !H) {
    document.body.innerHTML =
      '<div style="padding:40px;font-family:sans-serif;color:#fff;background:#05070d;height:100vh">' +
      '<h2>Falta uma peça do jogo 😅</h2><p>' +
      (!window.THREE ? 'Não encontrei <code>lib/three.min.js</code>.' : 'Não encontrei <code>js/historia.js</code> (a parte da história ainda não foi enviada?).') +
      '</p></div>';
    return;
  }

  // Nome da pasta desta prenda (ex.: "dia-06"), usado nas dicas do git.
  const PASTA = decodeURIComponent(location.pathname.split('/').slice(-2, -1)[0] || 'dia-XX');
  const preencher = (txt, extra = {}) => String(txt)
    .replace(/\{pasta\}/g, PASTA)
    .replace(/\{flexoes\}/g, 'F' + Math.max(0, estado.flexoes - 1))
    .replace(/\{(\w+)\}/g, (m, k) => (k in extra ? extra[k] : m));

  /* ------------------------------------------------------------------
     ESTADO DO JOGO
     ------------------------------------------------------------------ */
  const estado = {
    pistas: [],          // ids das pistas encontradas, por ordem
    flags: new Set(),    // marcadores da história (ex.: 'ato2', 'apagao', 'autorizado')
    flexoes: 0,          // respostas erradas
    tentativasCodigo: 0,
    inicio: 0,
    falados: new Set(),
    mostradas: new Set(),// "trajado:pista" já mostradas
    fase: 'intro',       // intro | jogo | dialogo | ecra | cena | final
    deducao: { passo: 0, aProva: false },
    lanterna: false,
  };
  const api = {
    temPista: (id) => estado.pistas.includes(id),
    temFlag: (f) => estado.flags.has(f),
    get flexoes() { return estado.flexoes; },
    get numPistas() { return estado.pistas.length; },
    get falados() { return [...estado.falados].filter((id) => id !== 'fidalgo').length; },
  };
  const aoGanharFlag = [];   // funções chamadas quando aparece uma flag nova
  function darFlag(f) {
    if (!f || estado.flags.has(f)) return;
    estado.flags.add(f);
    aoGanharFlag.forEach((fn) => fn(f));
  }

  /* ------------------------------------------------------------------
     RENDERER, CENA, CÂMARA
     ------------------------------------------------------------------ */
  const grafico = { alto: true };
  try { const g = localStorage.getItem('deti-graficos'); grafico.alto = g !== 'leve'; grafico.escolhido = !!g; } catch (e) { /* sem localStorage */ }
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  const ratio = () => (grafico.alto ? Math.min(window.devicePixelRatio, 1.25) : 0.75);
  renderer.setPixelRatio(ratio());
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.82;
  document.body.prepend(renderer.domElement);

  const cena = new THREE.Scene();
  const corNoite = new THREE.Color('#070b14');
  cena.background = corNoite;
  cena.fog = new THREE.Fog('#070b14', 22, 60);

  const camara = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.05, 140);
  camara.rotation.order = 'YXZ';
  cena.add(camara);
  const ALTURA_OLHOS = 1.62;

  window.addEventListener('resize', () => {
    camara.aspect = window.innerWidth / window.innerHeight;
    camara.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  const hemi = new THREE.HemisphereLight('#e8eeff', '#4a3a28', 0.5);
  const ambiente = new THREE.AmbientLight('#ffffff', 0.1);
  cena.add(hemi, ambiente);

  // Lanterna do telemóvel (sempre na cena, para não obrigar a recompilar shaders)
  const lanterna = new THREE.SpotLight('#fff3dc', 0, 22, 0.42, 0.55, 1.4);
  lanterna.position.set(0.18, -0.12, 0.1);
  lanterna.target.position.set(0, -0.12, -1);
  camara.add(lanterna, lanterna.target);

  /* ------------------------------------------------------------------
     MATERIAIS E UTILITÁRIOS
     ------------------------------------------------------------------ */
  const mats = {};
  const mat = (cor, extra = {}) => {
    const k = cor + JSON.stringify(extra);
    if (!mats[k]) mats[k] = new THREE.MeshPhongMaterial({ color: cor, specular: '#141414', shininess: 12, ...extra });
    return mats[k];
  };
  const brilho = (cor, forca = 0.9) => mat(cor, { emissive: cor, emissiveIntensity: forca });
  const metal = (cor, rugosidade = 0.35) => {
    const k = 'metal' + cor + rugosidade;
    if (!mats[k]) mats[k] = new THREE.MeshStandardMaterial({ color: cor, metalness: 0.85, roughness: rugosidade });
    return mats[k];
  };
  const plastico = (cor, rugosidade = 0.45) => {
    const k = 'pl' + cor + rugosidade;
    if (!mats[k]) mats[k] = new THREE.MeshStandardMaterial({ color: cor, metalness: 0, roughness: rugosidade });
    return mats[k];
  };
  const din = (o) => { o.userData.dinamico = true; return o; };   // objetos que mexem (não se fundem)

  // Mapa de ambiente: uma "sala" simples com painéis de luz no teto, usada para os reflexos
  (() => {
    const pm = new THREE.PMREMGenerator(renderer);
    const sala = new THREE.Scene();
    const caixaEnv = new THREE.Mesh(new THREE.BoxGeometry(24, 6, 24), new THREE.MeshBasicMaterial({ color: '#4f4a44', side: THREE.BackSide }));
    caixaEnv.position.y = 2.5; sala.add(caixaEnv);
    const chaoEnv = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshBasicMaterial({ color: '#2a2622' }));
    chaoEnv.rotation.x = -Math.PI / 2; chaoEnv.position.y = -0.45; sala.add(chaoEnv);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.0), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
      p.rotation.x = Math.PI / 2; p.position.set(i * 4, 5.4, j * 4); sala.add(p);
    }
    cena.environment = pm.fromScene(sala, 0.035).texture;
    pm.dispose();
  })();

  const colisores = [];   // caixas {minX,maxX,minZ,maxZ}

  // Sombra suave de contacto (mancha escura por baixo dos móveis)
  let matSombra = null;
  function sombraContacto(x, z, w, d, yChao) {
    if (!matSombra) {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d');
      const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
      gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      matSombra = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
      matSombra.userData.fundivel = true;
    }
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.35, d + 0.35), matSombra);
    p.rotation.x = -Math.PI / 2; p.position.set(x, yChao + 0.006, z); cena.add(p);
  }

  // Gerador pseudo-aleatório com semente (as texturas saem sempre iguais)
  const aleatorio = (semente) => () => ((semente = (semente * 16807) % 2147483647) / 2147483647);

  // Texturas procedurais dos chãos (cinzentas: a cor da sala tinge-as)
  const desenhosChao = {};
  function desenhoChao(tipo) {
    if (desenhosChao[tipo]) return desenhosChao[tipo];
    const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d');
    const rnd = aleatorio(99 + tipo.length * 13);
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, N, N);
    if (tipo === 'mosaico') {                       // azulejos de 0,5 m com juntas
      const T = N / 4;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        const v = 230 + Math.floor(rnd() * 22);
        g.fillStyle = `rgb(${v},${v},${v - 2})`; g.fillRect(i * T + 1, j * T + 1, T - 2, T - 2);
        for (let k = 0; k < 6; k++) {               // veios suaves da pedra
          g.strokeStyle = `rgba(120,110,100,${0.05 + rnd() * 0.06})`; g.lineWidth = 1;
          g.beginPath(); const y0 = j * T + rnd() * T; g.moveTo(i * T, y0);
          g.bezierCurveTo(i * T + T * 0.3, y0 + rnd() * 20 - 10, i * T + T * 0.7, y0 + rnd() * 20 - 10, i * T + T, y0 + rnd() * 16 - 8); g.stroke();
        }
      }
      g.strokeStyle = 'rgba(70,66,60,0.55)'; g.lineWidth = 2;
      for (let i = 0; i <= 4; i++) {
        g.beginPath(); g.moveTo(i * T, 0); g.lineTo(i * T, N); g.stroke();
        g.beginPath(); g.moveTo(0, i * T); g.lineTo(N, i * T); g.stroke();
      }
    } else if (tipo === 'madeira') {                // tábuas com veio
      const L = N / 8;
      for (let i = 0; i < 8; i++) {
        const v = 200 + Math.floor(rnd() * 40);
        g.fillStyle = `rgb(${v},${v - 8},${v - 22})`; g.fillRect(i * L, 0, L, N);
        g.strokeStyle = 'rgba(90,60,30,0.25)'; g.lineWidth = 1;
        for (let k = 0; k < 7; k++) {
          const x = i * L + rnd() * L;
          g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, N * 0.3, x - 6, N * 0.6, x + 2, N); g.stroke();
        }
        g.fillStyle = 'rgba(50,32,15,0.4)'; g.fillRect(i * L, 0, 2, N);
        g.fillRect(i * L, Math.floor(rnd() * N), L, 2);
      }
    } else if (tipo === 'resina') {                 // cinzento liso com pintas
      for (let k = 0; k < 500; k++) {
        const x = rnd() * N, y = rnd() * N, r = 1 + rnd() * 4, a = rnd() * 0.05;
        g.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`;
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
    } else if (tipo === 'alcatifa') {               // alcatifa (anfiteatro)
      for (let i = 0; i < 9000; i++) {
        const a = rnd() * 0.12;
        g.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a * 0.6})`;
        g.fillRect(rnd() * N, rnd() * N, 1.5, 1.5);
      }
    } else if (tipo === 'tecnico') {                // pavimento técnico (servidores)
      const T = N / 2;
      g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, N, N);
      g.strokeStyle = 'rgba(40,40,40,0.8)'; g.lineWidth = 3;
      for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * T, 0); g.lineTo(i * T, N); g.stroke(); g.beginPath(); g.moveTo(0, i * T); g.lineTo(N, i * T); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,0.25)';
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 6; k++) for (let l = 0; l < 6; l++)
        g.fillRect(i * T + 14 + k * 18, j * T + 14 + l * 18, 6, 6);
    }
    for (let i = 0; i < 2500; i++) {                // grão fino
      const a = rnd() * 0.05;
      g.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`;
      g.fillRect(rnd() * N, rnd() * N, 2, 2);
    }
    return (desenhosChao[tipo] = c);
  }
  function texChao(tipo, rw, rd) {
    const t = new THREE.CanvasTexture(desenhoChao(tipo));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rw, rd);
    t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
    return t;
  }

  // Coordenadas de textura secundárias (para luz "cozida" e oclusão)
  const comUv2 = (geo) => { geo.setAttribute('uv2', geo.attributes.uv); return geo; };

  function caixa(x, z, w, d, h, cor, { y = 0, colide = true, material = null, sombra = true } = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material || mat(cor));
    m.position.set(x, y + h / 2, z);
    cena.add(m);
    if (colide) colisores.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, mesh: m });
    // móveis (assentes no chão) lançam uma sombra suave no chão
    if (sombra && colide && h > 0.25 && h < 2.4 && Math.abs(y - alturaChao(x, z)) < 0.01) sombraContacto(x, z, w, d, alturaChao(x, z));
    return m;
  }
  function cilindro(x, y, z, rTopo, rBase, h, material, seg = 16) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rTopo, rBase, h, seg), material);
    m.position.set(x, y + h / 2, z); cena.add(m); return m;
  }

  // Textura de texto (placas, nomes)
  function texturaTexto(texto, { tam = 44, cor = '#fff', fundo = 'rgba(5,8,16,.78)', borda = null, fonte = 'Inter, system-ui, sans-serif', peso = 800 } = {}) {
    const c = document.createElement('canvas');
    const g = c.getContext('2d');
    g.font = `${peso} ${tam}px ${fonte}`;
    const w = Math.ceil(g.measureText(texto).width) + tam * 1.1;
    const h = Math.ceil(tam * 1.6);
    c.width = w; c.height = h;
    g.font = `${peso} ${tam}px ${fonte}`;
    g.fillStyle = fundo;
    g.beginPath(); g.roundRect ? g.roundRect(0, 0, w, h, h / 2.6) : g.rect(0, 0, w, h); g.fill();
    if (borda) { g.strokeStyle = borda; g.lineWidth = 5; g.stroke(); }
    g.fillStyle = cor; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(texto, w / 2, h / 2 + 2);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return { t, aspeto: w / h };
  }
  function placa(texto, x, y, z, altura = 0.42, opts) {
    const { t, aspeto } = texturaTexto(texto, opts);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, toneMapped: false }));
    s.scale.set(altura * aspeto, altura, 1);
    s.position.set(x, y, z);
    cena.add(s);
    return s;
  }
  function placaParede(texto, x, y, z, rotY, altura = 0.45, opts) {
    const { t, aspeto } = texturaTexto(texto, opts);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(altura * aspeto, altura),
      new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
    m.position.set(x, y, z); m.rotation.y = rotY;
    cena.add(m);
    return m;
  }
  // Quadro pendurado numa parede, desenhado num canvas (cartazes, ecrãs, relógios…)
  function quadroCanvas(largura, altura, desenhar, { px = 256, brilha = false } = {}) {
    const c = document.createElement('canvas');
    c.width = px; c.height = Math.round(px * altura / largura);
    desenhar(c.getContext('2d'), c.width, c.height);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(largura, altura),
      brilha ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) : new THREE.MeshPhongMaterial({ map: t, specular: '#111', shininess: 20 }));
    m.userData.canvas = c; m.userData.textura = t;
    return m;
  }
  function pendurar(m, x, y, z, rotY) { m.position.set(x, y, z); m.rotation.y = rotY; cena.add(m); return m; }

  // Foto redonda (cara dos Trajados e dos Aluviões)
  const imagens = {};
  function carregarImagem(src, fn) {
    if (!src) return;
    if (imagens[src] && imagens[src].complete) return fn(imagens[src]);
    const img = imagens[src] || new Image();
    img.addEventListener('load', () => fn(img));
    if (!imagens[src]) { imagens[src] = img; img.src = src; }
  }
  function texturaFotoSrc(src, aro = '#ffffff', px = 256) {
    const c = document.createElement('canvas');
    c.width = c.height = px;
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    const g = c.getContext('2d'), m = px / 2;
    const desenhar = (img) => {
      g.clearRect(0, 0, px, px);
      g.save(); g.beginPath(); g.arc(m, m, m * 0.92, 0, Math.PI * 2); g.clip();
      if (img) g.drawImage(img, 0, 0, px, px);
      else { g.fillStyle = '#556'; g.fillRect(0, 0, px, px); }
      g.restore();
      g.lineWidth = px * 0.045; g.strokeStyle = aro; g.beginPath(); g.arc(m, m, m * 0.94, 0, Math.PI * 2); g.stroke();
      t.needsUpdate = true;
    };
    desenhar(null);
    carregarImagem(src, desenhar);
    return t;
  }
  const texturaFoto = (chave, aro) => texturaFotoSrc(FOTOS[chave], aro);

  // Emoji desenhado numa textura (ícones das pistas)
  function texturaEmoji(emoji) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    g.font = '96px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(emoji, 64, 70);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return t;
  }

  // Brilho redondo (halos das lâmpadas, purpurinas, luzes de Natal)
  const texBrilho = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  function nuvemDeBrilhos(pontos, cor, tamanho, opacidade = 0.6) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pontos.flat(), 3));
    const m = new THREE.PointsMaterial({ map: texBrilho, color: cor, size: tamanho, transparent: true, opacity: opacidade,
      depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const p = new THREE.Points(geo, m); cena.add(p); return p;
  }

  /* Junta numa só malha todos os objetos parados que usam o mesmo material.
     Menos objetos = muito menos trabalho para a placa gráfica. */
  function fundirEstaticos() {
    cena.updateMatrixWorld(true);
    const grupos = new Map();
    const dinamicoAcima = (o) => { for (let p = o; p; p = p.parent) if (p.userData.dinamico) return true; return false; };
    cena.traverse((o) => {
      if (!o.isMesh || o.isSkinnedMesh || Array.isArray(o.material) || dinamicoAcima(o)) return;
      if (o.material.transparent && !o.material.userData.fundivel) return;
      const g = o.geometry;
      if (!g.attributes.normal || !g.attributes.uv) return;
      const k = o.material.uuid + (g.attributes.uv2 ? '|uv2' : '');
      if (!grupos.has(k)) grupos.set(k, []);
      grupos.get(k).push(o);
    });
    let antes = 0, depois = 0;
    for (const lista of grupos.values()) {
      antes += lista.length;
      if (lista.length < 2) { depois += lista.length; continue; }
      const temUv2 = !!lista[0].geometry.attributes.uv2;
      const partes = lista.map((o) => { const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()); g.applyMatrix4(o.matrixWorld); return g; });
      const n = partes.reduce((s, g) => s + g.attributes.position.count, 0);
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), uv2 = temUv2 ? new Float32Array(n * 2) : null;
      let k = 0;
      for (const g of partes) {
        const c = g.attributes.position.count;
        pos.set(g.attributes.position.array, k * 3); nor.set(g.attributes.normal.array, k * 3); uv.set(g.attributes.uv.array, k * 2);
        if (uv2) uv2.set((g.attributes.uv2 || g.attributes.uv).array, k * 2);
        k += c; g.dispose();
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      if (uv2) geo.setAttribute('uv2', new THREE.BufferAttribute(uv2, 2));
      const fundida = new THREE.Mesh(geo, lista[0].material);
      fundida.renderOrder = lista[0].renderOrder;
      for (const o of lista) o.parent.remove(o);
      cena.add(fundida); depois += 1;
    }
    return { antes, depois };
  }

  /* ------------------------------------------------------------------
     O EDIFÍCIO (planta vista de cima, em metros; norte = -z)

       Entrada (vidro) → Átrio (cubos verdes, vitrine, TV ao fundo)
       → à direita: corredor com impressora e máquinas de vending
       → à esquerda das máquinas: rampa a DESCER
       → em baixo: porta do Aquário à direita; em frente, o Laboratório
       → à direita do laboratório: corredor com Makers (esq.) e
         Sala da CF (dir.); ao fundo, a Sala dos Servidores.
       Anfiteatro: com porta a partir do átrio.

                x=2        x=8  12     16           24     30      38
       z=-26    ┌───────────────┐  ┌──────────────────────┐
                │  Laboratório  │  │        Makers        │ ┌──────┐
       z=-16    └──────[ ]──────┘──└───[ ]────────────────┤ │Servi-│
                        │ corr. │  corredor  →  →  → [🔒]  │ │dores │
       z=-12            │   ↑   ├────────────┬──[ ]──┤      │ └──────┘
                        │   │  [ ] Aquário   │ Sala  │
                        │   │   │ (janelões) │ da CF │
       z=-2             │ rampa ├────────────┴───────┘
       z=4   ┌─────┬────┴─┐     ┤    jardim
             │Anfi-│ TV   │máq.│
             │teat.│Átrio ├────┘ z=8
       z=14  └─────┴─[  ]─┘  entrada
           x=-16  -4      4
     ------------------------------------------------------------------ */
  const DESNIVEL = 0.6;   // a parte de baixo (depois da rampa) fica 60 cm abaixo
  function alturaChao(x, z) {
    if (z >= 4) return 0;
    if (x >= 8 && x <= 12 && z >= -2) return -DESNIVEL * (4 - z) / 6;   // rampa
    return -DESNIVEL;
  }
  const B = -DESNIVEL;   // altura do chão da parte de baixo

  const SALAS = [
    { id: 'atrio', nome: 'Átrio', x: [-4, 4], z: [4, 14], chao: '#e2d8c6', luz: '#fff1dc', circuito: 'atrio' },
    { id: 'anfiteatro', nome: 'Anfiteatro', x: [-16, -4], z: [4, 14], chao: '#6d4a3a', luz: '#ffe6c2', circuito: 'atrio' },
    { id: 'aquario', nome: 'Aquário', x: [12, 24], z: [-12, -2], chao: '#ddd3c1', luz: '#fff3e2', circuito: 'corredores' },
    { id: 'cf', nome: 'Sala da Comissão', x: [24, 30], z: [-12, -2], chao: '#c9a98a', luz: '#ffe4cc', circuito: 'corredores' },
    { id: 'laboratorio', nome: 'Laboratório', x: [2, 14], z: [-26, -16], chao: '#9a9ea2', luz: '#eef4ff', circuito: 'lab' },
    { id: 'makers', nome: 'Makers', x: [16, 30], z: [-26, -16], chao: '#a3a6a8', luz: '#effff0', circuito: 'lab' },
    { id: 'servidores', nome: 'Sala dos Servidores', x: [30, 38], z: [-20, -8], chao: '#8a9099', luz: '#bfe4ff', circuito: 'servidores' },
    { id: 'maquinas', nome: 'Corredor das máquinas', x: [4, 12], z: [4, 8], chao: '#ddd3c1', luz: '#fff8ee', circuito: 'atrio' },
    { id: 'rampa', nome: 'Rampa', x: [8, 12], z: [-2, 4], chao: '#d4cab8', luz: '#fff8ee', circuito: 'corredores' },
    { id: 'corredor', nome: 'Corredor', x: [8, 12], z: [-16, -2], chao: '#d6cfc2', luz: '#fff8ee', circuito: 'corredores' },
    { id: 'corredor2', nome: 'Corredor', x: [12, 30], z: [-16, -12], chao: '#d6cfc2', luz: '#fff8ee', circuito: 'corredores' },
  ];
  const salaEm = (x, z) => SALAS.find((s) => x >= s.x[0] && x <= s.x[1] && z >= s.z[0] && z <= s.z[1]) || SALAS[0];

  const ALT_PAREDE = 3.2, ESP = 0.25;
  const corParede = '#e8e3d9';
  const matCaixilho = metal('#1b1c20', 0.5);

  // Teto falso: placas acústicas de 60 cm com perfis metálicos
  const desenhoTeto = (() => {
    const N = 128, c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d'); g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, N, N);
    const rnd = aleatorio(77);
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(0,0,0,${0.04 + rnd() * 0.08})`; g.fillRect(rnd() * N, rnd() * N, 1.2, 1.2); }
    g.fillStyle = '#c9c5bb'; g.fillRect(0, 0, N, 3); g.fillRect(0, 0, 3, N);
    return c;
  })();

  // Tipo de chão de cada sala
  const TIPO_CHAO = { atrio: 'mosaico', anfiteatro: 'alcatifa', aquario: 'mosaico', cf: 'madeira',
    laboratorio: 'resina', makers: 'resina', servidores: 'tecnico', maquinas: 'mosaico', rampa: 'mosaico',
    corredor: 'mosaico', corredor2: 'mosaico' };
  const BRILHO_CHAO = { mosaico: 0.22, madeira: 0.45, resina: 0.38, alcatifa: 0.95, tecnico: 0.5 };

  // Luz "cozida" no chão: manchas de luz debaixo de cada painel e cantos mais escuros
  function mapasDeLuz(s, paineis) {
    const w = s.x[1] - s.x[0], d = s.z[1] - s.z[0];
    const cw = Math.min(256, Math.max(32, Math.round(w * 12))), ch = Math.min(256, Math.max(32, Math.round(d * 12)));
    const px = cw / w, pz = ch / d;
    const luz = document.createElement('canvas'); luz.width = cw; luz.height = ch;
    const g = luz.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, cw, ch);
    g.globalCompositeOperation = 'lighter';
    for (const [x, z] of paineis) {
      const cx = (x - s.x[0]) * px, cz = (z - s.z[0]) * pz, r = 2.6 * Math.max(px, pz);
      const gr = g.createRadialGradient(cx, cz, 0, cx, cz, r);
      gr.addColorStop(0, 'rgba(255,248,236,0.75)'); gr.addColorStop(0.5, 'rgba(255,248,236,0.28)'); gr.addColorStop(1, 'rgba(255,248,236,0)');
      g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
    }
    const ao = document.createElement('canvas'); ao.width = cw; ao.height = ch;
    const a = ao.getContext('2d');
    a.fillStyle = '#fff'; a.fillRect(0, 0, cw, ch);
    const borda = (x0, y0, x1, y1, rx, ry, rw, rh) => {
      const gr = a.createLinearGradient(x0, y0, x1, y1);
      gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      a.fillStyle = gr; a.fillRect(rx, ry, rw, rh);
    };
    const bx = 0.8 * px, bz = 0.8 * pz;
    borda(0, 0, bx, 0, 0, 0, bx, ch); borda(cw, 0, cw - bx, 0, cw - bx, 0, bx, ch);
    borda(0, 0, 0, bz, 0, 0, cw, bz); borda(0, ch, 0, ch - bz, 0, ch - bz, cw, bz);
    const t1 = new THREE.CanvasTexture(luz), t2 = new THREE.CanvasTexture(ao);
    return { luz: t1, ao: t2 };
  }

  // Luzes de cada sala (o apagão desliga-as e o quadro volta a ligá-las)
  const luzesSala = [];       // { luz, base, sala }
  const lampadas = [];        // { material, cor, sala }
  const chaos = [];           // materiais do chão (luz cozida)
  const posHalos = [];        // brilhos à volta dos painéis

  for (const s of SALAS) {
    const w = s.x[1] - s.x[0], d = s.z[1] - s.z[0], cx = (s.x[0] + s.x[1]) / 2, cz = (s.z[0] + s.z[1]) / 2;
    const tipo = TIPO_CHAO[s.id] || 'mosaico';
    // painéis de luz fluorescente no teto
    const paineis = [];
    if (s.id !== 'rampa') {
      const nx = Math.max(1, Math.round(w / 3)), nz = Math.max(1, Math.round(d / 3));
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) paineis.push([s.x[0] + ((i + 0.5) * w) / nx, s.z[0] + ((j + 0.5) * d) / nz]);
    }
    const mapas = mapasDeLuz(s, paineis);
    if (s.id === 'rampa') {
      const matRampa = new THREE.MeshStandardMaterial({ color: s.chao, map: texChao(tipo, 1, 1), roughness: BRILHO_CHAO[tipo], metalness: 0, envMapIntensity: 0.7 });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([8, 0.003, 4, 12, 0.003, 4, 8, -DESNIVEL + 0.003, -2, 12, -DESNIVEL + 0.003, -2], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 3, 2, 3], 2));
      g.setIndex([0, 2, 1, 1, 2, 3]); g.computeVertexNormals();
      cena.add(new THREE.Mesh(g, matRampa));
    } else {
      const matChao = new THREE.MeshStandardMaterial({ color: s.chao, map: texChao(tipo, w / 2, d / 2), roughness: BRILHO_CHAO[tipo], metalness: 0,
        envMapIntensity: 0.75, lightMap: mapas.luz, lightMapIntensity: 0.26, aoMap: mapas.ao, aoMapIntensity: 1 });
      const chao = new THREE.Mesh(comUv2(new THREE.PlaneGeometry(w, d)), matChao);
      chao.rotation.x = -Math.PI / 2;
      chao.position.set(cx, alturaChao(cx, cz) + 0.002, cz);
      cena.add(chao);
      chaos.push({ material: matChao, base: 0.26, sala: s });
    }
    const texTeto = new THREE.CanvasTexture(desenhoTeto);
    texTeto.wrapS = texTeto.wrapT = THREE.RepeatWrapping; texTeto.repeat.set(w / 0.6, d / 0.6); texTeto.encoding = THREE.sRGBEncoding;
    const teto = new THREE.Mesh(comUv2(new THREE.PlaneGeometry(w, d)), new THREE.MeshPhongMaterial({ color: '#e8e6e0', map: texTeto, aoMap: mapas.ao, specular: '#000', shininess: 0 }));
    teto.rotation.x = Math.PI / 2; teto.position.set(cx, ALT_PAREDE, cz); cena.add(teto);
    if (paineis.length) {
      const cor = new THREE.Color(s.luz).lerp(new THREE.Color('#ffffff'), 0.55);
      const matLampada = new THREE.MeshBasicMaterial({ color: cor.clone().multiplyScalar(1.6), toneMapped: true });
      lampadas.push({ material: matLampada, cor: matLampada.color.clone(), sala: s });
      for (const [x, z] of paineis) {
        const painel = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 1.2), matLampada);
        painel.rotation.x = Math.PI / 2; painel.position.set(x, ALT_PAREDE - 0.015, z); cena.add(painel);
        const aro = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.03, 1.28), mat('#d8d8d4'));
        aro.position.set(x, ALT_PAREDE - 0.012, z); cena.add(aro);
        posHalos.push([x, ALT_PAREDE - 0.06, z]);
      }
    }
    const luz = new THREE.PointLight(s.luz, w * d > 40 ? 0.62 : 0.42, 18, 1.6);
    luz.position.set(cx, 2.85 + alturaChao(cx, cz) * 0.5, cz); cena.add(luz);
    luzesSala.push({ luz, base: luz.intensity, sala: s });
  }
  const halos = nuvemDeBrilhos(posHalos, '#fff6e6', 0.9, 0.1);

  // Luzes de emergência (só acendem no apagão)
  const emergencia = [];
  for (const [x, y, z, cor] of [[8.45, 2.7 + B, -9.5, '#ff2a2a'], [0, 2.8, 13.6, '#3dff7a'], [29.6, 2.7 + B, -14, '#ff2a2a'], [16, 2.7 + B, -14, '#3dff7a']]) {
    const l = new THREE.PointLight(cor, 0, 9, 1.6); l.position.set(x, y, z); cena.add(l);
    const caixaLuz = din(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: '#333' })));
    caixaLuz.position.set(x, y + 0.25, z); cena.add(caixaLuz);
    emergencia.push({ luz: l, caixa: caixaLuz, cor });
  }

  /* ------------------------------------------------------------------
     LÁ FORA: noite, chuva, candeeiros, jardim
     ------------------------------------------------------------------ */
  const exterior = new THREE.Mesh(new THREE.PlaneGeometry(140, 100),
    new THREE.MeshStandardMaterial({ color: '#141922', roughness: 0.18, metalness: 0.1, envMapIntensity: 0.25 }));
  exterior.rotation.x = -Math.PI / 2; exterior.position.set(10, -DESNIVEL - 0.01, -5); cena.add(exterior);
  const relva = new THREE.Mesh(new THREE.PlaneGeometry(18, 6), mat('#1f3a24'));
  relva.rotation.x = -Math.PI / 2; relva.position.set(21, -DESNIVEL, 1); cena.add(relva);
  const passeio = new THREE.Mesh(new THREE.PlaneGeometry(16, 8), new THREE.MeshStandardMaterial({ color: '#3a3d42', roughness: 0.22, envMapIntensity: 0.3 }));
  passeio.rotation.x = -Math.PI / 2; passeio.position.set(0, 0.0, 18); cena.add(passeio);
  for (const [x, z, h] of [[16, 2, 2.4], [27, 1.5, 2.8], [-6, 20, 3], [6, 21, 2.6], [40, -6, 3], [-9, 17, 2.2], [33, 3, 3.2]]) {
    cilindro(x, -0.6, z, 0.08, 0.12, 0.8, mat('#2b1f16'));
    for (let k = 0; k < 3; k++) {
      const copa = new THREE.Mesh(new THREE.ConeGeometry(h * (0.42 - k * 0.1), h * 0.55, 9), mat('#18321d'));
      copa.position.set(x, h * 0.35 + k * h * 0.25 - 0.2, z); cena.add(copa);
    }
  }
  const posCandeeiros = [];
  for (const [x, z] of [[21, 2.5], [-3, 18], [5, 18], [30, 2.6]]) {
    caixa(x, z, 0.09, 0.09, 3.4, '#2b2e33', { y: -DESNIVEL, colide: false, material: metal('#2b2e33', 0.5) });
    caixa(x, z, 0.34, 0.34, 0.12, '#fff', { y: 3.4 - DESNIVEL, colide: false, material: new THREE.MeshBasicMaterial({ color: '#ffd9a0' }) });
    posCandeeiros.push([x, 3.33 - DESNIVEL, z]);
    const poca = new THREE.Mesh(new THREE.CircleGeometry(2.8, 24), new THREE.MeshBasicMaterial({ map: texBrilho, color: '#ffbf70', transparent: true,
      opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }));
    poca.material.userData.fundivel = true;
    poca.rotation.x = -Math.PI / 2; poca.position.set(x, -DESNIVEL + 0.01 + (z > 10 ? DESNIVEL + 0.003 : 0), z); cena.add(poca);
  }
  nuvemDeBrilhos(posCandeeiros, '#ffcf8a', 2.6, 0.7);

  // Chuva (só lá fora: à frente da entrada e no jardim)
  const chuva = (() => {
    const zonas = [[-12, 14, 14.4, 28], [12, 34, -1.7, 9], [30.2, 44, -24, -1.7]];
    const N = 1800, pos = new Float32Array(N * 6), vel = new Float32Array(N);
    const rnd = Math.random;
    const reset = (i, y) => {
      const zz = zonas[i % zonas.length];
      const x = zz[0] + rnd() * (zz[1] - zz[0]), z = zz[2] + rnd() * (zz[3] - zz[2]), yy = y ?? (rnd() * 6 - 0.6);
      pos.set([x, yy, z, x + 0.02, yy - 0.32, z + 0.01], i * 6);
      vel[i] = 9 + rnd() * 4;
    };
    for (let i = 0; i < N; i++) reset(i);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const linhas = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#a9bfd6', transparent: true, opacity: 0.32, depthWrite: false }));
    linhas.frustumCulled = false; cena.add(linhas);
    return { linhas, atualizar(dt) {
      if (!linhas.visible) return;
      for (let i = 0; i < N; i++) {
        const d = vel[i] * dt; pos[i * 6 + 1] -= d; pos[i * 6 + 4] -= d;
        if (pos[i * 6 + 4] < -0.6) reset(i, 5.4);
      }
      geo.attributes.position.needsUpdate = true;
    } };
  })();

  // Textura do vidro fosco com círculos (como nas divisórias do DETI)
  const texCirculos = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(225,235,242,0.16)'; g.fillRect(0, 0, 512, 512);
    const rnd = aleatorio(7);
    g.fillStyle = 'rgba(255,255,255,0.72)';
    for (let i = 0; i < 16; i++) {
      const r = 34 + rnd() * 46, x = rnd() * 512, y = 150 + rnd() * 250;
      for (const dx of [-512, 0, 512]) { g.beginPath(); g.arc(x + dx, y, r, 0, Math.PI * 2); g.fill(); }
    }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = THREE.RepeatWrapping;
    return t;
  })();

  // Divide [a0, a1] em troços de parede e de porta
  function trocos(a0, a1, portas) {
    let a = a0; const segs = [];
    for (const [p1, p2] of [...portas].sort((m, n) => m[0] - n[0])) { if (p1 > a) segs.push([a, p1, false]); segs.push([p1, p2, true]); a = p2; }
    if (a < a1) segs.push([a, a1, false]);
    return segs;
  }

  // Parede de vidro com caixilhos pretos. Ao longo de x (z1 === z2) ou de z (x1 === x2).
  const matsVidro = {};
  function paredeVidro(x1, z1, x2, z2, { portas = [], circulos = true, base = 0 } = {}) {
    const horiz = z1 === z2, fixo = horiz ? z1 : x1, rot = horiz ? 0 : Math.PI / 2;
    const ponto = (a) => (horiz ? [a, fixo] : [fixo, a]);
    const H = ALT_PAREDE - base;
    const barra = (meio, comp, y, h) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(comp, h, 0.08), matCaixilho);
      const [x, z] = ponto(meio); m.position.set(x, base + y, z); m.rotation.y = rot; cena.add(m);
    };
    const poste = (a) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, H, 0.1), matCaixilho);
      const [x, z] = ponto(a); m.position.set(x, base + H / 2, z); m.rotation.y = rot; cena.add(m);
    };
    const vidro = (meio, comp, y, h) => {
      let material;
      if (circulos) {
        const map = texCirculos.clone(); map.needsUpdate = true; map.repeat.set(comp / 1.8, 1);
        material = new THREE.MeshStandardMaterial({ color: '#ffffff', map, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 0.08, metalness: 0, envMapIntensity: 1.4 });
      } else {
        material = matsVidro.limpo || (matsVidro.limpo = new THREE.MeshStandardMaterial({ color: '#cfe6f2', transparent: true, opacity: 0.14,
          side: THREE.DoubleSide, depthWrite: false, roughness: 0.03, metalness: 0, envMapIntensity: 1.6 }));
      }
      const m = new THREE.Mesh(new THREE.PlaneGeometry(comp, h), material);
      const [x, z] = ponto(meio); m.position.set(x, base + y, z); m.rotation.y = rot; cena.add(m);
    };
    for (const [s0, s1, ePorta] of trocos(horiz ? x1 : z1, horiz ? x2 : z2, portas)) {
      const comp = s1 - s0, meio = (s0 + s1) / 2;
      poste(s0); poste(s1);
      barra(meio, comp, H - 0.04, 0.08);
      barra(meio, comp, 2.4, 0.07);
      vidro(meio, comp, (2.4 + H) / 2, H - 2.4);
      if (ePorta) continue;
      vidro(meio, comp, 1.2, 2.4);
      barra(meio, comp, 0.05, 0.1);
      const n = Math.max(1, Math.round(comp / 1.35));
      for (let i = 1; i < n; i++) poste(s0 + (comp * i) / n);
      colisores.push(horiz ? { minX: s0, maxX: s1, minZ: fixo - 0.1, maxZ: fixo + 0.1 }
        : { minX: fixo - 0.1, maxX: fixo + 0.1, minZ: s0, maxZ: s1 });
    }
  }

  // Reboco das paredes: textura cinzenta subtil
  const desenhoReboco = (() => {
    const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, N, N);
    const rnd = aleatorio(4242);
    for (let k = 0; k < 40; k++) {
      const x = rnd() * N, y = rnd() * N, r = 30 + rnd() * 60, a = rnd() * 0.012;
      g.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a * 2})`;
      for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, Math.PI * 2); g.fill(); }
    }
    for (let i = 0; i < 6000; i++) {
      const a = rnd() * 0.035;
      g.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`;
      g.fillRect(rnd() * N, rnd() * N, 1, 1);
    }
    return c;
  })();
  // Oclusão das paredes: mais escuro junto ao chão e ao teto (como na vida real)
  const aoParede = (() => {
    const c = document.createElement('canvas'); c.width = 4; c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, '#9a9a9a'); gr.addColorStop(0.07, '#f2f2f2'); gr.addColorStop(0.75, '#ffffff'); gr.addColorStop(0.92, '#d2d2d2'); gr.addColorStop(1, '#3c3c3c');
    g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
    return new THREE.CanvasTexture(c);
  })();
  const matsParede = {};
  function matParede(comp, h) {
    const k = comp.toFixed(1) + 'x' + h.toFixed(1);
    if (!matsParede[k]) {
      const t = new THREE.CanvasTexture(desenhoReboco);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(Math.max(1, comp / 1.2), Math.max(1, h / 1.2));
      t.encoding = THREE.sRGBEncoding;
      matsParede[k] = new THREE.MeshPhongMaterial({ color: corParede, map: t, aoMap: aoParede, aoMapIntensity: 1, specular: '#0c0c0c', shininess: 6 });
    }
    return matsParede[k];
  }
  const matRodape = mat('#7d776d');
  const matAro = metal('#a7a8a6', 0.4);

  // Paredes opacas com aberturas (portas). "base" = altura do chão desse lado.
  function troco(x, z, w, d, comp, H, base, ePorta) {
    const ao = w === ESP;   // parede ao longo de z
    if (ePorta) {
      caixa(x, z, w, d, H - 2.4, corParede, { y: base + 2.4, colide: false, material: matParede(comp, H - 2.4) });
      // aros da porta
      const a0 = ao ? z - d / 2 : x - w / 2, a1 = ao ? z + d / 2 : x + w / 2;
      for (const a of [a0 + 0.04, a1 - 0.04]) caixa(ao ? x : a, ao ? a : z, ao ? ESP + 0.04 : 0.08, ao ? 0.08 : ESP + 0.04, 2.42, '', { y: base, colide: false, material: matAro });
      caixa(x, z, ao ? ESP + 0.04 : w, ao ? d : ESP + 0.04, 0.08, '', { y: base + 2.38, colide: false, material: matAro });
      return;
    }
    const m = caixa(x, z, w, d, H, corParede, { y: base, material: matParede(comp, H) });
    comUv2(m.geometry);
    caixa(x, z, ao ? ESP + 0.03 : w, ao ? d : ESP + 0.03, 0.1, '', { y: base, colide: false, material: matRodape });
  }
  function paredeH(z, x1, x2, portas = [], base = 0) {
    const H = ALT_PAREDE - base;
    for (const [s0, s1, ePorta] of trocos(x1, x2, portas)) troco((s0 + s1) / 2, z, s1 - s0, ESP, s1 - s0, H, base, ePorta);
  }
  function paredeV(x, z1, z2, portas = [], base = 0) {
    const H = ALT_PAREDE - base;
    for (const [s0, s1, ePorta] of trocos(z1, z2, portas)) troco(x, (s0 + s1) / 2, ESP, s1 - s0, s1 - s0, H, base, ePorta);
  }

  // --- Parte de cima: átrio, anfiteatro e corredor das máquinas
  paredeH(14, -16, -3); paredeH(14, 3, 4);
  paredeVidro(-3, 14, 3, 14, { circulos: false });                 // entrada principal
  paredeH(4, -16, 4);                                               // parede do fundo (com a TV)
  paredeV(-4, 4, 14, [[9, 11]]);                                    // porta do anfiteatro
  paredeV(-16, 4, 14);
  paredeV(4, 8, 14);                                                // átrio abre à direita (z 4..8)
  paredeH(8, 4, 12);
  paredeV(12, 4, 8);                                                // fundo do corredor das máquinas
  paredeH(4, 4, 12, [[8, 12]]);                                     // abertura para a rampa
  // --- Rampa
  paredeV(8, -2, 4, [], B); paredeV(12, -2, 4, [], B);
  // corrimão da rampa
  for (const x of [8.2, 11.8]) {
    caixa(x, 1, 0.05, 6.1, 0.05, '', { y: 0.6, colide: false, material: metal('#c9ccd0', 0.25) }).rotation.x = Math.atan2(DESNIVEL, 6);
  }
  // --- Parte de baixo
  paredeV(8, -16, -2, [], B);                                       // corredor (lado esquerdo)
  paredeVidro(12, -12, 12, -2, { portas: [[-6, -4]], base: B });   // Aquário: vidro, porta à direita
  paredeVidro(2, -16, 14, -16, { portas: [[9, 11]], circulos: false, base: B });   // laboratório
  paredeH(-16, 14, 16, [], B);
  paredeVidro(16, -16, 30, -16, { portas: [[20, 22]], base: B });  // makers
  paredeH(-12, 12, 24, [], B);                                      // Aquário (lado do corredor)
  paredeH(-12, 24, 30, [[26, 28]], B);                              // Sala da CF
  paredeVidro(12, -2, 24, -2, { circulos: false, base: B });        // janelões do Aquário para o jardim
  paredeH(-2, 24, 30, [], B);
  paredeV(24, -12, -2, [], B);
  paredeV(30, -26, -2, [[-15, -13]], B);                            // fundo do corredor: servidores
  paredeV(38, -20, -8, [], B); paredeH(-20, 30, 38, [], B); paredeH(-8, 30, 38, [], B);
  paredeH(-26, 2, 30, [], B);
  paredeV(2, -26, -16, [], B); paredeV(14, -26, -16, [], B); paredeV(16, -26, -16, [], B);

  // Placas por cima das portas
  placaParede('↓ Aquário · Laboratório', 10, 2.8, 4.14, 0, 0.26);
  placaParede('Anfiteatro', -3.86, 2.75, 10, Math.PI / 2, 0.28);
  placaParede('Aquário', 11.88, 2.75 + B, -5, -Math.PI / 2, 0.3);
  placaParede('Laboratório', 10, 2.75 + B, -15.86, 0, 0.3);
  placaParede('Makers', 21, 2.75 + B, -15.9, 0, 0.3);
  placaParede('Sala da Comissão', 27, 2.75 + B, -11.86, Math.PI, 0.26);
  placaParede('Servidores 🔒', 29.86, 2.75 + B, -14, -Math.PI / 2, 0.3, { fundo: 'rgba(120,10,25,.9)' });
  // sinais de saída (verdes, sempre acesos)
  for (const [x, y, z, r] of [[0, 2.95, 13.86, Math.PI], [10, 2.85, 7.86, Math.PI], [8.14, 2.75 + B, -3, Math.PI / 2], [24.6, 2.75 + B, -12.14, 0]])
    placaParede('🏃 SAÍDA →', x, y, z, r, 0.2, { fundo: 'rgba(25,150,70,.96)', tam: 40 });

  // Letreiro "deti" no vidro da entrada
  (() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(255,255,255,.92)';
    g.font = '600 150px Inter, system-ui, sans-serif'; g.fillText('deti', 40, 190);
    g.font = '500 46px Inter, system-ui, sans-serif';
    ['departamento de eletrónica,', 'telecomunicações e informática'].forEach((l, i) => g.fillText(l, 44, 270 + i * 58));
    g.font = '500 34px Inter, system-ui, sans-serif'; g.fillText('universidade de aveiro', 44, 60);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
    m.position.set(1.4, 1.6, 13.9); m.rotation.y = Math.PI; cena.add(m);
    placaParede('ENTRADA ↓', -1.6, 2.0, 13.9, Math.PI, 0.22, { fundo: 'rgba(60,170,90,.95)' });
  })();

  // TV na parede do fundo do átrio (no apagão fica sem sinal)
  const tv = (() => {
    const c = document.createElement('canvas'); c.width = 640; c.height = 360;
    const g = c.getContext('2d');
    const normal = () => {
      const gr = g.createLinearGradient(0, 0, 640, 360); gr.addColorStop(0, '#0b2e20'); gr.addColorStop(1, '#6b0f1a');
      g.fillStyle = gr; g.fillRect(0, 0, 640, 360);
      g.fillStyle = '#f5c518'; g.font = '800 44px Inter, system-ui, sans-serif'; g.textAlign = 'center';
      g.fillText('🏆 A TAÇA UA É NOSSA', 320, 120);
      g.fillStyle = '#fff'; g.font = '700 34px Inter, system-ui, sans-serif'; g.fillText('(não contem à reitoria) 🤫', 320, 185);
      g.font = '500 26px Inter, system-ui, sans-serif'; g.fillText('🎄 Advento da Faina 2026 · DETI', 320, 290);
    };
    const ruido = () => {
      const im = g.createImageData(160, 90);
      for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 200; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      g.putImageData(im, 0, 0); g.drawImage(c, 0, 0, 160, 90, 0, 0, 640, 360);
      g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(190, 150, 260, 60);
      g.fillStyle = '#fff'; g.font = '700 30px ui-monospace, monospace'; g.textAlign = 'center'; g.fillText('SEM SINAL', 320, 190);
    };
    normal();
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    caixa(0, 4.17, 2.3, 0.08, 1.35, '#0b0b0d', { y: 1.15, colide: false });
    const ecra = din(new THREE.Mesh(new THREE.PlaneGeometry(2.16, 1.22), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })));
    ecra.position.set(0, 1.825, 4.22); cena.add(ecra);
    return { normal() { normal(); t.needsUpdate = true; }, ruido() { ruido(); t.needsUpdate = true; } };
  })();

  // Porta da Sala dos Servidores (bloqueada até se descobrir o código)
  const porta = din(caixa(30, -14, 0.18, 2, 2.4, '#6b2430', { y: B, sombra: false, material: plastico('#6b2430', 0.5) }));
  porta.add(din(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.14), metal('#cfd2d6', 0.2))));
  porta.children[0].position.set(-0.1, -0.15, 0.7);
  const painelPorta = din(caixa(29.86, -12.55, 0.06, 0.28, 0.4, '#111', { y: B + 1.15, colide: false }));
  const ledPorta = din(caixa(29.82, -12.55, 0.02, 0.08, 0.08, '#f00', { y: B + 1.45, colide: false, material: new THREE.MeshBasicMaterial({ color: '#ff2030' }) }));
  let portaAberta = false, portaAnim = 0;

  /* ------------------------------------------------------------------
     MOBÍLIA E DECORAÇÃO
     ------------------------------------------------------------------ */
  function cadeira(x, z, ang, cor = '#2e3137', y0 = alturaChao(x, z), assentoCor = null) {
    const g = new THREE.Group();
    const assento = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.45), plastico(assentoCor || cor, 0.6)); assento.position.y = 0.46; g.add(assento);
    const costas = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.42, 0.05), plastico(assentoCor || cor, 0.6)); costas.position.set(0, 0.72, 0.21); costas.rotation.x = -0.08; g.add(costas);
    for (const [lx, lz] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.46, 6), metal('#9a9da2', 0.3)); p.position.set(lx, 0.23, lz); g.add(p);
    }
    g.position.set(x, y0, z); g.rotation.y = ang; cena.add(g);
    sombraContacto(x, z, 0.4, 0.4, y0);
  }
  function mesa(x, z, w, d, cor = '#f5f5f2', pernas = '#c9c9c9') {
    const y0 = alturaChao(x, z);
    caixa(x, z, w, d, 0.04, cor, { y: y0 + 0.72, material: plastico(cor, 0.5) });
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      caixa(x + sx * (w / 2 - 0.08), z + sz * (d / 2 - 0.08), 0.04, 0.04, 0.72, pernas, { y: y0, colide: false, material: metal(pernas, 0.35) });
    sombraContacto(x, z, w, d, y0);
  }
  // calhas de cabos no teto (como no corredor e nos laboratórios)
  function calha(x1, z1, x2, z2) {
    const horiz = z1 === z2, comp = horiz ? x2 - x1 : z2 - z1;
    caixa((x1 + x2) / 2, (z1 + z2) / 2, horiz ? comp : 0.35, horiz ? 0.35 : comp, 0.06, '', { y: 2.9, colide: false, material: metal('#8e9196', 0.45) });
  }
  function planta(x, z, alto = 1.3) {
    const y0 = alturaChao(x, z);
    cilindro(x, y0, z, 0.26, 0.2, 0.5, plastico('#e9e7e1', 0.4));
    for (let k = 0; k < 7; k++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.22 + (k % 3) * 0.05, 8, 6), mat(k % 2 ? '#2f7a38' : '#3d8c44'));
      const a = k * 2.4; f.position.set(x + Math.cos(a) * 0.18, y0 + 0.6 + (k / 7) * (alto - 0.6), z + Math.sin(a) * 0.18); f.scale.y = 1.3; cena.add(f);
    }
    colisores.push({ minX: x - 0.3, maxX: x + 0.3, minZ: z - 0.3, maxZ: z + 0.3 });
    sombraContacto(x, z, 0.4, 0.4, y0);
  }
  function extintor(x, z, rot) {
    const y0 = alturaChao(x, z);
    const dx = Math.sin(rot) * 0.12, dz = Math.cos(rot) * 0.12;
    cilindro(x + dx, y0 + 0.35, z + dz, 0.09, 0.09, 0.5, plastico('#c8102e', 0.3));
    cilindro(x + dx, y0 + 0.85, z + dz, 0.04, 0.06, 0.08, metal('#222', 0.4));
    pendurar(quadroCanvas(0.2, 0.2, (g, w, h) => { g.fillStyle = '#c8102e'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `800 ${w * 0.5}px sans-serif`; g.textAlign = 'center'; g.fillText('🧯', w / 2, h * 0.68); }, { px: 64, brilha: true }),
      x + Math.sin(rot) * 0.005, y0 + 1.35, z + Math.cos(rot) * 0.005, rot);
  }
  function ecoponto(x, z, cores = ['#f2c200', '#1f6fd1', '#2e9b45']) {
    const y0 = alturaChao(x, z);
    cores.forEach((c, i) => {
      caixa(x + (i - 1) * 0.48, z, 0.42, 0.42, 0.78, c, { y: y0, material: plastico(c, 0.45) });
      caixa(x + (i - 1) * 0.48, z, 0.44, 0.44, 0.04, '#333', { y: y0 + 0.78, colide: false, material: plastico('#2a2a2a', 0.5) });
    });
  }
  function banco(x, z, comp, rotY = 0) {
    const y0 = alturaChao(x, z);
    const ao = Math.abs(Math.sin(rotY)) > 0.5;
    caixa(x, z, ao ? 0.45 : comp, ao ? comp : 0.45, 0.06, '', { y: y0 + 0.42, material: plastico('#b98a55', 0.55) });
    for (const s of [-1, 1]) caixa(x + (ao ? 0 : s * (comp / 2 - 0.15)), z + (ao ? s * (comp / 2 - 0.15) : 0), 0.06, 0.06, 0.42, '', { y: y0, colide: false, material: metal('#555', 0.4) });
  }

  // Relógios de parede (mostram a hora da história)
  const relogios = [];
  function relogio(x, y, z, rotY) {
    const m = pendurar(quadroCanvas(0.42, 0.42, () => {}, { px: 128 }), x, y, z, rotY);
    m.material.transparent = true;
    relogios.push(m); din(m);
    return m;
  }
  function desenharRelogio(m, hora) {
    const c = m.userData.canvas, g = c.getContext('2d'), r = c.width / 2;
    const [hh, mm] = hora.split('h').map(Number);
    g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = '#fbfbf8'; g.beginPath(); g.arc(r, r, r * 0.96, 0, Math.PI * 2); g.fill();
    g.lineWidth = r * 0.08; g.strokeStyle = '#222'; g.stroke();
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.fillStyle = '#222'; g.fillRect(r + Math.sin(a) * r * 0.78 - 2, r - Math.cos(a) * r * 0.78 - 2, 4, 4); }
    const ponteiro = (a, comp, larg) => { g.lineWidth = larg; g.lineCap = 'round'; g.beginPath(); g.moveTo(r, r); g.lineTo(r + Math.sin(a) * comp, r - Math.cos(a) * comp); g.stroke(); };
    g.strokeStyle = '#111'; ponteiro(((hh % 12) + mm / 60) * Math.PI / 6, r * 0.5, r * 0.09); ponteiro(mm * Math.PI / 30, r * 0.75, r * 0.06);
    g.strokeStyle = '#c8102e'; ponteiro(mm * Math.PI / 30 + 0.8, r * 0.8, r * 0.025);
    m.userData.textura.needsUpdate = true;
  }

  // Placard de cortiça com cartazes (tudo desenhado numa só textura)
  function placard(x, y, z, rotY, cartazes, w = 1.6, h = 1.0) {
    const m = quadroCanvas(w, h, (g, W, Hh) => {
      g.fillStyle = '#b98b5c'; g.fillRect(0, 0, W, Hh);
      const rnd = aleatorio(31 + cartazes.length);
      for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '70,40,10' : '255,230,190'},${rnd() * 0.25})`; g.fillRect(rnd() * W, rnd() * Hh, 2, 2); }
      g.strokeStyle = '#6b4a2a'; g.lineWidth = 14; g.strokeRect(0, 0, W, Hh);
      const n = cartazes.length, cw = (W - 30) / n;
      cartazes.forEach(([fundo, cor, linhas], i) => {
        const cx = 15 + i * cw + 6, cy = 22 + (i % 2) * 18, ww = cw - 12, hh = Hh - 60 - (i % 2) * 18;
        g.save(); g.translate(cx + ww / 2, cy + hh / 2); g.rotate((rnd() - 0.5) * 0.08);
        g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 8; g.fillStyle = fundo; g.fillRect(-ww / 2, -hh / 2, ww, hh); g.shadowBlur = 0;
        g.fillStyle = cor; g.textAlign = 'center';
        let yy = -hh / 2 + 34;
        linhas.forEach((l, k) => { const t = k === 0 ? 26 : 17; g.font = `${k === 0 ? 800 : 600} ${t}px Inter, sans-serif`;
          const palavras = String(l).split(' '); let linha = '';
          for (const p of palavras) { const tenta = linha ? linha + ' ' + p : p; if (g.measureText(tenta).width > ww - 16) { g.fillText(linha, 0, yy); yy += t * 1.25; linha = p; } else linha = tenta; }
          g.fillText(linha, 0, yy); yy += t * 1.25 + 6; });
        g.fillStyle = '#d33'; g.beginPath(); g.arc(0, -hh / 2 + 8, 6, 0, Math.PI * 2); g.fill();
        g.restore();
      });
    }, { px: 640 });
    pendurar(m, x, y, z, rotY);
  }

  // ---- Átrio: vitrine, cubos verdes, letras DETI, árvore
  const verdes = ['#8cc63f', '#b5d96a', '#7ab534'];
  [[0.6, 10.2, 0.45], [1.1, 10.2, 0.9], [1.6, 10.2, 0.9], [2.1, 10.2, 0.45], [0.6, 10.7, 0.9], [1.1, 10.7, 0.45],
   [1.6, 10.7, 0.45], [2.1, 10.7, 0.9], [0.6, 9.7, 0.45], [1.6, 9.7, 0.9], [2.1, 9.7, 0.45], [1.1, 9.7, 0.9]]
    .forEach(([x, z, h], i) => caixa(x, z, 0.48, 0.48, h, verdes[i % 3], { material: plastico(verdes[i % 3], 0.6) }));
  (() => {
    const letras = {
      D: ['111.', '1..1', '1..1', '1..1', '111.'], E: ['1111', '1...', '111.', '1...', '1111'],
      T: ['111', '.1.', '.1.', '.1.', '.1.'], I: ['1', '1', '1', '1', '1'],
    };
    const s = 0.2, matLetra = plastico('#f7f7f4', 0.3);
    let u = 0;
    for (const L of 'DETI') {
      const linhas = letras[L];
      linhas.forEach((linha, r) => [...linha].forEach((ch, k) => {
        if (ch !== '1') return;
        const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, 0.3), matLetra);
        m.position.set(-3.6 + (u + k) * s, 0.1 + (4 - r) * s + s / 2, 8.6);
        cena.add(m);
      }));
      u += linhas[0].length + 1;
    }
    colisores.push({ minX: -3.7, maxX: -3.6 + u * s, minZ: 8.45, maxZ: 8.75 });
    sombraContacto(-3.6 + u * s / 2 - 0.1, 8.6, u * s, 0.3, 0);
  })();
  caixa(0, 13.3, 1.6, 0.9, 0.01, '#2a2a2a', { colide: false });   // tapete da entrada
  caixa(3.3, 12.2, 0.8, 2, 1.05, '#f2f2ef', { material: plastico('#f2f2ef', 0.35) });   // balcão de informações
  caixa(3.3, 12.2, 0.9, 2.1, 0.04, '#7a5a3a', { y: 1.05, colide: false, material: plastico('#7a5a3a', 0.4) });
  placaParede('ℹ️ Informações', 2.88, 0.75, 12.2, -Math.PI / 2, 0.16);
  planta(-3.5, 4.6, 1.5); planta(3.5, 4.6, 1.2);
  banco(-3.6, 7.0, 1.4, Math.PI / 2);
  placard(-3.86, 1.65, 6.4, Math.PI / 2, [
    ['#fff6d6', '#8a1020', ['TAÇA UA', 'agora mora aqui 🤫', 'Vamos, Ultratuxes! 📣']],
    ['#1b6b4a', '#fff', ['JANTAR DE NATAL', 'da Faina', 'traz bolo-rei 🎄']],
    ['#ffffff', '#c8102e', ['PROIBIDO MIAR', 'no corredor', '(o Fidalgo aparece)']],
  ]);
  relogio(2.7, 2.35, 4.15, 0);
  extintor(-3.85, 12.9, Math.PI / 2);

  // Árvore de Natal (canto do átrio)
  const arvore = din(new THREE.Group());
  [[1.3, 1.3, 0.45], [1.05, 1.1, 1.1], [0.75, 0.9, 1.7]].forEach(([r, h, y]) => {
    const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 14), mat('#1e6b3a'));
    c.position.y = y; arvore.add(c);
  });
  const estrela = new THREE.Mesh(new THREE.OctahedronGeometry(0.18), new THREE.MeshBasicMaterial({ color: '#ffd84a' }));
  estrela.position.y = 2.3; arvore.add(estrela);
  const bolas = [];
  const coresBolas = ['#ff3355', '#f5c518', '#3aa0ff', '#ffffff', '#ff7a1a'];
  for (let i = 0; i < 26; i++) {
    const y = 0.25 + Math.random() * 1.8, r = (1 - (y - 0.1) / 2.2) * 1.25 + 0.03, a = Math.random() * Math.PI * 2;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), metal(coresBolas[i % 5], 0.2));
    b.position.set(Math.cos(a) * r * 0.88, y, Math.sin(a) * r * 0.88);
    arvore.add(b); bolas.push(b);
  }
  arvore.position.set(-2.6, 0, 12.4);
  cena.add(arvore);
  colisores.push({ minX: -3.8, maxX: -1.4, minZ: 11.2, maxZ: 13.6 });
  sombraContacto(-2.6, 12.4, 2.2, 2.2, 0);
  const luzArvore = new THREE.PointLight('#ffcc66', 0.55, 6); luzArvore.position.set(-2.6, 1.6, 12.4); cena.add(luzArvore);
  [['#c8102e', -1.5, 12.9], ['#1b6b4a', -3.5, 11.2], ['#3a6bd8', -1.6, 11.6]].forEach(([c, x, z], i) => {
    caixa(x, z, 0.4, 0.4, 0.3 + (i % 2) * 0.12, c, { colide: false, material: plastico(c, 0.5) });
    caixa(x, z, 0.42, 0.06, 0.32 + (i % 2) * 0.12, '#f5c518', { colide: false, material: plastico('#f5c518', 0.4) });
  });

  // Vitrine (vazia!) junto à parede da TV
  caixa(-2.4, 5.4, 1.2, 1.2, 0.9, '#2a2a30', { material: plastico('#24252b', 0.35) });
  const vidro = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1),
    new THREE.MeshStandardMaterial({ color: '#d8f0ff', transparent: true, opacity: 0.18, roughness: 0.02, metalness: 0, envMapIntensity: 2, depthWrite: false }));
  vidro.position.set(-2.4, 1.46, 5.4); cena.add(vidro);
  const portaVidro = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05),
    new THREE.MeshStandardMaterial({ color: '#d8f0ff', transparent: true, opacity: 0.25, roughness: 0.02, envMapIntensity: 2, side: THREE.DoubleSide, depthWrite: false }));
  portaVidro.position.set(-1.85 + 0.5 * Math.cos(1.1), 1.46, 5.95 + 0.5 * Math.sin(1.1));
  portaVidro.rotation.y = -1.1; cena.add(portaVidro);
  const luzVitrine = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ color: '#fff4d0' }));
  luzVitrine.rotation.x = Math.PI / 2; luzVitrine.position.set(-2.4, 2.0, 5.4); cena.add(luzVitrine);
  placaParede('🏆 TAÇA UA', -2.4, 0.62, 6.01, 0, 0.16, { fundo: 'rgba(0,0,0,0)', cor: '#f5c518' });
  placa('⚠️ VAZIA', -2.4, 2.3, 5.4, 0.28, { fundo: 'rgba(200,16,46,.9)' });

  // ---- Anfiteatro (madeira, cadeiras em degraus, quadro, projetor)
  caixa(-15.9, 9, 0.1, 6, 1.4, '#1f3b2c', { y: 1.0, colide: false });
  placaParede('🎶 Ensaio de músicas da Faina 🎶', -15.84, 1.75, 9, Math.PI / 2, 0.3, { fundo: 'rgba(0,0,0,0)', cor: '#f5f5dc' });
  caixa(-10, 13.86, 12, 0.04, 3.1, '#b98a55', { colide: false, material: plastico('#b98a55', 0.6) });   // painéis de madeira
  caixa(-10, 4.14, 12, 0.04, 3.1, '#b98a55', { colide: false, material: plastico('#b98a55', 0.6) });
  for (let i = 0; i < 3; i++) {
    const bx = -11.5 + i * 1.6, h = 0.18 + i * 0.25;
    for (const [z0, z1] of [[4.4, 8.6], [11.4, 13.6]]) {
      caixa(bx, (z0 + z1) / 2, 1.5, z1 - z0, h, '#8a5a44', { material: plastico('#7a4a38', 0.9) });   // degrau
      for (let z = z0 + 0.35; z < z1; z += 0.6) {                                                      // cadeiras
        caixa(bx + 0.15, z, 0.42, 0.42, 0.05, '#d9a560', { y: h + 0.4, colide: false, material: plastico('#c9934f', 0.5) });
        caixa(bx + 0.4, z, 0.05, 0.44, 0.5, '#d9a560', { y: h + 0.45, colide: false, material: plastico('#c9934f', 0.5) });
        caixa(bx + 0.15, z, 0.04, 0.04, 0.4, '#333', { y: h, colide: false, material: metal('#333', 0.4) });
      }
      caixa(bx - 0.45, (z0 + z1) / 2, 0.35, z1 - z0, 0.05, '#d9a560', { y: h + 0.75, colide: false, material: plastico('#c9934f', 0.45) });
    }
  }
  caixa(-15.35, 12.9, 0.5, 1.1, 1.0, '#ddd', { material: plastico('#3a3a3e', 0.5) });   // púlpito
  const estante = din(new THREE.Group());                                                  // estante de música da Salineira
  { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.1, 6), metal('#222', 0.3)); p.position.y = 0.55; estante.add(p);
    const t = quadroCanvas(0.42, 0.3, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; g.font = '700 20px serif'; g.fillText('Ó Zé ♪', 10, 26);
      for (let l = 0; l < 4; l++) { for (let k = 0; k < 5; k++) g.fillRect(8, 46 + l * 36 + k * 5, w - 16, 1); for (let n = 0; n < 7; n++) { g.beginPath(); g.ellipse(24 + n * 30, 52 + l * 36 + (n * 7 % 18), 5, 4, 0, 0, 7); g.fill(); } } }, { px: 256 });
    t.position.set(0, 1.18, 0.02); t.rotation.x = -0.4; estante.add(t); }
  estante.position.set(-14.0, 0, 10.2); estante.rotation.y = -Math.PI / 2 - 0.5; cena.add(estante);

  // ---- Corredor das máquinas: impressora, snacks e café
  (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256;
    const g = c.getContext('2d'); g.fillStyle = '#0d1218'; g.fillRect(0, 0, 128, 256);
    const cores = ['#e63946', '#f4a261', '#2a9d8f', '#e9c46a', '#457b9d', '#ffffff', '#8338ec'];
    for (let r = 0; r < 7; r++) {
      g.fillStyle = '#2a3038'; g.fillRect(4, 34 + r * 34, 120, 3);
      for (let k = 0; k < 5; k++) { g.fillStyle = cores[(r * 3 + k * 2) % cores.length]; g.fillRect(8 + k * 23, 12 + r * 34, 18, 22); }
    }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    caixa(11.5, 6.6, 0.8, 1.0, 1.9, '#2a2b30', { material: plastico('#2a2b30', 0.4) });            // snacks
    const v = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.3), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
    v.position.set(11.09, 1.15, 6.5); v.rotation.y = -Math.PI / 2; cena.add(v);
    caixa(11.55, 7.55, 0.7, 0.75, 1.9, '#1b1b1e', { material: plastico('#1b1b1e', 0.35) });         // café
    caixa(11.55, 7.55, 0.71, 0.76, 0.18, '#c8102e', { y: 1.72, colide: false, material: plastico('#c8102e', 0.35) });
    caixa(11.19, 7.55, 0.02, 0.32, 0.22, '#000', { y: 1.3, colide: false, material: new THREE.MeshBasicMaterial({ color: '#7fd6ff' }) });
    placaParede('☕ 0,35€', 11.18, 1.05, 7.55, -Math.PI / 2, 0.13);
    caixa(11.4, 5.3, 1.0, 1.0, 1.05, '#e6e6e3', { material: plastico('#e6e6e3', 0.4) });          // impressora
    caixa(11.4, 5.3, 0.9, 0.9, 0.2, '#cfcfcc', { y: 1.05, colide: false, material: plastico('#cfcfcc', 0.4) });
    caixa(10.9, 5.3, 0.02, 0.2, 0.1, '#000', { y: 0.9, colide: false, material: new THREE.MeshBasicMaterial({ color: '#36c4ff' }) });
    placaParede('🖨️', 10.88, 1.55, 5.3, -Math.PI / 2, 0.18, { fundo: 'rgba(0,0,0,0)' });
  })();
  ecoponto(7.3, 7.6);
  extintor(5, 7.85, Math.PI);

  // ---- Corredores de baixo: calhas de cabos, cacifos, bancos, placards
  calha(10, -16, 10, -2); calha(12, -14, 30, -14);
  banco(13.6, -12.35, 1.6);
  for (let z = -15.6; z < -11.2; z += 0.5) {                                                  // cacifos
    caixa(8.36, z + 0.25, 0.45, 0.48, 1.9, '', { y: B, material: metal('#7f8a96', 0.55), sombra: false });
    caixa(8.6, z + 0.25, 0.02, 0.44, 0.02, '', { y: B + 1.1, colide: false, material: metal('#2a2a2a', 0.3) });
    caixa(8.6, z + 0.25, 0.01, 0.3, 0.12, '', { y: B + 1.6, colide: false, material: mat('#3d464f') });
  }
  sombraContacto(8.36, -13.4, 0.45, 4.4, B);
  placard(8.14, 1.6 + B, -6.2, Math.PI / 2, [
    ['#ffffff', '#1b6b4a', ['ENSAIO DE MÚSICAS', 'todos os dias, 22h', '— Salineira Mariana']],
    ['#fff3a8', '#333', ['ACHADOS E PERDIDOS', '1 tupperware azul', '(é do Mestre Panças)']],
    ['#1d2230', '#f5c518', ['PRECISA-SE', 'Aluviões que saibam guardar segredos 🤫']],
    ['#c8102e', '#fff', ['O AVISO', 'FOI DADO.']],
  ], 2.0, 1.0);
  relogio(8.14, 2.4 + B, -9.5 + 2.2, Math.PI / 2);
  extintor(8.15, -4.2, Math.PI / 2);
  placard(19.5, 1.6 + B, -12.14, Math.PI, [
    ['#fdfcf8', '#c8102e', ['HACKATHON', 'inscrições abertas', 'pizza grátis 🍕']],
    ['#1b6b4a', '#fff', ['UM CURSO,', 'UMA FAMÍLIA,', 'INFORMÁTICA']],
    ['#fff6d6', '#8a1020', ['ULTRATUXES', 'ensaio de cânticos: 5.ª', 'líder: Marnoto Sid 📣']],
  ], 1.8, 1.0);
  planta(12.6, -15.5, 1.2);
  ecoponto(15.2, -15.6, ['#f2c200', '#1f6fd1']);

  // ---- Quadro elétrico (no corredor, parede da esquerda)
  const Q = H.quadro || { pos: [8.16, -9.5] };
  caixa(8.2, Q.pos[1], 0.16, 0.9, 1.1, '', { y: B + 0.9, colide: false, material: metal('#b9bdc2', 0.5) });
  caixa(8.29, Q.pos[1], 0.02, 0.82, 1.02, '', { y: B + 0.94, colide: false, material: metal('#a3a8ae', 0.45) });
  placaParede('⚡ QUADRO ELÉTRICO', 8.31, B + 2.15, Q.pos[1], Math.PI / 2, 0.14, { fundo: 'rgba(245,197,24,.95)', cor: '#111' });
  const ledQuadro = din(caixa(8.31, Q.pos[1] + 0.3, 0.02, 0.06, 0.06, '', { y: B + 1.85, colide: false, material: new THREE.MeshBasicMaterial({ color: '#2bff6a' }) }));

  // ---- Aquário: parede laranja, mesas brancas, micro-ondas, tapete vermelho, sofás e pufes
  caixa(23.86, -7, 0.02, 10, ALT_PAREDE - B, '#e8892e', { y: B, colide: false });
  caixa(18, -11.86, 12, 0.02, ALT_PAREDE - B, '#f0a24e', { y: B, colide: false });
  caixa(13.1, -11.5, 1.3, 0.7, 2.1, '#f4f4f2', { y: B, material: plastico('#f4f4f2', 0.35) });   // armário dos micro-ondas
  for (const y of [0.95, 1.45]) {
    caixa(13.1, -11.14, 0.7, 0.04, 0.38, '#222', { y: B + y, colide: false, material: plastico('#1c1c1c', 0.25) });
    caixa(13.32, -11.11, 0.14, 0.02, 0.2, '#000', { y: B + y + 0.09, colide: false, material: new THREE.MeshBasicMaterial({ color: '#36c4ff' }) });
  }
  caixa(16.4, -11.6, 2, 0.6, 0.9, '#f4f4f2', { y: B, material: plastico('#f4f4f2', 0.35) });   // bancada com lava-loiça
  caixa(16.4, -11.6, 0.7, 0.42, 0.02, '#b9c2cc', { y: B + 0.9, colide: false, material: metal('#c9d0d8', 0.2) });
  caixa(16.4, -11.85, 0.04, 0.04, 0.35, '#999', { y: B + 0.9, colide: false, material: metal('#c9d0d8', 0.2) });
  for (const [mx, mz] of [[16.4, -7.6], [16.4, -4.6]]) {
    mesa(mx, mz, 2.6, 1.0);
    for (const dx of [-0.75, 0.75]) { cadeira(mx + dx, mz - 0.85, Math.PI); cadeira(mx + dx, mz + 0.85, 0); }
    caixa(mx, mz, 3, 0.08, 0.06, '#111', { y: 2.55, colide: false });            // candeeiro linear
    caixa(mx, mz, 2.9, 0.05, 0.01, '#fff', { y: 2.545, colide: false, material: new THREE.MeshBasicMaterial({ color: '#fff6dc' }) });
  }
  // tupperware e pratos do Panças na mesa
  caixa(15.6, -7.6, 0.35, 0.25, 0.12, '', { y: B + 0.76, colide: false, material: plastico('#7fb2ff', 0.2) });
  for (const dx of [-0.2, 0.3, 0.8]) {
    cilindro(16.2 + dx, B + 0.76, -7.5, 0.13, 0.13, 0.015, plastico('#ffffff', 0.25));
    caixa(16.2 + dx, -7.5, 0.16, 0.08, 0.06, '', { y: B + 0.775, colide: false, material: mat('#c58a4a') });
  }
  const tapete = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 6), new THREE.MeshPhongMaterial({ color: '#d9402b', map: texChao('alcatifa', 3, 4), shininess: 0 }));
  tapete.rotation.x = -Math.PI / 2; tapete.position.set(21.6, B + 0.006, -7.4); cena.add(tapete);
  function sofa(x, z, comp, ang) {
    const g = new THREE.Group();
    const tecido = plastico('#8f9096', 0.95), tecido2 = plastico('#85868c', 0.95);
    const base = new THREE.Mesh(new THREE.BoxGeometry(comp, 0.42, 0.85), tecido); base.position.y = 0.21; g.add(base);
    const costas = new THREE.Mesh(new THREE.BoxGeometry(comp, 0.45, 0.25), tecido2); costas.position.set(0, 0.6, 0.32); g.add(costas);
    for (const sx of [-1, 1]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.6, 0.85), tecido2); b.position.set(sx * (comp / 2 - 0.11), 0.3, 0); g.add(b);
    }
    for (let k = 0; k < 2; k++) {
      const alm = new THREE.Mesh(new THREE.BoxGeometry(comp / 2 - 0.25, 0.1, 0.6), tecido); alm.position.set((k - 0.5) * (comp / 2 - 0.1), 0.47, -0.05); g.add(alm);
    }
    const alm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.1), plastico('#e9876f', 0.95)); alm.position.set(-comp / 4, 0.62, 0.15); alm.rotation.x = -0.2; g.add(alm);
    g.position.set(x, B, z); g.rotation.y = ang; cena.add(g);
    const meia = Math.abs(Math.cos(ang)) > 0.5 ? [comp / 2, 0.45] : [0.45, comp / 2];
    colisores.push({ minX: x - meia[0], maxX: x + meia[0], minZ: z - meia[1], maxZ: z + meia[1] });
    sombraContacto(x, z, meia[0] * 2, meia[1] * 2, B);
  }
  sofa(23.2, -7.6, 2.4, -Math.PI / 2);
  sofa(21.4, -10.9, 2.0, 0);
  for (const [x, z, cor] of [[21.2, -8.2, '#f2d21b'], [21.8, -6.6, '#7a2a8c']]) {
    cilindro(x, B, z, 0.28, 0.28, 0.42, plastico(cor, 0.9), 20); sombraContacto(x, z, 0.5, 0.5, B);
  }
  caixa(20.2, -10.2, 0.5, 0.5, 0.5, '#e8552f', { y: B, material: plastico('#e8552f', 0.9) });
  planta(23.3, -2.7, 1.5);
  relogio(18, 2.3 + B, -11.84, 0);

  // ---- Laboratório: mesas de madeira, cadeiras cor de laranja, monitores com código, estores
  const texCodigo = (semente, verde) => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 160;
    const g = c.getContext('2d'); g.fillStyle = verde ? '#0b1a12' : '#0f1726'; g.fillRect(0, 0, 256, 160);
    const rnd = aleatorio(semente);
    const cores = verde ? ['#3cff8f', '#9fffc6', '#f5c518'] : ['#7fb6ff', '#ffffff', '#ff9f6b', '#c792ea'];
    for (let l = 0; l < 13; l++) {
      let x = 8 + Math.floor(rnd() * 4) * 12;
      for (let k = 0; k < 4 + rnd() * 5; k++) { const w = 10 + rnd() * 40; g.fillStyle = cores[Math.floor(rnd() * cores.length)]; g.fillRect(x, 8 + l * 11.5, w, 6); x += w + 6; if (x > 240) break; }
    }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return new THREE.MeshBasicMaterial({ map: t, toneMapped: false });
  };
  const ecrasLab = [texCodigo(3, false), texCodigo(8, true), texCodigo(21, false), texCodigo(42, true)];
  let ne = 0;
  for (const lx of [5.5, 10.8]) for (const lz of [-19.6, -23.2]) {
    mesa(lx, lz, 3.4, 1.0, '#d8c7a6', '#3a3a3a');
    for (const s of [-0.9, 0.9]) {
      caixa(lx + s, lz - 0.25, 0.7, 0.06, 0.42, '#111', { y: B + 0.82, colide: false, material: plastico('#151515', 0.3) });
      caixa(lx + s, lz - 0.28, 0.06, 0.06, 0.1, '#111', { y: B + 0.76, colide: false, material: plastico('#151515', 0.3) });
      const e = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.36), ecrasLab[ne++ % ecrasLab.length]);
      e.position.set(lx + s, B + 1.03, lz - 0.215); cena.add(e);
      caixa(lx + s, lz + 0.05, 0.45, 0.15, 0.02, '#222', { y: B + 0.76, colide: false, material: plastico('#202020', 0.5) });
      cadeira(lx + s, lz + 0.75, 0, '#3a3a3a', B, '#d07a2f');
    }
  }
  // portátil da Mestre Rita (com o git log)
  (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 160;
    const g = c.getContext('2d'); g.fillStyle = '#0d1117'; g.fillRect(0, 0, 256, 160);
    g.font = '11px ui-monospace, monospace';
    ['$ git log --oneline', 'a1f3c2e dia-06: motor 3D', 'b7d9e01 dia-06: registo das câmaras', 'c4e8a77 dia-06: remover provas 🤫', '9e2b1f0 dia-06: prenda', '5c7d3aa dia-04: prenda', '…'].forEach((l, i) => {
      g.fillStyle = i === 0 ? '#8b949e' : i === 3 ? '#ff7b72' : '#e6edf3'; g.fillText(l, 8, 20 + i * 18); });
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    caixa(6.95, -19.45, 0.36, 0.25, 0.015, '', { y: B + 0.76, colide: false, material: metal('#9aa0a6', 0.3) });
    const ecra = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.23), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
    ecra.position.set(6.95, B + 0.89, -19.58); ecra.rotation.x = -0.25; cena.add(ecra);
  })();
  for (let z = -25; z <= -17; z += 2) {                                            // janelas com estores
    caixa(2.15, z, 0.04, 1.6, 1.6, '#dcdcd6', { y: B + 1.0, colide: false });
    for (let k = 0; k < 8; k++) caixa(2.18, z, 0.01, 1.55, 0.03, '#b8b8b2', { y: B + 1.05 + k * 0.2, colide: false, material: plastico('#c8c8c2', 0.5) });
  }
  caixa(8, -25.86, 12, 0.02, 1.6, '#b9773f', { y: B + 1.4, colide: false, material: plastico('#b9773f', 0.6) });   // painéis de madeira
  pendurar(quadroCanvas(3, 1.2, (g, w, h) => { g.fillStyle = '#fafafa'; g.fillRect(0, 0, w, h); g.strokeStyle = '#888'; g.lineWidth = 8; g.strokeRect(0, 0, w, h);
    g.fillStyle = '#1f4fa8'; g.font = '700 30px "Comic Sans MS", cursive'; g.fillText('AC · MIPS: lw $t0, 0($a0)', 20, 50); g.fillStyle = '#c8102e'; g.fillText('teste: 15 de dezembro!!', 20, 100);
    g.fillStyle = '#2a7a3a'; g.fillText('git commit -m "funciona"', 20, 150); }, { px: 512 }), 8, 1.7 + B, -25.8, 0);
  calha(2, -20, 14, -20); calha(2, -23, 14, -23);
  caixa(8, -21.4, 0.5, 0.4, 0.3, '#ddd', { y: 2.7, colide: false });                // projetor
  relogio(13.84, 2.3 + B, -21, -Math.PI / 2);

  // ---- Makers: sala de computadores, com uma bancada de impressão 3D ao centro
  function impressora3D(x, z, y0, imprimir = false) {
    const g = new THREE.Group();
    const aco = metal('#2b2e33', 0.45);
    for (const [px, pz] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.7, 0.04), aco); p.position.set(px, 0.35, pz); g.add(p); }
    const topo = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.05, 0.64), aco); topo.position.y = 0.7; g.add(topo);
    const cama = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.5), plastico('#1a1a1a', 0.3)); cama.position.y = 0.08; g.add(cama);
    const ponte = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 0.05), aco); ponte.position.y = imprimir ? 0.36 : 0.5; g.add(ponte);
    const bico = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.07), plastico('#c8102e', 0.4)); bico.position.set(0.05, (imprimir ? 0.36 : 0.5) - 0.06, 0); g.add(bico);
    g.position.set(x, y0, z); cena.add(g);
    return g;
  }
  // posto de trabalho: monitor com código, base, teclado e cadeira (igual ao laboratório)
  let nm = 0;
  function postoPC(x, z) {
    caixa(x, z - 0.25, 0.7, 0.06, 0.42, '#111', { y: B + 0.82, colide: false, material: plastico('#151515', 0.3) });
    caixa(x, z - 0.28, 0.06, 0.06, 0.1, '#111', { y: B + 0.76, colide: false, material: plastico('#151515', 0.3) });
    const e = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.36), ecrasLab[(nm++ + 1) % ecrasLab.length]);
    e.position.set(x, B + 1.03, z - 0.215); cena.add(e);
    caixa(x, z + 0.05, 0.45, 0.15, 0.02, '#222', { y: B + 0.76, colide: false, material: plastico('#202020', 0.5) });
    caixa(x + 0.32, z + 0.05, 0.07, 0.11, 0.02, '#222', { y: B + 0.76, colide: false, material: plastico('#202020', 0.5) });   // rato
    caixa(x - 0.55, z - 0.15, 0.2, 0.42, 0.42, '#1b1b1d', { y: B + 0.74, colide: false, material: plastico('#1b1b1d', 0.35) }); // torre
    cadeira(x, z + 0.75, 0, '#3a3a3a', B, '#2f5fa8');
  }
  // fila de computadores ao fundo, e duas mesas de PCs de lado
  for (const [lx, n] of [[19.3, 3], [25.7, 3]]) {
    mesa(lx, -24.9, 4.2, 1.0, '#e9e6df', '#3a3a3a');
    for (let k = 0; k < n; k++) postoPC(lx + (k - 1) * 1.35, -24.9);
  }
  mesa(17.6, -20.6, 2.4, 1.0, '#e9e6df', '#3a3a3a'); postoPC(17.9, -20.6);
  mesa(27.0, -20.6, 3.2, 1.0, '#e9e6df', '#3a3a3a'); postoPC(26.3, -20.6); postoPC(27.7, -20.6);
  // ao centro, a zona de impressão 3D
  {
    const mx = 22, mz = -20.6;
    caixa(mx, mz, 3.5, 1.2, 0.85, '#6b6b6b', { y: B, material: plastico('#5f6064', 0.6) });
    caixa(mx, mz, 3.6, 1.3, 0.04, '', { y: B + 0.85, colide: false, material: plastico('#c9b38f', 0.6) });
    impressora3D(mx - 0.9, mz, B + 0.89);
    for (let k = 0; k < 3; k++) {                                                    // bobines de filamento
      const b = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.05, 8, 18), plastico(['#f5c518', '#3aa0ff', '#c8102e'][k], 0.4));
      b.position.set(mx + 0.2 + k * 0.22 - 0.3, B + 0.97, mz + 0.4); b.rotation.y = Math.PI / 2; cena.add(b);
    }
  }
  // a réplica da Taça a meio (47%) na impressora da bancada do meio
  (() => {
    impressora3D(22.9, -20.6, B + 0.89, true);
    const pts = [[0, 0], [0.12, 0], [0.12, 0.03], [0.04, 0.06], [0.03, 0.2], [0.05, 0.24], [0.1, 0.27]].map(([a, b]) => new THREE.Vector2(a, b));
    const r = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), plastico('#f5c518', 0.55)); r.position.set(22.9, B + 0.99, -20.6); cena.add(r);
  })();
  caixa(29.6, -21, 0.6, 3, 1.8, '#9a7b4f', { y: B, material: plastico('#8a6b45', 0.6) });
  pendurar(quadroCanvas(2.4, 1.1, (g, w, h) => {                                    // painel de ferramentas
    g.fillStyle = '#d8c8a8'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.25)';
    for (let i = 10; i < w; i += 20) for (let j = 10; j < h; j += 20) { g.beginPath(); g.arc(i, j, 2.5, 0, 7); g.fill(); }
    const fer = ['🔧', '🪛', '🔨', '✂️', '📏', '🪚', '🔩', '🧰'];
    g.font = '54px "Noto Color Emoji", "Segoe UI Emoji", sans-serif';
    fer.forEach((f, i) => g.fillText(f, 20 + (i % 4) * 120, 80 + Math.floor(i / 4) * 110));
  }, { px: 512 }), 23, 1.7 + B, -25.86, 0);
  placaParede('🛠️ MAKERS LAB', 29.3, 2.3 + B, -21, -Math.PI / 2, 0.34);
  calha(16, -21, 30, -21);
  relogio(16.16, 2.3 + B, -21, Math.PI / 2);
  extintor(16.15, -24.5, Math.PI / 2);

  // ---- Sala da Comissão: mesa, cadeiras, faixa, parede de fotografias, quadro branco
  caixa(27, -6.5, 1.4, 3.2, 0.78, '#4a2f22', { y: B, material: plastico('#4a2f22', 0.5) });
  for (const cz of [-7.7, -6.5, -5.3]) cadeira(25.8, cz, Math.PI / 2, '#222');
  caixa(27, -2.14, 2.2, 0.05, 1.8, '#6e1220', { y: B + 0.9, colide: false, material: plastico('#5a0e1a', 0.95) });
  placaParede('CF · EI', 27, 1.95 + B, -2.2, Math.PI, 0.42, { fundo: 'rgba(0,0,0,0)', cor: '#f5c518' });
  placaParede('Um curso, uma família, Informática', 27, 1.45 + B, -2.2, Math.PI, 0.16, { fundo: 'rgba(0,0,0,0)' });
  ['roldao', 'rita', 'varela', 'machado', 'pancas', 'sid', 'mariana', 'barreira', 'xuta', 'neiis', 'calix'].forEach((k, i) => {
    const col = i % 6, lin = Math.floor(i / 6);
    const z = -10.9 + col * 1.0 + lin * 0.5, y = B + 2.05 - lin * 0.75;
    caixa(29.86, z, 0.03, 0.62, 0.62, '', { y: y - 0.31, colide: false, material: plastico('#1a1a1a', 0.4) });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.52), new THREE.MeshPhongMaterial({ map: texturaFoto(k, '#f5c518'), transparent: true, shininess: 30 }));
    f.position.set(29.84, y, z); f.rotation.y = -Math.PI / 2; din(f); cena.add(f);
  });
  pendurar(quadroCanvas(2.2, 1.1, (g, w, h) => {
    g.fillStyle = '#fbfbfb'; g.fillRect(0, 0, w, h); g.strokeStyle = '#999'; g.lineWidth = 10; g.strokeRect(0, 0, w, h);
    g.font = '700 34px "Comic Sans MS", cursive'; g.fillStyle = '#1f4fa8'; g.fillText('PLANO ULTRATUXES', 24, 54);
    g.font = '600 26px "Comic Sans MS", cursive'; g.fillStyle = '#222';
    ['1) Cânticos novos (Sid, 2x)', '2) NÃO contar à reitoria 🤫', '3) NÃO deixar a vitrine aberta (SID!!)', '4) Bifanas no intervalo (Panças)'].forEach((l, i) => g.fillText(l, 30, 104 + i * 40));
  }, { px: 512 }), 24.16, 1.7 + B, -8.2, Math.PI / 2);
  sofa(25.2, -2.7, 1.8, Math.PI);
  relogio(25.0, 2.55 + B, -2.16, Math.PI);

  // ---- Sala dos servidores: bastidores com LEDs (a Taça está aqui, às escuras)
  const leds = [];
  const texRack = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256;
    const g = c.getContext('2d'); g.fillStyle = '#15171d'; g.fillRect(0, 0, 128, 256);
    for (let u = 0; u < 14; u++) {
      g.fillStyle = u % 3 ? '#20232b' : '#2a2e38'; g.fillRect(6, 8 + u * 17, 116, 14);
      g.fillStyle = '#0c0d10'; for (let k = 0; k < 9; k++) g.fillRect(30 + k * 9, 11 + u * 17, 5, 8);
    }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  })();
  for (const rx of [31.4, 33.0, 34.6]) for (const rz of [-19.3, -8.7]) {
    caixa(rx, rz, 1.2, 0.9, 2.2, '#16181f', { y: B, material: metal('#1b1e25', 0.5) });
    const frente = rz < -14 ? 1 : -1;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.1), new THREE.MeshPhongMaterial({ map: texRack, shininess: 40 }));
    f.position.set(rx, B + 1.1, rz + frente * 0.452); if (frente < 0) f.rotation.y = Math.PI; cena.add(f);
    for (let k = 0; k < 8; k++) {
      const l = din(new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.02), new THREE.MeshBasicMaterial({ color: k % 4 === 3 ? '#ffb020' : '#2bff6a' })));
      l.position.set(rx - 0.42 + (k % 4) * 0.07, B + 0.4 + Math.floor(k / 4) * 0.9 + (k % 3) * 0.17, rz + frente * 0.465); cena.add(l);
      leds.push(l);
    }
  }
  calha(30, -14, 38, -14);

  // A Taça UA (na Sala dos Servidores, com um laço)
  function criarTaca() {
    const pts = [[0, 0], [0.22, 0], [0.22, 0.05], [0.07, 0.1], [0.05, 0.35], [0.09, 0.42], [0.26, 0.55], [0.3, 0.85], [0.27, 0.86], [0.22, 0.6], [0, 0.5]]
      .map(([a, b]) => new THREE.Vector2(a, b));
    const g = din(new THREE.Group());
    const ouro = new THREE.MeshStandardMaterial({ color: '#f5c518', metalness: 1, roughness: 0.18, emissive: '#3a2a00', emissiveIntensity: 0.3 });
    const corpo = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), ouro);
    g.add(corpo);
    for (const s of [-1, 1]) {
      const asa = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 20, Math.PI * 1.3), ouro);
      asa.position.set(s * 0.3, 0.68, 0); asa.rotation.z = s > 0 ? -1.2 : Math.PI + 1.2; g.add(asa);
    }
    const laco = plastico('#d01b2c', 0.5);
    for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.025, 6, 14), laco); l.position.set(s * 0.075, 0.42, 0.1); l.rotation.y = s * 0.6; l.scale.set(1, 0.6, 1); g.add(l); }
    const no = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), laco); no.position.set(0, 0.42, 0.1); g.add(no);
    return g;
  }
  const TACA = { x: 37.0, z: -14 };
  caixa(TACA.x, TACA.z, 0.7, 0.7, 1.05, '', { y: B, material: plastico('#2b2f3a', 0.4) });
  const taca = criarTaca();
  taca.position.set(TACA.x, B + 1.05, TACA.z); cena.add(taca);
  const luzTaca = new THREE.PointLight('#ffd75e', 0, 5); luzTaca.position.set(TACA.x - 0.8, B + 2.2, TACA.z); cena.add(luzTaca);

  // A festa escondida (só aparece no fim)
  const festa = din(new THREE.Group()); festa.visible = false; cena.add(festa);
  const luzFesta = new THREE.PointLight('#ffb36b', 0, 14, 1.3); luzFesta.position.set(34, B + 2.6, -14); cena.add(luzFesta);
  const pontosFesta = [];
  (() => {
    // fios de luzes de Natal pelas paredes da sala
    const coresF = ['#ff3355', '#f5c518', '#3aa0ff', '#3dff7a', '#ff7a1a', '#ffffff'];
    const fio = (x1, z1, x2, z2, y) => {
      const n = Math.floor(Math.hypot(x2 - x1, z2 - z1) / 0.28);
      for (let i = 0; i <= n; i++) pontosFesta.push([x1 + (x2 - x1) * i / n, y - Math.abs(Math.sin(i * 0.55)) * 0.32, z1 + (z2 - z1) * i / n, coresF[i % coresF.length]]);
    };
    fio(30.3, -19.75, 37.75, -19.75, B + 3.4); fio(37.75, -19.75, 37.75, -8.25, B + 3.4); fio(37.75, -8.25, 30.3, -8.25, B + 3.4);
    fio(30.3, -19.6, 37.6, -8.4, B + 3.3); fio(30.3, -8.4, 37.6, -19.6, B + 3.3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pontosFesta.flatMap((p) => p.slice(0, 3)), 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(pontosFesta.flatMap((p) => new THREE.Color(p[3]).toArray()), 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: texBrilho, size: 0.45, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    festa.add(pts);
    // faixa
    const faixa = quadroCanvas(6.4, 0.9, (g, w, h) => {
      g.fillStyle = '#c8102e'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#f5c518'; g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8);
      const txt = (H.final && H.final.faixa) || 'OBRIGADO, COMISSÃO!';
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      // a letra encolhe até a frase caber inteira na faixa (com margem dos dois lados)
      let tam = h * 0.5;
      do { g.font = `900 ${tam}px Inter, system-ui, sans-serif`; tam -= 2; } while (g.measureText(txt).width > w * 0.9 && tam > 12);
      g.fillText(txt, w / 2, h / 2 + 4);
    }, { px: 1024, brilha: true });
    faixa.position.set(37.8, B + 2.55, -14); faixa.rotation.y = -Math.PI / 2; festa.add(faixa);
    // mesa com bolo-rei, chaleira e canecas
    const mesaF = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 2.2), plastico('#f4f4f2', 0.4)); mesaF.position.set(37.2, B + 0.75, -10.6); festa.add(mesaF);
    const toalha = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.4, 2.25), plastico('#c8102e', 0.9)); toalha.position.set(37.2, B + 0.55, -10.6); festa.add(toalha);
    const bolo = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.08, 10, 24), plastico('#c98a3e', 0.6)); bolo.rotation.x = Math.PI / 2; bolo.position.set(37.2, B + 0.85, -10.9); festa.add(bolo);
    for (let k = 0; k < 10; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), plastico(['#d01b2c', '#2e9b45', '#f5c518'][k % 3], 0.3)); const a = k * 0.63; f.position.set(37.2 + Math.cos(a) * 0.2, B + 0.93, -10.9 + Math.sin(a) * 0.2); festa.add(f); }
    const chaleira = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.25, 14), metal('#d8dde2', 0.2)); chaleira.position.set(37.25, B + 0.9, -10.0); festa.add(chaleira);
    for (let k = 0; k < 5; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 10), plastico(['#fff', '#c8102e', '#1b6b4a'][k % 3], 0.3)); c.position.set(37.0 + (k % 2) * 0.15, B + 0.83, -11.5 + k * 0.12); festa.add(c); }
    // balões
    for (let k = 0; k < 14; k++) {
      const x = 30.8 + (k * 0.53) % 6.8, z = (k % 2 ? -19.2 : -8.8) + (k % 3) * (k % 2 ? 0.3 : -0.3), y = B + 2.6 + (k % 4) * 0.12;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), plastico(['#c8102e', '#f5c518', '#1b6b4a', '#ffffff', '#3aa0ff'][k % 5], 0.25)); b.scale.y = 1.2; b.position.set(x, y, z); festa.add(b);
      const fio = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1.2, 3), mat('#ddd')); fio.position.set(x, y - 0.8, z); festa.add(fio);
    }
  })();

  // Luzes de Natal (grinaldas nos corredores e no átrio) — um só objeto, com cores que piscam
  const luzesNatal = (() => {
    const pts = [];
    const grinalda = (x1, z1, x2, z2, y) => {
      const n = Math.floor(Math.hypot(x2 - x1, z2 - z1) / 0.4);
      for (let i = 0; i <= n; i++) pts.push([x1 + (x2 - x1) * i / n, y - Math.abs(Math.sin(i * 0.9)) * 0.18, z1 + (z2 - z1) * i / n]);
    };
    grinalda(-3.8, 4.3, 3.8, 4.3, 3.05); grinalda(4.3, 7.75, 11.7, 7.75, 3.05);
    grinalda(8.25, -15.8, 8.25, -2.5, 2.98 + B * 0); grinalda(12.3, -15.75, 29.7, -15.75, 2.98);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3));
    const base = pts.map((p, i) => new THREE.Color(coresBolas[i % 5]));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(base.flatMap((c) => c.toArray()), 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ map: texBrilho, size: 0.17, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    cena.add(p);
    return { p, base, atualizar(t) {
      const c = geo.attributes.color;
      for (let i = 0; i < base.length; i++) { const k = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2 + i * 0.7)); c.setXYZ(i, base[i].r * k, base[i].g * k, base[i].b * k); }
      c.needsUpdate = true;
    } };
  })();

  // Pegadas molhadas: da entrada, pela vitrine, rampa abaixo, até à porta dos servidores
  const caminho = [[0.2, 13.6], [-0.6, 9.5], [-1.4, 6.6], [1.2, 6.2], [6, 6], [10, 4.6], [10, -2], [10.2, -13.2], [13, -14.6], [17.8, -15.2], [23, -15.3], [27, -13.8], [29.6, -14]];
  const matPegada = new THREE.MeshStandardMaterial({ color: '#1e2630', transparent: true, opacity: 0.55, depthWrite: false, roughness: 0.05, metalness: 0, envMapIntensity: 1.5 });
  matPegada.userData.fundivel = true;
  const geoPegada = new THREE.CircleGeometry(0.09, 10);
  for (let i = 0; i < caminho.length - 1; i++) {
    const [ax, az] = caminho[i], [bx, bz] = caminho[i + 1];
    const dist = Math.hypot(bx - ax, bz - az), passos = Math.floor(dist / 0.55);
    const ang = Math.atan2(bx - ax, bz - az);
    for (let p = 0; p < passos; p++) {
      const t = p / passos, lado = p % 2 ? 0.12 : -0.12;
      const m = new THREE.Mesh(geoPegada, matPegada);
      m.scale.set(1, 1.9, 1);
      m.rotation.x = -Math.PI / 2; m.rotation.z = -ang;
      const px = ax + (bx - ax) * t + Math.cos(ang) * lado, pz = az + (bz - az) * t - Math.sin(ang) * lado;
      m.position.set(px, alturaChao(px, pz) + 0.008, pz);
      cena.add(m);
    }
  }
  // Extensões laranja a entrar por baixo da porta dos servidores
  (() => {
    const pts = [[16.2, B + 0.9, -11.3], [15.6, B + 0.02, -11.0], [13.0, B + 0.01, -8], [12.4, B + 0.01, -5.2], [11.0, B + 0.01, -5.0], [10.9, B + 0.01, -12.8], [12.8, B + 0.01, -13.0], [20, B + 0.01, -12.3], [27, B + 0.01, -12.4], [29.4, B + 0.01, -13.3], [30.4, B + 0.01, -13.5]];
    const curva = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    cena.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 80, 0.012, 5), plastico('#ff7a1a', 0.5)));
    const pts2 = pts.map(([x, y, z], i) => [x + (i ? 0.06 : 0), y, z + (i ? 0.05 : 0)]);
    cena.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2.map((p) => new THREE.Vector3(...p))), 80, 0.012, 5), plastico('#ff9a3a', 0.5)));
  })();

  /* ------------------------------------------------------------------
     TRAJADOS (personagens)
     ------------------------------------------------------------------ */
  const interativos = [];   // { tipo, pos:{x,z}, raio, rotulo, dados, obj }
  const pele = mat('#e2b597');
  // Capa académica: aberta à frente, com pregas, a cair dos ombros até aos tornozelos
  const geoCapa = (() => {
    const pts = [];
    for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2(0.21 + Math.pow(t, 1.3) * 0.2, 1.46 * (1 - t) + 0.12)); }
    const g = new THREE.LatheGeometry(pts, 40, 0.55, Math.PI * 2 - 1.1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), t = 1 - (y - 0.12) / 1.46;
      const k = 1 + (Math.sin(a * 10) * 0.05 + Math.sin(a * 3 + 1) * 0.02) * t;
      p.setX(i, x * k); p.setZ(i, z * k * 0.82);
    }
    g.computeVertexNormals();
    return g;
  })();
  const geoTronco = (() => {
    const pts = [[0, 0.78], [0.17, 0.8], [0.19, 1.0], [0.2, 1.25], [0.22, 1.4], [0.13, 1.5], [0, 1.52]].map(([a, b]) => new THREE.Vector2(a, b));
    const g = new THREE.LatheGeometry(pts, 20); g.scale(1, 1, 0.72); return g;
  })();

  function criarCorpo(cor = '#0b0b0e', { capuz = false } = {}) {
    const g = new THREE.Group();
    const tecido = new THREE.MeshPhongMaterial({ color: cor, specular: '#303030', shininess: 26, side: THREE.DoubleSide });
    const fato = new THREE.MeshPhongMaterial({ color: '#141418', specular: '#222', shininess: 18 });
    const capa = new THREE.Mesh(geoCapa, tecido); g.add(capa);
    const tronco = new THREE.Mesh(geoTronco, fato); g.add(tronco);
    for (const s of [-1, 1]) {
      const perna = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.8, 10), fato); perna.position.set(s * 0.09, 0.42, 0); g.add(perna);
      const sapato = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.25), plastico('#070707', 0.15)); sapato.position.set(s * 0.09, 0.035, 0.05); g.add(sapato);
      const ombro = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), tecido); ombro.position.set(s * 0.19, 1.42, -0.01); ombro.scale.set(1, 0.7, 1); g.add(ombro);
      const braco = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.55, 8), fato); braco.position.set(s * 0.22, 1.13, 0.03); braco.rotation.z = s * 0.08; g.add(braco);
      const mao = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), pele); mao.position.set(s * 0.24, 0.84, 0.05); g.add(mao);
    }
    if (!capuz) {
      const peito = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.3), mat('#f6f6f2')); peito.position.set(0, 1.33, 0.152); peito.rotation.x = -0.1; g.add(peito);
      const grav = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.26, 0.01), mat('#0a0a0a')); grav.position.set(0, 1.3, 0.158); grav.rotation.x = -0.1; g.add(grav);
      const gola = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.08, 12), mat('#f6f6f2')); gola.position.y = 1.52; g.add(gola);
    }
    const pescoco = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.1, 10), pele); pescoco.position.y = 1.58; g.add(pescoco);
    return g;
  }

  // a bola da altinha (entre o Xuta e o Machado)
  const texBola = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d'); g.fillStyle = '#f7f7f2'; g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#1a1a1a';
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
      const x = i * 44 + (j % 2) * 22 + 10, y = j * 44 + 20;
      g.beginPath(); for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5 - Math.PI / 2; g.lineTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10); } g.fill();
    }
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.5;
    for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(i * 22, 0); g.lineTo(i * 22 + 11, 128); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  })();
  const bola = din(new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), new THREE.MeshStandardMaterial({ map: texBola, roughness: 0.45 })));
  cena.add(bola);

  function adereco(g, tipo) {
    if (tipo === 'claque') {
      // líder dos Ultratuxes: bombo à frente, baqueta na mão e cachecol
      const bombo = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.2, 22), plastico('#8a1020', 0.35)); bombo.rotation.x = Math.PI / 2; bombo.position.set(0, 0.98, 0.3); g.add(bombo);
      for (const dz of [-0.1, 0.1]) { const aro = new THREE.Mesh(new THREE.TorusGeometry(0.212, 0.014, 6, 22), metal('#d8b84a', 0.3)); aro.position.set(0, 0.98, 0.3 + dz); g.add(aro); }
      const pele = new THREE.Mesh(new THREE.CircleGeometry(0.2, 22), mat('#f3efe4')); pele.position.set(0, 0.98, 0.401); g.add(pele);
      const correia = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.5, 0.01), plastico('#111', 0.5)); correia.position.set(0.05, 1.3, 0.16); correia.rotation.set(-0.25, 0, 0.35); g.add(correia);
      const baqueta = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 6), mat('#c9a06a')); baqueta.position.set(0.26, 0.92, 0.2); baqueta.rotation.x = 1.1; g.add(baqueta);
      const maca = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), mat('#f3efe4')); maca.position.set(0.26, 0.99, 0.34); g.add(maca);
      const cach = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.045, 8, 18), plastico('#f5c518', 0.9)); cach.rotation.x = Math.PI / 2; cach.position.y = 1.52; cach.scale.set(1, 0.85, 1); g.add(cach);
      const ponta = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.42, 0.03), plastico('#f5c518', 0.9)); ponta.position.set(0.07, 1.3, 0.17); ponta.rotation.x = -0.2; g.add(ponta);
    } else if (tipo === 'halteres') {
      const piv = new THREE.Group(); piv.position.set(0.24, 1.25, 0.06); g.add(piv);
      const barra = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8), metal('#777', 0.3)); barra.rotation.z = Math.PI / 2; barra.position.set(0, -0.38, 0.05); piv.add(barra);
      for (const s of [-1, 1]) { const peso = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 16), metal('#1d1d1d', 0.4)); peso.rotation.z = Math.PI / 2; peso.position.set(s * 0.14, -0.38, 0.05); piv.add(peso); }
      g.userData.halteres = piv;
    } else if (tipo === 'panela') {
      const panela = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.16, 20, 1, true), metal('#cfd8e3', 0.2)); panela.position.set(0.15, 0.98, 0.3); g.add(panela);
      const fundo = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), metal('#b8c2cc', 0.25)); fundo.rotation.x = -Math.PI / 2; fundo.position.set(0.15, 0.905, 0.3); g.add(fundo);
      const esponja = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.06), plastico('#f2d21b', 0.9)); esponja.position.set(-0.2, 0.95, 0.25); g.add(esponja);
    } else if (tipo === 'tabuleiro') {
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.025, 0.32), metal('#c9ced4', 0.25)); t.position.set(0, 0.92, 0.3); g.add(t);
      for (const dx of [-0.15, 0, 0.15]) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.1, 4, 8), mat('#c98a4a')); b.rotation.z = Math.PI / 2; b.position.set(dx, 0.96, 0.3); g.add(b); }
    } else if (tipo === 'walkie') {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.04), plastico('#1d1d1d', 0.3)); w.position.set(0.24, 0.92, 0.1); g.add(w);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 4), plastico('#111', 0.3)); ant.position.set(0.26, 1.05, 0.1); g.add(ant);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.015, 0.01), new THREE.MeshBasicMaterial({ color: '#ff3030' })); led.position.set(0.24, 0.97, 0.122); g.add(led);
    } else if (tipo === 'lanterna') {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.22, 10), metal('#222', 0.3)); l.rotation.x = Math.PI / 2; l.position.set(0.24, 0.86, 0.16); g.add(l);
      const vidroL = new THREE.Mesh(new THREE.CircleGeometry(0.03, 10), new THREE.MeshBasicMaterial({ color: '#fff6d0' })); vidroL.position.set(0.24, 0.86, 0.275); g.add(vidroL);
      const chaves = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.008, 6, 16), metal('#d8b84a', 0.25)); chaves.position.set(-0.28, 0.82, 0.18); g.add(chaves);
    }
  }

  const notasMusicais = [];
  function criarTrajado(p) {
    const g = din(criarCorpo(p.roupa || '#0b0b0e'));
    const cabeca = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaFoto(p.foto, p.aro || '#ffffff'), toneMapped: false }));
    cabeca.scale.set(0.4, 0.4, 1); cabeca.position.y = 1.8; g.add(cabeca);
    const { t, aspeto } = texturaTexto(p.nome, { tam: 40 });
    const rotulo = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true, toneMapped: false }));
    rotulo.scale.set(0.15 * aspeto, 0.15, 1); rotulo.position.y = 2.13; g.add(rotulo);
    g.userData.rotulo = rotulo;
    adereco(g, p.adereco);
    if (p.adereco === 'notas') {
      for (let k = 0; k < 3; k++) {
        const n = din(new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaEmoji(k % 2 ? '🎵' : '🎶'), transparent: true, depthWrite: false, toneMapped: false })));
        n.scale.set(0.28, 0.28, 1); n.userData.fase = k / 3; g.add(n); notasMusicais.push(n);
      }
    }
    g.position.set(p.pos[0], alturaChao(p.pos[0], p.pos[1]), p.pos[1]);
    g.userData.chao = g.position.y;
    g.userData.fase = Math.random() * 6;
    g.rotation.y = Math.random() * 6;
    cena.add(g);
    if (p.aparece) g.visible = false;
    return g;
  }

  for (const p of H.personagens) {
    const obj = criarTrajado(p);
    const i = { tipo: 'personagem', pos: { x: p.pos[0], z: p.pos[1] }, raio: 2.3, rotulo: `Falar com ${p.nome}`, dados: p, obj, escondido: !!p.aparece };
    interativos.push(i);
    p._interativo = i;
  }
  const PXUTA = H.personagens.find((p) => p.id === 'xuta'), PMACHADO = H.personagens.find((p) => p.id === 'machado');

  // Tripé com o telemóvel da stream do Cálix
  const liveCalix = (() => {
    const pc = H.personagens.find((p) => p.id === 'calix');
    if (!pc) return null;
    const x = pc.pos[0] + 0.9, z = pc.pos[1] + 0.7, y0 = alturaChao(x, z);
    for (let k = 0; k < 3; k++) { const a = k * 2.1; const pe = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.3, 4), metal('#222', 0.4));
      pe.position.set(x + Math.cos(a) * 0.12, y0 + 0.62, z + Math.sin(a) * 0.12); pe.rotation.z = Math.cos(a) * 0.18; pe.rotation.x = -Math.sin(a) * 0.18; cena.add(pe); }
    const tel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.15, 0.012), plastico('#111', 0.2)); tel.position.set(x, y0 + 1.32, z); tel.lookAt(pc.pos[0], y0 + 1.2, pc.pos[1]); cena.add(tel);
    const live = din(placa('● LIVE', x, y0 + 1.5, z, 0.09, { fundo: 'rgba(200,16,46,.95)', tam: 36 }));
    return live;
  })();

  /* ------------------------------------------------------------------
     OS ALUVIÕES (escondidos na Sala dos Servidores até ao fim)
     ------------------------------------------------------------------ */
  const aluvioes = [];
  // A t-shirt verde da Faina (frente com o desenho, costas com «ALUVIÃO 2026/2027»)
  const VERDE_FAINA = '#1f9e55';
  const texCamisola = (() => {
    const W = 1024, Hc = 512, c = document.createElement('canvas'); c.width = W; c.height = Hc;
    const g = c.getContext('2d');
    g.fillStyle = VERDE_FAINA; g.fillRect(0, 0, W, Hc);
    const rnd = aleatorio(2026);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,40,10' : '200,255,220'},${rnd() * 0.06})`; g.fillRect(rnd() * W, rnd() * Hc, 2, 2); }
    for (let i = 0; i < 14; i++) {                    // vincos do tecido
      g.strokeStyle = `rgba(0,30,10,${0.05 + rnd() * 0.06})`; g.lineWidth = 3 + rnd() * 6;
      const x = rnd() * W, y = rnd() * Hc; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 40, y + 30, x + 80, y - 20, x + 140, y + 10); g.stroke();
    }
    const tinta = '#0b3b24';
    g.fillStyle = tinta; g.strokeStyle = tinta; g.textAlign = 'center'; g.textBaseline = 'middle';
    const caber = (txt, x, y, fonte, maxW) => {
      g.font = fonte; const w = g.measureText(txt).width, k = Math.min(1, maxW / w);
      g.save(); g.translate(x, y); g.scale(k, 1); g.fillText(txt, 0, 0); g.restore();
    };
    // COSTAS (centradas em x = 256)
    const X = 256, CONDENS = '900 46px "Arial Narrow", "Roboto Condensed", Impact, "Arial Black", sans-serif';
    caber('ALUVIÃO 2026/2027', X, 52, CONDENS, 255);
    g.font = '700 40px Inter, system-ui, sans-serif'; g.fillText('aeTua', X, 108);
    g.fillRect(X - 3, 86, 6, 40);
    caber('AUTOCARRO', X, 160, CONDENS, 215);
    g.font = 'italic 400 60px "Brush Script MT", "Segoe Script", "Lucida Handwriting", cursive'; g.fillText('Faina', X - 30, 224);
    g.font = '600 14px Inter, system-ui, sans-serif'; g.fillText('ENGENHARIA', X + 72, 220); g.fillText('INFORMÁTICA', X + 72, 237);
    caber('PEDAÇO DE TERRA DE', X, 312, CONDENS, 255);
    g.fillRect(X - 125, 392, 250, 6);
    // FRENTE (centrada em x = 768): o desenho verdadeiro da t-shirt (tirado da fotografia)
    const t0 = new THREE.CanvasTexture(c);
    carregarImagem(FOTOS.estampa, (img) => {
      const w = 340, h = w * img.height / img.width;
      g.globalAlpha = 0.95; g.drawImage(img, 768 - w / 2, 18, w, h); g.globalAlpha = 1;
      t0.needsUpdate = true;
    });
    t0.encoding = THREE.sRGBEncoding; t0.anisotropy = 4;
    return t0;
  })();
  const matTshirt = new THREE.MeshStandardMaterial({ map: texCamisola, roughness: 0.92 });
  const matVerde = plastico('#16823f', 0.95);
  // A capa de plástico ao pescoço com o CD (cada um com o seu número) e o cancioneiro
  function texCancioneiro(numero) {
    const c = document.createElement('canvas'); c.width = 192; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#c9e9de'; g.fillRect(0, 0, 192, 256);
    g.fillStyle = '#f4f7f6'; g.fillRect(14, 22, 164, 224);                            // cancioneiro (papel)
    g.fillStyle = 'rgba(0,0,0,.18)'; for (let l = 0; l < 9; l++) g.fillRect(40, 40 + l * 9, 120, 2);
    g.fillStyle = '#121212'; g.fillRect(16, 104, 132, 132);                          // caixa do CD
    g.fillStyle = '#eef2f2'; g.beginPath(); g.arc(80, 170, 58, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#121212'; g.beginPath(); g.arc(80, 170, 13, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#0d0d0d'; g.font = 'italic 700 26px "Comic Sans MS", "Marker Felt", cursive';
    g.save(); g.translate(96, 180); g.rotate(-1.2); g.textAlign = 'center'; g.fillText(numero, 0, 0); g.restore();
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; g.strokeRect(4, 4, 184, 248);   // reflexo do plástico
    g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(120, 0); g.lineTo(192, 0); g.lineTo(60, 256); g.lineTo(0, 256); g.fill();
    g.fillStyle = '#888'; g.beginPath(); g.arc(150, 14, 5, 0, Math.PI * 2); g.fill();     // ilhó
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  const matCordao = plastico('#111111', 0.6);
  const Y = new THREE.Vector3(0, 1, 0);
  function cordao(g, a, b) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, d.length(), 5), matCordao);
    m.position.copy(va).add(vb).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Y, d.normalize()); g.add(m);
  }
  (() => {
    const fotos = FOTOS.aluvioes || [];
    const n = Math.max(fotos.length, 24);
    const geoPerna = new THREE.CylinderGeometry(0.065, 0.06, 0.8, 8);
    const geoCorpo = new THREE.CylinderGeometry(0.2, 0.23, 0.62, 28, 1, false, Math.PI / 2);   // frente da t-shirt virada para +z
    const geoManga = new THREE.CylinderGeometry(0.07, 0.065, 0.2, 10);
    const geoAntebraco = new THREE.CylinderGeometry(0.042, 0.038, 0.42, 8);
    const geoGorro = new THREE.ConeGeometry(0.17, 0.32, 14);
    const geoCapa = new THREE.BoxGeometry(0.2, 0.27, 0.012);
    const lugares = [];
    const fila = [[2.2, 5], [3.0, 7], [3.8, 9], [4.6, 11], [5.3, 9]];
    for (const [r, k] of fila) for (let i = 0; i < k; i++) {
      const a = -1.25 + (2.5 * i) / Math.max(1, k - 1);
      const x = 30.3 + Math.cos(a) * r, z = -14 + Math.sin(a) * r * 1.15;
      if (x > 36.3 || z < -18.7 || z > -9.3) continue;
      if (Math.abs(z + 14) < 0.7 && x < 32.4) continue;
      lugares.push([x, z]);
    }
    for (let i = 0; i < n && i < lugares.length; i++) {
      const [x, z] = lugares[i];
      const g = new THREE.Group();
      for (const s of [-1, 1]) { const perna = new THREE.Mesh(geoPerna, plastico(i % 4 ? '#26324a' : '#1c1c22', 0.8)); perna.position.set(s * 0.09, 0.4, 0); g.add(perna); }
      const corpo = new THREE.Mesh(geoCorpo, matTshirt); corpo.position.y = 1.1; g.add(corpo);
      const ombro = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 8), matVerde); ombro.scale.set(1.15, 0.42, 1); ombro.position.y = 1.41; g.add(ombro);
      const levanta = i % 3 !== 1;
      for (const s of [-1, 1]) {
        const braco = new THREE.Group(); braco.position.set(s * 0.24, 1.36, 0);
        braco.rotation.z = levanta ? s * (Math.PI - 0.42) : s * 0.12;
        const manga = new THREE.Mesh(geoManga, matVerde); manga.position.y = -0.09; braco.add(manga);
        const ante = new THREE.Mesh(geoAntebraco, pele); ante.position.y = -0.38; braco.add(ante);
        const mao = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), pele); mao.position.y = -0.62; braco.add(mao);
        g.add(braco);
      }
      // o cancioneiro com o CD, pendurado ao pescoço pelo fio da UA
      const numero = '0x' + (i + 1).toString(16).padStart(3, '0');
      const capa = new THREE.Mesh(geoCapa, new THREE.MeshStandardMaterial({ map: texCancioneiro(numero), roughness: 0.25 }));
      capa.position.set(0.02, 1.08, 0.245); capa.rotation.set(-0.06, 0, (i % 5 - 2) * 0.04); g.add(capa);
      cordao(g, [-0.07, 1.5, 0.08], [-0.06, 1.215, 0.25]); cordao(g, [0.08, 1.5, 0.08], [0.1, 1.215, 0.25]);
      cordao(g, [-0.07, 1.5, 0.08], [0.08, 1.5, 0.08]);
      const src = fotos[i % Math.max(1, fotos.length)];
      const cara = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaFotoSrc(src, ['#ffffff', '#f5c518', '#c8102e'][i % 3], 128), toneMapped: false }));
      cara.scale.set(0.42, 0.42, 1); cara.position.y = 1.72; g.add(cara);
      if (i % 3 !== 2) {
        const gorro = new THREE.Mesh(geoGorro, plastico('#d01b2c', 0.9)); gorro.position.set(0, 2.02, 0); gorro.rotation.z = 0.25; g.add(gorro);
        const aba = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.04, 6, 16), plastico('#ffffff', 0.95)); aba.rotation.x = Math.PI / 2; aba.position.y = 1.9; g.add(aba);
        const pompom = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), plastico('#ffffff', 0.95)); pompom.position.set(0.07, 2.18, 0); g.add(pompom);
      }
      const esc = 0.9 + ((i * 37) % 13) / 100;
      g.scale.setScalar(esc);
      g.position.set(x, B, z);
      g.rotation.y = Math.atan2(30.3 - x, -14 - z);
      g.userData.fase = i * 0.7;
      festa.add(g);
      aluvioes.push(g);
    }
  })();

  /* ------------------------------------------------------------------
     PISTAS NO CHÃO (as que têm "onde" na história)
     ------------------------------------------------------------------ */
  const geoAnel = new THREE.RingGeometry(0.28, 0.36, 32);
  for (const pista of H.pistas) {
    if (!pista.onde) continue;
    const [x, y, z] = pista.onde;
    const g = din(new THREE.Group());
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaEmoji(pista.icone), depthWrite: false, toneMapped: false }));
    s.scale.set(0.42, 0.42, 1); s.position.y = 0.35; g.add(s);
    const anel = new THREE.Mesh(geoAnel, new THREE.MeshBasicMaterial({ color: '#f5c518', transparent: true, opacity: 0.85, side: THREE.DoubleSide, toneMapped: false }));
    anel.rotation.x = -Math.PI / 2; anel.position.y = 0.012 - y; g.add(anel);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBrilho, color: '#ffcf40', transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    halo.scale.set(0.9, 0.9, 1); halo.position.y = 0.35; g.add(halo);
    g.position.set(x, y + alturaChao(x, z), z);
    g.userData.sprite = s; g.userData.anel = anel; g.userData.halo = halo;
    cena.add(g);
    const i = { tipo: 'pista', pos: { x, z }, raio: 1.7, rotulo: `Examinar: ${pista.nome}`, dados: pista, obj: g, escondido: !!pista.aparece };
    if (pista.aparece) g.visible = false;
    interativos.push(i);
  }

  // Rasto de purpurinas douradas (só se vê no apagão, à luz da lanterna… e depois)
  const purpurinas = (() => {
    const pts = [];
    for (let i = 0; i < 260; i++) {
      const t = Math.random(), x = 23.5 + t * 6.2, z = -14.3 + (Math.random() - 0.5) * 0.9 + Math.sin(t * 9) * 0.15;
      pts.push([x, B + 0.012, z]);
    }
    const p = din(nuvemDeBrilhos(pts, '#ffd86b', 0.07, 0.9));
    p.visible = false;
    return p;
  })();

  // Teclado da porta e quadro elétrico
  interativos.push({ tipo: 'teclado', pos: { x: 29.3, z: -12.6 }, raio: 1.7, rotulo: 'Usar o teclado da porta', dados: null, obj: painelPorta });
  interativos.push({ tipo: 'quadro', pos: { x: 8.9, z: Q.pos[1] }, raio: 1.7, rotulo: 'Abrir o quadro elétrico', dados: null, obj: null });

  /* ------------------------------------------------------------------
     JOGADOR: movimento e colisões
     ------------------------------------------------------------------ */
  const jogador = { x: 0, z: 12.8, yaw: 0, pitch: 0, raio: 0.3 };
  if (H.inicio) { jogador.x = H.inicio[0]; jogador.z = H.inicio[1]; jogador.yaw = H.inicio[2] || 0; }
  const teclas = new Set();

  function colide(x, z) {
    const r = jogador.raio;
    for (const c of colisores) {
      if (c.desligado) continue;
      if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) return true;
    }
    for (const i of interativos) {
      if (i.tipo !== 'personagem' || i.escondido) continue;
      if (Math.hypot(x - i.pos.x, z - i.pos.z) < r + 0.4) return true;
    }
    if (festa.visible) for (const a of aluvioes) if (Math.hypot(x - a.position.x, z - a.position.z) < r + 0.26) return true;
    return false;
  }

  const passo = { dist: 0, fase: 0, mexe: 0 };
  // Touchpad: deslizar com dois dedos anda (impulso que vai abrandando); "andar sozinho" com a tecla X
  const impulso = { f: 0, l: 0, auto: false };
  function mover(dt) {
    if (estado.fase !== 'jogo') { passo.mexe = Math.max(0, passo.mexe - dt * 4); return; }
    const rapido = teclas.has('ShiftLeft') || teclas.has('ShiftRight');
    const vel = (rapido ? 7.4 : 4.6) * dt;
    if (teclas.has('ArrowLeft') || teclas.has('KeyQ')) jogador.yaw += 2.2 * dt;
    if (teclas.has('ArrowRight') || teclas.has('KeyR')) jogador.yaw -= 2.2 * dt;
    if (teclas.has('PageUp')) jogador.pitch = Math.min(1.3, jogador.pitch + 1.2 * dt);
    if (teclas.has('PageDown')) jogador.pitch = Math.max(-1.3, jogador.pitch - 1.2 * dt);
    impulso.f *= Math.exp(-dt * 5); impulso.l *= Math.exp(-dt * 5);
    if (Math.abs(impulso.f) < 0.02) impulso.f = 0; if (Math.abs(impulso.l) < 0.02) impulso.l = 0;
    let f = Math.max(-1, Math.min(1, impulso.f)), l = Math.max(-1, Math.min(1, impulso.l));
    if (impulso.auto) f = 1;
    if (teclas.has('KeyW') || teclas.has('ArrowUp')) f = 1;
    if (teclas.has('KeyS') || teclas.has('ArrowDown')) { f = -1; if (impulso.auto) { impulso.auto = false; atualizarHud(); } }
    if (teclas.has('KeyA')) l = -1;
    if (teclas.has('KeyD')) l = 1;
    if (!f && !l) { passo.mexe = Math.max(0, passo.mexe - dt * 4); return; }
    const n = Math.hypot(f, l); f /= n; l /= n;
    const sin = Math.sin(jogador.yaw), cos = Math.cos(jogador.yaw);
    const dx = (-sin * f + cos * l) * vel, dz = (-cos * f - sin * l) * vel;
    const x0 = jogador.x, z0 = jogador.z;
    if (!colide(jogador.x + dx, jogador.z)) jogador.x += dx;
    if (!colide(jogador.x, jogador.z + dz)) jogador.z += dz;
    if (impulso.auto && Math.hypot(jogador.x - x0, jogador.z - z0) < vel * 0.15) { impulso.auto = false; atualizarHud(); }   // bateu numa parede: pára
    const andou = Math.hypot(jogador.x - x0, jogador.z - z0);
    passo.mexe = Math.min(1, passo.mexe + dt * 5);
    passo.fase += andou * (rapido ? 2.6 : 3.1);
    passo.dist += andou;
    if (passo.dist > (rapido ? 0.78 : 0.62)) { passo.dist = 0; tocarPasso(rapido); }
  }

  /* ------------------------------------------------------------------
     RATO (pointer lock)
     ------------------------------------------------------------------ */
  const canvas = renderer.domElement;
  // Sensibilidade do rato/touchpad (ajustável na pausa e no início)
  const rato = { sens: 1, arrasto: null };
  try { rato.sens = parseFloat(localStorage.getItem('deti-sens')) || 1; } catch (e) { /* ok */ }
  const prenderRato = () => { if (canvas.requestPointerLock) try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* ok */ } };
  canvas.addEventListener('click', () => {
    if (estado.fase !== 'jogo') return;
    if (document.pointerLockElement === canvas) interagir();   // com o cursor preso, um clique (ou toque no touchpad) = E
    else prenderRato();
  });
  const olhar = (dx, dy) => {
    const k = 0.0022 * rato.sens;
    jogador.yaw -= dx * k;
    jogador.pitch = Math.max(-1.3, Math.min(1.3, jogador.pitch - dy * k));
  };
  document.addEventListener('mousemove', (e) => {
    if (estado.fase !== 'jogo') return;
    if (document.pointerLockElement === canvas) return olhar(e.movementX, e.movementY);
    // sem cursor preso (alguns browsers/portáteis): arrastar com o botão carregado também roda a câmara
    if (rato.arrasto && (e.buttons & 1)) { olhar(e.clientX - rato.arrasto.x, e.clientY - rato.arrasto.y); rato.arrasto = { x: e.clientX, y: e.clientY }; }
  });
  canvas.addEventListener('mousedown', (e) => { if (estado.fase === 'jogo' && document.pointerLockElement !== canvas) rato.arrasto = { x: e.clientX, y: e.clientY }; });
  document.addEventListener('mouseup', () => { rato.arrasto = null; });
  // dois dedos no touchpad (ou a roda do rato): para cima/baixo anda, para os lados dá um passo ao lado
  window.addEventListener('wheel', (e) => {
    if (estado.fase !== 'jogo') return;
    e.preventDefault();
    const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
    impulso.f = Math.max(-1.6, Math.min(1.6, impulso.f - e.deltaY * k * 0.012));
    impulso.l = Math.max(-1.2, Math.min(1.2, impulso.l + e.deltaX * k * 0.012));
  }, { passive: false });
  function mudarSensibilidade(v) {
    rato.sens = Math.max(0.3, Math.min(3, v));
    try { localStorage.setItem('deti-sens', rato.sens); } catch (e) { /* ok */ }
    document.querySelectorAll('.sens-valor').forEach((el) => { el.textContent = rato.sens.toFixed(1) + '×'; });
    document.querySelectorAll('input.sens').forEach((el) => { el.value = rato.sens; });
  }
  document.querySelectorAll('input.sens').forEach((el) => el.addEventListener('input', () => mudarSensibilidade(parseFloat(el.value))));
  mudarSensibilidade(rato.sens);
  let soltoPorMim = false;
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement && estado.fase === 'jogo' && !soltoPorMim) abrirEcra('pausa');
    soltoPorMim = false;
  });
  const soltarRato = () => { if (document.pointerLockElement) { soltoPorMim = true; document.exitPointerLock(); } };

  /* ------------------------------------------------------------------
     SOM: chuva, passos, o "clac" do apagão (gerados no momento, sem ficheiros)
     ------------------------------------------------------------------ */
  const som = { ctx: null, mestre: null, mudo: false };
  // Volume da música e dos efeitos (0 a 1), ajustável no início e na pausa; fica guardado no browser
  const volume = { musica: 0.5, efeitos: 1 };
  try {
    const vm = parseFloat(localStorage.getItem('deti-vol-musica')), ve = parseFloat(localStorage.getItem('deti-vol-efeitos'));
    if (!isNaN(vm)) volume.musica = vm; if (!isNaN(ve)) volume.efeitos = ve;
  } catch (e) { /* ok */ }
  function iniciarAudio() {
    if (som.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      const ctx = new AC(); som.ctx = ctx;
      som.mestre = ctx.createGain(); som.mestre.gain.value = som.mudo ? 0 : volume.efeitos; som.mestre.connect(ctx.destination);
      const N = ctx.sampleRate * 2, buf = ctx.createBuffer(1, N, ctx.sampleRate), d = buf.getChannelData(0);
      let ult = 0;
      for (let i = 0; i < N; i++) { const w = Math.random() * 2 - 1; ult = (ult + 0.02 * w) / 1.02; d[i] = ult * 3.5 + w * 0.08; }
      const chuva = ctx.createBufferSource(); chuva.buffer = buf; chuva.loop = true;
      const fc = ctx.createBiquadFilter(); fc.type = 'lowpass'; fc.frequency.value = 1600;
      som.chuva = ctx.createGain(); som.chuva.gain.value = 0.11;
      chuva.connect(fc).connect(som.chuva).connect(som.mestre); chuva.start();
      const M = Math.floor(ctx.sampleRate * 0.18), b2 = ctx.createBuffer(1, M, ctx.sampleRate), d2 = b2.getChannelData(0);
      for (let i = 0; i < M; i++) d2[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / M, 3);
      som.passo = b2;
    } catch (e) { som.ctx = null; }
  }
  function tocarPasso(rapido) {
    if (!som.ctx || !som.passo) return;
    const ctx = som.ctx, s = ctx.createBufferSource(); s.buffer = som.passo; s.playbackRate.value = 0.75 + Math.random() * 0.3;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700 + Math.random() * 400; f.Q.value = 1.1;
    const g = ctx.createGain(); g.gain.value = rapido ? 0.5 : 0.36;
    s.connect(f).connect(g).connect(som.mestre); s.start();
  }
  function somTom(freq, dur, tipo = 'sine', vol = 0.2, deslize = 0) {
    if (!som.ctx) return;
    const ctx = som.ctx, o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = tipo; o.frequency.setValueAtTime(freq, t); if (deslize) o.frequency.exponentialRampToValueAtTime(freq * deslize, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(som.mestre); o.start(t); o.stop(t + dur + 0.05);
  }
  const somBaque = () => { somTom(70, 1.4, 'sine', 0.6, 0.5); somTom(140, 0.25, 'square', 0.12, 0.4); };
  const somClique = () => somTom(1800, 0.04, 'square', 0.08);
  const somAcerto = () => { somTom(660, 0.18, 'sine', 0.2); setTimeout(() => somTom(990, 0.3, 'sine', 0.2), 120); };
  const somErro = () => somTom(150, 0.45, 'sawtooth', 0.14, 0.7);

  /* ------------------------------------------------------------------
     HUD
     ------------------------------------------------------------------ */
  function toast(txt, mau = false) {
    const d = document.createElement('div');
    d.className = 'toast' + (mau ? ' mau' : '');
    d.textContent = txt;
    $('toasts').appendChild(d);
    setTimeout(() => d.remove(), 3700);
  }
  let horaAtual = '';
  function atualizarHud() {
    $('cont-pistas').textContent = `🔎 ${estado.pistas.length}/${H.pistas.length}`;
    $('cont-flexoes').textContent = `💪 F${Math.max(0, estado.flexoes - 1)}`;
    $('cont-flexoes').style.opacity = estado.flexoes ? 1 : 0.45;
    $('cont-som').textContent = som.mudo ? '🔇' : '🔊';
    $('cont-lanterna').classList.toggle('escondido', !estado.flags.has('apagao'));
    $('cont-lanterna').style.opacity = estado.lanterna ? 1 : 0.45;
    $('objetivo-texto').textContent = H.objetivo ? H.objetivo(api)
      : (portaAberta ? H.objetivos.entrar : estado.flags.has('autorizado') ? H.objetivos.codigo : H.objetivos.investigar);
    const hora = H.hora ? H.hora(api) : '';
    $('hora').textContent = hora ? '🕚 ' + hora : '';
    if (hora && hora !== horaAtual) { horaAtual = hora; relogios.forEach((m) => desenharRelogio(m, hora)); }
  }

  // Cartões dos atos
  const filaCapitulos = []; let capituloAtivo = false;
  function mostrarCapitulo(c) { if (!c) return; filaCapitulos.push(c); if (!capituloAtivo) proximoCapitulo(); }
  function proximoCapitulo() {
    const c = filaCapitulos.shift();
    if (!c) { capituloAtivo = false; return; }
    capituloAtivo = true;
    $('cap-ato').textContent = c.ato || '';
    $('cap-titulo').textContent = c.titulo || '';
    $('cap-hora').textContent = c.hora ? '🕚 ' + c.hora : '';
    $('cap-texto').textContent = c.texto || '';
    const el = $('capitulo');
    el.classList.remove('escondido', 'sai', 'entra'); void el.offsetWidth; el.classList.add('entra');
    setTimeout(() => { el.classList.add('sai'); setTimeout(() => { el.classList.add('escondido'); proximoCapitulo(); }, 900); }, 4300);
  }
  aoGanharFlag.push((f) => { if (H.atos && H.atos[f]) mostrarCapitulo(H.atos[f]); atualizarHud(); });

  function ganharPista(id) {
    if (!id || estado.pistas.includes(id)) return;
    const p = H.pistas.find((q) => q.id === id);
    if (!p) return;
    estado.pistas.push(id);
    toast(`${p.icone} Nova pista: ${p.nome}`);
    somTom(880, 0.12, 'triangle', 0.12); setTimeout(() => somTom(1320, 0.2, 'triangle', 0.1), 90);
    const i = interativos.find((q) => q.tipo === 'pista' && q.dados.id === id);
    if (i) { cena.remove(i.obj); interativos.splice(interativos.indexOf(i), 1); }
    atualizarHud();
  }

  /* ------------------------------------------------------------------
     MÚSICA (as músicas de cada Trajado, na pasta musicas/)
     ------------------------------------------------------------------ */
  const musica = { audio: new Audio(), mudo: false };
  function aplicarVolume() {
    volume.musica = Math.max(0, Math.min(1, volume.musica)); volume.efeitos = Math.max(0, Math.min(1, volume.efeitos));
    musica.audio.volume = 0.32 * volume.musica;
    if (som.mestre) som.mestre.gain.value = som.mudo ? 0 : volume.efeitos;
    try { localStorage.setItem('deti-vol-musica', volume.musica); localStorage.setItem('deti-vol-efeitos', volume.efeitos); } catch (e) { /* ok */ }
    document.querySelectorAll('input.vol-musica').forEach((el) => { el.value = volume.musica; });
    document.querySelectorAll('input.vol-efeitos').forEach((el) => { el.value = volume.efeitos; });
    document.querySelectorAll('.vol-musica-valor').forEach((el) => { el.textContent = Math.round(volume.musica * 100) + '%'; });
    document.querySelectorAll('.vol-efeitos-valor').forEach((el) => { el.textContent = Math.round(volume.efeitos * 100) + '%'; });
  }
  document.querySelectorAll('input.vol-musica').forEach((el) => el.addEventListener('input', () => { volume.musica = parseFloat(el.value); aplicarVolume(); }));
  document.querySelectorAll('input.vol-efeitos').forEach((el) => el.addEventListener('input', () => { volume.efeitos = parseFloat(el.value); aplicarVolume(); }));
  aplicarVolume();
  musica.audio.loop = true;
  function tocar(chave) {
    if (!chave || som.mudo) return;
    const src = `musicas/${chave}.mp3`;
    if (!musica.audio.src.endsWith(src.slice(2))) musica.audio.src = src;
    musica.audio.play().catch(() => {});
  }
  const pararMusica = () => musica.audio.pause();

  /* ------------------------------------------------------------------
     ECRÃS
     ------------------------------------------------------------------ */
  const ECRAS = ['intro', 'pausa', 'caderno', 'acusacao', 'teclado', 'final', 'quadro', 'guia'];
  function abrirEcra(id) {
    impulso.auto = false; impulso.f = impulso.l = 0;
    ECRAS.forEach((e) => $(e).classList.toggle('escondido', e !== id));
    estado.fase = id === 'final' ? 'final' : 'ecra';
    soltarRato();
  }
  function voltarAoJogo() {
    ECRAS.forEach((e) => $(e).classList.add('escondido'));
    $('dialogo').classList.add('escondido');
    estado.fase = 'jogo';
    $('hud').classList.remove('escondido');
    prenderRato();
  }

  // Intro
  $('intro-titulo').textContent = H.intro.titulo;
  $('intro-sub').textContent = H.intro.subtitulo;
  $('intro-texto').innerHTML = H.intro.texto.map((p) => `<p>${p}</p>`).join('');
  if (matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches) $('aviso-telemovel').classList.remove('escondido');
  $('botao-comecar').addEventListener('click', () => {
    iniciarAudio();
    estado.inicio = performance.now(); atualizarHud(); voltarAoJogo();
    if (H.atos && H.atos.inicio) setTimeout(() => mostrarCapitulo(H.atos.inicio), 300);
  });
  $('botao-continuar').addEventListener('click', voltarAoJogo);

  // Caderno
  function abrirCaderno() {
    $('caderno-sub').textContent = `${estado.pistas.length} de ${H.pistas.length} pistas encontradas`;
    $('caderno-lista').innerHTML = estado.pistas.length
      ? estado.pistas.map((id) => H.pistas.find((p) => p.id === id))
        .map((p) => `<div class="pista"><div class="ico">${p.icone}</div><div><b>${p.nome}</b><small>${preencher(p.descricao)}</small></div></div>`).join('')
      : '<p class="vazio">Ainda não encontraste nada. Fala com os Trajados e procura objetos marcados com um anel dourado.</p>';
    abrirEcra('caderno');
  }
  $('botao-fechar-caderno').addEventListener('click', voltarAoJogo);

  /* ------------------------------------------------------------------
     DIÁLOGOS
     Cada personagem tem um "dialogo" com nós: { texto, opcoes:[...] }.
     Uma opção pode ter: ir (nó seguinte; '_entrada' volta ao início),
     requer / requerFlag (só aparece se...), semPista / semFlag (esconde
     se...), ganha (pista), flag, acao ('deduzir').
     ------------------------------------------------------------------ */
  let falaAtual = null;
  const entradaDe = (p) => (estado.flags.has('final') && p.dialogo.festa ? 'festa' : p.entrada ? p.entrada(api) : 'inicio');
  let escrita = null;
  function escreverFala(txt) {
    const el = $('dialogo-fala');
    if (escrita) cancelAnimationFrame(escrita.raf);
    if (window.__DETI_RAPIDO) { el.textContent = txt; escrita = null; return; }
    const t0 = performance.now();
    escrita = { txt, raf: 0 };
    const passoEscrita = () => {
      const n = Math.min(txt.length, Math.floor((performance.now() - t0) / 1000 * 170));
      el.textContent = txt.slice(0, n);
      if (n < txt.length) escrita.raf = requestAnimationFrame(passoEscrita); else escrita = null;
    };
    passoEscrita();
  }
  const acabarEscrita = () => { if (escrita) { cancelAnimationFrame(escrita.raf); $('dialogo-fala').textContent = escrita.txt; escrita = null; return true; } return false; };
  $('dialogo-fala').addEventListener('click', acabarEscrita);

  function abrirDialogo(p, noId, novaConversa = false) {
    if (noId === '_entrada') noId = entradaDe(p);
    const no = p.dialogo[noId];
    if (!no) return fecharDialogo();
    const entrada = !novaConversa && falaAtual && falaAtual.p.id === p.id ? falaAtual.entrada : noId;
    falaAtual = { p, noId, entrada };
    estado.fase = 'dialogo';
    impulso.auto = false; impulso.f = impulso.l = 0;
    soltarRato();
    if (no.ganha) ganharPista(no.ganha);
    if (no.flag) darFlag(no.flag);
    $('dialogo-foto').src = FOTOS[p.foto] || '';
    $('dialogo-nome').textContent = p.nome;
    escreverFala(preencher(typeof no.texto === 'function' ? no.texto(api) : no.texto));
    const ops = (no.opcoes || []).filter((o) =>
      (!o.requer || [].concat(o.requer).every(api.temPista)) &&
      (!o.requerFlag || api.temFlag(o.requerFlag)) &&
      (!o.semPista || !api.temPista(o.semPista)) &&
      (!o.semFlag || !api.temFlag(o.semFlag)));
    if ((p.reacoes || p.semReacao) && estado.pistas.length && noId === entrada && !estado.flags.has('final'))
      ops.push({ texto: '📓 Mostrar uma pista do caderno…', mostrar: true });
    ops.push({ texto: no.sair || 'Até já.', sair: true });
    desenharOpcoes(ops);
    $('dialogo').classList.remove('escondido');
    tocar(p.musica);
  }
  function desenharOpcoes(ops) {
    const caixaOps = $('dialogo-opcoes');
    caixaOps.innerHTML = '';
    ops.forEach((o, i) => {
      const b = document.createElement('button');
      b.textContent = `${i + 1}. ${o.texto}`;
      if (o.sair) b.className = 'sair';
      if (o.mostrar) b.className = 'mostrar';
      b.addEventListener('click', () => escolher(o));
      caixaOps.appendChild(b);
    });
  }
  function escolher(o) {
    acabarEscrita();
    if (o.ganha) ganharPista(o.ganha);
    if (o.flag) darFlag(o.flag);
    if (o.mostrar) return mostrarPistas(falaAtual.p);
    if (o.acao === 'deduzir' || o.acao === 'acusar') { fecharDialogo(false); return abrirDeducao(); }
    if (o.sair || !o.ir) return fecharDialogo();
    abrirDialogo(falaAtual.p, o.ir === '_entrada' ? falaAtual.entrada : o.ir);
  }
  // Mostrar uma pista do caderno a um Trajado
  function mostrarPistas(p) {
    acabarEscrita();
    $('dialogo-fala').textContent = `Que pista queres mostrar a ${p.nome.split(' ').slice(0, 2).join(' ')}?`;
    const caixaOps = $('dialogo-opcoes');
    caixaOps.innerHTML = '';
    const grelha = document.createElement('div'); grelha.className = 'grelha-pistas';
    estado.pistas.forEach((id) => {
      const q = H.pistas.find((x) => x.id === id);
      const b = document.createElement('button');
      b.className = 'chip' + (estado.mostradas.has(p.id + ':' + id) ? ' vista' : '');
      b.innerHTML = `<span>${q.icone}</span>${q.nome}`;
      b.addEventListener('click', () => reagir(p, id));
      grelha.appendChild(b);
    });
    caixaOps.appendChild(grelha);
    const voltar = document.createElement('button'); voltar.className = 'sair'; voltar.textContent = '← Voltar à conversa';
    voltar.addEventListener('click', () => abrirDialogo(p, falaAtual.entrada));
    caixaOps.appendChild(voltar);
  }
  function reagir(p, id) {
    estado.mostradas.add(p.id + ':' + id);
    const r = p.reacoes && p.reacoes[id];
    const no = typeof r === 'string' ? { texto: r } : r ? { ...r } : { texto: p.semReacao || 'Hmm… não sei nada sobre isso.' };
    no.opcoes = [{ texto: '📓 Mostrar outra pista…', mostrar: true }, { texto: 'Voltar à conversa.', ir: '_entrada' }];
    const p2 = { ...p, dialogo: { ...p.dialogo, _r: no } };
    abrirDialogo(p2, '_r');
  }
  function fecharDialogo(voltar = true) {
    acabarEscrita();
    falaAtual = null;
    $('dialogo').classList.add('escondido');
    pararMusica();
    if (voltar) voltarAoJogo();
  }

  /* ------------------------------------------------------------------
     DEDUÇÃO (Ato IV): quatro perguntas, cada uma com a sua prova
     ------------------------------------------------------------------ */
  const DED = H.deducao;
  const juiz = () => H.personagens.find((p) => p.id === ((DED && DED.juiz) || 'roldao'));
  function abrirDeducao() {
    if (!DED) return voltarAoJogo();
    if (estado.deducao.passo >= DED.perguntas.length) { darFlag('autorizado'); return voltarAoJogo(); }
    desenharDeducao();
    abrirEcra('acusacao');
  }
  function desenharDeducao(msg, tipo = '') {
    const d = estado.deducao, q = DED.perguntas[d.passo];
    $('ded-progresso').innerHTML = DED.perguntas.map((x, i) => `<span class="${i < d.passo ? 'feito' : i === d.passo ? 'atual' : ''}"></span>`).join('');
    $('ded-passo').textContent = `Pergunta ${d.passo + 1} de ${DED.perguntas.length}`;
    $('ded-titulo').textContent = q.titulo;
    $('ded-sub').textContent = d.aProva ? 'Agora mostra a prova: escolhe uma pista do caderno.' : (q.tipo === 'suspeitos' ? 'Escolhe o culpado.' : 'Escolhe a resposta certa.');
    $('ded-foto').src = FOTOS[juiz().foto] || '';
    const fala = msg || (d.aProva ? q.pedeProva : d.passo === 0
      ? 'Muito bem, Aluvião. Quatro perguntas, quatro provas. Cada resposta errada… já sabes.' : 'Próxima pergunta.');
    $('ded-fala').textContent = preencher(fala);
    $('ded-fala-caixa').className = 'fala-juiz ' + tipo;
    const lista = $('lista-suspeitos');
    lista.innerHTML = '';
    lista.className = d.aProva ? 'provas' : q.tipo === 'suspeitos' ? 'suspeitos' : 'respostas';
    if (d.aProva) {
      estado.pistas.forEach((id) => {
        const p = H.pistas.find((x) => x.id === id);
        const b = document.createElement('button'); b.className = 'prova';
        b.innerHTML = `<span class="ico">${p.icone}</span><span><b>${p.nome}</b></span>`;
        b.title = preencher(p.descricao);
        b.addEventListener('click', () => apresentarProva(id));
        lista.appendChild(b);
      });
    } else if (q.tipo === 'suspeitos') {
      for (const s of H.suspeitos) {
        const b = document.createElement('button'); b.className = 'suspeito';
        b.innerHTML = `<img src="${FOTOS[s.foto] || ''}" alt="">${s.nome}`;
        b.addEventListener('click', () => responder(s.id));
        lista.appendChild(b);
      }
    } else {
      for (const o of q.opcoes) {
        const b = document.createElement('button'); b.className = 'resposta';
        b.innerHTML = `<span class="ico">${o.icone || '•'}</span>${o.texto}`;
        b.addEventListener('click', () => responder(o.id));
        lista.appendChild(b);
      }
    }
  }
  function errarDeducao(texto) {
    estado.flexoes += 1;
    atualizarHud(); somErro();
    toast(`💪 Errado! Ficas a dever F${estado.flexoes - 1}`, true);
    desenharDeducao(preencher(texto) + '\n\n' + preencher(DED.errado), 'mau');
    const c = $('acusacao').querySelector('.cartao'); c.classList.remove('abanar'); void c.offsetWidth; c.classList.add('abanar');
  }
  function responder(id) {
    const q = DED.perguntas[estado.deducao.passo];
    if (id !== q.certa) {
      const ref = q.tipo === 'suspeitos' ? (H.suspeitos.find((s) => s.id === id) || {}).refutacao : (q.opcoes.find((o) => o.id === id) || {}).refutacao;
      return errarDeducao(ref || 'Não, Aluvião.');
    }
    somClique();
    estado.deducao.aProva = true;
    desenharDeducao(q.pedeProva, 'pergunta');
  }
  function apresentarProva(id) {
    const q = DED.perguntas[estado.deducao.passo];
    if (!q.provas.includes(id)) return errarDeducao(q.provaErrada);
    somAcerto();
    estado.deducao.aProva = false;
    estado.deducao.passo += 1;
    if (estado.deducao.passo >= DED.perguntas.length) return concluirDeducao(q.certo);
    desenharDeducao(q.certo + '\n\nPróxima pergunta.', 'bom');
  }
  function concluirDeducao(textoCerto) {
    $('ded-progresso').innerHTML = DED.perguntas.map(() => '<span class="feito"></span>').join('');
    $('ded-passo').textContent = 'Dedução completa';
    $('ded-titulo').textContent = 'Caso (quase) resolvido';
    $('ded-sub').textContent = '';
    $('ded-fala').textContent = preencher(textoCerto + '\n\n' + DED.fim);
    $('ded-fala-caixa').className = 'fala-juiz bom';
    const lista = $('lista-suspeitos'); lista.innerHTML = ''; lista.className = '';
    darFlag('autorizado'); toast('⚖️ Dedução aceite pelo Mestre de Curso!');
    const b = document.createElement('button'); b.className = 'botao'; b.textContent = '🔓 Ir à Sala dos Servidores';
    b.addEventListener('click', () => abrirGuia());
    lista.appendChild(b);
  }
  $('botao-cancelar-acusacao').addEventListener('click', voltarAoJogo);

  /* ------------------------------------------------------------------
     QUADRO ELÉTRICO (Ato III)
     ------------------------------------------------------------------ */
  const quadro = { ligados: {} };
  (Q.disjuntores || []).forEach((d) => { quadro.ligados[d.id] = true; });
  const consumo = () => (Q.disjuntores || []).reduce((s, d) => s + (quadro.ligados[d.id] ? d.watts : 0), 0);
  function abrirQuadro() {
    if (!estado.flags.has('apagao')) return toast('🔌 Está tudo a funcionar. Melhor não mexer no quadro.');
    desenharQuadro(estado.flags.has('luzReposta') ? Q.semLuz : Q.ajuda);
    abrirEcra('quadro');
  }
  function desenharQuadro(msg = '', mau = false) {
    const reposto = estado.flags.has('luzReposta');
    $('quadro-titulo').textContent = Q.titulo || 'Quadro elétrico';
    const total = consumo();
    const linhas = [`<button class="disj geral ${reposto ? 'on' : ''}" data-id="geral"><span class="alav"></span><b>GERAL</b><small>${reposto ? 'ligado' : 'desligado'}</small></button>`];
    for (const d of Q.disjuntores) {
      const on = quadro.ligados[d.id];
      linhas.push(`<button class="disj ${on ? 'on' : ''}" data-id="${d.id}"><span class="alav"></span><b>${d.nome}</b><small class="${d.watts > 5000 ? 'alto' : ''}">${on ? d.watts + ' W' : 'desligado'}</small></button>`);
    }
    $('quadro-lista').innerHTML = linhas.join('');
    $('quadro-total').innerHTML = `Consumo: <b class="${total > Q.limite ? 'alto' : ''}">${total} W</b> · limite do GERAL: ${Q.limite} W`;
    $('quadro-msg').textContent = preencher(msg, { total, limite: Q.limite });
    $('quadro-msg').className = mau ? 'mau' : '';
    $('quadro-lista').querySelectorAll('.disj').forEach((b) => b.addEventListener('click', () => mexerDisjuntor(b.dataset.id)));
  }
  function mexerDisjuntor(id) {
    if (estado.flags.has('luzReposta') || estado.flags.has('luzRepostaPendente')) return;
    somClique();
    if (id !== 'geral') { quadro.ligados[id] = !quadro.ligados[id]; return desenharQuadro(); }
    if (consumo() > Q.limite) { somBaque(); return desenharQuadro(Q.disparou, true); }
    for (const d of Q.disjuntores) if (!d.culpado) quadro.ligados[d.id] = true;
    darFlag('luzRepostaPendente');
    desenharQuadro(Q.reposto);
    setTimeout(() => { voltarAoJogo(); reporLuz(); }, 1300);
  }
  $('botao-fechar-quadro').addEventListener('click', voltarAoJogo);

  /* ------------------------------------------------------------------
     APAGÃO E LUZ
     ------------------------------------------------------------------ */
  function aplicarLuzSala(s, ligada) {
    for (const l of luzesSala) if (l.sala === s) l.luz.intensity = ligada ? l.base : 0;
    for (const l of lampadas) if (l.sala === s) l.material.color.copy(ligada ? l.cor : new THREE.Color('#2a2b2e'));
    for (const c of chaos) if (c.sala === s) c.material.lightMapIntensity = ligada ? c.base : 0;
  }
  function apagar() {
    if (estado.flags.has('apagao')) return;
    somBaque();
    for (const s of SALAS) aplicarLuzSala(s, false);
    halos.visible = false; luzesNatal.p.visible = false; luzArvore.intensity = 0;
    hemi.intensity = 0.05; ambiente.intensity = 0.015;
    emergencia.forEach((e) => { e.luz.intensity = 0.6; e.caixa.material.color.set(e.cor); });
    tv.ruido();
    ledQuadro.material.color.set('#ff2030');
    estado.lanterna = true; lanterna.intensity = 2.4;
    purpurinas.visible = true;
    for (const i of interativos) if (i.tipo === 'pista' && i.dados.aparece === 'apagao') { i.escondido = false; i.obj.visible = true; }
    toast((H.apagao && H.apagao.aviso) || '⚡ Foi-se a luz!', true);
    darFlag('apagao');
  }
  function reporLuz() {
    ganharPista('sobrecarga');
    ledQuadro.material.color.set('#2bff6a');
    tv.normal();
    emergencia.forEach((e) => { e.luz.intensity = 0; e.caixa.material.color.set('#333'); });
    const ordem = SALAS.filter((s) => s.circuito !== 'servidores');
    ordem.forEach((s, k) => setTimeout(() => { aplicarLuzSala(s, true); somClique(); }, 160 + k * 140));
    setTimeout(() => {
      halos.visible = true; luzesNatal.p.visible = true; luzArvore.intensity = 0.55;
      hemi.intensity = 0.5; ambiente.intensity = 0.1;
      estado.lanterna = false; lanterna.intensity = 0;
      darFlag('luzReposta');
    }, 160 + ordem.length * 140);
  }

  /* ------------------------------------------------------------------
     TECLADO DA PORTA DOS SERVIDORES
     ------------------------------------------------------------------ */
  let codigo = '';
  const visor = $('visor');
  const teclasBox = $('teclas');
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'].forEach((k) => {
    const b = document.createElement('button');
    b.textContent = k;
    if (k === 'OK') b.className = 'ok';
    if (k === '⌫') b.className = 'apaga';
    b.addEventListener('click', () => carregarTecla(k));
    teclasBox.appendChild(b);
  });
  function carregarTecla(k) {
    visor.classList.remove('erro');
    if (k === '⌫') codigo = codigo.slice(0, -1);
    else if (k === 'OK') return verificarCodigo();
    else if (codigo.length < 8) codigo += k;
    somTom(1200, 0.05, 'square', 0.05);
    visor.textContent = codigo.replace(/./g, '•');
  }
  function abrirTeclado() {
    if (portaAberta) return;
    if (!estado.flags.has('autorizado')) {
      const p = H.personagens.find((q) => q.id === H.porta.guarda);
      return abrirDialogo({ ...p, reacoes: null, semReacao: null, dialogo: { _b: { texto: H.porta.bloqueada, opcoes: [] } } }, '_b', true);
    }
    codigo = ''; visor.textContent = '';
    $('dica-teclado').textContent = estado.tentativasCodigo ? preencher(H.porta.dicas[Math.min(estado.tentativasCodigo, H.porta.dicas.length) - 1]) : '';
    abrirEcra('teclado');
  }
  function verificarCodigo() {
    if (sha256(H.porta.sal + codigo) === H.porta.hash) {
      portaAberta = true;
      darFlag('portaAberta');
      SALAS.filter((s) => s.circuito === 'servidores').forEach((s) => aplicarLuzSala(s, false));
      ledPorta.material.color.set('#2bff6a');
      const c = colisores.find((q) => q.mesh === porta);
      if (c) c.desligado = true;
      somAcerto();
      toast('🔓 A porta da Sala dos Servidores abriu-se!');
      atualizarHud();
      return voltarAoJogo();
    }
    estado.tentativasCodigo += 1;
    somErro();
    visor.classList.add('erro');
    visor.textContent = 'ERRO';
    codigo = '';
    $('dica-teclado').textContent = preencher(H.porta.dicas[Math.min(estado.tentativasCodigo, H.porta.dicas.length) - 1]);
  }
  $('botao-fechar-teclado').addEventListener('click', voltarAoJogo);

  // «O último enigma»: explica o git log a quem nunca o usou
  function abrirGuia() {
    const G = H.porta.guia;
    if (!G) return voltarAoJogo();
    $('guia-titulo').textContent = G.titulo;
    $('guia-intro').innerHTML = preencher(G.intro);
    $('guia-caminhos').innerHTML = G.caminhos.map((c) =>
      `<div class="caminho"><h3>${c.titulo}</h3><ol>${c.passos.map((p) => `<li>${preencher(p)}</li>`).join('')}</ol></div>`).join('');
    $('guia-nota').innerHTML = preencher(G.nota || '');
    abrirEcra('guia');
  }
  $('botao-guia-teclado').addEventListener('click', abrirGuia);
  $('botao-fechar-guia').addEventListener('click', voltarAoJogo);

  // SHA-256 em JavaScript puro (funciona mesmo a abrir o ficheiro diretamente)
  function sha256(msg) {
    const K = [], Hh = [];
    for (let n = 2, c = 0; c < 64; n++) {
      let primo = true;
      for (let d = 2; d * d <= n; d++) if (n % d === 0) { primo = false; break; }
      if (!primo) continue;
      const frac = (v) => ((v - Math.floor(v)) * 4294967296) | 0;
      if (c < 8) Hh[c] = frac(Math.pow(n, 1 / 2));
      K[c++] = frac(Math.pow(n, 1 / 3));
    }
    const bytes = new TextEncoder().encode(msg), l = bytes.length;
    const buf = new Uint8Array(((l + 9 + 63) >> 6) << 6);
    buf.set(bytes); buf[l] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(buf.length - 4, l * 8);
    const W = new Int32Array(64), rot = (x, k) => (x >>> k) | (x << (32 - k));
    for (let i = 0; i < buf.length; i += 64) {
      for (let t = 0; t < 16; t++) W[t] = dv.getInt32(i + t * 4);
      for (let t = 16; t < 64; t++) {
        const s0 = rot(W[t - 15], 7) ^ rot(W[t - 15], 18) ^ (W[t - 15] >>> 3);
        const s1 = rot(W[t - 2], 17) ^ rot(W[t - 2], 19) ^ (W[t - 2] >>> 10);
        W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g, h] = Hh;
      for (let t = 0; t < 64; t++) {
        const t1 = (h + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[t] + W[t]) | 0;
        const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      [a, b, c, d, e, f, g, h].forEach((v, k) => { Hh[k] = (Hh[k] + v) | 0; });
    }
    return Hh.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }

  /* ------------------------------------------------------------------
     A SURPRESA E O FINAL
     ------------------------------------------------------------------ */
  let surpresaComecou = false, tFesta = -1;
  const camaraAlvo = { ativo: false, yaw: 0, pitch: 0 };
  function comecarSurpresa() {
    surpresaComecou = true;
    estado.fase = 'cena';
    soltarRato();
    $('aviso-interagir').classList.add('escondido');
    pararMusica();
    jogador.x = Math.max(jogador.x, 30.7); jogador.z = -14;
    Object.assign(camaraAlvo, { ativo: true, yaw: -Math.PI / 2, pitch: -0.04 });
    const sus = $('surpresa');
    sus.textContent = '«Agora!»'; sus.className = 'sussurro';
    setTimeout(() => {
      festa.visible = true; tFesta = 0;
      luzFesta.intensity = 1.7; luzTaca.intensity = 1.4;
      const pf = H.personagens.find((p) => p.aparece === 'final');
      if (pf) { pf._interativo.obj.visible = true; pf._interativo.escondido = false; }
      for (const p of H.personagens) {
        if (!p.posFinal || !p._interativo) continue;
        const [x, z] = p.posFinal;
        p._interativo.obj.position.set(x, alturaChao(x, z), z); p._interativo.obj.userData.chao = alturaChao(x, z);
        p._interativo.pos = { x, z };
      }
      darFlag('final');
      sus.textContent = (H.final && H.final.surpresa) || '🎉 SURPRESA!'; sus.className = 'grito';
      somAcerto(); confetis(); tocar(H.final.musica);
    }, 1600);
    setTimeout(() => { sus.className = 'escondido'; camaraAlvo.ativo = false; mostrarFinal(); }, 7600);
  }
  function mostrarFinal() {
    const F = H.final;
    const seg = Math.round((performance.now() - estado.inicio) / 1000);
    $('final-titulo').textContent = F.titulo;
    $('final-sub').textContent = F.subtitulo;
    $('final-foto').src = FOTOS[F.foto] || '';
    $('final-texto').innerHTML = F.texto.map((p) => `<p>${preencher(p)}</p>`).join('');
    $('final-stats').innerHTML = [
      [`${Math.floor(seg / 60)}m ${String(seg % 60).padStart(2, '0')}s`, 'tempo de investigação'],
      [`${estado.pistas.length}/${H.pistas.length}`, 'pistas encontradas'],
      [`${api.falados}/${H.personagens.filter((p) => !p.aparece).length}`, 'Trajados interrogados'],
      [estado.flexoes ? `F${estado.flexoes - 1}` : 'Nenhuma 😇', 'flexões em dívida'],
    ].map(([v, t]) => `<div><b>${v}</b>${t}</div>`).join('');
    $('final-mensagem').innerHTML = F.mensagem.map((p) => `<p>${p}</p>`).join('');
    const cont = $('final-continua');
    if (cont) {
      if (F.continua) {
        cont.innerHTML = `<p>${F.continua.pergunta}</p><button class="botao" id="botao-continua">${F.continua.botao}</button>`;
        cont.classList.remove('escondido');
        $('botao-continua').addEventListener('click', () => { cont.innerHTML = `<p>${F.continua.pergunta}</p><p class="continua-resp">${F.continua.resposta}</p>`; somAcerto(); });
      } else cont.classList.add('escondido');
    }
    $('hud').classList.add('escondido');
    abrirEcra('final');
    tocar(F.musica);
  }
  $('botao-festa').addEventListener('click', () => { $('hud').classList.remove('escondido'); atualizarHud(); voltarAoJogo(); });

  function confetis() {
    const c = $('confetis'); c.classList.remove('escondido');
    const g = c.getContext('2d');
    c.width = innerWidth; c.height = innerHeight;
    const cores = ['#f5c518', '#c8102e', '#1b6b4a', '#ffffff', '#3aa0ff'];
    const ps = Array.from({ length: 220 }, () => ({ x: Math.random() * c.width, y: -Math.random() * c.height,
      v: 2 + Math.random() * 3, r: Math.random() * 6, w: 6 + Math.random() * 6, cor: cores[Math.floor(Math.random() * 5)] }));
    let frames = 0;
    (function passoConfetis() {
      g.clearRect(0, 0, c.width, c.height);
      for (const p of ps) {
        p.y += p.v; p.x += Math.sin((p.y + p.r * 40) / 40); p.r += 0.05;
        g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.cor; g.fillRect(-p.w / 2, -3, p.w, 6); g.restore();
      }
      if (++frames < 480) requestAnimationFrame(passoConfetis); else c.classList.add('escondido');
    })();
  }

  /* ------------------------------------------------------------------
     INTERAÇÃO (tecla E)
     ------------------------------------------------------------------ */
  let alvo = null;
  function procurarAlvo() {
    alvo = null;
    if (estado.fase !== 'jogo') return;
    const fx = -Math.sin(jogador.yaw), fz = -Math.cos(jogador.yaw);
    let melhor = Infinity;
    for (const i of interativos) {
      if (i.escondido) continue;
      if (i.tipo === 'teclado' && portaAberta) continue;
      if (i.tipo === 'quadro' && (!estado.flags.has('apagao') || estado.flags.has('luzReposta'))) continue;
      const dx = i.pos.x - jogador.x, dz = i.pos.z - jogador.z, d = Math.hypot(dx, dz);
      if (d > i.raio) continue;
      const frente = d < 0.6 ? 1 : (dx * fx + dz * fz) / d;
      if (frente < 0.35) continue;
      const custo = d - frente * 1.2;
      if (custo < melhor) { melhor = custo; alvo = i; }
    }
  }
  function interagir() {
    if (!alvo) return;
    if (alvo.tipo === 'personagem') {
      const p = alvo.dados;
      estado.falados.add(p.id);
      atualizarHud();
      abrirDialogo(p, entradaDe(p), true);
    } else if (alvo.tipo === 'pista') {
      const p = alvo.dados;
      ganharPista(p.id);
      const info = { id: '_pista', nome: '📓 ' + p.nome, foto: null, dialogo: { _p: { texto: `${p.icone}  ${preencher(p.descricao)}`, opcoes: [], sair: 'Guardar no caderno.' } } };
      abrirDialogo(info, '_p', true);
      $('dialogo-foto').src = 'data:image/svg+xml,' + encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#fdfcf8"/><text x="50" y="66" font-size="56" text-anchor="middle">${p.icone}</text></svg>`);
    } else if (alvo.tipo === 'teclado') {
      abrirTeclado();
    } else if (alvo.tipo === 'quadro') {
      abrirQuadro();
    }
  }

  function alternarLanterna() {
    estado.lanterna = !estado.lanterna;
    lanterna.intensity = estado.lanterna ? 2.4 : 0;
    somClique(); atualizarHud();
  }
  document.addEventListener('keydown', (e) => {
    teclas.add(e.code);
    if (e.code === 'Tab') e.preventDefault();
    if (estado.fase === 'jogo') {
      if (e.code === 'KeyE') interagir();
      if (e.code === 'KeyC' || e.code === 'Tab') abrirCaderno();
      if (e.code === 'KeyL') alternarLanterna();
      if (e.code === 'KeyX') { impulso.auto = !impulso.auto; toast(impulso.auto ? '🚶 A andar sozinho (X ou S para parar)' : '✋ Parado'); atualizarHud(); }
    } else if (estado.fase === 'dialogo') {
      const m = e.code.match(/^(?:Digit|Numpad)(\d)$/);
      if (m) { const b = $('dialogo-opcoes').querySelectorAll(':scope > button')[+m[1] - 1]; if (b) b.click(); }
      if (e.code === 'Space' || e.code === 'Enter') acabarEscrita();
      if (e.code === 'Escape') fecharDialogo();
    } else if (estado.fase === 'ecra') {
      if (!$('caderno').classList.contains('escondido') && (e.code === 'KeyC' || e.code === 'Tab' || e.code === 'Escape')) voltarAoJogo();
      else if (!$('quadro').classList.contains('escondido') && e.code === 'Escape') voltarAoJogo();
      else if (!$('acusacao').classList.contains('escondido') && e.code === 'Escape') voltarAoJogo();
      else if (!$('guia').classList.contains('escondido') && e.code === 'Escape') voltarAoJogo();
      else if (!$('teclado').classList.contains('escondido')) {
        const m = e.code.match(/^(?:Digit|Numpad)(\d)$/);
        if (m) carregarTecla(m[1]);
        if (e.code === 'Backspace') carregarTecla('⌫');
        if (e.code === 'Enter' || e.code === 'NumpadEnter') carregarTecla('OK');
        if (e.code === 'Escape') voltarAoJogo();
      }
    }
    if (e.code === 'KeyM') {
      som.mudo = !som.mudo;
      if (som.mestre) som.mestre.gain.value = som.mudo ? 0 : volume.efeitos;
      if (som.mudo) pararMusica(); else if (falaAtual) tocar(falaAtual.p.musica);
      atualizarHud();
    }
    if (e.code === 'KeyG' && (estado.fase === 'jogo' || estado.fase === 'ecra')) {
      grafico.alto = !grafico.alto; grafico.escolhido = true;
      aplicarGrafico(true);
    }
  });
  document.body.classList.toggle('leve', !grafico.alto);
  document.addEventListener('keyup', (e) => teclas.delete(e.code));
  window.addEventListener('blur', () => teclas.clear());

  /* ------------------------------------------------------------------
     CICLO PRINCIPAL
     ------------------------------------------------------------------ */
  const fusao = fundirEstaticos();
  // materiais com reflexos: no escuro, os reflexos também têm de baixar
  const matsReflexo = [];
  cena.traverse((o) => { const m = o.material; if (m && m.isMeshStandardMaterial && !matsReflexo.some((x) => x[0] === m)) matsReflexo.push([m, m.envMapIntensity]); });
  let reflexoAtual = 1;
  function reflexos(f) { if (Math.abs(f - reflexoAtual) < 0.01) return; reflexoAtual = f; for (const [m, base] of matsReflexo) m.envMapIntensity = base * f; }
  const luzCorredor2 = luzesSala.find((l) => l.sala.id === 'corredor2');

  /* Gestor de luzes: o edifício tem ~19 luzes, mas só as mais próximas de ti
     ficam acesas na placa gráfica (7 em alta qualidade, 4 no modo leve).
     As outras continuam "ligadas" na história e entram quando te aproximas. */
  const virtuais = [];
  cena.traverse((o) => { if (o.isPointLight) virtuais.push(o); });
  virtuais.forEach((l) => l.parent.remove(l));
  let reais = [];
  function criarLuzesReais() {
    reais.forEach((r) => cena.remove(r.luz));
    reais = [];
    const n = grafico.alto ? 7 : 4;
    for (let i = 0; i < n; i++) { const l = new THREE.PointLight('#ffffff', 0, 10, 1.6); cena.add(l); reais.push({ luz: l, v: null, f: 0, sai: false }); }
  }
  criarLuzesReais();
  const _p = new THREE.Vector3();
  function atualizarLuzes(dt) {
    const c = camara.position;
    const cand = [];
    for (const v of virtuais) {
      if (v.intensity <= 0.001) continue;
      const d2 = v.position.distanceToSquared(c);
      if (v.distance && d2 > (v.distance + 4) * (v.distance + 4)) continue;
      cand.push([v, v.intensity / (1 + d2 / 16)]);
    }
    cand.sort((a, b) => b[1] - a[1]);
    const topo = new Set(cand.slice(0, reais.length).map((x) => x[0]));
    for (const r of reais) if (r.v && !topo.has(r.v)) r.sai = true;
    for (const v of topo) {
      if (reais.some((r) => r.v === v)) { const r = reais.find((q) => q.v === v); r.sai = false; continue; }
      const r = reais.find((q) => !q.v);
      if (r) { r.v = v; r.f = 0; r.sai = false; }
    }
    for (const r of reais) {
      if (r.v && r.sai) { r.f -= dt * 4; if (r.f <= 0) { r.v = null; r.f = 0; r.sai = false; } }
      else if (r.v) r.f = Math.min(1, r.f + dt * 4);
      if (r.v) {
        r.luz.position.copy(r.v.getWorldPosition(_p)); r.luz.color.copy(r.v.color);
        r.luz.distance = r.v.distance; r.luz.decay = r.v.decay; r.luz.intensity = r.v.intensity * r.f;
      } else r.luz.intensity = 0;
    }
  }

  // Qualidade gráfica (escolhida no início ou com a tecla G)
  function aplicarGrafico(avisar, guardar = true) {
    renderer.setPixelRatio(ratio());
    renderer.setSize(window.innerWidth, window.innerHeight);
    document.body.classList.toggle('leve', !grafico.alto);
    chuva.linhas.visible = grafico.alto;
    criarLuzesReais();
    if (guardar) try { localStorage.setItem('deti-graficos', grafico.alto ? 'alto' : 'leve'); } catch (err) { /* ok */ }
    document.querySelectorAll('[data-grafico]').forEach((b) => b.classList.toggle('ativo', (b.dataset.grafico === 'alto') === grafico.alto));
    if (avisar) toast(grafico.alto ? '🎨 Gráficos: alta qualidade (G para mudar)' : '⚡ Gráficos: modo leve (G para mudar)');
  }
  document.querySelectorAll('[data-grafico]').forEach((b) => b.addEventListener('click', () => {
    grafico.alto = b.dataset.grafico === 'alto'; grafico.escolhido = true; aplicarGrafico(false);
  }));
  aplicarGrafico(false, false);
  // Se o jogo estiver lento nos primeiros segundos, passa sozinho para o modo leve
  const medicao = { t: 0, frames: 0, feita: false };
  function medirDesempenho(dtReal) {
    if (medicao.feita || estado.fase !== 'jogo' || document.hidden) return;
    medicao.t += dtReal; medicao.frames += 1;
    if (medicao.t < 1.5) { if (medicao.t < 0.5) medicao.frames = 0; return; }
    if (medicao.t < 5) return;
    medicao.feita = true;
    const fps = medicao.frames / (medicao.t - 0.5);
    if (fps < 28 && grafico.alto) {
      if (!grafico.escolhido) { grafico.alto = false; aplicarGrafico(false); toast('⚡ O jogo estava lento: passei para o modo leve. Carrega em G para voltar à alta qualidade.'); }
      else toast('🐢 Está a correr devagar? Carrega em G para o modo leve.');
    }
  }
  const relogioJogo = new THREE.Clock();
  let salaAnterior = '';
  let alturaOlhos = ALTURA_OLHOS;
  let proximaVerificacao = 0;
  const ultimaPassagem = { k: -1 };
  function ciclo() {
    requestAnimationFrame(ciclo);
    const dtReal = relogioJogo.getDelta(), dt = Math.min(dtReal, 0.05), t = relogioJogo.elapsedTime;
    medirDesempenho(dtReal);

    mover(dt);
    if (camaraAlvo.ativo) {
      let d = camaraAlvo.yaw - jogador.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      jogador.yaw += d * Math.min(1, dt * 3); jogador.pitch += (camaraAlvo.pitch - jogador.pitch) * Math.min(1, dt * 3);
    }
    alturaOlhos += (alturaChao(jogador.x, jogador.z) + ALTURA_OLHOS - alturaOlhos) * Math.min(1, dt * 12);
    const bob = Math.sin(passo.fase * 2) * 0.028 * passo.mexe;
    camara.position.set(jogador.x, alturaOlhos + bob, jogador.z);
    camara.rotation.set(jogador.pitch, jogador.yaw, Math.sin(passo.fase) * 0.004 * passo.mexe);

    // o apagão acontece sozinho a meio do Ato II
    if (t > proximaVerificacao) {
      proximaVerificacao = t + 0.5;
      if (estado.fase === 'jogo' && H.apagao && !estado.flags.has('apagao') && !estado.flags.has('apagaoPendente') && H.apagao.quando(api)) {
        estado.flags.add('apagaoPendente');
        setTimeout(apagar, 1500);
      }
    }
    const escuro = estado.flags.has('apagao') && !estado.flags.has('luzReposta');

    // animações das personagens
    for (const i of interativos) {
      if (i.tipo === 'personagem') {
        const o = i.obj; if (!o.visible) continue;
        o.position.y = o.userData.chao + Math.sin(t * 1.6 + o.userData.fase) * 0.012;
        const dx = jogador.x - o.position.x, dz = jogador.z - o.position.z, d = Math.hypot(dx, dz);
        if (d < 5.5) { let a = Math.atan2(dx, dz) - o.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); o.rotation.y += a * Math.min(1, dt * 4); }
        const rot = o.userData.rotulo; if (rot) rot.material.opacity = Math.max(0, Math.min(1, (13 - d) / 5));
        if (o.userData.halteres) o.userData.halteres.rotation.x = -Math.abs(Math.sin(t * 1.8 + o.userData.fase)) * 1.5;
      } else if (i.tipo === 'pista' && i.obj && i.obj.visible) {
        i.obj.userData.sprite.position.y = 0.35 + Math.sin(t * 2.5) * 0.06;
        i.obj.userData.anel.rotation.z = t;
        i.obj.userData.halo.material.opacity = 0.25 + Math.sin(t * 3) * 0.12;
      }
    }
    const cantar = !escuro && !estado.flags.has('final');
    for (const n of notasMusicais) {
      n.visible = cantar;
      const f = (t * 0.4 + n.userData.fase) % 1;
      n.position.set(Math.sin(f * 7 + n.userData.fase * 9) * 0.35, 1.95 + f * 0.9, Math.cos(f * 5) * 0.2);
      n.material.opacity = Math.sin(f * Math.PI);
    }
    // a altinha do Xuta e do Machado: a bola nunca toca no chão
    if (PXUTA && PMACHADO) {
      const A = PXUTA._interativo.pos, M = PMACHADO._interativo.pos;
      if (escuro || estado.flags.has('final')) {
        bola.position.set(A.x - 0.7, alturaChao(A.x, A.z) + 0.11, A.z + 0.5);
      } else {
        const per = 2.2, k = Math.floor(t / per), u = (t % per) / per;
        const [de, para] = k % 2 ? [M, A] : [A, M];
        const dx = para.x - de.x, dz = para.z - de.z, L = Math.hypot(dx, dz) || 1;
        const ox = (dx / L) * 0.45, oz = (dz / L) * 0.45, h0 = 0.45;
        let x, z, y, toque;
        if (u < 0.36) {            // um toque para cima, para dominar
          const v = u / 0.36; x = de.x + ox; z = de.z + oz; y = h0 + Math.sin(Math.PI * v) * 0.95; toque = 2 * k;
        } else {                   // e um balão para o outro
          const w = (u - 0.36) / 0.64; x = de.x + ox + (dx - 2 * ox) * w; z = de.z + oz + (dz - 2 * oz) * w; y = h0 + Math.sin(Math.PI * w) * 1.7; toque = 2 * k + 1;
        }
        bola.position.set(x, alturaChao(x, z) + y, z);
        bola.rotation.x += dt * 6; bola.rotation.z += dt * 3;
        if (toque !== ultimaPassagem.k) { ultimaPassagem.k = toque; const dist = Math.hypot(jogador.x - de.x, jogador.z - de.z); if (dist < 9 && estado.fase === 'jogo') somTom(150, 0.07, 'triangle', 0.22 * (1 - dist / 9)); }
      }
    }
    if (liveCalix) liveCalix.visible = Math.sin(t * 4) > -0.3;
    if (luzesNatal.p.visible) luzesNatal.atualizar(t);
    leds.forEach((l, k) => { l.visible = Math.sin(t * (5 + (k % 7)) + k * 1.7) > -0.2; });
    estrela.rotation.y = t;
    taca.rotation.y = t * 0.5;
    if (purpurinas.visible) purpurinas.material.size = 0.06 + Math.abs(Math.sin(t * 7)) * 0.05;
    chuva.atualizar(dt);
    if (festa.visible) {
      tFesta += dt;
      const forca = tFesta < 8 ? 1 : 0.35;
      aluvioes.forEach((a) => { a.position.y = B + Math.abs(Math.sin(t * 5.5 + a.userData.fase)) * 0.2 * forca; });
    }
    // a Sala dos Servidores está às escuras até à surpresa
    if (escuro) reflexos(0.1);
    else if (portaAberta && !festa.visible) {
      const k = Math.max(0, Math.min(1, (jogador.x - 26.5) / 3.5));
      hemi.intensity = 0.5 - 0.46 * k; ambiente.intensity = 0.1 - 0.09 * k;
      reflexos(1 - 0.9 * k);
      if (luzCorredor2) luzCorredor2.luz.intensity = luzCorredor2.base * (1 - 0.75 * k);
    } else if (festa.visible) {
      if (hemi.intensity < 0.3) { hemi.intensity = 0.32; ambiente.intensity = 0.06; if (luzCorredor2) luzCorredor2.luz.intensity = luzCorredor2.base; }
      reflexos(0.75);
    } else reflexos(1);
    if (portaAberta && portaAnim < 1) {
      portaAnim = Math.min(1, portaAnim + dt * 0.8);
      porta.position.z = -14 - portaAnim * 1.9;
    }

    // HUD de interação e sala atual
    procurarAlvo();
    const aviso = $('aviso-interagir');
    if (alvo) { aviso.innerHTML = `<kbd>E</kbd>${alvo.rotulo}`; aviso.classList.remove('escondido'); }
    else aviso.classList.add('escondido');
    const sala = salaEm(jogador.x, jogador.z);
    if (sala.id !== salaAnterior) { salaAnterior = sala.id; $('sala-atual').textContent = '📍 ' + sala.nome; }

    // Entrou na Sala dos Servidores?
    if (portaAberta && !surpresaComecou && estado.fase === 'jogo' && jogador.x > 30.4 && Math.abs(jogador.z + 14) < 1.4) comecarSurpresa();

    atualizarLuzes(dt);
    renderer.render(cena, camara);
  }
  atualizarHud();
  ciclo();

  // Pequena ajuda para depuração na consola do browser
  window.__DETI = {
    renderer, cena, estado, jogador, sha256, colide, alturaChao, salaEm, fusao, darFlag, ganharPista, apagar,
    teleporte: (x, z, yaw = 0) => Object.assign(jogador, { x, z, yaw }),
  };
})();
