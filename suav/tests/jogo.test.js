import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIPOS_EVENTO } from '../src/logica/dados.js';
import {
  criarSorteio, novoJogo, aceitarPedido, alternarEscala, previsao, encerrarDia, treinar,
  melhorarEquipamento, contratar, dispensar, tecnicoLivreNoDia,
} from '../src/logica/jogo.js';

// Um "jogador automático" simples: aceita tudo e escala os mais descansados.
function jogarSozinho(semente, dias) {
  const s = criarSorteio(semente);
  const e = novoJogo(s);
  for (let d = 0; d < dias && !e.fim; d++) {
    for (const p of [...e.pedidos]) aceitarPedido(e, p.id);
    for (const ev of e.agenda) {
      const [min] = TIPOS_EVENTO[ev.tipo].equipe;
      const livres = e.equipe.filter((t) => tecnicoLivreNoDia(e, t.id, ev.dia, ev.id) && !ev.escala.includes(t.id))
        .sort((a, b) => b.energia - a.energia);
      while (ev.escala.length < min && livres.length) alternarEscala(e, ev.id, livres.shift().id);
    }
    encerrarDia(e, s);
  }
  return e;
}

test('o jogo começa com equipe, reconhecimento e pedidos', () => {
  const e = novoJogo(criarSorteio(1));
  assert.equal(e.equipe.length, 2);
  assert.ok(e.reconhecimento > 0);
  assert.ok(e.pedidos.length >= 2);
  assert.equal(e.candidatos.length, 3);
});

test('o mesmo número de sorteio gera o mesmo jogo', () => {
  assert.deepEqual(jogarSozinho(7, 30), jogarSozinho(7, 30));
});

test('um técnico não pode estar em dois eventos no mesmo dia nem passar do máximo', () => {
  const s = criarSorteio(3);
  const e = novoJogo(s);
  const [a, b] = e.pedidos;
  aceitarPedido(e, a.id);
  aceitarPedido(e, b.id);
  b.dia = a.dia;
  const tec = e.equipe[0].id;
  assert.ok(alternarEscala(e, a.id, tec).ok);
  assert.equal(alternarEscala(e, b.id, tec).ok, false);
  assert.ok(alternarEscala(e, a.id, tec).ok); // tirar de novo
  assert.deepEqual(a.escala, []);
});

test('evento sem ninguém escalado é um desastre e tira reputação', () => {
  const s = criarSorteio(4);
  const e = novoJogo(s);
  const p = e.pedidos[0];
  aceitarPedido(e, p.id);
  assert.ok(previsao(e, p).qualidade <= 10);
  const rep = e.reputacao;
  while (e.dia <= p.dia) encerrarDia(e, s);
  const r = e.historico.find((h) => h.id === p.id);
  assert.equal(r.conceito.classe, 'ruim');
  assert.ok(e.reputacao < rep);
});

test('curso e equipamento custam reconhecimento e melhoram a equipe', () => {
  const s = criarSorteio(5);
  const e = novoJogo(s);
  const t = e.equipe[0];
  const antes = t.atributos.reparo;
  e.reconhecimento = 500;
  const antesR = e.reconhecimento;
  assert.ok(treinar(e, t.id, 'reparo').ok);
  assert.ok(e.reconhecimento < antesR);
  for (let i = 0; i < 3; i++) encerrarDia(e, s);
  assert.equal(t.atributos.reparo, Math.min(10, antes + 2));
  assert.ok(melhorarEquipamento(e, 'audio').ok);
  assert.equal(e.equipamentos.audio, 2);
});

test('contratar e dispensar mexem na equipe', () => {
  const e = novoJogo(criarSorteio(6));
  e.reconhecimento = 0;
  assert.equal(contratar(e, e.candidatos[0].id).ok, false); // sem Reconhecimento não vem ninguém
  e.reconhecimento = 500;
  assert.ok(contratar(e, e.candidatos[0].id).ok);
  assert.ok(e.reconhecimento < 500);
  assert.equal(e.equipe.length, 3);
  assert.ok(dispensar(e, e.equipe[2].id).ok);
  assert.equal(e.equipe.length, 2);
});

