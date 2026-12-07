import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIPOS_EVENTO, LISTA_ATRIBUTOS } from '../src/logica/dados.js';
import {
  criarSorteio, novoJogo, alternarEscala, previsao, treinar, contratar, dispensar,
  tecnicoLivre, iniciarDia, realizarTurno, jogarDia, salaLivre, realizarEvento, fimDeSemana, diaDaSemana, dataDoDia,
} from '../src/logica/jogo.js';
import { carregarMapa, caminho, SALAS } from '../src/mapa/planta.js';

// Um "gestor automático" simples: escala os mais descansados no mínimo de cada evento do dia.
function escalarTudo(e) {
  for (const ev of e.agenda.filter((x) => x.dia === e.dia)) {
    const [min] = TIPOS_EVENTO[ev.tipo].equipe;
    const livres = e.equipe.filter((t) => tecnicoLivre(e, t.id, ev.dia, ev.id) && !ev.escala.includes(t.id))
      .sort((a, b) => b.energia - a.energia);
    while (ev.escala.length < min && livres.length) alternarEscala(e, ev.id, livres.shift().id);
  }
}
function jogarSozinho(semente, dias) {
  const s = criarSorteio(semente);
  const e = novoJogo(s);
  for (let d = 0; d < dias && !e.fim; d++) {
    escalarTudo(e);
    jogarDia(e, s);
  }
  return e;
}

test('o jogo começa numa segunda-feira, em planejamento, com equipe, reconhecimento e agenda', () => {
  const e = novoJogo(criarSorteio(1));
  assert.equal(diaDaSemana(e.dia), 0);
  assert.equal(e.fase, 'planejamento');
  assert.equal(e.equipe.length, 3);
  assert.ok(e.reconhecimento > 0);
  assert.ok(e.agenda.every((ev) => ev.dia === e.dia && ev.turno >= 0 && ev.turno <= 2));
  assert.equal(e.candidatos.length, 3);
});

test('o mesmo número de sorteio gera o mesmo jogo', () => {
  assert.deepEqual(jogarSozinho(7, 30), jogarSozinho(7, 30));
});

test('o dia roda em 3 turnos e, depois da noite, a agenda de amanhã é lançada', () => {
  const s = criarSorteio(2);
  const e = novoJogo(s);
  escalarTudo(e);
  assert.ok(iniciarDia(e));
  assert.equal(alternarEscala(e, e.agenda[0]?.id ?? 'x', e.equipe[0].id).ok, false); // escala fechada
  assert.equal(realizarTurno(e, s).turno, 0);
  assert.equal(realizarTurno(e, s).turno, 1);
  const noite = realizarTurno(e, s);
  assert.equal(noite.turno, 2);
  assert.ok(noite.fimDoDia);
  assert.equal(e.dia, 2);
  assert.equal(e.fase, 'planejamento');
  assert.ok(e.agenda.every((ev) => ev.dia === 2));
});

test('cada servidor trabalha só um turno por dia', () => {
  const s = criarSorteio(3);
  const e = novoJogo(s);
  e.agenda = [];
  const mk = (id, turno, sala) => ({ id, tipo: 'comissao', sala, dia: e.dia, turno, escala: [], titulo: id });
  e.agenda.push(mk('a', 0, '1'), mk('b', 2, '2'));
  const tec = e.equipe[0].id;
  assert.ok(alternarEscala(e, 'a', tec).ok);
  assert.equal(alternarEscala(e, 'b', tec).ok, false);
  assert.ok(alternarEscala(e, 'a', tec).ok); // tirar de novo
  assert.ok(alternarEscala(e, 'b', tec).ok);
});

test('eventos de dois turnos viram duas partes seguidas no mesmo espaço', () => {
  const partes = [];
  // Com equipe de 6 (um evento de dois turnos precisa de uma equipe para cada parte).
  for (let semente = 1; semente <= 40; semente++) {
    const s = criarSorteio(semente);
    const e = novoJogo(s);
    e.equipe.push(...e.candidatos.splice(0, 3));
    e.reputacao = 30;
    for (let d = 0; d < 25 && !e.fim; d++) { escalarTudo(e); jogarDia(e, s); }
    partes.push(...e.historico.filter((h) => h.parte));
  }
  assert.ok(partes.length > 0, 'nenhum evento de dois turnos apareceu');
  for (const p2 of partes.filter((h) => h.parte === 2)) {
    assert.ok(p2.turno >= 1);
  }
});

