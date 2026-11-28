// Reservas automáticos.
// Cada time recebe 7 reservas: 1 goleiro, 2 de defesa, 2 de meio-campo e 2 de ataque.
// Regra: o reserva precisa ter nota MENOR que a média dos titulares daquele setor.
// Entre os que podem, entra o melhor. Assim não existe sorte de pegar um reserva craque.
// Se ninguém do setor respeitar a regra, entra o MAIS FRACO que sobrou do setor;
// se o setor acabou, um jogador de um setor vizinho; depois qualquer um que sobrou.
// Só se acabarem todos os craques entra um garoto da base (na prática não acontece).

import { jogadoresDaEra } from '../dados/jogadores.js';
import { POSICOES, forcaNaVaga, vagasDoTime } from '../dados/posicoes.js';

export const COTA_RESERVAS = { GOL: 1, DEF: 2, MEI: 2, ATA: 2 };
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

const VIZINHOS = { GOL: [], DEF: ['MEI'], MEI: ['DEF', 'ATA'], ATA: ['MEI'] };

function escolherUm(grupo, media, usados, era) {
  const livres = jogadoresDaEra(era).filter((j) => !usados.has(j.id));
  const doGrupo = (g) => livres.filter((j) => POSICOES[j.pos].grupo === g);
  const melhorAbaixo = (lista) => lista.filter((j) => j.forca < media).sort((a, b) => b.forca - a.forca)[0];
  const maisFraco = (lista) => [...lista].sort((a, b) => a.forca - b.forca)[0];
  const mesmo = doGrupo(grupo);
  if (mesmo.length) return melhorAbaixo(mesmo) ?? maisFraco(mesmo);
  const vizinhos = VIZINHOS[grupo].flatMap(doGrupo);
  if (vizinhos.length) return melhorAbaixo(vizinhos) ?? maisFraco(vizinhos);
  return maisFraco(livres.filter((j) => grupo === 'GOL' || j.pos !== 'GOL'));
}

// times: os dois times com formacao e titulares (ids). Devolve [reservasTime0, reservasTime1].
export function escolherReservas(times, porId) {
  const usados = new Set(times.flatMap((t) => t.titulares));
  const medias = times.map((t) => mediaDosSetores(t, porId));
  const reservas = [[], []];
  let base = 0;
  Object.entries(COTA_RESERVAS).forEach(([grupo, qtd], gi) => {
    for (let k = 0; k < qtd; k++) {
      // Alterna quem escolhe primeiro, para ser justo.
      for (const ti of (k + gi) % 2 === 0 ? [0, 1] : [1, 0]) {
        const media = medias[ti][grupo] ?? 80;
        const candidato = escolherUm(grupo, media, usados, times[ti].era); // reservas da mesma época do time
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
    }
  });
  return reservas;
}
