// Peças de tela reaproveitadas em várias cenas: botões, cores e o desenho do campo.
import { icone as desenharIcone } from './icones.js';
import Phaser from 'phaser';
import { corDaPosicao } from './dados/posicoes.js';
// Fontes modernas e arredondadas (vêm junto com o jogo, não precisa de internet).
export const FONTE = '"Nunito", Arial, sans-serif';
export const FONTE_FORTE = '"Baloo 2", "Arial Black", sans-serif';
export const AZUL_ESCURO = 0x1d2b53;

// Cores do visual do jogo.
export const TEMA = {
  fundoTopo: 0x101a3f,
  fundoBaixo: 0x070b1f,
  painel: 0x18224a,
  painelEscuro: 0x10173a,
  borda: 0x2c3a75,
  textoSuave: '#9fb0d9',
  amarelo: 0xffc93c,
  ciano: 0x35d0ff,
};

export const corHex = (n) => `#${n.toString(16).padStart(6, '0')}`;

// O jogo é desenhado em Full HD (1920x1080), mas as telas usam medidas de 1280x720.
// A câmera aumenta tudo 1,5 vez, e os textos são feitos com o dobro de pontos para ficarem nítidos.
export const LARGURA = 1280;
export const ALTURA = 720;
export const ZOOM = 1.5;
export const NITIDEZ_TEXTO = 2;

export function telaHD(cena, { fundo = true } = {}) {
  cena.cameras.main.setZoom(ZOOM).centerOn(LARGURA / 2, ALTURA / 2);
  if (fundo) fundoModerno(cena);
  cena.cameras.main.fadeIn(220, 7, 11, 31);
}

export function estilo(tamanho, cor = '#ffffff', extra = {}) {
  const e = { fontFamily: FONTE, fontStyle: '700', fontSize: `${tamanho}px`, color: cor, resolution: NITIDEZ_TEXTO, ...extra };
  if (e.fontFamily === FONTE_FORTE && !extra.fontStyle) e.fontStyle = '800';
  // Baloo tem letras mais altas: um pouco de espaço evita cortar acentos.
  if (e.fontFamily === FONTE_FORTE && !e.padding) e.padding = { top: 2, bottom: 1 };
  return e;
}

export function estiloForte(tamanho, cor = '#ffffff', extra = {}) {
  return estilo(tamanho, cor, {
    fontFamily: FONTE_FORTE,
    shadow: { offsetX: 0, offsetY: 2, color: '#000000', blur: 6, fill: true, stroke: true },
    ...extra,
  });
}

// ---------- cores ----------

