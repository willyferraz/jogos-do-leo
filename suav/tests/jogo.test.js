import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIPOS_EVENTO, LISTA_ATRIBUTOS } from '../src/logica/dados.js';
import {
  criarSorteio, novoJogo, alternarEscala, previsao, treinar, melhorarEquipamento, contratar, dispensar,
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
  for (let semente = 1; semente <= 40; semente++) {
    const e = jogarSozinho(semente, 25);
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
  assert.ok(melhorarEquipamento(e, 'audio').ok);
  assert.equal(e.equipamentos.audio, 2);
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
  for (const sala of ['p', 'a', '1', '2', '3', '4', '5', 's', 'r', 'd']) {
    assert.ok(SALAS[sala], sala);
    assert.ok(m.pisosDaSala[sala]?.length > 0, `sem piso em ${sala}`);
    assert.ok(caminho(m, base, m.pisosDaSala[sala].at(-1)), `sem caminho até ${sala}`);
  }
  assert.ok(m.cadeiras.p.length >= 20 && m.cadeiras.a.length >= 20, 'plenário e auditório são grandes');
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

test('o suporte do turno ocupa o turno do servidor e resolve imprevistos', async () => {
  const { alternarSuporte } = await import('../src/logica/jogo.js');
  const s = criarSorteio(21);
  const e = novoJogo(s);
  const [a, b] = e.equipe;
  assert.ok(alternarSuporte(e, 1, a.id).ok);
  assert.equal(alternarSuporte(e, 0, a.id).ok, false); // já tem turno
  e.agenda = [{ id: 'z', tipo: 'comissao', sala: '1', dia: e.dia, turno: 1, escala: [], titulo: 'z', solicitante: 'Comissão', recursos: [] }];
  assert.equal(alternarEscala(e, 'z', a.id).ok, false);
  assert.ok(alternarEscala(e, 'z', b.id).ok);
  // Muitos sorteios: com um "faz-tudo" no suporte, ele acaba atendendo algum imprevisto.
  for (const k of Object.keys(a.atributos)) a.atributos[k] = 10;
  for (const k of Object.keys(b.atributos)) b.atributos[k] = 1;
  let atendeu = 0;
  for (let i = 0; i < 200; i++) {
    const r = realizarEvento(e, { ...e.agenda[0], id: 'z' + i }, criarSorteio(i), { suporte: [a], usos: new Map() });
    atendeu += r.imprevistos.filter((x) => x.suporte && x.quem === a.id).length;
  }
  assert.ok(atendeu > 10, `suporte atendeu ${atendeu}`);
  // Sem suporte, quem resolve é da equipe e deixa a operação descoberta.
  let descobertos = 0;
  for (let i = 0; i < 200; i++) {
    const r = realizarEvento(e, { ...e.agenda[0], id: 'w' + i }, criarSorteio(i), { suporte: [], usos: new Map() });
    descobertos += r.imprevistos.filter((x) => x.descoberto.length).length;
  }
  assert.ok(descobertos > 10, `descobertos: ${descobertos}`);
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

test('cabines comportam 3 (plenário e auditório) ou 2 (multiuso); reforço vem do suporte ou de outra cabine', async () => {
  const { maxEquipe, alternarSuporte } = await import('../src/logica/jogo.js');
  assert.equal(maxEquipe('plenario'), 3);
  assert.equal(maxEquipe('solene'), 3);
  assert.equal(maxEquipe('audiencia'), 3);
  assert.equal(maxEquipe('comissao'), 2);
  assert.ok(maxEquipe('externo_g') >= 4); // externo não tem cabine
  const s = criarSorteio(8);
  const e = novoJogo(s);
  e.equipe.push(...e.candidatos.splice(0, 3));
  const [a, b, c, d, f] = e.equipe;
  const base = { dia: e.dia, turno: 0, recursos: [], solicitante: 'Comissão' };
  e.agenda = [
    { ...base, id: 'x', tipo: 'comissao', sala: '1', escala: [], titulo: 'x', postos: { av: null } },
    { ...base, id: 'y', tipo: 'comissao', sala: '2', escala: [], titulo: 'y', postos: { av: null } },
  ];
  assert.ok(alternarEscala(e, 'x', a.id).ok);
  assert.ok(alternarEscala(e, 'x', b.id).ok);
  assert.equal(alternarEscala(e, 'x', c.id).ok, false); // cabine cheia
  assert.ok(alternarEscala(e, 'y', c.id).ok);
  assert.ok(alternarEscala(e, 'y', d.id).ok); // d fica de apoio na sala 2
  assert.ok(alternarSuporte(e, 0, f.id).ok);
  // Quem resolve na sala 1: com o apoio (b) fraco, vem o suporte; sem suporte livre, vem o apoio da sala 2.
  for (const t of [a, b, c]) for (const k of Object.keys(t.atributos)) t.atributos[k] = 1;
  for (const k of Object.keys(d.atributos)) d.atributos[k] = 10;
  for (const k of Object.keys(f.atributos)) f.atributos[k] = 10;
  let doSuporte = 0, deOutra = 0;
  for (let i = 0; i < 200; i++) {
    const ctx = { suporte: [f], usos: new Map(), outrasCabines: [{ t: d, evento: 'y', sala: 'Sala Multiuso 2' }] };
    const r = realizarEvento(e, { ...e.agenda[0], id: 'x' + i }, criarSorteio(i), ctx);
    doSuporte += r.imprevistos.filter((x) => x.suporte).length;
    deOutra += r.imprevistos.filter((x) => x.deOutraCabine).length;
  }
  assert.ok(doSuporte > 10, `suporte: ${doSuporte}`);
  assert.ok(deOutra > 0, `outra cabine: ${deOutra}`);
});
