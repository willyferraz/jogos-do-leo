// Reservas automáticos.
// O jogo tem 8 tipos de posição: goleiro, zagueiro, lateral, volante, meio-campo, meia, ponta e atacante.
// Cada time recebe 7 reservas: um de cada tipo, menos um tipo sorteado (nunca o goleiro:
// sempre há um goleiro reserva). O sorteio prefere deixar de fora um tipo que o esquema do time
// nem usa (ex.: no 4-4-2 não há meia); se o esquema usa todos, sorteia entre todos.
// Regra de força: o reserva precisa ter nota MENOR que a média dos titulares daquele setor.
// Entre os que podem, entra o melhor. Assim não existe sorte de pegar um reserva craque.
// Se ninguém da posição respeitar a regra, entra o MAIS FRACO que sobrou dela;
// se a posição acabou, alguém do mesmo setor; depois de um setor vizinho; depois qualquer um.
// Só se acabarem todos os craques entra um garoto da base (na prática não acontece).

import { jogadoresDaEra } from '../dados/jogadores.js';
import { POSICOES, forcaNaVaga, vagasDoTime } from '../dados/posicoes.js';

// Os 8 tipos de posição dos reservas (lateral e ponta valem para os dois lados).
export const TIPOS_RESERVA = [
  { id: 'GOL', posicoes: ['GOL'] },
  { id: 'ZAG', posicoes: ['ZAG'] },
  { id: 'LAT', posicoes: ['LE', 'LD'] },
  { id: 'VOL', posicoes: ['VOL'] },
  { id: 'MC', posicoes: ['MC'] },
  { id: 'MEI', posicoes: ['MEI'] },
  { id: 'PON', posicoes: ['PE', 'PD'] },
  { id: 'ATA', posicoes: ['ATA'] },
];
export const NUMERO_DE_RESERVAS = 7;
const POSICAO_DA_BASE = { GOL: 'GOL', DEF: 'ZAG', MEI: 'MC', ATA: 'ATA' };

export function mediaDosSetores(time, porId) {
  const somas = {};
  vagasDoTime(time).forEach((vaga, i) => {
    const j = porId[time.titulares[i]];
    if (!j) return;
    const g = POSICOES[vaga.pos].grupo;
    somas[g] ??= { total: 0, n: 0 };
    somas[g].total += forcaNaVaga(j, vaga.pos);
    somas[g].n++;
  });
  return Object.fromEntries(Object.entries(somas).map(([g, s]) => [g, s.total / s.n]));
}

// Quais tipos de posição o time recebe (todos menos um sorteado, nunca o goleiro).
export function tiposDoTime(time, rng = Math.random) {
  const doEsquema = new Set(vagasDoTime(time).map((v) => v.pos));
  const linha = TIPOS_RESERVA.filter((t) => t.id !== 'GOL');
  const naoUsados = linha.filter((t) => !t.posicoes.some((p) => doEsquema.has(p)));
  const candidatos = naoUsados.length ? naoUsados : linha;
  const fora = candidatos[Math.floor(rng() * candidatos.length)];
  return TIPOS_RESERVA.filter((t) => t !== fora);
}

const VIZINHOS = { GOL: [], DEF: ['MEI'], MEI: ['DEF', 'ATA'], ATA: ['MEI'] };

function escolherUm(tipo, media, usados, era) {
  const grupo = POSICOES[tipo.posicoes[0]].grupo;
  const livres = jogadoresDaEra(era).filter((j) => !usados.has(j.id));
  const doGrupo = (g) => livres.filter((j) => POSICOES[j.pos].grupo === g);
  const melhorAbaixo = (lista) => lista.filter((j) => j.forca < media).sort((a, b) => b.forca - a.forca)[0];
  const maisFraco = (lista) => [...lista].sort((a, b) => a.forca - b.forca)[0];
  for (const lista of [livres.filter((j) => tipo.posicoes.includes(j.pos)), doGrupo(grupo), VIZINHOS[grupo].flatMap(doGrupo)]) {
    if (lista.length) return melhorAbaixo(lista) ?? maisFraco(lista);
  }
  return maisFraco(livres.filter((j) => grupo === 'GOL' || j.pos !== 'GOL'));
}

// times: os dois times com formacao e titulares (ids). Devolve [reservasTime0, reservasTime1].
export function escolherReservas(times, porId, rng = Math.random) {
  const usados = new Set(times.flatMap((t) => t.titulares));
  const medias = times.map((t) => mediaDosSetores(t, porId));
  const tipos = times.map((t) => tiposDoTime(t, rng));
  const reservas = [[], []];
  let base = 0;
  TIPOS_RESERVA.forEach((tipo, k) => {
    // Alterna quem escolhe primeiro, para ser justo.
    for (const ti of k % 2 === 0 ? [0, 1] : [1, 0]) {
      if (!tipos[ti].includes(tipo)) continue;
      const grupo = POSICOES[tipo.posicoes[0]].grupo;
      const media = medias[ti][grupo] ?? 80;
      const candidato = escolherUm(tipo, media, usados, times[ti].era); // reservas da mesma época do time
      if (candidato) {
        usados.add(candidato.id);
        reservas[ti].push(candidato);
      } else {
        base++;
        const pos = POSICAO_DA_BASE[grupo];
        reservas[ti].push({
          id: 9000 + base,
          nome: `Juninho ${base}`,
          curto: `Juninho ${base}`,
          clube: 'Categoria de base',
          pos,
          forca: Math.max(60, Math.floor(media) - 4),
          daBase: true,
        });
      }
    }
  });
  return reservas;
}
