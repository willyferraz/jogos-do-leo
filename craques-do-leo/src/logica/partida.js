// O "motor" da partida: decide minuto a minuto o que acontece no jogo.
// Não desenha nada na tela, só faz as contas. A cena CenaPartida mostra o resultado.

import { FORMACOES, POSICOES, forcaNaVaga } from '../dados/posicoes.js';
import { aproveitamentoPenalti, chanceDeGolPenalti } from '../dados/penaltis.js';
import { chanceDeContusao } from '../dados/lesoes.js';
import { TATICAS_ATAQUE, TATICAS_DEFESA, ehCraque } from '../dados/taticas.js';
import { EFEITO_MOTIVACAO, sortearMotivacao } from './motivacao.js';
import { BONUS_GOSTOU, DURACAO_CONVERSA, ESPERA_CONVERSA, PENALIDADE_BRONCA } from '../dados/treinador.js';
import { ABALO, LIMITE_MORAL, MOTIVACAO, calcularEntrosamento, motivoRivalidade, reacaoAoGol } from '../dados/rivalidades.js';

export const MAX_TROCAS = 5;
// Regra da IFAB (Lei 3): as 5 trocas só podem ser feitas em no máximo 3 paradas durante o jogo.
// Trocas no intervalo (ou antes do jogo começar) não contam como parada.
export const MAX_PARADAS = 3;
const MORAL_GOL = 2; // ânimo de quem fez o gol ou deu a assistência
// Cartões mexem com o ânimo: o amarelado perde 2 na nota até o fim do jogo,
// e no vermelho os companheiros do mesmo setor do expulso perdem 1 cada.
export const ABALO_AMARELO = 2;
export const ABALO_EXPULSAO_SETOR = 1;

const limitar = (v, min, max) => Math.max(min, Math.min(max, v));

// Quanto cada posição ajuda em cada parte do jogo.
const PESOS = {
  def: { ZAG: 1, LE: 0.7, LD: 0.7, VOL: 0.5, MC: 0.2, MEI: 0.1, PE: 0.1, PD: 0.1 },
  meio: { ZAG: 0.1, LE: 0.3, LD: 0.3, VOL: 0.8, MC: 1, MEI: 0.8, PE: 0.3, PD: 0.3, ATA: 0.2 },
  ata: { LE: 0.2, LD: 0.2, VOL: 0.1, MC: 0.3, MEI: 0.6, PE: 1, PD: 1, ATA: 1 },
  // Ataque e defesa pelo meio e pelos lados (usados pelas táticas).
  ataMeio: { LE: 0.05, LD: 0.05, VOL: 0.1, MC: 0.4, MEI: 0.8, PE: 0.35, PD: 0.35, ATA: 1 },
  ataLados: { LE: 0.7, LD: 0.7, MC: 0.2, MEI: 0.3, PE: 1, PD: 1, ATA: 0.35 },
  defMeio: { ZAG: 1, LE: 0.25, LD: 0.25, VOL: 0.8, MC: 0.3, MEI: 0.1 },
  defLados: { ZAG: 0.35, LE: 1, LD: 1, VOL: 0.2, MC: 0.2, PE: 0.35, PD: 0.35 },
};
// Pontas (PE/PD) mudam de papel conforme a altura no campo: mais à frente pesam mais no ataque
// (e ainda ajudam um pouco no meio); mais atrás viram quase meias pelos lados e ajudam mais no meio
// e na marcação. Na altura das formações prontas (4-3-3) o peso é o da tabela acima.
const ALTURA_PONTA = 0.62; // onde ficam as pontas do 4-3-3
const AJUSTE_PONTA = {
  // [quanto muda lá na frente, quanto muda lá atrás], somado ao peso da tabela
  meio: [-0.1, 0.25],
  ata: [0.1, -0.3],
  ataMeio: [0.05, -0.1],
  ataLados: [0.1, -0.3],
  defLados: [-0.1, 0.2],
  def: [-0.05, 0.1],
};
export function peso(setor, vaga) {
  const pos = typeof vaga === 'string' ? vaga : vaga.pos;
  const base = PESOS[setor][pos] ?? 0;
  if ((pos !== 'PE' && pos !== 'PD') || typeof vaga === 'string' || vaga.x == null || !AJUSTE_PONTA[setor]) return base;
  const h = limitar((vaga.x - ALTURA_PONTA) / 0.14, -1, 1); // -1 lá atrás (perto do meio), +1 colado na área
  const [frente, tras] = AJUSTE_PONTA[setor];
  return Math.max(0, base + (h >= 0 ? frente * h : tras * -h));
}

// Soma dos pesos num 4-3-3, para a força de cada setor ficar na mesma escala das notas.
const BASE = Object.fromEntries(Object.keys(PESOS).map((s) => [s, FORMACOES['4-3-3'].reduce((t, v) => t + peso(s, v), 0)]));
// Gente chegando na área num 4-3-3 (ver presencaNaArea).
const naAreaDaVaga = (v) => (v.pos === 'ATA' ? 1 : peso('ata', v) * (v.pos === 'PE' || v.pos === 'PD' ? 0.5 : 0.25));
const BASE_AREA = FORMACOES['4-3-3'].reduce((t, v) => t + naAreaDaVaga(v), 0);

// Chance máxima de criar uma jogada de gol num minuto (só chega perto disso contra uma defesa muito desfalcada).
export const CHANCE_MAXIMA = 0.26;