const canais = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const juntar = ([r, g, b]) => (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
export const clarear = (c, f) => juntar(canais(c).map((v) => v + (255 - v) * f));
export const escurecer = (c, f) => juntar(canais(c).map((v) => v * (1 - f)));
const css = (c, a = 1) => {
  const [r, g, b] = canais(c);
  return `rgba(${r},${g},${b},${a})`;
};

// ---------- caixas com cantos redondos, degradê e sombra ----------
// Desenhadas uma vez num "canvas" com o dobro de pontos e guardadas para reaproveitar.

const PONTOS = 2;
const FOLGA = 14; // espaço em volta para a sombra

export function caixa(cena, x, y, w, h, opcoes = {}) {
  const {
    cor = TEMA.painel,
    cor2 = null,
    raio = 16,
    borda = null,
    bordaAlfa = 1,
    larguraBorda = 2,
    sombra = 0.45,
    brilho = 0.1,
    alfa = 1,
  } = opcoes;
  const topo = cor2 == null ? clarear(cor, 0.06) : cor;
  const baixo = cor2 == null ? escurecer(cor, 0.12) : cor2;
  const chave = `caixa-${w}x${h}-${raio}-${topo}-${baixo}-${borda}-${bordaAlfa}-${larguraBorda}-${sombra}-${brilho}-${alfa}`;
  if (!cena.textures.exists(chave)) {
    const W = (w + FOLGA * 2) * PONTOS;
    const H = (h + FOLGA * 2) * PONTOS;
    const tex = cena.textures.createCanvas(chave, Math.ceil(W), Math.ceil(H));
    const ctx = tex.getContext();
    ctx.scale(PONTOS, PONTOS);
    const r = Math.min(raio, h / 2, w / 2);
    const forma = () => {
      ctx.beginPath();
      ctx.roundRect(FOLGA, FOLGA, w, h, r);
    };
    if (sombra > 0) {
      ctx.save();
      ctx.shadowColor = `rgba(0,0,0,${sombra})`;
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;
      forma();
      ctx.fillStyle = css(baixo, alfa);
      ctx.fill();
      ctx.restore();
    }
    const grad = ctx.createLinearGradient(0, FOLGA, 0, FOLGA + h);
    grad.addColorStop(0, css(topo, alfa));
    grad.addColorStop(1, css(baixo, alfa));
    forma();
    ctx.fillStyle = grad;
    ctx.fill();
    if (brilho > 0) {
      // Reflexo suave na parte de cima.
      const g2 = ctx.createLinearGradient(0, FOLGA, 0, FOLGA + h * 0.5);
      g2.addColorStop(0, `rgba(255,255,255,${brilho})`);
      g2.addColorStop(1, 'rgba(255,255,255,0)');
      forma();
      ctx.fillStyle = g2;
      ctx.fill();
    }
    if (borda != null) {
      ctx.beginPath();
      ctx.roundRect(FOLGA + larguraBorda / 2, FOLGA + larguraBorda / 2, w - larguraBorda, h - larguraBorda, Math.max(0, r - larguraBorda / 2));
      ctx.lineWidth = larguraBorda;
      ctx.strokeStyle = css(borda, bordaAlfa);
      ctx.stroke();
    }
    tex.refresh();
  }
  const img = cena.add.image(x, y, chave).setDisplaySize(w + FOLGA * 2, h + FOLGA * 2);
  img.largura = w;
  img.altura = h;
  // Troca o visual sem criar outro objeto.
  img.mudar = (novas) => {
    const nova = caixa(cena, 0, 0, w, h, { ...opcoes, ...novas });
    img.setTexture(nova.texture.key);
    nova.destroy();
    return img;
  };
  return img;
}

// Deixa a caixa clicável só na parte visível (sem a folga da sombra).
export function clicavel(img) {
  img.setInteractive({
    hitArea: new Phaser.Geom.Rectangle(FOLGA * PONTOS, FOLGA * PONTOS, img.largura * PONTOS, img.altura * PONTOS),
    hitAreaCallback: Phaser.Geom.Rectangle.Contains,
    useHandCursor: true,
  });
  return img;
}

// Cores das linhas de entrosamento.
export const COR_ENTROSAMENTO = { roxo: 0xe040fb, verde: 0x69f0ae, laranja: 0xff9100 };

// Linha tracejada de entrosamento entre dois jogadores.
export function linhaEntrosamento(g, x1, y1, x2, y2, motivo, espessura = 4, alfa = 0.9) {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  if (dist < 1) return;
  const traco = 9;
  const vao = 6;
  const ux = (x2 - x1) / dist;
  const uy = (y2 - y1) / dist;
  let k = 0;
  for (let d = 0; d < dist; d += traco + vao, k++) {
    const fim = Math.min(dist, d + traco);
    const cor = COR_ENTROSAMENTO[motivo];
    g.lineStyle(espessura, cor, alfa);
    g.lineBetween(x1 + ux * d, y1 + uy * d, x1 + ux * fim, y1 + uy * fim);
  }
}

// Fundo da tela: degradê escuro com brilhos coloridos suaves.
export function fundoModerno(cena) {
  const chave = 'fundo-moderno';
  if (!cena.textures.exists(chave)) {
    const W = LARGURA * PONTOS;
    const H = ALTURA * PONTOS;
    const tex = cena.textures.createCanvas(chave, W, H);
    const ctx = tex.getContext();
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, css(TEMA.fundoTopo));
    g.addColorStop(1, css(TEMA.fundoBaixo));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const luz = (x, y, raio, cor, a) => {
      const r = ctx.createRadialGradient(x, y, 0, x, y, raio);
      r.addColorStop(0, css(cor, a));
      r.addColorStop(1, css(cor, 0));
      ctx.fillStyle = r;
      ctx.fillRect(0, 0, W, H);
    };
    luz(W * 0.15, H * 0.05, W * 0.45, 0x2f6bff, 0.28);
    luz(W * 0.9, H * 0.95, W * 0.45, 0xff2f8f, 0.16);
    luz(W * 0.75, H * 0.1, W * 0.3, 0x35d0ff, 0.1);
    // Linhas diagonais bem fraquinhas.
    ctx.strokeStyle = 'rgba(255,255,255,0.025)';
    ctx.lineWidth = 2;
    for (let x = -H; x < W; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, H);
      ctx.lineTo(x + H, 0);
      ctx.stroke();
    }
    tex.refresh();
  }
  return cena.add.image(LARGURA / 2, ALTURA / 2, chave).setDisplaySize(LARGURA, ALTURA).setDepth(-1000);
}

