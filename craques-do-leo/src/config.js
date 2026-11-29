// Nomes e cores que aparecem primeiro na tela "Quem vai jogar?".
// No jogo dá para trocar os nomes e as cores antes de cada partida.
export const TIMES = [
  { nome: 'Léo', cor: 0x80deea }, // azul bem claro
  { nome: 'Papai', cor: 0xfdd835 }, // amarelo médio
];

export const TAMANHO_MAXIMO_NOME = 12;

// 21 cores em 7 famílias. Se um jogador escolhe uma cor de uma família,
// o outro não pode escolher nenhuma cor da mesma família (para não confundir no campo).
// Curadoria: só cores com bom contraste contra o fundo azul-escuro do jogo (pelo menos 3,5:1).
// Saíram as escuras (preto, marrom, vinho, azul-marinho, roxo escuro) e os verdes,
// que se misturavam com a grama do campo.
export const FAMILIAS_DE_CORES = [
  { nome: 'Vermelho', cores: [0xe53935, 0xef5350, 0xff8a80] },
  { nome: 'Laranja', cores: [0xfb8c00, 0xffa726, 0xffcc80] },
  { nome: 'Amarelo', cores: [0xf9a825, 0xfdd835, 0xfff59d] },
  { nome: 'Azul', cores: [0x1e88e5, 0x29b6f6, 0x80deea] },
  { nome: 'Roxo', cores: [0x9575cd, 0xb388ff, 0xce93d8] },
  { nome: 'Rosa', cores: [0xec407a, 0xf06292, 0xf8bbd0] },
  { nome: 'Branco e cinza', cores: [0x90a4ae, 0xb0bec5, 0xe0e0e0] },
];

export const familiaDaCor = (cor) => FAMILIAS_DE_CORES.findIndex((f) => f.cores.includes(cor));

// Cor do anel do goleiro: amarelo, mas se o time já for amarelo, o goleiro usa preto (para se destacar).
export const corDoGoleiro = (corDoTime) => (familiaDaCor(corDoTime) === 2 ? 0x212121 : 0xffeb3b);
