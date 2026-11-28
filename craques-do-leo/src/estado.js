// Tudo o que o jogo precisa lembrar entre uma tela e outra.
import { TIMES } from './config.js';

// Nomes e cores que aparecem primeiro: sempre Léo e Papai (dá para mudar na tela "Quem vai jogar?").
export function jogadoresPadrao() {
  return TIMES.map((t) => ({ ...t }));
}

export function novoEstado(jogadores = jogadoresPadrao()) {
  return {
    times: jogadores.map((t) => ({
      nome: t.nome,
      cor: t.cor,
      era: t.era ?? 'atuais', // 'atuais' ou 'lendas': de qual época são os craques do time
      formacao: null, // esquema tático, ex.: '4-3-3'
      titulares: Array(11).fill(null), // id do jogador em cada vaga do esquema
      reservas: [], // escolhidos automaticamente no fim da montagem
    })),
  };
}
