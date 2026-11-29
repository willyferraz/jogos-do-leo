// Disputa de pênaltis quando o jogo termina empatado.
// 1) cada um escolhe os 5 batedores (tocando nos craques, na ordem);
// 2) as cobranças vão alternando, com o goleiro pulando;
// 3) se continuar empatado, cada um escolhe 1 batedor por vez (morte súbita).
import Phaser from 'phaser';
import { som } from '../som.js';
import { icone } from '../icones.js';
import { DisputaPenaltis } from '../logica/penaltis.js';
import { Partida } from '../logica/partida.js';
import { montarParaPartida } from '../logica/escalacao.js';
import { forcaNaVaga } from '../dados/posicoes.js';
import { TEMA, botao, caixa, clicavel, corHex, corTextoSobre, estilo, estiloForte, fotoJogador, telaHD, textoNome } from '../ui.js';

const GOL = { x: 640, y: 215, w: 440, h: 150 }; // trave (centro em x; y é o travessão)
const MARCA = { x: 640, y: 560 };

// Para onde vai a bola em cada tipo de cobrança (só animação; o resultado já vem sorteado).
const MEIO_ALTURA = GOL.y + GOL.h / 2;
const CANTOS_DO_GOL = [
  { x: GOL.x - (GOL.w / 2 - 50), y: GOL.y + 35 }, // ângulo esquerdo
  { x: GOL.x + (GOL.w / 2 - 50), y: GOL.y + 35 }, // ângulo direito
  { x: GOL.x, y: MEIO_ALTURA + 10 }, // no meio
  { x: GOL.x - (GOL.w / 2 - 50), y: GOL.y + GOL.h - 30 }, // canto de baixo esquerdo
  { x: GOL.x + (GOL.w / 2 - 50), y: GOL.y + GOL.h - 30 }, // canto de baixo direito
];
const CHUTES_PRA_FORA = [
  { x: GOL.x - 60, y: GOL.y - 45, frase: 'Por cima do gol!' },
  { x: GOL.x + 60, y: GOL.y - 45, frase: 'Isolou! Lá na arquibancada!' },
  { x: GOL.x - GOL.w / 2 - 30, y: GOL.y - 30, frase: 'Por cima do ângulo!' },
  { x: GOL.x + GOL.w / 2 + 30, y: GOL.y - 30, frase: 'Por cima do ângulo!' },
  { x: GOL.x - GOL.w / 2 - 45, y: GOL.y + GOL.h - 25, frase: 'Rasteiro, do lado da trave!' },
  { x: GOL.x + GOL.w / 2 + 45, y: GOL.y + GOL.h - 25, frase: 'Rasteiro, do lado da trave!' },
];
const FRASES_CAVADINHA = [
  'Gol de cavadinha! Que humilhação!',
  'Gol de cavadinha! Esse jogador é maluco!',
  'Gol de cavadinha! Jogador gelado!',
  'Gol de cavadinha! Que categoria!',
  'Gol de cavadinha! O goleiro nem acreditou!',
];
export const CHANCE_CAVADINHA = 0.12; // entre os gols

export function escolherJogada(resultado, rng = Math.random) {
  const um = (lista) => lista[Math.floor(rng() * lista.length)];
  if (resultado === 'fora') {
    const f = um(CHUTES_PRA_FORA);
    return { alvo: { x: f.x, y: f.y }, frase: f.frase };
  }
  if (resultado === 'gol' && rng() < CHANCE_CAVADINHA) return { alvo: { x: GOL.x, y: GOL.y + GOL.h - 50 }, cavadinha: true, frase: um(FRASES_CAVADINHA) };
  return { alvo: { ...um(CANTOS_DO_GOL) } };
}

export default class CenaPenaltis extends Phaser.Scene {
  constructor() {
    super('CenaPenaltis');
  }