// Quanto atacar pelo meio ou pelos lados pode ajudar, no máximo (10%), para nenhum desenho ficar imbatível.
const JEITO_MAXIMO = 1.1;
// Contra-ataque contra time com pouca gente defendendo (ver chanceContraAtaque).
const CONTRA_ATAQUE = 0.1;
const FOLGA_CONTRA_ATAQUE = 1.15;

// Jeito de um esquema (sem olhar os craques): defesa, meio e ataque comparados a um 4-3-3 (1 = igual).
export function perfilDoEsquema(vagas) {
  const perfil = Object.fromEntries(['def', 'meio', 'ata'].map((s) => [s, vagas.reduce((t, v) => t + peso(s, v), 0) / BASE[s]]));
  perfil.def *= buracosNaDefesa(vagas).total;
  return perfil;
}

// Domínio do meio-campo aumenta a chance de criar jogadas (expoente; limitado a -15%/+20%).
const DOMINIO_MEIO = 0.5;
// Cada jogador a mais chegando na área aumenta a chance de o chute virar gol.
const PRESENCA_NA_AREA = 0.06;

// Quanto a defesa furada deixa o goleiro exposto (chute vira gol com mais facilidade).
const EXPOSICAO_GOLEIRO = 1.2;


// Força real de quem está em campo: nota na vaga + entrosamento + moral, diminuída pelo cansaço.
export const PERDA_MAXIMA_CANSACO = 0.28;

export function forcaEfetiva(e) {
  if (!e || !e.jogador || e.expulso) return 0;
  const energia = e.energia ?? 100;
  const base = forcaNaVaga(e.jogador, e.vaga.pos) + (e.entrosamento ?? 0) + (e.moral ?? 0) + (e.animo ?? 0) + (e.motivacao ?? 0) + (e.abaloCartao ?? 0);
  // Cansaço pesa pouco no começo e mais no fim do jogo (curva, não reta).
  const cansaco = (100 - energia) / 100;
  return base * (1 - PERDA_MAXIMA_CANSACO * cansaco * cansaco);
}

// Goleiro improvisado (jogador de linha no gol) defende mal, mas não tão mal que o jogo vire 10 x 0.
export const PISO_GOLEIRO = 62;
export const forcaDoGoleiro = (f) => Math.max(f, PISO_GOLEIRO);

// Quando um time já ganha com folga, ele relaxa e as chances dele de marcar caem um pouco
// a cada gol de diferença (evita placares esquisitos). Vale a partir desta diferença:
const FOLGA_GOLEADA = 3;
const RELAXO_POR_GOL = 0.75;

// Esquema esquisito na defesa leva punição grande (vale para o esquema montado e para o editado no campo):
// - só 1 zagueiro (ou nenhum): o meio da defesa fica aberto;
// - com menos de 3 zagueiros, cada lado sem lateral fica aberto;
// - menos de 3 jogadores na linha de defesa (zagueiros + laterais).
// Olha só o desenho (as vagas), não quem foi expulso: isso já pesa de outro jeito.
export function buracosNaDefesa(vagas) {
  const n = (pos) => vagas.filter((v) => v.pos === pos).length;
  const zag = n('ZAG');
  let meio = zag === 0 ? 0.3 : zag === 1 ? 0.5 : 1;
  let lados = 1;
  const motivos = [];
  if (zag <= 1) motivos.push(zag === 0 ? 'sem zagueiro' : 'só 1 zagueiro');
  if (zag < 3) {
    const semLado = ['LE', 'LD'].filter((p) => n(p) === 0).length;
    lados = 0.7 ** semLado;
    if (semLado) motivos.push(semLado === 2 ? 'sem laterais' : n('LE') ? 'sem lateral direito' : 'sem lateral esquerdo');
  }
  const linha = zag + n('LE') + n('LD');
  let total = Math.sqrt(meio * lados);
  if (linha < 3) {
    total *= 0.8;
    meio *= 0.85;
    lados *= 0.85;
    motivos.push(`só ${linha} na defesa`);
  }
  return { meio, lados, total, motivos };
}

// Força do time em cada parte do campo.
export function calcularSetores(campo) {
  const soma = Object.fromEntries(Object.keys(PESOS).map((s) => [s, 0]));
  let gol = 20; // sem goleiro, fica quase impossível defender
  for (const e of campo) {
    if (!e || !e.jogador || e.expulso) continue;
    const f = forcaEfetiva(e);
    if (e.vaga.pos === 'GOL') {
      gol = forcaDoGoleiro(f);
      continue;
    }
    for (const s of Object.keys(PESOS)) soma[s] += peso(s, e.vaga) * f;
  }
  const r = { gol };
  for (const s of Object.keys(PESOS)) r[s] = soma[s] / BASE[s];
  const buraco = buracosNaDefesa(campo.filter((e) => e?.vaga).map((e) => e.vaga));
  r.def *= buraco.total;
  r.defMeio *= buraco.meio;
  r.defLados *= buraco.lados;
  return r;
}

function sortearComPeso(itens, pesoDe, rng) {
  const pesos = itens.map(pesoDe);
  const total = pesos.reduce((a, b) => a + b, 0);
  if (total <= 0) return itens[Math.floor(rng() * itens.length)];
  let r = rng() * total;
  for (let i = 0; i < itens.length; i++) {
    r -= pesos[i];
    if (r <= 0) return itens[i];
  }
  return itens[itens.length - 1];
}

