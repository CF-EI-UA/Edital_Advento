/* ============================================================================
   PRENDA DE NATAL PARA A CF — EDIÇÃO COLETIVA GITHUB
   Lê os dados editáveis de:
   - dados/config.js       (window.FAINA_CONFIG)
   - dados/fotos.js        (window.FAINA_FOTOS)
   - dados/dedicatorias.js (window.FAINA_DEDICATORIAS)
   ============================================================================ */

const DEFAULT_CONFIG = {
  githubRepo: '',
  musica: { ficheiro: 'assets/audio/musica-natal.mp3', titulo: 'Música de Natal', volumeInicial: 0.45 },
  carta: {
    data: 'Aveiro, 24 de Dezembro',
    saudacao: 'Querida Comissão de Faina,',
    paragrafos: ['Obrigado por tudo neste semestre em Aveiro!'],
    fecho: 'Com todo o carinho,',
    assinatura: 'Os vossos Aluviões de EI',
  },
  palavrasLuzinhas: ['Feliz Natal', 'Obrigado CF', 'Faina', 'Aveiro', 'Aluviões', 'Patrões'],
  surpresaFinal: {
    badge: 'Edição Especial · Natal',
    titulo: "Five Nights at Freddy's — Edição Especial",
    subtitulo: 'A última prenda do Dia 24',
    nota: 'Para as noites em que vos apetece tudo menos dormir... feito com muito carinho pelos vossos aluviões!',
    textoBotao: 'Transferir o Jogo',
    linkTransferencia: '[COLAR_AQUI_O_LINK_DE_TRANSFERENCIA]',
  },
};

function shuffleArray(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const CONFIG = Object.assign({}, DEFAULT_CONFIG, window.FAINA_CONFIG || {});
const BASE_FOTOS = shuffleArray(Array.isArray(window.FAINA_FOTOS) ? window.FAINA_FOTOS : []);
const BASE_DEDICATORIAS = shuffleArray(Array.isArray(window.FAINA_DEDICATORIAS) ? window.FAINA_DEDICATORIAS : []);

const STORAGE_FOTOS_KEY = 'faina_cf_fotos_locais_v1';
const STORAGE_NOTES_KEY = 'faina_cf_dedicatorias_locais_v1';
const INTERVALO_SLIDESHOW_MS = 5500;

// As ferramentas de contribuição (Adicionar Foto) só aparecem em index.html?editar
const MODO_EDITAR = new URLSearchParams(window.location.search).has('editar');

// Autocolantes das fotografias (com o canto onde ficam) e das mensagens
const AUTOCOLANTES_FOTOS = [
  ['gorro', 'canto-topo-esquerdo'],
  ['coracao', 'canto-baixo-esquerdo'],
  ['azevinho', 'canto-topo-direito'],
  ['bolacha', 'canto-baixo-esquerdo'],
  ['estrela', 'canto-topo-direito'],
  ['sino', 'canto-baixo-esquerdo'],
];
const AUTOCOLANTES_NOTAS = ['bolacha', 'luva', 'estrela', 'presente', 'sino', 'coracao', 'azevinho', 'gorro'];

const CATEGORY_LABELS = {
  todas: 'Todas',
  faina: 'Faina',
  jantares: 'Jantares',
  patroes: 'Com os Patrões',
  outros: 'Outros',
};

function criarAutocolante(nome, canto = '') {
  const img = document.createElement('img');
  img.className = `autocolante ${canto}`.trim();
  img.src = `assets/enfeites/autocolante-${nome}.svg`;
  img.alt = '';
  img.draggable = false;
  return img;
}

// "por Aluviões" em todas as fotos não diz nada: o autor só aparece quando é um nome
function nomeDoAutor(foto) {
  return foto.autor && foto.autor !== 'Aluviões' ? `por ${foto.autor}` : '';
}

function readLocalList(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalList(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

function escapeJsString(str) {
  return String(str || '')
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r?\n/g, ' ');
}

function copyTextWithFeedback(text, btn) {
  const original = btn.textContent;
  const done = () => {
    btn.textContent = '✓ Copiado!';
    setTimeout(() => {
      btn.textContent = original;
    }, 2000);
  };

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
  } else {
    fallbackCopy(text, done);
  }
}

function fallbackCopy(text, done) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
  } catch {
    // Sem suporte de cópia automática
  }
  ta.remove();
  done();
}

function githubFileUrl(path) {
  const repo = (CONFIG.githubRepo || '').trim().replace(/\/+$/, '');
  if (!repo) return '';
  return `${repo}/edit/main/${path}`;
}

/* ============================================================================
   INICIALIZAÇÃO
   ============================================================================ */
document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const snowEngine = initSnowAndParticles(prefersReducedMotion);
  const musicCtrl = initMusicPlayer();

  initFairyLights(snowEngine);
  initGiftScreen(snowEngine, musicCtrl, prefersReducedMotion);
  initLetterCard(snowEngine);
  if (window.initPrendas) window.initPrendas(snowEngine);
  initModals();
  initGalleryAndUpload(snowEngine);
  initDedicatorias(snowEngine);
  initFinalSurprise(snowEngine);
  initRevealAnimations();
  initAmbientClickSparkles(snowEngine);
  initMoliceiro(prefersReducedMotion);
  initVila();
  initLeitorPequenino();
});

/* ============================================================================
   1. MOTOR DE NEVE PEROLADA, CONFETIS E FAÍSCAS
   ============================================================================ */
