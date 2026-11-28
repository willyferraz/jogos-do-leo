// Rivalidades e entrosamento.
//
// RIVAIS: quando um jogador faz gol, os rivais dele no outro time reagem:
//  - goleiros e defensores ficam ABALADOS (jogam pior até o fim do jogo);
//  - meias e atacantes ficam MOTIVADOS (se esforçam mais).
// ENTROSAMENTO: jogadores da mesma seleção ou que jogaram juntos num clube ganham pontos.

import { temporadasJuntos } from './carreiras.js';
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
  // Mais clássicos (valem para Atuais e Legends, pelo clube de cada um).
  ['Arsenal', 'Tottenham'],
  ['Arsenal', 'Manchester United'],
  ['Chelsea', 'Tottenham'],
  ['Liverpool', 'Everton'],
  ['Milan', 'Juventus'],
  ['Inter de Milão', 'Juventus'],
  ['Napoli', 'Juventus'],
  ['Roma', 'Lazio'],
  ['Barcelona', 'Espanyol'],
  ['Sevilla', 'Real Betis'],
  ['Borussia Dortmund', 'Schalke'],
  ['PSG', 'Olympique de Marseille'],
  ['Ajax', 'Feyenoord'],
  ['Ajax', 'PSV'],
  ['Benfica', 'Porto'],
  ['Benfica', 'Sporting'],
  ['Porto', 'Sporting'],
  ['Galatasaray', 'Fenerbahçe'],
  ['Boca Juniors', 'River Plate'],
  ['Celtic', 'Rangers'],
  ['Flamengo', 'Vasco da Gama'],
  ['Flamengo', 'Fluminense'],
  ['Corinthians', 'Palmeiras'],
  ['Corinthians', 'São Paulo'],
  ['Palmeiras', 'São Paulo'],
  ['Grêmio', 'Internacional'],
  ['Atlético Mineiro', 'Cruzeiro'],
];

// Seleções rivais.
export const SELECOES_RIVAIS = [
  ['BRA', 'ARG'],
  ['ESP', 'POR'],
  ['ENG', 'GER'],
  ['FRA', 'ITA'],
  ['NED', 'GER'],
  ['ARG', 'ENG'],
  ['ARG', 'URU'],
  ['BRA', 'URU'],
  ['BRA', 'FRA'],
  ['GER', 'ITA'],
  ['ENG', 'SCO'],
  ['CRO', 'SRB'],
  ['MEX', 'USA'],
  ['NED', 'BEL'],
];

// Craques que viraram símbolo contra um clube rival (pelo nome curto): jogam com sangue nos olhos contra quem é desse clube.
// Ex.: Cristiano Ronaldo contra o Barcelona, Messi contra o Real Madrid, Roy Keane contra o Arsenal.
export const RIVAL_DE_CLUBE = {
  'Cristiano Ronaldo': ['Barcelona'],
  Messi: ['Real Madrid'],
  'Vinícius Jr.': ['Barcelona'],
  'Lamine Yamal': ['Real Madrid'],
  Raphinha: ['Real Madrid'],
  Bellingham: ['Barcelona'],
  'Sergio Ramos': ['Barcelona'],
  Piqué: ['Real Madrid'],
  Puyol: ['Real Madrid'],
  Xavi: ['Real Madrid'],
  Busquets: ['Real Madrid'],
  Casillas: ['Barcelona'],
  Raúl: ['Barcelona'],
  Figo: ['Barcelona'],
  'Roy Keane': ['Arsenal'],
  'Gary Neville': ['Liverpool'],
  Vieira: ['Manchester United'],
  Gerrard: ['Manchester United', 'Everton'],
  Totti: ['Lazio'],
  'De Rossi': ['Lazio'],
  Maldini: ['Inter de Milão'],
  Zanetti: ['Milan'],
  Riquelme: ['River Plate'],
  'Rogério Ceni': ['Corinthians', 'Palmeiras'],
  Marcos: ['Corinthians'],
};

// Rivalidades pessoais famosas (pelo nome curto).
export const DUELOS = [
  ['Messi', 'Cristiano Ronaldo'],
  ['Mbappé', 'Haaland'],
  ['Vinícius Jr.', 'Lamine Yamal'],
  ['Kane', 'Haaland'],
  // Lendas
  ['Roy Keane', 'Vieira'],
  ['Totti', 'Del Piero'],
  ['Gerrard', 'Lampard'],
];

