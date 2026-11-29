// Ícones desenhados (sem depender de fontes), para quem ainda não sabe ler.
// Cada função desenha o ícone centrado em (0, 0), cabendo num quadrado de lado "s".

import Phaser from 'phaser';
import { texturaTatica } from './iconesTatica.js';

const BRANCO = 0xffffff;
const PRETO = 0x1d2b53;
const AMARELO = 0xffd600;
const VERMELHO = 0xe53935;

// Seta grossa de (x1, y1) até (x2, y2).
function seta(g, x1, y1, x2, y2, cor, esp) {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const ponta = esp * 2.4;
  const bx = x2 - Math.cos(ang) * ponta;
  const by = y2 - Math.sin(ang) * ponta;
  g.lineStyle(esp, cor, 1);
  g.lineBetween(x1, y1, bx, by);
  g.fillStyle(cor, 1);
  const lado = ang + Math.PI / 2;
  g.fillTriangle(
    x2,
    y2,
    bx + Math.cos(lado) * esp * 1.5,
    by + Math.sin(lado) * esp * 1.5,
    bx - Math.cos(lado) * esp * 1.5,
    by - Math.sin(lado) * esp * 1.5,
  );
}

// Bola clássica de gomos (estilo anos 70): fundo branco, pentágono preto no meio,
// pedaços de pentágonos na borda e as costuras ligando tudo.
function pentagono(g, x, y, r, giro, cx = x, cy = y, limite = Infinity) {
  const pts = [];
  for (let k = 0; k < 5; k++) {
    const a = giro + (k * 2 * Math.PI) / 5;
    let px = x + Math.cos(a) * r;
    let py = y + Math.sin(a) * r;
    // Pontos que saem da bola são puxados para a borda (o gomo fica "cortado" pela borda).
    const d = Math.hypot(px - cx, py - cy);
    if (d > limite) {
      px = cx + ((px - cx) / d) * limite;
      py = cy + ((py - cy) / d) * limite;
    }
    pts.push(new Phaser.Geom.Point(px, py));
  }
  g.fillPoints(pts, true);
  return pts;
}