  create({ estado, partida, cobrancaNoJogo }) {
    som.tocarTrilha('estadio');
    telaHD(this);
    this.estado = estado;
    this.partida = partida;
    this.cobrancaNoJogo = cobrancaNoJogo ?? null;
    if (this.cobrancaNoJogo) return this.penaltiNoJogo(this.cobrancaNoJogo);
    this.disputa = new DisputaPenaltis(partida);
    this.primeiro = Math.random() < 0.5 ? 0 : 1; // sorteio de quem começa
    this.fila = []; // [{ ti, jogador }]
    // A cena é reaproveitada na revanche: começa sem nada da disputa anterior.
    this.listas = [];
    this.vagasCamada = null;
    this.cartasCamada = null;
    this.botaoPronto = null;
    this.camada = this.add.container(0, 0);
    this.escolherCinco(0);
  }

  limpar() {
    this.camada.removeAll(true);
  }

  // ---------- escolha dos batedores ----------

  escolherCinco(ti) {
    this.escolher(ti, 5, (lista) => {
      this.listas = this.listas ?? [];
      this.listas[ti] = lista;
      if (ti === 0) this.escolherCinco(1);
      else {
        // Monta a fila alternada: quem ganhou o sorteio bate primeiro.
        const p = this.primeiro;
        for (let k = 0; k < 5; k++) {
          this.fila.push({ ti: p, jogador: this.listas[p][k] });
          this.fila.push({ ti: 1 - p, jogador: this.listas[1 - p][k] });
        }
        this.telaCobrancas(`Sorteio: ${this.disputa.times[p].nome} começa batendo!`);
      }
    });
  }

  escolherUm(ti, aoTerminar) {
    this.escolher(ti, 1, (lista) => aoTerminar(lista[0]));
  }

