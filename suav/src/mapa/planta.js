// O mapa do prédio, desenhado em texto (visto de cima). Cada letra é um "piso" da grade.
// Para trocar pelo rascunho do Willy, basta redesenhar as duas plantas abaixo,
// mantendo as duas com o mesmo tamanho (mesmo número de linhas e de letras por linha).
//
// Segue o desenho do Willy: as 5 multiuso em cima, o corredor (circulação de pessoas) com a portaria,
// a saída de carros (doca) à esquerda, o SUAV e o auditório embaixo e o plenário à direita.
//
// PLANTA (o chão):
//   #  parede              .  corredor             +  porta               (espaço) fora do prédio
//   |  divisória entre as salas multiuso           =  saída de carros (só a van passa)
//   p  Plenário            a  Auditório            1 a 5  Salas Multiuso (vizinhas)
//   z  cabine do Plenário  v  cabine do Auditório  A a E  cabines das Multiuso 1 a 5 (em azul)
//   s  Sala do SUAV        g  Sala do gestor       r  Sala de treinamento   o  Oficina de reparos (e depósito)
//   h  Portaria            d  Saída de carros (a van dos eventos externos)
export const PLANTA = `
      ##################################################
      #111111|222222|333333|444444|555555#ppppppppppppp#
      #111111|222222|333333|444444|555555#ppppppppppppp#
      #111111|222222|333333|444444|555555#ppppppppppppp#
      #111111|222222|333333|444444|555555#ppppppppppppp#
      #111111|222222|333333|444444|555555#ppppppppppppp#
      #111111|222222|333333|444444|555555#ppppppppppppp#
      #111111|222222|333333|444444|555555#ppppppppppppp#
      #111111|222222|333333|444444|555555#ppppppppppppp#
      #111111|222222|333333|444444|555555#ppppppppppppp#
      #111AAA|222BBB|333CCC|444DDD|555EEE#ppppppppppppp#
      #111AAA|222BBB|333CCC|444DDD|555EEE#ppppppppppppp#
########+######+######+######+######+#####ppppppppppppp#
#hhhhh#..................................#ppppppppppppp#
#hhhhh#..................................#ppppppppppppp#
#hhhhh+..................................+ppppppppppppp#
#hhhhh#..................................+ppppppppppppp#
#hhhhh#..................................#ppppppppppppp#
############+###################+#########ppppppppppppp#
=ddddd#ssssssssssss#oooo#vvaaaaaaaaaaaaaa#ppppppppppppp#
=ddddd#ssssssssssss+oooo#vvaaaaaaaaaaaaaa#ppppppppppppp#
=ddddd#ssssssssssss#oooo#vvaaaaaaaaaaaaaa#zzppppppppppp#
=ddddd###+##sssssss######vvaaaaaaaaaaaaaa#zzppppppppppp#
#ddddd#gggg#sssssss#rrrr#vvaaaaaaaaaaaaaa#zzppppppppppp#
#ddddd+gggg#sssssss+rrrr#vvaaaaaaaaaaaaaa#zzppppppppppp#
#ddddd#gggg#sssssss#rrrr#vvaaaaaaaaaaaaaa#zzppppppppppp#
#ddddd#gggg#sssssss#rrrr#vvaaaaaaaaaaaaaa#zzppppppppppp#
########################################################
`;

// OBJETOS (o que fica em cima do chão). Ponto = nada.
//   T  telão / painel      M  mesa diretora / mesa do palco   B  bancada / mesa     C  cadeira
//   L  púlpito             K  câmera           R  rack de equipamentos
//   P  planta              X  cases de equipamento             V  vaga da van (fica livre quando a van sai)
//   N  cadeira da mesa diretora / do palco (onde sentam as autoridades, viradas para o público)
//   G  mesa diretora com microfone gooseneck (multiuso)
//   g/n  mesa diretora única com gooseneck e cadeira, viradas para a esquerda (plenário e auditório)
//   D  cadeira virada para a direita (auditório)   F/H  cadeiras do plenário, viradas para a mesa (lado de cima/de baixo)
//   Q  bancada do plenário na diagonal (lado de cima)   J  bancada do plenário na diagonal (lado de baixo), viradas para a mesa
//   S  posto de áudio (mesa de som)   W  posto de vídeo (PC / mesa de corte)   U  posto unificado (salas multiuso)
//   I/O  mesa do instrutor (sala de treinamento), com a cadeira em I
//   Z  mesa de projeto (fixas, na frente da sala do gestor)   E  estação de trabalho da equipe (aparece conforme o tamanho da equipe)
//   Y  lugar do apoio na cabine (só nas cabines grandes: plenário e auditório)
export const OBJETOS = `
........................................................
...........................................P.....FQ.....
........NNNN...NNNN...NNNN...NNNN...NNNN........FQ.F.K..
........GGGG...GGGG...GGGG...GGGG...GGGG.......FQ.FQ....
............K......K......K......K......K.....FQ.FQ.....
.......CCCCC..CCCCC..CCCCC..CCCCC..CCCCC.....FQ.FQ.F....
.......CCCCC..CCCCC..CCCCC..CCCCC..CCCCC....FQ.FQ.FQ....
.......CCCCC..CCCCC..CCCCC..CCCCC..CCCCC...FQ.FQ.FQ.....
.......CCCCC..CCCCC..CCCCC..CCCCC..CCCCC...Q.FQ.FQ......
............................................FQ.FQ.......
..........S.W....S.W....S.W....S.W....S.W...Q..Q........
.....................................................gn.
.....................................................gn.
..........P.............P............................gn.
..BB.................................................gn.
.....................................................gn.
........................................................
.P..................................P.......J..J........
............................................HJ.HJ.......
.VVVV..P......EEEER..BBR..............K....J.HJ.HJ......
.VVVV...Z.Z..................DDDDDDDD..gn.....HJ.HJ.....
.VVVV.................XX..S..DDDDDDDD..gn......HJ.HJ....
.............EEEEE...........DDDDDDDD..gn..S..J.HJ.H....
.....................IO...W..DDDDDDDD..gn.....HJ.HJ..K..
........B....................DDDDDDDD..gn..W...HJ.HJ....
.......P.....EEEEEX..CCC..Y.PDDDDDDDD...........HJ.H....
....XX............X..CCC..............K....Y.....HJ.....
........................................................
`;

