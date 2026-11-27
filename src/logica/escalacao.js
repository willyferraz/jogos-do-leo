// Ajudantes para montar a escalação.
import { JOGADOR_POR_ID } from '../dados/jogadores.js';
import { FORMACOES, forcaNaVaga } from '../dados/posicoes.js';

// Preenche as vagas vazias com os melhores jogadores do elenco.
// Primeiro tenta quem é da posição certa, depois completa com quem renderia mais.
export function escalarSozinho(time) {
  const vagas = FORMACOES[time.formacao];
  const titulares = [...time.titulares];
  const livres = () => time.elenco.filter((id) => !titulares.includes(id));
  for (const certa of [true, false]) {
    vagas.forEach((vaga, i) => {
      if (titulares[i] != null) return;
      let melhor = null;
      for (const id of livres()) {
        const j = JOGADOR_POR_ID[id];
        if (certa && j.pos !== vaga.pos) continue;
        if (!melhor || forcaNaVaga(j, vaga.pos) > forcaNaVaga(JOGADOR_POR_ID[melhor], vaga.pos)) melhor = id;
      }
      if (melhor != null) titulares[i] = melhor;
    });
  }
  return titulares;
}

// Converte o time do estado para o formato que a Partida usa.
export function montarParaPartida(time) {
  const vagas = FORMACOES[time.formacao];
  return {
    nome: time.nome,
    cor: time.cor,
    titulares: time.titulares.map((id, i) => ({ jogador: JOGADOR_POR_ID[id], vaga: vagas[i] })),
    reservas: time.elenco.filter((id) => !time.titulares.includes(id)).map((id) => JOGADOR_POR_ID[id]),
  };
}