test('fim de semana tem bem menos eventos que dia útil', () => {
  let util = 0, fds = 0, diasUteis = 0, diasFds = 0;
  for (let semente = 1; semente <= 10; semente++) {
    const s = criarSorteio(semente);
    const e = novoJogo(s);
    for (let d = 0; d < 28; d++) {
      const n = new Set(e.agenda.filter((x) => x.dia === e.dia).map((x) => x.grupo)).size;
      if (fimDeSemana(e.dia)) { fds += n; diasFds++; } else { util += n; diasUteis++; }
      escalarTudo(e);
      jogarDia(e, s);
    }
  }
  assert.ok(fds / diasFds < (util / diasUteis) / 2, `${fds / diasFds} x ${util / diasUteis}`);
});

test('evento sem ninguém escalado é um desastre e tira reputação', () => {
  const s = criarSorteio(4);
  const e = novoJogo(s);
  e.agenda = [{ id: 'z', tipo: 'comissao', sala: '1', dia: e.dia, turno: 0, escala: [], titulo: 'z', solicitante: 'Comissão' }];
  assert.ok(previsao(e, e.agenda[0]).qualidade <= 10);
  const rep = e.reputacao;
  jogarDia(e, s);
  assert.equal(e.historico.find((h) => h.id === 'z').conceito.classe, 'ruim');
  assert.ok(e.reputacao < rep);
});

test('curso e equipamento custam reconhecimento e melhoram a equipe', () => {
  const s = criarSorteio(5);
  const e = novoJogo(s);
  e.reconhecimento = 500;
  const t = e.equipe[0];
  const antes = t.atributos.reparo;
  assert.ok(treinar(e, t.id, 'reparo').ok);
  assert.ok(e.reconhecimento < 500);
  assert.equal(treinar(e, t.id, 'pontualidade').ok, false);
  for (let i = 0; i < 3; i++) { escalarTudo(e); jogarDia(e, s); }
  assert.equal(t.atributos.reparo, Math.min(10, antes + 2));

});

test('trazer e dispensar servidores mexem na equipe', () => {
  const e = novoJogo(criarSorteio(6));
  e.reconhecimento = 0;
  assert.equal(contratar(e, e.candidatos[0].id).ok, false); // sem Reconhecimento não vem ninguém
  e.reconhecimento = 500;
  assert.ok(contratar(e, e.candidatos[0].id).ok);
  assert.ok(e.reconhecimento < 500);
  assert.equal(e.equipe.length, 4);
  assert.ok(dispensar(e, e.equipe[3].id).ok);
  assert.equal(e.equipe.length, 3);
});

test('eventos bem feitos dão Reconhecimento', () => {
  const e = jogarSozinho(11, 20);
  assert.ok(e.historico.some((h) => h.ganho > 0));
  assert.ok(e.reconhecimento > 60);
});

test('um gestor cuidadoso sobrevive aos dois primeiros meses na maioria das partidas', () => {
  let vivos = 0;
  for (let semente = 1; semente <= 20; semente++) if (!jogarSozinho(semente, 60).fim) vivos++;
  assert.ok(vivos >= 14, `só ${vivos} de 20 sobreviveram`);
});

