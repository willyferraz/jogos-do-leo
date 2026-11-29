// Frases do motivo de cada craque estar animado ou desanimado no começo do jogo.
// Bobinhas e engraçadas, para crianças: nada que ofenda ninguém.
// Cada lista vira uma escolha aleatória (com o sorteio da partida, então o replay repete igual).

// Quando o craque fica animado por sorte (sem rivalidade).
export const ANIMADO_SORTE = [
  'Animado: recebeu um aumento!',
  'Animado: acordou inspirado',
  'Animado: comeu a lasanha da vovó no almoço',
  'Animado: o cachorro dele aprendeu a dar a pata',
  'Animado: ganhou chuteira nova e brilhante',
  'Animado: dormiu 10 horas seguidas',
  'Animado: achou dinheiro no bolso da bermuda',
  'Animado: o filho fez um desenho dele jogando',
  'Animado: ganhou no videogame do colega de quarto',
  'Animado: tomou um sorvete de três bolas',
  'Animado: a música preferida tocou no ônibus',
  'Animado: o cabelo ficou perfeito hoje',
  'Animado: viu um arco-íris a caminho do estádio',
  'Animado: é aniversário dele!',
  'Animado: a mãe veio assistir ao jogo',
  'Animado: fez gol de bicicleta no treino',
  'Animado: o time dele do bairro ganhou ontem',
  'Animado: encontrou a meia da sorte',
  'Animado: o técnico elogiou ele no treino',
  'Animado: ganhou um abraço de um torcedor mirim',
];

// Quando o craque fica desanimado por sorte (sem motivo de posição ou lesão).
export const DESANIMADO_SORTE = [
  'Desanimado: acordou sem vontade',
  'Desanimado: está com dor de barriga',
  'Desanimado: tropeçou num calango',
  'Desanimado: esqueceu a chuteira em casa',
  'Desanimado: pisou numa poça com meia nova',
  'Desanimado: o ônibus do time atrasou',
  'Desanimado: perdeu no par ou ímpar',
  'Desanimado: o cachorro comeu a caneleira dele',
  'Desanimado: o sorvete caiu no chão',
  'Desanimado: dormiu mal por causa de um pernilongo',
  'Desanimado: está com soluço desde cedo',
  'Desanimado: cortou o cabelo e não gostou',
  'Desanimado: perdeu a senha do celular',
  'Desanimado: levou bolada na cara no aquecimento',
  'Desanimado: comeu feijoada demais no almoço',
  'Desanimado: o time de videogame dele perdeu',
  'Desanimado: o pássaro fez cocô no ombro dele',
  'Desanimado: sentou num chiclete',
  'Desanimado: está com saudade de casa',
  'Desanimado: esqueceu a letra do hino',
];

// Motivos de rivalidade, com algumas versões para variar.
export const ANIMADO_CLASSICO = [
  (c) => `Animado para jogar contra o rival "${c}"`,
  (c) => `Treinou dobrado para enfrentar o "${c}"`,
  (c) => `Prometeu um gol à vovó contra o "${c}"`,
  (c) => `Nem dormiu de vontade de enfrentar o "${c}"`,
];
export const ANIMADO_SELECAO = [
  (p) => `Animado para jogar contra jogadores ${p}`,
  (p) => `Quer mostrar quem manda aos jogadores ${p}`,
  (p) => `Apostou um lanche com os amigos ${p}`,
];
export const ANIMADO_DUELO = [
  (n) => `Animado para o duelo com ${n}`,
  (n) => `Passou a semana vendo vídeos de ${n}`,
  (n) => `Quer ganhar o duelo com ${n} de qualquer jeito`,
];
export const ANIMADO_EX_CLUBE = [
  (c) => `Animado porque reencontra o ex-clube ${c}`,
  (c) => `Quer mostrar ao ${c} que ainda é craque`,
  (c) => `Vai matar a saudade dos amigos do ${c}`,
];

export const DESANIMADO_POSICAO = [
  'Desanimado por jogar fora da posição',
  'Desanimado: nem sabe direito onde fica nessa posição',
  'Desanimado: queria jogar no lugar de sempre',
];
export const DESANIMADO_GOL = [
  'Desanimado por jogar improvisado no gol',
  'Desanimado: as luvas de goleiro ficaram enormes',
  'Desanimado: nunca treinou de goleiro',
];
export const DESANIMADO_LESAO = [
  'Desanimado, com medo de se machucar de novo',
  'Desanimado: o joelho ainda está meio dolorido',
  'Desanimado: o médico mandou ir com calma',
];
