// Estatísticas: o resumo de uma partida terminada, pronto para guardar no banco de dados
// (só para quem entrou com a conta), e as contas dos rankings a partir de muitos resumos.
import { JOGADOR_POR_ID } from '../dados/jogadores.js';

// Resumo de uma partida: placar, times e o que cada craque que entrou em campo fez.
export function resumoDaPartida(partida, { versao = '', eras = [] } = {}) {
  const jogadores = Object.entries(partida.registro).map(([id, r]) => {
    const m = partida.marcas[id] ?? {};
    return {
      id: Number(id),
      time: r.time,
      pos: r.pos,
      titular: r.titular,
      minutos: r.minutos,
      gols: m.gols ?? 0,
      assistencias: m.assistencias ?? 0,
      amarelos: m.amarelos ?? 0,
      vermelho: !!m.vermelho,
      sofridos: r.pos === 'GOL' ? r.sofridos : 0,
    };
  });
  return {
    versao,
    data: new Date().toISOString(),
    placar: [...partida.placar],
    penaltis: partida.penaltis ? [...partida.penaltis.placar] : null,
    times: partida.times.map((t, ti) => ({ nome: t.nome, era: eras[ti] ?? null })),
    jogadores,
  };
}

// Junta muitos resumos: totais por craque (e por posição em que jogou).
export function somarResumos(resumos) {
  const porJogador = new Map();
  for (const r of resumos) {
    for (const j of r.jogadores ?? []) {
      const t = porJogador.get(j.id) ?? { id: j.id, jogos: 0, minutos: 0, gols: 0, assistencias: 0, amarelos: 0, vermelhos: 0, jogosNoGol: 0, minutosNoGol: 0, sofridos: 0, porPosicao: {} };
      t.jogos++;
      t.minutos += j.minutos;
      t.gols += j.gols;
      t.assistencias += j.assistencias;
      t.amarelos += j.amarelos;
      t.vermelhos += j.vermelho ? 1 : 0;
      if (j.pos === 'GOL') {
        t.jogosNoGol++;
        t.minutosNoGol += j.minutos;
        t.sofridos += j.sofridos;
      }
      t.porPosicao[j.pos] = (t.porPosicao[j.pos] ?? 0) + 1;
      porJogador.set(j.id, t);
    }
  }
  return [...porJogador.values()].filter((t) => JOGADOR_POR_ID[t.id]);
}

// Rankings da tela de estatísticas. minJogos: para as médias não valerem com 1 jogo só.
export function rankings(totais, { minJogos = 3, limite = 10 } = {}) {
  const top = (lista, chave, crescente = false) =>
    lista.sort((a, b) => (crescente ? a[chave] - b[chave] : b[chave] - a[chave])).slice(0, limite);
  const goleiros = totais
    .filter((t) => t.jogosNoGol > 0)
    // Minutos em campo para sofrer um gol: quanto mais, melhor o goleiro. Sem levar gol, conta todos os minutos jogados.
    .map((t) => ({ ...t, minutosPorGolSofrido: t.sofridos ? t.minutosNoGol / t.sofridos : Infinity }));
  const minutosPorGolSofrido = goleiros
    .filter((g) => g.jogosNoGol >= minJogos)
    .sort((a, b) => b.minutosPorGolSofrido - a.minutosPorGolSofrido || b.minutosNoGol - a.minutosNoGol)
    .slice(0, limite);
  const comGols = totais.filter((t) => t.gols > 0 && t.jogos >= minJogos).map((t) => ({ ...t, minutosPorGol: t.minutos / t.gols }));
  const participacoes = totais.map((t) => ({ ...t, participacoes: t.gols + t.assistencias })).filter((t) => t.participacoes > 0);
  const posicoes = {};
  for (const t of totais) for (const [pos, n] of Object.entries(t.porPosicao)) (posicoes[pos] ??= []).push({ ...t, escalacoes: n });
  return {
    goleirosMaisEscalados: top([...goleiros], 'jogosNoGol'),
    goleirosMinutosPorGolSofrido: minutosPorGolSofrido,
    artilheiros: top([...totais], 'gols'),
    minutosPorGol: top(comGols, 'minutosPorGol', true),
    assistencias: top([...totais], 'assistencias'),
    participacoes: top(participacoes, 'participacoes'),
    maisEscalados: top([...totais], 'jogos'),
    maisMinutos: top([...totais], 'minutos'),
    maisEscaladosPorPosicao: Object.fromEntries(Object.entries(posicoes).map(([pos, l]) => [pos, top(l, 'escalacoes')])),
    amarelos: top([...totais], 'amarelos'),
    vermelhos: top([...totais], 'vermelhos'),
  };
}
