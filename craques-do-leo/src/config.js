// Nomes e cores que aparecem primeiro na tela "Quem vai jogar?".
// No jogo dá para trocar os nomes e as cores; a última escolha fica guardada no navegador.
export const TIMES = [
  { nome: 'Léo', cor: 0xe53935 }, // vermelho
  { nome: 'Papai', cor: 0x1e88e5 }, // azul
];

export const TAMANHO_MAXIMO_NOME = 12;

// 32 cores em 8 famílias. Se um jogador escolhe uma cor de uma família,
// o outro não pode escolher nenhuma cor da mesma família (para não confundir no campo).
export const FAMILIAS_DE_CORES = [
  { nome: 'Vermelho', cores: [0xb71c1c, 0xe53935, 0xef5350, 0xff8a80] },
  { nome: 'Laranja', cores: [0xe65100, 0xfb8c00, 0xffa726, 0xffcc80] },
  { nome: 'Amarelo', cores: [0xf9a825, 0xfdd835, 0xffee58, 0xfff59d] },
  { nome: 'Verde', cores: [0x1b5e20, 0x43a047, 0x66bb6a, 0xb2ff59] },
  { nome: 'Azul', cores: [0x0d47a1, 0x1e88e5, 0x29b6f6, 0x80deea] },
  { nome: 'Roxo', cores: [0x4a148c, 0x7e57c2, 0x9575cd, 0xce93d8] },
  { nome: 'Rosa', cores: [0xad1457, 0xec407a, 0xf06292, 0xf8bbd0] },
  { nome: 'Preto, marrom e cinza', cores: [0x212121, 0x5d4037, 0x757575, 0xe0e0e0] },
];

export const familiaDaCor = (cor) => FAMILIAS_DE_CORES.findIndex((f) => f.cores.includes(cor));