function initSnowAndParticles(prefersReducedMotion) {
  const canvas = document.getElementById('snow-canvas'); // neve, por trás dos cartões
  const ctx = canvas.getContext('2d');
  const canvasFrente = document.getElementById('faiscas-canvas'); // confetis e faíscas, por cima
  const ctxFrente = canvasFrente.getContext('2d');
  let frenteLimpa = true;
  const extraSnowBtn = document.getElementById('extra-snow-btn');

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let extraSnowActive = false;

  const pointer = { x: -999, y: -999, vx: 0, vy: 0, lastX: -999, lastY: -999 };
  const flakes = [];
  const particles = [];

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    [canvas, canvasFrente].forEach((c) => {
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
      c.style.width = `${width}px`;
      c.style.height = `${height}px`;
      c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    });
  }

  function createFlake(randomY = true) {
    const size = 2 + Math.random() * 3.8;
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -14 - Math.random() * 40,
      r: size,
      speedY: 0.45 + size * 0.25 + Math.random() * 0.35,
      speedX: (Math.random() - 0.5) * 0.38,
      driftPhase: Math.random() * Math.PI * 2,
      driftSpeed: 0.008 + Math.random() * 0.017,
      driftAmp: 0.28 + Math.random() * 0.58,
      opacity: 0.58 + Math.random() * 0.38,
      gold: Math.random() < 0.26,
      star: Math.random() < 0.14,
      pushX: 0,
      pushY: 0,
    };
  }

  function targetFlakeCount() {
    const base = Math.min(Math.max(Math.round((width * height) / 14500), 42), 110);
    return extraSnowActive ? Math.round(base * 2.1) : base;
  }

  function syncFlakes(randomY = false) {
    const target = targetFlakeCount();
    while (flakes.length < target) flakes.push(createFlake(randomY));
    if (flakes.length > target) flakes.length = target;
  }

  // Floco rendilhado: desenha-se uma vez e depois carimba-se, para não pesar
  const floco = document.createElement('canvas');
  floco.width = 64;
  floco.height = 64;
  const ctxFloco = floco.getContext('2d');
  ctxFloco.translate(32, 32);
  ctxFloco.strokeStyle = 'rgba(166, 128, 70, 0.74)';
  ctxFloco.lineWidth = 3.4;
  ctxFloco.lineCap = 'round';
  ctxFloco.beginPath();
  for (let i = 0; i < 6; i++) {
    ctxFloco.rotate(Math.PI / 3);
    ctxFloco.moveTo(0, 0);
    ctxFloco.lineTo(0, -28);
    ctxFloco.moveTo(-8, -23);
    ctxFloco.lineTo(0, -15);
    ctxFloco.lineTo(8, -23);
  }
  ctxFloco.stroke();

  function drawStar(ctx, cx, cy, outerR) {
    const innerR = outerR * 0.42;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / 4;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  function burst(x, y, count = 48, mode = 'confetti') {
    const palette =
      mode === 'confetti'
        ? ['#c69135', '#ebca82', '#9f1f2c', '#1f4d3a', '#f7e5b7', '#c42e3c']
        : ['#c69135', '#ebca82', '#b87d1c', '#ffffff'];

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const power = mode === 'confetti' ? 2.6 + Math.random() * 7.2 : 1.3 + Math.random() * 4.2;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * power,
        vy: Math.sin(angle) * power - (mode === 'confetti' ? 2.4 : 0.8),
        size: mode === 'confetti' ? 3.2 + Math.random() * 4.8 : 2.2 + Math.random() * 3.4,
        color: palette[i % palette.length],
        life: 1,
        decay: mode === 'confetti' ? 0.008 + Math.random() * 0.01 : 0.018 + Math.random() * 0.016,
        gravity: mode === 'confetti' ? 0.11 : 0.035,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.22,
        shape: mode === 'confetti' ? (i % 3 === 0 ? 'star' : 'rect') : (i % 2 === 0 ? 'star' : 'circle'),
      });
    }
  }

  function updatePointer(cx, cy) {
    if (pointer.lastX > -500) {
      pointer.vx = Math.max(-18, Math.min(18, (cx - pointer.lastX) * 0.45));
      pointer.vy = Math.max(-18, Math.min(18, (cy - pointer.lastY) * 0.45));
    }
    pointer.x = cx;
    pointer.y = cy;
    pointer.lastX = cx;
    pointer.lastY = cy;
  }

  window.addEventListener('resize', () => { resize(); syncFlakes(true); });
  window.addEventListener('mousemove', (e) => updatePointer(e.clientX, e.clientY), { passive: true });
  window.addEventListener('touchmove', (e) => {
    if (e.touches && e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  window.addEventListener('mouseleave', () => {
    pointer.x = -999; pointer.y = -999; pointer.lastX = -999; pointer.lastY = -999;
  });

  if (extraSnowBtn) {
    extraSnowBtn.addEventListener('click', () => {
      extraSnowActive = !extraSnowActive;
      extraSnowBtn.classList.toggle('is-active', extraSnowActive);
      extraSnowBtn.setAttribute('aria-pressed', String(extraSnowActive));
      const label = extraSnowBtn.querySelector('.btn-label');
      if (label) label.textContent = extraSnowActive ? 'Neve Extra: Ligada' : 'Neve Extra';
      syncFlakes(false);
      const rect = extraSnowBtn.getBoundingClientRect();
      burst(rect.left + rect.width / 2, rect.top + rect.height / 2, extraSnowActive ? 34 : 14, 'sparkle');
    });
  }

  resize();
  syncFlakes(true);

  function frame() {
    ctx.clearRect(0, 0, width, height);
    const speedMult = prefersReducedMotion ? 0.35 : extraSnowActive ? 1.55 : 1;

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.driftPhase += f.driftSpeed * speedMult;
      const dx = f.x - pointer.x;
      const dy = f.y - pointer.y;
      const distSq = dx * dx + dy * dy;
      if (distSq < 110 * 110 && distSq > 1) {
        const dist = Math.sqrt(distSq);
        const force = (1 - dist / 110) * 1.15;
        f.pushX += (dx / dist) * force + pointer.vx * 0.04;
        f.pushY += (dy / dist) * force + pointer.vy * 0.03;
      }
      f.pushX *= 0.94;
      f.pushY *= 0.94;
      f.x += (Math.sin(f.driftPhase) * f.driftAmp + f.speedX) * speedMult + f.pushX;
      f.y += f.speedY * speedMult + f.pushY;

      if (f.y > height + 16) { f.y = -12; f.x = Math.random() * width; }
      if (f.x < -16) f.x = width + 12;
      if (f.x > width + 16) f.x = -12;

      ctx.save();
      ctx.globalAlpha = f.opacity;
      if (f.gold) {
        ctx.fillStyle = f.star ? 'rgba(182, 126, 32, 0.82)' : 'rgba(198, 145, 53, 0.72)';
        if (f.star) drawStar(ctx, f.x, f.y, f.r * 1.4);
        else { ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 0.9, 0, Math.PI * 2); ctx.fill(); }
      } else if (f.r > 3.2) {
        const lado = f.r * 3.6;
        ctx.translate(f.x, f.y);
        ctx.rotate(f.driftPhase * 0.35);
        ctx.drawImage(floco, -lado / 2, -lado / 2, lado, lado);
      } else {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 0.85, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.fill();
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = 'rgba(166, 128, 70, 0.36)';
        ctx.stroke();
      }
      ctx.restore();
    }

    if (!frenteLimpa) ctxFrente.clearRect(0, 0, width, height);
    frenteLimpa = particles.length === 0;

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.985;
      p.rotation += p.rotSpeed;
      p.life -= p.decay;
      if (p.life <= 0) { particles.splice(i, 1); continue; }

      ctxFrente.save();
      ctxFrente.globalAlpha = Math.max(0, p.life);
      ctxFrente.fillStyle = p.color;
      if (p.shape === 'rect') {
        ctxFrente.translate(p.x, p.y);
        ctxFrente.rotate(p.rotation);
        ctxFrente.fillRect(-p.size, -p.size * 0.52, p.size * 2, p.size * 1.04);
      } else if (p.shape === 'star') {
        drawStar(ctxFrente, p.x, p.y, p.size * 1.25);
      } else {
        ctxFrente.beginPath();
        ctxFrente.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctxFrente.fill();
      }
      ctxFrente.restore();
    }

    pointer.vx *= 0.85;
    pointer.vy *= 0.85;
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
  return { burst };
}