// Efeito das táticas. "ataque" e "defesa" são a força que o time leva para a jogada.
// "chance" multiplica a chance de criar uma jogada de gol.
// Efeito das instruções (táticas). Cada time tem uma para atacar e outra para defender.
// Pouco ≈ 5%, médio ≈ 12%, muito ≈ 25%.
export const EFEITO_TATICA = {
  tudoChance: 1.18, // tudo ao ataque: mais chances
  tudoAberto: 1.25, // ... e o adversário chega muito mais
  trabalharChance: 0.88, // trabalhar a bola: chuta menos...
  trabalharGol: 1.05, // ... mas em lance melhor
  trabalharCansa: 1.12, // ... e cansa o adversário
  ladosPeso: 1.7, // pelos lados: laterais e pontas chutam mais
  ladosGol: 1.1,
  ladosAtacantesSoltos: 1.12, // ... e os atacantes do outro time ficam soltos
  contraCraque: 1.12, // contra-ataque: craques decidem mais (dos dois lados)
  pressaoChance: 0.93, // pressão: o adversário chega um pouco menos
  pressaoCansa: 1.5, // ... e meio, pontas e atacantes cansam muito
  zonaComum: 0.88, // zona: segura jogadores comuns
  zonaCraque: 1.06, // ... e os craques acham espaço
  retrancaChance: 0.65, // retranca: o adversário chega bem menos...
  retrancaSemAtaque: 0.55, // ... o time quase não ataca
  retrancaCansa: 1.25, // ... e cansa todo mundo
  retrancaFolego: 10, // minutos que a retranca aguenta antes de ceder
  retrancaCede: 0.025, // por minuto depois disso (até 1.15)
  // Quando uma tática anula ou supera a outra:
  ladosContraRetranca: 1.2, // a retranca fecha o meio e deixa os lados
  contraContraTudo: 1.15, // quem joga no contra-ataque castiga quem foi todo para frente
};
const E = EFEITO_TATICA;
const SETOR_PRESSAO = new Set(['MC', 'MEI', 'VOL', 'PE', 'PD', 'ATA']);
const DOS_LADOS = new Set(['LE', 'LD', 'PE', 'PD']);

// Atacar pelo meio ou pelos lados conforme o formato dos dois esquemas.
function confronto(s, ata, def, minutoRetranca) {
  const ataque0 = Math.sqrt(s.ata.ataMeio * Math.max(1, s.ata.ataLados));
  const defesa0 = Math.sqrt(s.def.defMeio * Math.max(1, s.def.defLados));
  let ataque = ataque0;
  let defesa = defesa0;
  let chance = 1;
  // Pelos lados só ajuda quando o time é mais forte pelos lados e o adversário é mais fraco ali.
  if (ata.ataque === 'lados') {
    const jeitoAtaque = limitar((s.ata.ataMeio / Math.max(1, s.ata.ataLados)) ** 0.25, 1 / JEITO_MAXIMO, JEITO_MAXIMO);
    const jeitoDefesa = limitar((s.def.defMeio / Math.max(1, s.def.defLados)) ** 0.25, 1 / JEITO_MAXIMO, JEITO_MAXIMO);
    ataque = ataque0 / jeitoAtaque;
    defesa = defesa0 / jeitoDefesa;
  }
  if (ata.ataque === 'tudo') chance *= E.tudoChance;
  if (ata.ataque === 'trabalhar') chance *= E.trabalharChance;
  if (ata.defesa === 'retranca') chance *= E.retrancaSemAtaque;
  // Quem defende
  if (def.ataque === 'tudo') chance *= E.tudoAberto * (ata.ataque === 'contra' ? E.contraContraTudo : 1);
  if (def.defesa === 'pressao' && ata.ataque !== 'trabalhar') chance *= E.pressaoChance; // trocar passes escapa da pressão
  if (def.defesa === 'retranca') {
    const cede = Math.max(0, minutoRetranca - E.retrancaFolego) * E.retrancaCede;
    chance *= Math.min(1.15, E.retrancaChance + cede) * (ata.ataque === 'lados' ? E.ladosContraRetranca : 1);
  }
  return { ataque, defesa, chance };
}

// Quanto cada tática mexe na posse de bola (quem tem o meio mais forte fica mais com a bola).
const MEIO_TATICA = { normal: 1, contra: 1, tudo: 1.03, trabalhar: 1.03, lados: 1, pressao: 1.06, zona: 1, retranca: 0.97 };

export class Partida {
  // times: [{ nome, cor, titulares: [{ jogador, vaga }] (11), reservas: [jogador] }]
  constructor(times, rng = Math.random) {
    this.rng = rng;
    this.times = times.map((t) => ({
      nome: t.nome,
      cor: t.cor,
      campo: t.titulares.map((x) => ({ jogador: x.jogador, vaga: x.vaga, energia: 100, amarelos: 0, expulso: false, moral: 0, entrosamento: 0 })),
      banco: t.reservas.map((j) => ({ jogador: j, energia: 100 })),
      trocas: 0,
      paradas: [], // momentos do jogo em que o time parou para trocar (veja momentoDaTroca)
      sairam: [],
      taticaAtaque: 'normal',
      taticaDefesa: 'normal',
      retrancaDesde: 0,
      pares: [],
      conversa: null, // { tipo, ate } enquanto a conversa do treinador faz efeito
      podeConversarEm: 0,
    }));
    this.sortearMotivacoes();
    this.times.forEach((_, ti) => this.atualizarEntrosamento(ti));
    this.placar = [0, 0];
    this.gols = [];
    this.tempo = 1;
    this.minuto = 0;
    this.acrescimo = [1 + this.inteiro(3), 2 + this.inteiro(4)];
    this.posse = null;
    this.encerrada = false;
    this.minutosJogados = 0; // conta todos os minutos, inclusive acréscimos
    this.estatisticas = { posse: [0, 0], chutes: [0, 0], noGol: [0, 0] };
    this.expulsos = [[], []];
    this.lances = []; // linha do tempo para a tela final: gols, cartões, pênaltis, trocas, contusões, defesas, quase gols, conversas e reações
    this.marcas = {}; // por id do jogador: { gols, assistencias, amarelos, vermelho }
    // Para as estatísticas (estatisticas.js): por id do jogador, em que time e posição jogou,
    // se começou jogando, quantos minutos ficou em campo e quantos gols sofreu no gol.
    this.registro = {};
    this.times.forEach((t, ti) => t.campo.forEach((e) => this.registrar(e, ti, true)));
  }