test('plenário e auditório têm um evento por turno; as salas multiuso, até cinco', () => {
  const e = novoJogo(criarSorteio(8));
  e.agenda = [];
  const dia = e.dia + 3;
  e.agenda.push({ id: 'a', tipo: 'plenario', sala: 'p', dia, turno: 1, escala: [] });
  assert.equal(salaLivre(e, 'plenario', dia, 1), null);
  assert.equal(salaLivre(e, 'plenario', dia, 0), 'p');
  assert.equal(salaLivre(e, 'plenario', dia, 0, 1), null); // dois turnos esbarram na sessão da tarde
  for (const s of ['1', '2', '3', '4']) e.agenda.push({ id: s, tipo: 'comissao', sala: s, dia, turno: 0, escala: [] });
  assert.equal(salaLivre(e, 'multiuso', dia, 0), '5');
  e.agenda.push({ id: '5', tipo: 'comissao', sala: '5', dia, turno: 0, escala: [] });
  assert.equal(salaLivre(e, 'multiuso', dia, 0), null);
  assert.equal(salaLivre(e, 'multiuso', dia, 1), '1');
});

test('o mapa tem todas as salas e dá para andar da sala do setor até cada uma', () => {
  const m = carregarMapa();
  const base = m.pisosDaSala.s[0];
  for (const sala of ['p', 'a', '1', '2', '3', '4', '5', 's', 'r', 'd', 'g', 'o', 'h']) {
    assert.ok(SALAS[sala], sala);
    assert.ok(m.pisosDaSala[sala]?.length > 0, `sem piso em ${sala}`);
    assert.ok(caminho(m, base, m.pisosDaSala[sala].at(-1)), `sem caminho até ${sala}`);
  }
  assert.ok(m.cadeiras.p.length >= 20 && m.cadeiras.a.length >= 20, 'plenário e auditório são grandes');
  // Mesa diretora / palco com 5 lugares e os postos de operação dentro das cabines.
  for (const sala of ['p', 'a']) assert.equal(m.mesas[sala]?.length, 5, `mesa de ${sala}`);
  for (const sala of ['1', '2', '3', '4', '5']) {
    assert.equal(m.mesas[sala]?.length, 4, `mesa de ${sala}`); // multiuso: mesa de 4
    assert.equal(m.cadeiras[sala]?.length, 20, `plateia de ${sala}`); // 4 fileiras de 5
  }
  // Sala do SUAV: 2 mesas de projeto fixas e estações de trabalho que aparecem conforme o tamanho da equipe.
  assert.ok(m.postos.s.projeto0 && m.postos.s.projeto1, 'duas mesas de projeto');
  assert.ok(m.estacoes.length >= 12, 'estações para a equipe crescer');
  for (const q of Object.values(m.postos.s)) assert.ok(m.alcancaveis.has(`${q.x},${q.y}`), 'dá para sentar em toda mesa do SUAV');
  // Cabines grandes: 3 assentos (mesa, PC e apoio). Multiuso: 2 assentos (mesa e PC).
  for (const [sala, postos] of [['p', ['audio', 'video', 'apoio']], ['a', ['audio', 'video', 'apoio']], ['1', ['av', 'apoio']], ['5', ['av', 'apoio']]]) {
    assert.deepEqual(Object.keys(m.postos[sala]).sort(), [...postos].sort(), `assentos da cabine de ${sala}`);
    for (const posto of postos) {
      const q = m.postos[sala]?.[posto];
      assert.ok(q, `posto ${posto} em ${sala}`);
      assert.ok(SALAS[m.tile(q.x, q.y)].nome === 'Cabine', `o operador de ${sala} fica na cabine`);
    }
  }
});

test('cada servidor tem os 8 atributos, de 1 a 10', () => {
  assert.deepEqual(LISTA_ATRIBUTOS, ['foco', 'relacionamento', 'audio', 'video', 'reparo', 'projetos', 'organizacao', 'pontualidade']);
  const e = novoJogo(criarSorteio(9));
  for (const t of [...e.equipe, ...e.candidatos]) {
    for (const a of LISTA_ATRIBUTOS) assert.ok(t.atributos[a] >= 1 && t.atributos[a] <= 10, `${a} = ${t.atributos[a]}`);
  }
});