/* ============================================================================
   2. LEITOR DE MÚSICA
   ============================================================================ */
function initMusicPlayer() {
  const audio = document.getElementById('bg-music');
  const player = document.getElementById('music-player');
  const toggleBtn = document.getElementById('music-toggle-btn');
  const playIcon = document.getElementById('music-icon-play');
  const pauseIcon = document.getElementById('music-icon-pause');
  const titleEl = document.getElementById('music-title');
  const statusEl = document.getElementById('music-status');
  const muteBtn = document.getElementById('music-mute-btn');
  const volIconOn = document.getElementById('vol-icon-on');
  const volIconOff = document.getElementById('vol-icon-off');
  const slider = document.getElementById('music-volume');

  const musica = CONFIG.musica || DEFAULT_CONFIG.musica;
  let missingFile = false;
  let fadeTimer = null;
  let lastVolume = musica.volumeInicial;

  if (audio.getAttribute('src') !== musica.ficheiro) audio.setAttribute('src', musica.ficheiro);
  titleEl.textContent = musica.titulo;
  titleEl.title = musica.titulo;
  // Ativar scroll contínuo suave apenas se o título for maior que o espaço disponível
  requestAnimationFrame(() => {
    const marquee = titleEl.parentElement;
    if (marquee && titleEl.scrollWidth > marquee.clientWidth + 4) {
      const safeTitle = musica.titulo.replace(/</g, '&lt;').replace(/>/g, '&gt;');
      titleEl.innerHTML = `<span class="music-title-copy">${safeTitle} ·</span><span class="music-title-copy" aria-hidden="true">${safeTitle} ·</span>`;
      titleEl.classList.add('is-scrolling');
    }
  });
  audio.volume = musica.volumeInicial;
  slider.value = String(musica.volumeInicial);

  function updatePlayUI(isPlaying) {
    player.classList.toggle('is-playing', isPlaying);
    playIcon.hidden = isPlaying;
    pauseIcon.hidden = !isPlaying;
    toggleBtn.setAttribute('aria-label', isPlaying ? 'Pausar música de Natal' : 'Reproduzir música de Natal');
    if (!missingFile) statusEl.textContent = isPlaying ? 'A tocar' : 'Em pausa';
  }

  function updateMuteUI() {
    const muted = audio.muted || audio.volume === 0;
    volIconOn.hidden = muted;
    volIconOff.hidden = !muted;
    muteBtn.setAttribute('aria-label', muted ? 'Ativar som' : 'Silenciar música');
  }

  function fadeVolumeTo(target, durationMs = 1400) {
    if (fadeTimer) clearInterval(fadeTimer);
    const start = audio.volume;
    const steps = 28;
    let current = 0;
    fadeTimer = setInterval(() => {
      current += 1;
      audio.volume = Math.max(0, Math.min(1, start + (target - start) * (current / steps)));
      if (current >= steps) { clearInterval(fadeTimer); fadeTimer = null; }
    }, durationMs / steps);
  }

  audio.addEventListener('error', () => {
    missingFile = true;
    statusEl.textContent = `Adiciona ${musica.ficheiro}`;
    updatePlayUI(false);
  });
  audio.addEventListener('play', () => { missingFile = false; updatePlayUI(true); });
  audio.addEventListener('pause', () => updatePlayUI(false));

  function playWithFade() {
    if (missingFile) { statusEl.textContent = `Adiciona ${musica.ficheiro}`; return; }
    const desired = parseFloat(slider.value) || musica.volumeInicial;
    audio.volume = 0.04;
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => fadeVolumeTo(desired, 1600)).catch(() => {
        if (audio.error) { missingFile = true; statusEl.textContent = `Adiciona ${musica.ficheiro}`; }
        else statusEl.textContent = 'Clica para tocar';
        updatePlayUI(false);
      });
    }
  }

  toggleBtn.addEventListener('click', () => {
    if (audio.paused) {
      if (missingFile) { missingFile = false; audio.load(); }
      playWithFade();
    } else {
      if (fadeTimer) clearInterval(fadeTimer);
      audio.pause();
    }
  });

  slider.addEventListener('input', () => {
    if (fadeTimer) clearInterval(fadeTimer);
    const val = parseFloat(slider.value);
    audio.volume = val;
    audio.muted = val === 0;
    if (val > 0) lastVolume = val;
    updateMuteUI();
  });

  muteBtn.addEventListener('click', () => {
    if (fadeTimer) clearInterval(fadeTimer);
    if (audio.muted || audio.volume === 0) {
      audio.muted = false;
      const restore = lastVolume > 0 ? lastVolume : musica.volumeInicial;
      audio.volume = restore;
      slider.value = String(restore);
    } else {
      lastVolume = audio.volume;
      audio.muted = true;
    }
    updateMuteUI();
  });

  updateMuteUI();
  return { playWithFade };
}

function playMagicChime() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = ctx.currentTime + i * 0.085;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.045, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.2);
    });
    setTimeout(() => ctx.close().catch(() => {}), 1800);
  } catch {
    // Web Audio indisponível
  }
}

/* ============================================================================
   3. LUZINHAS DE NATAL INTERATIVAS
   ============================================================================ */
