// Teste de estresse: joga muitas partidas "malucas" (escalações sorteadas, jogadores fora de posição,
// trocas, táticas, conversas e pênaltis com batedores aleatórios) e confere se nada quebra.
// Uso: node ferramentas/estresse.js [partidas] [semente]
import { JOGADORES, JOGADOR_POR_ID } from '../src/dados/jogadores.js';
import { AREA_LIVRE, FORMACOES, esquemaValido, posicaoDaRegiao, vagasDoTime } from '../src/dados/posicoes.js';
import { Partida, MAX_TROCAS, forcaEfetiva, calcularSetores } from '../src/logica/partida.js';
import { DisputaPenaltis } from '../src/logica/penaltis.js';
import { montarParaPartida } from '../src/logica/escalacao.js';
import { escolherReservas } from '../src/logica/reservas.js';
import { calcularEntrosamento, MAX_ENTROSAMENTO } from '../src/dados/rivalidades.js';

const N = Number(process.argv[2] || 20000);
let s = Number(process.argv[3] || 7);
const rng = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
const sorteio = (a) => a[Math.floor(rng() * a.length)];
const FORMS = Object.keys(FORMACOES);
const TATICAS = ['normal', 'contra', 'tudo', 'trabalhar', 'lados', 'pressao', 'zona', 'retranca'];
const CONVERSAS = ['incentivo', 'orientacao', 'bronca'];

const problemas = new Map();
function problema(tipo, detalhe) {
  const p = problemas.get(tipo) ?? { n: 0, exemplo: detalhe };
  p.n++;
  problemas.set(tipo, p);
}
const conta = { partidas: 0, disputas: 0, vermelhos: 0, minJogadores: 11, semGoleiro: 0, penaltis: 0, maxGols: 0, trocas: 0, maxDisputa: 0, contusoes: 0 };

// Esquema livre sorteado (como no "Editar posicionamento"): bolinhas em lugares aleatórios, respeitando os limites.
function esquemaSorteado() {
  for (;;) {
    const vagas = [FORMACOES['4-3-3'][0]];
    for (let k = 0; k < 10; k++) {
      const x = AREA_LIVRE.xMin + rng() * (AREA_LIVRE.xMax - AREA_LIVRE.xMin);
      const y = AREA_LIVRE.yMin + rng() * (AREA_LIVRE.yMax - AREA_LIVRE.yMin);
      vagas.push({ pos: posicaoDaRegiao(x, y), x, y });
    }
    if (esquemaValido(vagas)) return vagas;
  }
}

function montarTimes() {
  const usados = new Set();
  const times = [0, 1].map((i) => ({ nome: `T${i}`, cor: 0, formacao: sorteio(FORMS), titulares: [], reservas: [] }));
  for (const t of times) if (rng() < 0.4) t.vagas = esquemaSorteado(); // 40%: esquema livre
  const maluco = rng() < 0.3; // 30% das vezes, jogadores totalmente fora de posição
  for (let k = 0; k < 11; k++) {
    for (const t of times) {
      const vaga = vagasDoTime(t)[k];
      const pool = JOGADORES.filter((j) => !usados.has(j.id) && (maluco || j.pos === vaga.pos));
      const j = sorteio(pool.length ? pool : JOGADORES.filter((x) => !usados.has(x.id)));
      usados.add(j.id);
      t.titulares.push(j.id);
    }
  }
  const res = escolherReservas(times, JOGADOR_POR_ID);
  times.forEach((t, i) => (t.reservas = res[i]));
  return times;
}

function conferir(p, onde) {
  p.times.forEach((t, ti) => {
    for (const e of t.campo) {
      if (!(e.energia >= 0 && e.energia <= 100)) problema('energia fora de 0-100', `${onde} ${e.jogador.curto} ${e.energia}`);
      const f = forcaEfetiva(e);
      if (!Number.isFinite(f)) problema('força não é número', `${onde} ${e.jogador.curto}`);
      if (e.entrosamento > MAX_ENTROSAMENTO) problema('entrosamento acima do máximo', `${onde} ${e.entrosamento}`);
      if (e.expulso && e.entrosamento > 0) problema('expulso com entrosamento', `${onde} ${e.jogador.curto}`);
    }
    const ids = t.campo.map((e) => e.jogador.id);
    if (new Set(ids).size !== ids.length) problema('jogador repetido em campo', onde);
    for (const b of t.banco) if (ids.includes(b.jogador.id)) problema('jogador no campo e no banco', onde);
    if (t.trocas > MAX_TROCAS) problema('trocas demais', `${onde} ${t.trocas}`);
    const se = calcularSetores(t.campo);
    for (const [k, v] of Object.entries(se)) if (!Number.isFinite(v)) problema('setor não é número', `${onde} ${k}`);
  });
  const golsLances = [0, 1].map((ti) => p.lances.filter((l) => l.tipo === 'gol' && l.time === ti).length);
  if (golsLances[0] !== p.placar[0] || golsLances[1] !== p.placar[1]) problema('placar diferente dos gols', `${onde} ${p.placar} ${golsLances}`);
  if (p.gols.length !== p.placar[0] + p.placar[1]) problema('lista de gols diferente do placar', onde);
  for (const g of p.gols) if (g.assistencia && g.assistencia.id === g.jogador.id) problema('assistência para si mesmo', onde);
  // Quem fez gol tem que estar (ou ter estado) no time.
  p.times.forEach((t, ti) => {
    const doTime = new Set([...t.campo.map((e) => e.jogador.id), ...t.sairam.map((j) => j.id)]);
    for (const l of p.lances.filter((l) => l.time === ti && l.jogador)) if (!doTime.has(l.jogador.id)) problema('lance com jogador de fora do time', `${onde} ${l.tipo} ${l.jogador.curto}`);
  });
}