  // Tela onde o time "ti" escolhe "quantos" batedores, na ordem.
  escolher(ti, quantos, aoTerminar) {
    this.limpar();
    const t = this.disputa.times[ti];
    const add = (o) => this.camada.add(o);
    const titulo = quantos === 5 ? `${t.nome}, escolha os 5 batedores` : `${t.nome}, escolha quem bate agora`;
    add(this.add.text(640, 40, titulo, estiloForte(38, corHex(t.cor))).setOrigin(0.5));
    add(
      this.add
        .text(640, 82, quantos === 5 ? 'Toque nos craques na ordem das cobranças. Toque no número para tirar.' : 'Morte súbita! Quem fizer e o outro errar, ganha.', estilo(17, TEMA.textoSuave))
        .setOrigin(0.5),
    );
    this.desenharPlacarPenaltis(add, 120);

    const escolhidos = [];
    const disponiveis = this.disputa.podeBater(ti);
    const vagasY = 215;
    const desenharVagas = () => {
      this.vagasCamada?.destroy();
      this.vagasCamada = this.add.container(0, 0);
      add(this.vagasCamada);
      for (let k = 0; k < quantos; k++) {
        const x = 640 + (k - (quantos - 1) / 2) * 120;
        const j = escolhidos[k];
        const fundo = this.add.circle(x, vagasY, 40, 0xffffff, j ? 0.15 : 0.08).setStrokeStyle(3, j ? t.cor : 0xffffff, j ? 1 : 0.4);
        this.vagasCamada.add(fundo);
        if (j) {
          this.vagasCamada.add(fotoJogador(this, x, vagasY, j, 34, t.cor, 3));
          fundo.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
            escolhidos.splice(k, 1);
            desenharVagas();
            desenharCartas();
          });
        }
        // Número da ordem.
        this.vagasCamada.add(this.add.circle(x - 30, vagasY - 30, 14, t.cor).setStrokeStyle(2, 0xffffff));
        this.vagasCamada.add(this.add.text(x - 30, vagasY - 30, String(k + 1), estiloForte(16, corTextoSobre(t.cor))).setOrigin(0.5));
      }
      this.botaoPronto?.setAtivo(escolhidos.length === quantos);
    };
    const desenharCartas = () => {
      this.cartasCamada?.destroy();
      this.cartasCamada = this.add.container(0, 0);
      add(this.cartasCamada);
      const t2 = this.disputa.times[ti];
      disponiveis.forEach((j, k) => {
        const col = k % 4;
        const lin = Math.floor(k / 4);
        const x = 245 + col * 263;
        const y = 315 + lin * 84;
        const usado = escolhidos.includes(j);
        const e = t2.emCampo.find((x2) => x2.jogador.id === j.id);
        const carta = clicavel(caixa(this, x, y, 250, 74, { cor: usado ? 0x2a3563 : 0xffffff, cor2: usado ? 0x222b52 : 0xe6ebf7, raio: 14, sombra: 0.3, brilho: 0 }));
        carta.on('pointerdown', () => {
          if (usado || escolhidos.length >= quantos) return;
          escolhidos.push(j);
          desenharVagas();
          desenharCartas();
        });
        this.cartasCamada.add(carta);
        this.cartasCamada.add(fotoJogador(this, x - 90, y, j, 28, t2.cor, 3));
        const cor = usado ? '#9fb0d9' : '#1d2b53';
        this.cartasCamada.add(textoNome(this, x - 52, y - 6, j.curto, 130, estilo(17, cor, { fontFamily: '"Baloo 2", Arial' })).setOrigin(0, 0.5));
        this.cartasCamada.add(this.add.text(x - 52, y + 20, e.vaga.pos, estilo(12, usado ? '#6f7fae' : '#55628f')).setOrigin(0, 0.5));
        this.cartasCamada.add(this.add.text(x + 112, y, String(forcaNaVaga(j, e.vaga.pos)), estiloForte(24, cor, { shadow: undefined })).setOrigin(1, 0.5));
        if (usado) this.cartasCamada.add(this.add.text(x + 60, y + 20, `${escolhidos.indexOf(j) + 1}º`, estiloForte(16, corHex(t2.cor))).setOrigin(0.5));
      });
    };
    this.botaoPronto = botao(this, 640, 670, 'Pronto!', () => aoTerminar([...escolhidos]), { largura: 260, altura: 58, tamanho: 26, icone: 'ok' });
    add(this.botaoPronto);
    desenharCartas();
    desenharVagas();
  }

  // ---------- placar da disputa ----------

  desenharPlacarPenaltis(add, y) {
    const d = this.disputa;
    const total = Math.max(5, ...d.times.map((t) => t.cobrancas.length));
    d.times.forEach((t, ti) => {
      const yy = y; // os dois times lado a lado
      const x0 = ti === 0 ? 70 : 1210;
      add(this.add.text(x0, yy - 4, t.nome, estiloForte(18, corHex(t.cor))).setOrigin(ti === 0 ? 0 : 1, 0.5));
      for (let k = 0; k < total; k++) {
        const c = t.cobrancas[k];
        const x = ti === 0 ? x0 + 12 + k * 24 : x0 - 12 - k * 24;
        const cor = !c ? 0x3a4675 : c.resultado === 'gol' ? 0x51cf66 : 0xff6b6b;
        add(this.add.circle(x, yy + 22, 9, cor).setStrokeStyle(2, 0xffffff, c ? 0.9 : 0.25));
      }
    });
  }

  // ---------- cobranças ----------

  // Pênalti no meio da partida: a mesma tela, com uma cobrança só e o placar do jogo em cima.
  // O resultado já veio da partida; no fim, volta para o jogo.
  penaltiNoJogo(chute) {
    this.camada = this.add.container(0, 0);
    const p = this.partida;
    const ti = chute.time;
    this.desenharGol(false);
    const add = (o) => this.camada.add(o);
    p.times.forEach((t, k) => {
      const x = k === 0 ? 470 : 810;
      add(caixa(this, x, 44, 240, 50, { cor: t.cor, raio: 25, brilho: 0.2 }));
      add(textoNome(this, x, 44, t.nome, 220, estiloForte(24, corTextoSobre(t.cor))).setOrigin(0.5));
    });
    this.textoPlacarJogo = this.add.text(640, 44, `${p.placar[0]} x ${p.placar[1]}`, estiloForte(36)).setOrigin(0.5);
    add(caixa(this, 640, 44, 130, 56, { cor: TEMA.painelEscuro, raio: 18, borda: 0xffffff, bordaAlfa: 0.15 }));
    add(this.textoPlacarJogo);
    add(this.add.text(640, 92, `Pênalti para ${p.times[ti].nome}  ·  ${p.rotuloMinuto}`, estilo(18, TEMA.textoSuave)).setOrigin(0.5));
    this.textoAviso = this.add.text(640, 690, '', estiloForte(22)).setOrigin(0.5);
    add(this.textoAviso);
    const goleiro = { jogador: chute.goleiro, cor: p.times[1 - ti].cor };
    this.time.delayedCall(600, () =>
      this.animarCobranca(ti, chute.jogador, { resultado: chute.resultado, goleiro, nome: p.times[ti].nome, cor: p.times[ti].cor }, () => {
        this.scene.resume('CenaPartida', { penalti: chute });
        this.scene.stop();
      }),
    );
  }

  telaCobrancas(aviso) {
    this.limpar();
    this.desenharGol(true);
    const add = (o) => this.camada.add(o);
    this.placarCamada = this.add.container(0, 0);
    add(this.placarCamada);
    this.atualizarPlacar();
    this.textoAviso = this.add.text(640, 690, aviso ?? '', estiloForte(22)).setOrigin(0.5);
    add(this.textoAviso);
    this.time.delayedCall(1400, () => this.proximaCobranca());
  }

  desenharGol(transparente) {
    const add = (o) => this.camada.add(o);
    if (!transparente) add(this.add.rectangle(640, 360, 1280, 720, TEMA.fundo ?? 0x0b1026, 1).setInteractive());
    // Gramado e gol
    add(caixa(this, 640, 400, 1180, 560, { cor: 0x2f9e44, cor2: 0x237a35, raio: 24, brilho: 0.06 }));
    const g = this.add.graphics();
    g.lineStyle(2, 0xffffff, 0.25);
    for (let x = GOL.x - GOL.w / 2; x <= GOL.x + GOL.w / 2; x += 22) g.lineBetween(x, GOL.y, x, GOL.y + GOL.h);
    for (let y = GOL.y; y <= GOL.y + GOL.h; y += 22) g.lineBetween(GOL.x - GOL.w / 2, y, GOL.x + GOL.w / 2, y);
    g.lineStyle(10, 0xffffff, 1);
    g.lineBetween(GOL.x - GOL.w / 2, GOL.y + GOL.h, GOL.x - GOL.w / 2, GOL.y);
    g.lineBetween(GOL.x - GOL.w / 2, GOL.y, GOL.x + GOL.w / 2, GOL.y);
    g.lineBetween(GOL.x + GOL.w / 2, GOL.y, GOL.x + GOL.w / 2, GOL.y + GOL.h);
    g.lineStyle(3, 0xffffff, 0.8);
    g.lineBetween(140, GOL.y + GOL.h, 1140, GOL.y + GOL.h);
    g.strokeRect(GOL.x - 330, GOL.y + GOL.h, 660, 260);
    g.fillStyle(0xffffff, 1).fillCircle(MARCA.x, MARCA.y, 5);
    add(g);
  }

  atualizarPlacar() {
    this.placarCamada.removeAll(true);
    const add = (o) => this.placarCamada.add(o);
    this.desenharPlacarPenaltis(add, 34);
    const [a, b] = this.disputa.placar;
    add(caixa(this, 640, 44, 160, 56, { cor: TEMA.painelEscuro, raio: 18, borda: 0xffffff, bordaAlfa: 0.15 }));
    add(this.add.text(640, 44, `${a} x ${b}`, estiloForte(36)).setOrigin(0.5));
  }

  proximaCobranca() {
    const d = this.disputa;
    if (d.vencedor != null) return this.terminar();
    if (!this.fila.length) {
      // Morte súbita: cada um escolhe 1 batedor.
      const p = this.primeiro;
      this.escolherUm(p, (j1) =>
        this.escolherUm(1 - p, (j2) => {
          this.fila.push({ ti: p, jogador: j1 }, { ti: 1 - p, jogador: j2 });
          this.telaCobrancas('Morte súbita!');
        }),
      );
      return;
    }
    const { ti, jogador } = this.fila.shift();
    this.animarCobranca(ti, jogador);
  }

  // "noJogo" (pênalti na partida): já traz o resultado, o goleiro e o time; "aoTerminar" substitui a próxima cobrança.
  animarCobranca(ti, jogador, noJogo = null, aoTerminar = null) {
    const d = this.disputa;
    const t = noJogo ? { nome: noJogo.nome, cor: noJogo.cor } : d.times[ti];
    const goleiro = noJogo ? noJogo.goleiro : d.goleiro(1 - ti);
    const corGoleiro = noJogo ? noJogo.goleiro.cor : d.times[1 - ti].cor;
    this.textoAviso.setText(`${t.nome}: ${jogador.curto} vai bater...`).setColor(corHex(t.cor));
    const gk = fotoJogador(this, GOL.x, GOL.y + GOL.h - 40, goleiro.jogador, 30, corGoleiro, 4, corGoleiro);
    const batedor = fotoJogador(this, MARCA.x - 40, MARCA.y + 110, jogador, 34, t.cor, 4, t.cor);
    const bola = icone(this, MARCA.x, MARCA.y - 2, 'bola', 24);
    const extras = [gk, batedor, bola];
    this.camada.add(extras);

    const resultado = noJogo ? noJogo.resultado : d.cobrar(ti, jogador);
    // Só a animação muda: o resultado (gol, defesa ou fora) já foi sorteado acima.
    const jogada = escolherJogada(resultado);
    const { alvo } = jogada;
    const alto = alvo.y < GOL.y + GOL.h / 2;
    const ladoBola = Math.sign(alvo.x - GOL.x);
    let pulo = ladoBola;
    if (resultado === 'gol') pulo = jogada.cavadinha ? Phaser.Math.RND.pick([-1, 1]) : Phaser.Math.RND.pick([-1, 0, 1].filter((v) => v !== ladoBola));
    if (resultado === 'fora') pulo = Phaser.Math.RND.pick([-1, 0, 1]);
    const duracaoBola = jogada.cavadinha ? 1500 : 380;

    som.apito('curto');
    this.tweens.add({
      targets: batedor,
      x: MARCA.x - 18,
      y: MARCA.y + 30,
      duration: 700,
      ease: 'Quad.in',
      onComplete: () => {
        if (jogada.cavadinha) {
          // Cavadinha: a bola sobe devagarinho, faz uma curva e cai no meio do gol.
          const inicio = { x: bola.x, y: bola.y };
          const prog = { t: 0 };
          this.tweens.add({
            targets: prog,
            t: 1,
            duration: duracaoBola,
            ease: 'Sine.inOut',
            onUpdate: () => {
              const t = prog.t;
              bola.setPosition(inicio.x + (alvo.x - inicio.x) * t, inicio.y + (alvo.y - inicio.y) * t - Math.sin(Math.PI * t) * 110);
              bola.setScale(1 - 0.3 * t);
              bola.setAngle(t * 200);
            },
          });
        } else {
          this.tweens.add({ targets: bola, x: alvo.x, y: alvo.y, scale: 0.7, duration: duracaoBola, ease: 'Quad.out' });
        }
        this.tweens.add({ targets: gk, x: GOL.x + pulo * (GOL.w / 2 - 60), y: gk.y - (alto && pulo !== 0 ? 40 : 0), angle: pulo * 50, duration: 360, ease: 'Quad.out' });
        this.time.delayedCall(duracaoBola + 70, () => {
          const textos = { gol: ['GOL!', corHex(t.cor)], defesa: ['DEFENDEU!', '#ffd43b'], fora: ['PRA FORA!', '#ff6b6b'] };
          const [txt, cor] = textos[resultado];
          const aviso = this.add.text(640, 400, txt, estiloForte(84, cor)).setOrigin(0.5).setScale(0.3);
          const sub = this.add.text(640, 470, jogada.frase ?? '', estiloForte(30, '#ffffff', { stroke: '#0b1026', strokeThickness: 6 })).setOrigin(0.5).setAlpha(0);
          this.camada.add([aviso, sub]);
          this.tweens.add({ targets: aviso, scale: 1, duration: 260, ease: 'Back.out' });
          this.tweens.add({ targets: sub, alpha: 1, delay: 200, duration: 250 });
          if (resultado === 'gol') {
            this.cameras.main.shake(200, 0.004);
            som.gol();
          } else som.perigo();
          if (noJogo) this.textoPlacarJogo.setText(`${this.partida.placar[0]} x ${this.partida.placar[1]}`);
          else this.atualizarPlacar();
          this.time.delayedCall((noJogo ? 1700 : 1400) + (jogada.frase ? 500 : 0), () => {
            [...extras, aviso, sub].forEach((o) => o.destroy());
            if (aoTerminar) aoTerminar();
            else this.proximaCobranca();
          });
        });
      },
    });
  }

  terminar() {
    const d = this.disputa;
    const v = d.times[d.vencedor];
    const [a, b] = d.placar;
    this.textoAviso.setText('');
    const c = this.add.container(640, 380);
    c.add(caixa(this, 0, 0, 760, 170, { cor: TEMA.painelEscuro, raio: 30, alfa: 0.92, borda: v.cor, larguraBorda: 4 }));
    c.add(this.add.text(0, -28, `${v.nome} venceu nos pênaltis!`, estiloForte(48, corHex(v.cor))).setOrigin(0.5));
    c.add(this.add.text(0, 32, `Pênaltis: ${a} x ${b}`, estiloForte(30)).setOrigin(0.5));
    this.camada.add(c);
    c.setScale(0.4);
    this.tweens.add({ targets: c, scale: 1, duration: 300, ease: 'Back.out' });
    this.partida.penaltis = { placar: d.placar, vencedor: d.vencedor, cobrancas: d.times.map((t) => t.cobrancas.map((c) => ({ ...c }))), primeiro: this.primeiro };
    if (this.partida.soPenaltis) {
      // Modo só pênaltis: outra disputa com os mesmos times, ou escolher times novos.
      const estado = this.estado;
      const outra = () => {
        const nova = new Partida(estado.times.map(montarParaPartida));
        nova.soPenaltis = true;
        this.scene.start('CenaPenaltis', { estado, partida: nova });
      };
      this.camada.add(botao(this, 450, 670, 'Outra disputa!', outra, { largura: 300, altura: 56, tamanho: 24, icone: 'revanche' }));
      this.camada.add(
        botao(this, 830, 670, 'Escolher novos times', () => this.scene.start('CenaJogadores', { jogadores: estado.times.map((t) => ({ nome: t.nome, cor: t.cor, era: t.era })) }), {
          largura: 320,
          altura: 56,
          tamanho: 22,
          cor: TEMA.ciano,
          icone: 'trocar',
        }),
      );
      return;
    }
    this.camada.add(
      botao(this, 640, 670, 'Ver o resultado', () => this.scene.start('CenaFim', { estado: this.estado, partida: this.partida }), {
        largura: 320,
        altura: 56,
        tamanho: 24,
        icone: 'play',
      }),
    );
  }
}
