// Por onde cada craque jogou: [clube, primeira temporada, última temporada].
// A temporada é marcada pelo ano em que começou (2023 = temporada 2023/24).
// Serve para o entrosamento: 2 temporadas completas juntos no mesmo clube = linha verde (+2); 1 temporada = linha amarela (+1).
// Empréstimos contam no clube onde o jogador estava jogando.
export const CARREIRAS = {
  1: [['Genk', 2009, 2010], ['Atlético de Madrid', 2011, 2013], ['Chelsea', 2014, 2017], ['Real Madrid', 2018, 2025]],
  2: [['Internacional', 2013, 2015], ['Roma', 2016, 2017], ['Liverpool', 2018, 2025]],
  3: [['Milan', 2015, 2020], ['PSG', 2021, 2024], ['Manchester City', 2025, 2025]],
  4: [['Benfica', 2010, 2013], ['Atlético de Madrid', 2014, 2025]],
  5: [['Blackburn', 2014, 2018], ['Brentford', 2019, 2022], ['Arsenal', 2023, 2025]],
  6: [['Lille', 2015, 2020], ['Milan', 2021, 2025]],
  7: [['Hoffenheim', 2016, 2017], ['Augsburg', 2018, 2018], ['Stuttgart', 2019, 2020], ['Borussia Dortmund', 2021, 2025]],
  8: [['Schalke', 2005, 2010], ['Bayern de Munique', 2011, 2025]],
  9: [['Basel', 2011, 2013], ['Borussia Mönchengladbach', 2014, 2022], ['Bayern de Munique', 2022, 2022], ['Inter de Milão', 2023, 2025]],
  10: [['Espanyol', 2021, 2024], ['Barcelona', 2025, 2025]],
  11: [['Groningen', 2011, 2012], ['Celtic', 2013, 2014], ['Southampton', 2015, 2017], ['Liverpool', 2017, 2025]],
  12: [['Saint-Étienne', 2018, 2019], ['Nice', 2020, 2020], ['Olympique de Marseille', 2021, 2021], ['Arsenal', 2022, 2025]],
  13: [['Avaí', 2016, 2016], ['Lille', 2017, 2019], ['Arsenal', 2020, 2025]],
  14: [['Benfica', 2017, 2019], ['Manchester City', 2020, 2025]],
  15: [['Atalanta', 2016, 2017], ['Parma', 2018, 2018], ['Inter de Milão', 2019, 2025]],
  16: [['Dinamo Zagreb', 2019, 2020], ['RB Leipzig', 2021, 2022], ['Manchester City', 2023, 2025]],
  17: [['Corinthians', 2012, 2012], ['Roma', 2012, 2012], ['PSG', 2013, 2025]],
  18: [['Stuttgart', 2012, 2014], ['Roma', 2015, 2016], ['Chelsea', 2017, 2021], ['Real Madrid', 2022, 2025]],
  19: [['Barcelona', 2023, 2025]],
  20: [['São Paulo', 2017, 2018], ['Porto', 2018, 2018], ['Real Madrid', 2019, 2025]],
  21: [['Red Bull Salzburg', 2015, 2016], ['RB Leipzig', 2016, 2020], ['Bayern de Munique', 2021, 2025]],
  22: [['Sochaux', 2016, 2016], ['RB Leipzig', 2017, 2020], ['Liverpool', 2021, 2025]],
  23: [['Juventus', 2023, 2023], ['Roma', 2023, 2023], ['Bournemouth', 2024, 2024], ['Real Madrid', 2025, 2025]],
  24: [['Freiburg', 2019, 2021], ['Borussia Dortmund', 2022, 2025]],
  25: [['Real Madrid', 2017, 2017], ['Borussia Dortmund', 2018, 2019], ['Inter de Milão', 2020, 2020], ['PSG', 2021, 2025]],
  26: [['Liverpool', 2016, 2024], ['Real Madrid', 2025, 2025]],
  27: [['Bordeaux', 2017, 2018], ['Sevilla', 2019, 2021], ['Barcelona', 2022, 2025]],
  28: [['Celtic', 2019, 2020], ['Bayer Leverkusen', 2021, 2024], ['Liverpool', 2025, 2025]],
  29: [['Wigan', 2018, 2018], ['Chelsea', 2019, 2025]],
  30: [['Bayer Leverkusen', 2012, 2012], ['Real Madrid', 2013, 2025]],
  31: [['Sparta Rotterdam', 2014, 2016], ['Heerenveen', 2017, 2017], ['PSV', 2018, 2020], ['Inter de Milão', 2021, 2025]],
  32: [['Porto', 2017, 2017], ['Manchester United', 2018, 2019], ['Milan', 2020, 2020], ['Manchester United', 2021, 2025]],
  33: [['Sporting', 2020, 2020], ['PSG', 2021, 2025]],
  34: [['Vancouver Whitecaps', 2016, 2018], ['Bayern de Munique', 2019, 2025]],
  35: [['Eibar', 2017, 2017], ['Getafe', 2018, 2020], ['Brighton', 2021, 2021], ['Chelsea', 2022, 2025]],
  36: [['Inter de Milão', 2018, 2018], ['Hellas Verona', 2019, 2020], ['Inter de Milão', 2021, 2025]],
  37: [['Benfica', 2016, 2022], ['Bayer Leverkusen', 2023, 2025]],
  38: [['Barcelona', 2021, 2025]],
  39: [['AZ Alkmaar', 2021, 2022], ['Bournemouth', 2023, 2024], ['Liverpool', 2025, 2025]],
  40: [['Roma', 2020, 2021], ['Basel', 2022, 2022], ['Bologna', 2023, 2023], ['Arsenal', 2024, 2025]],
  41: [['Villarreal', 2015, 2017], ['Atlético de Madrid', 2018, 2018], ['Manchester City', 2019, 2025]],
  42: [['West Ham', 2016, 2022], ['Arsenal', 2023, 2025]],
  43: [['RB Leipzig', 2013, 2014], ['Bayern de Munique', 2015, 2025]],
  44: [['Independiente del Valle', 2019, 2020], ['Brighton', 2021, 2022], ['Chelsea', 2023, 2025]],
  45: [['Argentinos Juniors', 2016, 2019], ['Brighton', 2019, 2022], ['Liverpool', 2023, 2025]],
  46: [['Athletico Paranaense', 2017, 2019], ['Lyon', 2020, 2021], ['Newcastle', 2021, 2024], ['Arsenal', 2025, 2025]],
  47: [['Real Sociedad', 2019, 2024], ['Arsenal', 2025, 2025]],
  48: [['Bordeaux', 2018, 2019], ['Monaco', 2019, 2021], ['Real Madrid', 2022, 2025]],
  49: [['Ajax', 2018, 2021], ['Bayern de Munique', 2022, 2022], ['Liverpool', 2023, 2025]],
  50: [['São Paulo', 2010, 2012], ['Real Madrid', 2013, 2013], ['Porto', 2014, 2014], ['Real Madrid', 2015, 2021], ['Manchester United', 2022, 2025]],
  51: [['Las Palmas', 2019, 2019], ['Barcelona', 2020, 2025]],
  52: [['Porto', 2019, 2019], ['Wolverhampton', 2020, 2020], ['Porto', 2021, 2021], ['PSG', 2022, 2025]],
  53: [['Peñarol', 2015, 2016], ['Deportivo La Coruña', 2017, 2017], ['Real Madrid', 2018, 2025]],
  54: [['Benfica', 2022, 2023], ['PSG', 2024, 2025]],
  55: [['Cagliari', 2015, 2018], ['Inter de Milão', 2019, 2025]],
  56: [['Ajax', 2016, 2018], ['Barcelona', 2019, 2025]],
  57: [['River Plate', 2019, 2021], ['Benfica', 2022, 2022], ['Chelsea', 2022, 2025]],
  58: [['Benfica', 2013, 2013], ['Monaco', 2014, 2016], ['Manchester City', 2017, 2025]],
  59: [['Betis', 2014, 2017], ['Napoli', 2018, 2021], ['PSG', 2022, 2025]],
  60: [['Barcelona', 2021, 2025]],
  61: [['Birmingham', 2019, 2019], ['Borussia Dortmund', 2020, 2022], ['Real Madrid', 2023, 2025]],
  62: [['Bayern de Munique', 2019, 2025]],
  63: [['Barcelona', 2004, 2020], ['PSG', 2021, 2022], ['Inter Miami', 2023, 2025]],
  64: [['Bayer Leverkusen', 2019, 2024], ['Liverpool', 2025, 2025]],
  65: [['Manchester City', 2020, 2022], ['Chelsea', 2023, 2025]],
  66: [['Strømsgodset', 2014, 2014], ['Real Madrid', 2015, 2016], ['Heerenveen', 2017, 2018], ['Vitesse', 2018, 2018], ['Real Sociedad', 2019, 2019], ['Arsenal', 2020, 2025]],
  67: [['Udinese', 2013, 2015], ['Sampdoria', 2016, 2016], ['Sporting', 2017, 2019], ['Manchester United', 2019, 2025]],
  68: [['Manchester City', 2017, 2025]],
  69: [['Fenerbahçe', 2021, 2022], ['Real Madrid', 2023, 2025]],
  70: [['Dinamo Zagreb', 2015, 2019], ['RB Leipzig', 2019, 2023], ['Barcelona', 2024, 2025]],
  71: [['Barcelona', 2023, 2025]],
  72: [['Basel', 2012, 2013], ['Chelsea', 2013, 2014], ['Fiorentina', 2014, 2014], ['Roma', 2015, 2016], ['Liverpool', 2017, 2025]],
  73: [['Arsenal', 2018, 2025]],
  74: [['Reading', 2019, 2020], ['Crystal Palace', 2021, 2023], ['Bayern de Munique', 2024, 2025]],
  75: [['Rennes', 2022, 2023], ['PSG', 2024, 2025]],
  76: [['Santos', 2017, 2018], ['Real Madrid', 2019, 2025]],
  77: [['Troyes', 2017, 2018], ['Brentford', 2019, 2024], ['Manchester United', 2025, 2025]],
  78: [['Lyon', 2019, 2024], ['Manchester City', 2025, 2025]],
  79: [['Borussia Dortmund', 2015, 2018], ['Chelsea', 2019, 2022], ['Milan', 2023, 2025]],
  80: [['Manchester City', 2016, 2018], ['Real Madrid', 2018, 2019], ['Milan', 2020, 2022], ['Real Madrid', 2023, 2025]],
  81: [['Flamengo', 2017, 2017], ['Real Madrid', 2018, 2025]],
  82: [['Vitória de Guimarães', 2016, 2017], ['Sporting', 2018, 2018], ['Rennes', 2019, 2019], ['Leeds United', 2020, 2021], ['Barcelona', 2022, 2025]],
  83: [['Rubin Kazan', 2019, 2021], ['Napoli', 2022, 2024], ['PSG', 2024, 2025]],
  84: [['Junior Barranquilla', 2017, 2018], ['Porto', 2019, 2021], ['Liverpool', 2021, 2024], ['Bayern de Munique', 2025, 2025]],
  85: [['Sporting', 2017, 2017], ['Lille', 2018, 2018], ['Milan', 2019, 2025]],
  86: [['Athletic Bilbao', 2020, 2025]],
  87: [['PSV', 2018, 2022], ['Liverpool', 2022, 2025]],
  88: [['Anderlecht', 2018, 2019], ['Rennes', 2020, 2022], ['Manchester City', 2023, 2025]],
  89: [['Ituano', 2017, 2018], ['Arsenal', 2019, 2025]],
  90: [['Monaco', 2015, 2016], ['PSG', 2017, 2023], ['Real Madrid', 2024, 2025]],
  91: [['Molde', 2017, 2018], ['Red Bull Salzburg', 2019, 2019], ['Borussia Dortmund', 2019, 2021], ['Manchester City', 2022, 2025]],
  92: [['Tottenham', 2011, 2022], ['Bayern de Munique', 2023, 2025]],
  93: [['Rennes', 2015, 2015], ['Borussia Dortmund', 2016, 2016], ['Barcelona', 2017, 2022], ['PSG', 2023, 2025]],
  94: [['Racing', 2015, 2017], ['Inter de Milão', 2018, 2025]],
  95: [['Lech Poznań', 2008, 2009], ['Borussia Dortmund', 2010, 2013], ['Bayern de Munique', 2014, 2021], ['Barcelona', 2022, 2025]],
  96: [['AIK', 2016, 2016], ['Borussia Dortmund', 2017, 2018], ['Real Sociedad', 2019, 2021], ['Newcastle', 2022, 2024], ['Liverpool', 2025, 2025]],
  97: [['River Plate', 2018, 2021], ['Manchester City', 2022, 2023], ['Atlético de Madrid', 2024, 2025]],
  98: [['Sporting', 2002, 2002], ['Manchester United', 2003, 2008], ['Real Madrid', 2009, 2017], ['Juventus', 2018, 2020], ['Manchester United', 2021, 2021], ['Al-Nassr', 2022, 2025]],
  99: [['Lille', 2015, 2016], ['Köln', 2016, 2018], ['Amiens', 2018, 2018], ['Rennes', 2019, 2021], ['Stuttgart', 2022, 2023], ['Borussia Dortmund', 2024, 2025]],
  100: [['Valencia', 2017, 2019], ['Manchester City', 2020, 2021], ['Barcelona', 2021, 2025]],
};

