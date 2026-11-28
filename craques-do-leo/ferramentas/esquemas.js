// Testa esquemas livres ("Editar posicionamento"): cada esquema joga contra as formações prontas,
// com times do mesmo nível e o técnico esperto dos dois lados.
// Mostra se o desenho muda o jogo (gols feitos e sofridos) sem nenhum ficar imbatível.
// Uso: node ferramentas/esquemas.js [partidas por esquema]
import { FORMACOES, esquemaValido, nomeDoEsquema } from '../src/dados/posicoes.js';
import { jogar, montarTimes } from './simular.js';

const N = Number(process.argv[2] || 2000);
const v = (pos, x, y) => ({ pos, x, y });
const G = v('GOL', 0.05, 0.5);
const linha = (pos, x, n) => Array.from({ length: n }, (_, i) => v(pos, x, (i + 1) / (n + 1)));
const ESQUEMAS = {
  ...Object.fromEntries(Object.entries(FORMACOES).map(([f, vs]) => [`pronta ${f}`, vs])),
  '3 meias': [G, v('LE', 0.22, 0.13), ...linha('ZAG', 0.18, 2), v('LD', 0.22, 0.87), v('VOL', 0.34, 0.5), ...linha('MEI', 0.55, 3), ...linha('ATA', 0.68, 2)],
  'Tudo no ataque': [G, ...linha('MC', 0.45, 4), ...linha('MEI', 0.55, 3), ...linha('ATA', 0.68, 3)],
  'Ferrolho': [G, v('LE', 0.22, 0.1), ...linha('ZAG', 0.17, 4), v('LD', 0.22, 0.9), ...linha('VOL', 0.33, 3), v('ATA', 0.68, 0.5)],
  'Muro sem ataque': [G, v('LE', 0.22, 0.1), ...linha('ZAG', 0.17, 4), v('LD', 0.22, 0.9), ...linha('VOL', 0.33, 3), v('MC', 0.45, 0.5)],
  '4 volantes e meias': [G, ...linha('ZAG', 0.18, 2), ...linha('VOL', 0.33, 3), ...linha('MC', 0.45, 4), v('ATA', 0.68, 0.5), v('MEI', 0.55, 0.5)].slice(0, 11),
  'Só pontas': [G, v('LE', 0.22, 0.13), ...linha('ZAG', 0.18, 2), v('LD', 0.22, 0.87), ...linha('MC', 0.42, 2), v('PE', 0.6, 0.12), v('PD', 0.6, 0.88), ...linha('ATA', 0.68, 2)],
  '3 zagueiros, 3 atacantes, 3 meias': [G, ...linha('ZAG', 0.18, 3), v('VOL', 0.34, 0.5), ...linha('MEI', 0.55, 3), ...linha('ATA', 0.68, 3)],
  '2 zagueiros e só': [G, ...linha('ZAG', 0.18, 2), ...linha('MC', 0.45, 4), ...linha('MEI', 0.55, 2), ...linha('ATA', 0.68, 2)].slice(0, 11),
};
const FORMS = Object.keys(FORMACOES);

console.log(`=== ${N} partidas por esquema (contra formações prontas sorteadas, mesmo nível, esperto x esperto) ===`);
for (const [nome, vagas] of Object.entries(ESQUEMAS)) {
  if (!esquemaValido(vagas)) {
    console.log(`${nome}: esquema inválido`);
    continue;
  }
  let v = 0, e = 0, gp = 0, gc = 0;
  for (let k = 0; k < N; k++) {
    const times = montarTimes(0.15, 0.15, vagas, FORMACOES[FORMS[k % FORMS.length]]);
    const trocar = k % 2 === 1;
    const [a, b] = trocar ? jogar([times[1], times[0]], 'esperto', 'esperto', 5000 + k).reverse() : jogar(times, 'esperto', 'esperto', 5000 + k);
    gp += a; gc += b;
    if (a > b) v++; else if (a === b) e++;
  }
  const pontos = Math.round((100 * (3 * v + e)) / (3 * N));
  console.log(`${nome.padEnd(36)} ${nomeDoEsquema(vagas).padEnd(9)} | gols ${(gp / N).toFixed(2)} x ${(gc / N).toFixed(2)} | aproveitamento ${pontos}%`);
}
