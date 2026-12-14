// Aluvião — anda pelas cenas (fundos 480x270 em scenes.js).
const STEP_MS = 140;                 // frame de andar
const RUN = 1.8;                     // Shift: multiplicador de velocidade e passo
const BREATH_MS = 1200;              // parado: meia respiração (tronco desce 1 px)
const HIP = 37;                      // linha do sprite onde começam as pernas
const DROP_WALK_PER_S = 0.05;        // 5% por segundo a andar
const DROP_RUN_PER_S = 0.20;         // 20% por segundo a correr
const PICKUP = 10;                   // distância (px do sprite) para apanhar com E
const WALK = 43;                     // velocidade em px do sprite por segundo
const FW = 32, FH = 48;              // frame do sprite; na folha cada um tem 1 px de margem (anti-bleed)
const W = 480, H = 270;              // tamanho do mundo = fundo

const canvas = document.getElementById("c");
const ctx = canvas.getContext("2d");
const gameIntro = document.getElementById("game-intro");
const trainingIntro = document.getElementById("training-intro");
const gameIntroCopy = document.getElementById("game-intro-copy");
const gameIntroArt = document.getElementById("game-intro-art").getContext("2d");
const initialCodeDisplay = document.getElementById("initial-code-display");
const initialCodeFeedback = document.getElementById("initial-code-feedback");
const GAME_INTRO_TEXT = "Neste pequeno jogo, terão de ajudar um aluvião a completar um edital. O jogo é composto por 5 zonas, que deverão ser visitadas pela ordem correta. Em cada zona, será necessário encontrar um código e introduzi-lo utilizando as teclas numéricas. Após a introdução correta do código, será apresentada uma pista que permitirá avançar para a zona seguinte.\n\nCada zona tem um ou mais possíveis desafios!";
const INITIAL_TRAINING_CODE = "1234";
gameIntroCopy.textContent = GAME_INTRO_TEXT;
const img = (src) => Object.assign(new Image(), { src });
const sheet = img("assets/player.png");

