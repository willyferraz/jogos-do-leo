// A partida: o motor (logica/partida.js) decide o que acontece e esta cena mostra na tela.
// ESPAÇO pausa o jogo e abre a tela de substituições.
import Phaser from 'phaser';
import { montarParaPartida } from '../logica/escalacao.js';
import { Partida } from '../logica/partida.js';
import { botao, corHex, desenharCampo, estilo, estiloForte } from '../ui.js';

const CAMPO = { x: 50, y: 84, w: 1180, h: 500 };
const MS_POR_MINUTO = 1000;

export default class CenaPartida extends Phaser.Scene {
  constructor() {
    super('CenaPartida');
  }

  create({ estado }) {
    this.estado = estado;
    this.partida = new Partida(estado.times.map(montarParaPartida));
    this.velocidade = 1;
    this.espera = 0;
    this.encerrado = false;
    this.intervaloPendente = false;
    this.mensagens = [];

    desenharCampo(this, CAMPO.x, CAMPO.y, CAMPO.w, CAMPO.h);
    this.criarPlacar();
    this.criarFichas();
    this.bola = this.add.circle(CAMPO.x + CAMPO.w / 2, CAMPO.y + CAMPO.h / 2, 8, 0xffffff).setStrokeStyle(2, 0x000000).setDepth(5);

    this.linhas = [0, 1, 2].map((k) => this.add.text(50, 600 + k * 38, '', estilo(k === 0 ? 24 : 20, k === 0 ? '#ffffff' : '#90a4ae')));
    botao(this, 1110, 622, 'Pausar (Espaço)', () => this.abrirPausa('pausa'), { largura: 240, altura: 50, tamanho: 20 });
    this.botaoVelocidade = botao(this, 1110, 684, 'Velocidade: 1x', () => this.mudarVelocidade(), {
      largura: 240,
      altura: 50,
      tamanho: 20,
      cor: 0x80deea,
    });

    this.input.keyboard.on('keydown-SPACE', () => this.abrirPausa('pausa'));
    this.events.on('resume', this.aoVoltar, this);
    this.events.once('shutdown', () => this.events.off('resume', this.aoVoltar, this));

    this.posicionar(null);
    this.mostrarAviso('Começou o jogo!', '#ffffff');
    this.adicionarMensagem('Apita o juiz! Começou o jogo.');
    this.iniciarRelogio();
  }

  // ---------- relógio ----------

  iniciarRelogio() {
    this.relogio?.remove();
    this.relogio = this.time.addEvent({ delay: MS_POR_MINUTO / this.velocidade, loop: true, callback: () => this.tick() });
  }

  mudarVelocidade() {
    this.velocidade = this.velocidade === 1 ? 2 : this.velocidade === 2 ? 4 : 1;
    this.botaoVelocidade.setTexto(`Velocidade: ${this.velocidade}x`);
    this.iniciarRelogio();
  }

  dur(ms) {
    return ms / this.velocidade;
  }

  abrirPausa(motivo) {
    if (this.encerrado) return;
    if (this.intervaloPendente) {
      motivo = 'intervalo';
      this.intervaloPendente = false;
    }
    this.scene.launch('CenaPausa', { partida: this.partida, motivo });
    this.scene.pause();
  }

  aoVoltar() {
    this.relogio.paused = false;
    this.atualizarFichas();
    this.posicionar(this.partida.posse);
  }

  // ---------- a cada minuto ----------

  tick() {
    if (this.espera > 0) {
      this.espera--;
      return;
    }
    const eventos = this.partida.passo();
    for (const ev of eventos) this.mostrarEvento(ev);
    this.textoMinuto.setText(this.partida.rotuloMinuto);
  }