test('pontualidade, reparo e relacionamento fazem diferença no resultado', () => {
  function rodar(valor) {
    let soma = 0, atrasos = 0;
    for (let i = 0; i < 300; i++) {
      const s = criarSorteio(1000 + i);
      const e = novoJogo(s);
      for (const t of e.equipe) for (const a of ['foco', 'relacionamento', 'reparo', 'organizacao', 'pontualidade']) t.atributos[a] = valor;
      const ev = { id: 'x', tipo: 'audiencia', sala: 'a', dia: e.dia, turno: 0, solicitante: 'Comissão', titulo: 't', escala: e.equipe.slice(0, 3).map((t) => t.id) };
      const r = realizarEvento(e, ev, s);
      soma += r.qualidade;
      atrasos += r.incidentes.filter((x) => x.area === 'pontualidade').length;
    }
    return { media: soma / 300, atrasos };
  }
  const bom = rodar(10), ruim = rodar(1);
  assert.equal(bom.atrasos, 0);
  assert.ok(ruim.atrasos > 50, `atrasos: ${ruim.atrasos}`);
  assert.ok(bom.media > ruim.media + 5, `${bom.media} x ${ruim.media}`);
});

test('o calendário começa em 1º de fevereiro', () => {
  assert.equal(dataDoDia(1).toISOString().slice(0, 10), '2027-02-01');
  assert.equal(diaDaSemana(6), 5); // sábado
});

test('eventos chegam com recursos conhecidos (no máximo um de mídias e um de música)', async () => {
  const { RECURSOS } = await import('../src/logica/dados.js');
  let com = 0, total = 0;
  for (let semente = 1; semente <= 20; semente++) {
    const e = jogarSozinho(semente, 10);
    for (const ev of e.agenda) {
      total++;
      if (ev.recursos.length) com++;
      for (const g of ['midias', 'musica']) assert.ok(ev.recursos.filter((id) => RECURSOS[id].grupo === g).length <= 1);
    }
  }
  assert.ok(com > total / 3, `${com} de ${total}`);
});

// Monta um dia com os eventos dados no turno da manhã, já em operação, com tudo garantindo imprevistos.
async function diaDeTeste(semente, eventos, montar) {
  const { alternarSuporte } = await import('../src/logica/jogo.js');
  const s = criarSorteio(semente);
  const e = novoJogo(s);
  e.equipe.push(...e.candidatos.splice(0, 3));
  const base = { dia: e.dia, turno: 0, recursos: [], solicitante: 'Comissão' };
  e.agenda = eventos.map((x) => ({ ...base, escala: [], titulo: x.id, ...x }));
  for (const t of e.equipe) t.atributos.foco = 1;
  
  montar(e, { alternarSuporte });
  iniciarDia(e);
  return { e, s };
}

test('o suporte do turno ocupa o turno do servidor, e é o gestor quem decide mandá-lo', async () => {
  const { alternarSuporte, abrirTurno, fecharTurno, opcoesImprevisto, designarImprevisto } = await import('../src/logica/jogo.js');
  const e0 = novoJogo(criarSorteio(21));
  const [a0, b0] = e0.equipe;
  assert.ok(alternarSuporte(e0, 1, a0.id).ok);
  assert.equal(alternarSuporte(e0, 0, a0.id).ok, false); // já tem turno
  e0.agenda = [{ id: 'z', tipo: 'comissao', sala: '1', dia: e0.dia, turno: 1, escala: [], titulo: 'z', solicitante: 'Comissão', recursos: [], postos: { av: null } }];
  assert.equal(alternarEscala(e0, 'z', a0.id).ok, false);
  assert.ok(alternarEscala(e0, 'z', b0.id).ok);

  let semDecisao = 0, comDecisao = 0, descobertos = 0, total = 0;
  for (let i = 0; i < 80; i++) {
    for (const decide of [false, true]) {
      const { e, s } = await diaDeTeste(i, [{ id: 'z', tipo: 'comissao', sala: '1', postos: { av: null } }], (e, f) => {
        const [a, b] = e.equipe;
        f.alternarSuporte(e, 0, a.id);
        alternarEscala(e, 'z', b.id);
      });
      const pend = abrirTurno(e, s);
      if (decide) for (const p of pend) {
        const sup = opcoesImprevisto(e, p.evento, p.idx).find((o) => o.origem === 'suporte');
        if (sup) assert.ok(designarImprevisto(e, p.evento, p.idx, sup.quem).ok);
      }
      const r = fecharTurno(e, s);
      const ims = r.eventos[0].imprevistos;
      total += ims.length;
      if (decide) comDecisao += ims.filter((x) => x.suporte).length;
      else { semDecisao += ims.filter((x) => x.suporte).length; descobertos += ims.filter((x) => x.descoberto.length === 2).length; }
    }
  }
  assert.ok(total > 10, `imprevistos: ${total}`);
  assert.equal(semDecisao, 0, 'sem o gestor mandar, o suporte não sai da sala');
  assert.ok(comDecisao > 5, `suporte mandado: ${comDecisao}`);
  // Sem suporte, o operador do posto unificado resolve e deixa áudio e vídeo sem ninguém.
  assert.ok(descobertos > 5, `descobertos: ${descobertos}`);
});

