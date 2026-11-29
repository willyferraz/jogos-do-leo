import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JOGADORES, JOGADOR_POR_ID } from '../src/dados/jogadores.js';
import { FORMACOES, POSICOES, fatorPosicao, forcaNaVaga } from '../src/dados/posicoes.js';
import { calcularEntrosamento, motivoEntrosamento, motivoRivalidade, setoresSeEntendem } from '../src/dados/rivalidades.js';
import { Partida, MAX_TROCAS } from '../src/logica/partida.js';
import { montarParaPartida } from '../src/logica/escalacao.js';
import { TIPOS_RESERVA, escolherReservas, mediaDosSetores, tiposDoTime } from '../src/logica/reservas.js';

function rngFixo(semente) {
  let s = semente;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

// 4-3-3: GOL LE ZAG ZAG LD VOL MC MC PE ATA PD
const id = (curto) => JOGADORES.find((j) => j.curto === curto).id;
const ESCALACOES = [
  ['Courtois', 'Nuno Mendes', 'Van Dijk', 'Saliba', 'Hakimi', 'Rodri', 'Pedri', 'Vitinha', 'Vinícius Jr.', 'Mbappé', 'Lamine Yamal'].map(id),
  ['Alisson', 'Davies', 'Gabriel Magalhães', 'Rúben Dias', 'Alexander-Arnold', 'Rice', 'Valverde', 'João Neves', 'Raphinha', 'Haaland', 'Salah'].map(id),
];
const FORA_DE_POSICAO = [...ESCALACOES[1].slice(0, 8), ...['Bellingham', 'Musiala', 'Wirtz'].map(id)];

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

test('a base tem 210 jogadores (21 por posição) com posições válidas e ids únicos', () => {
  assert.equal(JOGADORES.length, 210);
  assert.equal(new Set(JOGADORES.map((j) => j.id)).size, 210);
  for (const j of JOGADORES) assert.ok(POSICOES[j.pos], j.nome);
  for (const pos of Object.keys(POSICOES)) assert.equal(JOGADORES.filter((j) => j.pos === pos).length, 21, pos);
});

test('jogar longe da posição diminui a força', () => {
  assert.equal(fatorPosicao('ZAG', 'ZAG'), 1);
  assert.ok(fatorPosicao('ZAG', 'VOL') > fatorPosicao('ZAG', 'ATA'));
  assert.ok(fatorPosicao('ATA', 'GOL') < 0.3);
});

test('reservas: 7 por time, um de cada tipo de posição (sempre um goleiro) e mais fracos que a média do setor', () => {
  const times = doisTimes();
  const usados = new Set(times.flatMap((t) => t.titulares));
  times.forEach((t) => {
    assert.equal(t.reservas.length, 7);
    const medias = mediaDosSetores(t, JOGADOR_POR_ID);
    const tipo = (j) => TIPOS_RESERVA.find((tp) => tp.posicoes.includes(j.pos)).id;
    assert.equal(t.reservas.filter((j) => j.pos === 'GOL').length, 1, 'um goleiro reserva');
    assert.equal(new Set(t.reservas.map(tipo)).size, 7, 'sete tipos de posição diferentes');
    for (const j of t.reservas) {
      const grupo = POSICOES[j.pos].grupo;
      assert.ok(j.forca < medias[grupo], `${j.nome} ${j.forca} >= ${medias[grupo]}`);
    }
    for (const j of t.reservas) if (!j.daBase) assert.ok(!usados.has(j.id), 'reserva não pode ser titular');
  });
  // O tipo que fica de fora nunca é o goleiro; no 4-4-2 (sem meia) é sempre a meia.
  for (let k = 0; k < 50; k++) {
    assert.ok(tiposDoTime({ formacao: '4-3-3' }).some((tp) => tp.id === 'GOL'));
    assert.ok(!tiposDoTime({ formacao: '4-4-2' }).some((tp) => tp.id === 'MEI'));
  }
  const ids = times.flatMap((t) => t.reservas.map((j) => j.id));
  assert.equal(new Set(ids).size, ids.length, 'o mesmo reserva não vai para os dois times');
});

test('reservas: sem ninguém abaixo da média, entra o mais fraco que sobrou (sempre um craque de verdade)', () => {
  // Robert Sánchez (81) é um dos goleiros mais fracos: ninguém fica abaixo dele, então entra o goleiro mais fraco que sobrou.
  const times = doisTimes([[id('Robert Sánchez'), ...ESCALACOES[0].slice(1)], ESCALACOES[1]]);
  const gol = times[0].reservas.find((j) => j.pos === 'GOL');
  assert.ok(gol && !gol.daBase);
  const usados = new Set(times.flatMap((t) => [...t.titulares, ...t.reservas.filter((r) => r !== gol).map((r) => r.id)]));
  const sobraram = JOGADORES.filter((j) => j.pos === 'GOL' && !usados.has(j.id) && j.id !== gol.id);
  assert.ok(sobraram.every((j) => j.forca >= gol.forca));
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
  assert.ok(goleadas < N * 0.03, `goleadas ${goleadas}`);
  assert.ok(gols / N > 2 && gols / N < 4, `média de gols ${gols / N}`);
});

test('time com jogadores fora de posição perde mais, mas não sempre', () => {
  // Time 1 com meias jogando de pontas e atacante.
  const times = doisTimes([ESCALACOES[0], FORA_DE_POSICAO]);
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

function placarMedio(times, taticas, n = 1500) {
  const gols = [0, 0];
  for (let s = 1; s <= n; s++) {
    const p = new Partida(times.map(montarParaPartida), rngFixo(s * 31));
    taticas.forEach((t, ti) => p.mudarTatica(ti, t));
    while (!p.encerrada) p.passo();
    gols[0] += p.placar[0];
    gols[1] += p.placar[1];
  }
  return gols.map((g) => g / n);
}

test('táticas: tudo ao ataque faz e toma mais gols; retranca o jogo todo ataca pouco e acaba cedendo', () => {
  const times = doisTimes([ESCALACOES[0], ESCALACOES[0]]);
  const normal = placarMedio(times, ['normal', 'normal']);
  const tudo = placarMedio(times, ['tudo', 'normal']);
  const retranca = placarMedio(times, ['retranca', 'normal']);
  assert.ok(tudo[0] > normal[0] * 1.08, `tudo faz mais: ${tudo} vs ${normal}`);
  assert.ok(tudo[1] > normal[1] * 1.15, `tudo toma mais: ${tudo} vs ${normal}`);
  assert.ok(retranca[0] < normal[0] * 0.75, `retranca ataca pouco: ${retranca} vs ${normal}`);
  assert.ok(retranca[1] > normal[1] * 0.95, `retranca longa cede: ${retranca} vs ${normal}`);
});

test('táticas: retranca curta (nos últimos 10 minutos) segura o placar', () => {
  const times = doisTimes([ESCALACOES[0], ESCALACOES[0]]);
  const golsNoFim = (comRetranca) => {
    let g = 0;
    for (let s = 1; s <= 3000; s++) {
      const p = new Partida(times.map(montarParaPartida), rngFixo(s * 17));
      let antes = 0;
      while (!p.encerrada) {
        if (p.minutosJogados === 80) {
          antes = p.placar[1];
          if (comRetranca) p.mudarTatica(0, 'retranca');
        }
        p.passo();
      }
      g += p.placar[1] - antes;
    }
    return g / 3000;
  };
  const sem = golsNoFim(false);
  const com = golsNoFim(true);
  assert.ok(com < sem * 0.85, `${com} vs ${sem}`);
});

test('táticas: contra retranca, atacar pelos lados é melhor que normal', () => {
  const times = doisTimes([ESCALACOES[0], ESCALACOES[0]]);
  const normal = placarMedio(times, ['normal', 'retranca']);
  const lados = placarMedio(times, ['lados', 'retranca']);
  assert.ok(lados[0] > normal[0] * 1.1, `lados ${lados} vs normal ${normal}`);
});

test('táticas: uma instrução por vez (ataque deixa a defesa normal e vice-versa)', () => {
  const p = new Partida(doisTimes().map(montarParaPartida), rngFixo(3));
  p.mudarTatica(0, 'contra');
  assert.deepEqual(p.taticas(0), { ataque: 'contra', defesa: 'contra' });
  p.mudarTatica(0, 'zona');
  assert.deepEqual(p.taticas(0), { ataque: 'normal', defesa: 'zona' });
  p.mudarTatica(0, 'lados');
  assert.deepEqual(p.taticas(0), { ataque: 'lados', defesa: 'normal' });
  assert.equal(p.tatica(0), 'lados');
});

test('pressionar cansa mais o time', () => {
  const p = new Partida(doisTimes().map(montarParaPartida), rngFixo(5));
  p.mudarTatica(0, 'pressao');
  for (let i = 0; i < 40; i++) p.passo();
  const media = (ti) => p.times[ti].campo.filter((e) => e.vaga.pos !== 'GOL').reduce((t, e) => t + e.energia, 0) / 10;
  assert.ok(media(0) < media(1) - 5, `${media(0)} x ${media(1)}`);
});

test('entrosamento: compatriotas perto ganham bônus', () => {
  // Saliba e Upamecano (franceses) lado a lado na zaga.
  const campo = FORMACOES['4-3-3'].map((vaga, i) => ({ jogador: JOGADOR_POR_ID[ESCALACOES[1][i]], vaga }));
  campo[2].jogador = JOGADOR_POR_ID[id('Saliba')];
  campo[3].jogador = JOGADOR_POR_ID[id('Upamecano')];
  const { bonus, pares } = calcularEntrosamento(campo);
  assert.ok(pares.some(([a, b]) => a === 2 && b === 3));
  assert.ok(bonus[2] >= 2 && bonus[3] >= 2);
});

test('entrosamento: 3 temporadas juntos = verde, 1 ou 2 = laranja, e só entre setores vizinhos', () => {
  const j = (n) => JOGADOR_POR_ID[id(n)];
  assert.equal(motivoEntrosamento(j('Messi'), j('De Jong')), 'laranja'); // Barcelona 2019/20 e 2020/21: 2 temporadas
  assert.equal(motivoEntrosamento(j('Messi'), j('Pedri')), 'laranja'); // só 1 temporada juntos
  assert.equal(motivoEntrosamento(j('Saka'), j('Rice')), 'verde'); // Arsenal desde 2023/24: 3 temporadas
  assert.equal(motivoEntrosamento(j('Van Dijk'), j('Salah')), 'roxo'); // Liverpool desde 2018/19: 5 temporadas ou mais vale +4
  assert.equal(motivoEntrosamento(j('Courtois'), j('Haaland')), null); // nunca jogaram juntos
  assert.ok(setoresSeEntendem('GOL', 'ZAG'));
  assert.ok(setoresSeEntendem('LE', 'MC'));
  assert.ok(!setoresSeEntendem('ZAG', 'ATA'));
  assert.ok(!setoresSeEntendem('GOL', 'MEI'));
  assert.ok(setoresSeEntendem('MEI', 'PD'));
  // Courtois (GOL) e Lamine Yamal (PD) não se ligam; Van Dijk (ZAG) e Salah (PD) também não.
  const campo = FORMACOES['4-3-3'].map((vaga, i) => ({ jogador: JOGADOR_POR_ID[ESCALACOES[0][i]], vaga }));
  campo[2].jogador = j('Van Dijk');
  campo[10].jogador = j('Salah');
  const { pares } = calcularEntrosamento(campo);
  assert.ok(!pares.some(([a, b]) => a === 2 && b === 10));
});

test('rivalidade: gol de rival abala o zagueiro e motiva o atacante', () => {
  const p = new Partida(doisTimes().map(montarParaPartida), rngFixo(9));
  const messi = JOGADOR_POR_ID[id('Messi')];
  const cr7 = JOGADOR_POR_ID[id('Cristiano Ronaldo')];
  const vini = JOGADOR_POR_ID[id('Vinícius Jr.')];
  assert.equal(motivoRivalidade(messi, cr7), 'duelo');
  assert.equal(motivoRivalidade(vini, JOGADOR_POR_ID[id('Pedri')]), 'clássico');
  assert.equal(motivoRivalidade(vini, JOGADOR_POR_ID[id('Rodrygo')]), null);
  // Gol do Foden (City) abala o Gabriel Magalhães (Arsenal): Arsenal x City é clássico.
  const reacoes = p.reagirAoGol(JOGADOR_POR_ID[id('Foden')], 1);
  const gabriel = reacoes.find((r) => r.jogador.curto === 'Gabriel Magalhães');
  assert.equal(gabriel?.tipo, 'abalado');
  assert.ok(p.times[1].campo.find((e) => e.jogador.curto === 'Gabriel Magalhães').moral < 0);
});

test('treinador: quem gosta do jeito joga melhor por alguns minutos', () => {
  const p = new Partida(doisTimes().map(montarParaPartida), rngFixo(4));
  const r = p.conversar(0, 'incentivo');
  assert.ok(r.ok);
  const gostou = p.times[0].campo.find((e) => e.jogador.temperamento === 'incentivo');
  assert.ok(gostou.animo > 0);
  assert.equal(p.conversar(0, 'bronca').ok, false, 'precisa esperar para conversar de novo');
  for (let i = 0; i < 8; i++) p.passo();
  assert.equal(gostou.animo, 0, 'o efeito passa');
  const bronca = new Partida(doisTimes().map(montarParaPartida), rngFixo(4));
  const rb = bronca.conversar(1, 'bronca');
  assert.ok(rb.naoGostaram.length > 0 && rb.gostaram.length > 0);
});

test('Vitinha joga de volante quase como de meio-campo; outros meio-campistas perdem mais', () => {
  const vitinha = JOGADORES.find((j) => j.curto === 'Vitinha');
  const pedri = JOGADORES.find((j) => j.curto === 'Pedri');
  assert.ok(vitinha.forca - forcaNaVaga(vitinha, 'VOL') <= 1);
  assert.ok(pedri.forca - forcaNaVaga(pedri, 'VOL') >= 4);
});

test('pênaltis: acaba antes quando um time não alcança mais, e ninguém repete antes de todos baterem', async () => {
  const { DisputaPenaltis } = await import('../src/logica/penaltis.js');
  const p = new Partida(doisTimes().map(montarParaPartida), rngFixo(3));
  // Time 0 faz todos, time 1 erra todos.
  let n = 0;
  const d = new DisputaPenaltis(p, () => (n++ % 2 === 0 ? 0 : 0.99));
  let ti = 0;
  while (d.vencedor == null) {
    d.cobrar(ti, d.podeBater(ti)[0]);
    ti = 1 - ti;
  }
  assert.equal(d.vencedor, 0);
  assert.deepEqual(d.placar, [3, 0]); // 3 x 0 com 2 cobranças sobrando: acabou
  // Rodízio: 11 cobranças sem repetir, depois libera todo mundo de novo.
  const d2 = new DisputaPenaltis(p, () => 0);
  const vistos = new Set();
  for (let k = 0; k < 11; k++) {
    const j = d2.podeBater(0)[0];
    assert.ok(!vistos.has(j.id));
    vistos.add(j.id);
    d2.times[0].jaBateram.add(j.id);
  }
  assert.equal(d2.podeBater(0).length, 11);
});

test('pênaltis: empate depois de 5 vai para a morte súbita', async () => {
  const { DisputaPenaltis } = await import('../src/logica/penaltis.js');
  const p = new Partida(doisTimes().map(montarParaPartida), rngFixo(3));
  const d = new DisputaPenaltis(p, () => 0); // todo mundo faz
  for (let k = 0; k < 10; k++) d.cobrar(k % 2, d.podeBater(k % 2)[0]);
  assert.equal(d.vencedor, null);
  assert.ok(d.morteSubita);
  d.rng = () => 0;
  d.cobrar(0, d.podeBater(0)[0]);
  assert.equal(d.vencedor, null); // o outro ainda não bateu
  d.rng = () => 0.99;
  d.cobrar(1, d.podeBater(1)[0]);
  assert.equal(d.vencedor, 0);
});

test('pênalti na partida: espera escolher o batedor e bate com quem foi escolhido', () => {
  const p = new Partida(doisTimes().map(montarParaPartida), rngFixo(3));
  p.penaltiPendente = { time: 0, forcaGoleiro: 88 };
  const ev = p.cobrarPenalti(10);
  assert.equal(ev.tipo, 'chute');
  assert.ok(ev.penalti);
  assert.equal(ev.idx, 10);
  assert.equal(p.penaltiPendente, null);
  // Sem ninguém escolher, o próximo passo bate com o melhor batedor.
  p.penaltiPendente = { time: 1, forcaGoleiro: 88 };
  const [auto] = p.passo();
  assert.equal(auto.idx, p.melhorCobrador(1));
});

// ---------- Editar posicionamento (esquema livre) ----------
import { LIMITES, esquemaValido, nomeDoEsquema, posicaoDaRegiao, vagasDoTime } from '../src/dados/posicoes.js';
import { perfilDoEsquema } from '../src/logica/partida.js';

test('formações prontas: cada bolinha está na região da sua posição', () => {
  for (const [f, vagas] of Object.entries(FORMACOES)) {
    for (const v of vagas) assert.equal(posicaoDaRegiao(v.x, v.y), v.pos, `${f}: ${v.pos}`);
    assert.ok(esquemaValido(vagas), f);
  }
});

test('esquema livre respeita os limites de cada posição', () => {
  const base = FORMACOES['4-3-3'];
  assert.equal(LIMITES.GOL, 1);
  assert.ok(!esquemaValido(base.map((v, i) => (i === 1 ? { ...v, pos: 'GOL' } : v))), 'dois goleiros');
  assert.ok(!esquemaValido(base.map((v, i) => (i === 2 ? { ...v, pos: 'LE' } : v))), 'dois laterais esquerdos');
  assert.ok(!esquemaValido(base.map((v, i) => (i === 8 ? { ...v, pos: 'PD' } : v))), 'duas pontas direitas');
  assert.ok(esquemaValido(base.map((v, i) => (i === 6 || i === 7 ? { ...v, pos: 'MEI' } : v))), 'dois meias');
  assert.equal(nomeDoEsquema(FORMACOES['3-5-2']), '3-5-2');
});

test('esquema livre vai para a partida e muda o jeito do time', () => {
  const tresMeias = FORMACOES['4-3-3'].map((v, i) => (i >= 6 && i <= 8 ? { pos: 'MEI', x: 0.55, y: 0.3 + (i - 6) * 0.2 } : v));
  const time = { nome: 'T', cor: 0, formacao: nomeDoEsquema(tresMeias), vagas: tresMeias, titulares: ESCALACOES[0], reservas: [] };
  assert.equal(vagasDoTime(time), tresMeias);
  const m = montarParaPartida(time);
  assert.deepEqual(m.titulares.map((x) => x.vaga.pos), tresMeias.map((v) => v.pos));
  const p = perfilDoEsquema(tresMeias);
  assert.ok(p.def < 1 && p.ata > 1, 'mais criação, menos defesa');
  // Sem ninguém defendendo, o time leva contra-ataques; num 4-3-3 quase não.
  const semDefesa = [FORMACOES['4-3-3'][0], ...Array.from({ length: 4 }, () => ({ pos: 'MC', x: 0.45, y: 0.5 })), ...Array.from({ length: 3 }, () => ({ pos: 'MEI', x: 0.55, y: 0.5 })), ...Array.from({ length: 3 }, () => ({ pos: 'ATA', x: 0.68, y: 0.5 }))];
  const pt = new Partida([montarParaPartida({ ...time, vagas: semDefesa }), montarParaPartida({ ...time, vagas: null, formacao: '4-3-3', titulares: ESCALACOES[1] })]);
  assert.ok(pt.chanceContraAtaque(0) > 0.1);
  assert.equal(pt.chanceContraAtaque(1), 0);
});

// ---------- Contusões ----------
import { chanceDeContusao, historicoLesao } from '../src/dados/lesoes.js';

test('contusão: quem se machuca muito tem mais chance', () => {
  const neymar = JOGADORES.find((j) => j.curto.startsWith('Neymar'));
  const cr7 = JOGADORES.find((j) => j.nome === 'Cristiano Ronaldo');
  assert.equal(historicoLesao(neymar), 'alto');
  assert.equal(historicoLesao(cr7), 'baixo');
  assert.ok(chanceDeContusao(neymar) > 3 * chanceDeContusao(cr7));
});

test('contusão obriga a trocar o machucado antes de qualquer outra troca', () => {
  const p = new Partida(doisTimes().map(montarParaPartida), () => 0); // rng 0: o primeiro jogador se machuca
  const ev = p.sortearContusao();
  assert.equal(ev.tipo, 'contusao');
  assert.ok(ev.trocaObrigatoria);
  const { time, idx } = p.trocaPendente;
  assert.ok(p.times[time].campo[idx].machucado);
  assert.equal(p.substituir(time, idx === 5 ? 6 : 5, 0).ok, false, 'outra troca antes do machucado');
  assert.equal(p.trocarPosicoes(time, idx, 7).ok, false, 'machucado não muda de lugar');
  assert.ok(p.substituir(time, idx, 0).ok);
  assert.equal(p.trocaPendente, null);
  assert.ok(!p.times[time].campo[idx].machucado);
  assert.ok(p.lances.some((l) => l.tipo === 'contusao'));
});

test('contusão sem trocas sobrando: o time fica com um a menos', () => {
  const p = new Partida(doisTimes().map(montarParaPartida), () => 0);
  p.times[0].trocas = MAX_TROCAS;
  const ev = p.sortearContusao();
  assert.equal(ev.trocaObrigatoria, false);
  assert.equal(p.trocaPendente ?? null, null);
  assert.equal(p.emCampo(0).length, 10);
});

test('contusão sem ninguém escolher (simulador): entra o melhor reserva sozinho', () => {
  const p = new Partida(doisTimes().map(montarParaPartida), rngFixo(3));
  p.trocaPendente = null;
  const e = p.times[1].campo[9];
  e.machucado = true;
  p.trocaPendente = { time: 1, idx: 9 };
  p.passo();
  assert.equal(p.trocaPendente, null);
  assert.equal(p.times[1].trocas, 1);
  assert.ok(!p.times[1].campo[9].machucado);
});

test('regra da IFAB: 5 trocas em no máximo 3 paradas (o intervalo não conta)', () => {
  const p = new Partida(doisTimes().map(montarParaPartida), rngFixo(7));
  const trocar = (idx) => p.substituir(0, idx, 0);
  const avancar = (n) => { for (let k = 0; k < n; k++) { p.trocaPendente = null; p.penaltiPendente = null; p.passo(); } };
  avancar(10);
  assert.ok(trocar(9).ok);
  assert.ok(trocar(10).ok, 'duas trocas na mesma parada');
  avancar(5);
  assert.ok(trocar(8).ok);
  avancar(5);
  assert.ok(trocar(7).ok);
  assert.equal(p.times[0].paradas.length, 3);
  avancar(5);
  const r = trocar(6);
  assert.ok(!r.ok && r.msg.includes('3 vezes'), r.msg);
  // No intervalo pode trocar mesmo depois das 3 paradas.
  while (!p.noIntervalo) avancar(1);
  assert.ok(trocar(6).ok);
  assert.equal(p.times[0].trocas, 5);
});

test('motivação para a partida: rivalidade aumenta a chance de motivação e o efeito entra na força', async () => {
  const { motivosContra, sortearMotivacao, EFEITO_MOTIVACAO } = await import('../src/logica/motivacao.js');
  const { forcaEfetiva } = await import('../src/logica/partida.js');
  const cr7 = JOGADORES.find((j) => j.nome === 'Cristiano Ronaldo');
  const barca = JOGADORES.filter((j) => j.clube === 'Barcelona');
  assert.ok(motivosContra(cr7, barca).some((m) => m.tipo === 'classico'), 'CR7 contra o Barcelona');
  const rng = rngFixo(3);
  const conta = (adv) => { let n = 0; for (let k = 0; k < 2000; k++) if (sortearMotivacao(cr7, 'ATA', adv, rng).humor === 'motivado') n++; return n; };
  assert.ok(conta(barca) > conta([]) * 1.5);
  const p = new Partida(doisTimes().map(montarParaPartida), rngFixo(5));
  const e = p.times[0].campo[1];
  assert.ok(['motivado', 'normal', 'desanimado'].includes(e.humor));
  assert.equal(e.motivacao, EFEITO_MOTIVACAO[e.humor]);
  assert.equal(Math.round(forcaEfetiva({ ...e, motivacao: 0 })) + e.motivacao, Math.round(forcaEfetiva(e)));
});

// ---------- Defesa furada ----------
import { buracosNaDefesa } from '../src/logica/partida.js';

test('defesa furada: formações prontas não levam punição; esquemas esquisitos levam', () => {
  for (const [f, vagas] of Object.entries(FORMACOES)) assert.equal(buracosNaDefesa(vagas).total, 1, f);
  const base = FORMACOES['4-3-3'];
  const umZagueiro = base.map((v, i) => (i === 3 ? { ...v, pos: 'VOL' } : v));
  const semLaterais = base.map((v, i) => (i === 1 ? { ...v, pos: 'VOL' } : i === 4 ? { ...v, pos: 'MEI' } : v));
  assert.ok(buracosNaDefesa(umZagueiro).total < 0.8);
  assert.ok(buracosNaDefesa(semLaterais).total < 0.8);
  assert.ok(perfilDoEsquema(umZagueiro).def < perfilDoEsquema(base).def * 0.8);
});

test('cartões: amarelo desanima o jogador; vermelho abala o setor do expulso', async () => {
  const { forcaEfetiva } = await import('../src/logica/partida.js');
  const p = new Partida(doisTimes().map(montarParaPartida), rngFixo(1));
  const t = p.times[0];
  const zag = t.campo.findIndex((e) => e.vaga.pos === 'ZAG');
  const antes = t.campo.map((e) => forcaEfetiva(e));
  let r = 0;
  p.rng = () => [0.5, 0.1, 0.99][r++ % 3]; // quem, amarelo, sem pênalti
  p.emCampo = () => [{ e: t.campo[zag], idx: zag }];
  p.falta(0, 1, 80);
  assert.equal(forcaEfetiva(t.campo[zag]), antes[zag] - 2);
  r = 0;
  p.rng = () => [0.5, 0.001, 0.99][r++ % 3]; // quem, vermelho direto, sem pênalti
  p.falta(0, 1, 80);
  t.campo.forEach((e, i) => {
    if (i === zag) return;
    const mesmoSetor = ['ZAG', 'LE', 'LD'].includes(e.vaga.pos);
    assert.ok(Math.abs(forcaEfetiva(e) - (antes[i] - (mesmoSetor ? 1 : 0))) < 1e-9, e.vaga.pos);
  });
});

test('estatísticas: resumo da partida bate com o placar e os minutos', async () => {
  const { resumoDaPartida, somarResumos, rankings } = await import('../src/logica/estatisticas.js');
  const p = jogar(doisTimes(), 7);
  const r = resumoDaPartida(p, { versao: 'teste' });
  for (const ti of [0, 1]) {
    const doTime = r.jogadores.filter((j) => j.time === ti);
    assert.equal(doTime.reduce((s, j) => s + j.gols, 0), p.placar[ti], 'gols do time');
    assert.equal(doTime.filter((j) => j.pos === 'GOL').reduce((s, j) => s + j.sofridos, 0), p.placar[1 - ti], 'gols sofridos');
    assert.equal(doTime.filter((j) => j.titular).length, 11);
    assert.ok(doTime.every((j) => j.minutos >= 0 && j.minutos <= p.minutosJogados));
  }
  const rk = rankings(somarResumos([r, r, r]));
  assert.ok(rk.goleirosMaisEscalados.length === 2 && rk.goleirosMaisEscalados[0].jogosNoGol === 3);
});
