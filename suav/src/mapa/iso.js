// Desenha o prédio em visão isométrica num <canvas> e anima as pessoas andando.
// Tudo é desenhado com formas simples (sem imagens), assim dá para trocar o mapa só editando planta.js.
import { carregarMapa, caminho, SALAS, SALA_BASE, SALA_DOCA, SALA_OFICINA, VAN, TELAS, salaDoPiso } from './planta.js';

const TW = 64; // largura de um piso na tela
const TH = 32; // altura de um piso na tela
const ALTURA_PAREDE = 26;
const VELOCIDADE = 4.5; // pisos por segundo

// Converte uma posição do mundo (x, y no chão, z para cima) em posição na tela.
const proj = (x, y, z = 0) => [(x - y) * (TW / 2), (x + y) * (TH / 2) - z];

function clarear(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)));
  return `rgb(${c.join(',')})`;
}

function poligono(ctx, pontos, cor) {
  ctx.beginPath();
  ctx.moveTo(...pontos[0]);
  for (const p of pontos.slice(1)) ctx.lineTo(...p);
  ctx.closePath();
  ctx.fillStyle = cor;
  ctx.fill();
}

// Uma caixa no mundo, de (ax, ay) até (bx, by), da altura z0 até z1. Mostra as 3 faces visíveis.
function caixa(ctx, ax, ay, bx, by, z0, z1, cor) {
  poligono(ctx, [proj(ax, by, z0), proj(bx, by, z0), proj(bx, by, z1), proj(ax, by, z1)], clarear(cor, -0.25)); // frente esquerda
  poligono(ctx, [proj(bx, ay, z0), proj(bx, by, z0), proj(bx, by, z1), proj(bx, ay, z1)], clarear(cor, -0.42)); // frente direita
  poligono(ctx, [proj(ax, ay, z1), proj(bx, ay, z1), proj(bx, by, z1), proj(ax, by, z1)], cor); // topo
}

// Meia parede da cabine: rodapé sólido e vidro transparente em cima.
function desenharVidro(ctx, { eixo, x, y }) {
  const e = 0.05;
  const [ax, ay, bx, by] = eixo === 'x' ? [x - e, y, x + e, y + 1] : [x, y - e, x + 1, y + e];
  caixa(ctx, ax, ay, bx, by, 0, 10, '#4f6f96');
  const face = eixo === 'x'
    ? [proj(bx, ay, 10), proj(bx, by, 10), proj(bx, by, 30), proj(bx, ay, 30)]
    : [proj(ax, by, 10), proj(bx, by, 10), proj(bx, by, 30), proj(ax, by, 30)];
  poligono(ctx, face, 'rgba(190, 225, 255, 0.28)');
  ctx.strokeStyle = 'rgba(235, 248, 255, 0.85)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(...face[3]); ctx.lineTo(...face[2]); ctx.stroke(); // perfil de cima
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.beginPath(); ctx.moveTo(...proj((ax + bx) / 2 - (eixo === 'y' ? 0.3 : 0), (ay + by) / 2 - (eixo === 'x' ? 0.3 : 0), 14)); ctx.lineTo(...proj((ax + bx) / 2 - (eixo === 'y' ? 0.1 : 0), (ay + by) / 2 - (eixo === 'x' ? 0.1 : 0), 26)); ctx.stroke(); // reflexo
}