// Cada sala: a letra dela na planta, o nome e a cor do piso.
// pai: a cabine faz parte da sala (o operador da cabine está "na sala" para o jogo).
// frente: para onde o operador olha (o palco). A mesa fica na frente e a cadeira logo atrás: 2 pisos de profundidade.
const CABINE = (pai, frente) => ({ nome: 'Cabine', piso: '#7fa3cf', piso2: '#88abd6', semNome: true, pai, frente });
export const SALAS = {
  p: { nome: 'Plenário', piso: '#4f6d8f', piso2: '#56769a' },
  a: { nome: 'Auditório', piso: '#8a5a44', piso2: '#94634c' },
  1: { nome: 'Multiuso 1', piso: '#5f7f5a', piso2: '#678862' },
  2: { nome: 'Multiuso 2', piso: '#5f7f5a', piso2: '#678862' },
  3: { nome: 'Multiuso 3', piso: '#5f7f5a', piso2: '#678862' },
  4: { nome: 'Multiuso 4', piso: '#5f7f5a', piso2: '#678862' },
  5: { nome: 'Multiuso 5', piso: '#5f7f5a', piso2: '#678862' },
  z: CABINE('p', [1, 0]), v: CABINE('a', [1, 0]),
  A: CABINE('1', [0, -1]), B: CABINE('2', [0, -1]), C: CABINE('3', [0, -1]), D: CABINE('4', [0, -1]), E: CABINE('5', [0, -1]),
  s: { nome: 'SUAV', piso: '#3f4a55', piso2: '#46525e' },
  g: { nome: 'Gestor', piso: '#c9b46a', piso2: '#d1bd75' },
  r: { nome: 'Treinamento', piso: '#b98a9a', piso2: '#c293a3' },
  o: { nome: 'Oficina', piso: '#9c3b34', piso2: '#a6443c' },
  h: { nome: 'Portaria', piso: '#8d8d80', piso2: '#959588' },
  d: { nome: 'Saída de carros', piso: '#6d6d6d', piso2: '#757575', rotulo: { x: 3.5, y: 25 } }, // rotulo: onde fica o nome (para não cobrir a van)
  '=': { nome: 'Portão', piso: '#5a5a5a', piso2: '#5a5a5a', semNome: true },
  '.': { nome: 'Corredor', piso: '#b9b2a3', piso2: '#c2bbac', semNome: true },
  '+': { nome: 'Porta', piso: '#b9b2a3', piso2: '#b9b2a3', semNome: true },
};
// A sala a que um piso pertence (a cabine conta como parte da sala).
export const salaDoPiso = (letra) => SALAS[letra]?.pai ?? letra;

export const SALA_BASE = 's'; // onde a equipe fica quando não tem evento
export const SALA_TREINO = 'r'; // onde ficam os técnicos em curso
export const SALA_DOCA = 'd';
export const SALA_OFICINA = 'o'; // de onde saem os cases dos eventos externos
// A van: posição parada na doca (em pisos) e tamanho.
// A van: posição parada na saída de carros (em pisos). Fica no sentido do eixo x e sai pela parede da esquerda.
// Telas de exibição na parede atrás da mesa de cada espaço. Mudam conforme a evolução de Exibição da sala:
// níveis 1 e 2 (projetor) mostram uma tela de projeção; níveis 3 e 4, um painel de LED.
// eixo 'y': parede de cima (plano y fixo, de x0 a x1). eixo 'x': parede da direita (plano x fixo, de y0 a y1).
export const TELAS = [
  ...[7, 14, 21, 28, 35].map((x0, i) => ({ sala: String(i + 1), eixo: 'y', y: 1, x0: x0 + 0.6, x1: x0 + 5.4, base: 14, topo: 44 })),
  // Plenário e auditório: uma tela de cada lado da mesa diretora, com o projetor pendurado no teto (níveis 1 e 2).
  // frente: a tela fica numa parede da frente (vista através dela, meio transparente).
  { sala: 'p', eixo: 'x', x: 55, y0: 6.3, y1: 10.3, base: 22, topo: 54, frente: true, projetor: { x: 47.5, y: 8.3 } },
  { sala: 'p', eixo: 'x', x: 55, y0: 16.7, y1: 20.7, base: 22, topo: 54, frente: true, projetor: { x: 47.5, y: 18.7 } },
  { sala: 'a', eixo: 'y', y: 19, x0: 36.2, x1: 39.8, base: 18, topo: 46, projetor: { x: 38, y: 22.2 } },
  { sala: 'a', eixo: 'y', y: 27, x0: 36.2, x1: 39.8, base: 18, topo: 46, frente: true, projetor: { x: 38, y: 24.4 } },
];

