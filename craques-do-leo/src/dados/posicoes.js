// Posições, grupos e formações.
//
// Cada jogador tem UMA posição de origem. Se ele jogar em outra vaga, a força dele cai.
// Quanto mais longe a vaga estiver da posição dele, mais cai.

export const POSICOES = {
  GOL: { nome: 'Goleiro', grupo: 'GOL' },
  ZAG: { nome: 'Zagueiro', grupo: 'DEF' },
  LE: { nome: 'Lateral esquerdo', grupo: 'DEF' },
  LD: { nome: 'Lateral direito', grupo: 'DEF' },
  VOL: { nome: 'Volante', grupo: 'MEI' },
  MC: { nome: 'Meio-campo', grupo: 'MEI' },
  MEI: { nome: 'Meia', grupo: 'MEI' },
  PE: { nome: 'Ponta esquerda', grupo: 'ATA' },
  PD: { nome: 'Ponta direita', grupo: 'ATA' },
  ATA: { nome: 'Atacante', grupo: 'ATA' },
};

export const GRUPOS = [
  { id: 'GOL', nome: 'Goleiros', cor: 0xff8f00 },
  { id: 'DEF', nome: 'Defesa', cor: 0x00897b },
  { id: 'MEI', nome: 'Meio-campo', cor: 0x1e63c8 },
  { id: 'ATA', nome: 'Ataque', cor: 0xd81b60 },
];

export const COR_GRUPO = Object.fromEntries(GRUPOS.map((g) => [g.id, g.cor]));

// Cor de cada posição. No meio-campo, tons de azul: escuro = volante, médio = meio-campo, claro = meia.
const COR_POSICAO = { VOL: 0x1a237e, MC: 0x1e63c8, MEI: 0x29a9e0 };
export const corDaPosicao = (pos) => COR_POSICAO[pos] ?? COR_GRUPO[POSICOES[pos].grupo];

// Quanto da força o jogador mantém em cada vaga (1 = 100%).
// Linha = posição de origem do jogador; coluna = vaga onde ele vai jogar.
// Posições parecidas perdem pouco (um meio-campista vira volante com facilidade);
// posições bem diferentes perdem muito (um centroavante na lateral, um zagueiro no ataque).
const ORDEM = ['ZAG', 'LD', 'LE', 'VOL', 'MC', 'MEI', 'PD', 'PE', 'ATA'];
const TABELA = {
  //     ZAG   LD    LE    VOL   MC    MEI   PD    PE    ATA
  ZAG: [1.0, 0.85, 0.85, 0.88, 0.75, 0.62, 0.6, 0.6, 0.55],
  LD: [0.85, 1.0, 0.88, 0.8, 0.78, 0.7, 0.85, 0.78, 0.62],
  LE: [0.85, 0.88, 1.0, 0.8, 0.78, 0.7, 0.78, 0.85, 0.62],
  VOL: [0.88, 0.8, 0.8, 1.0, 0.95, 0.86, 0.72, 0.72, 0.65],
  MC: [0.78, 0.78, 0.78, 0.94, 1.0, 0.95, 0.82, 0.82, 0.75],
  MEI: [0.65, 0.7, 0.7, 0.85, 0.94, 1.0, 0.88, 0.88, 0.86],
  PD: [0.55, 0.8, 0.72, 0.68, 0.8, 0.88, 1.0, 0.9, 0.84],
  PE: [0.55, 0.72, 0.8, 0.68, 0.8, 0.88, 0.9, 1.0, 0.84],
  ATA: [0.58, 0.6, 0.6, 0.62, 0.72, 0.84, 0.78, 0.78, 1.0],
};

export function fatorPosicao(de, para) {
  if (de === para) return 1;
  if (para === 'GOL') return 0.2; // jogador de linha no gol: muito ruim!
  if (de === 'GOL') return 0.35; // goleiro na linha: também muito ruim
  return TABELA[de][ORDEM.indexOf(para)];
}

