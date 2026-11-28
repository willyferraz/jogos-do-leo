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
      const pp = (t.porPosicao[j.pos] ??= { jogos: 0, minutos: 0, gols: 0, sofridos: 0 });
      pp.jogos++;
      pp.minutos += j.minutos;
      pp.gols += j.gols;
      pp.sofridos += j.pos === 'GOL' ? j.sofridos : 0;
      porJogador.set(j.id, t);
    }
  }
  return [...porJogador.values()].filter((t) => JOGADOR_POR_ID[t.id]);
}

// Rankings da tela de estatísticas. minJogos: para as médias não valerem com poucos jogos.
export function rankings(totais, { minJogos = 3, limite = 10 } = {}) {
  const top = (lista, chave, crescente = false, desempate = 'minutos') =>
    [...lista].sort((a, b) => (crescente ? a[chave] - b[chave] : b[chave] - a[chave]) || b[desempate] - a[desempate]).slice(0, limite);
  const comMinimo = (l, jogos = 'jogos') => l.filter((t) => t[jogos] >= minJogos);
  const porMinuto = (t, quantos, minutos = t.minutos) => (quantos ? minutos / quantos : Infinity);

  // Goleiros: só os minutos e gols em que estavam no gol.
  const goleiros = totais
    .filter((t) => t.jogosNoGol > 0)
    .map((t) => ({ ...t, jogos: t.jogosNoGol, minutos: t.minutosNoGol, sofridosPorJogo: (t.sofridos * 90) / Math.max(1, t.minutosNoGol), minutosPorGolSofrido: porMinuto(t, t.sofridos, t.minutosNoGol) }));
  const linha = totais.map((t) => ({
    ...t,
    minutosPorGol: porMinuto(t, t.gols),
    minutosPorAssistencia: porMinuto(t, t.assistencias),
    amarelosPorJogo: t.amarelos / Math.max(1, t.jogos),
    vermelhosPorJogo: t.vermelhos / Math.max(1, t.jogos),
    minutosPorAmarelo: porMinuto(t, t.amarelos),
    minutosPorVermelho: porMinuto(t, t.vermelhos),
  }));
  const posicoes = {};
  for (const t of totais) for (const [pos, pp] of Object.entries(t.porPosicao)) (posicoes[pos] ??= []).push({ ...t, naPosicao: pp, escalacoes: pp.jogos });
  return {
    goleirosMaisEscalados: top(goleiros, 'jogos'),
    goleirosMaisMinutos: top(goleiros, 'minutos'),
    goleirosMenosGolsPorJogo: top(comMinimo(goleiros), 'sofridosPorJogo', true),
    goleirosMinutosPorGolSofrido: top(comMinimo(goleiros), 'minutosPorGolSofrido'),
    artilheiros: top(linha.filter((t) => t.gols > 0), 'gols'),
    minutosPorGol: top(comMinimo(linha.filter((t) => t.gols > 0)), 'minutosPorGol', true),
    assistencias: top(linha.filter((t) => t.assistencias > 0), 'assistencias'),
    minutosPorAssistencia: top(comMinimo(linha.filter((t) => t.assistencias > 0)), 'minutosPorAssistencia', true),
    maisEscalados: top(linha, 'jogos'),
    maisMinutos: top(linha, 'minutos'),
    maisEscaladosPorPosicao: Object.fromEntries(Object.entries(posicoes).map(([pos, l]) => [pos, top(l, 'escalacoes')])),
    amarelosPorJogo: top(comMinimo(linha.filter((t) => t.amarelos > 0)), 'amarelosPorJogo'),
    vermelhosPorJogo: top(comMinimo(linha.filter((t) => t.vermelhos > 0)), 'vermelhosPorJogo'),
    minutosPorAmarelo: top(comMinimo(linha.filter((t) => t.amarelos > 0)), 'minutosPorAmarelo', true),
    minutosPorVermelho: top(comMinimo(linha.filter((t) => t.vermelhos > 0)), 'minutosPorVermelho', true),
  };
}