test('cabines: plenário e auditório têm posto de áudio e de vídeo; multiuso tem um posto unificado', async () => {
  const { definirPosto, postoDoServidor, sortearRecursos } = await import('../src/logica/jogo.js');
  const e = novoJogo(criarSorteio(5));
  const [a, b, c] = e.equipe;
  e.agenda = [
    { id: 'p', tipo: 'plenario', sala: 'p', dia: e.dia, turno: 1, escala: [], titulo: 'p', solicitante: 'Mesa', recursos: [], postos: { audio: null, video: null } },
    { id: 'm', tipo: 'comissao', sala: '1', dia: e.dia, turno: 0, escala: [], titulo: 'm', solicitante: 'Comissão', recursos: [], postos: { av: null } },
  ];
  a.atributos.audio = 9; a.atributos.video = 2;
  b.atributos.audio = 2; b.atributos.video = 9;
  // Cada um senta no posto que combina com ele; o terceiro fica de apoio.
  assert.ok(alternarEscala(e, 'p', b.id).ok);
  assert.ok(alternarEscala(e, 'p', a.id).ok);
  assert.ok(alternarEscala(e, 'p', c.id).ok);
  const p = e.agenda[0];
  assert.deepEqual(p.postos, { audio: a.id, video: b.id });
  assert.equal(postoDoServidor(p, c.id), null);
  // Trocar de posto: quem estava lá vai para o lugar antigo.
  const antes = previsao(e, p).porArea.audio;
  assert.ok(definirPosto(e, 'p', b.id, 'audio').ok);
  assert.deepEqual(p.postos, { audio: b.id, video: a.id });
  assert.ok(previsao(e, p).porArea.audio < antes, 'o operador de áudio é quem pesa no áudio');
  // Ir para o apoio deixa o posto vazio, e a previsão avisa.
  assert.ok(definirPosto(e, 'p', a.id, null).ok);
  assert.deepEqual(previsao(e, p).postosSemNinguem, ['video']);
  // Multiuso: posto único, e se o operador larga o posto para resolver um imprevisto, áudio e vídeo ficam sem ninguém.
  alternarEscala(e, 'p', c.id);
  assert.ok(alternarEscala(e, 'm', c.id).ok);
  assert.deepEqual(e.agenda[1].postos, { av: c.id });
  let ambos = 0;
  for (let i = 0; i < 300; i++) {
    const r = realizarEvento(e, { ...e.agenda[1], id: 'm' + i }, criarSorteio(i), { suporte: [], usos: new Map() });
    ambos += r.imprevistos.filter((x) => x.descoberto.length === 2).length;
  }
  assert.ok(ambos > 5, `posto unificado descoberto: ${ambos}`);
  // Música é bem mais comum no Plenário e no Auditório do que nas salas multiuso e nos externos.
  const s = criarSorteio(3);
  const musica = (tipo) => Array.from({ length: 400 }, () => sortearRecursos(s, tipo)).filter((l) => l.some((id) => id.startsWith('musica'))).length;
  assert.ok(musica('seminario') > musica('externo_m'));
  assert.equal(musica('comissao'), 0);
});