  registrar(e, ti, titular = false) {
    return (this.registro[e.jogador.id] ??= { time: ti, pos: e.vaga.pos, titular, minutos: 0, sofridos: 0 });
  }

  // Motivação para a partida (veja motivacao.js): sorteada quando o jogo começa, para titulares e reservas.
  sortearMotivacoes() {
    this.times.forEach((t, ti) => {
      const outro = this.times[1 - ti];
      const adversarios = [...outro.campo.map((e) => e.jogador), ...outro.banco.map((b) => b.jogador)];
      for (const e of [...t.campo, ...t.banco]) {
        const { humor, motivo } = sortearMotivacao(e.jogador, e.vaga?.pos ?? e.jogador.pos, adversarios, this.rng);
        Object.assign(e, { humor, motivoHumor: motivo, motivacao: EFEITO_MOTIVACAO[humor] });
      }
    });
  }

  marcar(jogador, tipo) {
    const m = (this.marcas[jogador.id] ??= { gols: 0, assistencias: 0, amarelos: 0, vermelho: false });
    if (tipo === 'vermelho' || tipo === 'contusao') m[tipo] = true;
    else m[tipo]++;
  }

  marcasDe(jogador) {
    return this.marcas[jogador.id] ?? { gols: 0, assistencias: 0, amarelos: 0, vermelho: false };
  }

  inteiro(n) {
    return Math.floor(this.rng() * n);
  }

  get rotuloMinuto() {
    if (this.tempo === 1 && this.minuto > 45) return `45+${this.minuto - 45}'`;
    if (this.tempo === 2 && this.minuto > 90) return `90+${this.minuto - 90}'`;
    return `${this.minuto}'`;
  }

  // Posse de bola em porcentagem, ex.: [55, 45].
  get posseEmPorcento() {
    const [a, b] = this.estatisticas.posse;
    if (a + b === 0) return [50, 50];
    const pa = Math.round((100 * a) / (a + b));
    return [pa, 100 - pa];
  }

  emCampo(ti) {
    return this.times[ti].campo.map((e, idx) => ({ e, idx })).filter(({ e }) => !e.expulso);
  }

  goleiro(ti) {
    return this.times[ti].campo.find((e) => e.vaga.pos === 'GOL' && !e.expulso) ?? null;
  }

  // bloco: 'ataque' ou 'defesa'. O contra-ataque vale para os dois; trocar um bloco tira o contra-ataque do outro.
  mudarTatica(ti, tatica, bloco = 'ataque') {
    const t = this.times[ti];
    if (!TATICAS_ATAQUE.includes(tatica)) bloco = 'defesa';
    if (!TATICAS_DEFESA.includes(tatica)) bloco = 'ataque';
    if (tatica === 'contra') {
      t.taticaAtaque = t.taticaDefesa = 'contra';
    } else {
      if (bloco === 'ataque') t.taticaAtaque = tatica;
      else t.taticaDefesa = tatica;
      if (t.taticaAtaque === 'contra') t.taticaAtaque = 'normal';
      if (t.taticaDefesa === 'contra') t.taticaDefesa = 'normal';
    }
    if (t.taticaDefesa === 'retranca' && bloco === 'defesa' && tatica === 'retranca') t.retrancaDesde = this.minutosJogados;
  }

  taticas(ti) {
    return { ataque: this.times[ti].taticaAtaque, defesa: this.times[ti].taticaDefesa };
  }

  // O treinador conversa com o time. Devolve quem gostou e quem não gostou.
  conversar(ti, tipo) {
    const t = this.times[ti];
    if (this.encerrada) return { ok: false, msg: 'O jogo já acabou.' };
    if (this.minutosJogados < t.podeConversarEm) {
      return { ok: false, msg: `Espere ${t.podeConversarEm - this.minutosJogados} minutos para conversar de novo.` };
    }
    const gostaram = [];
    const naoGostaram = [];
    for (const e of t.campo) {
      if (e.expulso) continue;
      if (e.jogador.temperamento === tipo) {
        e.animo = BONUS_GOSTOU;
        gostaram.push(e.jogador);
      } else if (tipo === 'bronca') {
        e.animo = PENALIDADE_BRONCA;
        naoGostaram.push(e.jogador);
      } else {
        e.animo = 0;
      }
    }
    if (gostaram.length || naoGostaram.length) this.lances.push({ tipo: 'conversa', time: ti, minuto: this.rotuloMinuto, conversa: tipo, gostaram: [...gostaram], naoGostaram: [...naoGostaram] });
    t.conversa = { tipo, ate: this.minutosJogados + DURACAO_CONVERSA };
    t.podeConversarEm = this.minutosJogados + ESPERA_CONVERSA;
    return { ok: true, gostaram, naoGostaram };
  }

