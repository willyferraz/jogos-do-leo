// Conversas do treinador durante o jogo.
// Cada jogador tem um temperamento: gosta mais de incentivo, de orientação ou de bronca.
// Quem gosta do jeito escolhido joga um pouco melhor por alguns minutos.
// Quem não gosta de bronca e leva bronca joga um pouco pior.
export const CONVERSAS = {
  incentivo: { nome: 'Incentivar', icone: '👏', frase: 'incentivou o time' },
  orientacao: { nome: 'Orientar', icone: '📋', frase: 'orientou o time' },
  bronca: { nome: 'Dar bronca', icone: '😠', frase: 'deu uma bronca no time' },
};
export const ORDEM_CONVERSAS = ['incentivo', 'orientacao', 'bronca'];

export const BONUS_GOSTOU = 4; // pontos a mais na força (cerca de 4 a 5%)
export const PENALIDADE_BRONCA = -2; // quem não gosta de bronca
export const DURACAO_CONVERSA = 6; // minutos de jogo
export const ESPERA_CONVERSA = 12; // minutos até poder conversar de novo

export const NOME_TEMPERAMENTO = { incentivo: 'gosta de incentivo', orientacao: 'gosta de orientação', bronca: 'gosta de bronca' };