  mostrarEvento(ev) {
    const p = this.partida;
    const nome = (ti) => p.times[ti].nome;
    switch (ev.tipo) {
      case 'posse':
        this.posicionar(ev.time);
        this.passarBola(ev.time);
        break;
      case 'chute':
        this.animarChute(ev);
        if (ev.resultado === 'gol') {
          this.textoPlacar.setText(`${p.placar[0]}  x  ${p.placar[1]}`);
          this.mostrarAviso('GOOOL!', corHex(p.times[ev.time].cor), `${ev.jogador.curto} (${nome(ev.time)})`);
          this.adicionarMensagem(`⚽ GOL de ${nome(ev.time)}! ${ev.jogador.curto} marcou${ev.penalti ? ' de pênalti' : ''}!`);
          this.espera = 2;
        } else if (ev.resultado === 'defesa') {
          this.adicionarMensagem(`🧤 ${ev.goleiro ? ev.goleiro.curto : 'O goleiro'} defendeu o chute de ${ev.jogador.curto}!`);
        } else {
          this.adicionarMensagem(`${ev.jogador.curto} chutou para fora.`);
        }
        break;
      case 'falta':
        if (ev.cartao === 'amarelo') {
          this.adicionarMensagem(`🟨 Cartão amarelo para ${ev.jogador.curto} (${nome(ev.time)}).`);
        } else if (ev.cartao === 'vermelho') {
          this.adicionarMensagem(`🟥 ${ev.jogador.curto} (${nome(ev.time)}) foi expulso${ev.segundoAmarelo ? ' com o segundo amarelo' : ''}!`);
          this.mostrarAviso('Cartão vermelho!', '#ff5252', ev.jogador.curto);
          this.time.delayedCall(this.dur(600), () => this.atualizarFichas());
        } else {
          this.adicionarMensagem(`Falta de ${ev.jogador.curto}.`);
        }
        break;
      case 'penalti':
        this.mostrarAviso('Pênalti!', '#ffeb3b', `para ${nome(ev.time)}`);
        this.adicionarMensagem(`Pênalti para ${nome(ev.time)}!`);
        break;
      case 'acrescimo':
        this.adicionarMensagem(`O juiz deu ${ev.minutos} minutos de acréscimo.`);
        break;
      case 'intervalo':
        this.textoMinuto.setText('Intervalo');
        this.mostrarAviso('Intervalo', '#ffffff', 'Hora de pensar nas trocas!');
        this.adicionarMensagem('Fim do primeiro tempo.');
        this.relogio.paused = true;
        this.intervaloPendente = true;
        this.bolaNoMeio();
        this.time.delayedCall(1800, () => this.intervaloPendente && this.abrirPausa('intervalo'));
        break;
      case 'fim':
        this.encerrado = true;
        this.relogio.remove();
        this.textoMinuto.setText('Fim');
        this.mostrarAviso('Fim de jogo!', '#ffffff');
        this.adicionarMensagem('Fim de jogo!');
        this.time.delayedCall(2500, () => this.scene.start('CenaFim', { estado: this.estado, partida: this.partida }));
        break;
    }
  }

  // ---------- desenho ----------

  criarPlacar() {
    const [a, b] = this.partida.times;
    this.add.rectangle(640, 40, 760, 64, 0x0d1b3e).setStrokeStyle(3, 0xffffff);
    this.add.text(470, 40, a.nome, estiloForte(32, corHex(a.cor))).setOrigin(1, 0.5);
    this.add.text(810, 40, b.nome, estiloForte(32, corHex(b.cor))).setOrigin(0, 0.5);
    this.textoPlacar = this.add.text(640, 40, '0  x  0', estiloForte(40)).setOrigin(0.5);
    this.add.rectangle(1150, 40, 140, 52, 0xffffff).setStrokeStyle(3, 0x0d1b3e);
    this.textoMinuto = this.add.text(1150, 40, "0'", estilo(28, '#1d2b53', { fontFamily: '"Arial Black", Arial' })).setOrigin(0.5);
    this.add.text(90, 40, 'Craques do Léo', estilo(18, '#90a4ae')).setOrigin(0.5);
  }

  criarFichas() {
    this.fichas = this.partida.times.map((t, ti) =>
      t.campo.map((e) => {
        const c = this.add.container(0, 0).setDepth(2);
        const corpo = this.add.circle(0, 0, 15, t.cor).setStrokeStyle(3, e.vaga.pos === 'GOL' ? 0xffeb3b : 0xffffff);
        const nome = this.add.text(0, 24, '', estilo(13, '#ffffff', { fontFamily: '"Arial Black", Arial', stroke: '#000000', strokeThickness: 3 })).setOrigin(0.5);
        c.add([corpo, nome]);
        c.nome = nome;
        const inicio = this.naTela(ti, e.vaga, 0);
        c.setPosition(inicio.x, inicio.y);
        return c;
      }),
    );
    this.atualizarFichas();
  }

  atualizarFichas() {
    this.partida.times.forEach((t, ti) =>
      t.campo.forEach((e, idx) => {
        const ficha = this.fichas[ti][idx];
        ficha.nome.setText(e.jogador.curto);
        ficha.setVisible(!e.expulso);
      }),
    );
  }