  encerrarConversas(eventos) {
    this.times.forEach((t, ti) => {
      if (!t.conversa || this.minutosJogados <= t.conversa.ate) return;
      t.conversa = null;
      for (const e of t.campo) e.animo = 0;
      eventos.push({ tipo: 'fimConversa', time: ti });
    });
  }

  atualizarEntrosamento(ti) {
    const t = this.times[ti];
    const { bonus, pares } = calcularEntrosamento(t.campo);
    t.campo.forEach((e, i) => (e.entrosamento = bonus[i]));
    t.pares = pares;
  }

  // Avança um minuto e devolve a lista do que aconteceu.
  passo() {
    if (this.encerrada) return [];
    // Pênalti que ninguém escolheu quem bate (ex.: no simulador): bate o melhor batedor em campo.
    if (this.penaltiPendente) return [this.cobrarPenalti(this.melhorCobrador(this.penaltiPendente.time))];
    // Jogador machucado esperando a troca (ex.: no simulador): entra o melhor reserva para aquela vaga.
    if (this.trocaPendente) {
      const { time, idx } = this.trocaPendente;
      this.substituir(time, idx, this.melhorReserva(time, idx));
    }
    if (this.tempo === 1 && this.minuto >= 45 + this.acrescimo[0]) {
      this.tempo = 2;
      this.minuto = 45;
      this.descansar();
      this.noIntervalo = true;
      return [{ tipo: 'intervalo' }];
    }
    if (this.tempo === 2 && this.minuto >= 90 + this.acrescimo[1]) {
      this.encerrada = true;
      return [{ tipo: 'fim' }];
    }

    this.minuto++;
    this.minutosJogados++;
    this.times.forEach((t, ti) => t.campo.forEach((e) => !e.expulso && this.registrar(e, ti).minutos++));
    this.noIntervalo = false;
    const eventos = [];
    this.encerrarConversas(eventos);
    if ((this.tempo === 1 && this.minuto === 45) || (this.tempo === 2 && this.minuto === 90)) {
      eventos.push({ tipo: 'acrescimo', minutos: this.acrescimo[this.tempo - 1] });
    }
    this.cansar();
    const contusao = this.sortearContusao();
    if (contusao) {
      eventos.push(contusao);
      return eventos; // o jogo para para atender o machucado
    }

    const s = [calcularSetores(this.times[0].campo), calcularSetores(this.times[1].campo)];
    const tat = [this.taticas(0), this.taticas(1)];
    // Quem tem o meio-campo mais forte fica mais com a bola.
    const m = [0, 1].map((ti) => s[ti].meio * MEIO_TATICA[tat[ti].ataque] * (tat[ti].defesa === tat[ti].ataque ? 1 : MEIO_TATICA[tat[ti].defesa]));
    const pA = limitar(m[0] ** 3 / (m[0] ** 3 + m[1] ** 3), 0.3, 0.7);
    const ataca = this.rng() < pA ? 0 : 1;
    const defende = 1 - ataca;
    this.posse = ataca;
    this.estatisticas.posse[ataca]++;
    eventos.push({ tipo: 'posse', time: ataca });

    // Ataque forte contra defesa fraca cria mais chances de gol.
    const c = confronto({ ata: s[ataca], def: s[defende] }, tat[ataca], tat[defende], this.minutosJogados - this.times[defende].retrancaDesde);
    // Quem manda no meio-campo, além de ficar mais com a bola, troca passes melhor e cria jogadas mais perigosas.
    const dominio = limitar((m[ataca] / Math.max(1, m[defende])) ** DOMINIO_MEIO, 0.85, 1.2);
    const pChance = limitar(0.105 * (c.ataque / c.defesa) ** 2 * c.chance * dominio, 0.03, CHANCE_MAXIMA);
    const pFalta = 0.1 * (tat[defende].defesa === 'pressao' ? 1.4 : 1);
    const r = this.rng();
    if (r < pChance) eventos.push(this.chute(ataca, s[defende].gol, false));
    else if (r < pChance + pFalta) eventos.push(...this.falta(defende, ataca, s[defende].gol));
    else if (r < pChance + pFalta + this.chanceContraAtaque(ataca)) eventos.push({ ...this.chute(defende, s[ataca].gol, false), contraAtaque: true });
    return eventos;
  }

  // Contusão: a cada minuto, cada jogador em campo tem uma chancezinha de se machucar.
  // Quem tem histórico de muitas lesões se machuca mais, e o cansaço aumenta a chance.
  // No máximo uma contusão por minuto.
  sortearContusao() {
    for (const [ti, t] of this.times.entries()) {
      for (const [idx, e] of t.campo.entries()) {
        if (e.expulso || e.machucado) continue;
        const cansaco = (100 - (e.energia ?? 100)) / 100;
        if (this.rng() >= chanceDeContusao(e.jogador) * (1 + cansaco)) continue;
        e.machucado = true;
        this.lances.push({ tipo: 'contusao', time: ti, minuto: this.rotuloMinuto, jogador: e.jogador });
        this.marcar(e.jogador, 'contusao');
        const podeTrocar = t.trocas < MAX_TROCAS && t.banco.length > 0 && this.podeParar(ti);
        if (podeTrocar) {
          // O jogo espera o treinador escolher quem entra (veja substituir).
          this.trocaPendente = { time: ti, idx };
        } else {
          // Sem troca possível: ele sai e o time fica com um a menos.
          e.expulso = true;
          this.atualizarEntrosamento(ti);
        }
        return { tipo: 'contusao', time: ti, idx, jogador: e.jogador, trocaObrigatoria: podeTrocar };
      }
    }
    return null;
  }