// Etiqueta arredondada (ex.: posição do jogador, nota).
export function etiqueta(cena, x, y, texto, cor, opcoes = {}) {
  const { largura = 30, altura = 16, tamanho = 10, corTexto = corTextoSobre(cor) } = opcoes;
  const c = cena.add.container(x, y);
  c.add(caixa(cena, 0, 0, largura, altura, { cor, raio: altura / 2, sombra: 0, brilho: 0.18 }));
  c.add(cena.add.text(0, 0, texto, estilo(tamanho, corTexto, { fontFamily: FONTE_FORTE, padding: { top: 1 } })).setOrigin(0.5));
  return c;
}

// Verde = posição certa, amarelo = parecida, laranja = longe, vermelho = muito longe.
export function corDoFator(fator) {
  if (fator >= 0.99) return 0x43a047;
  if (fator >= 0.85) return 0xfdd835;
  if (fator >= 0.7) return 0xfb8c00;
  return 0xe53935;
}

// Texto branco em cores escuras, azul-escuro em cores claras.
export function corTextoSobre(cor) {
  const r = (cor >> 16) & 255;
  const g = (cor >> 8) & 255;
  const b = cor & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#1d2b53' : '#ffffff';
}

export function botao(cena, x, y, texto, aoClicar, opcoes = {}) {
  const { largura = 220, altura = 56, cor = 0xffb300, corTexto = '#1d2b53', tamanho = 24, icone: nomeIcone = null } = opcoes;
  const c = cena.add.container(x, y);
  const raio = Math.min(16, altura / 2);
  const fundo = caixa(cena, 0, 0, largura, altura, { cor: clarear(cor, 0.12), cor2: escurecer(cor, 0.12), raio, brilho: 0.22 });
  fundo.setInteractive(new Phaser.Geom.Rectangle(FOLGA * PONTOS, FOLGA * PONTOS, largura * PONTOS, altura * PONTOS), Phaser.Geom.Rectangle.Contains);
  const rotulo = cena.add.text(0, 0, texto, estilo(tamanho, corTexto, { fontFamily: FONTE_FORTE, align: 'center' })).setOrigin(0.5);
  c.add([fundo, rotulo]);
  // Ícone desenhado à esquerda do texto (o conjunto fica centralizado).
  let figura = null;
  const ladoIcone = Math.min(altura * 0.6, tamanho * 1.4);
  const centralizar = () => {
    if (!figura) return;
    const total = ladoIcone + 10 + rotulo.width;
    figura.x = -total / 2 + ladoIcone / 2;
    rotulo.x = -total / 2 + ladoIcone + 10 + rotulo.width / 2;
  };
  if (nomeIcone) {
    figura = desenharIcone(cena, 0, 0, nomeIcone, ladoIcone);
    c.add(figura);
    centralizar();
  }
  ligarBotao(cena, c, fundo, aoClicar);
  c.setTexto = (t) => {
    rotulo.setText(t);
    centralizar();
  };
  c.setCor = (nova) => fundo.mudar({ cor: clarear(nova, 0.12), cor2: escurecer(nova, 0.12) });
  return c;
}