function initFairyLights(snowEngine) {
  const container = document.getElementById('fairy-lights');
  const wirePath = document.querySelector('.fairy-wire path');
  const wordsLayer = document.getElementById('floating-words');
  const words = CONFIG.palavrasLuzinhas || DEFAULT_CONFIG.palavrasLuzinhas;

  const colors = [
    { color: '#f4cb6e', glow: 'rgba(198, 145, 53, 0.58)' },
    { color: '#c42e3c', glow: 'rgba(196, 46, 60, 0.52)' },
    { color: '#2d8a61', glow: 'rgba(45, 138, 97, 0.5)' },
    { color: '#fbe6b2', glow: 'rgba(210, 165, 76, 0.55)' },
  ];

  // Calcular a posição (x, y) exata sobre o fio SVG para nunca desalinhar
  const totalBulbs = 12;
  const totalLen = wirePath && typeof wirePath.getTotalLength === 'function' ? wirePath.getTotalLength() : 0;
  let idxWord = 0;

  for (let idx = 0; idx < totalBulbs; idx++) {
    const c = colors[idx % colors.length];
    const t = 0.045 + (idx / (totalBulbs - 1)) * 0.91;
    let xPct = t * 100;
    let yPx = 22;

    if (totalLen > 0) {
      const pt = wirePath.getPointAtLength(t * totalLen);
      xPct = (pt.x / 1200) * 100;
      yPx = pt.y - 2; // encaixa a tampa da lâmpada diretamente no fio
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bulb-btn';
    btn.style.setProperty('--bulb-color', c.color);
    btn.style.setProperty('--bulb-glow', c.glow);
    btn.style.setProperty('--bulb-x', `${xPct.toFixed(3)}%`);
    btn.style.setProperty('--bulb-y', `${yPx.toFixed(2)}px`);
    btn.style.setProperty('--twinkle-dur', `${2.4 + (idx % 4) * 0.55}s`);
    btn.style.setProperty('--twinkle-delay', `${idx * 0.23}s`);
    btn.setAttribute('aria-label', `Tocar na luzinha de Natal ${idx + 1}`);
    btn.innerHTML = '<span class="bulb-cap"></span><span class="bulb-glass"></span>';

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      btn.classList.remove('is-popping');
      void btn.offsetWidth;
      btn.classList.add('is-popping');
      setTimeout(() => btn.classList.remove('is-popping'), 520);

      const rect = btn.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.bottom;
      snowEngine.burst(x, y, 16, 'sparkle');

      const el = document.createElement('span');
      el.className = 'floating-word';
      el.textContent = words[idxWord % words.length];
      idxWord += 1;
      el.style.left = `${Math.max(58, Math.min(window.innerWidth - 58, x))}px`;
      el.style.top = `${y + 8}px`;
      wordsLayer.appendChild(el);
      setTimeout(() => el.remove(), 1850);
    });

    container.appendChild(btn);
  }
}

/* ============================================================================
   4. ENVELOPE-PRENDA DO DIA 24
   ============================================================================ */
function initGiftScreen(snowEngine, musicCtrl, prefersReducedMotion) {
  const giftScreen = document.getElementById('gift-screen');
  const giftBtn = document.getElementById('gift-box-btn');
  const mainContent = document.getElementById('main-content');
  const rewrapBtn = document.getElementById('rewrap-btn');

  let opened = false;

  giftBtn.addEventListener('click', () => {
    if (opened) return;
    opened = true;

    const rect = giftBtn.getBoundingClientRect();
    giftBtn.classList.add('is-opening');
    playMagicChime();
    musicCtrl.playWithFade();

    snowEngine.burst(rect.left + rect.width / 2, rect.top + rect.height / 2 - 22, 72, 'confetti');
    setTimeout(() => snowEngine.burst(rect.left + rect.width / 2, rect.top + rect.height / 2 - 52, 34, 'sparkle'), 240);

    setTimeout(() => {
      giftScreen.classList.add('is-opened');
      document.body.classList.remove('is-locked');
      mainContent.classList.add('is-visible');
      mainContent.setAttribute('aria-hidden', 'false');
      window.scrollTo({ top: 0, behavior: 'auto' });
      document.querySelectorAll('.hero-section.reveal').forEach((el) => el.classList.add('is-inview'));
    }, prefersReducedMotion ? 100 : 880);
  });

  if (rewrapBtn) {
    rewrapBtn.addEventListener('click', () => {
      opened = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      giftBtn.classList.remove('is-opening');
      giftScreen.classList.remove('is-opened');
      document.body.classList.add('is-locked');
      mainContent.classList.remove('is-visible');
      mainContent.setAttribute('aria-hidden', 'true');
    });
  }
}

/* ============================================================================
   5. CARTA COLETIVA (LIDA DE dados/config.js)
   ============================================================================ */
function initLetterCard(snowEngine) {
  const card = document.getElementById('letter-card');
  const front = card.querySelector('.letter-front');
  const openBtn = document.getElementById('open-letter-btn');
  const closeBtn = document.getElementById('close-letter-btn');
  const back = document.getElementById('letter-back-content');

  const carta = CONFIG.carta || DEFAULT_CONFIG.carta;
  document.getElementById('letter-date').textContent = carta.data;
  document.getElementById('letter-greeting').textContent = carta.saudacao;
  document.getElementById('letter-closing').textContent = carta.fecho;
  document.getElementById('letter-signature').textContent = carta.assinatura;

  const bodyEl = document.getElementById('letter-body');
  if (Array.isArray(carta.paragrafos) && carta.paragrafos.length > 0) {
    bodyEl.innerHTML = '';
    carta.paragrafos.forEach((txt, i) => {
      const p = document.createElement('p');
      if (i === 0) p.className = 'letter-dropcap';
      p.textContent = txt;
      bodyEl.appendChild(p);
    });
  }

  function setOpen(isOpen, originEl) {
    card.classList.toggle('is-open', isOpen);
    openBtn.setAttribute('aria-expanded', String(isOpen));
    back.setAttribute('aria-hidden', String(!isOpen));
    if (isOpen && originEl) {
      const rect = originEl.getBoundingClientRect();
      snowEngine.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 26, 'sparkle');
    }
  }

  openBtn.addEventListener('click', (e) => { e.stopPropagation(); setOpen(true, openBtn); });
  front.addEventListener('click', () => { if (!card.classList.contains('is-open')) setOpen(true, openBtn); });
  closeBtn.addEventListener('click', () => setOpen(false));
}

/* ============================================================================
   6. SISTEMA GENÉRICO DE MODAIS
   ============================================================================ */
let openModalFn = () => {};
let closeModalFn = () => {};

function initModals() {
  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    const closeBtn = modal.querySelector('.modal-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.hidden = true;
    const anyOpen = document.querySelector('.modal:not([hidden])');
    if (!anyOpen) document.body.classList.remove('modal-open');
  }

  document.querySelectorAll('[data-close-modal]').forEach((el) => {
    el.addEventListener('click', () => closeModal(el.getAttribute('data-close-modal')));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal:not([hidden])').forEach((m) => closeModal(m.id));
    }
  });

  openModalFn = openModal;
  closeModalFn = closeModal;
}

/* ============================================================================
   7. MURAL DE FOTOS + FILTROS + CARROSSEL + LIGHTBOX + "+ ADICIONAR FOTO"
   ============================================================================ */
