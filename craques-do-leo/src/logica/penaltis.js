// Disputa de pênaltis, com as regras do futebol:
// - 5 cobranças para cada time, alternadas; acaba antes se um time não consegue mais alcançar o outro;
// - continuando empatado, vem a "morte súbita": uma cobrança de cada lado até um fazer e o outro errar;
// - só batem os jogadores que terminaram o jogo em campo (expulsos não);
// - ninguém bate a segunda vez antes de todos do time (até o goleiro) terem batido;
// - se um time terminou com menos jogadores, o outro também só usa essa quantidade antes de repetir.
import { forcaEfetiva } from './partida.js';

const limitar = (v, min, max) => Math.max(min, Math.min(max, v));

export class DisputaPenaltis {
  constructor(partida, rng = Math.random) {
    this.rng = rng;
    this.times = partida.times.map((t) => ({
      nome: t.nome,
      cor: t.cor,
      emCampo: t.campo.filter((e) => !e.expulso),
      cobrancas: [], // { jogador, resultado: 'gol' | 'defesa' | 'fora' }
      jaBateram: new Set(),
    }));
    // Quantos podem bater antes de repetir: o menor número de jogadores entre os dois times.
    this.tamanhoRodada = Math.min(...this.times.map((t) => t.emCampo.length));
    this.vencedor = null;
  }

  get placar() {
    return this.times.map((t) => t.cobrancas.filter((c) => c.resultado === 'gol').length);
  }

  get morteSubita() {
    return this.times.every((t) => t.cobrancas.length >= 5);
  }

  // Quem ainda pode ser escolhido para bater agora.
  podeBater(ti) {
    const t = this.times[ti];
    if (t.jaBateram.size >= this.tamanhoRodada) t.jaBateram.clear();
    return t.emCampo.filter((e) => !t.jaBateram.has(e.jogador.id)).map((e) => e.jogador);
  }

  goleiro(ti) {
    const t = this.times[ti];
    return t.emCampo.find((e) => e.vaga.pos === 'GOL') ?? t.emCampo[0];
  }

  // Bate um pênalti. Devolve 'gol', 'defesa' ou 'fora'.
  cobrar(ti, jogador) {
    const t = this.times[ti];
    const e = t.emCampo.find((x) => x.jogador.id === jogador.id);
    if (!e || this.vencedor != null) return null;
    t.jaBateram.add(jogador.id);
    const forca = forcaEfetiva(e);
    const forcaGoleiro = forcaEfetiva(this.goleiro(1 - ti));
    const pGol = limitar(0.75 * Math.sqrt(forca / forcaGoleiro), 0.55, 0.9);
    const x = this.rng();
    const resultado = x < pGol ? 'gol' : x < pGol + (1 - pGol) * 0.6 ? 'defesa' : 'fora';
    t.cobrancas.push({ jogador, resultado });
    this.verificarFim();
    return resultado;
  }

  // Confere se alguém já ganhou.
  verificarFim() {
    const [a, b] = this.placar;
    const [na, nb] = this.times.map((t) => t.cobrancas.length);
    if (na <= 5 && nb <= 5) {
      // Fase normal: dá para alcançar com as cobranças que faltam?
      const faltamA = Math.max(0, 5 - na);
      const faltamB = Math.max(0, 5 - nb);
      if (a + faltamA < b) this.vencedor = 1;
      else if (b + faltamB < a) this.vencedor = 0;
      else if (na === 5 && nb === 5 && a !== b) this.vencedor = a > b ? 0 : 1;
      return;
    }
    // Morte súbita: depois que os dois bateram, quem fez mais ganha.
    if (na === nb && a !== b) this.vencedor = a > b ? 0 : 1;
  }
}
