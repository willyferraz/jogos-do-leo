// Instruções que cada time pode dar durante o jogo (uma por vez).
// Cada uma ajuda numa situação e deixa o time mais fraco em outra.
// Algumas mexem no ataque, outras na defesa; normal e contra-ataque mexem nos dois.
import { TODOS_JOGADORES } from './jogadores.js';

export const TATICAS = {
  normal: { nome: 'Normal', rotulo: 'Normal', explicacao: 'Joga do jeito de sempre, conforme o esquema.' },
  contra: { nome: 'Contra-ataque', rotulo: 'Contra-\nataque', explicacao: 'Jogo de velocidade: os craques decidem mais, dos dois lados.' },
  tudo: { nome: 'Tudo ao ataque', rotulo: 'Tudo ao\nataque', explicacao: 'Vai todo mundo para cima: mais chances de gol, mas a defesa fica aberta.' },
  trabalhar: { nome: 'Trabalhar a bola', rotulo: 'Trabalhar\na bola', explicacao: 'Troca muitos passes e cansa o adversário, mas chuta um pouco menos.' },
  lados: { nome: 'Pelos lados', rotulo: 'Pelos\nlados', explicacao: 'Laterais e pontas jogam mais, mas os atacantes do outro time ficam soltos.' },
  pressao: { nome: 'Pressão na saída', rotulo: 'Pressão', explicacao: 'Marca lá na frente: o outro time chega menos, mas o ataque e o meio cansam muito.' },
  zona: { nome: 'Marcação por zona', rotulo: 'Por zona', explicacao: 'Boa contra jogadores comuns, mas os craques do outro time acham espaço.' },
  retranca: { nome: 'Retranca', rotulo: 'Retranca', explicacao: 'Todo mundo defende e cansa. Funciona por uns 10 minutos; depois a defesa cede.' },
};

export const TATICAS_ATAQUE = ['normal', 'contra', 'tudo', 'trabalhar', 'lados'];
export const TATICAS_DEFESA = ['normal', 'contra', 'pressao', 'zona', 'retranca'];
export const ORDEM_TATICAS = ['normal', 'contra', 'tudo', 'trabalhar', 'lados', 'pressao', 'zona', 'retranca'];

// Craques (classe mundial): os 15% mais fortes de cada posição, entre todos os jogadores do jogo.
const PARTE_CRAQUES = 0.15;
const CORTE_CRAQUE = {};
for (const pos of new Set(TODOS_JOGADORES.map((j) => j.pos))) {
  const forcas = TODOS_JOGADORES.filter((j) => j.pos === pos).map((j) => j.forca).sort((a, b) => b - a);
  CORTE_CRAQUE[pos] = forcas[Math.max(0, Math.ceil(forcas.length * PARTE_CRAQUES) - 1)];
}
export const ehCraque = (j) => j.forca >= (CORTE_CRAQUE[j.pos] ?? 999);