  // Melhor reserva para uma vaga (usado quando ninguém escolhe, como no simulador).
  melhorReserva(ti, idx) {
    const t = this.times[ti];
    const vaga = t.campo[idx].vaga;
    let melhor = 0;
    t.banco.forEach((b, k) => {
      const valor = (x) => forcaEfetiva({ jogador: x.jogador, vaga, energia: x.energia, motivacao: x.motivacao });
      if (valor(b) > valor(t.banco[melhor])) melhor = k;
    });
    return melhor;
  }

  // Quantos chegam na área para finalizar, comparado a um 4-3-3 (1 centroavante + 2 pontas): 1 = igual.
  // Cada um a mais (ou a menos) muda um pouco a chance de o chute virar gol.
  presencaNaArea(ti) {
    const n = this.times[ti].campo.reduce((t, e) => t + (e.expulso ? 0 : naAreaDaVaga(e.vaga)), 0);
    return limitar(1 + PRESENCA_NA_AREA * (n - BASE_AREA), 0.9, 1.15);
  }

  // Contra-ataque: um time com poucos jogadores que defendem (esquema muito ofensivo, ou com expulsos)
  // perde a bola e leva o contra-ataque. Num esquema equilibrado isso quase não acontece.
  chanceContraAtaque(ti) {
    const defesa = this.times[ti].campo.reduce((t, e) => t + (e.expulso ? 0 : peso('def', e.vaga)), 0) / BASE.def;
    return limitar(CONTRA_ATAQUE * (1 / Math.max(defesa, 0.1) - FOLGA_CONTRA_ATAQUE), 0, 0.2);
  }

  // Quanto as táticas dos dois times mudam a chance de um chute virar gol.
  efeitoTaticoNoChute(e, meu, outro) {
    const craque = ehCraque(e.jogador);
    let x = 1;
    if (meu.ataque === 'trabalhar' && outro.defesa !== 'zona') x *= E.trabalharGol; // a zona fecha os espaços do toque de bola
    if (meu.ataque === 'lados' && DOS_LADOS.has(e.vaga.pos)) x *= E.ladosGol;
    if (outro.ataque === 'lados' && e.vaga.pos === 'ATA') x *= E.ladosAtacantesSoltos;
    if (craque && (meu.ataque === 'contra' || outro.defesa === 'contra')) x *= E.contraCraque;
    if (outro.defesa === 'zona') x *= craque ? E.zonaCraque : E.zonaComum;
    return x;
  }

  // Melhor batedor de pênalti em campo (usado quando ninguém escolhe, como no simulador).
  melhorCobrador(ti) {
    return this.emCampo(ti).reduce((m, c) => (aproveitamentoPenalti(c.e.jogador) > aproveitamentoPenalti(m.e.jogador) ? c : m)).idx;
  }

  // Bate o pênalti que está esperando, com o jogador escolhido (idx na lista do campo).
  cobrarPenalti(idx) {
    const p = this.penaltiPendente;
    if (!p) return null;
    this.penaltiPendente = null;
    const e = this.times[p.time].campo[idx];
    const escolhido = e && !e.expulso ? idx : this.melhorCobrador(p.time);
    return this.chute(p.time, p.forcaGoleiro, true, escolhido);
  }

