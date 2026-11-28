// Mede o que acontece quando um time põe um jogador de linha no gol (como o Léo fez):
// placar médio, goleadas e duração das disputas de pênaltis.
// Uso: node ferramentas/goleiro_improvisado.js [partidas]
import { JOGADORES, JOGADOR_POR_ID } from '../src/dados/jogadores.js';
import { FORMACOES, vagasDoTime } from '../src/dados/posicoes.js';
import { Partida } from '../src/logica/partida.js';
import { DisputaPenaltis } from '../src/logica/penaltis.js';
import { montarParaPartida } from '../src/logica/escalacao.js';
import { escolherReservas } from '../src/logica/reservas.js';

const N = Number(process.argv[2] || 4000);
let s = 99;
const rng = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);

function times(improvisados) {
  const usados = new Set();
  const ts = [0, 1].map((i) => ({ nome: `T${i}`, cor: 0, formacao: '4-3-3', titulares: [], reservas: [] }));
  for (let k = 0; k < 11; k++) {
    for (const [ti, t] of ts.entries()) {
      const vaga = vagasDoTime(t)[k];
      const quer = vaga.pos === 'GOL' && improvisados[ti] ? 'ATA' : vaga.pos;
      const pool = JOGADORES.filter((j) => !usados.has(j.id) && j.pos === quer);
      const j = pool[Math.floor(rng() * Math.min(8, pool.length))];
      usados.add(j.id);
      t.titulares.push(j.id);
    }
  }
  const res = escolherReservas(ts, JOGADOR_POR_ID);
  ts.forEach((t, i) => (t.reservas = res[i]));
  return ts;
}

for (const [rotulo, imp] of [['goleiros de verdade', [false, false]], ['um goleiro improvisado (time 2)', [false, true]], ['os dois improvisados', [true, true]]]) {
  let g = [0, 0], goleadas = 0, maxDif = 0, disputas = 0, cobr = 0, maxCobr = 0;
  for (let n = 0; n < N; n++) {
    const p = new Partida(times(imp).map(montarParaPartida), rng);
    while (!p.encerrada) p.passo();
    g[0] += p.placar[0]; g[1] += p.placar[1];
    const dif = Math.abs(p.placar[0] - p.placar[1]);
    if (dif >= 5) goleadas++;
    maxDif = Math.max(maxDif, dif);
    const d = new DisputaPenaltis(p, rng);
    let vez = 0, k = 0;
    while (d.vencedor == null && k++ < 400) { const l = d.podeBater(vez); d.cobrar(vez, l[0]); vez = 1 - vez; }
    disputas++; cobr += k; maxCobr = Math.max(maxCobr, k);
  }
  console.log(`${rotulo.padEnd(32)} | gols ${(g[0] / N).toFixed(2)} x ${(g[1] / N).toFixed(2)} | goleadas (5+) ${((100 * goleadas) / N).toFixed(1)}% | maior diferença ${maxDif} | pênaltis: média ${(cobr / disputas).toFixed(1)} cobranças, máximo ${maxCobr}`);
}
