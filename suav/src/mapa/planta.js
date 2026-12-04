// O mapa do prédio, desenhado em texto (visto de cima). Cada letra é um "piso" da grade.
// Para trocar pelo rascunho do Willy, basta redesenhar as duas plantas abaixo,
// mantendo as duas com o mesmo tamanho (mesmo número de linhas e de letras por linha).
//
// PLANTA (o chão):
//   #  parede              .  corredor             +  porta
//   |  divisória entre as salas multiuso           =  portão da doca (só a van passa)
//   p  Plenário            a  Auditório            1 a 5  Salas Multiuso (vizinhas)
//   s  Sala do setor       r  Sala de treinamento  d  Doca (a van dos eventos externos)
export const PLANTA = `
######################################===###
#pppppppppppppppppppp#aaaaaaaaaaaaaa#dddddd#
#pppppppppppppppppppp#aaaaaaaaaaaaaa#dddddd#
#pppppppppppppppppppp#aaaaaaaaaaaaaa#dddddd#
#pppppppppppppppppppp#aaaaaaaaaaaaaa#dddddd#
#pppppppppppppppppppp#aaaaaaaaaaaaaa#dddddd#
#pppppppppppppppppppp#aaaaaaaaaaaaaa#dddddd#
#pppppppppppppppppppp#aaaaaaaaaaaaaa#dddddd#
#pppppppppppppppppppp#aaaaaaaaaaaaaa#dddddd#
#pppppppppppppppppppp#aaaaaaaaaaaaaa#dddddd#
#pppppppppppppppppppp#aaaaaaaaaaaaaa#dddddd#
##########+#################+##########+####
#..........................................#
#..........................................#
#..........................................#
#####+#####+#####+#####+#####+##+#########+#
#11111|22222|33333|44444|55555#sssssss#rrrr#
#11111|22222|33333|44444|55555#sssssss#rrrr#
#11111|22222|33333|44444|55555#sssssss#rrrr#
#11111|22222|33333|44444|55555#sssssss#rrrr#
#11111|22222|33333|44444|55555#sssssss+rrrr#
#11111|22222|33333|44444|55555#sssssss#rrrr#
############################################
`;

// OBJETOS (o que fica em cima do chão). Ponto = nada.
//   T  telão / painel      M  mesa diretora / mesa do palco   B  bancada / mesa     C  cadeira
//   L  púlpito             K  câmera           R  rack de equipamentos
//   P  planta              X  cases de equipamento             V  vaga da van (fica livre quando a van sai)
//   S  posto de áudio (mesa de som)   W  posto de vídeo (mesa de corte)   U  posto unificado (salas multiuso)
export const OBJETOS = `
............................................
.......TTTTTTTT...SS.....TTTTTTTT...........
......MMMMMMMMMM.........MMMMMMM.L....VVV...
.K........L.........K.................VVV...
......................KCCCCC..CCCCCK..VVV...
..BBBBBBB...BBBBBBBB...CCCCC..CCCCC...VVV...
..CCCCCCC...CCCCCCCC...CCCCC..CCCCC.........
..BBBBBBB...BBBBBBBB...CCCCC..CCCCC.........
..CCCCCCC...CCCCCCCC...CCCCC..CCCCC.......X.
.K..................K.........CCCCC.......X.
..CCCCCCCS.WCCCCCCCC....S.W..........X......
............................................
.P..................PP....................P.
............................................
.P........................................P.
............................................
..TTT...TTT...TTT...TTT...TTT.....RRRR..TT..
..CCC...CCC...CCC...CCC...CCC..........L....
..BBB...BBB...BBB...BBB...BBB...BBBB....CC..
..BBB...BBB...BBB...BBB...BBB...CCCC.B..CC..
..CCC...CCC...CCC...CCC...CCC...........CC..
.K..U..K..U..K..U..K..U..K..U..P.....P......
............................................
`;

// Cada sala: a letra dela na planta, o nome e a cor do piso.
export const SALAS = {
  p: { nome: 'Plenário', piso: '#4f6d8f', piso2: '#56769a' },
  a: { nome: 'Auditório', piso: '#8a5a44', piso2: '#94634c' },
  1: { nome: 'Multiuso 1', piso: '#5f7f5a', piso2: '#678862' },
  2: { nome: 'Multiuso 2', piso: '#5f7f5a', piso2: '#678862' },
  3: { nome: 'Multiuso 3', piso: '#5f7f5a', piso2: '#678862' },
  4: { nome: 'Multiuso 4', piso: '#5f7f5a', piso2: '#678862' },
  5: { nome: 'Multiuso 5', piso: '#5f7f5a', piso2: '#678862' },
  s: { nome: 'Sala do SUAV', piso: '#3f4a55', piso2: '#46525e' },
  r: { nome: 'Treinamento', piso: '#6a5f86', piso2: '#736891' },
  d: { nome: 'Doca', piso: '#6d6d6d', piso2: '#757575', rotulo: { x: 40, y: 9 } }, // rotulo: onde fica o nome (para não cobrir a van)
  '=': { nome: 'Portão', piso: '#5a5a5a', piso2: '#5a5a5a', semNome: true },
  '.': { nome: 'Corredor', piso: '#b9b2a3', piso2: '#c2bbac', semNome: true },
  '+': { nome: 'Porta', piso: '#b9b2a3', piso2: '#b9b2a3', semNome: true },
};

