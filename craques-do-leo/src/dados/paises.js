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