test('cabines comportam 3 (plenário e auditório) ou 2 (multiuso); dá para puxar gente de outro espaço', async () => {
  const { maxEquipe, abrirTurno, fecharTurno, opcoesImprevisto, designarImprevisto } = await import('../src/logica/jogo.js');
  assert.equal(maxEquipe('plenario'), 3);
  assert.equal(maxEquipe('solene'), 3);
  assert.equal(maxEquipe('audiencia'), 3);
  assert.equal(maxEquipe('comissao'), 2);
  assert.ok(maxEquipe('externo_g') >= 4); // externo não tem cabine
  let puxou = 0, cedeu = 0;
  for (let i = 0; i < 80; i++) {
    const { e, s } = await diaDeTeste(i, [
      { id: 'x', tipo: 'comissao', sala: '1', postos: { av: null } },
      { id: 'y', tipo: 'comissao', sala: '2', postos: { av: null } },
    ], (e) => {
      const [a, b, c, d] = e.equipe;
      assert.ok(alternarEscala(e, 'x', a.id).ok);
      assert.ok(alternarEscala(e, 'x', b.id).ok);
      assert.equal(alternarEscala(e, 'x', c.id).ok, false); // cabine cheia
      assert.ok(alternarEscala(e, 'y', c.id).ok);
      assert.ok(alternarEscala(e, 'y', d.id).ok);
    });
    const [, , c] = e.equipe;
    for (const p of abrirTurno(e, s).filter((p) => p.evento === 'x')) {
      const ops = opcoesImprevisto(e, p.evento, p.idx);
      const daSala2 = ops.find((o) => o.origem === 'outro' && o.quem === c.id); // c é o operador da sala 2
      if (daSala2 && designarImprevisto(e, p.evento, p.idx, c.id).ok) puxou++;
      // A mesma pessoa de outro espaço não atende dois imprevistos ao mesmo tempo.
      break;
    }
    const r = fecharTurno(e, s);
    const y = r.eventos.find((x) => x.id === 'y');
    const x = r.eventos.find((x) => x.id === 'x');
    if (x.imprevistos.some((i) => i.deOutraCabine)) assert.ok(y.incidentes.some((i) => i.area === 'outro'), 'a sala 2 ficou sem o operador');
    cedeu += y.incidentes.filter((i) => i.area === 'outro').length;
  }
  assert.ok(puxou > 3, `puxou: ${puxou}`);
  assert.equal(cedeu, puxou);
});

test('cada servidor tem felicidade (0 a 100), que por enquanto não muda', () => {
  const s = criarSorteio(4);
  const e = novoJogo(s);
  assert.ok(e.equipe.every((t) => t.felicidade >= 0 && t.felicidade <= 100));
  assert.ok(e.candidatos.every((t) => typeof t.felicidade === 'number'));
  const antes = e.equipe.map((t) => t.felicidade);
  for (let d = 0; d < 10; d++) { escalarTudo(e); jogarDia(e, s); }
  assert.deepEqual(e.equipe.slice(0, 3).map((t) => t.felicidade), antes);
});

test('evento externo: sem imprevistos, com a van para carregar já no planejamento', async () => {
  const { sortearRecursos } = await import('../src/logica/jogo.js');
  const s = criarSorteio(9);
  for (const [tipo, van] of [['externo_p', 'van_pequena'], ['externo_m', 'van_media'], ['externo_g', 'van_grande']]) {
    for (let i = 0; i < 20; i++) assert.ok(sortearRecursos(s, tipo).includes(van));
  }
  const e = novoJogo(s);
  for (const t of e.equipe) t.atributos.foco = 1;
  
  let imprevistos = 0;
  for (let i = 0; i < 200; i++) {
    const ev = { id: 'x' + i, tipo: 'externo_m', sala: 'externo', lugar: 'numa praça', dia: e.dia, turno: 0, escala: [e.equipe[0].id], titulo: 'x', solicitante: 'Gabinete', recursos: ['van_media'], postos: { audio: e.equipe[0].id, video: null } };
    imprevistos += realizarEvento(e, ev, criarSorteio(i)).imprevistos.length;
  }
  assert.equal(imprevistos, 0);
});