// Tela da sala: projeção (níveis 1 e 2) ou painel de LED (3 e 4), meio transparente para aparecer através da parede.
// Desenhada em pedaços de 1 piso (de s0 a s1), para cada pedaço entrar na ordem certa com as paredes e os móveis.
function desenharTela(ctx, tela, nivel, t, s0, s1) {
  const { eixo, base, topo } = tela;
  const pt = (u, z) => (eixo === 'y' ? proj(u, tela.y + 0.02, z) : proj(tela.x - 0.02, u, z));
  const [a0, a1] = eixo === 'y' ? [tela.x0, tela.x1] : [tela.y0, tela.y1];
  const quad = (u0, u1, z0, z1) => {
    const c0 = Math.max(u0, s0), c1 = Math.min(u1, s1);
    if (c1 <= c0) return;
    poligono(ctx, [pt(c0, z0), pt(c1, z0), pt(c1, z1), pt(c0, z1)], ctx.fillStyle);
  };
  const pinta = (cor, ...q) => { ctx.fillStyle = cor; quad(...q); };
  ctx.save();
  if (nivel >= 3) { // painel de LED: moldura fina preta e imagem viva, em módulos
    ctx.globalAlpha = 0.85;
    pinta('#0b0d12', a0, a1, base - 2, topo + 2);
    const colunas = 6, fase = t / 1400;
    for (let i = 0; i < colunas; i++) {
      const u0 = a0 + ((a1 - a0) * i) / colunas, u1 = a0 + ((a1 - a0) * (i + 1)) / colunas;
      pinta(`hsl(${(205 + i * 10 + Math.sin(fase + i) * 20) % 360}, ${nivel >= 4 ? 80 : 65}%, ${nivel >= 4 ? 52 : 44}%)`, u0 + 0.02, u1 - 0.02, base, topo);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    const c0 = Math.max(a0, s0), c1 = Math.min(a1, s1);
    if (c1 > c0) for (let z = base + 6; z < topo; z += 6) { ctx.moveTo(...pt(c0, z)); ctx.lineTo(...pt(c1, z)); }
    ctx.stroke();
  } else { // tela de projeção: moldura preta, pano branco e a imagem do projetor (amarelada e piscando no nível 1)
    ctx.globalAlpha = 0.8;
    pinta('#1a1a1a', a0, a1, base - 1.5, topo + 1.5);
    pinta('#f4f4f0', a0 + 0.08, a1 - 0.08, base, topo);
    const m = (a1 - a0) * 0.12;
    pinta(nivel >= 2 ? 'rgba(60, 130, 220, 0.85)' : 'rgba(170, 140, 80, 0.7)', a0 + m, a1 - m, base + 4, topo - 4);
    if (nivel < 2 && Math.sin(t / 300) > 0.6) pinta('rgba(255,255,255,0.25)', a0 + m, a1 - m, base + 4, topo - 4);
  }
  ctx.restore();
}

// Projetor no teto: haste, corpo e o facho de luz até a tela.
function desenharProjetor(ctx, tela, nivel, t) {
  const { x, y } = tela.projetor;
  const Z = 78;
  ctx.save();
  // facho de luz (bem fraco; no nível 1 a lâmpada gasta oscila)
  const centro = tela.eixo === 'y' ? [(tela.x0 + tela.x1) / 2, tela.y] : [tela.x, (tela.y0 + tela.y1) / 2];
  const meia = ((tela.eixo === 'y' ? tela.x1 - tela.x0 : tela.y1 - tela.y0) / 2) * 0.76;
  const canto = (d, z) => (tela.eixo === 'y' ? proj(centro[0] + d, centro[1], z) : proj(centro[0], centro[1] + d, z));
  const zm = tela.base + 4, zM = tela.topo - 4;
  const brilho = nivel >= 2 ? 0.13 : 0.07 + Math.max(0, Math.sin(t / 300)) * 0.04;
  ctx.fillStyle = `rgba(255, 250, 210, ${brilho})`;
  const lente = proj(x, y, Z + 2);
  ctx.beginPath(); ctx.moveTo(...lente);
  for (const p of [canto(-meia, zM), canto(meia, zM), canto(meia, zm), canto(-meia, zm)]) ctx.lineTo(...p);
  ctx.closePath(); ctx.fill();
  // haste até o teto e o corpo do projetor
  ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(...proj(x, y, Z + 5)); ctx.lineTo(...proj(x, y, Z + 22)); ctx.stroke();
  caixa(ctx, x - 0.3, y - 0.3, x + 0.3, y + 0.3, Z - 1, Z + 5, nivel >= 2 ? '#e8e8e8' : '#c9c2a8');
  ctx.fillStyle = '#111';
  ctx.beginPath(); ctx.arc(...lente, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Mesa de som conforme a evolução da linha "mesa" da sala:
// 1 analógica (muitos faders e knobs), 2 digital (faders e uma tela), 3 processador (rack 2U e tela grande com os faders na tela).
function desenharMixer(ctx, P, C, tela, nivel, t) {
  C(0.03, 0.15, 0.97, 0.85, 0, 12, '#3a3f47'); // mesa
  const fader = (lx, ly0, ly1, fase) => { // trilho e botão do fader, no tampo
    ctx.strokeStyle = '#111'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(...P(lx, ly0, 15.2)); ctx.lineTo(...P(lx, ly1, 15.2)); ctx.stroke();
    const pos = ly0 + (ly1 - ly0) * (0.35 + 0.3 * Math.sin(t / 900 + fase));
    const [fx, fy] = P(lx, pos, 15.6);
    ctx.fillStyle = '#e8e8e8'; ctx.fillRect(fx - 2, fy - 1.5, 4, 3);
  };
  if (nivel <= 1) { // analógica: console grande cheio de knobs coloridos e 8 faders
    C(0.06, 0.2, 0.94, 0.8, 12, 15, '#4a4f58');
    for (let i = 0; i < 8; i++) {
      const lx = 0.12 + i * 0.108;
      for (let k = 0; k < 3; k++) {
        ctx.fillStyle = ['#ff5a5a', '#ffd34d', '#5ab8ff'][k];
        const [kx, ky] = P(lx, 0.26 + k * 0.08, 15.3);
        ctx.beginPath(); ctx.arc(kx, ky, 1.3, 0, Math.PI * 2); ctx.fill();
      }
      fader(lx, 0.52, 0.76, i);
    }
  } else if (nivel === 2) { // digital: menos faders, botões iluminados e uma tela tipo monitor
    C(0.08, 0.38, 0.92, 0.8, 12, 15, '#2b2f36');
    for (let i = 0; i < 6; i++) {
      const lx = 0.16 + i * 0.135;
      const [bx, by] = P(lx, 0.44, 15.3);
      ctx.fillStyle = i % 2 ? '#5ee37a' : '#ffd34d'; ctx.fillRect(bx - 1.5, by - 1, 3, 2);
      fader(lx, 0.5, 0.76, i);
    }
    C(0.25, 0.2, 0.75, 0.26, 12, 28, '#15191f'); // tela
    tela(0.28, 0.72, 0.26, 14.5, 26, '#123a5c');
    for (let i = 0; i < 6; i++) tela(0.31 + i * 0.065, 0.35 + i * 0.065, 0.262, 15.5, 16.5 + 6 * (0.5 + 0.5 * Math.sin(t / 250 + i)), '#5ee37a');
  } else { // processador: rack 2U em cima da mesa e tela grande com os faders desenhados na tela
    C(0.12, 0.42, 0.88, 0.72, 12, 19, '#1a1c20'); // rack 2U
    C(0.12, 0.71, 0.88, 0.73, 12.5, 18.5, '#2a2d33'); // frente do rack (lado do operador)
    for (let i = 0; i < 6; i++) {
      const [lx, ly] = P(0.2 + i * 0.1, 0.73, 16);
      ctx.fillStyle = (Math.sin(t / 400 + i * 1.7) > 0) ? '#5ee37a' : '#2f6f3f'; ctx.fillRect(lx - 1, ly - 1, 2, 2);
    }
    C(0.08, 0.18, 0.92, 0.24, 12, 36, '#0e1014'); // tela grande
    tela(0.11, 0.89, 0.24, 14, 34, '#0f2a44');
    for (let i = 0; i < 8; i++) { // faders na tela
      const a = 0.15 + i * 0.09;
      tela(a, a + 0.012, 0.242, 17, 31, '#8aa4bf');
      const z = 18 + 11 * (0.5 + 0.5 * Math.sin(t / 900 + i));
      tela(a - 0.018, a + 0.03, 0.244, z, z + 2, '#ffffff');
    }
  }
}

// Postos da cabine (mesa de som, PC e apoio), desenhados com a frente para o palco e o lado do operador atrás.
// Coordenadas locais: lx ao longo da mesa, ly de 0 (frente, palco) a 1 (operador). frente [0,-1] é o desenho padrão.
function desenharPosto(ctx, tipo, x, y, t, frente = [0, -1], nivelMesa = 1) {
  const girado = frente[0] === 1; // palco à direita: frente em +x, operador em -x
  const P = (lx, ly, z) => (girado ? proj(x + 1 - ly, y + lx, z) : proj(x + lx, y + ly, z));
  const C = (a, c, b, d, z0, z1, cor) => (girado ? caixa(ctx, x + 1 - d, y + a, x + 1 - c, y + b, z0, z1, cor) : caixa(ctx, x + a, y + c, x + b, y + d, z0, z1, cor));
  const tela = (a, b, ly, z0, z1, cor) => { if (!girado) poligono(ctx, [P(a, ly, z0), P(b, ly, z0), P(b, ly, z1), P(a, ly, z1)], cor); };
  if (tipo === 'S') desenharMixer(ctx, P, C, tela, nivelMesa, t);
  if (tipo === 'W') { // PC de vídeo: dois monitores virados para o operador
    C(0.05, 0.2, 0.95, 0.8, 0, 14, '#2f3540');
    for (const dx of [0.15, 0.55]) {
      C(dx, 0.25, dx + 0.3, 0.32, 14, 28, '#15191f');
      tela(dx + 0.02, dx + 0.28, 0.32, 16, 26, `hsl(${dx > 0.3 ? 0 : 140}, 60%, ${38 + Math.sin(t / 700 + dx * 9) * 6}%)`);
    }
  } else if (tipo === 'Y') { // apoio: mesinha com notebook e rádio
    C(0.15, 0.2, 0.85, 0.8, 0, 16, '#3a4556');
    C(0.3, 0.35, 0.7, 0.6, 16, 17, '#1d2228');
    C(0.3, 0.33, 0.7, 0.37, 17, 26, '#1d2228');
    tela(0.32, 0.68, 0.37, 18, 25, '#5fa8e8');
    C(0.72, 0.62, 0.8, 0.7, 16, 24, '#222');
  }
}

// Uma caixa girada: centro (cx, cy), frente apontando para (fx, fy), meia-largura hl (de lado) e meia-profundidade hd.
function caixaGirada(ctx, cx, cy, fx, fy, hl, hd, z0, z1, cor) {
  const n = Math.hypot(fx, fy); fx /= n; fy /= n;
  const sx = -fy, sy = fx;
  const c = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => [cx + sx * hl * a + fx * hd * b, cy + sy * hl * a + fy * hd * b]);
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = c[i], [bx, by] = c[(i + 1) % 4];
    const mx = (ax + bx) / 2 - cx, my = (ay + by) / 2 - cy; // normal de fora da face
    if (mx + my <= 0.001) continue; // face de trás, não aparece
    const escuro = mx > my ? -0.42 : -0.25;
    poligono(ctx, [proj(ax, ay, z0), proj(bx, by, z0), proj(bx, by, z1), proj(ax, ay, z1)], clarear(cor, escuro));
  }
  poligono(ctx, c.map(([x, y]) => proj(x, y, z1)), cor);
}

// Cadeira virada para (fx, fy): assento e encosto atrás.
function cadeiraVirada(ctx, x, y, fx, fy, cor = '#2f3e5c', parte = 'tudo') {
  const n = Math.hypot(fx, fy), ux = fx / n, uy = fy / n;
  if (parte !== 'encosto') caixaGirada(ctx, x + 0.5, y + 0.5, ux, uy, 0.25, 0.25, 0, 9, cor);
  if (parte !== 'assento') caixaGirada(ctx, x + 0.5 - ux * 0.22, y + 0.5 - uy * 0.22, ux, uy, 0.25, 0.04, 9, 20, cor);
}

// Bancada do plenário na diagonal, virada para (fx, fy), com monitor.
function bancadaVirada(ctx, x, y, fx, fy) {
  const n = Math.hypot(fx, fy), ux = fx / n, uy = fy / n;
  caixaGirada(ctx, x + 0.5, y + 0.5, ux, uy, 0.56, 0.24, 0, 14, '#a0703f');
  caixaGirada(ctx, x + 0.5 - ux * 0.05, y + 0.5 - uy * 0.05, ux, uy, 0.12, 0.03, 14, 24, '#1d2228');
}

// Microfone gooseneck: base na mesa e haste curva apontando para quem está sentado (para -y).
function gooseneck(ctx, x, y, dx = 0, dy = -1) {
  const b = proj(x, y, 20), m = proj(x + dx * 0.08, y + dy * 0.08, 32), p = proj(x + dx * 0.2, y + dy * 0.2, 36);
  ctx.strokeStyle = '#111'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(...b); ctx.quadraticCurveTo(...m, ...p); ctx.stroke();
  ctx.fillStyle = '#c62828'; ctx.beginPath(); ctx.arc(p[0], p[1], 1.8, 0, Math.PI * 2); ctx.fill();
}

function corDoNome(texto) {
  let h = 0;
  for (const ch of texto) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `hsl(${h % 360}, 55%, 50%)`;
}
const PELES = ['#f1c7a5', '#d9a47c', '#b87d56', '#8d5a3b', '#f5d6bd'];
const CABELOS = ['#2b1d14', '#5a3a22', '#111', '#a87b45', '#777'];

// ---------- Objetos ----------
function desenharObjeto(ctx, tipo, x, y, t, frente, nivelMesa) {
  switch (tipo) {
    case 'T': { // telão
      caixa(ctx, x, y + 0.05, x + 1, y + 0.2, 0, 40, '#222831');
      const tela = [proj(x, y + 0.2, 10), proj(x + 1, y + 0.2, 10), proj(x + 1, y + 0.2, 36), proj(x, y + 0.2, 36)];
      poligono(ctx, tela, `hsl(205, 70%, ${45 + Math.sin(t / 900) * 8}%)`);
      break;
    }
    case 'M': caixa(ctx, x, y + 0.2, x + 1, y + 0.8, 0, 20, '#7b4a2a'); break; // mesa diretora
    case 'G': // mesa diretora com microfone gooseneck
      caixa(ctx, x, y + 0.2, x + 1, y + 0.8, 0, 20, '#7b4a2a');
      gooseneck(ctx, x + 0.5, y + 0.35);
      break;
    case 'g': // mesa diretora única, no sentido do eixo y, com gooseneck para quem senta à direita
      caixa(ctx, x + 0.2, y, x + 0.8, y + 1, 0, 20, '#7b4a2a');
      gooseneck(ctx, x + 0.65, y + 0.5, 1, 0);
      break;
    case 'n': // assento da cadeira da mesa diretora virada para a esquerda (para o público)
      caixa(ctx, x + 0.22, y + 0.22, x + 0.78, y + 0.78, 0, 10, '#5b1f1f');
      break;
    case 'n^': // encosto dela
      caixa(ctx, x + 0.76, y + 0.22, x + 0.88, y + 0.78, 10, 26, '#5b1f1f');
      break;
    case 'Q': bancadaVirada(ctx, x, y, 1, 1); break; // bancada do plenário (lado de cima), virada para a mesa
    case 'J': bancadaVirada(ctx, x, y, 1, -1); break; // bancada do plenário (lado de baixo), virada para a mesa
    case 'D': cadeiraVirada(ctx, x, y, 1, 0); break; // cadeira virada para a direita (auditório)
    case 'F': cadeiraVirada(ctx, x, y, 1, 1); break; // cadeira do plenário (lado de cima)
    case 'H': cadeiraVirada(ctx, x, y, 1, -1); break; // cadeira do plenário (lado de baixo)
    case 'B': // bancada com monitor
      caixa(ctx, x + 0.05, y + 0.15, x + 0.95, y + 0.75, 0, 14, '#a0703f');
      caixa(ctx, x + 0.4, y + 0.3, x + 0.6, y + 0.36, 14, 24, '#1d2228');
      break;
    // Cadeiras com o encosto do lado da câmera: assento e encosto são desenhados separados,
    // para quem senta ficar entre os dois (assento, pessoa, encosto).
    case 'C': // assento da cadeira da plateia
      caixa(ctx, x + 0.25, y + 0.25, x + 0.75, y + 0.75, 0, 9, '#2f3e5c');
      break;
    case 'C^': // encosto da cadeira da plateia
      caixa(ctx, x + 0.25, y + 0.7, x + 0.75, y + 0.78, 9, 17, '#2f3e5c');
      break;
    case 'N': // cadeira da mesa diretora (estofada, de espaldar alto)
      caixa(ctx, x + 0.22, y + 0.22, x + 0.78, y + 0.78, 0, 10, '#5b1f1f');
      caixa(ctx, x + 0.22, y + 0.12, x + 0.78, y + 0.24, 10, 26, '#5b1f1f');
      break;
    case 'L': caixa(ctx, x + 0.3, y + 0.3, x + 0.7, y + 0.7, 0, 22, '#6b3f22'); break; // púlpito
    case 'K': { // câmera no tripé
      const [px, py] = proj(x + 0.5, y + 0.5);
      ctx.strokeStyle = '#222';
      ctx.lineWidth = 2;
      for (const d of [-6, 0, 6]) {
        ctx.beginPath();
        ctx.moveTo(px + d, py + (d === 0 ? 3 : 0));
        ctx.lineTo(px, py - 16);
        ctx.stroke();
      }
      caixa(ctx, x + 0.35, y + 0.4, x + 0.65, y + 0.6, 16, 26, '#30343a');
      ctx.fillStyle = Math.floor(t / 600) % 2 ? '#ff3b3b' : '#7a1d1d';
      ctx.beginPath();
      ctx.arc(...proj(x + 0.62, y + 0.62, 24), 1.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'S': case 'W': case 'Y': // postos da cabine: virados para o palco
      desenharPosto(ctx, tipo, x, y, t, frente, nivelMesa);
      break;
    case 'I': // mesa do instrutor (treinamento), com a cadeira dele atrás, virada para os alunos
      caixa(ctx, x + 0.3, y + 0.05, x + 0.7, y + 0.12, 9, 22, '#2f3e5c');
      caixa(ctx, x + 0.3, y + 0.08, x + 0.7, y + 0.42, 0, 9, '#2f3e5c');
    // falls through
    case 'O': // tampo da mesa do instrutor
      caixa(ctx, x, y + 0.45, x + 1, y + 0.95, 0, 15, '#8a5a32');
      if (tipo === 'I') {
        caixa(ctx, x + 0.55, y + 0.5, x + 0.85, y + 0.56, 15, 25, '#1d2228'); // monitor
        caixa(ctx, x + 0.2, y + 0.62, x + 0.45, y + 0.8, 15, 16, '#ddd'); // papéis
      }
      break;
    case 'Z': { // mesa de projeto: prancheta com planta azul, monitor grande e luminária
      caixa(ctx, x + 0.05, y + 0.1, x + 0.95, y + 0.85, 0, 16, '#d9d9d9');
      poligono(ctx, [proj(x + 0.15, y + 0.35, 16.5), proj(x + 0.6, y + 0.35, 16.5), proj(x + 0.6, y + 0.8, 16.5), proj(x + 0.15, y + 0.8, 16.5)], '#2f6fd1');
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(...proj(x + 0.2, y + 0.5, 16.6)); ctx.lineTo(...proj(x + 0.55, y + 0.5, 16.6)); ctx.moveTo(...proj(x + 0.35, y + 0.4, 16.6)); ctx.lineTo(...proj(x + 0.35, y + 0.75, 16.6)); ctx.stroke();
      caixa(ctx, x + 0.62, y + 0.2, x + 0.92, y + 0.26, 16, 32, '#1d2228'); // monitor grande
      poligono(ctx, [proj(x + 0.64, y + 0.26, 18), proj(x + 0.9, y + 0.26, 18), proj(x + 0.9, y + 0.26, 30), proj(x + 0.64, y + 0.26, 30)], '#7fd1a8');
      ctx.strokeStyle = '#f2b705'; ctx.lineWidth = 1.5; // luminária
      ctx.beginPath(); ctx.moveTo(...proj(x + 0.12, y + 0.15, 16)); ctx.lineTo(...proj(x + 0.12, y + 0.15, 30)); ctx.lineTo(...proj(x + 0.3, y + 0.3, 34)); ctx.stroke();
      ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(...proj(x + 0.3, y + 0.3, 32), 2.5, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'E': // estação de trabalho da equipe
      caixa(ctx, x + 0.05, y + 0.2, x + 0.95, y + 0.8, 0, 14, '#a0703f');
      caixa(ctx, x + 0.4, y + 0.3, x + 0.6, y + 0.36, 14, 24, '#1d2228');
      break;
    case 'U': // posto unificado (multiuso): mesinha com mesa de som pequena e um monitor
      caixa(ctx, x + 0.1, y + 0.2, x + 0.9, y + 0.8, 0, 13, '#3a3f47');
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = ['#ff5a5a', '#ffd34d', '#5ee37a'][i];
        const [fx, fy] = proj(x + 0.2 + i * 0.12, y + 0.55, 13.5);
        ctx.fillRect(fx - 1.5, fy - 1 - (Math.sin(t / 300 + i) + 1) * 1.2, 3, 2);
      }
      caixa(ctx, x + 0.55, y + 0.25, x + 0.85, y + 0.32, 13, 26, '#15191f');
      poligono(ctx, [proj(x + 0.57, y + 0.32, 15), proj(x + 0.83, y + 0.32, 15), proj(x + 0.83, y + 0.32, 24), proj(x + 0.57, y + 0.32, 24)], '#3b82f6');
      break;
    case 'R': // rack
      caixa(ctx, x + 0.15, y + 0.15, x + 0.85, y + 0.85, 0, 38, '#1e2329');
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = (Math.floor(t / 250) + i + x) % 3 ? '#38f28a' : '#0b4024';
        const [lx, ly] = proj(x + 0.85, y + 0.3 + i * 0.12, 30 - i * 6);
        ctx.fillRect(lx - 1, ly - 1, 2, 2);
      }
      break;
    case 'X': // cases de equipamento
      caixa(ctx, x + 0.15, y + 0.2, x + 0.85, y + 0.8, 0, 12, '#2b2b2b');
      caixa(ctx, x + 0.25, y + 0.3, x + 0.75, y + 0.7, 12, 22, '#3a3a3a');
      break;
    case 'V': break; // vaga da van: a van é desenhada à parte
    case 'P': // planta
      caixa(ctx, x + 0.35, y + 0.35, x + 0.65, y + 0.65, 0, 10, '#9a5b34');
      ctx.fillStyle = '#3f9a4a';
      ctx.beginPath();
      ctx.arc(...proj(x + 0.5, y + 0.5, 20), 9, 0, Math.PI * 2);
      ctx.fill();
      break;
    default:
      caixa(ctx, x + 0.2, y + 0.2, x + 0.8, y + 0.8, 0, 12, '#888');
  }
}

// ---------- Pessoas ----------
function desenharPessoa(ctx, p, t) {
  const andando = p.rota.length > 0;
  const sentado = p.sentado;
  const passo = andando ? Math.sin(t / 90 + p.fase) : 0;
  const [fx, fy] = proj(p.x + 0.5, p.y + 0.5);
  ctx.save();
  ctx.translate(fx, fy);
  ctx.scale(1.3, 1.3);
  const px = 0, py = 0;
  // Sentado: o fim do tronco fica um pouco abaixo do tampo do assento (altura 9), como quem afunda na cadeira.
  const base = sentado ? -1 : 0; // sentado: o fim do tronco fica no tampo do assento
  if (!sentado) { // sombra no chão (sentado, a cadeira já está embaixo)
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(px, py, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else { // coxas por cima do assento
    ctx.fillStyle = '#2a2a33';
    ctx.beginPath();
    ctx.roundRect(px - 5, py - 9, 10, 4, 2);
    ctx.fill();
  }
  if (!sentado) { // pernas
    ctx.strokeStyle = '#2a2a33';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px - 2, py - 10); ctx.lineTo(px - 2 + passo * 3, py - 1);
    ctx.moveTo(px + 2, py - 10); ctx.lineTo(px + 2 - passo * 3, py - 1);
    ctx.stroke();
  }
  const bob = andando ? Math.abs(passo) * 1.5 : Math.sin(t / 700 + p.fase) * 0.5;
  const topo = py - 26 + base - bob;
  ctx.fillStyle = p.camisa;
  ctx.beginPath();
  ctx.roundRect(px - 6, topo + 8, 12, 12, 4);
  ctx.fill();
  if (p.cracha) { // crachá do SUAV
    ctx.fillStyle = '#fff';
    ctx.fillRect(px + p.lado * 1 - 1.5, topo + 12, 3, 4);
  }
  ctx.fillStyle = p.pele;
  ctx.beginPath();
  ctx.arc(px, topo + 4, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.cabelo;
  ctx.beginPath();
  ctx.arc(px, topo + 2.5, 5.5, Math.PI, Math.PI * 2);
  ctx.fill();
  if (p.carregando > 0 || p.levandoCase) { // carregando um case da oficina para a van
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(px - 7, topo - 9, 14, 8);
    ctx.fillStyle = '#c0c0c0';
    ctx.fillRect(px - 2, topo - 11, 4, 2);
  }
  if (p.destaque) {
    ctx.strokeStyle = '#ffe14d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(px, py, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------- Van ----------
// A van fica no sentido do eixo x (frente para a saída de carros, à esquerda); o lado visível é o de y maior.
function desenharVan(ctx, x, t, andando) {
  const y = VAN.y, w = VAN.largura, c = VAN.comprimento;
  ctx.save();
  if (x < 0) ctx.globalAlpha = Math.max(0, 1 + x / 7);
  poligono(ctx, [proj(x - 0.1, y - 0.1), proj(x + c + 0.1, y - 0.1), proj(x + c + 0.1, y + w + 0.1), proj(x - 0.1, y + w + 0.1)], 'rgba(0,0,0,0.3)');
  // Van de carga padrão: capô curto na frente (à esquerda), para-brisa inclinado e baú alto até a traseira.
  const Y = y + w; // lado visível
  const capo = x + 0.45, teto = x + 0.95, H = 40;
  poligono(ctx, [proj(x + c, y, 4), proj(x + c, Y, 4), proj(x + c, Y, H), proj(x + c, y, H)], '#c9c9c9'); // traseira
  poligono(ctx, [proj(x + c, y + 0.15, 8), proj(x + c, Y - 0.15, 8), proj(x + c, Y - 0.15, H - 4), proj(x + c, y + 0.15, H - 4)], '#d6d6d6'); // portas de trás
  poligono(ctx, [proj(capo, y, 20), proj(teto, y, H), proj(teto, Y, H), proj(capo, Y, 20)], '#5d87b3'); // para-brisa
  poligono(ctx, [proj(x, y, 16), proj(capo, y, 20), proj(capo, Y, 20), proj(x, Y, 16)], '#ececec'); // capô
  poligono(ctx, [proj(teto, y, H), proj(x + c, y, H), proj(x + c, Y, H), proj(teto, Y, H)], '#fafafa'); // teto
  poligono(ctx, [proj(x, Y, 4), proj(x + c, Y, 4), proj(x + c, Y, H), proj(teto, Y, H), proj(capo, Y, 20), proj(x, Y, 16)], '#e8e8e8'); // lateral
  poligono(ctx, [proj(capo + 0.12, Y, 24), proj(x + 1.35, Y, 24), proj(x + 1.35, Y, H - 4), proj(teto + 0.04, Y, H - 4)], '#7fb3e6'); // janela da porta
  ctx.strokeStyle = '#b5b5b5'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(...proj(x + 1.4, Y, 6)); ctx.lineTo(...proj(x + 1.4, Y, H - 2)); ctx.moveTo(...proj(x + 2.3, Y, 6)); ctx.lineTo(...proj(x + 2.3, Y, H - 2)); ctx.stroke(); // porta lateral de correr
  poligono(ctx, [proj(x + 0.1, Y, 12), proj(x + c - 0.1, Y, 12), proj(x + c - 0.1, Y, 16), proj(x + 0.1, Y, 16)], '#1f5fbf'); // faixa azul
  poligono(ctx, [proj(x - 0.03, y + 0.2, 6), proj(x - 0.03, Y - 0.2, 6), proj(x - 0.03, Y - 0.2, 10), proj(x - 0.03, y + 0.2, 10)], '#555'); // para-choque
  for (const rx of [x + 0.65, x + c - 0.65]) { // rodas do lado visível
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.ellipse(...proj(rx, Y, 5), 6, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#888';
    ctx.beginPath();
    ctx.ellipse(...proj(rx, Y, 5), 2.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#1f5fbf';
  ctx.font = '800 9px Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SUAV', ...proj(x + c * 0.68, y + w, 25));
  if (andando) { // fumacinha
    const f = (t / 120) % 6;
    ctx.fillStyle = 'rgba(200,200,200,0.5)';
    ctx.beginPath();
    ctx.arc(...proj(x + c + 0.3 + f * 0.1, y + w - 0.4, 6 + f), 3 + f, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------- Cena ----------
export function criarCena(canvas, { aoClicarPessoa, aoClicarSala, aoClicarAlerta } = {}) {
  const ctx = canvas.getContext('2d');
  const mapa = carregarMapa();
  const pessoas = new Map();
  const baloes = [];
  let camera = { x: 0, y: 0, zoom: 1 };
  let destaque = null;
  let destaqueSala = null;
  let ultimo = performance.now();
  const van = { x: VAN.x, estado: 'parada' }; // parada, saindo, fora, voltando
  // Pisos da doca ao lado da van, onde a equipe espera para carregar.
  const pertoDaVan = (mapa.pisosDaSala[SALA_DOCA] ?? []).filter((q) => q.y >= Math.ceil(VAN.y + VAN.largura) && q.y <= VAN.y + VAN.largura + 2 && q.x <= VAN.x + VAN.comprimento + 1);

  // Centro de cada sala (para os nomes e balões).
  const centros = {};
  for (const letra of Object.keys(mapa.pisosDaSala)) {
    if (!SALAS[letra] || SALAS[letra].semNome) continue;
    const todos = [];
    for (let y = 0; y < mapa.altura; y++) for (let x = 0; x < mapa.largura; x++) if (mapa.tile(x, y) === letra) todos.push({ x, y });
    if (SALAS[letra].rotulo) { centros[letra] = { ...SALAS[letra].rotulo }; continue; }
    centros[letra] = { x: todos.reduce((s, p) => s + p.x, 0) / todos.length + 0.5, y: todos.reduce((s, p) => s + p.y, 0) / todos.length + 0.5 };
  }
  const rotulos = {}; // informação do evento de hoje na sala (aparece ao clicar no ⓘ)
  let alertas = {}; // { sala: 'novo' | 'atendendo' }: o ❗ de imprevisto em cima da sala
  let infoAberta = null; // sala com a caixa de informação aberta
  let alvosTela = []; // áreas clicáveis desenhadas por cima do mapa: { tipo, sala, x, y, w, h }

  function ajustarTamanho() {
    const r = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
  }
  function centralizar() {
    ajustarTamanho();
    const r = canvas.getBoundingClientRect();
    const larguraMapa = (mapa.largura + mapa.altura) * (TW / 2);
    camera.zoom = Math.max(0.35, Math.min(1.6, (r.width - 20) / larguraMapa));
    const [cx, cy] = proj(mapa.largura / 2, mapa.altura / 2);
    camera.x = r.width / 2 - cx * camera.zoom;
    camera.y = r.height / 2 - cy * camera.zoom;
  }

  // Tela -> mundo (no chão).
  function telaParaMundo(sx, sy) {
    const x = (sx - camera.x) / camera.zoom;
    const y = (sy - camera.y) / camera.zoom;
    return { x: y / TH + x / TW, y: y / TH - x / TW };
  }

  // Estações de trabalho da sala do SUAV: aparecem tantas quantas pessoas na equipe.
  const indiceEstacao = new Map(mapa.estacoes.map((q, i) => [`${q.x},${q.y}`, i]));
  let estacoesAtivas = mapa.estacoes.length;
  let nivelExibicao = {};
  function definirExibicao(niveis) { nivelExibicao = niveis; }
  let nivelMesaSala = {};
  function definirMesas(niveis) { nivelMesaSala = niveis; }
  function definirEstacoes(n) { estacoesAtivas = Math.min(n, mapa.estacoes.length); }

  // Os lugares dos operadores (ao lado das mesas) ficam guardados para eles.
  const lugaresDePosto = new Set(Object.values(mapa.postos).flatMap((ps) => Object.values(ps).map((q) => `${q.x},${q.y}`)));
  function pisoLivre(sala, evitar = new Set()) {
    const ocupados = new Set([...pessoas.values()].map((p) => p.reserva).filter(Boolean).concat([...lugaresDePosto]));
    const op = (mapa.pisosDaSala[sala] ?? []).filter((q) => !ocupados.has(`${q.x},${q.y}`) && !evitar.has(`${q.x},${q.y}`));
    return op[Math.floor(Math.random() * op.length)] ?? mapa.pisosDaSala[sala]?.[0];
  }

  function irPara(p, destino) {
    const de = { x: Math.round(p.x), y: Math.round(p.y) };
    const rota = caminho(mapa, de, destino);
    if (!rota) { p.x = destino.x; p.y = destino.y; p.rota = []; return; }
    p.rota = rota.slice(1);
    p.reserva = `${destino.x},${destino.y}`;
  }

  function destinoDe(p) {
    // Evento externo: primeiro pega os cases na oficina (que também é o depósito), depois vai para a van.
    if (p.sala === 'externo' && !p.levandoCase && mapa.pisosDaSala[SALA_OFICINA]?.length) {
      p.indoOficina = true;
      return pisoLivre(SALA_OFICINA);
    }
    if (p.sala === 'externo') {
      const ocupados = new Set([...pessoas.values()].filter((o) => o !== p).map((o) => o.reserva));
      const livres = pertoDaVan.filter((q) => !ocupados.has(`${q.x},${q.y}`));
      return livres[0] ?? pisoLivre(SALA_DOCA);
    }
    const lugar = p.posto && mapa.postos[p.sala]?.[p.posto];
    return lugar ? { x: lugar.x, y: lugar.y } : pisoLivre(p.sala);
  }

  // Equipe: [{ id, nome, sala }]. sala é a letra da sala onde a pessoa deve estar, ou 'externo'
  // (vai até a doca, carrega a van e sai de carro).
  function sincronizarEquipe(lista) {
    const vistos = new Set();
    for (const m of lista) {
      vistos.add(m.id);
      let p = pessoas.get(m.id);
      if (!p) {
        const ini = pisoLivre(m.sala === 'externo' ? SALA_BASE : m.sala);
        p = {
          id: m.id, nome: m.nome, tipo: 'equipe', x: ini.x, y: ini.y, rota: [], sala: m.sala === 'externo' ? SALA_BASE : m.sala,
          camisa: corDoNome(m.nome), pele: PELES[m.nome.length % PELES.length], cabelo: CABELOS[m.nome.charCodeAt(0) % CABELOS.length],
          cracha: true, lado: 1, fase: Math.random() * 10, espera: 1 + Math.random() * 3, reserva: `${ini.x},${ini.y}`, carregando: 0,
        };
        pessoas.set(m.id, p);
      }
      if (p.sala !== m.sala || (p.posto ?? null) !== (m.posto ?? null)) {
        p.sala = m.sala;
        p.posto = m.posto ?? null; // operador de um posto da cabine fica parado ao lado da mesa
        if (!p.naVan) irPara(p, destinoDe(p));
      }
    }
    for (const [id, p] of pessoas) if (p.tipo === 'equipe' && !vistos.has(id)) pessoas.delete(id);
  }

  // A van: espera todo mundo do evento externo chegar, carrega, sai pelo portão e volta depois.
  function atualizarVan(dt) {
    const equipe = [...pessoas.values()].filter((p) => p.tipo === 'equipe');
    const vaoSair = equipe.filter((p) => p.sala === 'externo' && !p.naVan);
    const naVan = equipe.filter((p) => p.naVan);
    if (van.estado === 'parada') {
      const prontos = vaoSair.filter((p) => !p.rota.length && !p.indoOficina);
      if (vaoSair.length && prontos.length === vaoSair.length) {
        for (const p of prontos) {
          if (p.carregando === 0) p.carregando = 1.4;
          p.carregando -= dt;
          if (p.carregando <= 0.01) { p.carregando = 0; p.levandoCase = false; p.naVan = true; p.oculto = true; p.reserva = null; }
        }
      }
      if (!vaoSair.length && naVan.length && naVan.every((p) => p.sala === 'externo')) van.estado = 'saindo';
    } else if (van.estado === 'saindo') {
      van.x -= Math.min(5, 1 + (VAN.x - van.x)) * dt * 1.4;
      if (van.x < -8) van.estado = 'fora';
    } else if (van.estado === 'fora') {
      if (vaoSair.length || naVan.some((p) => p.sala !== 'externo')) van.estado = 'voltando';
    } else if (van.estado === 'voltando') {
      van.x += Math.max(0.6, Math.min(5, VAN.x - van.x)) * dt * 1.4;
      if (van.x >= VAN.x) {
        van.x = VAN.x;
        van.estado = 'parada';
        for (const p of naVan) { // desembarca todo mundo
          const q = pertoDaVan[Math.floor(Math.random() * pertoDaVan.length)] ?? pisoLivre(SALA_DOCA);
          p.x = q.x; p.y = q.y; p.naVan = false; p.oculto = false; p.levandoCase = false;
          if (p.sala !== 'externo') irPara(p, destinoDe(p));
        }
      }
    }
  }

  // Público sentado nas salas com evento hoje: { letraSala: quantidade }.
  function definirPublico(porSala) {
    for (const [id, p] of pessoas) if (p.tipo === 'publico') pessoas.delete(id);
    for (const [sala, qtd] of Object.entries(porSala)) {
      // As autoridades na mesa diretora / no palco, e o público nas cadeiras.
      const mesa = (mapa.mesas[sala] ?? []).map((c) => ({ ...c, autoridade: true }));
      const cadeiras = [...mesa, ...[...(mapa.cadeiras[sala] ?? [])].sort(() => Math.random() - 0.5).slice(0, qtd)];
      cadeiras.forEach((c, i) => {
        pessoas.set(`pub-${sala}-${i}`, {
          id: `pub-${sala}-${i}`, tipo: 'publico', x: c.x, y: c.y, rota: [], sentado: true,
          camisa: c.autoridade ? ['#1f2937', '#111827', '#3b1f1f'][i % 3] : ['#2d2d2d', '#4b5563', '#7c2d12', '#1e3a8a', '#6b21a8', '#b45309'][i % 6],
          pele: PELES[i % PELES.length], cabelo: CABELOS[(i * 3) % CABELOS.length], fase: Math.random() * 10,
        });
      });
    }
  }

  function balao(sala, texto, classe = '') {
    const c = centros[sala];
    if (!c) return;
    const agora = performance.now();
    const pilha = baloes.filter((b) => b.sala === sala && agora - b.nasceu < 4500).length; // empilha na mesma sala
    baloes.push({ x: c.x, y: c.y, sala, pilha, texto, classe, nasceu: agora });
  }

  function definirAlertas(novos) { alertas = { ...novos }; }
  function definirRotulo(sala, texto) {
    if (texto) rotulos[sala] = texto;
    else delete rotulos[sala];
  }

  // ---------- Atualização ----------
  function atualizar(dt) {
    for (const p of pessoas.values()) {
      if (p.sala !== 'externo') { p.carregando = 0; p.levandoCase = false; p.indoOficina = false; } // o dia acabou antes de embarcar
      if (p.indoOficina && !p.rota.length && p.sala === 'externo') { // pegou os cases: agora para a van
        p.indoOficina = false;
        p.levandoCase = true;
        irPara(p, destinoDe(p));
      }
      if (p.rota.length) {
        const alvo = p.rota[0];
        const dx = alvo.x - p.x, dy = alvo.y - p.y;
        const dist = Math.hypot(dx, dy);
        const passo = VELOCIDADE * dt;
        if (dist <= passo) { p.x = alvo.x; p.y = alvo.y; p.rota.shift(); }
        else { p.x += (dx / dist) * passo; p.y += (dy / dist) * passo; }
        if (dx - dy !== 0) p.lado = dx - dy > 0 ? 1 : -1;
      } else if (p.tipo === 'equipe' && !p.oculto && p.sala !== 'externo' && !p.posto) {
        p.espera -= dt;
        if (p.espera <= 0) { // passeia um pouco pela sala
          p.espera = 3 + Math.random() * 6;
          const atual = { x: Math.round(p.x), y: Math.round(p.y) };
          const perto = (mapa.pisosDaSala[p.sala] ?? []).filter((q) => Math.abs(q.x - atual.x) + Math.abs(q.y - atual.y) <= 3);
          const ocupados = new Set([...pessoas.values()].map((o) => o.reserva).concat([...lugaresDePosto]));
          const livres = perto.filter((q) => !ocupados.has(`${q.x},${q.y}`));
          if (livres.length) irPara(p, livres[Math.floor(Math.random() * livres.length)]);
        }
      }
    }
    atualizarVan(dt);
    const agora = performance.now();
    for (let i = baloes.length - 1; i >= 0; i--) if (agora - baloes[i].nasceu > 4500) baloes.splice(i, 1);
  }

  // ---------- Desenho ----------
  function desenhar(t) {
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#1b2430';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * camera.zoom, 0, 0, dpr * camera.zoom, dpr * camera.x, dpr * camera.y);

    // 1) Chão
    for (let y = 0; y < mapa.altura; y++) {
      for (let x = 0; x < mapa.largura; x++) {
        const tl = mapa.tile(x, y);
        const s = SALAS[tl];
        if (!s) continue;
        let cor = (x + y) % 2 ? s.piso : s.piso2;
        if (destaqueSala && salaDoPiso(tl) === destaqueSala) cor = clarear(cor.startsWith('#') ? cor : '#888888', 0.18);
        poligono(ctx, [proj(x, y), proj(x + 1, y), proj(x + 1, y + 1), proj(x, y + 1)], cor);
      }
    }

    // 2) Paredes, objetos e pessoas, do fundo para a frente
    const itens = [];
    for (let y = 0; y < mapa.altura; y++) {
      for (let x = 0; x < mapa.largura; x++) {
        if (mapa.tile(x, y) === '|') itens.push({ k: x + y, f: () => caixa(ctx, x + 0.3, y, x + 0.7, y + 1, 0, 18, '#c9b48a') });
        if (mapa.tile(x, y) === '#') itens.push({ k: x + y, f: () => caixa(ctx, x, y, x + 1, y + 1, 0, ALTURA_PAREDE, '#d8d2c4') });
        const o = mapa.obj(x, y);
        if (o === 'E' && indiceEstacao.get(`${x},${y}`) >= estacoesAtivas) continue; // só tem mesa para quem está na equipe
        if (o === 'C' || o === 'n') itens.push({ k: x + y + 0.2, f: () => desenharObjeto(ctx, `${o}^`, x, y, t) });
        if (o) itens.push({ k: x + y + 0.1, f: () => desenharObjeto(ctx, o, x, y, t, SALAS[mapa.tile(x, y)]?.frente, nivelMesaSala[salaDoPiso(mapa.tile(x, y))] ?? 1) });
      }
    }
    for (const ps of Object.values(mapa.postos)) for (const [nome, q] of Object.entries(ps)) { // cadeira de cada posto, virada para a mesa
      if (nome.startsWith('mesa') && Number(nome.slice(4)) >= estacoesAtivas) continue;
      const costas = q.mesa.y < q.y || q.mesa.x < q.x; // encosto do lado da câmera: separa assento e encosto
      if (costas) {
        itens.push({ k: q.x + q.y + 0.05, f: () => cadeiraVirada(ctx, q.x, q.y, q.mesa.x - q.x, q.mesa.y - q.y, '#1f2a3a', 'assento') });
        itens.push({ k: q.x + q.y + 0.2, f: () => cadeiraVirada(ctx, q.x, q.y, q.mesa.x - q.x, q.mesa.y - q.y, '#1f2a3a', 'encosto') });
      } else itens.push({ k: q.x + q.y + 0.05, f: () => cadeiraVirada(ctx, q.x, q.y, q.mesa.x - q.x, q.mesa.y - q.y, '#1f2a3a') });
    }
    for (const tela of TELAS) { // um pedaço por piso de parede, logo depois da parede onde ele fica
      const [a0, a1] = tela.eixo === 'y' ? [tela.x0, tela.x1] : [tela.y0, tela.y1];
      for (let u = Math.floor(a0); u < a1; u++) {
        const k = (tela.eixo === 'y' ? u + tela.y - (tela.frente ? 0 : 1) : tela.x + u) + 0.05;
        itens.push({ k, f: () => desenharTela(ctx, tela, nivelExibicao[tela.sala] ?? 1, t, u, u + 1) });
      }
    }
    for (const v of mapa.vidros) itens.push({ k: v.x + v.y - 0.05, f: () => desenharVidro(ctx, v) });
    if (van.x > -8) itens.push({ k: van.x + VAN.comprimento + VAN.y + VAN.largura - 1, f: () => desenharVan(ctx, van.x, t, van.estado === 'saindo' || van.estado === 'voltando') });
    for (const p of pessoas.values()) {
      if (p.oculto) continue;
      const noPosto = p.tipo === 'equipe' && p.posto && !p.rota.length && mapa.postos[p.sala]?.[p.posto];
      // Sentado de costas para a câmera: fica entre o assento e o encosto (o encosto cobre as costas).
      const tx = Math.round(p.x), ty = Math.round(p.y), ob = mapa.obj(tx, ty);
      const deCostas = (p.sentado && (ob === 'C' || ob === 'n')) || (noPosto && (noPosto.mesa.y < noPosto.y || noPosto.mesa.x < noPosto.x));
      itens.push({ k: deCostas ? tx + ty + 0.15 : p.x + p.y + 0.5, f: () => desenharPessoa(ctx, { ...p, sentado: p.sentado || !!noPosto, destaque: destaque === p.id }, t) });
    }
    itens.sort((a, b) => a.k - b.k);
    for (const it of itens) it.f();

    // Projetores pendurados no teto (por cima de tudo): só enquanto a sala ainda é de projetor (níveis 1 e 2).
    for (const tela of TELAS) {
      if (!tela.projetor || (nivelExibicao[tela.sala] ?? 1) >= 3) continue;
      desenharProjetor(ctx, tela, nivelExibicao[tela.sala] ?? 1, t);
    }

    // 3) Nomes das salas (em tamanho fixo na tela, para ler bem com qualquer zoom)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const naTela = ([x, y]) => [x * camera.zoom + camera.x, y * camera.zoom + camera.y];
    ctx.textAlign = 'center';
    alvosTela = [];
    for (const [letra, c] of Object.entries(centros)) {
      const [sx, sy] = naTela(proj(c.x, c.y, 30));
      const nome = SALAS[letra].nome;
      const extra = rotulos[letra]?.split('\n') ?? [];
      const temInfo = extra.length > 0;
      ctx.font = '700 13px Nunito, sans-serif';
      const w = ctx.measureText(nome).width + 16 + (temInfo ? 22 : 0);
      const x0 = sx - w / 2;
      ctx.fillStyle = temInfo ? 'rgba(255, 196, 0, 0.92)' : 'rgba(15, 20, 28, 0.7)';
      ctx.beginPath();
      ctx.roundRect(x0, sy - 13, w, 20, 8);
      ctx.fill();
      ctx.fillStyle = temInfo ? '#1b1b1b' : '#fff';
      ctx.textAlign = 'left';
      ctx.fillText(nome, x0 + 8, sy + 1);
      if (temInfo) { // botão ⓘ: abre a informação do evento
        const cx = x0 + w - 13, cy = sy - 3;
        ctx.fillStyle = infoAberta === letra ? '#1b1b1b' : 'rgba(27, 27, 27, 0.85)';
        ctx.beginPath(); ctx.arc(cx, cy, 7.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffc400';
        ctx.font = '800 11px Nunito, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('i', cx, cy + 4);
        alvosTela.push({ tipo: 'info', sala: letra, x: x0, y: sy - 13, w, h: 20 });
      }
      ctx.textAlign = 'center';
      if (temInfo && infoAberta === letra) { // caixa com a informação, logo abaixo do nome
        ctx.font = '600 12px Nunito, sans-serif';
        const lw = Math.max(...extra.map((l) => ctx.measureText(l).width)) + 20;
        const bx = sx - lw / 2, by = sy + 10;
        ctx.fillStyle = 'rgba(15, 20, 28, 0.92)';
        ctx.beginPath(); ctx.roundRect(bx, by, lw, 10 + extra.length * 16, 8); ctx.fill();
        ctx.fillStyle = '#fff';
        extra.forEach((l, i) => ctx.fillText(l, sx, by + 18 + i * 16));
      }
      // ❗ de imprevisto em cima da sala: pulsa enquanto espera a decisão; fica amarelo depois que alguém foi mandado
      const al = alertas[letra];
      if (al) {
        const pulso = al === 'novo' ? 1 + Math.sin(performance.now() / 180) * 0.12 : 1;
        const r = 14 * pulso, ax = sx, ay = sy - 34;
        ctx.fillStyle = al === 'novo' ? '#ef4444' : '#f59e0b';
        ctx.beginPath(); ctx.arc(ax, ay, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = '800 18px "Baloo 2", sans-serif';
        ctx.fillText('!', ax, ay + 6);
        alvosTela.push({ tipo: 'alerta', sala: letra, x: ax - 16, y: ay - 16, w: 32, h: 32 });
      }
    }

    // 4) Balões de resultado
    const agora = performance.now();
    for (const b of baloes) {
      const idade = (agora - b.nasceu) / 1000;
      const [sx, sy0] = naTela(proj(b.x, b.y, 70 + idade * 10));
      const sy = sy0 - b.pilha * 32;
      ctx.globalAlpha = Math.min(1, 4.5 - idade);
      ctx.font = '800 16px "Baloo 2", sans-serif';
      const w = ctx.measureText(b.texto).width + 20;
      ctx.fillStyle = { otimo: '#22c55e', bom: '#3b82f6', medio: '#f59e0b', ruim: '#ef4444' }[b.classe] ?? '#333';
      ctx.beginPath();
      ctx.roundRect(sx - w / 2, sy - 18, w, 28, 14);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillText(b.texto, sx, sy + 2);
      ctx.globalAlpha = 1;
    }
  }

  function quadro(agora) {
    const dt = Math.min(0.1, (agora - ultimo) / 1000);
    ultimo = agora;
    atualizar(dt);
    desenhar(agora);
    requestAnimationFrame(quadro);
  }

  // ---------- Mouse / toque: arrastar para mover, roda para zoom, toque para escolher ----------
  let arrasto = null;
  canvas.addEventListener('pointerdown', (e) => {
    arrasto = { x: e.clientX, y: e.clientY, cx: camera.x, cy: camera.y, moveu: false };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!arrasto) return;
    const dx = e.clientX - arrasto.x, dy = e.clientY - arrasto.y;
    if (Math.abs(dx) + Math.abs(dy) > 5) arrasto.moveu = true;
    camera.x = arrasto.cx + dx;
    camera.y = arrasto.cy + dy;
  });
  canvas.addEventListener('pointerup', (e) => {
    const a = arrasto;
    arrasto = null;
    if (!a || a.moveu) return;
    const r = canvas.getBoundingClientRect();
    const sx = e.clientX - r.left, sy = e.clientY - r.top;
    // ❗ e ⓘ por cima do mapa vêm primeiro.
    const alvo = [...alvosTela].reverse().find((q) => sx >= q.x && sx <= q.x + q.w && sy >= q.y && sy <= q.y + q.h);
    if (alvo?.tipo === 'alerta') { aoClicarAlerta?.(alvo.sala); return; }
    if (alvo?.tipo === 'info') { infoAberta = infoAberta === alvo.sala ? null : alvo.sala; return; }
    infoAberta = null;
    // Pessoa da equipe mais perto do toque?
    let melhor = null, dmin = 18 * camera.zoom;
    for (const p of pessoas.values()) {
      if (p.tipo !== 'equipe' || p.oculto) continue;
      const [px, py] = proj(p.x + 0.5, p.y + 0.5, 14);
      const d = Math.hypot(px * camera.zoom + camera.x - sx, py * camera.zoom + camera.y - sy);
      if (d < dmin) { dmin = d; melhor = p; }
    }
    if (melhor) { aoClicarPessoa?.(melhor.id); return; }
    const m = telaParaMundo(sx, sy);
    const sala = salaDoPiso(mapa.tile(Math.floor(m.x), Math.floor(m.y)));
    if (centros[sala]) aoClicarSala?.(sala);
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoom(e.deltaY < 0 ? 1.1 : 1 / 1.1, e.offsetX, e.offsetY);
  }, { passive: false });

  function zoom(f, sx, sy) {
    const r = canvas.getBoundingClientRect();
    sx ??= r.width / 2;
    sy ??= r.height / 2;
    const novo = Math.max(0.4, Math.min(2.5, camera.zoom * f));
    camera.x = sx - ((sx - camera.x) * novo) / camera.zoom;
    camera.y = sy - ((sy - camera.y) * novo) / camera.zoom;
    camera.zoom = novo;
  }

  new ResizeObserver(() => ajustarTamanho()).observe(canvas);
  centralizar();
  requestAnimationFrame(quadro);

  // Manda alguém da equipe correr até uma sala (ex.: o suporte indo resolver um imprevisto).
  function enviarPara(id, sala) {
    const p = pessoas.get(id);
    if (!p || p.naVan) return;
    p.sala = sala;
    p.posto = null; // se era operador, largou o posto
    irPara(p, pisoLivre(sala));
  }

  return {
    sincronizarEquipe, definirEstacoes, definirExibicao, definirMesas, definirAlertas, enviarPara, definirPublico, balao, definirRotulo, zoom, centralizar,
    destacar: (id) => { destaque = id; },
    destacarSala: (s) => { destaqueSala = s; },
  };
}

// Só para a vitrine de desenvolvimento (vitrine.html): desenha um posto da cabine isolado.
export function desenharPostoVitrine(ctx, tipo, x, y, t, frente, nivelMesa) {
  poligono(ctx, [proj(x, y), proj(x + 1, y), proj(x + 1, y + 1), proj(x, y + 1)], '#7fa3cf');
  desenharPosto(ctx, tipo, x, y, t, frente, nivelMesa);
}

// Só para a vitrine de desenvolvimento: desenha um móvel ou uma pessoa isolados.
export function desenharObjetoVitrine(ctx, tipo, t) { desenharObjeto(ctx, tipo, 0, 0, t); if (tipo === 'C' || tipo === 'n') desenharObjeto(ctx, `${tipo}^`, 0, 0, t); }
export function desenharPessoaVitrine(ctx, sentado, t) {
  desenharPessoa(ctx, { x: 0, y: 0, rota: [], sentado, fase: 0, lado: 1, camisa: '#3b82f6', pele: '#f1c7a5', cabelo: '#2b1d14', cracha: !sentado }, t);
}
export function desenharEncostoVitrine(ctx) { caixa(ctx, 0.25, 0.7, 0.75, 0.78, 9, 17, '#2f3e5c'); }
export function desenharAssentoVitrine(ctx) { caixa(ctx, 0.25, 0.25, 0.75, 0.75, 0, 9, '#2f3e5c'); }
