import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JOGADORES } from '../src/dados/jogadores.js';
import { POSICOES, fatorPosicao } from '../src/dados/posicoes.js';
import { Partida, MAX_TROCAS } from '../src/logica/partida.js';
import { escalarSozinho, montarParaPartida } from '../src/logica/escalacao.js';

function rngFixo(semente) {
  let s = semente;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

function doisTimes() {
  const ids = JOGADORES.map((j) => j.id);
  const elencos = [[], []];
  ids.slice(0, 36).forEach((id, i) => elencos[i % 2].push(id));
  return elencos.map((elenco, i) => {
    const t = { nome: `T${i}`, cor: 0, elenco, formacao: '4-3-3', titulares: Array(11).fill(null) };
    t.titulares = escalarSozinho(t);
    return t;
  });
}

test('a base tem 50 jogadores com posições válidas e ids únicos', () => {
  assert.equal(JOGADORES.length, 50);
  assert.equal(new Set(JOGADORES.map((j) => j.id)).size, 50);
  for (const j of JOGADORES) assert.ok(POSICOES[j.pos], j.nome);
});

test('jogar longe da posição diminui a força', () => {
  assert.equal(fatorPosicao('ZAG', 'ZAG'), 1);
  assert.ok(fatorPosicao('ZAG', 'VOL') > fatorPosicao('ZAG', 'ATA'));
  assert.ok(fatorPosicao('ATA', 'GOL') < 0.3);
});

test('escalar sozinho preenche as 11 vagas sem repetir', () => {
  for (const t of doisTimes()) {
    assert.equal(t.titulares.filter((x) => x != null).length, 11);
    assert.equal(new Set(t.titulares).size, 11);
  }
});

test('uma partida chega ao fim com placar e acréscimos', () => {
  for (let semente = 1; semente <= 30; semente++) {
    const p = new Partida(doisTimes().map(montarParaPartida), rngFixo(semente));
    const tipos = [];
    for (let i = 0; i < 200 && !p.encerrada; i++) tipos.push(...p.passo().map((e) => e.tipo));
    assert.ok(p.encerrada);
    assert.equal(tipos.filter((t) => t === 'intervalo').length, 1);
    assert.equal(p.gols.length, p.placar[0] + p.placar[1]);
  }
});

test('média de gols fica entre 1 e 6 por jogo', () => {
  let total = 0;
  const jogos = 200;
  for (let s = 1; s <= jogos; s++) {
    const p = new Partida(doisTimes().map(montarParaPartida), rngFixo(s * 7));
    while (!p.encerrada) p.passo();
    total += p.placar[0] + p.placar[1];
  }
  const media = total / jogos;
  assert.ok(media > 1 && media < 6, `média ${media}`);
});

test('substituições: no máximo 5 e o reserva entra na mesma vaga', () => {
  const p = new Partida(doisTimes().map(montarParaPartida), rngFixo(3));
  const vaga = p.times[0].campo[5].vaga;
  const entra = p.times[0].banco[0].jogador;
  assert.ok(p.substituir(0, 5, 0).ok);
  assert.equal(p.times[0].campo[5].jogador, entra);
  assert.equal(p.times[0].campo[5].vaga, vaga);
  for (let i = 0; i < MAX_TROCAS - 1; i++) assert.ok(p.substituir(0, i + 1, 0).ok);
  assert.equal(p.substituir(0, 9, 0).ok, false);
});
