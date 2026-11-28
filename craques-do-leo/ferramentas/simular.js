// Simulador de equilíbrio: joga milhares de partidas entre "técnicos robôs"
// para conferir se nenhuma estratégia fica imbatível e se jogar bem compensa um time um pouco mais fraco.
// Uso: node ferramentas/simular.js [partidas por confronto]
import { pathToFileURL } from 'node:url';
import { JOGADOR_POR_ID, jogadoresDaEra } from '../src/dados/jogadores.js';
import { FORMACOES, POSICOES, forcaNaVaga, vagasDoTime } from '../src/dados/posicoes.js';
import { Partida, MAX_TROCAS, calcularSetores, forcaEfetiva } from '../src/logica/partida.js';
import { montarParaPartida } from '../src/logica/escalacao.js';
import { escolherReservas } from '../src/logica/reservas.js';

const N = Number(process.argv[2] || 2000);
function rngSemente(s) {
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}
const rng = rngSemente(12345);
const sorteio = (arr) => arr[Math.floor(rng() * arr.length)];
const FORMS = Object.keys(FORMACOES);

// Monta dois times: "nivel" de 0 (melhores) a 1 (piores) escolhe a faixa de jogadores de cada um.
// eras: de qual época é cada time ('atuais' ou 'lendas').
export function montarTimes(nivelA, nivelB, vagasA = null, vagasB = null, eras = ['atuais', 'atuais']) {
  const usados = new Set();
  const times = [nivelA, nivelB].map((nivel, i) => ({ nome: `T${i}`, cor: 0, formacao: sorteio(FORMS), titulares: [], reservas: [], nivel, era: eras[i] }));
  if (vagasA) times[0].vagas = vagasA;
  if (vagasB) times[1].vagas = vagasB;
  for (let k = 0; k < 11; k++) {
    for (const t of times) {
      const vaga = vagasDoTime(t)[k];
      const base = jogadoresDaEra(t.era);
      const pool = base.filter((j) => !usados.has(j.id) && j.pos === vaga.pos).sort((a, b) => b.forca - a.forca);
      const lista = pool.length ? pool : base.filter((j) => !usados.has(j.id)).sort((a, b) => forcaNaVaga(b, vaga.pos) - forcaNaVaga(a, vaga.pos));
      const idx = Math.min(lista.length - 1, Math.floor(t.nivel * (lista.length - 1) + rng() * 1.5));
      const j = lista[idx];
      usados.add(j.id);
      t.titulares.push(j.id);
    }
  }
  const res = escolherReservas(times, JOGADOR_POR_ID);
  times.forEach((t, i) => (t.reservas = res[i]));
  return times;
}

export function forcaMedia(t) {
  return t.titulares.reduce((s, id, i) => s + forcaNaVaga(JOGADOR_POR_ID[id], vagasDoTime(t)[i].pos), 0) / 11;
}

// ---------- técnicos robôs ----------
const grupo = (pos) => POSICOES[pos].grupo;
const passivo = () => {};
const fixo = (tatica) => (p, ti) => p.times[ti].taticaAtaque !== tatica && p.times[ti].taticaDefesa !== tatica && p.mudarTatica(ti, tatica);
const conversaSempre = (tipo) => (p, ti) => p.minutosJogados >= p.times[ti].podeConversarEm && p.conversar(ti, tipo);

function melhorConversa(t) {
  const vivos = t.campo.filter((e) => !e.expulso);
  const conta = (tipo) => vivos.filter((e) => e.jogador.temperamento === tipo).length;
  const valor = { incentivo: conta('incentivo') * 4, orientacao: conta('orientacao') * 4, bronca: conta('bronca') * 4 - (vivos.length - conta('bronca')) * 2 };
  return Object.entries(valor).sort((a, b) => b[1] - a[1])[0][0];
}

function substituicoesEspertas(p, ti, limiteEnergia) {
  const t = p.times[ti];
  if (t.trocas >= MAX_TROCAS) return;
  let pior = null;
  t.campo.forEach((e, i) => {
    if (e.expulso || e.vaga.pos === 'GOL') return;
    if (e.energia < limiteEnergia && (!pior || e.energia < pior.e.energia)) pior = { e, i };
  });
  if (!pior) return;
  let melhor = null;
  t.banco.forEach((b, k) => {
    const valor = forcaEfetiva({ jogador: b.jogador, vaga: pior.e.vaga, energia: b.energia, motivacao: b.motivacao });
    if (!melhor || valor > melhor.valor) melhor = { valor, k };
  });
  if (melhor && melhor.valor > forcaEfetiva(pior.e) + 1) p.substituir(ti, pior.i, melhor.k);
}