function initGalleryAndUpload(snowEngine) {
  const localFotos = readLocalList(STORAGE_FOTOS_KEY);
  let activeCategory = 'todas';
  let isWallMode = true; // Mural Polaroid por defeito!
  let currentIndex = 0;
  let isPaused = false;
  let isLightboxOpen = false;
  let elapsedMs = 0;
  let lastTick = performance.now();

  const wallView = document.getElementById('wall-view');
  const carouselView = document.getElementById('carousel-view');
  const track = document.getElementById('carousel-track');
  const viewport = document.getElementById('carousel-viewport');
  const thumbsWrap = document.getElementById('carousel-thumbs');
  const counterEl = document.getElementById('carousel-counter');
  const progressEl = document.getElementById('slideshow-progress');

  const prevBtn = document.getElementById('carousel-prev');
  const nextBtn = document.getElementById('carousel-next');
  const viewWallBtn = document.getElementById('view-wall-btn');
  const viewCarouselBtn = document.getElementById('view-carousel-btn');
  const slideshowToggleBtn = document.getElementById('slideshow-toggle-btn');
  const slideshowIcon = document.getElementById('slideshow-icon');
  const slideshowLabel = document.getElementById('slideshow-label');

  // Lightbox
  const lightbox = document.getElementById('lightbox');
  const lightboxBackdrop = document.getElementById('lightbox-backdrop');
  const lightboxClose = document.getElementById('lightbox-close');
  const lightboxPrev = document.getElementById('lightbox-prev');
  const lightboxNext = document.getElementById('lightbox-next');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxDate = document.getElementById('lightbox-date');
  const lightboxAuthor = document.getElementById('lightbox-author');
  const lightboxCounter = document.getElementById('lightbox-counter');
  const lightboxFigure = document.getElementById('lightbox-figure');

  // Modal Adicionar Foto
  const openAddPhotoBtn = document.getElementById('open-add-photo-btn');
  const photoForm = document.getElementById('add-photo-form');
  const fileInput = document.getElementById('photo-file-input');
  const previewBox = document.getElementById('photo-preview-box');
  const previewImg = document.getElementById('photo-preview-img');
  const pathInput = document.getElementById('photo-path-input');
  const catInput = document.getElementById('photo-category-input');
  const dateInput = document.getElementById('photo-date-input');
  const captionInput = document.getElementById('photo-caption-input');
  const authorInput = document.getElementById('photo-author-input');
  const formError = document.getElementById('photo-form-error');
  const githubResult = document.getElementById('photo-github-result');
  const snippetCode = document.getElementById('photo-snippet-code');
  const copyBtn = document.getElementById('copy-photo-snippet-btn');
  const githubLink = document.getElementById('photo-github-link');

  let selectedDataUrl = '';
  let selectedFileName = '';

  const ghUrl = githubFileUrl('dados/fotos.js');
  if (ghUrl) { githubLink.href = ghUrl; githubLink.hidden = false; }

  function allFotos() {
    return [...BASE_FOTOS, ...localFotos];
  }

  function filteredFotos() {
    const list = allFotos();
    if (activeCategory === 'todas') return list;
    return list.filter((f) => (f.categoria || 'faina') === activeCategory);
  }

  function updateCategoryCounts() {
    // Filtros removidos — todas as fotos aparecem sempre no mural
  }

  function removeLocalFoto(localId) {
    const idx = localFotos.findIndex((f) => f._localId === localId);
    if (idx !== -1) {
      localFotos.splice(idx, 1);
      writeLocalList(STORAGE_FOTOS_KEY, localFotos);
      renderAll();
    }
  }

  function createPolaroidElement(foto, idx) {
    const figure = document.createElement('figure');
    figure.className = 'polaroid';
    figure.style.setProperty('--tilt', `${foto.tilt || (idx % 2 === 0 ? -1.1 : 1.1)}deg`);
    figure.setAttribute('tabindex', '0');
    figure.setAttribute('role', 'button');
    figure.setAttribute('aria-label', `Ampliar fotografia ${idx + 1}: ${foto.legenda}`);

    const photoWrap = document.createElement('div');
    photoWrap.className = 'polaroid-photo-wrap';

    const img = document.createElement('img');
    img.src = foto.src;
    img.alt = foto.legenda;
    img.loading = idx < 4 ? 'eager' : 'lazy';
    img.draggable = false;
    if (foto.posicao) img.style.objectPosition = foto.posicao;
    img.addEventListener('error', () => {
      photoWrap.innerHTML = `<div class="polaroid-fallback">Coloca a imagem<br/><strong>${foto.src}</strong><br/>nesta pasta</div>`;
    });
    photoWrap.appendChild(img);

    if (foto._localId) {
      const badge = document.createElement('span');
      badge.className = 'polaroid-local-badge';
      badge.textContent = 'Pré-visualização local';
      photoWrap.appendChild(badge);

      const rem = document.createElement('button');
      rem.type = 'button';
      rem.className = 'polaroid-remove-btn';
      rem.title = 'Remover pré-visualização local';
      rem.setAttribute('aria-label', 'Remover pré-visualização local');
      rem.textContent = '×';
      rem.addEventListener('click', (e) => {
        e.stopPropagation();
        removeLocalFoto(foto._localId);
      });
      photoWrap.appendChild(rem);
    }

    const zoomHint = document.createElement('span');
    zoomHint.className = 'polaroid-zoom-hint';
    zoomHint.textContent = 'Ampliar';
    photoWrap.appendChild(zoomHint);

    const caption = document.createElement('figcaption');
    caption.className = 'polaroid-caption';
    caption.textContent = foto.legenda;

    const moldura = document.createElement('div');
    moldura.className = 'polaroid-moldura';
    moldura.appendChild(photoWrap);
    if (!foto._localId) moldura.appendChild(criarAutocolante(...AUTOCOLANTES_FOTOS[idx % AUTOCOLANTES_FOTOS.length]));

    figure.appendChild(moldura);
    figure.appendChild(caption);
    if (nomeDoAutor(foto)) {
      const meta = document.createElement('p');
      meta.className = 'polaroid-meta-line';
      const autor = document.createElement('span');
      autor.className = 'polaroid-author';
      autor.textContent = nomeDoAutor(foto);
      meta.appendChild(autor);
      figure.appendChild(meta);
    }

    let downX = 0;
    figure.addEventListener('pointerdown', (e) => { downX = e.clientX; });
    figure.addEventListener('click', (e) => {
      if (e.target.closest('.polaroid-remove-btn')) return;
      if (Math.abs(e.clientX - downX) > 14) return;
      openLightbox(idx);
    });
    figure.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLightbox(idx); }
    });

    return figure;
  }

  function createAddPhotoCard() {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'add-photo-card';
    btn.innerHTML = `
      <span class="add-photo-icon" aria-hidden="true">＋</span>
      <strong>Adicionar Foto</strong>
      <span>Mete mais memórias da Faina, jantares ou com os patrões</span>
    `;
    btn.addEventListener('click', () => openAddPhotoModal(activeCategory !== 'todas' ? activeCategory : 'faina'));
    return btn;
  }

  function renderAll() {
    updateCategoryCounts();
    const list = filteredFotos();
    if (currentIndex >= list.length) currentIndex = 0;

    // 1. Mural Polaroid
    wallView.innerHTML = '';
    if (list.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'gallery-empty';
      const label = CATEGORY_LABELS[activeCategory] || 'esta categoria';
      empty.innerHTML = `<p>Ainda não há fotos em <strong>${label}</strong>. Queres ser o primeiro a adicionar uma?</p>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-pill btn-small btn-add-gold';
      btn.textContent = `＋ Adicionar foto em ${label}`;
      btn.addEventListener('click', () => openAddPhotoModal(activeCategory));
      empty.appendChild(btn);
      wallView.appendChild(empty);
    } else {
      list.forEach((foto, idx) => wallView.appendChild(createPolaroidElement(foto, idx)));
    }
    if (MODO_EDITAR) wallView.appendChild(createAddPhotoCard());

    // 2. Carrossel + Miniaturas
    track.innerHTML = '';
    thumbsWrap.innerHTML = '';
    if (list.length === 0) {
      counterEl.textContent = '0 / 0';
      progressEl.style.width = '0%';
      const emptySlide = document.createElement('div');
      emptySlide.className = 'carousel-slide';
      emptySlide.appendChild(createAddPhotoCard());
      track.appendChild(emptySlide);
    } else {
      list.forEach((foto, idx) => {
        const slide = document.createElement('div');
        slide.className = 'carousel-slide';
        slide.appendChild(createPolaroidElement(foto, idx));
        track.appendChild(slide);

        const thumb = document.createElement('button');
        thumb.type = 'button';
        thumb.className = 'thumb-btn';
        thumb.setAttribute('role', 'tab');
        thumb.setAttribute('aria-label', `Ver fotografia ${idx + 1}`);
        const img = document.createElement('img');
        img.src = foto.src;
        img.alt = foto.legenda;
        img.draggable = false;
        thumb.appendChild(img);
        thumb.addEventListener('click', () => goTo(idx));
        thumbsWrap.appendChild(thumb);
      });
      goTo(currentIndex);
    }
  }

  function goTo(index) {
    const list = filteredFotos();
    if (list.length === 0) return;
    currentIndex = (index + list.length) % list.length;
    track.style.transform = `translateX(-${currentIndex * 100}%)`;
    counterEl.textContent = `${currentIndex + 1} / ${list.length}`;
    thumbsWrap.querySelectorAll('.thumb-btn').forEach((el, i) => {
      el.classList.toggle('is-active', i === currentIndex);
      el.setAttribute('aria-selected', String(i === currentIndex));
    });
    elapsedMs = 0;
    progressEl.style.width = '0%';
    if (isLightboxOpen) updateLightboxContent();
  }

  function setWallMode(wall) {
    isWallMode = wall;
    wallView.hidden = !wall;
    carouselView.hidden = wall;
    slideshowToggleBtn.hidden = wall;
    viewWallBtn.classList.toggle('is-active', wall);
    viewCarouselBtn.classList.toggle('is-active', !wall);
    viewWallBtn.setAttribute('aria-pressed', String(wall));
    viewCarouselBtn.setAttribute('aria-pressed', String(!wall));
  }

  viewWallBtn.addEventListener('click', () => setWallMode(true));
  viewCarouselBtn.addEventListener('click', () => setWallMode(false));

  prevBtn.addEventListener('click', () => goTo(currentIndex - 1));
  nextBtn.addEventListener('click', () => goTo(currentIndex + 1));

  viewport.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') goTo(currentIndex - 1);
    if (e.key === 'ArrowRight') goTo(currentIndex + 1);
  });

  function attachSwipe(el, onPrev, onNext) {
    let sx = null; let sy = null;
    el.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; }, { passive: true });
    el.addEventListener('pointerup', (e) => {
      if (sx === null) return;
      const dx = e.clientX - sx; const dy = e.clientY - sy;
      sx = null; sy = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) onNext(); else onPrev();
      }
    }, { passive: true });
    el.addEventListener('pointercancel', () => { sx = null; sy = null; }, { passive: true });
  }

  attachSwipe(viewport, () => goTo(currentIndex - 1), () => goTo(currentIndex + 1));
  attachSwipe(lightboxFigure, () => goTo(currentIndex - 1), () => goTo(currentIndex + 1));

  slideshowToggleBtn.addEventListener('click', () => {
    isPaused = !isPaused;
    slideshowToggleBtn.setAttribute('aria-pressed', String(isPaused));
    slideshowIcon.textContent = isPaused ? '▶' : '❚❚';
    slideshowLabel.textContent = isPaused ? 'Retomar' : 'Pausar';
  });

  function tickSlideshow(now) {
    const dt = now - lastTick;
    lastTick = now;
    const list = filteredFotos();
    if (
      !isPaused &&
      !isWallMode &&
      !isLightboxOpen &&
      list.length > 1 &&
      !document.hidden &&
      !document.body.classList.contains('is-locked')
    ) {
      elapsedMs += dt;
      progressEl.style.width = `${Math.min(100, (elapsedMs / INTERVALO_SLIDESHOW_MS) * 100)}%`;
      if (elapsedMs >= INTERVALO_SLIDESHOW_MS) goTo(currentIndex + 1);
    }
    requestAnimationFrame(tickSlideshow);
  }

  // Lightbox
  function updateLightboxContent() {
    const list = filteredFotos();
    const foto = list[currentIndex];
    if (!foto) return;
    lightboxImg.src = foto.src;
    lightboxImg.alt = foto.legenda;
    lightboxCaption.textContent = foto.legenda;
    lightboxDate.textContent = '';
    lightboxAuthor.textContent = nomeDoAutor(foto);
    lightboxCounter.textContent = `${currentIndex + 1} / ${list.length}`;
  }

  function openLightbox(idx) {
    currentIndex = idx;
    isLightboxOpen = true;
    updateLightboxContent();
    lightbox.hidden = false;
    document.body.classList.add('lightbox-open');
    lightboxClose.focus();
  }

  function closeLightbox() {
    isLightboxOpen = false;
    lightbox.hidden = true;
    document.body.classList.remove('lightbox-open');
    elapsedMs = 0;
    progressEl.style.width = '0%';
  }

  lightboxClose.addEventListener('click', closeLightbox);
  lightboxBackdrop.addEventListener('click', closeLightbox);
  lightboxPrev.addEventListener('click', () => goTo(currentIndex - 1));
  lightboxNext.addEventListener('click', () => goTo(currentIndex + 1));

  document.addEventListener('keydown', (e) => {
    if (!isLightboxOpen) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') goTo(currentIndex - 1);
    if (e.key === 'ArrowRight') goTo(currentIndex + 1);
  });

  // Modal Adicionar Foto
  function openAddPhotoModal(defaultCat = 'faina') {
    catInput.value = defaultCat || 'faina';
    formError.hidden = true;
    githubResult.hidden = true;
    openModalFn('add-photo-modal');
  }

  openAddPhotoBtn.hidden = !MODO_EDITAR;
  openAddPhotoBtn.addEventListener('click', () => openAddPhotoModal(activeCategory !== 'todas' ? activeCategory : 'faina'));

  // Redimensionar suavemente fotos grandes antes de guardar em localStorage
  function resizeImageToDataUrl(file, callback) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 960;
        const scale = Math.min(1, maxW / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const cctx = c.getContext('2d');
        cctx.drawImage(img, 0, 0, w, h);
        callback(c.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => callback(reader.result);
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  fileInput.addEventListener('change', () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) {
      selectedDataUrl = '';
      selectedFileName = '';
      previewBox.hidden = true;
      return;
    }
    selectedFileName = file.name.replace(/\s+/g, '-').toLowerCase();
    if (!pathInput.value.trim()) pathInput.value = `fotos/${selectedFileName}`;
    resizeImageToDataUrl(file, (dataUrl) => {
      selectedDataUrl = dataUrl;
      previewImg.src = dataUrl;
      previewBox.hidden = false;
    });
  });

  photoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    formError.hidden = true;

    const legenda = captionInput.value.trim();
    const categoria = catInput.value || 'faina';
    const data = dateInput.value.trim();
    const autor = authorInput.value.trim() || 'Aluviões';
    const repoPath = pathInput.value.trim() || (selectedFileName ? `fotos/${selectedFileName}` : '');
    const previewSrc = selectedDataUrl || repoPath;

    if (!previewSrc) {
      formError.textContent = 'Escolhe uma fotografia do dispositivo ou indica o caminho (ex.: fotos/jantar1.jpg).';
      formError.hidden = false;
      return;
    }

    const tilt = Number(((Math.random() - 0.5) * 2.6).toFixed(1));
    const newFoto = {
      _localId: `foto-${Date.now()}`,
      src: previewSrc,
      legenda,
      categoria,
      data,
      autor,
      tilt,
    };

    localFotos.push(newFoto);
    writeLocalList(STORAGE_FOTOS_KEY, localFotos);

    const snippet = `{
  src: '${escapeJsString(repoPath || 'fotos/nova-foto.jpg')}',
  legenda: '${escapeJsString(legenda)}',
  categoria: '${escapeJsString(categoria)}',
  data: '${escapeJsString(data)}',
  autor: '${escapeJsString(autor)}',
  tilt: ${tilt},
},`;

    snippetCode.textContent = snippet;
    githubResult.hidden = false;

    activeCategory = 'todas';
    renderAll();
    snowEngine.burst(window.innerWidth / 2, window.innerHeight * 0.36, 42, 'confetti');

    // Limpar seleção para próxima foto
    photoForm.reset();
    selectedDataUrl = '';
    selectedFileName = '';
    previewBox.hidden = true;
  });

  copyBtn.addEventListener('click', () => copyTextWithFeedback(snippetCode.textContent, copyBtn));

  renderAll();
  setWallMode(true);
  requestAnimationFrame(tickSlideshow);
}

/* ============================================================================
   8. MURAL DE DEDICATÓRIAS DOS ALUVIÕES + MODAL "DEIXAR DEDICATÓRIA"
   ============================================================================ */
function initDedicatorias(snowEngine) {
  const localNotes = readLocalList(STORAGE_NOTES_KEY);
  const grid = document.getElementById('dedicatorias-grid');
  const openBtn = document.getElementById('open-add-note-btn');
  const form = document.getElementById('add-note-form');
  const nameInput = document.getElementById('note-name-input');
  const messageInput = document.getElementById('note-message-input');
  const resultBox = document.getElementById('note-github-result');
  const snippetCode = document.getElementById('note-snippet-code');
  const copyBtn = document.getElementById('copy-note-snippet-btn');
  const githubLink = document.getElementById('note-github-link');

  const ghUrl = githubFileUrl('dados/dedicatorias.js');
  if (ghUrl) { githubLink.href = ghUrl; githubLink.hidden = false; }

  const pinColors = ['red', 'gold', 'pine'];
  const tilts = [-1.4, 1.1, -0.8, 1.3, -1.0, 0.9];

  function render() {
    grid.innerHTML = '';
    const list = [...BASE_DEDICATORIAS, ...localNotes];

    list.forEach((note, idx) => {
      const card = document.createElement('article');
      card.className = 'note-card is-revealed';
      card.style.setProperty('--note-tilt', `${tilts[idx % tilts.length]}deg`);

      const pinColor = pinColors.includes(note.pin) ? note.pin : pinColors[idx % pinColors.length];
      const pin = document.createElement('span');
      pin.className = `note-pin note-pin-${pinColor}`;
      pin.setAttribute('aria-hidden', 'true');

      const top = document.createElement('div');
      top.className = 'note-top';
      // A etiqueta só aparece quando diz algo diferente do habitual
      if (note.etiqueta && note.etiqueta !== 'Para a CF') {
        const tag = document.createElement('span');
        tag.className = 'note-tag';
        tag.textContent = note.etiqueta;
        top.appendChild(tag);
      }

      if (note._localId) {
        const rem = document.createElement('button');
        rem.type = 'button';
        rem.className = 'note-remove-btn';
        rem.textContent = 'Remover';
        rem.addEventListener('click', (e) => {
          e.stopPropagation();
          const i = localNotes.findIndex((n) => n._localId === note._localId);
          if (i !== -1) {
            localNotes.splice(i, 1);
            writeLocalList(STORAGE_NOTES_KEY, localNotes);
            render();
          }
        });
        top.appendChild(rem);
      }

      const msg = document.createElement('p');
      msg.className = 'note-message';
      msg.textContent = `“${note.mensagem}”`;

      const footer = document.createElement('div');
      footer.className = 'note-footer';
      const author = document.createElement('span');
      author.className = 'note-author';
      author.textContent = note.nome || 'Aluvião de EI';
      footer.appendChild(author);

      if (note._localId) {
        const localPill = document.createElement('span');
        localPill.className = 'note-local-pill';
        localPill.textContent = 'Local';
        footer.appendChild(localPill);
      }

      card.appendChild(pin);
      if (top.childElementCount > 0) card.appendChild(top);
      card.appendChild(msg);
      card.appendChild(footer);
      card.appendChild(criarAutocolante(AUTOCOLANTES_NOTAS[idx % AUTOCOLANTES_NOTAS.length]));
      grid.appendChild(card);
    });
  }

  if (openBtn) {
    openBtn.addEventListener('click', () => {
      resultBox.hidden = true;
      openModalFn('add-note-modal');
    });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const nome = nameInput.value.trim() || 'Anónimo';
    const etiqueta = 'Para a CF';
    const mensagem = messageInput.value.trim();
    const pin = pinColors[Math.floor(Math.random() * pinColors.length)];

    if (!mensagem) return;

    const newNote = { _localId: `note-${Date.now()}`, nome, etiqueta, mensagem, pin };
    localNotes.push(newNote);
    writeLocalList(STORAGE_NOTES_KEY, localNotes);

    const snippet = `{
  nome: '${escapeJsString(nome)}',
  etiqueta: '${escapeJsString(etiqueta)}',
  mensagem: '${escapeJsString(mensagem)}',
  pin: '${pin}',
},`;

    snippetCode.textContent = snippet;
    resultBox.hidden = false;
    render();
    snowEngine.burst(window.innerWidth / 2, window.innerHeight * 0.4, 36, 'confetti');
    form.reset();
  });

  copyBtn.addEventListener('click', () => copyTextWithFeedback(snippetCode.textContent, copyBtn));

  render();
}

/* ============================================================================
   9. A SURPRESA FINAL (FIVE NIGHTS AT FREDDY'S)
   ============================================================================ */
function initFinalSurprise(snowEngine) {
  const revealBtn = document.getElementById('reveal-surprise-btn');
  const sealedBox = document.getElementById('surprise-sealed');
  const contentBox = document.getElementById('surprise-content');

  const cfg = CONFIG.surpresaFinal || DEFAULT_CONFIG.surpresaFinal;
  const placeholder = '[COLAR_AQUI_O_LINK_DE_TRANSFERENCIA]';

  document.getElementById('surprise-badge').textContent = cfg.badge;
  document.getElementById('surprise-game-title').textContent = cfg.titulo;
  document.getElementById('surprise-game-subtitle').textContent = cfg.subtitulo;
  document.getElementById('surprise-game-note').textContent = cfg.nota;
  document.getElementById('download-game-label').textContent = cfg.textoBotao;

  const downloadBtn = document.getElementById('download-game-btn');
  const downloadMacBtn = document.getElementById('download-game-mac-btn');
  const downloadMacLabel = document.getElementById('download-game-mac-label');
  const helperNote = document.getElementById('download-helper-note');
  downloadBtn.setAttribute('href', cfg.linkTransferencia);

  if (downloadMacBtn && cfg.linkTransferenciaMac) {
    downloadMacBtn.setAttribute('href', cfg.linkTransferenciaMac);
    if (downloadMacLabel && cfg.textoBotaoMac) downloadMacLabel.textContent = cfg.textoBotaoMac;
    downloadMacBtn.hidden = false;
  }

  revealBtn.addEventListener('click', () => {
    const rect = revealBtn.getBoundingClientRect();
    snowEngine.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 70, 'confetti');
    sealedBox.hidden = true;
    contentBox.hidden = false;
  });

  downloadBtn.addEventListener('click', (e) => {
    const href = downloadBtn.getAttribute('href') || '';
    if (!href || href.trim() === placeholder) {
      e.preventDefault();
      helperNote.hidden = false;
      helperNote.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });
}

/* ============================================================================
   10. REVEAL SUAVE & FAÍSCAS AMBIENTAIS
   ============================================================================ */
function initRevealAnimations() {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-inview'));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-inview');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  els.forEach((el) => observer.observe(el));
}

function initAmbientClickSparkles(snowEngine) {
  document.addEventListener('click', (e) => {
    if (e.target.closest('button, a, input, select, textarea, .polaroid, .note-card, .music-player, .lightbox, .modal-sheet')) {
      return;
    }
    snowEngine.burst(e.clientX, e.clientY, 12, 'sparkle');
  });
}

/* ============================================================================
   11. MOLICEIRO QUE ACOMPANHA A LEITURA DA PÁGINA
   ============================================================================ */
function initMoliceiro(prefersReducedMotion) {
  const barco = document.getElementById('moliceiro');
  if (!barco) return;
  let x = 0;

  function navegar() {
    const porDescer = document.documentElement.scrollHeight - window.innerHeight;
    const progresso = porDescer > 0 ? Math.min(1, Math.max(0, window.scrollY / porDescer)) : 0;
    const margem = 12;
    const destino = margem + progresso * (window.innerWidth - barco.offsetWidth - margem * 2);
    const falta = destino - x;

    if (Math.abs(falta) > 0.3) {
      // Desliza até ao sítio certo em vez de saltar
      x += prefersReducedMotion ? falta : falta * 0.08;
      barco.style.transform = `translateX(${x.toFixed(1)}px)`;
      if (Math.abs(falta) > 3) barco.classList.toggle('para-tras', falta < 0);
    } else {
      barco.classList.remove('para-tras');
    }
    requestAnimationFrame(navegar);
  }

  requestAnimationFrame(navegar);
}

/* ============================================================================
   12. COSTA NOVA: AS JANELAS ACENDEM-SE QUANDO O MOLICEIRO CHEGA
   ============================================================================ */
function initVila() {
  const vila = document.getElementById('vila-fim');
  if (!vila) return;
  if (!('IntersectionObserver' in window)) {
    vila.classList.add('esta-acesa');
    return;
  }
  new IntersectionObserver(
    (entradas) => {
      const agora = entradas[entradas.length - 1];
      // Acendem com a rua à vista e apagam-se quando ela sai do ecrã, para repetir
      if (agora.intersectionRatio >= 0.55) vila.classList.add('esta-acesa');
      else if (!agora.isIntersecting) vila.classList.remove('esta-acesa', 'ja-acendeu');
    },
    { threshold: [0, 0.55] }
  ).observe(vila);
  // Com tudo aceso, a máscara que revela as luzes já não faz falta
  vila.addEventListener('transitionend', () => {
    if (vila.classList.contains('esta-acesa')) vila.classList.add('ja-acendeu');
  });
}

/* ============================================================================
   13. LEITOR DE MÚSICA PEQUENINO
   Botão redondo que se abre ao passar o rato, com o teclado ou ao tocar.
   ============================================================================ */
function initLeitorPequenino() {
  const leitor = document.getElementById('music-player');
  let temporizador = null;
  let comDedo = false;

  function abrir() {
    clearTimeout(temporizador);
    leitor.classList.add('esta-aberto');
    // No telemóvel não há "tirar o rato", por isso fecha-se sozinho
    if (comDedo) temporizador = setTimeout(fechar, 4500);
  }

  function fechar() {
    clearTimeout(temporizador);
    leitor.classList.remove('esta-aberto');
  }

  leitor.addEventListener('pointerenter', (e) => { comDedo = e.pointerType !== 'mouse'; abrir(); });
  leitor.addEventListener('pointerdown', (e) => { comDedo = e.pointerType !== 'mouse'; abrir(); });
  leitor.addEventListener('pointerleave', () => { if (!comDedo) fechar(); });
  leitor.addEventListener('input', abrir);
  leitor.addEventListener('focusin', (e) => {
    if (e.target.matches(':focus-visible')) { comDedo = false; abrir(); }
  });
  leitor.addEventListener('focusout', (e) => { if (!comDedo && !leitor.contains(e.relatedTarget) && !leitor.matches(':hover')) fechar(); });
}