// Mão no cursor, crescer ao passar o mouse e "afundar" ao clicar.
function ligarBotao(cena, c, fundo, aoClicar) {
  c.ativo = true;
  fundo.input.cursor = 'pointer';
  fundo.on('pointerover', () => c.ativo && cena.tweens.add({ targets: c, scale: 1.05, duration: 90 }));
  fundo.on('pointerout', () => cena.tweens.add({ targets: c, scale: 1, duration: 90 }));
  fundo.on('pointerdown', () => {
    if (!c.ativo) return;
    cena.tweens.add({ targets: c, scale: 0.95, duration: 60, yoyo: true });
    aoClicar();
  });
  c.setAtivo = (ativo) => {
    c.ativo = ativo;
    c.setAlpha(ativo ? 1 : 0.35);
    return c;
  };
}

// Botão quadradinho com um ícone grande em cima e o nome pequeno embaixo.
export function botaoIcone(cena, x, y, nomeIcone, texto, aoClicar, opcoes = {}) {
  const { largura = 110, altura = 64, cor = 0xffffff, corTexto = '#1d2b53', tamanho = 12, ladoIcone = altura * 0.56 } = opcoes;
  const c = cena.add.container(x, y);
  const fundo = caixa(cena, 0, 0, largura, altura, { cor, cor2: escurecer(cor, 0.1), raio: 12, brilho: 0.25, sombra: 0.35 });
  fundo.setInteractive(new Phaser.Geom.Rectangle(FOLGA * PONTOS, FOLGA * PONTOS, largura * PONTOS, altura * PONTOS), Phaser.Geom.Rectangle.Contains);
  const topoIcone = -altura / 2 + 4 + ladoIcone / 2;
  const figura = desenharIcone(cena, 0, topoIcone, nomeIcone, ladoIcone);
  const rotulo = cena.add
    .text(0, altura / 2 - 4, texto, estilo(tamanho, corTexto, { fontFamily: FONTE_FORTE, align: 'center' }))
    .setOrigin(0.5, 1);
  c.add([fundo, figura, rotulo]);
  ligarBotao(cena, c, fundo, aoClicar);
  let corAtual = cor;
  let destaque = false;
  const redesenhar = () =>
    fundo.mudar({ cor: corAtual, cor2: escurecer(corAtual, 0.1), borda: destaque ? 0xffd600 : null, larguraBorda: 4 });
  c.setTexto = (t) => rotulo.setText(t);
  c.setCor = (nova, novaCorTexto) => {
    if (nova !== corAtual) {
      corAtual = nova;
      redesenhar();
    }
    if (novaCorTexto) rotulo.setColor(novaCorTexto);
  };
  c.setDestaque = (sim) => {
    if (sim !== destaque) {
      destaque = sim;
      redesenhar();
    }
  };
  return c;
}

