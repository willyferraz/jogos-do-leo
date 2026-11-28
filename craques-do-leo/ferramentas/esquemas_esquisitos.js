// Compara esquemas esquisitos (defesa furada) contra um 4-3-3 com os mesmos craques.
// Uso: node ferramentas/esquemas_esquisitos.js [jogos]
import { JOGADORES } from '../src/dados/jogadores.js';
import { FORMACOES } from '../src/dados/posicoes.js';
import { Partida } from '../src/logica/partida.js';
import { montarParaPartida } from '../src/logica/escalacao.js';

const N = Number(process.argv[2] ?? 2000);
const id = (n) => JOGADORES.find((j) => j.curto === n || j.nome === n).id;
const A = ['Courtois', 'Nuno Mendes', 'Van Dijk', 'Saliba', 'Hakimi', 'Rodri', 'Pedri', 'Vitinha', 'Vinícius Jr.', 'Mbappé', 'Lamine Yamal'].map(id);
const B = ['Alisson', 'Davies', 'Gabriel Magalhães', 'Rúben Dias', 'Alexander-Arnold', 'Rice', 'Valverde', 'João Neves', 'Raphinha', 'Haaland', 'Salah'].map(id);
const v = (pos, x, y) => ({ pos, x, y });
const base = FORMACOES['4-3-3'];
const troca = (mapa) => base.map((vg, i) => (mapa[i] ? v(mapa[i], vg.x, vg.y) : vg));
const ESQUEMAS = {
  '4-3-3': base,
  'só 1 zagueiro': troca({ 3: 'VOL' }),
  'sem zagueiro': troca({ 2: 'VOL', 3: 'MC' }),
  'sem laterais (2 zag)': troca({ 1: 'VOL', 4: 'MEI' }),
  'sem lateral esq.': troca({ 1: 'MEI' }),
  '3-4-3 (ok)': FORMACOES['3-4-3'],
};
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }
for (const [nome, vagas] of Object.entries(ESQUEMAS)) {
  let v1 = 0, e = 0, gp = 0, gc = 0;
  for (let k = 0; k < N; k++) {
    const t0 = montarParaPartida({ nome: 'X', cor: 0, formacao: '4-3-3', vagas, titulares: k % 2 ? B : A, reservas: [] });
    const t1 = montarParaPartida({ nome: 'Y', cor: 1, formacao: '4-3-3', vagas: null, titulares: k % 2 ? A : B, reservas: [] });
    const p = new Partida([t0, t1], rng(k + 1));
    while (!p.encerrada) p.passo();
    gp += p.placar[0]; gc += p.placar[1];
    if (p.placar[0] > p.placar[1]) v1++; else if (p.placar[0] === p.placar[1]) e++;
  }
  console.log(nome.padEnd(22), 'vitórias', (100 * v1 / N).toFixed(0) + '%', 'empates', (100 * e / N).toFixed(0) + '%', 'gols pró', (gp / N).toFixed(2), 'contra', (gc / N).toFixed(2));
}