export function bola(g, x, y, r, corFundo = BRANCO, corGomo = PRETO) {
  g.fillStyle(corFundo, 1);
  g.fillCircle(x, y, r);
  const cima = -Math.PI / 2;
  // Costuras: de cada ponta do pentágono do meio até a borda.
  g.lineStyle(Math.max(0.7, r * 0.045), corGomo, 1);
  for (let k = 0; k < 5; k++) {
    const a = cima + (k * 2 * Math.PI) / 5;
    g.lineBetween(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3, x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  g.fillStyle(corGomo, 1);
  pentagono(g, x, y, r * 0.36, cima);
  // Gomos da borda, entre as costuras, cortados pela borda da bola.
  for (let k = 0; k < 5; k++) {
    const a = cima + Math.PI / 5 + (k * 2 * Math.PI) / 5;
    pentagono(g, x + Math.cos(a) * r * 0.97, y + Math.sin(a) * r * 0.97, r * 0.25, a + Math.PI, x, y, r);
  }
  g.lineStyle(Math.max(1, r * 0.08), PRETO, 1);
  g.strokeCircle(x, y, r);
}

// Estrela de 5 pontas; pontas que saem do círculo (centro cx, cy, raio "limite") são puxadas para a borda.
function estrela(g, x, y, rFora, rDentro, giro, cx = x, cy = y, limite = Infinity) {
  const pts = [];
  for (let k = 0; k < 10; k++) {
    const a = giro + (k * Math.PI) / 5;
    const r = k % 2 === 0 ? rFora : rDentro;
    let px = x + Math.cos(a) * r;
    let py = y + Math.sin(a) * r;
    const d = Math.hypot(px - cx, py - cy);
    if (d > limite) {
      px = cx + ((px - cx) / d) * limite;
      py = cy + ((py - cy) / d) * limite;
    }
    pts.push(new Phaser.Geom.Point(px, py));
  }
  g.fillPoints(pts, true);
}

// Bola de estrelas: marca de gol ao lado do jogador. Bem diferente da bola do jogo (que tem gomos),
// para ninguém confundir a marca com quem está com a bola.
export function bolaDeEstrelas(g, x, y, r, corFundo = BRANCO, corEstrela = PRETO) {
  g.fillStyle(corFundo, 1);
  g.fillCircle(x, y, r);
  const cima = -Math.PI / 2;
  g.fillStyle(corEstrela, 1);
  estrela(g, x, y, r * 0.5, r * 0.21, cima);
  for (let k = 0; k < 5; k++) {
    const a = cima + Math.PI / 5 + (k * 2 * Math.PI) / 5;
    estrela(g, x + Math.cos(a) * r * 0.98, y + Math.sin(a) * r * 0.98, r * 0.42, r * 0.17, a + Math.PI, x, y, r);
  }
  g.lineStyle(Math.max(1, r * 0.1), PRETO, 1);
  g.strokeCircle(x, y, r);
}

// Marca do goleiro: luva branca com contorno preto (dedos, dedão separado e tira no punho)
// dentro de um círculo laranja, a cor dos goleiros, com borda preta.
export function luvaDeGoleiro(g, x, y, r, corFundo = 0xff6d00, corLuva = 0xffffff) {
  g.fillStyle(corFundo, 1);
  g.fillCircle(x, y, r);
  const k = r;
  const P = (px, py) => new Phaser.Geom.Point(x + px * k, y + py * k);
  // Cápsula (retângulo de pontas redondas) de (x1,y1) até (x2,y2), com largura w.
  const capsula = (x1, y1, x2, y2, w) => {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const pts = [];
    for (let t = -90; t <= 90; t += 15) {
      const ang = a + (t * Math.PI) / 180;
      pts.push(P(x2 + (Math.cos(ang) * w) / 2, y2 + (Math.sin(ang) * w) / 2));
    }
    for (let t = 90; t <= 270; t += 15) {
      const ang = a + (t * Math.PI) / 180;
      pts.push(P(x1 + (Math.cos(ang) * w) / 2, y1 + (Math.sin(ang) * w) / 2));
    }
    g.fillPoints(pts, true);
  };
  const dedos = [
    [-0.2, -0.5],
    [0.01, -0.62],
    [0.21, -0.58],
    [0.39, -0.42],
  ];
  const desenhar = (cor, f) => {
    g.fillStyle(cor, 1);
    for (const [dx, topo] of dedos) capsula(dx, 0.05, dx, topo, 0.2 + 2 * f);
    capsula(-0.18, 0.2, -0.5, -0.16, 0.22 + 2 * f); // dedão, inclinado para fora
    g.fillRoundedRect(x + (-0.3 - f) * k, y + (-0.18 - f) * k, (0.79 + 2 * f) * k, (0.5 + 2 * f) * k, 0.16 * k); // palma
    g.fillRoundedRect(x + (-0.26 - f) * k, y + (0.32 - f) * k, (0.72 + 2 * f) * k, (0.27 + 2 * f) * k, 0.04 * k); // punho
  };
  desenhar(PRETO, 0.07);
  desenhar(corLuva, 0);
  // Risquinhos pretos separando os dedos e o dedão.
  const linha = Math.max(1, r * 0.08);
  g.lineStyle(linha, PRETO, 1);
  for (const [px, ate] of [[-0.1, -0.3], [0.11, -0.4], [0.3, -0.3]]) g.lineBetween(x + px * k, y + 0.0 * k, x + px * k, y + ate * k);
  g.lineBetween(x + -0.27 * k, y + 0.2 * k, x + -0.4 * k, y + 0.0 * k);
  // Tira do punho (com velcro na cor do fundo).
  g.lineBetween(x + -0.26 * k, y + 0.32 * k, x + 0.46 * k, y + 0.32 * k);
  g.fillStyle(corFundo, 1);
  g.fillRoundedRect(x + -0.14 * k, y + 0.39 * k, 0.48 * k, 0.12 * k, 0.05 * k);
  g.lineStyle(Math.max(1, r * 0.09), PRETO, 1);
  g.strokeCircle(x, y, r);
}

// Marca de assistência: chuteira dentro de um círculo, no mesmo estilo da marca de gol
// (dourada; vermelha com a chuteira amarela para quem deu 3 assistências ou mais).
export function chuteiraDeAssistencia(g, x, y, r, corFundo = 0xffd600, corBota = PRETO) {
  g.fillStyle(corFundo, 1);
  g.fillCircle(x, y, r);
  const k = r * 1.12;
  const dy = -0.02;
  const P = (px, py) => new Phaser.Geom.Point(x + px * k, y + (py + dy) * k);
  // Corpo da chuteira, com o bico arredondado para a direita (cano baixo, língua levantada).
  const pts = [P(-0.66, 0.18), P(-0.67, -0.08), P(-0.62, -0.3), P(-0.54, -0.36), P(-0.45, -0.32), P(-0.36, -0.2), P(-0.22, -0.14), P(-0.1, -0.19), P(-0.06, -0.34), P(0.02, -0.38), P(0.1, -0.31), P(0.3, -0.16), P(0.46, -0.07)];
  for (let a = -80; a <= 90; a += 17) {
    const t = (a * Math.PI) / 180;
    pts.push(P(0.48 + Math.cos(t) * 0.16, 0.06 + Math.sin(t) * 0.12));
  }
  g.fillStyle(corBota, 1);
  g.fillPoints(pts, true);
  // Travas embaixo da sola.
  for (const px of [-0.55, -0.37, 0.12, 0.3, 0.48]) g.fillRoundedRect(x + (px - 0.055) * k, y + (0.15 + dy) * k, 0.11 * k, 0.16 * k, 0.02 * k);
  // Cadarços: três risquinhos na cor do fundo, atravessando o peito do pé.
  g.lineStyle(Math.max(1, r * 0.09), corFundo, 1);
  for (const t of [0.2, 0.47, 0.74]) {
    const cx = 0.1 + (0.46 - 0.1) * t;
    const cy = -0.31 + (-0.07 + 0.31) * t;
    g.lineBetween(x + (cx - 0.02) * k, y + (cy + 0.03 + dy) * k, x + (cx - 0.08) * k, y + (cy + 0.13 + dy) * k);
  }
  g.lineStyle(Math.max(1, r * 0.1), PRETO, 1);
  g.strokeCircle(x, y, r);
}

// Campinho em pé: o time ataca para cima.
function campinho(g, s) {
  const w = s * 0.72;
  const h = s;
  g.fillStyle(0x43a047, 1);
  g.fillRect(-w / 2, -h / 2, w, h);
  g.lineStyle(Math.max(1, s * 0.03), BRANCO, 0.8);
  g.strokeRect(-w / 2, -h / 2, w, h);
  g.lineBetween(-w / 2, 0, w / 2, 0);
  g.strokeRect(-w * 0.25, -h / 2, w * 0.5, h * 0.14);
  g.strokeRect(-w * 0.25, h / 2 - h * 0.14, w * 0.5, h * 0.14);
  return { w, h };
}

const TATICAS = {
  normal(g, s) {
    campinho(g, s);
    bola(g, 0, 0, s * 0.13);
  },
  contra(g, s) {
    // Bola lá atrás e uma flecha rápida até o gol do outro lado.
    const { w, h } = campinho(g, s);
    bola(g, -w * 0.15, h * 0.32, s * 0.09);
    seta(g, -w * 0.05, h * 0.2, w * 0.18, -h * 0.4, 0x00e5ff, s * 0.075);
    g.lineStyle(Math.max(1, s * 0.03), 0x00e5ff, 0.7);
    g.lineBetween(-w * 0.38, h * 0.05, -w * 0.2, h * 0.05);
    g.lineBetween(-w * 0.4, -h * 0.05, -w * 0.18, -h * 0.05);
  },
  trabalhar(g, s) {
    // Muitos passes curtos: bolinhas ligadas em zigue-zague.
    const { w, h } = campinho(g, s);
    const pts = [[-w * 0.25, h * 0.38], [w * 0.22, h * 0.18], [-w * 0.22, -h * 0.02], [w * 0.22, -h * 0.2], [0, -h * 0.38]];
    g.lineStyle(Math.max(1, s * 0.045), AMARELO, 1);
    for (let i = 1; i < pts.length; i++) g.lineBetween(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
    for (const [x, y] of pts.slice(0, -1)) {
      g.fillStyle(AMARELO, 1);
      g.fillCircle(x, y, s * 0.05);
    }
    bola(g, pts[4][0], pts[4][1], s * 0.08);
  },
  zona(g, s) {
    // O campo dividido em quadrados: cada um cuida do seu pedaço.
    const { w, h } = campinho(g, s);
    const cores = [0x42a5f5, 0x66bb6a, 0xffca28];
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++) {
        g.fillStyle(cores[(i + j) % 3], 0.55);
        g.fillRect(-w / 2 + (i * w) / 3 + s * 0.02, h * 0.02 + (j * h) / 4.4, w / 3 - s * 0.04, h / 4.4 - s * 0.03);
      }
  },
  lados(g, s) {
    const { w, h } = campinho(g, s);
    seta(g, -w * 0.33, h * 0.4, -w * 0.33, -h * 0.3, AMARELO, s * 0.075);
    seta(g, w * 0.33, h * 0.4, w * 0.33, -h * 0.3, AMARELO, s * 0.075);
  },
  pressao(g, s) {
    const { w, h } = campinho(g, s);
    bola(g, 0, -h * 0.3, s * 0.1);
    seta(g, -w * 0.4, h * 0.1, -w * 0.13, -h * 0.22, VERMELHO, s * 0.06);
    seta(g, w * 0.4, h * 0.1, w * 0.13, -h * 0.22, VERMELHO, s * 0.06);
    seta(g, 0, h * 0.35, 0, -h * 0.15, VERMELHO, s * 0.06);
  },
  tudo(g, s) {
    const { w, h } = campinho(g, s);
    for (const x of [-w * 0.3, 0, w * 0.3]) seta(g, x, h * 0.42, x, -h * 0.42, 0xff6d00, s * 0.065);
  },
  retranca(g, s) {
    const { w, h } = campinho(g, s);
    // Um muro de tijolos na frente do gol.
    const tw = w / 4;
    const th = h * 0.1;
    for (let linha = 0; linha < 2; linha++) {
      const y = h * 0.18 + linha * th;
      const desloc = linha % 2 ? tw / 2 : 0;
      for (let i = -1; i < 5; i++) {
        const x = -w / 2 + i * tw + desloc;
        const x1 = Math.max(-w / 2, x);
        const x2 = Math.min(w / 2, x + tw);
        if (x2 <= x1) continue;
        g.fillStyle(0xbf5a36, 1);
        g.fillRect(x1, y, x2 - x1, th);
        g.lineStyle(Math.max(1, s * 0.025), 0xf5e6d3, 1);
        g.strokeRect(x1, y, x2 - x1, th);
      }
    }
  },
};

// Rostinhos do treinador.
function rosto(g, s, cor) {
  const r = s * 0.46;
  g.fillStyle(cor, 1);
  g.fillCircle(0, 0, r);
  g.lineStyle(Math.max(1.5, s * 0.04), PRETO, 1);
  g.strokeCircle(0, 0, r);
  return r;
}

const TREINADOR = {
  // Carinha feliz com joinha.
  incentivo(g, s) {
    const r = rosto(g, s, AMARELO);
    g.fillStyle(PRETO, 1);
    g.fillCircle(-r * 0.35, -r * 0.25, r * 0.12);
    g.fillCircle(r * 0.35, -r * 0.25, r * 0.12);
    g.lineStyle(Math.max(2, s * 0.07), PRETO, 1);
    g.beginPath();
    g.arc(0, r * 0.05, r * 0.55, 0.15 * Math.PI, 0.85 * Math.PI, false);
    g.strokePath();
    // Bochechas
    g.fillStyle(0xff8a80, 0.8);
    g.fillCircle(-r * 0.6, r * 0.2, r * 0.13);
    g.fillCircle(r * 0.6, r * 0.2, r * 0.13);
  },
  // Prancheta com a jogada desenhada.
  orientacao(g, s) {
    const w = s * 0.72;
    const h = s * 0.92;
    g.fillStyle(0x8d6e63, 1);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, s * 0.08);
    g.fillStyle(BRANCO, 1);
    g.fillRect(-w * 0.38, -h * 0.36, w * 0.76, h * 0.8);
    g.fillStyle(0x9e9e9e, 1);
    g.fillRoundedRect(-w * 0.22, -h / 2 - s * 0.03, w * 0.44, h * 0.12, s * 0.03);
    const e = Math.max(1.5, s * 0.05);
    g.lineStyle(e, VERMELHO, 1);
    const xx = -w * 0.18;
    const xy = h * 0.2;
    const d = s * 0.08;
    g.lineBetween(xx - d, xy - d, xx + d, xy + d);
    g.lineBetween(xx - d, xy + d, xx + d, xy - d);
    g.lineStyle(e, 0x1e88e5, 1);
    g.strokeCircle(w * 0.18, -h * 0.15, d);
    seta(g, xx + d, xy - d * 1.4, w * 0.12, -h * 0.02, PRETO, e * 0.9);
  },
  // Carinha brava.
  bronca(g, s) {
    const r = rosto(g, s, 0xff5722);
    const e = Math.max(2, s * 0.07);
    g.lineStyle(e, PRETO, 1);
    g.lineBetween(-r * 0.6, -r * 0.5, -r * 0.15, -r * 0.28);
    g.lineBetween(r * 0.6, -r * 0.5, r * 0.15, -r * 0.28);
    g.fillStyle(PRETO, 1);
    g.fillCircle(-r * 0.33, -r * 0.08, r * 0.11);
    g.fillCircle(r * 0.33, -r * 0.08, r * 0.11);
    g.beginPath();
    g.arc(0, r * 0.75, r * 0.4, 1.2 * Math.PI, 1.8 * Math.PI, false);
    g.strokePath();
  },
};

// Ícones dos botões comuns.
// Carinha redonda: humor = 1 sorriso, 0 boca reta, -1 boca triste (com sobrancelhas caídas).
function carinha(g, s, cor, humor) {
  g.fillStyle(cor, 1).fillCircle(0, 0, s * 0.46);
  g.lineStyle(Math.max(1, s * 0.06), PRETO, 1).strokeCircle(0, 0, s * 0.46);
  g.fillStyle(PRETO, 1);
  g.fillCircle(-s * 0.15, -s * 0.1, s * 0.06);
  g.fillCircle(s * 0.15, -s * 0.1, s * 0.06);
  g.lineStyle(Math.max(1.2, s * 0.08), PRETO, 1);
  g.beginPath();
  if (humor > 0) g.arc(0, s * 0.02, s * 0.22, 0.15 * Math.PI, 0.85 * Math.PI, false);
  else if (humor < 0) g.arc(0, s * 0.32, s * 0.2, 1.2 * Math.PI, 1.8 * Math.PI, false);
  else {
    g.moveTo(-s * 0.18, s * 0.18);
    g.lineTo(s * 0.18, s * 0.18);
  }
  g.strokePath();
  if (humor < 0) {
    g.lineBetween(-s * 0.26, -s * 0.24, -s * 0.08, -s * 0.2);
    g.lineBetween(s * 0.26, -s * 0.24, s * 0.08, -s * 0.2);
  }
}

const GERAIS = {
  play(g, s) {
    g.fillStyle(PRETO, 1);
    g.fillTriangle(-s * 0.3, -s * 0.4, -s * 0.3, s * 0.4, s * 0.4, 0);
  },
  pausa(g, s) {
    g.fillStyle(PRETO, 1);
    g.fillRect(-s * 0.32, -s * 0.38, s * 0.22, s * 0.76);
    g.fillRect(s * 0.1, -s * 0.38, s * 0.22, s * 0.76);
  },
  rapido(g, s) {
    g.fillStyle(PRETO, 1);
    g.fillTriangle(-s * 0.45, -s * 0.35, -s * 0.45, s * 0.35, 0, 0);
    g.fillTriangle(0, -s * 0.35, 0, s * 0.35, s * 0.45, 0);
  },
  voltar(g, s) {
    g.lineStyle(s * 0.14, PRETO, 1);
    g.beginPath();
    g.arc(s * 0.05, s * 0.05, s * 0.3, 1.1 * Math.PI, 0.55 * Math.PI, false);
    g.strokePath();
    g.fillStyle(PRETO, 1);
    g.fillTriangle(-s * 0.48, -s * 0.12, -s * 0.12, -s * 0.12, -s * 0.3, s * 0.2);
  },
  ok(g, s) {
    g.lineStyle(s * 0.16, 0x1b5e20, 1);
    g.lineBetween(-s * 0.38, 0, -s * 0.1, s * 0.3);
    g.lineBetween(-s * 0.13, s * 0.3, s * 0.4, -s * 0.32);
  },
  bola(g, s) {
    bola(g, 0, 0, s * 0.42);
  },
  // Bola vermelha: marca de quem fez 3 gols ou mais (hat-trick).
  bolaVermelha(g, s) {
    bola(g, 0, 0, s * 0.42, 0xff1744, PRETO);
  },
  // Marca de gol: bola de estrelas dourada (a bola do jogo é branca). Vermelha para quem fez 3 gols ou mais.
  gol(g, s) {
    bolaDeEstrelas(g, 0, 0, s * 0.42, 0xffd600, PRETO);
  },
  golTriplo(g, s) {
    bolaDeEstrelas(g, 0, 0, s * 0.42, 0xff1744, 0xffd600);
  },
  // Marca de assistência: chuteira dourada; vermelha com chuteira amarela a partir de 3 assistências.
  assistencia(g, s) {
    chuteiraDeAssistencia(g, 0, 0, s * 0.42, 0xffd600, PRETO);
  },
  assistenciaTripla(g, s) {
    chuteiraDeAssistencia(g, 0, 0, s * 0.42, 0xff1744, 0xffd600);
  },
  // Marca do goleiro no campo: luva estilizada dentro de um círculo, no estilo das marcas de gol e assistência.
  marcaGoleiro(g, s) {
    luvaDeGoleiro(g, 0, 0, s * 0.42);
  },
  // Luva de goleiro (defesa).
  luva(g, s) {
    g.fillStyle(0x29b6f6, 1);
    g.fillRoundedRect(-s * 0.26, -s * 0.08, s * 0.52, s * 0.46, s * 0.1); // palma
    for (const [x, h] of [[-0.22, 0.34], [-0.08, 0.42], [0.06, 0.4], [0.2, 0.32]]) g.fillRoundedRect(s * (x - 0.06), -s * 0.08 - s * h, s * 0.12, s * (h + 0.06), s * 0.06);
    g.fillRoundedRect(-s * 0.46, s * 0.0, s * 0.24, s * 0.12, s * 0.06); // dedão
    g.fillStyle(0xffffff, 1);
    g.fillRect(-s * 0.26, s * 0.3, s * 0.52, s * 0.1); // punho
    g.lineStyle(Math.max(1, s * 0.05), PRETO, 1);
    g.strokeRoundedRect(-s * 0.26, -s * 0.08, s * 0.52, s * 0.48, s * 0.1);
  },
  // Trave com a bola passando raspando (quase gol).
  trave(g, s) {
    g.lineStyle(Math.max(1.5, s * 0.09), 0xffffff, 1);
    g.lineBetween(-s * 0.4, s * 0.35, -s * 0.4, -s * 0.3);
    g.lineBetween(-s * 0.4, -s * 0.3, s * 0.25, -s * 0.3);
    g.lineBetween(s * 0.25, -s * 0.3, s * 0.25, s * 0.35);
    bola(g, s * 0.3, -s * 0.36, s * 0.17);
  },
  trocar(g, s) {
    seta(g, -s * 0.4, -s * 0.18, s * 0.42, -s * 0.18, 0x2e7d32, s * 0.1);
    seta(g, s * 0.4, s * 0.2, -s * 0.42, s * 0.2, VERMELHO, s * 0.1);
  },
  // Chuteira (assistência), de lado, com o bico para a direita.
  chuteira(g, s) {
    g.fillStyle(0xff6d00, 1);
    g.fillPoints(
      [
        new Phaser.Geom.Point(-s * 0.45, -s * 0.35),
        new Phaser.Geom.Point(-s * 0.1, -s * 0.35),
        new Phaser.Geom.Point(-s * 0.05, -s * 0.05),
        new Phaser.Geom.Point(s * 0.35, s * 0.02),
        new Phaser.Geom.Point(s * 0.5, s * 0.2),
        new Phaser.Geom.Point(s * 0.45, s * 0.3),
        new Phaser.Geom.Point(-s * 0.45, s * 0.3),
      ],
      true,
    );
    g.fillStyle(0xffffff, 1);
    g.fillRect(-s * 0.45, s * 0.22, s * 0.9, s * 0.08);
    g.fillStyle(PRETO, 1);
    for (const x of [-0.35, -0.15, 0.15, 0.35]) g.fillRect(s * x - s * 0.04, s * 0.3, s * 0.08, s * 0.1);
    g.lineStyle(Math.max(1, s * 0.06), 0xffffff, 1);
    g.lineBetween(-s * 0.05, -s * 0.12, s * 0.12, -s * 0.06);
  },
  lapis(g, s) {
    // Lápis inclinado, para "toque para escrever".
    const pts = (lista) => lista.map(([x, y]) => {
      const a = -Math.PI / 4;
      return new Phaser.Geom.Point(x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a));
    });
    g.fillStyle(0xffd600, 1);
    g.fillPoints(pts([[-s * 0.45, -s * 0.12], [s * 0.22, -s * 0.12], [s * 0.22, s * 0.12], [-s * 0.45, s * 0.12]]), true);
    g.fillStyle(0xf5d0a9, 1);
    g.fillPoints(pts([[s * 0.22, -s * 0.12], [s * 0.45, 0], [s * 0.22, s * 0.12]]), true);
    g.fillStyle(PRETO, 1);
    g.fillPoints(pts([[s * 0.37, -s * 0.04], [s * 0.45, 0], [s * 0.37, s * 0.04]]), true);
    g.fillStyle(0xff8a80, 1);
    g.fillPoints(pts([[-s * 0.55, -s * 0.12], [-s * 0.45, -s * 0.12], [-s * 0.45, s * 0.12], [-s * 0.55, s * 0.12]]), true);
  },
  // Carinhas da motivação para a partida: verde feliz, amarela normal, vermelha desanimada.
  humorMotivado(g, s) {
    carinha(g, s, 0x43a047, 1);
  },
  humorNormal(g, s) {
    carinha(g, s, 0xfdd835, 0);
  },
  humorDesanimado(g, s) {
    carinha(g, s, 0xe53935, -1);
  },
  // Casinha (voltar ao início).
  casa(g, s) {
    g.fillStyle(PRETO, 1);
    g.fillTriangle(-s * 0.48, -s * 0.02, s * 0.48, -s * 0.02, 0, -s * 0.46);
    g.fillRect(-s * 0.32, -s * 0.06, s * 0.64, s * 0.5);
    g.fillStyle(0xdfe6f5, 1).fillRect(-s * 0.09, s * 0.14, s * 0.18, s * 0.3);
  },
  // Troféu (estatísticas e rankings).
  trofeu(g, s) {
    const OURO = 0xffc107;
    g.lineStyle(Math.max(2, s * 0.08), PRETO, 1);
    g.strokeCircle(-s * 0.3, -s * 0.2, s * 0.14);
    g.strokeCircle(s * 0.3, -s * 0.2, s * 0.14);
    g.fillStyle(OURO, 1).lineStyle(Math.max(1, s * 0.05), PRETO, 1);
    const copa = [[-s * 0.32, -s * 0.44], [s * 0.32, -s * 0.44], [s * 0.24, -s * 0.02], [s * 0.08, s * 0.12], [-s * 0.08, s * 0.12], [-s * 0.24, -s * 0.02]].map(([x, y]) => new Phaser.Geom.Point(x, y));
    g.fillPoints(copa, true);
    g.strokePoints(copa, true);
    g.fillRect(-s * 0.06, s * 0.12, s * 0.12, s * 0.16);
    g.fillStyle(PRETO, 1).fillRect(-s * 0.26, s * 0.28, s * 0.52, s * 0.16);
  },
  // Bandeira branca (abandonar a partida).
  bandeiraBranca(g, s) {
    g.fillStyle(PRETO, 1).fillRect(-s * 0.34, -s * 0.44, s * 0.08, s * 0.9);
    g.fillStyle(0xffffff, 1);
    g.lineStyle(Math.max(1, s * 0.05), PRETO, 1);
    const pts = [[-s * 0.26, -s * 0.42], [s * 0.1, -s * 0.34], [s * 0.42, -s * 0.4], [s * 0.42, s * 0.02], [s * 0.1, s * 0.08], [-s * 0.26, 0]].map(([x, y]) => new Phaser.Geom.Point(x, y));
    g.fillPoints(pts, true);
    g.strokePoints(pts, true);
  },
  // Engrenagem (configurações).
  engrenagem(g, s) {
    g.fillStyle(0x1d2b53, 1);
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      const c = Math.cos(a);
      const sn = Math.sin(a);
      const w = s * 0.12;
      const r1 = s * 0.28;
      const r2 = s * 0.46;
      g.fillPoints(
        [
          new Phaser.Geom.Point(c * r1 - sn * w, sn * r1 + c * w),
          new Phaser.Geom.Point(c * r2 - sn * w, sn * r2 + c * w),
          new Phaser.Geom.Point(c * r2 + sn * w, sn * r2 - c * w),
          new Phaser.Geom.Point(c * r1 + sn * w, sn * r1 - c * w),
        ],
        true,
      );
    }
    g.fillCircle(0, 0, s * 0.33);
    g.fillStyle(0xdfe6f5, 1).fillCircle(0, 0, s * 0.13);
  },
  // Contusão: cruz vermelha num círculo branco (enfermaria).
  contusao(g, s) {
    g.fillStyle(0xffffff, 1).fillCircle(0, 0, s * 0.46);
    g.lineStyle(Math.max(1, s * 0.05), 0xd32f2f, 1).strokeCircle(0, 0, s * 0.46);
    g.fillStyle(0xe53935, 1);
    g.fillRect(-s * 0.1, -s * 0.3, s * 0.2, s * 0.6);
    g.fillRect(-s * 0.3, -s * 0.1, s * 0.6, s * 0.2);
  },
  revanche(g, s) {
    g.lineStyle(s * 0.12, PRETO, 1);
    g.beginPath();
    g.arc(0, 0, s * 0.32, 0.2 * Math.PI, 1.7 * Math.PI, false);
    g.strokePath();
    g.fillStyle(PRETO, 1);
    g.fillTriangle(s * 0.1, -s * 0.5, s * 0.42, -s * 0.28, s * 0.08, -s * 0.08);
  },
};

const TODOS = { ...GERAIS };
for (const [k, f] of Object.entries(TATICAS)) TODOS[`tatica-${k}`] = f;
for (const [k, f] of Object.entries(TREINADOR)) TODOS[`treinador-${k}`] = f;

export const NOMES_ICONES = Object.keys(TODOS);

// Cria o ícone como um objeto Graphics na posição (x, y).
export function icone(cena, x, y, nome, s) {
  if (nome.startsWith('tatica-')) {
    const chave = texturaTatica(cena, nome.slice(7));
    if (chave) return cena.add.image(x, y, chave).setDisplaySize(s * 1.08, s * 1.08);
  }
  const g = cena.add.graphics({ x, y });
  TODOS[nome]?.(g, s);
  return g;
}