  // Converte a vaga da formação em um ponto da tela. O time 1 ataca para a esquerda.
  naTela(ti, vaga, avanco) {
    let x = Phaser.Math.Clamp(vaga.x + avanco, 0.03, 0.97);
    let y = vaga.y;
    if (ti === 1) {
      x = 1 - x;
      y = 1 - y;
    }
    return { x: CAMPO.x + x * CAMPO.w, y: CAMPO.y + (0.05 + y * 0.9) * CAMPO.h };
  }

  posicionar(posse) {
    this.partida.times.forEach((t, ti) =>
      t.campo.forEach((e, idx) => {
        const avanco = posse == null ? 0 : ti === posse ? 0.1 : -0.06;
        const alvo = this.naTela(ti, e.vaga, avanco);
        this.tweens.add({
          targets: this.fichas[ti][idx],
          x: alvo.x + Phaser.Math.Between(-12, 12),
          y: alvo.y + Phaser.Math.Between(-12, 12),
          duration: this.dur(500),
          ease: 'Sine.easeInOut',
        });
      }),
    );
  }

  passarBola(ti) {
    const opcoes = this.partida.emCampo(ti).filter(({ e }) => e.vaga.pos !== 'GOL');
    const { e } = Phaser.Utils.Array.GetRandom(opcoes);
    const alvo = this.naTela(ti, e.vaga, 0.1);
    this.tweens.add({ targets: this.bola, x: alvo.x + 10, y: alvo.y, duration: this.dur(450), ease: 'Sine.easeOut' });
  }

  bolaNoMeio() {
    this.tweens.add({ targets: this.bola, x: CAMPO.x + CAMPO.w / 2, y: CAMPO.y + CAMPO.h / 2, duration: 400 });
  }

  animarChute(ev) {
    const ficha = this.fichas[ev.time][ev.idx];
    const ataqueDireita = ev.time === 0;
    const xChute = ev.penalti ? 0.895 : Phaser.Math.FloatBetween(0.78, 0.86);
    const yChute = ev.penalti ? 0.5 : Phaser.Math.FloatBetween(0.3, 0.7);
    const px = CAMPO.x + (ataqueDireita ? xChute : 1 - xChute) * CAMPO.w;
    const py = CAMPO.y + yChute * CAMPO.h;
    const golX = ataqueDireita ? CAMPO.x + CAMPO.w + 6 : CAMPO.x - 6;
    const golY = CAMPO.y + CAMPO.h / 2;
    let fimX = golX;
    let fimY = golY + Phaser.Math.Between(-25, 25);
    if (ev.resultado === 'fora') fimY = golY + (Math.random() < 0.5 ? -1 : 1) * Phaser.Math.Between(60, 110);
    if (ev.resultado === 'defesa') {
      const goleiro = this.fichas[1 - ev.time].find((_, i) => this.partida.times[1 - ev.time].campo[i].vaga.pos === 'GOL');
      fimX = goleiro ? goleiro.x : golX;
      fimY = goleiro ? goleiro.y : golY;
    }

    this.tweens.add({ targets: ficha, x: px - (ataqueDireita ? 18 : -18), y: py, duration: this.dur(350) });
    this.tweens.chain({
      targets: this.bola,
      tweens: [
        { x: px, y: py, duration: this.dur(350), ease: 'Sine.easeOut' },
        { x: fimX, y: fimY, duration: this.dur(300), ease: 'Quad.easeIn' },
      ],
      onComplete: () => {
        if (ev.resultado === 'gol') this.time.delayedCall(this.dur(500), () => this.bolaNoMeio());
      },
    });
  }

  mostrarAviso(texto, cor, subtitulo = '') {
    const c = this.add.container(640, 320).setDepth(10);
    const t = this.add.text(0, 0, texto, estiloForte(84, cor)).setOrigin(0.5);
    c.add(t);
    if (subtitulo) c.add(this.add.text(0, 70, subtitulo, estiloForte(34)).setOrigin(0.5));
    c.setScale(0.4);
    this.tweens.add({ targets: c, scale: 1, duration: 300, ease: 'Back.easeOut' });
    this.tweens.add({ targets: c, alpha: 0, delay: 1300, duration: 400, onComplete: () => c.destroy() });
  }

  adicionarMensagem(texto) {
    this.mensagens.unshift(`${this.partida.rotuloMinuto}  ${texto}`);
    this.mensagens.length = Math.min(this.mensagens.length, 3);
    this.linhas.forEach((l, k) => l.setText(this.mensagens[k] ?? ''));
  }
}
