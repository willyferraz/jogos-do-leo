// Equilíbrio entre as épocas: Atuais x Legends.
// Monta times do mesmo nível (cada um escolhendo da sua época) e joga milhares de partidas,
// metade com os lados trocados. O ideal é ficar perto de 50% de aproveitamento para cada lado.
// Uso: node ferramentas/equilibrio_eras.js [partidas por confronto]
import { JOGADOR_POR_ID } from '../src/dados/jogadores.js';
import { vagasDoTime } from '../src/dados/posicoes.js';
import { calcularEntrosamento } from '../src/dados/rivalidades.js';
import { forcaMedia, jogar, montarTimes } from './simular.js';

const N = Number(process.argv[2] || 2000);

function entrosamento(t) {
  const campo = vagasDoTime(t).map((vaga, i) => ({ jogador: JOGADOR_POR_ID[t.titulares[i]], vaga }));
  return calcularEntrosamento(campo).bonus.reduce((s, b) => s + b, 0) / 11;
}

function confronto(eras, nivelA, nivelB, bot = 'esperto') {
  let v = 0, e = 0, d = 0, gp = 0, gc = 0;
  const forca = [0, 0], entro = [0, 0];
  for (let k = 0; k < N; k++) {
    const times = montarTimes(nivelA, nivelB, null, null, eras);
    times.forEach((t, i) => { forca[i] += forcaMedia(t); entro[i] += entrosamento(t); });
    const trocar = k % 2 === 1;
    const [a, b] = trocar ? jogar([times[1], times[0]], bot, bot, 5000 + k).reverse() : jogar(times, bot, bot, 5000 + k);
    gp += a; gc += b;
    if (a > b) v++; else if (a === b) e++; else d++;
  }
  const pct = (x) => `${Math.round((100 * x) / N)}%`.padStart(4);
  const f = (x) => (x / N).toFixed(1);
  return `${eras[0].padEnd(6)} (nível ${nivelA}) x ${eras[1].padEnd(6)} (nível ${nivelB}) | força ${f(forca[0])} x ${f(forca[1])} | entros. ${f(entro[0])} x ${f(entro[1])} | V ${pct(v)} E ${pct(e)} D ${pct(d)} | gols ${(gp / N).toFixed(2)} x ${(gc / N).toFixed(2)} | aproveitamento ${Math.round(((3 * v + e) / (3 * N)) * 100)}%`;
}

console.log(`=== ${N} partidas por confronto (técnicos espertos dos dois lados) ===`);
for (const nivel of (process.argv[3] ?? '0,0.1,0.25,0.4,0.6').split(',').map(Number)) console.log(confronto(['lendas', 'atuais'], nivel, nivel));
console.log('-- Referência: mesma época --');
console.log(confronto(['atuais', 'atuais'], 0.1, 0.1));
console.log(confronto(['lendas', 'lendas'], 0.1, 0.1));
