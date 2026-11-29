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
import * as F from '../dados/frasesHumor.js';

export const EFEITO_MOTIVACAO = { motivado: 2, normal: 0, desanimado: -2 };
const BASE = { motivado: 0.1, desanimado: 0.15 };
const POR_RIVALIDADE = 0.09; // cada motivo de rivalidade diferente (no máximo 3)
const FORA_DE_POSICAO = 0.25;
const LESOES = 0.06;

const par = (lista, a, b) => lista.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

// Motivos de motivação de um craque contra os adversários (titulares e reservas do outro time).
// Devolve uma lista de { tipo, texto, variantes } sem repetir tipo.
export function motivosContra(j, adversarios) {
  const motivos = new Map();
  const exClubes = new Set((CARREIRAS[j.id] ?? []).map(([clube]) => clube).filter((c) => c !== j.clube));
  for (const o of adversarios) {
    if (!o || o.id === j.id) continue;
    const marca = (tipo, lista, x) => motivos.set(tipo, lista.map((f) => f(x)));
    if (!motivos.has('duelo') && par(DUELOS, j.curto, o.curto)) marca('duelo', F.ANIMADO_DUELO, o.curto);
    if (!motivos.has('classico') && j.clube !== o.clube && (par(CLASSICOS, j.clube, o.clube) || RIVAL_DE_CLUBE[j.curto]?.includes(o.clube))) {
      marca('classico', F.ANIMADO_CLASSICO, o.clube);
    }
    if (!motivos.has('selecao') && j.pais !== o.pais && par(SELECOES_RIVAIS, j.pais, o.pais)) marca('selecao', F.ANIMADO_SELECAO, doPais(o.pais));
    if (!motivos.has('exClube') && exClubes.has(o.clube)) marca('exClube', F.ANIMADO_EX_CLUBE, o.clube);
  }
  // texto: a frase principal; variantes: outras versões da mesma frase, para variar.
  return [...motivos.entries()].map(([tipo, variantes]) => ({ tipo, texto: variantes[0], variantes }));
}

// Sorteia a motivação de um craque. vaga: onde ele joga (para saber se está fora de posição).
export function sortearMotivacao(j, pos, adversarios, rng) {
  const umDe = (lista) => lista[Math.floor(rng() * lista.length)];
  const motivos = motivosContra(j, adversarios);
  let pMot = BASE.motivado + POR_RIVALIDADE * Math.min(3, motivos.length);
  let pDes = BASE.desanimado;
  const desanimo = [];
  if (pos && pos !== 'GOL' && fatorDoJogador(j, pos) < 0.85) {
    pDes += FORA_DE_POSICAO;
    desanimo.push(F.DESANIMADO_POSICAO);
  } else if (pos === 'GOL' && j.pos !== 'GOL') {
    pDes += FORA_DE_POSICAO;
    desanimo.push(F.DESANIMADO_GOL);
  }
  if (historicoLesao(j) === 'alto') {
    pDes += LESOES;
    desanimo.push(F.DESANIMADO_LESAO);
  }
  // A soma nunca passa de 85%: sempre sobra chance de ficar normal.
  const total = pMot + pDes;
  if (total > 0.85) {
    pMot *= 0.85 / total;
    pDes *= 0.85 / total;
  }
  const r = rng();
  if (r < pMot) return { humor: 'motivado', motivo: umDe(motivos.length ? umDe(motivos).variantes : F.ANIMADO_SORTE) };
  if (r < pMot + pDes) return { humor: 'desanimado', motivo: umDe(desanimo[0] ?? F.DESANIMADO_SORTE) };
  return { humor: 'normal', motivo: null };
}
