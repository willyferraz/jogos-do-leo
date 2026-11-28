// Peças de tela reaproveitadas em várias cenas: botões, cores e o desenho do campo.
import { icone as desenharIcone } from './icones.js';
import { corDaPosicao } from './dados/posicoes.js';
export const FONTE = 'Arial, sans-serif';
export const FONTE_FORTE = '"Arial Black", Arial, sans-serif';
export const AZUL_ESCURO = 0x1d2b53;

export const corHex = (n) => `#${n.toString(16).padStart(6, '0')}`;

// O jogo é desenhado em Full HD (1920x1080), mas as telas usam medidas de 1280x720.
// A câmera aumenta tudo 1,5 vez, e os textos são feitos com o dobro de pontos para ficarem nítidos.
export const LARGURA = 1280;
export const ALTURA = 720;
export const ZOOM = 1.5;
export const NITIDEZ_TEXTO = 2;

export function telaHD(cena) {
  cena.cameras.main.setZoom(ZOOM).centerOn(LARGURA / 2, ALTURA / 2);
}

export function estilo(tamanho, cor = '#ffffff', extra = {}) {
  return { fontFamily: FONTE, fontSize: `${tamanho}px`, color: cor, resolution: NITIDEZ_TEXTO, ...extra };
}

export function estiloForte(tamanho, cor = '#ffffff', extra = {}) {
  return estilo(tamanho, cor, { fontFamily: FONTE_FORTE, stroke: '#1d2b53', strokeThickness: Math.round(tamanho / 6), ...extra });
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
  const fundo = cena.add.rectangle(0, 0, largura, altura, cor).setStrokeStyle(4, AZUL_ESCURO);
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
  c.ativo = true;
  fundo.setInteractive({ useHandCursor: true });
  fundo.on('pointerover', () => c.ativo && c.setScale(1.05));
  fundo.on('pointerout', () => c.setScale(1));
  fundo.on('pointerdown', () => c.ativo && aoClicar());
  c.setAtivo = (ativo) => {
    c.ativo = ativo;
    c.setAlpha(ativo ? 1 : 0.35);
    return c;
  };
  c.setTexto = (t) => {
    rotulo.setText(t);
    centralizar();
  };
  c.setCor = (nova) => fundo.setFillStyle(nova);
  return c;
}

// Botão quadradinho com um ícone grande em cima e o nome pequeno embaixo.
export function botaoIcone(cena, x, y, nomeIcone, texto, aoClicar, opcoes = {}) {
  const { largura = 110, altura = 64, cor = 0xffffff, corTexto = '#1d2b53', tamanho = 12, ladoIcone = altura * 0.56 } = opcoes;
  const c = cena.add.container(x, y);
  const fundo = cena.add.rectangle(0, 0, largura, altura, cor).setStrokeStyle(3, AZUL_ESCURO);
  const topoIcone = -altura / 2 + 4 + ladoIcone / 2;
  const figura = desenharIcone(cena, 0, topoIcone, nomeIcone, ladoIcone);
  const rotulo = cena.add
    .text(0, altura / 2 - 4, texto, estilo(tamanho, corTexto, { fontFamily: FONTE_FORTE, align: 'center' }))
    .setOrigin(0.5, 1);
  c.add([fundo, figura, rotulo]);
  c.ativo = true;
  fundo.setInteractive({ useHandCursor: true });
  fundo.on('pointerover', () => c.ativo && c.setScale(1.06));
  fundo.on('pointerout', () => c.setScale(1));
  fundo.on('pointerdown', () => c.ativo && aoClicar());
  c.setAtivo = (ativo) => {
    c.ativo = ativo;
    c.setAlpha(ativo ? 1 : 0.35);
    return c;
  };
  c.setTexto = (t) => rotulo.setText(t);
  c.setCor = (nova, novaCorTexto) => {
    fundo.setFillStyle(nova);
    if (novaCorTexto) rotulo.setColor(novaCorTexto);
  };
  c.setDestaque = (sim) => fundo.setStrokeStyle(sim ? 5 : 3, sim ? 0xffd600 : AZUL_ESCURO);
  return c;
}

// Desenha um campo de futebol visto de cima.
export function desenharCampo(cena, x, y, w, h) {
  const listras = 10;
  for (let i = 0; i < listras; i++) {
    cena.add.rectangle(x + (w / listras) * (i + 0.5), y + h / 2, w / listras, h, i % 2 ? 0x43a047 : 0x4caf50);
  }
  const g = cena.add.graphics();
  g.lineStyle(3, 0xffffff, 0.9);
  g.strokeRect(x, y, w, h);
  g.lineBetween(x + w / 2, y, x + w / 2, y + h);
  g.strokeCircle(x + w / 2, y + h / 2, h * 0.14);
  const areaW = w * 0.15;
  const areaH = h * 0.6;
  const pequenaW = w * 0.055;
  const pequenaH = h * 0.3;
  g.strokeRect(x, y + (h - areaH) / 2, areaW, areaH);
  g.strokeRect(x + w - areaW, y + (h - areaH) / 2, areaW, areaH);
  g.strokeRect(x, y + (h - pequenaH) / 2, pequenaW, pequenaH);
  g.strokeRect(x + w - pequenaW, y + (h - pequenaH) / 2, pequenaW, pequenaH);
  g.fillStyle(0xffffff, 0.9);
  g.fillCircle(x + w / 2, y + h / 2, 4);
  g.fillCircle(x + w * 0.105, y + h / 2, 4);
  g.fillCircle(x + w * 0.895, y + h / 2, 4);
  // Gols
  g.fillStyle(0xffffff, 0.5);
  g.fillRect(x - 14, y + h / 2 - h * 0.07, 14, h * 0.14);
  g.fillRect(x + w, y + h / 2 - h * 0.07, 14, h * 0.14);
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

export function fotoJogador(cena, x, y, jogador, raio, corAnel = 0xffffff, larguraAnel = 3, corFundo = null) {
  const c = cena.add.container(x, y);
  c.add(cena.add.circle(0, 0, raio, corFundo ?? corDaPosicao(jogador.pos)));
  const chave = `foto-${jogador.id}`;
  if (jogador.foto && cena.textures.exists(chave)) {
    c.add(cena.add.image(0, 0, chave).setDisplaySize(raio * 2, raio * 2));
  } else {
    c.add(cena.add.text(0, 0, iniciais(jogador), estilo(Math.max(9, Math.round(raio * 0.75)), '#ffffff', { fontFamily: FONTE_FORTE })).setOrigin(0.5));
  }
  c.anel = cena.add.circle(0, 0, raio).setStrokeStyle(larguraAnel, corAnel);
  c.add(c.anel);
  return c;
}

// Texto que encolhe para caber na largura indicada.
export function textoQueCabe(cena, x, y, texto, largura, est) {
  const t = cena.add.text(x, y, texto, est);
  if (t.width > largura) t.setScale(largura / t.width);
  return t;
}
