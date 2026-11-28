// Base de jogadores do jogo (100 craques).
// Clubes da temporada 2025/26. As notas de "forca" são estimativas nossas (de 0 a 100),
// pensadas para o jogo ficar equilibrado. Podem mudar as notas e adicionar jogadores!
// pais: código da seleção (BRA, ARG, ESP...), usado no entrosamento e nas rivalidades.
// temperamento: o que o jogador mais gosta de ouvir do treinador (incentivo, orientacao ou bronca).
// foto: true quando existe public/assets/jogadores/<id>.png (créditos em CREDITOS_FOTOS.md).
//
// Posições: GOL goleiro, ZAG zagueiro, LD lateral direito, LE lateral esquerdo,
// VOL volante, MC meio-campo, MEI meia, PD ponta direita, PE ponta esquerda, ATA atacante.

export const JOGADORES = [
  // Goleiros
  { id: 1, nome: 'Thibaut Courtois', curto: 'Courtois', clube: 'Real Madrid', pais: 'BEL', pos: 'GOL', forca: 89, temperamento: 'orientacao', foto: true },
  { id: 2, nome: 'Alisson Becker', curto: 'Alisson', clube: 'Liverpool', pais: 'BRA', pos: 'GOL', forca: 88, temperamento: 'bronca', foto: true },
  { id: 3, nome: 'Gianluigi Donnarumma', curto: 'Donnarumma', clube: 'Manchester City', pais: 'ITA', pos: 'GOL', forca: 88, temperamento: 'incentivo', foto: true },
  { id: 4, nome: 'Jan Oblak', curto: 'Oblak', clube: 'Atlético de Madrid', pais: 'SVN', pos: 'GOL', forca: 86, temperamento: 'orientacao', foto: true },
  { id: 5, nome: 'David Raya', curto: 'Raya', clube: 'Arsenal', pais: 'ESP', pos: 'GOL', forca: 86, temperamento: 'bronca', foto: true },
  { id: 6, nome: 'Mike Maignan', curto: 'Maignan', clube: 'Milan', pais: 'FRA', pos: 'GOL', forca: 86, temperamento: 'incentivo', foto: true },
  { id: 7, nome: 'Gregor Kobel', curto: 'Kobel', clube: 'Borussia Dortmund', pais: 'SUI', pos: 'GOL', forca: 85, temperamento: 'orientacao', foto: true },
  { id: 8, nome: 'Manuel Neuer', curto: 'Neuer', clube: 'Bayern de Munique', pais: 'GER', pos: 'GOL', forca: 84, temperamento: 'bronca', foto: true },
  { id: 9, nome: 'Yann Sommer', curto: 'Sommer', clube: 'Inter de Milão', pais: 'SUI', pos: 'GOL', forca: 84, temperamento: 'incentivo', foto: true },
  { id: 10, nome: 'Joan García', curto: 'Joan García', clube: 'Barcelona', pais: 'ESP', pos: 'GOL', forca: 83, temperamento: 'orientacao', foto: false },

  // Zagueiros
  { id: 11, nome: 'Virgil van Dijk', curto: 'Van Dijk', clube: 'Liverpool', pais: 'NED', pos: 'ZAG', forca: 89, temperamento: 'bronca', foto: true },
  { id: 12, nome: 'William Saliba', curto: 'Saliba', clube: 'Arsenal', pais: 'FRA', pos: 'ZAG', forca: 88, temperamento: 'incentivo', foto: true },
  { id: 13, nome: 'Gabriel Magalhães', curto: 'Gabriel Magalhães', clube: 'Arsenal', pais: 'BRA', pos: 'ZAG', forca: 87, temperamento: 'orientacao', foto: true },
  { id: 14, nome: 'Rúben Dias', curto: 'Rúben Dias', clube: 'Manchester City', pais: 'POR', pos: 'ZAG', forca: 86, temperamento: 'bronca', foto: true },
  { id: 15, nome: 'Alessandro Bastoni', curto: 'Bastoni', clube: 'Inter de Milão', pais: 'ITA', pos: 'ZAG', forca: 86, temperamento: 'incentivo', foto: true },
  { id: 16, nome: 'Joško Gvardiol', curto: 'Gvardiol', clube: 'Manchester City', pais: 'CRO', pos: 'ZAG', forca: 85, temperamento: 'orientacao', foto: true },
  { id: 17, nome: 'Marquinhos', curto: 'Marquinhos', clube: 'PSG', pais: 'BRA', pos: 'ZAG', forca: 85, temperamento: 'bronca', foto: false },
  { id: 18, nome: 'Antonio Rüdiger', curto: 'Rüdiger', clube: 'Real Madrid', pais: 'GER', pos: 'ZAG', forca: 85, temperamento: 'incentivo', foto: true },
  { id: 19, nome: 'Pau Cubarsí', curto: 'Cubarsí', clube: 'Barcelona', pais: 'ESP', pos: 'ZAG', forca: 84, temperamento: 'orientacao', foto: true },
  { id: 20, nome: 'Éder Militão', curto: 'Militão', clube: 'Real Madrid', pais: 'BRA', pos: 'ZAG', forca: 84, temperamento: 'bronca', foto: true },
  { id: 21, nome: 'Dayot Upamecano', curto: 'Upamecano', clube: 'Bayern de Munique', pais: 'FRA', pos: 'ZAG', forca: 84, temperamento: 'incentivo', foto: true },
  { id: 22, nome: 'Ibrahima Konaté', curto: 'Konaté', clube: 'Liverpool', pais: 'FRA', pos: 'ZAG', forca: 84, temperamento: 'orientacao', foto: true },
  { id: 23, nome: 'Dean Huijsen', curto: 'Huijsen', clube: 'Real Madrid', pais: 'ESP', pos: 'ZAG', forca: 83, temperamento: 'bronca', foto: true },
  { id: 24, nome: 'Nico Schlotterbeck', curto: 'Schlotterbeck', clube: 'Borussia Dortmund', pais: 'GER', pos: 'ZAG', forca: 83, temperamento: 'incentivo', foto: true },

  // Laterais direitos
  { id: 25, nome: 'Achraf Hakimi', curto: 'Hakimi', clube: 'PSG', pais: 'MAR', pos: 'LD', forca: 88, temperamento: 'orientacao', foto: true },
  { id: 26, nome: 'Trent Alexander-Arnold', curto: 'Alexander-Arnold', clube: 'Real Madrid', pais: 'ENG', pos: 'LD', forca: 86, temperamento: 'bronca', foto: true },
  { id: 27, nome: 'Jules Koundé', curto: 'Koundé', clube: 'Barcelona', pais: 'FRA', pos: 'LD', forca: 85, temperamento: 'incentivo', foto: true },
  { id: 28, nome: 'Jeremie Frimpong', curto: 'Frimpong', clube: 'Liverpool', pais: 'NED', pos: 'LD', forca: 84, temperamento: 'orientacao', foto: true },
  { id: 29, nome: 'Reece James', curto: 'Reece James', clube: 'Chelsea', pais: 'ENG', pos: 'LD', forca: 84, temperamento: 'bronca', foto: true },
  { id: 30, nome: 'Dani Carvajal', curto: 'Carvajal', clube: 'Real Madrid', pais: 'ESP', pos: 'LD', forca: 84, temperamento: 'incentivo', foto: true },
  { id: 31, nome: 'Denzel Dumfries', curto: 'Dumfries', clube: 'Inter de Milão', pais: 'NED', pos: 'LD', forca: 83, temperamento: 'orientacao', foto: true },
  { id: 32, nome: 'Diogo Dalot', curto: 'Dalot', clube: 'Manchester United', pais: 'POR', pos: 'LD', forca: 82, temperamento: 'bronca', foto: true },

  // Laterais esquerdos
  { id: 33, nome: 'Nuno Mendes', curto: 'Nuno Mendes', clube: 'PSG', pais: 'POR', pos: 'LE', forca: 87, temperamento: 'incentivo', foto: true },
  { id: 34, nome: 'Alphonso Davies', curto: 'Davies', clube: 'Bayern de Munique', pais: 'CAN', pos: 'LE', forca: 84, temperamento: 'orientacao', foto: true },
  { id: 35, nome: 'Marc Cucurella', curto: 'Cucurella', clube: 'Chelsea', pais: 'ESP', pos: 'LE', forca: 84, temperamento: 'bronca', foto: true },
  { id: 36, nome: 'Federico Dimarco', curto: 'Dimarco', clube: 'Inter de Milão', pais: 'ITA', pos: 'LE', forca: 84, temperamento: 'incentivo', foto: true },
  { id: 37, nome: 'Alejandro Grimaldo', curto: 'Grimaldo', clube: 'Bayer Leverkusen', pais: 'ESP', pos: 'LE', forca: 84, temperamento: 'orientacao', foto: true },
  { id: 38, nome: 'Alejandro Balde', curto: 'Balde', clube: 'Barcelona', pais: 'ESP', pos: 'LE', forca: 82, temperamento: 'bronca', foto: true },
  { id: 39, nome: 'Milos Kerkez', curto: 'Kerkez', clube: 'Liverpool', pais: 'HUN', pos: 'LE', forca: 82, temperamento: 'incentivo', foto: true },
  { id: 40, nome: 'Riccardo Calafiori', curto: 'Calafiori', clube: 'Arsenal', pais: 'ITA', pos: 'LE', forca: 82, temperamento: 'orientacao', foto: true },

  // Volantes
  { id: 41, nome: 'Rodri', curto: 'Rodri', clube: 'Manchester City', pais: 'ESP', pos: 'VOL', forca: 89, temperamento: 'bronca', foto: true },
  { id: 42, nome: 'Declan Rice', curto: 'Rice', clube: 'Arsenal', pais: 'ENG', pos: 'VOL', forca: 88, temperamento: 'incentivo', foto: true },
  { id: 43, nome: 'Joshua Kimmich', curto: 'Kimmich', clube: 'Bayern de Munique', pais: 'GER', pos: 'VOL', forca: 87, temperamento: 'orientacao', foto: true },
  { id: 44, nome: 'Moisés Caicedo', curto: 'Caicedo', clube: 'Chelsea', pais: 'ECU', pos: 'VOL', forca: 86, temperamento: 'bronca', foto: true },
  { id: 45, nome: 'Alexis Mac Allister', curto: 'Mac Allister', clube: 'Liverpool', pais: 'ARG', pos: 'VOL', forca: 86, temperamento: 'incentivo', foto: true },
  { id: 46, nome: 'Bruno Guimarães', curto: 'Bruno Guimarães', clube: 'Arsenal', pais: 'BRA', pos: 'VOL', forca: 85, temperamento: 'orientacao', foto: true },
  { id: 47, nome: 'Martín Zubimendi', curto: 'Zubimendi', clube: 'Arsenal', pais: 'ESP', pos: 'VOL', forca: 85, temperamento: 'bronca', foto: true },
  { id: 48, nome: 'Aurélien Tchouaméni', curto: 'Tchouaméni', clube: 'Real Madrid', pais: 'FRA', pos: 'VOL', forca: 85, temperamento: 'incentivo', foto: true },
  { id: 49, nome: 'Ryan Gravenberch', curto: 'Gravenberch', clube: 'Liverpool', pais: 'NED', pos: 'VOL', forca: 85, temperamento: 'orientacao', foto: true },
  { id: 50, nome: 'Casemiro', curto: 'Casemiro', clube: 'Manchester United', pais: 'BRA', pos: 'VOL', forca: 82, temperamento: 'bronca', foto: true },

  // Meio-campistas
  { id: 51, nome: 'Pedri', curto: 'Pedri', clube: 'Barcelona', pais: 'ESP', pos: 'MC', forca: 90, temperamento: 'incentivo', foto: true },
  { id: 52, nome: 'Vitinha', curto: 'Vitinha', clube: 'PSG', pais: 'POR', pos: 'MC', forca: 89, temperamento: 'orientacao', foto: true },
  { id: 53, nome: 'Federico Valverde', curto: 'Valverde', clube: 'Real Madrid', pais: 'URU', pos: 'MC', forca: 88, temperamento: 'bronca', foto: true },
  { id: 54, nome: 'João Neves', curto: 'João Neves', clube: 'PSG', pais: 'POR', pos: 'MC', forca: 87, temperamento: 'incentivo', foto: true },
  { id: 55, nome: 'Nicolò Barella', curto: 'Barella', clube: 'Inter de Milão', pais: 'ITA', pos: 'MC', forca: 86, temperamento: 'orientacao', foto: false },
  { id: 56, nome: 'Frenkie de Jong', curto: 'De Jong', clube: 'Barcelona', pais: 'NED', pos: 'MC', forca: 85, temperamento: 'bronca', foto: false },
  { id: 57, nome: 'Enzo Fernández', curto: 'Enzo Fernández', clube: 'Chelsea', pais: 'ARG', pos: 'MC', forca: 85, temperamento: 'incentivo', foto: false },
  { id: 58, nome: 'Bernardo Silva', curto: 'Bernardo Silva', clube: 'Manchester City', pais: 'POR', pos: 'MC', forca: 85, temperamento: 'orientacao', foto: false },
  { id: 59, nome: 'Fabián Ruiz', curto: 'Fabián Ruiz', clube: 'PSG', pais: 'ESP', pos: 'MC', forca: 84, temperamento: 'bronca', foto: false },
  { id: 60, nome: 'Gavi', curto: 'Gavi', clube: 'Barcelona', pais: 'ESP', pos: 'MC', forca: 84, temperamento: 'incentivo', foto: false },

  // Meias
  { id: 61, nome: 'Jude Bellingham', curto: 'Bellingham', clube: 'Real Madrid', pais: 'ENG', pos: 'MEI', forca: 89, temperamento: 'orientacao', foto: false },
  { id: 62, nome: 'Jamal Musiala', curto: 'Musiala', clube: 'Bayern de Munique', pais: 'GER', pos: 'MEI', forca: 88, temperamento: 'bronca', foto: false },
  { id: 63, nome: 'Lionel Messi', curto: 'Messi', clube: 'Inter Miami', pais: 'ARG', pos: 'MEI', forca: 87, temperamento: 'incentivo', foto: false },
  { id: 64, nome: 'Florian Wirtz', curto: 'Wirtz', clube: 'Liverpool', pais: 'GER', pos: 'MEI', forca: 87, temperamento: 'orientacao', foto: false },
  { id: 65, nome: 'Cole Palmer', curto: 'Palmer', clube: 'Chelsea', pais: 'ENG', pos: 'MEI', forca: 87, temperamento: 'bronca', foto: false },
  { id: 66, nome: 'Martin Ødegaard', curto: 'Ødegaard', clube: 'Arsenal', pais: 'NOR', pos: 'MEI', forca: 86, temperamento: 'incentivo', foto: false },
  { id: 67, nome: 'Bruno Fernandes', curto: 'Bruno Fernandes', clube: 'Manchester United', pais: 'POR', pos: 'MEI', forca: 86, temperamento: 'orientacao', foto: false },
  { id: 68, nome: 'Phil Foden', curto: 'Foden', clube: 'Manchester City', pais: 'ENG', pos: 'MEI', forca: 85, temperamento: 'bronca', foto: false },
  { id: 69, nome: 'Arda Güler', curto: 'Arda Güler', clube: 'Real Madrid', pais: 'TUR', pos: 'MEI', forca: 84, temperamento: 'incentivo', foto: false },
  { id: 70, nome: 'Dani Olmo', curto: 'Dani Olmo', clube: 'Barcelona', pais: 'ESP', pos: 'MEI', forca: 84, temperamento: 'orientacao', foto: false },

  // Pontas direitas
  { id: 71, nome: 'Lamine Yamal', curto: 'Lamine Yamal', clube: 'Barcelona', pais: 'ESP', pos: 'PD', forca: 91, temperamento: 'bronca', foto: false },
  { id: 72, nome: 'Mohamed Salah', curto: 'Salah', clube: 'Liverpool', pais: 'EGY', pos: 'PD', forca: 89, temperamento: 'incentivo', foto: false },
  { id: 73, nome: 'Bukayo Saka', curto: 'Saka', clube: 'Arsenal', pais: 'ENG', pos: 'PD', forca: 88, temperamento: 'orientacao', foto: false },
  { id: 74, nome: 'Michael Olise', curto: 'Olise', clube: 'Bayern de Munique', pais: 'FRA', pos: 'PD', forca: 88, temperamento: 'bronca', foto: false },
  { id: 75, nome: 'Désiré Doué', curto: 'Doué', clube: 'PSG', pais: 'FRA', pos: 'PD', forca: 85, temperamento: 'incentivo', foto: false },
  { id: 76, nome: 'Rodrygo', curto: 'Rodrygo', clube: 'Real Madrid', pais: 'BRA', pos: 'PD', forca: 84, temperamento: 'orientacao', foto: false },
  { id: 77, nome: 'Bryan Mbeumo', curto: 'Mbeumo', clube: 'Manchester United', pais: 'CMR', pos: 'PD', forca: 84, temperamento: 'bronca', foto: false },
  { id: 78, nome: 'Rayan Cherki', curto: 'Cherki', clube: 'Manchester City', pais: 'FRA', pos: 'PD', forca: 84, temperamento: 'incentivo', foto: false },
  { id: 79, nome: 'Christian Pulisic', curto: 'Pulisic', clube: 'Milan', pais: 'USA', pos: 'PD', forca: 83, temperamento: 'orientacao', foto: false },
  { id: 80, nome: 'Brahim Díaz', curto: 'Brahim Díaz', clube: 'Real Madrid', pais: 'MAR', pos: 'PD', forca: 82, temperamento: 'bronca', foto: false },

  // Pontas esquerdas
  { id: 81, nome: 'Vinícius Júnior', curto: 'Vinícius Jr.', clube: 'Real Madrid', pais: 'BRA', pos: 'PE', forca: 90, temperamento: 'incentivo', foto: false },
  { id: 82, nome: 'Raphinha', curto: 'Raphinha', clube: 'Barcelona', pais: 'BRA', pos: 'PE', forca: 89, temperamento: 'orientacao', foto: false },
  { id: 83, nome: 'Khvicha Kvaratskhelia', curto: 'Kvaratskhelia', clube: 'PSG', pais: 'GEO', pos: 'PE', forca: 88, temperamento: 'bronca', foto: false },
  { id: 84, nome: 'Luis Díaz', curto: 'Luis Díaz', clube: 'Bayern de Munique', pais: 'COL', pos: 'PE', forca: 85, temperamento: 'incentivo', foto: false },
  { id: 85, nome: 'Rafael Leão', curto: 'Rafael Leão', clube: 'Milan', pais: 'POR', pos: 'PE', forca: 85, temperamento: 'orientacao', foto: false },
  { id: 86, nome: 'Nico Williams', curto: 'Nico Williams', clube: 'Athletic Bilbao', pais: 'ESP', pos: 'PE', forca: 85, temperamento: 'bronca', foto: false },
  { id: 87, nome: 'Cody Gakpo', curto: 'Gakpo', clube: 'Liverpool', pais: 'NED', pos: 'PE', forca: 84, temperamento: 'incentivo', foto: false },
  { id: 88, nome: 'Jérémy Doku', curto: 'Doku', clube: 'Manchester City', pais: 'BEL', pos: 'PE', forca: 83, temperamento: 'orientacao', foto: false },
  { id: 89, nome: 'Gabriel Martinelli', curto: 'Martinelli', clube: 'Arsenal', pais: 'BRA', pos: 'PE', forca: 83, temperamento: 'bronca', foto: false },

  // Atacantes
  { id: 90, nome: 'Kylian Mbappé', curto: 'Mbappé', clube: 'Real Madrid', pais: 'FRA', pos: 'ATA', forca: 92, temperamento: 'incentivo', foto: false },
  { id: 91, nome: 'Erling Haaland', curto: 'Haaland', clube: 'Manchester City', pais: 'NOR', pos: 'ATA', forca: 91, temperamento: 'orientacao', foto: false },
  { id: 92, nome: 'Harry Kane', curto: 'Kane', clube: 'Bayern de Munique', pais: 'ENG', pos: 'ATA', forca: 90, temperamento: 'bronca', foto: false },
  { id: 93, nome: 'Ousmane Dembélé', curto: 'Dembélé', clube: 'PSG', pais: 'FRA', pos: 'ATA', forca: 90, temperamento: 'incentivo', foto: false },
  { id: 94, nome: 'Lautaro Martínez', curto: 'Lautaro', clube: 'Inter de Milão', pais: 'ARG', pos: 'ATA', forca: 87, temperamento: 'orientacao', foto: false },
  { id: 95, nome: 'Robert Lewandowski', curto: 'Lewandowski', clube: 'Barcelona', pais: 'POL', pos: 'ATA', forca: 86, temperamento: 'bronca', foto: false },
  { id: 96, nome: 'Alexander Isak', curto: 'Isak', clube: 'Liverpool', pais: 'SWE', pos: 'ATA', forca: 86, temperamento: 'incentivo', foto: false },
  { id: 97, nome: 'Julián Álvarez', curto: 'Julián Álvarez', clube: 'Atlético de Madrid', pais: 'ARG', pos: 'ATA', forca: 86, temperamento: 'orientacao', foto: false },
  { id: 98, nome: 'Cristiano Ronaldo', curto: 'Cristiano Ronaldo', clube: 'Al-Nassr', pais: 'POR', pos: 'ATA', forca: 85, temperamento: 'bronca', foto: false },
  { id: 99, nome: 'Serhou Guirassy', curto: 'Guirassy', clube: 'Borussia Dortmund', pais: 'GUI', pos: 'ATA', forca: 84, temperamento: 'incentivo', foto: false },
  { id: 100, nome: 'Ferran Torres', curto: 'Ferran Torres', clube: 'Barcelona', pais: 'ESP', pos: 'ATA', forca: 82, temperamento: 'orientacao', foto: false },
];

export const JOGADOR_POR_ID = Object.fromEntries(JOGADORES.map((j) => [j.id, j]));
