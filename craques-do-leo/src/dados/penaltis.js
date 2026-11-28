// Aproveitamento nos pênaltis (de 0 a 100: de cada 100 cobranças, quantas viram gol).
// Números aproximados da carreira de cada craque, arredondados, com base em estatísticas públicas
// (Transfermarkt, Opta). A média nas grandes ligas da Europa fica perto de 77%.
// Quem não está na lista usa a média da posição (atacantes batem melhor que zagueiros e goleiros).
export const APROVEITAMENTO_PENALTI = {
  26: 80, // Alexander-Arnold
  36: 80, // Dimarco
  37: 85, // Grimaldo
  43: 85, // Kimmich
  46: 80, // Bruno Guimarães
  61: 80, // Bellingham
  62: 75, // Musiala
  63: 77, // Messi
  64: 85, // Wirtz
  65: 95, // Palmer
  66: 80, // Ødegaard
  67: 89, // Bruno Fernandes
  68: 80, // Foden
  70: 85, // Dani Olmo
  71: 80, // Lamine Yamal
  72: 84, // Salah
  73: 85, // Saka
  74: 80, // Olise
  76: 75, // Rodrygo
  77: 85, // Mbeumo
  78: 85, // Cherki
  79: 85, // Pulisic
  81: 72, // Vinícius Jr.
  82: 82, // Raphinha
  83: 85, // Kvaratskhelia
  90: 86, // Mbappé
  91: 87, // Haaland
  92: 89, // Kane
  93: 75, // Dembélé
  94: 80, // Lautaro
  95: 88, // Lewandowski
  96: 90, // Isak
  97: 85, // Julián Álvarez
  98: 84, // Cristiano Ronaldo
  99: 87, // Guirassy
  100: 80, // Ferran Torres
};

const MEDIA_DA_POSICAO = { GOL: 60, ZAG: 70, LD: 72, LE: 72, VOL: 74, MC: 74, MEI: 76, PD: 76, PE: 76, ATA: 77 };

export function aproveitamentoPenalti(jogador) {
  return APROVEITAMENTO_PENALTI[jogador.id] ?? jogador.penalti ?? MEDIA_DA_POSICAO[jogador.pos] ?? 74;
}

// Chance de gol numa cobrança: o aproveitamento do batedor, um pouco menor contra goleiro muito bom.
export function chanceDeGolPenalti(jogador, forcaGoleiro) {
  const v = aproveitamentoPenalti(jogador) / 100 + (84 - forcaGoleiro) * 0.006;
  return Math.max(0.45, Math.min(0.97, v));
}