const t0 = Date.now();
for (let n = 0; n < N; n++) {
  const onde = `partida ${n}`;
  let p;
  try {
    p = new Partida(montarTimes().map(montarParaPartida), rng);
    let passos = 0;
    while (!p.encerrada && passos++ < 400) {
      // Robôs fazem coisas aleatórias
      for (const ti of [0, 1]) {
        const t = p.times[ti];
        if (rng() < 0.02) p.mudarTatica(ti, sorteio(TATICAS), sorteio(['ataque', 'defesa']));
        if (rng() < 0.03) p.conversar(ti, sorteio(CONVERSAS));
        if (rng() < 0.015 && t.banco.length) {
          const r = p.substituir(ti, Math.floor(rng() * 11), Math.floor(rng() * t.banco.length));
          if (r.ok) conta.trocas++;
        }
        if (rng() < 0.01) p.trocarPosicoes(ti, Math.floor(rng() * 11), Math.floor(rng() * 11));
      }
      if (p.penaltiPendente) {
        conta.penaltis++;
        const ev = p.cobrarPenalti(Math.floor(rng() * 12) - (rng() < 0.1 ? 5 : 0)); // às vezes índice inválido
        if (!ev || ev.tipo !== 'chute' || !ev.penalti) problema('pênalti não virou chute', onde);
        else if (p.times[ev.time].campo[ev.idx]?.expulso) problema('expulso bateu pênalti', onde);
        continue;
      }
      const evs = p.passo();
      for (const ev of evs) {
        if (!ev || !ev.tipo) problema('evento vazio', onde);
        if (ev.tipo === 'chute' && ev.jogador && p.times[ev.time].campo[ev.idx]?.jogador.id !== ev.jogador.id) problema('chute com idx errado', onde);
        if (ev.tipo === 'contusao') {
          conta.contusoes++;
          if (p.times[ev.time].campo[ev.idx]?.jogador.id !== ev.jogador.id) problema('contusão com idx errado', onde);
          if (ev.trocaObrigatoria && !p.trocaPendente) problema('contusão sem troca pendente', onde);
          // Às vezes alguém tenta trocar outro jogador antes do machucado: tem que ser recusado.
          if (ev.trocaObrigatoria && rng() < 0.3) {
            const outro = (ev.idx + 1) % 11;
            if (!p.times[ev.time].campo[outro].expulso && p.substituir(ev.time, outro, 0).ok) problema('trocou outro antes do machucado', onde);
          }
        }
      }
      // Machucado em campo só pode existir enquanto a troca dele está pendente.
      p.times.forEach((t, ti) =>
        t.campo.forEach((e, idx) => {
          if (e.machucado && !e.expulso && !(p.trocaPendente?.time === ti && p.trocaPendente?.idx === idx)) problema('machucado ficou em campo', onde);
        }),
      );
      if (passos % 10 === 0) conferir(p, onde);
    }
    if (!p.encerrada) problema('partida não terminou', onde);
    conferir(p, onde);
    conta.partidas++;
    conta.vermelhos += p.expulsos[0].length + p.expulsos[1].length;
    for (const ti of [0, 1]) {
      const vivos = p.emCampo(ti).length;
      conta.minJogadores = Math.min(conta.minJogadores, vivos);
      if (!p.goleiro(ti)) conta.semGoleiro++;
    }
    conta.maxGols = Math.max(conta.maxGols, p.placar[0] + p.placar[1]);
    if (p.placar[0] === p.placar[1]) {
      const d = new DisputaPenaltis(p, rng);
      let k = 0;
      let vez = rng() < 0.5 ? 0 : 1;
      while (d.vencedor == null && k++ < 200) {
        const lista = d.podeBater(vez);
        if (!lista.length) { problema('disputa sem batedor', onde); break; }
        const r = d.cobrar(vez, sorteio(lista));
        if (!r) { problema('cobrança recusada', onde); break; }
        vez = 1 - vez;
      }
      if (d.vencedor == null) problema('disputa não terminou' + (p.times.some((t) => t.campo.find((e) => e.vaga.pos === 'GOL')?.jogador.pos !== 'GOL') ? ' (com goleiro improvisado)' : ' (com goleiros de verdade)'), onde);
      const [a, b] = d.placar;
      if (d.vencedor === 0 && !(a > b)) problema('vencedor da disputa errado', `${onde} ${a}x${b}`);
      if (d.vencedor === 1 && !(b > a)) problema('vencedor da disputa errado', `${onde} ${a}x${b}`);
      const [na, nb] = d.times.map((t) => t.cobrancas.length);
      if (Math.abs(na - nb) > 1) problema('disputa com cobranças desiguais', `${onde} ${na} ${nb}`);
      if (na > 5 && na !== nb) problema('morte súbita terminou sem os dois baterem', `${onde} ${na} ${nb}`);
      conta.disputas++;
      conta.maxDisputa = Math.max(conta.maxDisputa, na + nb);
    }
  } catch (err) {
    problema('ERRO: ' + err.message, `${onde}\n${err.stack.split('\n').slice(0, 4).join('\n')}`);
  }
}
console.log(`${conta.partidas} partidas em ${((Date.now() - t0) / 1000).toFixed(1)}s`, conta);
if (!problemas.size) console.log('Nenhum problema encontrado.');
for (const [tipo, { n, exemplo }] of problemas) console.log(`PROBLEMA (${n}x): ${tipo}\n   ex.: ${exemplo}`);