// Técnico esperto: lê o jogo (placar, minuto, tática do outro, cansaço, jeito dos jogadores).
function esperto(p, ti) {
  const t = p.times[ti];
  const o = p.times[1 - ti];
  const min = p.minutosJogados;
  const saldo = p.placar[ti] - p.placar[1 - ti];
  // Conversa quando puder, do jeito que mais gente gosta; melhor perto do fim ou quando precisa do gol.
  if (min >= t.podeConversarEm && (min > 60 || saldo < 0 || min < 15)) p.conversar(ti, melhorConversa(t));
  // Táticas
  const sEu = calcularSetores(t.campo);
  const sOutro = calcularSetores(o.campo);
  const leitura = (sEu.ataMeio / sEu.ataLados) / (sOutro.defMeio / sOutro.defLados);
  let ataque = leitura < 0.87 ? 'lados' : 'normal';
  let defesa = 'normal';
  if (o.taticaDefesa === 'retranca') ataque = 'lados';
  if (saldo < 0 && min > 70) ataque = 'tudo';
  if (saldo > 0 && min > 82) defesa = 'retranca';
  if (saldo === 0 && min > 82) ataque = 'tudo';
  if (o.taticaAtaque === 'tudo' && saldo >= 0) ataque = 'contra';
  if (ataque === 'contra') defesa = 'contra';
  if (t.taticaAtaque !== ataque) p.mudarTatica(ti, ataque, 'ataque');
  if (t.taticaDefesa !== defesa) p.mudarTatica(ti, defesa, 'defesa');
  if (min > 55) substituicoesEspertas(p, ti, min > 75 ? 70 : 60);
}

// Técnico "bobo": faz coisas sem pensar, nas horas erradas.
function bobo(p, ti) {
  if (rng() < 0.03) p.mudarTatica(ti, sorteio(['normal', 'contra', 'tudo', 'trabalhar', 'lados', 'pressao', 'zona', 'retranca']), sorteio(['ataque', 'defesa']));
  if (rng() < 0.05 && p.minutosJogados >= p.times[ti].podeConversarEm) p.conversar(ti, sorteio(['incentivo', 'orientacao', 'bronca']));
  if (p.minutosJogados === 30 && p.times[ti].trocas === 0) p.substituir(ti, 1 + Math.floor(rng() * 10), 0);
}

export const BOTS = {
  passivo,
  esperto,
  bobo,
  semprePressao: fixo('pressao'),
  sempreTudo: fixo('tudo'),
  sempreRetranca: fixo('retranca'),
  sempreZona: fixo('zona'),
  sempreLados: fixo('lados'),
  sempreTrabalhar: fixo('trabalhar'),
  sempreContra: fixo('contra'),
  retrancaNoFim: (p, ti) => p.minutosJogados >= 80 && p.times[ti].taticaDefesa !== 'retranca' && p.mudarTatica(ti, 'retranca'),
  soBronca: conversaSempre('bronca'),
  soIncentivo: conversaSempre('incentivo'),
};

export function jogar(times, botA, botB, semente) {
  const p = new Partida(times.map(montarParaPartida), rngSemente(semente));
  while (!p.encerrada) {
    BOTS[botA](p, 0);
    BOTS[botB](p, 1);
    p.passo();
  }
  return p.placar;
}

// Joga N partidas; metade com os lados trocados para não haver vantagem de lado.
function confronto(botA, botB, nivelA, nivelB) {
  let v = 0, e = 0, d = 0, gp = 0, gc = 0, dif = 0;
  for (let k = 0; k < N; k++) {
    const times = montarTimes(nivelA, nivelB);
    dif += forcaMedia(times[0]) - forcaMedia(times[1]);
    const trocar = k % 2 === 1;
    const [a, b] = trocar ? jogar([times[1], times[0]], botB, botA, 1000 + k).reverse() : jogar(times, botA, botB, 1000 + k);
    gp += a; gc += b;
    if (a > b) v++; else if (a === b) e++; else d++;
  }
  const pct = (x) => `${Math.round((100 * x) / N)}%`.padStart(4);
  const pontos = (3 * v + e) / (3 * N);
  return `${botA.padEnd(15)} x ${botB.padEnd(15)} | dif.força ${(dif / N).toFixed(1).padStart(5)} | V ${pct(v)} E ${pct(e)} D ${pct(d)} | gols ${(gp / N).toFixed(2)} x ${(gc / N).toFixed(2)} | aproveitamento ${Math.round(pontos * 100)}%`;
}

const principal = import.meta.url === pathToFileURL(process.argv[1]).href;
const linhas = [];
const L = (s) => { linhas.push(s); console.log(s); };
if (principal) {
L(`=== ${N} partidas por confronto ===`);
L('-- Times parecidos --');
for (const b of Object.keys(BOTS)) L(confronto(b, 'passivo', 0.15, 0.15));
if (process.argv[3] === 'rapido') process.exit(0);
L('-- Estratégias fixas contra o esperto (times parecidos) --');
for (const b of ['semprePressao', 'sempreTudo', 'sempreRetranca', 'sempreZona', 'sempreLados', 'sempreTrabalhar', 'sempreContra', 'retrancaNoFim', 'soBronca', 'soIncentivo', 'bobo']) L(confronto(b, 'esperto', 0.15, 0.15));
L('-- Esperto com time mais fraco contra passivo com time mais forte --');
for (const [na, nb] of [[0.25, 0.15], [0.35, 0.15], [0.45, 0.15], [0.6, 0.1]]) L(confronto('esperto', 'passivo', na, nb));
L('-- Passivo com time mais fraco contra passivo (referência) --');
for (const [na, nb] of [[0.25, 0.15], [0.35, 0.15], [0.45, 0.15], [0.6, 0.1]]) L(confronto('passivo', 'passivo', na, nb));
L('-- Esperto x esperto --');
L(confronto('esperto', 'esperto', 0.15, 0.15));
}
