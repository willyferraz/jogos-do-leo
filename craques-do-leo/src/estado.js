// Tudo o que o jogo precisa lembrar entre uma tela e outra.
import { TIMES } from './config.js';

const CHAVE = 'craques-do-leo:jogadores';

// Nomes e cores escolhidos na última vez (guardados só neste navegador).
export function jogadoresSalvos() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE));
    if (Array.isArray(salvo) && salvo.length === 2 && salvo.every((t) => t.nome && Number.isInteger(t.cor))) return salvo;
  } catch {
    // sem acesso ao armazenamento: usa o padrão
  }
  return TIMES.map((t) => ({ ...t }));
}

export function salvarJogadores(jogadores) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(jogadores.map(({ nome, cor }) => ({ nome, cor }))));
  } catch {
    // tudo bem se não der para guardar
  }
}

export function novoEstado(jogadores = jogadoresSalvos()) {
  return {
    times: jogadores.map((t) => ({
      nome: t.nome,
      cor: t.cor,
      formacao: null, // esquema tático, ex.: '4-3-3'
      titulares: Array(11).fill(null), // id do jogador em cada vaga do esquema
      reservas: [], // escolhidos automaticamente no fim da montagem
    })),
  };
}
