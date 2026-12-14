// Depois de começar o desafio, M abre o mapa antigo; clique ou 1-5 teleporta. M/Esc fecha.
// Desenhado a 480x270 (como o jogo) e ampliado: fica em pixel art.
window.mapOpen = false;
let mapCells = [], mapHover = -1, parchment = null;
const MAP_SCENES = Object.keys(SCENES).filter((name) => name !== "inicio");
const mapCv = Object.assign(document.createElement("canvas"), { width: W, height: H });
const mctx = mapCv.getContext("2d");
// posições das zonas no pergaminho (fração da largura/altura), pela ordem de MAP_SCENES
const MAP_POS = [[0.2, 0.36], [0.5, 0.28], [0.8, 0.4], [0.66, 0.74], [0.3, 0.74]];
const INK = "#4a2f1a";

function openMap() {
  for (const n of MAP_SCENES) {
    const s = SCENES[n];
    bgs[n] ??= img(s.bg);
    for (const o of s.props ?? []) o.image ??= img(o.img);
  }
  window.mapOpen = true;
}

// ponto de chão livre: o "at" de uma saída que entra nesta cena, senão procura perto do meio de baixo
function freeSpot(name) {
  for (const s of Object.values(SCENES)) for (const e of s.exits ?? []) if (e.to === name) return e.at;
  for (let y = 250; y > 120; y -= 2) for (let d = 0; d < W / 2; d += 4)
    for (const x of [W / 2 - d, W / 2 + d]) if (walkable(x, y)) return [x, y];
  return [W / 2, H - 10];
}

function teleport(name) {
  if (!MAP_SCENES.includes(name)) return;
  go(name);
  go(name, freeSpot(name)); // go() primeiro para walkable() usar a cena nova
  window.mapOpen = false;
  say(`Foste para ${SCENES[name].nome ?? name}.`);
}

addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k === "m") {
    if (!window.mapUnlocked) return;
    window.mapOpen ? (window.mapOpen = false) : openMap();
    return;
  }
  if (!window.mapOpen) return;
  if (k === "escape") window.mapOpen = false;
  const n = MAP_SCENES[+k - 1];
  if (/^[1-9]$/.test(k) && n) teleport(n);
});
const cellAt = (e) => {
  const x = (e.clientX - ox) / view, y = (e.clientY - oy) / view;
  return mapCells.findIndex(([, cx, cy, w, h]) => x >= cx && x < cx + w && y >= cy && y < cy + h);
};
addEventListener("mousemove", (e) => { if (window.mapOpen) mapHover = cellAt(e); });
addEventListener("mousedown", (e) => {
  if (!window.mapOpen) return;
  const i = cellAt(e);
  if (i >= 0) teleport(mapCells[i][0]);
});

// pergaminho: papel amarelado com manchas e borda rasgada/queimada (gerado uma vez, aleatório fixo)
function makeParchment() {
  const c = Object.assign(document.createElement("canvas"), { width: W, height: H }), g = c.getContext("2d");
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const edge = [];
  for (let i = 0; i < 64; i++) { // contorno irregular
    const t = i / 64, side = Math.floor(t * 4), u = (t * 4) % 1, j = 4 + rnd() * 7;
    edge.push(side === 0 ? [u * W, j] : side === 1 ? [W - j, u * H] : side === 2 ? [W - u * W, H - j] : [j, H - u * H]);
  }
  g.beginPath(); edge.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
  g.fillStyle = "#e3cf9e"; g.fill();
  g.save(); g.clip();
  for (let i = 0; i < 900; i++) { // grão e manchas
    g.fillStyle = `rgba(${rnd() < 0.5 ? "120,80,30" : "255,240,200"},${0.05 + rnd() * 0.12})`;
    g.fillRect(Math.floor(rnd() * W), Math.floor(rnd() * H), 1 + Math.floor(rnd() * 3), 1 + Math.floor(rnd() * 2));
  }
  for (let i = 0; i < 6; i++) { // nódoas de café
    g.fillStyle = "rgba(140,90,40,0.10)";
    g.beginPath(); g.arc(rnd() * W, rnd() * H, 6 + rnd() * 16, 0, Math.PI * 2); g.fill();
  }
  g.lineWidth = 10; g.strokeStyle = "rgba(90,50,15,0.35)"; g.stroke(); // borda queimada
  g.lineWidth = 4; g.strokeStyle = "rgba(60,30,10,0.55)"; g.stroke();
  g.restore();
  // dobras do papel
  g.fillStyle = "rgba(100,60,20,0.12)"; g.fillRect(W / 2, 8, 1, H - 16); g.fillRect(8, H / 2, W - 16, 1);
  return c;
}

function compass(g, x, y, r) {
  g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = 1;
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    g.beginPath(); g.moveTo(x + dx * r, y + dy * r); g.lineTo(x + dy * 3, y - dx * 3); g.lineTo(x - dy * 3, y + dx * 3); g.closePath(); g.fill();
  }
  g.beginPath(); g.arc(x, y, r * 0.55, 0, Math.PI * 2); g.stroke();
  g.font = "italic bold 9px serif"; g.textAlign = "center"; g.fillText("N", x, y - r - 2);
}

function drawMap() {
  if (!window.mapOpen) return;
  parchment ??= makeParchment();
  const g = mctx, names = MAP_SCENES, tw = 84, th = tw * H / W;
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, W, H);
  g.drawImage(parchment, 0, 0);
  g.fillStyle = INK; g.textAlign = "center";
  g.font = "italic bold 16px serif"; g.fillText("Mapa", W / 2, 30);
  g.font = "italic 8px serif"; g.fillText("clica num sítio · M fecha", W / 2, 41);
  const pos = names.map((n, i) => { const [fx, fy] = MAP_POS[i] ?? [0.5, 0.5]; return [fx * W, fy * H]; });
  compass(g, W - 40, H - 40, 14);
  mapCells = names.map((n, i) => {
    const s = SCENES[n], [cx, cy] = pos[i], x = Math.round(cx - tw / 2), y = Math.round(cy - th / 2), k = tw / W;
    g.save(); g.filter = "sepia(1) contrast(0.85) brightness(1.05)";
    g.setTransform(k, 0, 0, k, x, y);
    if (bgs[n]?.complete) g.drawImage(bgs[n], 0, 0);
    for (const o of s.props ?? []) {
      if (!window.isPuzzleElementVisible?.(o)) continue;
      if (o.image?.complete) g.drawImage(o.image, o.x, o.y);
    }
    g.restore();
    g.lineWidth = i === mapHover ? 2.5 : 1.5; g.strokeStyle = INK; g.strokeRect(x - 1, y - 1, tw + 2, th + 2);
    g.fillStyle = INK; g.font = "italic 9px serif"; g.textAlign = "center";
    g.fillText(`${["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"][i]} · ${s.nome ?? n}`, cx, y + th + 10);
    if (n === sceneName) { // X vermelho: estás aqui
      g.strokeStyle = "#a3201a"; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(cx - 6, cy - 6); g.lineTo(cx + 6, cy + 6); g.moveTo(cx + 6, cy - 6); g.lineTo(cx - 6, cy + 6); g.stroke();
      g.fillStyle = "#a3201a"; g.font = "italic bold 8px serif"; g.fillText("estás aqui", cx, y - 4);
    }
    return [n, x, y, tw, th];
  });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "rgba(10,8,5,0.85)"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(mapCv, ox, oy, W * view, H * view);
}
