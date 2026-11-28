// Motivação para a partida: só aparece quando o jogo começa (com a escalação já travada).
// Cada craque fica 😃 motivado (+2 na nota), 😐 normal (0) ou 😞 desanimado (-2).
// Não é só sorte: rivalidades contra quem está do outro lado aumentam a chance de motivação,
// e jogar longe da posição ou com histórico de muitas lesões aumenta a chance de desânimo.
// É diferente do humor durante o jogo (abalado/motivado depois de um gol do rival, e a conversa do treinador):
// a motivação vale o jogo todo e as duas coisas se somam.
import { CARREIRAS } from '../dados/carreiras.js';
import { fatorDoJogador } from '../dados/posicoes.js';
import { historicoLesao } from '../dados/lesoes.js';
import { DUELOS, RIVAL_DE_CLUBE, CLASSICOS, SELECOES_RIVAIS } from '../dados/rivalidades.js';
import { doPais } from '../dados/paises.js';

export const EFEITO_MOTIVACAO = { motivado: 2, normal: 0, desanimado: -2 };
const BASE = { motivado: 0.1, desanimado: 0.15 };
const POR_RIVALIDADE = 0.09; // cada motivo de rivalidade diferente (no máximo 3)
const FORA_DE_POSICAO = 0.25;
const LESOES = 0.06;

const par = (lista, a, b) => lista.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

// Motivos de motivação de um craque contra os adversários (titulares e reservas do outro time).
// Devolve uma lista de { tipo, texto } sem repetir tipo.
export function motivosContra(j, adversarios) {
  const motivos = new Map();
  const exClubes = new Set((CARREIRAS[j.id] ?? []).map(([clube]) => clube).filter((c) => c !== j.clube));
  for (const o of adversarios) {
    if (!o || o.id === j.id) continue;
    if (!motivos.has('duelo') && par(DUELOS, j.curto, o.curto)) motivos.set('duelo', `Animado para o duelo com ${o.curto}`);
    if (!motivos.has('classico') && j.clube !== o.clube && (par(CLASSICOS, j.clube, o.clube) || RIVAL_DE_CLUBE[j.curto]?.includes(o.clube))) {
      motivos.set('classico', `Animado para jogar contra o rival "${o.clube}"`);
    }
    if (!motivos.has('selecao') && j.pais !== o.pais && par(SELECOES_RIVAIS, j.pais, o.pais)) motivos.set('selecao', `Animado para jogar contra jogadores ${doPais(o.pais)}`);
    if (!motivos.has('exClube') && exClubes.has(o.clube)) motivos.set('exClube', `Animado porque reencontra o ex-clube ${o.clube}`);
  }
  return [...motivos.entries()].map(([tipo, texto]) => ({ tipo, texto }));
}

// Sorteia a motivação de um craque. vaga: onde ele joga (para saber se está fora de posição).
export function sortearMotivacao(j, pos, adversarios, rng) {
  const motivos = motivosContra(j, adversarios);
  let pMot = BASE.motivado + POR_RIVALIDADE * Math.min(3, motivos.length);
  let pDes = BASE.desanimado;
  const desanimo = [];
  if (pos && pos !== 'GOL' && fatorDoJogador(j, pos) < 0.85) {
    pDes += FORA_DE_POSICAO;
    desanimo.push('Desanimado por jogar fora da posição');
  } else if (pos === 'GOL' && j.pos !== 'GOL') {
    pDes += FORA_DE_POSICAO;
    desanimo.push('Desanimado por jogar improvisado no gol');
  }
  if (historicoLesao(j) === 'alto') {
    pDes += LESOES;
    desanimo.push('Desanimado, com medo de se machucar de novo');
  }
  // A soma nunca passa de 85%: sempre sobra chance de ficar normal.
  const total = pMot + pDes;
  if (total > 0.85) {
    pMot *= 0.85 / total;
    pDes *= 0.85 / total;
  }
  const r = rng();
  if (r < pMot) return { humor: 'motivado', motivo: motivos[Math.floor(rng() * motivos.length)]?.texto ?? 'Animado: acordou inspirado' };
  if (r < pMot + pDes) return { humor: 'desanimado', motivo: desanimo[0] ?? 'Desanimado: acordou sem vontade' };
  return { humor: 'normal', motivo: null };
}