// Exceções: craques que jogam quase igual em outra posição (id do jogador → { posição: fator }).
export const POSICOES_EXTRAS = {
  52: { VOL: 0.99 }, // Vitinha joga de volante quase como joga de meio-campo
  63: { PD: 0.97 }, // Messi também joga de ponta direita
  82: { PE: 1, PD: 0.99 }, // Raphinha: centroavante que joga igual nas duas pontas
  98: { PE: 0.97 }, // Cristiano Ronaldo também joga de ponta esquerda
};

// Fator de um jogador numa posição, levando em conta as exceções.
export function fatorDoJogador(jogador, pos) {
  const extra = (POSICOES_EXTRAS[jogador.id] ?? jogador.extra)?.[pos];
  return Math.max(fatorPosicao(jogador.pos, pos), extra ?? 0);
}

export function forcaNaVaga(jogador, pos) {
  return Math.round(jogador.forca * fatorDoJogador(jogador, pos));
}

// Formações: cada vaga tem a posição e o lugar no campo.
// x = profundidade (0 = nosso gol, 1 = gol do adversário), y = lado (0 = esquerda, 1 = direita).
const v = (pos, x, y) => ({ pos, x, y });
const DEFESA_4 = [v('GOL', 0.05, 0.5), v('LE', 0.22, 0.13), v('ZAG', 0.18, 0.38), v('ZAG', 0.18, 0.62), v('LD', 0.22, 0.87)];

// Com 3 zagueiros, os jogadores abertos do meio são meio-campistas (MC), não laterais.
export const FORMACOES = {
  '4-3-3': [...DEFESA_4, v('VOL', 0.34, 0.5), v('MC', 0.44, 0.3), v('MC', 0.44, 0.7), v('PE', 0.62, 0.15), v('ATA', 0.68, 0.5), v('PD', 0.62, 0.85)],
  '4-4-2': [...DEFESA_4, v('PE', 0.46, 0.13), v('VOL', 0.38, 0.38), v('MC', 0.42, 0.62), v('PD', 0.46, 0.87), v('ATA', 0.66, 0.38), v('ATA', 0.66, 0.62)],
  '4-2-3-1': [...DEFESA_4, v('VOL', 0.34, 0.38), v('VOL', 0.34, 0.62), v('PE', 0.54, 0.15), v('MEI', 0.52, 0.5), v('PD', 0.54, 0.85), v('ATA', 0.68, 0.5)],
  '4-1-4-1': [...DEFESA_4, v('VOL', 0.32, 0.5), v('PE', 0.5, 0.13), v('MC', 0.45, 0.36), v('MC', 0.45, 0.64), v('PD', 0.5, 0.87), v('ATA', 0.68, 0.5)],
  '4-3-1-2': [...DEFESA_4, v('VOL', 0.32, 0.5), v('MC', 0.42, 0.27), v('MC', 0.42, 0.73), v('MEI', 0.53, 0.5), v('ATA', 0.67, 0.36), v('ATA', 0.67, 0.64)],
  '3-4-3': [v('GOL', 0.05, 0.5), v('ZAG', 0.19, 0.27), v('ZAG', 0.17, 0.5), v('ZAG', 0.19, 0.73), v('MC', 0.42, 0.1), v('MC', 0.4, 0.38), v('MC', 0.4, 0.62), v('MC', 0.42, 0.9), v('PE', 0.62, 0.15), v('ATA', 0.68, 0.5), v('PD', 0.62, 0.85)],
  '5-3-2': [v('GOL', 0.05, 0.5), v('LE', 0.26, 0.08), v('ZAG', 0.17, 0.28), v('ZAG', 0.15, 0.5), v('ZAG', 0.17, 0.72), v('LD', 0.26, 0.92), v('MC', 0.42, 0.25), v('VOL', 0.36, 0.5), v('MC', 0.42, 0.75), v('ATA', 0.66, 0.38), v('ATA', 0.66, 0.62)],
  '3-5-2': [v('GOL', 0.05, 0.5), v('ZAG', 0.19, 0.27), v('ZAG', 0.17, 0.5), v('ZAG', 0.19, 0.73), v('MC', 0.4, 0.1), v('VOL', 0.33, 0.5), v('MC', 0.44, 0.32), v('MC', 0.44, 0.68), v('MC', 0.4, 0.9), v('ATA', 0.66, 0.38), v('ATA', 0.66, 0.62)],
};

