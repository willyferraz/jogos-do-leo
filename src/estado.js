// Tudo o que o jogo precisa lembrar entre uma tela e outra.
import { TIMES } from './config.js';

export function novoEstado() {
  return {
    times: TIMES.map((t) => ({
      nome: t.nome,
      cor: t.cor,
      elenco: [], // ids dos 18 jogadores escolhidos
      formacao: '4-3-3',
      titulares: Array(11).fill(null), // id do jogador em cada vaga da formação
    })),
  };
}
