// Tela de título: a primeira coisa que aparece quando o jogo abre.
import Phaser from 'phaser';

export default class CenaTitulo extends Phaser.Scene {
  constructor() {
    super('CenaTitulo');
  }

  create() {
    const { width, height } = this.scale;

    this.add
      .text(width / 2, height / 2 - 80, 'Jogos do Léo', {
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: '64px',
        color: '#ffffff',
        stroke: '#1d2b53',
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    const aviso = this.add
      .text(width / 2, height / 2 + 40, 'Aperte ESPAÇO ou clique para começar', {
        fontFamily: 'Arial, sans-serif',
        fontSize: '28px',
        color: '#1d2b53',
      })
      .setOrigin(0.5);

    // Faz o aviso "piscar" devagar para chamar atenção.
    this.tweens.add({ targets: aviso, alpha: 0.3, duration: 700, yoyo: true, repeat: -1 });

    const comecar = () => this.scene.start('CenaJogo');
    this.input.keyboard.once('keydown-SPACE', comecar);
    this.input.once('pointerdown', comecar);
  }
}
