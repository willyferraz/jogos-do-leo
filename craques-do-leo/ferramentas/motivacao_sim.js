// Estudo da motivação para a partida: quantos ficam motivados/desanimados e quanto isso mexe nos resultados.
// Uso: node ferramentas/motivacao_sim.js [partidas]
import { Partida } from '../src/logica/partida.js';
import { EFEITO_MOTIVACAO } from '../src/logica/motivacao.js';
import { montarParaPartida } from '../src/logica/escalacao.js';
import { jogar, montarTimes } from './simular.js';

const N = Number(process.argv[2] || 1500);
const conta = { motivado: 0, normal: 0, desanimado: 0 };
const motivos = {};
for (let k = 0; k < 400; k++) {
  const eras = k % 3 === 0 ? ['lendas', 'atuais'] : k % 3 === 1 ? ['atuais', 'atuais'] : ['lendas', 'lendas'];
  const p = new Partida(montarTimes(0.15, 0.15, null, null, eras).map(montarParaPartida));
  for (const t of p.times) for (const e of t.campo) {
    conta[e.humor]++;
    if (e.motivoHumor) motivos[e.motivoHumor.split(' ').slice(0, 3).join(' ')] = (motivos[e.motivoHumor.split(' ').slice(0, 3).join(' ')] ?? 0) + 1;
  }
}
const tot = conta.motivado + conta.normal + conta.desanimado;
console.log('Por time (11 titulares):', Object.fromEntries(Object.entries(conta).map(([h, n]) => [h, ((n / tot) * 11).toFixed(1)])));
console.log('Motivos mais comuns:', Object.entries(motivos).sort((a, b) => b[1] - a[1]).slice(0, 8));

function zebra(efeito, na, nb) {
  EFEITO_MOTIVACAO.motivado = efeito;
  EFEITO_MOTIVACAO.desanimado = -efeito;
  let pts = 0;
  for (let k = 0; k < N; k++) {
    const times = montarTimes(na, nb);
    const trocar = k % 2 === 1;
    const [a, b] = trocar ? jogar([times[1], times[0]], 'passivo', 'passivo', 9000 + k).reverse() : jogar(times, 'passivo', 'passivo', 9000 + k);
    pts += a > b ? 3 : a === b ? 1 : 0;
  }
  return Math.round((100 * pts) / (3 * N));
}
for (const ef of [0, 1, 2, 3]) console.log(`efeito ±${ef}: time mais fraco (nível 0.35 x 0.15) faz ${zebra(ef, 0.35, 0.15)}% dos pontos; parecidos (0.15 x 0.15) ${zebra(ef, 0.15, 0.15)}%`);
