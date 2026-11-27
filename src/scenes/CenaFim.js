// Resultado final, com quem fez os gols.
import Phaser from 'phaser';
import { botao, corHex, desenharCampo, estilo, estiloForte } from '../ui.js';

export default class CenaFim extends Phaser.Scene {
  constructor() {
    super('CenaFim');
  }

  create({ estado, partida }) {
    desenharCampo(this, 40, 40, 1200, 640);
    this.add.rectangle(640, 360, 1280, 720, 0x0d1b3e, 0.8);

    const [a, b] = partida.times;
    const [ga, gb] = partida.placar;
    const vencedor = ga > gb ? a : gb > ga ? b : null;
    this.add
      .text(640, 90, vencedor ? `${vencedor.nome} venceu!` : 'Empate!', estiloForte(72, vencedor ? corHex(vencedor.cor) : '#ffffff'))
      .setOrigin(0.5);
    this.add.text(400, 210, a.nome, estiloForte(44, corHex(a.cor))).setOrigin(0.5);
    this.add.text(640, 210, `${ga}  x  ${gb}`, estiloForte(64)).setOrigin(0.5);
    this.add.text(880, 210, b.nome, estiloForte(44, corHex(b.cor))).setOrigin(0.5);

    [0, 1].forEach((ti) => {
      const gols = partida.gols.filter((g) => g.time === ti);
      const texto = gols.length ? gols.map((g) => `⚽ ${g.minuto} ${g.jogador.curto}${g.penalti ? ' (pênalti)' : ''}`).join('\n') : 'Nenhum gol';
      this.add.text(ti === 0 ? 400 : 880, 280, texto, estilo(24, '#ffffff', { align: 'center', lineSpacing: 6 })).setOrigin(0.5, 0);
    });

    botao(this, 470, 640, 'Revanche', () => this.scene.start('CenaEscalacao', { estado, time: 0 }), { largura: 280, altura: 64 });
    botao(this, 810, 640, 'Escolher novos times', () => this.scene.start('CenaTitulo'), { largura: 320, altura: 64, cor: 0x80deea });
    this.add.text(640, 590, 'Na revanche os times continuam os mesmos, mas dá para mudar a escalação.', estilo(18, '#cfd8dc')).setOrigin(0.5);
  }
}