// Desenha um campo de futebol visto de cima (gramado listrado, sombra e luz no meio).
export function desenharCampo(cena, x, y, w, h) {
  caixa(cena, x + w / 2, y + h / 2, w + 16, h + 16, { cor: 0x1b5e20, cor2: 0x134a18, raio: 14, brilho: 0, sombra: 0.6 });
  const listras = 10;
  for (let i = 0; i < listras; i++) {
    cena.add.rectangle(x + (w / listras) * (i + 0.5), y + h / 2, w / listras, h, i % 2 ? 0x2f9e44 : 0x37b24d);
  }
  // Luz no meio e cantos mais escuros.
  const chave = 'luz-campo';
  if (!cena.textures.exists(chave)) {
    const tex = cena.textures.createCanvas(chave, 512, 512);
    const ctx = tex.getContext();
    const r = ctx.createRadialGradient(256, 256, 40, 256, 256, 362);
    r.addColorStop(0, 'rgba(255,255,255,0.10)');
    r.addColorStop(0.55, 'rgba(255,255,255,0)');
    r.addColorStop(1, 'rgba(0,0,0,0.30)');
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, 512, 512);
    tex.refresh();
  }
  cena.add.image(x + w / 2, y + h / 2, chave).setDisplaySize(w, h);
  const g = cena.add.graphics();
  g.lineStyle(2.5, 0xffffff, 0.85);
  g.strokeRect(x + 6, y + 6, w - 12, h - 12);
  const X = x + 6;
  const Y = y + 6;
  const W = w - 12;
  const H = h - 12;
  g.lineBetween(X + W / 2, Y, X + W / 2, Y + H);
  g.strokeCircle(X + W / 2, Y + H / 2, H * 0.14);
  const areaW = W * 0.15;
  const areaH = H * 0.6;
  const pequenaW = W * 0.055;
  const pequenaH = H * 0.3;
  g.strokeRect(X, Y + (H - areaH) / 2, areaW, areaH);
  g.strokeRect(X + W - areaW, Y + (H - areaH) / 2, areaW, areaH);
  g.strokeRect(X, Y + (H - pequenaH) / 2, pequenaW, pequenaH);
  g.strokeRect(X + W - pequenaW, Y + (H - pequenaH) / 2, pequenaW, pequenaH);
  g.fillStyle(0xffffff, 0.9);
  g.fillCircle(X + W / 2, Y + H / 2, 4);
  g.fillCircle(X + W * 0.105, Y + H / 2, 3.5);
  g.fillCircle(X + W * 0.895, Y + H / 2, 3.5);
  // Gols
  g.fillStyle(0xffffff, 0.75);
  g.fillRect(X - 10, Y + H / 2 - H * 0.07, 10, H * 0.14);
  g.fillRect(X + W, Y + H / 2 - H * 0.07, 10, H * 0.14);
  return g;
}

// Foto redonda do jogador (ou as iniciais, se não houver foto), com um anel colorido.
export const iniciais = (j) =>
  j.curto
    .split(/[\s.-]+/)
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

// contorno: anel de cor todo por fora da foto (sem cobrir o rosto) e uma borda preta em volta,
// para os dois times se distinguirem bem no campo, mesmo com cores parecidas com a grama.
export function fotoJogador(cena, x, y, jogador, raio, corAnel = 0xffffff, larguraAnel = 3, corFundo = null, { contorno = false } = {}) {
  const c = cena.add.container(x, y);
  if (contorno) {
    const fora = raio + larguraAnel;
    c.add(cena.add.circle(0, fora * 0.12, fora + 3, 0x000000, 0.35));
    c.add(cena.add.circle(0, 0, fora + 2, 0x000000));
  } else {
    c.add(cena.add.circle(0, raio * 0.12, raio + 1, 0x000000, 0.35));
  }
  c.add(cena.add.circle(0, 0, raio, corFundo ?? corDaPosicao(jogador.pos)));
  const chave = `foto-${jogador.id}`;
  if (jogador.foto && cena.textures.exists(chave)) {
    c.add(cena.add.image(0, 0, chave).setDisplaySize(raio * 2, raio * 2));
  } else {
    c.add(cena.add.text(0, 0, iniciais(jogador), estilo(Math.max(9, Math.round(raio * 0.75)), '#ffffff', { fontFamily: FONTE_FORTE })).setOrigin(0.5));
  }
  c.anel = cena.add.circle(0, 0, contorno ? raio + larguraAnel / 2 : raio).setStrokeStyle(larguraAnel, corAnel);
  c.add(c.anel);
  return c;
}

// Nome de jogador: se não cabe numa linha e é composto ("Gabriel Magalhães", "Alexander-Arnold"),
// quebra em duas linhas para a letra continuar grande. Se ainda não couber, encolhe.
export function quebrarNome(nome) {
  const cortes = [];
  for (let i = 0; i < nome.length; i++) if (nome[i] === ' ' || nome[i] === '-') cortes.push(i);
  if (!cortes.length) return null;
  const meio = nome.length / 2;
  const i = cortes.sort((a, b) => Math.abs(a - meio) - Math.abs(b - meio))[0];
  return nome[i] === '-' ? [nome.slice(0, i + 1), nome.slice(i + 1)] : [nome.slice(0, i), nome.slice(i + 1)];
}

