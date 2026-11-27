// O "motor" da partida: decide minuto a minuto o que acontece no jogo.
// Não desenha nada na tela, só faz as contas. A cena CenaPartida mostra o resultado.

import { forcaNaVaga } from '../dados/posicoes.js';

export const MAX_TROCAS = 5;

// Quanto cada posição ajuda em [defesa, meio, ataque].
const PESOS = {
  ZAG: [1, 0.1, 0],
  LE: [0.7, 0.3, 0.2],
  LD: [0.7, 0.3, 0.2],
  VOL: [0.5, 0.8, 0.1],
  MC: [0.2, 1, 0.3],
  MEI: [0.1, 0.8, 0.6],
  PE: [0.1, 0.3, 1],
  PD: [0.1, 0.3, 1],
  ATA: [0, 0.2, 1],
  GOL: [0, 0, 0],
};
// Soma dos pesos num 4-3-3, para a força do setor ficar na mesma escala das notas.
const BASE = { def: 4.5, meio: 4.4, ata: 4.1 };

const limitar = (v, min, max) => Math.max(min, Math.min(max, v));

// Força real de quem está em campo: nota na vaga, diminuída pelo cansaço.
export function forcaEfetiva(entrada) {
  if (!entrada || !entrada.jogador || entrada.expulso) return 0;
  const energia = entrada.energia ?? 100;
  return forcaNaVaga(entrada.jogador, entrada.vaga.pos) * (0.75 + (0.25 * energia) / 100);
}

