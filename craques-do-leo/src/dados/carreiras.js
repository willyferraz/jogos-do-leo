// Por onde cada craque jogou: [clube, primeira temporada, última temporada].
// A temporada é marcada pelo ano em que começou (2023 = temporada 2023/24).
// Serve para o entrosamento: 5+ temporadas completas juntos no mesmo clube = linha roxa (+4); 3 ou 4 = verde (+2); 1 ou 2 = laranja (+1).
// Empréstimos contam no clube onde o jogador estava jogando.
import { LENDAS } from './lendas.js';

export const CARREIRAS = {
  1: [['Genk', 2009, 2010], ['Atlético de Madrid', 2011, 2013], ['Chelsea', 2014, 2017], ['Real Madrid', 2018, 2025]],
  2: [['Internacional', 2013, 2015], ['Roma', 2016, 2017], ['Liverpool', 2018, 2025]],
  3: [['Milan', 2015, 2020], ['PSG', 2021, 2024], ['Manchester City', 2025, 2025]],
  4: [['Beira-Mar', 2010, 2010], ['Olhanense', 2011, 2011], ['União de Leiria', 2011, 2011], ['Rio Ave', 2012, 2012], ['Benfica', 2013, 2013], ['Atlético de Madrid', 2014, 2025]],
  5: [['Blackburn', 2014, 2018], ['Brentford', 2019, 2022], ['Arsenal', 2023, 2025]],
  6: [['Lille', 2015, 2020], ['Milan', 2021, 2025]],
  7: [['Hoffenheim', 2016, 2018], ['Augsburg', 2018, 2018], ['Stuttgart', 2019, 2020], ['Borussia Dortmund', 2021, 2025]],
  8: [['Schalke', 2005, 2010], ['Bayern de Munique', 2011, 2025]],
  9: [['Basel', 2011, 2013], ['Borussia Mönchengladbach', 2014, 2022], ['Bayern de Munique', 2022, 2022], ['Inter de Milão', 2023, 2025]],
  10: [['Espanyol', 2021, 2024], ['Barcelona', 2025, 2025]],
  11: [['Groningen', 2011, 2012], ['Celtic', 2013, 2014], ['Southampton', 2015, 2017], ['Liverpool', 2017, 2025]],
  12: [['Saint-Étienne', 2018, 2019], ['Arsenal', 2020, 2020], ['Nice', 2020, 2020], ['Olympique de Marseille', 2021, 2021], ['Arsenal', 2022, 2025]],
  13: [['Avaí', 2016, 2016], ['Lille', 2016, 2016], ['Troyes', 2017, 2017], ['Dinamo Zagreb', 2018, 2018], ['Lille', 2018, 2019], ['Arsenal', 2020, 2025]],
  14: [['Benfica', 2017, 2019], ['Manchester City', 2020, 2025]],
  15: [['Atalanta', 2016, 2017], ['Parma', 2018, 2018], ['Inter de Milão', 2019, 2025]],
  16: [['Dinamo Zagreb', 2019, 2020], ['RB Leipzig', 2021, 2022], ['Manchester City', 2023, 2025]],
  17: [['Corinthians', 2011, 2011], ['Roma', 2012, 2012], ['PSG', 2013, 2025]],
  18: [['Stuttgart', 2012, 2014], ['Roma', 2015, 2016], ['Chelsea', 2017, 2021], ['Real Madrid', 2022, 2025]],
  19: [['Barcelona', 2023, 2025]],
  20: [['São Paulo', 2017, 2018], ['Porto', 2018, 2018], ['Real Madrid', 2019, 2025]],
  21: [['Red Bull Salzburg', 2015, 2016], ['RB Leipzig', 2016, 2020], ['Bayern de Munique', 2021, 2025]],
  22: [['Sochaux', 2016, 2016], ['RB Leipzig', 2017, 2020], ['Liverpool', 2021, 2025]],
  23: [['Juventus', 2023, 2023], ['Roma', 2023, 2023], ['Bournemouth', 2024, 2024], ['Real Madrid', 2025, 2025]],
  24: [['Freiburg', 2019, 2019], ['Union Berlin', 2020, 2020], ['Freiburg', 2021, 2021], ['Borussia Dortmund', 2022, 2025]],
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
  35: [['Eibar', 2018, 2018], ['Getafe', 2019, 2020], ['Brighton', 2021, 2021], ['Chelsea', 2022, 2025]],
  36: [['Empoli', 2016, 2016], ['Sion', 2017, 2017], ['Parma', 2018, 2018], ['Inter de Milão', 2019, 2019], ['Hellas Verona', 2019, 2020], ['Inter de Milão', 2021, 2025]],
  37: [['Benfica', 2016, 2022], ['Bayer Leverkusen', 2023, 2025]],
  38: [['Barcelona', 2021, 2025]],
  39: [['AZ Alkmaar', 2021, 2022], ['Bournemouth', 2023, 2024], ['Liverpool', 2025, 2025]],
  40: [['Roma', 2020, 2021], ['Genoa', 2021, 2021], ['Basel', 2022, 2022], ['Bologna', 2023, 2023], ['Arsenal', 2024, 2025]],
  41: [['Villarreal', 2015, 2017], ['Atlético de Madrid', 2018, 2018], ['Manchester City', 2019, 2025]],
  42: [['West Ham', 2016, 2022], ['Arsenal', 2023, 2025]],
  43: [['RB Leipzig', 2013, 2014], ['Bayern de Munique', 2015, 2025]],
  44: [['Independiente del Valle', 2019, 2020], ['Beerschot', 2021, 2021], ['Brighton', 2021, 2022], ['Chelsea', 2023, 2025]],
  45: [['Argentinos Juniors', 2016, 2019], ['Brighton', 2019, 2022], ['Liverpool', 2023, 2025]],
  46: [['Athletico Paranaense', 2017, 2019], ['Lyon', 2019, 2021], ['Newcastle', 2021, 2024], ['Arsenal', 2025, 2025]],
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
  62: [['Bayern de Munique', 2020, 2025]],
  63: [['Barcelona', 2004, 2020], ['PSG', 2021, 2022], ['Inter Miami', 2023, 2025]],
  64: [['Köln', 2019, 2019], ['Bayer Leverkusen', 2019, 2024], ['Liverpool', 2025, 2025]],
  65: [['Manchester City', 2020, 2022], ['Chelsea', 2023, 2025]],
  66: [['Strømsgodset', 2014, 2014], ['Real Madrid', 2015, 2016], ['Heerenveen', 2016, 2017], ['Vitesse', 2018, 2018], ['Real Sociedad', 2019, 2019], ['Real Madrid', 2020, 2020], ['Arsenal', 2020, 2025]],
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
  92: [['Tottenham', 2011, 2011], ['Millwall', 2011, 2011], ['Norwich', 2012, 2012], ['Leicester', 2012, 2012], ['Tottenham', 2013, 2022], ['Bayern de Munique', 2023, 2025]],
  93: [['Rennes', 2015, 2015], ['Borussia Dortmund', 2016, 2016], ['Barcelona', 2017, 2022], ['PSG', 2023, 2025]],
  94: [['Racing', 2015, 2017], ['Inter de Milão', 2018, 2025]],
  95: [['Lech Poznań', 2008, 2009], ['Borussia Dortmund', 2010, 2013], ['Bayern de Munique', 2014, 2021], ['Barcelona', 2022, 2025]],
  96: [['AIK', 2016, 2016], ['Borussia Dortmund', 2017, 2018], ['Real Sociedad', 2019, 2021], ['Newcastle', 2022, 2024], ['Liverpool', 2025, 2025]],
  97: [['River Plate', 2018, 2021], ['Manchester City', 2022, 2023], ['Atlético de Madrid', 2024, 2025]],
  98: [['Sporting', 2002, 2002], ['Manchester United', 2003, 2008], ['Real Madrid', 2009, 2017], ['Juventus', 2018, 2020], ['Manchester United', 2021, 2021], ['Al-Nassr', 2022, 2025]],
  99: [['Lille', 2015, 2016], ['Köln', 2016, 2018], ['Amiens', 2018, 2018], ['Rennes', 2019, 2021], ['Stuttgart', 2022, 2023], ['Borussia Dortmund', 2024, 2025]],
  100: [['Valencia', 2017, 2019], ['Manchester City', 2020, 2021], ['Barcelona', 2021, 2025]],
  // Craques novos (101 em diante).
  101: [['Borussia Mönchengladbach', 2010, 2013], ['Barcelona', 2014, 2025]],
  102: [['Arsenal', 2012, 2012], ['Oxford United', 2012, 2012], ['Sheffield Wednesday', 2013, 2013], ['Arsenal', 2014, 2014], ['Rotherham', 2015, 2015], ['Wolverhampton', 2015, 2015], ['Arsenal', 2016, 2016], ['Getafe', 2017, 2017], ['Arsenal', 2018, 2018], ['Reading', 2018, 2018], ['Arsenal', 2019, 2019], ['Aston Villa', 2020, 2025]],
  103: [['Rio Ave', 2012, 2014], ['Benfica', 2015, 2016], ['Manchester City', 2017, 2024], ['Fenerbahçe', 2025, 2025]],
  104: [['Porto', 2019, 2025]],
  105: [['Athletic Bilbao', 2018, 2025]],
  106: [['Bradford City', 2014, 2014], ['Preston', 2015, 2015], ['Sunderland', 2016, 2016], ['Everton', 2017, 2025]],
  107: [['Anderlecht', 2016, 2016], ['Benfica', 2017, 2021], ['Roma', 2022, 2025]],
  108: [['Venezia', 2015, 2018], ['Perugia', 2019, 2019], ['Cagliari', 2020, 2020], ['Empoli', 2021, 2022], ['Tottenham', 2023, 2025]],
  109: [['Valenciennes', 2021, 2021], ['Lille', 2022, 2024], ['PSG', 2025, 2025]],
  110: [['Brighton', 2020, 2022], ['Chelsea', 2023, 2025]],
  111: [['Anderlecht', 2020, 2022], ['Brighton', 2023, 2025]],
  112: [['Belgrano', 2016, 2017], ['Genoa', 2018, 2019], ['Atalanta', 2020, 2020], ['Tottenham', 2021, 2025]],
  113: [['Hamburg', 2013, 2013], ['Fortuna Düsseldorf', 2014, 2014], ['Bayer Leverkusen', 2015, 2024], ['Bayern de Munique', 2025, 2025]],
  114: [['Barcelona', 2019, 2025]],
  115: [['Chelsea', 2019, 2019], ['Swansea', 2019, 2020], ['Crystal Palace', 2021, 2025]],
  116: [['Volendam', 2018, 2020], ['Wolfsburg', 2021, 2022], ['Tottenham', 2023, 2025]],
  117: [['Independiente del Valle', 2019, 2021], ['Antwerp', 2022, 2022], ['Eintracht Frankfurt', 2023, 2023], ['PSG', 2024, 2025]],
  118: [['Ajax', 2019, 2021], ['Manchester United', 2022, 2025]],
  119: [['Valladolid', 2019, 2019], ['Sporting', 2020, 2022], ['Tottenham', 2022, 2025]],
  120: [['Ajax', 2020, 2022], ['Arsenal', 2023, 2025]],
  121: [['Valencia', 2014, 2016], ['Inter de Milão', 2017, 2017], ['Juventus', 2018, 2018], ['Manchester City', 2019, 2022], ['Bayern de Munique', 2022, 2022], ['Barcelona', 2023, 2023], ['Al-Hilal', 2024, 2025]],
  122: [['Empoli', 2017, 2018], ['Napoli', 2019, 2025]],
  123: [['Alavés', 2016, 2016], ['Real Madrid', 2017, 2018], ['Atlético de Madrid', 2019, 2025]],
  124: [['Leeds United', 2019, 2019], ['Brighton', 2020, 2020], ['Arsenal', 2021, 2025]],
  125: [['Tottenham', 2011, 2016], ['Manchester City', 2017, 2024], ['Milan', 2024, 2024], ['Burnley', 2025, 2025]],
  126: [['Genk', 2019, 2023], ['Crystal Palace', 2023, 2025]],
  127: [['Lyon', 2020, 2022], ['Chelsea', 2022, 2025]],
  128: [['Udinese', 2020, 2021], ['Atlético de Madrid', 2022, 2025]],
  129: [['Viking', 2016, 2017], ['Union Berlin', 2018, 2022], ['Borussia Dortmund', 2022, 2025]],
  130: [['Southampton', 2021, 2022], ['Newcastle', 2023, 2025]],
  131: [['Nottingham Forest', 2016, 2019], ['Aston Villa', 2020, 2025]],
  132: [['Alavés', 2016, 2016], ['Real Madrid', 2017, 2017], ['Real Sociedad', 2018, 2018], ['Milan', 2019, 2024], ['Al-Hilal', 2025, 2025]],
  133: [['Dundee United', 2013, 2013], ['Hull City', 2014, 2016], ['Liverpool', 2017, 2025]],
  134: [['Preston', 2022, 2022], ['Granada', 2023, 2023], ['Benfica', 2023, 2024], ['Real Madrid', 2025, 2025]],
  135: [['Le Havre', 2016, 2016], ['Lyon', 2017, 2018], ['Real Madrid', 2019, 2025]],
  136: [['Hellas Verona', 2020, 2020], ['Udinese', 2021, 2022], ['Tottenham', 2023, 2025]],
  137: [['Atlético de Madrid', 2014, 2018], ['Bayern de Munique', 2019, 2022], ['PSG', 2023, 2025]],
  138: [['Arsenal', 2024, 2025]],
  139: [['Lorient', 2013, 2015], ['Borussia Dortmund', 2016, 2022], ['Bayern de Munique', 2023, 2025]],
  140: [['Hertha', 2016, 2022], ['Stuttgart', 2023, 2025]],
  141: [['Southampton', 2012, 2013], ['Manchester United', 2014, 2025]],
  142: [['Burnley', 2022, 2022], ['Chelsea', 2023, 2023], ['Borussia Dortmund', 2023, 2023], ['Aston Villa', 2024, 2025]],
  143: [['Benfica', 2019, 2020], ['Arsenal', 2021, 2021], ['Olympique de Marseille', 2022, 2022], ['Nottingham Forest', 2023, 2023], ['Lazio', 2024, 2025]],
  144: [['Crystal Palace', 2019, 2025]],
  145: [['Karlsruhe', 2011, 2012], ['Hamburg', 2013, 2013], ['Bayer Leverkusen', 2014, 2016], ['Milan', 2017, 2020], ['Inter de Milão', 2021, 2025]],
  146: [['Brescia', 2017, 2019], ['Milan', 2020, 2022], ['Newcastle', 2023, 2025]],
  147: [['Trenčín', 2012, 2014], ['Nordsjælland', 2015, 2016], ['Celta', 2017, 2019], ['Napoli', 2019, 2025]],
  148: [['Basel', 2010, 2011], ['Borussia Mönchengladbach', 2012, 2015], ['Arsenal', 2016, 2022], ['Bayer Leverkusen', 2023, 2024], ['Sunderland', 2025, 2025]],
  149: [['Sporting', 2017, 2017], ['Braga', 2018, 2019], ['Sporting', 2020, 2021], ['Fulham', 2022, 2023], ['Bayern de Munique', 2024, 2024], ['Tottenham', 2025, 2025]],
  150: [['Bochum', 2012, 2012], ['Schalke', 2013, 2017], ['Bayern de Munique', 2018, 2025]],
  151: [['Olympique de Marseille', 2016, 2021], ['Aston Villa', 2022, 2025]],
  152: [['Newcastle', 2020, 2020], ['Bristol Rovers', 2021, 2021], ['Newcastle', 2021, 2023], ['Nottingham Forest', 2024, 2025]],
  153: [['Toulouse', 2019, 2021], ['Borussia Mönchengladbach', 2021, 2023], ['Roma', 2024, 2025]],
  154: [['Blackburn', 2021, 2023], ['Crystal Palace', 2023, 2025]],
  155: [['Hamburg', 2020, 2020], ['Lille', 2021, 2021], ['Everton', 2022, 2023], ['Aston Villa', 2024, 2025]],
  156: [['Genk', 2008, 2011], ['Werder Bremen', 2012, 2012], ['Chelsea', 2013, 2013], ['Wolfsburg', 2013, 2014], ['Manchester City', 2015, 2024], ['Napoli', 2025, 2025]],
  157: [['Manchester United', 2017, 2023], ['Napoli', 2024, 2025]],
  158: [['Red Bull Salzburg', 2018, 2020], ['RB Leipzig', 2020, 2022], ['Liverpool', 2023, 2025]],
  159: [['Dinamo Zagreb', 2005, 2007], ['Tottenham', 2008, 2011], ['Real Madrid', 2012, 2024], ['Milan', 2025, 2025]],
  160: [['Rennes', 2018, 2020], ['Real Madrid', 2021, 2025]],
  161: [['Dinamo Zagreb', 2011, 2012], ['Inter de Milão', 2012, 2014], ['Real Madrid', 2015, 2017], ['Chelsea', 2018, 2022], ['Manchester City', 2023, 2025]],
  162: [['Nürnberg', 2009, 2010], ['Borussia Dortmund', 2011, 2015], ['Manchester City', 2016, 2022], ['Barcelona', 2023, 2023], ['Manchester City', 2024, 2024], ['Galatasaray', 2025, 2025]],
  163: [['Olympique de Marseille', 2015, 2017], ['Fulham', 2018, 2018], ['Villarreal', 2019, 2019], ['Fulham', 2020, 2020], ['Napoli', 2021, 2025]],
  164: [['Shakhtar', 2010, 2012], ['Borussia Dortmund', 2013, 2015], ['Manchester United', 2016, 2017], ['Arsenal', 2017, 2018], ['Roma', 2019, 2021], ['Inter de Milão', 2022, 2025]],
  165: [['Anderlecht', 2013, 2016], ['Monaco', 2017, 2018], ['Leicester', 2018, 2022], ['Aston Villa', 2023, 2025]],
  166: [['Osasuna', 2014, 2015], ['Borussia Dortmund', 2016, 2016], ['Newcastle', 2017, 2017], ['Real Sociedad', 2018, 2023], ['Arsenal', 2024, 2025]],
  167: [['Real Sociedad', 2009, 2013], ['Atlético de Madrid', 2014, 2018], ['Barcelona', 2019, 2020], ['Atlético de Madrid', 2021, 2025]],
  168: [['Santos', 2009, 2012], ['Barcelona', 2013, 2016], ['PSG', 2017, 2022], ['Al-Hilal', 2023, 2024], ['Santos', 2024, 2025]],
  169: [['PSG', 2021, 2021], ['PSV', 2022, 2022], ['RB Leipzig', 2023, 2024], ['Tottenham', 2025, 2025]],
  170: [['QPR', 2016, 2019], ['Wycombe', 2017, 2017], ['Crystal Palace', 2020, 2024], ['Arsenal', 2025, 2025]],
  171: [['Palermo', 2012, 2014], ['Juventus', 2015, 2021], ['Roma', 2022, 2025]],
  172: [['Coventry', 2014, 2015], ['Norwich', 2016, 2017], ['Leicester', 2018, 2022], ['Tottenham', 2023, 2025]],
  173: [['Middlesbrough', 2023, 2023], ['Aston Villa', 2023, 2025]],
  174: [['Flamengo', 2016, 2018], ['Milan', 2018, 2019], ['Lyon', 2020, 2021], ['West Ham', 2022, 2025]],
  175: [['Real Madrid', 2023, 2023], ['Como', 2024, 2025]],
  176: [['PSG', 2015, 2018], ['RB Leipzig', 2019, 2022], ['Chelsea', 2023, 2024], ['Milan', 2025, 2025]],
  177: [['Defensor Sporting', 2013, 2014], ['Cruzeiro', 2015, 2018], ['Flamengo', 2019, 2025]],
  178: [['Schalke', 2014, 2015], ['Manchester City', 2016, 2019], ['Bayern de Munique', 2020, 2024], ['Galatasaray', 2025, 2025]],
  179: [['Mallorca', 2019, 2019], ['Villarreal', 2020, 2020], ['Getafe', 2020, 2020], ['Mallorca', 2021, 2021], ['Real Sociedad', 2022, 2025]],
  180: [['Hull City', 2016, 2019], ['West Ham', 2019, 2025]],
  181: [['Nordsjælland', 2018, 2019], ['Ajax', 2020, 2022], ['West Ham', 2023, 2024], ['Tottenham', 2025, 2025]],
  182: [['Parma', 2019, 2019], ['Juventus', 2020, 2021], ['Tottenham', 2021, 2025]],
  183: [['Lazio', 2017, 2018], ['Wolverhampton', 2019, 2023], ['Chelsea', 2024, 2025]],
  184: [['Arsenal', 2012, 2015], ['West Bromwich', 2015, 2015], ['Werder Bremen', 2016, 2016], ['Hoffenheim', 2017, 2017], ['Bayern de Munique', 2018, 2025]],
  185: [['PSV', 2022, 2022], ['Girona', 2023, 2023], ['Manchester City', 2024, 2025]],
  186: [['Palmeiras', 2023, 2024], ['Chelsea', 2025, 2025]],
  187: [['PSV', 2020, 2022], ['Chelsea', 2022, 2024], ['Arsenal', 2025, 2025]],
  188: [['PSV', 2021, 2024], ['RB Leipzig', 2025, 2025]],
  189: [['Lyon', 2022, 2022], ['PSG', 2023, 2025]],
  190: [['Juventus', 2023, 2025]],
  191: [['Charlton', 2016, 2016], ['Everton', 2016, 2018], ['RB Leipzig', 2017, 2017], ['RB Leipzig', 2019, 2019], ['Fulham', 2020, 2020], ['Leicester', 2021, 2021], ['Atalanta', 2022, 2025]],
  192: [['Hamburg', 2010, 2012], ['Bayer Leverkusen', 2013, 2014], ['Tottenham', 2015, 2024], ['Los Angeles FC', 2025, 2025]],
  193: [['RB Leipzig', 2018, 2019], ['Hertha', 2019, 2020], ['Atlético de Madrid', 2021, 2022], ['Wolverhampton', 2022, 2024], ['Manchester United', 2025, 2025]],
  194: [['Manchester United', 2015, 2024], ['Aston Villa', 2024, 2024], ['Barcelona', 2025, 2025]],
  195: [['Aston Villa', 2014, 2020], ['Manchester City', 2021, 2024], ['Everton', 2025, 2025]],
  196: [['PSG', 2013, 2013], ['Juventus', 2014, 2014], ['Bayern de Munique', 2015, 2024], ['Al-Nassr', 2025, 2025]],
  197: [['Bristol City', 2019, 2022], ['Bournemouth', 2022, 2025]],
  198: [['Red Bull Salzburg', 2019, 2021], ['Borussia Dortmund', 2022, 2025]],
  199: [['Rosario Central', 2005, 2006], ['Benfica', 2007, 2009], ['Real Madrid', 2010, 2013], ['Manchester United', 2014, 2014], ['PSG', 2015, 2021], ['Juventus', 2022, 2022], ['Benfica', 2023, 2024], ['Rosario Central', 2025, 2025]],
  200: [['Fiorentina', 2016, 2019], ['Juventus', 2020, 2023], ['Liverpool', 2024, 2025]],
  201: [['Borussia Dortmund', 2017, 2020], ['Manchester United', 2021, 2023], ['Borussia Dortmund', 2023, 2023], ['Chelsea', 2024, 2024], ['Aston Villa', 2025, 2025]],
  202: [['Wolfsburg', 2017, 2017], ['Charleroi', 2018, 2018], ['Lille', 2019, 2019], ['Napoli', 2020, 2023], ['Galatasaray', 2024, 2025]],
  203: [['Brighton', 2018, 2018], ['St. Pauli', 2019, 2019], ['Swansea', 2020, 2020], ['Coventry', 2020, 2022], ['Sporting', 2023, 2024], ['Arsenal', 2025, 2025]],
  204: [['Reims', 2020, 2021], ['PSG', 2022, 2023], ['Eintracht Frankfurt', 2023, 2024], ['Liverpool', 2025, 2025]],
  205: [['Sochaux', 2015, 2016], ['Guingamp', 2017, 2018], ['Borussia Mönchengladbach', 2019, 2022], ['Inter de Milão', 2023, 2025]],
  206: [['Exeter', 2014, 2016], ['Brentford', 2017, 2019], ['Aston Villa', 2020, 2025]],
  207: [['Liefering', 2019, 2020], ['Red Bull Salzburg', 2020, 2022], ['RB Leipzig', 2023, 2024], ['Manchester United', 2025, 2025]],
  208: [['Fluminense', 2019, 2019], ['Watford', 2019, 2022], ['Brighton', 2023, 2024], ['Chelsea', 2025, 2025]],
  209: [['Midtjylland', 2017, 2017], ['Crystal Palace', 2017, 2017], ['Gent', 2018, 2018], ['Trabzonspor', 2019, 2019], ['RB Leipzig', 2020, 2020], ['Real Sociedad', 2021, 2022], ['Villarreal', 2023, 2023], ['Atlético de Madrid', 2024, 2025]],
  210: [['Real Sociedad', 2015, 2025]],
};

