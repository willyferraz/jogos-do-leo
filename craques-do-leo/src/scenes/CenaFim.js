// Resultado final, com quem fez os gols.
import Phaser from 'phaser';
import { botao, corHex, desenharCampo, estilo, estiloForte, telaHD } from '../ui.js';

export default class CenaFim extends Phaser.Scene {
  constructor() {
    super('CenaFim');
  }

  create({ estado, partida }) {
    telaHD(this);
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

    const est = partida.estatisticas;
    const [pa, pb] = partida.posseEmPorcento;
    [
      ['Posse de bola', `${pa}%`, `${pb}%`],
      ['Chutes', est.chutes[0], est.chutes[1]],
      ['Chutes no gol', est.noGol[0], est.noGol[1]],
    ].forEach(([rotulo, va, vb], k) => {
      const y = 430 + k * 40;
      this.add.text(640, y, rotulo, estilo(20, '#b0bec5')).setOrigin(0.5);
      this.add.text(460, y, String(va), estiloForte(26)).setOrigin(0.5);
      this.add.text(820, y, String(vb), estiloForte(26)).setOrigin(0.5);
    });

    [0, 1].forEach((ti) => {
      const gols = partida.gols.filter((g) => g.time === ti);
      const texto = gols.length ? gols.slice(0, 4).map((g) => `⚽ ${g.minuto} ${g.jogador.curto}${g.penalti ? ' (pênalti)' : ''}`).join('\n') + (gols.length > 4 ? `\n+${gols.length - 4}` : '') : 'Nenhum gol';
      this.add.text(ti === 0 ? 400 : 880, 255, texto, estilo(20, '#ffffff', { align: 'center', lineSpacing: 6 })).setOrigin(0.5, 0);
    });

    botao(this, 470, 640, 'Revanche', () => this.scene.start('CenaPartida', { estado }), { largura: 280, altura: 64, icone: 'revanche' });
    botao(this, 810, 640, 'Escolher novos times', () => this.scene.start('CenaTitulo'), { largura: 340, altura: 64, cor: 0x80deea, tamanho: 22, icone: 'trocar' });
    this.add.text(640, 590, 'Na revanche os dois times jogam de novo, com as mesmas escalações.', estilo(18, '#cfd8dc')).setOrigin(0.5);
  }
}