test('evoluções: por espaço, uma de cada vez, com recurso e projeto elaborado no posto de projeto', async () => {
  const { EVOLUCOES, ESPACOS_EVOLUCAO } = await import('../src/logica/dados.js');
  const { bonusEquipamento, iniciarProjeto, alternarProjeto, precoProjeto, alternarSuporte, nivelNoEspaco } = await import('../src/logica/jogo.js');
  assert.deepEqual(Object.keys(EVOLUCOES), ['mesa', 'micSemFio', 'micComFio', 'exibicao', 'computador', 'sinal']);
  assert.equal(EVOLUCOES.exibicao.niveis.length, 4);
  const s = criarSorteio(2);
  const e = novoJogo(s);
  // Todas as salas começam no nível 1 de tudo.
  for (const esp of Object.keys(ESPACOS_EVOLUCAO)) for (const l of Object.keys(EVOLUCOES)) assert.equal(nivelNoEspaco(e, esp, l), 1);
  e.agenda = [];
  e.reconhecimento = 0;
  assert.equal(iniciarProjeto(e, 'p', 'exibicao').ok, false); // sem recurso
  e.reconhecimento = 5000;
  assert.ok(precoProjeto(e, '1', 'exibicao') < precoProjeto(e, 'p', 'exibicao')); // sala pequena custa menos
  const [a, b, c] = e.equipe;
  assert.equal(alternarProjeto(e, 0, a.id).ok, false); // sem projeto
  assert.ok(iniciarProjeto(e, 'p', 'exibicao').ok);
  assert.equal(iniciarProjeto(e, 'a', 'mesa').ok, false); // um projeto por vez
  assert.equal(e.projeto.nivel, 2); // não pula nível: do projetor antigo vai para o laser
  const video = bonusEquipamento(e, 'video', 'p');
  // Posto de projeto: até 2 por turno, e conta como o turno do servidor.
  assert.ok(alternarProjeto(e, 0, a.id).ok);
  assert.ok(alternarProjeto(e, 0, b.id).ok);
  assert.equal(alternarProjeto(e, 0, c.id).ok, false);
  assert.equal(alternarSuporte(e, 1, a.id).ok, false);
  a.atributos.projetos = 10; b.atributos.projetos = 10;
  let dias = 0;
  while (e.projeto && dias < 10) {
    for (const t of [a, b]) alternarProjeto(e, 0, t.id);
    jogarDia(e, s); dias++;
    e.agenda = [];
  }
  assert.equal(e.projeto, null);
  assert.equal(nivelNoEspaco(e, 'p', 'exibicao'), 2);
  assert.equal(nivelNoEspaco(e, 'a', 'exibicao'), 1); // só no espaço do projeto
  assert.ok(bonusEquipamento(e, 'video', 'p') > video);
  // Sozinho e mais fraco, demora mais.
  assert.ok(iniciarProjeto(e, 'p', 'exibicao').ok);
  assert.equal(e.projeto.nivel, 3);
  a.atributos.projetos = 3;
  let diasSolo = 0;
  while (e.projeto && diasSolo < 30) { alternarProjeto(e, 0, a.id); jogarDia(e, s); diasSolo++; e.agenda = []; }
  assert.ok(diasSolo > dias, `solo ${diasSolo} x dupla ${dias}`);
});