export const SALA_BASE = 's'; // onde a equipe fica quando não tem evento
export const SALA_TREINO = 'r'; // onde ficam os técnicos em curso
export const SALA_DOCA = 'd';
// A van: posição parada na doca (em pisos) e tamanho.
export const VAN = { x: 38.15, y: 2.1, largura: 2.7, comprimento: 3.7 };

function lerGrade(texto) {
  const linhas = texto.replace(/^\n/, '').replace(/\n$/, '').split('\n');
  return linhas.map((l) => [...l]);
}

export function carregarMapa() {
  const chao = lerGrade(PLANTA);
  const objs = lerGrade(OBJETOS);
  const altura = chao.length;
  const largura = Math.max(...chao.map((l) => l.length));
  const tile = (x, y) => chao[y]?.[x] ?? ' ';
  const obj = (x, y) => {
    const o = objs[y]?.[x] ?? '.';
    return o === '.' ? null : o;
  };
  const andavel = (x, y) => {
    const t = tile(x, y);
    return t !== '#' && t !== ' ' && t !== '|' && t !== '=' && !obj(x, y);
  };
  // Pisos de cada sala onde dá para ficar em pé.
  const pisosDaSala = {};
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      const t = tile(x, y);
      if (SALAS[t] && !SALAS[t].semNome && andavel(x, y)) (pisosDaSala[t] ??= []).push({ x, y });
    }
  }
  // Só vale piso que dá para alcançar a partir da sala do setor (móveis podem fechar cantinhos).
  const inicio = pisosDaSala[SALA_BASE][0];
  const alcancaveis = new Set([`${inicio.x},${inicio.y}`]);
  const fila = [inicio];
  while (fila.length) {
    const p = fila.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = { x: p.x + dx, y: p.y + dy };
      const k = `${n.x},${n.y}`;
      if (!alcancaveis.has(k) && andavel(n.x, n.y)) { alcancaveis.add(k); fila.push(n); }
    }
  }
  for (const k of Object.keys(pisosDaSala)) pisosDaSala[k] = pisosDaSala[k].filter((q) => alcancaveis.has(`${q.x},${q.y}`));
  // Cadeiras de cada sala (para o público sentar).
  const cadeiras = {};
  for (let y = 0; y < altura; y++) for (let x = 0; x < largura; x++) if (obj(x, y) === 'C') (cadeiras[tile(x, y)] ??= []).push({ x, y });
  // Postos da cabine de cada espaço: onde o operador fica em pé (ao lado da mesa).
  const LETRA_POSTO = { S: 'audio', W: 'video', U: 'av' };
  const postos = {};
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      const posto = LETRA_POSTO[obj(x, y)];
      if (!posto) continue;
      const sala = tile(x, y);
      const lugar = [[0, -1], [-1, 0], [1, 0], [0, 1]].map(([dx, dy]) => ({ x: x + dx, y: y + dy }))
        .find((q) => tile(q.x, q.y) === sala && alcancaveis.has(`${q.x},${q.y}`));
      if (lugar) (postos[sala] ??= {})[posto] = { ...lugar, mesa: { x, y } };
    }
  }
  return { largura, altura, tile, obj, andavel, pisosDaSala, cadeiras, alcancaveis, postos };
}

// Caminho mais curto de um piso a outro (busca em largura, só andando nas 4 direções).
export function caminho(mapa, de, para) {
  const chave = (x, y) => y * mapa.largura + x;
  const veio = new Map([[chave(de.x, de.y), null]]);
  const fila = [de];
  while (fila.length) {
    const p = fila.shift();
    if (p.x === para.x && p.y === para.y) {
      const rota = [];
      for (let c = p; c; c = veio.get(chave(c.x, c.y))) rota.unshift(c);
      return rota;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = { x: p.x + dx, y: p.y + dy };
      if (!mapa.andavel(n.x, n.y) || veio.has(chave(n.x, n.y))) continue;
      veio.set(chave(n.x, n.y), p);
      fila.push(n);
    }
  }
  return null;
}
