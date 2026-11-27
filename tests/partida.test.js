import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JOGADORES, JOGADOR_POR_ID } from '../src/dados/jogadores.js';
import { POSICOES, fatorPosicao } from '../src/dados/posicoes.js';
import { Partida, MAX_TROCAS } from '../src/logica/partida.js';
import { montarParaPartida } from '../src/logica/escalacao.js';
import { COTA_RESERVAS, escolherReservas, mediaDosSetores } from '../src/logica/reservas.js';

function rngFixo(semente) {
  let s = semente;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

// 4-3-3: GOL LE ZAG ZAG LD VOL MC MC PE ATA PD
const ESCALACOES = [
  [1, 18, 7, 8, 15, 21, 25, 26, 40, 44, 36],
  [2, 19, 9, 10, 16, 22, 27, 28, 41, 45, 37],
];

function doisTimes(escalacoes = ESCALACOES) {
  const times = escalacoes.map((titulares, i) => ({ nome: `T${i}`, cor: 0, formacao: '4-3-3', titulares, reservas: [] }));
  const reservas = escolherReservas(times, JOGADOR_POR_ID);
  times.forEach((t, i) => (t.reservas = reservas[i]));
  return times;
}

function jogar(times, semente) {
  const p = new Partida(times.map(montarParaPartida), rngFixo(semente));
  while (!p.encerrada) p.passo();
  return p;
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

test('reservas: 7 por time, proporcionais e mais fracos que a média do setor', () => {
  const times = doisTimes();
  const usados = new Set(times.flatMap((t) => t.titulares));
  times.forEach((t) => {
    assert.equal(t.reservas.length, 7);
    const medias = mediaDosSetores(t, JOGADOR_POR_ID);
    for (const [grupo, qtd] of Object.entries(COTA_RESERVAS)) {
      const doGrupo = t.reservas.filter((j) => POSICOES[j.pos].grupo === grupo);
      assert.equal(doGrupo.length, qtd, grupo);
      for (const j of doGrupo) assert.ok(j.forca < medias[grupo], `${j.nome} ${j.forca} >= ${medias[grupo]}`);
    }
    for (const j of t.reservas) if (!j.daBase) assert.ok(!usados.has(j.id), 'reserva não pode ser titular');
  });
  const ids = times.flatMap((t) => t.reservas.map((j) => j.id));
  assert.equal(new Set(ids).size, ids.length, 'o mesmo reserva não vai para os dois times');
});

test('reservas: sem ninguém abaixo da média, entra um jogador da base', () => {
  // Neuer (84) é o goleiro mais fraco da base: ninguém pode ser reserva dele.
  const times = doisTimes([
    [6, 18, 7, 8, 15, 21, 25, 26, 40, 44, 36],
    [2, 19, 9, 10, 16, 22, 27, 28, 41, 45, 37],
  ]);
  const gol = times[0].reservas.find((j) => j.pos === 'GOL');
  assert.ok(gol.daBase);
  assert.ok(gol.forca < 84);
});

test('uma partida chega ao fim com intervalo e placar certo', () => {
  for (let semente = 1; semente <= 30; semente++) {
    const p = new Partida(doisTimes().map(montarParaPartida), rngFixo(semente));
    const tipos = [];
    for (let i = 0; i < 200 && !p.encerrada; i++) tipos.push(...p.passo().map((e) => e.tipo));
    assert.ok(p.encerrada);
    assert.equal(tipos.filter((t) => t === 'intervalo').length, 1);
    assert.equal(p.gols.length, p.placar[0] + p.placar[1]);
  }
});

test('times iguais: ninguém tem vantagem e goleadas são raras', () => {
  const iguais = doisTimes([ESCALACOES[0], ESCALACOES[0]]);
  let vitorias = [0, 0];
  let goleadas = 0;
  let gols = 0;
  const N = 1000;
  for (let s = 1; s <= N; s++) {
    const p = jogar(iguais, s * 7);
    gols += p.placar[0] + p.placar[1];
    if (p.placar[0] > p.placar[1]) vitorias[0]++;
    if (p.placar[1] > p.placar[0]) vitorias[1]++;
    if (Math.abs(p.placar[0] - p.placar[1]) >= 5) goleadas++;
  }
  assert.ok(Math.abs(vitorias[0] - vitorias[1]) < N * 0.08, `vitórias ${vitorias}`);
  assert.ok(goleadas < N * 0.02, `goleadas ${goleadas}`);
  assert.ok(gols / N > 2 && gols / N < 4, `média de gols ${gols / N}`);
});

test('time com jogadores fora de posição perde mais, mas não sempre', () => {
  // Time 1 com meias jogando de pontas e atacante.
  const times = doisTimes([ESCALACOES[0], [2, 19, 9, 10, 16, 22, 27, 28, 31, 32, 33]]);
  let v = [0, 0];
  for (let s = 1; s <= 1000; s++) {
    const p = jogar(times, s * 13);
    if (p.placar[0] > p.placar[1]) v[0]++;
    if (p.placar[1] > p.placar[0]) v[1]++;
  }
  assert.ok(v[0] > v[1] * 1.8, `vitórias ${v}`);
  assert.ok(v[1] > 100, `o mais fraco também ganha às vezes: ${v}`);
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