// Força do time em cada parte do campo.
export function calcularSetores(campo) {
  let def = 0;
  let meio = 0;
  let ata = 0;
  let gol = 20; // sem goleiro, fica quase impossível defender
  for (const e of campo) {
    if (!e || !e.jogador || e.expulso) continue;
    const f = forcaEfetiva(e);
    if (e.vaga.pos === 'GOL') {
      gol = f;
      continue;
    }
    const [a, b, c] = PESOS[e.vaga.pos];
    def += a * f;
    meio += b * f;
    ata += c * f;
  }
  return { gol, def: def / BASE.def, meio: meio / BASE.meio, ata: ata / BASE.ata };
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

export class Partida {
  // times: [{ nome, cor, titulares: [{ jogador, vaga }] (11), reservas: [jogador] }]
  constructor(times, rng = Math.random) {
    this.rng = rng;
    this.times = times.map((t) => ({
      nome: t.nome,
      cor: t.cor,
      campo: t.titulares.map((x) => ({ jogador: x.jogador, vaga: x.vaga, energia: 100, amarelos: 0, expulso: false })),
      banco: t.reservas.map((j) => ({ jogador: j, energia: 100 })),
      trocas: 0,
      sairam: [],
    }));
    this.placar = [0, 0];
    this.gols = [];
    this.tempo = 1;
    this.minuto = 0;
    this.acrescimo = [1 + this.inteiro(3), 2 + this.inteiro(4)];
    this.posse = null;
    this.encerrada = false;
    this.estatisticas = { posse: [0, 0], chutes: [0, 0], noGol: [0, 0] };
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

  // Avança um minuto e devolve a lista do que aconteceu.
  passo() {
    if (this.encerrada) return [];
    if (this.tempo === 1 && this.minuto >= 45 + this.acrescimo[0]) {
      this.tempo = 2;
      this.minuto = 45;
      this.descansar();
      return [{ tipo: 'intervalo' }];
    }
    if (this.tempo === 2 && this.minuto >= 90 + this.acrescimo[1]) {
      this.encerrada = true;
      return [{ tipo: 'fim' }];
    }

    this.minuto++;
    const eventos = [];
    if ((this.tempo === 1 && this.minuto === 45) || (this.tempo === 2 && this.minuto === 90)) {
      eventos.push({ tipo: 'acrescimo', minutos: this.acrescimo[this.tempo - 1] });
    }
    this.cansar();

    const s = [calcularSetores(this.times[0].campo), calcularSetores(this.times[1].campo)];
    // Quem tem o meio-campo mais forte fica mais com a bola.
    const pA = limitar(s[0].meio ** 3 / (s[0].meio ** 3 + s[1].meio ** 3), 0.3, 0.7);
    const ataca = this.rng() < pA ? 0 : 1;
    const defende = 1 - ataca;
    this.posse = ataca;
    this.estatisticas.posse[ataca]++;
    eventos.push({ tipo: 'posse', time: ataca });

    // Ataque forte contra defesa fraca cria mais chances de gol.
    const pChance = limitar(0.105 * (s[ataca].ata / s[defende].def) ** 2, 0.04, 0.2);
    const r = this.rng();
    if (r < pChance) eventos.push(this.chute(ataca, s[defende].gol, false));
    else if (r < pChance + 0.1) eventos.push(...this.falta(defende, ataca, s[defende].gol));
    return eventos;
  }

  chute(ti, forcaGoleiro, penalti) {
    const candidatos = this.emCampo(ti).filter(({ e }) => e.vaga.pos !== 'GOL');
    const peso = ({ e }) => (PESOS[e.vaga.pos][2] + 0.05) * forcaEfetiva(e);
    const escolhido = penalti
      ? candidatos.reduce((melhor, c) => (peso(c) > peso(melhor) ? c : melhor))
      : sortearComPeso(candidatos, peso, this.rng);
    const { e, idx } = escolhido;
    const f = forcaEfetiva(e);
    const pGol = penalti ? limitar(0.75 * Math.sqrt(f / forcaGoleiro), 0.6, 0.92) : limitar(0.28 * (f / forcaGoleiro) ** 1.5, 0.1, 0.5);
    const x = this.rng();
    const resultado = x < pGol ? 'gol' : x < pGol + (1 - pGol) * 0.55 ? 'defesa' : 'fora';
    this.estatisticas.chutes[ti]++;
    if (resultado !== 'fora') this.estatisticas.noGol[ti]++;
    if (resultado === 'gol') {
      this.placar[ti]++;
      this.gols.push({ time: ti, jogador: e.jogador, minuto: this.rotuloMinuto, penalti });
    }
    const goleiro = this.goleiro(1 - ti);
    return { tipo: 'chute', time: ti, idx, jogador: e.jogador, resultado, penalti, goleiro: goleiro?.jogador ?? null };
  }

  falta(ti, adversario, forcaGoleiro) {
    const candidatos = this.emCampo(ti).filter(({ e }) => e.vaga.pos !== 'GOL');
    const { e, idx } = sortearComPeso(candidatos, ({ e }) => PESOS[e.vaga.pos][0] + 0.2, this.rng);
    const ev = { tipo: 'falta', time: ti, idx, jogador: e.jogador, cartao: null };
    const c = this.rng();
    if (c < 0.008) {
      ev.cartao = 'vermelho';
    } else if (c < 0.24) {
      e.amarelos++;
      ev.cartao = e.amarelos >= 2 ? 'vermelho' : 'amarelo';
      ev.segundoAmarelo = e.amarelos >= 2;
    }
    if (ev.cartao === 'vermelho') e.expulso = true;
    const eventos = [ev];
    if (this.rng() < 0.04) {
      eventos.push({ tipo: 'penalti', time: adversario });
      eventos.push(this.chute(adversario, forcaGoleiro, true));
    }
    return eventos;
  }

  cansar() {
    for (const t of this.times) {
      for (const e of t.campo) {
        if (e.expulso) continue;
        const gasto = e.vaga.pos === 'GOL' ? 0.12 : 0.35 + this.rng() * 0.25;
        e.energia = Math.max(0, e.energia - gasto);
      }
    }
  }

  descansar() {
    for (const t of this.times) for (const e of t.campo) e.energia = Math.min(100, e.energia + 8);
  }

  // Coloca um reserva no lugar de um jogador em campo.
  substituir(ti, idxCampo, idxBanco) {
    const t = this.times[ti];
    if (this.encerrada) return { ok: false, msg: 'O jogo já acabou.' };
    if (t.trocas >= MAX_TROCAS) return { ok: false, msg: `${t.nome} já fez as ${MAX_TROCAS} trocas.` };
    const e = t.campo[idxCampo];
    if (!e || e.expulso) return { ok: false, msg: 'Jogador expulso não pode ser substituído.' };
    const b = t.banco[idxBanco];
    if (!b) return { ok: false, msg: 'Escolha um reserva.' };
    t.sairam.push(e.jogador);
    t.campo[idxCampo] = { jogador: b.jogador, vaga: e.vaga, energia: b.energia, amarelos: 0, expulso: false };
    t.banco.splice(idxBanco, 1);
    t.trocas++;
    return { ok: true, msg: `Saiu ${e.jogador.curto}, entrou ${b.jogador.curto}.` };
  }

  // Troca dois jogadores de lugar dentro do campo (não conta como substituição).
  trocarPosicoes(ti, a, b) {
    const campo = this.times[ti].campo;
    if (campo[a].expulso || campo[b].expulso) return { ok: false, msg: 'Jogador expulso não pode mudar de lugar.' };
    for (const k of ['jogador', 'energia', 'amarelos']) [campo[a][k], campo[b][k]] = [campo[b][k], campo[a][k]];
    return { ok: true, msg: `${campo[b].jogador.curto} e ${campo[a].jogador.curto} trocaram de lugar.` };
  }
}
