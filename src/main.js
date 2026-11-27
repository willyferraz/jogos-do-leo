// Ponto de entrada do jogo: aqui configuramos o Phaser e dizemos quais cenas existem.
import Phaser from 'phaser';
import CenaTitulo from './scenes/CenaTitulo.js';
import CenaJogo from './scenes/CenaJogo.js';

const config = {
  type: Phaser.AUTO,
  parent: 'jogo',
  width: 800,
  height: 600,
  backgroundColor: '#87ceeb',
  physics: {
    default: 'arcade',
    arcade: { debug: false },
  },
  scale: {
    mode: Phaser.Scale.FIT, // o jogo se ajusta ao tamanho da tela (bom para celular no futuro)
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  // A primeira cena da lista é a que abre primeiro.
  scene: [CenaTitulo, CenaJogo],
};

new Phaser.Game(config);
