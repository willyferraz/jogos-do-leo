// Base de jogadores do jogo.
// Clubes da temporada 2025/26. As notas de "forca" são estimativas nossas (de 0 a 100),
// pensadas para o jogo ficar equilibrado. Podem mudar as notas e adicionar jogadores!
//
// Posições: GOL goleiro, ZAG zagueiro, LD lateral direito, LE lateral esquerdo,
// VOL volante, MC meio-campo, MEI meia, PD ponta direita, PE ponta esquerda, ATA atacante.

export const JOGADORES = [
  // Goleiros
  { id: 1, nome: 'Thibaut Courtois', curto: 'Courtois', clube: 'Real Madrid', pos: 'GOL', forca: 89 },
  { id: 2, nome: 'Alisson Becker', curto: 'Alisson', clube: 'Liverpool', pos: 'GOL', forca: 88 },
  { id: 3, nome: 'Gianluigi Donnarumma', curto: 'Donnarumma', clube: 'Manchester City', pos: 'GOL', forca: 88 },
  { id: 4, nome: 'Jan Oblak', curto: 'Oblak', clube: 'Atlético de Madrid', pos: 'GOL', forca: 86 },
  { id: 5, nome: 'David Raya', curto: 'Raya', clube: 'Arsenal', pos: 'GOL', forca: 86 },
  { id: 6, nome: 'Manuel Neuer', curto: 'Neuer', clube: 'Bayern de Munique', pos: 'GOL', forca: 84 },

  // Zagueiros
  { id: 7, nome: 'Virgil van Dijk', curto: 'Van Dijk', clube: 'Liverpool', pos: 'ZAG', forca: 89 },
  { id: 8, nome: 'William Saliba', curto: 'Saliba', clube: 'Arsenal', pos: 'ZAG', forca: 88 },
  { id: 9, nome: 'Gabriel Magalhães', curto: 'Gabriel', clube: 'Arsenal', pos: 'ZAG', forca: 87 },
  { id: 10, nome: 'Rúben Dias', curto: 'Rúben Dias', clube: 'Manchester City', pos: 'ZAG', forca: 86 },
  { id: 11, nome: 'Alessandro Bastoni', curto: 'Bastoni', clube: 'Inter de Milão', pos: 'ZAG', forca: 86 },
  { id: 12, nome: 'Marquinhos', curto: 'Marquinhos', clube: 'PSG', pos: 'ZAG', forca: 85 },
  { id: 13, nome: 'Antonio Rüdiger', curto: 'Rüdiger', clube: 'Real Madrid', pos: 'ZAG', forca: 85 },
  { id: 14, nome: 'Pau Cubarsí', curto: 'Cubarsí', clube: 'Barcelona', pos: 'ZAG', forca: 84 },

  // Laterais
  { id: 15, nome: 'Achraf Hakimi', curto: 'Hakimi', clube: 'PSG', pos: 'LD', forca: 88 },
  { id: 16, nome: 'Trent Alexander-Arnold', curto: 'Trent', clube: 'Real Madrid', pos: 'LD', forca: 86 },
  { id: 17, nome: 'Jules Koundé', curto: 'Koundé', clube: 'Barcelona', pos: 'LD', forca: 85 },
  { id: 18, nome: 'Nuno Mendes', curto: 'Nuno Mendes', clube: 'PSG', pos: 'LE', forca: 87 },
  { id: 19, nome: 'Alphonso Davies', curto: 'Davies', clube: 'Bayern de Munique', pos: 'LE', forca: 84 },
  { id: 20, nome: 'Marc Cucurella', curto: 'Cucurella', clube: 'Chelsea', pos: 'LE', forca: 84 },

  // Volantes
  { id: 21, nome: 'Rodri', curto: 'Rodri', clube: 'Manchester City', pos: 'VOL', forca: 89 },
  { id: 22, nome: 'Declan Rice', curto: 'Rice', clube: 'Arsenal', pos: 'VOL', forca: 88 },
  { id: 23, nome: 'Joshua Kimmich', curto: 'Kimmich', clube: 'Bayern de Munique', pos: 'VOL', forca: 87 },
  { id: 24, nome: 'Bruno Guimarães', curto: 'Bruno G.', clube: 'Newcastle', pos: 'VOL', forca: 85 },

  // Meio-campistas
  { id: 25, nome: 'Pedri', curto: 'Pedri', clube: 'Barcelona', pos: 'MC', forca: 90 },
  { id: 26, nome: 'Vitinha', curto: 'Vitinha', clube: 'PSG', pos: 'MC', forca: 89 },
  { id: 27, nome: 'Federico Valverde', curto: 'Valverde', clube: 'Real Madrid', pos: 'MC', forca: 88 },
  { id: 28, nome: 'João Neves', curto: 'João Neves', clube: 'PSG', pos: 'MC', forca: 87 },
  { id: 29, nome: 'Frenkie de Jong', curto: 'De Jong', clube: 'Barcelona', pos: 'MC', forca: 85 },

  // Meias
  { id: 30, nome: 'Jude Bellingham', curto: 'Bellingham', clube: 'Real Madrid', pos: 'MEI', forca: 89 },
  { id: 31, nome: 'Jamal Musiala', curto: 'Musiala', clube: 'Bayern de Munique', pos: 'MEI', forca: 88 },
  { id: 32, nome: 'Florian Wirtz', curto: 'Wirtz', clube: 'Liverpool', pos: 'MEI', forca: 87 },
  { id: 33, nome: 'Cole Palmer', curto: 'Palmer', clube: 'Chelsea', pos: 'MEI', forca: 87 },
  { id: 34, nome: 'Martin Ødegaard', curto: 'Ødegaard', clube: 'Arsenal', pos: 'MEI', forca: 86 },
  { id: 35, nome: 'Bruno Fernandes', curto: 'Bruno F.', clube: 'Manchester United', pos: 'MEI', forca: 86 },

  // Pontas
  { id: 36, nome: 'Lamine Yamal', curto: 'Yamal', clube: 'Barcelona', pos: 'PD', forca: 91 },
  { id: 37, nome: 'Mohamed Salah', curto: 'Salah', clube: 'Liverpool', pos: 'PD', forca: 89 },
  { id: 38, nome: 'Bukayo Saka', curto: 'Saka', clube: 'Arsenal', pos: 'PD', forca: 88 },
  { id: 39, nome: 'Michael Olise', curto: 'Olise', clube: 'Bayern de Munique', pos: 'PD', forca: 88 },
  { id: 40, nome: 'Vinícius Júnior', curto: 'Vini Jr.', clube: 'Real Madrid', pos: 'PE', forca: 90 },
  { id: 41, nome: 'Raphinha', curto: 'Raphinha', clube: 'Barcelona', pos: 'PE', forca: 89 },
  { id: 42, nome: 'Khvicha Kvaratskhelia', curto: 'Kvara', clube: 'PSG', pos: 'PE', forca: 88 },
  { id: 43, nome: 'Rafael Leão', curto: 'Leão', clube: 'Milan', pos: 'PE', forca: 85 },

  // Atacantes
  { id: 44, nome: 'Kylian Mbappé', curto: 'Mbappé', clube: 'Real Madrid', pos: 'ATA', forca: 92 },
  { id: 45, nome: 'Erling Haaland', curto: 'Haaland', clube: 'Manchester City', pos: 'ATA', forca: 91 },
  { id: 46, nome: 'Harry Kane', curto: 'Kane', clube: 'Bayern de Munique', pos: 'ATA', forca: 90 },
  { id: 47, nome: 'Ousmane Dembélé', curto: 'Dembélé', clube: 'PSG', pos: 'ATA', forca: 90 },
  { id: 48, nome: 'Lautaro Martínez', curto: 'Lautaro', clube: 'Inter de Milão', pos: 'ATA', forca: 87 },
  { id: 49, nome: 'Robert Lewandowski', curto: 'Lewandowski', clube: 'Barcelona', pos: 'ATA', forca: 86 },
  { id: 50, nome: 'Alexander Isak', curto: 'Isak', clube: 'Liverpool', pos: 'ATA', forca: 86 },
];

export const JOGADOR_POR_ID = Object.fromEntries(JOGADORES.map((j) => [j.id, j]));