  chute(ti, forcaGoleiro, penalti, idxCobrador) {
    const candidatos = this.emCampo(ti).filter(({ e }) => e.vaga.pos !== 'GOL');
    const meu = this.taticas(ti);
    const outro = this.taticas(1 - ti);
    const pesoChute = ({ e }) => (peso('ata', e.vaga) + 0.05) * forcaEfetiva(e) * (meu.ataque === 'lados' && DOS_LADOS.has(e.vaga.pos) ? E.ladosPeso : 1);
    const escolhido = penalti
      ? this.emCampo(ti).find((c) => c.idx === idxCobrador) ?? this.emCampo(ti).find((c) => c.idx === this.melhorCobrador(ti))
      : sortearComPeso(candidatos, pesoChute, this.rng);
    const { e, idx } = escolhido;
    const f = forcaEfetiva(e);
    const saldo = this.placar[ti] - this.placar[1 - ti];
    const relaxo = !penalti && saldo >= FOLGA_GOLEADA ? RELAXO_POR_GOL ** (saldo - FOLGA_GOLEADA + 1) : 1;
    // Defesa furada (esquema esquisito): o atacante chega mais livre na cara do goleiro.
    const furo = penalti ? 1 : 1 + EXPOSICAO_GOLEIRO * (1 - buracosNaDefesa(this.times[1 - ti].campo.map((o) => o.vaga)).total);
    // Mais gente na área (atacantes e pontas bem à frente): quem chuta chega em posição melhor.
    const naArea = penalti ? 1 : this.presencaNaArea(ti);
    const tatica = penalti ? 1 : this.efeitoTaticoNoChute(e, meu, outro);
    const pGol = penalti ? chanceDeGolPenalti(e.jogador, forcaGoleiro) : limitar(0.28 * (f / forcaGoleiro) ** 1.5 * furo * naArea * tatica, 0.1, 0.6) * relaxo;
    const x = this.rng();
    const resultado = x < pGol ? 'gol' : x < pGol + (1 - pGol) * 0.55 ? 'defesa' : 'fora';
    this.estatisticas.chutes[ti]++;
    if (resultado !== 'fora') this.estatisticas.noGol[ti]++;
    const ev = { tipo: 'chute', time: ti, idx, jogador: e.jogador, resultado, penalti, goleiro: this.goleiro(1 - ti)?.jogador ?? null, reacoes: [] };
    if (penalti && resultado !== 'gol') this.lances.push({ tipo: 'penaltiPerdido', time: ti, minuto: this.rotuloMinuto, jogador: e.jogador, resultado });
    // Chutes que não entraram também contam a história do jogo (na tela final, só se sobrar espaço).
    if (!penalti && resultado === 'defesa' && ev.goleiro) this.lances.push({ tipo: 'defesa', time: 1 - ti, minuto: this.rotuloMinuto, jogador: ev.goleiro, contra: e.jogador, grande: pGol >= 0.3 });
    if (!penalti && resultado === 'fora') this.lances.push({ tipo: 'quase', time: ti, minuto: this.rotuloMinuto, jogador: e.jogador, grande: pGol >= 0.3 });
    if (resultado === 'gol') {
      this.placar[ti]++;
      const goleiro = this.times[1 - ti].campo.find((o) => o.vaga.pos === 'GOL' && !o.expulso);
      if (goleiro) this.registrar(goleiro, 1 - ti).sofridos++;
      // Quem deu o passe: na maioria dos gols (menos pênalti) alguém do time deu a assistência.
      let assistencia = null;
      if (!penalti && this.rng() < 0.75) {
        const outros = candidatos.filter((c) => c.idx !== idx);
        const pesoPasse = ({ e: o }) => (peso('ata', o.vaga) + peso('meio', o.vaga) + 0.05) * forcaEfetiva(o);
        if (outros.length) assistencia = sortearComPeso(outros, pesoPasse, this.rng).e;
      }
      this.gols.push({ time: ti, jogador: e.jogador, assistencia: assistencia?.jogador ?? null, minuto: this.rotuloMinuto, penalti });
      this.lances.push({ tipo: 'gol', time: ti, minuto: this.rotuloMinuto, jogador: e.jogador, assistencia: assistencia?.jogador ?? null, penalti });
      this.marcar(e.jogador, 'gols');
      if (assistencia) this.marcar(assistencia.jogador, 'assistencias');
      // Quem fez o gol ou deu o passe fica um pouquinho mais animado.
      for (const x of [e, assistencia]) if (x) x.moral = limitar(x.moral + MORAL_GOL, -LIMITE_MORAL, LIMITE_MORAL);
      ev.assistencia = assistencia?.jogador ?? null;
      ev.reacoes = this.reagirAoGol(e.jogador, 1 - ti);
    }
    return ev;
  }

  // Rivais do autor do gol, no time que sofreu, ficam abalados ou motivados.
  reagirAoGol(autor, timeQueSofreu) {
    const reacoes = [];
    for (const r of this.times[timeQueSofreu].campo) {
      if (r.expulso) continue;
      const motivo = motivoRivalidade(autor, r.jogador);
      if (!motivo) continue;
      const tipo = reacaoAoGol(r.jogador);
      const antes = r.moral;
      r.moral = limitar(r.moral + (tipo === 'abalado' ? ABALO : MOTIVACAO), -LIMITE_MORAL, LIMITE_MORAL);
      if (r.moral !== antes) reacoes.push({ jogador: r.jogador, tipo, motivo, autor });
    }
    for (const tipo of ['abalado', 'motivado']) {
      const quem = reacoes.filter((x) => x.tipo === tipo).map((x) => x.jogador);
      if (quem.length) this.lances.push({ tipo: 'reacao', time: timeQueSofreu, minuto: this.rotuloMinuto, reacao: tipo, jogadores: quem, autor });
    }
    return reacoes;
  }

  falta(ti, adversario, forcaGoleiro) {
    const candidatos = this.emCampo(ti).filter(({ e }) => e.vaga.pos !== 'GOL');
    const { e, idx } = sortearComPeso(candidatos, ({ e }) => peso('def', e.vaga) + 0.2, this.rng);
    const ev = { tipo: 'falta', time: ti, idx, jogador: e.jogador, cartao: null };
    const c = this.rng();
    if (c < 0.008) {
      ev.cartao = 'vermelho';
    } else if (c < 0.24) {
      e.amarelos++;
      this.marcar(e.jogador, 'amarelos');
      ev.cartao = e.amarelos >= 2 ? 'vermelho' : 'amarelo';
      this.lances.push({ tipo: 'amarelo', time: ti, minuto: this.rotuloMinuto, jogador: e.jogador });
      ev.segundoAmarelo = e.amarelos >= 2;
      // Pendurado, ele joga com medo de levar o segundo: fica mais desanimado até o fim do jogo.
      if (!ev.segundoAmarelo) e.abaloCartao = (e.abaloCartao ?? 0) - ABALO_AMARELO;
    }
    if (ev.cartao === 'vermelho') {
      e.expulso = true;
      this.marcar(e.jogador, 'vermelho');
      this.expulsos[ti].push({ jogador: e.jogador, minuto: this.rotuloMinuto });
      this.lances.push({ tipo: 'vermelho', time: ti, minuto: this.rotuloMinuto, jogador: e.jogador });
      // Quem joga no mesmo setor do expulso tem que cobrir o buraco: cada um perde um pouco.
      const setor = POSICOES[e.vaga.pos].grupo;
      ev.setorAbalado = [];
      for (const o of this.times[ti].campo) {
        if (o === e || o.expulso || POSICOES[o.vaga.pos].grupo !== setor) continue;
        o.abaloCartao = (o.abaloCartao ?? 0) - ABALO_EXPULSAO_SETOR;
        ev.setorAbalado.push(o.jogador);
      }
      this.atualizarEntrosamento(ti);
    }
    const eventos = [ev];
    if (this.rng() < 0.04) {
      // O pênalti fica esperando alguém escolher o batedor (veja cobrarPenalti).
      this.penaltiPendente = { time: adversario, forcaGoleiro };
      eventos.push({ tipo: 'penalti', time: adversario });
    }
    return eventos;
  }