const keys = new Set();
let presentPopupOpen = false, presentGame = null;
let terminalPopupOpen = false, terminalInput = "", terminalOutput = [];
let terminalTabIndex = -1, terminalTabMatches = [];
let pingPongPopupOpen = false, pingPongGame = null;
let santaPopupOpen = false, santaGame = null;
let grinchPopupOpen = false, grinchGame = null;
let challengeStartedAt = null, gameIntroOpen = true;
let initialCodeBuffer = "", codeBuffer = "";
let availableClues = [], gameDataReady = false;
let activePuzzleScene = null, completionPopupOpen = false, completionTimeMs = null, currentClue = "";
const completedPuzzleScenes = new Set();
window.mapUnlocked = false;
function puzzleIsAvailable(name) {
  return activePuzzleScene === name || completedPuzzleScenes.has(name);
}
function puzzleElementIsVisible(element) {
  return (!element.puzzle || puzzleIsAvailable(element.puzzle))
    && (!element.variant || selectedChallengeByScene[element.puzzle] === element.variant);
}
function startChallenge() {
  if (sceneName !== "inicio" || challengeStartedAt !== null) return;
  const now = performance.now();
  challengeStartedAt = now;
  window.mapUnlocked = true;
  revealNextPuzzle();
}
function submitInitialCode() {
  if (!gameDataReady) {
    initialCodeFeedback.textContent = "A carregar pistas...";
    return;
  }
  if (initialCodeBuffer !== INITIAL_TRAINING_CODE) {
    initialCodeBuffer = "";
    initialCodeDisplay.textContent = "· · · ·";
    initialCodeFeedback.textContent = "Código incorreto. Tenta novamente.";
    return;
  }
  initialCodeBuffer = "";
  initialCodeDisplay.textContent = "✓ ✓ ✓ ✓";
  startChallenge();
}
function revealNextPuzzle() {
  if (!availableClues.length) throw new Error("Não há mais pistas para desbloquear puzzles.");
  const index = Math.floor(Math.random() * availableClues.length);
  const [clue] = availableClues.splice(index, 1);
  activePuzzleScene = clue.scene;
  currentClue = clue.texto;
}
function submitGameCode(value) {
  if (!activePuzzleScene || sceneName !== activePuzzleScene) {
    say("Ainda não tens uma pista para esta zona.", 4000);
    return;
  }
  if (!puzzleIsSolved(activePuzzleScene)) {
    say("Completa o puzzle para poderes introduzir o código.", 4000);
    return;
  }
  if (value !== puzzleCodeByScene[activePuzzleScene]) {
    say("Código incorreto. Tenta novamente.", 3000);
    return;
  }
  completedPuzzleScenes.add(activePuzzleScene);
  if (completedPuzzleScenes.size === PUZZLE_SCENES.length) {
    completionTimeMs = performance.now() - challengeStartedAt;
    completionPopupOpen = true;
    activePuzzleScene = null;
    currentClue = "";
    return;
  }
  revealNextPuzzle();
}
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (gameIntroOpen) {
    if (k === "e" && !e.repeat) gameIntroOpen = false;
    e.preventDefault();
    e.stopImmediatePropagation();
    return;
  }
  if (santaPopupOpen) {
    if (k === "escape") {
      santaPopupOpen = false;
      keys.clear();
    } else if (santaGame?.state === "playing" && (k === "arrowup" || k === "w")) {
      moveSantaRamp(-1);
    } else if (santaGame?.state === "playing" && (k === "arrowdown" || k === "s")) {
      moveSantaRamp(1);
    } else if (santaGame?.state === "playing" && k === " " && !e.repeat && santaGame.jumpHeight === 0) {
      santaGame.jumpVelocity = 310;
    } else if (k === "e" && !e.repeat && santaGame?.state === "failed") {
      keys.clear();
      startSantaGame(performance.now());
    } else if (santaGame?.state === "playing" && ["arrowleft", "a", "arrowright", "d"].includes(k)) {
      keys.add(k);
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    return;
  }
  if (grinchPopupOpen) {
    if (k === "escape") {
      grinchPopupOpen = false;
      keys.clear();
    } else if (grinchGame?.state === "failed" && k === "e" && !e.repeat) {
      startGrinchGame(performance.now());
    } else if (grinchGame?.state === "complete" && k === "e" && !e.repeat) {
      grinchPopupOpen = false;
    } else if (grinchGame?.state === "playing" && ["arrowup", "w", "arrowdown", "s", "arrowleft", "a", "arrowright", "d"].includes(k)) {
      keys.add(k);
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    return;
  }
  if (pingPongPopupOpen) {
    if (k === "escape") {
      pingPongPopupOpen = false;
      keys.clear();
    } else if (pingPongGame?.state === "failed" && k === "e" && !e.repeat) {
      startPingPongGame(performance.now());
    } else if (pingPongGame?.state === "complete" && k === "e" && !e.repeat) {
      pingPongPopupOpen = false;
    } else if (pingPongGame?.state === "playing" && ["arrowup", "w", "arrowdown", "s"].includes(k)) {
      keys.add(k);
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    return;
  }
  if (terminalPopupOpen) {
    if (k === "escape") {
      terminalPopupOpen = false;
      keys.clear();
    } else if (k === "enter") {
      runTerminalCommand();
    } else if (k === "tab") {
      completeTerminalInput(e.shiftKey);
    } else if (k === "backspace") {
      terminalInput = terminalInput.slice(0, -1);
      resetTerminalCompletion();
    } else if (k.length === 1 && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
      terminalInput += e.key;
      resetTerminalCompletion();
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    return;
  }
  if (presentPopupOpen) {
    keys.clear();
    if (k === "escape") presentPopupOpen = false;
    else if (presentGame?.state === "guess" && (k === "arrowleft" || k === "a")) {
      presentGame.selectedSlot = (presentGame.selectedSlot + 2) % 3;
    } else if (presentGame?.state === "guess" && (k === "arrowright" || k === "d")) {
      presentGame.selectedSlot = (presentGame.selectedSlot + 1) % 3;
    } else if (k === "e" && !e.repeat && presentGame?.state === "guess") {
      choosePresentSlot(presentGame.selectedSlot);
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    return;
  }
  if (completionPopupOpen) {
    if (k === "e" || k === "escape") completionPopupOpen = false;
    e.preventDefault();
    e.stopImmediatePropagation();
    return;
  }
  if (sceneName === "inicio" && challengeStartedAt === null) {
    if (k === "delete" || k === "backspace") {
      initialCodeBuffer = "";
      initialCodeDisplay.textContent = "· · · ·";
      initialCodeFeedback.textContent = "";
      e.preventDefault();
      return;
    }
    if (/^\d$/.test(k) && !e.repeat) {
      if (!gameDataReady) {
        initialCodeFeedback.textContent = "A carregar pistas...";
        e.preventDefault();
        return;
      }
      initialCodeBuffer += k;
      initialCodeDisplay.textContent = [...initialCodeBuffer.padEnd(4, "·")].join(" ");
      initialCodeFeedback.textContent = "";
      e.preventDefault();
      if (initialCodeBuffer.length === 4) submitInitialCode();
      return;
    }
  }
  if (k === "m" && !window.mapUnlocked) {
    e.preventDefault();
    say("O mapa está bloqueado. Começa o desafio para desbloquear M.");
    return;
  }
  if (challengeStartedAt !== null && !window.mapOpen && (k === "delete" || k === "backspace")) {
    codeBuffer = "";
    e.preventDefault();
    return;
  }
  if (challengeStartedAt !== null && !window.mapOpen && /^\d$/.test(k) && !e.repeat) {
    codeBuffer += k;
    e.preventDefault();
    if (codeBuffer.length === 4) {
      const submittedCode = codeBuffer;
      codeBuffer = "";
      submitGameCode(submittedCode);
    }
    return;
  }
  keys.add(k);
  if (k === "e" && !e.repeat && !window.mapOpen) interact();
});
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
addEventListener("blur", () => keys.clear());
document.addEventListener("visibilitychange", () => { if (document.hidden) keys.clear(); });
const held = (a, b) => keys.has(a) || keys.has(b);

// ecrã: mundo ampliado para caber na janela, com barras
let view = 1, ox = 0, oy = 0;
const resize = () => {
  canvas.width = innerWidth; canvas.height = innerHeight;
  view = Math.min(canvas.width / W, canvas.height / H);
  ox = Math.floor((canvas.width - W * view) / 2); oy = Math.floor((canvas.height - H * view) / 2);
};
addEventListener("resize", resize); resize();
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

let sceneName = "inicio", scene = SCENES[sceneName];
const PUZZLE_SCENES = ["fundo1", "fundo2", "fundo3", "fundo4", "fundo5"];
const CHALLENGE_VARIANTS = {
  fundo1: ["banner", "person"],
  fundo2: ["snowman"],
  fundo3: ["crowd", "pingpong"],
  fundo4: ["follow-present", "terminal"],
  fundo5: ["santa", "grinch"],
};
const selectedChallengeByScene = Object.fromEntries(PUZZLE_SCENES.map((name) => {
  const variants = CHALLENGE_VARIANTS[name];
  return [name, variants[Math.floor(Math.random() * variants.length)]];
}));
window.isPuzzleElementVisible = puzzleElementIsVisible;
const bgs = {};
const scaleAt = (y, area = scene) => Math.max(0.05, area.k * (y - area.horizon)); // px do fundo por px do sprite

const detiCode = createChallengeCode("deti");
const poster = createChallengePoster(detiCode);
// pano pendurado na parede: (x, y) = canto de cima à esquerda; slope = inclinação da fachada (px por px)
function drawWallBanner() {
  const b = scene.banner;
  if (!b || selectedChallengeByScene.fundo1 !== "banner" || !poster.complete || !puzzleIsAvailable("fundo1")) return;
  ctx.setTransform(view, view * b.slope, 0, view, ox + b.x * view, oy + b.y * view); // inclina com a parede, sem deformar o QR
  ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(3, 5, 97, 44);                   // sombra na parede
  ctx.fillStyle = "#342c24"; ctx.fillRect(9.5, -1, 1, 4); ctx.fillRect(89.5, -1, 1, 4); // cordas
  ctx.fillStyle = "#8a8f96"; ctx.fillRect(9, -2, 2, 1); ctx.fillRect(89, -2, 2, 1);    // pregos
  ctx.drawImage(poster, 0, 0);
  for (let u = 6; u < 60; u += 11) { // pregas do pano (fora do QR)
    ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.fillRect(u, 7, 2, 36);
    ctx.fillStyle = "rgba(255,255,255,0.08)"; ctx.fillRect(u + 2, 7, 2, 36);
  }
}

const inPoly = (x, y, p) => {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i], [xj, yj] = p[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
const pointWalkable = (x, y, area = scene) => x >= 0 && x < W && y >= 0 && y < H
  && area.floor.some((p) => inPoly(x, y, p)) && !area.block.some((p) => inPoly(x, y, p))
  && !(area.props ?? []).some((o) => puzzleElementIsVisible(o) && inRect(x, y, o.foot))
  && !(area.crowd ?? []).some((o) => puzzleElementIsVisible(o) && inRect(x, y, o.foot));
const footHalfW = (y, area = scene) => 5 * scaleAt(y, area); // meia largura da base dos pés em px do fundo
const walkable = (x, y, area = scene) => {
  const hw = footHalfW(y, area);
  return pointWalkable(x - hw, y, area) && pointWalkable(x, y, area) && pointWalkable(x + hw, y, area);
};

function go(name, at) {
  sceneName = name; scene = SCENES[name];
  bgs[name] ??= img(scene.bg);
  for (const o of scene.props ?? []) o.image ??= img(o.img);
  if (!at) { // sem ponto de entrada: meio do primeiro polígono de chão
    const p = scene.floor[0];
    at = [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length];
  }
  [player.x, player.y] = at;
}
const inRect = (x, y, [rx, ry, rw, rh]) => x >= rx && x < rx + rw && y >= ry && y < ry + rh;

const ARISTIDES_GROUP_CENTERS = [48, 168, 300, 432]; // da esquerda para a direita; o número de pessoas forma o código
const ARISTIDES_FORMATION = [[-12, 0], [12, 0], [-24, 10], [0, 10], [24, 10]];
const ARISTIDES_LINES = [
  "Quanto tá o jogo?", "Já começou?", "Foi falta!", "Que golo!",
  "Quem marcou?", "Está 0-0?", "Boa defesa!", "Vamos ao café?",
];

let aristidesCode = "";
function randomAristidesGroupSizes() {
  const key = "challenge-code-aristides";
  const previous = sessionStorage.getItem(key);
  let sizes, code;
  do {
    const values = new Uint8Array(4);
    crypto.getRandomValues(values);
    sizes = Array.from(values, (value) => 2 + value % 4);
    code = sizes.join("");
  } while (code === previous);
  sessionStorage.setItem(key, code);
  aristidesCode = code;
  return sizes;
}

function personSprite(person) {
  const sprite = Object.assign(document.createElement("canvas"), { width: 18, height: 32 });
  const g = sprite.getContext("2d");
  g.imageSmoothingEnabled = false;
  g.fillStyle = "#1c2026";
  g.fillRect(5, 2, 8, 8);
  g.fillStyle = person.hair;
  g.fillRect(5, 1, 8, 4);
  if (person.hairStyle === 1) g.fillRect(4, 3, 2, 4);
  if (person.hairStyle === 2) g.fillRect(11, 2, 3, 4);
  if (person.facingBack) {
    g.fillStyle = person.hair;
    g.fillRect(5, 3, 8, 8);
  } else {
    g.fillStyle = person.skin;
    g.fillRect(6, 4, 6, 7);
    g.fillRect(5, 6, 1, 3);
    g.fillRect(12, 6, 1, 3);
    g.fillStyle = "#25252a";
    g.fillRect(7, 7, 1, 1);
    g.fillRect(10, 7, 1, 1);
  }
  g.fillStyle = person.skin;
  g.fillRect(8, 11, 3, 2);

  g.fillStyle = "#25252a";
  g.fillRect(3, 12, 12, 10);
  g.fillStyle = "#f7f6f0";
  g.fillRect(4, 13, 10, 8);
  g.fillRect(2, 13, 2, 5);
  g.fillRect(14, 13, 2, 5);
  g.fillStyle = person.skin;
  g.fillRect(2, 18, 2, 3);
  g.fillRect(14, 18, 2, 3);

  g.fillStyle = "#20242b";
  g.fillRect(5, 21, 8, 8);
  g.fillStyle = person.trousers;
  g.fillRect(6, 22, 6, 6);
  g.fillStyle = "#242329";
  g.fillRect(4, 29, 5, 2);
  g.fillRect(10, 29, 5, 2);
  return sprite;
}

function makeAristidesCrowd() {
  const sizes = randomAristidesGroupSizes();
  const skinTones = ["#d9a17c", "#efc49b", "#9d694b"];
  const hairColors = ["#241e1b", "#4b3023", "#9b7644"];
  const trouserColors = ["#303746", "#3a302a", "#252a30"];
  const groups = sizes.map((size, groupIndex) => {
    const positions = ARISTIDES_FORMATION.slice(0, size);
    return positions.map(([offsetX, offsetY]) => {
      const person = {
        x: ARISTIDES_GROUP_CENTERS[groupIndex] + offsetX,
        y: 203 + offsetY,
        foot: [ARISTIDES_GROUP_CENTERS[groupIndex] + offsetX - 5, 203 + offsetY - 2, 10, 2],
        puzzle: "fundo3",
        variant: "crowd",
        skin: skinTones[Math.floor(Math.random() * skinTones.length)],
        hair: hairColors[Math.floor(Math.random() * hairColors.length)],
        trousers: trouserColors[Math.floor(Math.random() * trouserColors.length)],
        hairStyle: Math.floor(Math.random() * 3),
        facingBack: Math.random() < 0.3,
      };
      person.sprite = personSprite(person);
      return person;
    });
  });

  const order = [0, 1, 2, 3];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const speakers = 2 + Math.floor(Math.random() * 2);
  for (const groupIndex of order.slice(0, speakers)) {
    const group = groups[groupIndex];
    const person = group[Math.floor(Math.random() * group.length)];
    person.dialogue = ARISTIDES_LINES[Math.floor(Math.random() * ARISTIDES_LINES.length)];
  }
  return groups;
}

const aristidesGroups = makeAristidesCrowd();
const aristidesCrowd = aristidesGroups.flat();
const pingPongOpponent = {
  x: 240,
  y: 218,
  foot: [235, 216, 10, 2],
  puzzle: "fundo3",
  variant: "pingpong",
  skin: "#d9a17c",
  hair: "#241e1b",
  trousers: "#303746",
  hairStyle: 0,
  facingBack: false,
};
pingPongOpponent.sprite = personSprite(pingPongOpponent);
const opponentMark = pingPongOpponent.sprite.getContext("2d");
opponentMark.fillStyle = "#18222a";
opponentMark.font = "bold 5px monospace";
opponentMark.fillText("CT", 5, 19);
SCENES.fundo3.crowd = selectedChallengeByScene.fundo3 === "crowd" ? aristidesCrowd : [pingPongOpponent];

const presentWorldPositions = [
  { x: 190, y: 221 },
  { x: 218, y: 221 },
  { x: 246, y: 221 },
];
const complexTerminal = { x: 215, y: 201, foot: [206, 194, 18, 7], puzzle: "fundo4", variant: "terminal" };

function makePresentSprite(open = false) {
  const sprite = Object.assign(document.createElement("canvas"), { width: 18, height: 18 });
  const g = sprite.getContext("2d");
  g.imageSmoothingEnabled = false;
  if (open) {
    g.fillStyle = "#822434"; g.fillRect(2, 9, 14, 8);
    g.fillStyle = "#c43b45"; g.fillRect(3, 10, 12, 6);
    g.fillStyle = "#f3d16f"; g.fillRect(8, 9, 3, 7);
    g.fillStyle = "#ffe89a"; g.fillRect(5, 6, 8, 2);
    g.fillStyle = "#b82e3e"; g.fillRect(1, 3, 7, 3);
    g.fillStyle = "#d94a4f"; g.fillRect(9, 2, 8, 4);
    g.fillStyle = "#f3d16f"; g.fillRect(8, 3, 2, 3);
  } else {
    g.fillStyle = "#822434"; g.fillRect(2, 7, 14, 10);
    g.fillStyle = "#c43b45"; g.fillRect(3, 8, 12, 8);
    g.fillStyle = "#f3d16f"; g.fillRect(8, 7, 3, 10);
    g.fillStyle = "#e9c25e"; g.fillRect(1, 5, 16, 3);
    g.fillStyle = "#f3d16f"; g.fillRect(7, 3, 2, 3); g.fillRect(10, 3, 2, 3);
    g.fillRect(5, 2, 3, 2); g.fillRect(11, 2, 3, 2); g.fillRect(8, 1, 3, 2);
  }
  return sprite;
}

const presentSprite = makePresentSprite();
const openedPresentSprite = makePresentSprite(true);
const santaNpc = { x: 240, y: 228, foot: [232, 224, 16, 5], puzzle: "fundo5" };
const grinchGift = { x: 240, y: 228, foot: [231, 224, 18, 5], puzzle: "fundo5" };
const detiNpc = { x: 214, y: 238, foot: [207, 234, 14, 4], puzzle: "fundo1", variant: "person" };
SCENES.fundo1.crowd = [detiNpc];
SCENES.fundo5.crowd = [selectedChallengeByScene.fundo5 === "santa" ? santaNpc : grinchGift];

function makeSantaSprite() {
  const sprite = Object.assign(document.createElement("canvas"), { width: 24, height: 36 });
  const g = sprite.getContext("2d");
  g.imageSmoothingEnabled = false;
  g.fillStyle = "#25232a"; g.fillRect(5, 6, 14, 11);
  g.fillStyle = "#b6313d"; g.fillRect(6, 2, 12, 8); g.fillRect(8, 0, 9, 3);
  g.fillStyle = "#f4ead6"; g.fillRect(5, 8, 14, 3); g.fillRect(17, 1, 4, 4);
  g.fillStyle = "#e9bd91"; g.fillRect(8, 9, 9, 7);
  g.fillStyle = "#f8f2e7"; g.fillRect(6, 13, 13, 7); g.fillRect(4, 15, 4, 4);
  g.fillStyle = "#30252a"; g.fillRect(10, 11, 1, 1); g.fillRect(15, 11, 1, 1);
  g.fillStyle = "#b6313d"; g.fillRect(5, 19, 14, 12);
  g.fillRect(2, 20, 4, 8); g.fillRect(18, 20, 4, 8);
  g.fillStyle = "#f4ead6"; g.fillRect(2, 27, 4, 3); g.fillRect(18, 27, 4, 3);
  g.fillStyle = "#28252b"; g.fillRect(5, 30, 6, 4); g.fillRect(13, 30, 6, 4);
  g.fillStyle = "#e5c76d"; g.fillRect(5, 25, 14, 2); g.fillRect(11, 24, 2, 4);
  g.fillStyle = "#f4ead6"; g.fillRect(11, 18, 2, 2); g.fillRect(11, 21, 2, 2);
  return sprite;
}

function makeDetiPersonSprite() {
  const sprite = Object.assign(document.createElement("canvas"), { width: 20, height: 36 });
  const g = sprite.getContext("2d");
  g.imageSmoothingEnabled = false;
  g.fillStyle = "#14151a";
  g.fillRect(4, 3, 12, 2);
  g.fillRect(6, 0, 8, 4);
  g.fillStyle = "#d7b18b";
  g.fillRect(7, 5, 6, 7);
  g.fillStyle = "#272027";
  g.fillRect(7, 4, 6, 2);
  g.fillRect(6, 7, 1, 3);
  g.fillRect(13, 7, 1, 3);
  g.fillRect(4, 12, 12, 15);
  g.fillRect(2, 14, 3, 11);
  g.fillRect(15, 14, 3, 11);
  g.fillStyle = "#e7dfd1";
  g.fillRect(8, 12, 4, 10);
  g.fillStyle = "#7a2631";
  g.fillRect(9, 14, 2, 7);
  g.fillStyle = "#17171c";
  g.fillRect(5, 27, 4, 7);
  g.fillRect(11, 27, 4, 7);
  g.fillRect(4, 33, 6, 2);
  g.fillRect(10, 33, 6, 2);
  return sprite;
}

function makeCoalSprite() {
  const sprite = Object.assign(document.createElement("canvas"), { width: 20, height: 18 });
  const g = sprite.getContext("2d");
  g.imageSmoothingEnabled = false;
  g.fillStyle = "#24242c"; g.fillRect(4, 5, 12, 10); g.fillRect(7, 2, 7, 4); g.fillRect(2, 8, 4, 5);
  g.fillStyle = "#41424c"; g.fillRect(6, 6, 4, 3); g.fillRect(12, 9, 3, 3);
  g.fillStyle = "#85828a"; g.fillRect(7, 6, 2, 1);
  return sprite;
}

const santaSprite = makeSantaSprite();
const detiPersonSprite = makeDetiPersonSprite();
const coalSprite = makeCoalSprite();

function drawProp(o) {
  ctx.setTransform(view, 0, 0, view, ox, oy);
  if (o.image.complete) ctx.drawImage(o.image, o.x, o.y);
}

// "sal" = a neve a cair (px do fundo), por cima de tudo
const sal = Array.from({ length: 140 }, () => ({
  x: Math.random() * W, y: Math.random() * H, v: 8 + Math.random() * 14, f: Math.random() * 6, big: Math.random() < 0.2,
}));
function drawSal(dt, t) {
  ctx.setTransform(view, 0, 0, view, ox, oy);
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (const g of sal) {
    g.y += g.v * dt;
    if (g.y > H) { g.y = -2; g.x = Math.random() * W; }
    const x = g.x + Math.sin(t * 1.3 + g.f) * 3; // abana com o vento
    ctx.fillRect(Math.round(x), Math.round(g.y), g.big ? 2 : 1, g.big ? 2 : 1);
  }
}

const player = { x: 0, y: 0, dir: 0, walkT: 0, run: false }; // dir = linha da folha: 0 baixo, 1 cima, 2 direita, 3 esquerda
let hasBook = true;
const items = []; // itens no chão: {scene, x, y, name, art, onPick}
const inventory = new Set();
const snowmanCode = createChallengeCode("snowman");
const fotosinteseCode = createChallengeCode("fotosintese");
sessionStorage.removeItem("challenge-result-complex");
sessionStorage.removeItem("challenge-opened-gift-complex");
const presentCode = createChallengeCode("complex");
const pingPongCode = createChallengeCode("caixa-pingpong");
const terminalFiles = ["naoo_ler.txt", "supersecreto.enc", "codigo.txt"];
function terminalFileContents(name) {
  switch (name) {
    case "naoo_ler.txt":
      return "Não era para ler.";
    case "supersecreto.enc":
      return "01001000 01100101 01101100 01110000 00100000 01101101 01100101";
    case "codigo.txt":
      return presentCode;
    default:
      return null;
  }
}
const puzzleCodeByScene = {
  fundo1: detiCode,
  fundo2: snowmanCode,
  fundo3: selectedChallengeByScene.fundo3 === "pingpong" ? pingPongCode : aristidesCode,
  fundo4: presentCode,
  fundo5: fotosinteseCode,
};
let presentChallengeComplete = false, openedPresentIndex = 0;
let terminalChallengeComplete = false;
let pingPongChallengeComplete = false;
let detiTalkCount = 0, detiChallengeComplete = false;
let detiSpeech = "", detiSpeechUntil = 0;
let snowmanComplete = false;
let snowmanSpeech = "", snowmanSpeechUntil = 0;
let santaTalked = false, santaChallengeComplete = false;
let grinchChallengeComplete = false;
let santaSpeech = "", santaSpeechUntil = 0;
let msg = "", msgUntil = 0;
let last = 0;

function puzzleIsSolved(name) {
  switch (name) {
    case "fundo1":
      return selectedChallengeByScene.fundo1 === "banner" || detiChallengeComplete;
    case "fundo3":
      return selectedChallengeByScene.fundo3 === "crowd" || pingPongChallengeComplete;
    case "fundo2":
      return snowmanComplete;
    case "fundo4":
      return selectedChallengeByScene.fundo4 === "follow-present" ? presentChallengeComplete : terminalChallengeComplete;
    case "fundo5":
      return selectedChallengeByScene.fundo5 === "santa" ? santaChallengeComplete : grinchChallengeComplete;
    default:
      return false;
  }
}

function resetTerminalCompletion() {
  terminalTabIndex = -1;
  terminalTabMatches = [];
}
function completeTerminalInput(reverse = false) {
  if (!terminalTabMatches.length) {
    const fragment = terminalInput.split(/\s+/).at(-1) ?? "";
    const hasCommandSeparator = /\s/.test(terminalInput);
    terminalTabMatches = hasCommandSeparator
      ? terminalFiles.filter((name) => name.startsWith(fragment))
      : ["ls", "cat"].filter((name) => name.startsWith(fragment));
    if (!terminalTabMatches.length) return;
  }
  terminalTabIndex = terminalTabIndex < 0
    ? reverse ? terminalTabMatches.length - 1 : 0
    : (terminalTabIndex + (reverse ? terminalTabMatches.length - 1 : 1)) % terminalTabMatches.length;
  const words = terminalInput.split(/\s+/);
  words[words.length - 1] = terminalTabMatches[terminalTabIndex];
  terminalInput = words.join(" ");
}
function runTerminalCommand() {
  const command = terminalInput.trim();
  terminalInput = "";
  resetTerminalCompletion();
  if (!command) return;
  terminalOutput.push(`> ${command}`);
  const [name, ...args] = command.split(/\s+/);
  if (name === "ls") {
    if (args.length > 1 || (args.length === 1 && !terminalFiles.includes(args[0]))) {
      terminalOutput.push(`ls: não existe: ${args.at(-1)}`);
    } else {
      terminalOutput.push(args.length ? args[0] : terminalFiles.join("   "));
    }
  } else if (name === "cat") {
    if (!args.length) {
      terminalOutput.push("cat: falta indicar um ficheiro");
    } else {
      for (const file of args) {
        const content = terminalFileContents(file);
        if (content === null) {
          terminalOutput.push(`cat: ${file}: ficheiro inexistente`);
          continue;
        }
        terminalOutput.push(...content.split("\n"));
        if (file === "codigo.txt") terminalChallengeComplete = true;
      }
    }
  } else {
    terminalOutput.push(`${name}: comando não encontrado`);
  }
  terminalOutput = terminalOutput.slice(-14);
}
function openTerminal() {
  terminalPopupOpen = true;
  terminalInput = "";
  keys.clear();
}
function resetPingPongRally(game, direction) {
  game.leftY = 0.5;
  game.rightY = 0.5;
  game.ball = {
    x: 0.5,
    y: 0.36 + Math.random() * 0.28,
    vx: 0.68 * direction,
    vy: (Math.random() - 0.5) * 0.48,
  };
  game.aiOffset = (Math.random() - 0.5) * 0.34;
}
function startPingPongGame(now) {
  keys.clear();
  pingPongGame = {
    state: "playing",
    scoreEI: 0,
    scoreCT: 0,
    lastUpdate: now,
    rallyCount: 0,
    message: "",
    messageUntil: 0,
  };
  resetPingPongRally(pingPongGame, 1);
}
function openPingPongGame() {
  pingPongPopupOpen = true;
  keys.clear();
  if (pingPongChallengeComplete) {
    pingPongGame = { state: "complete", scoreEI: 1, scoreCT: 0, message: "", messageUntil: 0 };
  } else if (!pingPongGame || pingPongGame.state === "failed") {
    startPingPongGame(performance.now());
  } else {
    pingPongGame.lastUpdate = performance.now();
  }
}
function finishPingPongGame() {
  pingPongChallengeComplete = true;
  pingPongGame.scoreEI = 1;
  pingPongGame.scoreCT = 0;
  pingPongGame.state = "complete";
}
function updatePingPongGame(now) {
  if (!pingPongPopupOpen || pingPongGame?.state !== "playing") return;
  const dt = Math.min(0.05, Math.max(0, (now - pingPongGame.lastUpdate) / 1000));
  pingPongGame.lastUpdate = now;
  const playerDirection = Number(held("s", "arrowdown")) - Number(held("w", "arrowup"));
  pingPongGame.leftY = clamp(pingPongGame.leftY + playerDirection * 0.9 * dt, 0.13, 0.87);

  const ball = pingPongGame.ball;
  if (ball.vx > 0) {
    const timeToPaddle = Math.max(0, (0.94 - ball.x) / ball.vx);
    let predictedY = ball.y + ball.vy * timeToPaddle;
    const reflected = ((predictedY % 2) + 2) % 2;
    predictedY = reflected > 1 ? 2 - reflected : reflected;
    const targetY = clamp(predictedY + pingPongGame.aiOffset, 0.13, 0.87);
    const correction = clamp(targetY - pingPongGame.rightY, -0.48 * dt, 0.48 * dt);
    pingPongGame.rightY = clamp(pingPongGame.rightY + correction, 0.13, 0.87);
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  if (ball.y <= 0.035 || ball.y >= 0.965) {
    ball.y = clamp(ball.y, 0.035, 0.965);
    ball.vy *= -1;
  }

  const paddleHalfHeight = 0.135;
  if (ball.vx < 0 && ball.x <= 0.075) {
    const offset = (ball.y - pingPongGame.leftY) / paddleHalfHeight;
    if (Math.abs(offset) <= 1) {
      ball.x = 0.075;
      ball.vx = Math.abs(ball.vx);
      ball.vy = clamp(ball.vy + offset * 0.34, -0.78, 0.78);
      pingPongGame.rallyCount++;
      pingPongGame.aiOffset = (Math.random() - 0.5) * 0.42;
    } else {
      pingPongGame.scoreEI = 0;
      pingPongGame.scoreCT = 0;
      pingPongGame.message = "Golo do CT! Recomeça a 0–0.";
      pingPongGame.messageUntil = now + 1300;
      resetPingPongRally(pingPongGame, -1);
    }
  } else if (ball.vx > 0 && ball.x >= 0.925) {
    const offset = (ball.y - pingPongGame.rightY) / paddleHalfHeight;
    if (Math.abs(offset) <= 1) {
      ball.x = 0.925;
      ball.vx = -Math.abs(ball.vx);
      ball.vy = clamp(ball.vy + offset * 0.3, -0.72, 0.72);
    } else {
      finishPingPongGame();
    }
  }
}
const nearPingPongOpponent = () => sceneName === "fundo3"
  && selectedChallengeByScene.fundo3 === "pingpong"
  && puzzleIsAvailable("fundo3")
  && Math.hypot(player.x - pingPongOpponent.x, player.y - pingPongOpponent.y) < PICKUP * scaleAt(player.y) * 2.2;

function loadClues() {
  return fetch("pistas.json").then((response) => {
    if (!response.ok) throw new Error(`Não foi possível carregar pistas.json (${response.status}).`);
    return response.json();
  }).then((data) => {
    if (!data || !Array.isArray(data.pistas) || data.pistas.length !== PUZZLE_SCENES.length) {
      throw new Error("pistas.json deve conter uma pista para cada puzzle.");
    }
    const triggeredScenes = new Set();
    return data.pistas.map((entry) => {
      if (typeof entry?.texto !== "string" || !entry.texto.trim() || typeof entry.triggers !== "string") {
        throw new Error("Cada pista precisa de texto e de um trigger válido.");
      }
      const target = PUZZLE_SCENES.find((name) => SCENES[name].nome === entry.triggers);
      if (!target || triggeredScenes.has(target)) {
        throw new Error(`Trigger de pista inválido ou repetido: ${entry.triggers}.`);
      }
      triggeredScenes.add(target);
      return { scene: target, texto: entry.texto };
    });
  });
}

// cancioneiro no chão: rolo branco embrulhado em plástico (px do sprite, origem = centro em baixo)
const CANCIONEIRO = [
  ["#b2d6f0", -3, -3, 6, 3],   // plástico
  ["#ffffff", -3, -2.5, 5, 2], // papel
  ["#787e8c", 2, -2.5, 0.5, 2], // ponta do rolo
  ["#ffffff", -2, -3, 1, 0.5], // brilho do plástico
];

const SNOWMAN_ITEMS = [
  {
    id: "scarf", name: "cachecol", label: "Cachecol",
    sprite: "assets/props/boneco_neve_cachecol.png",
    crop: [17, 21, 17, 12],
    art: [["#8f2933", -5, -4, 10, 3], ["#e6c982", -4, -4, 2, 1], ["#e6c982", 2, -4, 2, 1],
    ["#8f2933", -4, -2, 3, 5], ["#8f2933", 1, -2, 3, 4], ["#e6c982", -4, 0, 3, 1]],
  },
  {
    id: "hat", name: "chapéu", label: "Chapéu",
    sprite: "assets/props/boneco_neve_chapeu.png",
    crop: [19, 0, 14, 10],
    art: [["#282832", -4, -4, 8, 2], ["#a83238", -3, -7, 6, 3],
    ["#d85a4d", -2, -8, 4, 1], ["#e6c982", -1, -9, 2, 1]],
  },
  {
    id: "carrot", name: "cenoura (nariz)", label: "Cenoura",
    sprite: "assets/props/boneco_neve_cenoura.png",
    crop: [25, 15, 5, 2],
    groundScale: 2,
    art: [["#55773d", -1, -7, 2, 2], ["#f3a332", -1, -5, 2, 2],
    ["#e57a22", -2, -3, 4, 2], ["#ef9228", -1, -1, 2, 1]],
  },
];
const snowmanAccessories = SNOWMAN_ITEMS.map((item) => ({
  id: item.id, image: img(item.sprite), x: 260, y: 156,
}));

const here = () => items.filter((it) => it.scene === sceneName && puzzleElementIsVisible(it));
const near = (it) => Math.abs(it.x - player.x) < PICKUP * scaleAt(player.y) && Math.abs(it.y - player.y) < PICKUP * scaleAt(player.y) / 2;
const nearDetiNpc = () => sceneName === "fundo1"
  && selectedChallengeByScene.fundo1 === "person"
  && puzzleIsAvailable("fundo1")
  && Math.hypot(player.x - detiNpc.x, player.y - detiNpc.y) < PICKUP * scaleAt(player.y) * 2.2;
const nearSnowman = () => sceneName === "fundo2"
  && selectedChallengeByScene.fundo2 === "snowman"
  && puzzleIsAvailable("fundo2")
  && Math.hypot(player.x - 286, player.y - 219) < PICKUP * scaleAt(player.y) * 1.7;
const nearTerminal = () => sceneName === "fundo4"
  && selectedChallengeByScene.fundo4 === "terminal"
  && puzzleIsAvailable("fundo4")
  && Math.hypot(player.x - complexTerminal.x, player.y - complexTerminal.y) < PICKUP * scaleAt(player.y) * 2.2;
const nearSanta = () => sceneName === "fundo5"
  && selectedChallengeByScene.fundo5 === "santa"
  && puzzleIsAvailable("fundo5")
  && Math.hypot(player.x - santaNpc.x, player.y - santaNpc.y) < PICKUP * scaleAt(player.y) * 2.2;
const nearGrinchGift = () => sceneName === "fundo5"
  && selectedChallengeByScene.fundo5 === "grinch"
  && puzzleIsAvailable("fundo5")
  && Math.hypot(player.x - grinchGift.x, player.y - grinchGift.y) < PICKUP * scaleAt(player.y) * 2.2;
function nearbyPresentIndex() {
  if (sceneName !== "fundo4" || selectedChallengeByScene.fundo4 !== "follow-present" || !puzzleIsAvailable("fundo4")) return -1;
  const radius = PICKUP * scaleAt(player.y) * 1.8;
  return presentWorldPositions
    .map(({ x, y }, index) => ({ index, distance: Math.hypot(player.x - x, player.y - y) }))
    .filter(({ distance }) => distance < radius)
    .sort((a, b) => a.distance - b.distance)[0]?.index ?? -1;
}

function spawnSnowmanItems() {
  const area = SCENES.fundo2;
  const snowman = [286, 219];
  const entrances = [[14, 240], [466, 200]];
  const positions = [];
  for (let tries = 0; positions.length < SNOWMAN_ITEMS.length && tries < 10000; tries++) {
    const x = 8 + Math.random() * (W - 16), y = 180 + Math.random() * 82;
    if (!walkable(x, y, area)) continue;
    if (Math.hypot(x - snowman[0], y - snowman[1]) < 54) continue;
    if (entrances.some(([ex, ey]) => Math.hypot(x - ex, y - ey) < 38)) continue;
    if (positions.some(([px, py]) => Math.hypot(x - px, y - py) < 70)) continue;
    positions.push([x, y]);
  }
  if (positions.length !== SNOWMAN_ITEMS.length) throw new Error("Não foi possível colocar os itens do boneco de neve.");
  SNOWMAN_ITEMS.forEach((item, index) => {
    const [x, y] = positions[index];
    items.push({
      scene: "fundo2", puzzle: "fundo2", variant: "snowman", x, y, name: item.name, art: item.art,
      image: snowmanAccessories[index].image, crop: item.crop, groundScale: item.groundScale ?? 1,
      onPick: () => inventory.add(item.id),
    });
  });
}

function interact() {
  const it = here().find(near);
  if (it) {
    items.splice(items.indexOf(it), 1);
    it.onPick();
    say(`Apanhaste o ${it.name}.`);
    return;
  }
  const presentIndex = nearbyPresentIndex();
  if (presentIndex >= 0) {
    openPresentPopup(presentIndex);
    return;
  }
  if (nearTerminal()) {
    openTerminal();
    return;
  }
  if (nearPingPongOpponent()) {
    openPingPongGame();
    return;
  }
  if (nearSanta()) {
    if (santaChallengeComplete) {
      openSantaPopup();
    } else if (!santaTalked) {
      santaTalked = true;
      santaSay("Ajudas-me a apanhar 3 presentes? Cuidado com o carvão!", 9000);
    } else {
      openSantaPopup();
    }
    return;
  }
  if (nearGrinchGift()) {
    openGrinchPopup();
    return;
  }
  if (nearDetiNpc()) {
    if (detiChallengeComplete) {
      detiSay(`O código é ${detiCode}`, Infinity);
    } else {
      detiTalkCount++;
      if (detiTalkCount === 3) {
        detiChallengeComplete = true;
        detiSay(`Insistes muito... O código é ${detiCode}`, Infinity);
      } else {
        detiSay(detiTalkCount === 1 ? "Não sei de nada." : "Não faço ideia. Pergunta a outra pessoa.");
      }
    }
    return;
  }
  if (!nearSnowman()) return;
  if (snowmanComplete) {
    snowmanSay(`O código é ${snowmanCode}`, Infinity);
    return;
  }
  const missing = SNOWMAN_ITEMS.filter((item) => !inventory.has(item.id));
  if (missing.length) {
    snowmanSay(`Ainda me faltam: ${missing.map((item) => item.name).join(", ")}.`);
    return;
  }
  inventory.clear();
  snowmanComplete = true;
  snowmanSay(`O código é ${snowmanCode}`, Infinity);
}
function say(t, duration = 2000) { msg = t; msgUntil = performance.now() + duration; }
function detiSay(text, duration = 7000) {
  detiSpeech = text;
  detiSpeechUntil = performance.now() + duration;
}
function snowmanSay(text, duration = 5000) {
  snowmanSpeech = text;
  snowmanSpeechUntil = performance.now() + duration;
}
function santaSay(text, duration = 7000) {
  santaSpeech = text;
  santaSpeechUntil = performance.now() + duration;
}

function startSantaGame(now) {
  santaGame = {
    state: "playing", level: 2, x: 0.08, collected: 0, lives: 3,
    invulnerableUntil: 0, lastUpdate: now, jumpHeight: 0, jumpVelocity: 0,
    message: "", messageUntil: 0,
    gifts: [
      { level: 2, x: 0.74, collected: false },
      { level: 1, x: 0.24, collected: false },
      { level: 0, x: 0.72, collected: false },
    ],
    coals: [
      { level: 0, x: 0.16, dir: 1, speed: 0.16, fall: null },
      { level: 1, x: 0.82, dir: -1, speed: 0.2, fall: null },
      { level: 2, x: 0.46, dir: 1, speed: 0.17, fall: null },
    ],
  };
}
function openSantaPopup() {
  santaPopupOpen = true;
  keys.clear();
  if (santaChallengeComplete) {
    santaGame = { state: "complete", level: 0, x: 0.5, collected: 3, lives: 3, gifts: [], coals: [] };
  } else if (!santaGame) {
    startSantaGame(performance.now());
  }
}
function finishSantaGame() {
  santaChallengeComplete = true;
  santaGame.state = "complete";
  santaSay(`O código é ${fotosinteseCode}`, Infinity);
}
function spawnGrinch(game) {
  const edge = Math.floor(Math.random() * 4);
  const position = 0.08 + Math.random() * 0.84;
  const grinch = { x: position, y: position };
  if (edge === 0) grinch.y = 0.035;
  else if (edge === 1) grinch.x = 0.965;
  else if (edge === 2) grinch.y = 0.965;
  else grinch.x = 0.035;
  game.grinches.push(grinch);
}
function startGrinchGame(now) {
  keys.clear();
  grinchGame = {
    state: "playing", elapsedMs: 0, lastUpdate: now, nextSpawnMs: 1400,
    player: { x: 0.5, y: 0.5 }, grinches: [],
  };
  for (let i = 0; i < 3; i++) spawnGrinch(grinchGame);
}
function openGrinchPopup() {
  grinchPopupOpen = true;
  keys.clear();
  if (grinchChallengeComplete) {
    grinchGame = {
      state: "complete", elapsedMs: 10000, lastUpdate: performance.now(),
      player: { x: 0.5, y: 0.5 }, grinches: [],
    };
  } else if (!grinchGame || grinchGame.state === "failed") {
    startGrinchGame(performance.now());
  } else {
    grinchGame.lastUpdate = performance.now();
  }
}
function finishGrinchGame() {
  grinchChallengeComplete = true;
  grinchGame.state = "complete";
}
function updateGrinchGame(now) {
  if (!grinchPopupOpen || grinchGame?.state !== "playing") return;
  const dt = Math.min(0.05, Math.max(0, (now - grinchGame.lastUpdate) / 1000));
  grinchGame.lastUpdate = now;
  grinchGame.elapsedMs += dt * 1000;

  let dx = Number(held("d", "arrowright")) - Number(held("a", "arrowleft"));
  let dy = Number(held("s", "arrowdown")) - Number(held("w", "arrowup"));
  const length = Math.hypot(dx, dy) || 1;
  dx /= length;
  dy /= length;
  const playerSpeed = 0.68;
  grinchGame.player.x = clamp(grinchGame.player.x + dx * playerSpeed * dt, 0.045, 0.955);
  grinchGame.player.y = clamp(grinchGame.player.y + dy * playerSpeed * dt, 0.045, 0.955);

  const grinchSpeed = 0.18 + 0.1 * (grinchGame.elapsedMs / 10000);
  for (const grinch of grinchGame.grinches) {
    const toPlayerX = grinchGame.player.x - grinch.x;
    const toPlayerY = grinchGame.player.y - grinch.y;
    const distance = Math.hypot(toPlayerX, toPlayerY) || 1;
    grinch.x = clamp(grinch.x + toPlayerX / distance * grinchSpeed * dt, 0.035, 0.965);
    grinch.y = clamp(grinch.y + toPlayerY / distance * grinchSpeed * dt, 0.035, 0.965);
    if (Math.hypot(grinchGame.player.x - grinch.x, grinchGame.player.y - grinch.y) < 0.055) {
      grinchGame.state = "failed";
      return;
    }
  }

  if (grinchGame.elapsedMs >= grinchGame.nextSpawnMs && grinchGame.grinches.length < 9) {
    spawnGrinch(grinchGame);
    grinchGame.nextSpawnMs += 1400;
  }
  if (grinchGame.elapsedMs >= 10000) finishGrinchGame();
}
function moveSantaRamp(direction) {
  const previousLevel = santaGame.level;
  const left = santaGame.x <= 0.08, right = santaGame.x >= 0.92;
  if (santaGame.level === 2 && direction < 0 && right) {
    santaGame.level = 1; santaGame.x = 0.96;
  } else if (santaGame.level === 1 && direction < 0 && left) {
    santaGame.level = 0; santaGame.x = 0.04;
  } else if (santaGame.level === 0 && direction > 0 && left) {
    santaGame.level = 1; santaGame.x = 0.04;
  } else if (santaGame.level === 1 && direction > 0 && right) {
    santaGame.level = 2; santaGame.x = 0.96;
  } else {
    santaGame.message = "Sobe ou desce pela ponta da rampa.";
    santaGame.messageUntil = performance.now() + 1000;
  }
  if (santaGame.level !== previousLevel) {
    santaGame.jumpHeight = 0;
    santaGame.jumpVelocity = 0;
  }
}
function loseSantaLife(now) {
  santaGame.lives--;
  santaGame.level = 2;
  santaGame.x = 0.08;
  santaGame.jumpHeight = 0;
  santaGame.jumpVelocity = 0;
  santaGame.invulnerableUntil = now + 1200;
  santaGame.message = "Cuidado com o carvão!";
  santaGame.messageUntil = now + 1000;
  if (santaGame.lives <= 0) {
    santaGame.state = "failed";
  }
}
function updateSantaGame(now) {
  if (!santaPopupOpen || santaGame?.state !== "playing") return;
  const dt = Math.min(0.05, Math.max(0, (now - santaGame.lastUpdate) / 1000));
  santaGame.lastUpdate = now;
  const horizontal = Number(held("d", "arrowright")) - Number(held("a", "arrowleft"));
  santaGame.x = clamp(santaGame.x + horizontal * 0.72 * dt, 0, 1);
  if (santaGame.jumpHeight > 0 || santaGame.jumpVelocity > 0) {
    santaGame.jumpHeight += santaGame.jumpVelocity * dt;
    santaGame.jumpVelocity -= 900 * dt;
    if (santaGame.jumpHeight <= 0) {
      santaGame.jumpHeight = 0;
      santaGame.jumpVelocity = 0;
    }
  }

  for (const coal of santaGame.coals) {
    if (coal.fall) {
      coal.fall.progress += dt * 1.8;
      if (coal.fall.progress >= 1) {
        coal.level = coal.fall.toLevel;
        coal.x = coal.fall.x;
        coal.dir *= -1;
        coal.fall = null;
      }
      continue;
    }
    coal.x += coal.dir * coal.speed * dt;
    if (coal.x <= 0 || coal.x >= 1) {
      coal.x = clamp(coal.x, 0, 1);
      const dropEdge = coal.level % 2 === 0 ? 0 : 1;
      const edge = coal.x === 0 ? 0 : 1;
      if (coal.level < 2 && edge === dropEdge) {
        coal.fall = { fromLevel: coal.level, toLevel: coal.level + 1, x: coal.x, progress: 0 };
      } else {
        coal.dir *= -1;
      }
    }
  }

  if (now >= santaGame.invulnerableUntil) {
    const hit = santaGame.coals.some((coal) =>
      !coal.fall && coal.level === santaGame.level && Math.abs(coal.x - santaGame.x) < 0.045
      && santaGame.jumpHeight < 25 && santaGame.jumpVelocity <= 0);
    if (hit) loseSantaLife(now);
  }
  if (santaGame.state !== "playing") return;
  for (const gift of santaGame.gifts) {
    if (!gift.collected && gift.level === santaGame.level && Math.abs(gift.x - santaGame.x) < 0.05) {
      gift.collected = true;
      santaGame.collected++;
      santaGame.message = "Presente apanhado!";
      santaGame.messageUntil = now + 1000;
      if (santaGame.collected === 3) finishSantaGame();
      break;
    }
  }
}

spawnSnowmanItems();

// transforma px do sprite (origem nos pés) para o ecrã
const spriteAt = (x, y) => {
  const s = view * scaleAt(y);
  ctx.setTransform(s, 0, 0, s, Math.round(ox + x * view), Math.round(oy + y * view));
  return s;
};

// item no chão: sombra fixa, item a flutuar com brilho a pulsar
function drawItem(it, now) {
  const s = spriteAt(it.x, it.y), t = now / 1000;
  ctx.fillStyle = "rgba(0,0,0,0.2)";
  ctx.beginPath(); ctx.ellipse(0, 0, 3.5, 1, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(0, -2 - 1.5 * (1 + Math.sin(t * 3))); // sobe e desce
  ctx.shadowColor = "rgba(255, 236, 150, 0.95)";
  ctx.shadowBlur = s * (3 + 2 * Math.sin(t * 4));    // glow (shadowBlur é em px do ecrã)
  if (it.image?.complete && it.crop) {
    const [sx, sy, w, h] = it.crop;
    const size = it.groundScale ?? 1;
    ctx.drawImage(it.image, sx, sy, w, h, -w * size / 2, -h * size, w * size, h * size);
  } else {
    for (const [c, x, y, w, h] of it.art) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
  }
  ctx.shadowBlur = 0;
}

function drawAristidesPerson(person) {
  const scale = view * scaleAt(person.y) * 1.1;
  ctx.setTransform(
    scale, 0, 0, scale,
    Math.round(ox + person.x * view), Math.round(oy + person.y * view),
  );
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath(); ctx.ellipse(0, 0, 6, 1.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.drawImage(person.sprite, -9, -32, 18, 32);
}

function drawSantaNpc() {
  spriteAt(santaNpc.x, santaNpc.y);
  ctx.fillStyle = "rgba(0,0,0,0.24)";
  ctx.beginPath(); ctx.ellipse(0, 0, 9, 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.drawImage(santaSprite, -12, -36, 24, 36);
}

function drawDetiNpc(now) {
  spriteAt(detiNpc.x, detiNpc.y);
  ctx.fillStyle = "rgba(0,0,0,0.24)";
  ctx.beginPath(); ctx.ellipse(0, 0, 8, 2, 0, 0, Math.PI * 2); ctx.fill();
  const breath = Math.floor(now / BREATH_MS) % 2;
  ctx.drawImage(detiPersonSprite, -10, -35 + breath, 20, 35);
}

function drawGrinchGift() {
  spriteAt(grinchGift.x, grinchGift.y);
  ctx.fillStyle = "rgba(0,0,0,0.24)";
  ctx.beginPath(); ctx.ellipse(0, 0, 9, 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.drawImage(presentSprite, -11, -21, 22, 22);
}

function drawComplexTerminal() {
  spriteAt(complexTerminal.x, complexTerminal.y);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath(); ctx.ellipse(0, 0, 12, 2.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#312d2c"; ctx.fillRect(-10, -20, 20, 14);
  ctx.fillStyle = "#92938b"; ctx.fillRect(-8, -18, 16, 10);
  ctx.fillStyle = "#173a36"; ctx.fillRect(-6, -16, 12, 6);
  ctx.fillStyle = "#65d3a5"; ctx.fillRect(-4, -14, 3, 1); ctx.fillRect(1, -12, 4, 1);
  ctx.fillStyle = "#413d39"; ctx.fillRect(-2, -6, 4, 3);
  ctx.fillRect(-7, -3, 14, 2);
  ctx.fillStyle = "#b8b2a1"; ctx.fillRect(-6, -3, 12, 1);
}

function drawPingPongOpponent() {
  const scale = view * scaleAt(pingPongOpponent.y) * 1.1;
  ctx.setTransform(
    scale, 0, 0, scale,
    Math.round(ox + pingPongOpponent.x * view), Math.round(oy + pingPongOpponent.y * view),
  );
  ctx.fillStyle = "rgba(0,0,0,0.24)";
  ctx.beginPath(); ctx.ellipse(0, 0, 6, 1.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.drawImage(pingPongOpponent.sprite, -9, -32, 18, 32);
}

function inventoryLayout() {
  const compact = canvas.width < 650;
  const slot = compact ? 40 : 48, gap = compact ? 6 : 8, padding = 10;
  const width = padding * 2 + slot * 3 + gap * 2, height = slot + 34;
  const x = Math.max(8, canvas.width - width - 12);
  const y = Math.max(12, canvas.height - height - 12);
  return { compact, slot, gap, padding, width, height, x, y };
}

function drawInventory() {
  const { compact, slot, gap, padding, width, height, x, y } = inventoryLayout();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "rgba(22,24,30,0.82)";
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = "rgba(230,220,195,0.7)";
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
  ctx.font = `bold ${compact ? 12 : 14}px monospace`;
  ctx.fillStyle = "#fff";
  ctx.fillText("Inventário", x + padding, y + 17);
  SNOWMAN_ITEMS.forEach((item, index) => {
    const sx = x + padding + index * (slot + gap), sy = y + 25;
    ctx.fillStyle = inventory.has(item.id) ? "rgba(230,220,195,0.18)" : "rgba(0,0,0,0.26)";
    ctx.fillRect(sx, sy, slot, slot);
    ctx.strokeStyle = "rgba(230,220,195,0.85)";
    ctx.strokeRect(sx + 0.5, sy + 0.5, slot - 1, slot - 1);
    if (!inventory.has(item.id)) return;
    const accessory = snowmanAccessories[index].image;
    if (!accessory.complete) return;
    const [cx, cy, cw, ch] = item.crop;
    const scale = Math.max(1, Math.floor((slot - 4) / Math.max(cw, ch)));
    const dw = cw * scale, dh = ch * scale;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(accessory, cx, cy, cw, ch, sx + (slot - dw) / 2, sy + (slot - dh) / 2, dw, dh);
  });
}

function drawTag(text, anchorX, top, fontSize = 18, centered = true) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const available = Math.max(80, canvas.width - 16), padding = 9;
  ctx.font = `bold ${fontSize}px monospace`;
  const initialWidth = ctx.measureText(text).width + padding * 2;
  if (initialWidth > available) {
    fontSize *= available / initialWidth;
    ctx.font = `bold ${fontSize}px monospace`;
  }
  const textWidth = ctx.measureText(text).width;
  const width = Math.min(available, textWidth + padding * 2);
  const height = Math.ceil(fontSize + 14);
  const left = centered
    ? clamp(anchorX - width / 2, 8, canvas.width - width - 8)
    : clamp(anchorX, 8, canvas.width - width - 8);
  const y = clamp(top, 6, canvas.height - height - 6);
  ctx.fillStyle = "rgba(18,20,26,0.92)";
  ctx.fillRect(left, y, width, height);
  ctx.strokeStyle = "rgba(230,220,195,0.9)";
  ctx.strokeRect(left + 0.5, y + 0.5, width - 1, height - 1);
  ctx.fillStyle = "#fff";
  ctx.fillText(text, left + padding, y + fontSize + 6);
}

function drawActionLog(text) {
  const inventory = inventoryLayout();
  const besideInventory = inventory.x >= 104;
  const maxWidth = besideInventory ? inventory.x - 24 : canvas.width - 24;
  const textWidth = Math.max(40, maxWidth - 20);
  const lines = [""];
  ctx.font = "bold 14px monospace";
  for (const word of text.split(/\s+/)) {
    const current = lines[lines.length - 1];
    const next = current ? `${current} ${word}` : word;
    if (current && ctx.measureText(next).width > textWidth) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  const width = Math.min(maxWidth, Math.max(...lines.map((line) => ctx.measureText(line).width)) + 20);
  const height = lines.length * 18 + 14;
  const x = 12;
  const y = besideInventory
    ? canvas.height - height - 12
    : inventory.y - height - 8;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "rgba(18,20,26,0.92)";
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = "rgba(230,220,195,0.9)";
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
  ctx.fillStyle = "#fff";
  lines.forEach((line, index) => ctx.fillText(line, x + 10, y + 19 + index * 18));
}

function drawCluePanel() {
  if (!currentClue) return;
  const width = Math.min(Math.max(200, canvas.width * 0.22), 250, canvas.width - 24);
  const padding = 14, lineHeight = 19, textWidth = width - padding * 2;
  ctx.font = "bold 14px monospace";
  const lines = [];
  for (const paragraph of currentClue.split("\n")) {
    if (!paragraph.trim()) {
      lines.push("");
      continue;
    }
    let line = "";
    for (const word of paragraph.trim().split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > textWidth) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    lines.push(line);
  }
  const height = lines.length * lineHeight + padding * 2 + 23;
  const x = 12, y = clamp((canvas.height - height) / 2, 8, canvas.height - height - 8);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "rgba(10,12,16,0.9)";
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = "rgba(230,220,195,0.9)";
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
  ctx.fillStyle = "#f3d16f";
  ctx.font = "bold 14px monospace";
  ctx.fillText("PISTA", x + padding, y + padding + 12);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 14px monospace";
  lines.forEach((line, index) => ctx.fillText(line, x + padding, y + padding + 34 + index * lineHeight));
}

function drawSpeechBubble(text, targetX, targetY, now, permanent = false, until = 0, fontSize = 17, padding = 10) {
  if (!permanent && now >= until) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.font = `bold ${fontSize}px monospace`;
  const available = Math.max(100, canvas.width - 20);
  let width = ctx.measureText(text).width + padding * 2;
  if (width > available) {
    fontSize *= available / width;
    ctx.font = `bold ${fontSize}px monospace`;
    width = Math.min(available, ctx.measureText(text).width + padding * 2);
  }
  const height = Math.ceil(fontSize + 14);
  const screenX = ox + targetX * view, screenY = oy + targetY * view;
  const left = clamp(screenX - width / 2, 10, canvas.width - width - 10);
  const top = clamp(screenY - height - 9, 8, canvas.height - height - 20);
  const tailX = clamp(screenX, left + 14, left + width - 14);
  ctx.fillStyle = "#f4ecd8";
  ctx.strokeStyle = "#342c24";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tailX - 7, top + height - 1);
  ctx.lineTo(tailX, top + height + 9);
  ctx.lineTo(tailX + 7, top + height - 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(left, top, width, height);
  ctx.strokeRect(left, top, width, height);
  ctx.fillStyle = "#25211d";
  ctx.fillText(text, left + padding, top + fontSize + 6);
}

function drawWorldPresent(index, now) {
  if (selectedChallengeByScene.fundo4 !== "follow-present" || !puzzleIsAvailable("fundo4")) return;
  const { x, y } = presentWorldPositions[index];
  const opened = presentChallengeComplete && index === openedPresentIndex;
  const s = spriteAt(x, y);
  ctx.shadowColor = "#00efff";
  ctx.shadowBlur = s * (12 + 4 * Math.sin(now / 260));
  ctx.drawImage(opened ? openedPresentSprite : presentSprite, -9, -18, 18, 18);
  ctx.shadowBlur = 0;
}

function presentPopupLayout() {
  const width = Math.min(600, canvas.width - 16), height = Math.min(420, canvas.height - 16);
  const x = (canvas.width - width) / 2, y = (canvas.height - height) / 2;
  const slotX = [x + width * 0.24, x + width * 0.5, x + width * 0.76];
  return {
    x, y, width, height, slotX, slotY: y + height * 0.68,
  };
}

function startPresentChallenge(target, now) {
  presentGame = {
    target, positions: [0, 1, 2], round: 0, state: "highlight",
    highlightUntil: now + 2400, swaps: [], swapIndex: 0, activeSwap: null, selectedSlot: 1,
  };
}

function openPresentPopup(index) {
  presentPopupOpen = true;
  keys.clear();
  const now = performance.now();
  if (presentChallengeComplete) {
    presentGame = { target: openedPresentIndex, positions: [0, 1, 2], round: 3, state: "complete" };
  } else {
    startPresentChallenge(index, now);
  }
}

function beginPresentLevel(now) {
  const count = 5 + presentGame.round * 4;
  presentGame.swaps = Array.from({ length: count }, () => {
    const a = Math.floor(Math.random() * 3);
    let b = Math.floor(Math.random() * 2);
    if (b >= a) b++;
    return [a, b];
  });
  presentGame.swapIndex = 0;
  presentGame.activeSwap = null;
  presentGame.state = "shuffling";
  presentGame.startedAt = now;
}

function completePresentChallenge() {
  presentChallengeComplete = true;
  openedPresentIndex = presentGame.target;
  presentGame.state = "complete";
}

function updatePresentGame(now) {
  if (!presentPopupOpen || !presentGame) return;
  if (presentGame.state === "highlight" && now >= presentGame.highlightUntil) beginPresentLevel(now);
  if (presentGame.state === "levelIntro" && now >= presentGame.until) beginPresentLevel(now);
  if (presentGame.state === "wrong" && now >= presentGame.until) startPresentChallenge(presentGame.target, now);
  if (presentGame.state !== "shuffling") return;

  const durations = [400, 270, 210];
  if (presentGame.activeSwap) {
    const { a, b, startedAt } = presentGame.activeSwap;
    if (now - startedAt >= durations[presentGame.round]) {
      [presentGame.positions[a], presentGame.positions[b]] = [presentGame.positions[b], presentGame.positions[a]];
      presentGame.activeSwap = null;
      presentGame.swapIndex++;
    }
  }
  if (!presentGame.activeSwap) {
    if (presentGame.swapIndex >= presentGame.swaps.length) {
      presentGame.state = "guess";
    } else {
      const [a, b] = presentGame.swaps[presentGame.swapIndex];
      const backId = Math.random() < 0.5 ? presentGame.positions[a] : presentGame.positions[b];
      presentGame.activeSwap = { a, b, backId, startedAt: now };
    }
  }
}

function presentGiftPosition(id, layout, now) {
  const slot = presentGame.positions.indexOf(id), swap = presentGame.activeSwap;
  if (!swap || (slot !== swap.a && slot !== swap.b)) return { x: layout.slotX[slot], y: layout.slotY, scale: 1 };
  const duration = [400, 270, 210][presentGame.round];
  const t = clamp((now - swap.startedAt) / duration, 0, 1);
  const eased = t * t * (3 - 2 * t);
  const destination = slot === swap.a ? swap.b : swap.a;
  const depth = Math.sin(Math.PI * t);
  const behind = id === swap.backId;
  return {
    x: layout.slotX[slot] + (layout.slotX[destination] - layout.slotX[slot]) * eased,
    y: layout.slotY + (behind ? -48 : 19) * depth,
    scale: 1 + (behind ? -0.42 : 0.2) * depth,
  };
}

function choosePresentSlot(slot) {
  if (presentGame?.state !== "guess") return;
  const chosen = presentGame.positions[slot];
  if (chosen === presentGame.target) {
    if (presentGame.round === 2) completePresentChallenge();
    else {
      presentGame.round++;
      presentGame.state = "levelIntro";
      presentGame.until = performance.now() + 550;
    }
  } else {
    presentGame.state = "wrong";
    presentGame.until = performance.now() + 1100;
  }
}

function drawPresentPopup(now) {
  if (!presentPopupOpen || !presentGame) return;
  const p = presentPopupLayout();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "rgba(10,12,16,0.78)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#c8b58c"; ctx.fillRect(p.x, p.y, p.width, p.height);
  ctx.fillStyle = "#3e3428"; ctx.fillRect(p.x + 5, p.y + 5, p.width - 10, p.height - 10);
  ctx.fillStyle = "#e5d4ad"; ctx.fillRect(p.x + 8, p.y + 8, p.width - 16, p.height - 16);
  ctx.strokeStyle = "#5b4630"; ctx.lineWidth = 2;
  ctx.strokeRect(p.x + 1, p.y + 1, p.width - 2, p.height - 2);

  ctx.font = "bold 20px monospace"; ctx.textAlign = "center"; ctx.fillStyle = "#34291e";
  ctx.fillText(presentGame.state === "complete" ? "PRESENTE ESPECIAL" : "SEGUE A PRENDA", p.x + p.width / 2, p.y + 34);
  ctx.fillStyle = "#5b4630"; ctx.font = "bold 11px monospace";
  ctx.fillText("ESC", p.x + p.width - 31, p.y + 20);

  let instruction;
  if (presentGame.state === "complete") instruction = "O presente abriu! O código é";
  else if (presentGame.state === "highlight") instruction = "Memoriza a prenda brilhante!";
  else if (presentGame.state === "levelIntro") instruction = `Nível ${presentGame.round + 1}/3 — prepara-te`;
  else if (presentGame.state === "shuffling") instruction = `Nível ${presentGame.round + 1}/3 — acompanha-a!`;
  else if (presentGame.state === "wrong") instruction = "Não era essa! Vais tentar de novo.";
  else instruction = `Nível ${presentGame.round + 1}/3 — ←/→ escolhe, E confirma`;

  ctx.font = "bold 13px monospace"; ctx.fillStyle = "#34291e";
  ctx.fillText(instruction, p.x + p.width / 2, p.y + 58);

  const floorTop = p.slotY - 58, floorBottom = p.slotY + 35;
  ctx.fillStyle = "rgba(111,83,47,0.12)";
  ctx.beginPath();
  ctx.moveTo(p.slotX[0] - 25, floorTop);
  ctx.lineTo(p.slotX[2] + 25, floorTop);
  ctx.lineTo(p.x + p.width - 16, floorBottom);
  ctx.lineTo(p.x + 16, floorBottom);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(91,70,48,0.35)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(p.slotX[0] - 25, floorTop); ctx.lineTo(p.x + 16, floorBottom); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p.slotX[2] + 25, floorTop); ctx.lineTo(p.x + p.width - 16, floorBottom); ctx.stroke();
  for (const x of p.slotX) {
    ctx.beginPath(); ctx.moveTo(x, floorTop + 8); ctx.lineTo(p.x + p.width / 2 + (x - p.x - p.width / 2) * 1.35, floorBottom); ctx.stroke();
  }
  if (presentGame.state === "guess") {
    const markerX = p.slotX[presentGame.selectedSlot], markerY = p.slotY - 51;
    ctx.fillStyle = "#073b4c";
    ctx.beginPath(); ctx.moveTo(markerX - 9, markerY); ctx.lineTo(markerX + 9, markerY); ctx.lineTo(markerX, markerY + 13); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#00efff";
    ctx.beginPath(); ctx.moveTo(markerX - 5, markerY + 2); ctx.lineTo(markerX + 5, markerY + 2); ctx.lineTo(markerX, markerY + 9); ctx.closePath(); ctx.fill();
  }

  const gifts = [0, 1, 2].map((id) => ({
    id,
    ...presentGiftPosition(id, p, now),
  })).sort((a, b) => a.y - b.y);
  for (const gift of gifts) {
    const { id, x, y, scale } = gift;
    const targetGlow = (presentGame.state === "highlight" && id === presentGame.target)
      || (presentGame.state === "complete" && id === presentGame.target);
    ctx.fillStyle = `rgba(20,18,16,${0.12 + scale * 0.1})`;
    ctx.beginPath(); ctx.ellipse(x, y + 2, 12 * scale, 3 * scale, 0, 0, Math.PI * 2); ctx.fill();
    const size = 42 * scale;
    ctx.save();
    ctx.shadowColor = targetGlow ? "#ff35d3" : "rgba(0,0,0,0)";
    ctx.shadowBlur = targetGlow ? 50 : 0;
    const sprite = presentGame.state === "complete" && id === presentGame.target
      ? openedPresentSprite : presentSprite;
    ctx.drawImage(sprite, x - size / 2, y - size, size, size);
    ctx.restore();
  }
  if (presentGame.state === "complete") {
    ctx.fillStyle = "#34291e"; ctx.font = "bold 25px monospace";
    ctx.fillText(presentCode, p.x + p.width / 2, p.y + p.height - 17);
  } else {
    ctx.fillStyle = "#5b4630"; ctx.font = "bold 11px monospace";
    ctx.fillText("←/→ ou A/D · E confirma · Esc fecha", p.x + p.width / 2, p.y + p.height - 14);
  }
  ctx.textAlign = "left";
}

function santaPopupLayout() {
  const width = Math.min(600, canvas.width - 16), height = Math.min(420, canvas.height - 16);
  const x = (canvas.width - width) / 2, y = (canvas.height - height) / 2;
  const topY = y + 120, bottomY = y + height - 42;
  return {
    x, y, width, height, topY, bottomY,
    leftX: x + 34, rightX: x + width - 34,
  };
}

function santaRampY(level, position, layout) {
  const gap = (layout.bottomY - layout.topY) / 2;
  const slope = Math.min(15, gap * 0.18) * (level % 2 === 0 ? 1 : -1);
  return layout.topY + gap * level + slope * (position * 2 - 1);
}

function santaRampX(position, layout) {
  return layout.leftX + position * (layout.rightX - layout.leftX);
}

function drawSantaPopup(now) {
  if (!santaPopupOpen || !santaGame) return;
  const p = santaPopupLayout();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "rgba(10,12,16,0.8)"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#c8b58c"; ctx.fillRect(p.x, p.y, p.width, p.height);
  ctx.fillStyle = "#3e3428"; ctx.fillRect(p.x + 5, p.y + 5, p.width - 10, p.height - 10);
  ctx.fillStyle = "#e5d4ad"; ctx.fillRect(p.x + 8, p.y + 8, p.width - 16, p.height - 16);
  ctx.strokeStyle = "#5b4630"; ctx.lineWidth = 2;
  ctx.strokeRect(p.x + 1, p.y + 1, p.width - 2, p.height - 2);

  const complete = santaGame.state === "complete";
  ctx.textAlign = "center"; ctx.fillStyle = "#34291e"; ctx.font = "bold 20px monospace";
  ctx.fillText(complete ? "PRESENTES ENTREGUES!" : "AJUDA O PAI NATAL", p.x + p.width / 2, p.y + 34);
  ctx.fillStyle = "#5b4630"; ctx.font = "bold 11px monospace";
  ctx.fillText("ESC", p.x + p.width - 31, p.y + 20);

  let instruction;
  if (complete) instruction = "O código é";
  else if (santaGame.state === "failed") instruction = "O carvão apanhou-te. E para tentar outra vez.";
  else instruction = "←/→ mover · ↑/↓ nas pontas · Espaço salta · apanha 3 prendas";
  ctx.font = "bold 11px monospace"; ctx.fillStyle = "#34291e";
  ctx.fillText(instruction, p.x + p.width / 2, p.y + 58);

  if (!complete) {
    ctx.font = "bold 12px monospace";
    ctx.fillText(`Presentes ${santaGame.collected}/3`, p.x + 83, p.y + 82);
    ctx.fillText(`Vidas ${santaGame.lives}`, p.x + p.width - 66, p.y + 82);
    ctx.fillText(`Rampa ${3 - santaGame.level}/3`, p.x + p.width / 2, p.y + 82);

    for (let level = 0; level < 3; level++) {
      const leftY = santaRampY(level, 0, p), rightY = santaRampY(level, 1, p);
      ctx.strokeStyle = "#382c27"; ctx.lineWidth = 15;
      ctx.beginPath(); ctx.moveTo(p.leftX, leftY); ctx.lineTo(p.rightX, rightY); ctx.stroke();
      ctx.strokeStyle = "#85573b"; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(p.leftX, leftY); ctx.lineTo(p.rightX, rightY); ctx.stroke();
      ctx.strokeStyle = "#eee4d0"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(p.leftX, leftY - 5); ctx.lineTo(p.rightX, rightY - 5); ctx.stroke();
      for (let i = 1; i < 12; i++) {
        const x = p.leftX + (p.rightX - p.leftX) * i / 12;
        const y = santaRampY(level, i / 12, p);
        ctx.strokeStyle = "rgba(48,36,29,0.65)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x - 2, y - 3); ctx.lineTo(x + 2, y + 4); ctx.stroke();
      }
    }

    for (const [level, edge] of [[0, 0], [1, 1]]) {
      const position = edge === 0 ? 0 : 1;
      const nextPosition = edge === 0 ? 0.04 : 0.96;
      const x1 = santaRampX(position, p), x2 = santaRampX(nextPosition, p);
      const y1 = santaRampY(level, position, p), y2 = santaRampY(level + 1, nextPosition, p);
      ctx.strokeStyle = "#382c27"; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = "#85573b"; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }

    for (const gift of santaGame.gifts) {
      if (gift.collected) continue;
      const x = santaRampX(gift.x, p), y = santaRampY(gift.level, gift.x, p);
      ctx.drawImage(presentSprite, x - 11, y - 25, 22, 22);
    }
    for (const coal of santaGame.coals) {
      let x, y;
      if (coal.fall) {
        x = santaRampX(coal.fall.x, p);
        const fromY = santaRampY(coal.fall.fromLevel, coal.fall.x, p);
        const toY = santaRampY(coal.fall.toLevel, coal.fall.x, p);
        y = fromY + (toY - fromY) * coal.fall.progress;
      } else {
        x = santaRampX(coal.x, p);
        y = santaRampY(coal.level, coal.x, p);
      }
      ctx.drawImage(coalSprite, x - 10, y - 20, 20, 18);
    }

    const playerX = santaRampX(santaGame.x, p);
    const groundY = santaRampY(santaGame.level, santaGame.x, p);
    const playerY = groundY - santaGame.jumpHeight;
    ctx.fillStyle = `rgba(0,0,0,${0.22 * (1 - Math.min(1, santaGame.jumpHeight / 70))})`;
    ctx.beginPath(); ctx.ellipse(playerX, groundY + 1, 8, 2, 0, 0, Math.PI * 2); ctx.fill();
    if (now >= santaGame.invulnerableUntil || Math.floor(now / 100) % 2 === 0) {
      ctx.drawImage(sheet, 1, 1, FW, FH, playerX - 12, playerY - 36, 24, 36);
    }
    if (now < santaGame.messageUntil) {
      ctx.font = "bold 12px monospace"; ctx.fillStyle = "#8b3034";
      ctx.fillText(santaGame.message, p.x + p.width / 2, p.y + p.height - 25);
    }
  } else {
    ctx.font = "bold 25px monospace"; ctx.fillStyle = "#34291e";
    ctx.fillText(fotosinteseCode, p.x + p.width / 2, p.y + p.height * 0.64);
    ctx.drawImage(openedPresentSprite, p.x + p.width / 2 - 27, p.y + p.height * 0.35, 54, 54);
  }
  ctx.font = "bold 11px monospace"; ctx.fillStyle = "#5b4630";
  ctx.fillText(santaGame.state === "failed" ? "E tenta novamente · Esc fecha" : "Esc fecha", p.x + p.width / 2, p.y + p.height - 13);
  ctx.textAlign = "left";
}

function drawGrinchPopup(now) {
  if (!grinchPopupOpen || !grinchGame) return;
  const width = Math.min(560, canvas.width - 16), height = Math.min(560, canvas.height - 16);
  const x = (canvas.width - width) / 2, y = (canvas.height - height) / 2;
  const arenaSize = Math.min(width - 40, height - 125);
  const arenaX = x + (width - arenaSize) / 2, arenaY = y + 86;
  const centerX = x + width / 2;
  const complete = grinchGame.state === "complete";
  const failed = grinchGame.state === "failed";
  const remaining = Math.max(0, 10 - grinchGame.elapsedMs / 1000);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "rgba(10,12,16,0.82)"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#c8b58c"; ctx.fillRect(x, y, width, height);
  ctx.fillStyle = "#3e3428"; ctx.fillRect(x + 5, y + 5, width - 10, height - 10);
  ctx.fillStyle = "#e5d4ad"; ctx.fillRect(x + 8, y + 8, width - 16, height - 16);
  ctx.strokeStyle = "#5b4630"; ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, width - 2, height - 2);

  ctx.textAlign = "center"; ctx.fillStyle = "#34291e"; ctx.font = "bold 20px monospace";
  ctx.fillText(complete ? "PRENDA SALVA!" : "FOGE DO GRINCH", centerX, y + 34);
  ctx.font = "bold 13px monospace";
  ctx.fillText(complete ? "O código é" : failed ? "O Grinch apanhou-te!" : `Sobrevive: ${remaining.toFixed(1)} s`, centerX, y + 61);

  ctx.fillStyle = "#eaf0e4"; ctx.fillRect(arenaX, arenaY, arenaSize, arenaSize);
  ctx.strokeStyle = "#34291e"; ctx.lineWidth = 4;
  ctx.strokeRect(arenaX + 2, arenaY + 2, arenaSize - 4, arenaSize - 4);

  if (complete) {
    ctx.fillStyle = "#34291e"; ctx.font = "bold 30px monospace";
    ctx.fillText(fotosinteseCode, centerX, arenaY + arenaSize * 0.55);
    ctx.drawImage(openedPresentSprite, centerX - 18, arenaY + arenaSize * 0.62, 36, 36);
  } else {
    const playerX = arenaX + grinchGame.player.x * arenaSize;
    const playerY = arenaY + grinchGame.player.y * arenaSize;
    const radius = Math.max(7, arenaSize * 0.025);
    for (const grinch of grinchGame.grinches) {
      const enemyX = arenaX + grinch.x * arenaSize;
      const enemyY = arenaY + grinch.y * arenaSize;
      const enemyRadius = Math.max(9, arenaSize * 0.035);
      ctx.fillStyle = "#38a84a";
      ctx.beginPath(); ctx.arc(enemyX, enemyY, enemyRadius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#f5f0d8";
      ctx.beginPath(); ctx.arc(enemyX - enemyRadius * 0.32, enemyY - enemyRadius * 0.12, enemyRadius * 0.12, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(enemyX + enemyRadius * 0.32, enemyY - enemyRadius * 0.12, enemyRadius * 0.12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#18351e"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(enemyX, enemyY + enemyRadius * 0.12, enemyRadius * 0.35, 0.15, Math.PI - 0.15); ctx.stroke();
    }
    ctx.fillStyle = "#f3d16f";
    ctx.beginPath(); ctx.arc(playerX, playerY, radius, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#b6313d";
    ctx.fillRect(playerX - radius * 0.2, playerY - radius, radius * 0.4, radius * 2);
    ctx.fillRect(playerX - radius, playerY - radius * 0.2, radius * 2, radius * 0.4);
  }

  ctx.fillStyle = "#5b4630"; ctx.font = "bold 11px monospace";
  const footer = failed ? "E tenta novamente · Esc fecha"
    : complete ? `Código: ${fotosinteseCode} · E fecha`
      : "WASD/setas mover · Esc fecha";
  ctx.fillText(footer, centerX, y + height - 14);
  ctx.textAlign = "left";
}

function drawTerminalPopup(now) {
  if (!terminalPopupOpen) return;
  const width = Math.min(720, canvas.width - 24), height = Math.min(500, canvas.height - 24);
  const x = (canvas.width - width) / 2, y = (canvas.height - height) / 2;
  const left = x + 24, right = x + width - 24, promptY = y + height - 76;
  const lineHeight = 22;
  const visibleLines = Math.max(1, Math.floor((promptY - (y + 68)) / lineHeight));
  const lines = terminalOutput.slice(-visibleLines);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "rgba(10,12,16,0.82)"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#bcae84"; ctx.fillRect(x, y, width, height);
  ctx.fillStyle = "#111713"; ctx.fillRect(x + 5, y + 5, width - 10, height - 10);
  ctx.strokeStyle = "#526452"; ctx.lineWidth = 2;
  ctx.strokeRect(x + 8, y + 8, width - 16, height - 16);

  ctx.textAlign = "left";
  ctx.fillStyle = "#91c987"; ctx.font = "bold 17px monospace";
  ctx.fillText("COMPLEXO OS 1.0", left, y + 38);
  ctx.fillStyle = "#668060"; ctx.font = "12px monospace";

  ctx.font = "14px monospace";
  lines.forEach((line, index) => {
    ctx.fillStyle = line.startsWith("> ") ? "#91c987" : "#c7d8c0";
    ctx.fillText(line, left, y + 86 + index * lineHeight, width - 48);
  });
  ctx.fillStyle = "#263127"; ctx.fillRect(left - 8, promptY - 24, right - left + 16, 34);
  ctx.fillStyle = "#91c987"; ctx.font = "bold 14px monospace";
  ctx.fillText("aluvião@complexo:~$", left, promptY);
  const promptWidth = ctx.measureText("aluvião@complexo:~$ ").width;
  ctx.fillStyle = "#fff"; ctx.font = "14px monospace";
  ctx.fillText(terminalInput, left + promptWidth, promptY);
  if (Math.floor(now / 500) % 2 === 0) {
    const cursorX = left + promptWidth + ctx.measureText(terminalInput).width + 2;
    ctx.fillStyle = "#91c987";
    ctx.fillRect(cursorX, promptY - 12, 8, 15);
  }

  ctx.textAlign = "center"; ctx.fillStyle = "#82927b"; ctx.font = "11px monospace";
  ctx.textAlign = "left";
}

function drawPingPongPopup(now) {
  if (!pingPongPopupOpen || !pingPongGame) return;
  const width = Math.min(560, canvas.width - 24), height = Math.min(390, canvas.height - 24);
  const x = (canvas.width - width) / 2, y = (canvas.height - height) / 2;
  const centerX = x + width / 2;
  const fieldX = x + 12, fieldY = y + 12, fieldWidth = width - 24, fieldHeight = height - 24;
  const playLeft = fieldX + 16, playRight = fieldX + fieldWidth - 16;
  const playTop = fieldY + 68, playBottom = fieldY + fieldHeight - 38;
  const playWidth = playRight - playLeft, playHeight = playBottom - playTop;
  const complete = pingPongGame.state === "complete";

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "rgba(10,12,16,0.82)"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#111"; ctx.fillRect(fieldX, fieldY, fieldWidth, fieldHeight);
  ctx.strokeStyle = "#303030"; ctx.lineWidth = 1;
  ctx.strokeRect(fieldX + 0.5, fieldY + 0.5, fieldWidth - 1, fieldHeight - 1);

  ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = "bold 30px monospace";
  ctx.fillText(`${pingPongGame.scoreEI} : ${pingPongGame.scoreCT}`, centerX, fieldY + 44);
  ctx.font = "bold 12px monospace";
  ctx.fillText("EI", fieldX + fieldWidth * 0.25, fieldY + 39);
  ctx.fillText("CT", fieldX + fieldWidth * 0.75, fieldY + 39);

  ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.setLineDash([9, 12]);
  ctx.beginPath(); ctx.moveTo(centerX, playTop); ctx.lineTo(centerX, playBottom); ctx.stroke();
  ctx.setLineDash([]);

  if (complete) {
    ctx.fillStyle = "#fff"; ctx.font = "bold 16px monospace";
    ctx.fillText("PONTO PARA A EI!", centerX, playTop + playHeight * 0.38);
    ctx.font = "bold 20px monospace";
    ctx.fillText(`Código: ${pingPongCode}`, centerX, playTop + playHeight * 0.58);
    ctx.font = "11px monospace";
    ctx.fillText("E fecha", centerX, fieldY + fieldHeight - 12);
  } else {
    const paddleHeight = playHeight * 0.27;
    const leftPaddleY = playTop + pingPongGame.leftY * playHeight;
    const rightPaddleY = playTop + pingPongGame.rightY * playHeight;
    const leftPaddleX = playLeft + playWidth * 0.055;
    const rightPaddleX = playLeft + playWidth * 0.945;
    ctx.fillStyle = "#fff";
    ctx.fillRect(leftPaddleX - 5, leftPaddleY - paddleHeight / 2, 10, paddleHeight);
    ctx.fillRect(rightPaddleX - 5, rightPaddleY - paddleHeight / 2, 10, paddleHeight);
    const ballX = playLeft + pingPongGame.ball.x * playWidth;
    const ballY = playTop + pingPongGame.ball.y * playHeight;
    ctx.fillRect(ballX - 5, ballY - 5, 10, 10);

    ctx.fillStyle = "#c8c8c8"; ctx.font = "11px monospace";
    const message = now < pingPongGame.messageUntil
      ? pingPongGame.message
      : "W/S ou ↑/↓ para mover · marca um ponto pela EI";
    ctx.fillText(message, centerX, fieldY + fieldHeight - 12);
  }
  ctx.textAlign = "left";
}

function drawCompletionPopup() {
  if (!completionPopupOpen) return;
  const width = Math.min(560, canvas.width - 24), height = Math.min(300, canvas.height - 24);
  const x = (canvas.width - width) / 2, y = (canvas.height - height) / 2;
  const centerX = x + width / 2, faceX = centerX, faceY = y + 130;
  const seconds = Math.floor(completionTimeMs / 1000);
  const time = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  const happy = hasBook;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "rgba(10,12,16,0.82)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#090909";
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, width - 2, height - 2);

  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.font = "bold 21px monospace";
  ctx.fillText("EDITAL CONCLUÍDO!", centerX, y + 38);
  ctx.font = "bold 15px monospace";
  ctx.fillText(`Tempo: ${time}`, centerX, y + 67);

  ctx.fillStyle = "#f3d16f";
  ctx.beginPath(); ctx.arc(faceX, faceY, 29, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#25211d";
  ctx.beginPath(); ctx.arc(faceX - 10, faceY - 7, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(faceX + 10, faceY - 7, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#25211d";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(faceX, faceY + (happy ? -1 : 15), 12, happy ? 0.15 : Math.PI + 0.15, happy ? Math.PI - 0.15 : Math.PI * 2 - 0.15);
  ctx.stroke();

  ctx.fillStyle = "#fff";
  ctx.font = "bold 14px monospace";
  ctx.fillText(happy ? "Cancioneiro contigo!" : "Perdeste o cancioneiro.", centerX, y + 200);
  ctx.font = "12px monospace";
  ctx.font = "11px monospace";
  ctx.fillText("Ctrl+Shift+R reinicia · E fecha", centerX, y + height - 20);
  ctx.textAlign = "left";
}

function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  gameIntro.hidden = !gameIntroOpen;
  trainingIntro.hidden = gameIntroOpen || sceneName !== "inicio" || challengeStartedAt !== null;
  updatePresentGame(now);
  updatePingPongGame(now);
  updateSantaGame(now);
  updateGrinchGame(now);
  let dx = held("d", "arrowright") - held("a", "arrowleft");
  let dy = held("s", "arrowdown") - held("w", "arrowup");
  if ((dx || dy) && !gameIntroOpen && !window.mapOpen && !presentPopupOpen && !terminalPopupOpen && !pingPongPopupOpen
    && !santaPopupOpen && !grinchPopupOpen && !completionPopupOpen) {
    if (dx && dy) { dx *= Math.SQRT1_2; dy *= Math.SQRT1_2; }
    player.run = keys.has("shift");
    const run = player.run ? RUN : 1, s = scaleAt(player.y);
    const dropChance = player.run ? DROP_RUN_PER_S : DROP_WALK_PER_S;
    if (hasBook && Math.random() < dropChance * dt) {
      hasBook = false;
      const bx = player.x - dx * 6 * s, by = player.y - dy * 2 * s; // cai um pouco atrás (se der)
      const [x, y] = walkable(bx, by) ? [bx, by] : [player.x, player.y];
      items.push({ scene: sceneName, x, y, name: "cancioneiro", art: CANCIONEIRO, onPick: () => { hasBook = true; } });
      say("Deixaste cair o cancioneiro!");
    }
    const v = run * WALK * s; // mais longe = mais pequeno = mais lento
    // eixo a eixo: encostado a uma borda, desliza ao longo dela
    const nx = player.x + dx * v * dt, ny = player.y + dy * v * dt;
    if (dx && walkable(nx, player.y)) player.x = nx;
    if (dy) {
      if (walkable(player.x, ny)) player.y = ny;
      else if (!dx) {
        const step = Math.abs(ny - player.y);
        for (const side of [-1, 1]) {
          if (walkable(player.x + side * step, ny)) { player.x += side * step; player.y = ny; break; }
        }
      }
    }
    player.dir = dx ? (dx > 0 ? 2 : 3) : (dy < 0 ? 1 : 0);
    player.walkT += run * dt * 1000;
  } else { player.walkT = 0; player.run = false; }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#000"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (bgs[sceneName].complete) ctx.drawImage(bgs[sceneName], ox, oy, W * view, H * view);
  drawWallBanner();

  // camada de objetos, itens e boneco, ordenados por profundidade (y dos pés / fundo da pegada)
  const its = here();
  const layer = [
    ...(scene.props ?? []).filter(puzzleElementIsVisible).map((o) => [o.foot[1] + o.foot[3], () => drawProp(o)]),
    ...(sceneName === "fundo1" && selectedChallengeByScene.fundo1 === "person" && puzzleIsAvailable("fundo1")
      ? [[detiNpc.y, () => drawDetiNpc(now)]]
      : []),
    ...(sceneName === "fundo2" && selectedChallengeByScene.fundo2 === "snowman" && puzzleIsAvailable("fundo2") && snowmanComplete
      ? snowmanAccessories.map((o) => [219, () => drawProp(o)])
      : []),
    ...(sceneName === "fundo3" && puzzleIsAvailable("fundo3")
      ? selectedChallengeByScene.fundo3 === "crowd"
        ? aristidesCrowd.map((person) => [person.y, () => drawAristidesPerson(person)])
        : [[pingPongOpponent.y, () => drawPingPongOpponent()]]
      : []),
    ...(sceneName === "fundo4" && puzzleIsAvailable("fundo4")
      ? selectedChallengeByScene.fundo4 === "follow-present"
        ? presentWorldPositions.map((present, index) => [present.y, () => drawWorldPresent(index, now)])
        : [[complexTerminal.y, () => drawComplexTerminal()]]
      : []),
    ...(sceneName === "fundo5" && puzzleIsAvailable("fundo5")
      ? selectedChallengeByScene.fundo5 === "santa"
        ? [[santaNpc.y, () => drawSantaNpc()]]
        : [[grinchGift.y, () => drawGrinchGift()]]
      : []),
    ...its.map((it) => [it.y, () => drawItem(it, now)]),
    [player.y, () => drawPlayer(now)],
  ].sort((a, b) => a[0] - b[0]);
  for (const [, draw] of layer) draw();
  drawSal(dt, now / 1000);
  if (sceneName === "fundo2" && selectedChallengeByScene.fundo2 === "snowman" && puzzleIsAvailable("fundo2") && snowmanSpeech) {
    drawSpeechBubble(snowmanSpeech, 286, 156, now, snowmanComplete, snowmanSpeechUntil);
  }
  if (sceneName === "fundo1" && selectedChallengeByScene.fundo1 === "person" && puzzleIsAvailable("fundo1") && detiSpeech) {
    drawSpeechBubble(detiSpeech, detiNpc.x, detiNpc.y - 36 * scaleAt(detiNpc.y), now, detiChallengeComplete, detiSpeechUntil, 14, 8);
  }
  if (sceneName === "fundo3" && selectedChallengeByScene.fundo3 === "crowd" && puzzleIsAvailable("fundo3")) {
    for (const person of aristidesCrowd) {
      if (!person.dialogue) continue;
      const headY = person.y - 32 * scaleAt(person.y) * 1.1;
      drawSpeechBubble(person.dialogue, person.x, headY, now, true, Infinity, 10, 6);
    }
  }
  if (sceneName === "fundo5" && selectedChallengeByScene.fundo5 === "santa" && puzzleIsAvailable("fundo5") && santaSpeech) {
    const headY = santaNpc.y - 36 * scaleAt(santaNpc.y);
    drawSpeechBubble(santaSpeech, santaNpc.x, headY, now, santaChallengeComplete, santaSpeechUntil, 14, 8);
  }

  const controls = `WASD/setas · Shift corre · E interagir · M ${window.mapUnlocked ? "mapa" : "bloqueado"}`;
  drawTag(controls, 12, 8, 14, false);
  if (challengeStartedAt !== null) {
    const elapsed = Math.floor(((completionTimeMs ?? (now - challengeStartedAt)) / 1000));
    const time = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;
    drawTag(`Tempo ${time} · M desbloqueado`, canvas.width - 12, 8, 14, false);
    const entered = codeBuffer.padEnd(4, "·").split("").join(" ");
    drawTag(`Código: ${entered} · 4 dígitos, Del apaga`, canvas.width / 2, 36, 13);
  }
  if (now < msgUntil) drawActionLog(msg);
  const it = its.find(near);
  if (it) {
    const lx = ox + it.x * view, ly = oy + it.y * view;
    drawTag(`E — apanhar ${it.name}`, lx, ly + 8);
  } else if (nearDetiNpc()) {
    const action = detiChallengeComplete ? "ver código" : "falar com o homem";
    const lx = ox + detiNpc.x * view, ly = oy + detiNpc.y * view;
    drawTag(`E — ${action}`, lx, ly + 8);
  } else if (nearSnowman() && !snowmanComplete) {
    const action = inventory.size === SNOWMAN_ITEMS.length ? "devolver peças" : "falar com boneco";
    const lx = ox + 286 * view, ly = oy + 219 * view;
    drawTag(`E — ${action}`, lx, ly + 8);
  } else if (nearbyPresentIndex() >= 0) {
    const present = presentWorldPositions[nearbyPresentIndex()];
    const lx = ox + present.x * view, ly = oy + present.y * view;
    drawTag(presentChallengeComplete ? "E — ver código" : "E — seguir a prenda", lx, ly + 8);
  } else if (nearPingPongOpponent()) {
    const lx = ox + pingPongOpponent.x * view, ly = oy + pingPongOpponent.y * view;
    drawTag(pingPongChallengeComplete ? "E — ver código" : "E — jogar pingue-pongue", lx, ly + 8);
  } else if (nearTerminal()) {
    const lx = ox + complexTerminal.x * view, ly = oy + complexTerminal.y * view;
    drawTag(terminalChallengeComplete ? "E — abrir terminal" : "E — usar o PC", lx, ly + 8);
  } else if (nearSanta()) {
    const action = santaChallengeComplete ? "ver código" : santaTalked ? "ajudar o Pai Natal" : "falar com o Pai Natal";
    const lx = ox + santaNpc.x * view, ly = oy + santaNpc.y * view;
    drawTag(`E — ${action}`, lx, ly + 8);
  } else if (nearGrinchGift()) {
    const action = grinchChallengeComplete ? "ver código" : "proteger a prenda";
    const lx = ox + grinchGift.x * view, ly = oy + grinchGift.y * view;
    drawTag(`E — ${action}`, lx, ly + 8);
  }
  drawInventory();
  if (window.drawMap) drawMap();
  drawCluePanel();
  drawPresentPopup(now);
  drawTerminalPopup(now);
  drawPingPongPopup(now);
  drawSantaPopup(now);
  drawGrinchPopup(now);
  drawCompletionPopup();
  requestAnimationFrame(tick);
}

function drawPlayer(now) {
  const phase = Math.floor(player.walkT / STEP_MS) % 4;
  const col = (player.run ? [3, 0, 4, 0] : [0, 1, 0, 2])[phase]; // corrida: A, passagem, B, passagem
  spriteAt(player.x, player.y);
  const sx = col * (FW + 2) + 1, sy = (player.dir + (hasBook ? 0 : 4)) * (FH + 2) + 1; // linhas 4-7: sem livro
  // parado: respira (tronco desce 1 px); a correr: tronco sobe 1 px na fase no ar
  const bob = player.walkT ? (player.run && phase % 2 === 0 ? -1 : 0) : Math.floor(now / BREATH_MS) % 2;
  ctx.drawImage(sheet, sx, sy + HIP, FW, FH - HIP, -FW / 2, HIP - FH, FW, FH - HIP);  // pernas
  ctx.drawImage(sheet, sx, sy, FW, HIP, -FW / 2, bob - FH, FW, HIP);                 // resto
}

function drawGameIntroArt() {
  gameIntroArt.imageSmoothingEnabled = false;
  gameIntroArt.clearRect(0, 0, 220, 90);
  gameIntroArt.drawImage(sheet, 1, 1, 32, 17, 46, 5, 128, 68);
}

go(sceneName);
Promise.all([sheet.decode(), bgs[sceneName].decode(), loadClues()]).then(
  ([, , clues]) => {
    availableClues = clues;
    gameDataReady = true;
    drawGameIntroArt();
    requestAnimationFrame((t) => { last = t; tick(t); });
  },
  (error) => {
    console.error(error);
    document.body.textContent = `Erro ao carregar o jogo: ${error.message}`;
  });
