import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JOGADORES, JOGADOR_POR_ID, LENDAS, TODOS_JOGADORES, jogadoresDaEra } from '../src/dados/jogadores.js';
import { POSICOES } from '../src/dados/posicoes.js';
import { NOME_PAIS } from '../src/dados/paises.js';
import { motivoEntrosamento } from '../src/dados/rivalidades.js';
import { escolherReservas } from '../src/logica/reservas.js';

const lenda = (curto) => LENDAS.find((j) => j.curto === curto);
const semAcento = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

test('as lendas são 210 (21 por posição), com ids únicos e sem repetir ninguém dos Atuais', () => {
  assert.equal(LENDAS.length, 210);
  assert.equal(new Set(TODOS_JOGADORES.map((j) => j.id)).size, 420);
  for (const pos of Object.keys(POSICOES)) assert.equal(LENDAS.filter((j) => j.pos === pos).length, 21, pos);
  const atuais = new Set(JOGADORES.flatMap((j) => [semAcento(j.nome), semAcento(j.curto)]));
  for (const l of LENDAS) {
    assert.ok(!atuais.has(semAcento(l.nome)) && !atuais.has(semAcento(l.curto)), l.nome);
    assert.ok(NOME_PAIS[l.pais], `país de ${l.nome}`);
    assert.ok(l.selecao[0] <= l.selecao[1] && l.carreira.length > 0, l.nome);
    assert.equal(JOGADOR_POR_ID[l.id], l);
  }
  assert.equal(jogadoresDaEra('lendas'), LENDAS);
  assert.equal(jogadoresDaEra('atuais'), JOGADORES);
});

test('lendas da mesma seleção só se entrosam se jogaram nela na mesma época', () => {
  assert.equal(motivoEntrosamento(lenda('Ronaldo'), lenda('Romário')), 'verde'); // Copa de 1994
  assert.equal(motivoEntrosamento(lenda('Branco'), lenda('Thiago Silva')), null); // épocas diferentes
  assert.equal(motivoEntrosamento(lenda('Xavi'), lenda('Iniesta')), 'roxo'); // muitos anos juntos no Barcelona
});

test('os reservas saem da mesma época de cada time', () => {
  const pega = (lista, pos, n) => lista.filter((j) => j.pos === pos).slice(0, n).map((j) => j.id);
  const titulares = (lista) => [...pega(lista, 'GOL', 1), ...pega(lista, 'LE', 1), ...pega(lista, 'ZAG', 2), ...pega(lista, 'LD', 1), ...pega(lista, 'VOL', 1), ...pega(lista, 'MC', 2), ...pega(lista, 'PE', 1), ...pega(lista, 'ATA', 1), ...pega(lista, 'PD', 1)];
  const times = [
    { nome: 'A', cor: 0, formacao: '4-3-3', era: 'lendas', titulares: titulares(LENDAS), reservas: [] },
    { nome: 'B', cor: 0, formacao: '4-3-3', era: 'atuais', titulares: titulares(JOGADORES), reservas: [] },
  ];
  const [ra, rb] = escolherReservas(times, JOGADOR_POR_ID);
  assert.ok(ra.every((j) => j.lenda), 'reservas das lendas');
  assert.ok(rb.every((j) => !j.lenda), 'reservas dos atuais');
});
