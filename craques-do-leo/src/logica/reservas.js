// Reservas automáticos.
// Cada time recebe 7 reservas: 1 goleiro, 2 de defesa, 2 de meio-campo e 2 de ataque.
// Regra: o reserva precisa ter nota MENOR que a média dos titulares daquele setor.
// Entre os que podem, entra o melhor. Assim não existe sorte de pegar um reserva craque.
// Se não sobrar ninguém na base que respeite a regra, entra um "jogador da base" (inventado).

import { JOGADORES } from '../dados/jogadores.js';
import { FORMACOES, POSICOES, forcaNaVaga } from '../dados/posicoes.js';

export const COTA_RESERVAS = { GOL: 1, DEF: 2, MEI: 2, ATA: 2 };
const POSICAO_DA_BASE = { GOL: 'GOL', DEF: 'ZAG', MEI: 'MC', ATA: 'ATA' };

export function mediaDosSetores(time, porId) {
  const somas = {};
  FORMACOES[time.formacao].forEach((vaga, i) => {
    const j = porId[time.titulares[i]];
    if (!j) return;
    const g = POSICOES[vaga.pos].grupo;
    somas[g] ??= { total: 0, n: 0 };
    somas[g].total += forcaNaVaga(j, vaga.pos);
    somas[g].n++;
  });
  return Object.fromEntries(Object.entries(somas).map(([g, s]) => [g, s.total / s.n]));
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
        const candidato = JOGADORES.filter((j) => !usados.has(j.id) && POSICOES[j.pos].grupo === grupo && j.forca < media).sort(
          (a, b) => b.forca - a.forca,
        )[0];
        if (candidato) {
          usados.add(candidato.id);
          reservas[ti].push(candidato);
        } else {
          base++;
          const pos = POSICAO_DA_BASE[grupo];
          reservas[ti].push({
            id: 1000 + base,
            nome: `Jovem da base (${pos})`,
            curto: `Base ${pos}`,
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
