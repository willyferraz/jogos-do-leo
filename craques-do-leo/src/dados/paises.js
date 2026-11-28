// Nome de cada seleção (pelo código usado em jogadores.js), para mostrar na tela.
export const NOME_PAIS = {
  ARG: 'Argentina', ARM: 'Armênia', BEL: 'Bélgica', BRA: 'Brasil', CAN: 'Canadá', CMR: 'Camarões', COL: 'Colômbia',
  CRO: 'Croácia', ECU: 'Equador', EGY: 'Egito', ENG: 'Inglaterra', ESP: 'Espanha', FRA: 'França', GEO: 'Geórgia',
  GER: 'Alemanha', GHA: 'Gana', GUI: 'Guiné', HUN: 'Hungria', ITA: 'Itália', JPN: 'Japão', KOR: 'Coreia do Sul',
  MAR: 'Marrocos', NED: 'Holanda', NGA: 'Nigéria', NOR: 'Noruega', POL: 'Polônia', POR: 'Portugal', SCO: 'Escócia',
  SRB: 'Sérvia', SUI: 'Suíça', SVK: 'Eslováquia', SVN: 'Eslovênia', SWE: 'Suécia', TUR: 'Turquia', URU: 'Uruguai',
  USA: 'Estados Unidos', AUT: 'Áustria', BUL: 'Bulgária', CHI: 'Chile', CIV: 'Costa do Marfim', CZE: 'República Tcheca',
  DEN: 'Dinamarca', IRL: 'Irlanda', LBR: 'Libéria', MEX: 'México', PAR: 'Paraguai', ROU: 'Romênia', UKR: 'Ucrânia', WAL: 'País de Gales',
};
export const nomePais = (codigo) => NOME_PAIS[codigo] ?? codigo;

// "da Holanda", "do Brasil", "de Portugal": para frases como "contra jogadores da Holanda".
const MASCULINOS = new Set(['BRA', 'CAN', 'ECU', 'EGY', 'JPN', 'MAR', 'URU', 'CHI', 'MEX', 'PAR', 'WAL']);
const SEM_ARTIGO = new Set(['POR', 'CMR', 'GHA']);
export const doPais = (codigo) => {
  if (codigo === 'USA') return 'dos Estados Unidos';
  if (SEM_ARTIGO.has(codigo)) return `de ${nomePais(codigo)}`;
  return `${MASCULINOS.has(codigo) ? 'do' : 'da'} ${nomePais(codigo)}`;
};
