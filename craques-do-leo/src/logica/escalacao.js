// Converte o time do estado para o formato que a Partida usa.
import { JOGADOR_POR_ID } from '../dados/jogadores.js';
import { FORMACOES } from '../dados/posicoes.js';

export function montarParaPartida(time) {
  const vagas = FORMACOES[time.formacao];
  return {
    nome: time.nome,
    cor: time.cor,
    titulares: time.titulares.map((id, i) => ({ jogador: JOGADOR_POR_ID[id], vaga: vagas[i] })),
    reservas: time.reservas,
  };
}
