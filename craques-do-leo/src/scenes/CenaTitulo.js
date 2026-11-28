// Tela de título: a primeira coisa que aparece quando o jogo abre.
import Phaser from 'phaser';
import { JOGADORES } from '../dados/jogadores.js';
import { jogadoresPadrao } from '../estado.js';
import { TEMA, botao, caixa, corTextoSobre, estilo, estiloForte, fotoJogador, telaHD } from '../ui.js';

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
    // Craques flutuando de enfeite.
    const comFoto = JOGADORES.filter((j) => j.foto && this.textures.exists(`foto-${j.id}`));
    const escolhidos = Phaser.Utils.Array.Shuffle([...comFoto]).slice(0, 14);
    escolhidos.forEach((j, k) => {
      const emCima = k < 7;
      const x = 110 + (k % 7) * 176 + (emCima ? 0 : 60);
      const y = emCima ? 70 + (k % 2) * 24 : 660 - (k % 2) * 24;
      const f = fotoJogador(this, x, y, j, 34, 0xffffff, 3).setAlpha(0.9);
      this.tweens.add({ targets: f, y: y - 8, duration: 1600 + k * 90, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });

    caixa(this, 640, 360, 820, 440, { cor: TEMA.painel, raio: 28, borda: 0xffffff, bordaAlfa: 0.08, sombra: 0.6 });
    const titulo = this.add.text(640, 205, 'Craques do Léo Ferraz', estiloForte(76)).setOrigin(0.5);
    const grad = titulo.context.createLinearGradient(0, 0, 0, titulo.height);
    grad.addColorStop(0.2, '#ffe066');
    grad.addColorStop(0.9, '#ff8f00');
    titulo.setFill(grad);
    this.add
      .text(640, 285, 'Monte o seu time com os craques e desafie o adversário!', estilo(24, TEMA.textoSuave, { align: 'center' }))
      .setOrigin(0.5);

    const times = jogadoresPadrao();
    [0, 1].forEach((i) => {
      const x = i === 0 ? 490 : 790;
      caixa(this, x, 375, 220, 70, { cor: times[i].cor, raio: 35, brilho: 0.25 });
      this.add.text(x, 375, times[i].nome, estiloForte(38, corTextoSobre(times[i].cor))).setOrigin(0.5);
    });
    this.add.text(640, 375, 'x', estiloForte(40, '#ffffff')).setOrigin(0.5);

    const comecar = () => this.scene.start('CenaJogadores');
    botao(this, 640, 490, 'Começar!', comecar, { largura: 300, altura: 80, tamanho: 36, icone: 'play' });
    this.add.text(640, 553, 'ou aperte ESPAÇO', estilo(18, TEMA.textoSuave)).setOrigin(0.5);
    this.input.keyboard.once('keydown-SPACE', comecar);
    this.add.text(1268, 712, `versão ${typeof __VERSAO__ === 'string' ? __VERSAO__ : ''}`, estilo(14, TEMA.textoSuave)).setOrigin(1, 1).setAlpha(0.7);
  }
}