// As lendas trazem a própria carreira (lendas.js).
for (const l of LENDAS) CARREIRAS[l.id] = l.carreira;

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

// Onde e quando dois jogadores jogaram juntos (só temporadas completas, as que contam no entrosamento).
// Devolve [{ clube, periodos: [[ini, fim], ...], total }], do clube com mais temporadas para o com menos.
export function historicoJuntos(idA, idB) {
  const a = temporadasCompletas(idA);
  const porClube = {};
  for (const t of temporadasCompletas(idB)) {
    if (!a.has(t)) continue;
    const [clube, ano] = t.split('|');
    (porClube[clube] ??= []).push(Number(ano));
  }
  return Object.entries(porClube)
    .map(([clube, anos]) => {
      anos.sort((x, y) => x - y);
      const periodos = [];
      for (const ano of anos) {
        const ultimo = periodos[periodos.length - 1];
        if (ultimo && ano === ultimo[1] + 1) ultimo[1] = ano;
        else periodos.push([ano, ano]);
      }
      return { clube, periodos, total: anos.length };
    })
    .sort((x, y) => y.total - x.total);
}

// "2019/20" para a temporada que começou em 2019.
export const nomeTemporada = (ano) => `${ano}/${String((ano + 1) % 100).padStart(2, '0')}`;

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
