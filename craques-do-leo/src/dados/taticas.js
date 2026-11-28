// Instruções que cada time pode dar durante o jogo.
// Cada uma ajuda numa situação e deixa o time mais fraco em outra.
export const TATICAS = {
  normal: { nome: 'Normal', explicacao: 'Joga do jeito de sempre.' },
  meio: { nome: 'Pelo meio', explicacao: 'Ataca pelo meio. Bom contra zagueiros fracos. Ruim contra retranca.' },
  laterais: { nome: 'Pelas laterais', explicacao: 'Ataca pelos lados. Bom contra laterais fracos e contra retranca.' },
  pressao: { nome: 'Pressionar', explicacao: 'Rouba a bola lá na frente, mas cansa mais e deixa espaço atrás.' },
  tudo: { nome: 'Tudo ao ataque', explicacao: 'Muitas chances de gol, mas o adversário também chega muito. Cansa.' },
  retranca: { nome: 'Retranca', explicacao: 'Todo mundo defende. Toma menos gol, mas ataca pouco.' },
};

export const ORDEM_TATICAS = ['normal', 'meio', 'laterais', 'pressao', 'tudo', 'retranca'];