export function encaixarNome(t, nome, largura) {
  t.setScale(1).setText(nome);
  if (t.width > largura) {
    const linhas = quebrarNome(nome);
    if (linhas) t.setText(linhas.join('\n'));
  }
  if (t.width > largura) t.setScale(largura / t.width);
  return t;
}

export function textoNome(cena, x, y, nome, largura, est) {
  return encaixarNome(cena.add.text(x, y, '', { lineSpacing: -3, ...est }), nome, largura);
}

// Texto que encolhe para caber na largura indicada.
export function textoQueCabe(cena, x, y, texto, largura, est) {
  const t = cena.add.text(x, y, texto, est);
  if (t.width > largura) t.setScale(largura / t.width);
  return t;
}

// Janelinha de "tem certeza?" com Não e Sim, por cima de tudo na tela.
export function confirmar(cena, titulo, texto, rotuloSim, aoSim, opcoes = {}) {
  const { iconeSim = 'ok', rotuloNao = 'Não', iconeNao = 'voltar', aoNao = null, larguraBotao = 180 } = opcoes;
  const c = cena.add.container(640, 360).setDepth(300);
  c.add(cena.add.rectangle(0, 0, 1280, 720, 0x000000, 0.6).setInteractive());
  c.add(caixa(cena, 0, 0, 600, 300, { cor: TEMA.painelEscuro, raio: 28, borda: 0xffd54f, bordaAlfa: 0.8, larguraBorda: 3, sombra: 0.6 }));
  c.add(cena.add.text(0, -100, titulo, estiloForte(32, '#ffd54f')).setOrigin(0.5));
  c.add(cena.add.text(0, -20, texto, estilo(19, '#ffffff', { align: 'center', wordWrap: { width: 520 } })).setOrigin(0.5));
  const dx = Math.max(120, larguraBotao / 2 + 20);
  c.add(botao(cena, -dx, 90, rotuloNao, () => {
    c.destroy();
    aoNao?.();
  }, { icone: iconeNao, largura: larguraBotao, altura: 50, tamanho: 20, cor: 0xdfe6f5 }));
  c.add(
    botao(cena, dx, 90, rotuloSim, () => {
      c.destroy();
      aoSim();
    }, { icone: iconeSim, largura: larguraBotao, altura: 50, tamanho: 20, cor: 0xffd54f }),
  );
  c.setScale(0.6);
  cena.tweens.add({ targets: c, scale: 1, duration: 200, ease: 'Back.easeOut' });
  return c;
}

// Escolhe, entre lugares candidatos (retângulos {x, y, w, h} com x/y no centro), o que menos
// encosta nos lugares já ocupados (fotos, notas, nomes, outras etiquetas) e não sai dos limites.
// Empate: fica o primeiro da lista (o lugar de costume).
export function lugarMaisLivre(candidatos, ocupados, limites = null) {
  const sobreposicao = (a, b) => {
    const w = Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2);
    const h = Math.min(a.y + a.h / 2, b.y + b.h / 2) - Math.max(a.y - a.h / 2, b.y - b.h / 2);
    return w > 0 && h > 0 ? w * h : 0;
  };
  let melhor = candidatos[0];
  let menor = Infinity;
  for (const c of candidatos) {
    let custo = ocupados.reduce((s, o) => s + sobreposicao(c, o), 0);
    if (limites) {
      const fora = c.w * c.h - sobreposicao(c, { x: limites.x + limites.w / 2, y: limites.y + limites.h / 2, w: limites.w, h: limites.h });
      custo += fora * 3;
    }
    if (custo < menor - 0.5) {
      menor = custo;
      melhor = c;
    }
  }
  return melhor;
}
