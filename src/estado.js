// Tudo o que o jogo precisa lembrar entre uma tela e outra.
import { TIMES } from './config.js';

export function novoEstado() {
  return {
    times: TIMES.map((t) => ({
      nome: t.nome,
      cor: t.cor,
      formacao: null, // esquema tático, ex.: '4-3-3'
      titulares: Array(11).fill(null), // id do jogador em cada vaga do esquema
      reservas: [], // escolhidos automaticamente no fim da montagem
    })),
  };
}