const par = (lista, a, b) => lista.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

export function motivoRivalidade(a, b) {
  if (a.id === b.id) return null;
  if (par(DUELOS, a.curto, b.curto)) return 'duelo';
  if (a.clube === b.clube) return null; // colegas de clube não são rivais
  if (RIVAL_DE_CLUBE[a.curto]?.includes(b.clube) || RIVAL_DE_CLUBE[b.curto]?.includes(a.clube)) return 'clássico';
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

// Entrosamento: +2 para cada companheiro entrosado (no máximo +6).
// Entrosado = mesma seleção OU jogaram juntos no mesmo clube por pelo menos 1 temporada completa.
// Só vale entre setores que jogam perto, pela vaga onde cada um está jogando:
// goleiro com defesa; defesa com defesa e meio; meio com todo mundo menos o goleiro; ataque com meio e ataque.
// Linha roxa (+4): 5 temporadas completas (ou mais) juntos no mesmo clube. É raro e vale muito.
// Linha verde (+2): mesma seleção, ou 3 ou 4 temporadas completas juntos no mesmo clube.
// Linha laranja (+1): 1 ou 2 temporadas completas juntos no mesmo clube.
// Menos de 1 temporada completa juntos não conta.
export const BONUS_ENTROSAMENTO = { roxo: 4, verde: 2, laranja: 1 };
export const MAX_ENTROSAMENTO = 6;
export const TEMPORADAS_JUNTOS = 3;
export const TEMPORADAS_MUITO_JUNTOS = 5;
const SETORES_LIGADOS = new Set(['GOL-DEF', 'DEF-DEF', 'DEF-MEI', 'MEI-MEI', 'MEI-ATA', 'ATA-ATA']);

export function setoresSeEntendem(posA, posB) {
  const a = POSICOES[posA].grupo;
  const b = POSICOES[posB].grupo;
  return SETORES_LIGADOS.has(`${a}-${b}`) || SETORES_LIGADOS.has(`${b}-${a}`);
}

// Lendas só se entendem pela seleção se jogaram nela na mesma época (Maradona e Verón, por exemplo, não).
// Os Atuais não têm esse campo: da mesma seleção, contam sempre.
export function mesmaEpocaNaSelecao(a, b) {
  if (!a.selecao || !b.selecao) return true;
  return Math.max(a.selecao[0], b.selecao[0]) <= Math.min(a.selecao[1], b.selecao[1]);
}

// Tipo de entrosamento entre dois jogadores: 'roxo', 'verde', 'laranja' ou null.
export function motivoEntrosamento(a, b) {
  const juntos = temporadasJuntos(a.id, b.id);
  if (juntos >= TEMPORADAS_MUITO_JUNTOS) return 'roxo';
  if (a.pais === b.pais && mesmaEpocaNaSelecao(a, b)) return 'verde';
  if (juntos >= TEMPORADAS_JUNTOS) return 'verde';
  if (juntos >= 1) return 'laranja';
  return null;
}

// campo: lista de { jogador, vaga }. Devolve { bonus: [], pares: [[i, j, motivo]] }.
export function calcularEntrosamento(campo) {
  const bonus = campo.map(() => 0);
  const pares = [];
  for (let i = 0; i < campo.length; i++) {
    for (let j = i + 1; j < campo.length; j++) {
      const a = campo[i];
      const b = campo[j];
      if (!a?.jogador || !b?.jogador || a.expulso || b.expulso) continue;
      if (!setoresSeEntendem(a.vaga.pos, b.vaga.pos)) continue;
      const motivo = motivoEntrosamento(a.jogador, b.jogador);
      if (!motivo) continue;
      pares.push([i, j, motivo]);
      bonus[i] = Math.min(MAX_ENTROSAMENTO, bonus[i] + BONUS_ENTROSAMENTO[motivo]);
      bonus[j] = Math.min(MAX_ENTROSAMENTO, bonus[j] + BONUS_ENTROSAMENTO[motivo]);
    }
  }
  return { bonus, pares };
}