// ---------- Esquema livre ("Editar posicionamento") ----------
// Antes de escolher os craques, dá para arrastar as bolinhas pelo campo.
// O lugar da bolinha decide a posição: cada região do campo é uma posição.
// x = profundidade, y = lado (mesmo sistema das formações). O goleiro não se move.
export const LIMITES = { GOL: 1, LE: 1, LD: 1, ZAG: 4, VOL: 3, MC: 4, MEI: 3, PE: 1, PD: 1, ATA: 3 };
export const AREA_LIVRE = { xMin: 0.12, xMax: 0.74, yMin: 0.05, yMax: 0.95 };
const LADO = 0.25; // até aqui (ou a partir de 1 - LADO) é a beirada do campo
export const REGIOES = [
  // pelo meio, de trás para a frente
  { pos: 'ZAG', x: [0.1, 0.27], y: [LADO, 1 - LADO] },
  { pos: 'VOL', x: [0.27, 0.39], y: [LADO, 1 - LADO] },
  { pos: 'MC', x: [0.39, 0.5], y: [LADO, 1 - LADO] },
  { pos: 'MEI', x: [0.5, 0.62], y: [LADO, 1 - LADO] },
  { pos: 'ATA', x: [0.62, 0.76], y: [LADO, 1 - LADO] },
  // pela esquerda
  { pos: 'LE', x: [0.1, 0.34], y: [0, LADO] },
  { pos: 'MC', x: [0.34, 0.44], y: [0, LADO] },
  { pos: 'PE', x: [0.44, 0.76], y: [0, LADO] },
  // pela direita
  { pos: 'LD', x: [0.1, 0.34], y: [1 - LADO, 1] },
  { pos: 'MC', x: [0.34, 0.44], y: [1 - LADO, 1] },
  { pos: 'PD', x: [0.44, 0.76], y: [1 - LADO, 1] },
];

export function posicaoDaRegiao(x, y) {
  if (x < 0.1) return 'GOL';
  const r = REGIOES.find((r) => x >= r.x[0] && x < r.x[1] && y >= r.y[0] && y < r.y[1]);
  return r ? r.pos : y < LADO ? 'PE' : y >= 1 - LADO ? 'PD' : 'ATA';
}

export function contarPosicoes(vagas) {
  const n = {};
  for (const v of vagas) n[v.pos] = (n[v.pos] ?? 0) + 1;
  return n;
}

// Esquema válido: 11 vagas, 1 goleiro e nenhuma posição acima do limite.
export function esquemaValido(vagas) {
  if (vagas.length !== 11) return false;
  const n = contarPosicoes(vagas);
  return n.GOL === 1 && Object.entries(n).every(([p, k]) => k <= (LIMITES[p] ?? 0));
}

// Nome do esquema. Se as posições são as mesmas de uma formação pronta, usa o nome dela;
// senão conta defesa - volantes e meio-campos - meias - atacantes e pontas (ex.: "3-2-3-2").
const assinatura = (vagas) => vagas.map((v) => v.pos).sort().join(',');
export function nomeDoEsquema(vagas) {
  const igual = Object.keys(FORMACOES).find((f) => assinatura(FORMACOES[f]) === assinatura(vagas));
  if (igual) return igual;
  const n = contarPosicoes(vagas);
  const k = (...ps) => ps.reduce((t, p) => t + (n[p] ?? 0), 0);
  const meio = [k('VOL', 'MC'), k('MEI')].filter((x) => x > 0);
  return [k('ZAG', 'LE', 'LD'), ...meio, k('ATA', 'PE', 'PD')].join('-');
}

// Vagas do time: o esquema livre, se ele montou um; senão, a formação escolhida.
export const vagasDoTime = (time) => time.vagas ?? FORMACOES[time.formacao];
