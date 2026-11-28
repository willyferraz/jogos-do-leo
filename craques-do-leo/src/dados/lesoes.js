// Contusões: quem tem histórico de muitas lesões se machuca mais durante a partida.
//
// O histórico foi levantado nas biografias dos jogadores na Wikipédia em inglês (quantas vezes
// o texto da carreira fala de lesão, cirurgia, ruptura, fratura etc., por ano de carreira)
// e conferido com as lesões mais conhecidas de cada um (rupturas de ligamento, lesões musculares
// que voltam sempre). Quem não está em nenhuma das listas tem histórico normal.

// Histórico de muitas lesões: se machuca bem mais.
const ALTO = [
  1, // Courtois
  20, // Militão
  22, // Konaté
  26, // Alexander-Arnold
  29, // Reece James
  30, // Carvajal
  33, // Nuno Mendes
  34, // Davies
  40, // Calafiori
  51, // Pedri
  56, // De Jong
  60, // Gavi
  62, // Musiala
  70, // Dani Olmo
  79, // Pulisic
  88, // Doku
  93, // Dembélé
  96, // Isak
  101, // Ter Stegen
  112, // Cuti Romero
  114, // Araújo
  116, // Van de Ven
  118, // Lisandro
  120, // Timber
  135, // Mendy
  136, // Udogie
  137, // Lucas Hernández
  139, // Guerreiro
  141, // Shaw
  156, // De Bruyne
  160, // Camavinga
  168, // Neymar
  171, // Dybala
  172, // Maddison
  176, // Nkunku
  183, // Pedro Neto
  184, // Gnabry
  196, // Coman
  198, // Adeyemi
  199, // Di María
  200, // Chiesa
  202, // Osimhen
];

// Quase nunca se machuca.
const BAIXO = [
  3, // Donnarumma
  4, // Oblak
  5, // Raya
  7, // Kobel
  9, // Sommer
  11, // Van Dijk
  13, // Gabriel Magalhães
  15, // Bastoni
  17, // Marquinhos
  19, // Cubarsí
  25, // Hakimi
  27, // Koundé
  32, // Dalot
  35, // Cucurella
  36, // Dimarco
  37, // Grimaldo
  39, // Kerkez
  42, // Rice
  43, // Kimmich
  44, // Caicedo
  45, // Mac Allister
  46, // Bruno Guimarães
  47, // Zubimendi
  49, // Gravenberch
  50, // Casemiro
  52, // Vitinha
  53, // Valverde
  54, // João Neves
  55, // Barella
  57, // Enzo Fernández
  58, // Bernardo Silva
  72, // Salah
  76, // Rodrygo
  77, // Mbeumo
  78, // Cherki
  83, // Kvaratskhelia
  87, // Gakpo
  94, // Lautaro
  95, // Lewandowski
  97, // Julián Álvarez
  98, // Cristiano Ronaldo
  102, // Dibu Martínez
  103, // Ederson
  104, // Diogo Costa
  106, // Pickford
  107, // Svilar
  108, // Vicario
  109, // Chevalier
  110, // Robert Sánchez
  111, // Verbruggen
  113, // Tah
  115, // Guéhi
  117, // Pacho
  119, // Porro
  121, // Cancelo
  122, // Di Lorenzo
  124, // Ben White
  125, // Walker
  126, // Daniel Muñoz
  128, // Molina
  129, // Ryerson
  133, // Robertson
  134, // Carreras
  138, // Lewis-Skelly
  140, // Mittelstädt
  142, // Maatsen
  144, // Mitchell
  146, // Tonali
  147, // Lobotka
  148, // Xhaka
  149, // Palhinha
  152, // Elliot Anderson
  153, // Koné
  157, // McTominay
  159, // Modrić
  162, // Gündoğan
  163, // Anguissa
  166, // Merino
  167, // Griezmann
  173, // Rogers
  174, // Paquetá
  175, // Nico Paz
  177, // Arrascaeta
  180, // Bowen
  185, // Savinho
  186, // Estêvão
  188, // Bakayoko
  189, // Barcola
  190, // Yıldız
  191, // Lookman
  192, // Son
  193, // Cunha
  197, // Semenyo
  203, // Gyökeres
  205, // Thuram
  206, // Watkins
  207, // Šeško
  208, // João Pedro
  209, // Sørloth
];

export const HISTORICO_LESAO = Object.fromEntries([...ALTO.map((id) => [id, 'alto']), ...BAIXO.map((id) => [id, 'baixo'])]);
export const historicoLesao = (jogador) => HISTORICO_LESAO[jogador.id] ?? jogador.lesao ?? 'medio';

// Quanto o histórico multiplica a chance de se machucar.
export const PROPENSAO = { alto: 2.4, medio: 1, baixo: 0.45 };

// Chance de um jogador "normal" se machucar num minuto de jogo (descansado).
// Dá mais ou menos uma contusão a cada 2 ou 3 partidas, somando os dois times.
export const CHANCE_POR_MINUTO = 1.6e-4;

// Goleiro corre menos e se machuca menos.
const FATOR_GOLEIRO = 0.5;

export function chanceDeContusao(jogador) {
  return CHANCE_POR_MINUTO * PROPENSAO[historicoLesao(jogador)] * (jogador.pos === 'GOL' ? FATOR_GOLEIRO : 1);
}
