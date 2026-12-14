// Small, self-contained QR encoder for numeric four-digit challenge codes (QR version 1-L).
(() => {
  const QR_SIZE = 21;
  const DATA_CODEWORDS = 19;

  function randomCode(challenge) {
    const key = `challenge-code-${challenge}`;
    const previous = Number(sessionStorage.getItem(key));
    const data = new Uint32Array(1);
    crypto.getRandomValues(data);
    let value = 1000 + (data[0] % 9000);
    if (value === previous) value = 1000 + ((value - 999) % 9000);
    sessionStorage.setItem(key, String(value));
    return String(value);
  }

  function multiply(a, b) {
    let result = 0;
    while (b) {
      if (b & 1) result ^= a;
      a <<= 1;
      if (a & 0x100) a ^= 0x11d;
      b >>>= 1;
    }
    return result;
  }

  // coeficientes do polinómio gerador Reed-Solomon de grau 7 (versão 1-L), como elementos de GF(256)
  const ECC = (() => {
    const g = Array(7).fill(0);
    g[6] = 1;
    let root = 1;
    for (let i = 0; i < 7; i++) {
      for (let j = 0; j < 7; j++) {
        g[j] = multiply(g[j], root);
        if (j + 1 < 7) g[j] ^= g[j + 1];
      }
      root = multiply(root, 0x02);
    }
    return g;
  })();

  function codewordsFor(text) {
    const bits = [];
    const append = (value, length) => {
      for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
    };
    append(1, 4); // Numeric mode
    append(text.length, 10);
    for (let i = 0; i < text.length; i += 3) {
      const group = text.slice(i, i + 3);
      append(Number(group), group.length === 3 ? 10 : group.length === 2 ? 7 : 4);
    }

    const capacity = DATA_CODEWORDS * 8;
    for (let i = 0, n = Math.min(4, capacity - bits.length); i < n; i++) bits.push(0);
    while (bits.length % 8) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      data.push(bits.slice(i, i + 8).reduce((value, bit) => (value << 1) | bit, 0));
    }
    for (let pad = 0; data.length < DATA_CODEWORDS; pad++) data.push(pad % 2 ? 0x11 : 0xec);

    const ecc = Array(ECC.length).fill(0);
    for (const byte of data) {
      const factor = byte ^ ecc.shift();
      ecc.push(0);
      for (let i = 0; i < ECC.length; i++) ecc[i] ^= multiply(ECC[i], factor);
    }
    return data.concat(ecc);
  }

  function qrMatrix(text) {
    const modules = Array.from({ length: QR_SIZE }, () => Array(QR_SIZE).fill(false));
    const functions = Array.from({ length: QR_SIZE }, () => Array(QR_SIZE).fill(false));
    const setFunction = (x, y, dark) => {
      modules[y][x] = dark;
      functions[y][x] = true;
    };

    for (const [left, top] of [[0, 0], [QR_SIZE - 7, 0], [0, QR_SIZE - 7]]) {
      for (let dy = -1; dy <= 7; dy++) for (let dx = -1; dx <= 7; dx++) {
        const x = left + dx, y = top + dy;
        if (x < 0 || y < 0 || x >= QR_SIZE || y >= QR_SIZE) continue;
        const distance = Math.max(Math.abs(dx - 3), Math.abs(dy - 3));
        setFunction(x, y, dx >= 0 && dx <= 6 && dy >= 0 && dy <= 6 && distance !== 2);
      }
    }
    for (let i = 8; i < QR_SIZE - 8; i++) {
      setFunction(6, i, i % 2 === 0);
      setFunction(i, 6, i % 2 === 0);
    }

    const formatData = 0b01000; // Error correction L, mask 0
    let remainder = formatData;
    for (let i = 0; i < 10; i++) remainder = (remainder << 1) ^ ((remainder >>> 9) * 0x537);
    const format = ((formatData << 10) | remainder) ^ 0x5412;
    for (let i = 0; i <= 5; i++) setFunction(8, i, ((format >>> i) & 1) !== 0);
    setFunction(8, 7, ((format >>> 6) & 1) !== 0);
    setFunction(8, 8, ((format >>> 7) & 1) !== 0);
    setFunction(7, 8, ((format >>> 8) & 1) !== 0);
    for (let i = 9; i < 15; i++) setFunction(14 - i, 8, ((format >>> i) & 1) !== 0);
    for (let i = 0; i < 8; i++) setFunction(QR_SIZE - 1 - i, 8, ((format >>> i) & 1) !== 0);
    for (let i = 8; i < 15; i++) setFunction(8, QR_SIZE - 15 + i, ((format >>> i) & 1) !== 0);
    setFunction(8, QR_SIZE - 8, true);

    const words = codewordsFor(text);
    const dataBits = words.flatMap((word) =>
      Array.from({ length: 8 }, (_, i) => (word >>> (7 - i)) & 1));
    let bit = 0, upward = true;
    for (let right = QR_SIZE - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < QR_SIZE; vert++) {
        const y = upward ? QR_SIZE - 1 - vert : vert;
        for (let offset = 0; offset < 2; offset++) {
          const x = right - offset;
          if (!functions[y][x]) {
            const value = bit < dataBits.length ? dataBits[bit++] !== 0 : false;
            modules[y][x] = value !== ((x + y) % 2 === 0); // Mask 0
          }
        }
      }
      upward = !upward;
    }
    return modules;
  }

  function createChallengePoster(code = randomCode("deti")) {
    const poster = document.createElement("canvas");
    poster.width = 100;
    poster.height = 50;
    const ctx = poster.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = "#342c24";
    ctx.fillRect(1, 3, 98, 44);
    ctx.fillStyle = "#c5a36d";
    ctx.fillRect(3, 4, 94, 42);
    ctx.fillStyle = "#8f4339";
    ctx.fillRect(5, 6, 90, 38);
    ctx.fillStyle = "#d8bc86";
    ctx.fillRect(5, 6, 90, 1);
    ctx.fillRect(5, 43, 90, 1);

    ctx.fillStyle = "#342c24";
    ctx.fillRect(9, 3, 2, 4);
    ctx.fillRect(89, 3, 2, 4);
    ctx.fillStyle = "#e9d8b2";
    ctx.font = "bold 7px monospace";
    ctx.textAlign = "left";
    ctx.fillText("Grande", 9, 19);
    ctx.fillText("evento", 9, 27);
    ctx.font = "bold 10px monospace";
    ctx.fillText("Deti", 9, 38);
    ctx.fillStyle = "#d8bc86";
    ctx.fillRect(9, 31, 48, 1);

    const matrix = qrMatrix(code);
    const qr = document.createElement("canvas");
    const moduleSize = 1, quiet = 4;
    qr.width = qr.height = (QR_SIZE + quiet * 2) * moduleSize;
    const qctx = qr.getContext("2d");
    qctx.fillStyle = "#fff";
    qctx.fillRect(0, 0, qr.width, qr.height);
    qctx.fillStyle = "#000";
    matrix.forEach((row, y) => row.forEach((dark, x) => {
      if (dark) qctx.fillRect((x + quiet) * moduleSize, (y + quiet) * moduleSize, moduleSize, moduleSize);
    }));
    ctx.drawImage(qr, 66, 9);

    const image = new Image();
    image.src = poster.toDataURL();
    return image;
  }

  window.createChallengePoster = createChallengePoster;
  window.createChallengeCode = randomCode;
})();
