// Ícones das táticas com mais acabamento: desenhados num canvas (degradês, sombras e brilho)
// e guardados como textura para reaproveitar. Cada um é um campinho visto de cima, atacando para cima.

const RES = 4; // pontos por unidade (fica nítido em telas boas)
const BASE = 100; // o desenho é feito num quadro de 100 x 100

function campo(ctx) {
  const w = 74;
  const h = 96;
  const x = (BASE - w) / 2;
  const y = (BASE - h) / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#4cc65e');
  g.addColorStop(1, '#23803a');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.clip();
  // Faixas do gramado
  for (let i = 0; i < 6; i += 2) {
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fillRect(x, y + (i * h) / 6, w, h / 6);
  }
  // Linhas
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
  ctx.beginPath();
  ctx.moveTo(x + 4, BASE / 2);
  ctx.lineTo(x + w - 4, BASE / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(BASE / 2, BASE / 2, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeRect(BASE / 2 - 16, y + 4, 32, 13);
  ctx.strokeRect(BASE / 2 - 16, y + h - 17, 32, 13);
  // Brilho de vidro na metade de cima
  const b = ctx.createLinearGradient(0, y, 0, y + h * 0.55);
  b.addColorStop(0, 'rgba(255,255,255,0.28)');
  b.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = b;
  ctx.fillRect(x, y, w, h * 0.55);
  ctx.restore();
  // Borda fina escura
  ctx.beginPath();
  ctx.roundRect(x + 0.6, y + 0.6, w - 1.2, h - 1.2, 8.5);
  ctx.strokeStyle = 'rgba(10,40,20,0.6)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

const clara = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * k));
  return `rgb(${c.join(',')})`;
};

// Seta com contorno branco, degradê e sombra. pts: caminho (2 ou 3 pontos; 3 = curva).
function seta(ctx, pts, cor, esp = 7) {
  const [a, b, c] = pts;
  const fim = c ?? b;
  const antes = c ? b : a;
  const ang = Math.atan2(fim[1] - antes[1], fim[0] - antes[0]);
  const ponta = esp * 1.9;
  const bx = fim[0] - Math.cos(ang) * ponta * 0.8;
  const by = fim[1] - Math.sin(ang) * ponta * 0.8;
  const caminho = () => {
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    if (c) ctx.quadraticCurveTo(b[0], b[1], bx, by);
    else ctx.lineTo(bx, by);
  };
  const cabeca = () => {
    const l = ang + Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(fim[0] + Math.cos(ang) * 1.5, fim[1] + Math.sin(ang) * 1.5);
    ctx.lineTo(bx + Math.cos(l) * ponta * 0.85 - Math.cos(ang) * 2, by + Math.sin(l) * ponta * 0.85 - Math.sin(ang) * 2);
    ctx.lineTo(bx - Math.cos(l) * ponta * 0.85 - Math.cos(ang) * 2, by - Math.sin(l) * ponta * 0.85 - Math.sin(ang) * 2);
    ctx.closePath();
  };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  // contorno branco
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = esp + 3.5;
  caminho();
  ctx.stroke();
  cabeca();
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.lineCap = 'round';
  const g = ctx.createLinearGradient(a[0], a[1], fim[0], fim[1]);
  g.addColorStop(0, clara(cor, 0.35));
  g.addColorStop(1, cor);
  ctx.strokeStyle = g;
  ctx.fillStyle = cor;
  ctx.lineWidth = esp;
  caminho();
  ctx.stroke();
  cabeca();
  ctx.fill();
  ctx.restore();
}

// Jogador: bolinha com volume.
function jogador(ctx, x, y, cor = '#1e88e5', r = 5.2) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 3;
  ctx.shadowOffsetY = 1.5;
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, clara(cor, 0.6));
  g.addColorStop(1, cor);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}

function bola(ctx, x, y, r = 6.5) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 3;
  ctx.shadowOffsetY = 1.5;
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(1, '#cfd8dc');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#263238';
  ctx.beginPath();
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5;
    ctx.lineTo(x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42);
  }
  ctx.fill();
  ctx.strokeStyle = '#263238';
  ctx.lineWidth = 0.8;
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.stroke();
  }
}