test('eventos bem feitos dão Reconhecimento', () => {
  const e = jogarSozinho(11, 20);
  assert.ok(e.historico.some((h) => h.ganho > 0));
  assert.ok(e.reconhecimento > 60);
});

test('um jogador cuidadoso consegue sobreviver aos primeiros dois meses na maioria das partidas', () => {
  let vivos = 0;
  for (let semente = 1; semente <= 20; semente++) if (!jogarSozinho(semente, 40).fim) vivos++;
  assert.ok(vivos >= 14, `só ${vivos} de 20 sobreviveram`);
});

test('plenário e auditório têm um evento por dia; as salas multiuso, até cinco', async () => {
  const { salaLivre } = await import('../src/logica/jogo.js');
  const e = novoJogo(criarSorteio(8));
  e.pedidos = [];
  const dia = e.dia + 3;
  e.agenda.push({ id: 'a', tipo: 'plenario', sala: 'p', dia, escala: [] });
  assert.equal(salaLivre(e, 'plenario', dia), null);
  assert.equal(salaLivre(e, 'plenario', dia + 1), 'p');
  for (const s of ['1', '2', '3', '4']) e.agenda.push({ id: s, tipo: 'comissao', sala: s, dia, escala: [] });
  assert.equal(salaLivre(e, 'multiuso', dia), '5');
  e.agenda.push({ id: '5', tipo: 'comissao', sala: '5', dia, escala: [] });
  assert.equal(salaLivre(e, 'multiuso', dia), null);
});

test('o mapa tem todas as salas e dá para andar da sala do setor até cada uma', async () => {
  const { carregarMapa, caminho, SALAS } = await import('../src/mapa/planta.js');
  const m = carregarMapa();
  const base = m.pisosDaSala.s[0];
  for (const sala of ['p', 'a', '1', '2', '3', '4', '5', 's', 'r', 'd']) {
    assert.ok(SALAS[sala], sala);
    assert.ok(m.pisosDaSala[sala]?.length > 0, `sem piso em ${sala}`);
    assert.ok(caminho(m, base, m.pisosDaSala[sala].at(-1)), `sem caminho até ${sala}`);
  }
  assert.ok(m.cadeiras.p.length >= 20 && m.cadeiras.a.length >= 20, 'plenário e auditório são grandes');
});

test('cada servidor tem os 8 atributos, de 1 a 10', async () => {
  const { LISTA_ATRIBUTOS } = await import('../src/logica/dados.js');
  assert.deepEqual(LISTA_ATRIBUTOS, ['foco', 'relacionamento', 'audio', 'video', 'reparo', 'projetos', 'organizacao', 'pontualidade']);
  const e = novoJogo(criarSorteio(9));
  for (const t of [...e.equipe, ...e.candidatos]) {
    for (const a of LISTA_ATRIBUTOS) assert.ok(t.atributos[a] >= 1 && t.atributos[a] <= 10, `${a} = ${t.atributos[a]}`);
  }
});

test('pontualidade, reparo e relacionamento fazem diferença no resultado', async () => {
  const { realizarEvento } = await import('../src/logica/jogo.js');
  // Mesmo evento 300 vezes com uma equipe "caprichada" e outra "enrolada" nos atributos de jeito.
  function rodar(valor) {
    let soma = 0, atrasos = 0;
    for (let i = 0; i < 300; i++) {
      const s = criarSorteio(1000 + i);
      const e = novoJogo(s);
      for (const t of e.equipe) for (const a of ['foco', 'relacionamento', 'reparo', 'organizacao', 'pontualidade']) t.atributos[a] = valor;
      const ev = { id: 'x', tipo: 'audiencia', sala: 'a', dia: e.dia, solicitante: 'Comissão', titulo: 't', escala: e.equipe.map((t) => t.id) };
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