// Quantas temporadas dois jogadores passaram juntos no mesmo clube.
// Temporadas COMPLETAS de um jogador em cada clube: "clube|ano".
// Se no mesmo ano ele aparece em dois clubes, foi uma troca no meio da temporada, e aquele ano não conta como completo.
function temporadasCompletas(id) {
  const vezes = {};
  const lista = CARREIRAS[id] ?? [];
  for (const [, ini, fim] of lista) for (let a = ini; a <= fim; a++) vezes[a] = (vezes[a] ?? 0) + 1;
  const completas = new Set();
  for (const [clube, ini, fim] of lista) for (let a = ini; a <= fim; a++) if (vezes[a] === 1) completas.add(`${clube}|${a}`);
  return completas;
}

// Quantas temporadas completas os dois passaram juntos no mesmo clube.
export function temporadasJuntos(idA, idB) {
  const a = temporadasCompletas(idA);
  let n = 0;
  for (const t of temporadasCompletas(idB)) if (a.has(t)) n++;
  return n;
}

// Clube onde jogaram juntos por mais tempo (para mostrar na tela).
export function clubeEmComum(idA, idB) {
  let melhor = null;
  for (const [clubeA, iniA, fimA] of CARREIRAS[idA] ?? []) {
    for (const [clubeB, iniB, fimB] of CARREIRAS[idB] ?? []) {
      if (clubeA !== clubeB) continue;
      const n = Math.min(fimA, fimB) - Math.max(iniA, iniB) + 1;
      if (n > 0 && (!melhor || n > melhor.n)) melhor = { clube: clubeA, n };
    }
  }
  return melhor;
}