test('equipamento evoluído reduz problemas técnicos e operacionais', async () => {
  const { prepararEvento } = await import('../src/logica/jogo.js');
  const { EVOLUCOES } = await import('../src/logica/dados.js');
  const contar = (max) => {
    const e = novoJogo(criarSorteio(1));
    if (max) for (const l of Object.keys(EVOLUCOES)) e.equipamentos.a[l] = EVOLUCOES[l].niveis.length;
    const [a, b] = e.equipe;
    let tecnicos = 0, operacionais = 0;
    for (let i = 0; i < 400; i++) {
      const ev = { id: 'x' + i, tipo: 'seminario', sala: 'a', dia: e.dia, turno: 0, escala: [a.id, b.id], titulo: 'x', solicitante: 'Escola', recursos: ['midias'], postos: { audio: a.id, video: b.id } };
      for (const im of prepararEvento(e, ev, criarSorteio(i)).imprevistos) {
        if (im.id.startsWith('falha')) tecnicos++; else operacionais++;
      }
    }
    return { tecnicos, operacionais };
  };
  const velho = contar(false), novo = contar(true);
  assert.ok(novo.tecnicos < velho.tecnicos, `técnicos ${velho.tecnicos} -> ${novo.tecnicos}`);
  assert.ok(novo.operacionais < velho.operacionais, `operacionais ${velho.operacionais} -> ${novo.operacionais}`);
});

test('computador: em todas as cabines, e o da sala do setor acelera os projetos', async () => {
  const { iniciarProjeto, rendimentoProjeto, nivelNoEspaco } = await import('../src/logica/jogo.js');
  const e = novoJogo(criarSorteio(3));
  for (const esp of ['p', 'a', '1', '5', 'externo', 's']) assert.equal(e.equipamentos[esp].computador, 1);
  assert.equal(e.equipamentos.s.mesa, undefined); // a sala do setor só tem o computador do posto de projeto
  e.reconhecimento = 1000;
  assert.equal(iniciarProjeto(e, 's', 'mesa').ok, false);
  const t = e.equipe[0];
  const antes = rendimentoProjeto(t, e);
  e.equipamentos.s.computador = 3;
  assert.ok(rendimentoProjeto(t, e) > antes * 1.5);
  assert.equal(nivelNoEspaco(e, 'p', 'computador'), 1);
});

test('dificuldade crescente: a Casa pede mais eventos com o tempo, limitada pela equipe; o SEM cobra', async () => {
  const { gerarAgenda, demandaDoDia, naoLidas } = await import('../src/logica/jogo.js');
  const s = criarSorteio(11);
  const e = novoJogo(s, 'Willy');
  assert.equal(e.sem[0].tipo, 'historia');
  assert.ok(e.sem[0].texto.includes('Willy'));
  assert.equal(naoLidas(e), 1);
  // A demanda cresce com as semanas (dias úteis).
  const media = (dia) => { let t = 0; for (let i = 0; i < 300; i++) t += demandaDoDia(e, s, dia); return t / 300; };
  assert.ok(media(1 + 7 * 20) > media(1) + 3);
  // Mas a agenda nunca passa do que a equipe cobre: soma dos mínimos <= servidores disponíveis.
  for (let d = 2; d < 200; d++) {
    e.agenda = [];
    gerarAgenda(e, s, d);
    const precisa = e.agenda.reduce((x, ev) => x + TIPOS_EVENTO[ev.tipo].equipe[0], 0);
    assert.ok(precisa <= e.equipe.length, `dia ${d}: ${precisa} > ${e.equipe.length}`);
  }
  // Jogando semanas com 3 servidores, a Administração cobra crescimento.
  const j = novoJogo(criarSorteio(12));
  for (let d = 0; d < 70 && !j.fim; d++) { escalarTudo(j); jogarDia(j, criarSorteio(100 + d)); j.reputacao = Math.max(j.reputacao, 20); }
  assert.ok(j.sem.some((m) => m.tipo === 'administracao'), 'cobrança de crescer o setor');
  assert.ok(j.sem.some((m) => m.tipo === 'relatorio'), 'resumo do dia');
  // Muita gente e nenhuma evolução: alerta de tecnologia.
  const k = novoJogo(criarSorteio(13));
  for (let i = 0; i < 3; i++) k.equipe.push(...k.candidatos.splice(0, 1), ...[]);
  k.equipe.push(JSON.parse(JSON.stringify({ ...k.equipe[0], id: 'x1', nome: 'Extra Um' })));
  for (let d = 0; d < 12; d++) { escalarTudo(k); jogarDia(k, criarSorteio(200 + d)); }
  assert.ok(k.sem.some((m) => m.tipo === 'tecnologia'), 'alerta de tecnologia');
});