  cansar() {
    for (const [ti, t] of this.times.entries()) {
      const outro = this.times[1 - ti];
      const fator = (t.taticaAtaque === 'tudo' ? 1.3 : 1) * (t.taticaDefesa === 'retranca' ? E.retrancaCansa : 1) * (outro.taticaAtaque === 'trabalhar' ? E.trabalharCansa : 1);
      for (const e of t.campo) {
        if (e.expulso) continue;
        const pressao = t.taticaDefesa === 'pressao' && SETOR_PRESSAO.has(e.vaga.pos) ? E.pressaoCansa : 1;
        const gasto = e.vaga.pos === 'GOL' ? 0.12 : (0.5 + this.rng() * 0.3) * fator * pressao;
        e.energia = Math.max(0, e.energia - gasto);
      }
    }
  }

  descansar() {
    for (const t of this.times) for (const e of t.campo) e.energia = Math.min(100, e.energia + 8);
  }

  // Em que parada do jogo estamos: o minuto de agora, ou null no intervalo e antes do jogo começar (não contam).
  momentoDaTroca() {
    return this.noIntervalo || this.minutosJogados === 0 ? null : this.minutosJogados;
  }

  // O time ainda pode trocar agora? Se já parou para trocar neste momento, pode fazer mais trocas na mesma parada.
  podeParar(ti) {
    const momento = this.momentoDaTroca();
    const p = this.times[ti].paradas;
    return momento == null || p.includes(momento) || p.length < MAX_PARADAS;
  }

  // Coloca um reserva no lugar de um jogador em campo.
  substituir(ti, idxCampo, idxBanco) {
    const t = this.times[ti];
    if (this.encerrada) return { ok: false, msg: 'O jogo já acabou.' };
    if (t.trocas >= MAX_TROCAS) return { ok: false, msg: `${t.nome} já fez as ${MAX_TROCAS} trocas.` };
    if (!this.podeParar(ti)) {
      const dica = this.tempo === 1 ? ' Dá para trocar no intervalo.' : '';
      return { ok: false, msg: `${t.nome} já parou o jogo ${MAX_PARADAS} vezes para trocar.${dica}` };
    }
    const e = t.campo[idxCampo];
    if (!e || e.expulso) return { ok: false, msg: e?.machucado ? 'Ele já saiu machucado.' : 'Jogador expulso não pode ser substituído.' };
    const pendente = this.trocaPendente;
    if (pendente && pendente.time === ti && pendente.idx !== idxCampo) {
      return { ok: false, msg: `Primeiro troque ${t.campo[pendente.idx].jogador.curto}, que se machucou.` };
    }
    const b = t.banco[idxBanco];
    if (!b) return { ok: false, msg: 'Escolha um reserva.' };
    t.sairam.push(e.jogador);
    t.campo[idxCampo] = { jogador: b.jogador, vaga: e.vaga, energia: b.energia, amarelos: 0, expulso: false, moral: 0, entrosamento: 0, humor: b.humor, motivoHumor: b.motivoHumor, motivacao: b.motivacao };
    t.banco.splice(idxBanco, 1);
    t.trocas++;
    const momento = this.momentoDaTroca();
    if (momento != null && !t.paradas.includes(momento)) t.paradas.push(momento);
    this.lances.push({ tipo: 'troca', time: ti, minuto: this.rotuloMinuto, jogador: b.jogador, saiu: e.jogador });
    if (pendente && pendente.time === ti && pendente.idx === idxCampo) this.trocaPendente = null;
    this.atualizarEntrosamento(ti);
    return { ok: true, msg: `Saiu ${e.jogador.curto}${e.machucado ? ' (machucado)' : ''}, entrou ${b.jogador.curto}.` };
  }

  // Troca dois jogadores de lugar dentro do campo (não conta como substituição).
  trocarPosicoes(ti, a, b) {
    const campo = this.times[ti].campo;
    if (campo[a].expulso || campo[b].expulso) return { ok: false, msg: 'Jogador expulso não pode mudar de lugar.' };
    if (campo[a].machucado || campo[b].machucado) return { ok: false, msg: 'Jogador machucado precisa sair, não pode mudar de lugar.' };
    for (const k of ['jogador', 'energia', 'amarelos', 'moral', 'animo', 'humor', 'motivoHumor', 'motivacao', 'abaloCartao']) [campo[a][k], campo[b][k]] = [campo[b][k], campo[a][k]];
    this.atualizarEntrosamento(ti);
    return { ok: true, msg: `${campo[b].jogador.curto} e ${campo[a].jogador.curto} trocaram de lugar.` };
  }
}