const AZUL = '#1e88e5';
const DESENHOS = {
  normal(ctx) {
    for (const [x, y] of [[33, 66], [67, 66], [50, 74], [38, 38], [62, 38]]) jogador(ctx, x, y);
    bola(ctx, 50, 50, 7.5);
  },
  contra(ctx) {
    // Rastro de velocidade
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 2;
    for (const [x, y, l] of [[22, 72, 10], [20, 80, 13], [24, 64, 8]]) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + l, y);
      ctx.stroke();
    }
    seta(ctx, [[40, 76], [36, 36], [64, 14]], '#00b8d4', 7);
    jogador(ctx, 66, 66);
    bola(ctx, 40, 80, 6);
  },
  tudo(ctx) {
    for (const x of [31, 50, 69]) seta(ctx, [[x, 82], [x, 16]], '#ff6d00', 6.5);
  },
  trabalhar(ctx) {
    const pts = [[34, 80], [64, 66], [36, 50], [64, 34], [46, 18]];
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#ffe082';
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = 2;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    ctx.restore();
    pts.slice(0, 4).forEach(([x, y]) => jogador(ctx, x, y, '#fbc02d'));
    bola(ctx, 46, 18, 6.5);
  },
  lados(ctx) {
    seta(ctx, [[24, 82], [22, 30], [40, 14]], '#ffd600', 6.5);
    seta(ctx, [[76, 82], [78, 30], [60, 14]], '#ffd600', 6.5);
  },
  pressao(ctx) {
    bola(ctx, 50, 24, 7);
    seta(ctx, [[20, 62], [41, 31]], '#e53935', 6);
    seta(ctx, [[80, 62], [59, 31]], '#e53935', 6);
    seta(ctx, [[50, 82], [50, 37]], '#e53935', 6);
  },
  zona(ctx) {
    const cores = ['#42a5f5', '#66bb6a', '#ffca28', '#ab47bc', '#26c6da', '#ff7043'];
    const x0 = 17;
    const w = 66 / 3;
    const y0 = 52;
    const h = 17;
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++) {
        const x = x0 + i * w;
        const y = y0 + j * h;
        ctx.fillStyle = cores[i + j * 3] + '88';
        ctx.beginPath();
        ctx.roundRect(x + 1.2, y + 1.2, w - 2.4, h - 2.4, 3);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        jogador(ctx, x + w / 2, y + h / 2, AZUL, 4.2);
      }
    bola(ctx, 50, 26, 6.5);
  },
  retranca(ctx) {
    // Muro de tijolos com volume na frente do gol.
    const x0 = 16;
    const x1 = 84;
    const tw = 17;
    const th = 8.5;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = '#7a3418';
    ctx.fillRect(x0, 56, x1 - x0, th * 2);
    ctx.restore();
    for (let linha = 0; linha < 2; linha++) {
      const y = 56 + linha * th;
      const desl = linha % 2 ? tw / 2 : 0;
      for (let x = x0 - desl; x < x1; x += tw) {
        const a = Math.max(x0, x);
        const b = Math.min(x1, x + tw);
        if (b - a < 1) continue;
        const g = ctx.createLinearGradient(0, y, 0, y + th);
        g.addColorStop(0, '#e07a4f');
        g.addColorStop(1, '#a9441f');
        ctx.fillStyle = g;
        ctx.fillRect(a + 0.7, y + 0.7, b - a - 1.4, th - 1.4);
      }
    }
    for (const [x, y] of [[30, 82], [50, 84], [70, 82], [40, 46], [60, 46]]) jogador(ctx, x, y, AZUL, 4.6);
  },
};

// Devolve o nome da textura do ícone (cria na primeira vez).
export function texturaTatica(cena, id) {
  const chave = `icone-tatica-${id}`;
  if (cena.textures.exists(chave)) return chave;
  const desenho = DESENHOS[id];
  if (!desenho) return null;
  const tex = cena.textures.createCanvas(chave, BASE * RES, BASE * RES);
  const ctx = tex.getContext();
  ctx.scale(RES, RES);
  campo(ctx);
  desenho(ctx);
  tex.refresh();
  return chave;
}
