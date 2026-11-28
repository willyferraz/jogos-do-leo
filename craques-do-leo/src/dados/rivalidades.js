// Rivalidades e entrosamento.
//
// RIVAIS: quando um jogador faz gol, os rivais dele no outro time reagem:
//  - goleiros e defensores ficam ABALADOS (jogam pior até o fim do jogo);
//  - meias e atacantes ficam MOTIVADOS (se esforçam mais).
// ENTROSAMENTO: jogadores da mesma seleção, jogando perto um do outro, ganham pontos.

import { POSICOES } from './posicoes.js';

// Clássicos entre clubes: jogadores desses clubes são rivais.
export const CLASSICOS = [
  ['Real Madrid', 'Barcelona'],
  ['Real Madrid', 'Atlético de Madrid'],
  ['Manchester City', 'Manchester United'],
  ['Liverpool', 'Manchester United'],
  ['Liverpool', 'Manchester City'],
  ['Arsenal', 'Chelsea'],
  ['Arsenal', 'Manchester City'],
  ['Bayern de Munique', 'Borussia Dortmund'],
  ['Inter de Milão', 'Milan'],
];

// Seleções rivais.
export const SELECOES_RIVAIS = [
  ['BRA', 'ARG'],
  ['ESP', 'POR'],
  ['ENG', 'GER'],
  ['FRA', 'ITA'],
  ['NED', 'GER'],
];

// Rivalidades pessoais famosas (pelo nome curto).
export const DUELOS = [
  ['Messi', 'Cristiano Ronaldo'],
  ['Mbappé', 'Haaland'],
  ['Vinícius Jr.', 'Lamine Yamal'],
  ['Kane', 'Haaland'],
];

const par = (lista, a, b) => lista.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

export function motivoRivalidade(a, b) {
  if (a.id === b.id) return null;
  if (par(DUELOS, a.curto, b.curto)) return 'duelo';
  if (a.clube === b.clube) return null; // colegas de clube não são rivais
  if (par(CLASSICOS, a.clube, b.clube)) return 'clássico';
  if (a.pais !== b.pais && par(SELECOES_RIVAIS, a.pais, b.pais)) return 'seleções';
  return null;
}

export const ABALO = -5; // pontos que o defensor perde
export const MOTIVACAO = 4; // pontos que o atacante ganha
export const LIMITE_MORAL = 10;

export function reacaoAoGol(rival) {
  const grupo = POSICOES[rival.pos].grupo;
  return grupo === 'GOL' || grupo === 'DEF' ? 'abalado' : 'motivado';
}

// Entrosamento: +2 para cada companheiro da mesma seleção jogando perto (no máximo +4).
export const BONUS_ENTROSAMENTO = 2;
export const MAX_ENTROSAMENTO = 4;
const DISTANCIA_PERTO = 0.3;

// campo: lista de { jogador, vaga } (vaga com x e y da formação). Devolve { bonus: [], pares: [[i, j]] }.
export function calcularEntrosamento(campo) {
  const bonus = campo.map(() => 0);
  const pares = [];
  for (let i = 0; i < campo.length; i++) {
    for (let j = i + 1; j < campo.length; j++) {
      const a = campo[i];
      const b = campo[j];
      if (!a?.jogador || !b?.jogador || a.expulso || b.expulso) continue;
      if (a.jogador.pais !== b.jogador.pais) continue;
      const d = Math.hypot(a.vaga.x - b.vaga.x, a.vaga.y - b.vaga.y);
      if (d > DISTANCIA_PERTO) continue;
      pares.push([i, j]);
      bonus[i] = Math.min(MAX_ENTROSAMENTO, bonus[i] + BONUS_ENTROSAMENTO);
      bonus[j] = Math.min(MAX_ENTROSAMENTO, bonus[j] + BONUS_ENTROSAMENTO);
    }
  }
  return { bonus, pares };
}
