// Tela de título: a primeira coisa que aparece quando o jogo abre.
import Phaser from 'phaser';
import { JOGADORES } from '../dados/jogadores.js';
import { jogadoresPadrao } from '../estado.js';
import { botao, corHex, desenharCampo, estilo, estiloForte, telaHD } from '../ui.js';

export default class CenaTitulo extends Phaser.Scene {
  constructor() {
    super('CenaTitulo');
  }

  // Carrega as fotos dos jogadores antes de tudo.
  preload() {
    const carregando = this.add.text(640, 360, 'Carregando as fotos dos craques...', estilo(28)).setOrigin(0.5);
    this.load.on('complete', () => carregando.destroy());
    for (const j of JOGADORES) if (j.foto) this.load.image(`foto-${j.id}`, `assets/jogadores/${j.id}.png`);
  }

  create() {
    telaHD(this);
    desenharCampo(this, 40, 40, 1200, 640);
    this.add.rectangle(640, 360, 1280, 720, 0x0d1b3e, 0.55);

    this.add.text(640, 180, 'Craques do Léo', estiloForte(96)).setOrigin(0.5);
    this.add
      .text(640, 290, 'Escolha o esquema tático, monte o seu time\ncom os craques e desafie o adversário!', estilo(32, '#ffffff', { align: 'center' }))
      .setOrigin(0.5);

    const times = jogadoresPadrao();
    this.add.text(500, 400, times[0].nome, estiloForte(48, corHex(times[0].cor))).setOrigin(0.5);
    this.add.text(640, 400, 'x', estiloForte(40)).setOrigin(0.5);
    this.add.text(780, 400, times[1].nome, estiloForte(48, corHex(times[1].cor))).setOrigin(0.5);

    const comecar = () => this.scene.start('CenaJogadores');
    botao(this, 640, 530, 'Começar!', comecar, { largura: 300, altura: 80, tamanho: 36, icone: 'play' });
    this.add.text(640, 610, 'ou aperte ESPAÇO', estilo(22, '#ffe082')).setOrigin(0.5);
    this.input.keyboard.once('keydown-SPACE', comecar);
  }
}