export const VAN = { x: 1.15, y: 19.2, largura: 2.6, comprimento: 3.7 };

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
      if (SALAS[t] && (!SALAS[t].semNome || SALAS[t].pai) && andavel(x, y)) (pisosDaSala[salaDoPiso(t)] ??= []).push({ x, y });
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
  const mesas = {}; // cadeiras da mesa diretora / do palco
  for (let y = 0; y < altura; y++) for (let x = 0; x < largura; x++) {
    if ('CDFH'.includes(obj(x, y) ?? '-')) (cadeiras[salaDoPiso(tile(x, y))] ??= []).push({ x, y });
    if (obj(x, y) === 'N' || obj(x, y) === 'n') (mesas[salaDoPiso(tile(x, y))] ??= []).push({ x, y });
  }
  // Postos da cabine de cada espaço: onde o operador senta (ao lado da mesa).
  const LETRA_POSTO = { S: 'audio', W: 'video', U: 'av', Y: 'apoio' };
  const postos = {};
  const estacoes = []; // estações de trabalho da sala do SUAV, na ordem em que vão aparecendo
  const contagem = { Z: 0, E: 0 };
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      const sala = salaDoPiso(tile(x, y));
      // Sala do SUAV: mesas de projeto e estações de trabalho, com a cadeira logo abaixo da mesa.
      if (obj(x, y) === 'Z' || obj(x, y) === 'E') {
        const nome = obj(x, y) === 'Z' ? `projeto${contagem.Z++}` : `mesa${contagem.E++}`;
        if (obj(x, y) === 'E') estacoes.push({ x, y });
        (postos[sala] ??= {})[nome] = { x, y: y + 1, mesa: { x, y } };
        continue;
      }
      // Multiuso: cabine pequena com 2 assentos. A mesa é o posto unificado (1 operador dá conta de tudo)
      // e o PC fica para o segundo operador, quando tem.
      const multiuso = '12345'.includes(sala);
      const posto = multiuso ? { S: 'av', W: 'apoio' }[obj(x, y)] : LETRA_POSTO[obj(x, y)];
      if (!posto) continue;
      const frente = SALAS[tile(x, y)]?.frente; // na cabine, a cadeira fica atrás da mesa, olhando para o palco
      const vizinhos = frente ? [[-frente[0], -frente[1]]] : [[0, -1], [-1, 0], [1, 0], [0, 1]];
      const lugar = vizinhos.map(([dx, dy]) => ({ x: x + dx, y: y + dy }))
        .find((q) => salaDoPiso(tile(q.x, q.y)) === sala && alcancaveis.has(`${q.x},${q.y}`));
      if (lugar) (postos[sala] ??= {})[posto] = { ...lugar, mesa: { x, y } };
    }
  }
  // Meia parede de vidro em volta das cabines: um trecho em cada borda entre a cabine e a sala,
  // menos uma passagem (a borda mais perto da porta da sala).
  const vidros = [];
  const bordas = {};
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      const t = tile(x, y);
      if (!SALAS[t]?.pai) continue;
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        if (tile(x + dx, y + dy) !== SALAS[t].pai) continue;
        const b = dx ? { eixo: 'x', x: x + (dx > 0 ? 1 : 0), y, fora: { x: x + dx, y } } : { eixo: 'y', x, y: y + (dy > 0 ? 1 : 0), fora: { x, y: y + dy } };
        (bordas[t] ??= []).push(b);
      }
    }
  }
  for (const [t, lista] of Object.entries(bordas)) {
    const pai = SALAS[t].pai;
    const portas = [];
    for (let y = 0; y < altura; y++) for (let x = 0; x < largura; x++) {
      if (tile(x, y) === '+' && [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => tile(x + dx, y + dy) === pai)) portas.push({ x, y });
    }
    const dist = (b) => Math.min(...portas.map((q) => Math.abs(q.x - b.fora.x) + Math.abs(q.y - b.fora.y)));
    const passagem = lista.filter((b) => andavel(b.fora.x, b.fora.y)).sort((a, b) => dist(a) - dist(b))[0];
    for (const b of lista) if (b !== passagem) vidros.push({ eixo: b.eixo, x: b.x, y: b.y });
  }
  return { largura, altura, tile, obj, andavel, pisosDaSala, cadeiras, mesas, alcancaveis, postos, vidros, estacoes };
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
